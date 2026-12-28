/**
 * 0.0 the beacon / 0.5 the man from the bed comes at us with his quilt on his shoulders and the ringing clock in his hand;
 * behind him a mother whose boy flies after her like a kite / 1.9 an old man who walks, with his coffee
 */
import { flight } from '../../film/camera.mjs';
import { along, sin, stride, V3, Way } from '../../people/moves';
import { acts, beats, blink, Now, start } from '../../people/play';
import { firelight } from '../volcano/eruption';
import { alarm } from '../volcano/props';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 2.55;
const BURNS = 2.6; // so long the hill has been burning when the take begins
const PATH = flight(KEYS as any, LEN + 0.1, FPS, { kicks: KICKS, ...FEEL }),
  eyeAt = (t: number) => {
    const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
      i = Math.floor(f);
    return PATH[i].eye.map((x: number, k: number) => x + (PATH[i + 1].eye[k] - x) * (f - i)) as V3;
  };
export const glows = (t: number) => firelight(t + BURNS, true, 0.55);

const ground = (x: number) => (Math.abs(x) > 2.45 ? 0.1 : -0.045 * (x / 2.4) ** 2);
/** [seconds, x, y, z]: they are running before the take begins and after it ends */
const WAYS: (Way | null)[] = [
  [[-1, -0.95, 0, -14.0], [0.6, -0.36, 0, -7.4], [1.12, -0.02, 0, -4.9], [1.62, -1.2, 0, -1.5], [2.6, -2.3, 0, 5]],
  [[-1, -1.3, 0, -16.4], [0.75, -0.55, 0, -8.8], [1.45, 0.12, 0, -5.0], [1.95, 0.75, 0, -2.4], [2.7, 2.3, 0, 1.6]],
  null,
  [[-1, -1.0, 0, -3.7], [3, -0.35, 0, -0.9]],
  null,
  [[-1, -1.25, 0, -20], [1.7, -1.15, 0, -10.2], [3, -0.3, 0, -5.4]],
  [[-1, -2.05, 0, -21.2], [3, -1.55, 0, -7.4]],
];

/** where a point of somebody's card stands in the world: the cards look at the eye */
const world = (at: V3, eye: V3, x: number, y: number, k: number): V3 => {
  const [dx, dz] = [eye[0] - at[0], eye[2] - at[2]],
    l = Math.hypot(dx, dz) || 1;
  return [at[0] + (dz / l) * x * k, at[1] + y * k, at[2] - (dx / l) * x * k];
};

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    k = 0.5 * (a.s ?? 1),
    P = n.pose,
    w = WAYS[i],
    eye = eyeAt(t);
  if (i >= 7) return { ...n, s: t + BURNS, t: t + BURNS };
  if (w) {
    const s = along(w, t);
    n.at = [s.at[0], ground(s.at[0]), s.at[2]];
    stride(P, { ...s, way: s.way + 0.67 * i }, k, { gait: i === 3 ? 'walk' : 'flee', eye, arms: i === 1 || i === 3 ? [1, 0] : 0 }); // nobody runs in step with the other
  }
  const q = sin(t, 3.6, i * 0.31);
  if (i === 0) {
    // one hand holds the quilt at his neck, the other the clock that rings
    P.handL = [0.16, 1.98 + 0.03 * q];
    P.handR = [-1.02, 2.62 + 0.07 * q];
    P.wind = [0.22 + 0.22 * q, 0.5 + 0.1 * q, t * 2.1];
    P.hat = { flop: [-0.12 + 0.12 * q, -0.86 + 0.08 * sin(t, 7.2)] };
    n.held = [{ side: 'R', ang: 0, draw: alarm(t + 0.01) }];
    P.head = { tilt: 0.05 * q, dy: 0.02 };
    beats(t, F, [[0, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }], [1.0, { eyes: 'ring', mouth: 'teeth', browUp: 1.8, look: [0.6, 0], sweat: 0.5 }], [1.6, { eyes: 'squeeze', mouth: 'O', brow: 0.4 }]]);
  }
  if (i === 1) {
    P.handL = [0.9, 1.7];
    P.handR = [-1.08, 1.92 + 0.05 * q];
    P.lean += 0.1;
    beats(t, F, [[0, { eyes: 'open', mouth: 'teeth', brow: 0.7, browUp: 0.6, look: [0.5, 0] }], [1.45, { eyes: 'side', mouth: 'O', browUp: 1.4, look: [-0.8, 0] }]]);
  }
  if (i === 2) {
    // he flies after her at the end of her arm
    const her = act(1, t),
      hand = world(her.at!, eye, her.pose.handR[0], her.pose.handR[1] + her.lift, 0.5),
      flap = sin(t, 3.6, 0.1),
      own: [number, number] = [1.3, 1.62];
    n.at = world([hand[0], hand[1], hand[2] - 0.12], eye, -own[0], -own[1], k);
    Object.assign(P, {
      hip: [-0.35, 1.28 + 0.06 * flap],
      lean: 1.18 + 0.07 * flap,
      handL: own,
      handR: [0.75, 0.62 + 0.2 * flap],
      footR: [-1.62, 1.12 + 0.2 * flap],
      footL: [-1.56, 1.52 - 0.22 * flap],
      kneeR: 0.5,
      kneeL: -0.5,
      toeR: 0.8,
      toeL: 0.8,
      head: { tilt: -0.75, dx: 0.02 },
    });
    beats(t, F, [[0, { eyes: 'happy', mouth: 'laugh', browUp: 1.4 }]]); // he thinks it is great
  }
  if (i === 3) {
    n.pose = acts(P, t, [
      [-1, { handL: [0.62, 1.72] }],
      [1.98, { handL: [0.2, 2.1], head: { tilt: -0.1, dy: 0.02 } }, 0.16],
      [2.34, { handL: [0.62, 1.74], head: { tilt: 0.12 } }, 0.16],
    ]);
    beats(t, F, [[0, { eyes: 'lid', mouth: 'line', look: [0.3, 0] }], [2.0, { eyes: 'happy', mouth: 'o', browUp: 1 }], [2.34, { eyes: 'lid', mouth: 'smirk', look: [0.2, 0], browUp: 0.5 }]]);
  }
  if (i === 4) {
    n.pose = acts({ ...P, handR: [-0.9, 2.0], handL: [0.55, 1.5], head: { tilt: -0.1 } }, t, [
      [0.62, { handR: [-1.12, 2.72], lean: -0.12, head: { tilt: -0.16 } }, 0.1],
      [0.92, { handR: [-1.18, 1.5], lean: -0.26, head: { tilt: -0.24 } }, 0.1],
      [1.3, { handR: [-0.86, 2.8], lean: 0.06, head: { tilt: 0 } }, 0.13],
      [1.55, { handR: [-1.2, 1.42], lean: -0.28, head: { tilt: -0.22 } }, 0.1],
    ]);
    beats(t, F, [[0, { eyes: 'open', mouth: 'O', brow: 0.7, look: [-0.5, 0] }], [1.28, { eyes: 'open', mouth: 'teeth', brow: 0.8, look: [-0.6, 0] }], [1.56, { eyes: 'open', mouth: 'O', brow: 0.7, look: [-0.6, 0] }]]);
  }
  if (i > 4) {
    P.handR = [-0.9 - 0.12 * q, 2.85 + 0.2 * q];
    P.handL = [0.9 - 0.12 * q, 2.85 - 0.2 * q];
    P.wind = [-0.7, 0.8, t * 2.2];
    P.head = { tilt: 0.1 * q };
    Object.assign(F, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] });
  }
  if (i === 1 && blink(t, [0.9])) F.blink = true;
  return n;
}
