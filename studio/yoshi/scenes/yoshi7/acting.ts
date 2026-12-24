/** 42.25 his head is in the slot / 42.65 his palms find the floor / 43.13 his hips come out, he drops on his belly / 43.3 pushes himself up, on his knees / 43.55 one foot / 44.0 he stands */
import type { Face, P2, Pose } from '../../people/draw';
import { blend, hop, mix, mix2, ramp, sin, there, V3 } from '../../people/moves';
import { Now, beats, blink, head, start, sway } from '../yoshi/play';
import { CAST } from './actors';

export const FPS = 30,
  T0 = 42.25,
  LEN = 2.15;
/** the stove in the hall still burns low */
export const glows = (s: number) => {
  const f = 1 + 0.1 * sin(s, 4.1) + 0.07 * sin(s, 7.3);
  return [[1.45, 0.5, 21.2, 0.7 * f, 0.3 * f, 0.075 * f]];
};
const HOLE: V3 = [2.35, 0, 24.0], // the middle of the torn slot
  D = Math.SQRT1_2; // he moves along his own card, askew to the door: so he always passes the hole in its middle
/** where a palm is: it stays on its spot of the floor while the body goes over it, then takes the next one. [his hip's way at which it leaves, the spot] */
const palm = (u: number, k: number, steps: [number, number][]): P2 => {
  let at: P2 = [-1.5, 1.05]; // still beside his head, on the way through
  for (const [from, spot] of steps) {
    const q = ramp(u, from, from + 0.26);
    at = mix2(at, [(u - spot) / k, 0.09], q);
    at[1] += 0.34 * 4 * q * (1 - q) * (from > -0.2 ? 1 : 0);
  }
  return at;
};

export function act(i: number, s: number): Now {
  const t = s + T0,
    a = CAST[i],
    n = start(a),
    F: Face = n.face,
    k = 0.5 * (a.s ?? 1),
    lin = Math.min(1, Math.max(0, (t - 42.2) / 0.97)),
    u = mix(-0.86, 0.94, 0.5 * lin + 0.5 * lin * lin * (3 - 2 * lin)), // how far his hip is beyond the door
    LOOSE = 42.88, // his hips leave the hole: from here on he falls
    LAND = 43.14,
    tip = ramp(t, 42.56, 42.86) * (1 - ramp(t, LOOSE, LAND)), // his head goes down first, on to his palms
    y = Math.max(0.235, 0.6 - 4.905 * Math.max(0, t - LOOSE) ** 2) + 0.035 * hop(t, LAND, 0.13),
    thud = there(t, LAND - 0.02, LAND + 0.03, LAND + 0.06, LAND + 0.2);
  n.flip = false;
  n.front = [-1, 1];
  if (u / k < 0.75) n.squeeze = { x: u / k, y: 0.6 / k, h: 0.42 / k, flat: 0.16, soft: 0.58 }; // legs are thin enough
  const wag = sin(t, 3.2) * (1 - ramp(t, 42.7, 42.95)),
    lift = ramp(u, -0.3, 0.1), // the head comes up once it is through
    R = palm(u, k, [[-0.4, 0.62], [0.34, 1.46]]),
    L = palm(u, k, [[-0.26, 0.82], [0.56, 1.64]]),
    trail = Math.max(0, ramp(t, LOOSE + 0.16, LAND + 0.1)) ** 2; // his feet are the last to come down
  const feet = (q: number): number => mix(Math.max(y / k, 1.06), 0.1, trail) + q * wag + 0.1 * hop(t, LAND + 0.1, 0.12);
  // the steps in which anybody gets up from his belly
  const flat: Pose = {
      ...a.pose,
      hip: [0, y / k],
      lean: -1.52 + 0.05 * wag - 0.34 * tip,
      handR: R,
      handL: L,
      bendR: 1,
      bendL: 1, // elbows up and out, never into the floor
      footR: [1.27, feet(0.05)],
      footL: [1.3, feet(-0.05) - 0.06 * (1 - trail)],
      kneeR: 0.1,
      kneeL: 0.1,
      turnR: 0.4,
      turnL: 0.4,
      head: { tilt: mix(-0.03, 1.06, lift) + 0.2 * tip - 0.22 * thud, dx: 0, dy: 0.06 * lift - 0.05 * thud },
    },
    kneeling: Pose = {
      ...flat,
      hip: [0.02, 0.76],
      lean: -1.14,
      footR: [0.72, 0.1],
      footL: [0.86, 0.1],
      kneeR: 1,
      kneeL: 1,
      head: { tilt: 0.84, dx: 0, dy: 0.03 },
    },
    foot: Pose = {
      ...kneeling,
      hip: [-0.02, 0.88],
      lean: -0.72,
      footR: [-0.42, 0],
      kneeR: 1,
      turnR: -0.8,
      handR: [-0.52, 0.66], // a hand on his knee
      head: { tilt: 0.5, dx: 0, dy: 0 },
    },
    tall: Pose = {
      ...a.pose,
      hip: [-0.16, 1.28],
      lean: 0.0,
      footR: [-0.42, 0],
      footL: [0.1, 0],
      kneeR: 0.4,
      kneeL: 0.4,
      handR: [-0.62, 1.42],
      handL: [0.3, 1.42],
      head: { tilt: 0, dx: 0, dy: 0 },
    };
  const a1 = ramp(t, 43.24, 43.48),
    a2 = ramp(t, 43.46, 43.7),
    a3 = ramp(t, 43.68, 44.02);
  const P = (n.pose = blend(blend(blend(flat, kneeling, a1), foot, a2), tall, a3));
  P.footR = [P.footR[0], P.footR[1] + 0.2 * 4 * a2 * (1 - a2)];
  P.footL = [P.footL[0], P.footL[1] + 0.12 * 4 * a3 * (1 - a3)];
  n.at = [HOLE[0] - D * u, 0, HOLE[2] - D * u];
  sway(P, t, 0.8, 0.01 * a3, 0);
  head(P);
  beats(t, F, [
    [42, { eyes: 'squeeze', mouth: 'teeth', browUp: 0.6, look: [0, 0] }],
    [42.8, { eyes: 'ring', mouth: 'O', browUp: 2 }],
    [LAND - 0.01, { eyes: 'squeeze', mouth: 'wobble', browUp: 0.4 }],
    [43.42, { eyes: 'open', mouth: 'line', browUp: 0.8 }],
    [43.72, { eyes: 'side', mouth: 'line', look: [-1, 0], browUp: 1.4 }],
    [43.98, { eyes: 'happy', mouth: 'smile', browUp: 1.8, look: [0, 0] }],
  ]);
  if (blink(t, [43.62])) F.blink = true;
  return n;
}
