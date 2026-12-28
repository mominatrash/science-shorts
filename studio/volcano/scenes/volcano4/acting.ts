/**
 * 0.0 the beacon / 0.5 the man from the bed comes at us with his quilt on his shoulders and the ringing clock in his hand;
 * behind him a mother whose boy flies after her like a kite / 1.9 an old man who walks, with his coffee
 */
import { flight } from '../../film/camera.mjs';
import { along, cycle, Run, sin, stride, V3, Way } from '../../people/moves';
import { acts, beats, blink, Now, start } from '../../people/play';
import { firelight } from '../volcano/eruption';
import { alarm } from '../volcano/props';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 2.55;
const BURNS = 2.6; // so long the hill has been burning when the take begins
const STEP = 0.892; // his foot comes down in the puddle (film/pace.mjs)
const PATH = flight(KEYS as any, LEN + 0.1, FPS, { kicks: KICKS, ...FEEL }),
  eyeAt = (t: number) => {
    const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
      i = Math.floor(f);
    return PATH[i].eye.map((x: number, k: number) => x + (PATH[i + 1].eye[k] - x) * (f - i)) as V3;
  };
export const glows = (t: number) => firelight(t + BURNS, true, 0.55);

const ground = (x: number) => (Math.abs(x) > 2.45 ? 0.1 : -0.045 * (x / 2.4) ** 2);
/** [seconds, x, y, z]: they are running before the take begins and after it ends */
const run = (via: Run['via'], a = -1, b = 2.6): Run => ({ a, b, via, go: 0.05, halt: 0.05 }); // some 3.6 m in a second: a step takes eight frames
const WAYS: (Way | Run | null)[] = [
  run([[-0.9, 0, -13.1], [-0.2, 0, -8.7], [-0.1, 0, -4.2], [-0.35, 0, 0.2]]),
  run([[-1.55, 0, -14.1], [-1.3, 0, -9.7], [0.02, 0, -5.4], [-0.15, 0, -1.1]]),
  null,
  [[-1, -1.2, 0, -1.7], [3, -1.25, 0, -5.6]], // the only one who walks up the street, towards the fire
  null,
  run([[-1.25, 0, -20], [-1.2, 0, -15], [-1.0, 0, -11], [-0.8, 0, -7]]),
  run([[-2.05, 0, -21.4], [-1.95, 0, -17], [-1.8, 0, -13], [-1.6, 0, -8.6]]),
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
  if (i === 10) return { ...n, s: t - STEP, way: -0.7 };
  if (i >= 7) return { ...n, s: t + BURNS, t: t + BURNS };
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
  if (i === 0) {
    // one hand holds the quilt at his neck, the other the clock that rings
    P.handL = [0.16, 1.98 + 0.03 * q];
    P.handR = [-1.02, 2.6 + 0.1 * up];
    P.wind = [0.22 + 0.2 * q, 0.5 + 0.12 * up, turn];
    P.hat = { flop: [-0.12 + 0.12 * q, -0.86 + 0.1 * up] };
    n.held = [{ side: 'R', ang: 0, draw: alarm(t + 0.01) }];
    P.head = { ...P.head, tilt: 0.06 * q };
    beats(t, F, [[0, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }], [1.0, { eyes: 'ring', mouth: 'teeth', browUp: 1.8, look: [0.6, 0], sweat: 0.5 }], [1.6, { eyes: 'squeeze', mouth: 'O', brow: 0.4 }]]);
  }
  if (i === 1) {
    P.handL = [1.08, 1.92 + 0.05 * q];
    beats(t, F, [[0, { eyes: 'open', mouth: 'teeth', brow: 0.7, browUp: 0.6, look: [0.5, 0] }], [1.45, { eyes: 'side', mouth: 'O', browUp: 1.4, look: [-0.8, 0] }]]);
  }
  if (i === 2) {
    // he flies after her at the end of her arm
    const her = act(1, t) as Now & { way?: number },
      hand = world(her.at!, eye, her.pose.handL[0], her.pose.handL[1] + her.lift, 0.5),
      flap = Math.sin(2 * Math.PI * cycle(her.way ?? 0, 0.5, 'flee') + 0.8),
      own: [number, number] = [1.3, 1.62];
    n.at = world([hand[0], hand[1], hand[2] - 0.12], eye, own[0], -own[1], k); // he is drawn mirrored: she runs to the left
    n.flip = true;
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
      [-1, { bendR: 1, handR: [0.5, 1.66] }],
      [2.1, { handR: [0.34, 2.3], head: { tilt: -0.1, dy: 0.02 } }, 0.16],
      [2.42, { handR: [0.52, 1.68], head: { tilt: 0.12 } }, 0.16],
    ]);
    if (t > 2.12 && t < 2.5) n.over = 'R'; // the cup goes before his mouth
    beats(t, F, [[0, { eyes: 'lid', mouth: 'line', look: [0.3, 0] }], [2.12, { eyes: 'happy', mouth: 'o', browUp: 1 }], [2.42, { eyes: 'lid', mouth: 'smirk', look: [0.2, 0], browUp: 0.5 }]]);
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
    if (i === 5) P.handR = [-0.86, 2.2 + 0.09 * up];
    P.wind = [-0.7, 0.7 + 0.16 * up, turn];
    Object.assign(F, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] });
  }
  if (i === 1 && blink(t, [0.9])) F.blink = true;
  return n;
}
