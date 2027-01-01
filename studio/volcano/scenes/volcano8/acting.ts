/**
 * 0.0 the skipper tears fifteen days off his calendar / 1.4 up / 2.75 a hundred metres / 4.2-6.0 the edge of the lava goes from orange over
 * violet to black / 6.3 over it: what comes behind stands still / 7.9 those on the quay look, then the cod goes up again
 */
import { ramp, sin } from '../../people/moves';
import { acts, beats, blink, Now, shiver, start } from '../../people/play';
import { ties } from '../volcano/more';
import { calendar, cod } from '../volcano/props';
import { deckAt } from '../volcano/boat.js';
import { hand } from '../volcano/play';
import { LEVEL, VENT } from '../volcano/places.js';
import { berths, ember, path } from '../volcano/play';
import { pane, Vent } from '../volcano/water';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 9.2;
const cam = path(KEYS, LEN, { kicks: KICKS, ...FEEL });
/** the way home: metres sailed -> x, z, the way the bow looks */
const HOME = [[95, 56.6], [86, 57], [77, 57.5], [68, 61.5], [58, 70], [46, 79], [34, 84], [20, 86]];
const course = (sailed: number) => {
  let d = sailed + 9,
    i = 0,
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
  const k = ramp(t, 2.55, 2.95) * (1 - ramp(t, 3.96, 4.4)),
    over = 0.35 * Math.sin(Math.PI * ramp(t, 2.76, 3.15));
  // three come home with their catch, one behind the other, clear of the mole and round its end
  const back = (n: number, ahead: number): Record<string, number[]> => {
    const [x, z, way] = course(ahead + 2.4 * t);
    return { ['fleet' + n]: [x, LEVEL + 0.05 * sin(t, 0.4, n * 0.3), z, 0, way, 0.03 * sin(t, 0.33, n * 0.2)], ['wake_fleet' + n]: [x, LEVEL + 0.09, z, 0, way, 0] };
  };
  const home = t < 7.4 ? { ...back(3, 0), ...back(4, 18), ...back(5, 36) } : {};
  return { ...berths(t), ...home, gauge: [0, -1.25 - 24 * (1 - k) + over + 0.07 * sin(t, 0.4), 0, 0, 0, 0] };
};
/** the skipper on the foredeck of the first boat; how high it lies now, where it is */
const FORE = 2.7;
const deck = (t: number): [number, number, number] => {
  const [x, z, way] = course(2.4 * t);
  return [x + Math.sin(way) * FORE, LEVEL + 0.05 * sin(t, 0.4, 0.9) + deckAt(FORE), z + Math.cos(way) * FORE];
};
const DAY = 0.082, // seconds a day takes
  FIRST = 0.1;
const day = (t: number) => Math.max(1, Math.min(15, 1 + Math.floor((t - FIRST) / DAY)));
export const glows = (t: number) => {
  const c = (from: number, to: number) => 1 - 0.97 * ramp(t, from, to); // each goes out with the lava beside it
  return ember(t, [[88, 1.4, 34, 5 * c(4.25, 5.4)], [93, 1.4, 50, 5 * c(4.3, 5.5)], [78, 1.4, 17, 4 * c(4.45, 5.7)], [69.4, 1.2, 2, 1.6 * c(4.7, 6)]]);
};
const VENTS: Vent[] = [[86, 28], [90.5, 37], [93, 45], [95.5, 55], [81, 19], [75, 12]].map(([x, z], n) => ({ at: [x, -0.8, z], from: n < 2 ? -9 : 4.0 + 0.1 * n, size: n < 2 ? 2.4 : 3.4, much: 1.3, wind: [0.35, -0.3] }));
export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    C = cam(t),
    P = n.pose;
  if (i === 5) return { ...n, ...pane(C, 190, a.s!), t, vent: VENT, high: 125 };
  if (i === 6) {
    const low = t > 7.75;
    return { ...n, ...pane(C, low ? 31 : 26, a.s! * 1), t, list: low ? [{ at: [73, 4.5, -7], size: 2.4, much: 1, wind: [0.3, -0.2] }, { at: [76, 7.5, 0], size: 2.8, much: 1, wind: [0.3, -0.2] }, { at: [80, 7, 10], size: 3, much: 1, wind: [0.3, -0.2] }] : VENTS };
  }
  if (i === 7) {
    if (t > 2.3) return { ...n, at: [0, -40, 0] };
    const from = Array.from({ length: 14 }, (_, k) => FIRST + (k + 1) * DAY);
    return { ...n, ...pane(C, 2.5, a.s!), leaves: from.map((q, k) => ({ at: hand(deck(q), cam(q).eye, 0.42, 1.72, 0.52, 0.2), t: t - q, day: k + 1 })) };
  }
  if (i === 1 && t < 4.6) {
    // on his way home: the calendar in his left hand, the right tears and tears
    const go = t > FIRST && t < FIRST + 14.5 * DAY,
      u = go ? ((t - FIRST) / (2 * DAY)) % 1 : 0,
      pull = go ? Math.sin(Math.PI * u) : 0;
    n.at = deck(t);
    n.pose = acts(P, t, [
      [-1, { hip: [0, 1.26], handR: [-0.3, 2.0], handL: [0.0, 1.72], elbowL: [0.5, -0.2, 1], yaw: 0.05, lean: -0.02, head: { tilt: 0.04 } }],
      [FIRST + 14 * DAY, { handR: [-0.5, 2.6], elbowR: [-0.66, -0.05, 1], yaw: 0.3, lean: -0.08, head: { tilt: -0.08, dy: 0.04 } }, 0.12],
    ]);
    if (go) n.pose.handR = [-0.3 - 0.5 * pull, 1.95 + 0.62 * pull];
    n.pose.lean += 0.03 * sin(t, 0.45);
    n.held = [{ side: 'L', ang: 0, front: true, draw: (c) => (c.save(), c.translate(0, -0.12), calendar(day(t))(c), c.restore()) }];
    beats(t, F, [[0, { eyes: 'open', mouth: 'line', brow: 0.4, look: [0, 0.7] }], [0.55, { eyes: 'ring', mouth: 'o', brow: 0, browUp: 1.8, look: [0, 0.6] }], [FIRST + 14 * DAY, { eyes: 'ring', mouth: 'teeth', browUp: 1.9, look: [0.6, -0.2] }]]);
    return n;
  }
  if (t < 7.0) return { ...n, at: [0, -40, 0] };
  const YES = 8.28; // it holds
  const poses: Record<number, any[]> = {
    0: [[0, { handR: [-0.46, 1.2], handL: [0.46, 1.2], yaw: 0.5, lean: 0.02, head: { tilt: 0.03 } }], [YES - 0.1, { handR: [-0.36, 2.5], elbowR: [-0.64, -0.12, 1], yaw: 0.1, head: { tilt: 0.05 } }, 0.14], [8.62, { hip: [0, 1.3], handR: [-0.5, 1.3], handL: [0.8, 3.0], elbowL: [0.5, 0.3, 1], lean: -0.06, yaw: 0, head: { tilt: -0.05, dy: 0.05 } }, 0.12]],
    1: [[0, { handR: [-0.62, 1.85], elbowR: [-0.5, -0.3, 1], handL: [0.5, 1.3], yaw: 0.6 }], [YES, { hip: [0, 1.32], handR: [-0.86, 3.15], elbowR: [-0.62, -0.02, 1], handL: [0.66, 2.7], lean: -0.1, yaw: 0.05, head: { tilt: -0.06, dy: 0.06 } }, 0.12], [YES + 0.2, { hip: [0, 1.27], handR: [-0.84, 3.0], lean: -0.05, head: { tilt: -0.03, dy: 0.02 } }, 0.14]],
    2: [[0, { handR: [-0.2, 1.95], handL: [0.24, 1.95], yaw: 0.4 }], [YES + 0.1, { hip: [0, 1.32], handR: [-0.6, 2.9], handL: [0.6, 2.9], lean: -0.05, yaw: 0, head: { tilt: 0.06, dy: 0.05 } }, 0.13]],
    3: [[0, { handR: [-0.42, 1.2], handL: [0.42, 1.8], yaw: 0.3 }], [YES + 0.36, { handL: [0.44, 2.75], elbowL: [0.62, -0.1, 1], yaw: 0, head: { tilt: -0.08, dy: 0.03 }, lean: -0.04 }, 0.2]],
    4: [[0, { handR: [-0.42, 1.2], handL: [0.5, 1.4], yaw: 0.6 }], [YES + 0.04, { handR: [-0.6, 3.0], handL: [0.6, 3.0], yaw: 0, head: { tilt: 0.04, dy: 0.05 } }, 0.12]],
  };
  n.pose = acts(P, t, poses[i]);
  shiver(n.pose, t, 0.004, i);
  if (i === 4 && t > YES) n.lift = 0.24 * Math.abs(Math.sin((t - YES) * 8.2));
  if (i === 0) n.pose.wind = ties(t, [[7.6, 0.4], [YES, 0.6], [8.62, -0.9]]);
  if (i === 1) n.held = [{ side: 'R', ang: 0, draw: cod(1.3, 0.05 * sin(t, 0.9) + (t > YES ? 0.4 * Math.sin((t - YES) * 10) * Math.exp(-(t - YES) * 2.6) : 0)) }];
  beats(t, F, (({
    0: [[0, { eyes: 'open', mouth: 'line', browUp: 1.2, look: [0.7, 0] }], [YES - 0.1, { eyes: 'lid', mouth: 'smile', browUp: 1.4, look: [0, 0] }], [8.62, { eyes: 'happy', mouth: 'laugh', browUp: 1.6 }]],
    1: [[0, { eyes: 'open', mouth: 'line', browUp: 1.5, look: [0.8, 0] }], [YES, { eyes: 'happy', mouth: 'laugh', browUp: 1.6 }]],
    2: [[0, { eyes: 'open', mouth: 'wobble', browUp: 1.6, look: [0.7, 0] }], [YES + 0.1, { eyes: 'happy', mouth: 'laugh', browUp: 1.5 }]],
    3: [[0, { eyes: 'lid', mouth: 'line', look: [0.6, 0] }], [YES + 0.36, { eyes: 'happy', mouth: 'grin', browUp: 1.5 }]],
    4: [[0, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0.7, -0.2] }], [YES + 0.04, { eyes: 'happy', mouth: 'laugh', browUp: 1.5 }]],
  }) as any)[i]);
  if (i === 0 && blink(t, [7.9])) F.eyes = 'lid';
  return n;
}
