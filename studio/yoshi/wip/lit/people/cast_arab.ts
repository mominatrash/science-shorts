/** Eight Arab characters in the same drawing: use them as they are, or change a colour, a beard, a headcloth for a new one. */
import { button, curved, stitch } from './clothes';
import { brush, C2, lg, line, P2, shape, Who } from './draw';

const fill = (c: C2, col: string) => {
  c.fillStyle = col;
  c.fillRect(-1, -2, 2, 4);
};
/** long soft folds that open towards the hem */
const folds = (c: C2, col: string, xs = [-0.3, -0.12, 0.16, 0.33]) => {
  for (const x of xs) brush(c, [x * 0.7, -0.2], [x * 0.9, 0.4], [x * 1.15, 1.08], 0.022, col, 0.15);
};
/** the white robe: a small stand-up collar, a buttoned front, a breast pocket */
const thobe = (c: C2, col = '#fbf8f4', fold = 'rgba(110,88,140,0.5)') => {
  fill(c, col);
  folds(c, fold);
  curved(c, -1.17, 0.13, '#ffffff', 0.9, 0.08);
  line(
    c,
    [
      [-0.06, -1.0],
      [-0.055, -0.42],
    ],
    0.016,
    fold,
  );
  line(
    c,
    [
      [0.075, -1.0],
      [0.07, -0.42],
    ],
    0.016,
    fold,
  );
  for (const y of [-0.92, -0.76, -0.6]) button(c, 0.008, y, 0.022, '#e9e2f0');
  shape(c, () => c.rect(0.15, -0.82, 0.15, 0.16), 'rgba(255,255,255,0.6)', 0.014, fold);
};
/** a cloak that hangs open over what is under it, with a trim along both edges */
const cloak = (c: C2, hi: string, dk: string, trim: string, open = 0.19, w = 0.045) => {
  for (const s of [-1, 1]) {
    const edge = () => {
      c.moveTo(s * 0.12, -1.3);
      c.bezierCurveTo(s * open * 1.05, -0.8, s * open * 0.95, 0.2, s * open * 1.25, 1.4);
    };
    shape(
      c,
      () => (edge(), c.lineTo(s * 1.2, 1.4), c.lineTo(s * 1.2, -1.3)),
      lg(c, s * 0.15, 0, s * 0.6, 0, [
        [0, hi],
        [1, dk],
      ]),
      0.03,
    );
    c.beginPath();
    edge();
    c.lineWidth = w + 0.03;
    c.strokeStyle = '#211822';
    c.stroke();
    c.lineWidth = w;
    c.strokeStyle = trim;
    c.stroke();
    brush(c, [s * 0.34, -0.5], [s * 0.4, 0.3], [s * 0.46, 1.08], 0.022, 'rgba(20,10,30,0.45)', 0.2);
  }
};
/** cross-stitch: rows of small diamonds */
const tatreez = (c: C2, x: number, y: number, cols: number, rows: number, step: number, colours: string[]) => {
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const px = x + (i - (cols - 1) / 2) * step,
        py = y + j * step,
        r = step * 0.42;
      c.beginPath();
      c.moveTo(px, py - r);
      c.lineTo(px + r, py);
      c.lineTo(px, py + r);
      c.lineTo(px - r, py);
      c.closePath();
      c.fillStyle = colours[(i + j) % colours.length];
      c.fill();
    }
};
const BLACK = { col: '#2c2226', hi: '#5b4a50', dark: '#171014' },
  GREY = { col: '#a29ba8', hi: '#dcd6e2', dark: '#6b6474' },
  WHITE = { col: '#ece7f0', hi: '#ffffff', dark: '#b3a9c0' };

/** a young man from the Gulf: white robe, red chequered headcloth with its cord, a trimmed beard */
export const KHALID: Who = {
  look: {
    seed: 2.6,
    tilt: 0.03,
    cap: 'ghutra',
    capCol: ['#ffffff', '#fdf8f6', '#cdbfd6'],
    band: '#cc3329',
    hair: BLACK,
    beard: 'short',
    stache: 'pencil',
  },
  bodyW: 0.84,
  robe: true,
  body: (c) => thobe(c),
};
/** the sheikh: white headcloth, a black cloak edged with gold, a white beard */
export const SHEIKH: Who = {
  look: {
    seed: 6.2,
    tilt: -0.03,
    cap: 'ghutra',
    capCol: ['#ffffff', '#fbf9fc', '#cfc4da'],
    hair: WHITE,
    beard: 'full',
    stache: 'bushy',
  },
  bodyW: 0.98,
  robe: true,
  body: (c) => {
    thobe(c);
    cloak(c, '#4a3a40', '#1f171c', '#eab53a', 0.2, 0.055);
  },
};
/** a young woman: rose headscarf, a teal dress under a plum open coat */
export const NOURA: Who = {
  look: { seed: 5.4, tilt: 0.05, cap: 'hijab', capCol: ['#ffb3bd', '#ea7f92', '#a8506c'], band: '#f2c02e', lash: true },
  bodyW: 0.8,
  robe: true,
  body: (c) => {
    fill(c, '#2fa39a');
    folds(c, 'rgba(8,60,70,0.55)', [-0.08, 0.1]);
    cloak(c, '#7d4a86', '#46244f', '#f3cf8e', 0.17, 0.028);
  },
};
/** a grandmother in the embroidered dress of the Palestinian villages, with a white shawl */
export const TETA: Who = {
  look: { seed: 1.7, tilt: -0.05, cap: 'hijab', capCol: ['#ffffff', '#f6f1ec', '#c9bccf'], lash: true },
  bodyW: 0.94,
  robe: true,
  body: (c) => {
    fill(c, '#2b2230');
    folds(c, 'rgba(120,96,140,0.4)', [-0.4, 0.42]);
    const red = ['#d8332c', '#f0a03a', '#d8332c', '#2f9a62'];
    shape(c, () => c.rect(-0.2, -0.98, 0.4, 0.46), '#7c1d22', 0.026);
    tatreez(c, 0, -0.93, 7, 7, 0.056, red);
    for (const x of [-0.24, 0, 0.24]) tatreez(c, x, -0.34, 3, 20, 0.058, red);
    for (let y = 0.86; y < 1.15; y += 0.058) tatreez(c, 0, y, 20, 1, 0.058, red);
  },
};
/** a farmer: black and white headcloth, striped shirt, brown waistcoat, baggy blue trousers */
export const ABU_KHALIL: Who = {
  look: {
    seed: 3.7,
    tilt: 0.02,
    cap: 'ghutra',
    capCol: ['#ffffff', '#faf8f6', '#c8bfd2'],
    band: '#2e2730',
    hair: GREY,
    stache: 'curl',
    stubble: true,
  },
  bodyW: 0.94,
  body: (c) => {
    fill(c, '#fdf3e2');
    for (const x of [-0.12, -0.04, 0.04, 0.12])
      line(
        c,
        [
          [x, -1.2],
          [x, 0.2],
        ],
        0.018,
        '#7fa3c4',
      );
    for (const s of [-1, 1]) {
      shape(
        c,
        () => (
          c.moveTo(s * 0.13, -1.2),
          c.quadraticCurveTo(s * 0.12, -0.8, s * 0.21, -0.3),
          c.lineTo(s * 1, -0.3),
          c.lineTo(s * 1, -1.2)
        ),
        '#8a5230',
        0.03,
      );
      stitch(
        c,
        [
          [s * 0.17, -1.0],
          [s * 0.18, -0.74],
          [s * 0.25, -0.35],
        ] as P2[],
        '#f0c27a',
      );
    }
    curved(c, -0.42, 0.13, '#c33a2f', 0.9, 0.05);
    for (const x of [-0.3, -0.1, 0.1, 0.3])
      line(
        c,
        [
          [x, -0.34],
          [x + 0.05, -0.27],
        ],
        0.018,
        '#f0c27a',
      );
    curved(c, -0.27, 0.6, '#3f5f93', 0.9, 0.05);
    brush(c, [0, -0.2], [0.01, -0.1], [0, 0], 0.018, 'rgba(10,20,50,0.6)', 0.4);
  },
};
/** the baker: white crocheted cap, a striped long shirt, an apron dusted with flour */
export const BAKER: Who = {
  look: {
    seed: 4.6,
    tilt: -0.04,
    cap: 'kufi',
    capCol: ['#ffffff', '#f7f1ec', '#bfb2c8'],
    band: '#caa15a',
    hair: BLACK,
    stache: 'bushy',
    stubble: true,
  },
  bodyW: 0.96,
  robe: true,
  body: (c) => {
    fill(c, '#5f9fd0');
    for (let i = -6; i <= 6; i++)
      line(
        c,
        [
          [i * 0.075, -1.25],
          [i * 0.095, 1.3],
        ],
        0.024,
        '#f4f0ea',
      );
    curved(c, -1.17, 0.12, '#f4f0ea', 0.9, 0.08);
    shape(
      c,
      () => (
        c.moveTo(-0.3, -0.5),
        c.quadraticCurveTo(0, -0.44, 0.3, -0.5),
        c.bezierCurveTo(0.35, 0.0, 0.38, 0.4, 0.38, 0.72),
        c.quadraticCurveTo(0, 0.84, -0.38, 0.72),
        c.bezierCurveTo(-0.38, 0.4, -0.35, 0, -0.3, -0.5)
      ),
      '#fdf6e8',
      0.03,
    );
    line(
      c,
      [
        [-0.3, -0.49],
        [-0.6, -0.54],
      ],
      0.035,
      '#fdf6e8',
    );
    line(
      c,
      [
        [0.3, -0.49],
        [0.6, -0.54],
      ],
      0.035,
      '#fdf6e8',
    );
    brush(c, [-0.1, -0.3], [-0.13, 0.2], [-0.15, 0.66], 0.018, 'rgba(120,90,130,0.45)', 0.2);
    brush(c, [0.14, -0.3], [0.17, 0.2], [0.2, 0.66], 0.018, 'rgba(120,90,130,0.45)', 0.2);
  },
};
/** a gentleman of old Cairo: red tarboosh, cream suit, bow tie */
export const EFFENDI: Who = {
  look: { seed: 3.3, tilt: 0.05, cap: 'tarboosh', capCol: ['#e8574a', '#b92c2c', '#761a22'], hair: BLACK, stache: 'curl' },
  bodyW: 0.88,
  body: (c) => {
    fill(c, '#e2c694');
    shape(c, () => (c.moveTo(-0.17, -1.2), c.lineTo(0.17, -1.2), c.lineTo(0.0, -0.52)), '#ffffff', 0.026);
    for (const s of [-1, 1])
      shape(
        c,
        () => (
          c.moveTo(s * 0.17, -1.2),
          c.lineTo(s * 0.34, -1.04),
          c.lineTo(s * 0.28, -0.86),
          c.lineTo(s * 0.33, -0.8),
          c.lineTo(0, -0.42)
        ),
        '#f0dab0',
        0.026,
      );
    shape(
      c,
      () => (c.moveTo(0, -0.86), c.lineTo(0.12, -0.92), c.lineTo(0.12, -0.79), c.lineTo(-0.12, -0.92), c.lineTo(-0.12, -0.79)),
      '#1f4e8c',
      0.022,
    );
    line(
      c,
      [
        [0, -0.42],
        [0.02, 0.1],
      ],
      0.02,
      'rgba(90,60,30,0.7)',
    );
    for (const y of [-0.32, -0.16]) button(c, 0.05, y, 0.028, '#8a5a2a');
    shape(c, () => (c.moveTo(0.18, -0.72), c.lineTo(0.32, -0.75), c.lineTo(0.31, -0.68), c.lineTo(0.19, -0.66)), '#c43a3a', 0.018);
  },
};
/** the scholar: white turban on a red cap, a green gown over a cream robe, a long grey beard; for stories from the golden age of science */
export const SCHOLAR: Who = {
  look: {
    seed: 6.9,
    tilt: 0.0,
    cap: 'turban',
    capCol: ['#ffffff', '#f6f0ea', '#bdb0c8'],
    band: '#b3302c',
    hair: GREY,
    beard: 'long',
    stache: 'bushy',
  },
  bodyW: 0.94,
  robe: true,
  body: (c) => {
    fill(c, '#f6e6c4');
    folds(c, 'rgba(130,92,60,0.5)', [-0.09, 0.09]);
    curved(c, -0.34, 0.17, '#a8402f', 0.9, 0.05);
    line(
      c,
      [
        [-0.5, -0.24],
        [0, -0.16],
        [0.5, -0.24],
      ],
      0.02,
      '#f0b84a',
    );
    cloak(c, '#2f7f5f', '#164536', '#f0c760', 0.2, 0.04);
  },
};
/** all of them, for a sheet or a crowd */
export const ARABS = [KHALID, SHEIKH, NOURA, TETA, ABU_KHALIL, BAKER, EFFENDI, SCHOLAR];
