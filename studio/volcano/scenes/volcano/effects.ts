/** What moves by itself in this film: the hill that opens with its curtain of fire, the cloud over it, steam. Each is a `Who` with `thing`. */
import { C2, LIMB, rg, Who } from '../../people/draw';
import { puff } from '../../people/puffs';
import { onto } from './water';

const h1 = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};
const soft = (a: number, b: number, x: number) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};
const wob = (x: number) => Math.sin(x * 1.7) * 0.5 + Math.sin(x * 4.1 + 1) * 0.3 + Math.sin(x * 9.7 + 2) * 0.2;
/** a slow noise 0..1 along x */
const vn = (x: number, id = 0) => {
  const i = Math.floor(x),
    f = x - i;
  return h1(i + id * 57.3) + (h1(i + 1 + id * 57.3) - h1(i + id * 57.3)) * f * f * (3 - 2 * f);
};
const bell = (k: number) => Math.sqrt(-2 * Math.log(1 - 0.998 * h1(k))) * Math.cos(6.2832 * h1(k + 0.37)); // mostly near 0, seldom beyond 2
/**
 * One fountain of the fissure: where it stands, how high it can get, how thick it is, how it leans, when it starts, how fast it breathes.
 * No two are alike, and between them there are gaps: a real curtain of fire is a row of single jets, high in the middle, low at the ends.
 */
type Jet = { x: number; h: number; w: number; lean: number; from: number; beat: number; id: number };
const jet = (x: number, h: number, w: number, lean: number, from: number, beat: number, id: number): Jet => ({ x, h, w, lean, from, beat, id });
const ROWS: Record<number, Jet[]> = {
  1: [
    jet(-1.36, 0.2, 0.016, -0.1, 1.5, 0.9, 1), jet(-1.13, 0.46, 0.022, 0.06, 1.2, 0.7, 2), jet(-0.94, 0.24, 0.02, -0.08, 1.05, 1.3, 3), jet(-0.67, 0.98, 0.034, -0.05, 0.8, 0.6, 4),
    jet(-0.5, 0.5, 0.026, 0.1, 0.65, 1.1, 5), jet(-0.2, 1.72, 0.046, -0.035, 0.45, 0.5, 6), jet(0.03, 2.35, 0.055, 0.03, 0.35, 0.42, 7), jet(0.17, 1.1, 0.036, 0.11, 0.5, 0.8, 8),
    jet(0.45, 0.6, 0.026, -0.09, 0.7, 1.0, 9), jet(0.71, 1.24, 0.036, 0.05, 0.85, 0.56, 10), jet(0.98, 0.36, 0.022, 0.12, 1.15, 1.2, 11), jet(1.3, 0.26, 0.017, 0.03, 1.4, 0.85, 12),
  ],
  // two shorter rows, nearer and farther: they stand before and behind the first one, so the fissure has depth
  2: [jet(-0.8, 0.3, 0.02, -0.12, 1.3, 1.0, 21), jet(-0.45, 0.78, 0.034, 0.05, 1.0, 0.7, 22), jet(-0.08, 1.35, 0.046, -0.04, 0.7, 0.5, 23), jet(0.22, 0.5, 0.028, 0.12, 0.9, 1.1, 24), jet(0.66, 0.85, 0.032, 0.04, 1.2, 0.65, 25), jet(0.95, 0.22, 0.02, -0.06, 1.5, 1.2, 26)],
  3: [jet(-0.9, 0.62, 0.03, 0.07, 1.1, 0.75, 31), jet(-0.36, 0.34, 0.024, -0.1, 1.3, 1.2, 32), jet(0.12, 1.15, 0.042, 0.04, 0.8, 0.55, 33), jet(0.6, 0.42, 0.024, 0.1, 1.2, 0.95, 34)],
};
/** how high a jet stands t seconds after the hill opened: it comes up, surges, sinks back, never twice the same */
const tall = (j: Jet, t: number) => {
  const slow = vn(t * j.beat, j.id),
    fast = vn(t * j.beat * 4.3 + 9, j.id + 3),
    shot = Math.max(0, vn(t * 1.1, j.id + 7) - 0.72) * 1.6; // now and then one shoots up
  return j.h * soft(j.from, j.from + 0.9, t) * (0.42 + 0.52 * slow + 0.16 * fast + shot);
};
/** hot rock by its heat 0..1 */
const heat = (k: number, a: number) => {
  const c = k > 0.75 ? [255, 236 + 14 * (k - 0.75) * 4, 150 + 60 * (k - 0.75) * 4] : k > 0.45 ? [255, 132 + 104 * ((k - 0.45) / 0.3), 24 + 126 * ((k - 0.45) / 0.3) ** 2] : [130 + 125 * (k / 0.45), 18 + 114 * (k / 0.45) ** 1.5, 6 + 18 * (k / 0.45)];
  return `rgba(${c.map((v) => v | 0).join(',')},${a})`;
};
/** a soft round light of one heat, painted once */
const lights: Record<number, HTMLCanvasElement> = {};
const light = (k: number) => {
  const n = Math.max(0, Math.min(12, Math.round(k * 12)));
  if (!lights[n]) {
    const e = (lights[n] = document.createElement('canvas')),
      q = e.getContext('2d')!;
    e.width = e.height = 96;
    const g = q.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [at, al] of [[0, 1], [0.2, 0.72], [0.45, 0.3], [0.72, 0.08], [1, 0]]) g.addColorStop(at, heat((n / 12) * (1 - 0.3 * at), al));
    q.fillStyle = g;
    q.fillRect(0, 0, 96, 96);
  }
  return lights[n];
};
/** fountains of lava out of a crack; now.s = seconds since it opened (below 0: nothing yet), now.row: which row of jets (ROWS) */
export const curtain: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, { s = -1, air = 1, row = 1 }: any) => {
    if (s <= 0) return;
    const jets = ROWS[row],
      G = 0.62, // gravity in figure units (one unit is some 21 m), so the fall looks as large as it is
      ground = (x: number) => 0.035 * wob(x * 2.3 + row) + 0.014 * wob(x * 8 + row * 3), // the crack climbs and dips with the hill
      blob = (x: number, y: number, rx: number, ry: number, k: number, a: number, turn = 0) => {
        c.save();
        c.globalAlpha = Math.min(1, a);
        c.translate(x, y);
        if (turn) c.rotate(turn);
        c.drawImage(light(k), -rx, -ry, 2 * rx, 2 * ry);
        c.restore();
      };
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    // the glow in the air round each of them
    for (const j of jets) {
      const h = tall(j, s);
      if (h > 0.05) blob(j.x + 0.1 * h * j.lean, -h * 0.5, Math.min(1.78 - Math.abs(j.x), 0.22 + 0.3 * h), 0.2 + h * 0.85, 0.42, 0.2 * air); // it ends before the card does
    }
    // the crack: melt that shows in some places and hides in others, thin at both ends
    const open = soft(0, 0.7, s),
      [l, r] = [jets[0].x - 0.12, jets[jets.length - 1].x + 0.14];
    for (let i = 0; i < 230; i++) {
      const u = (i + h1(i + row)) / 230,
        x = l + (r - l) * u,
        mid = Math.abs(u - 0.5) * 2;
      if (mid > open) continue;
      const near = jets.reduce((m, j) => Math.max(m, Math.exp(-(((x - j.x) / (0.05 + 0.6 * j.w)) ** 2)) * Math.min(1, tall(j, s) * 2.5)), 0),
        some = Math.max(near, 0.75 * soft(0.45, 0.8, vn(u * 26, row * 5))) * (1 - soft(0.8, 1, mid)),
        z = 0.75 + 0.25 * Math.sin(s * 5 + i * 2.1);
      if (some < 0.04) continue;
      blob(x, -ground(x) - 0.004, 0.02 + 0.045 * some, 0.012 + 0.03 * some * z, 0.55 + 0.45 * some, 0.75 * some);
      // it spits: low splashes all along
      if (i % 2) blob(x, -ground(x) - 0.03 * z, 0.012 + 0.02 * some, (0.02 + 0.12 * h1(i * 3)) * some * z, 0.7, 0.4 * some);
    }
    for (const j of jets) {
      if (s < j.from) continue;
      const y0 = ground(j.x),
        // the body of a jet: hot matter so dense that it runs together; it leaves in gushes, spreads and tears apart
        puffs = Math.round(150 + 260 * j.h);
      for (let i = 0; i < puffs; i++) {
        const id = j.id * 5000 + i,
          rate = 0.5 + 0.25 * h1(id + 0.3),
          phase = h1(id + 0.7),
          n = Math.floor(s * rate + phase),
          born = (n - phase) / rate,
          h = tall(j, Math.max(0, born)) * (0.3 + 0.7 * h1(id + n * 7.7) ** 0.8) * (0.8 + 0.2 * Math.sin(born * 9 + j.id)); // it leaves in gushes
        if (h < 0.02 || born < j.from) continue;
        const vy = Math.sqrt(2 * G * h),
          a = s - born,
          k = (a * G) / vy; // 0 at the crack, 1 at the top
        if (k > 1.7) continue;
        const g = bell(id + n * 3.1),
          x = j.x + g * j.w * (0.3 + 1.15 * k * k + 0.5 * k) + (j.lean + 0.03) * vy * a,
          y = y0 + vy * a - (G / 2) * a * a,
          size = (0.009 + 0.024 * h1(id + 2.2) ** 2) * (0.7 + 1.1 * k) * (0.6 + 0.4 * Math.sqrt(j.h)),
          v = vy - G * a;
        blob(x, -y, size, size * (1.3 + 5 * Math.abs(v)), 0.9 - 0.4 * k - 0.12 * Math.abs(g) - 0.12 * h1(id + 6), (0.06 + 0.16 * h1(id + 8) ** 2) * (1 - soft(0.5, 1.7, k)), Math.atan2((j.lean + 0.03) * vy, Math.abs(v) + 0.05));
      }
      // the clots: each flies its own parabola, white as it leaves, red as it falls, dark when it is small; the big ones glow on the ground
      const each = Math.round(420 + 1150 * j.h);
      for (let i = 0; i < each; i++) {
        const id = j.id * 9000 + i + 0.11,
          rate = 0.26 + 0.12 * h1(id + 0.3),
          phase = h1(id + 0.7),
          n = Math.floor(s * rate + phase),
          born = (n - phase) / rate;
        if (born < j.from) continue;
        const g = bell(id + n * 1.7),
          far = Math.min(1, Math.abs(g) / 2.2), // 0: in the middle of the jet, 1: at its edge
          h = tall(j, born) * (1 - 0.6 * far) * (0.35 + 0.8 * h1(id + n * 7.7) ** 0.7);
        if (h < 0.012) continue;
        const size = h1(id + 4.4) ** 4,
          vy = Math.sqrt(2 * G * h),
          life = (2 * vy) / G,
          a = s - born,
          lies = a - life;
        if (lies > 0.3 + 1.6 * size) continue;
        const x0 = j.x + g * j.w * 0.55,
          vx = j.lean * vy + g * (0.03 + 0.075 * Math.sqrt(h)) + (h1(id + n * 3.3 + 5) - 0.5) * 0.05,
          drift = 0.02 + 0.035 * (1 - size), // the wind takes the small ones along
          at = (q: number): [number, number] => [x0 + vx * q + drift * q * q, -y0 - (vy * q - (G / 2) * q * q)],
          cool = Math.max(0.04, 1.05 - a * (0.62 - 0.36 * size) * (0.8 + 0.5 * h1(id + 9)) - 0.16 * far),
          w = 0.0028 + 0.0125 * size + 0.0016 * h1(id + 5);
        if (Math.abs(at(Math.min(a, life))[0]) > 1.72) continue;
        if (lies > 0) {
          const [x] = at(life);
          c.fillStyle = heat(Math.max(0.05, cool * 0.8), 0.8 * (1 - lies / (0.3 + 1.6 * size)));
          c.beginPath();
          c.ellipse(x, -ground(x) + 0.05 * (h1(id + 8) - 0.3), w * 1.2, w * 0.55, 0, 0, 7);
          c.fill();
          continue;
        }
        const long = 0.03 + 0.035 * h1(id + 6.1),
          [px, py] = at(Math.max(0, a - long)),
          [qx, qy] = at(a);
        if (size > 0.25) blob(qx, qy, w * 4, w * 4, cool * 0.7, 0.35);
        c.strokeStyle = heat(cool, 0.35 + 0.6 * Math.min(1, cool * 1.4));
        c.lineWidth = w * (size > 0.3 ? 0.8 + 0.4 * Math.sin(a * 17 + i) : 1); // the large ones tumble
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(qx, qy);
        c.stroke();
      }
    }
    // fume that drifts across: here and there it veils a jet
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 26; i++) {
      const life = 3.2 + 2 * h1(i + 3),
        u = (s / life + h1(i * 1.9)) % 1,
        j = jets[i % jets.length],
        x = j.x + 0.1 + 0.5 * u + 0.14 * (h1(i) - 0.5),
        y = 0.03 + (0.25 + 0.8 * j.h) * u ** 0.8,
        rr = 0.05 + 0.24 * u;
      if (s < 1.6 || Math.abs(x) + rr > 1.76 || y > 0.9 * tall(j, s) + 0.5) continue;
      c.fillStyle = rg(c, x, -y, 0, rr, [[0, `rgba(58,24,18,${0.13 * Math.sin(Math.PI * u)})`], [0.6, `rgba(40,18,16,${0.06 * Math.sin(Math.PI * u)})`], [1, 'rgba(30,14,14,0)']]);
      c.fillRect(x - rr, -y - rr, 2 * rr, 2 * rr);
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
        al = 0.62 * Math.min(1, k * 6) * (1 - soft(0.65, 1, k)),
        lit = [58 + 215 * red, 40 + 92 * red, 40 + 26 * red],
        dark = [20 + 60 * red, 14 + 12 * red, 18 + 6 * red];
      puff(c, x, -y, 1.15 * r, { kind: p * 14, alpha: al, lit, dark, light: [-0.25 * Math.sign(x + 0.01) * Math.min(1, Math.abs(x)), 1] });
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
  /** view: the way the camera looks over the ground, [x, z], length 1; near, far: only what lies that far before the eye along it */
  thing: (c: C2, { s = -1, eye = [0, 0, 0], at = [0, 0, 0], unit = 1, lines = [], view = [0, -1], near = 0.3, far = 1e3 }: any) => {
    if (s <= 0) return;
    const deep = (p: number[]) => (p[0] - eye[0]) * view[0] + (p[2] - eye[2]) * view[1],
      put = (p: number[]): [number, number, number] => {
        const k = deep(at) / Math.max(0.1, deep(p)),
          q = [0, 1, 2].map((i) => eye[i] + (p[i] - eye[i]) * k - at[i]);
        return [(-q[0] * view[1] + q[2] * view[0]) / unit, -q[1] / unit, k / unit];
      };
    c.save();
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
      // both banks, seen from the eye: [place on the middle line, across, half the width of the gap]; between two points of the line
      // the edge breaks three times more, each bank in its own way
      const M: { x: number; y: number; ax: number; ay: number; w: number; l: number; r: number }[] = [];
      for (let i = 0; i < q.length; i++) {
        const within = (j: number) => q[j] && deep(q[j]) >= near && deep(q[j]) <= far;
        if (!within(i) && !((within(i - 1) || within(i + 1)) && deep(q[i]) > 0.1)) continue; // what lies behind somebody and what lies before him are cards of their own
        const a = put(q[Math.max(0, i - 1)]),
          b = put(q[Math.min(q.length - 1, i + 1)]),
          [x, y, m] = put(q[i]),
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        // the ground lies flat: across the picture a crack keeps its width, in depth it shrinks
        M.push({ x, y, ax: -(b[1] - a[1]) / l, ay: ((b[0] - a[0]) / l) * 0.45, w: Math.max(0.0015, wide(i) * m * (0.75 + 0.5 * h1(i * 3.3 + p.length))), l: 0, r: i });
      }
      if (M.length < 2) continue;
      const D: typeof M = [];
      for (let i = 0; i < M.length - 1; i++)
        for (let j = 0; j < 4; j++) {
          const u = j / 4,
            e = (v: number, o: number) => v + (o - v) * u,
            [A, Z] = [M[i], M[i + 1]],
            id = A.r * 4 + j;
          D.push({ x: e(A.x, Z.x), y: e(A.y, Z.y), ax: e(A.ax, Z.ax), ay: e(A.ay, Z.ay), w: e(A.w, Z.w), l: 0.34 * (h1(id * 1.7) - 0.5), r: 0.34 * (h1(id * 2.9 + 5) - 0.5) });
        }
      const strip = (grow: number, rough: number) => {
        c.beginPath();
        D.forEach((d, i) => {
          const w = d.w * (grow + rough * d.l);
          i ? c.lineTo(d.x + d.ax * w, d.y + d.ay * w) : c.moveTo(d.x + d.ax * w, d.y + d.ay * w);
        });
        for (let i = D.length - 1; i >= 0; i--) {
          const d = D[i],
            w = d.w * (grow + rough * d.r);
          c.lineTo(d.x - d.ax * w, d.y - d.ay * w);
        }
        c.closePath();
      };
      const px = c.getTransform().a,
        flick = 0.93 + 0.07 * Math.sin(s * 23);
      // its light on the ground, the broken black rim, then the melt: from dark red at the bank to yellow in the middle
      c.globalCompositeOperation = 'source-over';
      c.filter = `blur(${(0.05 * px).toFixed(1)}px)`;
      strip(4.2, 0);
      c.fillStyle = heat(0.3, 0.16);
      c.fill();
      c.filter = 'none';
      strip(1.75, 1.6);
      c.fillStyle = 'rgba(22,10,9,.92)';
      c.fill();
      strip(1.32, 1.3);
      c.fillStyle = 'rgba(70,16,8,.95)';
      c.fill();
      for (let k = 0; k <= 9; k++) {
        const u = k / 9;
        strip(1.05 - 0.82 * u, 1 - 0.8 * u);
        c.fillStyle = heat((0.12 + 0.78 * u ** 0.8) * flick, 1);
        c.fill();
      }
      // crusts that swim on it: dark plates with a glowing edge, drifting along
      for (let i = 0; i < D.length - 1; i++) {
        if (h1(i * 5.1 + p.length) > 0.42) continue;
        const d = D[i],
          o = (h1(i * 2.3) > 0.5 ? 1 : -1) * (0.3 + 0.5 * h1(i * 4.9)), // most of them hang near the banks
          r = d.w * (0.2 + 0.42 * h1(i * 7.7) ** 2),
          x = d.x + d.ax * d.w * o + 0.1 * d.w * Math.sin(s * 2.1 + i),
          y = d.y + d.ay * d.w * o;
        if (r * px < 1) continue;
        c.beginPath();
        for (let j = 0; j < 5; j++) {
          // long and jagged, along the stream
          const a = j * 1.257 + h1(i * 1.3 + j * 2.1) * 0.9,
            R = r * (0.6 + 0.8 * h1(i * 3 + j * 7)),
            [u, v] = [Math.cos(a) * R * 1.7, Math.sin(a) * R * 0.75],
            X = x + d.ay * 2.2 * u + d.ax * v,
            Y = y - d.ax * u * 0.8 + d.ay * v;
          j ? c.lineTo(X, Y) : c.moveTo(X, Y);
        }
        c.closePath();
        c.fillStyle = 'rgba(58,16,10,.9)';
        c.fill();
        c.lineWidth = r * 0.22;
        c.strokeStyle = heat(0.42, 0.9);
        c.stroke();
      }
    }
    c.restore();
  },
};

/** a foot comes down in a puddle; now.s = seconds since then. The water stands up like a crown, breaks into drops, and they fall back */
export const splash: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c: C2, { s = -1, way = 0 }: any) => {
    if (s < 0 || s > 0.55) return;
    s = Math.max(s, 0.035); // it has already left the ground on its first frame
    const G = 9.81 * 2, // figure units: one is half a metre
      fade = 1 - soft(0.4, 0.55, s);
    c.save();
    c.lineJoin = 'round';
    // rings that run outward on the water
    for (const k of [0, 0.09]) {
      const r = 0.2 + 2.6 * Math.max(0, s - k);
      c.beginPath();
      c.ellipse(0, -0.01, r, r * 0.16, 0, 0, 7);
      c.lineWidth = 0.03;
      c.strokeStyle = `rgba(214,232,250,${0.7 * fade * (1 - s / 0.55)})`;
      c.stroke();
    }
    // tongues of the crown, then drops; `way`: he runs on, so more of it flies to that side
    for (let i = 0; i < 60; i++) {
      const q = h1(i * 3.7),
        w = h1(i * 9.1 + 2),
        side = (i / 59 - 0.5) * 2,
        vx = side * (1.5 + 2.6 * q) + way * 1.1,
        vy = (2.6 + 4.4 * w) * (1 - 0.45 * Math.abs(side)),
        x = side * 0.24 + vx * s,
        y = vy * s - (G / 2) * s * s,
        r = (0.012 + 0.032 * h1(i * 5.3) ** 2) * (1 - 0.6 * s);
      if (y < -0.01) continue;
      const vyNow = vy - G * s,
        a = Math.atan2(-vyNow, vx),
        long = 1 + 0.16 * Math.hypot(vx, vyNow);
      c.save();
      c.translate(x, -y);
      c.rotate(a);
      c.beginPath();
      c.ellipse(0, 0, r * long, r, 0, 0, 7);
      c.fillStyle = `rgba(196,222,246,${0.95 * fade})`;
      c.fill();
      c.lineWidth = 0.007;
      c.strokeStyle = `rgba(24,30,54,${0.85 * fade})`;
      c.stroke();
      c.beginPath();
      c.arc(r * 0.3, -r * 0.35, r * 0.32, 0, 7);
      c.fillStyle = `rgba(255,255,255,${fade})`;
      c.fill();
      c.restore();
    }
    c.restore();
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
      if (!p) continue;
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
