/** Before the front: Nils saves what he can carry, the skipper calls him, Emma stands and looks; later the three on the quay. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, EMMA, GRANDPA, NILS, SKIPPER } from '../volcano/cast';
import { crumbs } from '../volcano/effects';
import { cover, plume, steam } from '../volcano/water';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: NILS, p: [64.7, 0, 1.1], s: 1.05, ...on },
  { w: SKIPPER, p: [63.2, 0, 0.78], s: 1.04, ...on },
  { w: EMMA, p: [64.0, 0, 4.85], ...on },
  { w: GRANDPA, p: [43, 0, 6], s: 1.02, ...on },
  { w: BOY, p: [44, 0, 7], s: 0.72, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 70, 0.8), flat: true, ...on },
  { w: steam, p: [70, 0, 6], s: cover(9, 70, 0.6), flat: true, ...on },
  { w: crumbs, p: [66, 0, 1], s: 4, glow: 1.6, ...on },
];
