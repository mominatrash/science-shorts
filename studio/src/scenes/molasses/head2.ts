/*
 * The hand-drawn head, second style. All numbers are in head widths, measured on the reference look: the outline, the ink that is thin on the crown and heavy under the chin,
 * where eyes, brows and mouth sit, the soft lilac turn at the edge, caps that are no wider than the head and sit high on it.
 * Units as in toon.ts (the head is 1 wide, y down, the origin at its widest row). LOOK.on switches the cast over; LOOK.sun = the side the light comes from in the drawing (+1 right).
 */
import {brush, C2, clampLook as LOOK, drop, Face, lg, line, P2, rg, shape} from './toon';
export {LOOK};
export const LINE = '#211822';
type Hat = {up?: number; tilt?: number; gone?: boolean} | undefined;
export type Hair = {col: string; hi: string; dark: string};
export type Look2 = {seed: number; tilt?: number; skin?: string; hair?: Hair; cap?: 'dome' | 'police' | 'beanie' | 'bowler' | 'bun' | 'crop'; capCol?: [string, string, string]; stache?: 'curl' | 'bushy' | 'pencil'; stubble?: boolean; lash?: boolean};

const TAU = Math.PI * 2, h1 = (n: number) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
// every 15 degrees, clockwise from the right cheek
const SHAPE = [1.0, 0.995, 0.99, 0.985, 0.972, 0.958, 0.968, 1.015, 1.035, 1.006, 0.978, 0.982, 1.0, 0.975, 0.943, 0.918, 0.898, 0.882, 0.873, 0.882, 0.912, 0.955, 0.987, 1.0];
const INKW = [0.034, 0.044, 0.054, 0.064, 0.072, 0.079, 0.080, 0.071, 0.059, 0.049, 0.042, 0.036, 0.031, 0.028, 0.027, 0.028, 0.028, 0.028, 0.028, 0.027, 0.027, 0.027, 0.028, 0.030];
const at = (T: number[], a: number) => { const n = T.length, u = ((((a / TAU) % 1) + 1) % 1) * n, i = Math.floor(u), t = u - i, p = (k: number) => T[(i + k + n) % n], A = p(-1), B = p(0), C = p(1), D = p(2); return B + 0.5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - D + t * (3 * (B - C) + D - A))); };
const rad = (a: number, sd: number) => 0.5 * at(SHAPE, a) + 0.0035 * Math.sin(3 * a + sd * 5) + 0.0025 * Math.sin(5 * a + sd * 3);
const ball = (c: C2, sd: number, ink = 0, grow = 0, ox = 0, oy = 0, a0 = 0, a1 = TAU, first = true) => { const n = 140; for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (a1 - a0), r = rad(a, sd) + ink * at(INKW, a) + grow, x = Math.cos(a) * r + ox, y = Math.sin(a) * r + oy; i || !first ? c.lineTo(x, y) : c.moveTo(x, y); } };
const px = (c: C2) => { const m = c.getTransform(); return Math.hypot(m.a, m.b); };
const soft = (c: C2, r: number, f: () => void) => { c.save(); c.filter = `blur(${Math.max(0.3, r * px(c))}px)`; f(); c.restore(); };
/** a stroke with cut ends, a little fuller in its middle */
export function blade(c: C2, a: P2, m: P2, b: P2, w0: number, w1: number, col = LINE, mid = 1.18) {
  const N = 18, L: P2[] = [], R: P2[] = []; for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1], dx = u * (m[0] - a[0]) + t * (b[0] - m[0]), dy = u * (m[1] - a[1]) + t * (b[1] - m[1]), l = Math.hypot(dx, dy) || 1, h = ((w0 + (w1 - w0) * t) / 2) * (1 + (mid - 1) * Math.sin(Math.PI * t)); L.push([x - (dy / l) * h, y + (dx / l) * h]); R.push([x + (dy / l) * h, y - (dx / l) * h]); }
  c.beginPath(); c.moveTo(...L[0]); L.forEach((p) => c.lineTo(...p)); R.reverse().forEach((p) => c.lineTo(...p)); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 0.007; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke();
}
const stroke = (c: C2, f: () => void, w: number, col = LINE) => { c.beginPath(); f(); c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };

function features(c: C2, f: Face, k: Look2) {
  const dx = f.dx ?? 0.06, L = f.look ?? [0, 0], bu = f.browUp ?? 0, br = f.brow ?? 0, ring = f.eyes === 'ring', ex = ring ? 0.142 : 0.130, ey = (ring ? 0.012 : 0.0) + (f.dy ?? 0);
  c.save(); c.translate(dx, 0);
  if (f.blush) for (const s of [-1, 1]) soft(c, 0.016, () => { c.beginPath(); c.ellipse(s * 0.245, ey + 0.115, 0.062, 0.036, 0, 0, 7); c.fillStyle = 'rgba(246,150,156,0.62)'; c.fill(); });
  if (k.stubble) for (let i = 0; i < 22; i++) { const a = 0.45 + (i / 21) * 2.2, r = 0.33 + 0.05 * h1(i); c.beginPath(); c.arc(Math.cos(a) * r - dx * 0.4, Math.sin(a) * r + 0.045, 0.006 + 0.003 * h1(i + 9), 0, 7); c.fillStyle = 'rgba(96,74,92,0.6)'; c.fill(); }
  for (const s of [-1, 1]) {
    const x = s * ex, up = s > 0 ? -0.004 : 0.004; c.save(); c.translate(x, ey + up);
    if (f.eyes === 'lid' || f.eyes === 'side') { const q = (f.eyes === 'side' ? 0.6 : L[0]) * 0.022; c.save(); c.beginPath(); c.rect(-0.2, 0, 0.4, 0.3); c.clip(); c.beginPath(); c.ellipse(q, 0.040, 0.0465, 0.074, 0, 0, 7); c.fillStyle = LINE; c.fill(); c.restore(); blade(c, [-0.098, 0.003], [0, -0.009], [0.098, -0.002], 0.027, 0.027); }
    else if (f.eyes === 'open') { c.beginPath(); c.ellipse(L[0] * 0.012, L[1] * 0.012, 0.043, 0.066, 0.05, 0, 7); c.fillStyle = LINE; c.fill(); }
    else if (ring) { c.beginPath(); c.arc(0, 0, 0.112, 0, 7); c.fillStyle = '#fffdf9'; c.fill(); c.lineWidth = 0.028; c.strokeStyle = LINE; c.stroke(); c.beginPath(); c.arc(L[0] * 0.034, L[1] * 0.034, 0.034, 0, 7); c.fillStyle = LINE; c.fill(); }
    else if (f.eyes === 'happy') { stroke(c, () => { c.moveTo(-0.080, 0.034); c.bezierCurveTo(-0.058, -0.056, 0.048, -0.062, 0.082, 0.032); }, 0.033); if (k.lash) for (const q of [0, 1]) blade(c, [s * (0.074 - q * 0.016), 0.008 - q * 0.024], [s * 0.1, -0.006 - q * 0.022], [s * (0.122 - q * 0.014), -0.012 - q * 0.036], 0.017, 0.008); }
    else stroke(c, () => { c.moveTo(-0.08, 0); c.quadraticCurveTo(0, 0.018, 0.08, 0); }, 0.028);
    c.restore();
    const by = ey - (ring ? 0.176 : 0.118) - bu * 0.034 - (s > 0 ? 0.030 : 0), t = br * 0.040; // cut slabs, one always higher than the other
    blade(c, [x - s * 0.082, by + 0.004 - t], [x + s * 0.004, by - 0.040], [x + s * 0.084, by + 0.014 + t], 0.036, 0.029, LINE, 1.32);
  }
  const y = 0.215, DARK = '#3a161e';
  const open = (P: () => void, tongue: number) => { c.save(); c.beginPath(); P(); c.closePath(); c.fillStyle = DARK; c.fill(); c.clip(); if (tongue) { c.beginPath(); c.ellipse(0.0, y + 0.118, 0.078 * tongue, 0.046 * tongue, 0, 0, 7); c.fillStyle = '#e0566a'; c.fill(); } c.restore(); c.beginPath(); P(); c.closePath(); c.lineWidth = 0.027; c.strokeStyle = LINE; c.lineJoin = 'round'; c.stroke(); };
  const sy = k.stache ? y + 0.062 + (ring ? 0.028 : 0) : y + 0.01;
  switch (f.mouth) {
    case 'smirk': shape(c, () => { c.moveTo(-0.056, sy + 0.004); c.quadraticCurveTo(0.012, sy + 0.010, 0.058, sy - 0.026); c.quadraticCurveTo(0.052, sy + 0.034, 0.0, sy + 0.036); c.quadraticCurveTo(-0.036, sy + 0.032, -0.056, sy + 0.004); }, LINE, 0.010, LINE); break;
    case 'line': c.beginPath(); c.roundRect(-0.13, sy - 0.018, 0.26, 0.038, 0.019); c.fillStyle = LINE; c.fill(); break;
    case 'grin': case 'teeth': case 'yum': { c.save(); c.translate(0, y + 0.022); c.rotate(-0.05); const W = 0.225, H = 0.142, P = () => c.roundRect(-W / 2, -H / 2, W, H, 0.044); c.beginPath(); P(); c.fillStyle = '#fffdf8'; c.fill(); c.save(); c.clip(); for (let i = 1; i < 5; i++) line(c, [[-W / 2 + (i * W) / 5, -0.1], [-W / 2 + (i * W) / 5 + 0.003, 0.1]], 0.0135, LINE); line(c, [[-0.2, -0.002], [0.2, 0.004]], 0.0135, LINE); c.restore(); c.beginPath(); P(); c.lineWidth = 0.030; c.strokeStyle = LINE; c.stroke(); c.restore(); break; }
    case 'laugh': open(() => { c.moveTo(-0.112, y - 0.030); c.quadraticCurveTo(0, y - 0.006, 0.116, y - 0.036); c.bezierCurveTo(0.118, y + 0.075, 0.062, y + 0.132, 0.002, y + 0.132); c.bezierCurveTo(-0.064, y + 0.13, -0.112, y + 0.075, -0.112, y - 0.030); }, 1); break;
    case 'O': open(() => { const Y = k.stache ? y + 0.108 : y + 0.02; c.moveTo(-0.088, Y + 0.012); c.bezierCurveTo(-0.075, Y - 0.05, -0.03, Y - 0.062, 0.012, Y - 0.060); c.bezierCurveTo(0.06, Y - 0.058, 0.09, Y - 0.035, 0.088, Y - 0.004); c.bezierCurveTo(0.08, Y + 0.045, 0.04, Y + 0.068, -0.004, Y + 0.066); c.bezierCurveTo(-0.05, Y + 0.062, -0.075, Y + 0.045, -0.088, Y + 0.012); }, 0); break;
    case 'o': shape(c, () => { c.moveTo(-0.040, sy + 0.022); c.quadraticCurveTo(-0.004, sy - 0.018, 0.040, sy + 0.016); c.quadraticCurveTo(0.02, sy + 0.034, -0.004, sy + 0.033); c.quadraticCurveTo(-0.028, sy + 0.034, -0.040, sy + 0.022); }, LINE, 0.008, LINE); break;
    case 'wobble': stroke(c, () => { c.moveTo(-0.12, y + 0.03); c.quadraticCurveTo(-0.08, y - 0.05, -0.045, y + 0.005); c.quadraticCurveTo(-0.01, y + 0.045, 0.02, y - 0.005); c.quadraticCurveTo(0.06, y - 0.045, 0.12, y + 0.03); }, 0.032); break;
    default: stroke(c, () => { c.moveTo(-0.07, y); c.quadraticCurveTo(0, y + 0.06, 0.07, y - 0.006); }, 0.030);
  }
  if (k.stache) {
    const Y = y - 0.052 + (ring ? 0.030 : 0), H = k.hair ?? {col: '#5a3a28', hi: '#8c6246', dark: '#3a241a'};
    if (k.stache === 'curl') for (const s of [-1, 1]) {
      shape(c, () => { c.moveTo(0, Y - 0.020); c.bezierCurveTo(s * 0.045, Y - 0.066, s * 0.11, Y - 0.040, s * 0.155, Y - 0.006); c.bezierCurveTo(s * 0.185, Y + 0.012, s * 0.212, Y + 0.000, s * 0.214, Y - 0.026); c.lineTo(s * 0.246, Y - 0.022); c.bezierCurveTo(s * 0.250, Y + 0.036, s * 0.19, Y + 0.060, s * 0.135, Y + 0.046); c.bezierCurveTo(s * 0.08, Y + 0.030, s * 0.04, Y + 0.040, 0, Y + 0.022); }, H.col, 0.022, LINE);
      stroke(c, () => c.arc(s * 0.212, Y - 0.036, 0.030, s > 0 ? 0.5 : Math.PI - 0.5, s > 0 ? -3.9 : Math.PI + 3.9, s > 0), 0.024); brush(c, [s * 0.035, Y - 0.018], [s * 0.09, Y - 0.026], [s * 0.15, Y + 0.018], 0.011, H.hi, 0.2); }
    else if (k.stache === 'bushy') { shape(c, () => { c.moveTo(-0.205, Y + 0.058); c.bezierCurveTo(-0.17, Y - 0.02, -0.08, Y - 0.062, 0, Y - 0.030); c.bezierCurveTo(0.08, Y - 0.062, 0.17, Y - 0.02, 0.205, Y + 0.058); c.bezierCurveTo(0.12, Y + 0.040, 0.06, Y + 0.058, 0, Y + 0.036); c.bezierCurveTo(-0.06, Y + 0.058, -0.12, Y + 0.040, -0.205, Y + 0.058); }, H.dark, 0.026, LINE); for (const s of [-1, 1]) for (const i of [0, 1]) brush(c, [s * (0.035 + i * 0.05), Y - 0.018 + i * 0.008], [s * (0.08 + i * 0.045), Y - 0.012 + i * 0.012], [s * (0.115 + i * 0.045), Y + 0.022 + i * 0.012], 0.010, H.hi, 0.2); }
    else for (const s of [-1, 1]) shape(c, () => { c.moveTo(s * 0.004, Y - 0.006); c.bezierCurveTo(s * 0.04, Y - 0.048, s * 0.10, Y - 0.030, s * 0.135, Y + 0.004); c.quadraticCurveTo(s * 0.165, Y + 0.022, s * 0.196, Y - 0.020); c.bezierCurveTo(s * 0.186, Y + 0.044, s * 0.13, Y + 0.048, s * 0.09, Y + 0.030); c.quadraticCurveTo(s * 0.05, Y + 0.016, s * 0.004, Y + 0.022); }, H.dark, 0.016, LINE);
  }
  c.restore();
}

/** the part of the head above a line: hair and caps are cut from the head's own outline, a hair's breadth bigger */
const top = (c: C2, sd: number, a0: number, a1: number, grow: number, lift = 0) => { const n = 90; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + t * (a1 - a0), r = rad(a, sd) + 0.012 + grow * Math.sin(Math.PI * t), x = Math.cos(a) * r, y = Math.sin(a) * r - lift * Math.sin(Math.PI * t); i ? c.lineTo(x, y) : c.moveTo(x, y); } };
const star = (c: C2, x: number, y: number, r: number, col: string) => shape(c, () => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r; i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } }, col, 0.022, LINE);
const clipTo = (c: C2, P: () => void, f: () => void) => { c.save(); c.beginPath(); P(); c.closePath(); c.clip(); f(); c.restore(); };

function cap(c: C2, k: Look2, dir: number, sun: number) {
  const sd = k.seed, [hi, col, dk] = k.capCol ?? ['#ff6a56', '#d8332c', '#97201f'], A = Math.PI, deg = Math.PI / 180, side = (g: [number, string][]) => lg(c, 0.5 * sun, -0.5, -0.5 * sun, -0.2, g);
  if (k.cap === 'dome') { // a soft cap that is the head's own crown, a button, a short peak to the front
    const P = () => { top(c, sd, A + 19 * deg, TAU - 19 * deg, 0.052, 0.012); c.quadraticCurveTo(0, -0.225, -0.462, -0.158); };
    c.beginPath(); P(); c.closePath(); c.fillStyle = side([[0, hi], [0.42, col], [1, dk]]); c.fill();
    clipTo(c, P, () => { for (const [x, m] of [[-0.30, -0.27], [-0.02, 0.0], [0.27, 0.27]]) brush(c, [0.01, -0.52], [m * 1.05, -0.42], [x * 1.18, -0.17], 0.015, 'rgba(92,14,22,0.75)', 0.5); soft(c, 0.012, () => { c.beginPath(); c.ellipse(0.22 * sun, -0.42, 0.10, 0.028, 0.5 * sun, 0, 7); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fill(); }); });
    c.beginPath(); P(); c.closePath(); c.lineWidth = 0.036; c.strokeStyle = LINE; c.lineJoin = 'round'; c.stroke();
    shape(c, () => c.ellipse(0.0, -0.522, 0.036, 0.024, 0, 0, 7), col, 0.026, LINE);
    shape(c, () => { c.moveTo(dir * 0.02, -0.205); c.quadraticCurveTo(dir * 0.33, -0.235, dir * 0.50, -0.175); c.quadraticCurveTo(dir * 0.63, -0.145, dir * 0.60, -0.112); c.quadraticCurveTo(dir * 0.36, -0.150, dir * 0.06, -0.150); c.quadraticCurveTo(-dir * 0.01, -0.165, dir * 0.02, -0.205); }, lg(c, 0, -0.23, 0, -0.11, [[0, col], [1, dk]]), 0.032, LINE); brush(c, [dir * 0.12, -0.198], [dir * 0.33, -0.205], [dir * 0.50, -0.160], 0.012, 'rgba(255,214,200,0.75)', 0.2);
  } else if (k.cap === 'beanie') {
    const P = () => { top(c, sd, A + 24 * deg, TAU - 24 * deg, 0.060, 0.036); c.lineTo(-0.44, -0.22); };
    c.beginPath(); P(); c.closePath(); c.fillStyle = side([[0, hi], [0.45, col], [1, dk]]); c.fill();
    clipTo(c, P, () => { for (const x of [-0.30, -0.15, 0, 0.15, 0.30]) brush(c, [x * 0.45, -0.54], [x * 1.12, -0.44], [x * 1.2, -0.2], 0.013, dk, 0.5); });
    c.beginPath(); P(); c.closePath(); c.lineWidth = 0.036; c.strokeStyle = LINE; c.lineJoin = 'round'; c.stroke();
    c.translate(0, -0.030); const B = () => { c.moveTo(-0.480, -0.285); c.quadraticCurveTo(0, -0.365, 0.488, -0.285); c.quadraticCurveTo(0.522, -0.22, 0.512, -0.165); c.quadraticCurveTo(0, -0.250, -0.505, -0.165); c.quadraticCurveTo(-0.515, -0.22, -0.480, -0.285); };
    shape(c, B, lg(c, 0.5 * sun, 0, -0.5 * sun, 0, [[0, hi], [0.5, col], [1, dk]]), 0.032, LINE); clipTo(c, B, () => { for (let i = -5; i <= 5; i++) line(c, [[i * 0.086, -0.345 + 0.0021 * i * i], [i * 0.090, -0.222 + 0.0021 * i * i]], 0.011, dk); });
  } else if (k.cap === 'police') { // a flat cap: a band that widens to the top, a dark lens of a peak
    c.save(); c.translate(0, -0.33); c.rotate(0.055 * dir);
    shape(c, () => { c.moveTo(-dir * 0.10, -0.012); c.quadraticCurveTo(dir * 0.22, -0.055, dir * 0.55, 0.012); c.quadraticCurveTo(dir * 0.50, 0.058, dir * 0.27, 0.050); c.quadraticCurveTo(dir * 0.05, 0.044, -dir * 0.10, -0.012); }, '#1b1626', 0.030, LINE);
    const P = () => { c.moveTo(-0.475, 0.005); c.lineTo(-0.535, -0.262); c.quadraticCurveTo(0, -0.372, 0.535, -0.262); c.lineTo(0.475, 0.005); c.quadraticCurveTo(0, -0.045, -0.475, 0.005); };
    c.beginPath(); P(); c.closePath(); c.fillStyle = lg(c, 0.5 * sun, 0, -0.5 * sun, 0, [[0, hi], [0.38, col], [1, dk]]); c.fill(); clipTo(c, P, () => { c.beginPath(); c.moveTo(-0.6, -0.062); c.quadraticCurveTo(0, -0.115, 0.6, -0.062); c.lineTo(0.6, 0.1); c.lineTo(-0.6, 0.1); c.closePath(); c.fillStyle = 'rgba(14,12,34,0.55)'; c.fill(); brush(c, [0.44 * sun, -0.245], [0.30 * sun, -0.285], [0.12 * sun, -0.300], 0.011, 'rgba(255,255,255,0.7)', 0.2); });
    c.beginPath(); P(); c.closePath(); c.lineWidth = 0.036; c.strokeStyle = LINE; c.lineJoin = 'round'; c.stroke(); star(c, dir * 0.05, -0.185, 0.082, '#ffd23a'); c.restore();
  } else if (k.cap === 'bowler') {
    c.save(); c.translate(0, -0.262); c.rotate(-0.05 * dir);
    const P = () => { c.moveTo(-0.405, 0.0); c.bezierCurveTo(-0.435, -0.20, -0.37, -0.335, -0.20, -0.385); c.bezierCurveTo(-0.08, -0.415, 0.10, -0.415, 0.21, -0.382); c.bezierCurveTo(0.37, -0.33, 0.435, -0.20, 0.405, 0.0); };
    c.beginPath(); P(); c.closePath(); c.fillStyle = lg(c, 0.42 * sun, 0, -0.42 * sun, 0, [[0, hi], [0.12, hi], [0.42, col], [1, dk]]); c.fill();
    clipTo(c, P, () => { c.beginPath(); c.moveTo(-0.5, -0.095); c.quadraticCurveTo(0, -0.055, 0.5, -0.095); c.lineTo(0.5, 0.1); c.lineTo(-0.5, 0.1); c.closePath(); c.fillStyle = '#c4302f'; c.fill(); c.lineWidth = 0.016; c.strokeStyle = LINE; c.stroke(); soft(c, 0.006, () => brush(c, [0.34 * sun, -0.15], [0.35 * sun, -0.29], [0.19 * sun, -0.350], 0.026, 'rgba(255,255,255,0.55)', 0.25)); });
    c.beginPath(); P(); c.closePath(); c.lineWidth = 0.034; c.strokeStyle = LINE; c.lineJoin = 'round'; c.stroke();
    shape(c, () => { c.moveTo(-0.565, -0.052); c.bezierCurveTo(-0.45, 0.018, -0.2, 0.026, 0, 0.026); c.bezierCurveTo(0.2, 0.026, 0.45, 0.018, 0.565, -0.052); c.bezierCurveTo(0.60, -0.02, 0.48, 0.070, 0, 0.076); c.bezierCurveTo(-0.48, 0.070, -0.60, -0.02, -0.565, -0.052); }, col, 0.030, LINE); brush(c, [-0.50, -0.006], [0, 0.066], [0.50, -0.006], 0.010, 'rgba(255,255,255,0.38)', 0.3); c.restore();
  } else if (k.cap === 'crop' && k.hair) { // a helmet of hair cut in short facets, a parting, long scribbled strands
    const H = k.hair, pts: P2[] = [], n = 17; for (let i = 0; i <= n; i++) { const a = A - 11 * deg + (i / n) * (A + 22 * deg), r = rad(a, sd) + 0.036 + 0.046 * Math.sin((i / n) * A) + 0.007 * (h1(i + sd) - 0.5) * 2; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const P = () => { c.moveTo(...pts[0]); pts.forEach((p) => c.lineTo(...p)); c.lineTo(0.462, 0.112); c.bezierCurveTo(0.470, -0.02, 0.430, -0.115, 0.330, -0.165); c.quadraticCurveTo(0.12, -0.245, -0.10, -0.228); c.bezierCurveTo(-0.27, -0.215, -0.40, -0.150, -0.438, -0.055); c.quadraticCurveTo(-0.462, 0.02, -0.458, 0.104); };
    c.beginPath(); P(); c.closePath(); c.fillStyle = side([[0, H.col], [0.5, H.col], [1, H.dark]]); c.fill();
    clipTo(c, P, () => { soft(c, 0.02, () => { c.beginPath(); c.moveTo(-0.6, 0.05); c.quadraticCurveTo(0, -0.46, 0.6, 0.05); c.lineWidth = 0.09; c.strokeStyle = H.dark; c.stroke(); }); for (let i = 0; i < 7; i++) { const y = -0.468 + i * 0.026, x = sun * (0.09 - 0.012 * i), w = 0.19 + 0.05 * h1(i + sd); brush(c, [x - w, y + 0.082], [x + 0.02 * sun, y - 0.045], [x + w, y + 0.070], 0.016, i % 3 === 1 ? H.dark : H.hi, 0.12); } soft(c, 0.004, () => brush(c, [sun * 0.30, -0.420], [sun * 0.43, -0.33], [sun * 0.485, -0.18], 0.014, 'rgba(255,226,190,0.6)', 0.2)); });
    c.beginPath(); P(); c.closePath(); c.lineWidth = 0.036; c.strokeStyle = LINE; c.lineJoin = 'round'; c.stroke(); blade(c, [0.045, -0.505], [0.030, -0.44], [0.012, -0.355], 0.024, 0.014);
  } else if (k.cap === 'bun' && k.hair) {
    const H = k.hair; { c.save(); c.translate(0.05 * dir, -0.545); shape(c, () => { c.moveTo(-0.150, 0.045); c.bezierCurveTo(-0.185, -0.055, -0.09, -0.125, 0.01, -0.122); c.bezierCurveTo(0.11, -0.120, 0.180, -0.050, 0.150, 0.045); }, lg(c, 0.15 * sun, -0.1, -0.15 * sun, 0.05, [[0, H.hi], [0.5, H.col], [1, H.dark]]), 0.032, LINE); brush(c, [-0.08, -0.02], [0.0, -0.085], [0.09, -0.03], 0.012, H.dark, 0.3); c.restore(); }
    const P = () => { top(c, sd, A - 5 * deg, TAU + 5 * deg, 0.034, 0.012); c.lineTo(0.452, 0.030); c.bezierCurveTo(0.45, -0.10, 0.36, -0.205, 0.16, -0.245); c.quadraticCurveTo(-0.02, -0.275, -0.20, -0.232); c.bezierCurveTo(-0.38, -0.185, -0.45, -0.09, -0.455, 0.036); };
    c.beginPath(); P(); c.closePath(); c.fillStyle = side([[0, H.hi], [0.38, H.col], [1, H.dark]]); c.fill();
    clipTo(c, P, () => { for (let i = 0; i < 5; i++) { const e = 0.055 * i; brush(c, [0.03 - 0.02 * i, -0.475 + e * 0.75], [0.27 + 0.01 * i, -0.46 + e], [0.485 - 0.004 * i, -0.17 + e * 0.8], 0.011, i % 2 ? H.dark : H.hi, 0.3); brush(c, [-0.03, -0.475 + e * 0.75], [-0.27, -0.46 + e], [-0.485, -0.17 + e * 0.8], 0.011, H.dark, 0.3); } });
    c.beginPath(); P(); c.closePath(); c.lineWidth = 0.032; c.strokeStyle = LINE; c.lineJoin = 'round'; c.stroke(); stroke(c, () => { c.moveTo(-0.01, -0.485); c.quadraticCurveTo(-0.05, -0.38, -0.035, -0.268); }, 0.022);
  }
}
/** a hat leaves one lock at the back of the head, inside the outline */
function lock(c: C2, H: Hair, sd: number, back: number) {
  clipTo(c, () => ball(c, sd, 0, 0.004), () => shape(c, () => { c.moveTo(back * 0.27, -0.40); c.lineTo(back * 0.345, -0.215); c.lineTo(back * 0.385, -0.100); c.lineTo(back * 0.425, -0.012); c.lineTo(back * 0.452, 0.030); c.lineTo(back * 0.470, 0.004); c.lineTo(back * 0.60, 0.010); c.lineTo(back * 0.60, -0.45); }, lg(c, back * 0.3, -0.3, back * 0.5, 0, [[0, H.dark], [1, H.col]]), 0.022, LINE));
}
export function drawHead2(c: C2, k: Look2, f: Face, hat: Hat, _old?: (c: C2) => void) {
  const sun = LOOK.sun, sd = k.seed, dir = (f.dx ?? 0.05) >= 0 ? 1 : -1;
  c.save(); c.rotate(k.tilt ?? 0);
  c.beginPath(); ball(c, sd, 1); c.closePath(); c.fillStyle = LINE; c.fill();
  c.save(); c.beginPath(); ball(c, sd); c.closePath(); c.clip(); c.fillStyle = k.skin ?? '#fcf7f1'; c.fillRect(-0.7, -0.7, 1.4, 1.4);
  const rim = (w: number, r: number, col: string, ox: number, oy: number) => soft(c, r, () => { c.beginPath(); c.rect(-1.4, -1.4, 2.8, 2.8); ball(c, sd, 0, -w, ox, oy); c.fillStyle = col; c.fill('evenodd'); });
  rim(0.012, 0.030, 'rgba(224,208,234,0.75)', 0, -0.014); // the soft lilac turn all round
  rim(0.0, 0.044, 'rgba(208,190,228,0.98)', 0.068 * sun, -0.046); // deeper away from the sun and under the chin
  c.restore();
  if (k.hair && k.cap !== 'bun' && k.cap !== 'crop' && !hat?.gone) lock(c, k.hair, sd, -dir);
  features(c, f, k);
  if (!hat?.gone) { c.save(); c.translate(0, -(hat?.up ?? 0) * 0.6); c.rotate((hat?.tilt ?? 0) * 0.6); cap(c, k, dir, sun); c.restore(); }
  c.restore();
  if (f.sweat) drop(c, 0.335, -0.115 + 0.1 * (f.sweat % 1), 0.056);
}
