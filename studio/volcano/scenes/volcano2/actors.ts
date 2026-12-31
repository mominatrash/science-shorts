/** The sleeper as the sirens start; and in the street below him those who run to the harbour, the one who does not, and the fire. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, FIREMAN, FRIEND, GRANDPA, MOTHER, SLEEPER, WALKER } from '../volcano/cast';
import { rises } from '../volcano/town.js';
import { cloud, crumbs, curtain, rift } from '../volcano/effects';
import { bubble, mug } from '../volcano/props';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  asleep: Pose = { ...pose, handR: [-0.3, 1.05], handL: [0.3, 1.05] },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const BED: [number, number, number] = [-0.32, 2.5, 3.92];
export const CAST: Actor[] = [
  { w: SLEEPER, p: BED, pose: asleep, face: { eyes: 'happy', mouth: 'o', browUp: 0.5 } },
  { w: MOTHER, p: [0.2, 0, -8], ...on },
  { w: BOY, p: [-0.6, 0, -8.2], s: 0.72, ...on },
  { w: GRANDPA, p: [-1.8, 0, -4], s: 1.02, ...on, held: [{ side: 'R', ang: 0, draw: mug, front: true }] },
  { w: FIREMAN, p: [0.92, 0, -8.3], s: 1.06, ...on },
  { w: WALKER, p: [-1, 0, -14], ...on },
  { w: FRIEND, p: [-1.8, 0, -15], ...on },
  { w: cloud, p: [0, 7.2, -78], s: 48, glow: 1.0, ...on },
  { w: curtain, p: [0, 7.35, -71], s: 42, glow: 2.4, ...on },
  { w: crumbs, p: [0, 0, -7.5], s: 3.4, glow: 1.6, ...on },
  { w: bubble, p: BED, ...on },
  { w: rift, p: [0, 0, -14], s: 7, glow: 1.1, flat: true, ...on },
  // two more rows of jets, before and behind the first
  { w: curtain, p: [-9, rises(-9, -63.5) - 0.2, -63.5], s: 30, glow: 2.4, ...on },
  { w: curtain, p: [17, 9.3, -79], s: 46, glow: 2.2, ...on },
];
