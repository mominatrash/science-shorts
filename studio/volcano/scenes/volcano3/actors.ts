/** Those who run down the street, the firemen, and the fire behind them. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, FIREMAN, FIREMAN2, GRANDPA, MOTHER } from '../volcano/cast';
import { cloud, crumbs, curtain } from '../volcano/effects';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: BOY, p: [-0.6, 0, -4.4], s: 0.7, ...on },
  { w: MOTHER, p: [0.2, 0, -5.4], ...on },
  { w: GRANDPA, p: [-2.75, 0.1, -8.6], s: 1.02, ...on },
  { w: FIREMAN, p: [-1.0, 0, -10.0], s: 1.06, ...on },
  { w: FIREMAN2, p: [2.0, 0, -7.4], s: 1.06, ...on },
  { w: cloud, p: [0, 7.2, -78], s: 48, glow: 1.0, ...on },
  { w: curtain, p: [0, 7.35, -71], s: 42, glow: 2.4, ...on },
  { w: crumbs, p: [0, 0, -7.5], s: 3.4, glow: 1.6, ...on },
];
