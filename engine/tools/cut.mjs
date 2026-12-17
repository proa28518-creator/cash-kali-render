// Cuts a character sheet into poses: finds every figure on the plain background, names it, and works out
// where the big head close-ups sit on the small body, so any face can be used on any full-body shot.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {addEyes} from './eyes.mjs';

const UP = 2; // pictures are doubled, so close shots stay sharp

// every figure on the sheet, as {x, y, w, h, area}
export const figures = async (file, holes = true) => {
  const {data, info} = await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const W = info.width, H = info.height, N = W * H, bg = new Uint8Array(N), q = new Int32Array(N);
  // background: everything reachable from the border with a colour close to the local background
  const T = 15, near = (i, r, g, b) => Math.abs(data[i * 3] - r) <= T && Math.abs(data[i * 3 + 1] - g) <= T && Math.abs(data[i * 3 + 2] - b) <= T;
  const flood = (s, floor = 0) => { if (bg[s]) return 0; const r = data[s * 3], g = data[s * 3 + 1], b = data[s * 3 + 2]; let a = 0, e = 0; q[e++] = s; bg[s] = 1; while (a < e) { const i = q[a++], x = i % W, y = (i / W) | 0; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && !bg[j] && near(j, r, g, b)) { bg[j] = 1; q[e++] = j; } } return e; };
  for (let x = 0; x < W; x += 6) { flood(x); flood((H - 1) * W + x); }
  for (let y = 0; y < H; y += 6) { flood(y * W); flood(y * W + W - 1); }
  // background showing through closed gaps (between arm and body)
  const med = k => { const a = []; for (let i = 0; i < N; i += 97) if (bg[i]) a.push(data[i * 3 + k]); a.sort((p, r) => p - r); return a[a.length >> 1]; };
  const M = [med(0), med(1), med(2)], seen = new Uint8Array(N);
  for (let s = 0; s < N; s++) if (!bg[s] && !seen[s] && Math.max(Math.abs(data[s * 3] - M[0]), Math.abs(data[s * 3 + 1] - M[1]), Math.abs(data[s * 3 + 2] - M[2])) < 9) {
    let a = 0, e = 0; q[e++] = s; seen[s] = 1;
    while (a < e) { const i = q[a++]; for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < N && !bg[j] && !seen[j] && Math.max(Math.abs(data[j * 3] - M[0]), Math.abs(data[j * 3 + 1] - M[1]), Math.abs(data[j * 3 + 2] - M[2])) < 9) { seen[j] = 1; q[e++] = j; } }
    if (e > N / 22000 && e < N / 110 && holes) for (let k = 0; k < e; k++) bg[q[k]] = 2;
  }
  // join into figures
  const lab = new Int32Array(N), out = []; let id = 0;
  for (let s = 0; s < N; s++) if (!bg[s] && !lab[s]) {
    id++; let a = 0, e = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; q[e++] = s; lab[s] = id;
    while (a < e) { const i = q[a++], x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && !bg[j] && !lab[j]) { lab[j] = id; q[e++] = j; } } }
    out.push({id, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, area: e});
  }
  const big = Math.max(...out.map(o => o.area)), figs = out.filter(o => o.area > big * .06 && o.h > H * .1);
  // loose hairs and small bits belong to the figure they touch
  for (const o of out) if (!figs.includes(o) && o.area > 25) { const f = figs.find(g => o.x > g.x - 12 && o.x + o.w < g.x + g.w + 12 && o.y > g.y - 12 && o.y + o.h < g.y + g.h + 12); if (f) (f.more ||= []).push(o.id); }
  return {data, W, H, bg, lab, figs, M};
};

const cutOne = async (s, f) => {
  const {data, W, lab, M} = s, ids = new Set([f.id, ...(f.more || [])]), p = 3, x0 = f.x - p, y0 = f.y - p, w = f.w + 2 * p, h = f.h + 2 * p, o = Buffer.alloc(w * h * 4), lum = (M[0] + M[1] + M[2]) / 3;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < s.H && ids.has(lab[y * W + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x0 + x, Y = y0 + y, k = (y * w + x) * 4; if (!inside(X, Y)) { o[k] = 24; o[k + 1] = 20; o[k + 2] = 22; continue; }
    const i = (Y * W + X) * 3, r = data[i], g = data[i + 1], b = data[i + 2], edge = !inside(X - 1, Y) || !inside(X + 1, Y) || !inside(X, Y - 1) || !inside(X, Y + 1) || !inside(X - 2, Y) || !inside(X + 2, Y) || !inside(X, Y - 2) || !inside(X, Y + 2);
    // the outline melts into the grey paper at its edge: turn that grey into transparency
    if (edge) { const a = Math.min(1, Math.max(0, (lum - (r + g + b) / 3) / (lum - 60))); o[k] = 24; o[k + 1] = 20; o[k + 2] = 22; o[k + 3] = 255 * a; } else { o[k] = r; o[k + 1] = g; o[k + 2] = b; o[k + 3] = 255; }
  }
  return {buf: await sharp(o, {raw: {width: w, height: h, channels: 4}}).resize(w * UP, h * UP, {kernel: 'lanczos3'}).png({compressionLevel: 1}).toBuffer(), w: w * UP, h: h * UP};
};

// where the calm close-up sits on the front body: the same drawing at two sizes, found by trying every size and place
const gray = async (buf, w) => { const {data, info} = await sharp(buf).flatten({background: '#cfcac6'}).resize({width: Math.round(w)}).grayscale().blur(.8).raw().toBuffer({resolveWithObject: true}); return {d: data, w: info.width, h: info.height, c: info.channels}; };
export const fitHead = async (body, head) => {
  const bw = 150, B = await gray(body.buf, bw), k = bw / body.w; let best = {s: -2};
  const test = async (hw, x0, x1, y0, y1, st) => { const A = await gray(head.buf, hw), use = Math.floor(A.h * .72); for (let oy = y0; oy <= y1; oy += st) for (let ox = x0; ox <= x1; ox += st) {
    let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; for (let y = 1; y < use; y += 1) for (let x = 1; x < A.w; x += 1) { const X = x + ox, Y = y + oy, a = A.d[(y * A.w + x) * A.c], b = X < 0 || Y < 0 || X >= B.w || Y >= B.h ? 205 : B.d[(Y * B.w + X) * B.c]; n++; sa += a; sb += b; aa += a * a; bb += b * b; ab += a * b; }
    const s = (ab / n - sa * sb / n / n) / Math.sqrt((aa / n - (sa / n) ** 2) * (bb / n - (sb / n) ** 2) + 1e-6); if (s > best.s) best = {s, hw, ox, oy}; } };
  for (let hw = 34; hw <= 150; hw += 4) await test(hw, -8, bw - hw + 8, -4, 10, 3);
  const b0 = best; for (let hw = b0.hw - 4; hw <= b0.hw + 4; hw++) await test(hw, b0.ox - 4, b0.ox + 4, b0.oy - 4, b0.oy + 4, 1);
  return {x: best.ox / k / body.w, y: best.oy / k / body.h, w: best.hw / k / body.w, score: +best.s.toFixed(3)};
};

// best place for a head whose size is already known (shocked and angry heads)
const placeHead = async (body, head, w, near) => {
  const bw = 150, B = await gray(body.buf, bw), A = await gray(head.buf, w * bw); let best = {s: -2}; const use = Math.floor(A.h * .6), cx = Math.round((near.x + near.w / 2) * bw - A.w / 2), cy = Math.round(near.y * body.h * bw / body.w);
  for (let oy = cy - 4; oy <= cy + 4; oy++) for (let ox = cx - 8; ox <= cx + 8; ox++) { let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; for (let y = 1; y < use; y++) for (let x = 1; x < A.w; x++) { const X = x + ox, Y = y + oy, a = A.d[(y * A.w + x) * A.c], b = X < 0 || Y < 0 || X >= B.w || Y >= B.h ? 205 : B.d[(Y * B.w + X) * B.c]; n++; sa += a; sb += b; aa += a * a; bb += b * b; ab += a * b; } const s = (ab / n - sa * sb / n / n) / Math.sqrt((aa / n - (sa / n) ** 2) * (bb / n - (sb / n) ** 2) + 1e-6); if (s > best.s) best = {s, ox, oy}; }
  return best.s > .45 ? {x: best.ox / bw, y: best.oy / (body.h * bw / body.w), w} : {x: cx / bw, y: near.y, w};
};
// the row where the head ends: the narrowest place under the face
const neckRow = async c => { const {data, info} = await sharp(c.buf).extractChannel(3).raw().toBuffer({resolveWithObject: true}), w = info.width, h = info.height, W = []; for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) n += data[y * w + x] > 128; W.push(n); } let m = [1e9, 0]; for (let y = Math.round(h * .6); y < h * .93; y++) if (W[y] < m[0]) m = [W[y], y]; const top = Math.max(...W.slice(0, m[1])), low = Math.max(...W.slice(m[1])); return m[0] < top * .62 && low > m[0] * 1.15 ? m[1] / h : .97; };
// a head on its own: everything under the neck fades away
const headOnly = async (c, row) => { const {data, info} = await sharp(c.buf).raw().toBuffer({resolveWithObject: true}), y0 = h => Math.min(h, info.height * row), f = info.height * .035; for (let y = 0; y < info.height; y++) { const k = Math.min(1, Math.max(0, 1 - (y - y0(1e9)) / f)); if (k < 1) for (let x = 0; x < info.width; x++) data[(y * info.width + x) * 4 + 3] *= k; } const H = Math.min(info.height, Math.ceil(info.height * row + f)); return {buf: await sharp(data, {raw: {width: info.width, height: info.height, channels: 4}}).extract({left: 0, top: 0, width: info.width, height: H}).png({compressionLevel: 1}).toBuffer(), w: info.width, h: H}; };
// the body with its small head taken off
const bodyOnly = async (body, head, at, row) => { const w = Math.round(at.w * body.w), m = await sharp(head.buf).resize({width: w}).extractChannel(3).raw().toBuffer({resolveWithObject: true}), {data, info} = await sharp(body.buf).raw().toBuffer({resolveWithObject: true}), ox = Math.round(at.x * body.w), oy = Math.round(at.y * body.h), cut = Math.round(m.info.height * Math.min(row - .05, .62)), g = 9;
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < cut && m.data[y * w + x] > 60; for (let y = 0; y < Math.min(info.height, oy + cut); y++) for (let x = 0; x < info.width; x++) { const X = x - ox, Y = y - oy; let hit = Y < cut * .5 && X > -24 && X < w + 24; for (let d = -g; d <= g && !hit; d += 3) for (let e = -g; e <= g && !hit; e += 3) hit = on(X + d, Y + e); if (hit) data[(y * info.width + x) * 4 + 3] = 0; }
  return {buf: await sharp(data, {raw: {width: info.width, height: info.height, channels: 4}}).png({compressionLevel: 1}).toBuffer(), w: body.w, h: body.h}; };

// names the figures: bodies are tall, heads are not. Left to right: front, turned, side / calm, shocked, angry
export const cutSheet = async ({file, out, name, label, height = 1060, pick, side = 'right', legs = true, neck, at: fixed, holes = true, extra = {}}) => {
  const s = await figures(file, holes), F = s.figs, tall = Math.max(...F.map(f => f.h));
  let P = pick;
  if (!P) { const bodies = F.filter(f => f.h > tall * .72 && f.y < s.H * .4).sort((a, b) => a.x - b.x), heads = F.filter(f => !bodies.includes(f)).sort((a, b) => a.x - b.x); P = {}; ['front', 'turn', 'side'].forEach((n, i) => bodies[i] && (P[n] = F.indexOf(bodies[i]))); if (bodies.length === 2) { P.side = P.turn; delete P.turn; } ['calm', 'shock', 'angry'].forEach((n, i) => heads[i] && (P[n] = F.indexOf(heads[i]))); }
  if (P.front === undefined) throw new Error('No full-body figure found on this sheet.');
  fs.rmSync(out, {recursive: true, force: true}); fs.mkdirSync(out, {recursive: true}); const C = {}, poses = {}, heads = {};
  const save = async (n, c) => { await sharp(c.buf).webp({quality: 88, alphaQuality: 90, effort: 5}).toFile(path.join(out, n + '.webp')); return {w: c.w, h: c.h}; };
  for (const [n, i] of Object.entries(P)) if (F[i]) { C[n] = await cutOne(s, F[i]); poses[n] = await save(n, C[n]); }
  const ch = {label: label || name, height, side, legs, poses, ...extra};
  if (C.calm) {
    const wide = r => r < .645 ? .97 : r, f = fixed ? {score: 1, ...fixed} : await fitHead(C.front, C.calm), row = neck || wide(await neckRow(C.calm)), k = f.w * C.front.w / C.calm.w, near = n => { const q = C.calm.h / C[n].h; return q < .8 || q > 1.25 ? k * q : k; }; ch.fit = f.score; ch.neck = +row.toFixed(3);
    poses.body = await save('body', await bodyOnly(C.front, C.calm, f, row));
    for (const n of ['calm', 'shock', 'angry']) if (C[n]) { const at = n === 'calm' ? f : await placeHead(C.front, C[n], near(n) * C[n].w / C.front.w, f), hd = await headOnly(C[n], n === 'calm' ? row : await (async () => { const q = neck || wide(await neckRow(C[n])); return Math.abs(q - row) < .13 || row > .95 ? (row > .95 ? .97 : q) : row; })()); await save('head-' + n, hd); heads[n] = {x: +at.x.toFixed(4), y: +at.y.toFixed(4), w: +at.w.toFixed(4), r: +(hd.h / hd.w).toFixed(4)}; }
    ch.heads = heads;
  }
  fs.writeFileSync(path.join(out, 'character.json'), JSON.stringify(ch, null, 1)); await addEyes(out); return ch;
};

// one picture of characters with every face, to check the cut-outs
export const castSheet = async (root, names, file, cols = 4) => {
  const H = 430, cw = 760, ch = H + 44, rows = Math.ceil(names.length / cols), L = [];
  for (const [i, n] of names.entries()) {
    const d = path.join(root, n), c = JSON.parse(fs.readFileSync(path.join(d, 'character.json'))), ox = (i % cols) * cw, oy = ((i / cols) | 0) * ch, b = c.poses.front, w = Math.round(H * .93 * b.w / b.h), h = Math.round(H * .93), step = (cw - 30) / 5;
    const put = async (f, x, y, W) => { const buf = await sharp(path.join(d, f + '.webp')).resize({width: Math.max(1, Math.round(W))}).toBuffer(); L.push({input: buf, left: Math.round(ox + Math.max(0, x)), top: Math.round(oy + Math.max(0, y))}); };
    const faces = c.heads ? Object.keys(c.heads) : [null], sc = Math.min(1, step / w);
    for (const [j, fc] of faces.entries()) { const x = 8 + step * j + (step - w * sc) / 2, y = 8 + h * (1 - sc); await put(fc ? 'body' : 'front', x, y, w * sc); if (fc) { const q = c.heads[fc]; await put('head-' + fc, x + q.x * w * sc, y + q.y * h * sc, q.w * w * sc); } }
    if (c.poses.side) { const q = c.poses.side, sw = h * sc * q.w / q.h; await put('side', 8 + step * 4 + (step - sw) / 2, 8 + h * (1 - sc), Math.min(step, sw)); }
    L.push({input: Buffer.from(`<svg width="${cw}" height="40"><text x="14" y="28" font-family="Arial" font-size="24" font-weight="700" fill="#20264f">${n}</text></svg>`), left: ox, top: oy + H});
  }
  await sharp({create: {width: cols * cw, height: rows * ch, channels: 3, background: '#b9c4e6'}}).composite(L).jpeg({quality: 86}).toFile(file);
};
