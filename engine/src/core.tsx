// The 2.5D world: flat drawings standing at different depths, and a camera that really moves between them.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';

export type V3 = [number, number, number];
export type Cam = {x: number; y: number; z: number; D: number; yaw: number; v?: number};
export const F = 2000, INK = '#1a1413';
export const lin = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a || 1e-6)));
export const ss = (t: number, a: number, b: number) => { const u = lin(t, a, b); return u * u * u * (u * (u * 6 - 15) + 10); };
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
export const on2 = (t: number) => Math.floor(t * 12 + 1e-6) / 12; // characters move 12 times a second, like hand-drawn film
export const pop = (t: number, a: number) => { const u = t - a; return u <= 0 ? 0 : 1 - Math.exp(-u * 12) * Math.cos(u * 17); };
export const hopAt = (t: number, t0: number, h: number, d = .42) => { const u = (t - t0) / d; return u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0; };
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const tint = (a: string, b: string, u: number) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(mix(v, q[i], Math.min(1, Math.max(0, u)))).toString(16).padStart(2, '0')).join(''); };
export const rgba = (c: string, o: number) => `rgba(${hex(c).join(',')},${o})`;

// the camera looks at (x, y, z) from D away, turned by yaw; v moves the whole picture up or down
export const view = (c: Cam) => { const ca = Math.cos(c.yaw), sa = Math.sin(c.yaw); return (X: number, Y: number, Z: number) => { const dx = X - c.x, dz = Z - c.z, d = c.D - dx * sa + dz * ca, xr = dx * ca + dz * sa, s = F / d; return {x: 540 + xr * s, y: 960 + (c.v || 0) + (Y - c.y) * s, s, d, xr, yr: Y - c.y}; }; };
export const shape = (c: Cam, pts: V3[], near = 40) => { const P = pts.map(p => view(c)(...p)), out: string[] = [], put = (xr: number, yr: number, d: number) => out.push(`${(540 + xr * F / d).toFixed(1)} ${(960 + (c.v || 0) + yr * F / d).toFixed(1)}`);
  P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (a.d >= near) put(a.xr, a.yr, a.d); if ((a.d >= near) !== (b.d >= near)) { const u = (near - a.d) / (b.d - a.d); put(a.xr + (b.xr - a.xr) * u, a.yr + (b.yr - a.yr) * u, near); } }); return out.length > 2 ? 'M' + out.join('L') + 'Z' : ''; };
// smooth path through keys [time, x, y, z, D, yaw, v]: never stops between keys, zoom moves evenly
export const path = (K: number[][]) => { const k = K.map(r => [r[0], r[1], r[2], r[3], Math.log(r[4]), r[5], r[6] || 0]); return (t: number): Cam => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1] || a, h = Math.max(1e-4, b[0] - a[0]), u = Math.min(1, Math.max(0, (t - a[0]) / h)), p = k[i - 1], n = k[i + 2];
  const v = [1, 2, 3, 4, 5, 6].map(j => { const s = (b[j] - a[j]) / h, lim = (s1: number, s2: number) => s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2), m0 = p ? lim((a[j] - p[j]) / (a[0] - p[0]), s) : s * .3, m1 = n ? lim(s, (n[j] - b[j]) / (n[0] - b[0])) : s * .6, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * h * m1; }); return {x: v[0], y: v[1], z: v[2], D: Math.exp(v[3]), yaw: v[4], v: v[5]}; }; };
export const through = (u: number) => u >= 1.6 ? 1 : 1 + (Math.max(.02, 1.15 * u / Math.pow(1 + Math.pow(u, 6), 1 / 6)) - 1) * (u < 1 ? 1 : (1.6 - u) / .6);

// ---------------------------------------------------------------- light: cooled colours, a soft shadow side and a glowing edge
export type Rim = 'R' | 'L' | 'B' | 'M' | 'F' | 'N' | 'D';
const RIMS: [Rim, number, number, string, number][] = [['R', -9, -3, '#ffa257', -46], ['L', 9, -3, '#ffa257', 46], ['B', 0, -8, '#ffad62', 0], ['M', 9, -5, '#a6f0ff', 46], ['F', -10, -2, '#ff7a3c', -46], ['N', 9, -5, '#b4c8ff', 46], ['D', 8, -5, '#fff1c2', 40]];
export const Defs: React.FC<{whip: number; vert?: boolean}> = ({whip, vert}) => <svg width="0" height="0" style={{position: 'absolute'}}><defs>
  {RIMS.map(([id, dx, dy, col, sh]) => <filter key={id} id={'rim' + id} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
    <feColorMatrix in="SourceGraphic" type="matrix" values={id === 'D' ? '.97 0 .02 0 0  0 .93 .02 0 0  0 .03 .95 0 .01  0 0 0 1 0' : '.87 0 .02 0 .005  0 .78 .02 0 .005  0 .04 .9 0 .04  0 0 0 1 0'} result="g" />
    <feOffset in="SourceAlpha" dx={-sh} dy={-30} result="s1" /><feGaussianBlur in="s1" stdDeviation="26" result="s2" /><feFlood floodColor="#2b2a78" floodOpacity={id === 'D' ? .34 : .62} /><feComposite in2="s2" operator="out" result="s3" /><feComposite in="s3" in2="SourceAlpha" operator="in" result="shade" />
    <feOffset in="SourceAlpha" dx={dx} dy={-dy} result="r1" /><feFlood floodColor={col} /><feComposite in2="r1" operator="out" /><feComposite in2="SourceAlpha" operator="in" result="r2" /><feGaussianBlur in="r2" stdDeviation="1.3" result="r3" />
    {id === 'B' ? <><feOffset in="SourceAlpha" dx="-7" dy="2" result="q1" /><feOffset in="SourceAlpha" dx="7" dy="2" result="q2" /><feComposite in="q1" in2="q2" operator="in" result="q3" /><feFlood floodColor={col} /><feComposite in2="q3" operator="out" /><feComposite in2="SourceAlpha" operator="in" result="q4" /><feGaussianBlur in="q4" stdDeviation="1.3" result="q5" /></> : null}
    <feMerge><feMergeNode in="g" /><feMergeNode in="shade" /><feMergeNode in="r3" />{id === 'B' ? <feMergeNode in="q5" /> : null}</feMerge></filter>)}
  <filter id="tone" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values=".87 0 .02 0 .005  0 .78 .02 0 .005  0 .04 .9 0 .04  0 0 0 1 0" /></filter>
  <filter id="whip" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation={vert ? `0 ${whip}` : `${whip} 0`} /></filter></defs></svg>;
// the light is too heavy to draw when the lens almost touches something, so it switches to plain colours there
export const Lit: React.FC<{rim: Rim; blur?: number; plain?: boolean; children: React.ReactNode}> = ({rim, blur = 0, plain, children}) => <AbsoluteFill style={{filter: `url(#${plain ? 'tone' : 'rim' + rim})` + (blur > .4 ? ` blur(${blur}px)` : '')}}>{children}</AbsoluteFill>;
export const Soft: React.FC<{b: number; o?: number; children: React.ReactNode}> = ({b, o = 1, children}) => <AbsoluteFill style={{filter: b > .4 ? `blur(${b}px)` : undefined, opacity: o}}>{children}</AbsoluteFill>;
export const Svg: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', ...style}}>{children}</svg>;
export const Screen: React.FC<{o?: number; blur: number; children: React.ReactNode}> = ({o = 1, blur, children}) => <AbsoluteFill style={{mixBlendMode: 'screen', opacity: o}}><Svg style={{filter: `blur(${blur}px)`}}>{children}</Svg></AbsoluteFill>;
export const poly = (c: Cam, p: V3[], f: string, o = 1, k?: string | number) => { const d = shape(c, p); return d ? <path key={k} d={d} fill={f} opacity={o} /> : null; };
export const Put: React.FC<{c: Cam; X: number; Y: number; Z: number; s?: number; near?: number; children: React.ReactNode}> = ({c, X, Y, Z, s = 1, near = 90, children}) => { const p = view(c)(X, Y, Z); return p.d < near ? null : <g transform={`translate(${p.x} ${p.y}) scale(${p.s * s})`}>{children}</g>; };
export const Glow: React.FC<{c: Cam; X: number; Y: number; Z: number; r: number; col?: string; o?: number}> = ({c, X, Y, Z, r, col = '255,200,110', o = .6}) => { const p = view(c)(X, Y, Z), q = r * p.s; return p.d < 90 ? null : <div style={{position: 'absolute', left: p.x - q, top: p.y - q, width: 2 * q, height: 2 * q, background: `radial-gradient(circle, rgba(${col},${o}), rgba(${col},0) 68%)`, mixBlendMode: 'screen'}} />; };
export const Shade: React.FC<{o?: number; col?: string}> = ({o = .6, col = '14,14,52'}) => <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 44%, rgba(${col},0) 44%, rgba(${col},${o}) 100%)`}} />;
export const Box: React.FC<{c: Cam; x: [number, number]; y: [number, number]; z: [number, number]; f: string; top: string; side: string; edge: string}> = ({c, x, y, z, f, top, side, edge}) => { const ex = c.x - Math.sin(c.yaw) * c.D; return <>
  {y[0] > c.y ? poly(c, [[x[0], y[0], z[0]], [x[1], y[0], z[0]], [x[1], y[0], z[1]], [x[0], y[0], z[1]]], top) : null}{ex > x[1] ? poly(c, [[x[1], y[0], z[0]], [x[1], y[0], z[1]], [x[1], y[1], z[1]], [x[1], y[1], z[0]]], edge, .75) : null}{ex < x[0] ? poly(c, [[x[0], y[0], z[0]], [x[0], y[0], z[1]], [x[0], y[1], z[1]], [x[0], y[1], z[0]]], side) : null}
  {poly(c, [[x[0], y[0], z[0]], [x[1], y[0], z[0]], [x[1], y[1], z[0]], [x[0], y[1], z[0]]], f)}{poly(c, [[x[0], y[0], z[0] - 1], [x[1], y[0], z[0] - 1], [x[1], y[0] + 10, z[0] - 1], [x[0], y[0] + 10, z[0] - 1]], edge)}</>; };

// ---------------------------------------------------------------- people
export type Face = 'calm' | 'shock' | 'angry' | 'sad';
export type Character = {id: string; height: number; side: 'left' | 'right'; legs: boolean; neck?: number; poses: Record<string, {w: number; h: number}>; heads?: Partial<Record<Face, {x: number; y: number; w: number; r: number}>>};
export type Step = {do: string; on: number; to?: number};
export type Actor = {who: string; x: number; z: number; y?: number; size?: number; faces: [number, Face][]; steps: Step[]; pose?: string; flip?: boolean; still?: number; name?: string};
const src = (ch: Character, n: string) => staticFile(`chars/${ch.id}/${n}.webp`);
export const RUN = 820, WALK = 300;
// where somebody is and how they move at time t (seconds inside the shot)
export const motion = (a: Actor, ch: Character, t: number, D: number) => {
  const t2 = on2(t), H = ch.height * (a.size || 1), seed = a.x * .01 + a.z * .003, off = (D + a.z) * .27 + H * .5; let x = a.x, y = 0, tilt = Math.sin(t2 * 1.9 + seed) * .9, sq = Math.sin(t2 * 2.3 + seed) * .005, go = 0, talk = false, o = 1, gone = false, nod = Math.sin(t2 * 1.7 + seed) * 1.2;
  for (const s of a.steps) { const u = t2 - s.on, d = s.to ? s.to - s.on : undefined, act = u >= 0 && (d === undefined || u < d);
    if (s.do === 'talk' && act) talk = true;
    if (s.do === 'hop') y += hopAt(t2, s.on, H * .06, .36) + hopAt(t2, s.on + .4, H * .03, .28);
    if (s.do === 'cheer' && act) { const q = (u + seed) % .62; y += hopAt(q < 0 ? q + .62 : q, 0, H * .055, .46); tilt += Math.sin(t2 * 5 + seed) * 2; }
    if (s.do === 'shake' && act) { x += Math.sin(t2 * 43) * H * .006; tilt += Math.sin(t2 * 37) * .7; }
    if (s.do === 'nod' && u > 0 && u < .9) nod += Math.sin(u * 14) * 5 * (1 - u / .9);
    if (s.do === 'lean' && act) tilt += 5 * ss(u, 0, .3);
    if (s.do === 'bow') nod += 12 * ss(u, 0, .4);
    const way = /^(run|walk)(-left)?$/.exec(s.do), us = t - s.on; // positions move smoothly, only the drawing changes on twos
    if (way && us > 0) { const k = way[2] ? -1 : 1; x += k * (way[1] === 'run' ? RUN : WALK) * (d ? Math.min(us, d) : us); if (act) go = k * (way[1] === 'run' ? 2 : 1); }
    const T = d || 1.3; // coming in and leaving
    if (s.do === 'come-left' || s.do === 'come-right') { const k = s.do === 'come-left' ? -1 : 1; x += k * off * (1 - ss(us, 0, T)); if (u > -.05 && u < T * .97) go = -k; }
    if (s.do === 'leave-left' || s.do === 'leave-right') { const k = s.do === 'leave-left' ? -1 : 1; x += k * off * 1.3 * ss(us, 0, T * 1.2); if (u > 0) go = k; }
    if (s.do === 'fall-in') { y += u < 0 ? 4000 : 1800 * (1 - Math.min(1, u / .3) ** 2); sq -= hopAt(t2, s.on + .3, .09, .22); }
    if (s.do === 'rise') y -= H * 1.1 * (1 - ss(u, 0, d || .6));
    if (s.do === 'pop') { const q = pop(t2, s.on); if (u < 0) gone = true; sq += (q - 1) * .25; }
    if (s.do === 'appear') o *= ss(u, 0, .5);
    if (s.do === 'fade') o *= 1 - ss(u, 0, d || .9);
    if (s.do === 'fall-down') { tilt += 88 * ss(u, 0, .45) ** 1.6; y -= H * .05 * ss(u, 0, .45); } }
  if (go && Math.abs(go) === 1) { y += Math.abs(Math.sin(t2 * 10)) * H * .022; tilt += Math.sign(go) * 1.5; } const q = a.still === undefined ? 1 : 1 - ss(t, a.still - .45, a.still); return {x, y: y * q, tilt: tilt * q, sq: sq * q, go, talk: talk && q > .5, o, gone, nod: nod * q, H};
};
export const Person: React.FC<{c: Cam; a: Actor; ch: Character; t: number}> = ({c, a, ch, t}) => {
  const m = motion(a, ch, t, c.D), t2 = on2(t), p = view(c)(m.x, -m.y + (a.y || 0), a.z); if (p.d < 8 || m.gone || m.o <= 0) return null;
  let face: Face = 'calm'; for (const [s, f] of a.faces) if (t2 >= s) face = f;
  const pose = a.pose || (m.go && ch.poses.side ? 'side' : 'front'), P = ch.poses[pose] || ch.poses.front, H = m.H, w = H * P.w / P.h, heads = pose === 'front' ? ch.heads : undefined;
  const open = m.talk && Math.floor(t2 * 8 + rnd(Math.floor(t2 * 6)) * 1.4) % 2 === 0 && heads?.shock, hf = open ? 'shock' : heads?.[face] ? face : 'calm', hd = heads?.[hf], neckFree = (ch.neck || 1) < .93;
  const want = m.go ? (m.go > 0 ? 'right' : 'left') : undefined, flip = (pose === 'side' && want ? want !== ch.side : false) !== !!a.flip, run = Math.abs(m.go) === 2, split = pose === 'side' && m.go !== 0 && ch.legs, g = t2 * (run ? 14.5 : 10), sg = Math.sin(g) * (run ? 40 : 22);
  const leg = (r: number, dark: boolean) => <Img src={src(ch, pose)} style={{position: 'absolute', width: w, height: H, clipPath: 'inset(72% 0 0 0)', transformOrigin: `48% 71%`, transform: `translateY(${-Math.max(0, r) * .9}px) rotate(${r * (ch.side === 'right' ? -1 : 1)}deg)`, filter: dark ? 'brightness(.62)' : undefined}} />;
  const up = run ? H * .02 + Math.abs(Math.cos(g)) * H * .06 : split ? Math.abs(Math.cos(g)) * H * .015 : 0, lean = (run ? 11 : 0) * (ch.side === 'right' ? 1 : -1);
  return <div style={{position: 'absolute', left: 0, top: 0, width: w, height: H, opacity: m.o, transformOrigin: '0 0', transform: `translate(${p.x}px, ${p.y}px) scale(${p.s}) translate(${-w / 2}px, ${-H - up}px)`}}>
    <div style={{position: 'absolute', width: w, height: H, transformOrigin: '50% 100%', transform: `rotate(${m.tilt}deg) scale(${(flip ? -1 : 1) * (1 - m.sq)}, ${1 + m.sq})`}}>
      {split ? <div style={{position: 'absolute', width: w, height: H, transformOrigin: '50% 72%', transform: `rotate(${lean + 2 * Math.cos(2 * g)}deg)`}}>{leg(-sg, true)}{leg(sg, false)}<Img src={src(ch, pose)} style={{position: 'absolute', width: w, height: H, clipPath: 'inset(0 0 25.2% 0)'}} /></div>
        : hd ? <><Img src={src(ch, 'body')} style={{position: 'absolute', width: w, height: H}} /><Img src={src(ch, 'head-' + hf)} style={{position: 'absolute', left: hd.x * w, top: hd.y * H - (open ? H * .006 : 0), width: hd.w * w, height: hd.w * w * hd.r, transformOrigin: '50% 92%', transform: `rotate(${neckFree ? m.nod : m.nod * .25}deg)`}} /></>
        : <Img src={src(ch, pose)} style={{position: 'absolute', width: w, height: H, transform: run ? `rotate(${lean + 3 * Math.sin(g)}deg)` : undefined, transformOrigin: '50% 100%'}} />}
    </div></div>;
};
