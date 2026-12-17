// Makes the sad face from the calm one: the inner ends of the eyebrows go up, the corners of the mouth go down.
//   node engine/tools/sad.mjs <id> <left brow x,y> <right brow x,y> <mouth x,y,width> [strength]
// All numbers are shares (0 to 1) of the picture calm.webp: x from the left, y from the top. Run without numbers to make it again.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const G = v => Math.exp(-v * v), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const makeSad = async (dir, hint) => {
  const jf = path.join(dir, 'character.json'), ch = JSON.parse(fs.readFileSync(jf, 'utf8')); hint ??= ch.sadHint; if (!hint || !ch.heads?.calm) throw new Error('This character needs a calm face and the eyebrow and mouth points first.');
  const {data: d, info: {width: w, height: h}} = await sharp(path.join(dir, 'head-calm.webp')).ensureAlpha().raw().toBuffer({resolveWithObject: true}), H = ch.poses.calm.h * w / ch.poses.calm.w, [b1, b2, m, f = 1] = hint, bx1 = b1[0] * w, by1 = b1[1] * H, bx2 = b2[0] * w, by2 = b2[1] * H, mx = m[0] * w, my = m[1] * H, mw = m[2] * w, U = Math.abs(bx2 - bx1), A = U * .15 * f, B = Math.min(mw * .62, U * .2) * f, o = Buffer.from(d);
  const dy = (x, y) => { let v = 0; for (const [bx, by, s] of [[bx1, by1, 1], [bx2, by2, -1]]) v += G((y - by) / (.3 * U)) * (-A * G((x - bx - s * .24 * U) / (.22 * U)) + A * .75 * G((x - bx + s * .26 * U) / (.22 * U))); const q = Math.abs(x - mx) / mw; return v + (q < 2.4 ? B * (Math.min(1.25, q * q) * (q > 1.1 ? Math.max(0, (2.4 - q) / 1.3) : 1) - .3 * G(q * 1.6)) * G((y - my) / (.26 * U)) : 0); };
  for (let y = 1; y < h - 2; y++) for (let x = 1; x < w - 1; x++) { let s = y; for (let k = 0; k < 3; k++) s = y - dy(x, s); const yy = clamp(s, 0, h - 2), j = Math.floor(yy), t = yy - j; if (Math.abs(yy - y) < .02) continue; const p = (j * w + x) * 4, q = (y * w + x) * 4; for (let c = 0; c < 4; c++) o[q + c] = Math.round(d[p + c] * (1 - t) + d[p + w * 4 + c] * t); }
  await sharp(o, {raw: {width: w, height: h, channels: 4}}).webp({quality: 92, alphaQuality: 100}).toFile(path.join(dir, 'head-sad.webp'));
  ch.heads.sad = {...ch.heads.calm}; ch.sadHint = hint; fs.writeFileSync(jf, JSON.stringify(ch, null, 1));
};
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) { const [id, a, b, m, f] = process.argv.slice(2), dir = path.resolve(import.meta.dirname, '..', '..', 'Characters', id || '-'), n = s => s.split(',').map(Number); if (!id || !fs.existsSync(dir)) { console.error('Give the name of a character, for example: node engine/tools/sad.mjs sam 0.43,0.33 0.64,0.33 0.55,0.53,0.07'); process.exit(1); } await makeSad(dir, a ? [n(a), n(b), n(m), ...(f ? [Number(f)] : [])] : undefined); const {castSheet} = await import('./cut.mjs'); await castSheet(path.dirname(dir), [id], path.join(dir, 'check.jpg'), 1); console.log('Sad face made. Look at Characters/' + id + '/check.jpg'); }
