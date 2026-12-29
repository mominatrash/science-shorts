/** The pier at night: those who jump aboard, the skipper who calls them, the old man who has time, two crews on the other boats, and the fire over the town. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, EMMA, FIREMAN, FRIEND, GRANDPA, MOTHER, NILS, RUNNER, SKIPPER, WALKER } from '../volcano/cast';
import { rises } from '../volcano/town.js';
import { cloud, crumbs, curtain, rift } from '../volcano/effects';
import { alarm, mug } from '../volcano/props';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: RUNNER, p: [-2.2, 0, 17], ...on, held: [{ side: 'R', ang: 0, draw: alarm() }] },
  { w: MOTHER, p: [-2.2, 0, 15], ...on },
  { w: BOY, p: [-2.2, 0, 14.6], s: 0.72, ...on },
  { w: WALKER, p: [-2.2, 0, 12], ...on },
  { w: FRIEND, p: [-2.2, 0, 10], ...on },
  { w: GRANDPA, p: [-2.95, 0, 19], s: 1.02, ...on, held: [{ side: 'R', ang: 0, draw: mug, front: true }] },
  { w: SKIPPER, p: [1, 0, 24], s: 1.04, ...on },
  { w: NILS, p: [-7, 0, 23], ...on },
  { w: EMMA, p: [-7, 0, 22], ...on },
  { w: FIREMAN, p: [9, 0, 23], ...on },
  { w: cloud, p: [0, 7.2, -78], s: 48, glow: 1.0, ...on },
  { w: curtain, p: [0, 7.35, -71], s: 42, glow: 2.4, ...on },
  { w: crumbs, p: [0, 0, 16], s: 4, glow: 1.6, ...on },
  { w: rift, p: [0, 0, -14], s: 7, glow: 1.1, flat: true, ...on },
  { w: rift, p: [0, -40, -14], s: 60, glow: 1.1, flat: true, ...on },
  // two more rows of jets, before and behind the first
  { w: curtain, p: [-9, rises(-9, -63.5) - 0.2, -63.5], s: 30, glow: 2.4, ...on },
  { w: curtain, p: [17, 9.3, -79], s: 46, glow: 2.2, ...on },
];
