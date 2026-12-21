/* The horse: a cream milk-cart horse in full gallop, seen from the side, drawn like the people (heavy ink, flat clean fills, ring eyes). Units D, x right (he runs right), y up. */
import {brush, C2, drop, INK, lg, line, P2, rg, shape} from './toon';
const TAU = Math.PI * 2;
const COAT = '#fff4e2', SHADE = '#d9bfae', MANE = '#6a3520', MANE2 = '#96522d', HOOF = '#4a3038';
type Leg = {hip: P2; l: [number, number, number]; w: [number, number, number, number]; far?: boolean; front?: boolean};
/** a leg as three tapering bones: thigh, cannon, hoof */
function leg(c: C2, g: Leg, a1: number, a2: number, a3: number) {
  const p: P2[] = [[g.hip[0], -g.hip[1]]]; const A = [a1, a2, a3];
  for (let i = 0; i < 3; i++) { const q = p[i]; p.push([q[0] + Math.sin(A[i]) * g.l[i], q[1] + Math.cos(A[i]) * g.l[i]]); }
  const col = g.far ? '#cfae9f' : COAT;
  const side = (i: number, s: number, ex: number): P2 => { const a = A[Math.min(i, 2)], b = A[Math.max(0, i - 1)], m = i === 0 ? a : i === 3 ? A[2] : (a + b) / 2; return [p[i][0] + Math.cos(m) * s * (g.w[i] / 2 + ex), p[i][1] - Math.sin(m) * s * (g.w[i] / 2 + ex)]; };
  const path = (ex: number) => { c.beginPath(); const L = [0, 1, 2, 3].map((i) => side(i, -1, ex)), R = [3, 2, 1, 0].map((i) => side(i, 1, ex)); c.moveTo(...L[0]); for (let i = 1; i < 4; i++) c.lineTo(...L[i]); R.forEach((q) => c.lineTo(...q)); c.closePath(); };
  path(0); c.lineJoin = 'round'; c.lineWidth = 0.12; c.strokeStyle = INK; c.stroke(); c.fillStyle = col; c.fill();
  // hoof
  const e = p[3], h = A[2]; c.save(); c.translate(e[0], e[1]); c.rotate(-h); shape(c, () => { c.moveTo(-0.095, -0.05); c.lineTo(0.095, -0.05); c.lineTo(0.16, 0.13); c.quadraticCurveTo(0.02, 0.17, -0.12, 0.13); }, g.far ? '#38232b' : HOOF, 0.05); c.restore();
}
/** ph = the gallop's phase (1 = a full bound). Returns nothing: the card's bob and pitch are drawn here too. */
export function drawHorse(c: C2, ph: number, o: {scare?: number; look?: number; sweat?: number; blanket?: string} = {}) {
  const s = (k: number, a = 1) => Math.sin(TAU * (ph + k)) * a, bob = 0.13 * Math.sin(TAU * ph + 0.6), pitch = 0.085 * Math.sin(TAU * ph + 2.2), sc = o.scare ?? 1;
  c.save(); c.translate(0, -bob); c.rotate(pitch); // y down from here
  const Y = -1.72; // the barrel's middle
  // legs: the hind pair swings together, the front pair a little later; the lower bones fold on the way forward
  const hind = (k: number): [number, number, number] => { const a = 0.15 + s(k, 0.78), f = Math.max(0, Math.cos(TAU * (ph + k))) * 1.15; return [a + 0.12, a - 0.42 - f, a - 0.05 - f * 1.2]; };
  const fore = (k: number): [number, number, number] => { const a = 0.05 + s(k, 0.92), f = Math.max(0, Math.cos(TAU * (ph + k))) * 1.35; return [a + 0.1, a - 0.08 - f, a + 0.0 - f * 1.35]; };
  const H = (far: boolean): Leg => ({hip: [far ? -0.86 : -1.02, 1.62], l: [0.66, 0.62, 0.2], w: [0.52, 0.24, 0.15, 0.15], far}), Fr = (far: boolean): Leg => ({hip: [far ? 0.98 : 0.8, 1.56], l: [0.62, 0.58, 0.2], w: [0.4, 0.21, 0.14, 0.15], far});
  leg(c, H(true), ...hind(0.1)); leg(c, Fr(true), ...fore(0.52));
  // tail: a flag of three locks streaming behind
  for (const [i, col] of [[0, MANE], [1, MANE2], [2, MANE]] as [number, string][]) { const w = 0.16 * Math.sin(TAU * (ph * 1 + i * 0.12)); shape(c, () => { c.moveTo(-1.32, Y - 0.34 + i * 0.05); c.bezierCurveTo(-1.8, Y - 0.72 + i * 0.12 + w, -2.15, Y - 0.35 + i * 0.16 - w, -2.55 + i * 0.12, Y - 0.42 + i * 0.26 + w); c.bezierCurveTo(-2.1, Y - 0.1 + i * 0.14, -1.7, Y - 0.2 + i * 0.13, -1.3, Y - 0.06 + i * 0.05); }, col, 0.055); }
  // the neck and the barrel in one outline
  const nod = 0.1 * Math.sin(TAU * ph + 1.4), hx = 1.72 + nod * 0.6, hy = Y - 1.2 + nod;
  const bodyP = () => {
    c.moveTo(-1.4, Y - 0.05); c.bezierCurveTo(-1.42, Y - 0.62, -0.95, Y - 0.66, -0.45, Y - 0.55); c.bezierCurveTo(0.0, Y - 0.46, 0.35, Y - 0.52, 0.62, Y - 0.66);
    c.bezierCurveTo(0.95, Y - 0.86, 1.1, hy - 0.05, hx - 0.38, hy - 0.22); c.lineTo(hx + 0.2, hy + 0.3); c.bezierCurveTo(1.55, Y - 0.6, 1.42, Y - 0.32, 1.3, Y + 0.05);
    c.bezierCurveTo(1.2, Y + 0.5, 0.75, Y + 0.56, 0.3, Y + 0.5); c.bezierCurveTo(-0.2, Y + 0.42, -0.6, Y + 0.34, -0.9, Y + 0.42); c.bezierCurveTo(-1.25, Y + 0.46, -1.4, Y + 0.3, -1.4, Y - 0.05);
  };
  c.beginPath(); bodyP(); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 0.13; c.strokeStyle = INK; c.stroke();
  c.fillStyle = lg(c, 0, Y - 0.8, 0, Y + 0.52, [[0, '#ffffff'], [0.45, COAT], [0.8, '#efd9c6'], [1, SHADE]]); c.fill();
  c.save(); c.beginPath(); bodyP(); c.clip();
  for (const [x, y, r] of [[-0.98, -0.28, 0.13], [-0.72, -0.4, 0.08], [-1.1, 0.02, 0.09], [-0.76, -0.12, 0.1], [0.92, -0.42, 0.08], [1.06, -0.2, 0.1], [0.8, -0.18, 0.06]]) { c.beginPath(); c.ellipse(x, Y + y, r, r * 0.8, 0.4, 0, 7); c.fillStyle = 'rgba(214,168,140,0.55)'; c.fill(); }
  // the harness: a red collar and a girth with a brass ring
  c.beginPath(); c.moveTo(-0.32, Y - 0.8); c.quadraticCurveTo(-0.18, Y, -0.34, Y + 0.7); c.lineTo(0.3, Y + 0.7); c.quadraticCurveTo(0.42, Y, 0.26, Y - 0.8); c.closePath(); c.fillStyle = lg(c, 0, Y - 0.6, 0, Y + 0.5, [[0, '#ff6a50'], [0.4, o.blanket ?? '#dd3a2b'], [1, '#93202a']]); c.fill(); c.lineWidth = 0.05; c.strokeStyle = INK; c.stroke();
  c.lineWidth = 0.045; c.strokeStyle = '#ffcf52'; c.beginPath(); c.moveTo(-0.23, Y - 0.8); c.quadraticCurveTo(-0.1, Y, -0.25, Y + 0.7); c.moveTo(0.2, Y - 0.8); c.quadraticCurveTo(0.33, Y, 0.19, Y + 0.7); c.stroke();
  c.restore();
  brush(c, [-1.2, Y - 0.33], [-0.95, Y - 0.56], [-0.5, Y - 0.45], 0.06, 'rgba(255,255,255,0.9)', 0.2);
  leg(c, H(false), ...hind(0)); leg(c, Fr(false), ...fore(0.4));
  // cover the hips' upper edge so the near legs grow out of the body
  c.save(); c.beginPath(); c.ellipse(-1.0, Y + 0.02, 0.33, 0.36, 0, 0, 7); c.fillStyle = '#fdf0df'; c.fill(); c.beginPath(); c.ellipse(0.82, Y + 0.05, 0.25, 0.32, 0, 0, 7); c.fillStyle = '#fcefde'; c.fill(); c.restore();
  brush(c, [-0.68, Y - 0.08], [-0.62, Y + 0.16], [-0.76, Y + 0.36], 0.036, INK, 0.2); brush(c, [0.56, Y + 0.02], [0.54, Y + 0.2], [0.62, Y + 0.38], 0.034, INK, 0.2);
  // mane: locks blown back from the crest
  for (let i = 0; i < 6; i++) { const t = i / 5, x = 0.55 + t * 0.82, y = Y - 0.62 - t * 0.98 + nod * t, w = 0.1 * Math.sin(TAU * (ph + i * 0.13)); shape(c, () => { c.moveTo(x + 0.17, y - 0.12); c.bezierCurveTo(x - 0.1, y - 0.3 + w, x - 0.38, y - 0.12 - w, x - 0.62, y - 0.22 + w); c.bezierCurveTo(x - 0.4, y + 0.08, x - 0.15, y + 0.12, x + 0.06, y + 0.2); }, i % 2 ? MANE2 : MANE, 0.05); }
  // the head: a long soft wedge
  c.save(); c.translate(hx, hy); c.rotate(0.5 + nod * 0.4);
  shape(c, () => { c.moveTo(-0.3, -0.3); c.quadraticCurveTo(-0.34, -0.66, -0.14, -0.74); c.quadraticCurveTo(-0.02, -0.56, -0.08, -0.32); }, '#efd9c6', 0.055);
  shape(c, () => { c.moveTo(-0.36, -0.2); c.bezierCurveTo(-0.3, -0.42, 0.0, -0.44, 0.22, -0.34); c.bezierCurveTo(0.5, -0.24, 0.72, -0.2, 0.92, -0.16); c.bezierCurveTo(1.12, -0.1, 1.12, 0.18, 0.94, 0.22); c.bezierCurveTo(0.76, 0.26, 0.56, 0.24, 0.4, 0.28); c.bezierCurveTo(0.1, 0.36, -0.3, 0.3, -0.36, -0.2); }, lg(c, 0, -0.4, 0, 0.34, [[0, '#ffffff'], [0.5, COAT], [1, SHADE]]), 0.065);
  shape(c, () => { c.moveTo(0.74, -0.18); c.bezierCurveTo(1.1, -0.18, 1.2, 0.2, 0.94, 0.22); c.bezierCurveTo(0.84, 0.23, 0.78, 0.23, 0.72, 0.235); c.quadraticCurveTo(0.64, 0.02, 0.74, -0.18); }, '#e9a9a0', 0.045);
  c.beginPath(); c.ellipse(0.98, -0.03, 0.03, 0.045, 0.3, 0, 7); c.fillStyle = INK; c.fill();
  // the jaw drops: big teeth
  if (sc > 0.3) { c.save(); c.translate(0.66, 0.2); shape(c, () => { c.moveTo(-0.16, 0.02); c.quadraticCurveTo(0.08, 0.06, 0.3, -0.02); c.quadraticCurveTo(0.3, 0.2 * sc + 0.05, 0.12, 0.24 * sc + 0.03); c.quadraticCurveTo(-0.1, 0.24 * sc, -0.16, 0.02); }, '#4a1420', 0.045); c.fillStyle = '#fff'; for (const x of [-0.02, 0.08, 0.18]) { c.fillRect(x, 0.035, 0.085, 0.07); } line(c, [[-0.05, 0.11], [0.28, 0.09]], 0.018); for (const x of [0.07, 0.17]) line(c, [[x, 0.03], [x, 0.1]], 0.016); c.restore(); }
  // bridle
  c.lineWidth = 0.05; c.strokeStyle = '#c8322b'; c.beginPath(); c.moveTo(0.58, -0.235); c.quadraticCurveTo(0.5, 0.02, 0.58, 0.24); c.moveTo(0.55, -0.02); c.quadraticCurveTo(0.2, 0.08, -0.27, -0.3); c.stroke(); shape(c, () => c.arc(0.53, 0.0, 0.05, 0, 7), '#ffcf52', 0.024);
  // the eyes: two big rings, one peeking over the brow
  for (const [x, y, r] of [[0.27, -0.33, 0.15], [0.06, -0.2, 0.185]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.048; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(x + (o.look ?? -0.06), y + 0.01, 0.05, 0, 7); c.fillStyle = INK; c.fill(); }
  brush(c, [-0.14, -0.42], [0.0, -0.52], [0.13, -0.47], 0.06, INK, 0.3); brush(c, [0.24, -0.56], [0.34, -0.6], [0.44, -0.53], 0.05, INK, 0.3);
  // forelock and the near ear
  shape(c, () => { c.moveTo(-0.34, -0.3); c.quadraticCurveTo(-0.5, -0.62, -0.36, -0.8); c.quadraticCurveTo(-0.16, -0.62, -0.14, -0.36); }, rg(c, -0.33, -0.55, 0.02, 0.25, [[0, '#e9a9a0'], [0.5, COAT], [1, COAT]]), 0.055);
  shape(c, () => { c.moveTo(-0.14, -0.36); c.bezierCurveTo(-0.24, -0.62, -0.5, -0.72, -0.78, -0.66); c.bezierCurveTo(-0.6, -0.56, -0.5, -0.44, -0.4, -0.24); }, MANE2, 0.05);
  if (o.sweat) { drop(c, -0.45 - 0.5 * (o.sweat % 1), -0.75 - 0.25 * (o.sweat % 1), 0.085); drop(c, 0.25 - 0.8 * ((o.sweat + 0.5) % 1), -0.8 - 0.35 * ((o.sweat + 0.5) % 1), 0.07); }
  c.restore(); c.restore();
}
