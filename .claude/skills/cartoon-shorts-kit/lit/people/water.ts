/**
 * Water, steam and smoke: `jets` from hoses, pipes and buckets with the splash where they hit, `steam`, the `plume` of a volcano or
 * a chimney far behind. Each is a `Who` with `thing`, drawn on a pane before the camera, but worked out in the room: a jet flies
 * its parabola through three dimensions. `fists` closes hands round a thing on the same kind of pane.
 *
 *   actors.ts   { w: steam, p: [0, 0, 0], s: cover(9, 40) }            // so large that its pane fills the picture at 9 m, lens 40 degrees
 *   acting.ts   return { ...n, ...pane(C, 9, a.s!), t, list: [{ at: [4, 0, 7], size: 1.4, from: 0.5, to: 3 }] };   // C: the camera at t
 */
import { C2, LIMB, Who } from './draw';
import type { V3 } from './moves';
import { puff } from './puffs';

const h1 = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};
const cl = (x: number) => Math.min(1, Math.max(0, x));
const soft = (a: number, b: number, x: number) => {
  const q = cl((x - a) / (b - a));
  return q * q * (3 - 2 * q);
};
type Cam = { eye: number[]; look: number[]; fov: number };
/** a pane that fills the picture, `far` metres (over the ground) before the camera; `size`: the s its actor has in CAST */
export const pane = (cam: Cam, far: number, size: number) => {
  const d = [0, 1, 2].map((i) => cam.look[i] - cam.eye[i]),
    l = Math.hypot(d[0], d[2]) || 1,
    view = [d[0] / l, d[2] / l],
    unit = 0.5 * size;
  return { at: [cam.eye[0] + view[0] * far, cam.eye[1] + (d[1] / l) * far - 1.95 * unit, cam.eye[2] + view[1] * far] as V3, front: [-view[0], -view[1]], view, unit, eye: cam.eye };
};
/** how far before the camera a point of the room lies, measured as pane() measures it. A pane cuts through whatever is as far
 *  as itself: put it clear before or clear behind a person, a bucket, a machine */
export const deep = (cam: Cam, p: number[]) => {
  const v = [cam.look[0] - cam.eye[0], cam.look[2] - cam.eye[2]];
  return ((p[0] - cam.eye[0]) * v[0] + (p[2] - cam.eye[2]) * v[1]) / (Math.hypot(v[0], v[1]) || 1);
};
/** how large the actor must be so that the pane covers the picture at that distance and lens */
export const cover = (far: number, fov: number, tilt = 0) => (far * (Math.tan((fov / 2 + 4) * (Math.PI / 180)) + tilt)) / (2.05 * 0.5);

/** a point of the room -> [x, y (down), units per metre there] on the pane; null behind the camera */
export const onto = ({ eye, at, view, unit }: any) => {
  const deep = (p: number[]) => (p[0] - eye[0]) * view[0] + (p[2] - eye[2]) * view[1],
    D = deep(at);
  return (p: number[]): [number, number, number] | null => {
    const z = deep(p);
    if (z < 0.25 || D <= 0) return null; // it, or the pane itself, lies behind the camera
    const k = D / z,
      q = [0, 1, 2].map((i) => eye[i] + (p[i] - eye[i]) * k - at[i]);
    return [(-q[0] * view[1] + q[2] * view[0]) / unit, -q[1] / unit, k / unit];
  };
};
/** from: the nozzle; v: metres per second; long: how many seconds a drop flies until it hits; on, off: seconds it runs */
export type Jet = { from: V3; to: V3; high: number; wide?: number; on?: number; off?: number; /** how far the mist flies where it hits: below 1 when somebody stands beside it, so that it never crosses a face */ mist?: number };
const G = 9.81;
/** the speed that carries water from a to b with its top `high` metres over the higher of both ends */
const throwIt = ({ from, to, high }: Jet) => {
  const top = Math.max(from[1], to[1]) + high,
    vy = Math.sqrt(2 * G * (top - from[1])),
    T = vy / G + Math.sqrt((2 * (top - to[1])) / G);
  return { v: [(to[0] - from[0]) / T, vy, (to[2] - from[2]) / T], T };
};
export const flight = (j: Jet) => throwIt(j).T;
/** now.jets: Jet[]; now.t: seconds */
export const jets: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, now: any) => {
    const { list = [], t = 0 } = now;
    if (!now.eye) return;
    const put = onto(now);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    list.forEach((j: Jet, n: number) => {
      const { v, T } = throwIt(j),
        on = j.on ?? -99,
        off = j.off ?? 99,
        w = j.wide ?? 0.05,
        at = (s: number, spread = 0, q = 0): number[] => {
          // water breaks up on its way: what flies outside is slowed by the air
          const a = 6.283 * h1(q * 3.1),
            r = spread * (0.1 * w * 8 + 0.075 * s * Math.hypot(v[0], v[2]) * 0.55) * Math.sqrt(h1(q * 7.7));
          return [j.from[0] + v[0] * s + r * Math.cos(a), j.from[1] + v[1] * s - (G / 2) * s * s + r * Math.sin(a) * 0.8 - 0.25 * spread * s * s * h1(q), j.from[2] + v[2] * s + r * Math.sin(a + 1)];
        };
      const first = Math.max(0, t - off),
        last = Math.min(T, t - on);
      // it bursts where it hits: a mist, a crown of short threads, fine drops; it grows from the first drop that lands
      const burst = () => {
        const lands = (age: number) => t - age > on + T && t - age < off + T;
        if (t < on + T || t > off + T + 1) return;
        for (let i = 0; i < 16; i++) {
          const q = i + n * 71 + 900,
            life = 0.55 + 0.4 * h1(q),
            u = (((t / life + h1(q * 1.7)) % 1) + 1) % 1,
            a = 6.283 * h1(q * 3.3),
            far = (w / 0.06) ** 0.5 * (j.mist ?? 1),
            d = (0.15 + 1.0 * u) * far,
            x = put([j.to[0] + Math.cos(a) * d * 0.7, j.to[1] + d * (0.25 + 0.5 * h1(q * 5)), j.to[2] + Math.sin(a) * d * 0.7]);
          if (x && lands(u * life)) puff(c, x[0], x[1], x[2] * (0.16 + 0.42 * u) * far, { kind: q, alpha: 0.42 * (1 - u) * soft(0, 0.15, u), dark: [186, 208, 226] });
        }
        for (let i = 0; i < 260; i++) {
          const q = i + n * 311 + 5000,
            life = 0.3 + 0.36 * h1(q),
            s = (((t / life + h1(q * 1.7)) % 1) + 1) % 1 * life,
            a = 6.283 * h1(q * 3.3),
            sp = 0.8 + 4.4 * h1(q * 6.1),
            fly = (z: number) => put([j.to[0] + (v[0] * -0.22 + Math.cos(a) * sp) * z, j.to[1] + (1.4 + 3.4 * h1(q * 4.7)) * z - (G / 2) * z * z, j.to[2] + (v[2] * -0.22 + Math.sin(a) * sp) * z]),
            [x, y] = [fly(s), fly(Math.max(0, s - 0.022))];
          if (!x || !y || !lands(s)) continue;
          c.beginPath();
          c.moveTo(y[0], y[1]);
          c.lineTo(x[0], x[1]);
          c.lineWidth = Math.max(0.0016, x[2] * (0.008 + 0.026 * h1(q * 8.3) ** 3) * (w / 0.06) ** 0.6);
          c.strokeStyle = h1(q * 2.2) > 0.3 ? `rgba(255,255,255,${0.95 * (1 - s / life)})` : `rgba(140,190,222,${0.85 * (1 - s / life)})`;
          c.stroke();
        }
      };
      if (last <= first) return burst();
      // the body of the jet: a rope of water that widens, its edges torn into lobes that travel with it
      const N = 110,
        L: number[][] = [],
        R: number[][] = [],
        M: number[][] = [];
      const lobe = (s: number, k: number) => {
        // the same piece of water keeps its form while it flies
        const z = (s - t) * 23 + n * 7 + k,
          i = Math.floor(z),
          f = z - i,
          g = f * f * (3 - 2 * f);
        return h1(i * 1.9 + k) * (1 - g) + h1(i * 1.9 + 1.9 + k) * g;
      };
      for (let i = 0; i <= N; i++) {
        const s = first + ((last - first) * i) / N,
          a = put(at(s)),
          b = put(at(Math.min(T, s + 0.02)));
        if (!a || !b) continue;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          nx = -(b[1] - a[1]) / l,
          ny = (b[0] - a[0]) / l,
          u = s / T,
          // where the water ends in the air (it has just come out, or the pump has stopped) it is torn into a point, not cut off
          torn = (first > 0 ? soft(0, 0.09 + 0.05 * lobe(t, 11), s - first) : 1) * (last < T - 1e-6 ? soft(0, 0.07 + 0.04 * lobe(t, 29), last - s) : 1),
          e = a[2] * w * (0.5 + 1.5 * u) * (0.06 + 0.94 * torn),
          rag = u * 1.1 + 0.9 * (1 - torn),
          [p, q] = [e * (1 + rag * (lobe(s, 3) - 0.4)), e * (1 + rag * (lobe(s, 57) - 0.4))];
        L.push([a[0] + nx * p, a[1] + ny * p, u]);
        R.push([a[0] - nx * q, a[1] - ny * q, u]);
        M.push([a[0], a[1], e, nx, ny]);
      }
      if (L.length < 3) return burst();
      const run = (A: number[][], start: boolean) => {
        if (start) c.moveTo(A[0][0], A[0][1]);
        else c.lineTo(A[0][0], A[0][1]);
        for (let i = 1; i < A.length - 1; i++) c.quadraticCurveTo(A[i][0], A[i][1], (A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2);
        c.lineTo(A[A.length - 1][0], A[A.length - 1][1]);
      };
      const band = (wide: number, shift: number, near: string, far: string) => {
        const at0 = (A: number[][]) => A.map((v, i) => [M[i][0] + (v[0] - M[i][0]) * wide + M[i][3] * M[i][2] * shift, M[i][1] + (v[1] - M[i][1]) * wide + M[i][4] * M[i][2] * shift]);
        const g = c.createLinearGradient(M[0][0], M[0][1], M[M.length - 1][0], M[M.length - 1][1]);
        g.addColorStop(0, near);
        g.addColorStop(1, far);
        c.beginPath();
        run(at0(L), true);
        run(at0(R).reverse(), false);
        c.closePath();
        c.fillStyle = g;
        c.fill();
      };
      const low = R[Math.floor(R.length / 2)][1] > L[Math.floor(L.length / 2)][1] ? -1 : 1; // the side that looks down lies in shade
      band(1.0, 0, 'rgba(120,176,214,0.92)', 'rgba(150,196,224,0.42)');
      band(0.74, -0.2 * low, 'rgba(196,226,242,0.95)', 'rgba(214,234,246,0.5)');
      band(0.36, -0.38 * low, 'rgba(255,255,255,0.95)', 'rgba(255,255,255,0.6)');
      // threads that run in it, drops that fly round it, finer the farther out
      for (let i = 0; i < 720; i++) {
        const q = i + n * 997,
          ph = h1(q * 1.37),
          s = ((((t / T + ph) % 1) + 1) % 1) * T;
        if (s < first - (first > 0 ? 0.05 * h1(q * 2.3) : 0) || s > last + (last < T - 1e-6 ? 0.04 * h1(q * 2.3) : 0)) continue;
        const out = h1(q * 5.3) ** 2 * 1.5,
          a = put(at(s, out, q)),
          b = put(at(Math.max(0, s - (out > 0.6 ? 0.012 : 0.03) - 0.03 * h1(q)), out, q));
        if (!a || !b) continue;
        const u = s / T,
          bright = h1(q * 2.9);
        c.beginPath();
        c.moveTo(b[0], b[1]);
        c.lineTo(a[0], a[1]);
        c.lineWidth = Math.max(0.0018, a[2] * w * (0.05 + 0.2 * h1(q * 9.1) ** 2) * (out > 0.6 ? 0.75 : 1));
        c.strokeStyle = bright > 0.35 ? `rgba(255,255,255,${0.9 - 0.35 * u})` : `rgba(104,160,202,${0.7 - 0.25 * u})`;
        c.stroke();
      }
      burst();
    });
    c.restore();
  },
};
/** steam: at a place, from a second on, so strong; it rises, swells, leans with the wind, tears and is gone */
export type Vent = { at: V3; from?: number; to?: number; size?: number; much?: number; wind?: number[]; thick?: number };
export const steam: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, now: any) => {
    const { list = [], t = 0 } = now;
    if (!now.eye) return;
    const put = onto(now),
      puffs: number[][] = [];
    list.forEach((e: Vent, n: number) => {
      const many = Math.round(34 * (e.much ?? 1)),
        size = e.size ?? 1,
        [wx, wz] = e.wind ?? [-0.5, 0.15];
      for (let i = 0; i < many; i++) {
        const id = i + n * 401,
          life = 1.5 + 1.5 * h1(id * 1.9),
          ph = h1(id * 2.7) * life,
          k = Math.floor((t + 40 - ph) / life),
          a = t + 40 - ph - k * life,
          born = t - a;
        if (born < (e.from ?? -99) || born > (e.to ?? 99)) continue;
        const q = id + k * 53,
          u = a / life,
          r = size * (0.16 + 0.85 * u ** 0.7) * (0.65 + 0.6 * h1(q * 3.1)),
          rise = size * (1.9 * u ** 0.8 + 1.5 * u) * (0.7 + 0.5 * h1(q * 5.9)),
          curl = 0.22 * size * Math.sin(u * 5 + q),
          p = [e.at[0] + size * ((h1(q * 7.3) - 0.5) * 0.7 + wx * u * 2.4) + curl, e.at[1] + rise, e.at[2] + size * ((h1(q * 9.7) - 0.5) * 0.7 + wz * u * 2.4)],
          x = put(p);
        if (!x) continue;
        puffs.push([x[0], x[1], r * x[2], (e.thick ?? 1) * soft(0, 0.12, u) * (1 - soft(0.45, 1, u)), h1(q * 1.3), x[2]]);
      }
    });
    puffs.sort((a, b) => a[5] - b[5]);
    c.save();
    for (const [x, y, r, al, q] of puffs) puff(c, x, y, r * 1.12, { kind: q * 14, alpha: 0.8 * al, lit: [226, 229, 234], dark: [112, 126, 152] });
    c.restore();
  },
};
/** the plume of the volcano far behind, by day: grey, lit by the sun from one side, red at its foot. now.vent: where it stands */
export const plume: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, now: any) => {
    const { t = 0, vent = [0, 0, 0], high = 90 } = now;
    if (!now.eye) return;
    const put = onto(now),
      list: number[][] = [];
    for (let i = 0; i < 150; i++) {
      const life = 16,
        ph = h1(i * 1.7) * life,
        k = Math.floor((t + 60 - ph) / life),
        u = (t + 60 - ph - k * life) / life,
        q = i + k * 71,
        r = high * (0.045 + 0.2 * u ** 0.75) * (0.75 + 0.5 * h1(q * 3.7)),
        p = [vent[0] + high * (0.5 * u ** 1.6 + (h1(q * 5.1) - 0.5) * (0.06 + 0.16 * u)), vent[1] + high * 1.15 * u ** 0.75, vent[2]],
        x = put(p);
      if (x) list.push([x[0], x[1], r * x[2], u, h1(q * 2.3)]);
    }
    list.sort((a, b) => b[3] - a[3]);
    for (const [x, y, r, u, q] of list) {
      const al = 0.55 * soft(0, 0.04, u) * (1 - soft(0.55, 1, u)),
        red = Math.exp(-u * 16),
        lit = [128 + 40 * q + 80 * red, 118 + 38 * q + 6 * red, 118 + 38 * q - 40 * red],
        dark = [38 + 18 * q + 150 * red, 33 + 16 * q + 14 * red, 40 + 18 * q - 20 * red];
      puff(c, x, y, r, { kind: q * 14, alpha: 1.5 * al, lit, dark, light: [-0.75, -0.5] });
    }
  },
};
/**
 * Fists that close round a thing which is nearer to the camera than its bearers: their arms end behind it, this draws the hands on
 * it. On a pane just before the thing; list: [x, y, z, his scale] in the room.
 */
export const fists: Who = {
  look: { seed: 1 },
  body: () => {},
  thing: (c: C2, now: any) => {
    if (!now.eye) return;
    const put = onto(now);
    for (const [x, y, z, k = 1] of now.list ?? []) {
      const p = put([x, y, z]);
      if (!p || k <= 0) continue;
      const r = 0.05 * k * p[2];
      c.beginPath();
      c.ellipse(p[0], p[1], r * 1.04, r * 1.12, 0, 0, 7);
      c.fillStyle = LIMB;
      c.fill();
      c.beginPath();
      c.arc(p[0] - 0.3 * r, p[1] - 0.36 * r, 0.27 * r, 0, 7);
      c.fillStyle = 'rgba(150,136,146,0.38)';
      c.fill();
    }
  },
};
