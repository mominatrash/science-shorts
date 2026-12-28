/** One who sleeps under the window, those who run down the street, and the fire. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, FIREMAN, FIREMAN2, GRANDPA, MOTHER, SLEEPER } from '../volcano/cast';
import { cloud, crumbs, curtain, rift } from '../volcano/effects';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: MOTHER, p: [-1.0, 0, -4.4], ...on },
  { w: BOY, p: [-0.05, 0, -3.9], s: 0.68, ...on },
  { w: GRANDPA, p: [-2.75, 0.1, -8.6], s: 1.02, ...on },
  { w: FIREMAN, p: [-0.95, 0, -11.4], s: 1.06, ...on },
  { w: FIREMAN2, p: [2.2, 0, -6.4], s: 1.06, flip: true, ...on },
  { w: cloud, p: [0, 7.2, -78], s: 48, glow: 1.0, ...on },
  { w: curtain, p: [0, 7.35, -71], s: 42, glow: 2.4, ...on },
  { w: crumbs, p: [0, 0, -7.5], s: 3.4, glow: 1.6, ...on },
  { w: SLEEPER, p: [-0.32, 2.5, 3.92], ...on },
  { w: rift, p: [0, 2.6, -46], s: 6, glow: 2.6, ...on },
];
