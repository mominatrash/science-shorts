/**
 * 0.0 two friends come over the hill with a lantern, one tells a joke / 0.36 the ground jerks / 0.8 the crack runs through
 * between them, both jump / 1.3 fire stands up behind them / 1.5 they run past the camera
 */
import { flight } from '../../film/camera.mjs';
import { along, blend, cycle, hop, mix, ramp, Run, sin, stride, V3, Way } from '../../people/moves';
import { acts, beats, head, Now, shiver, start } from '../../people/play';
import { firelight, SPLITS } from '../volcano/eruption';
import { rises } from '../volcano/town.js';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 2.3,
  JERK = 0.36,
  OPENS = 0.36,
  LEAP = 0.8;
const PATH = flight(KEYS as any, LEN + 0.1, FPS, { kicks: KICKS, ...FEEL }),
  eyeAt = (t: number) => {
    const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
      i = Math.floor(f);
    return PATH[i].eye.map((x: number, k: number) => x + (PATH[i + 1].eye[k] - x) * (f - i)) as V3;
  };
/** where the crack is beside them */
const MID = SPLITS[2].p.reduce((a, b) => (Math.abs(b[2] + 56.5) < Math.abs(a[2] + 56.5) ? b : a))[0];
const WAYS: Way[] = [
  [[-1, MID - 0.52, 0, -58.2], [JERK, MID - 0.52, 0, -56.6], [LEAP, MID - 0.52, 0, -56.6], [LEAP + 0.3, MID - 0.76, 0, -56.5], [9, MID - 0.76, 0, -56.5]],
  [[-1, MID + 0.52, 0, -58.1], [JERK, MID + 0.52, 0, -56.5], [LEAP + 0.03, MID + 0.52, 0, -56.5], [LEAP + 0.33, MID + 0.78, 0, -56.4], [9, MID + 0.78, 0, -56.4]],
];
/** then they run, 3.6 m in a second: as fast as legs of this length can go, a step takes eight frames */
const flight_ = (x: number, z: number, a: number): Run => ({ a, b: a + 1.3, go: 0.22, halt: 0.05, via: [[x, 0, z], [x * 1.0, 0, z + 1.3], [x + (MID - x) * 0.1, 0, z + 2.7], [x + (MID - x) * 0.14, 0, z + 4.1]] });
const AWAY = [1.42, 1.38],
  RUNS = [flight_(MID - 0.76, -56.5, AWAY[0]), flight_(MID + 0.78, -56.4, AWAY[1])];
const spot = (i: number, t: number) => along(t > AWAY[i] ? RUNS[i] : WAYS[i], t);
export const glows = (t: number) => {
  const hot = ramp(t, LEAP - 0.14, LEAP + 0.1) * (1 + 0.12 * sin(t, 7) + 0.08 * sin(t, 11)),
    lamp = lampAt(t);
  return [...firelight(t - OPENS - 0.3, false, 0.11), [MID, rises(MID, -56.2) + 0.2, -56.0, 1.7 * hot, 0.55 * hot, 0.08 * hot], [...lamp, 1.5, 0.85, 0.3]];
};
const viewAt = (t: number): [number, number] => {
  const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
    [a, b] = [PATH[Math.floor(f)], PATH[Math.floor(f) + 1]],
    d = [0, 2].map((k) => a.look[k] - a.eye[k] + (b.look[k] - b.eye[k] - a.look[k] + a.eye[k]) * (f % 1)),
    l = Math.hypot(d[0], d[1]);
  return [d[0] / l, d[1] / l];
};
const lampAt = (t: number): V3 => {
  const n = act(0, t),
    a = n.at!;
  return [a[0] - 0.2, a[1] + 0.95 + 0.5 * n.lift, a[2] + 0.35];
};

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face;
  if (i > 1) {
    const s = t - OPENS;
    if (i < 5) return { ...n, s, t, air: 0.15 };
    // the crack in three cards: beyond the one who is farther away, between the two, and before them both
    const eye = eyeAt(t),
      view = viewAt(t),
      deep = [0, 1].map((j) => { const q = spot(j, t).at; return (q[0] - eye[0]) * view[0] + (q[2] - eye[2]) * view[1]; }),
      [first, last] = [Math.min(...deep), Math.max(...deep)],
      far = i === 5 ? last + 0.5 : i === 6 ? first + Math.min(0.25, 0.5 * (last - first) + 0.04) : 0.26,
      [from, to] = i === 5 ? [last + 0.55, 1e3] : i === 6 ? [first + 0.3, last + 0.55] : [0.12, first + 0.3],
      foot = i === 7 ? eye[1] - 0.6 : 3.4;
    return { ...n, at: [eye[0] + view[0] * far, foot, eye[2] + view[1] * far], s, front: [-view[0], -view[1]], eye, view, unit: 0.5 * a.s!, lines: SPLITS, near: from, far: to };
  }
  const s = spot(i, t),
    late = i * 0.05,
    J = JERK + late,
    L = LEAP + late * 0.6,
    side = i ? 1 : -1,
    away = t > AWAY[i];
  n.at = [s.at[0], rises(s.at[0], s.at[2]) + 0.05, s.at[2]];
  let P = n.pose;
  // they stroll; the tall one lights the way, his friend tells him something with his hands
  if (i === 0) {
    P.handR = [-0.72, 1.72 + 0.05 * sin(t, 1.7)];
    P.wind = [0.16, 0.1, t * 0.6];
  } else {
    P.handL = [0.86, 2.02 + 0.14 * sin(t, 3.1)];
    P.handR = [-0.36, 1.5];
    P.bendR = -1;
    head(P).tilt = -0.14;
  }
  if (t < J || away) stride(P, s, 0.5, { gait: away ? 'flee' : 'walk', eye: eyeAt(t), arms: 0 });
  P = acts(P, t, [
    [J, { hip: [0, 1.06], lean: 0.16 * side, footR: [-0.42, 0], footL: [0.42, 0], handR: [-0.95, 1.5], handL: [0.95, 1.5], kneeR: 0.9, kneeL: -0.9, head: { tilt: 0.1 * side, dy: 0.02 }, hat: { up: 0.35, tilt: 0.1 } }, 0.1],
    [J + 0.16, { hip: [0, 1.22], lean: -0.1 * side, handR: [-0.6, 1.36], handL: [0.6, 1.36], head: { tilt: -0.24 * side, dx: -0.06 * side }, hat: { up: 0, tilt: 0 } }, 0.12],
    [L, { hip: [0, 1.34], lean: 0.34 * side, footR: [-0.5, 0.3], footL: [0.5, 0.3], handR: [-1.1, 2.7], handL: [1.1, 2.8], head: { tilt: 0.12 * side, dy: 0.05 }, hat: { up: 1.0, tilt: 0.4 * side }, wind: [0.4 * side, 1.0, 0] }, 0.1],
    [L + 0.27, { hip: [0, 1.0], lean: 0.12 * side, footR: [-0.34, 0], footL: [0.34, 0], kneeR: 0.8, kneeL: -0.8, handR: [-0.8, 1.7], handL: [0.8, 1.7], head: { tilt: -0.1 * side, dy: -0.03 }, hat: { up: 0, tilt: 0.1 * side }, wind: [0.2 * side, 0.2, 0.4] }, 0.1],
    [L + 0.4, { hip: [0, 1.24], lean: -0.14 * side, handR: [-0.42, 2.02], handL: [0.42, 2.02], head: { tilt: -0.2 * side, dx: -0.05 * side } }, 0.13],
  ]);
  if (away) {
    // off: one keeps the light up, the other his hat on; the free arm works with the legs
    const q = start(a).pose,
      turn = cycle(s.way + 0.3 * i, 0.5, 'flee'),
      up = Math.cos(4 * Math.PI * turn);
    stride(q, { ...s, way: s.way + 0.3 * i }, 0.5, { gait: 'flee', eye: eyeAt(t), arms: i ? [1, 0] : [0, 1] });
    if (i) {
      q.handL = [0.62, 2.72 + 0.03 * up];
      q.elbowL = undefined;
      q.bendL = -1;
    } else q.handR = [-0.86, 2.2 + 0.09 * up];
    q.head = { ...q.head, tilt: (q.head?.tilt ?? 0) + 0.05 * Math.sin(2 * Math.PI * turn) };
    q.wind = [-0.7 * side, 0.7 + 0.16 * up, turn];
    P = blend(P, q, ramp(t, AWAY[i], AWAY[i] + 0.16));
    P.wind = q.wind;
  } else if (t > J + 0.1) shiver(P, t, t > L + 0.4 ? 0.012 : 0.007, i * 0.3);
  n.pose = P;
  n.lift = 0.62 * hop(t, L, 0.3) + 0.12 * hop(t, J, 0.12);
  beats(t, F, [
    [0, i ? { eyes: 'happy', mouth: 'laugh', browUp: 1.1 } : { eyes: 'lid', mouth: 'smirk', look: [0.8, 0], browUp: 0.6 }],
    [J + 0.03, { eyes: 'ring', mouth: 'o', browUp: 1.9, look: [0, 0] }],
    [J + 0.22, { eyes: 'open', mouth: 'wobble', look: [i ? -0.6 : 0.6, 0.9], browUp: 1.4 }],
    [L, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0.4] }],
    [L + 0.4, { eyes: 'ring', mouth: 'teeth', look: [i ? -0.8 : 0.8, 0], sweat: 0.4 }],
    [1.42 + late, { eyes: 'ring', mouth: i ? 'teeth' : 'O', look: [i ? 0.5 : -0.3, 0], browUp: 1.6 }],
  ]);
  return n;
}
