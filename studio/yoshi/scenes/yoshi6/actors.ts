/** The camp in the snow, and those who come for him. */
import type { Pose } from '../../people/draw';
import { CAREFUL, CHIEF, THIN, YOSHI } from '../yoshi/cast';
import { Actor, fire, snowburst } from '../yoshi/things';

const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.45, 1.5], handL: [0.45, 1.5], bendR: 1, bendL: -1, footR: [-0.24, 0], footL: [0.24, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
export const CAST: Actor[] = [
  { w: YOSHI, p: [-0.12, -0.44, -5.88], s: 1.08, ...on },
  { w: fire, p: [0.62, -0.4, -4.98], s: 0.86, glow: 2.6, ...on },
  { w: CHIEF, p: [-1.4, -0.44, -7.0], s: 1.1, ...on },
  { w: THIN, p: [1.3, -0.44, -7.4], flip: true, ...on },
  { w: CAREFUL, p: [0.4, -0.44, -8.6], ...on },
  { w: snowburst, p: [-1.75, -0.44, -2.86], s: 0.8, dim: 1.5, ...on },
];
