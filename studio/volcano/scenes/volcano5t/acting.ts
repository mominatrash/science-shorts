/**
 * 0.0 he thinks, a bucket in his hand / 0.42 the idea: up goes the hand / 1.0 he puts his glasses right, they flash / 1.62 he swings back,
 * holds / 2.08 and throws: water on the glowing stone / 2.4 it bursts into steam, he starts back / 3.1 he leans in: black / 3.5 it works
 */
import { mix2, ramp, sin, V3 } from '../../people/moves';
import { acts, beats, blink, head, Now, start } from '../../people/play';
import { speech } from '../../people/speak';
import WORDS from '../volcano/words.json';
import { berths, ember, hand, path, rolls } from '../volcano/play';
import { stand } from '../volcano/flows.js';
import { VENT } from '../volcano/places.js';
import { deep, pane } from '../volcano/water';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 4.1;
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
export const rides = (t: number) => ({ ...berths(t), ...rolls('wall', [], t), ...pail(t) });
export const glows = (t: number) => {
  const cold = 1 - ramp(t, HIT, HIT + 0.95);
  return [...ember(t, [[69.0, 0.9, -2.5, 1.5], [69.0, 1.1, 2.5, 1.7], [71.5, 5.5, 0, 1.8]]), ...ember(t + 3, [[62.0, 1.0, 3.5, 0.16 * cold]])];
};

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
  n.at = [a.p[0], stand(a.p[0], a.p[2]), a.p[2]];
  if (i === 7) {
    const s = t - 2.5;
    return s < 0 || s > 0.8 ? away : { ...n, at: hand(HIS, C.eye, -0.05, 0, K0, 0.05), dust: s };
  }
  n.pose = thor(t);
  const P = n.pose,
    b = brim(t),
    q = tips(t),
    foot: [number, number] = [b[0] - (0.31 * Math.sin(q) + 0.05 * Math.cos(q)) / K0, b[1] - (0.31 * Math.cos(q)) / K0];
  // the tie swings after every turn of his body
  const swing = [[0.43, 0.5], [1.0, -0.35], [1.62, 0.8], [2.08, -1.3], [2.46, 1.2], [3.0, -0.6], [3.53, 0.6]].reduce((q, [a, k]) => q + (t > a ? k * Math.sin((t - a) * 12) * Math.exp(-(t - a) * 4.2) : 0), 0.05 * sin(t, 1.3));
  P.wind = [swing, 0, 0];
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
