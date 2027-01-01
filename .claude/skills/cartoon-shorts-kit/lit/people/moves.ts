/** Walking, sitting down, getting up: ready movements for act(). All work on a copy of the pose and are pure functions of time. */
import type { P2, Pose } from './draw';
import { facing } from './feet';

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
    bent = (x?: [number, number, number], y?: [number, number, number]) =>
      x || y ? ([mix((x ?? y)![0], (y ?? x)![0], k), mix((x ?? y)![1], (y ?? x)![1], k), mix(x?.[2] ?? 0, y?.[2] ?? 0, k)] as [number, number, number]) : undefined,
    way = (own: number, x?: number, y?: number) => (x === undefined && y === undefined ? undefined : mix(x ?? facing(a.yaw, own), y ?? facing(b.yaw, own), k)), // feet follow the body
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
    elbowR: bent(a.elbowR, b.elbowR),
    elbowL: bent(a.elbowL, b.elbowL),
    kneeR: n(a.kneeR, b.kneeR, -1),
    kneeL: n(a.kneeL, b.kneeL, -1),
    toeR: n(a.toeR, b.toeR, 0),
    toeL: n(a.toeL, b.toeL, 0),
    turnR: way(-1, a.turnR, b.turnR),
    turnL: way(1, a.turnL, b.turnL),
    head: { dx: mix(A.dx, B.dx, k), dy: mix(A.dy, B.dy, k), tilt: mix(A.tilt, B.tilt, k) },
    yaw: mix(a.yaw ?? 0, b.yaw ?? 0, k),
    sits: mix(a.sits ?? 0, b.sits ?? 0, k),
    thigh: (k > 0.5 ? b : a).thigh ?? (b.thigh ?? a.thigh),
    shin: (k > 0.5 ? b : a).shin,
    hat: k < 0.5 ? a.hat : b.hat,
  };
};

/** a way through the scene: [seconds, x, y, z] ...; between two points he walks, over the same point he stands */
export type Way = [number, number, number, number][];
/** a run: along a curve (four points of a Bézier over the ground), from `a` to `b` seconds; he gets going, keeps his speed, slows down */
export type Run = { a: number; b: number; via: [V3, V3, V3, V3]; go?: number; halt?: number };
const bezier = ([p, q, r, s]: V3[], u: number): V3 => [0, 1, 2].map((i) => (1 - u) ** 3 * p[i] + 3 * u * (1 - u) ** 2 * q[i] + 3 * u * u * (1 - u) * r[i] + u ** 3 * s[i]) as V3;
const onrun = (w: Run, t: number): V3 => {
  const T = w.b - w.a,
    g = w.go ?? 0.35,
    h = w.halt ?? 0.25,
    s = Math.min(T, Math.max(0, t - w.a)),
    // the way made good when the speed rises evenly for g seconds, holds, and falls evenly for h
    made = ((s < g ? (s * s) / (2 * g) : s - g / 2) - (s > T - h ? (s - T + h) ** 2 / (2 * h) : 0)) / (T - g / 2 - h / 2);
  // even steps along the curve, not even steps of its parameter
  const n = 60;
  let long = 0;
  const l = [0];
  for (let i = 1; i <= n; i++) {
    const a = bezier(w.via, (i - 1) / n),
      b = bezier(w.via, i / n);
    l.push((long += Math.hypot(b[0] - a[0], b[2] - a[2])));
  }
  let i = 1;
  while (i < n && l[i] < made * long) i++;
  return bezier(w.via, (i - 1 + cl((made * long - l[i - 1]) / (l[i] - l[i - 1]))) / n);
};
const point = (w: Way | Run, t: number): V3 => {
  if (!Array.isArray(w)) return onrun(w, t);
  let i = 0;
  while (i < w.length - 2 && t >= w[i + 1][0]) i++;
  const a = w[i],
    b = w[i + 1] ?? a,
    q = b === a ? 0 : cl((t - a[0]) / (b[0] - a[0])),
    k = mix(q, q * q * (3 - 2 * q), 0.6);
  return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
};
/** where he is, how far he has walked, how fast, and in which direction over the ground */
export type Stride = { at: V3; way: number; dir: [number, number]; speed: number };
/** where he is at t; how far he has walked to the right (left counts back) and up or down the scene; how fast (m/s) */
export const along = (w: Way | Run, t: number): Stride => {
  const at = point(w, t),
    step = 1 / 120;
  let way = 0,
    from = Array.isArray(w) ? w[0][0] : w.a,
    p = point(w, from);
  for (let s = from + step; s <= t; s += step) {
    const q = point(w, s);
    way += Math.hypot(q[0] - p[0], q[2] - p[2]);
    p = q;
  }
  // speed and direction over a quarter of a second: legs start and stop softly, nobody turns on the spot in one frame
  let far = 0,
    dx = 0,
    dz = 0;
  for (let j = -4; j < 4; j++) {
    const a = point(w, t + j * 0.03),
      b = point(w, t + (j + 1) * 0.03);
    far += Math.hypot(b[0] - a[0], b[2] - a[2]);
    dx += b[0] - a[0];
    dz += b[2] - a[2];
  }
  const l = Math.hypot(dx, dz) || 1;
  return { at, way, dir: [dx / l, dz / l], speed: far / 0.24 };
};
/**
 * How people move their legs, in figure units. reach: how far a foot gets in front of the hip and behind it (a step is reach * k / duty metres:
 * at 3.5 steps in a second somebody of k = 0.5 flees at 3.5 m/s, faster only looks like a sewing machine); duty: the part
 * of a step cycle a foot stands on the ground (walking > 0.5: there is always one foot down; running < 0.5: he flies between
 * the steps); high: how far the free foot is lifted; lean: into the direction
 * he goes; tall: legs stretched more than at rest.
 */
export const GAITS = {
  walk: { reach: 0.56, duty: 0.6, high: 0.2, lean: 0.07, arm: 0.5, tall: 0.1 },
  sneak: { reach: 0.44, duty: 0.64, high: 0.42, lean: 0.17, arm: 0, tall: 0 },
  /** drawn in three quarters even when he comes towards us; the free foot kicks up behind, passes under him folded, reaches out */
  run: { reach: 0.7, duty: 0.34, high: 0.5, lean: 0.24, arm: 1, tall: 0.03 },
  /** he runs for his life: long steps with a moment in the air between them, the heel folds up behind, the knee swings through; film it from three quarters */
  flee: { reach: 0.64, duty: 0.32, high: 0.44, lean: 0.13, arm: 1, tall: 0.04 },
  /** flat out: few long steps, high knees; needs `eye`, and its feet stay on their spot of the floor when he comes towards us */
  sprint: { reach: 0.8, duty: 0.3, high: 0.6, lean: 0.24, arm: 1, tall: 0.06 },
};
/** the free foot of a runner: [part of the flight, forward, up, pitch], forward from -1 (where it leaves the ground) to 1 (where it lands) */
const KICK = [
  [0, -1, 0, 0.75],
  [0.16, -1.12, 0.34, 1.15],
  [0.36, -0.72, 0.68, 1.0],
  [0.58, 0.12, 0.6, 0.35],
  [0.78, 0.92, 0.42, -0.1],
  [0.92, 1.16, 0.15, -0.35],
  [1, 1, 0, -0.3],
];
/** the same for one who flees: he pushes off, the heel folds up behind, the knee comes through under him, the shin reaches out */
const OPEN = [
  [0, -1, 0, 0.8],
  [0.2, -1.06, 0.3, 1.2],
  [0.42, -0.5, 0.56, 1.0],
  [0.62, 0.36, 0.5, 0.4],
  [0.82, 1.0, 0.3, -0.1],
  [1, 1, 0, -0.3],
];
const curve = (K: number[][], q: number, j: number) => {
  let i = 0;
  while (i < K.length - 2 && q >= K[i + 1][0]) i++;
  const m = (a: number) => {
      const [p, r] = [K[Math.max(0, a - 1)], K[Math.min(K.length - 1, a + 1)]];
      return (r[j] - p[j]) / (r[0] - p[0]);
    },
    h = K[i + 1][0] - K[i][0],
    u = cl((q - K[i][0]) / h);
  return (2 * u ** 3 - 3 * u * u + 1) * K[i][j] + (u ** 3 - 2 * u * u + u) * h * m(i) + (3 * u * u - 2 * u ** 3) * K[i + 1][j] + (u ** 3 - u * u) * h * m(i + 1);
};
/** which part of his step cycle (two steps) somebody is in after `way` metres: for what shakes with the steps, an arm, a cape */
export const cycle = (way: number, k = 0.5, gait: keyof typeof GAITS = 'walk') => way / ((2 * GAITS[gait].reach * k) / GAITS[gait].duty);
/**
 * Puts a walking pose over P. The phase comes from the distance walked, so a standing foot stays where it stands. Seen from
 * `eye` (the camera): who crosses the picture swings his legs from side to side, who comes towards us lifts one foot after
 * the other. arms: 0 when the hands are busy, 1 when they swing, [right, left] for one of them. flip: the card is mirrored.
 */
export function stride(P: Pose, s: Stride, k = 0.5, { gait = 'walk' as keyof typeof GAITS, arms = 1 as number | [number, number], flip = false, eye = undefined as V3 | undefined } = {}) {
  const on = ramp(s.speed, 0.1, 0.55);
  if (on <= 0) return P;
  const g = GAITS[gait],
    runs = gait === 'run' || gait === 'sprint' || gait === 'flee',
    A = g.reach,
    phase = cycle(s.way, k, gait);
  // the direction as the card shows it
  let f = eye ? [eye[0] - s.at[0], eye[2] - s.at[2]] : [0, 1];
  const l = Math.hypot(f[0], f[1]) || 1,
    // a sprinter who comes towards us: a spot of the floor behind him lies higher in the picture, by the height of the eye over its distance
    // (a little over half of it: his shadow lies at the foot of his card, and the foot must not leave it)
    deep = gait === 'sprint' && eye ? 0.55 * Math.min(0.45, (eye[1] - s.at[1]) / l) : 0;
  f = [f[0] / l, f[1] / l];
  const side = (s.dir[0] * f[1] - s.dir[1] * f[0]) * (flip ? -1 : 1),
    toward = s.dir[0] * f[0] + s.dir[1] * f[1],
    go = side >= 0 ? 1 : -1,
    sd = Math.max(Math.abs(side), gait === 'run' && toward > -0.2 ? 0.62 : 0.12),
    m = -(1 - g.duty) / g.duty;
  /** forward, up, pitch of a foot at the part u of its cycle */
  const foot = (u: number): [number, number, number] => {
    u = ((u % 1) + 1) % 1;
    if (u < g.duty) {
      const q = u / g.duty; // it stands: the heel comes down first, at the end it leaves first
      return [A * (1 - 2 * q), 0, -0.3 * (1 - ramp(q, 0, 0.18)) + 0.6 * ramp(q, 0.66, 1)];
    }
    const q = (u - g.duty) / (1 - g.duty);
    if (gait === 'run') return [A * curve(KICK, q, 1), Math.max(0, curve(KICK, q, 2)), curve(KICK, q, 3)];
    if (gait === 'flee') return [A * curve(OPEN, q, 1), Math.max(0, curve(OPEN, q, 2)), curve(OPEN, q, 3)];
    const e = q * q * (3 - 2 * q) + m * (q * q * q - 2 * q * q + q) + m * (q * q * q - q * q);
    return [A * (2 * e - 1), g.high * Math.sin(Math.PI * q) * (1.35 - 0.7 * q), 0.6 + 0.35 * ramp(q, 0, 0.2) - 0.95 * ramp(q, 0.2, 0.6) - 0.3 * ramp(q, 0.7, 1)];
  };
  const x = P.hip[0],
    R = foot(phase),
    L = foot(phase + 0.5),
    put = (q: [number, number, number], own: number): P2 => [x + go * q[0] * sd + own * (1 - sd), q[1] + (deep || 0.045) * Math.max(0, (A - q[0]) * toward) * (deep ? 1 : 1 - sd)];
  P.footR = mix2(P.footR, put(R, -0.17), on);
  P.footL = mix2(P.footL, put(L, 0.17), on);
  const pitch = deep ? 0.2 + 0.8 * sd : 1; // from the front a boot does not tip sideways
  P.toeR = mix(P.toeR ?? 0, R[2] * pitch, on);
  P.toeL = mix(P.toeL ?? 0, L[2] * pitch, on);
  // feet point where he goes; when he comes at the viewer, each is turned out a little to its own side
  const turn = (own: number) => mix(facing(0, own), go * Math.max(0.6, Math.min(0.97, 1.15 * sd)), ramp(sd, 0.2, 0.5));
  P.turnR = mix(P.turnR ?? facing(P.yaw, -1), turn(-1), on);
  P.turnL = mix(P.turnL ?? facing(P.yaw, 1), turn(1), on);
  P.yaw = mix(P.yaw ?? 0, go * ramp(sd, 0.15, 0.75), on); // he looks where he goes: only crabs walk sideways
  const knee = -go * (0.14 + 0.86 * sd);
  P.kneeR = mix(P.kneeR ?? -1, knee, on);
  P.kneeL = mix(P.kneeL ?? -1, knee, on);
  // the hip rides on the leg that stands: low when both feet are down, high when the other leg passes; a runner is highest in the air
  const beat = 4 * Math.PI,
    bob = runs ? (deep ? 0.075 : 0.11) * Math.cos(beat * (phase - (deep ? 0.4 : 0.44))) - 0.06 + deep * A * Math.max(0, toward) : -((A * A) / 4.4) * (1 + Math.cos(beat * (phase - 0.03)));
  P.hip = [x, P.hip[1] + on * (bob + g.tall)];
  P.lean += on * go * g.lean * (0.3 + 0.7 * sd);
  const [armR, armL] = typeof arms === 'number' ? [arms, arms] : arms; // one hand may be busy: [right, left]
  if (armR + armL > 0 && g.arm > 0) {
    // each arm goes with the leg of the other side
    const top = P.hip[1] + 0.88,
      out = (own: number) => own * 0.31 * (1 - 0.45 * sd);
    if (runs)
      // a runner carries his arms bent: the upper arm swings from the shoulder and stays below it, the elbow hangs beside the
      // ribs, the forearm keeps its angle; seen from the front all of this lies one behind the other
      for (const [side, own, ph, k] of [['R', -1, phase + 0.5, armR], ['L', 1, phase, armL]] as const) {
        if (k <= 0) continue;
        const upper = 0.82 * Math.cos(2 * Math.PI * (ph + 0.02)) - 0.2,
          fore = upper + 1.6 - 0.12 * Math.cos(2 * Math.PI * (ph + 0.02)),
          e: P2 = [go * sd * 0.56 * Math.sin(upper) + own * (1 - sd) * 0.19, -0.56 * Math.cos(upper)],
          h: P2 = [e[0] + go * sd * 0.5 * Math.sin(fore) - own * (1 - sd) * 0.13, e[1] - 0.5 * Math.cos(fore) - (1 - sd) * 0.05];
        P[`hand${side}`] = mix2(P[`hand${side}`], [x + out(own) + P.lean * 0.8 + h[0], top + h[1]], on * k);
        P[`elbow${side}`] = [e[0], e[1], on * k];
      }
    else {
      const swing = (own: number, ph: number): P2 => {
        const a = 0.5 * Math.cos(2 * Math.PI * (ph + 0.02)) + 0.06;
        return [x + own * (0.3 + 0.16 * (1 - sd)) * (1 - 0.6 * sd) + go * sd * Math.sin(a) + P.lean * 0.8, top - Math.cos(a)];
      };
      P.handR = mix2(P.handR, swing(-1, phase + 0.5), on * armR);
      P.handL = mix2(P.handL, swing(1, phase), on * armL);
      if (on > 0.5 && sd > 0.45) {
        if (armR > 0.5) P.bendR = go; // elbows point back
        if (armL > 0.5) P.bendL = go;
      }
    }
  }
  P.head = { ...P.head, dy: (P.head?.dy ?? 0) - on * 0.03 * Math.cos(beat * phase - 0.9), dx: (P.head?.dx ?? 0) + on * go * sd * 0.03, tilt: (P.head?.tilt ?? 0) - on * go * g.lean * 0.5 * sd };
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
});
/**
 * Sitting on a seat, seen from the side or from the front quarter (a driver, somebody at a table): the thighs go forward to `side`
 * (1 right, -1 left on the picture), the shins hang before the seat, both feet stand on the floor. `seat`: its height over the floor in
 * figure units. Put his place at the edge of the seat that is nearest to the camera, on the floor.
 */
export const onseat = (P: Pose, seat: number, side = 1, thigh = 0.5): Pose => ({
  ...P,
  hip: [P.hip[0], seat],
  sits: 1,
  hips: 0.12 * side,
  thigh,
  shin: Math.max(0.34, seat - 0.12),
  footR: [P.hip[0] + side * (thigh + (side < 0 ? 0.3 : 0.1)), 0],
  footL: [P.hip[0] + side * (thigh + (side < 0 ? 0.08 : 0.32)), 0],
  kneeR: -side,
  kneeL: -side,
  turnR: 0.9 * side,
  turnL: 0.9 * side,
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
