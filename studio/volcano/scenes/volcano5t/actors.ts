/** Thorbjörn, who has the idea; the water from his bucket, steam, the plume behind, small drawn accents. */
import type { C2, Pose, Who } from '../../people/draw';
import type { Actor } from '../../people/effects';
import { puff } from '../../people/puffs';
import { THOR } from '../volcano/cast';
import { crumbs } from '../volcano/effects';
import { cover, onto, plume, steam } from '../volcano/water';

const h1 = (n: number) => {
  const x = Math.sin(n * 91.7 + 1.3) * 43758.5453;
  return x - Math.floor(x);
};
/**
 * A bucketful of water, thrown: one glossy sheet that flies as a whole, swells, tears at its ends, drops round it, and a crown where it
 * lands. now.gush = { from, to, high, wide, on, off }: metres and seconds, now.t: seconds
 */
const gush: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, now: any) => {
    const j = now.gush,
      t = now.t;
    if (!j || !now.eye) return;
    const put = onto(now),
      G = 9.81,
      top = Math.max(j.from[1], j.to[1]) + j.high,
      vy = Math.sqrt(2 * G * (top - j.from[1])),
      T = vy / G + Math.sqrt((2 * (top - j.to[1])) / G),
      v = [(j.to[0] - j.from[0]) / T, vy, (j.to[2] - j.from[2]) / T],
      at = (s: number, dy = 0) => put([j.from[0] + v[0] * s, j.from[1] + v[1] * s - (G / 2) * s * s + dy, j.from[2] + v[2] * s]),
      soft = (a: number, b: number, x: number) => {
        const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return u * u * (3 - 2 * u);
      },
      first = Math.max(0, t - j.off),
      last = Math.min(T, t - j.on),
      drop = (x: number, y: number, r: number, a = 1) => {
        c.globalAlpha = a;
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fillStyle = '#2f6f9c';
        c.fill();
        c.beginPath();
        c.arc(x, y, r * 0.76, 0, 7);
        c.fillStyle = '#a9dcf2';
        c.fill();
        c.beginPath();
        c.arc(x - r * 0.24, y - r * 0.26, r * 0.3, 0, 7);
        c.fillStyle = '#ffffff';
        c.fill();
        c.globalAlpha = 1;
      };
    c.save();
    c.lineCap = c.lineJoin = 'round';
    if (last > first + (first > 0 ? 0.12 : 0.01)) {
      const N = 60,
        P: number[][] = [];
      // the same piece of water keeps its form while it flies
      const lobe = (s: number, k: number) => {
        const z = (s - t) * 15 + k,
          i = Math.floor(z),
          f = z - i,
          g = f * f * (3 - 2 * f);
        return h1(i * 1.9 + k) * (1 - g) + h1(i * 1.9 + 1.9 + k) * g;
      };
      for (let i = 0; i <= N; i++) {
        const s = first + ((last - first) * i) / N,
          a = at(s),
          b = at(Math.min(T, s + 0.01)),
          o = at(Math.max(0, s - 0.01));
        if (!a || !b || !o) continue;
        const l = Math.hypot(b[0] - o[0], b[1] - o[1]) || 1,
          ends = (first > 0 ? soft(0, 0.13, s - first) : 0.55 + 0.45 * soft(0, 0.1, s)) * (last < T ? Math.sqrt(soft(0, 0.12, last - s)) : 0.22 + 0.78 * soft(0, 0.09, last - s)),
          e = a[2] * j.wide * (0.75 + 0.75 * (s / T)) * ends * (first > 0 ? soft(0.08, 0.36, last - first) : 1); // the last of it goes to drops
        P.push([a[0], a[1], -(b[1] - o[1]) / l, (b[0] - o[0]) / l, e * (0.7 + 0.7 * lobe(s, 3)), e * (0.7 + 0.7 * lobe(s, 57)), e]);
      }
      const sheet = (up: number, down: number) => {
        c.beginPath();
        const L = P.map((q) => [q[0] - q[2] * q[4] * up, q[1] - q[3] * q[4] * up]),
          R = P.map((q) => [q[0] + q[2] * q[5] * down, q[1] + q[3] * q[5] * down]).reverse(),
          A = [...L, ...R];
        c.moveTo((A[0][0] + A[1][0]) / 2, (A[0][1] + A[1][1]) / 2);
        for (let i = 1; i <= A.length; i++) {
          const [p, q] = [A[i % A.length], A[(i + 1) % A.length]];
          c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
        }
        c.closePath();
      };
      if (P.length > 6) {
        sheet(1, 1);
        c.lineWidth = 0.013;
        c.strokeStyle = '#2f6f9c';
        c.stroke();
        c.fillStyle = '#6db4da';
        c.fill();
        sheet(0.86, 0.42);
        c.fillStyle = '#a9dcf2';
        c.fill();
        sheet(0.7, -0.12);
        c.fillStyle = '#e4f7fd';
        c.fill();
        // light that runs along in it
        for (let i = 0; i < 7; i++) {
          const mid = ((t * 1.6 + h1(i * 5.1)) % 1) * P.length,
            half = P.length * (0.08 + 0.1 * h1(i * 2.7)),
            side = -0.5 + 1.15 * h1(i * 8.3);
          c.beginPath();
          let on = false;
          for (let k = Math.max(1, Math.floor(mid - half)); k < Math.min(P.length - 1, mid + half); k++) {
            const q = P[k],
              x = q[0] + q[2] * q[6] * side,
              y = q[1] + q[3] * q[6] * side;
            on ? c.lineTo(x, y) : c.moveTo(x, y);
            on = true;
          }
          c.lineWidth = 0.007 + 0.006 * h1(i * 3.9);
          c.strokeStyle = side < 0.2 ? 'rgba(255,255,255,0.95)' : 'rgba(63,134,181,0.75)';
          c.stroke();
        }
      }
    }
    // drops that have come loose; the last of the throw is drops alone
    for (let i = 0; i < 44; i++) {
      const born = i < 26 ? j.on + (j.off - j.on) * h1(i * 7.3) : j.off - 0.16 * h1(i * 7.3),
        s = t - born;
      if (s < 0.03 || s > T * 0.98 || (i >= 26 && t < j.off)) continue;
      const a = at(s, (h1(i * 3.3) - 0.42) * (i < 26 ? 0.42 : 0.2) * (s / T) ** 0.7 + (h1(i * 9.7) - 0.5) * 0.05);
      if (a) drop(a[0] + (h1(i * 4.1) - 0.5) * 0.12, a[1], a[2] * (0.007 + (i < 26 ? 0.016 : 0.026) * h1(i * 5.9) ** 2));
    }
    // the crown where it lands
    const s0 = t - j.on - T;
    for (let i = 0; i < 44; i++) {
      const born = (j.off - j.on) * 0.85 * h1(i * 2.3),
        s = s0 - born,
        life = 0.22 + 0.26 * h1(i * 6.7);
      if (s < 0 || s > life) continue;
      const a = 6.283 * h1(i * 3.7),
        out = 0.5 + 1.3 * h1(i * 8.9),
        p = put([j.to[0] + Math.cos(a) * out * s, j.to[1] + (1.1 + 2.2 * h1(i * 4.3)) * s - (G / 2) * s * s, j.to[2] + Math.sin(a) * out * s]);
      if (p) drop(p[0], p[1], p[2] * (0.008 + 0.02 * h1(i * 5.3) ** 2) * (1 - 0.6 * (s / life)));
    }
    c.restore();
  },
};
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
        d = (0.3 + (0.5 + 0.6 * h) * (1 - (1 - u) ** 3)) * e;
      puff(c, d, -0.03 - 0.2 * h * u, 0.05 + (0.2 + 0.14 * h) * u ** 0.55, { kind: i, alpha: 0.34 * (1 - u) ** 1.2 * Math.min(1, u * 9), lit: [196, 158, 138], dark: [112, 80, 82] });
    }
  },
};
const pose: Pose = { hip: [0, 1.28], lean: 0.02, handR: [-0.46, 1.14], handL: [0.46, 1.14], bendR: 1, bendL: -1, footR: [-0.2, 0], footL: [0.2, 0], kneeR: -0.4, kneeL: -0.6, head: { tilt: 0 } },
  face = { eyes: 'open', mouth: 'line', browUp: 0.8 } as const,
  on = { pose, face };
const HIM = [61.9, 0, 1.9] as [number, number, number];
export const CAST: Actor[] = [
  { w: THOR, p: HIM, s: 1.03, ...on },
  { w: gush, p: [62.5, 0, 3], s: 3, flat: true, ...on },
  { w: steam, p: [63, 0, 3], s: 5, flat: true, ...on },
  { w: plume, p: [60, 0, -60], s: cover(190, 62, 0.9), flat: true, ...on },
  { w: crumbs, p: [66, 0, -1], s: 4, glow: 1.4, ...on },
  { w: glint, p: HIM, s: 0.8, glow: 1, ...on },
  { w: glint, p: HIM, s: 0.8, glow: 1, ...on },
  { w: dust, p: HIM, s: 1, ...on },
];
