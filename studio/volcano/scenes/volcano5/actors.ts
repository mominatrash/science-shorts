/** Thorbjörn, who has the idea; two firemen with hoses; water, steam, the plume behind. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { FIREMAN, FIREMAN2, THOR } from '../volcano/cast';
import { crumbs } from '../volcano/effects';
import { cover, jets, plume, steam } from '../volcano/water';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: THOR, p: [61.9, 0, 1.9], s: 1.03, ...on },
  { w: FIREMAN, p: [62.6, 0, 5.6], s: 1.0, ...on },
  { w: FIREMAN2, p: [64.6, 0, 6.5], s: 1.04, ...on },
  { w: jets, p: [66, 0, 5], s: cover(7.5, 78, 0.9), flat: true, ...on },
  { w: jets, p: [62.5, 0, 3], s: 3, flat: true, ...on },
  { w: steam, p: [66, 0, 2], s: cover(8, 78, 0.9), flat: true, ...on },
  { w: steam, p: [63, 0, 3], s: 5, flat: true, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 78, 0.9), flat: true, ...on },
  { w: crumbs, p: [66, 0, 1], s: 4, glow: 1.6, ...on },
];
