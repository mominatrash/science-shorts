/** The sleeper under the window as the sirens start, the bubble at his nose, and the fire on the hill behind him. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { SLEEPER } from '../volcano/cast';
import { cloud, curtain } from '../volcano/effects';
import { bubble } from '../volcano/props';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.3, 1.05], handL: [0.3, 1.05], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'happy', mouth: 'o', browUp: 0.5 } as const,
  on = { pose, face };
export const BED: [number, number, number] = [-0.32, 2.5, 3.92];
export const CAST: Actor[] = [
  { w: SLEEPER, p: BED, ...on },
  { w: bubble, p: BED, ...on },
  { w: cloud, p: [0, 7.2, -78], s: 48, glow: 1.0, ...on },
  { w: curtain, p: [0, 7.35, -71], s: 42, glow: 2.4, ...on },
];
