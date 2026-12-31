/** Thorbjörn, who has the idea; the water from his bucket, steam, the plume behind, small drawn accents. */
import type { C2, Pose, Who } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { puff } from '../../people/puffs';
import { THOR } from '../volcano/cast';
import { crumbs } from '../volcano/effects';
import { cover, jets, plume, steam } from '../volcano/water';

/** a four-pointed glint: now.glint = 0..1, how far it has bloomed; it turns a little and is gone */
const glint: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, { glint: q = 0, wide = 1 }: any) => {
    if (q <= 0 || q >= 1) return;
    const k = Math.sin(Math.PI * Math.min(1, q * 1.15) ** 0.6) * wide;
    if (k <= 0) return;
    c.save();
    c.translate(0, -2);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 0.62 * k);
    g.addColorStop(0, 'rgba(255,250,226,0.75)');
    g.addColorStop(0.35, 'rgba(255,240,190,0.22)');
    g.addColorStop(1, 'rgba(255,236,180,0)');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.rotate(0.5 * (q - 0.4));
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        r = (i % 2 ? 0.075 : i % 4 ? 0.42 : 0.58) * k;
      c[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, -Math.cos(a) * r);
    }
    c.closePath();
    c.fillStyle = '#ffffff';
    c.fill();
    c.restore();
  },
};
/** dust that a foot stamps up: now.dust = seconds since then */
const dust: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, { dust: s = -1 }: any) => {
    if (s < 0 || s > 0.9) return;
    const u = s / 0.9;
    for (let i = 0; i < 11; i++) {
      const e = i % 2 ? 1 : -1,
        h = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1,
        d = (0.12 + (0.55 + 0.5 * h) * (1 - (1 - u) ** 3)) * e;
      puff(c, d, -0.05 - 0.16 * h * u, 0.1 + (0.16 + 0.1 * h) * u ** 0.6, { kind: i, alpha: 0.5 * (1 - u) ** 1.4, lit: [214, 190, 178], dark: [128, 98, 104] });
    }
  },
};
const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
const HIM = [61.9, 0, 1.9] as [number, number, number];
export const CAST: Actor[] = [
  { w: THOR, p: HIM, s: 1.03, ...on },
  { w: jets, p: [62.5, 0, 3], s: 3, flat: true, ...on },
  { w: steam, p: [63, 0, 3], s: 5, flat: true, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 62, 0.9), flat: true, ...on },
  { w: crumbs, p: [66, 0, -1], s: 4, glow: 1.4, ...on },
  { w: glint, p: HIM, s: 0.8, glow: 1, ...on },
  { w: glint, p: HIM, s: 0.8, glow: 1, ...on },
  { w: dust, p: HIM, s: 1, ...on },
];
