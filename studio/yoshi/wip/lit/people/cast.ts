/** Five people of a harbour town. One garment colour and one headwear each, so they read at a glance; copy one and change it for a new person. */
import { button, curved, overalls, skirt, star } from './clothes';
import { brush, C2, lg, line, shape, Who } from './draw';

/** the driver: a mustard cap, copper hair, a striped shirt under braces */
export const DRIVER: Who = {
  look: {
    seed: 1.7,
    tilt: 0.05,
    cap: 'dome',
    capCol: ['#ffcf5c', '#e8a526', '#a5650f'],
    hair: { col: '#8a3c1e', hi: '#c9683a', dark: '#4f1f10' },
  },
  body: (c) => {
    c.fillStyle = '#fbf3e4';
    c.fillRect(-1, -2, 2, 3);
    for (let i = 0; i < 8; i++) curved(c, -1.16 + i * 0.15, 0.06, '#2f8f8b');
    for (const s of [-1, 1]) {
      shape(
        c,
        () => {
          c.moveTo(s * 0.17, -1.2);
          c.lineTo(s * 0.26, -1.2);
          c.quadraticCurveTo(s * 0.3, -0.6, s * 0.25, 0.1);
          c.lineTo(s * 0.17, 0.1);
          c.quadraticCurveTo(s * 0.21, -0.6, s * 0.17, -1.2);
        },
        '#a5502a',
        0.024,
      );
      button(c, s * 0.215, -0.3, 0.032, '#f2c02e');
    }
    shape(
      c,
      () => {
        c.moveTo(-0.3, -1.2);
        c.quadraticCurveTo(0, -0.93, 0.3, -1.2);
        c.lineTo(0.25, -1.02);
        c.quadraticCurveTo(0, -0.8, -0.25, -1.02);
      },
      '#d8412f',
      0.028,
    );
  },
};
/** the fisherman: yellow rain hat, a white bush of a moustache, blue jersey under oilskin overalls */
export const FISHERMAN: Who = {
  look: {
    seed: 2.6,
    tilt: 0.08,
    cap: 'souwester',
    capCol: ['#ffd95e', '#efb01f', '#a96d0c'],
    hair: { col: '#d8d2da', hi: '#ffffff', dark: '#b7afbd' },
    stache: 'bushy',
    stubble: true,
  },
  bodyW: 0.96,
  body: overalls('#2f5fa8', '#fbf3e4', '#e2a01c', '#ffc53c', 0.96),
};
/** the florist: dotted turquoise headscarf, pink dress, an apron with flowers in its pocket */
export const FLORIST: Who = {
  look: {
    seed: 5.4,
    tilt: -0.05,
    cap: 'scarf',
    capCol: ['#5fd0c0', '#2a9c92', '#17605f'],
    lash: true,
    hair: { col: '#4a2a20', hi: '#7a4a34', dark: '#2a1612' },
  },
  bodyW: 0.8,
  body: (c) => {
    c.fillStyle = '#e0587f';
    c.fillRect(-1, -2, 2, 3);
    curved(c, -1.16, 0.15, '#fff3ea', 0.9, 0.1);
    shape(c, () => (c.moveTo(-0.21, -0.8), c.lineTo(0.21, -0.8), c.lineTo(0.27, 0.2), c.lineTo(-0.27, 0.2)), '#fdf1dc', 0.028);
    for (const s of [-1, 1])
      line(
        c,
        [
          [s * 0.19, -0.8],
          [s * 0.25, -1.16],
        ],
        0.045,
        '#fdf1dc',
      );
  },
  skirt: (c) => {
    skirt('#ee7596', '#cf4a72', '#8c2a52')(c);
    shape(
      c,
      () => {
        c.moveTo(-0.27, -0.2);
        c.quadraticCurveTo(-0.33, 0.4, -0.37, 0.84);
        c.quadraticCurveTo(0, 0.96, 0.37, 0.84);
        c.quadraticCurveTo(0.33, 0.4, 0.27, -0.2);
      },
      lg(c, -0.4, 0, 0.4, 0, [
        [0, '#fff8ea'],
        [0.55, '#fbecd2'],
        [1, '#d9bfae'],
      ]),
      0.034,
    );
    for (const [x, col] of [
      [-0.1, '#f2b92e'],
      [0.01, '#ffffff'],
      [0.12, '#e8513f'],
    ] as [number, string][]) {
      line(
        c,
        [
          [x, 0.3],
          [x * 1.15, 0.13],
        ],
        0.02,
        '#3f7a3a',
      );
      for (let i = 0; i < 5; i++)
        shape(c, () => c.arc(x * 1.15 + Math.cos(i * 1.257) * 0.034, 0.1 + Math.sin(i * 1.257) * 0.034, 0.027, 0, 7), col, 0.012);
      shape(c, () => c.arc(x * 1.15, 0.1, 0.02, 0, 7), '#8a5a1c', 0);
    }
    shape(
      c,
      () => (c.moveTo(-0.19, 0.22), c.lineTo(0.2, 0.22), c.lineTo(0.19, 0.46), c.quadraticCurveTo(0, 0.53, -0.18, 0.46)),
      '#f3dcb6',
      0.024,
    );
  },
};
/** the policeman: navy tunic with gold buttons and a silver star, a blue cap with a gold star */
export const POLICEMAN: Who = {
  look: {
    seed: 4.1,
    tilt: -0.08,
    cap: 'police',
    capCol: ['#3f6be0', '#2347b4', '#142a78'],
    hair: { col: '#5a3a28', hi: '#8c6246', dark: '#3a241a' },
    stache: 'pencil',
  },
  bodyW: 0.94,
  body: (c) => {
    c.fillStyle = '#27408f';
    c.fillRect(-1, -2, 2, 3);
    brush(c, [0.02, -1.1], [0.04, -0.6], [0.02, 0], 0.022, '#152457', 0.7);
    for (const y of [-0.86, -0.67, -0.27, -0.1]) button(c, 0.1, y, 0.036, '#f2c02e');
    curved(c, -0.52, 0.11, '#1a1720', 0.9, 0.05);
    shape(c, () => c.rect(-0.075, -0.485, 0.17, 0.145), '#f2c02e', 0.026);
    c.fillStyle = '#1a1720';
    c.fillRect(-0.035, -0.45, 0.09, 0.075);
    star(c, -0.22, -0.72, 0.095, '#e9edf4');
  },
};
/** the merchant: a plum top hat, a curled moustache, a golden waistcoat */
export const MERCHANT: Who = {
  look: {
    seed: 3.3,
    tilt: 0.04,
    cap: 'top',
    capCol: ['#a184c4', '#5f3f86', '#331f50'],
    band: '#e8a526',
    hair: { col: '#8f8896', hi: '#cfc8d6', dark: '#575060' },
    stache: 'curl',
  },
  bodyW: 0.96,
  body: (c) => {
    c.fillStyle = '#6a4596';
    c.fillRect(-1, -2, 2, 3);
    shape(
      c,
      () => (
        c.moveTo(-0.27, -1.2),
        c.lineTo(0.27, -1.2),
        c.quadraticCurveTo(0.27, -0.4, 0.06, 0.1),
        c.lineTo(-0.06, 0.1),
        c.quadraticCurveTo(-0.27, -0.4, -0.27, -1.2)
      ),
      '#efb235',
      0.03,
    );
    shape(c, () => (c.moveTo(-0.16, -1.2), c.lineTo(0.16, -1.2), c.lineTo(0, -0.74)), '#fff', 0.026);
    for (const s of [-1, 1])
      shape(
        c,
        () => (
          c.moveTo(s * 0.24, -1.2),
          c.lineTo(s * 0.42, -1.02),
          c.lineTo(s * 0.34, -0.84),
          c.lineTo(s * 0.4, -0.76),
          c.lineTo(s * 0.14, -0.36)
        ),
        '#8259b0',
        0.028,
      );
    shape(
      c,
      () => (c.moveTo(0, -1.0), c.lineTo(0.13, -1.06), c.lineTo(0.13, -0.93), c.lineTo(-0.13, -1.06), c.lineTo(-0.13, -0.93)),
      '#d8322e',
      0.024,
    );
    for (const y of [-0.6, -0.42, -0.24]) button(c, 0, y, 0.032, '#fff3dc');
    brush(c, [0.0, -0.42], [0.12, -0.28], [0.22, -0.48], 0.022, '#fff0a8', 0.7);
  },
};
