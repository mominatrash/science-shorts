/** 41.8 they say he put his shoulders out / 43.3 to get through the slot / 44.4 and off he goes */
import type { Face, Pose } from '../../people/draw';
import { along, hop, mix, mix2, ramp, seated, sin, snap, stride, there, V3 } from '../../people/moves';
import { AWAY, Now, beats, blink, head, start, sway } from '../yoshi/play';
import { flight } from '../../film/camera.mjs';
import { CAST } from './actors';
import { KEYS } from './camera.mjs';

export const FPS = 30,
  T0 = 41.8,
  LEN = 3.45;
const PATH = flight(KEYS, LEN, FPS),
  eyeAt = (t: number) => PATH[Math.min(PATH.length - 1, Math.max(0, Math.round((t - T0) * FPS)))].eye as V3;
/** the stove in the hall still burns low */
export const glows = (s: number) => {
  const f = 1 + 0.1 * sin(s, 4.1) + 0.07 * sin(s, 7.3);
  return [[1.45, 0.5, 21.2, 0.7 * f, 0.3 * f, 0.075 * f]];
};

export function act(i: number, s: number): Now {
  const t = s + T0,
    a = CAST[i],
    n = start(a),
    F: Face = n.face,
    k = 0.5 * (a.s ?? 1);
  let P: Pose = n.pose;
  if (t < 43.46) {
    // in the cell: one shoulder out, then the other; then the arms hang like ropes
    n.at = a.p;
    n.flip = true;
    const l = snap(t, 42.62, 0.3),
      r = snap(t, 42.94, 0.3),
      wind = there(t, 41.95, 42.4, 42.55, 42.62) + there(t, 42.72, 42.84, 42.88, 42.94);
    P.handL = mix2([0.36, 1.9], [0.3, 1.02 + 0.05 * sin(t, 5)], l);
    P.handR = mix2([-0.36, 1.9], [-0.3, 1.0 + 0.05 * sin(t, 5, 0.4)], r);
    P.lean = 0.16 * wind - 0.1 * l + 0.1 * r;
    P.hip = [0, 1.28 - 0.08 * wind];
    n.lift = 0.14 * hop(t, 42.62, 0.2) + 0.14 * hop(t, 42.94, 0.2);
    const h = head(P);
    h.tilt = -0.14 * wind + 0.12 * l * (1 - r);
    sway(P, t, 0.6, 0.012, 0);
    beats(t, F, [
      [41, { eyes: 'lid', mouth: 'line', look: [0.6, 0], browUp: 0.6 }],
      [42.2, { eyes: 'squeeze', mouth: 'teeth', browUp: 0 }],
      [42.62, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }],
      [42.8, { eyes: 'squeeze', mouth: 'teeth', browUp: 0 }],
      [42.94, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }],
      [43.15, { eyes: 'lid', mouth: 'smirk', browUp: 1, look: [0.8, 0.6] }],
    ]);
    return n;
  }
  if (t < 44.42) {
    // through the slot, head first, like toothpaste
    // on his belly at the height of the slot, hands first, then on the floor on his palms
    const q = ramp(t, 43.5, 44.4),
      wag = sin(t, 4.5) * (1 - q),
      x = mix(3.0, 1.76, q),
      door = (2.35 - x) / (Math.SQRT1_2 * k); // where on his own card the door is
    n.at = [x, 0, x + 21.65]; // along his own card, which keeps its direction: so he passes the door in the middle of the hole
    n.front = [-1, 1];
    n.flip = false;
    n.squeeze = { x: door, y: 0.6 / k, h: 0.33 / k };
    P = n.pose = { ...a.pose, hip: [0.35, 1.11 - 0.06 * q], lean: -1.54 + 0.05 * wag, handR: [-1.0, mix(1.0, 0.09, ramp(q, 0.42, 0.8))], handL: [-0.7, mix(0.95, 0.09, ramp(q, 0.5, 0.86))], footR: [1.72, 1.14 + 0.03 * wag], footL: [1.74, 1.04 - 0.03 * wag], kneeR: 0.1, kneeL: 0.1, turnR: 0.4, turnL: 0.4, head: { tilt: mix(-0.38, 1.0, ramp(q, 0.4, 0.66)) + 0.06 * wag, dx: 0, dy: 0.08 * ramp(q, 0.4, 0.66) } }; // the head in line with the body until it is through
    Object.assign(F, q < 0.75 ? { eyes: 'squeeze', mouth: 'teeth', browUp: 0.6, sweat: 0.7 } : { eyes: 'happy', mouth: 'smile', browUp: 1.6 });
    return n;
  }
  // out: up from the floor, a look to both sides, and off down the dark hall on the tips of his toes
  const UP = 44.42,
    w = along([[UP, 1.62, 0, 23.27], [44.72, 1.4, 0, 23.3], [45.6, 0.75, 0, 22.1], [50, 0.75, 0, 22.1]], t),
    up = ramp(t, UP, 44.72);
  n.at = w.at;
  n.flip = true;
  P.hip = [0, mix(0.62, 1.26, up)];
  P.lean = mix(0.5, 0.04, up);
  stride(P, w, k, { gait: 'sneak', arms: 0, flip: true, eye: eyeAt(t) });
  P.handR = mix2([-0.5, 0.5], [-0.5, 1.75], up);
  P.handL = mix2([0.6, 0.4], [0.42, 1.95], up);
  sway(P, t, 0.8, 0.012, 0);
  beats(t, F, [
    [44, { eyes: 'side', mouth: 'line', look: [1, 0], browUp: 1.4 }],
    [44.72, { look: [-1, 0] }],
    [44.92, { eyes: 'happy', mouth: 'smile', browUp: 1.6, look: [0, 0] }],
  ]);
  return n;
}
