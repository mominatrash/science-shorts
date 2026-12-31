/** The people of Heimaey, winter 1973. */
import { button, curved, overalls, skirt } from '../../people/clothes';
import { brush, C2, lg, line, P2, shape, Who } from '../../people/draw';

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
export const coat = (under: (c: C2) => void, col: string, hi: string, dk: string) => (c: C2) => {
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
type Wind = [number, number, number];
/** his quilt over the shoulders like a cape; w = pose.wind: how far it blows aside, how high it flies, the phase of its waves */
const quilt = (c: C2, [aside, up, ph]: Wind) => {
  const n = 7,
    m = 5,
    at = (i: number, j: number): P2 => {
      const u = i / n - 0.5,
        v = j / m,
        wave = Math.sin(ph * 6.28 + v * 4.2 + u * 3) * 0.13 * v;
      return [u * (0.86 + 0.86 * v) + aside * v ** 1.3 + wave, -1.02 + v * (1.5 - 1.15 * up) - up * 0.34 * v * v + 0.09 * Math.sin(ph * 6.28 + u * 9 + 1) * v];
    },
    cols = ['#b8432f', '#e9dfc8', '#2f5f86', '#d9a441', '#6f8f74', '#e9dfc8'],
    rim = () => {
      for (let i = 0; i <= n; i++) i ? c.lineTo(...at(i, 0)) : c.moveTo(...at(0, 0));
      for (let j = 1; j <= m; j++) c.lineTo(...at(n, j));
      for (let i = n - 1; i >= 0; i--) c.lineTo(...at(i, m));
      for (let j = m - 1; j > 0; j--) c.lineTo(...at(0, j));
    };
  shape(c, rim, '#b8432f', 0.1);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
        mid: P2 = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2],
        far = (a: P2, b: P2): P2 => [mid[0] + ((a[0] + b[0]) / 2 - mid[0]) * 0.56, mid[1] + ((a[1] + b[1]) / 2 - mid[1]) * 0.56];
      shape(c, () => q.forEach((p, k) => (k ? c.lineTo(...p) : c.moveTo(...p))), cols[(i * 2 + j * 3) % 6], 0.014, 'rgba(43,26,36,.55)');
      shape(c, () => [0, 1, 2, 3].forEach((k) => (k ? c.lineTo(...far(q[k], q[(k + 1) % 4])) : c.moveTo(...far(q[0], q[1])))), cols[(i + j * 2 + 3) % 6], 0);
    }
};
/** the ends of a scarf, both blown the same way */
const scarf = (hi: string, col: string, dk: string) => (c: C2, [aside, up, ph]: Wind) => {
  for (const e of [0.09, -0.09]) {
    const L: P2[] = [],
      R: P2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        x = e + aside * t + 0.07 * Math.sin(ph * 6.28 + t * 6 + e * 9) * t,
        y = -0.98 + t * (0.72 - 0.9 * up) + 0.06 * Math.cos(ph * 6.28 + t * 5) * t,
        a = Math.atan2(0.72 - 0.9 * up, aside || 0.001);
      L.push([x - Math.sin(a) * 0.085, y + Math.cos(a) * 0.085]);
      R.push([x + Math.sin(a) * 0.085, y - Math.cos(a) * 0.085]);
    }
    shape(c, () => [...L, ...R.reverse()].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))), e > 0 ? dk : col, 0.03);
    R.reverse();
    for (const i of [8, 10]) line(c, [L[i], R[i]], 0.045, hi);
  }
  shape(c, () => c.roundRect(-0.36, -1.14, 0.72, 0.2, 0.09), col, 0.03);
  for (const x of [-0.2, 0, 0.2]) brush(c, [x, -1.12], [x + 0.05, -1.05], [x + 0.03, -0.96], 0.016, dk, 0.4);
};
/** the sleeper by the window: who the film follows */
export const SLEEPER: Who = {
  firm: true,
  look: { seed: 1.7, tilt: 0.05, cap: 'crop', ruffled: true, hair: { col: '#c9803a', hi: '#efb56a', dark: '#83481c' }, stache: 'bushy' },
  bodyW: 0.9,
  body: stripes('#e8eefb', '#5b86cf', '#5b86cf'),
};
/** the same man as he ran out: his quilt round his shoulders */
export const RUNNER: Who = { ...SLEEPER, behind: quilt };
/** the two who were out for a walk that night when the ground opened before them */
export const WALKER: Who = {
  firm: true,
  look: { seed: 4.4, tilt: -0.04, cap: 'dome', capCol: ['#c79a5e', '#8f6433', '#573a1b'], hair: { col: '#5a3a26', hi: '#8a6040', dark: '#33200f' }, stache: 'curl' },
  bodyW: 0.82,
  bodyH: 1.2,
  body: coat((c) => ((c.fillStyle = '#f3ead8'), c.fillRect(-1, -2, 2, 3)), '#d2962c', '#f0bd55', '#8a5a14'),
  wear: scarf('#fff3dc', '#c9423a', '#8c2a28'),
};
export const FRIEND: Who = {
  firm: true,
  look: { seed: 2.2, tilt: 0.05, cap: 'beanie', capCol: ['#7fc4c0', '#2f8f8c', '#175452'], hair: { col: '#d9702c', hi: '#ffa45e', dark: '#8f3f10' }, beard: 'full' },
  bodyW: 1.0,
  bodyH: 1.04,
  body: (c) => {
    c.fillStyle = '#3f6fae';
    c.fillRect(-1, -2, 2, 3);
    for (const y of [-1.02, -0.8, -0.58, -0.36, -0.14]) curved(c, y, 0.018, '#274a7c', 0.9, 0.05); // a quilted parka
    brush(c, [0.03, -1.2], [0.05, -0.5], [0.03, 0.2], 0.05, '#dfe5ee', 1);
    brush(c, [0.03, -1.2], [0.05, -0.5], [0.03, 0.2], 0.014, '#2b1a24', 1);
    for (const s of [-1, 1]) shape(c, () => c.roundRect(s * 0.27 - 0.1, -0.46, 0.2, 0.2, 0.03), '#5a8bcb', 0.022);
  },
};
/** the neighbour with her coat over the nightdress */
export const MOTHER: Who = {
  firm: true,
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
};
/** her boy */
export const BOY: Who = {
  firm: true,
  look: { seed: 3.3, tilt: 0.06, cap: 'beanie', capCol: ['#ff8a5c', '#e2552c', '#94300f'], hair: { col: '#e0b25a', hi: '#ffe09a', dark: '#9a6f28' } },
  bodyW: 0.78,
  body: stripes('#fff4d8', '#f0b13a', '#e2552c'),
};
/** the old man from across the street, a jersey of Icelandic wool over his nightshirt */
export const GRANDPA: Who = {
  firm: true,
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
  firm: true,
  look: { seed: 4.1, tilt: -0.05, cap: 'souwester', capCol: ['#f2574a', '#c42a22', '#74120f'], hair: { col: '#4a3226', hi: '#7a5642', dark: '#2c1c14' }, stache: 'pencil' },
  bodyW: 0.98,
  body: firecoat,
};
export const FIREMAN2: Who = {
  firm: true,
  look: { seed: 1.7, tilt: 0.05, cap: 'souwester', capCol: ['#f2574a', '#c42a22', '#74120f'], hair: { col: '#c9803a', hi: '#efb56a', dark: '#83481c' }, beard: 'short' },
  bodyW: 0.9,
  body: firecoat,
};
export const SKIPPER: Who = {
  firm: true,
  look: { seed: 2.6, tilt: 0.08, cap: 'souwester', capCol: ['#ffd95e', '#efb01f', '#a96d0c'], hair: { col: '#d8d2da', hi: '#ffffff', dark: '#b7afbd' }, stache: 'bushy', stubble: true },
  bodyW: 0.96,
  body: overalls('#2f5fa8', '#fbf3e4', '#e2a01c', '#ffc53c', 0.96),
};
/** two fishermen of the other boats */
export const NILS: Who = {
  firm: true,
  look: { seed: 5.1, tilt: 0.05, cap: 'beanie', capCol: ['#f0785c', '#c23f34', '#6f1a1c'], hair: { col: '#3d2a22', hi: '#6b4a3a', dark: '#241712' }, beard: 'full' },
  bodyW: 1.04,
  body: overalls('#e6b23c', '#4f7f8c', '#a8791a', '#ffd25e', 0.96),
};
export const EMMA: Who = {
  firm: true,
  look: { seed: 3.7, tilt: -0.05, cap: 'bun', lash: true, hair: { col: '#8a3f24', hi: '#c56a3c', dark: '#54220f' } },
  bodyW: 0.82,
  body: coat((c) => ((c.fillStyle = '#eaf2f4'), c.fillRect(-1, -2, 2, 3)), '#3f8c84', '#66b5aa', '#1f5650'),
};

/** Thorbjörn Sigurgeirsson, who had the idea: a physicist in a parka, his tie still on */
export const THOR: Who = {
  firm: true,
  look: { seed: 4.7, tilt: 0.03, cap: 'crop', hair: { col: '#6b4a34', hi: '#a07650', dark: '#3b2719' }, glasses: '#e8c36a' },
  bodyW: 0.86,
  bodyH: 1.18,
  body: coat(
    (c) => {
      c.fillStyle = '#f7f3ea';
      c.fillRect(-1, -2, 2, 3);
      shape(c, () => (c.moveTo(-0.05, -1.06), c.lineTo(0.07, -1.06), c.lineTo(0.11, -0.45), c.lineTo(0.02, -0.3), c.lineTo(-0.07, -0.45)), '#c9423a', 0.024);
      for (const y of [-0.9, -0.74, -0.58]) line(c, [[-0.05, y + 0.05], [0.09, y - 0.03]], 0.026, '#f6ebda');
    },
    '#2f6f62',
    '#4f9a88',
    '#17443b',
  ),
};
