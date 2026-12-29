/** Thorbjörn and his slate, a fireman with the hose, the boy who wants to touch it. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { BOY, FIREMAN, NILS, THOR } from '../volcano/cast';
import { cover, jets, plume, steam } from '../volcano/water';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: THOR, p: [67.6, 0, 1.1], s: 1.03, ...on },
  { w: FIREMAN, p: [67.4, 0, 4.4], s: 1.0, ...on },
  { w: NILS, p: [65.4, 0, 1.4], s: 1.05, ...on },
  { w: BOY, p: [64.7, 0, 3.95], s: 0.72, ...on },
  { w: jets, p: [68, 0, 3], s: cover(6, 72, 0.6), flat: true, ...on },
  { w: steam, p: [68, 0, 2], s: cover(6, 72, 0.6), flat: true, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 74, 0.9), flat: true, ...on },
];
