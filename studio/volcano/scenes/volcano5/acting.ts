/**
 * 0.0 he has an idea / 1.3 lifts the bucket / 2.2-3.0 pours sea water on a glowing stone: steam, and it is black / 3.3-4.4 back: the
 * firemen spray the front / 5.3 the jets fall short / 6.8 the look climbs the wall
 */
import { mix, ramp, sin, V3 } from '../../people/moves';
import { acts, beats, blink, Now, shiver, start } from '../../people/play';
import { berths, ember, hand, path, Roll, rolls } from '../volcano/play';
import { stand } from '../volcano/flows.js';
import { flight, Jet, pane, Vent } from '../volcano/water';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 8.9;
const cam = path(KEYS, LEN, { kicks: KICKS, ...FEEL });
const POUR = [2.2, 3.15],
  ON = [3.75, 3.95];
const BLOCKS: Roll[] = [
  { t: 6.3, d: 2.4, from: 78, to: 67.2, z: -4.4 },
  { t: 7.0, d: 1.9, from: 77, to: 67.6, z: 0.6 },
  { t: 3.0, d: 1.9, from: 76, to: 67.4, z: -2.6 },
];
/** his hand with the bucket: at his side, swung up, tipped over the stone */
const thor = (t: number) =>
  acts({ ...CAST[0].pose, head: { ...CAST[0].pose.head } }, t, [
    [-1, { handR: [-0.52, 1.35], handL: [0.66, 1.3], yaw: 0.05, lean: 0.0, head: { tilt: 0.05 } }],
    [0.35, { handR: [-0.5, 2.95], handL: [0.68, 1.26], yaw: 0.0, lean: -0.05, head: { tilt: -0.05, dy: 0.05 } }, 0.16],
    [1.3, { handR: [-0.5, 1.4], handL: [0.7, 1.42], yaw: 0.45, lean: 0.04, head: { tilt: 0.06, dy: 0 } }, 0.18],
    [1.72, { hip: [0, 1.16], handR: [-0.42, 1.2], handL: [0.62, 1.24], yaw: 0.5, lean: -0.06 }, 0.16],
    [2.02, { hip: [0, 1.28], handR: [0.62, 1.4], handL: [1.06, 1.86], yaw: 0.6, lean: 0.1, head: { tilt: 0.1 } }, 0.16],
    [3.2, { handR: [-0.45, 1.5], handL: [0.72, 1.6], yaw: 0.4, lean: -0.08, head: { tilt: -0.05, dy: 0.04 } }, 0.2],
    [3.9, { handR: [-0.48, 1.3], handL: [0.98, 2.5], yaw: 0.65, lean: 0.03, head: { tilt: 0 } }, 0.2],
    [5.5, { handR: [-0.42, 1.25], handL: [0.6, 1.5], yaw: 0.6, lean: 0.02 }, 0.24],
    [6.9, { handR: [-0.5, 2.7], handL: [0.6, 1.4], yaw: 0.5, lean: -0.16, head: { tilt: -0.2, dy: 0.05 } }, 0.24],
  ]);
const K0 = 0.5 * 1.03;
const bucket = (t: number): number[] => {
  const P = thor(t),
    at = CAST[0].p as V3,
    eye = cam(t).eye,
    tip = 1.75 * ramp(t, 2.1, 2.55) * (1 - ramp(t, 3.15, 3.45)),
    left = t > 3.5; // it is empty: he has put it down
  if (left) return [62.55, 0.51, 1.55, 0, 0.6, 0];
  const h = hand(at, eye, P.handL[0] + 0.02 + 0.62 * Math.sin(Math.min(tip, 1.57)), P.handL[1] - 0.02, K0, 0.1),
    ry = Math.atan2(eye[0] - at[0], eye[2] - at[2]);
  return [h[0], h[1], h[2], 0, ry, -tip + 0.05 * sin(t, 1.1) * (1 - ramp(t, 2, 2.2))];
};
export const rides = (t: number) => ({ ...berths(t), ...rolls('wall', BLOCKS, t), bucket: bucket(t) });
export const glows = (t: number) => {
  const cold = 1 - ramp(t, 2.6, 3.6);
  return [...ember(t, [[69.0, 0.9, -2.5, 1.5], [69.0, 1.1, 2.5, 1.7], [69.6, 1.0, 6.4, 1.3], [71.5, 5.5, 0, 1.8]]), ...ember(t + 3, [[62.75, 0.75, 3.1, 0.34 * cold]])];
};
const HITS: [V3, V3, number, number][] = [
  [[63.24, 1.38, 5.68], [69.45, 3.3, -0.5], 0.75, ON[0]],
  [[65.2, 1.42, 6.62], [69.65, 4.4, 2.5], 0.7, ON[1]],
];
/** the pressure goes: from "weak" on the water falls short */
const JETS = (t: number): Jet[] => {
  const w = ramp(t, 5.5, 6.5);
  return HITS.map(([from, to, high, on], i) => ({ from, to: [mix(to[0], 68.6, w), mix(to[1], 1.5 + 0.2 * i, w), mix(to[2], to[2] * 0.6 + 1.4, w)], high: mix(high, 0.32, w), wide: mix(0.07, 0.046, w), on: on + 0.1 * i }));
};

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    C = cam(t),
    P = n.pose;
  if (i === 7) return { ...n, ...pane(C, 30, a.s!), t, vent: [165, 20, -190], high: 130 };
  if (i === 8) return { ...n, at: [65.5, 0, 0.5], s: t + 5 };
  if (i === 3) return t < ON[0] ? { ...n, at: [0, -40, 0] } : { ...n, ...pane(C, 6.4, a.s!), t, list: JETS(t) };
  if (i === 4) {
    // the bucket's water: from its lip in an arc on the stone
    const b = bucket(t),
      eye = C.eye,
      lip = hand([b[0], 0, b[2]], eye, -0.16, 0, 1, 0.02);
    if (t < POUR[0] || t > POUR[1] + 0.4) return { ...n, at: [0, -40, 0] };
    return { ...n, ...pane(C, 2.6, a.s!), t, list: [{ from: [lip[0], b[1] - 0.12, lip[2]], to: [63.0, 0.72, 2.95], high: 0.04, wide: 0.1, on: POUR[0] + 0.1, off: POUR[1] }] };
  }
  if (i === 5) {
    if (t < 3.3) return { ...n, at: [0, -40, 0] };
    const J = JETS(t),
      big = 1 - 0.45 * ramp(t, 5.5, 6.5),
      list: Vent[] = J.map((j, k) => ({ at: j.to, from: HITS[k][3] + flight(j), size: 1.5 * big, much: 1.3 }));
    return { ...n, ...pane(C, 7.6, a.s!), t, list: [...list, { at: [63, 0.6, 2.9], from: 2.4, to: 4.6, size: 0.7, much: 0.8 }, { at: [73, -1, 11], size: 2.4, much: 1 }] };
  }
  if (i === 6) return t > 3.6 || t < 2.3 ? { ...n, at: [0, -40, 0] } : { ...n, ...pane(C, 3.0, a.s!), t, list: [{ at: [63, 0.6, 2.9], from: 2.42, size: 0.62, much: 1.5, wind: [-0.1, -0.35] }] };
  n.at = [a.p[0], stand(a.p[0], a.p[2]), a.p[2]];
  if (i === 0) {
    n.pose = thor(t);
    shiver(n.pose, t, 0.004);
    beats(t, F, [
      [0, { eyes: 'open', mouth: 'line', browUp: 1.0, look: [0.4, 0.1] }],
      [0.35, { eyes: 'ring', mouth: 'grin', browUp: 1.9, look: [0, -0.2] }],
      [1.0, { eyes: 'happy', mouth: 'smile', browUp: 1.4 }],
      [1.35, { eyes: 'open', mouth: 'smirk', browUp: 1.0, look: [0.7, 0.5] }],
      [2.05, { eyes: 'open', mouth: 'teeth', brow: 0.4, look: [0.7, 0.6] }],
      [2.6, { eyes: 'ring', mouth: 'o', brow: 0, browUp: 1.8, look: [0.7, 0.6] }],
      [3.2, { eyes: 'open', mouth: 'grin', browUp: 1.4, look: [0.1, 0] }],
      [3.9, { eyes: 'open', mouth: 'O', browUp: 1.2, look: [0.8, -0.2] }],
      [5.5, { eyes: 'open', mouth: 'line', browUp: 1.2, look: [0.8, 0] }],
      [6.9, { eyes: 'ring', mouth: 'o', browUp: 2, look: [0.5, -0.9] }],
    ]);
    if (blink(t, [0.9, 3.6])) F.eyes = 'lid';
    return n;
  }
  // the firemen: feet apart, the nozzle in both hands, it pulls at them
  const on = HITS[i - 1][3],
    run = ramp(t, on - 0.05, on + 0.1),
    kick = 0.02 * sin(t, 7.3 + i) * run,
    weak = ramp(t, 5.6, 6.0);
  n.pose = acts(P, t, [
    [-1, { hip: [0, 1.2], handR: [0.5, 2.05], handL: [0.98, 2.36], yaw: 0.75, lean: 0.12, footR: [-0.42, 0], footL: [0.36, 0], head: { tilt: 0.02 } }],
    [on, { lean: -0.04, hip: [-0.04, 1.14] }, 0.08],
    [on + 0.3, { lean: 0.16, hip: [0.02, 1.18] }, 0.2],
    [i === 1 ? 5.75 : 6.3, { yaw: i === 1 ? 0.25 : 0.75, lean: i === 1 ? 0.0 : 0.05, head: { tilt: i === 1 ? 0.12 : -0.05 } }, 0.2],
    [6.95 + 0.12 * i, { yaw: 0.7, lean: -0.14, hip: [-0.04, 1.2], head: { tilt: -0.18, dy: 0.05 } }, 0.24],
  ]);
  n.pose.handR = [n.pose.handR[0] + kick, n.pose.handR[1] + kick];
  n.pose.handL = [n.pose.handL[0] + kick, n.pose.handL[1] + kick * 0.6];
  shiver(n.pose, t, 0.004 + 0.008 * run * (1 - weak), i);
  beats(t, F, i === 1
    ? [[0, { eyes: 'open', mouth: 'teeth', brow: 0.6, look: [0.8, -0.1] }], [5.75, { eyes: 'open', mouth: 'wobble', brow: 0, browUp: 1.6, look: [0.7, 0.6] }], [7.05, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0.6, -0.9] }]]
    : [[0, { eyes: 'squeeze', mouth: 'teeth', brow: 0.5 }], [4.6, { eyes: 'open', mouth: 'teeth', brow: 0.6, look: [0.8, -0.2] }], [6.3, { eyes: 'open', mouth: 'line', brow: 0, browUp: 1.5, look: [0.8, -0.2] }], [7.2, { eyes: 'ring', mouth: 'o', browUp: 2, look: [0.6, -0.9] }]]);
  return n;
}
