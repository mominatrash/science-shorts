/** Where the car stands and who stands round it: position, size, pose, face and what they hold. */
import { brush, C2, Face, Held, INK, lg, line, Pose, shape, Who } from '../../people/draw';
import { DRIVER, FISHERMAN, FLORIST, MERCHANT, POLICEMAN } from '../../people/cast';
import { bread } from '../../people/things';

type V3 = [number, number, number];

export const CAR: V3 = [0.1, 0, 24.6],
  RY = Math.PI - 0.14;
/** from the car's own axes (nose towards −z, driver at −x) to the street */
export const at = (x: number, y: number, z: number): V3 => [
  CAR[0] + x * Math.cos(RY) + z * Math.sin(RY),
  CAR[1] + y,
  CAR[2] - x * Math.sin(RY) + z * Math.cos(RY),
];

// ---------- what they hold ----------
const cash = (c: C2) => {
  for (const a of [-0.34, -0.12, 0.1]) {
    c.save();
    c.rotate(a);
    shape(
      c,
      () => c.rect(0.02, -0.13, 0.5, 0.24),
      lg(c, 0, -0.13, 0, 0.11, [
        [0, '#a9dc8d'],
        [1, '#5fae62'],
      ]),
      0.032,
    );
    c.beginPath();
    c.ellipse(0.27, -0.01, 0.07, 0.075, 0, 0, 7);
    c.fillStyle = '#e9f8d8';
    c.fill();
    c.lineWidth = 0.018;
    c.strokeStyle = INK;
    c.stroke();
    c.restore();
  }
};
const pad = (c: C2) => {
  c.save();
  c.rotate(-0.25);
  shape(c, () => c.roundRect(-0.12, -0.42, 0.36, 0.48, 0.03), '#fffaf0', 0.036);
  c.fillStyle = '#d8412f';
  c.fillRect(-0.12, -0.42, 0.36, 0.09);
  line(
    c,
    [
      [-0.12, -0.33],
      [0.24, -0.33],
    ],
    0.022,
  );
  for (const y of [-0.24, -0.15, -0.06]) brush(c, [-0.06, y], [0.06, y - 0.02], [0.17, y], 0.018, '#7a6a80', 0.5);
  c.restore();
};
const pencil = (c: C2) => {
  c.save();
  c.rotate(-0.7);
  shape(c, () => c.rect(-0.05, -0.03, 0.34, 0.06), '#ffc21f', 0.026);
  shape(
    c,
    () => {
      c.moveTo(-0.05, -0.03);
      c.lineTo(-0.14, 0);
      c.lineTo(-0.05, 0.03);
    },
    '#ffe9c8',
    0.02,
  );
  c.restore();
};

// ---------- the cast ----------
export type Actor = {
  w: Who;
  p: V3;
  s?: number;
  dim?: number;
  flip?: boolean;
  pose: Pose;
  face: Face;
  held?: Held[];
  over?: 'L' | 'R';
  y0?: number;
  order?: number;
  shadow?: boolean;
};
export const S = 0.5;
export const CAST: Actor[] = [
  // the hero: at the wheel as if it were the most ordinary thing, his bread held high
  {
    w: DRIVER,
    p: at(-0.5, 0.02, 0.0),
    flip: true,
    y0: 1.18,
    order: 4,
    shadow: true,
    pose: {
      hip: [0, 1.28],
      lean: -0.04,
      handL: [0.78, 1.72],
      bendL: -1,
      handR: [-0.8, 2.92],
      bendR: -1,
      footR: [0, 0.6],
      footL: [0.1, 0.6],
      head: { tilt: -0.05, dy: 0.02 },
      hat: { up: 0.07, tilt: -0.08 },
    },
    face: { eyes: 'lid', mouth: 'smirk', browUp: 0.5, dx: 0.075, look: [0.5, 0] },
    held: [{ side: 'R', ang: 1.75, draw: bread }],
  },
  // the fisherman: leans over the tail to feel it with one hand
  {
    w: FISHERMAN,
    p: at(1.2, 0, 2.45),
    s: 1.1,
    dim: 0.86,
    pose: {
      hip: [0, 1.3],
      lean: 0.1,
      handL: [1.12, 1.62],
      bendL: -0.7,
      handR: [-0.5, 1.5],
      bendR: 1,
      footR: [-0.4, 0],
      footL: [0.3, 0],
      kneeR: -0.3,
      kneeL: -0.6,
      head: { tilt: -0.14, dx: 0.05 },
    },
    face: { eyes: 'happy', mouth: 'grin', browUp: 1, dx: 0.07 },
  },
  // the florist: behind it, both hands to her cheeks
  {
    w: FLORIST,
    p: at(1.5, 0, 0.6),
    s: 1.05,
    pose: {
      hip: [0, 1.28],
      lean: 0.06,
      handL: [0.5, 2.24],
      bendL: -1,
      handR: [-0.46, 2.2],
      bendR: 1,
      footR: [-0.1, 0],
      footL: [0.1, 0],
      head: { tilt: 0.08 },
    },
    face: { eyes: 'happy', mouth: 'laugh', browUp: 1, dx: 0.07, blush: true },
  },
  // the policeman: at the front left, writes a ticket for a thing he has no word for
  {
    w: POLICEMAN,
    p: at(1.42, 0, -1.4),
    pose: {
      hip: [0, 1.3],
      lean: 0.1,
      handL: [0.7, 1.86],
      bendL: -1,
      handR: [0.34, 1.7],
      bendR: 1,
      footR: [-0.3, 0],
      footL: [0.22, 0],
      kneeR: -0.3,
      kneeL: -0.6,
      head: { tilt: 0.05, dx: 0.03 },
      hat: { up: 0.07 },
    },
    face: { eyes: 'lid', mouth: 'line', browUp: 1.6, dx: 0.045, look: [0.2, 0.5] },
    held: [
      { side: 'L', ang: 0, draw: pad },
      { side: 'R', ang: 0, draw: pencil },
    ],
  },
  // the merchant: buys it on the spot
  {
    w: MERCHANT,
    p: at(-1.36, 0, 2.15),
    flip: true,
    pose: {
      hip: [0, 1.26],
      lean: 0.18,
      handL: [0.86, 2.98],
      bendL: 1,
      handR: [-0.62, 1.32],
      bendR: 1,
      footR: [-0.42, 0],
      footL: [0.32, 0],
      kneeR: -0.4,
      kneeL: -0.9,
      head: { tilt: -0.05 },
      hat: { up: 0.16, tilt: -0.14 },
    },
    face: { eyes: 'ring', mouth: 'O', brow: 1, browUp: 1.2, dx: 0.07, look: [0.7, 0.2], sweat: 0.4 },
    held: [{ side: 'L', ang: 1.15, draw: cash }],
  },
];
