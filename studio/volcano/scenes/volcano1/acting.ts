/**
 * 0.0 two o'clock at night, he snores / 0.95 out over the sleeping town / 2.4 two friends on their way home, one tells, one laughs / 3.36 a
 * jerk / 3.8 fire stands up out of the hill behind them, and they turn to look
 */
import { along, hop, mix, ramp, sin, stride, V3, Way } from '../../people/moves';
import { acts, beats, faces, head, Now, shiver, start } from '../../people/play';
import { speech } from '../../people/speak';
import WORDS from '../volcano/words.json';
import { flight } from '../../film/camera.mjs';
import { DOWN, firelight } from '../volcano/eruption';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 5.3,
  JERK = 3.36,
  FIRE = 3.8;
const PATH = flight(KEYS as any, LEN + 0.1, FPS, { kicks: KICKS, ...FEEL }),
  eyeAt = (t: number) => {
    const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
      i = Math.floor(f);
    return PATH[i].eye.map((x: number, k: number) => x + (PATH[i + 1].eye[k] - x) * (f - i)) as V3;
  };
const LONG = 1.5; // one breath
/** 0 empty, 1 full: in quickly with a snore, a short halt, out slowly through the lips */
export const lungs = (t: number) => {
  const q = (((t + 0.62) / LONG) % 1 + 1) % 1;
  return ramp(q, 0.0, 0.36) * (1 - ramp(q, 0.46, 0.97));
};

/** the two with the lantern: down the street, towards us */
const WAYS: Way[] = [
  [[-1, -0.62, 0, -14.4], [JERK, -0.47, 0, -9.9], [9, -0.47, 0, -9.9]],
  [[-1, 0.4, 0, -14.3], [JERK + 0.05, 0.49, 0, -9.8], [9, 0.49, 0, -9.8]],
];
export const glows = (t: number) => {
  const [x, , z] = along(WAYS[0], t).at;
  return [...firelight(1.7 * (t - FIRE), false, 0.55), [x - 0.35, 1.0, z + 0.3, 1.5, 0.85, 0.3]];
};
const tells = speech(WORDS, 1.1, 3.3); // the one with the lantern: "a whole island in Iceland, asleep"
const road = (x: number) => -0.045 * (x / 2.4) ** 2;

/** the two friends */
function friend(i: number, t: number, n: Now): Now {
  const s = along(WAYS[i], t),
    J = JERK + i * 0.05,
    B = FIRE + 0.22 + i * 0.1,
    side = i ? 1 : -1;
  let P = n.pose;
  n.at = [s.at[0], road(s.at[0]), s.at[2]];
  if (i === 0) {
    P.handR = [-0.72, 1.72 + 0.05 * sin(t, 1.7)];
    P.wind = [0.16, 0.1, t * 0.6];
  } else {
    P.handL = [0.86, 2.02 + 0.14 * sin(t, 2.2)];
    P.handR = [-0.36, 1.5];
    P.bendR = -1;
    head(P).tilt = -0.14;
  }
  if (t < J) stride(P, { ...s, way: s.way + 0.4 * i }, 0.5, { gait: 'walk', eye: eyeAt(t), arms: 0 });
  P = acts(P, t, [
    [J, { hip: [0, 1.08], lean: 0.14 * side, footR: [-0.36, 0], footL: [0.36, 0], handR: [-0.95, 1.6], handL: [0.95, 1.6], kneeR: 0.9, kneeL: -0.9, head: { tilt: 0.1 * side }, hat: { up: 0.3, tilt: 0.1 } }, 0.1],
    [J + 0.18, { hip: [0, 1.24], lean: -0.05 * side, handR: [-0.6, 1.4], handL: [0.6, 1.4], head: { tilt: -0.12 * side }, hat: { up: 0, tilt: 0 } }, 0.14],
    // the light behind them: they turn to each other and to the hill
    [B, { lean: 0.1 * side, yaw: -0.72 * side, handR: i ? [-0.5, 1.9] : [-0.86, 1.95], handL: [0.62, 1.9], head: { tilt: 0.08 * side, dy: 0.05 } }, 0.16],
    [B + 0.5, { hip: [0, 1.12], lean: -0.1 * side, yaw: 0, handR: i ? [-0.44, 2.4] : [-0.95, 2.2], handL: i ? [0.44, 2.4] : [0.5, 2.3], head: { tilt: -0.1 * side, dy: 0 } }, 0.12],
  ]);
  if (t > J + 0.15) shiver(P, t, t > B + 0.5 ? 0.012 : 0.006, i * 0.3);
  n.pose = P;
  n.lift = 0.1 * hop(t, J, 0.14) + 0.22 * hop(t, B + 0.44, 0.2);
  beats(t, n.face, [
    [0, i ? { eyes: 'happy', mouth: 'laugh', browUp: 1.1 } : { eyes: 'lid', mouth: 'smirk', look: [0.8, 0], browUp: 0.6 }],
    [J + 0.03, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0, 0] }],
    [J + 0.32, { eyes: 'open', mouth: 'wobble', look: [-0.7 * side, 0], browUp: 1.2 }],
    [B, { eyes: 'ring', mouth: 'O', look: [-0.8 * side, -0.6], browUp: 2 }],
    [B + 0.5, { eyes: 'ring', mouth: i ? 'teeth' : 'O', look: [0, 0], browUp: 2 }],
  ]);
  if (i === 0 && t < J) n.face.mouth = tells(t - 1.1) ?? n.face.mouth;
  return n;
}

export function act(i: number, t: number): Now {
  const n = start(CAST[i]),
    P = n.pose,
    air = lungs(t),
    late = lungs(t - 0.07);
  if (i === 1) return { ...n, at: [-0.26, 3.71 + 0.01 * late, 4.14], big: 0.1 + 0.9 * (1 - air) ** 1.4, zzz: t + 3, faint: ramp(t, 1.3, 1.6) };
  if (i === 10 || i === 11 || i > 12) return { ...n, s: 1.7 * (t - FIRE), t: t - FIRE, air: 0.6, row: Math.max(1, i - 11) }; // it stands up fast
  if (i === 12) {
    // the crack: on a card just behind them
    const eye = eyeAt(t);
    return { ...n, at: [eye[0], -0.6, -11.6], front: [0, 1], s: t - JERK, eye, view: [0, -1], unit: 0.5 * CAST[12].s!, lines: DOWN, near: eye[2] + 11.2, far: 1e3 };
  }
  if (i > 7) return friend(i - 8, t, n);
  if (i > 1) return { ...n, front: undefined, zzz: t + 3 + i * 0.7, faint: ramp(t, JERK, JERK + 0.4) }; // the whole island sleeps
  faces(P, [0, 1], eyeAt(t), CAST[0].p); // he lies looking down the bed; the camera goes round him
  P.rests = 1.72;
  P.lean = 0.3; // he lies on his side, the cheek in the pillow, the quilt up to his chin
  P.hip = [-0.3, 1.15 + 0.025 * air];
  const h = head(P);
  h.tilt = 0.3 - 0.07 * late + (air > 0.1 && air < 0.95 && lungs(t + 0.02) > air ? 0.012 * sin(t, 17) : 0); // the snore rattles him
  h.dy = 0.02 * late;
  P.hat = { flop: [mix(0.3, 0.12, late), mix(-0.6, -0.74, late)] };
  Object.assign(n.face, air > 0.12 && lungs(t + 0.02) > air ? { mouth: 'O', browUp: 1.2 } : { mouth: 'o', browUp: 0.4 });
  return n;
}
