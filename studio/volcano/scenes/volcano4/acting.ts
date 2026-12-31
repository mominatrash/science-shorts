/**
 * 0.0 Nils drags his catch away from the front, a block comes down behind him / 0.95 it hits the crates / 1.6-3.0 from the air: the lava
 * creeps towards the harbour (hours in a second) / 3.4 the skipper shows his cod, everybody lives from it / 4.0 round them: the front
 * stands behind them, he says what it means / 5.3 the fish sinks, nobody laughs
 */
import { along, mix, ramp, sin, stride, V3, Way } from '../../people/moves';
import { acts, beats, blink, Now, shiver, start } from '../../people/play';
import { speech } from '../../people/speak';
import WORDS from '../volcano/words.json';
import { cod } from '../volcano/props';
import { berths, ember, path, Roll, rolls } from '../volcano/play';
import { stand } from '../volcano/flows.js';
import { VENT } from '../volcano/places.js';
import { deep, pane } from '../volcano/water';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 6.3;
const cam = path(KEYS, LEN, { kicks: KICKS, ...FEEL });
/** how far the flow has come: slowly while one stands before it, by hours from the air */
const push = (t: number) => 0.32 * t + 16.5 * ramp(t, 1.6, 3.5);
const HIT = 0.95;
const BLOCKS: Roll[] = [
  { t: -0.4, d: 1.35, from: 76.2, to: 66.1, z: 2.2 },
  { t: 0.1, d: 1.5, from: 75.5, to: 66.6, z: -1.6 },
  { t: 0.35, d: 1.6, from: 76.5, to: 67.6, z: 4.2 },
  { t: -0.9, d: 1.5, from: 75, to: 67.4, z: 0.4 },
  { t: 0.9, d: 1.2, from: 74, to: 66.4, z: -3.4 },
  { t: 0.75, d: 1.5, from: 76, to: 66.5, z: 0.3 },
  { t: -0.2, d: 1.1, from: 73.5, to: 66.8, z: 3.2 },
  { t: 1.1, d: 1.5, from: 76, to: 66.9, z: 2.0 },
];
/** fish crates that wait for a boat: [x, y, z] and where they fly when the block hits them */
const CRATES: [V3, V3, number][] = [[[65.2, 0.03, 1.9], [-0.7, 1.5, 1.7], 3], [[65.3, 0.29, 1.95], [-0.8, 2.9, 1.1], 5], [[66.2, 0.03, 2.1], [-0.3, 0.9, 2.1], 2], [[65.7, 0.55, 2.0], [-0.5, 3.6, 0.9], -6], [[66.1, 0.03, 3.0], [0, 0, 0], 0]];
const NILSWAY: Way = [[-1, 65.7, 0, 0.9], [0.0, 64.7, 0, 1.1], [0.95, 63.75, 0, 1.25], [1.3, 63.55, 0, 1.3], [9, 63.55, 0, 1.3]];
export const rides = (t: number) => {
  const p = push(t),
    out: Record<string, number[]> = { ...berths(t), ...rolls('creep', BLOCKS, t, 0.32 * t) };
  out.lava = [-p, 0, 0, 0, 0, 0];
  if (t > 1.8) for (let i = 0; i < 12; i++) out['roll' + i] = [0, -20, 0, 0, 0, 0];
  CRATES.forEach(([at, v, turn], i) => {
    const s = Math.max(0, t - HIT - i * 0.02),
      fly = Math.max(0.02, at[1] + v[1] * s - 4.9 * s * s),
      T = v[1] ? (v[1] + Math.sqrt(v[1] ** 2 + 19.6 * at[1])) / 9.8 : 0,
      go = Math.min(s, T) + 0.25 * Math.max(0, 1 - Math.exp(-3 * Math.max(0, s - T)));
    out['crate' + i] = t > 2.0 ? [0, -20, 0, 0, 0, 0] : [at[0] - 0.0 + v[0] * go, s > T ? 0.03 : fly, at[2] + v[2] * go, s > 0 && s < T ? turn * s * 0.7 : 0, turn * 0.25 * go, s > 0 && s < T ? turn * s : 0];
  });
  // the fifth he carries away, in both arms
  const me = along(NILSWAY, t).at,
    jump = 0.12 * ramp(t, HIT, HIT + 0.08) * (1 - ramp(t, HIT + 0.1, HIT + 0.4));
  if (t < 2.0) out.crate4 = [me[0] - 0.3, 0.8 + jump + 0.02 * sin(t, 2.6), me[2] + 0.3, 0.05, -0.85, 0.04 * sin(t, 1.3)];
  return out;
};
/** the glow of the front on the yard and on those who stand before it */
export const glows = (t: number) => {
  const x = 69.2 - push(t);
  return ember(t, [[x, 0.9, -2.5, 1.5], [x, 1.1, 1.5, 1.7], [x + 0.4, 1.0, 5.2, 1.3], [x + 3, 4.6, 0, 1.6]]);
};
const says = speech(WORDS, 14 + 3.8, 20); // "and if the harbour is shut, they have nothing to come back to"
const down = (t: number) => t > 2.45; // from here on they stand on the quay
/** seen from both sides of the turn nobody hides behind another */
const QUAY: Record<number, V3> = { 0: [44.83, 0, 11.02], 1: [44.45, 0, 10.47], 2: [45.29, 0, 11.47], 3: [45.76, 0, 11.69], 4: [43.95, 0, 11.28] };

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    k = 0.5 * (a.s ?? 1),
    C = cam(t),
    P = n.pose;
  if (i === 5) return { ...n, ...pane(C, 190, a.s!), t, vent: VENT, high: 125 };
  if (i === 6) {
    // where it reaches the sea there is always steam
    const x = 71 - push(t),
      air = ramp(t, 1.45, 1.9) * (1 - ramp(t, 2.8, 3.4)), // much more of it seen from above; it swells and goes down, never at once
      big = 1.3 + 1.9 * air,
      vents: V3[] = [[x + 1.5, -1, 10], [x + 7, -1, 14], [x + 24, -1, 27]],
      from = Math.min(deep(C, vents[0]), deep(C, vents[1])) + 1, // it rises where the lava meets the water, not behind the front
      far = mix(7.5, Math.min(24, Math.max(7.5, from)), ramp(t, 1.5, 1.7) * (1 - ramp(t, 3.0, 3.3)));
    return { ...n, ...pane(C, far, a.s!), before: -3, unit: 0.5 * a.s!, t, list: vents.map((at, k) => ({ at, size: big * [1.4, 1.8, 2][k], much: k < 2 ? 1.2 : 1 })) };
  }
  if (i === 7) return { ...n, at: down(t) ? [46.5, 0, 5] : [65.5, 0, 0.5], s: t + 5 };
  if (down(t)) {
    // three and two who live from the harbour, side by side; what they feel is in how they stand
    n.at = QUAY[i];
    const TURN = 4.35, // they look round
      SAD = 5.2;
    const poses: Record<number, any[]> = {
      // the skipper: the cod up, then he looks behind him, then it sinks
      1: [[0, { handR: [-0.86, 3.0], elbowR: [-0.62, -0.05, 1], handL: [0.5, 1.45], lean: -0.06, yaw: 0.0, head: { tilt: -0.05, dy: 0.03 } }], [TURN, { hip: [0, 1.24], handR: [-0.8, 2.55], yaw: 0.75, lean: 0.05, head: { tilt: 0.05, dy: 0 } }, 0.14], [4.9, { yaw: 0.05, lean: 0.0, handL: [0.7, 1.9], head: { tilt: 0.02 } }, 0.16], [SAD, { hip: [0, 1.22], handR: [-0.62, 1.85], elbowR: [-0.5, -0.3, 1], handL: [0.42, 1.2], lean: 0.08, head: { tilt: 0.12, dy: -0.06 } }, 0.24]],
      // Nils laughs with him, then both hands on his head
      0: [[0, { handR: [-0.5, 1.3], handL: [0.62, 2.0], lean: -0.03, yaw: -0.3, head: { tilt: -0.04 } }], [TURN + 0.08, { yaw: 0.8, handL: [0.5, 1.5], lean: 0.04, head: { tilt: 0.04 } }, 0.15], [5.0, { handR: [-0.34, 2.42], handL: [0.34, 2.42], lean: -0.05, yaw: 0.0, head: { tilt: 0.05, dy: -0.04 } }, 0.16]],
      2: [[0, { handR: [-0.24, 1.95], handL: [0.1, 1.95], yaw: -0.4, head: { tilt: -0.06 } }], [TURN + 0.05, { yaw: 0.7, handR: [-0.4, 1.4], handL: [0.4, 1.4] }, 0.16], [5.1, { handR: [-0.16, 2.3], handL: [0.36, 1.3], yaw: -0.2, head: { tilt: -0.12, dy: -0.03 } }, 0.2]],
      3: [[0, { handR: [-0.42, 1.2], handL: [0.44, 1.7], yaw: -0.2 }], [5.45, { handL: [0.22, 2.4], yaw: 0.1, head: { tilt: -0.06 } }, 0.24]],
      4: [[0, { handR: [-0.62, 2.5], handL: [0.62, 2.5], yaw: 0.2, head: { tilt: -0.1, dy: 0.05 } }], [TURN + 0.14, { handR: [-0.4, 1.4], handL: [0.4, 1.4], yaw: 0.7, head: { tilt: 0 } }, 0.14], [5.25, { handR: [-0.4, 1.2], handL: [0.4, 1.2], yaw: 0, lean: 0.08, head: { tilt: 0.14, dy: -0.06 } }, 0.24]],
    };
    n.pose = acts(P, t, poses[i]);
    shiver(n.pose, t, 0.004, i);
    beats(t, F, (({
      1: [[0, { eyes: 'happy', mouth: 'grin', browUp: 1.3 }], [TURN, { eyes: 'open', mouth: 'line', brow: 0.4, look: [0.9, -0.2] }], [4.75, { eyes: 'open', mouth: 'line', brow: 0.2, browUp: 1.4, look: [0, 0] }], [SAD + 0.75, { eyes: 'lid', mouth: 'line', browUp: 1.2, look: [0, 0.8] }]],
      0: [[0, { eyes: 'happy', mouth: 'laugh', browUp: 1.3 }], [TURN + 0.08, { eyes: 'open', mouth: 'o', browUp: 1.6, look: [0.9, -0.2] }], [5.0, { eyes: 'ring', mouth: 'wobble', browUp: 1.9, look: [0, 0] }]],
      2: [[0, { eyes: 'happy', mouth: 'smile', browUp: 1.2 }], [TURN + 0.05, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0.8, -0.2] }], [5.1, { eyes: 'squeeze', mouth: 'wobble', browUp: 1.4 }]],
      3: [[0, { eyes: 'lid', mouth: 'smirk', look: [-0.3, 0] }], [TURN + 0.3, { eyes: 'lid', mouth: 'line', look: [0.7, 0] }], [5.45, { eyes: 'happy', mouth: 'line' }]],
      4: [[0, { eyes: 'ring', mouth: 'laugh', browUp: 1.7, look: [-0.4, -0.5] }], [TURN + 0.14, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0.8, -0.3] }], [5.25, { eyes: 'lid', mouth: 'wobble', browUp: 1.5, look: [0, 0.8] }]],
    }) as any)[i]);
    if (i === 1) {
      // the cod hangs from his right hand and swings after it
      const after = (a: number, k: number) => (t > a ? k * Math.sin((t - a) * 9) * Math.exp(-(t - a) * 3) : 0);
      n.held = [{ side: 'R', ang: 0, draw: cod(1.35, 0.05 * sin(t, 0.9) + after(3.0, 0.2) + after(TURN, 0.24) + after(SAD, -0.22)) }];
      if (t > 4.75) F.mouth = says(t - 3.8) ?? F.mouth;
      if (blink(t, [5.55])) F.eyes = 'lid';
    }
    if (i === 4 && t < TURN) n.lift = 0.18 * Math.abs(Math.sin((t - 2.9) * 9));
    return n;
  }
  if (i > 2) return { ...n, at: [0, -40, 0] }; // the lava has gone over the yard
  n.at = [a.p[0], stand(a.p[0], a.p[2]), a.p[2]];
  if (i === 0) {
    // he pulls the crate along: backwards, bent, then the crash behind it
    const s = along(NILSWAY, t);
    n.at = [s.at[0], stand(s.at[0], s.at[2]), s.at[2]];
    if (t < HIT + 0.05) stride(P, s, k, { gait: 'walk', eye: C.eye, arms: 0 });
    n.pose = acts(P, t, [
      [-1, { handR: [-0.66, 1.62], handL: [0.66, 1.62], lean: -0.1, yaw: -0.3 }],
      [HIT, { hip: [0, 1.0], handR: [-0.66, 1.85], handL: [0.66, 1.85], lean: -0.26, yaw: 0.3, footR: [-0.42, 0], footL: [0.36, 0], head: { tilt: -0.1 } }, 0.07],
      [HIT + 0.45, { hip: [0, 1.24], handR: [-0.66, 1.62], handL: [0.66, 1.62], lean: -0.1 }, 0.2],
    ]);
    n.lift = 0;
    beats(t, F, [[0, { eyes: 'squeeze', mouth: 'teeth', brow: 0.6 }], [0.35, { eyes: 'open', mouth: 'teeth', brow: 0.5, look: [0.7, -0.2] }], [HIT, { eyes: 'ring', mouth: 'O', brow: 0, browUp: 2 }]]);
    return n;
  }
  if (i === 1) {
    n.pose = acts(P, t, [
      [-1, { handR: [-0.5, 1.4], handL: [0.95, 2.35], yaw: 0.6, lean: -0.05 }],
      [0.25, { handL: [0.35, 2.15], lean: 0.05 }, 0.14],
      [0.55, { handL: [0.98, 2.4], lean: -0.08 }, 0.14],
      [HIT + 0.03, { handR: [-0.55, 2.3], handL: [0.55, 2.3], hip: [0, 1.12], lean: -0.2 }, 0.08],
      [HIT + 0.5, { handR: [-0.5, 1.5], handL: [0.5, 1.6], hip: [0, 1.26], lean: -0.06 }, 0.2],
    ]);
    beats(t, F, [[0, { eyes: 'open', mouth: 'O', brow: 0.5, look: [0.7, 0] }], [0.25, { eyes: 'open', mouth: 'teeth', brow: 0.5, look: [0.7, 0] }], [0.55, { eyes: 'open', mouth: 'O', brow: 0.5, look: [0.7, 0] }], [HIT + 0.03, { eyes: 'squeeze', mouth: 'teeth', brow: 0.2 }], [HIT + 0.5, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0.6, -0.3] }]]);
    return n;
  }
  n.pose = acts(P, t, [
    [-1, { handR: [-0.34, 2.1], handL: [0.4, 1.3], yaw: 0.65, head: { tilt: -0.08, dy: 0.03 } }],
    [HIT + 0.05, { handR: [-0.3, 2.35], handL: [0.36, 2.3], hip: [0, 1.14], lean: -0.16 }, 0.09],
    [HIT + 0.55, { handR: [-0.28, 2.2], handL: [0.4, 1.7], hip: [0, 1.26], lean: -0.08 }, 0.2],
  ]);
  shiver(n.pose, t, 0.006);
  beats(t, F, [[0, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0.6, -0.5] }], [HIT + 0.05, { eyes: 'squeeze', mouth: 'O' }], [HIT + 0.55, { eyes: 'ring', mouth: 'wobble', browUp: 1.8, look: [0.6, -0.3] }]]);
  return n;
}
