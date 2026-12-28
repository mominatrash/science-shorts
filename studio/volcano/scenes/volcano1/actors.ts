/** One who sleeps under the window. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { SLEEPER } from '../volcano/cast';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: SLEEPER, p: [-0.32, 2.5, 3.92], ...on },
];
