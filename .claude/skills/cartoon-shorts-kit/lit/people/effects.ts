/** What people hold and what moves by itself: irons, lantern, magnifying glass, field glasses, bowl of soup; drops, steam, wind, fire, snow, shards. A thing that moves by itself is a `Who` in CAST with `thing`. */
import { VIEW, bowlPicture, dropPicture, flamePicture } from './real.js';
import { brush, C2, Face, Held, INK, lg, line, Pose, rg, shape, Who } from './draw';

export type V3 = [number, number, number];
// ---------- what they hold ----------
/** rust over steel: k = 0..1 */
const steel = (k: number, a: string, b: string) => {
  const h = (q: string) => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16)),
    [x, y] = [h(a), h(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
};
/** a broad steel band across a wrist; `chain` draws the links to the other wrist: a number (straight to the right) or where that hand is */
export const cuff = (tilt: number, chain: number | [number, number] = 0, rust = 0, loose = 0, floor = 9) => (c: C2) => {
  const link = (x: number, y: number, ang: number, i: number) => {
    c.beginPath();
    c.ellipse(x, y, 0.052, i % 2 ? 0.012 : 0.034, ang, 0, 7);
    c.lineWidth = 0.056;
    c.strokeStyle = INK;
    c.stroke();
    c.lineWidth = 0.02;
    c.strokeStyle = steel(rust, '#8f98aa', '#b5622a');
    c.stroke();
  };
  const [X, Y] = typeof chain == 'number' ? [chain, 0] : chain;
  if (chain) {
    // a chain has one length: the closer the hands, the deeper it hangs
    const L = 0.98,
      D = Math.hypot(X, Y),
      sag = 0.61 * Math.sqrt(Math.max(0.004, L * L - Math.min(D, L) ** 2)),
      at = (u: number) => [X * u, Math.min(floor, Y * u + 4 * sag * u * (1 - u) + 0.02)], // what is too long lies on the floor
      n = 11;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        [x, y] = at(u),
        [p, q] = at(u + 0.03);
      link(x, y, Math.atan2(q - y, p - x), i);
    }
  }
  for (let i = 0; i < loose; i++) link(0.02 * Math.sin(i * 2), 0.03 + i * 0.075, Math.PI / 2, i); // what is left of a broken one
  c.save();
  c.rotate(tilt);
  shape(c, () => c.roundRect(-0.125, -0.24, 0.25, 0.15, 0.035), lg(c, -0.12, 0, 0.12, 0, [[0, steel(rust, '#eef2f8', '#e0954e')], [0.4, steel(rust, '#aab3c4', '#b5622a')], [1, steel(rust, '#5b6376', '#6a3218')]]), 0.034);
  brush(c, [-0.085, -0.2], [-0.08, -0.16], [-0.085, -0.125], 0.022, `rgba(255,255,255,${0.9 - 0.7 * rust})`, 0.4);
  shape(c, () => c.arc(0.045, -0.165, 0.024, 0, 7), INK, 0);
  shape(c, () => c.rect(0.036, -0.165, 0.018, 0.045), INK, 0);
  c.restore();
};
/** both irons on the wrists of a pose, with the chain between them */
export const irons = (P: Pose, rust = 0, broken = false, front = true): Held[] => [
  { side: 'R', ang: 0, front, draw: cuff(P.handR[1] > 1.8 ? 0 : -0.9, broken ? 0 : [P.handL[0] - P.handR[0], P.handR[1] - P.handL[1]], rust, broken ? 4 : 0, P.handR[1] - 0.09) },
  { side: 'L', ang: 0, front, draw: cuff(P.handL[1] > 1.8 ? 0 : 0.9, 0, rust, broken ? 3 : 0) },
];
/** a magnifying glass; what is behind it is his own eye, five times as large */
export const glass = (c: C2) => {
  shape(c, () => c.roundRect(-0.12, -0.035, 0.3, 0.07, 0.03), '#a5502a', 0.028);
  const x = 0.4;
  shape(
    c,
    () => c.arc(x, 0, 0.225, 0, 7),
    rg(c, x - 0.06, -0.06, 0.02, 0.24, [
      [0, '#ffffff'],
      [0.7, '#eef6ff'],
      [1, '#bcd3ea'],
    ]),
    0.03,
  );
  shape(c, () => c.arc(x, 0, 0.17, 0, 7), '#ffffff', 0.024);
  shape(c, () => c.arc(x + 0.035, 0.035, 0.066, 0, 7), INK, 0);
  shape(c, () => c.arc(x + 0.012, 0.012, 0.02, 0, 7), '#ffffff', 0);
  c.beginPath();
  c.arc(x, 0, 0.225, 0, 7);
  c.lineWidth = 0.078;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 0.042;
  c.strokeStyle = '#f2c02e';
  c.stroke();
};
/** field glasses, seen from the front, held with the right hand */
export const binoculars = (c: C2) => {
  c.save();
  c.translate(0.2, 0);
  shape(c, () => c.roundRect(-0.08, -0.06, 0.16, 0.12, 0.02), '#3b3440', 0.028);
  for (const s of [-1, 1]) {
    const x = s * 0.155;
    shape(
      c,
      () => c.arc(x, 0, 0.15, 0, 7),
      rg(c, x - 0.05, -0.06, 0.02, 0.17, [
        [0, '#8a7f92'],
        [1, '#332c38'],
      ]),
      0.034,
    );
    shape(
      c,
      () => c.arc(x, 0, 0.1, 0, 7),
      rg(c, x - 0.03, -0.04, 0.01, 0.12, [
        [0, '#d9f3ff'],
        [0.5, '#6fb6e2'],
        [1, '#24557f'],
      ]),
      0.024,
    );
    brush(c, [x - 0.06, 0.0], [x - 0.05, -0.06], [x + 0.01, -0.066], 0.022, '#ffffff', 0.3);
  }
  c.restore();
};
/** a lantern at the end of the arm */
export const lantern = (c: C2) => {
  c.save();
  c.translate(0, 0.02);
  line(
    c,
    [
      [0, 0],
      [0, 0.1],
    ],
    0.03,
  );
  shape(c, () => c.roundRect(-0.13, 0.1, 0.26, 0.06, 0.02), '#d8412f', 0.03);
  shape(
    c,
    () => c.roundRect(-0.105, 0.16, 0.21, 0.24, 0.03),
    rg(c, 0, 0.29, 0.01, 0.17, [
      [0, '#fffbe0'],
      [0.5, '#ffd766'],
      [1, '#f29a2b'],
    ]),
    0.03,
  );
  for (const x of [-0.045, 0.045])
    line(
      c,
      [
        [x, 0.17],
        [x, 0.39],
      ],
      0.014,
    );
  shape(c, () => c.roundRect(-0.13, 0.4, 0.26, 0.06, 0.02), '#d8412f', 0.03);
  c.restore();
};

export type Actor = {
  w: Who;
  p: V3;
  s?: number;
  glow?: number; // gives its own light: how bright; nothing in the scene lights it or gets a shadow of it
  flat?: boolean; // lies on the ground (a crack, a puddle's rim): the camera's motion blurs it as it blurs the ground
  dim?: number;
  flip?: boolean;
  pose: Pose;
  face: Face;
  held?: Held[];
  over?: string;
  y0?: number;
  order?: number;
  shadow?: boolean;
};

// ---------- the soup ----------
const G = 9.81 / 0.5; // gravity in figure units: half a metre each
const drip = (c: C2, x: number, y: number, r: number, long = 0, kind = 'soup') => {
  // a falling drop is a ball, a little longer the faster it is
  const w = r * (1 - 0.22 * long),
    h = r * (1 + 0.5 * long);
  c.drawImage(dropPicture(kind), x - w, y - h, 2 * w, 2 * h);
};
/** steam: thin veils that rise, wander, spread and are gone */
const steam = (c: C2, t: number, much = 1) => {
  for (let i = 0; i < 16; i++) {
    const u = (t * 0.5 + i * 0.381) % 1,
      s = Math.sin(i * 7.1),
      x = 0.17 * s + 0.07 * Math.sin(u * 5 + i) * (0.4 + u),
      y = -0.22 - 0.66 * u,
      r = 0.05 + 0.12 * u,
      g = rg(c, x, y, 0, r, [[0, `rgba(255,255,255,${0.17 * much * Math.sin(Math.PI * u) ** 1.2})`], [1, 'rgba(255,255,255,0)']]);
    c.fillStyle = g;
    c.save();
    c.translate(x, y);
    c.rotate(0.6 * s);
    c.scale(0.62, 1.5);
    c.translate(-x, -y);
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.restore();
  }
};
/**
 * A lacquer bowl of miso soup in the hand, a real one (people/real.js): `full` = 0..1; `tip` leans it (radians, > 0 to
 * the right), the soup stays level and stands at the lower lip; `drink` = 0..1 turns it up to the mouth.
 */
export const bowl =
  (full: number, t = 0, tip = 0, drink = 0) =>
  (c: C2) => {
    const px = Math.hypot(c.getTransform().a, c.getTransform().b) * 2 * VIEW,
      n = Math.min(1280, Math.max(256, Math.ceil(px / 128) * 128));
    c.drawImage(bowlPicture(n, { full, tip, drink, t }), -VIEW, -VIEW - 0.02, 2 * VIEW, 2 * VIEW);
    if (full > 0.3 && Math.abs(tip) < 0.25 && drink < 0.2) steam(c, t);
  };
/** the same bowl on its own, not in a hand: act() says where it is */
export const soup: Who = { look: { seed: 1 }, body: () => {}, thing: (c, { t = 0 }) => bowl(1, t)(c) };
/** how long a fall of `h` figure units lasts */
export const fallTime = (h: number) => Math.sqrt((2 * h) / G);
/** soup drips from the height `from` on the iron at the height `to`; `times` = when each drop lets go of the lip */
export const drops: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c, { times = [], t = 0, from = 1.4, to = 0.5, x = 0, r = 0.036 }) => {
    const T = fallTime(from - to);
    for (const [n, a] of (times as number[]).entries()) {
      const s = t - a;
      if (s >= -0.3 && s < 0) drip(c, x, -from + r * (0.2 + 0.8 * (1 + s / 0.3)), r * Math.cbrt(1 + s / 0.3), 0.5 * (1 + s / 0.3)); // it fills, hanging
      if (s >= 0 && s < T) drip(c, x, -from + r + (G / 2) * s * s, r, Math.min(1, (G * s) / 9));
      const v = s - T;
      if (v >= 0 && v < 0.5)
        for (let i = 0; i < 9; i++) {
          // the splash: every droplet flies its own parabola and ends where it lands
          const q = Math.abs(Math.sin(i * 12.9 + n * 7.7) * 43758.5) % 1,
            vx = (i - 4) * 0.42 + (q - 0.5) * 0.4,
            vy = 2.2 + 2.0 * q - 0.18 * Math.abs(i - 4),
            y = vy * v - (G / 2) * v * v;
          if (y > -(to - 0.06)) drip(c, x + vx * v, -to - y, r * (0.22 + 0.3 * q));
        }
    }
  },
};
/** cold wind that comes in at the window: thin snow that drifts through the air; amount = 0..1 */
export const wind: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c, { amount = 0, t = 0 }) => {
    if (amount <= 0) return;
    for (let i = 0; i < 90; i++) {
      const q = Math.abs(Math.sin(i * 78.2) * 43758.5) % 1,
        p = Math.abs(Math.sin(i * 31.7) * 24634.6) % 1,
        u = (t * (0.42 + 0.3 * q) + p) % 1,
        x = 1.3 - 2.6 * u,
        y = -1.7 + 1.5 * p + 0.55 * u * (0.5 + q) + 0.05 * Math.sin(u * 9 + i),
        r = 0.005 + 0.006 * q;
      if (y > -0.06) continue; // it has come down
      const g = c.createRadialGradient(x, y, 0, x, y, r), // seen from close by a flake is a soft speck, not a disc
        a = amount * Math.sin(Math.PI * u);
      g.addColorStop(0, `rgba(255,255,255,${0.75 * a})`);
      g.addColorStop(0.35, `rgba(250,253,255,${0.42 * a})`);
      g.addColorStop(1, 'rgba(245,250,255,0)');
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fillStyle = g;
      c.fill();
    }
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.55 + i * 0.27) % 1,
        x = 1.2 - 2.2 * u,
        y = -1.25 + 0.28 * i + 0.25 * u;
      brush(c, [x + 0.35, y - 0.09], [x + 0.06, y - 0.07 + 0.03 * Math.sin(u * 8)], [x - 0.22, y + 0.04], 0.016, `rgba(235,246,255,${0.22 * amount * Math.sin(Math.PI * u)})`, 0.05);
    }
  },
};
/** the iron gives way: flakes of rust and bits of iron, thrown up, falling, bouncing once, lying still; s = seconds since */
export const shards: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c, { s = -1, from = 0.4 }) => {
    if (s < 0) return;
    for (let i = 0; i < 26; i++) {
      const q = Math.abs(Math.sin(i * 12.9) * 43758.5) % 1,
        p = Math.abs(Math.sin(i * 47.3) * 24634.6) % 1,
        a = -0.2 + 3.5 * p,
        v = 1.6 + 3.6 * q,
        vx = Math.cos(a) * v * 0.62,
        vy = Math.sin(a) * v + 0.6,
        size = 0.014 + 0.04 * q * q;
      // up and down to the floor; one low bounce with a third of the speed
      const land = (vy + Math.sqrt(vy * vy + 2 * G * from)) / G,
        vb = 0.3 * Math.sqrt(vy * vy + 2 * G * from),
        b = Math.min(s - land, (2 * vb) / G);
      const x = s < land ? vx * s : vx * land + vx * 0.4 * b,
        y = s < land ? from + vy * s - (G / 2) * s * s : Math.max(0, vb * b - (G / 2) * b * b);
      c.save();
      c.translate(x, -y - size * 0.5);
      c.rotate(i + (s < land ? s : land + b * 0.4) * (6 + 9 * q));
      shape(c, () => (c.moveTo(-size, -size * 0.7), c.lineTo(size * 1.3, -size * 0.5), c.lineTo(size * 0.8, size * 0.8), c.lineTo(-size * 0.8, size * 0.6)), ['#b5622a', '#7a3a18', '#d58a45', '#55505a'][i % 4], 0.008, '#3a1c0c');
      c.restore();
    }
    // dust of rust hangs in the air for a moment
    if (s < 0.8)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9,
          R = 0.12 + 0.5 * (1 - Math.exp(-4 * s));
        const x = Math.cos(a) * R * 0.8,
          y = -from - 0.1 - Math.abs(Math.sin(a)) * R * 0.5,
          r = 0.17 + 0.3 * s,
          g = c.createRadialGradient(x, y, 0, x, y, r), // soft to its edge, as dust is
          k = 0.2 * (1 - s / 0.8);
        for (const [u, v] of [[0, 1], [0.35, 0.72], [0.7, 0.2], [1, 0]]) g.addColorStop(u, `rgba(190,116,62,${k * v})`);
        c.fillStyle = g;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
  },
};
/** the flames of a camp fire, a fluid simulation, and sparks that ride on the hot air; the wood and the stones stand in the scene */
export const fire: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c, { t = 0 }) => {
    const s = Math.max(0, t);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.drawImage(flamePicture(s), -0.95, -3.1, 1.9, 3.14);
    c.scale(-1, 1);
    c.drawImage(flamePicture(s + 0.9), -0.8, -2.55, 1.6, 2.6);
    c.restore();
    for (let i = 0; i < 26; i++) {
      const q = Math.abs(Math.sin(i * 12.9) * 43758.5) % 1,
        p = Math.abs(Math.sin(i * 47.3) * 24634.6) % 1,
        u = (t * (0.5 + 0.35 * q) + p) % 1,
        x = (q - 0.5) * 0.7 + 0.35 * Math.sin(u * 6 + i) * u + 0.25 * u * (p - 0.5),
        y = -0.35 - 3.2 * u,
        r = 0.012 * (1 - 0.6 * u),
        a = Math.min(1, 1.6 * (1 - u));
      const g = rg(c, x, y, 0, r * 2.6, [[0, `rgba(255,236,170,${a})`], [0.35, `rgba(255,150,40,${0.9 * a})`], [1, 'rgba(255,70,0,0)']]);
      c.fillStyle = g;
      c.fillRect(x - 0.04, y - 0.04, 0.08, 0.08);
    }
  },
};
/** snow thrown up by somebody who falls into it: clumps and powder on their own parabolas; s = seconds since, dir = where he slides */
export const snowburst: Who = {
  look: { seed: 1 },
  body: () => {},
  plain: true,
  thing: (c, { s = -1, dir = -1, reach = 1 }) => {
    if (s < 0) return;
    for (let i = 0; i < 170; i++) {
      const q = Math.abs(Math.sin(i * 12.9) * 43758.5) % 1,
        p = Math.abs(Math.sin(i * 47.3) * 24634.6) % 1,
        late = 0.12 * p,
        v = s - late;
      if (v < 0) continue;
      const vx = (dir * (0.6 + 2.6 * p) + (q - 0.5) * 2.4) * reach,
        vy = (1.4 + 4.6 * q * q) * (0.6 + 0.4 * reach),
        drag = (1 - Math.exp(-1.6 * v)) / 1.6,
        x = dir * 1.1 * (p - 0.5) * 1.6 + vx * drag,
        y = Math.max(0, 0.06 + vy * drag - (G / 2) * v * v * 0.8),
        r = (0.014 + 0.085 * p * p * q) * (y > 0 ? 1 : 0.8);
      c.beginPath();
      for (let k = 0; k <= 8; k++) {
        const a = (k / 8) * 6.2832 + i;
        c.lineTo(x + Math.cos(a) * r * (0.8 + 0.4 * Math.abs(Math.sin(k * 5 + i))), -y - r + Math.sin(a) * r * (0.75 + 0.3 * Math.abs(Math.sin(k * 3 + i))));
      }
      c.closePath();
      c.fillStyle = lg(c, x - r, -y - 2 * r, x + r, -y, [[0, '#ffffff'], [0.6, '#e6eefb'], [1, '#a9bddd']]);
      c.fill();
    }
    // powder hangs a little longer than the clumps
    for (let i = 0; i < 22; i++) {
      const p = Math.abs(Math.sin(i * 47.3) * 24634.6) % 1,
        q = Math.abs(Math.sin(i * 12.9) * 43758.5) % 1,
        k = 1 - Math.exp(-5 * s),
        x = dir * (p * 2.0 - 0.5) * k * reach,
        y = 0.12 + (0.2 + 0.8 * q) * k * reach - 0.3 * s * s,
        r = 0.12 + 0.34 * k * (0.5 + 0.5 * p),
        a = 0.3 * Math.exp(-2.3 * s) * Math.min(1, s * 20);
      c.fillStyle = rg(c, x, -y, 0, r, [[0, `rgba(246,250,255,${a})`], [0.6, `rgba(236,243,255,${a * 0.5})`], [1, 'rgba(236,243,255,0)']]);
      c.fillRect(x - r, -y - r, 2 * r, 2 * r);
    }
  },
};
