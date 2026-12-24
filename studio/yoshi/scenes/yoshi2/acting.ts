/** 20.9 "and one night all the lights went out" / 22.7 the guard comes back / 23.6 the cell is empty / 24.6 irons broken / 25.5 slot torn out / 26.8 the secret was in the soup */
import type { Face, Pose } from '../../people/draw';
import { along, hop, mix, mix2, onfloor, ramp, seated, sin, snap, stride, there, V3 } from '../../people/moves';
import { AWAY, Now, beats, blink, head, start, sway } from '../yoshi/play';
import { CAST } from './actors';
import { KEYS } from './camera.mjs';
import { flight } from '../../film/camera.mjs';

export const FPS = 30,
  T0 = 20.9,
  LEN = 7.35;
/** where the camera is: a walk looks different from the side and from the front */
const PATH = flight(KEYS, LEN, FPS),
  eyeAt = (t: number) => PATH[Math.min(PATH.length - 1, Math.max(0, Math.round((t - T0) * FPS)))].eye as [number, number, number];
/** the lamps of the hall go out one after another, the farthest first */
const LAMPS = [22.8, 18, 13.2, 8.4].map((z, i) => ({ z, off: 21.95 - i * 0.14 }));
/** he runs up the middle of the hall, past the stove, then across to the door */
const LIGHTWAY: any = [[20, 0.3, 0, 17.0], [21.5, 0.3, 0, 17.0], [22.85, 0.4, 0, 21.7], [23.4, 1.62, 0, 23.72], [30, 1.62, 0, 23.72]];
/** he himself stops short of the door, beside the camera's way: it must never fly through his face */
const WAY: any = [[20, 0.3, 0, 17.0], [21.5, 0.3, 0, 17.0], [22.85, 0.4, 0, 21.7], [23.4, 1.7, 0, 23.22], [30, 1.7, 0, 23.22]];
/** light that moves or goes out: [x, y, z, red, green, blue], for every frame */
export const glows = (s: number) => {
  const t = s + T0,
    out: number[][] = LAMPS.map(({ z, off }) => {
      const k = t < off ? 1 : t < off + 0.16 ? 0.35 * (sin(t, 14) > 0 ? 1 : 0) : 0;
      return [0, 2.86, z, 2.3 * k, 1.6 * k, 0.8 * k];
    });
  const c = along(LIGHTWAY, t).at,
    k = ramp(t, 22.05, 22.3) * (1 + 0.06 * sin(t, 3.1) + 0.04 * sin(t, 7.3));
  const low = ramp(t, 25.2, 25.5);
  const by = ramp(t, 22.9, 23.35); // at the door he holds it away from the planks
  out.push([c[0] + 0.36 - 0.91 * by, 1.45 - 0.75 * low, c[2] + 0.35 + 0.35 * (1 - by), 1.3 * k, 0.75 * k, 0.28 * k]);
  // what falls through the peephole and the slot
  const p = ramp(t, 23.4, 23.8);
  out.push([2.75, 1.7 - 1.05 * low, 24.0, 0.55 * p * k * (1 - 0.65 * low), 0.32 * p * k * (1 - 0.65 * low), 0.12 * p * k * (1 - 0.65 * low)]);
  return out;
};

export function act(i: number, s: number): Now {
  const t = s + T0,
    a = CAST[i],
    n = start(a),
    F: Face = n.face,
    k = 0.5 * (a.s ?? 1);
  let P: Pose = n.pose;
  if (i === 0) {
    const w = along(WAY, t),
      peep = there(t, 23.3, 23.46, 23.9, 24.1);
    n.at = w.at;
    P.handL = [0.72, 2.2 + 0.03 * sin(t, 1.4)];
    P.bendL = 1;
    stride(P, w, k, { gait: 'run', arms: 0, eye: eyeAt(t) });
    P.lean += 0.16 * peep;
    sway(P, t, 0.8, 0.014, 0.2);
    if (n.held[0]) n.held[0] = { ...n.held[0], ang: 0.2 * sin(t, 1.7) };
    beats(t, F, [
      [21, { eyes: 'open', mouth: 'line', brow: -0.6 }],
      [23.2, { eyes: 'ring', mouth: 'o', look: [1, 0], browUp: 1.6 }],
    ]);
    if (t > 23.75) {
      // flat on the floor before the torn slot: only his face is to be seen in it
      n.at = [1.98, 0.01, 24.42];
      n.held = [];
      n.flip = false;
      const lie = 1.2 - 0.05 * snap(t, 25.55, 0.3);
      P = n.pose = { ...onfloor(a.pose, -1), hip: [-0.02, 0.4], lean: lie, handR: [0.3, 0.06], handL: [1.05, 0.06], head: { tilt: -0.92 + 0.1 * sin(t, 1.1), dx: 0.05 * sin(t, 0.8) } };
      Object.assign(F, { eyes: 'ring', mouth: t > 25.95 ? 'O' : 'o', browUp: 2, look: [t > 26.2 ? -0.8 : 0.6, 0], sweat: 0.7, brow: 0 });
    }
    return n;
  }
  if (i === 1) {
    // on his round; the lamps go out over his head; he stands like a post, only his eyes move
    const w = along([[20.5, -0.35, 0, 21.5], [21.75, -0.3, 0, 23.4], [40, -0.3, 0, 23.4]], t),
      fear = snap(t, 21.82, 0.25);
    n.at = t > 23.4 ? AWAY : w.at;
    stride(P, w, k, { eye: eyeAt(t) });
    P.handR = mix2(P.handR, [-0.5, 2.5], fear);
    P.handL = mix2(P.handL, [0.52, 2.5], fear);
    n.lift = 0.3 * hop(t, 21.84, 0.26);
    const h = head(P);
    h.tilt += 0.05 * fear * sin(t, 9);
    sway(P, t, 0.7, 0.012, 0.3);
    beats(t, F, [
      [20, { eyes: 'lid', mouth: 'o', look: [0, 0] }],
      [21.45, { eyes: 'open', mouth: 'line', look: [0, -0.9], browUp: 1.5 }],
      [21.82, { eyes: 'ring', mouth: 'wobble', look: [-0.8, 0], browUp: 2 }],
      [22.15, { look: [0.8, 0] }],
      [22.45, { mouth: 'O', look: [0, 0] }],
    ]);
    return n;
  }
  // the young one sleeps on the iron ball, wakes when it is dark, falls asleep again
  n.at = t > 23.2 ? AWAY : a.p;
  P = n.pose = seated({ ...P, lean: 0.1, handL: [0.42, 1.22], handR: [-0.4, 1.2] }, 0.66);
  const up = there(t, 21.86, 21.95, 22.35, 22.7);
  const h = head(P);
  h.tilt = 0.3 * (1 - up) + 0.05 * sin(t, 0.7);
  h.dy = -0.07 * (1 - up);
  Object.assign(F, up > 0.4 ? { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0, -0.6] } : { eyes: 'lid', blink: true, mouth: 'smile', browUp: 0 });
  return n;
}
