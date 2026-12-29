/** On the ship the skipper; on the lava the driver, and two who mend the pipe. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { FIREMAN, FIREMAN2, NILS, SKIPPER } from '../volcano/cast';
import { fists } from '../volcano/effects';
import { cover, jets, plume, steam } from '../volcano/water';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: SKIPPER, p: [71.8, 0.35, 23], s: 1.05, ...on },
  { w: FIREMAN2, p: [87, 9.2, -0.4], s: 1.0, ...on },
  { w: FIREMAN, p: [91.4, 8.5, 2.6], s: 1.0, ...on },
  { w: NILS, p: [94.7, 8.6, 2.6], s: 1.05, ...on },
  { w: jets, p: [76, 0, 15], s: cover(11, 72, 0.9), flat: true, ...on },
  { w: jets, p: [93, 9, 1.6], s: cover(3.7, 70, 0.4), flat: true, ...on },
  { w: steam, p: [82, 6, 4], s: cover(14, 72, 0.9), flat: true, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 74, 0.9), flat: true, ...on },
  { w: fists, p: [93, 9, 1.6], s: cover(3.9, 70, 0.4), flat: true, ...on },
];
