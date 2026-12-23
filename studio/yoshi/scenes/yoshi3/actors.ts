/** The secret: Yoshi on the floor beside the iron, his soup, what it does. */
import type { Pose } from '../../people/draw';
import { YOSHI } from '../yoshi/cast';
import { Actor, drops, shards, wind } from '../yoshi/things';

const pose: Pose = { hip: [-1, 0.03], lean: 0, handR: [-1.2, 0.6], handL: [-0.7, 0.6], bendR: 1, bendL: -1, footR: [-0.12, 0], footL: [0, 0], head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
/** his place is where his chained foot stands: the card turns with the camera, the foot stays in its cuff */
export const CAST: Actor[] = [
  { w: YOSHI, p: [4.86, 0.03, 24.56], s: 1.08, ...on },
  { w: drops, p: [4.42, 0, 24.42], y0: -0.1, ...on },
  { w: wind, p: [4.35, 0, 24.5], ...on },
  { w: shards, p: [4.44, 0.03, 24.46], y0: -0.2, ...on },
];
