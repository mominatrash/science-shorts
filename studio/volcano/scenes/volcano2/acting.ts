/**
 * 0.0 blue light sweeps over him, the bubble bursts / 0.17 he shoots up / 0.6 he looks at the window, and out we go / 1.9 a mother comes
 * down the street, her boy by the hand, a fireman shouts where to go; behind them two neighbours / 2.9 one old man has time for his coffee
 */
import { speech } from '../../people/speak';
import WORDS from '../volcano/words.json';
import { flight } from '../../film/camera.mjs';
import { along, cycle, hop, mix, ramp, Run, sin, stride, V3, Way } from '../../people/moves';
import { acts, beats, blink, faces, Now, reach, shiver, start } from '../../people/play';
import { DOWN, firelight } from '../volcano/eruption';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 4.1;
const BURNS = 2.0; // so long the hill has been burning when the take begins
const POP = 0.13,
  UP = 0.17;
const PATH = flight(KEYS as any, LEN + 0.1, FPS, { kicks: KICKS, ...FEEL }),
  eyeAt = (t: number) => {
    const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
      i = Math.floor(f);
    return PATH[i].eye.map((x: number, k: number) => x + (PATH[i + 1].eye[k] - x) * (f - i)) as V3;
  };
/** the fire and the engine's beacons; indoors both reach him through the window */
export const glows = (t: number) => {
  const b = Math.max(0, sin(t + 0.12, 1.9)) ** 2,
    f = 1 + 0.16 * sin(t, 5.3) + 0.1 * sin(t, 8.7);
  return [...firelight(t + BURNS, true, 0.55), [0.55, 4.7, 3.75, 0.02 * b, 0.16 * b, 0.95 * b], [-0.55, 4.75, 3.8, 0.5 * f, 0.15 * f, 0.02 * f]];
};

const shouts = speech(WORDS, 6.5, 8.4); // the fireman: "to the harbour!"
const ground = (x: number) => (Math.abs(x) > 2.45 ? 0.1 : -0.045 * (x / 2.4) ** 2);
/** [seconds, x, y, z]: they are running before the take begins and after it ends */
const run = (via: Run['via'], a = 0.6, b = 4.2): Run => ({ a, b, via, go: 0.05, halt: 0.05 }); // some 3.6 m in a second: a step takes eight frames
const WAYS: (Way | Run | null)[] = [
  null,
  run([[-1.45, 0, -11.6], [-1.0, 0, -7.4], [0.45, 0, -3.1], [0.95, 0, 1.2]]), // both pass on the camera's right side, never between them
  null,
  [[0, -1.12, 0, -1.6], [2.8, -1.06, 0, -3.9], [9, -1.06, 0, -3.9]], // the only one who walks up the street, towards the fire; he stops for his coffee
  null,
  run([[-0.95, 0, -18.4], [-0.9, 0, -14.1], [-0.75, 0, -9.8], [-0.4, 0, -5.4]]),
  run([[-1.95, 0, -19.6], [-1.9, 0, -15.2], [-1.75, 0, -10.9], [-1.4, 0, -6.6]]),
];

/** the mother and her boy: he keeps beside her, a little behind; between them two hands that hold each other */
const hers = (t: number) => {
  const s = along(WAYS[1]!, t),
    her: V3 = [s.at[0], ground(s.at[0]), s.at[2]],
    boy: V3 = [s.at[0] + 0.74, 0, s.at[2] - 0.22];
  boy[1] = ground(boy[0]);
  return { s, boy, hands: [mix(her[0], boy[0], 0.6), 0.86 + 0.03 * Math.sin(4 * Math.PI * cycle(s.way, 0.5, 'flee')), mix(her[2], boy[2], 0.6)] as V3 };
};
/** out of the pillow with a start, then a look at the window */
function waking(n: Now, t: number, eye: V3): Now {
  n.pose = acts({ ...n.pose, rests: 1.72, hip: [-0.3, 1.16], lean: 0.3, head: { tilt: 0.27 } }, t, [ // he lies as in the take before
    [UP - 0.06, { hip: [-0.28, 1.12], lean: 0.26, head: { tilt: 0.3, dy: -0.03 }, hat: { flop: [0.34, -0.55] } }, 0.06],
    [UP, { hip: [0, 1.74], lean: -0.05, handR: [-0.86, 3.24], handL: [0.86, 3.24], head: { tilt: -0.06, dy: 0.1 }, hat: { flop: [0.0, -1.02] } }, 0.1],
    [UP + 0.17, { hip: [0, 1.6], lean: 0.02, handR: [-0.8, 3.02], handL: [0.8, 3.02], head: { tilt: 0.04, dy: 0 }, hat: { flop: [0.12, -0.72] } }, 0.12],
    [UP + 0.5, { hip: [-0.16, 1.62], lean: 0.12, handR: [-0.78, 2.98], handL: [0.62, 2.96], head: { tilt: 0.16, dx: 0.05 }, yaw: 0.6, hat: { flop: [-0.1, -0.76] } }, 0.12],
  ]);
  const upright = ramp(t, UP, UP + 0.14);
  n.at = [CAST[0].p[0], CAST[0].p[1], CAST[0].p[2] + 0.085 * upright + 0.05 * ramp(t, UP + 0.36, UP + 0.6)]; // who sits up comes away from the pillow
  faces(n.pose, [0, 1], eye, CAST[0].p);
  if (t > UP + 0.2) shiver(n.pose, t, 0.009);
  n.lift = 0.1 * hop(t, UP, 0.24);
  beats(t, n.face, [
    [0, { eyes: 'happy', mouth: 'o', browUp: 0.4 }],
    [POP, { eyes: 'squeeze', mouth: 'chew', brow: 0.3 }],
    [UP + 0.03, { eyes: 'ring', mouth: 'O', browUp: 2.1, look: [0, 0] }],
    [UP + 0.24, { eyes: 'ring', mouth: 'wobble', browUp: 1.8, look: [0, 0] }],
    [UP + 0.5, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0.9, -0.3] }],
  ]);
  return n;
}

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    k = 0.5 * (a.s ?? 1),
    P = n.pose,
    w = WAYS[i],
    eye = eyeAt(t);
  if (i === 10) return { ...n, at: [-0.26, 3.72, 4.14], big: 0.75 + 1.2 * ramp(t, 0, POP), pop: t < POP ? -1 : t - POP };
  if (i === 11) return { ...n, at: [eye[0], -0.6, -17.4], front: [0, 1], s: t + BURNS, eye, view: [0, -1], unit: 0.5 * a.s!, lines: DOWN, near: eye[2] + 17.6, far: 1e3 }; // its near end lies behind the engine
  if (i === 0) return waking(n, t, eye);
  if (i >= 7) return { ...n, s: t + BURNS, t: t + BURNS, row: Math.max(1, i - 10) };
  if (w) {
    const s = along(w, t);
    n.at = [s.at[0], ground(s.at[0]), s.at[2]];
    (n as any).way = s.way;
    stride(P, { ...s, way: s.way + 0.67 * i }, k, { gait: i === 3 ? 'walk' : 'flee', eye, arms: [[0, 0], [1, 0], 0, [0, 1], 0, [0, 1], 1][i] as any }); // nobody runs in step with the other
  }
  // what shakes on a runner shakes with his steps: q once in two steps, up at every step
  const turn = w ? cycle(along(w, t).way + 0.67 * i, k, i === 3 ? 'walk' : 'flee') : 0,
    q = Math.sin(2 * Math.PI * turn),
    up = Math.cos(4 * Math.PI * turn);
  if (i === 1) {
    P.handL = reach(n.at!, eye, hers(t).hands, k);
    beats(t, F, [[0, { eyes: 'open', mouth: 'teeth', brow: 0.7, browUp: 0.6, look: [0.5, 0] }], [2.75, { eyes: 'side', mouth: 'O', browUp: 1.4, look: [-0.8, 0] }]]);
  }
  if (i === 2) {
    // he runs beside her on his own short legs, three steps to her two, his hand in hers
    const h = hers(t);
    n.at = h.boy;
    stride(P, { ...h.s, at: h.boy, way: h.s.way + 0.3 }, k, { gait: 'flee', eye, arms: [0, 1] });
    P.handR = reach(h.boy, eye, h.hands, k);
    n.over = undefined;
    beats(t, F, [[0, { eyes: 'happy', mouth: 'laugh', browUp: 1.4 }]]); // he thinks it is great
  }
  if (i === 3) {
    n.pose = acts(P, t, [
      [-1, { bendR: 1, handR: [0.5, 1.66] }],
      [2.72, { handR: [0.5, 1.72], yaw: 0.1, head: { tilt: 0.02 } }, 0.16],
      [3.0, { handR: [0.2, 2.36], head: { tilt: -0.1, dy: 0.02 } }, 0.16],
      [3.5, { handR: [0.5, 1.74], yaw: 0, head: { tilt: 0.08 } }, 0.16],
    ]);
    if (t > 3.0 && t < 3.6) n.over = 'R'; // the cup goes before his mouth
    beats(t, F, [[0, { eyes: 'lid', mouth: 'line', look: [0.3, 0] }], [3.02, { eyes: 'happy', mouth: 'o', browUp: 1 }], [3.5, { eyes: 'lid', mouth: 'smirk', look: [0, 0], browUp: 0.7 }]]);
    if (blink(t, [2.8])) F.eyes = 'happy';
  }
  if (i === 4) {
    n.pose = acts({ ...P, handR: [-0.9, 2.0], handL: [0.55, 1.5], head: { tilt: -0.1 } }, t, [
      [1.5, { handR: [-1.12, 2.72], lean: -0.12, head: { tilt: -0.16 } }, 0.1],
      [1.9, { handR: [-1.18, 1.5], lean: -0.26, head: { tilt: -0.24 } }, 0.1],
      [2.3, { handR: [-0.86, 2.8], lean: 0.06, head: { tilt: 0 } }, 0.13],
      [2.6, { handR: [-1.2, 1.42], lean: -0.28, head: { tilt: -0.22 } }, 0.1],
    ]);
    beats(t, F, [[0, { eyes: 'open', mouth: 'O', brow: 0.7, look: [-0.5, 0] }], [2.28, { eyes: 'open', mouth: 'teeth', brow: 0.8, look: [-0.6, 0] }], [2.6, { eyes: 'open', mouth: 'O', brow: 0.7, look: [-0.6, 0] }]]);
    F.mouth = shouts(t - 1.7) ?? F.mouth;
  }
  if (i > 4) {
    if (i === 5) P.handR = [-0.86, 2.2 + 0.09 * up];
    P.wind = [-0.7, 0.7 + 0.16 * up, turn];
    Object.assign(F, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] });
  }
  return n;
}
