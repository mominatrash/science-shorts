/** 0.0 two o'clock / 1.0 he sleeps / 1.8 out of the window / 3.3 the hill opens / 4.0 fire / 4.9 down in the street */
import { along, mix2, ramp, sin, stride, V3 } from '../../people/moves';
import { AWAY, beats, blink, head, Now, start, sway } from '../../people/play';
import { flight } from '../../film/camera.mjs';
import { CAST } from './actors';
import { KEYS } from './camera.mjs';
import { rises } from '../volcano/town.js';

const ground = (x: number, _z: number) => -0.045 * (x / 2.4) ** 2;
export const FPS = 30,
  LEN = 6.7,
  OPENS = 3.2;
const PATH = flight(KEYS as any, LEN, FPS),
  eyeAt = (t: number) => PATH[Math.min(PATH.length - 1, Math.round(t * FPS))].eye as V3;
/** where the hill splits: one line along it, and arms that run down towards the street; [x, y, z, half its width] */
const crack = (n: number, f: (u: number) => [number, number, number], from: number, to: number) => ({
  from,
  to,
  p: Array.from({ length: n + 1 }, (_, i) => {
    const [x, z, w] = f(i / n),
      e = 24 / n, // short steps wander less than long ones
      j = (q: number) => Math.sin(i * q * e) * 0.5 + Math.sin(i * q * 2.7 * e + 1) * 0.3 + Math.sin(i * q * 5.9 + 2) * 0.16,
      X = x + 0.62 * j(0.93),
      Z = z + 0.42 * j(1.31);
    return [X, rises(X, Z) + 0.05, Z, w * (0.75 + 0.45 * Math.sin(i * 1.9) * Math.sin(i * 0.77 + 1))];
  }),
});
const SPLITS = [
  crack(70, (u) => [0.5 - 38 * u, -68.5 - 1.5 * u, 0.42], 0.05, 0.75),
  crack(70, (u) => [0.5 + 36 * u, -68.5 - 1.5 * u, 0.42], 0.05, 0.75),
  crack(60, (u) => [0.5 - 3.2 * u, -68.5 + 17 * u, 0.4 * (1 - 0.8 * u)], 0.1, 0.55),
  crack(34, (u) => [-1.0 + 6 * u, -61 + 6 * u, 0.24 * (1 - 0.8 * u)], 0.35, 0.7),
  crack(34, (u) => [-9 - 3 * u, -69 + 11 * u, 0.26 * (1 - 0.8 * u)], 0.35, 0.8),
  crack(34, (u) => [10 + 2 * u, -69 + 12 * u, 0.26 * (1 - 0.8 * u)], 0.3, 0.8),
];
/** the light of the fire curtain, from three places along it, and the two beacons */
export const glows = (t: number) => {
  const up = 0.04 * ramp(t, OPENS + 0.05, OPENS + 0.4) + 0.96 * ramp(t, OPENS + 0.4, OPENS + 1.3),
    f = (i: number) => 1 + 0.13 * sin(t, 2.9, i * 0.37) + 0.08 * sin(t, 6.1, i * 0.21),
    b = (ph: number) => 2.2 * Math.max(0, sin(t, 1.9, ph)) ** 3;
  return [
    ...[[-24, 14, 0.9], [2, 19, 1.3], [24, 14, 0.9]].map(([x, y, k], i) => [x, 7.5 + y * 0.6, -68, 2900 * k * up * f(i), 1050 * k * up * f(i), 230 * k * up * f(i)]),
    [0.42, 3.05, -10.9, 0.05 * b(0), 0.3 * b(0), 1.6 * b(0)],
    [1.74, 3.05, -10.9, 0.05 * b(0.5), 0.3 * b(0.5), 1.6 * b(0.5)],
  ];
};

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    k = 0.5 * (a.s ?? 1),
    P = n.pose;
  if (i >= 5 && i < 8) return { ...n, s: t - OPENS, t };
  if (i === 9) {
    const eye = eyeAt(t); // the card of the crack stays between the hill and the camera, which flies up to it
    return { ...n, at: [a.p[0], a.p[1], Math.min(-46, eye[2] - 4.9)], s: t - OPENS, front: [0, 1], eye, unit: k, lines: SPLITS };
  }
  if (i === 8) {
    if (t > 2.1) return { ...n, at: AWAY };
    const breath = sin(t, 0.42);
    n.front = [0, 1];
    P.handR = [-0.16, 0.86]; // arms close to him, under the quilt
    P.handL = [0.16, 0.86];
    head(P).tilt = 0.3 + 0.012 * breath;
    head(P).dy = 0.012 * breath;
    Object.assign(F, { eyes: 'happy', mouth: 'o', browUp: 0.5 });
    return n;
  }
  if (t < 3.6) return { ...n, at: AWAY }; // the street sleeps

  if (i === 0) {
    const w = along([[4.3, -1.5, 0, -9.9], [7.2, -1.35, 0, 0.4]], t);
    n.at = [w.at[0], ground(w.at[0], w.at[2]), w.at[2]];
    stride(P, w, k, { gait: 'run', eye: eyeAt(t) });
    Object.assign(F, { eyes: 'ring', mouth: 'o', look: [0.4, 0.4], browUp: 1.8 });
  }
  if (i === 1) {
    const w = along([[4.3, -0.65, 0, -9.3], [7.2, -0.3, 0, 0.9]], t);
    n.at = [w.at[0], ground(w.at[0], w.at[2]), w.at[2]];
    stride(P, w, k, { gait: 'run', eye: eyeAt(t) });
    Object.assign(F, { eyes: 'open', mouth: 'O', look: [-0.3, -0.3], browUp: 1.6 });
  }
  if (i === 2) {
    P.handR = [-0.34, 2.55];
    P.handL = [0.36, 2.5];
    Object.assign(F, { eyes: 'ring', mouth: 'O', look: [0.5, -0.5], browUp: 2 });
    sway(P, t, 1.2, 0.02, 0.3);
  }
  if (i === 3) {
    P.handR = [-0.98, 2.3 + 0.1 * sin(t, 2.4)];
    P.handL = [0.5, 1.25];
    Object.assign(F, { eyes: 'open', mouth: 'laugh', look: [0.2, 0.5], browUp: 0.6 });
    F.mouth = 'O';
    sway(P, t, 1.4, 0.025, 0.1);
  }
  if (i === 4) {
    const w = along([[4.55, 2.3, 0, -8.6], [7.15, 0.9, 0, -2.2]], t);
    n.at = [w.at[0], ground(w.at[0], w.at[2]), w.at[2]];
    stride(P, w, k, { eye: eyeAt(t), flip: true });
    Object.assign(F, { eyes: 'lid', mouth: 'line', look: [-0.4, 0.2], browUp: 0.7 });
  }
  if (blink(t, [5.2 + i * 0.13])) F.blink = true;
  return n;
}
