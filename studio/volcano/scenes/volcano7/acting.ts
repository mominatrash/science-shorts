/**
 * 0.0 he explains it at a glowing block / 0.8 water falls on it / 1.1-2.0 the glow goes from orange over violet to black / 1.95 he knocks:
 * stone / 2.5 back: two blocks, over one grandpa grills his cod, the other is sprayed / 3.4-4.0 black / 4.3 the slate: x50 / 4.6 the boy
 * stands on it
 */
import { along, mix, ramp, sin, stride, V3, Way } from '../../people/moves';
import { acts, beats, blink, Now, shiver, start } from '../../people/play';
import { speech } from '../../people/speak';
import WORDS from '../volcano/words.json';
import { bloom, ties } from '../volcano/more';
import { cod, slate } from '../volcano/props';
import { berths, ember, hand, path } from '../volcano/play';
import { stand } from '../volcano/flows.js';
import { VENT } from '../volcano/places.js';
import { deep, Jet, pane, Vent } from '../volcano/water';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 5.4;
const cam = path(KEYS, LEN, { kicks: KICKS, ...FEEL });
/** the three blocks of scene.json: the one he explains it with, the one nobody sprays, the one that is sprayed */
const BLOCK: V3 = [69.55, 0.5, 1.53],
  DRY: V3 = [66.22, 0.28, 2.63],
  WET: V3 = [67.32, 0.28, 3.6],
  SPRAY = 3.34,
  SLATE = 4.3;
export const rides = (t: number) => ({ ...berths(t), ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => ['roll' + i, [0, -20, 0, 0, 0, 0]])) });
export const glows = (t: number) => {
  const c = 1 - ramp(t, 1.05, 1.9),
    w = 1 - ramp(t, SPRAY + 0.15, SPRAY + 0.7);
  return [...ember(t, [[70.6, 1.3, -2.5, 1.7], [69.0, 1.2, 1.5, 0.55 * c], [72.0, 4.2, -4, 1.7]]), ...ember(t + 2, [[DRY[0] - 0.1, 0.85, DRY[2] + 0.1, 0.22], [WET[0], 0.85, WET[2] + 0.1, 0.22 * w]])];
};
const NEAR: Jet[] = [{ from: [69.2, 5.4, 6.4], to: [69.67, 1.07, 1.73], high: 0.5, wide: 0.1, on: -0.33, off: 0.58, mist: 0.45 }]; // it is 1.3 s in the air
const HOSE: Jet[] = [{ from: [67.76, 1.0, 3.15], to: [WET[0], 0.7, WET[2] + 0.05], high: 0.04, wide: 0.06, on: SPRAY, off: 4.1, mist: 0.4 }];
const FAR: Jet[] = [
  { from: [67, 3.2, 12], to: [71.3, 3.6, 1.6], high: 1.6, wide: 0.1, on: 2.3 },
  { from: [66, 4.5, 15], to: [73, 5.4, 0.8], high: 2.4, wide: 0.12, on: 2.2 },
];
const says = speech(WORDS, 36.3, 40.35); // the whole idea, until the slate speaks for him
/** he comes back from the front to where the two blocks lie */
const HERE: Way = [[2.2, 68.92, 0, 0.93], [2.45, 68.92, 0, 0.93], [3.6, 67.34, 0, 2.45], [9, 67.34, 0, 2.45]];
export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    C = cam(t),
    P = n.pose,
    away: Now = { ...n, at: [0, -40, 0] };
  if (i === 6) return { ...n, ...pane(C, 190, a.s!), t, vent: VENT, high: 125 };
  if (i === 4) return t < 2.5 ? { ...n, ...pane(C, deep(C, BLOCK) - 0.11, a.s!), t, list: NEAR } : { ...n, ...pane(C, deep(C, WET) - 0.1, a.s!), t, list: HOSE };
  if (i === 7) return t < 2.6 ? away : { ...n, ...pane(C, 6.2, a.s!), before: -1.8, t, list: FAR };
  if (i === 5) {
    const list: Vent[] = t < 2.5 ? [{ at: [69.74, 0.98, 1.74], from: 0.98, to: 1.95, size: 0.44, much: 1.7, wind: [0.4, 0.45] }] : [{ at: [WET[0], 0.6, WET[2]], from: SPRAY + 0.12, to: 4.15, size: 0.2, much: 1.7, wind: [-0.3, -0.05] }];
    return { ...n, ...pane(C, t < 2.5 ? deep(C, BLOCK) - 0.09 : deep(C, WET) - 0.06, a.s!), t, list };
  }
  if (i === 8) {
    const list: Vent[] = [
      { at: FAR[0].to, from: 2.9, size: 1.4, much: 1.1, wind: [0.2, -0.3] },
      { at: FAR[1].to, from: 3.0, size: 1.6, much: 1.1, wind: [0.2, -0.3] },
    ];
    return t < 2.6 ? away : { ...n, ...pane(C, 6.6, a.s!), before: -1.8, t, list };
  }
  if (i === 9) {
    // smoke from the cod
    if (t < 2.6) return away;
    return { ...n, ...pane(C, deep(C, a.p) , a.s!), t, list: [{ at: [DRY[0] + 0.1, 0.78, DRY[2] - 0.3], size: 0.13, much: 0.9, wind: [-0.1, 0.05] }] };
  }
  if (i === 10) {
    const q = bloom(t, SLATE + 0.16, 0.5);
    return q ? { ...n, at: hand([67.34, 0, 2.45], C.eye, 0.56, 0.0, 0.515, 0.1), glint: q, wide: 0.55 } : away;
  }
  n.at = [a.p[0], stand(a.p[0], a.p[2]), a.p[2]];
  if (i === 0) {
    const s = along(HERE, t);
    if (t > 2.45 && t < 3.62) stride(P, s, 0.5 * a.s!, { gait: 'run', eye: C.eye, arms: 1 });
    n.at = [s.at[0], stand(s.at[0], s.at[2]), s.at[2]];
    const knock = t > 1.98 && t < 2.42 ? 0.15 * Math.abs(Math.sin((t - 1.98) * Math.PI * 4.6)) : 0;
    n.pose = acts(P, t, [
      // he points at the block, one hand behind his back
      [-1, { handR: [-0.02, 1.96], handL: [1.0, 2.62], elbowL: [0.5, -0.35, 1], yaw: 0.25, lean: -0.02, head: { tilt: -0.03 } }],
      [0.62, { handL: [0.86, 3.05], elbowL: [0.55, -0.1, 1], lean: -0.06, head: { tilt: -0.08, dy: 0.04 } }, 0.14],
      [1.08, { hip: [-0.06, 1.22], handL: [0.62, 2.55], elbowL: [0.6, 0, 1], yaw: 0.45, lean: -0.12, head: { tilt: -0.04, dy: 0 } }, 0.12],
      [1.8, { hip: [0.06, 1.24], handL: [0.98, 2.2], yaw: 0.72, lean: 0.14, head: { tilt: 0.13, dx: 0.05 } }, 0.14],
      [2.5, { hip: [0, 1.28], handL: [0.6, 1.5], yaw: -0.05, lean: -0.05, head: { tilt: -0.05, dx: 0, dy: 0.03 } }, 0.14],
      [3.62, { handR: [-0.02, 1.96], handL: [0.72, 2.3], yaw: 0.2, lean: 0.02, head: { tilt: 0.03, dy: 0 } }, 0.16],
      [4.02, { handR: [-1.06, 1.72], handL: [0.5, 1.4], yaw: 0, lean: 0.05, head: { tilt: 0.05 } }, 0.14],
      [SLATE - 0.12, { handR: [-0.6, 1.78], handL: [0.6, 1.78], lean: 0.02, head: { tilt: 0.02 } }, 0.12],
      [SLATE + 0.06, { hip: [0, 1.33], handR: [-0.6, 2.02], handL: [0.6, 2.02], lean: -0.06, head: { tilt: -0.04, dy: 0.07 } }, 0.1],
      [SLATE + 0.2, { hip: [0, 1.28], handR: [-0.6, 1.9], handL: [0.6, 1.9], lean: -0.03, head: { tilt: -0.02, dy: 0.02 } }, 0.12],
    ]);
    n.pose.handL = [n.pose.handL[0] - knock, n.pose.handL[1] + knock * 0.5];
    n.pose.wind = ties(t, [[0.62, 0.4], [1.08, -1.0], [1.8, 0.8], [2.52, -0.9], [3.62, 0.7], [SLATE, 0.8]]);
    n.pose.lean += 0.006 * sin(t, 0.8);
    if (t > 3.9) {
      // the slate comes from behind his back: out to his side, round before his chest, and held at both ends
      const [r, l] = [n.pose.handR, n.pose.handL],
        out = t > 4.1 || r[0] < -0.98,
        swing = ramp(t, 4.06, SLATE - 0.02),
        face = Math.cos(Math.PI * (1 - ramp(t, 4.08, SLATE - 0.02)));
      if (!out) n.pose.behind = 'R';
      n.held = [{ side: out ? 'L' : 'R', ang: 0, draw: (c) => {
        c.save();
        if (out) c.translate(r[0] - l[0], l[1] - r[1]);
        c.rotate((Math.PI / 2) * (1 - swing));
        c.translate(0.6, 0);
        c.scale(1.12, 1.12 * (Math.abs(face) < 0.04 ? 0.04 : face));
        slate(face < 0 ? '' : '×50')(c);
        c.restore();
      } }];
    } else n.pose.behind = 'R';
    beats(t, F, [
      [0, { eyes: 'open', mouth: 'smile', browUp: 1.3, look: [0.1, 0] }],
      [0.5, { eyes: 'open', mouth: 'smile', browUp: 1.5, look: [0.6, -0.7] }],
      [1.08, { eyes: 'open', mouth: 'smile', browUp: 1.4, look: [0.8, 0.4] }],
      [1.8, { eyes: 'open', mouth: 'o', brow: 0.3, browUp: 0.9, look: [0.9, 0.3] }],
      [2.42, { eyes: 'ring', mouth: 'grin', brow: 0, browUp: 1.9, look: [0, 0] }],
      [3.62, { eyes: 'open', mouth: 'smile', browUp: 1.2, look: [0.6, 0.6] }],
      [SLATE + 0.02, { eyes: 'happy', mouth: 'laugh', browUp: 1.8, look: [0, 0] }],
    ]);
    if (t < 4.1) F.mouth = says(t) ?? F.mouth;
    if (blink(t, [0.36, 2.85, 3.9])) F.eyes = 'lid';
    return n;
  }
  if (t < 2.45) return away;
  if (i === 1) {
    // the fireman turns the water on the block, then off
    const run = ramp(t, SPRAY, SPRAY + 0.08) * (1 - ramp(t, 4.08, 4.16)),
      kick = 0.016 * sin(t, 7.3) * run;
    n.flip = true;
    n.pose = acts(P, t, [[-1, { hip: [0, 1.22], handR: [0.42, 1.95], handL: [0.8, 2.2], yaw: 0.7, lean: 0.06, footR: [-0.36, 0], footL: [0.32, 0], head: { tilt: 0.08 } }], [SPRAY, { hip: [-0.05, 1.18], lean: -0.04 }, 0.07], [SPRAY + 0.2, { hip: [0, 1.2], lean: 0.1 }, 0.16], [4.3, { yaw: 0.3, lean: -0.02, head: { tilt: -0.04 } }, 0.16]]);
    n.pose.handL = [n.pose.handL[0] + kick, n.pose.handL[1] + kick];
    n.pose.handR = [n.pose.handR[0] + kick, n.pose.handR[1]];
    shiver(n.pose, t, 0.004 + 0.006 * run);
    beats(t, F, [[0, { eyes: 'open', mouth: 'line', brow: 0.4, look: [0.7, 0.6] }], [SPRAY, { eyes: 'open', mouth: 'teeth', brow: 0.7, look: [0.7, 0.7] }], [4.3, { eyes: 'happy', mouth: 'grin', brow: 0, browUp: 1.2 }]]);
    return n;
  }
  if (i === 2) {
    // grandpa holds his cod over the hot block and waits: that one will take a while
    n.pose = acts(P, t, [[-1, { handR: [-0.44, 1.2], handL: [0.56, 2.9], elbowL: [0.62, -0.02, 1], yaw: 0.35, lean: 0.02, head: { tilt: 0.05 } }], [3.75, { yaw: 0.6, head: { tilt: 0.1, dy: -0.02 } }, 0.2], [4.55, { yaw: 0.1, head: { tilt: -0.03, dy: 0 } }, 0.2]]);
    shiver(n.pose, t, 0.003, 2);
    n.held = [{ side: 'L', ang: 0, draw: cod(1.02, 0.05 * sin(t, 0.8)) }];
    beats(t, F, [[0, { eyes: 'lid', mouth: 'line', browUp: 0.7, look: [0.4, 0.4] }], [3.75, { eyes: 'lid', mouth: 'line', browUp: 1.1, look: [0.9, 0.2] }], [4.55, { eyes: 'lid', mouth: 'smirk', browUp: 0.8, look: [0, 0] }]]);
    if (blink(t, [3.3])) F.eyes = 'happy';
    return n;
  }
  // the boy runs in and jumps on the black block
  const RUN = 4.05,
    UP = 4.42,
    ON = 4.66,
    top = 0.605,
    from: V3 = [69.05, 0, 4.75],
    foot: V3 = [68.0, 0, 4.12],
    on: V3 = [WET[0] - 0.04, top, WET[2] - 0.18]; // the block's highest place
  if (t < RUN) return away;
  n.flip = t < ON;
  if (t < UP) {
    const s = along([[RUN - 0.3, ...from], [RUN, ...from], [UP, ...foot], [9, ...foot]] as Way, t);
    stride(P, s, 0.5 * a.s!, { gait: 'run', eye: C.eye, arms: 1 });
    n.at = [s.at[0], stand(s.at[0], s.at[2]), s.at[2]];
  } else {
    const u = ramp(t, UP, ON),
      v = Math.min(1, (t - UP) / (ON - UP));
    n.at = [mix(foot[0], on[0], v), mix(stand(foot[0], foot[2]), on[1], v) + 0.42 * 4 * v * (1 - v) * 0.6, mix(foot[2], on[2], v)];
    n.pose = acts(P, t, [[-1, { hip: [0, 1.3], handR: [-0.6, 2.3], handL: [0.6, 2.3], footR: [-0.22, 0.34], footL: [0.26, 0.5], lean: 0.08, yaw: 0.4 }], [ON, { hip: [0, 1.0], handR: [-0.6, 1.5], handL: [0.6, 1.5], footR: [-0.2, 0], footL: [0.2, 0], yaw: 0, lean: 0.05 }, 0.05], [ON + 0.1, { hip: [0, 1.3], handR: [-0.62, 3.1], handL: [0.62, 3.1], lean: -0.05, head: { tilt: 0.06, dy: 0.05 } }, 0.12]]);
  }
  beats(t, F, [[0, { eyes: 'open', mouth: 'grin', browUp: 1.4, look: [0.5, 0] }], [UP, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0.3, 0.6] }], [ON + 0.08, { eyes: 'happy', mouth: 'laugh', browUp: 1.6 }]]);
  return n;
}
