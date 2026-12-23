/** The fourth prison: a new door, the old face behind it. */
import type { Pose } from '../../people/draw';
import { CHIEF, YOSHI } from '../yoshi/cast';
import { Actor } from '../yoshi/things';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.45, 1.5], handL: [0.45, 1.5], bendR: 1, bendL: -1, footR: [-0.24, 0], footL: [0.24, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const;
export const CAST: Actor[] = [
  { w: YOSHI, p: [2.62, 0, 24.0], s: 1.08, pose, face },
  { w: CHIEF, p: [1.72, 0, 24.98], s: 1.1, flip: true, pose, face },
];
