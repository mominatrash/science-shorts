/*
 * The cast of the molasses scene: pure 2D vector figures, redrawn from their pose on every frame.
 * Units: D = the head's width. x right, y UP, origin on the ground between the feet. Figures are drawn facing right (the card flips them).
 */
import {drawHead2, Look2} from './head2';

export type C2 = CanvasRenderingContext2D;
export type P2 = [number, number];
export const INK = '#2b1a24';
let LIMB = '#35222b';
/** the second drawing style (head2.ts): on = the cast's `look2` heads, heavier lines, light from the side `sun` of the drawing (+1 right) */
export const clampLook = {on: false, sun: -1};
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export type Eyes = 'lid' | 'open' | 'ring' | 'happy' | 'squeeze' | 'side';
export type Mouth = 'line' | 'smirk' | 'smile' | 'grin' | 'laugh' | 'o' | 'O' | 'wobble' | 'chew' | 'teeth' | 'yum';
export type Face = {eyes: Eyes; mouth: Mouth; brow?: number; browUp?: number; dx?: number; dy?: number; look?: P2; blush?: boolean; sweat?: number; blink?: boolean; cheek?: number};
export type Pose = {
  hip: P2; lean: number; head?: {dx?: number; dy?: number; tilt?: number};
  handR: P2; handL: P2; bendR?: number; bendL?: number; // elbows: sign and size of the bend
  footR: P2; footL: P2; kneeR?: number; kneeL?: number; toeR?: number; toeL?: number; // knees: sign of the bend; toes: rotation of the hook
  hat?: {up?: number; tilt?: number; gone?: boolean};
  armsBack?: boolean; // the left arm goes behind the body
};
export type Who = {
  look2?: Look2;
  body: (c: C2) => void; bodyW?: number; bodyH?: number; skirt?: (c: C2) => void;
  hat?: (c: C2) => void; hair?: (c: C2) => void; stache?: (c: C2) => void; marks?: (c: C2) => void;
};
/** things in the hands: drawn in the hand's place, x along the direction given */
export type Held = {side: 'R' | 'L'; ang: number; draw: (c: C2) => void; front?: boolean};

// ---------- ink helpers (all in D units, y down inside the parts) ----------
export function shape(c: C2, path: () => void, fill: string | CanvasGradient, lw = 0.05, ink = INK) {
  c.beginPath(); path(); c.closePath(); c.fillStyle = fill; c.fill();
  if (lw > 0) { c.lineWidth = lw; c.strokeStyle = ink; c.lineJoin = 'round'; c.stroke(); }
}
export function line(c: C2, pts: P2[], lw: number, col = INK) { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]); c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
/** a brush stroke that swells in the middle and tapers at its tips */
export function brush(c: C2, a: P2, m: P2, b: P2, w: number, col = INK, tip = 0.25) {
  const N = 14, L: P2[] = [], R: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t, x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1];
    const dx = 2 * u * (m[0] - a[0]) + 2 * t * (b[0] - m[0]), dy = 2 * u * (m[1] - a[1]) + 2 * t * (b[1] - m[1]), l = Math.hypot(dx, dy) || 1;
    const h = (w / 2) * (tip + (1 - tip) * Math.pow(Math.sin(Math.PI * t), 0.6));
    L.push([x - (dy / l) * h, y + (dx / l) * h]); R.push([x + (dy / l) * h, y - (dx / l) * h]);
  }
  c.beginPath(); c.moveTo(...L[0]); L.forEach((p) => c.lineTo(...p)); R.reverse().forEach((p) => c.lineTo(...p)); c.closePath();
  c.fillStyle = col; c.fill(); if (col.startsWith('rgba')) return; c.lineWidth = w * 0.22; c.strokeStyle = col; c.lineJoin = 'round'; c.stroke();
}
export const lg = (c: C2, x0: number, y0: number, x1: number, y1: number, st: [number, string][]) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, s]) => g.addColorStop(o, s)); return g; };
export const rg = (c: C2, x: number, y: number, r0: number, r1: number, st: [number, string][], x1 = x, y1 = y) => { const g = c.createRadialGradient(x, y, r0, x1, y1, r1); st.forEach(([o, s]) => g.addColorStop(o, s)); return g; };

// ---------- limbs: one ink stroke through the joint, never a sharp corner ----------
function limb(c: C2, a: P2, b: P2, l1: number, l2: number, bend: number, w: number, round = 0.5): P2 {
  let dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-4; const M = (l1 + l2) * 0.992;
  const tip: P2 = L > M ? [a[0] + (dx / L) * M, a[1] + (dy / L) * M] : b; dx = tip[0] - a[0]; dy = tip[1] - a[1]; L = Math.max(0.12, Math.hypot(dx, dy));
  const m = clamp((l1 * l1 + L * L - l2 * l2) / (2 * L), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * Math.sign(bend || 1) * Math.min(1, Math.abs(bend || 1));
  const j: P2 = [a[0] + (dx / L) * m - (dy / L) * h, a[1] + (dy / L) * m + (dx / L) * h];
  const p1: P2 = [mix(j[0], a[0], round * 0.55), mix(j[1], a[1], round * 0.55)], p2: P2 = [mix(j[0], tip[0], round * 0.55), mix(j[1], tip[1], round * 0.55)];
  c.beginPath(); c.moveTo(...a); c.lineTo(...p1); c.quadraticCurveTo(j[0], j[1], p2[0], p2[1]); c.lineTo(...tip);
  c.lineWidth = w; c.strokeStyle = LIMB; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  // a thin warm light along one side keeps the stick from reading as a hole
  c.save(); c.translate(-w * 0.2, -w * 0.06); c.lineWidth = w * 0.2; c.strokeStyle = 'rgba(150,104,104,0.36)'; if (clampLook.on) { c.translate(w * 0.2, w * 0.06); c.translate(-w * 0.16, -w * 0.10); c.lineWidth = w * 0.12; c.strokeStyle = 'rgba(150,136,146,0.55)'; } c.stroke(); c.restore();
  return tip;
}

// ---------- the head ----------
const headPath = (c: C2, s = 1, ox = 0, oy = 0) => { // a hand-drawn ball: a touch flat on the crown, fuller at the lower right
  const p = (x: number, y: number): P2 => [x * s + ox, y * s + oy];
  c.moveTo(...p(0.0, -0.475)); c.bezierCurveTo(...p(0.285, -0.482), ...p(0.505, -0.268), ...p(0.503, 0.012));
  c.bezierCurveTo(...p(0.5, 0.292), ...p(0.272, 0.482), ...p(-0.012, 0.478)); c.bezierCurveTo(...p(-0.292, 0.474), ...p(-0.498, 0.262), ...p(-0.5, -0.01));
  c.bezierCurveTo(...p(-0.502, -0.282), ...p(-0.268, -0.47), ...p(0.0, -0.475));
};
function drawHead(c: C2, w: Who, f: Face, hat: Pose['hat']) {
  if (clampLook.on && w.look2) { drawHead2(c, w.look2, f, hat, w.hat); return; }
  // the ink: a slightly bigger ball pushed down and right, so the line is thin at the crown and heavy at the chin
  c.beginPath(); headPath(c, 1.098, 0.008, 0.012); c.closePath(); c.fillStyle = INK; c.fill();
  c.save(); c.beginPath(); headPath(c); c.closePath(); c.clip();
  c.fillStyle = rg(c, -0.1, -0.14, 0.05, 0.74, [[0, '#ffffff'], [0.58, '#fefcfd'], [0.78, '#f1e8f4'], [1, '#cdbddb']]); c.fillRect(-0.6, -0.6, 1.2, 1.2);
  w.hair?.(c);
  c.restore();
  drawFace(c, f, w);
  if (w.hat && !hat?.gone) { c.save(); c.translate(0, -(hat?.up ?? 0) - 0.045); c.translate(0, -0.2); c.rotate(hat?.tilt ?? 0); c.translate(0, 0.2); w.hat(c); c.restore(); }
  if (f.sweat) drop(c, -0.36, -0.2 + 0.1 * (f.sweat % 1), 0.075);
}
export function drop(c: C2, x: number, y: number, r: number) {
  c.save(); c.translate(x, y); shape(c, () => { c.moveTo(0, -r * 1.9); c.bezierCurveTo(r * 0.5, -r * 0.9, r, -r * 0.4, r, r * 0.15); c.arc(0, r * 0.15, r, 0, Math.PI); c.bezierCurveTo(-r, -r * 0.4, -r * 0.5, -r * 0.9, 0, -r * 1.9); },
    lg(c, 0, -r * 1.8, 0, r, [[0, '#d8f2ff'], [0.5, '#8fd0f7'], [1, '#4f9fe0']]), r * 0.3, '#27537f');
  c.beginPath(); c.ellipse(-r * 0.35, r * 0.1, r * 0.17, r * 0.38, 0.3, 0, 7); c.fillStyle = '#fff'; c.fill(); c.restore();
}
function drawFace(c: C2, f: Face, w: Who) {
  const dx = f.dx ?? 0.05, dy = (f.dy ?? 0) + (w.hat ? 0.05 : 0), ex = 0.152, ey = -0.035 + dy, L = f.look ?? [0, 0], br = f.brow ?? 0, bu = f.browUp ?? 0;
  c.save(); c.translate(dx, 0);
  if (f.blush) for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.25, ey + 0.125, 0.085, 0.052, 0, 0, 7); c.fillStyle = 'rgba(255,120,120,0.34)'; c.fill(); }
  w.marks?.(c);
  const eyes = f.blink && (f.eyes === 'lid' || f.eyes === 'open' || f.eyes === 'side') ? 'blink' : f.eyes;
  for (const s of [-1, 1]) {
    const x = s * ex * (1 - 0.35 * Math.abs(dx) * (s * dx > 0 ? 1 : 0)), near = 1 - 0.12 * (s * dx > 0 ? 1 : 0) * clamp(Math.abs(dx) * 8);
    c.save(); c.translate(x, ey); c.scale(near, 1);
    if (eyes === 'lid' || eyes === 'side') {
      const px = eyes === 'side' ? 0.026 : L[0] * 0.03;
      c.save(); c.beginPath(); c.rect(-0.2, -0.018, 0.4, 0.3); c.clip(); c.beginPath(); c.ellipse(px, 0.0, 0.05, 0.075, 0, 0, 7); c.fillStyle = INK; c.fill(); c.restore();
      brush(c, [-0.088, -0.012], [0, -0.026], [0.088, -0.014], 0.036, INK, 0.7);
      c.beginPath(); c.arc(px - 0.017, 0.022, 0.0125, 0, 7); c.fillStyle = '#fff'; c.fill();
    } else if (eyes === 'open') {
      c.beginPath(); c.ellipse(L[0] * 0.03, L[1] * 0.03, 0.05, 0.08, 0, 0, 7); c.fillStyle = INK; c.fill();
      c.beginPath(); c.ellipse(L[0] * 0.03 - 0.016, L[1] * 0.03 - 0.03, 0.016, 0.022, 0, 0, 7); c.fillStyle = '#fff'; c.fill();
    } else if (eyes === 'ring') {
      c.beginPath(); c.arc(0, 0, 0.112, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.031; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.arc(L[0] * 0.045, L[1] * 0.045, 0.034, 0, 7); c.fillStyle = INK; c.fill();
    } else if (eyes === 'happy') brush(c, [-0.085, 0.03], [0, -0.1], [0.085, 0.03], 0.04, INK, 0.45);
    else if (eyes === 'blink') brush(c, [-0.08, 0.012], [0, 0.035], [0.08, 0.012], 0.034, INK, 0.5);
    else { brush(c, [-0.07 * s, -0.055], [0.01 * s, -0.02], [0.065 * s * -1 * -1, 0.0], 0.036, INK, 0.5); brush(c, [-0.07 * s * 1, 0.055], [0.01 * s, 0.02], [0.065 * s, 0.0], 0.036, INK, 0.5); }
    c.restore();
    // the brow: + = worried (inner end up), − = cross
    const by = ey - (f.eyes === 'ring' ? 0.185 : 0.128) - bu * 0.05, k = br * 0.055;
    brush(c, [x - s * 0.078, by - k], [x + s * 0.0, by - 0.03 - 0.3 * Math.abs(k)], [x + s * 0.09, by + k + 0.012], 0.046, INK, 0.35);
  }
  mouth(c, f, 0.215 + dy * 0.75, w);
  c.restore();
}
function mouth(c: C2, f: Face, y: number, w: Who) {
  c.save(); c.translate(0.005, y);
  const DARK = '#4a1420', st = !!w.stache;
  const open = (path: () => void, tongue: number, teeth: boolean) => {
    c.save(); c.beginPath(); path(); c.closePath(); c.fillStyle = DARK; c.fill(); c.clip();
    if (tongue) { c.beginPath(); c.ellipse(0.0, 0.1, 0.085 * tongue, 0.055 * tongue, 0, 0, 7); c.fillStyle = '#e5606f'; c.fill(); }
    if (teeth) { c.fillStyle = '#fff'; c.fillRect(-0.3, -0.12, 0.6, 0.085); }
    c.restore(); c.beginPath(); path(); c.closePath(); c.lineWidth = 0.032; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
  };
  switch (f.mouth) {
    case 'line': brush(c, [-0.065, 0.0], [0, 0.006], [0.065, -0.004], 0.034, INK, 0.5); break;
    case 'smirk': brush(c, [-0.055, 0.012], [0.02, 0.045], [0.082, -0.022], 0.034, INK, 0.45); break;
    case 'smile': brush(c, [-0.1, -0.02], [0, 0.085], [0.1, -0.02], 0.034, INK, 0.45); break;
    case 'grin': case 'teeth': {
      const P = () => { c.moveTo(-0.16, -0.045); c.quadraticCurveTo(0, f.mouth === 'grin' ? 0.02 : -0.06, 0.16, -0.045); c.quadraticCurveTo(0.14, 0.105, 0, 0.11); c.quadraticCurveTo(-0.14, 0.105, -0.16, -0.045); };
      shape(c, P, '#fff', 0.03); c.save(); c.beginPath(); P(); c.clip(); for (const x of [-0.08, 0, 0.08]) line(c, [[x, -0.06], [x * 0.9, 0.12]], 0.014); line(c, [[-0.16, 0.035], [0.16, 0.035]], 0.014); c.restore(); break;
    }
    case 'laugh': case 'yum': open(() => { c.moveTo(-0.14, -0.045); c.quadraticCurveTo(0, -0.02, 0.14, -0.045); c.bezierCurveTo(0.14, 0.09, 0.07, 0.155, 0, 0.155); c.bezierCurveTo(-0.07, 0.155, -0.14, 0.09, -0.14, -0.045); }, 1, false); break;
    case 'o': c.beginPath(); c.ellipse(0, 0.015, 0.042, 0.052, 0, 0, 7); c.fillStyle = DARK; c.fill(); c.lineWidth = 0.028; c.strokeStyle = INK; c.stroke(); break;
    case 'O': open(() => { c.ellipse(0, 0.045, 0.092, 0.115, 0, 0, 7); }, 0.9, false); break;
    case 'wobble': c.beginPath(); c.moveTo(-0.11, 0.02); c.bezierCurveTo(-0.075, -0.05, -0.045, -0.03, -0.02, 0.012); c.bezierCurveTo(0.005, 0.05, 0.03, 0.0, 0.05, -0.012); c.bezierCurveTo(0.075, -0.025, 0.095, 0.0, 0.112, 0.03); c.lineWidth = 0.032; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); break;
    case 'chew': { const k = f.cheek ?? 1; // a mouthful: one cheek bulges, the lips are pressed
      c.beginPath(); c.ellipse(0.15, -0.005, 0.115 * k, 0.1 * k, 0, 0, 7); c.fillStyle = '#fff6f4'; c.fill(); brush(c, [0.2, 0.09 * k], [0.285, 0.03], [0.235, -0.075 * k], 0.026, INK, 0.3);
      brush(c, [-0.065, 0.025], [-0.01, 0.05], [0.05, 0.02], 0.036, INK, 0.5); break; }
  }
  if (st) { c.save(); c.translate(0, -0.062 + (f.mouth === 'O' ? -0.045 : f.mouth === 'laugh' || f.mouth === 'yum' || f.mouth === 'grin' ? -0.03 : 0)); w.stache!(c); c.restore(); }
  c.restore();
}

// ---------- the body: a capsule a little fuller at the bottom ----------
export const bodyPath = (c: C2, W: number, H: number, g = 0) => { // hips at y = 0 (its lowest point), the neck end at −H
  const b = W / 2 + g, t = W * 0.4 + g, r = W * 0.44;
  c.moveTo(-b, -r); c.bezierCurveTo(-b, -r * 0.18 + g, -b * 0.55, g, 0, g); c.bezierCurveTo(b * 0.55, g, b, -r * 0.18 + g, b, -r);
  c.bezierCurveTo(b * 1.01, -H * 0.6, t * 1.04, -H * 0.72, t, -H * 0.84); c.bezierCurveTo(t * 0.96, -H - g, -t * 0.96, -H - g, -t, -H * 0.84); c.bezierCurveTo(-t * 1.04, -H * 0.72, -b * 1.01, -H * 0.6, -b, -r);
};
/** the round of the body: a soft light band on the left, the shade on the right and at the hem, over whatever the clothes are */
function bodyLight(c: C2, W: number, H: number) {
  c.save(); if (clampLook.on && clampLook.sun > 0) c.scale(-1, 1); // drawn for light from the left
  c.fillStyle = lg(c, -W / 2, 0, W / 2, 0, [[0, 'rgba(40,16,60,0.26)'], [0.13, 'rgba(40,16,60,0)'], [0.62, 'rgba(40,16,60,0)'], [1, 'rgba(40,16,60,0.42)']]); c.fillRect(-W, -H * 1.2, W * 2, H * 1.4);
  c.fillStyle = lg(c, 0, -0.34, 0, 0.02, [[0, 'rgba(40,16,60,0)'], [1, 'rgba(40,16,60,0.32)']]); c.fillRect(-W, -0.34, W * 2, 0.5);
  c.fillStyle = lg(c, 0, -H, 0, -H + 0.26, [[0, 'rgba(40,16,60,0.34)'], [1, 'rgba(40,16,60,0)']]); c.fillRect(-W, -H * 1.2, W * 2, H * 0.6); // under the chin
  c.save(); c.globalAlpha = 0.5; c.beginPath(); c.moveTo(-W * 0.335, -H * 0.84); c.quadraticCurveTo(-W * 0.45, -H * 0.55, -W * 0.4, -H * 0.24); c.lineWidth = clampLook.on ? 0.022 : 0.045; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineCap = 'round'; c.stroke(); c.restore(); c.restore();
}

export function drawToon(c: C2, w: Who, p: Pose, f: Face, held: Held[] = []) {
  LIMB = clampLook.on ? '#231922' : '#35222b';
  const W = w.bodyW ?? 0.84, H = w.bodyH ?? 1.12, hip: P2 = [p.hip[0], -p.hip[1]], y = (q: P2): P2 => [q[0], -q[1]];
  const rot = (x: number, yy: number): P2 => [hip[0] + x * Math.cos(p.lean) - yy * Math.sin(p.lean), hip[1] + x * Math.sin(p.lean) + yy * Math.cos(p.lean)];
  const AW = clampLook.on ? 0.082 : 0.074, LW = clampLook.on ? 0.08 : 0.07;
  const foot = (ank: P2, a: number) => { c.save(); c.translate(...ank); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.03, 0.012, 0.19, 0.006); c.lineWidth = LW * 1.12; c.strokeStyle = LIMB; c.lineCap = 'round'; c.stroke(); c.restore(); };
  const arm = (side: 'R' | 'L') => {
    const sh = rot(side === 'R' ? -W * 0.36 : W * 0.36, -H * 0.79), h = y(side === 'R' ? p.handR : p.handL);
    const it = held.filter((e) => e.side === side);
    const tip = limb(c, sh, h, 0.6, 0.58, side === 'R' ? (p.bendR ?? 1) : (p.bendL ?? -1), AW, 0.8);
    const put = (e: Held) => { c.save(); c.translate(...tip); c.rotate(-e.ang); e.draw(c); c.restore(); };
    it.filter((e) => !e.front).forEach(put);
    c.beginPath(); c.arc(tip[0], tip[1], 0.088, 0, 7); c.fillStyle = LIMB; c.fill(); c.beginPath(); c.arc(tip[0] - 0.026, tip[1] - 0.03, 0.024, 0, 7); c.fillStyle = (clampLook.on ? 'rgba(150,136,146,0.45)' : 'rgba(170,122,120,0.6)'); c.fill();
    it.filter((e) => e.front).forEach(put);
  };
  c.save();
  if (p.armsBack) arm('L');
  // legs
  const hl = rot(0.15, -0.06), hr = rot(-0.15, -0.06);
  if (!w.skirt) { const a = limb(c, hl, y(p.footL), 0.72, 0.72, p.kneeL ?? -1, LW, 0.7); foot(a, p.toeL ?? 0); const b = limb(c, hr, y(p.footR), 0.72, 0.72, p.kneeR ?? -1, LW, 0.7); foot(b, p.toeR ?? 0); }
  // body
  c.save(); c.translate(...hip); c.rotate(p.lean);
  if (w.skirt) w.skirt(c);
  c.beginPath(); bodyPath(c, W, H, clampLook.on ? 0.062 : 0.052); c.closePath(); c.save(); c.translate(0.006, 0.006); c.fillStyle = INK; c.fill(); c.restore();
  c.save(); c.beginPath(); bodyPath(c, W, H); c.closePath(); c.clip(); w.body(c); bodyLight(c, W, H); c.restore();
  c.restore();
  if (!p.armsBack) arm('L');
  arm('R');
  // head
  const nk = rot(0, -H * 0.9), h = p.head ?? {}, ta = p.lean * 0.75 + (h.tilt ?? 0);
  c.save(); c.translate(nk[0] + (h.dx ?? 0), nk[1] - (h.dy ?? 0)); c.rotate(ta); c.translate(0, -0.43); drawHead(c, w, f, p.hat); c.restore();
  // a hand that reaches the face goes over it
  for (const e of held) if (e.front) { /* drawn with its arm; the caller asks for armOver when it must cover the head */ }
  c.restore();
}
/** redraw one arm over the head (eating, pointing past the face) */
export function drawArmOver(c: C2, w: Who, p: Pose, side: 'R' | 'L', held: Held[] = []) {
  const W = w.bodyW ?? 0.84, H = w.bodyH ?? 1.12, hip: P2 = [p.hip[0], -p.hip[1]];
  const rot = (x: number, yy: number): P2 => [hip[0] + x * Math.cos(p.lean) - yy * Math.sin(p.lean), hip[1] + x * Math.sin(p.lean) + yy * Math.cos(p.lean)];
  const sh = rot(side === 'R' ? -W * 0.36 : W * 0.36, -H * 0.79), q = side === 'R' ? p.handR : p.handL;
  const tip = limb(c, sh, [q[0], -q[1]], 0.6, 0.58, side === 'R' ? (p.bendR ?? 1) : (p.bendL ?? -1), 0.074, 0.8);
  for (const e of held.filter((x) => x.side === side)) { c.save(); c.translate(...tip); c.rotate(-e.ang); e.draw(c); c.restore(); }
  c.beginPath(); c.arc(tip[0], tip[1], 0.088, 0, 7); c.fillStyle = LIMB; c.fill(); c.beginPath(); c.arc(tip[0] - 0.026, tip[1] - 0.03, 0.024, 0, 7); c.fillStyle = (clampLook.on ? 'rgba(150,136,146,0.45)' : 'rgba(170,122,120,0.6)'); c.fill();
}
