/**
 * 0.0 he thinks, a bucket in his hand / 0.42 the idea / 1.0 he puts his glasses right, they flash / 1.62 he swings back, holds / 2.08 and
 * throws: water on the glowing stone / 2.4 steam, he starts back / 3.0 he leans in: black / 3.5 it works / 3.9 the firemen spray the front /
 * 5.3 a trickle is all that comes / 6.6 up a house of six floors: grandpa drinks his coffee on its roof, the lava stands above him
 */
import { mix, mix2, ramp, sin, V3 } from '../../people/moves';
import { acts, beats, blink, head, Now, shiver, start } from '../../people/play';
import { speech } from '../../people/speak';
import WORDS from '../volcano/words.json';
import { berths, ember, hand, path, Roll, rolls } from '../volcano/play';
import { stand } from '../volcano/flows.js';
import { VENT } from '../volcano/places.js';
import { deep, flight, Jet, pane, Vent } from '../volcano/water';
import { bloom, ties } from '../volcano/more';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 9.2;
const cam = path(KEYS, LEN, { kicks: KICKS, ...FEEL });
const POUR = [2.14, 2.66],
  STONE: V3 = [62.46, 0.62, 2.76],
  HIT = 2.36;
const said = speech(WORDS, 20, 21.88); // "... a scientist called Thorbjorn": he says who he is
const thor = (t: number) =>
  acts({ ...CAST[0].pose, head: { ...CAST[0].pose.head } }, t, [
    // he thinks: the hand at his chin
    [-1, { handR: [0.06, 2.24], elbowR: [-0.1, -0.62, 1], handL: [0.68, 1.3], yaw: 0.12, lean: 0.03, head: { tilt: 0.1, dy: -0.02 } }],
    // down a little, then up with the idea
    [0.3, { hip: [0, 1.22], handR: [-0.62, 1.38], elbowR: [-0.42, -0.34, 1], lean: 0.07, head: { tilt: 0.12, dy: -0.05 } }, 0.1],
    [0.43, { hip: [0, 1.33], handR: [-1.0, 3.02], elbowR: [-0.62, 0.05, 1], handL: [0.72, 1.34], yaw: 0.0, lean: -0.07, head: { tilt: -0.08, dy: 0.07 } }, 0.12],
    [0.56, { hip: [0, 1.28], handR: [-0.97, 2.9], elbowR: [-0.62, 0.02, 1], lean: -0.04, head: { tilt: -0.04, dy: 0.03 } }, 0.1],
    // the glasses
    [0.98, { handR: [-0.4, 2.62], elbowR: [-0.66, -0.1, 1], handL: [0.68, 1.28], yaw: 0.04, lean: 0.0, head: { tilt: 0.07, dy: 0.0 } }, 0.13],
    [1.18, { handR: [-0.37, 2.69], head: { tilt: 0.02, dy: 0.03 } }, 0.08],
    // he swings back, low, and holds it
    [1.6, { hip: [-0.05, 1.12], handR: [-0.2, 1.2], elbowR: [-0.5, -0.3, 0], handL: [0.56, 1.22], yaw: 0.42, lean: -0.2, head: { tilt: -0.08, dy: -0.03 } }, 0.17],
    // and throws
    [2.06, { hip: [0.06, 1.3], handL: [1.3, 2.12], yaw: 0.66, lean: 0.24, head: { tilt: 0.12, dy: 0.02 } }, 0.1],
    [2.18, { hip: [0.04, 1.27], handL: [1.26, 2.0], lean: 0.18, head: { tilt: 0.08 } }, 0.12],
    // it bangs: he starts back
    [2.44, { hip: [-0.08, 1.2], handR: [-0.72, 1.75], handL: [1.14, 1.74], yaw: 0.44, lean: -0.24, head: { tilt: -0.16, dy: 0.05 } }, 0.1],
    [2.58, { hip: [-0.06, 1.24], handR: [-0.66, 1.62], handL: [1.1, 1.62], lean: -0.17, head: { tilt: -0.1, dy: 0.02 } }, 0.12],
    // he looks at it
    [2.98, { hip: [0.03, 1.2], handR: [-0.48, 1.3], handL: [0.76, 1.4], yaw: 0.62, lean: 0.16, head: { tilt: 0.12, dy: -0.02 } }, 0.16],
    // it works
    [3.4, { hip: [0, 1.2], handR: [-0.5, 1.62], yaw: 0.2, lean: 0.06, head: { tilt: 0.06, dy: -0.04 } }, 0.1],
    [3.52, { hip: [0, 1.34], handR: [-0.82, 3.12], elbowR: [-0.44, 0.44, 1], handL: [0.74, 1.42], yaw: 0.08, lean: -0.08, head: { tilt: -0.08, dy: 0.08 } }, 0.11],
    [3.64, { hip: [0, 1.28], handR: [-0.84, 3.0], elbowR: [-0.5, 0.36, 1], lean: -0.04, head: { tilt: -0.05, dy: 0.03 } }, 0.12],
  ]);
const K0 = 0.5 * 1.03,
  GRIP = 0.204; // the bail stands so high over the brim, the bucket hangs 0.3 below it
/** how far the bucket is tipped: the hand under it lifts its foot, the bail stays upright in the other */
const tips = (t: number) => (1.75 * ramp(t, 2.05, 2.2) + 0.25 * ramp(t, 2.2, 2.5)) * (1 - ramp(t, 2.6, 2.8));
const HIS: V3 = [CAST[0].p[0], stand(CAST[0].p[0], CAST[0].p[2]), CAST[0].p[2]];
/** the brim's middle on his card, in his units */
const brim = (t: number): [number, number] => {
  const h = thor(t).handL;
  return [h[0], h[1] - (GRIP - 0.01) / K0];
};
/** turns about y, then about the axis to the viewer, then about y again, as the engine's three angles */
const angles = (a: number, b: number, c: number): V3 => {
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)],
    m = [[ca * cb * cc - sa * sc, -ca * sb, ca * cb * sc + sa * cc], [sb * cc, cb, sb * sc], [-sa * cb * cc - ca * sc, sa * sb, -sa * cb * sc + ca * cc]];
  return Math.abs(m[0][2]) < 0.9999 ? [Math.atan2(-m[1][2], m[2][2]), Math.asin(m[0][2]), Math.atan2(-m[0][1], m[0][0])] : [Math.atan2(m[2][1], m[1][1]), Math.asin(Math.max(-1, Math.min(1, m[0][2]))), 0];
};
const pail = (t: number) => {
  const eye = cam(t).eye,
    view = Math.atan2(eye[0] - HIS[0], eye[2] - HIS[2]),
    tip = tips(t),
    turned = ramp(t, 1.6, 1.85) * (1 - ramp(t, 2.72, 2.95)), // it turns so that it can swing between its ears
    side = (-Math.PI / 2) * turned,
    b = brim(t),
    at = hand(HIS, eye, b[0], b[1], K0, -0.02 - 0.07 * turned), // the grip then points at the viewer: his fist closes round its near end
    // what hangs swings on after the hand has stopped
    after = (a: number, k: number) => (t > a ? k * Math.sin((t - a) * 13) * Math.exp(-(t - a) * 4.5) : 0),
    sway = (0.03 * sin(t, 1.1) + after(0.5, 0.16) + after(1.1, 0.07)) * (1 - ramp(t, 1.55, 1.75)) + after(2.85, 0.2) + after(3.6, 0.13);
  return {
    bucket: [...at, ...angles(view, -tip + sway, side)],
    bail: [...at, ...angles(view, 0.5 * sway, side)],
    brimful: tip < 0.75 && t < POUR[1] ? [...at, ...angles(view, -0.3 * tip, side)] : [0, -20, 0, 0, 0, 0],
  };
};
const ON = [3.62, 3.72],
  WEAK = 5.2; // the pressure goes
/** the house of six floors: where it stands and how it is turned, its roof, who is up there */
const FLAT: V3 = [67, 0, -9.5],
  TURN = -1.125,
  ROOF = 0.3 + 6 * 2.85;
const upon = (x: number, z: number): V3 => [FLAT[0] + Math.cos(TURN) * x + Math.sin(TURN) * z, ROOF, FLAT[2] - Math.sin(TURN) * x + Math.cos(TURN) * z];
const UP: Record<number, V3> = { 13: upon(-0.75, 2.2), 14: upon(0.6, 2.1) };
const THERE = 4.75; // the house stands there from now on, the picture looks elsewhere
const BLOCKS: Roll[] = [
  { t: 6.9, d: 2.4, from: 80, to: 69.4, z: -1.4 },
  { t: 3.4, d: 1.9, from: 76, to: 67.4, z: -2.6 },
  { t: 4.3, d: 2.0, from: 77, to: 67.6, z: 0.6 },
];
export const rides = (t: number) => ({ ...berths(t), ...rolls('wall', BLOCKS, t), ...pail(t), flats: t < THERE ? [0, -60, 0, 0, 0, 0] : [...FLAT, 0, TURN, 0], parked: t < THERE ? [64.4, 0.05, -9.6, 0, 0.12, 0] : [0, -60, 0, 0, 0, 0] });
export const glows = (t: number) => {
  const cold = 1 - ramp(t, HIT, HIT + 0.95);
  // the camera goes up past the house: the lamps below fade out of its sight, those above are there before they are seen
  const [low, high] = [1 - ramp(t, 7.0, 7.4), ramp(t, 6.3, 6.7)];
  return [
    ...ember(t, [[68.4, 2.3, -2.5, 1.5 * low], [69.0, 1.1, 2.5, 1.7 * low], [69.1, 5.6, 0.2, 1.5 * low], [71.7, 17.2, -6.2, 2.4 * high], [74, 17.5, -11, 2.4 * high], [72.5, 14, -8, 2.0 * high]]),
    ...ember(t + 3, [[62.0, 1.0, 3.5, 0.16 * cold]]),
  ];
};
/** the two nozzles and what they aim at; from WEAK on the water only just leaves them */
const HITS: [V3, V3, number][] = [
  [[63.24, 1.38, 5.68], [69.45, 3.3, -0.5], 0.75],
  [[65.2, 1.42, 6.62], [69.65, 4.4, 2.5], 0.7],
];
const JET = (t: number, i: number): Jet => {
  const w = ramp(t, WEAK + 0.12 * i, WEAK + 0.62 + 0.12 * i),
    [from, to, high] = HITS[i],
    pulse = 1 - 0.75 * ramp(t, 5.9, 6.05) + 0.6 * ramp(t, 6.12, 6.22) - 0.6 * ramp(t, 6.32, 6.5); // it stops, spits once more, drips
  return { from, to: [mix(to[0], from[0] + 0.62 * pulse, w), mix(to[1], 0.05, w), mix(to[2], from[2] - 0.62 * pulse, w)], high: mix(high, 0.05, w), wide: mix(0.075, 0.026 * (0.35 + 0.65 * pulse), w), on: ON[i] };
};
const calls = speech(WORDS, 20 + 3.6, 25.3); // "and the firemen began to spray it"

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    C = cam(t),
    away: Now = { ...n, at: [0, -40, 0] };
  if (i === 1) {
    // the bucket's water: from its lip in an arc on the stone
    const b = brim(t),
      q = tips(t),
      lip = hand(HIS, C.eye, b[0] + (0.165 * Math.cos(q)) / K0, b[1] - (0.165 * Math.sin(q)) / K0, K0, 0.0);
    if (t < POUR[0] || t > POUR[1] + 0.4) return away;
    return { ...n, ...pane(C, deep(C, STONE) + 0.12, a.s!), t, gush: { from: lip, to: STONE, high: 0.12, wide: 0.085, on: POUR[0], off: POUR[1] } };
  }
  if (i === 2) return t < HIT ? away : { ...n, ...pane(C, deep(C, STONE) + 0.16, a.s!), t, list: [{ at: [STONE[0] + 0.04, 0.5, STONE[2] - 0.05], from: HIT, to: 2.95, size: 0.4, much: 2.6, wind: [0.42, 0.1] }, { at: [STONE[0], 0.42, STONE[2]], from: 2.6, size: 0.26, much: 0.8, wind: [0.4, 0.1] }] };
  if (i === 10 || i === 11) return t < ON[i - 10] ? away : { ...n, ...pane(C, deep(C, HITS[i - 10][0]) + 0.03, a.s!), t, list: [JET(t, i - 10)] };
  if (i === 12) {
    // where the water hits there is steam, as long as it does; then only at the foot of the wall
    if (t < ON[0]) return away;
    const list: Vent[] = HITS.map(([from, to, high], k) => ({ at: to, from: ON[k] + flight({ from, to, high }), to: WEAK + 0.3 + 0.2 * k, size: 1.5, much: 1.3, wind: [0.2, -0.2] }));
    return { ...n, ...pane(C, Math.max(6.2, deep(C, [69.2, 0, 1]) - 0.4), a.s!), t, list: [...list, { at: [73, -1, 11], size: 2.4, much: 1 }] };
  }
  if (i === 3) return { ...n, ...pane(C, 190, a.s!), t, vent: VENT, high: 125 };
  if (i === 4) return { ...n, at: [65.5, 0, -0.5], s: t + 5 };
  const flash = (from: number, long: number) => (t - from) / long,
    lamp = (at: V3) => ({ at: [at[0], at[1] - 2 * 0.5 * a.s!, at[2]] as V3 });
  if (i === 5 || i === 6) {
    // on his glasses, then on the raised hand's side of the bucket
    const P = thor(t),
      [from, long, x, y] = i === 5 ? [1.24, 0.5, 0.2 + 0.0 * P.lean, 2.86] : [3.62, 0.46, 0.99, 0.86],
      q = flash(from, long);
    return q <= 0 || q >= 1 ? away : { ...n, ...lamp(hand(HIS, C.eye, x, y, K0, i === 5 ? 0.06 : 0.24)), glint: q, wide: i === 5 ? 0.62 : 0.6 };
  }
  if (i > 12) {
    // up on the roof: grandpa and his coffee, as calm as ever; beside him one who has seen how high it is
    if (t < 6) return away;
    n.at = UP[i];
    n.pose = acts(n.pose, t, i === 13
      ? [[-1, { handR: [-0.46, 1.2], handL: [0.44, 1.7], yaw: 0.35, lean: 0.02, head: { tilt: 0.04 } }], [8.05, { handL: [0.2, 2.42], yaw: 0.25, head: { tilt: -0.07 } }, 0.24], [8.75, { handL: [0.42, 1.75], yaw: 0.3, head: { tilt: 0.05 } }, 0.24]]
      : [[-1, { handR: [-0.5, 1.4], handL: [0.5, 1.4], yaw: 0.5, lean: 0.03, head: { tilt: 0.02 } }], [7.62, { hip: [0, 1.32], handR: [-0.4, 2.5], handL: [0.4, 2.5], yaw: 0.45, lean: -0.16, head: { tilt: -0.2, dy: 0.06 } }, 0.12], [8.5, { hip: [0, 1.22], handR: [-0.34, 2.36], handL: [0.36, 2.34], lean: -0.08, yaw: 0.1, head: { tilt: -0.06, dy: 0 } }, 0.16]]);
    shiver(n.pose, t, i === 13 ? 0.003 : 0.009, i);
    beats(t, F, i === 13
      ? [[0, { eyes: 'lid', mouth: 'line', browUp: 0.6, look: [0.3, 0] }], [8.05, { eyes: 'happy', mouth: 'line', browUp: 0.8 }], [8.75, { eyes: 'lid', mouth: 'smirk', browUp: 0.9, look: [0.2, 0] }]]
      : [[0, { eyes: 'open', mouth: 'line', browUp: 1.1, look: [0.6, -0.3] }], [7.62, { eyes: 'ring', mouth: 'O', browUp: 2.1, look: [0.5, -0.9] }], [8.5, { eyes: 'ring', mouth: 'wobble', browUp: 2, look: [0, 0] }]]);
    if (i === 13 && blink(t, [7.5])) F.eyes = 'happy';
    return n;
  }
  n.at = [a.p[0], stand(a.p[0], a.p[2]), a.p[2]];
  if (i === 7) {
    const s = t - 2.5;
    return s < 0 || s > 0.8 ? away : { ...n, at: hand(HIS, C.eye, -0.05, 0, K0, 0.05), dust: s };
  }
  if (i === 8 || i === 9) {
    // the firemen: feet apart, the nozzle in both hands, it pulls at them; then nothing comes: the first looks into it, the second at him
    if (t < 2.9) return away;
    const k = i - 8,
      on = ON[k],
      run = ramp(t, on - 0.05, on + 0.1) * (1 - ramp(t, WEAK, WEAK + 0.5)),
      kick = 0.022 * sin(t, 7.3 + k) * run,
      hold = { handR: [0.5, 2.05] as [number, number], handL: [0.98, 2.36] as [number, number] };
    n.pose = acts(n.pose, t, k === 0
      ? [
          [-1, { hip: [0, 1.2], ...hold, yaw: 0.75, lean: 0.12, footR: [-0.42, 0], footL: [0.36, 0], head: { tilt: 0.02 } }],
          [on, { lean: -0.08, hip: [-0.06, 1.12] }, 0.07],
          [on + 0.24, { lean: 0.17, hip: [0.03, 1.18] }, 0.2],
          [5.42, { hip: [0, 1.24], lean: 0.02, yaw: 0.5, head: { tilt: 0.1 } }, 0.16],
          [5.78, { hip: [0.1, 1.14], lean: 0.26, yaw: 0.85, head: { tilt: 0.16, dy: -0.03 } }, 0.18],
          [6.13, { hip: [-0.05, 1.22], lean: -0.1, yaw: 0.6, head: { tilt: -0.1, dy: 0.03 } }, 0.08],
          [6.42, { hip: [0, 1.22], lean: 0.02, yaw: 0.0, head: { tilt: 0.1, dy: -0.02 } }, 0.14],
        ]
      : [
          [-1, { hip: [0, 1.2], ...hold, yaw: 0.75, lean: 0.12, footR: [-0.42, 0], footL: [0.36, 0], head: { tilt: 0.02 } }],
          [on, { lean: -0.04, hip: [-0.04, 1.14] }, 0.08],
          [on + 0.3, { lean: 0.16, hip: [0.02, 1.18] }, 0.2],
          [5.66, { yaw: 0.2, lean: -0.02, head: { tilt: 0.06 } }, 0.18],
        ]);
    n.pose.handR = [n.pose.handR[0] + kick, n.pose.handR[1] + kick];
    n.pose.handL = [n.pose.handL[0] + kick, n.pose.handL[1] + kick * 0.6];
    shiver(n.pose, t, 0.004 + 0.008 * run, i);
    beats(t, F, k === 0
      ? [[0, { eyes: 'open', mouth: 'teeth', brow: 0.7, look: [0.8, -0.1] }], [5.42, { eyes: 'open', mouth: 'line', brow: 0, browUp: 1.5, look: [0.8, 0.5] }], [5.78, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0.9, 0.5] }], [6.13, { eyes: 'squeeze', mouth: 'wobble', browUp: 1.2 }], [6.42, { eyes: 'lid', mouth: 'line', brow: 0, browUp: 0.6, look: [0, 0] }]]
      : [[0, { eyes: 'squeeze', mouth: 'teeth', brow: 0.6 }], [4.4, { eyes: 'open', mouth: 'teeth', brow: 0.7, look: [0.8, -0.2] }], [5.66, { eyes: 'open', mouth: 'line', brow: 0, browUp: 1.5, look: [-0.7, 0.1] }]]);
    if (k === 0 && t < 5.4) F.mouth = calls(t - 3.6) ?? F.mouth;
    if (blink(t, k ? [6.2] : [6.6])) F.eyes = 'lid';
    return n;
  }
  n.pose = thor(t);
  const P = n.pose,
    b = brim(t),
    q = tips(t),
    foot: [number, number] = [b[0] - (0.31 * Math.sin(q) + 0.05 * Math.cos(q)) / K0, b[1] - (0.31 * Math.cos(q)) / K0];
  P.wind = ties(t, [[0.43, 0.5], [1.0, -0.35], [1.62, 0.8], [2.08, -1.3], [2.46, 1.2], [3.0, -0.6], [3.53, 0.6]]);
  // alive while he holds a pose: he breathes
  P.lean += 0.006 * sin(t, 0.8);
  head(P).tilt += 0.01 * sin(t, 0.8, 0.12);
  P.handR = mix2(P.handR, foot, ramp(t, 1.62, 1.8) * (1 - ramp(t, 2.42, 2.52)));
  P.handL = thor(t).handL;
  beats(t, F, [
    [0, { eyes: 'side', mouth: 'line', brow: 0.3, browUp: 0.4, look: [0.5, 0], sweat: 0.4 }],
    [0.36, { eyes: 'lid', mouth: 'line', brow: 0, sweat: undefined }],
    [0.43, { eyes: 'ring', mouth: 'laugh', browUp: 2.1, look: [0, -0.25] }],
    [0.98, { eyes: 'happy', mouth: 'smile', browUp: 1.3 }],
    [1.24, { eyes: 'open', mouth: 'smirk', brow: 0.35, browUp: 1.1, look: [0.2, 0] }],
    [1.62, { eyes: 'open', mouth: 'teeth', brow: 0.7, browUp: 0.4, look: [0.9, 0.5] }],
    [2.08, { eyes: 'open', mouth: 'O', brow: 0.5, browUp: 0.8, look: [0.9, 0.5] }],
    [2.44, { eyes: 'ring', mouth: 'O', brow: -0.2, browUp: 2.1, look: [0.8, 0.6] }],
    [2.98, { eyes: 'ring', mouth: 'o', brow: 0, browUp: 1.6, look: [0.8, 0.8], sweat: 0.25 }],
    [3.4, { eyes: 'lid', mouth: 'smile', browUp: 0.8, look: [0.2, 0], sweat: undefined }],
    [3.52, { eyes: 'happy', mouth: 'laugh', browUp: 1.9, look: [0, 0] }],
  ]);
  if (t < 0.42 || (t > 0.92 && t < 1.65)) n.over = 'R'; // at his chin and at his glasses the hand lies before the face
  if (t > 0.46) F.mouth = said(t) ?? F.mouth;
  if (F.sweat) F.sweat = 0.2 + 0.7 * (t > 2 ? (t - 2.98) / 0.42 : t / 0.4);
  if (blink(t, [1.5, 3.3])) F.eyes = 'lid';
  return n;
}
