/** The escape. */
import type { Pose } from '../../people/draw';
import { YOSHI } from '../yoshi/cast';
import { Actor } from '../yoshi/things';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.45, 1.5], handL: [0.45, 1.5], bendR: 1, bendL: -1, footR: [-0.24, 0], footL: [0.24, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: YOSHI, p: [3.3, 0, 24.86], s: 1.08, ...on },
];
