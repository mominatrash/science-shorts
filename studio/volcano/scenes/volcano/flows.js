/** Where the lava lies in each take, for the set and for the acting. Metres; it comes from the east (+x) along the shore. */
import { n2, ss } from '../../engine/kit.js';

/** edge: [z, x] of its toe, from north to south; tall: how high it stands behind its front; run: how far back it reaches that height;
 *  lane: a way that was levelled over it, [x, y, z] ..., wide: half its width; near: [x, z, radius] small blocks there; rubble: [x, z, radius] the front lies thick with blocks there too, but coarser ones */
export const FLOWS = {
  creep: { edge: [[-150, 118], [-70, 96], [-30, 80], [-8, 72], [2, 70.5], [9, 73], [18, 98], [40, 132], [80, 150], [120, 175]], tall: 9.5, run: 8, near: [77, 0, 15] },
  wall: { edge: [[-150, 110], [-70, 90], [-30, 76], [-8, 70.5], [2, 70], [9, 71.5], [18, 90], [40, 118], [80, 140], [120, 170]], tall: 25, run: 6.6, near: [77, 0, 15] },
  road: { edge: [[-150, 110], [-70, 90], [-30, 76], [-8, 71], [2, 70], [9, 71], [18, 84], [40, 112], [80, 136], [120, 170]], tall: 11, run: 8, near: [84, 0, 17], lane: [[66, 0.1, 1.2], [70, 1.0, 1.1], [76, 4.4, 0.6], [82, 7.4, 0], [88, 8.4, -0.4], [104, 9.0, -1.0]], wide: 3.5 },
  end: { edge: [[-150, 104], [-70, 84], [-30, 74], [-8, 70.5], [2, 70], [9, 71], [18, 80], [40, 92], [60, 97], [85, 112], [120, 150]], tall: 13, run: 9, near: [100, 50, 22], rubble: [76, 2, 22] },
};
const along = (list, v, i, j) => {
  let k = 0;
  while (k < list.length - 2 && v > list[k + 1][i]) k++;
  const [a, b] = [list[k], list[k + 1]],
    u = Math.min(1, Math.max(0, (v - a[i]) / (b[i] - a[i])));
  return a[j] + (b[j] - a[j]) * u;
};
/** metres behind the front; less than 0: free land */
export const inside = (name, x, z) => {
  const f = FLOWS[name];
  return (x - along(f.edge, z, 0, 1)) * 0.86 - 1.6 * n2(z * 0.17, 3) - 0.7 * n2(z * 0.6, 8 + x * 0.1);
};
/** how much the levelled lane counts at a place, and its height there */
const lane = (f, x, z) => {
  if (!f.lane || x < f.lane[0][0] - 1) return [0, 0];
  return [ss(f.wide + 1.6, f.wide - 0.4, Math.abs(z - along(f.lane, x, 0, 2))), along(f.lane, x, 0, 1)];
};
/** the height of the flow, before the blocks that lie on it */
export const top = (name, x, z) => {
  const f = FLOWS[name],
    d = inside(name, x, z);
  if (d < -1) return -6;
  const u = Math.max(0, d) / f.run,
    y = (z > 9 ? -2.2 * ss(9, 16, z) : 0) - 0.5 * ss(0, -1, d) + f.tall * (1 - Math.exp(-1.7 * u ** 1.15)) + (1.5 * n2(x * 0.17, z * 0.17) + 0.8 * n2(x * 0.42, z * 0.42 + 5)) * Math.min(1, Math.max(0, d) / 5),
    [k, h] = lane(f, x, z);
  return y + (h - y) * k;
};
/** 1 on the lane, where people and machines stand: there the ground is exactly at top() */
export const even = (name, x, z) => lane(FLOWS[name], x, z)[0];
/** nothing may lie on the lane */
export const free = (name, x, z) => lane(FLOWS[name], x, z)[0] > 0.5;
/** radius of the blocks that roll by themselves */
export const ROLLS = [0.62, 0.36, 0.8, 0.46, 0.3, 0.55, 0.24, 0.7, 0.4, 0.28, 0.5, 0.33];
/** the ground of the yard before the lava: black ash with wheel tracks */
export const yard = (x, z) => 0.03 + 0.03 * n2(x * 0.9, z * 0.9) + 0.012 * n2(x * 4, z * 4) - 0.035 * ss(0.3, 0.12, Math.abs(Math.abs(z - 1.1) - 0.95)) - 0.5 * ss(6.6, 8.4, z);
/** where a foot rests there: the highest point under both */
export const stand = (x, z) => Math.max(...[-0.22, 0, 0.22].flatMap((a) => [-0.12, 0, 0.12].map((b) => yard(x + a, z + b))));
