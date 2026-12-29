/** Small things in people's hands and round their heads. */
import { C2, line, P2, rg, shape, Who } from '../../people/draw';
import { CREAM, mark, NAVY, ORANGE } from './mark.js';

/** the alarm clock from the bedside table, drawn: the page's mark is on its dial. ring: it rings (seconds), else 0 */
export const alarm = (ring = 0, size = 1) => (c: C2) => {
  const sh = ring ? Math.sin(ring * 88) : 0,
    brass = rg(c, -0.1, -0.1, 0, 0.5, [[0, '#ffe59a'], [0.5, '#e0a63a'], [1, '#9a6416']]);
  c.save();
  c.scale(size, size);
  c.translate(0.02 * sh, -0.4); // he holds it by its feet: the hand must not cover the mark
  c.rotate(0.09 * sh);
  for (const e of [-1, 1]) line(c, [[e * 0.15, 0.2], [e * 0.23, 0.33]], 0.06);
  for (const e of [-1, 1]) {
    c.save();
    c.translate(e * 0.17, -0.27);
    c.rotate(e * 0.55 + 0.12 * sh);
    shape(c, () => (c.arc(0, 0, 0.13, Math.PI, 0), c.closePath()), brass, 0.034);
    c.restore();
  }
  line(c, [[0, -0.28], [0.1 * sh, -0.44]], 0.032);
  shape(c, () => c.arc(0.1 * sh, -0.45, 0.04, 0, 7), brass, 0.024);
  shape(c, () => c.arc(0, 0, 0.29, 0, 7), brass, 0.044);
  shape(c, () => c.arc(0, 0, 0.225, 0, 7), NAVY, 0.026);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    line(c, [[Math.sin(a) * 0.2, -Math.cos(a) * 0.2], [Math.sin(a) * 0.172, -Math.cos(a) * 0.172]], i % 3 ? 0.012 : 0.02, CREAM);
  }
  mark(c, 0, 0.09, 0.22);
  line(c, [[0, 0], [0, -0.155]], 0.022, CREAM);
  line(c, [[0, 0], [0.09, -0.052]], 0.028, CREAM);
  shape(c, () => c.arc(0, 0, 0.022, 0, 7), ORANGE, 0);
  c.restore();
  if (ring)
    for (const e of [-1, 1])
      for (const [r, a] of [[0.62, 0.2], [0.78, 0.24]] as const) {
        c.beginPath();
        c.arc(0, -0.52 * size, r * size, e > 0 ? -a - 0.35 : Math.PI + 0.35 - a, e > 0 ? a - 0.35 : Math.PI + 0.35 + a);
        c.lineWidth = 0.035;
        c.strokeStyle = `rgba(255,240,200,${0.55 + 0.4 * sh})`;
        c.lineCap = 'round';
        c.stroke();
      }
};
/** a mug of coffee */
export const mug = (c: C2) => {
  c.save();
  c.translate(-0.2, 0); // he holds it by the handle
  shape(c, () => c.ellipse(0.15, 0.0, 0.085, 0.095, 0, 0, 7), 'rgba(0,0,0,0)', 0.05);
  shape(c, () => c.roundRect(-0.14, -0.16, 0.28, 0.33, 0.04), '#f4ead6', 0.036);
  shape(c, () => c.rect(-0.14, -0.02, 0.28, 0.07), '#c9423a', 0);
  shape(c, () => c.ellipse(0, -0.155, 0.14, 0.036, 0, 0, 7), '#4a2a18', 0.028);
  c.restore();
};
/** now.big 0..1: the bubble at the nose of one who sleeps; now.pop: seconds since it burst; now.zzz: seconds he has been asleep */
export const bubble: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c, { big = 0, pop = -1, zzz = -1, faint = 0 }) => {
    if (pop >= 0 && pop < 0.13)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3,
          r = 0.2 + pop * 2;
        line(c, [[Math.cos(a) * r, -Math.sin(a) * r], [Math.cos(a) * (r + 0.09), -Math.sin(a) * (r + 0.09)]], 0.028, 'rgba(226,244,255,.95)');
      }
    if (pop < 0 && big > 0.02) {
      const r = 0.04 + 0.19 * big,
        x = r * 0.95,
        y = r * 0.1;
      shape(c, () => c.ellipse(x, y, r, r * 0.95, 0.4, 0, 7), rg(c, x - r * 0.3, y - r * 0.35, r * 0.1, r * 1.05, [[0, 'rgba(236,250,255,.16)'], [0.7, 'rgba(170,216,240,.3)'], [1, 'rgba(120,186,226,.72)']]), 0.022, '#35668c');
      c.beginPath();
      c.arc(x, y, r * 0.7, 3.5, 4.4);
      c.lineWidth = 0.035;
      c.strokeStyle = 'rgba(255,255,255,.95)';
      c.lineCap = 'round';
      c.stroke();
    }
    if (zzz >= 0)
      for (let i = 0; i < 3; i++) {
        const u = (zzz / 1.7 + i / 3) % 1,
          s = 0.1 + 0.2 * u,
          x = 0.34 + 0.62 * u + 0.07 * Math.sin(u * 7),
          y = -0.42 - 1.0 * u,
          a = Math.min(1, u * 7) * Math.min(1, (1 - u) * 4) * (1 - faint),
          z: P2[] = [[x - s / 2, y - s / 2], [x + s / 2, y - s / 2], [x - s / 2, y + s / 2], [x + s / 2, y + s / 2]];
        c.globalAlpha = a;
        line(c, z, 0.036 + 0.075 * s + 0.045, '#221826');
        line(c, z, 0.03 + 0.075 * s, '#f6ebda');
        c.globalAlpha = 1;
      }
  },
};
/** a lamp's soft halo in the night air */
export const halo: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c, { bright = 1 }) => {
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = rg(c, 0, 0, 0, 1.2, [[0, `rgba(255,214,130,${0.5 * bright})`], [0.25, `rgba(255,170,70,${0.18 * bright})`], [1, 'rgba(255,130,30,0)']]);
    c.fillRect(-1.7, -1.7, 3.4, 2);
    c.globalCompositeOperation = 'source-over';
  },
};

/** a slate held in both hands, words on it in chalk */
/** words: '' shows its back */
export const slate = (words: string) => (c: C2) => {
  shape(c, () => c.roundRect(-0.62, -0.42, 1.24, 0.84, 0.05), '#b98a55', 0.04);
  if (!words) return void [-0.2, 0.2].forEach((x) => shape(c, () => c.roundRect(x - 0.05, -0.34, 0.1, 0.68, 0.02), '#94693c', 0.022));
  shape(c, () => c.roundRect(-0.54, -0.34, 1.08, 0.68, 0.02), '#23343a', 0.02);
  c.save();
  c.font = '900 0.5px Cairo, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#fff6e2';
  c.fillText(words, 0, 0.03);
  c.restore();
};
