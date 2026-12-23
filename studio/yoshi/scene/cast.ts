/** Yoshi and the men who must not take their eyes off him. */
import { BLACK_BOOTS } from '../../people/feet';
import { button, curved, star } from '../../people/clothes';
import { brush, C2, line, shape, Who } from '../../people/draw';

/** ten and three, in brush strokes */
const thirteen = (c: C2, x: number, y: number, s: number) => {
  const l = (a: number, b: number, d: number, e: number) =>
    line(
      c,
      [
        [x + a * s, y + b * s],
        [x + d * s, y + e * s],
      ],
      0.02,
      '#2b1a24',
    );
  l(-0.5, -0.62, 0.5, -0.62);
  l(0, -1, 0, -0.18);
  l(-0.4, 0.12, 0.4, 0.12);
  l(-0.32, 0.45, 0.32, 0.45);
  l(-0.5, 0.8, 0.5, 0.8);
};

/** the prisoner: a persimmon jacket crossed over the chest, cropped black hair, a day's beard */
export const YOSHI: Who = {
  look: {
    seed: 1.7,
    tilt: 0.05,
    cap: 'crop',
    hair: { col: '#2d2733', hi: '#5a5266', dark: '#17131b' },
    stubble: true,
  },
  bodyW: 0.86,
  body: (c) => {
    c.fillStyle = '#f6851c';
    c.fillRect(-1, -2, 2, 3);
    shape(c, () => (c.moveTo(-0.2, -1.25), c.lineTo(0.2, -1.25), c.lineTo(0.02, -0.82)), '#fff3e2', 0.02);
    const lapel = (s: number) =>
      shape(
        c,
        () => {
          c.moveTo(s * 0.13, -1.25);
          c.lineTo(s * 0.27, -1.25);
          c.quadraticCurveTo(s * 0.16, -0.86, -s * 0.24, -0.44);
          c.lineTo(-s * 0.33, -0.52);
          c.quadraticCurveTo(s * 0.04, -0.88, s * 0.13, -1.25);
        },
        '#c4500e',
        0.026,
      );
    lapel(-1);
    lapel(1);
    curved(c, -0.46, 0.13, '#fff0d6', 0.9, 0.05);
    brush(c, [-0.5, -0.45], [0, -0.35], [0.5, -0.45], 0.022, '#2b1a24', 1);
    brush(c, [-0.5, -0.32], [0, -0.22], [0.5, -0.32], 0.022, '#2b1a24', 1);
    shape(c, () => (c.moveTo(0.02, -0.4), c.lineTo(0.17, -0.42), c.lineTo(0.19, -0.27), c.lineTo(0.04, -0.25)), '#ffe0b0', 0.022);
    brush(c, [0.1, -0.26], [0.12, -0.12], [0.06, 0.0], 0.05, '#ffe0b0', 0.6);
    shape(c, () => c.roundRect(0.1, -0.84, 0.21, 0.3, 0.02), '#fffaf0', 0.024);
    thirteen(c, 0.205, -0.68, 0.11);
    brush(c, [-0.2, -0.2], [-0.16, -0.1], [-0.18, 0.0], 0.018, '#b94f17', 0.4);
  },
};

const tunic = (o: { col: string; seam: string; buttons?: number[]; medal?: boolean; whistle?: boolean }) => (c: C2) => {
  c.fillStyle = o.col;
  c.fillRect(-1, -2, 2, 3);
  // a stand-up collar with gold tabs
  curved(c, -1.18, 0.17, o.seam, 0.9, 0.05);
  for (const s of [-1, 1]) shape(c, () => c.rect(s * 0.14 - 0.05, -1.03, 0.1, 0.075), '#f2c02e', 0.02);
  brush(c, [0.02, -0.98], [0.04, -0.6], [0.02, 0], 0.022, o.seam, 0.7);
  for (const y of o.buttons ?? [-0.82, -0.64, -0.24, -0.08]) button(c, 0.02, y, 0.036, '#f2c02e');
  curved(c, -0.52, 0.11, '#1a1720', 0.9, 0.05);
  shape(c, () => c.rect(-0.07, -0.485, 0.17, 0.145), '#f2c02e', 0.026);
  c.fillStyle = '#1a1720';
  c.fillRect(-0.03, -0.45, 0.09, 0.075);
  if (o.medal) star(c, -0.23, -0.72, 0.09, '#e9edf4');
  if (o.whistle) {
    brush(c, [0.12, -0.98], [0.3, -0.72], [0.24, -0.6], 0.024, '#fff3dc', 0.8);
    shape(c, () => c.roundRect(0.18, -0.64, 0.12, 0.07, 0.03), '#e9edf4', 0.02);
  }
};
const NAVY = { col: '#27408f', seam: '#152457' },
  CAP: [string, string, string] = ['#3f6be0', '#2347b4', '#142a78'];

/** the chief: broad, a white bush of a moustache */
export const CHIEF: Who = {
  look: {
    seed: 2.6,
    tilt: 0.06,
    cap: 'police',
    capCol: CAP,
    hair: { col: '#d8d2da', hi: '#ffffff', dark: '#b7afbd' },
    stache: 'bushy',
  },
  boots: BLACK_BOOTS,
  bodyW: 1.0,
  body: tunic({ ...NAVY, medal: true }),
};
/** the thin one, red-haired, never slept since the order came */
export const THIN: Who = {
  look: {
    seed: 5.4,
    tilt: -0.06,
    cap: 'police',
    capCol: CAP,
    hair: { col: '#3b2a26', hi: '#6a4c40', dark: '#241815' },
  },
  boots: BLACK_BOOTS,
  bodyW: 0.76,
  body: tunic({ ...NAVY, whistle: true }),
};
/** the careful one with the curled moustache */
export const CAREFUL: Who = {
  look: {
    seed: 3.3,
    tilt: 0.04,
    cap: 'police',
    capCol: CAP,
    hair: { col: '#4a3226', hi: '#7a5642', dark: '#2c1c14' },
    stache: 'curl',
  },
  boots: BLACK_BOOTS,
  bodyW: 0.9,
  body: tunic(NAVY),
};
/** the young one */
export const YOUNG: Who = {
  look: {
    seed: 4.1,
    tilt: -0.05,
    cap: 'police',
    capCol: CAP,
    hair: { col: '#2d2733', hi: '#5a5266', dark: '#17131b' },
    stache: 'pencil',
  },
  boots: BLACK_BOOTS,
  bodyW: 0.86,
  body: tunic({ ...NAVY, medal: true }),
};
