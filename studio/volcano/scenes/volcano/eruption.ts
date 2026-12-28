/** The hill opens: the crack, the fire that stands up out of it, and the light it throws. Seconds count from the first crack. */
import { ramp, sin } from '../../people/moves';
import { rises } from './town.js';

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
export const SPLITS = [
  crack(70, (u) => [0.5 - 38 * u, -68.5 - 1.5 * u, 0.42], 0.05, 0.75),
  crack(70, (u) => [0.5 + 36 * u, -68.5 - 1.5 * u, 0.42], 0.05, 0.75),
  crack(78, (u) => [0.5 - 3.2 * u, -68.5 + 23 * u, 0.34 * (1 - 0.86 * u)], 0.1, 0.62),
  crack(34, (u) => [-1.0 + 6 * u, -61 + 6 * u, 0.24 * (1 - 0.8 * u)], 0.35, 0.7),
  crack(34, (u) => [-9 - 3 * u, -69 + 11 * u, 0.26 * (1 - 0.8 * u)], 0.35, 0.8),
  crack(34, (u) => [10 + 2 * u, -69 + 12 * u, 0.26 * (1 - 0.8 * u)], 0.3, 0.8),
];
/** the same hill seen from the street: one arm comes all the way down between the houses and stops before the two friends */
export const DOWN = [crack(110, (u) => [0.5 - 0.55 * u, -68.5 + 56.6 * u, 0.62 * (1 - 0.62 * u)], 0.0, 0.5)];
/** the light of the fire curtain, from three places along it; the two beacons of the fire engine */
export const firelight = (t: number, beacons = false, strong = 1) => {
  const up = strong * (0.04 * ramp(t, 0.05, 0.4) + 0.96 * ramp(t, 0.4, 1.5)),
    f = (i: number) => 1 + 0.13 * sin(t, 2.9, i * 0.37) + 0.08 * sin(t, 6.1, i * 0.21),
    b = (ph: number) => 2.2 * Math.max(0, sin(t, 1.9, ph)) ** 3;
  return [
    ...[[-24, 14, 0.9], [2, 19, 1.3], [24, 14, 0.9]].map(([x, y, k], i) => [x, 7.5 + y * 0.6, -68, 2900 * k * up * f(i), 1050 * k * up * f(i), 230 * k * up * f(i)]),
    ...(beacons ? [[0.79, 3.05, -10.9, 0.05 * b(0), 0.3 * b(0), 1.6 * b(0)], [2.11, 3.05, -10.9, 0.05 * b(0.5), 0.3 * b(0.5), 1.6 * b(0.5)]] : []),
  ];
};
