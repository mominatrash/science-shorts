/** What moves by itself in this film: the hill that opens with its curtain of fire, the cloud over it, steam. Each is a `Who` with `thing`. */
import { C2, rg, Who } from '../../people/draw';

const h1 = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};
const soft = (a: number, b: number, x: number) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};
const wob = (x: number) => Math.sin(x * 1.7) * 0.5 + Math.sin(x * 4.1 + 1) * 0.3 + Math.sin(x * 9.7 + 2) * 0.2;
/** the line of the crack: x and height in the card, u = 0..1 */
export const crackAt = (u: number): [number, number] => [-1.72 + 3.44 * u, 0.02 * wob(u * 9)];
/** how high the fire stands at u and t (seconds since the hill opened), in figure units */
const tall = (u: number, t: number) => {
  const comes = soft(0.4 + 0.3 * Math.abs(u - 0.46), 1.25 + 0.4 * Math.abs(u - 0.46), t),
    shape = 0.5 + 0.5 * Math.exp(-(((u - 0.47) / 0.2) ** 2)) + 0.16 * wob(u * 21),
    beat = 1 + 0.2 * Math.sin(t * 3.1 + u * 19) + 0.13 * Math.sin(t * 7.3 + u * 47);
  return 1.3 * comes * shape * beat;
};
/** hot rock by its heat 0..1 */
const heat = (k: number, a: number) => {
  const c = k > 0.75 ? [255, 236 + 14 * (k - 0.75) * 4, 150 + 60 * (k - 0.75) * 4] : k > 0.45 ? [255, 132 + 104 * ((k - 0.45) / 0.3), 24 + 126 * ((k - 0.45) / 0.3) ** 2] : [130 + 125 * (k / 0.45), 18 + 114 * (k / 0.45) ** 1.5, 6 + 18 * (k / 0.45)];
  return `rgba(${c.map((v) => v | 0).join(',')},${a})`;
};
const VENTS = 38,
  EACH = 430;
/** fountains of lava out of a crack; now.s = seconds since it opened (below 0: nothing yet) */
export const curtain: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, { s = -1 }) => {
    if (s <= 0) return;
    const open = soft(0, 0.55, s);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    // the glow in the air round it
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9,
        h = tall(u, s),
        [x] = crackAt(u);
      if (h < 0.05) continue;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(255,110,24,.17)');
      g.addColorStop(0.5, 'rgba(230,64,10,.06)');
      g.addColorStop(1, 'rgba(160,30,4,0)');
      c.save();
      c.translate(x, -h * 0.45);
      c.scale(0.5, 0.35 + h * 0.9);
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    // the crack itself, running from the middle to both sides
    for (let pass = 0; pass < 3; pass++) {
      c.beginPath();
      for (let i = 0; i <= 160; i++) {
        const u = 0.46 + (i / 160 - 0.5) * open * (i < 80 ? 0.92 : 1.08),
          [x, y] = crackAt(u);
        i ? c.lineTo(x, -y) : c.moveTo(x, -y);
      }
      c.lineWidth = [0.07, 0.03, 0.013][pass];
      c.strokeStyle = [heat(0.35, 0.35), heat(0.62, 0.8), heat(1, 1)][pass];
      c.stroke();
    }
    // jets: every clot flies its own parabola, bright as it leaves, red as it falls. Clots leave in bursts, so a jet has knots and gaps
    const G = 0.62; // gravity in figure units (one unit is some 21 m), so the fall looks as large as it is
    for (let v = 0; v < VENTS; v++) {
      const u0 = (v + 0.2 + 0.6 * h1(v * 3.1)) / VENTS,
        slant = (h1(v * 5.3) - 0.5) * 0.12,
        big = 0.62 + 0.5 * h1(v * 7.7);
      if (Math.abs(u0 - 0.46) > 0.54 * open) continue;
      for (let i = 0; i < EACH; i++) {
        const id = v * 1000 + i,
          rate = 0.28 + 0.14 * h1(id + 0.3),
          phase = (Math.floor(h1(id + 0.7) * 14) + 0.45 * h1(id + 0.71)) / 14,
          n = Math.floor(s * rate + phase),
          born = (n - phase) / rate,
          far = h1(id + 2.6), // 0: in the middle of the jet, 1: at its edge
          h = tall(u0, Math.max(0, born)) * big * (1 - 0.72 * far) * (0.62 + 0.38 * h1(id + n * 7.7)) * 1.25;
        if (h < 0.015 || born < 0.3) continue;
        const vy = Math.sqrt(2 * G * h),
          life = (2 * vy) / G,
          a = s - born;
        if (a > life) continue;
        const [x0, y0] = crackAt(u0 + ((h1(id + 1.9) - 0.5) * (0.35 + 0.95 * far)) / VENTS),
          vx = slant * vy + (h1(id + n * 3.3 + 5) - 0.5) * (0.05 + 0.2 * far) + 0.012 * a,
          at = (q: number): [number, number] => [x0 + vx * q, -y0 - (vy * q - (G / 2) * q * q)],
          cool = Math.max(0.05, 1.02 - 0.7 * (a / life) - 0.22 * far - 0.15 * h1(id + 9)),
          w = (0.0035 + 0.0115 * h1(id + 4.4) ** 3) * (1.2 - 0.6 * (a / life)),
          long = 0.055 + 0.05 * h1(id + 6.1),
          [px, py] = at(Math.max(0, a - long)),
          [qx, qy] = at(a);
        c.strokeStyle = heat(cool * 0.6, 0.16);
        c.lineWidth = w * 3;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(qx, qy);
        c.stroke();
        c.strokeStyle = heat(cool, 0.85);
        c.lineWidth = w;
        c.stroke();
      }
    }
    // the white-hot foot of the fountains
    for (let v = 0; v < VENTS * 2; v++) {
      const u = (v + 0.5) / VENTS / 2,
        h = Math.min(0.24 * Math.max(0, s - 0.35), tall(u, s) * (0.3 + 0.1 * Math.sin(s * 9 + v * 2.4))); // not higher than the first clots have got
      if (h < 0.03 || Math.abs(u - 0.46) > 0.54 * open) continue;
      const [x, y] = crackAt(u),
        g = c.createLinearGradient(0, -y, 0, -y - h);
      g.addColorStop(0, heat(0.95, 0.6));
      g.addColorStop(0.45, heat(0.7, 0.3));
      g.addColorStop(1, heat(0.4, 0));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 0.028, -y);
      c.quadraticCurveTo(x - 0.02, -y - h * 0.6, x + 0.012 * wob(v + s * 6), -y - h);
      c.quadraticCurveTo(x + 0.02, -y - h * 0.6, x + 0.028, -y);
      c.fill();
    }
    c.restore();
  },
};

/** the cloud over the fire: puffs that swell and lean with the wind, lit red from below, dark above */
export const cloud: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, { s = -1 }) => {
    if (s < 0.7) return;
    const list: [number, number, number, number, number][] = [];
    for (let i = 0; i < 260; i++) {
      const life = 5.5,
        born = ((i * 0.6180339) % 1) * life,
        n = Math.floor((s + 20 - born) / life),
        a = s + 20 - born - n * life,
        // the cloud has been rising since the hill opened: nothing is older than that
        k = a / life;
      if (a > s - 0.7) continue;
      const q = h1(i + n * 31),
        p = h1(i * 3 + n * 17),
        x = -1.05 + 2.1 * q + 0.42 * k * k + 0.1 * Math.sin(k * 5 + i),
        y = 0.35 + 2.9 * k ** 0.8 * (0.55 + 0.55 * p) * (1 - 0.5 * Math.abs(q - 0.5)),
        r = 0.1 + 0.42 * k ** 0.7;
      list.push([x, y, r, k, p]);
    }
    list.sort((a, b) => b[1] - a[1]);
    for (const [x, y, r, k, p] of list) {
      const red = Math.exp(-y * 0.95) * 1.15,
        al = 0.34 * Math.min(1, k * 6) * (1 - soft(0.65, 1, k)),
        lit = [46 + 200 * red, 34 + 74 * red, 36 + 22 * red],
        dim = lit.map((v) => v * (0.3 + 0.12 * p));
      const g = rg(c, x - 0.12 * r, -y + 0.45 * r, 0.05 * r, 1.15 * r, [
        [0, `rgba(${lit.map((v) => v | 0).join(',')},${al})`],
        [0.55, `rgba(${dim.map((v) => (v * 1.5) | 0).join(',')},${al * 0.8})`],
        [1, `rgba(${dim.map((v) => v | 0).join(',')},0)`],
      ]);
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, -y, 1.25 * r, 0, 7);
      c.fill();
    }
  },
};

/** glowing crumbs of rock that the wind carries over the street; each falls slowly and goes dark */
export const crumbs: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, { s = -1 }) => {
    if (s < 1) return;
    for (let i = 0; i < 46; i++) {
      const life = 2.4 + 1.6 * h1(i),
        u = ((s + h1(i + 0.5) * life) / life) % 1,
        x = -1.7 + 3.4 * h1(i * 3.1) + 0.35 * u + 0.05 * Math.sin(u * 9 + i),
        y = 4.0 - (1.2 + 2.6 * h1(i * 5.7)) * u - 1.4 * h1(i * 9.1),
        r = 0.006 + 0.009 * h1(i * 7.3) ** 2,
        a = Math.sin(Math.PI * Math.min(1, u * 1.15)) * soft(1, 2.2, s);
      if (y < 0.05 || a <= 0) continue;
      c.fillStyle = rg(c, x, -y, 0, r * 3, [[0, `rgba(255,226,150,${a})`], [0.3, `rgba(255,140,40,${0.85 * a})`], [1, 'rgba(230,50,0,0)']]);
      c.fillRect(x - r * 3, -y - r * 3, r * 6, r * 6);
    }
  },
};

/** the ground splits: a crack that runs over the hill in three dimensions, drawn on a card that stands between it and the camera.
 *  now.lines: [[x, y, z, half width], ...] with the seconds [from, to] in which each runs; now.eye: the camera; now.at: the card; now.unit: metres in a figure unit */
export const rift: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, { s = -1, eye = [0, 0, 0], at = [0, 0, 0], unit = 1, lines = [], span = [-1e3, 1e3] }: any) => {
    if (s <= 0) return;
    const put = (p: number[]): [number, number, number] => {
      const k = (at[2] - eye[2]) / Math.min(-0.5, p[2] - eye[2]);
      return [(eye[0] + (p[0] - eye[0]) * k - at[0]) / unit, -(eye[1] + (p[1] - eye[1]) * k - at[1]) / unit, k / unit];
    };
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineJoin = 'round';
    for (const { from, to, p } of lines) {
      const n = Math.min(1, (s - from) / (to - from)) * (p.length - 1);
      if (n <= 0.05) continue;
      const q: number[][] = p.slice(0, Math.floor(n) + 1);
      if (n < p.length - 1) {
        const a = p[Math.floor(n)],
          b = p[Math.floor(n) + 1],
          u = n % 1;
        q.push(a.map((v: number, i: number) => v + (b[i] - v) * u));
      }
      const wide = (i: number) => q[i][3] * Math.min(1, (q.length - 1 - i) / 3) * Math.min(1, 0.35 + (s - from) * 1.6);
      // scorched edges, then the glow, then the glowing gap itself: darker at its rims, white in the middle
      for (const [grow, k, al, blur] of [[1.8, -1, 0.85, 0.008], [5, 0.35, 0.22, 0.05], [1.15, 0.35, 0.9, 0], [0.78, 0.6, 0.8, 0], [0.36, 1, 0.9, 0.004]] as const) {
        c.globalCompositeOperation = k < 0 ? 'source-over' : 'lighter';
        c.beginPath();
        const L: [number, number][] = [],
          R: [number, number][] = [];
        q.forEach((v, i) => {
          if (v[2] < span[0] || v[2] > span[1]) return; // the part behind the people and the part before them are two cards
          const [x, y, m] = put(v),
            a = put(q[Math.max(0, i - 1)]),
            b = put(q[Math.min(q.length - 1, i + 1)]),
            dx = b[0] - a[0],
            dy = b[1] - a[1],
            l = Math.hypot(dx, dy) || 1,
            // the ground lies flat: across the picture a crack keeps its width, in depth it shrinks
            w = Math.max(0.0015, wide(i) * grow * m * (0.75 + 0.5 * h1(i * 3.3 + p.length)));
          L.push([x - (dy / l) * w, y + (dx / l) * w * 0.45]);
          R.push([x + (dy / l) * w, y - (dx / l) * w * 0.45]);
        });
        if (L.length < 2) continue;
        [...L, ...R.reverse()].forEach((v, i) => (i ? c.lineTo(...v) : c.moveTo(...v)));
        c.closePath();
        c.fillStyle = k < 0 ? `rgba(26,10,8,${al})` : heat(k, al * (0.9 + 0.1 * Math.sin(s * 23)));
        if (blur) c.filter = `blur(${(blur * c.getTransform().a).toFixed(1)}px)`;
        c.fill();
        c.filter = 'none';
      }
    }
    c.restore();
  },
};
