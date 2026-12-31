/** Thorbjörn, who has the idea, with his bucket; two firemen with hoses; grandpa and Emma on the roof of the tallest house. */
import type { Pose } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { EMMA, FIREMAN, FIREMAN2, GRANDPA } from '../volcano/cast';
import { crumbs } from '../volcano/effects';
import { dust, glint, gush, HE } from '../volcano/more';
import { mug } from '../volcano/props';
import { cover, jets, plume, steam } from '../volcano/water';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
const HIM = [61.9, 0, 1.9] as [number, number, number];
export const CAST: Actor[] = [
  { w: HE, p: HIM, s: 1.03, ...on },
  { w: gush, p: [62.5, 0, 3], s: 3, flat: true, ...on },
  { w: steam, p: [63, 0, 3], s: 5, flat: true, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 62, 0.9), flat: true, ...on },
  { w: crumbs, p: [66, 0, -1], s: 4, glow: 1.4, ...on },
  { w: glint, p: HIM, s: 0.8, glow: 1, ...on },
  { w: glint, p: HIM, s: 0.8, glow: 1, ...on },
  { w: dust, p: HIM, s: 1, ...on },
  { w: FIREMAN, p: [62.6, 0, 5.6], s: 1.0, ...on },
  { w: FIREMAN2, p: [64.6, 0, 6.5], s: 1.04, ...on },
  { w: jets, p: [66, 0, 5], s: cover(5, 66, 0.6), flat: true, ...on },
  { w: jets, p: [66, 0, 5], s: cover(6.5, 66, 0.6), flat: true, ...on },
  { w: steam, p: [66, 0, 2], s: cover(12, 66, 0.5), flat: true, ...on },
  { w: GRANDPA, p: [65, 17, -5], s: 1.02, ...on, held: [{ side: 'L', ang: 0, draw: mug, front: true }] },
  { w: EMMA, p: [66, 17, -5], s: 1.0, ...on },
];
