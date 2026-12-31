/**
 * People as clean 2D vector figures, drawn anew from their pose on every frame.
 *   drawToon(c, who, pose, face, held)
 * A pose is given with y up and the ground at 0; a figure is about 3.3 units tall and its head 1 unit wide. Inside the parts y points down.
 */
import { Boots, ankle, boot, facing, foot } from './feet';
import { drawHead, Look } from './head';

export type C2 = CanvasRenderingContext2D;
export type P2 = [number, number];
export const INK = '#2b1a24';
export const LIMB = '#231922';
/** scene.json "look": { "bold": true }: head and body have a heavier outline, and the bright rim lies inside it; limbs stay thin */
export const STYLE = { bold: false, rim: '#ffc27a' };
/** the side the light comes from in the drawing: -1 left, +1 right */
export const LIGHT: { sun: number; heads?: DOMMatrix[] } = { sun: -1 }; // heads: when it is a list, every head drawn says where it stands on the canvas
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export type Eyes = 'lid' | 'open' | 'ring' | 'happy' | 'squeeze' | 'side';
export type Mouth = 'line' | 'smirk' | 'smile' | 'grin' | 'laugh' | 'o' | 'O' | 'wobble' | 'chew' | 'teeth' | 'yum' | Said;
/** the five shapes of a speaking mouth: shut, wide open, broad with teeth, round, teeth on the lip */
export type Said = 'say_m' | 'say_a' | 'say_e' | 'say_u' | 'say_f';
export type Face = {
  turn?: number; // set by the yaw of a `firm` figure: hair, beard and hairline slide round the head, the back of it comes into view
  eyes: Eyes;
  mouth: Mouth;
  brow?: number;
  browUp?: number;
  dx?: number;
  dy?: number;
  look?: P2;
  blush?: boolean;
  sweat?: number;
  blink?: boolean;
  cheek?: number;
};
export type Pose = {
  hip: P2;
  lean: number;
  head?: { dx?: number; dy?: number; tilt?: number };
  handR: P2;
  handL: P2;
  bendR?: number;
  bendL?: number; // elbows: sign and size of the bend
  /** where the elbow is, seen from the shoulder [right, up], and 0..1 how much that counts; stride() sets it for who runs */
  elbowR?: [number, number, number];
  elbowL?: [number, number, number];
  footR: P2;
  footL: P2;
  kneeR?: number;
  kneeL?: number;
  toeR?: number;
  toeL?: number; // knees: sign of the bend; toes: > 0 pressed down, the heel is up
  turnR?: number;
  turnL?: number; // where a foot points: 1 right, -1 left, 0 at the viewer; left out: where the body points (`yaw`), both alike
  /** who sits: his legs come before the body; `sits` = 0..1, `thigh` and `shin` = their lengths as seen (a thigh that points at the viewer is short) */
  sits?: number;
  thigh?: number;
  hips?: number; // the legs begin this far to one side: who sits sideways
  shin?: number;
  /** who lies or sits in a bed: the height of the mattress in his own units. Nothing of him is drawn below it: he rests on it, he does not stand in it */
  rests?: number;
  hat?: { up?: number; tilt?: number; gone?: boolean; flop?: P2 }; // flop: where the tips of ruffled hair are, seen from the middle of the head
  /** loose cloth (scarf, cape): how far it blows to the right (< 0: left), how high it is lifted, and the phase of its waves */
  wind?: [number, number, number];
  armsBack?: boolean; // the left arm goes behind the body
  behind?: 'R' | 'L'; // this hand is behind his back, with what it holds, whichever way he looks
  /** which way he is turned: 0 to the viewer, 1 to the right, -1 to the left. Face, cap and buttons move over, shoulders and hips draw together */
  yaw?: number;
};
export type Who = {
  look: Look;
  body: (c: C2) => void;
  bodyW?: number;
  bodyH?: number;
  skirt?: (c: C2) => void;
  /** leather boots, see feet.ts; without them the plain foot */
  boots?: Boots;
  /** legs that stand straight with a clear knee and never bow like rubber: set it for every new cast */
  firm?: boolean;
  /** loose cloth: `behind` is drawn before the figure (a cape), `wear` over its body (the ends of a scarf); w = pose.wind */
  behind?: (c: C2, wind: [number, number, number]) => void;
  wear?: (c: C2, wind: [number, number, number]) => void;
  /** not a person at all but a thing that moves: drawn round its foot point, y down; `now` is what act() returns */
  thing?: (c: C2, now: any) => void;
  plain?: boolean; // without the bright rim
  /** one long garment from the shoulders to the feet: `body` paints it, down to y = 1.16 */
  robe?: boolean;
};
/** things in the hands: drawn in the hand's place, x along the direction given */
export type Held = { side: 'R' | 'L'; ang: number; draw: (c: C2) => void; front?: boolean };

// ---------- ink helpers (all in D units, y down inside the parts) ----------
export function shape(c: C2, path: () => void, fill: string | CanvasGradient, lw = 0.05, ink = INK) {
  c.beginPath();
  path();
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.lineWidth = lw;
    c.strokeStyle = ink;
    c.lineJoin = 'round';
    c.stroke();
  }
}
export function line(c: C2, pts: P2[], lw: number, col = INK) {
  c.beginPath();
  c.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
  c.lineWidth = lw;
  c.strokeStyle = col;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}
/** a brush stroke that swells in the middle and tapers at its tips */
export function brush(c: C2, a: P2, m: P2, b: P2, w: number, col = INK, tip = 0.25) {
  const N = 14,
    L: P2[] = [],
    R: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      u = 1 - t,
      x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0],
      y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1];
    const dx = 2 * u * (m[0] - a[0]) + 2 * t * (b[0] - m[0]),
      dy = 2 * u * (m[1] - a[1]) + 2 * t * (b[1] - m[1]),
      l = Math.hypot(dx, dy) || 1;
    const h = (w / 2) * (tip + (1 - tip) * Math.pow(Math.sin(Math.PI * t), 0.6));
    L.push([x - (dy / l) * h, y + (dx / l) * h]);
    R.push([x + (dy / l) * h, y - (dx / l) * h]);
  }
  c.beginPath();
  c.moveTo(...L[0]);
  L.forEach((p) => c.lineTo(...p));
  R.reverse().forEach((p) => c.lineTo(...p));
  c.closePath();
  c.fillStyle = col;
  c.fill();
  if (col.startsWith('rgba')) return;
  c.lineWidth = w * 0.22;
  c.strokeStyle = col;
  c.lineJoin = 'round';
  c.stroke();
}
export const lg = (c: C2, x0: number, y0: number, x1: number, y1: number, st: [number, string][]) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  st.forEach(([o, s]) => g.addColorStop(o, s));
  return g;
};
export const rg = (c: C2, x: number, y: number, r0: number, r1: number, st: [number, string][], x1 = x, y1 = y) => {
  const g = c.createRadialGradient(x, y, r0, x1, y1, r1);
  st.forEach(([o, s]) => g.addColorStop(o, s));
  return g;
};

/** the fine bright line along that edge of a dark stroke of width w which looks to the light (a bold figure has its other rim inside) */
export function edgeLight(c: C2, pts: P2[], w: number) {
  const s = LIGHT.sun,
    at = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-3);
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = 0.0095;
  c.strokeStyle = 'rgba(255,233,196,0.92)';
  c.beginPath();
  let last = 0;
  at.forEach((p, i) => {
    const [q, r] = [at[Math.max(0, i - 1)], at[Math.min(at.length - 1, i + 1)]],
      l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1,
      n: P2 = [-(r[1] - q[1]) / l, (r[0] - q[0]) / l],
      e = n[0] * s - n[1] * 0.8 > 0 ? 1 : -1,
      d = (w / 2 - 0.0132) * e;
    e === last ? c.lineTo(p[0] + n[0] * d, p[1] + n[1] * d) : c.moveTo(p[0] + n[0] * d, p[1] + n[1] * d);
    last = e;
  });
  c.stroke();
  c.restore();
}

// ---------- limbs: one ink stroke through the joint, never a sharp corner ----------
function limb(c: C2, a: P2, b: P2, l1: number, l2: number, bend: number, w: number, round = 0.5, out?: { knee?: P2 }, elbow?: [number, number, number]): P2 {
  let dx = b[0] - a[0],
    dy = b[1] - a[1],
    L = Math.hypot(dx, dy) || 1e-4;
  const M = (l1 + l2) * 0.992;
  const tip: P2 = L > M ? [a[0] + (dx / L) * M, a[1] + (dy / L) * M] : b;
  dx = tip[0] - a[0];
  dy = tip[1] - a[1];
  L = Math.max(0.12, Math.hypot(dx, dy));
  const m = clamp((l1 * l1 + L * L - l2 * l2) / (2 * L), -l1, l1),
    h = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * Math.sign(bend) * Math.min(1, Math.abs(bend));
  const j: P2 = [a[0] + (dx / L) * m - (dy / L) * h, a[1] + (dy / L) * m + (dx / L) * h];
  if (elbow) {
    j[0] = mix(j[0], a[0] + elbow[0], elbow[2]);
    j[1] = mix(j[1], a[1] - elbow[1], elbow[2]);
  }
  const p1: P2 = [mix(j[0], a[0], round * 0.55), mix(j[1], a[1], round * 0.55)],
    p2: P2 = [mix(j[0], tip[0], round * 0.55), mix(j[1], tip[1], round * 0.55)];
  if (out) out.knee = j;
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...p1);
  c.quadraticCurveTo(j[0], j[1], p2[0], p2[1]);
  c.lineTo(...tip);
  c.lineWidth = w;
  c.strokeStyle = LIMB;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
  // a thin warm light along one side keeps the stick from reading as a hole
  c.save();
  c.translate(-w * 0.16, -w * 0.1);
  c.lineWidth = w * 0.12;
  c.strokeStyle = 'rgba(150,136,146,0.55)';
  c.stroke();
  c.restore();
  if (STYLE.bold) {
    const P: P2[] = [a];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16,
        q = (e: 0 | 1) => (1 - u) ** 2 * p1[e] + 2 * u * (1 - u) * j[e] + u * u * p2[e];
      P.push([q(0), q(1)]);
    }
    edgeLight(c, [...P, tip], w);
  }
  return tip;
}

/**
 * Which way an elbow points. The elbow hangs: while the hand is low it stands out beside the ribs, as the pose says (`bend`);
 * once the hand is raised or stretched out to the side it lies BELOW the line from shoulder to hand, so that a frightened man's
 * arms make a U beside his head and never two wings above his shoulders. Between the two the arm is straight, nothing jumps.
 */
export function elbowSide(side: 'R' | 'L', sh: P2, hand: P2, bend?: number) {
  const own = side === 'R' ? -1 : 1,
    b = bend ?? -own,
    a = (Math.atan2(sh[1] - hand[1], (hand[0] - sh[0]) * own) * 180) / Math.PI, // 0 out to his side, 90 up, 180 across his chest, -90 down
    e = (x: number, y: number) => ((q) => q * q * (3 - 2 * q))(clamp((a - x) / (y - x), 0, 1)),
    raised = e(-48, -18) * (1 - e(118, 146));
  return mix(b, own * Math.abs(b), raised);
}

export function drop(c: C2, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  shape(
    c,
    () => {
      c.moveTo(0, -r * 1.9);
      c.bezierCurveTo(r * 0.5, -r * 0.9, r, -r * 0.4, r, r * 0.15);
      c.arc(0, r * 0.15, r, 0, Math.PI);
      c.bezierCurveTo(-r, -r * 0.4, -r * 0.5, -r * 0.9, 0, -r * 1.9);
    },
    lg(c, 0, -r * 1.8, 0, r, [
      [0, '#d8f2ff'],
      [0.5, '#8fd0f7'],
      [1, '#4f9fe0'],
    ]),
    r * 0.3,
    '#27537f',
  );
  c.beginPath();
  c.ellipse(-r * 0.35, r * 0.1, r * 0.17, r * 0.38, 0.3, 0, 7);
  c.fillStyle = '#fff';
  c.fill();
  c.restore();
}

// ---------- the body: a capsule a little fuller at the bottom ----------
export const bodyPath = (c: C2, W: number, H: number, g = 0) => {
  // hips at y = 0 (its lowest point), the neck end at −H
  const b = W / 2 + g,
    t = W * 0.4 + g,
    r = W * 0.44;
  c.moveTo(-b, -r);
  c.bezierCurveTo(-b, -r * 0.18 + g, -b * 0.55, g, 0, g);
  c.bezierCurveTo(b * 0.55, g, b, -r * 0.18 + g, b, -r);
  c.bezierCurveTo(b * 1.01, -H * 0.6, t * 1.04, -H * 0.72, t, -H * 0.84);
  c.bezierCurveTo(t * 0.96, -H - g, -t * 0.96, -H - g, -t, -H * 0.84);
  c.bezierCurveTo(-t * 1.04, -H * 0.72, -b * 1.01, -H * 0.6, -b, -r);
};
/** the outline of a long robe: the same shoulders, a hem just above the ground */
export const HEM = 1.13;
export const robePath = (c: C2, W: number, H: number, g = 0) => {
  const b = W / 2 + g,
    t = W * 0.4 + g,
    f = W * 0.6 + g;
  c.moveTo(-f, HEM + g);
  c.quadraticCurveTo(0, HEM + 0.12 + g, f, HEM + g);
  c.bezierCurveTo(f * 0.93, 0.5, b * 1.04, 0.05, b, -H * 0.4);
  c.bezierCurveTo(b * 0.97, -H * 0.62, t * 1.04, -H * 0.72, t, -H * 0.84);
  c.bezierCurveTo(t * 0.96, -H - g, -t * 0.96, -H - g, -t, -H * 0.84);
  c.bezierCurveTo(-t * 1.04, -H * 0.72, -b * 0.97, -H * 0.62, -b, -H * 0.4);
  c.bezierCurveTo(-b * 1.04, 0.05, -f * 0.93, 0.5, -f, HEM + g);
};
/** the round of the body: a soft light band on the left, the shade on the right and at the hem, over whatever the clothes are */
function bodyLight(c: C2, W: number, H: number, hem = 0) {
  c.save();
  if (LIGHT.sun > 0) c.scale(-1, 1); // drawn for light from the left
  c.fillStyle = lg(c, -W / 2, 0, W / 2, 0, [
    [0, 'rgba(40,16,60,0.26)'],
    [0.13, 'rgba(40,16,60,0)'],
    [0.62, 'rgba(40,16,60,0)'],
    [1, 'rgba(40,16,60,0.42)'],
  ]);
  c.fillRect(-W, -H * 1.2, W * 2, H * 1.4 + hem);
  c.fillStyle = lg(c, 0, hem - 0.34, 0, hem + 0.02, [
    [0, 'rgba(40,16,60,0)'],
    [1, 'rgba(40,16,60,0.32)'],
  ]);
  c.fillRect(-W, hem - 0.34, W * 2, 0.5);
  c.fillStyle = lg(c, 0, -H, 0, -H + 0.26, [
    [0, 'rgba(40,16,60,0.34)'],
    [1, 'rgba(40,16,60,0)'],
  ]);
  c.fillRect(-W, -H * 1.2, W * 2, H * 0.6); // under the chin
  c.save();
  c.globalAlpha = 0.5;
  c.beginPath();
  c.moveTo(-W * 0.335, -H * 0.84);
  c.quadraticCurveTo(-W * 0.45, -H * 0.55, -W * 0.4, -H * 0.24);
  c.lineWidth = 0.022;
  c.strokeStyle = 'rgba(255,255,255,0.85)';
  c.lineCap = 'round';
  c.stroke();
  c.restore();
  c.restore();
}

export function drawToon(c: C2, w: Who, p: Pose, f: Face, held: Held[] = []) {
  const W = w.bodyW ?? 0.84,
    H = w.bodyH ?? 1.12,
    hip: P2 = [p.hip[0], -p.hip[1]],
    y = (q: P2): P2 => [q[0], -q[1]];
  const rot = (x: number, yy: number): P2 => [
    hip[0] + x * Math.cos(p.lean) - yy * Math.sin(p.lean),
    hip[1] + x * Math.sin(p.lean) + yy * Math.cos(p.lean),
  ];
  const AW = 0.082,
    LW = 0.068;
  /** a leg, its foot or boot; the pose gives the place on the floor, the ankle stands over it */
  const leg = (hipJoint: P2, at: P2, knee: number, turn: number, pitch: number) => {
    const up = ankle(turn, pitch, w.boots, LW);
    const bent: { knee?: P2 } = {};
    const k = p.sits ?? 0,
      to: P2 = [at[0], -at[1] - up],
      thigh = 0.72 + ((p.thigh ?? 0.3) - 0.72) * k,
      shin = 0.72 + ((p.shin ?? Math.max(0.3, Math.hypot(to[0] - hipJoint[0], to[1] - hipJoint[1]) - thigh + 0.05)) - 0.72) * k;
    // firm legs: who stands has a leg as long as the way to the floor, a little bent; only a folded leg shows its whole length
    const way = Math.hypot(to[0] - hipJoint[0], to[1] - hipJoint[1]),
      q = clamp((way - 0.6) / 0.5, 0, 1),
      own = w.firm ? mix(0.72, Math.min(0.72, way * 0.514), (1 - k) * q * q * (3 - 2 * q)) : 0;
    const tip = own ? limb(c, hipJoint, to, own + thigh - 0.72, own + shin - 0.72, knee, LW, 0.42, bent) : limb(c, hipJoint, to, thigh, shin, knee, LW, 0.7, bent);
    if (w.boots) boot(c, tip, bent.knee!, turn, pitch, w.boots);
    else foot(c, tip, turn, pitch, LW, bent.knee);
  };
  const yaw = p.yaw ?? 0,
    thin = 1 - 0.45 * Math.abs(yaw),
    far = Math.abs(yaw) > 0.3 ? (yaw > 0 ? 'L' : 'R') : p.armsBack ? 'L' : ''; // the arm on the far side goes behind the body
  const arm = (side: 'R' | 'L') => {
    const sh = rot((side === 'R' ? -W * 0.36 : W * 0.36) * thin, -H * 0.79),
      h = y(side === 'R' ? p.handR : p.handL);
    const it = held.filter((e) => e.side === side);
    const tip = limb(c, sh, h, 0.6, 0.58, elbowSide(side, sh, h, side === 'R' ? p.bendR : p.bendL), AW, 0.8, undefined, side === 'R' ? p.elbowR : p.elbowL);
    const put = (e: Held) => {
      c.save();
      c.translate(...tip);
      c.rotate(-e.ang);
      e.draw(c);
      c.restore();
    };
    it.filter((e) => !e.front).forEach(put);
    c.beginPath();
    c.arc(tip[0], tip[1], 0.088, 0, 7);
    c.fillStyle = LIMB;
    c.fill();
    fist(c, tip);
    it.filter((e) => e.front).forEach(put);
  };
  const cloth = (f?: Who['wear']) => {
    if (!f) return;
    c.save();
    c.translate(...hip);
    c.rotate(p.lean);
    f(c, p.wind ?? [0, 0, 0]);
    c.restore();
  };
  c.save();
  if (p.rests !== undefined) {
    c.beginPath();
    c.rect(-9, -9, 18, 9 - p.rests);
    c.clip();
  }
  cloth(w.behind);
  if (far) arm(far);
  if (p.behind && p.behind !== far) arm(p.behind);
  // legs
  const legs = () => {
    if (w.skirt || w.robe || p.rests !== undefined) return;
    const hl = rot(0.15 * thin + (p.hips ?? 0), -0.06 - 0.09 * (p.sits ?? 0)),
      hr = rot(-0.15 * thin + (p.hips ?? 0), -0.06 - 0.09 * (p.sits ?? 0));
    const left = () => leg(hl, p.footL, p.kneeL ?? -1, p.turnL ?? facing(yaw, 1), p.toeL ?? 0);
    if (yaw >= -0.3) left();
    leg(hr, p.footR, p.kneeR ?? -1, p.turnR ?? facing(yaw, -1), p.toeR ?? 0);
    if (yaw < -0.3) left();
  };
  if ((p.sits ?? 0) < 0.5) legs();
  // body
  c.save();
  c.translate(...hip);
  c.rotate(p.lean);
  c.scale(1 - 0.07 * Math.abs(yaw), 1); // a body is a little narrower from the side
  if (w.skirt) w.skirt(c);
  if (w.robe) for (const x of [-0.17, 0.12]) foot(c, [x, HEM + 0.1], x < 0 ? -0.8 : 0.8, 0, LW);
  const outline = w.robe ? robePath : bodyPath;
  c.beginPath();
  outline(c, W, H, STYLE.bold ? 0.074 : 0.062);
  c.closePath();
  c.save();
  c.translate(0.006, 0.006);
  c.fillStyle = INK;
  c.fill();
  c.restore();
  c.save();
  c.beginPath();
  outline(c, W, H);
  c.closePath();
  c.clip();
  c.save();
  c.transform(1 - 0.22 * Math.abs(yaw), 0, 0, 1, 0.2 * W * yaw, 0); // the front of his clothes turns with him
  w.body(c);
  c.restore();
  if (w.robe) bodyLight(c, W * 1.18, H, HEM + 0.05);
  else bodyLight(c, W, H);
  c.restore();
  c.restore();
  if ((p.sits ?? 0) >= 0.5) legs();
  cloth(w.wear);
  for (const side of ['L', 'R'] as const) if (far !== side && p.behind !== side) arm(side);
  // head
  const nk = rot(0, -H * 0.9),
    h = p.head ?? {},
    ta = p.lean * 0.75 + (h.tilt ?? 0);
  c.save();
  c.translate(nk[0] + (h.dx ?? 0), nk[1] - (h.dy ?? 0));
  c.rotate(ta);
  c.translate(0, STYLE.bold ? -0.35 : -0.43);
  if (LIGHT.heads) LIGHT.heads.push(c.getTransform());
  drawHead(c, w.look, yaw || w.firm ? { ...f, dx: (f.dx ?? 0.06) * (1 - Math.abs(yaw)) + (w.firm ? 0.2 : 0.17) * yaw, turn: w.firm ? yaw : undefined } : f, p.hat);
  c.restore();
  c.restore();
}
/** the light on a hand: a soft spot, and the fine line at its edge */
function fist(c: C2, tip: P2) {
  c.beginPath();
  c.arc(tip[0] - 0.026, tip[1] - 0.03, 0.024, 0, 7);
  c.fillStyle = 'rgba(150,136,146,0.45)';
  c.fill();
  if (!STYLE.bold) return;
  const a = LIGHT.sun > 0 ? -0.67 : Math.PI + 0.67;
  c.beginPath();
  c.arc(tip[0], tip[1], 0.088 - 0.0132, a - 0.95, a + 0.95);
  c.lineWidth = 0.0095;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,233,196,0.92)';
  c.stroke();
}
/** redraw one arm over the head (eating, pointing past the face) */
export function drawArmOver(c: C2, w: Who, p: Pose, side: 'R' | 'L', held: Held[] = []) {
  const W = w.bodyW ?? 0.84,
    H = w.bodyH ?? 1.12,
    hip: P2 = [p.hip[0], -p.hip[1]];
  const rot = (x: number, yy: number): P2 => [
    hip[0] + x * Math.cos(p.lean) - yy * Math.sin(p.lean),
    hip[1] + x * Math.sin(p.lean) + yy * Math.cos(p.lean),
  ];
  const sh = rot(side === 'R' ? -W * 0.36 : W * 0.36, -H * 0.79),
    q = side === 'R' ? p.handR : p.handL;
  const tip = limb(c, sh, [q[0], -q[1]], 0.6, 0.58, elbowSide(side, sh, [q[0], -q[1]], side === 'R' ? p.bendR : p.bendL), 0.074, 0.8, undefined, side === 'R' ? p.elbowR : p.elbowL);
  for (const e of held.filter((x) => x.side === side)) {
    c.save();
    c.translate(...tip);
    c.rotate(-e.ang);
    e.draw(c);
    c.restore();
  }
  c.beginPath();
  c.arc(tip[0], tip[1], 0.088, 0, 7);
  c.fillStyle = LIMB;
  c.fill();
  fist(c, tip);
}
