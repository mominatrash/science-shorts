/** The two who were out for a walk when the ground opened, the crack that runs between them, and the fire. */
import type { Pose } from '../../people/draw';
import { Actor, lantern } from '../../people/effects';
import { FRIEND, WALKER } from '../volcano/cast';
import { cloud, crumbs, curtain, rift } from '../volcano/effects';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'lid', mouth: 'smile', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: WALKER, p: [-2.6, 5.9, -56.5], ...on, held: [{ side: 'R', ang: 0, draw: lantern }] },
  { w: FRIEND, p: [-1.1, 5.9, -56.5], ...on },
  { w: cloud, p: [0, 7.2, -78], s: 48, glow: 0.7, ...on },
  { w: curtain, p: [0, 7.35, -71], s: 42, glow: 1.6, ...on },
  { w: crumbs, p: [0, 7, -58], s: 5, glow: 1.6, ...on },
  { w: rift, p: [0, 2.6, -57.4], s: 7, glow: 1.1, flat: true, ...on },
  { w: rift, p: [0, 2.6, -56], s: 5, glow: 1.0, flat: true, ...on },
  { w: rift, p: [0, 2.6, -46], s: 0.6, glow: 1.0, flat: true, ...on },
];
