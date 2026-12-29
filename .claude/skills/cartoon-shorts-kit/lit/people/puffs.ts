/** Smoke, steam and ash made of billows: every puff is a lump of many round heads with a lit side, a shaded side and a torn edge.
 *  puff(c, x, y, r, { kind, turn, light, lit, dark, alpha }): x, y, r in the units of the drawing (y down);
 *  light: where it comes from, [x, y] with y down ([-0.5, -0.8]: from above left); lit, dark: [r, g, b] 0..255 */
import type { C2 } from './draw';

type RGB = number[];
export type Puff = { kind?: number; light?: number[]; lit?: RGB; dark?: RGB; alpha?: number };
const SIZE = 224,
  KINDS = 7;
const h1 = (n: number) => {
  const x = Math.sin(n * 91.7 + 1.3) * 43758.5453;
  return x - Math.floor(x);
};
const noise = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)],
    s = (v: number) => v * v * (3 - 2 * v),
    [u, v] = [s(x - i), s(y - j)],
    g = (a: number, b: number) => h1(a * 1.7 + b * 57.3);
  return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
};
const fbm = (x: number, y: number) => 0.5 * noise(x, y) + 0.27 * noise(x * 2.1 + 9, y * 2.1) + 0.15 * noise(x * 4.3, y * 4.3 + 5) + 0.08 * noise(x * 8.7 + 3, y * 8.7);

/** the form of a billow: the way each place faces, how deep it lies between the heads, how dense it is */
type Form = { nx: Float32Array; ny: Float32Array; nz: Float32Array; deep: Float32Array; a: Float32Array };
const forms: Form[] = [];
const form = (kind: number): Form => {
  if (forms[kind]) return forms[kind];
  const heads: number[][] = [[0, 0, 0, 0.6]];
  for (let i = 0; i < 46; i++) {
    const q = kind * 131 + i,
      a = i * 2.39996 + h1(q),
      d = 0.66 * Math.sqrt(h1(q * 3.7)),
      r = 0.13 + 0.2 * h1(q * 5.1) ** 1.4;
    heads.push([d * Math.cos(a), d * Math.sin(a), Math.sqrt(Math.max(0, 0.42 - d * d)) * 0.9 + 0.05 * h1(q * 7), Math.min(r, 0.93 - d)]);
  }
  const n = SIZE * SIZE,
    f: Form = { nx: new Float32Array(n), ny: new Float32Array(n), nz: new Float32Array(n), deep: new Float32Array(n), a: new Float32Array(n) };
  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      const k = j * SIZE + i,
        [x0, y0] = [(2 * (i + 0.5)) / SIZE - 1, (2 * (j + 0.5)) / SIZE - 1],
        w = fbm(x0 * 3.2 + kind * 13, y0 * 3.2) - 0.5,
        x = x0 + 0.2 * w,
        y = y0 + 0.2 * (fbm(x0 * 3.2 + 40, y0 * 3.2 + kind * 7) - 0.5);
      let top = -9,
        next = -9,
        m = heads[0],
        rim = -1;
      for (const h of heads) {
        const e = h[3] * h[3] - (x - h[0]) ** 2 - (y - h[1]) ** 2;
        rim = Math.max(rim, e / (2 * h[3]));
        if (e <= 0) continue;
        const z = h[2] + Math.sqrt(e);
        if (z > top) [next, top, m] = [top, z, h];
        else if (z > next) next = z;
      }
      f.a[k] = Math.min(1, Math.max(0, (rim + 0.012 + 0.05 * w) / 0.055));
      if (top < -8) continue;
      const v = [(x - m[0]) / m[3], (y - m[1]) / m[3]],
        bump = 0.9 * (fbm(x0 * 9 + 5, y0 * 9 + kind) - 0.5),
        whole = 0.55; // each head for itself, and the lump as a whole
      f.nx[k] = v[0] * (1 - whole) + x * whole * 1.25 + bump * 0.5;
      f.ny[k] = v[1] * (1 - whole) + y * whole * 1.25 + bump * 0.5;
      f.nz[k] = Math.sqrt(Math.max(0.02, 1 - f.nx[k] ** 2 - f.ny[k] ** 2));
      f.deep[k] = Math.min(1, Math.max(0, (top - next) / 0.16)); // 0 in the folds between two heads
    }
  return (forms[kind] = f);
};
const drawn = new Map<string, HTMLCanvasElement>();
const step = (v: number, s: number) => Math.round(v / s) * s;
const sprite = (kind: number, light: number[], lit: RGB, dark: RGB) => {
  const [L, D, l] = [lit.map((v) => step(v, 8)), dark.map((v) => step(v, 8)), light.map((v) => step(v, 0.25))],
    key = [kind, ...l, ...L, ...D].join();
  let to = drawn.get(key);
  if (to) return to;
  if (drawn.size > 400) drawn.clear();
  to = document.createElement('canvas');
  to.width = to.height = SIZE;
  const c = to.getContext('2d')!,
    im = c.createImageData(SIZE, SIZE),
    f = form(kind),
    n = Math.hypot(l[0], l[1], 0.55);
  for (let k = 0; k < SIZE * SIZE; k++) {
    if (f.a[k] <= 0) continue;
    const s = (f.nx[k] * l[0] + f.ny[k] * l[1] + f.nz[k] * 0.55) / n,
      q = Math.min(1, Math.max(0, 0.5 + 0.62 * s)),
      u = q * q * (3 - 2 * q) * (0.72 + 0.28 * f.deep[k]);
    for (let e = 0; e < 3; e++) im.data[k * 4 + e] = Math.min(255, D[e] + (L[e] - D[e]) * u);
    im.data[k * 4 + 3] = 255 * f.a[k];
  }
  c.putImageData(im, 0, 0);
  drawn.set(key, to);
  return to;
};
export const puff = (c: C2, x: number, y: number, r: number, o: Puff = {}) => {
  const a = Math.min(1, o.alpha ?? 1);
  if (a <= 0.004 || r <= 0) return;
  const kind = Math.abs(Math.floor(o.kind ?? 0)) % (KINDS * 2),
    s = sprite(kind % KINDS, o.light ?? [-0.5, -0.8], o.lit ?? [255, 255, 255], o.dark ?? [150, 160, 178]);
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  c.drawImage(s, x - r, y - r, 2 * r, 2 * r);
  c.globalAlpha = was;
};
