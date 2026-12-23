/** Who sits, who stares: position, size, pose, face and what they hold. */
import { brush, C2, Face, Held, INK, lg, line, Pose, rg, shape, Who } from '../../people/draw';
import { CAREFUL, CHIEF, THIN, YOSHI, YOUNG } from './cast';

type V3 = [number, number, number];
export const SEAT: V3 = [0, 0, 25.2];

// ---------- what they hold ----------
/** a broad steel band across a wrist; `chain` draws the links from the right wrist to the left one */
const cuff = (tilt: number, chain = 0) => (c: C2) => {
  if (chain)
    for (let i = 0; i < 5; i++) {
      const u = (i + 0.5) / 5,
        x = 0.05 + u * (chain - 0.1),
        y = 0.02 + 0.09 * Math.sin(u * Math.PI);
      c.beginPath();
      c.ellipse(x, y, 0.052, i % 2 ? 0.012 : 0.034, (0.5 - u) * 0.8, 0, 7);
      c.lineWidth = 0.056;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 0.02;
      c.strokeStyle = '#8f98aa';
      c.stroke();
    }
  c.save();
  c.rotate(tilt);
  shape(c, () => c.roundRect(-0.125, -0.24, 0.25, 0.15, 0.035), lg(c, -0.12, 0, 0.12, 0, [[0, '#eef2f8'], [0.4, '#aab3c4'], [1, '#5b6376']]), 0.034);
  brush(c, [-0.085, -0.2], [-0.08, -0.16], [-0.085, -0.125], 0.022, '#ffffff', 0.4);
  shape(c, () => c.arc(0.045, -0.165, 0.024, 0, 7), INK, 0);
  shape(c, () => c.rect(0.036, -0.165, 0.018, 0.045), INK, 0);
  c.restore();
};
/** a magnifying glass; what is behind it is his own eye, five times as large */
const glass = (c: C2) => {
  shape(c, () => c.roundRect(-0.12, -0.035, 0.3, 0.07, 0.03), '#a5502a', 0.028);
  const x = 0.4;
  shape(
    c,
    () => c.arc(x, 0, 0.225, 0, 7),
    rg(c, x - 0.06, -0.06, 0.02, 0.24, [
      [0, '#ffffff'],
      [0.7, '#eef6ff'],
      [1, '#bcd3ea'],
    ]),
    0.03,
  );
  shape(c, () => c.arc(x, 0, 0.17, 0, 7), '#ffffff', 0.024);
  shape(c, () => c.arc(x + 0.035, 0.035, 0.066, 0, 7), INK, 0);
  shape(c, () => c.arc(x + 0.012, 0.012, 0.02, 0, 7), '#ffffff', 0);
  c.beginPath();
  c.arc(x, 0, 0.225, 0, 7);
  c.lineWidth = 0.078;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 0.042;
  c.strokeStyle = '#f2c02e';
  c.stroke();
};
/** field glasses, seen from the front, held with the right hand */
const binoculars = (c: C2) => {
  c.save();
  c.translate(0.2, 0);
  shape(c, () => c.roundRect(-0.08, -0.06, 0.16, 0.12, 0.02), '#3b3440', 0.028);
  for (const s of [-1, 1]) {
    const x = s * 0.155;
    shape(
      c,
      () => c.arc(x, 0, 0.15, 0, 7),
      rg(c, x - 0.05, -0.06, 0.02, 0.17, [
        [0, '#8a7f92'],
        [1, '#332c38'],
      ]),
      0.034,
    );
    shape(
      c,
      () => c.arc(x, 0, 0.1, 0, 7),
      rg(c, x - 0.03, -0.04, 0.01, 0.12, [
        [0, '#d9f3ff'],
        [0.5, '#6fb6e2'],
        [1, '#24557f'],
      ]),
      0.024,
    );
    brush(c, [x - 0.06, 0.0], [x - 0.05, -0.06], [x + 0.01, -0.066], 0.022, '#ffffff', 0.3);
  }
  c.restore();
};
/** a lantern at the end of the arm */
const lantern = (c: C2) => {
  c.save();
  c.translate(0, 0.02);
  line(
    c,
    [
      [0, 0],
      [0, 0.1],
    ],
    0.03,
  );
  shape(c, () => c.roundRect(-0.13, 0.1, 0.26, 0.06, 0.02), '#d8412f', 0.03);
  shape(
    c,
    () => c.roundRect(-0.105, 0.16, 0.21, 0.24, 0.03),
    rg(c, 0, 0.29, 0.01, 0.17, [
      [0, '#fffbe0'],
      [0.5, '#ffd766'],
      [1, '#f29a2b'],
    ]),
    0.03,
  );
  for (const x of [-0.045, 0.045])
    line(
      c,
      [
        [x, 0.17],
        [x, 0.39],
      ],
      0.014,
    );
  shape(c, () => c.roundRect(-0.13, 0.4, 0.26, 0.06, 0.02), '#d8412f', 0.03);
  c.restore();
};

export type Actor = {
  w: Who;
  p: V3;
  s?: number;
  dim?: number;
  flip?: boolean;
  pose: Pose;
  face: Face;
  held?: Held[];
  over?: string;
  y0?: number;
  order?: number;
  shadow?: boolean;
};
export const S = 0.5;
export const CAST: Actor[] = [
  // Yoshi: on his crate, in irons, as calm as a man on a park bench
  {
    w: YOSHI,
    p: SEAT,
    s: 1.08,
    pose: {
      hip: [0, 0.98],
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
    p: [-0.42, 0.33, 24.0],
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
];
