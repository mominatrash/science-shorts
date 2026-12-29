/**
 * 0.0 glowing cracks, close / 0.55 water falls on them / 1.36 dark / 2.16 he knocks: stone / 2.8 back / 3.0-4.7 the hoses run and grey
 * goes over the front / 4.3 the slate: x50
 */
import { along, mix, ramp, sin, stride, V3, Way } from '../../people/moves';
import { acts, beats, blink, Now, shiver, start } from '../../people/play';
import { slate } from '../volcano/props';
import { berths, ember, hand, path } from '../volcano/play';
import { stand } from '../volcano/flows.js';
import { VENT } from '../volcano/places.js';
import { Jet, pane, Vent } from '../volcano/water';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 5.1;
const cam = path(KEYS, LEN, { kicks: KICKS, ...FEEL });
export const rides = (t: number) => ({ ...berths(t), ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => ['roll' + i, [0, -20, 0, 0, 0, 0]])) });
export const glows = (t: number) => {
  const c = 1 - 0.85 * ramp(t, 0.8, 1.7),
    far = 1 - 0.8 * ramp(t, 3.1, 4.6);
  return ember(t, [[69.0, 1.0, 0.6, 1.5 * c], [69.2, 1.1, -4, 1.5 * far], [69.6, 1.0, 5.4, 1.2 * far], [72.0, 4.2, 0, 1.6 * far]]);
};
const JETS: Jet[] = [
  { from: [67.2, 4.6, 6.4], to: [70.15, 1.75, 0.3], high: 0.5, wide: 0.13, on: -0.4, off: 1.6 },
  { from: [67.75, 1.35, 4.6], to: [70.4, 2.7, -0.4], high: 1.1, wide: 0.075, on: 2.75 },
  { from: [58.0, 2.2, 5.2], to: [71.3, 3.8, 2.6], high: 2.0, wide: 0.1, on: 2.6 },
  { from: [57.0, 2.0, 1.0], to: [71.8, 4.3, -3.6], high: 2.4, wide: 0.1, on: 2.7 },
];
/** with the news he comes to the front */
const OUT: Way = [[2.0, 68.15, 0, 1.0], [2.85, 68.15, 0, 1.0], [4.0, 66.1, 0, 3.3], [9, 66.1, 0, 3.3]];
export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    C = cam(t),
    P = n.pose;
  if (i === 6) return { ...n, ...pane(C, 190, a.s!), t, vent: VENT, high: 125 };
  if (i === 4) return { ...n, ...pane(C, t < 2.4 ? 3.0 : 5.2, a.s!), before: -1.8, t, list: JETS };
  if (i === 5) {
    const list: Vent[] = [
      { at: [69.7, 1.6, 0.6], from: 0.7, to: 2.0, size: 0.8, much: 1.5, wind: [-0.1, -0.5], thick: 0.8 },
      { at: [69.8, 2.6, -0.4], from: 3.2, size: 1.3, much: 1.1, wind: [0.2, -0.3] },
      { at: [70.8, 3.7, 2.6], from: 3.3, size: 1.5, much: 1.1, wind: [0.2, -0.2] },
      { at: [71.2, 4.2, -3.6], from: 3.3, size: 1.6, much: 1.1, wind: [0.2, -0.3] },
    ];
    return { ...n, ...pane(C, t < 2.4 ? 3.2 : 5.6, a.s!), before: -1.8, t, list };
  }
  n.at = [a.p[0], stand(a.p[0], a.p[2]), a.p[2]];
  if (i === 0) {
    // he comes from the left once it is dark, knocks three times, listens; then the slate
    const came = ramp(t, 1.35, 1.95);
    n.at = [mix(66.0, 68.15, came), 0, mix(-0.6, 1.0, came)];
    const s = along(OUT, t);
    if (t > 2.85) {
      n.at = [s.at[0], 0, s.at[2]];
      stride(P, s, 0.5 * a.s!, { gait: 'walk', eye: C.eye, arms: 1 });
    }
    n.at[1] = stand(n.at[0], n.at[2]);
    const knock = t > 2.12 && t < 2.72 ? 0.16 * Math.max(0, Math.sin((t - 2.12) * 6.283 * 5)) : 0;
    n.pose = acts(P, t, [
      [-1, { handR: [-0.02, 1.96], handL: [0.9, 2.1], yaw: 0.7, lean: 0.06 }],
      [2.1, { handL: [1.02, 2.2], yaw: 0.7, lean: 0.12, head: { tilt: 0.14, dx: 0.06 } }, 0.16],
      [2.8, { handL: [0.6, 1.4], yaw: -0.15, lean: -0.04, head: { tilt: -0.05, dx: 0 } }, 0.2],
      [3.62, { handR: [-1.06, 1.72], handL: [0.5, 1.4], yaw: 0, lean: 0.05, head: { tilt: 0.05 } }, 0.16],
      [4.0, { handR: [-0.6, 1.68], handL: [0.6, 1.68], lean: 0, head: { tilt: 0.02 } }, 0.16],
      [4.34, { handR: [-0.6, 1.86], handL: [0.6, 1.86], lean: -0.05, head: { tilt: -0.03, dy: 0.05 } }, 0.16],
    ]);
    n.pose.handL = [n.pose.handL[0] + knock, n.pose.handL[1]];
    // the slate: behind his back all the time, its foot looks out below; out to his side, round before his chest, and held at both ends
    const [r, l] = [n.pose.handR, n.pose.handL],
      out = t > 3.94 || r[0] < -0.98 ? 1 : 0,
      swing = ramp(t, 3.92, 4.16),
      face = Math.cos(Math.PI * (1 - ramp(t, 3.94, 4.12)));
    if (!out) n.pose.behind = 'R';
    n.held = [{ side: out ? 'L' : 'R', ang: 0, draw: (c) => {
      c.save();
      if (out) c.translate(r[0] - l[0], l[1] - r[1]);
      c.rotate((Math.PI / 2) * (1 - swing));
      c.translate(0.6, 0);
      c.scale(0.98, 0.98 * (Math.abs(face) < 0.04 ? 0.04 : face));
      slate(face < 0 ? '' : '×50')(c);
      c.restore();
    } }];
    shiver(n.pose, t, 0.004);
    beats(t, F, [[0, { eyes: 'open', mouth: 'line', browUp: 1.2, look: [0.8, 0.1] }], [2.1, { eyes: 'open', mouth: 'o', browUp: 1.4, look: [0.9, 0] }], [2.72, { eyes: 'ring', mouth: 'grin', browUp: 1.9, look: [0, 0] }], [3.5, { eyes: 'open', mouth: 'smile', browUp: 1.2, look: [0.5, -0.3] }], [4.3, { eyes: 'happy', mouth: 'grin', browUp: 1.5 }]]);
    return n;
  }
  if (i === 1) {
    const kick = t > 2.75 ? 0.018 * sin(t, 7.3) : 0;
    n.pose = acts(P, t, [[-1, { hip: [0, 1.2], handR: [0.5, 2.05], handL: [0.98, 2.36], yaw: 0.75, lean: 0.12, footR: [-0.42, 0], footL: [0.36, 0] }], [4.3, { yaw: 0.5, head: { tilt: -0.06 } }, 0.2]]);
    n.pose.handL = [n.pose.handL[0] + kick, n.pose.handL[1] + kick];
    n.pose.handR = [n.pose.handR[0] + kick, n.pose.handR[1]];
    shiver(n.pose, t, 0.01);
    beats(t, F, [[0, { eyes: 'open', mouth: 'teeth', brow: 0.6, look: [0.8, -0.1] }], [4.3, { eyes: 'happy', mouth: 'grin' }]]);
    return n;
  }
  if (i === 2) {
    n.pose = acts(P, t, [[-1, { handR: [-0.46, 1.3], handL: [0.4, 2.0], yaw: 0.6 }], [3.6, { handR: [-0.62, 2.0], handL: [0.62, 2.0], yaw: 0.5, lean: -0.06 }, 0.2], [4.4, { handR: [-0.6, 2.75], handL: [0.6, 2.75], lean: -0.1, yaw: 0.2 }, 0.14]]);
    shiver(n.pose, t, 0.004, 2);
    beats(t, F, [[0, { eyes: 'open', mouth: 'o', browUp: 1.6, look: [0.8, -0.3] }], [4.4, { eyes: 'happy', mouth: 'laugh' }]]);
    return n;
  }
  n.pose = acts(P, t, [[-1, { handR: [-0.42, 1.2], handL: [0.5, 1.6], yaw: 0.6 }], [3.3, { handR: [-0.42, 1.2], handL: [0.86, 2.4], yaw: 0.6, lean: 0.05, head: { tilt: -0.08 } }, 0.2], [4.4, { handR: [-0.56, 2.5], handL: [0.6, 2.6], yaw: 0.2 }, 0.14]]);
  shiver(n.pose, t, 0.004, 3);
  if (t > 4.4) n.lift = 0.16 * Math.abs(Math.sin((t - 4.4) * 9));
  beats(t, F, [[0, { eyes: 'ring', mouth: 'o', browUp: 1.8, look: [0.7, -0.4] }], [4.4, { eyes: 'happy', mouth: 'laugh' }]]);
  return n;
}
