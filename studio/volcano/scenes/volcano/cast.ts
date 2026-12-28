/** The people of Heimaey, winter 1973. */
import { button, curved, overalls, skirt } from '../../people/clothes';
import { brush, C2, lg, line, shape, Who } from '../../people/draw';

const stripes = (a: string, b: string, trim: string) => (c: C2) => {
  c.fillStyle = a;
  c.fillRect(-1, -2, 2, 3);
  for (let i = -5; i <= 5; i++) brush(c, [i * 0.095, -1.25], [i * 0.108, -0.5], [i * 0.1, 0.2], 0.036, b, 1);
  for (const s of [-1, 1]) shape(c, () => (c.moveTo(0, -0.96), c.lineTo(s * 0.12, -1.22), c.lineTo(s * 0.33, -1.14), c.lineTo(s * 0.17, -0.88)), trim, 0.024);
  brush(c, [0.02, -0.95], [0.04, -0.5], [0.02, 0.1], 0.018, '#2b1a24', 0.8);
  for (const y of [-0.76, -0.5, -0.24]) button(c, 0.03, y, 0.032, '#fff6e2');
  shape(c, () => c.roundRect(0.12, -0.76, 0.18, 0.18, 0.02), trim, 0.02);
};
/** a coat thrown over what one sleeps in */
const coat = (under: (c: C2) => void, col: string, hi: string, dk: string) => (c: C2) => {
  under(c);
  for (const s of [-1, 1]) {
    shape(
      c,
      () => {
        c.moveTo(s * 1, -1.3);
        c.lineTo(s * 0.2, -1.25);
        c.quadraticCurveTo(s * 0.12, -0.6, s * 0.2, 0.3);
        c.lineTo(s * 1, 0.3);
      },
      lg(c, s * 0.1, 0, s * 0.45, 0, [[0, hi], [0.5, col], [1, dk]]),
      0.032,
    );
    shape(c, () => (c.moveTo(s * 0.2, -1.25), c.lineTo(s * 0.34, -1.0), c.lineTo(s * 0.25, -0.8), c.lineTo(s * 0.15, -0.92)), hi, 0.024);
  }
};
/** the sleeper by the window */
export const SLEEPER: Who = {
  look: { seed: 1.7, tilt: 0.05, cap: 'crop', hair: { col: '#c9803a', hi: '#efb56a', dark: '#83481c' }, stache: 'bushy' },
  bodyW: 0.9,
  body: stripes('#e8eefb', '#5b86cf', '#5b86cf'),
};
/** the neighbour with her coat over the nightdress */
export const MOTHER: Who = {
  look: { seed: 5.4, tilt: -0.05, cap: 'bun', lash: true, hair: { col: '#e0b25a', hi: '#ffe09a', dark: '#9a6f28' } },
  bodyW: 0.8,
  body: coat(
    (c) => {
      c.fillStyle = '#ffe9ee';
      c.fillRect(-1, -2, 2, 3);
      curved(c, -1.16, 0.12, '#f29bb0', 0.9, 0.1);
      for (const y of [-0.82, -0.6, -0.38]) button(c, 0, y, 0.028, '#f29bb0');
    },
    '#b23a48',
    '#d9606a',
    '#6f1f2c',
  ),
  skirt: (c) => {
    skirt('#fff3f5', '#f6d3da', '#c893a2')(c);
    for (const y of [0.88, 0.99]) brush(c, [-0.55, y], [0, y + 0.13], [0.55, y], 0.022, '#f29bb0', 0.9);
  },
};
/** her boy */
export const BOY: Who = {
  look: { seed: 3.3, tilt: 0.06, cap: 'beanie', capCol: ['#ff8a5c', '#e2552c', '#94300f'], hair: { col: '#e0b25a', hi: '#ffe09a', dark: '#9a6f28' } },
  bodyW: 0.78,
  body: stripes('#fff4d8', '#f0b13a', '#e2552c'),
};
/** the old man from across the street, a jersey of Icelandic wool over his nightshirt */
export const GRANDPA: Who = {
  look: { seed: 2.6, tilt: 0.05, cap: 'beanie', capCol: ['#6fa3a0', '#3d7472', '#1f4544'], hair: { col: '#d8d2da', hi: '#ffffff', dark: '#b7afbd' }, beard: 'full' },
  bodyW: 0.98,
  body: (c) => {
    c.fillStyle = '#6b5646';
    c.fillRect(-1, -2, 2, 3);
    // the round yoke of a lopapeysa
    curved(c, -1.2, 0.1, '#f3ead8', 0.9, 0.12);
    curved(c, -1.05, 0.05, '#f3ead8', 0.9, 0.12);
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.085,
        y = -0.8 - 0.5 * x * x;
      shape(c, () => (c.moveTo(x, y - 0.09), c.lineTo(x + 0.036, y), c.lineTo(x, y + 0.09), c.lineTo(x - 0.036, y)), '#f3ead8', 0.0);
    }
    curved(c, -0.66, 0.04, '#f3ead8', 0.9, 0.1);
    curved(c, -0.08, 0.05, '#f3ead8', 0.9, 0.06);
  },
};
/** a fireman: long dark coat with pale bands, helmet with a neck guard */
const firecoat = (c: C2) => {
  c.fillStyle = '#2f3a4e';
  c.fillRect(-1, -2, 2, 3);
  curved(c, -1.2, 0.15, '#1c2433', 0.9, 0.06);
  brush(c, [0.04, -1.1], [0.05, -0.5], [0.04, 0.2], 0.022, '#161c28', 0.8);
  for (const y of [-0.86, -0.62, -0.18]) {
    line(c, [[-0.06, y], [0.14, y]], 0.045, '#c9ced8');
    line(c, [[-0.06, y], [0.14, y]], 0.018, '#7d8794');
  }
  curved(c, -0.46, 0.1, '#ecdc86', 0.9, 0.05);
  curved(c, -0.435, 0.045, '#f8f6ea', 0.9, 0.05);
};
export const FIREMAN: Who = {
  look: { seed: 4.1, tilt: -0.05, cap: 'souwester', capCol: ['#f2574a', '#c42a22', '#74120f'], hair: { col: '#4a3226', hi: '#7a5642', dark: '#2c1c14' }, stache: 'pencil' },
  bodyW: 0.98,
  body: firecoat,
};
export const FIREMAN2: Who = {
  look: { seed: 1.7, tilt: 0.05, cap: 'souwester', capCol: ['#f2574a', '#c42a22', '#74120f'], hair: { col: '#c9803a', hi: '#efb56a', dark: '#83481c' }, beard: 'short' },
  bodyW: 0.9,
  body: firecoat,
};
export const SKIPPER: Who = {
  look: { seed: 2.6, tilt: 0.08, cap: 'souwester', capCol: ['#ffd95e', '#efb01f', '#a96d0c'], hair: { col: '#d8d2da', hi: '#ffffff', dark: '#b7afbd' }, stache: 'bushy', stubble: true },
  bodyW: 0.96,
  body: overalls('#2f5fa8', '#fbf3e4', '#e2a01c', '#ffc53c', 0.96),
};
