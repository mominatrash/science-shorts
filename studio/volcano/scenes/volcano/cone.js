/** Eldfell by day: a black cone of ash that was not there two weeks ago, red round its mouth; the lava runs out through a gap in its rim. */
import * as THREE from 'three';
import { M, n2, ss } from '../../engine/kit.js';
import { flow } from '../../parts/lava.js';
import { terrain } from '../../parts/winter.js';
import { CONE } from './places.js';
import { paintOver } from './town.js';

/** the way the lava leaves it: towards the sea in the south-west */
const OUT = [-0.42, 0.908];
/** from a place to: metres from the middle, along the stream, beside it */
const about = (x, z) => {
  const [a, b] = [x - CONE.x, z - CONE.z],
    along = a * OUT[0] + b * OUT[1];
  return [Math.hypot(a, b), along, a * OUT[1] - b * OUT[0] + 4 * Math.sin(along * 0.06) * ss(8, 40, along)];
};
export const cone = (x, z) => {
  const [d, along, side] = about(x, z),
    [u, v] = d > 0.01 ? [(x - CONE.x) / d, (z - CONE.z) / d] : [0, 1],
    gap = ss(0.5, 0.97, u * OUT[0] + v * OUT[1]), // the rim is lower where it ran out
    rim = CONE.rim * (1 - 0.2 * gap) + 2.6 * n2(u * 2.1 + 4, v * 2.1) + 1.1 * n2(u * 6, v * 6 + 3),
    w = Math.max(0, (d - CONE.crater) / (CONE.wide - CONE.crater)),
    rills = 1 - Math.abs(n2(u * 9 + 20 + 0.012 * d, v * 9)), // where ash slid down
    outer = rim - (rim + 6) * (0.86 * w + 0.14 * w * w) ** 0.93 - 1.5 * rills * ss(0.05, 0.3, w) * ss(1, 0.6, w),
    inner = rim - 17 * (1 - (d / CONE.crater) ** 2),
    bed = 3.4 * Math.exp(-((side / 6) ** 2)) * ss(4, 16, along);
  return (d < CONE.crater ? inner : outer) - bed + 0.35 * n2(x * 0.33, z * 0.33) + 0.2 * n2(x * 0.9, z * 0.9);
};
/** nothing of the country stands where it grew */
export const buried = (x, z) => Math.hypot(x - CONE.x, z - CONE.z) < CONE.wide + 3;
export function eldfell(add, m, mat) {
  const W = CONE.wide;
  add(
    paintOver(terrain([CONE.x - W, CONE.x + W], [CONE.z - W, CONE.z + W], 1.05, cone), (x, z) => {
      const [d] = about(x, z),
        w = (d - CONE.crater) / (W - CONE.crater),
        k = 0.7 + 0.35 * n2(x * 0.21, z * 0.21) + 0.3 * n2(x * 0.8, z * 0.8),
        iron = ss(0.34, -0.05, w + 0.13 * n2(x * 0.09, z * 0.09)) * ss(-0.5, 0.3, n2(x * 0.16 + 9, z * 0.16)), // burnt red round the mouth
        ochre = ss(0.16, 0.02, Math.abs(w)) * ss(0.25, 0.5, n2(x * 0.3, z * 0.3 + 40)); // and the yellow of sulphur
      return [0, 1, 2].map((i) => k * ([0.034, 0.031, 0.034][i] * (1 - iron) + iron * [0.17, 0.05, 0.03][i]) * (1 - ochre) + ochre * [0.36, 0.27, 0.09][i]);
    }),
    M({ vertexColors: true, roughness: 0.97, normalMap: m.rough, normalScale: new THREE.Vector2(0.9, 0.9) }),
  );
  // the melt: a lake in the crater and the stream that leaves it and widens as it comes down
  flow(add, mat, {
    top: (x, z) => {
      const [d] = about(x, z);
      return Math.max(cone(x, z) + 0.9, d < CONE.crater + 1 ? CONE.rim - 15.5 : -9);
    },
    inside: (x, z) => {
      const [d, along, side] = about(x, z);
      return Math.max(CONE.crater - 2.5 - d, along > 4 && d < W + 6 ? 2.7 + 0.075 * Math.max(0, along - 12) - Math.abs(side) + 0.7 * n2(x * 0.3, z * 0.3) : -9);
    },
    box: [CONE.x - 62, CONE.x + 16, CONE.z - 14, CONE.z + W + 4],
    near: [CONE.x - 20, CONE.z + 45, 3],
    fine: 1,
    seed: 12,
  });
}
