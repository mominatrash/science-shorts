/** Walking, sitting down, getting up: ready movements for act(). All work on a copy of the pose and are pure functions of time. */
import type { P2, Pose } from './draw';

export type V3 = [number, number, number];
const cl = (x: number) => Math.min(1, Math.max(0, x));
/** 0 -> 1 between a and b, soft at both ends */
export const ramp = (t: number, a: number, b: number) => {
  const q = cl((t - a) / (b - a));
  return q * q * (3 - 2 * q);
};
/** there and back */
export const there = (t: number, a: number, b: number, c: number, d: number) => ramp(t, a, b) * (1 - ramp(t, c, d));
/** quick out, a little too far, settle */
export const snap = (t: number, a: number, d = 0.3) => {
  const q = cl((t - a) / d);
  return q <= 0 ? 0 : 1 - Math.pow(1 - q, 3) * Math.cos(q * 5.2);
};
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mix2 = (a: P2, b: P2, k: number): P2 => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
export const sin = (t: number, hz: number, ph = 0) => Math.sin((t * hz + ph) * Math.PI * 2);
export const hop = (t: number, a: number, d: number) => {
  const q = (t - a) / d;
  return q <= 0 || q >= 1 ? 0 : 4 * q * (1 - q);
};
export const blend = (a: Pose, b: Pose, k: number): Pose => {
  const h = (p: Pose) => ({ dx: 0, dy: 0, tilt: 0, ...p.head }),
    n = (x: number | undefined, y: number | undefined, d: number) => mix(x ?? d, y ?? d, k),
    A = h(a),
    B = h(b);
  return {
    ...a,
    hip: mix2(a.hip, b.hip, k),
    lean: mix(a.lean, b.lean, k),
    handR: mix2(a.handR, b.handR, k),
    handL: mix2(a.handL, b.handL, k),
    footR: mix2(a.footR, b.footR, k),
    footL: mix2(a.footL, b.footL, k),
    bendR: n(a.bendR, b.bendR, 1),
    bendL: n(a.bendL, b.bendL, -1),
    kneeR: n(a.kneeR, b.kneeR, -1),
    kneeL: n(a.kneeL, b.kneeL, -1),
    toeR: n(a.toeR, b.toeR, 0),
    toeL: n(a.toeL, b.toeL, 0),
    turnR: n(a.turnR, b.turnR, -0.8),
    turnL: n(a.turnL, b.turnL, 0.8),
    head: { dx: mix(A.dx, B.dx, k), dy: mix(A.dy, B.dy, k), tilt: mix(A.tilt, B.tilt, k) },
    sits: mix(a.sits ?? 0, b.sits ?? 0, k),
    thigh: (k > 0.5 ? b : a).thigh ?? (b.thigh ?? a.thigh),
    shin: (k > 0.5 ? b : a).shin,
    hat: k < 0.5 ? a.hat : b.hat,
  };
};

/** a way through the scene: [seconds, x, y, z] ...; between two points he walks, over the same point he stands */
export type Way = [number, number, number, number][];
const point = (w: Way, t: number): V3 => {
  let i = 0;
  while (i < w.length - 2 && t >= w[i + 1][0]) i++;
  const a = w[i],
    b = w[i + 1] ?? a,
    q = b === a ? 0 : cl((t - a[0]) / (b[0] - a[0])),
    k = mix(q, q * q * (3 - 2 * q), 0.6);
  return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
};
export type Stride = { at: V3; run: number; deep: number; speed: number };
/** where he is at t; how far he has walked to the right (left counts back) and up or down the scene; how fast (m/s) */
export const along = (w: Way, t: number): Stride => {
  const at = point(w, t),
    step = 1 / 120;
  let run = 0,
    deep = 0,
    p = point(w, w[0][0]);
  for (let s = w[0][0] + step; s <= t; s += step) {
    const q = point(w, s);
    const dx = q[0] - p[0],
      d = Math.hypot(dx, q[2] - p[2]);
    if (Math.abs(dx) > 0.35 * d) run += Math.sign(dx) * d;
    else deep += d;
    p = q;
  }
  // the speed as the mean of a quarter of a second: legs start and stop softly
  let far = 0;
  for (let j = -4; j < 4; j++) {
    const a = point(w, t + j * 0.03),
      b = point(w, t + (j + 1) * 0.03);
    far += Math.hypot(b[0] - a[0], b[2] - a[2]);
  }
  return { at, run, deep, speed: far / 0.24 };
};
/**
 * Legs, hips and arms of a walk, laid over the pose P as strongly as he moves. The feet do not slide: their phase comes
 * from the distance, so who goes the way he does not face walks backwards. k = metres per figure unit (0.5 x size),
 * step = half a stride in figure units, flip = he faces left.
 */
export function stride(P: Pose, s: Stride, k = 0.5, { step = 0.42, high = 0.2, arms = 1, flip = false } = {}) {
  const on = ramp(s.speed, 0, 0.45);
  if (on <= 0) return P;
  const phase = (s.run * (flip ? -1 : 1) + s.deep) / (4 * step * k),
    foot = (u: number): [number, number, number] => {
      u = ((u % 1) + 1) % 1;
      if (u < 0.5) return [step * (1 - 4 * u), 0, 0];
      const q = (u - 0.5) * 2;
      return [-step + 2 * step * (q * q * (3 - 2 * q)), high * Math.sin(Math.PI * q), 0.75 * ramp(q, 0, 0.2) * (1 - ramp(q, 0.25, 0.7)) - 0.32 * ramp(q, 0.65, 0.9) * (1 - ramp(q, 0.93, 1))];
    },
    x = P.hip[0],
    a = foot(phase),
    b = foot(phase + 0.5);
  P.footR = mix2(P.footR, [x + a[0], a[1]], on);
  P.footL = mix2(P.footL, [x + b[0], b[1]], on);
  P.toeR = mix(P.toeR ?? 0, a[2], on);
  P.toeL = mix(P.toeL ?? 0, b[2], on);
  P.turnR = mix(P.turnR ?? -0.8, 0.96, on); // who walks points his feet where he goes
  P.turnL = mix(P.turnL ?? 0.8, 0.96, on);
  P.kneeR = mix(P.kneeR ?? -1, -1, on);
  P.kneeL = mix(P.kneeL ?? -1, -1, on);
  const bob = 0.05 * Math.cos(phase * 4 * Math.PI) - 0.03;
  P.hip = [x, P.hip[1] + on * bob];
  P.lean += on * 0.03;
  const w = 0.24 * arms * on * Math.sin(phase * 2 * Math.PI);
  P.handR = [P.handR[0] + w, P.handR[1] + Math.abs(w) * 0.25];
  P.handL = [P.handL[0] - w, P.handL[1] + Math.abs(w) * 0.25];
  P.head = { ...P.head, dy: (P.head?.dy ?? 0) - on * 0.02 * Math.cos(phase * 4 * Math.PI + 0.8) };
  return P;
}
/**
 * Sitting on the edge of something `seat` high (figure units): the body rests on it, the thighs point at the viewer, the
 * shins hang down side by side. Put the person's place at the FRONT EDGE of the seat, else the seat hides the legs.
 * `aside` lets both feet stand a little to one side; `swing` lifts them (a high seat, dangling legs).
 */
export const seated = (P: Pose, seat: number, aside = 0.06, swing = 0): Pose => ({
  ...P,
  hip: [P.hip[0], seat],
  sits: 1,
  thigh: 0.3,
  shin: undefined,
  footR: [P.hip[0] - 0.2 + aside, swing],
  footL: [P.hip[0] + 0.17 + aside, swing * 0.6],
  kneeR: 0.7,
  kneeL: -0.7,
  turnR: -0.5,
  turnL: 0.5,
});
/** Sitting on the floor, seen from the side: the body rests on it, both knees are drawn up, the feet stand on `side` (1 right, -1 left) */
export const onfloor = (P: Pose, side = 1, reach = 0.95): Pose => ({
  ...P,
  hip: [P.hip[0], 0.03],
  sits: 1,
  hips: 0.17 * side,
  thigh: 0.56,
  shin: 0.56,
  footR: [P.hip[0] + side * (reach - 0.12), 0.0],
  footL: [P.hip[0] + side * reach, 0],
  kneeR: -side,
  kneeL: -side,
  turnR: 0.96 * side,
  turnL: 0.96 * side,
});
/** getting up or sitting down: k = 1 sits. Leans forward half way, as everybody does */
export const sit = (stand: Pose, down: Pose, k: number): Pose => {
  const P = blend(stand, down, k);
  P.lean += 0.3 * Math.sin(Math.PI * k) * (k > 0 && k < 1 ? 1 : 0);
  return P;
};
