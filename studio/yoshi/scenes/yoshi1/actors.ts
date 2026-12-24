/** Who sits, who stares: position, size, pose, face and what they hold. */
import type { Actor, V3 } from '../yoshi/things';
import { binoculars, cuff, glass, lantern, soup } from '../yoshi/things';
import { CAREFUL, CHIEF, THIN, YOSHI, YOUNG } from '../yoshi/cast';

export const SEAT: V3 = [0, 0, 25.2];

export const CAST: Actor[] = [
  // Yoshi: on his crate, in irons, as calm as a man on a park bench
  {
    w: YOSHI,
    p: SEAT,
    s: 1.08,
    pose: {
      hip: [0, 0.915],
      lean: 0,
      handR: [-0.24, 1.2],
      handL: [0.26, 1.2],
      bendR: 1,
      bendL: -1,
      footR: [-0.42, 0],
      footL: [0.36, 0],
      kneeR: 1,
      kneeL: -1,
      head: { tilt: 0.03 },
    },
    face: { eyes: 'lid', mouth: 'smirk', browUp: 0.5, dx: 0.02, look: [0, 0] },
    held: [
      { side: 'R', ang: 0, draw: cuff(-0.9, 0.5), front: true },
      { side: 'L', ang: 0, draw: cuff(0.9), front: true },
    ],
  },
  // the thin one: a magnifying glass, a hand's breadth from Yoshi's cheek
  {
    w: THIN,
    p: [-0.9, 0, 25.5],
    pose: {
      hip: [0, 1.24],
      lean: 0.34,
      handL: [1.0, 2.26],
      bendL: 1,
      handR: [-0.42, 1.2],
      bendR: 1,
      footR: [-0.5, 0],
      footL: [0.18, 0],
      turnR: 0.96,
      turnL: 0.96,
      kneeR: -0.5,
      kneeL: -0.9,
      head: { tilt: -0.1, dx: 0.06 },
    },
    face: { eyes: 'ring', mouth: 'line', browUp: 1.4, dx: 0.09, look: [1, 0.2] },
    held: [{ side: 'L', ang: 2.6, draw: glass }],
    over: 'L',
  },
  // the young one: holds his own eyes open
  {
    w: YOUNG,
    p: [1.0, 0, 24.95],
    flip: true,
    pose: {
      hip: [0, 1.22],
      lean: 0.24,
      handL: [0.68, 2.74],
      bendL: 1,
      handR: [0.16, 2.78],
      bendR: -1,
      footR: [-0.42, 0],
      footL: [0.24, 0],
      kneeR: -0.5,
      kneeL: -0.9,
      head: { tilt: -0.06, dx: 0.04 },
    },
    face: { eyes: 'ring', mouth: 'wobble', browUp: 1.9, dx: 0.06, look: [0.9, 0.3], sweat: 0.5 },
    over: 'LR',
  },
  // the careful one: field glasses, from one step away
  {
    w: CAREFUL,
    p: [0.47, 0, 24.05],
    s: 1.12,
    flip: true,
    pose: {
      hip: [0, 1.32],
      lean: 0.08,
      handR: [-0.1, 2.78],
      bendR: -1,
      handL: [0.62, 1.7],
      bendL: -1,
      footR: [-0.26, 0],
      footL: [0.26, 0],
      kneeR: -0.3,
      kneeL: -0.6,
      head: { tilt: 0 },
    },
    face: { eyes: 'open', mouth: 'o', browUp: 1.6, dx: 0.04 },
    held: [{ side: 'R', ang: 0, draw: binoculars }],
    over: 'R',
  },
  // the chief: lifts a lantern, in broad daylight
  {
    w: CHIEF,
    p: [-0.42, 0.355, 24.0],
    s: 1.1,
    pose: {
      hip: [0, 1.3],
      lean: 0.08,
      handL: [0.84, 2.78],
      bendL: 1,
      handR: [-0.62, 1.42],
      bendR: 1,
      footR: [-0.28, 0],
      footL: [0.28, 0],
      kneeR: -0.3,
      kneeL: -0.6,
      head: { tilt: 0.02 },
    },
    face: { eyes: 'ring', mouth: 'line', brow: -0.6, browUp: 0.6, dx: 0.05, look: [0.7, 0.6] },
    held: [{ side: 'L', ang: 0, draw: lantern }],
  },
  // the bowl of soup when it has left the guard's hand
  { w: soup, p: [0, -30, 40], y0: -1, pose: { hip: [0, 0], lean: 0, handR: [0, 0], handL: [0, 0], footR: [0, 0], footL: [0, 0] }, face: {} },
];
