// Finds an eye on every cut-out face (a small dark pupil with white around it), so the camera can dive into it.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export const findEye = async file => {
  const {data, info} = await sharp(file).resize({width: 420}).raw().toBuffer({resolveWithObject: true}), w = info.width, h = info.height, n = info.channels, lum = new Uint8Array(w * h), white = new Uint8Array(w * h), seen = new Uint8Array(w * h), best = {s: 0};
  for (let i = 0; i < w * h; i++) { const r = data[i * n], g = data[i * n + 1], b = data[i * n + 2], a = n > 3 ? data[i * n + 3] : 255; lum[i] = a > 200 ? (r * 3 + g * 6 + b) / 10 : 255; white[i] = a > 200 && Math.min(r, g, b) > 172 && Math.max(r, g, b) - Math.min(r, g, b) < 52 ? 1 : 0; }
  for (const lim of [60, 95, 130]) { seen.fill(0); for (let y = Math.round(h * .18); y < h * .82; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; if (seen[i] || lum[i] > lim) continue; const q = [i]; seen[i] = 1; let x0 = x, x1 = x, y0 = y, y1 = y, sx = 0, sy = 0, c = 0;
    while (q.length) { const p = q.pop(), px = p % w, py = (p / w) | 0; c++; sx += px; sy += py; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; for (const k of [p - 1, p + 1, p - w, p + w]) if (k > 0 && k < w * h && !seen[k] && lum[k] <= lim) { seen[k] = 1; q.push(k); } }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, r = Math.sqrt(c / Math.PI); if (c < 8 || r > w * .06 || bw / bh > 1.9 || bh / bw > 1.9 || c / (bw * bh) < .5) continue;
    const cx = sx / c, cy = sy / c; let hit = 0; for (let k = 0; k < 24; k++) { const A = k / 24 * Math.PI * 2; let ok = 0; for (const d of [1.35, 1.8, 2.4]) { const X = Math.round(cx + Math.cos(A) * bw / 2 * d), Y = Math.round(cy + Math.sin(A) * bh / 2 * d); if (X > 0 && X < w && Y > 0 && Y < h && white[Y * w + X]) ok = 1; } hit += ok; }
    const s = hit / 24 * (1 + Math.min(.4, r / w * 14)); if (hit > 11 && s > best.s) Object.assign(best, {s, x: cx / w, y: cy / h, r: r / w}); } if (best.s > .75) break; }
  return best.s ? {x: +best.x.toFixed(4), y: +best.y.toFixed(4), r: +best.r.toFixed(4)} : undefined; };
export const addEyes = async dir => { const f = path.join(dir, 'character.json'), c = JSON.parse(fs.readFileSync(f, 'utf8')); let k = 0; for (const n of Object.keys(c.heads || {})) { delete c.heads[n].eye; const e = await findEye(path.join(dir, `head-${n}.webp`)); if (e) { c.heads[n].eye = e; k++; } } fs.writeFileSync(f, JSON.stringify(c, null, 1)); return k; };
