/** Who is there: one sits by the fire, one comes out of the wood, and the flames, which are an actor too. */
import { DRIVER, FISHERMAN } from '../../people/cast';
import type { Pose } from '../../people/draw';
import { BLACK_BOOTS, BROWN_BOOTS } from '../../people/feet';
import { type Actor, fire } from '../../people/effects';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.45, 1.5], handL: [0.45, 1.5], bendR: 1, bendL: -1, footR: [-0.24, 0], footL: [0.24, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const;
export const CAST: Actor[] = [
  { w: { ...DRIVER, boots: BROWN_BOOTS }, p: [-0.25, 0, -0.88], pose, face },
  { w: { ...FISHERMAN, boots: BLACK_BOOTS }, p: [2.2, 0, -3.6], pose, face },
  { w: fire, p: [0.5, 0.04, 0.02], s: 0.86, glow: 2.6, pose, face },
];
