/** The fire and its crack; nobody is up here. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { cloud, crumbs, curtain, rift } from '../volcano/effects';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: cloud, p: [0, 7.2, -78], s: 48, glow: 1.0, ...on },
  { w: curtain, p: [0, 7.35, -71], s: 42, glow: 2.4, ...on },
  { w: crumbs, p: [0, 7, -52], s: 5, glow: 1.6, ...on },
  { w: rift, p: [0, 2.6, -46], s: 6, glow: 2.6, flat: true, ...on },
];
