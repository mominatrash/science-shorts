/** Thorbjörn who explains it, a fireman with the hose, grandpa with his cod, the boy who jumps on the stone. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, FIREMAN, GRANDPA } from '../volcano/cast';
import { glint, HE } from '../volcano/more';
import { cover, jets, plume, steam } from '../volcano/water';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: HE, p: [68.92, 0, 0.93], s: 1.03, ...on },
  { w: FIREMAN, p: [68.34, 0, 3.08], s: 1.0, ...on },
  { w: GRANDPA, p: [66.42, 0, 1.9], s: 1.02, ...on },
  { w: BOY, p: [68.0, 0, 4.1], s: 0.72, ...on },
  { w: jets, p: [68, 0, 3], s: cover(4, 64, 0.4), flat: true, ...on },
  { w: steam, p: [68, 0, 2], s: cover(4, 64, 0.4), flat: true, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 66, 0.6), flat: true, ...on },
  { w: jets, p: [70, 0, 2], s: cover(6.6, 64, 0.5), flat: true, ...on },
  { w: steam, p: [70, 0, 2], s: cover(7, 64, 0.5), flat: true, ...on },
  { w: steam, p: [66.4, 0, 2.2], s: cover(4.5, 64, 0.4), flat: true, ...on },
  { w: glint, p: [67.3, 0, 2.4], s: 0.8, glow: 1, ...on },
];
