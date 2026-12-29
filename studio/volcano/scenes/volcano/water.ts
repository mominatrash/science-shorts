/** Water and steam: jets from hoses, pipes and the ship's pump, clouds of steam where they hit. Each is a `Who` with `thing`,
 *  drawn on a pane before the camera, but worked out in the room: a jet flies its parabola through three dimensions. */
import type { C2, Who } from '../../people/draw';
import type { V3 } from '../../people/moves';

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
/** how large the actor must be so that the pane covers the picture at that distance and lens */
export const cover = (far: number, fov: number, tilt = 0) => (far * (Math.tan((fov / 2 + 4) * (Math.PI / 180)) + tilt)) / (2.05 * 0.5);

/** a point of the room -> [x, y (down), units per metre there] on the pane; null behind the camera */
const onto = ({ eye, at, view, unit }: any) => {
  const deep = (p: number[]) => (p[0] - eye[0]) * view[0] + (p[2] - eye[2]) * view[1],
    D = deep(at);
  return (p: number[]): [number, number, number] | null => {
    const z = deep(p);
    if (z < 0.25) return null;
    const k = D / z,
      q = [0, 1, 2].map((i) => eye[i] + (p[i] - eye[i]) * k - at[i]);
    return [(-q[0] * view[1] + q[2] * view[0]) / unit, -q[1] / unit, k / unit];
  };
};
/** from: the nozzle; v: metres per second; long: how many seconds a drop flies until it hits; on, off: seconds it runs */
export type Jet = { from: V3; to: V3; high: number; wide?: number; on?: number; off?: number };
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
      if (last <= first) return;
      // the body of the jet: a band that widens, white with a cool shade, pulsing lumps in it
      const N = 40,
        L: number[][] = [],
        R: number[][] = [];
      for (let i = 0; i <= N; i++) {
        const s = first + ((last - first) * i) / N,
          a = put(at(s)),
          b = put(at(Math.min(T, s + 0.02)));
        if (!a || !b) continue;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          nx = -(b[1] - a[1]) / l,
          ny = (b[0] - a[0]) / l,
          u = s / T,
          e = a[2] * w * (0.55 + 1.9 * u) * (1 + 0.16 * Math.sin((s - t) * 34 + n) + 0.1 * Math.sin((s - t) * 71));
        L.push([a[0] + nx * e, a[1] + ny * e, u]);
        R.push([a[0] - nx * e, a[1] - ny * e, u]);
      }
      for (let i = 0; i < L.length - 1; i++) {
        const al = 0.9 - 0.62 * L[i][2];
        c.beginPath();
        c.moveTo(L[i][0], L[i][1]);
        c.lineTo(L[i + 1][0], L[i + 1][1]);
        c.lineTo(R[i + 1][0], R[i + 1][1]);
        c.lineTo(R[i][0], R[i][1]);
        c.closePath();
        c.fillStyle = `rgba(206,228,240,${al})`;
        c.fill();
      }
      // streaks and drops that fly in it and round it
      const count = 260;
      for (let i = 0; i < count; i++) {
        const q = i + n * 997,
          rate = 1 / T,
          ph = h1(q * 1.37),
          s = ((((t - 0) * rate + ph) % 1) + 1) % 1 * T;
        if (s < first || s > last) continue;
        const out = h1(q * 5.3) ** 1.5 * 1.6,
          a = put(at(s, out, q)),
          b = put(at(Math.max(0, s - 0.028 - 0.03 * h1(q)), out, q));
        if (!a || !b) continue;
        const u = s / T,
          bright = h1(q * 2.9);
        c.beginPath();
        c.moveTo(b[0], b[1]);
        c.lineTo(a[0], a[1]);
        c.lineWidth = Math.max(0.0025, a[2] * w * (0.16 + 0.36 * h1(q * 9.1)) * (out > 0.7 ? 0.7 : 1));
        c.strokeStyle = bright > 0.35 ? `rgba(255,255,255,${0.85 - 0.3 * u})` : `rgba(126,170,204,${0.75 - 0.25 * u})`;
        c.stroke();
      }
      // it bursts where it hits
      if (last >= T - 1e-6)
        for (let i = 0; i < 90; i++) {
          const q = i + n * 311 + 5000,
            life = 0.32 + 0.3 * h1(q),
            s = ((t / life + h1(q * 1.7)) % 1) * life,
            a = 6.283 * h1(q * 3.3),
            sp = 1.2 + 4.2 * h1(q * 6.1),
            back = -0.22,
            p = [j.to[0] + (v[0] * back + Math.cos(a) * sp) * s, j.to[1] + (1.6 + 3 * h1(q * 4.7)) * s - (G / 2) * s * s, j.to[2] + (v[2] * back + Math.sin(a) * sp) * s],
            x = put(p);
          if (!x) continue;
          const r = Math.max(0.002, x[2] * (0.02 + 0.045 * h1(q * 8.3)) * (w / 0.06) ** 0.6);
          c.beginPath();
          c.ellipse(x[0], x[1], r, r * 1.3, 0, 0, 7);
          c.fillStyle = `rgba(240,248,255,${0.8 * (1 - s / life)})`;
          c.fill();
        }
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
    for (const [x, y, r, al, q] of puffs) {
      const g = c.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.05, x, y, r),
        v = 236 + 19 * q;
      g.addColorStop(0, `rgba(${v},${v},${v + 2},${0.5 * al})`);
      g.addColorStop(0.55, `rgba(${v - 18},${v - 14},${v - 6},${0.3 * al})`);
      g.addColorStop(1, 'rgba(200,206,216,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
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
        a = [150 + 60 * q + 60 * red, 140 + 55 * q - 20 * red, 142 + 55 * q - 60 * red],
        b = [70 + 24 * q + 150 * red, 64 + 22 * q + 10 * red, 74 + 24 * q - 30 * red],
        g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.05, x, y, r),
        s = (v: number[], o: number) => `rgba(${v.map((e) => Math.max(0, Math.min(255, e)) | 0).join(',')},${o})`;
      g.addColorStop(0, s(a, al));
      g.addColorStop(0.55, s(b, al * 0.9));
      g.addColorStop(1, s(b, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
  },
};
