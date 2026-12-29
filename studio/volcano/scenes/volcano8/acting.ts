/**
 * 0.0 from the sky, the lava before the harbour's mouth / 3.2 a hundred metres / 4.6-6.2 its edge goes grey: stone / 6.6 down /
 * 7.9 they look at it, breathe out, laugh
 */
import { ramp, sin } from '../../people/moves';
import { acts, beats, blink, Now, shiver, start } from '../../people/play';
import { LEVEL } from '../volcano/places.js';
import { berths, ember, path } from '../volcano/play';
import { pane, Vent } from '../volcano/water';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 9.6;
const cam = path(KEYS, LEN, { kicks: KICKS, ...FEEL });
/** the way home: metres sailed -> x, z, the way the bow looks */
const HOME = [[86, 57], [77, 57.5], [68, 61.5], [58, 70], [46, 79], [34, 84], [20, 86]];
const course = (d: number) => {
  let i = 0,
    l = 0;
  const long = (k: number) => Math.hypot(HOME[k + 1][0] - HOME[k][0], HOME[k + 1][1] - HOME[k][1]);
  while (i < HOME.length - 2 && d > l + long(i)) l += long(i++);
  const u = (d - l) / long(i),
    p = (k: number, c: number) => HOME[Math.max(0, Math.min(HOME.length - 1, k))][c],
    at = (c: number) => 0.5 * (2 * p(i, c) + (p(i + 1, c) - p(i - 1, c)) * u + (2 * p(i - 1, c) - 5 * p(i, c) + 4 * p(i + 1, c) - p(i + 2, c)) * u * u + (3 * p(i, c) - p(i - 1, c) - 3 * p(i + 1, c) + p(i + 2, c)) * u ** 3),
    by = (c: number) => 0.5 * (p(i + 1, c) - p(i - 1, c) + 2 * (2 * p(i - 1, c) - 5 * p(i, c) + 4 * p(i + 1, c) - p(i + 2, c)) * u + 3 * (3 * p(i, c) - p(i - 1, c) - 3 * p(i + 1, c) + p(i + 2, c)) * u * u);
  return [at(0), at(1), Math.atan2(by(0), by(1))];
};
export const rides = (t: number) => {
  const k = ramp(t, 3.05, 3.4),
    over = 0.35 * Math.sin(Math.PI * ramp(t, 3.2, 3.62));
  // three come home with their catch, one behind the other, clear of the mole and round its end
  const back = (n: number, ahead: number): Record<string, number[]> => {
    const [x, z, way] = course(ahead + 2.4 * t);
    return { ['fleet' + n]: [x, LEVEL + 0.05 * sin(t, 0.4, n * 0.3), z, 0, way, 0.03 * sin(t, 0.33, n * 0.2)], ['wake_fleet' + n]: [x, LEVEL + 0.09, z, 0, way, 0] };
  };
  const home = t < 6.9 ? { ...back(3, 0), ...back(4, 15), ...back(5, 30) } : {};
  return { ...berths(t), ...home, gauge: [0, -1.25 - 9 * (1 - k) + over + 0.07 * sin(t, 0.4), 0, 0, 0, 0] };
};
export const glows = (t: number) => {
  const c = 1 - 0.8 * ramp(t, 4.8, 6.4);
  return ember(t, [[88, 1.4, 34, 5 * c], [93, 1.4, 50, 5 * c], [78, 1.4, 17, 4 * c], [69.4, 1.2, 2, 1.6 * c]]);
};
const VENTS: Vent[] = [[86, 28], [90.5, 37], [93, 45], [95.5, 55], [81, 19], [75, 12]].map(([x, z], n) => ({ at: [x, -0.8, z], from: n < 2 ? -9 : 4.3 + 0.1 * n, size: n < 2 ? 2.4 : 3.4, much: 1.3, wind: [0.35, -0.3] }));
export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    C = cam(t),
    P = n.pose;
  if (i === 5) return { ...n, ...pane(C, 36, a.s!), t, vent: [185, 14, -120], high: 120 };
  if (i === 6) {
    const low = C.eye[1] < 8;
    return { ...n, ...pane(C, low ? 31 : 26, a.s! * 1), t, list: low ? [{ at: [73, 4.5, -7], size: 2.4, much: 1, wind: [0.3, -0.2] }, { at: [76, 7.5, 0], size: 2.8, much: 1, wind: [0.3, -0.2] }, { at: [80, 7, 10], size: 3, much: 1, wind: [0.3, -0.2] }] : VENTS };
  }
  if (t < 6.3) return { ...n, at: [0, -40, 0] };
  const poses: Record<number, any[]> = {
    0: [[0, { handR: [-0.46, 1.2], handL: [0.46, 1.2], yaw: 0.3, lean: 0.02, head: { tilt: 0.03 } }], [8.15, { handR: [-0.32, 2.28], handL: [0.44, 1.25], yaw: 0.05, lean: -0.05, head: { tilt: 0.1 } }, 0.24], [8.8, { handR: [-0.48, 1.4], handL: [0.5, 1.3], lean: 0.0, head: { tilt: -0.04, dy: 0.02 } }, 0.24]],
    1: [[0, { handR: [-0.46, 1.25], handL: [0.6, 2.0], yaw: 0.5 }], [8.1, { handR: [-0.62, 2.8], handL: [0.62, 2.8], lean: -0.1, yaw: 0.05, head: { tilt: -0.06, dy: 0.05 } }, 0.16], [8.75, { handR: [-0.5, 1.3], handL: [0.8, 2.15], lean: 0.02, yaw: 0.4, head: { tilt: 0.06, dy: 0 } }, 0.22]],
    2: [[0, { handR: [-0.2, 1.95], handL: [0.24, 1.95], yaw: -0.1 }], [8.3, { handR: [-0.1, 2.1], handL: [0.14, 2.1], lean: -0.04, head: { tilt: -0.1, dy: 0.03 } }, 0.2], [8.9, { handR: [-0.8, 2.1], handL: [0.46, 1.25], yaw: -0.35, head: { tilt: -0.06 } }, 0.22]],
    3: [[0, { handR: [-0.42, 1.2], handL: [0.42, 1.8], yaw: 0.2 }], [8.5, { handL: [0.24, 2.36], head: { tilt: -0.08 }, lean: -0.04 }, 0.24], [9.05, { handL: [0.42, 1.8], head: { tilt: 0.02 }, lean: 0 }, 0.22]],
    4: [[0, { handR: [-0.42, 1.2], handL: [0.5, 1.4], yaw: 0.4 }], [8.05, { handR: [-0.6, 2.7], handL: [0.6, 2.7], yaw: 0, head: { tilt: 0.04, dy: 0.05 } }, 0.14]],
  };
  n.pose = acts(P, t, poses[i]);
  shiver(n.pose, t, 0.004, i);
  if (i === 4 && t > 8.05) n.lift = 0.22 * Math.abs(Math.sin((t - 8.05) * 8.2)) * (1 - ramp(t, 9.1, 9.5));
  beats(t, F, (({
    0: [[0, { eyes: 'open', mouth: 'line', browUp: 1.2, look: [0.3, 0] }], [8.15, { eyes: 'lid', mouth: 'smile', browUp: 1.4 }], [8.8, { eyes: 'open', mouth: 'smile', browUp: 1.1, look: [0, 0] }]],
    1: [[0, { eyes: 'open', mouth: 'o', browUp: 1.5, look: [0.6, 0] }], [8.1, { eyes: 'happy', mouth: 'laugh' }], [8.75, { eyes: 'happy', mouth: 'grin' }]],
    2: [[0, { eyes: 'open', mouth: 'wobble', browUp: 1.6 }], [8.3, { eyes: 'happy', mouth: 'smile', browUp: 1.4 }]],
    3: [[0, { eyes: 'lid', mouth: 'line' }], [9.05, { eyes: 'lid', mouth: 'smirk', browUp: 1 }]],
    4: [[0, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0.4, -0.3] }], [8.05, { eyes: 'happy', mouth: 'laugh' }]],
  }) as any)[i]);
  if (i === 0 && blink(t, [9.15])) F.eyes = 'lid';
  return n;
}
