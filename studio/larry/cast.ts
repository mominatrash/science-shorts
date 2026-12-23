/** The people of "Larry and the flying chair", in the kit's drawing. */
import { button, curved } from '@kit/people/clothes';
import { brush, C2, line, shape, Who } from '@kit/people/draw';

const fill = (c: C2, col: string) => {
  c.fillStyle = col;
  c.fillRect(-1, -2, 2, 4);
};
const collar = (c: C2, col: string) => {
  for (const s of [-1, 1])
    shape(c, () => (c.moveTo(0, -1.02), c.lineTo(s * 0.3, -1.2), c.lineTo(s * 0.24, -0.94)), col, 0.026);
};
const tie = (c: C2, col: string) => {
  shape(c, () => (c.moveTo(-0.05, -1.0), c.lineTo(0.05, -1.0), c.lineTo(0.035, -0.92), c.lineTo(0.085, -0.46), c.lineTo(0, -0.36), c.lineTo(-0.085, -0.46), c.lineTo(-0.035, -0.92)), col, 0.026);
};

/** Larry: a truck driver with a dream. Orange cap, brown bush of a moustache, checked shirt, jeans */
export const LARRY: Who = {
  look: {
    seed: 1.7,
    tilt: 0.05,
    cap: 'dome',
    capCol: ['#ff9d4d', '#ee6f1f', '#a53f0c'],
    hair: { col: '#6b3a20', hi: '#a3633a', dark: '#40200f' },
    stache: 'bushy',
    stubble: true,
  },
  body: (c) => {
    fill(c, '#c9362f');
    for (const x of [-0.33, -0.16, 0.16, 0.33]) line(c, [[x, -1.3], [x * 1.05, 0]], 0.055, 'rgba(90,14,24,0.55)');
    for (let i = 0; i < 5; i++) curved(c, -1.05 + i * 0.17, 0.055, 'rgba(90,14,24,0.55)');
    for (let i = 0; i < 5; i++) curved(c, -0.98 + i * 0.17, 0.014, 'rgba(255,226,170,0.8)');
    collar(c, '#dd4a3d');
    for (const y of [-0.8, -0.6]) button(c, 0, y, 0.03, '#fff3dc');
    curved(c, -0.36, 0.6, '#3f6db3', 1, 0.05);
    curved(c, -0.37, 0.085, '#6b3a20', 1, 0.05);
    shape(c, () => c.rect(-0.07, -0.335, 0.15, 0.11), '#f2c02e', 0.024);
  },
};

/** the airline pilot: a white cap with a gold star, white shirt, black tie, gold bars on the shoulders */
export const PILOT: Who = {
  look: {
    seed: 4.1,
    tilt: -0.05,
    cap: 'police',
    capCol: ['#ffffff', '#eef0f6', '#b9bfd2'],
    hair: { col: '#4a3a3a', hi: '#7a6462', dark: '#2c2122' },
    stache: 'pencil',
  },
  bodyW: 0.94,
  body: (c) => {
    fill(c, '#f7f8fc');
    for (const s of [-1, 1]) {
      shape(c, () => c.rect(s * 0.31 - 0.11, -1.1, 0.22, 0.13), '#1f2740', 0.024);
      for (const d of [-0.05, 0.02]) line(c, [[s * 0.31 + d, -1.08], [s * 0.31 + d, -0.99]], 0.026, '#f2c02e');
    }
    collar(c, '#ffffff');
    tie(c, '#1f2740');
    shape(c, () => (c.moveTo(0.18, -0.72), c.lineTo(0.42, -0.76), c.lineTo(0.36, -0.66), c.lineTo(0.24, -0.64)), '#f2c02e', 0.02);
    curved(c, -0.3, 0.6, '#1f2740', 1, 0.05);
  },
};

/** the man in the control tower: short sleeves, braces, a green tie, pencil behind the ear is his hair's edge */
export const CONTROLLER: Who = {
  look: {
    seed: 5.2,
    tilt: 0.06,
    cap: 'crop',
    hair: { col: '#c98a3c', hi: '#eebb6c', dark: '#8a571c' },
  },
  bodyW: 0.97,
  body: (c) => {
    fill(c, '#a9d4e6');
    for (const s of [-1, 1]) brush(c, [s * 0.24, -1.2], [s * 0.31, -0.6], [s * 0.24, 0], 0.07, '#5b3a86', 0.9);
    collar(c, '#d4ecf5');
    tie(c, '#2f8f5b');
    curved(c, -0.3, 0.6, '#77604e', 1, 0.05);
  },
};

/** the neighbour who laughs first: curlers' bun, a yellow dress with dots */
export const NEIGHBOUR: Who = {
  look: {
    seed: 2.2,
    tilt: -0.06,
    cap: 'bun',
    hair: { col: '#a2452c', hi: '#d97a50', dark: '#64220f' },
    lash: true,
  },
  robe: true,
  body: (c) => {
    fill(c, '#ffcf4a');
    for (let y = -1.05; y < 1.1; y += 0.2)
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.arc(i * 0.19 + (Math.round((y + 1.05) / 0.2) % 2) * 0.095, y, 0.034, 0, 7);
        c.fillStyle = '#fff8e2';
        c.fill();
      }
    collar(c, '#ffffff');
    curved(c, -0.3, 0.1, '#d9472f', 1, 0.05);
  },
};
export const ALL = [LARRY, NEIGHBOUR, PILOT, CONTROLLER];
