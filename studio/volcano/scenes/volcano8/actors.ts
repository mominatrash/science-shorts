/** Those who stood there before, and now breathe again: Thorbjörn in the middle of them. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, EMMA, GRANDPA, SKIPPER, THOR } from '../volcano/cast';
import { mug } from '../volcano/props';
import { cover, plume, steam } from '../volcano/water';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: THOR, p: [45.2, 0, 10.9], s: 1.03, ...on },
  { w: SKIPPER, p: [44.62, 0, 10.0], s: 1.04, ...on },
  { w: EMMA, p: [45.72, 0, 11.75], ...on },
  { w: GRANDPA, p: [45.62, 0, 11.33], s: 1.02, ...on, held: [{ side: 'L', ang: 0, draw: mug, front: true }] },
  { w: BOY, p: [44.35, 0, 10.8], s: 0.72, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 74, 0.9), flat: true, ...on },
  { w: steam, p: [70, 0, 30], s: cover(22, 72, 0.9), flat: true, ...on },
];
