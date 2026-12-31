/**
 * The head: a hand-drawn ball that is never quite round, ink that is thin on the crown and heavy under the chin, a soft lilac turn at its edge,
 * cut slabs for the brows, and hair or a cap that sits high and is no wider than the head.
 * The origin is the middle of the head, its width is 1, y points down.
 */
import { brush, C2, drop, Face, lg, LIGHT, line, P2, shape, STYLE } from './draw';
export const LINE = '#211822';
type Hat = { up?: number; tilt?: number; gone?: boolean; flop?: P2 } | undefined;
/** where the tips of ruffled hair are when nothing moves them, seen from the middle of the head */
export const FLOP: P2 = [0.16, -0.74];
export type Hair = { col: string; hi: string; dark: string };
export type Look = {
  seed: number;
  tilt?: number;
  skin?: string;
  hair?: Hair;
  cap?:
    | 'dome'
    | 'police'
    | 'beanie'
    | 'bowler'
    | 'top'
    | 'straw'
    | 'souwester'
    | 'scarf'
    | 'bun'
    | 'crop'
    | 'ghutra' // the Arab headcloth, held by a black cord; plain, or chequered in the colour `band`
    | 'hijab'
    | 'kufi' // a low round cap; `band` is its embroidery
    | 'tarboosh' // the red felt hat with a tassel
    | 'turban'; // wound cloth round a cap in the colour `band`
  capCol?: [string, string, string];
  band?: string;
  badge?: 'star' | 'anchor';
  agal?: boolean; // false: the headcloth without its cord
  stache?: 'curl' | 'bushy' | 'pencil';
  stubble?: boolean;
  beard?: 'short' | 'full' | 'long'; // in the colour of `hair`
  lash?: boolean;
  glasses?: string; // round spectacles, the colour of their frame
  ruffled?: boolean; // with cap 'crop': locks that stand up from sleep; pose.hat.flop moves their tips
};

const TAU = Math.PI * 2,
  h1 = (n: number) => {
    const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
    return x - Math.floor(x);
  };
// every 15 degrees, clockwise from the right cheek
const SHAPE = [
  1.0, 0.995, 0.99, 0.985, 0.972, 0.958, 0.968, 1.015, 1.035, 1.006, 0.978, 0.982, 1.0, 0.975, 0.943, 0.918, 0.898, 0.882, 0.873,
  0.882, 0.912, 0.955, 0.987, 1.0,
];
const INKW = [
  0.034, 0.044, 0.054, 0.064, 0.072, 0.079, 0.08, 0.071, 0.059, 0.049, 0.042, 0.036, 0.031, 0.028, 0.027, 0.028, 0.028, 0.028,
  0.028, 0.027, 0.027, 0.027, 0.028, 0.03,
];
const at = (T: number[], a: number) => {
  const n = T.length,
    u = ((((a / TAU) % 1) + 1) % 1) * n,
    i = Math.floor(u),
    t = u - i,
    p = (k: number) => T[(i + k + n) % n],
    A = p(-1),
    B = p(0),
    C = p(1),
    D = p(2);
  return B + 0.5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - D + t * (3 * (B - C) + D - A)));
};
const rad = (a: number, sd: number) => 0.5 * at(SHAPE, a) + 0.0035 * Math.sin(3 * a + sd * 5) + 0.0025 * Math.sin(5 * a + sd * 3);
const ball = (c: C2, sd: number, ink = 0, grow = 0, ox = 0, oy = 0, a0 = 0, a1 = TAU, first = true) => {
  const n = 140;
  for (let i = 0; i <= n; i++) {
    const a = a0 + (i / n) * (a1 - a0),
      r = rad(a, sd) + ink * at(INKW, a) + grow,
      x = Math.cos(a) * r + ox,
      y = Math.sin(a) * r + oy;
    i || !first ? c.lineTo(x, y) : c.moveTo(x, y);
  }
};
const px = (c: C2) => {
  const m = c.getTransform();
  return Math.hypot(m.a, m.b);
};
const soft = (c: C2, r: number, f: () => void) => {
  c.save();
  c.filter = `blur(${Math.max(0.3, r * px(c))}px)`;
  f();
  c.restore();
};
/** a stroke with cut ends, a little fuller in its middle */
export function blade(c: C2, a: P2, m: P2, b: P2, w0: number, w1: number, col = LINE, mid = 1.18) {
  const N = 18,
    L: P2[] = [],
    R: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      u = 1 - t,
      x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0],
      y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1],
      dx = u * (m[0] - a[0]) + t * (b[0] - m[0]),
      dy = u * (m[1] - a[1]) + t * (b[1] - m[1]),
      l = Math.hypot(dx, dy) || 1,
      h = ((w0 + (w1 - w0) * t) / 2) * (1 + (mid - 1) * Math.sin(Math.PI * t));
    L.push([x - (dy / l) * h, y + (dx / l) * h]);
    R.push([x + (dy / l) * h, y - (dx / l) * h]);
  }
  c.beginPath();
  c.moveTo(...L[0]);
  L.forEach((p) => c.lineTo(...p));
  R.reverse().forEach((p) => c.lineTo(...p));
  c.closePath();
  c.fillStyle = col;
  c.fill();
  c.lineWidth = 0.007;
  c.lineJoin = 'round';
  c.strokeStyle = col;
  c.stroke();
}
const stroke = (c: C2, f: () => void, w: number, col = LINE) => {
  c.beginPath();
  f();
  c.lineWidth = w;
  c.strokeStyle = col;
  c.lineCap = c.lineJoin = 'round';
  c.stroke();
};

function features(c: C2, f: Face, k: Look) {
  const dx = f.dx ?? 0.06,
    L = f.look ?? [0, 0],
    bu = f.browUp ?? 0,
    br = f.brow ?? 0,
    ring = f.eyes === 'ring',
    ex = ring ? 0.142 : 0.13,
    ey = (ring ? 0.012 : 0.0) + (f.dy ?? 0);
  c.save();
  c.translate(dx, 0);
  c.scale(1 - 0.13 * Math.abs(f.turn ?? 0), 1); // a face seen from the side is narrower, and stays on the head
  if (f.blush)
    for (const s of [-1, 1])
      soft(c, 0.016, () => {
        c.beginPath();
        c.ellipse(s * 0.245, ey + 0.115, 0.062, 0.036, 0, 0, 7);
        c.fillStyle = 'rgba(246,150,156,0.62)';
        c.fill();
      });
  if (k.stubble)
    for (let i = 0; i < 22; i++) {
      const a = 0.45 + (i / 21) * 2.2,
        r = 0.33 + 0.05 * h1(i);
      c.beginPath();
      c.arc(Math.cos(a) * r - dx * 0.4, Math.sin(a) * r + 0.045, 0.006 + 0.003 * h1(i + 9), 0, 7);
      c.fillStyle = 'rgba(96,74,92,0.6)';
      c.fill();
    }
  for (const s of [-1, 1]) {
    const x = s * ex,
      up = s > 0 ? -0.004 : 0.004;
    c.save();
    c.translate(x, ey + up);
    if (f.eyes === 'lid' || f.eyes === 'side') {
      const q = (f.eyes === 'side' ? 0.6 : L[0]) * 0.022;
      c.save();
      c.beginPath();
      c.rect(-0.2, 0, 0.4, 0.3);
      c.clip();
      c.beginPath();
      c.ellipse(q, 0.04, 0.0465, 0.074, 0, 0, 7);
      c.fillStyle = LINE;
      c.fill();
      c.restore();
      blade(c, [-0.098, 0.003], [0, -0.009], [0.098, -0.002], 0.027, 0.027);
    } else if (f.eyes === 'open') {
      c.beginPath();
      c.ellipse(L[0] * 0.012, L[1] * 0.012, 0.043, 0.066, 0.05, 0, 7);
      c.fillStyle = LINE;
      c.fill();
    } else if (ring) {
      c.beginPath();
      c.arc(0, 0, 0.112, 0, 7);
      c.fillStyle = '#fffdf9';
      c.fill();
      c.lineWidth = 0.028;
      c.strokeStyle = LINE;
      c.stroke();
      c.beginPath();
      c.arc(L[0] * 0.034, L[1] * 0.034, 0.034, 0, 7);
      c.fillStyle = LINE;
      c.fill();
    } else if (f.eyes === 'happy') {
      stroke(
        c,
        () => {
          c.moveTo(-0.08, 0.034);
          c.bezierCurveTo(-0.058, -0.056, 0.048, -0.062, 0.082, 0.032);
        },
        0.033,
      );
      if (k.lash)
        for (const q of [0, 1])
          blade(
            c,
            [s * (0.074 - q * 0.016), 0.008 - q * 0.024],
            [s * 0.1, -0.006 - q * 0.022],
            [s * (0.122 - q * 0.014), -0.012 - q * 0.036],
            0.017,
            0.008,
          );
    } else
      stroke(
        c,
        () => {
          c.moveTo(-0.08, 0);
          c.quadraticCurveTo(0, 0.018, 0.08, 0);
        },
        0.028,
      );
    c.restore();
    const by = ey - (ring ? 0.176 : 0.118) - bu * 0.034 - (s > 0 ? 0.03 : 0),
      t = br * 0.04; // cut slabs, one always higher than the other
    blade(
      c,
      [x - s * 0.082, by + 0.004 - t],
      [x + s * 0.004, by - 0.04],
      [x + s * 0.084, by + 0.014 + t],
      0.036,
      0.029,
      LINE,
      1.32,
    );
  }
  if (k.glasses) {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(s * 0.15, ey + 0.012, 0.142, 0, 7);
      c.fillStyle = 'rgba(214,236,250,0.22)';
      c.fill();
      c.lineWidth = 0.046;
      c.strokeStyle = LINE;
      c.stroke();
      c.lineWidth = 0.022;
      c.strokeStyle = k.glasses;
      c.stroke();
      stroke(c, () => (c.moveTo(s * 0.15 - 0.07, ey - 0.055), c.lineTo(s * 0.15 - 0.025, ey - 0.09)), 0.02, 'rgba(255,255,255,.9)');
      stroke(c, () => (c.moveTo(s * 0.29, ey + 0.0), c.lineTo(s * 0.4, ey - 0.03)), 0.03);
    }
    stroke(c, () => (c.moveTo(-0.016, ey + 0.002), c.quadraticCurveTo(0, ey - 0.02, 0.016, ey + 0.002)), 0.034);
  }
  const y = 0.215,
    DARK = '#3a161e',
    Z = k.stache ? y + 0.086 : y + 0.004; // where a speaking mouth begins: below a moustache
  /** a mouth one looks into: the tongue lies at height `low`, a row of teeth hangs `teeth` deep from the upper lip */
  const open = (P: () => void, tongue: number, low = 0.215 + 0.118, teeth = 0) => {
    c.save();
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = DARK;
    c.fill();
    c.clip();
    if (tongue) {
      c.beginPath();
      c.ellipse(0.0, low, 0.078 * tongue, 0.046 * tongue, 0, 0, 7);
      c.fillStyle = '#e0566a';
      c.fill();
    }
    if (teeth) {
      c.fillStyle = '#fffdf8';
      c.fillRect(-0.2, Z - 0.06, 0.4, 0.04 + teeth);
    }
    c.restore();
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.027;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
  };
  const sy = k.stache ? y + 0.062 + (ring ? 0.028 : 0) : y + 0.01;
  switch (f.mouth) {
    case 'smirk':
      shape(
        c,
        () => {
          c.moveTo(-0.056, sy + 0.004);
          c.quadraticCurveTo(0.012, sy + 0.01, 0.058, sy - 0.026);
          c.quadraticCurveTo(0.052, sy + 0.034, 0.0, sy + 0.036);
          c.quadraticCurveTo(-0.036, sy + 0.032, -0.056, sy + 0.004);
        },
        LINE,
        0.01,
        LINE,
      );
      break;
    case 'line':
      c.beginPath();
      c.roundRect(-0.13, sy - 0.018, 0.26, 0.038, 0.019);
      c.fillStyle = LINE;
      c.fill();
      break;
    case 'grin':
    case 'teeth':
    case 'yum': {
      c.save();
      c.translate(0, y + 0.022);
      c.rotate(-0.05);
      const W = 0.225,
        H = 0.142,
        P = () => c.roundRect(-W / 2, -H / 2, W, H, 0.044);
      c.beginPath();
      P();
      c.fillStyle = '#fffdf8';
      c.fill();
      c.save();
      c.clip();
      for (let i = 1; i < 5; i++)
        line(
          c,
          [
            [-W / 2 + (i * W) / 5, -0.1],
            [-W / 2 + (i * W) / 5 + 0.003, 0.1],
          ],
          0.0135,
          LINE,
        );
      line(
        c,
        [
          [-0.2, -0.002],
          [0.2, 0.004],
        ],
        0.0135,
        LINE,
      );
      c.restore();
      c.beginPath();
      P();
      c.lineWidth = 0.03;
      c.strokeStyle = LINE;
      c.stroke();
      c.restore();
      break;
    }
    case 'laugh':
      open(() => {
        c.moveTo(-0.112, y - 0.03);
        c.quadraticCurveTo(0, y - 0.006, 0.116, y - 0.036);
        c.bezierCurveTo(0.118, y + 0.075, 0.062, y + 0.132, 0.002, y + 0.132);
        c.bezierCurveTo(-0.064, y + 0.13, -0.112, y + 0.075, -0.112, y - 0.03);
      }, 1);
      break;
    case 'O':
      open(() => {
        const Y = k.stache ? y + 0.108 : y + 0.02;
        c.moveTo(-0.088, Y + 0.012);
        c.bezierCurveTo(-0.075, Y - 0.05, -0.03, Y - 0.062, 0.012, Y - 0.06);
        c.bezierCurveTo(0.06, Y - 0.058, 0.09, Y - 0.035, 0.088, Y - 0.004);
        c.bezierCurveTo(0.08, Y + 0.045, 0.04, Y + 0.068, -0.004, Y + 0.066);
        c.bezierCurveTo(-0.05, Y + 0.062, -0.075, Y + 0.045, -0.088, Y + 0.012);
      }, 0);
      break;
    case 'o':
      shape(
        c,
        () => {
          c.moveTo(-0.04, sy + 0.022);
          c.quadraticCurveTo(-0.004, sy - 0.018, 0.04, sy + 0.016);
          c.quadraticCurveTo(0.02, sy + 0.034, -0.004, sy + 0.033);
          c.quadraticCurveTo(-0.028, sy + 0.034, -0.04, sy + 0.022);
        },
        LINE,
        0.008,
        LINE,
      );
      break;
    case 'say_m':
      stroke(c, () => (c.moveTo(-0.075, sy + 0.012), c.quadraticCurveTo(0, sy + 0.026, 0.078, sy + 0.004)), 0.032);
      break;
    case 'say_a':
      open(() => {
        c.moveTo(-0.092, Z - 0.026);
        c.quadraticCurveTo(0, Z - 0.05, 0.096, Z - 0.032);
        c.bezierCurveTo(0.112, Z + 0.05, 0.06, Z + 0.118, 0.002, Z + 0.118);
        c.bezierCurveTo(-0.058, Z + 0.116, -0.106, Z + 0.054, -0.092, Z - 0.026);
      }, 0.85, Z + 0.104);
      break;
    case 'say_e':
      open(() => {
        c.moveTo(-0.128, Z - 0.008);
        c.quadraticCurveTo(0, Z - 0.034, 0.132, Z - 0.016);
        c.bezierCurveTo(0.118, Z + 0.05, 0.06, Z + 0.066, 0.002, Z + 0.066);
        c.bezierCurveTo(-0.06, Z + 0.066, -0.116, Z + 0.054, -0.128, Z - 0.008);
      }, 0, 0, 0.036);
      break;
    case 'say_u':
      open(() => c.ellipse(0.002, Z + 0.022, 0.046, 0.05, 0, 0, 7), 0);
      break;
    case 'say_f':
      open(() => {
        c.moveTo(-0.086, Z - 0.004);
        c.quadraticCurveTo(0, Z - 0.026, 0.09, Z - 0.01);
        c.bezierCurveTo(0.08, Z + 0.036, 0.04, Z + 0.042, 0.002, Z + 0.042);
        c.bezierCurveTo(-0.04, Z + 0.042, -0.078, Z + 0.036, -0.086, Z - 0.004);
      }, 0, 0, 0.05);
      break;
    case 'wobble':
      stroke(
        c,
        () => {
          c.moveTo(-0.12, y + 0.03);
          c.quadraticCurveTo(-0.08, y - 0.05, -0.045, y + 0.005);
          c.quadraticCurveTo(-0.01, y + 0.045, 0.02, y - 0.005);
          c.quadraticCurveTo(0.06, y - 0.045, 0.12, y + 0.03);
        },
        0.032,
      );
      break;
    default:
      stroke(
        c,
        () => {
          c.moveTo(-0.07, y);
          c.quadraticCurveTo(0, y + 0.06, 0.07, y - 0.006);
        },
        0.03,
      );
  }
  if (k.stache) {
    const Y = y - 0.052 + (ring ? 0.03 : 0),
      H = k.hair ?? { col: '#5a3a28', hi: '#8c6246', dark: '#3a241a' };
    if (k.stache === 'curl')
      for (const s of [-1, 1]) {
        shape(
          c,
          () => {
            c.moveTo(0, Y - 0.02);
            c.bezierCurveTo(s * 0.045, Y - 0.066, s * 0.11, Y - 0.04, s * 0.155, Y - 0.006);
            c.bezierCurveTo(s * 0.185, Y + 0.012, s * 0.212, Y + 0.0, s * 0.214, Y - 0.026);
            c.lineTo(s * 0.246, Y - 0.022);
            c.bezierCurveTo(s * 0.25, Y + 0.036, s * 0.19, Y + 0.06, s * 0.135, Y + 0.046);
            c.bezierCurveTo(s * 0.08, Y + 0.03, s * 0.04, Y + 0.04, 0, Y + 0.022);
          },
          H.col,
          0.022,
          LINE,
        );
        stroke(c, () => c.arc(s * 0.212, Y - 0.036, 0.03, s > 0 ? 0.5 : Math.PI - 0.5, s > 0 ? -3.9 : Math.PI + 3.9, s > 0), 0.024);
        brush(c, [s * 0.035, Y - 0.018], [s * 0.09, Y - 0.026], [s * 0.15, Y + 0.018], 0.011, H.hi, 0.2);
      }
    else if (k.stache === 'bushy') {
      shape(
        c,
        () => {
          c.moveTo(-0.205, Y + 0.058);
          c.bezierCurveTo(-0.17, Y - 0.02, -0.08, Y - 0.062, 0, Y - 0.03);
          c.bezierCurveTo(0.08, Y - 0.062, 0.17, Y - 0.02, 0.205, Y + 0.058);
          c.bezierCurveTo(0.12, Y + 0.04, 0.06, Y + 0.058, 0, Y + 0.036);
          c.bezierCurveTo(-0.06, Y + 0.058, -0.12, Y + 0.04, -0.205, Y + 0.058);
        },
        H.dark,
        0.026,
        LINE,
      );
      for (const s of [-1, 1])
        for (const i of [0, 1])
          brush(
            c,
            [s * (0.035 + i * 0.05), Y - 0.018 + i * 0.008],
            [s * (0.08 + i * 0.045), Y - 0.012 + i * 0.012],
            [s * (0.115 + i * 0.045), Y + 0.022 + i * 0.012],
            0.01,
            H.hi,
            0.2,
          );
    } else
      for (const s of [-1, 1])
        shape(
          c,
          () => {
            c.moveTo(s * 0.004, Y - 0.006);
            c.bezierCurveTo(s * 0.04, Y - 0.048, s * 0.1, Y - 0.03, s * 0.135, Y + 0.004);
            c.quadraticCurveTo(s * 0.165, Y + 0.022, s * 0.196, Y - 0.02);
            c.bezierCurveTo(s * 0.186, Y + 0.044, s * 0.13, Y + 0.048, s * 0.09, Y + 0.03);
            c.quadraticCurveTo(s * 0.05, Y + 0.016, s * 0.004, Y + 0.022);
          },
          H.dark,
          0.016,
          LINE,
        );
  }
  c.restore();
}

/** the part of the head above a line: hair and caps are cut from the head's own outline, a hair's breadth bigger */
const top = (c: C2, sd: number, a0: number, a1: number, grow: number, lift = 0) => {
  const n = 90;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = a0 + t * (a1 - a0),
      r = rad(a, sd) + 0.012 + grow * Math.sin(Math.PI * t),
      x = Math.cos(a) * r,
      y = Math.sin(a) * r - lift * Math.sin(Math.PI * t);
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
};
const star = (c: C2, x: number, y: number, r: number, col: string) =>
  shape(
    c,
    () => {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          q = i % 2 ? r * 0.48 : r;
        i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
    },
    col,
    0.022,
    LINE,
  );
const anchor = (c: C2, x: number, y: number) => {
  shape(c, () => c.arc(x, y, 0.074, 0, 7), '#ffd23a', 0.022, LINE);
  stroke(
    c,
    () => {
      c.moveTo(x, y - 0.042);
      c.lineTo(x, y + 0.04);
      c.moveTo(x - 0.036, y + 0.008);
      c.quadraticCurveTo(x, y + 0.074, x + 0.036, y + 0.008);
      c.moveTo(x - 0.022, y - 0.022);
      c.lineTo(x + 0.022, y - 0.022);
    },
    0.014,
    '#6b3f0c',
  );
};
const mixed = (a: number, b: number) => a + (b - a) * 0.8;
const clipTo = (c: C2, P: () => void, f: () => void) => {
  c.save();
  c.beginPath();
  P();
  c.closePath();
  c.clip();
  f();
  c.restore();
};

function cap(c: C2, k: Look, dir: number, sun: number, dx = 0, flop: P2 = FLOP, turn = 0) {
  const sd = k.seed,
    [hi, col, dk] = k.capCol ?? ['#ff6a56', '#d8332c', '#97201f'],
    A = Math.PI,
    deg = Math.PI / 180,
    side = (g: [number, string][]) => lg(c, 0.5 * sun, -0.5, -0.5 * sun, -0.2, g);
  if (k.cap === 'dome') {
    // a soft cap that is the head's own crown, a button, a short peak to the front
    const P = () => {
      top(c, sd, A + 19 * deg, TAU - 19 * deg, 0.052, 0.012);
      c.quadraticCurveTo(0, -0.225, -0.462, -0.158);
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = side([
      [0, hi],
      [0.42, col],
      [1, dk],
    ]);
    c.fill();
    clipTo(c, P, () => {
      for (const [x, m] of [
        [-0.3, -0.27],
        [-0.02, 0.0],
        [0.27, 0.27],
      ])
        brush(c, [0.01, -0.52], [m * 1.05, -0.42], [x * 1.18, -0.17], 0.015, 'rgba(92,14,22,0.75)', 0.5);
      soft(c, 0.012, () => {
        c.beginPath();
        c.ellipse(0.22 * sun, -0.42, 0.1, 0.028, 0.5 * sun, 0, 7);
        c.fillStyle = 'rgba(255,255,255,0.45)';
        c.fill();
      });
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.036;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    shape(c, () => c.ellipse(0.0, -0.522, 0.036, 0.024, 0, 0, 7), col, 0.026, LINE);
    shape(
      c,
      () => {
        c.moveTo(dir * 0.02, -0.205);
        c.quadraticCurveTo(dir * 0.33, -0.235, dir * 0.5, -0.175);
        c.quadraticCurveTo(dir * 0.63, -0.145, dir * 0.6, -0.112);
        c.quadraticCurveTo(dir * 0.36, -0.15, dir * 0.06, -0.15);
        c.quadraticCurveTo(-dir * 0.01, -0.165, dir * 0.02, -0.205);
      },
      lg(c, 0, -0.23, 0, -0.11, [
        [0, col],
        [1, dk],
      ]),
      0.032,
      LINE,
    );
    brush(c, [dir * 0.12, -0.198], [dir * 0.33, -0.205], [dir * 0.5, -0.16], 0.012, 'rgba(255,214,200,0.75)', 0.2);
  } else if (k.cap === 'beanie') {
    const P = () => {
      top(c, sd, A + 24 * deg, TAU - 24 * deg, 0.06, 0.036);
      c.lineTo(-0.44, -0.22);
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = side([
      [0, hi],
      [0.45, col],
      [1, dk],
    ]);
    c.fill();
    clipTo(c, P, () => {
      for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) brush(c, [x * 0.45, -0.54], [x * 1.12, -0.44], [x * 1.2, -0.2], 0.013, dk, 0.5);
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.036;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    c.translate(0, -0.03);
    const B = () => {
      c.moveTo(-0.48, -0.285);
      c.quadraticCurveTo(0, -0.365, 0.488, -0.285);
      c.quadraticCurveTo(0.522, -0.22, 0.512, -0.165);
      c.quadraticCurveTo(0, -0.25, -0.505, -0.165);
      c.quadraticCurveTo(-0.515, -0.22, -0.48, -0.285);
    };
    shape(
      c,
      B,
      lg(c, 0.5 * sun, 0, -0.5 * sun, 0, [
        [0, hi],
        [0.5, col],
        [1, dk],
      ]),
      0.032,
      LINE,
    );
    clipTo(c, B, () => {
      for (let i = -5; i <= 5; i++)
        line(
          c,
          [
            [i * 0.086, -0.345 + 0.0021 * i * i],
            [i * 0.09, -0.222 + 0.0021 * i * i],
          ],
          0.011,
          dk,
        );
    });
  } else if (k.cap === 'police') {
    // a flat cap: a band that widens to the top, a dark lens of a peak
    c.save();
    c.translate(0, -0.33);
    c.rotate(0.055 * dir);
    shape(
      c,
      () => {
        c.moveTo(-dir * 0.1, -0.012);
        c.quadraticCurveTo(dir * 0.22, -0.055, dir * 0.55, 0.012);
        c.quadraticCurveTo(dir * 0.5, 0.058, dir * 0.27, 0.05);
        c.quadraticCurveTo(dir * 0.05, 0.044, -dir * 0.1, -0.012);
      },
      '#1b1626',
      0.03,
      LINE,
    );
    const P = () => {
      c.moveTo(-0.475, 0.005);
      c.lineTo(-0.535, -0.262);
      c.quadraticCurveTo(0, -0.372, 0.535, -0.262);
      c.lineTo(0.475, 0.005);
      c.quadraticCurveTo(0, -0.045, -0.475, 0.005);
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = lg(c, 0.5 * sun, 0, -0.5 * sun, 0, [
      [0, hi],
      [0.38, col],
      [1, dk],
    ]);
    c.fill();
    clipTo(c, P, () => {
      c.beginPath();
      c.moveTo(-0.6, -0.062);
      c.quadraticCurveTo(0, -0.115, 0.6, -0.062);
      c.lineTo(0.6, 0.1);
      c.lineTo(-0.6, 0.1);
      c.closePath();
      c.fillStyle = 'rgba(14,12,34,0.55)';
      c.fill();
      brush(c, [0.44 * sun, -0.245], [0.3 * sun, -0.285], [0.12 * sun, -0.3], 0.011, 'rgba(255,255,255,0.7)', 0.2);
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.036;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    if (k.badge === 'anchor') anchor(c, dir * 0.05, -0.18);
    else star(c, dir * 0.05 + 1.1 * Math.sign(dx) * Math.max(0, Math.abs(dx) - 0.09), -0.185, 0.082, '#ffd23a');
    c.restore();
  } else if (k.cap === 'bowler') {
    c.save();
    c.translate(0, -0.262);
    c.rotate(-0.05 * dir);
    const P = () => {
      c.moveTo(-0.405, 0.0);
      c.bezierCurveTo(-0.435, -0.2, -0.37, -0.335, -0.2, -0.385);
      c.bezierCurveTo(-0.08, -0.415, 0.1, -0.415, 0.21, -0.382);
      c.bezierCurveTo(0.37, -0.33, 0.435, -0.2, 0.405, 0.0);
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = lg(c, 0.42 * sun, 0, -0.42 * sun, 0, [
      [0, hi],
      [0.12, hi],
      [0.42, col],
      [1, dk],
    ]);
    c.fill();
    clipTo(c, P, () => {
      c.beginPath();
      c.moveTo(-0.5, -0.095);
      c.quadraticCurveTo(0, -0.055, 0.5, -0.095);
      c.lineTo(0.5, 0.1);
      c.lineTo(-0.5, 0.1);
      c.closePath();
      c.fillStyle = '#c4302f';
      c.fill();
      c.lineWidth = 0.016;
      c.strokeStyle = LINE;
      c.stroke();
      soft(c, 0.006, () =>
        brush(c, [0.34 * sun, -0.15], [0.35 * sun, -0.29], [0.19 * sun, -0.35], 0.026, 'rgba(255,255,255,0.55)', 0.25),
      );
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.034;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    shape(
      c,
      () => {
        c.moveTo(-0.565, -0.052);
        c.bezierCurveTo(-0.45, 0.018, -0.2, 0.026, 0, 0.026);
        c.bezierCurveTo(0.2, 0.026, 0.45, 0.018, 0.565, -0.052);
        c.bezierCurveTo(0.6, -0.02, 0.48, 0.07, 0, 0.076);
        c.bezierCurveTo(-0.48, 0.07, -0.6, -0.02, -0.565, -0.052);
      },
      col,
      0.03,
      LINE,
    );
    brush(c, [-0.5, -0.006], [0, 0.066], [0.5, -0.006], 0.01, 'rgba(255,255,255,0.38)', 0.3);
    c.restore();
  } else if (k.cap === 'top' || k.cap === 'straw') {
    // a tall hat or a boater: walls, a band, a brim that is a flat lens
    const tall = k.cap === 'top',
      w = tall ? 0.36 : 0.4,
      h = tall ? 0.56 : 0.25;
    c.save();
    c.translate(0, -0.285);
    c.rotate(-0.05 * dir);
    const P = () => {
      c.moveTo(-w, 0);
      c.quadraticCurveTo(-w * (tall ? 0.92 : 1), -h * 0.5, -w * (tall ? 1.06 : 0.98), -h);
      c.quadraticCurveTo(0, -h - 0.05, w * (tall ? 1.06 : 0.98), -h);
      c.quadraticCurveTo(w * (tall ? 0.92 : 1), -h * 0.5, w, 0);
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = lg(c, 0.42 * sun, 0, -0.42 * sun, 0, [
      [0, hi],
      [0.12, hi],
      [0.42, col],
      [1, dk],
    ]);
    c.fill();
    clipTo(c, P, () => {
      c.beginPath();
      c.moveTo(-0.5, -0.13);
      c.quadraticCurveTo(0, -0.09, 0.5, -0.13);
      c.lineTo(0.5, 0.1);
      c.lineTo(-0.5, 0.1);
      c.closePath();
      c.fillStyle = k.band ?? '#c4302f';
      c.fill();
      c.lineWidth = 0.016;
      c.strokeStyle = LINE;
      c.stroke();
      if (!tall) for (let y = -0.22; y < -0.13; y += 0.032) brush(c, [-0.4, y], [0, y + 0.03], [0.4, y], 0.008, dk, 0.4);
      brush(c, [0.29 * sun, -0.17], [0.27 * sun, -h * 0.6], [0.3 * sun, -h + 0.03], 0.022, 'rgba(255,255,255,0.5)', 0.25);
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.034;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    shape(
      c,
      () => {
        c.moveTo(-0.55, -0.042);
        c.bezierCurveTo(-0.45, 0.018, -0.2, 0.026, 0, 0.026);
        c.bezierCurveTo(0.2, 0.026, 0.45, 0.018, 0.55, -0.042);
        c.bezierCurveTo(0.585, -0.01, 0.48, 0.07, 0, 0.076);
        c.bezierCurveTo(-0.48, 0.07, -0.585, -0.01, -0.55, -0.042);
      },
      col,
      0.03,
      LINE,
    );
    brush(c, [-0.48, 0.0], [0, 0.066], [0.48, 0.0], 0.01, 'rgba(255,255,255,0.38)', 0.3);
    c.restore();
  } else if (k.cap === 'souwester') {
    // a fisherman's rain hat: the head's own crown in gores, a brim that droops at the back
    const P = () => {
      top(c, sd, A + 24 * deg, TAU - 24 * deg, 0.058, 0.03);
      c.lineTo(-0.44, -0.2);
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = side([
      [0, hi],
      [0.42, col],
      [1, dk],
    ]);
    c.fill();
    clipTo(c, P, () => {
      for (const x of [-0.24, 0, 0.24]) brush(c, [x * 0.2, -0.56], [x * 1.1, -0.46], [x * 1.3, -0.18], 0.015, dk, 0.5);
      soft(c, 0.012, () => {
        c.beginPath();
        c.ellipse(0.22 * sun, -0.45, 0.1, 0.028, 0.5 * sun, 0, 7);
        c.fillStyle = 'rgba(255,255,255,0.6)';
        c.fill();
      });
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.036;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    shape(
      c,
      () => {
        c.moveTo(-dir * 0.63, -0.015);
        c.bezierCurveTo(-dir * 0.54, -0.21, -dir * 0.3, -0.27, 0, -0.278);
        c.bezierCurveTo(dir * 0.3, -0.275, dir * 0.5, -0.24, dir * 0.59, -0.15);
        c.bezierCurveTo(dir * 0.4, -0.185, dir * 0.1, -0.2, -dir * 0.18, -0.175);
        c.quadraticCurveTo(-dir * 0.44, -0.13, -dir * 0.63, -0.015);
      },
      side([
        [0, hi],
        [0.5, col],
        [1, dk],
      ]),
      0.032,
      LINE,
    );
  } else if (k.cap === 'scarf') {
    // a headscarf cut from the head's outline, dotted, tied at the back
    for (const q of [1, 0])
      shape(
        c,
        () => {
          c.moveTo(-dir * 0.45, 0.17);
          c.quadraticCurveTo(-dir * 0.57, 0.13 + q * 0.1, -dir * 0.67, 0.17 + q * 0.14);
          c.quadraticCurveTo(-dir * 0.6, 0.26 + q * 0.12, -dir * 0.46, 0.23);
        },
        q ? dk : col,
        0.028,
        LINE,
      );
    const P = () => {
      top(c, sd, A - 26 * deg, TAU - 8 * deg, 0.03, 0.012);
      c.bezierCurveTo(0.45, -0.17, 0.3, -0.275, 0.04, -0.29);
      c.bezierCurveTo(-0.24, -0.28, -0.4, -0.13, -0.405, 0.18);
    };
    c.save();
    if (dir < 0) c.scale(-1, 1);
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = side([
      [0, hi],
      [0.42, col],
      [1, dk],
    ]);
    c.fill();
    clipTo(c, P, () => {
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4,
          r = 0.095 * Math.sqrt(i);
        c.beginPath();
        c.arc(Math.cos(a) * r, -0.3 + Math.sin(a) * r, 0.015, 0, 7);
        c.fillStyle = k.band ?? '#fff3dc';
        c.fill();
      }
      brush(c, [-0.1, -0.51], [-0.36, -0.42], [-0.45, -0.12], 0.014, dk, 0.4);
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.034;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();
  } else if (k.cap === 'ghutra') {
    // a square of cloth laid over the head: a crease above the brow, two falls to the shoulders, a double cord
    if (dir < 0) c.scale(-1, 1);
    const P = () => {
      c.moveTo(-0.22, 0.68);
      c.bezierCurveTo(-0.34, 0.42, -0.45, 0.2, -0.42, 0.02);
      c.quadraticCurveTo(-0.39, -0.14, -0.27, -0.205);
      c.quadraticCurveTo(-0.08, -0.265, 0.07, -0.3);
      c.quadraticCurveTo(0.25, -0.25, 0.37, -0.17);
      c.quadraticCurveTo(0.45, -0.06, 0.445, 0.08);
      c.bezierCurveTo(0.44, 0.28, 0.33, 0.42, 0.24, 0.62);
      c.quadraticCurveTo(0.42, 0.75, 0.6, 0.66);
      c.bezierCurveTo(0.56, 0.4, 0.57, 0.16, 0.548, -0.04);
      c.bezierCurveTo(0.53, -0.36, 0.32, -0.555, 0.02, -0.56);
      c.bezierCurveTo(-0.32, -0.555, -0.53, -0.36, -0.555, -0.02);
      c.bezierCurveTo(-0.6, 0.22, -0.63, 0.46, -0.72, 0.72);
      c.quadraticCurveTo(-0.46, 0.84, -0.22, 0.68);
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = col;
    c.fill();
    clipTo(c, P, () => {
      if (k.band) {
        // the weave: rows of small hooks between thin lines, bent round the head
        const bend = (x: number, y: number): P2 => [x + 0.1 * x * Math.max(0, y), y - 0.13 * (1 - 4 * x * x) * (y < 0 ? 1 : 0.4)];
        for (let i = -9; i <= 9; i++)
          for (const lean of [0.55, -0.55])
            stroke(
              c,
              () => {
                for (let j = 0; j <= 16; j++) {
                  const y = -0.62 + j * 0.095,
                    q = bend(i * 0.115 + lean * (y + 0.6), y);
                  j ? c.lineTo(...q) : c.moveTo(...q);
                }
              },
              0.017,
              k.band,
            );
        for (let i = -11; i <= 11; i++)
          for (let j = 0; j < 14; j++) {
            const [x, y] = bend(i * 0.0575 + ((j % 2) * 0.0575) / 2, -0.56 + j * 0.1045);
            c.beginPath();
            c.arc(x, y, 0.017, 0, 7);
            c.fillStyle = k.band;
            c.fill();
          }
      }
      c.fillStyle = lg(c, 0.5 * sun * dir, 0, -0.6 * sun * dir, 0, [
        [0, 'rgba(120,96,150,0)'],
        [0.5, 'rgba(120,96,150,0.06)'],
        [1, 'rgba(96,72,132,0.5)'],
      ]);
      c.fillRect(-1, -1, 2, 2);
      const fold = 'rgba(70,50,96,0.55)';
      brush(c, [0.07, -0.3], [0.05, -0.42], [0.02, -0.55], 0.016, fold, 0.2);
      brush(c, [-0.47, 0.0], [-0.53, 0.3], [-0.56, 0.72], 0.02, fold, 0.25);
      brush(c, [-0.44, 0.24], [-0.45, 0.42], [-0.43, 0.74], 0.016, fold, 0.2);
      brush(c, [0.495, 0.0], [0.49, 0.28], [0.47, 0.68], 0.018, fold, 0.25);
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.034;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    if (k.agal !== false)
      for (const [y, w] of [
        [-0.345, 0.478],
        [-0.412, 0.425],
      ]) {
        const arc = () => {
          c.moveTo(-w, y + 0.075);
          c.quadraticCurveTo(0.01, y - 0.09, w, y + 0.085);
        };
        stroke(c, arc, 0.066, LINE);
        c.save();
        c.translate(0, -0.012);
        c.setLineDash([0.02, 0.026]);
        stroke(c, arc, 0.012, 'rgba(190,176,204,0.55)');
        c.restore();
      }
  } else if (k.cap === 'hijab') {
    // a scarf that frames the face all round and lies on the shoulders
    if (dir < 0) c.scale(-1, 1);
    const P = () => {
      c.moveTo(-0.52, 0.66);
      c.bezierCurveTo(-0.44, 0.5, -0.565, 0.28, -0.558, 0.02);
      c.bezierCurveTo(-0.55, -0.36, -0.31, -0.565, 0.02, -0.565);
      c.bezierCurveTo(0.35, -0.565, 0.56, -0.34, 0.545, 0.02);
      c.bezierCurveTo(0.54, 0.28, 0.42, 0.48, 0.52, 0.66);
      c.quadraticCurveTo(0.0, 0.98, -0.52, 0.66);
    };
    const F = () => {
      c.moveTo(0.05, -0.33);
      c.bezierCurveTo(-0.22, -0.33, -0.385, -0.17, -0.39, 0.05);
      c.bezierCurveTo(-0.39, 0.28, -0.2, 0.445, 0.04, 0.445);
      c.bezierCurveTo(0.28, 0.445, 0.445, 0.27, 0.445, 0.05);
      c.bezierCurveTo(0.445, -0.18, 0.3, -0.33, 0.05, -0.33);
    };
    c.save();
    c.beginPath();
    c.rect(-2, -2, 4, 4);
    F();
    c.closePath();
    c.clip('evenodd');
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = lg(c, 0.52 * sun * dir, 0, -0.56 * sun * dir, 0, [
      [0, hi],
      [0.42, col],
      [1, dk],
    ]);
    c.fill();
    clipTo(c, P, () => {
      for (const [a, m, b, w] of [
        [[-0.28, -0.36], [-0.5, -0.16], [-0.47, 0.16], 0.02],
        [[-0.36, 0.3], [-0.2, 0.55], [0.12, 0.6], 0.022],
        [[-0.42, 0.42], [-0.2, 0.68], [0.2, 0.72], 0.018],
        [[0.44, 0.2], [0.36, 0.5], [0.05, 0.62], 0.022],
      ] as [P2, P2, P2, number][])
        brush(c, a, m, b, w, dk, 0.3);
      brush(c, [0.2 * sun * dir, -0.5], [0.42 * sun * dir, -0.4], [0.49 * sun * dir, -0.16], 0.02, 'rgba(255,255,255,0.45)', 0.25);
    });
    c.restore();
    for (const Q of [P, F]) {
      c.beginPath();
      Q();
      c.closePath();
      c.lineWidth = Q === P ? 0.034 : 0.028;
      c.strokeStyle = LINE;
      c.lineJoin = 'round';
      c.stroke();
    }
    if (k.band) shape(c, () => c.arc(0.3, 0.42, 0.03, 0, 7), k.band, 0.016, LINE); // a pin
  } else if (k.cap === 'kufi') {
    const P = () => {
      c.moveTo(-0.445, -0.19);
      c.quadraticCurveTo(-0.45, -0.35, -0.385, -0.455);
      c.bezierCurveTo(-0.25, -0.575, 0.25, -0.575, 0.385, -0.455);
      c.quadraticCurveTo(0.45, -0.35, 0.445, -0.19);
      c.quadraticCurveTo(0, -0.31, -0.445, -0.19);
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = side([
      [0, hi],
      [0.42, col],
      [1, dk],
    ]);
    c.fill();
    clipTo(c, P, () => {
      const row = (y: number) => (x: number) => y - 0.11 * (1 - (x / 0.45) ** 2);
      for (const y of [-0.235, -0.375])
        stroke(
          c,
          () => {
            for (let i = 0; i <= 20; i++) {
              const x = -0.46 + i * 0.046;
              i ? c.lineTo(x, row(y)(x)) : c.moveTo(x, row(y)(x));
            }
          },
          0.013,
          k.band ?? '#b9a7c8',
        );
      stroke(
        c,
        () => {
          for (let i = 0; i <= 22; i++) {
            const x = -0.462 + i * 0.042,
              v = row(-0.305)(x) + (i % 2 ? 0.032 : -0.032);
            i ? c.lineTo(x, v) : c.moveTo(x, v);
          }
        },
        0.016,
        k.band ?? '#b9a7c8',
      );
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.034;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
  } else if (k.cap === 'tarboosh') {
    c.save();
    c.translate(-0.02 * dir, -0.27);
    c.rotate(-0.06 * dir);
    const P = () => {
      c.moveTo(-0.365, 0.03);
      c.lineTo(-0.285, -0.4);
      c.quadraticCurveTo(0, -0.47, 0.285, -0.4);
      c.lineTo(0.365, 0.03);
      c.quadraticCurveTo(0, -0.05, -0.365, 0.03);
    };
    shape(
      c,
      P,
      lg(c, 0.4 * sun, 0, -0.4 * sun, 0, [
        [0, hi],
        [0.4, col],
        [1, dk],
      ]),
      0.034,
      LINE,
    );
    clipTo(c, P, () =>
      brush(c, [0.29 * sun, -0.05], [0.26 * sun, -0.2], [0.23 * sun, -0.36], 0.02, 'rgba(255,255,255,0.45)', 0.25),
    );
    // the tassel swings on the far side
    stroke(
      c,
      () => {
        c.moveTo(0, -0.435);
        c.quadraticCurveTo(-0.3 * dir, -0.5, -0.345 * dir, -0.27);
      },
      0.02,
      LINE,
    );
    shape(
      c,
      () => {
        c.moveTo(-0.325 * dir, -0.3);
        c.lineTo(-0.3 * dir, -0.1);
        c.quadraticCurveTo(-0.36 * dir, -0.07, -0.415 * dir, -0.1);
        c.lineTo(-0.37 * dir, -0.3);
      },
      k.band ?? '#2a2430',
      0.022,
      LINE,
    );
    c.restore();
  } else if (k.cap === 'turban') {
    if (dir < 0) c.scale(-1, 1);
    shape(
      c,
      () => {
        c.moveTo(-0.3, -0.4);
        c.bezierCurveTo(-0.27, -0.7, 0.27, -0.7, 0.3, -0.4);
      },
      k.band ?? '#b3302c',
      0.034,
      LINE,
    );
    const wrap = (pts: number[], f: string | CanvasGradient) =>
      shape(
        c,
        () => {
          c.moveTo(pts[0], pts[1]);
          for (let i = 2; i < pts.length; i += 6)
            c.bezierCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5]);
        },
        f,
        0.03,
        LINE,
      );
    const g = side([
      [0, hi],
      [0.42, col],
      [1, dk],
    ]);
    wrap(
      [-0.5, -0.22, -0.6, -0.42, -0.36, -0.6, 0.0, -0.57, 0.36, -0.6, 0.6, -0.42, 0.5, -0.2, 0.3, -0.33, -0.3, -0.33, -0.5, -0.22],
      g,
    );
    wrap([-0.52, -0.3, -0.34, -0.6, 0.12, -0.56, 0.44, -0.44, 0.3, -0.36, -0.2, -0.42, -0.52, -0.3], g);
    wrap(
      [0.53, -0.3, 0.3, -0.5, -0.16, -0.45, -0.5, -0.2, -0.3, -0.29, 0.26, -0.27, 0.49, -0.17, 0.55, -0.2, 0.56, -0.26, 0.53, -0.3],
      g,
    );
    for (const [a, m, b] of [
      [
        [-0.3, -0.32],
        [0.05, -0.42],
        [0.4, -0.27],
      ],
      [
        [-0.3, -0.42],
        [0, -0.52],
        [0.3, -0.46],
      ],
    ] as [P2, P2, P2][])
      brush(c, a, m, b, 0.014, dk, 0.25);
  } else if (k.cap === 'crop' && k.hair) {
    // a helmet of hair cut in short facets, a parting, long scribbled strands
    if (k.ruffled)
      for (const [x, far, w, ph] of [[-0.3, 0.62, 0.1, -0.2], [0.3, 0.6, 0.1, 0.24], [-0.13, 0.92, 0.12, -0.12], [0.14, 0.86, 0.12, 0.14], [0.01, 1.08, 0.13, 0.02]]) {
        const y = -0.36 - 0.1 * (1 - (x / 0.4) ** 2),
          tip: P2 = [x + (flop[0] + ph) * far, y + (flop[1] + 0.42) * far + 0.1 * Math.abs(x)],
          m: P2 = [x + (tip[0] - x) * 0.32, y + (tip[1] - y) * 0.72];
        shape(
          c,
          () => {
            c.moveTo(x - w, y + 0.1);
            c.quadraticCurveTo(m[0] - w * 0.75, m[1], ...tip);
            c.quadraticCurveTo(m[0] + w * 0.75, m[1] + 0.03, x + w, y + 0.1);
          },
          lg(c, x, y, tip[0], tip[1], [[0, k.hair.col], [1, k.hair.hi]]),
          0.034,
          LINE,
        );
        brush(c, [x, y], [m[0], m[1] + 0.02], [mixed(x, tip[0]), mixed(y, tip[1])], 0.014, k.hair.dark, 0.3);
      }
    const H = k.hair,
      pts: P2[] = [],
      n = 17;
    for (let i = 0; i <= n; i++) {
      const a = A - 11 * deg + (i / n) * (A + 22 * deg),
        r = rad(a, sd) + 0.036 + 0.046 * Math.sin((i / n) * A) + 0.007 * (h1(i + sd) - 0.5) * 2;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    // from the side the round of the head stays; the hairline slides round it: more hair where the back of the head comes into view
    const S = (x: number, y: number): P2 => {
        const back = x * turn < 0 ? Math.abs(turn) : 0;
        return [Math.max(-0.47, Math.min(0.47, x + turn * (back ? 0.34 : 0.1))), y + back * (0.16 * Math.max(0, y + 0.1) + 0.03)];
      },
      Q = (...v: number[]) => [...S(v[0], v[1]), ...S(v[2], v[3])] as [number, number, number, number],
      low = (x: number) => (x * turn < 0 ? 0.2 * Math.abs(turn) : 0);
    const P = () => {
      c.moveTo(...pts[0]);
      if (STYLE.bold) {
        for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(...pts[i], mixed(pts[i][0], pts[i + 1][0], i === pts.length - 2 ? 1 : 0.5), mixed(pts[i][1], pts[i + 1][1], i === pts.length - 2 ? 1 : 0.5));
      } else pts.forEach((p) => c.lineTo(...p));
      if (low(1)) {
        c.quadraticCurveTo(0.47, 0.13 + low(1) * 0.6, 0.4, 0.14 + low(1));
        c.quadraticCurveTo(S(0.52, 0)[0], 0.17 + low(1) * 0.75, S(0.462, 0.112)[0], 0.112 + low(1) * 0.3); // a point before the ear, and round it down to the nape
      } else c.lineTo(S(0.462, 0.112)[0], 0.112);
      c.bezierCurveTo(...Q(0.47, -0.02, 0.43, -0.115), ...S(0.33, -0.165));
      c.quadraticCurveTo(...S(0.12, -0.245), ...S(-0.1, -0.228));
      c.bezierCurveTo(...Q(-0.27, -0.215, -0.4, -0.15), ...S(-0.438, -0.055));
      c.quadraticCurveTo(...S(-0.462, 0.02), S(-0.458, 0.104)[0], 0.104 + low(-1) * 0.3);
      if (low(-1)) {
        c.quadraticCurveTo(S(-0.52, 0)[0], 0.17 + low(-1) * 0.75, -0.4, 0.14 + low(-1));
        c.quadraticCurveTo(-0.47, 0.13 + low(-1) * 0.6, ...pts[0]);
      }
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = side([
      [0, H.col],
      [0.5, H.col],
      [1, H.dark],
    ]);
    c.fill();
    clipTo(c, P, () => {
      soft(c, 0.02, () => {
        c.beginPath();
        c.moveTo(-0.6, 0.05);
        c.quadraticCurveTo(0, -0.46, 0.6, 0.05);
        c.lineWidth = 0.09;
        c.strokeStyle = H.dark;
        c.stroke();
      });
      for (let i = 0; i < 7; i++) {
        const y = -0.468 + i * 0.026,
          x = sun * (0.09 - 0.012 * i),
          w = 0.19 + 0.05 * h1(i + sd);
        brush(c, [x - w, y + 0.082], [x + 0.02 * sun, y - 0.045], [x + w, y + 0.07], 0.016, i % 3 === 1 ? H.dark : H.hi, 0.12);
      }
      soft(c, 0.004, () =>
        brush(c, [sun * 0.3, -0.42], [sun * 0.43, -0.33], [sun * 0.485, -0.18], 0.014, 'rgba(255,226,190,0.6)', 0.2),
      );
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.036;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    blade(c, [0.045, -0.505], [0.03, -0.44], [0.012, -0.355], 0.024, 0.014);
  } else if (k.cap === 'bun' && k.hair) {
    const H = k.hair;
    {
      c.save();
      c.translate(0.05 * dir, -0.545);
      shape(
        c,
        () => {
          c.moveTo(-0.15, 0.045);
          c.bezierCurveTo(-0.185, -0.055, -0.09, -0.125, 0.01, -0.122);
          c.bezierCurveTo(0.11, -0.12, 0.18, -0.05, 0.15, 0.045);
        },
        lg(c, 0.15 * sun, -0.1, -0.15 * sun, 0.05, [
          [0, H.hi],
          [0.5, H.col],
          [1, H.dark],
        ]),
        0.032,
        LINE,
      );
      brush(c, [-0.08, -0.02], [0.0, -0.085], [0.09, -0.03], 0.012, H.dark, 0.3);
      c.restore();
    }
    const P = () => {
      top(c, sd, A - 5 * deg, TAU + 5 * deg, 0.034, 0.012);
      c.lineTo(0.452, 0.03);
      c.bezierCurveTo(0.45, -0.1, 0.36, -0.205, 0.16, -0.245);
      c.quadraticCurveTo(-0.02, -0.275, -0.2, -0.232);
      c.bezierCurveTo(-0.38, -0.185, -0.45, -0.09, -0.455, 0.036);
    };
    c.beginPath();
    P();
    c.closePath();
    c.fillStyle = side([
      [0, H.hi],
      [0.38, H.col],
      [1, H.dark],
    ]);
    c.fill();
    clipTo(c, P, () => {
      for (let i = 0; i < 5; i++) {
        const e = 0.055 * i;
        brush(
          c,
          [0.03 - 0.02 * i, -0.475 + e * 0.75],
          [0.27 + 0.01 * i, -0.46 + e],
          [0.485 - 0.004 * i, -0.17 + e * 0.8],
          0.011,
          i % 2 ? H.dark : H.hi,
          0.3,
        );
        brush(c, [-0.03, -0.475 + e * 0.75], [-0.27, -0.46 + e], [-0.485, -0.17 + e * 0.8], 0.011, H.dark, 0.3);
      }
    });
    c.beginPath();
    P();
    c.closePath();
    c.lineWidth = 0.032;
    c.strokeStyle = LINE;
    c.lineJoin = 'round';
    c.stroke();
    stroke(
      c,
      () => {
        c.moveTo(-0.01, -0.485);
        c.quadraticCurveTo(-0.05, -0.38, -0.035, -0.268);
      },
      0.022,
    );
  }
}
/** a hat leaves one lock at the back of the head, inside the outline */
function lock(c: C2, H: Hair, sd: number, back: number) {
  clipTo(
    c,
    () => ball(c, sd, 0, 0.004),
    () =>
      shape(
        c,
        () => {
          c.moveTo(back * 0.27, -0.4);
          c.lineTo(back * 0.345, -0.215);
          c.lineTo(back * 0.385, -0.1);
          c.lineTo(back * 0.425, -0.012);
          c.lineTo(back * 0.452, 0.03);
          c.lineTo(back * 0.47, 0.004);
          c.lineTo(back * 0.6, 0.01);
          c.lineTo(back * 0.6, -0.45);
        },
        lg(c, back * 0.3, -0.3, back * 0.5, 0, [
          [0, H.dark],
          [1, H.col],
        ]),
        0.022,
        LINE,
      ),
  );
}
/** a beard follows the jaw from ear to ear and leaves the mouth free */
/** the hair at the back of a turned head: from under the cap down to the nape; its edge towards the face ends in a point before the ear. b: the side of the back */
function nape(c: C2, H: Hair, sd: number, b: number, q: number) {
  const P = () => {
    for (let i = 0; i <= 20; i++) {
      const a = (-34 + (i / 20) * (46 + 22 * q)) * (Math.PI / 180),
        A = b > 0 ? a : Math.PI - a,
        r = rad(A, sd) + 0.013;
      c.lineTo(Math.cos(A) * r, Math.sin(A) * r);
    }
    const x = b * (0.4 - 0.27 * q),
      y = 0.05 + 0.06 * q;
    c.quadraticCurveTo(x + b * (0.03 + 0.12 * q), 0.13 + 0.12 * q, x, y);
    c.quadraticCurveTo(x + b * 0.035, -0.08, x - b * 0.01, -0.25);
  };
  shape(c, P, lg(c, 0, -0.2, 0, 0.3, [[0, H.col], [0.5, H.col], [1, H.dark]]), 0.028, LINE);
  if (q > 0.2)
    clipTo(c, P, () => {
      for (let i = 0; i < 4; i++) {
        const x = b * (0.44 - (0.075 * i + 0.02) * q);
        brush(c, [x, -0.24], [x + b * 0.03, -0.08], [x + b * 0.01, 0.1 + 0.04 * (3 - i)], 0.012, i % 2 ? H.dark : H.hi, 0.2);
      }
    });
}
function beard(c: C2, H: Hair, kind: 'short' | 'full' | 'long', sd: number, dir: number, turn = 0) {
  // the opening for the face goes round with it; behind it more beard comes into view
  const S = (x: number) => (x * turn < 0 ? x + 0.25 * turn : Math.max(-0.468, Math.min(0.468, x + 0.05 * turn))),
    mid = 0.03 * dir + 0.13 * turn;
  const drop = { short: 0.0, full: 0.075, long: 0.27 }[kind],
    inner = { short: 0.4, full: 0.37, long: 0.37 }[kind];
  const P = () => {
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = -0.1 + u * (Math.PI + 0.2),
        r = rad(a, sd) + 0.02,
        low = Math.pow(Math.sin(Math.PI * u), 2.4);
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r + drop * low + (kind === 'short' ? 0 : 0.012 * (i % 2)));
    }
    c.lineTo(S(-0.425), 0.0);
    c.bezierCurveTo(S(-0.4), 0.16, S(-0.3), inner - 0.04, mid, inner);
    c.bezierCurveTo(S(0.3), inner - 0.04, S(0.4), 0.16, S(0.425), 0.0);
  };
  shape(
    c,
    P,
    lg(c, 0, 0.1, 0, 0.55 + drop, [
      [0, H.col],
      [0.6, H.col],
      [1, H.dark],
    ]),
    0.026,
    LINE,
  );
  for (let i = 0; i < 9; i++) {
    const x = -0.28 + i * 0.07,
      y = 0.47 - 0.9 * x * x * 1.0;
    brush(
      c,
      [x, y - 0.03],
      [x * 0.95, y + 0.03 + drop * 0.3],
      [x * 0.75, y + 0.03 + drop * (1 - 9 * x * x)],
      0.012,
      i % 2 ? H.hi : H.dark,
      0.3,
    );
  }
}
export function drawHead(c: C2, k: Look, f: Face, hat: Hat) {
  const sun = LIGHT.sun,
    sd = k.seed,
    dir = (f.dx ?? 0.05) >= 0 ? 1 : -1;
  c.save();
  c.rotate(k.tilt ?? 0);
  c.beginPath();
  ball(c, sd, STYLE.bold ? 1.28 : 1);
  c.closePath();
  c.fillStyle = LINE;
  c.fill();
  c.save();
  c.beginPath();
  ball(c, sd);
  c.closePath();
  c.clip();
  c.fillStyle = k.skin ?? '#fcf7f1';
  c.fillRect(-0.7, -0.7, 1.4, 1.4);
  const rim = (w: number, r: number, col: string, ox: number, oy: number) =>
    soft(c, r, () => {
      c.beginPath();
      c.rect(-1.4, -1.4, 2.8, 2.8);
      ball(c, sd, 0, -w, ox, oy);
      c.fillStyle = col;
      c.fill('evenodd');
    });
  rim(0.012, 0.03, 'rgba(224,208,234,0.75)', 0, -0.014); // the soft lilac turn all round
  rim(0.0, 0.044, 'rgba(208,190,228,0.98)', 0.068 * sun, -0.046); // deeper away from the sun and under the chin
  c.restore();
  const q = Math.abs(f.turn ?? 0),
    back = q ? -Math.sign(f.turn!) : -dir;
  if (k.hair && !/^(crop|ghutra|hijab)$/.test(k.cap ?? '') && !hat?.gone) {
    if (f.turn === undefined) k.cap !== 'bun' && lock(c, k.hair, sd, back);
    else {
      if (k.cap !== 'bun' || q > 0.12) nape(c, k.hair, sd, back, q);
      if ((hat?.up ?? 0) > 0.1) nape(c, k.hair, sd, -back, 0); // without his cap he has hair on both sides
    }
  }
  if (k.beard && k.hair) beard(c, k.hair, k.beard, sd, dir, f.turn);
  features(c, f, k);
  if (!hat?.gone) {
    c.save();
    c.translate(0, -(hat?.up ?? 0) * 0.6);
    c.rotate((hat?.tilt ?? 0) * 0.6);
    cap(c, k, k.cap === 'police' ? Math.max(-1, Math.min(1, (f.dx ?? 0.05) / 0.04)) : dir, sun, f.dx ?? 0, hat?.flop, f.turn); // the peak goes over with the face, it does not jump
    c.restore();
  }
  c.restore();
  if (f.sweat && q > 0.25 && STYLE.bold) drop(c, back * 0.27, -0.2 + 0.12 * (f.sweat % 1), 0.08);
  else if (f.sweat && q > 0.25) {
    // his forehead is on the far side: the drops fly off behind him
    for (const [x, y, r] of [[0.63, -0.2, 0.05], [0.74, -0.04, 0.034]]) drop(c, back * (x + 0.1 * (f.sweat % 1)), y, r);
  } else if (f.sweat) drop(c, 0.335, -0.115 + 0.1 * (f.sweat % 1), STYLE.bold ? 0.076 : 0.056);
}
