/** The night: who is on watch when the lamps go out. */
import type { Pose } from '../../people/draw';
import { CHIEF, THIN, YOUNG } from '../yoshi/cast';
import { Actor, lantern } from '../yoshi/things';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.45, 1.5], handL: [0.45, 1.5], bendR: 1, bendL: -1, footR: [-0.24, 0], footL: [0.24, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } };
export const CAST: Actor[] = [
  { w: CHIEF, p: [0, 0, 18], s: 1.1, pose, face: { eyes: 'open', mouth: 'line', browUp: 0.8 }, held: [{ side: 'L', ang: 0, draw: lantern }] },
  { w: THIN, p: [-0.5, 0, 18], pose, face: { eyes: 'open', mouth: 'line', browUp: 0.8 } },
  { w: YOUNG, p: [0.62, 0, 26.5], flip: true, pose, face: { eyes: 'open', mouth: 'line', browUp: 0.8 } },
];
