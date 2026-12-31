/** The skipper at sea with his calendar; then those who stood on the quay before, and now breathe again: Thorbjörn in the middle of them. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, EMMA, GRANDPA, SKIPPER } from '../volcano/cast';
import { HE } from '../volcano/more';
import { leaves, mug } from '../volcano/props';
import { cover, plume, steam } from '../volcano/water';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: HE, p: [44.93, 0, 10.47], s: 1.03, ...on },
  { w: SKIPPER, p: [45.43, 0, 9.51], s: 1.05, ...on },
  { w: EMMA, p: [45.49, 0, 11.48], ...on },
  { w: GRANDPA, p: [46.01, 0, 10.56], s: 1.02, ...on, held: [{ side: 'L', ang: 0, draw: mug, front: true }] },
  { w: BOY, p: [44.41, 0, 11.39], s: 0.72, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 74, 0.9), flat: true, ...on },
  { w: steam, p: [70, 0, 30], s: cover(26, 66, 0.9), flat: true, ...on },
  { w: leaves, p: [80, 0, 57], s: cover(4, 60, 0.5), flat: true, ...on },
];
