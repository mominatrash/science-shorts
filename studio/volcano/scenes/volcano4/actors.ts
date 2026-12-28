/** Those who run down the street, each in his own way, the fireman who sends them to the harbour, and the fire behind them. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, FIREMAN, FRIEND, GRANDPA, MOTHER, RUNNER, WALKER } from '../volcano/cast';
import { cloud, crumbs, curtain, splash } from '../volcano/effects';
import { alarm, mug } from '../volcano/props';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: RUNNER, p: [-0.5, 0, -6], ...on, held: [{ side: 'R', ang: 0, draw: alarm() }] },
  { w: MOTHER, p: [0.2, 0, -8], ...on },
  { w: BOY, p: [-0.6, 0, -8.2], s: 0.72, ...on },
  { w: GRANDPA, p: [-1.8, 0, -4], s: 1.02, ...on, held: [{ side: 'R', ang: 0, draw: mug, front: true }] },
  { w: FIREMAN, p: [0.8, 0, -8.3], s: 1.06, ...on },
  { w: WALKER, p: [-1, 0, -14], ...on },
  { w: FRIEND, p: [-1.8, 0, -15], ...on },
  { w: cloud, p: [0, 7.2, -78], s: 48, glow: 1.0, ...on },
  { w: curtain, p: [0, 7.35, -71], s: 42, glow: 2.4, ...on },
  { w: crumbs, p: [0, 0, -7.5], s: 3.4, glow: 1.6, ...on },
  { w: splash, p: [-0.1, 0, -5.85], ...on },
];
