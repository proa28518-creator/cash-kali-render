// Glues whisper's word times to the script's exact words (the `say` fields of story.json).
// Whisper often misspells dialects; the captions must show what the script says, with whisper's timing.
// Usage: node tools/align-words.mjs <story>   — rewrites words.json (keeps the raw one as words-raw.json).
import fs from 'node:fs';
import path from 'node:path';
const HERE = path.resolve(import.meta.dirname, '..');
const ROOT = path.resolve(HERE, '..');
const name = process.argv[2];
if (!name) { console.error('usage: align-words.mjs <story>'); process.exit(1); }
const dir = path.join(ROOT, 'My Cartoons', name);
const story = JSON.parse(fs.readFileSync(path.join(dir, 'story.json'), 'utf8'));
const rawPath = path.join(dir, 'words.json');
const W = JSON.parse(fs.readFileSync(rawPath, 'utf8'));
const norm = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
const S = [];
story.shots.forEach((sh, si) => (sh.say || '').split(/\s+/).filter(Boolean).forEach(w => S.push({t: w, n: norm(w), s: si})));
const Wn = W.map(w => ({...w, n: norm(w.w)})).filter(w => w.n);
if (!S.length || !Wn.length) { console.error('nothing to align'); process.exit(1); }
// Needleman–Wunsch: exact match 1, near (prefix) 0.35, mismatch -0.6, gap -0.35
const MATCH = 1, NEAR = .35, MISM = -.6, GAP = -.35;
const dp = Array.from({length: S.length + 1}, () => new Float64Array(Wn.length + 1));
const bt = Array.from({length: S.length + 1}, () => new Uint8Array(Wn.length + 1));
for (let j = 1; j <= Wn.length; j++) { dp[0][j] = j * GAP; bt[0][j] = 2; }
for (let i = 1; i <= S.length; i++) {
  dp[i][0] = i * GAP; bt[i][0] = 1;
  for (let j = 1; j <= Wn.length; j++) {
    const a = S[i - 1].n, b = Wn[j - 1].n;
    const sc = a === b ? MATCH : (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)) ? NEAR : MISM);
    let best = dp[i - 1][j - 1] + sc, b0 = 0;
    const u = dp[i - 1][j] + GAP; if (u > best) { best = u; b0 = 1; }
    const l = dp[i][j - 1] + GAP; if (l > best) { best = l; b0 = 2; }
    dp[i][j] = best; bt[i][j] = b0;
  }
}
const pairs = new Array(S.length).fill(-1);
let i = S.length, j = Wn.length;
while (i > 0 || j > 0) {
  if (i > 0 && j > 0 && bt[i][j] === 0) { if (S[i - 1].n === Wn[j - 1].n) pairs[i - 1] = j - 1; i--; j--; }
  else if (i > 0 && (j === 0 || bt[i][j] === 1)) i--;
  else j--;
}
const anchors = pairs.map((p, k) => (p >= 0 ? k : -1)).filter(k => k >= 0);
if (!anchors.length) { console.error('no words matched the voice - keeping whisper timing as is'); process.exit(0); }
const dur = k => Math.max(.08, Wn[pairs[k]].end - Wn[pairs[k]].start);
const avg = anchors.reduce((s2, k) => s2 + dur(k), 0) / anchors.length;
const assign = new Array(S.length);
for (const k of anchors) assign[k] = [Wn[pairs[k]].start, Wn[pairs[k]].end];
const runs = [];
if (anchors[0] > 0) runs.push([0, anchors[0], -1, anchors[0]]);
for (let r = 0; r < anchors.length - 1; r++) runs.push([anchors[r] + 1, anchors[r + 1], anchors[r], anchors[r + 1]]);
const lastA = anchors[anchors.length - 1];
if (lastA < S.length - 1) runs.push([lastA + 1, S.length, lastA, -1]);
for (const [from, to, pk, nk] of runs) {
  const k = to - from;
  if (pk >= 0 && nk >= 0) {
    const t0 = assign[pk][1], t1 = assign[nk][0], span = Math.max(.1, t1 - t0);
    for (let q = 0; q < k; q++) assign[from + q] = [t0 + span * q / k, t0 + span * (q + 1) / k];
  } else if (pk >= 0) {
    let t = assign[pk][1];
    for (let q = 0; q < k; q++) { assign[from + q] = [t + .04, t + .04 + avg]; t += .04 + avg; }
  } else {
    let t = assign[nk][0];
    for (let q = k - 1; q >= 0; q--) { t -= .04 + avg; assign[from + q] = [Math.max(0, t), Math.max(.08, t + avg)]; }
  }
}
for (let k = 1; k < S.length; k++) if (assign[k][0] < assign[k - 1][1]) { const d = assign[k][1] - assign[k][0]; assign[k] = [assign[k - 1][1], assign[k - 1][1] + d]; }
if (!fs.existsSync(path.join(dir, 'words-raw.json'))) fs.copyFileSync(rawPath, path.join(dir, 'words-raw.json'));
fs.writeFileSync(rawPath, '[\n' + S.map((s2, k) => JSON.stringify({w: s2.t, start: +assign[k][0].toFixed(3), end: +assign[k][1].toFixed(3)})).join(',\n') + '\n]');
const exact = anchors.length;
console.log(`Aligned ${S.length} script words to the voice: ${exact} exact (${Math.round(100 * exact / S.length)}%), the rest spread between matched words. Raw kept in words-raw.json.`);