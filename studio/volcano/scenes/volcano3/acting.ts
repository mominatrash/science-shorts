/** 0.0 blue light sweeps over him, the bubble bursts / 0.17 he shoots up out of the pillow / 0.5 a look at the window / 0.75 the window: the hill burns */
import { hop, ramp, sin, V3 } from '../../people/moves';
import { acts, beats, faces, Now, shiver, start } from '../../people/play';
import { firelight } from '../volcano/eruption';
import { flight } from '../../film/camera.mjs';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 1.12;
const PATH = flight(KEYS as any, LEN + 0.1, FPS, { kicks: KICKS, ...FEEL }),
  eyeAt = (t: number) => {
    const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
      i = Math.floor(f);
    return PATH[i].eye.map((x: number, k: number) => x + (PATH[i + 1].eye[k] - x) * (f - i)) as V3;
  };
const BURNS = 2.0,
  POP = 0.13,
  UP = 0.17;
/** the engine's beacons and the fire, both through the window; the fire's own light stands too far off to reach him alone */
export const glows = (t: number) => {
  const b = Math.max(0, sin(t + 0.12, 1.9)) ** 2,
    f = 1 + 0.16 * sin(t, 5.3) + 0.1 * sin(t, 8.7);
  return [...firelight(t + BURNS, false, 0.5), [0.55, 4.7, 3.75, 0.02 * b, 0.16 * b, 0.95 * b], [-0.55, 4.75, 3.8, 0.5 * f, 0.15 * f, 0.02 * f]];
};

export function act(i: number, t: number): Now {
  const n = start(CAST[i]);
  if (i > 1) return { ...n, s: t + BURNS, t: t + BURNS };
  if (i === 1) return { ...n, at: [-0.26, 3.77, 4.1], big: 0.75 + 1.2 * ramp(t, 0, POP), pop: t < POP ? -1 : t - POP };
  n.pose = acts({ ...n.pose, head: { tilt: 0.26 } }, t, [
    [UP - 0.06, { hip: [0, 1.2], head: { tilt: 0.3, dy: -0.05 }, hat: { flop: [0.34, -0.55] } }, 0.06],
    [UP, { hip: [0, 1.74], lean: -0.05, handR: [-0.98, 2.95], handL: [0.98, 2.95], head: { tilt: -0.06, dy: 0.1 }, hat: { flop: [0.0, -1.02] } }, 0.1],
    [UP + 0.17, { hip: [0, 1.6], lean: 0.02, handR: [-0.6, 2.72], handL: [0.6, 2.72], head: { tilt: 0.04, dy: 0 }, hat: { flop: [0.12, -0.72] } }, 0.12],
    [UP + 0.38, { lean: 0.12, handR: [-0.66, 2.5], handL: [0.6, 2.62], head: { tilt: 0.16, dx: 0.05 }, yaw: 0.7, hat: { flop: [-0.1, -0.76] } }, 0.12],
  ]);
  faces(n.pose, [0, 1], eyeAt(t), CAST[0].p);
  if (t > UP + 0.2) shiver(n.pose, t, 0.009);
  n.lift = 0.1 * hop(t, UP, 0.24);
  beats(t, n.face, [
    [0, { eyes: 'happy', mouth: 'o', browUp: 0.4 }],
    [POP, { eyes: 'squeeze', mouth: 'chew', brow: 0.3 }],
    [UP + 0.03, { eyes: 'ring', mouth: 'O', browUp: 2.1, look: [0, 0] }],
    [UP + 0.24, { eyes: 'ring', mouth: 'wobble', browUp: 1.8, look: [0, 0] }],
    [UP + 0.38, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0.9, -0.3] }],
  ]);
  return n;
}
