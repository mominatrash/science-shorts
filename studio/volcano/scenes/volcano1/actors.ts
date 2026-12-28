/** One who sleeps under the window, the bubble at his nose, the snores of the houses, and two who are out for a walk. */
import type { Pose } from '../../people/draw';
import { Actor, lantern } from '../../people/effects';
import { FRIEND, SLEEPER, WALKER } from '../volcano/cast';
import { bubble } from '../volcano/props';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.3, 1.05], handL: [0.3, 1.05], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'happy', mouth: 'o', browUp: 0.5 } as const,
  on = { pose, face };
export const BED: [number, number, number] = [-0.32, 2.5, 3.92];
export const CAST: Actor[] = [
  { w: SLEEPER, p: BED, ...on },
  { w: bubble, p: BED, ...on },
  ...([[-4.6, 4.6, -10, 4.4], [4.4, 4.9, -13, 4.6], [-4.8, 5.0, -21, 5.5], [4.6, 5.0, -24, 5.5], [-4.8, 5.8, -34, 6.5], [4.8, 5.6, -36, 6.5]] as const).map(([x, y, z, s]) => ({ w: bubble, p: [x, y, z] as [number, number, number], s, shadow: false, ...on })),
  { w: WALKER, p: [0.6, 0, -11], ...on, held: [{ side: 'L', ang: 0, draw: lantern }] },
  { w: FRIEND, p: [1.5, 0, -11], ...on },
];
