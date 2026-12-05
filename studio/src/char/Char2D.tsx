import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
// نسخة من clone3d (mizwala-3d-kit). بدون شيدر الانتقالات: patch بيرجّع المادة متل ما هي
type Grp = 0 | 1 | 2 | 3;
const patch = (m: THREE.Material, _g: Grp) => m;

// 2D cut-out characters drawn on canvas every frame, placed as camera-facing cards in the 3D world.
export type Eyes2 = 'angry' | 'shock' | 'smug' | 'happy' | 'neutral' | 'flat' | 'stern' | 'lidded' | 'closed';
export type Mouth2 = 'line' | 'o' | 'O' | 'grin' | 'open' | 'smile' | 'frown' | 'talk' | 'stache' | 'wide' | 'wideS';
export type Arm2 = { a1: number; a2: number; glove?: number }; // angles from straight down, + = outward
export type Pose2 = {
  L: Arm2; R: Arm2; // L = screen-left arm, R = screen-right arm
  legL: number; legR: number; liftL: number; liftR: number;
  bob: number; squash: number; tilt: number; lean: number;
  scarfHold: number; // 0..1 right hand holds scarf end
  run?: number; // 0..1 running (narrow track, no splayed stance)
  scarfFly?: number; // 0..1 scarf tail streams sideways across the chest
};
export const REST2: Pose2 = {
  L: { a1: 0.22, a2: 0.12 }, R: { a1: 0.22, a2: 0.12 }, legL: 0, legR: 0, liftL: 0, liftR: 0,
  bob: 0, squash: 1, tilt: 0, lean: 0, scarfHold: 0, run: 0, scarfFly: 0,
};

const PPM = 560; // pixels per meter
const CW = 1.7, CH = 2.5; // card size (m)
const OUT = '#1a1818';
const LW = 0.03; // outline width (m)

type Ctx = CanvasRenderingContext2D;
const X = (x: number) => (x + CW / 2) * PPM;
const Y = (y: number) => (CH - 0.06 - y) * PPM;
const S = (v: number) => v * PPM;

function strokeFill(c: Ctx, fill: string | CanvasGradient, lw = LW) {
  c.fillStyle = fill; c.fill();
  c.lineWidth = S(lw); c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
}
function rrect(c: Ctx, x0: number, y0: number, x1: number, y1: number, r: number) {
  c.beginPath();
  c.moveTo(X(x0 + r), Y(y1));
  c.lineTo(X(x1 - r), Y(y1)); c.quadraticCurveTo(X(x1), Y(y1), X(x1), Y(y1 - r));
  c.lineTo(X(x1), Y(y0 + r)); c.quadraticCurveTo(X(x1), Y(y0), X(x1 - r), Y(y0));
  c.lineTo(X(x0 + r), Y(y0)); c.quadraticCurveTo(X(x0), Y(y0), X(x0), Y(y0 + r));
  c.lineTo(X(x0), Y(y1 - r)); c.quadraticCurveTo(X(x0), Y(y1), X(x0 + r), Y(y1));
  c.closePath();
}

// ---------- face ----------
function face(c: Ctx, cx: number, cy: number, sc: number, eyes: Eyes2, mouth: Mouth2) {
  const ex = 0.108 * sc, ey = cy - 0.07 * sc, my = cy - 0.168 * sc;
  c.fillStyle = OUT; c.strokeStyle = OUT; c.lineCap = 'round'; c.lineJoin = 'round';
  const brow = (x: number, y: number, ang: number, w: number, th: number) => {
    c.save(); c.translate(X(cx + x), Y(y)); c.rotate(ang);
    c.beginPath(); c.ellipse(0, 0, S(w / 2), S(th / 2), 0, 0, 7); c.fill();
    c.restore();
  };
  for (const s of [-1, 1]) {
    const x = s * ex;
    if (eyes === 'angry' || eyes === 'stern') {
      const a = eyes === 'angry' ? 0.36 : 0.16;
      // thick brow slanting down towards the nose, half-disc eye tucked right under it
      brow(x + s * 0.004 * sc, ey + 0.03 * sc, -s * a, 0.1 * sc, 0.032 * sc);
      c.save(); c.translate(X(cx + x), Y(ey)); c.rotate(-s * a * 0.45);
      const w = 0.04 * sc, h = 0.04 * sc;
      c.beginPath(); c.moveTo(-S(w), 0); c.lineTo(S(w), 0);
      c.bezierCurveTo(S(w), S(h * 1.1), -S(w), S(h * 1.1), -S(w), 0);
      c.fill(); c.restore();
    } else if (eyes === 'smug' || eyes === 'lidded') {
      // heavy straight lid + half-disc eye hanging from it
      brow(x, ey + 0.006 * sc, 0, 0.1 * sc, 0.026 * sc);
      const w = 0.036 * sc, h = 0.036 * sc;
      c.beginPath(); c.moveTo(X(cx + x - w), Y(ey)); c.lineTo(X(cx + x + w), Y(ey));
      c.bezierCurveTo(X(cx + x + w), Y(ey - h * 1.1), X(cx + x - w), Y(ey - h * 1.1), X(cx + x - w), Y(ey));
      c.fill();
    } else if (eyes === 'shock') {
      c.fillStyle = '#fff'; c.lineWidth = S(0.012 * sc);
      c.beginPath(); c.ellipse(X(cx + x), Y(ey), S(0.042 * sc), S(0.046 * sc), 0, 0, 7); c.fill(); c.stroke();
      c.fillStyle = OUT; c.beginPath(); c.arc(X(cx + x), Y(ey), S(0.013 * sc), 0, 7); c.fill();
      c.lineWidth = S(0.014 * sc);
      c.beginPath(); c.arc(X(cx + x), Y(ey + 0.02 * sc), S(0.06 * sc), Math.PI * 1.25, Math.PI * 1.75); c.stroke();
    } else if (eyes === 'happy') {
      c.lineWidth = S(0.016 * sc);
      c.beginPath(); c.arc(X(cx + x), Y(ey - 0.02 * sc), S(0.034 * sc), Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    } else if (eyes === 'closed') {
      c.lineWidth = S(0.016 * sc);
      c.beginPath(); c.moveTo(X(cx + x - 0.03 * sc), Y(ey - 0.01 * sc)); c.quadraticCurveTo(X(cx + x), Y(ey - 0.022 * sc), X(cx + x + 0.03 * sc), Y(ey - 0.01 * sc)); c.stroke();
      brow(x, ey + 0.035 * sc, -s * 0.2, 0.08 * sc, 0.02 * sc);
    } else if (eyes === 'flat') {
      brow(x, ey + 0.03 * sc, 0, 0.07 * sc, 0.016 * sc);
      c.lineWidth = S(0.014 * sc);
      c.beginPath(); c.moveTo(X(cx + x - 0.028 * sc), Y(ey - 0.004 * sc)); c.lineTo(X(cx + x + 0.028 * sc), Y(ey - 0.004 * sc)); c.stroke();
    } else {
      c.beginPath(); c.ellipse(X(cx + x), Y(ey), S(0.014 * sc), S(0.02 * sc), 0, 0, 7); c.fill();
    }
  }
  // mouth
  const mx = X(cx), m = Y(my);
  if (mouth === 'line') {
    c.lineWidth = S(0.02 * sc); c.beginPath(); c.moveTo(mx - S(0.032 * sc), m); c.lineTo(mx + S(0.032 * sc), m); c.stroke();
  } else if (mouth === 'frown') {
    c.lineWidth = S(0.013 * sc); c.beginPath(); c.arc(mx, m + S(0.035 * sc), S(0.035 * sc), Math.PI * 1.25, Math.PI * 1.75); c.stroke();
  } else if (mouth === 'stache') {
    c.beginPath(); c.ellipse(mx, m + S(0.025 * sc), S(0.04 * sc), S(0.016 * sc), 0, 0, 7); c.fill();
    c.lineWidth = S(0.01 * sc); c.beginPath(); c.moveTo(mx - S(0.02 * sc), m - S(0.005 * sc)); c.lineTo(mx + S(0.02 * sc), m - S(0.005 * sc)); c.stroke();
  } else if (mouth === 'wide' || mouth === 'wideS') {
    c.beginPath(); c.ellipse(mx, m, S(0.04 * sc), S(0.016 * sc), 0, 0, 7); c.fill();
  } else if (mouth === 'o' || mouth === 'O' || mouth === 'talk') {
    const r = (mouth === 'O' ? 0.034 : mouth === 'talk' ? 0.022 : 0.027) * sc;
    c.beginPath(); c.ellipse(mx, m, S(r * 0.8), S(r * 1.15), 0, 0, 7); c.fill();
    c.fillStyle = '#c84a46'; c.beginPath(); c.ellipse(mx, m + S(r * 0.5), S(r * 0.45), S(r * 0.4), 0, 0, 7); c.fill();
  } else {
    const w = (mouth === 'smile' ? 0.055 : mouth === 'grin' ? 0.08 : 0.065) * sc;
    const h = (mouth === 'smile' ? 0.028 : mouth === 'grin' ? 0.06 : 0.07) * sc;
    c.beginPath();
    c.moveTo(mx - S(w), m - S(0.012 * sc));
    c.quadraticCurveTo(mx, m - S(0.006 * sc), mx + S(w), m - S(0.012 * sc));
    c.quadraticCurveTo(mx + S(w * 0.92), m + S(h), mx, m + S(h));
    c.quadraticCurveTo(mx - S(w * 0.92), m + S(h), mx - S(w), m - S(0.012 * sc));
    c.closePath(); c.fill();
    if (mouth !== 'smile') {
      c.save(); c.clip();
      c.fillStyle = '#fff'; c.fillRect(mx - S(w), m - S(0.02 * sc), S(2 * w), S(0.036 * sc));
      c.strokeStyle = OUT; c.lineWidth = S(0.008 * sc); c.beginPath(); c.moveTo(mx - S(w), m + S(0.016 * sc)); c.lineTo(mx + S(w), m + S(0.016 * sc)); c.stroke();
      c.fillStyle = '#8c2f33'; c.beginPath(); c.ellipse(mx, m + S(h * 0.95), S(w * 0.6), S(h * 0.5), 0, 0, 7); c.fill();
      c.restore();
    }
  }
}

// ---------- hero face (traced from the reference, R-normalised) ----------
function heroFaceDraw(c: Ctx, hx: number, hy: number, eyes: Eyes2, mouth: Mouth2, skipEyes = false) {
  const P = (x: number, y: number): [number, number] => [X(hx + x), Y(hy + y)];
  c.save();
  c.fillStyle = OUT; c.strokeStyle = OUT; c.lineCap = 'round'; c.lineJoin = 'round';
  const bar = (x0: number, y0: number, x1: number, y1: number, th: number) => {
    c.beginPath(); c.moveTo(...P(x0, y0)); c.lineTo(...P(x1, y1)); c.lineWidth = S(th); c.stroke();
  };
  const halfDisc = (x: number, y: number, w: number, h: number, ang: number) => {
    c.save(); c.translate(...P(x, y)); c.rotate(ang);
    c.beginPath(); c.moveTo(-S(w / 2), 0); c.lineTo(S(w / 2), 0);
    c.bezierCurveTo(S(w / 2), S(h * 1.33), -S(w / 2), S(h * 1.33), -S(w / 2), 0); c.fill(); c.restore();
  };
  if (!skipEyes) for (const sd of [-1, 1] as const) {
    if (eyes === 'angry' || eyes === 'stern') {
      const k = eyes === 'angry' ? 1 : 0.5;
      // brow: outer end high, inner end low
      bar(sd * 0.136, -0.02 + (1 - k) * -0.02, sd * 0.028, -0.062 + (1 - k) * 0.02, 0.021);
      halfDisc(sd * 0.079, -0.051, 0.064, 0.033, -sd * 0.3 * k);
    } else if (eyes === 'smug' || eyes === 'lidded') {
      bar(sd * 0.142, -0.034, sd * 0.032, -0.036, 0.021);
      halfDisc(sd * 0.086, -0.045, 0.056, 0.034, 0);
    } else if (eyes === 'shock') {
      c.beginPath(); c.arc(...P(sd * 0.096, -0.06), S(0.042), 0, 7); c.fillStyle = '#fff'; c.fill();
      c.lineWidth = S(0.016); c.stroke();
      c.fillStyle = OUT; c.beginPath(); c.arc(...P(sd * 0.096, -0.06), S(0.011), 0, 7); c.fill();
    } else if (eyes === 'happy') {
      c.lineWidth = S(0.018);
      c.beginPath(); c.moveTo(...P(sd * 0.1 - 0.036, -0.09)); c.quadraticCurveTo(...P(sd * 0.1, -0.04), ...P(sd * 0.1 + 0.036, -0.09)); c.stroke();
    } else if (eyes === 'closed') {
      c.lineWidth = S(0.016);
      c.beginPath(); c.moveTo(...P(sd * 0.086 - 0.028, -0.06)); c.quadraticCurveTo(...P(sd * 0.086, -0.075), ...P(sd * 0.086 + 0.028, -0.06)); c.stroke();
      bar(sd * 0.139, -0.034, sd * 0.034, -0.036, 0.014);
    } else if (eyes === 'flat') {
      bar(sd * 0.125, -0.04, sd * 0.05, -0.04, 0.016);
      bar(sd * 0.11, -0.07, sd * 0.06, -0.07, 0.012);
    } else {
      c.beginPath(); c.ellipse(...P(sd * 0.086, -0.06), S(0.016), S(0.022), 0, 0, 7); c.fill();
    }
  }
  // ---- mouth ----
  if (mouth === 'line') {
    bar(-0.04, -0.175, 0.04, -0.176, 0.013);
  } else if (mouth === 'frown') {
    c.lineWidth = S(0.013); c.beginPath(); c.moveTo(...P(-0.04, -0.185)); c.quadraticCurveTo(...P(0, -0.16), ...P(0.04, -0.185)); c.stroke();
  } else if (mouth === 'wide' || mouth === 'wideS') {
    // flat open talking mouth (dark oval, red inside)
    const w = mouth === 'wide' ? 0.054 : 0.04, h = mouth === 'wide' ? 0.021 : 0.016, y = -0.182;
    c.beginPath(); c.ellipse(...P(0, y), S(w), S(h), 0, 0, 7);
    c.fillStyle = '#2a0f14'; c.fill(); c.lineWidth = S(0.009); c.stroke();
    c.save(); c.beginPath(); c.ellipse(...P(0, y), S(w), S(h), 0, 0, 7); c.clip();
    c.fillStyle = '#8e2433'; c.beginPath(); c.ellipse(...P(0, y - h * 0.9), S(w * 0.6), S(h * 0.7), 0, 0, 7); c.fill();
    if (mouth === 'wide') { c.fillStyle = '#ffffff'; c.fillRect(...P(-w, y + h), S(2 * w), S(h * 0.75)); }
    c.restore();
    c.beginPath(); c.ellipse(...P(0, y), S(w), S(h), 0, 0, 7); c.lineWidth = S(0.009); c.strokeStyle = OUT; c.stroke();
  } else if (mouth === 'o' || mouth === 'O' || mouth === 'talk') {
    // rounded "tombstone" open mouth, dark with red inside
    const w = mouth === 'O' ? 0.042 : mouth === 'talk' ? 0.03 : 0.038, top = -0.14, bot = mouth === 'talk' ? -0.2 : -0.245;
    c.beginPath(); c.moveTo(...P(-w, (top + bot) / 2));
    c.bezierCurveTo(...P(-w, top + 0.012), ...P(w, top + 0.012), ...P(w, (top + bot) / 2));
    c.bezierCurveTo(...P(w, bot - 0.01), ...P(-w, bot - 0.01), ...P(-w, (top + bot) / 2));
    c.fillStyle = '#2a0f14'; c.fill(); c.lineWidth = S(0.01); c.stroke();
    c.save(); c.clip();
    c.fillStyle = '#8e2433'; c.beginPath(); c.ellipse(...P(0, bot + 0.01), S(w * 0.8), S((top - bot) * 0.35), 0, 0, 7); c.fill();
    c.restore();
  } else {
    // D-shaped grin with a band of upper teeth and a dark tongue
    const big = mouth === 'grin' || mouth === 'open';
    if (mouth === 'smile') {
      // lopsided smirk line
      c.lineWidth = S(0.013); c.beginPath(); c.moveTo(...P(-0.03, -0.162)); c.quadraticCurveTo(...P(0.03, -0.19), ...P(0.088, -0.15)); c.stroke();
      c.restore(); return;
    }
    const xl = -0.085, xr = 0.088, top = -0.138, bot = mouth === 'open' ? -0.25 : -0.235;
    const dPath = () => {
      c.beginPath(); c.moveTo(...P(xl, top));
      c.quadraticCurveTo(...P(0.003, top - 0.006), ...P(xr, top));
      c.bezierCurveTo(...P(xr + 0.004, bot - 0.028), ...P(xl - 0.004, bot - 0.028), ...P(xl, top));
      c.closePath();
    };
    dPath();
    c.fillStyle = '#4a1219'; c.fill();
    if (big) {
      c.save(); c.clip();
      c.fillStyle = '#ffffff'; c.fillRect(X(hx + xl - 0.01), Y(hy + top + 0.01), S(xr - xl + 0.02), S(0.034));
      c.fillStyle = '#a92c3a'; c.beginPath(); c.ellipse(...P(0.004, bot + 0.002), S(0.045), S(0.024), 0, 0, 7); c.fill();
      c.restore();
    }
    dPath(); c.lineWidth = S(0.012); c.strokeStyle = OUT; c.stroke();
  }
  c.restore();
}

// ---------- limbs ----------
export function armPts(side: 1 | -1, a: Arm2, sx: number, sy: number) {
  const L1 = 0.21, L2 = 0.2;
  const ex = sx + side * Math.sin(a.a1) * L1, ey = sy - Math.cos(a.a1) * L1;
  const hx = ex + side * Math.sin(a.a2) * L2, hy = ey - Math.cos(a.a2) * L2;
  return { ex, ey, hx, hy };
}
function stick(c: Ctx, pts: [number, number][], w = 0.03) {
  c.beginPath(); c.moveTo(X(pts[0][0]), Y(pts[0][1]));
  for (const p of pts.slice(1)) c.lineTo(X(p[0]), Y(p[1]));
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = OUT; c.lineWidth = S(w); c.stroke();
}
function mitten(c: Ctx, x: number, y: number, ang: number, col = '#7b4527', sc = 1.3) {
  c.save(); c.translate(X(x), Y(y)); c.rotate(ang);
  c.beginPath(); c.ellipse(0, S(0.02 * sc), S(0.042 * sc), S(0.05 * sc), 0, 0, 7);
  strokeFill(c, col, 0.016);
  c.beginPath(); c.ellipse(-S(0.04 * sc), S(0.0), S(0.018 * sc), S(0.028 * sc), -0.5, 0, 7);
  strokeFill(c, col, 0.014);
  c.fillStyle = 'rgba(255,220,180,0.25)'; c.beginPath(); c.ellipse(S(0.012 * sc), S(0.005 * sc), S(0.014 * sc), S(0.02 * sc), 0, 0, 7); c.fill();
  c.restore();
}
function leg(c: Ctx, hx: number, hy: number, ax: number, ay: number, side: number, outer = 0.036, inner = 0.018, col = '#2c2a2e', maxBend = 0.03) {
  const L = 0.238;
  const dx = ax - hx, dy = ay - hy, D = Math.max(1e-4, Math.hypot(dx, dy));
  const h = Math.sqrt(Math.max(0, L * L - (D / 2) * (D / 2)));
  let px = -dy / D, py = dx / D; if (px * side < 0) { px = -px; py = -py; }
  // the knee mostly points at the camera when running (foreshortened): only a small sideways bend shows
  const bend = Math.min(Math.max(h * 0.5, 0.008), maxBend);
  const kx = (hx + ax) / 2 + px * bend, ky = (hy + ay) / 2 + py * bend;
  // each segment bowed a little the same way: no ruler-straight lines
  const ctl = (x0: number, y0: number, x1: number, y1: number) => {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1e-4;
    let nx = -(y1 - y0) / l, ny = (x1 - x0) / l; if (nx * side < 0) { nx = -nx; ny = -ny; }
    return [(x0 + x1) / 2 + nx * 0.012, (y0 + y1) / 2 + ny * 0.012];
  };
  const [c1x, c1y] = ctl(hx, hy, kx, ky), [c2x, c2y] = ctl(kx, ky, ax, ay);
  const path = (o = 0) => { c.beginPath(); c.moveTo(X(hx + o), Y(hy)); c.quadraticCurveTo(X(c1x + o), Y(c1y), X(kx + o), Y(ky)); c.quadraticCurveTo(X(c2x + o), Y(c2y), X(ax + o), Y(ay)); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  path(); c.strokeStyle = OUT; c.lineWidth = S(outer); c.stroke();
  path(); c.strokeStyle = col; c.lineWidth = S(inner); c.stroke();
  // sun-side highlight (sun from the left)
  path(-inner * 0.22); c.strokeStyle = 'rgba(140,138,146,0.4)'; c.lineWidth = S(inner * 0.3); c.stroke();
}
function boot(c: Ctx, x: number, y: number, lift: number, col = '#7b4527', laces = true) {
  c.save();
  if (lift > 0.35) {
    // foot swinging towards camera: foreshortened oval with the sole showing
    const h = 0.2, w = 0.05;
    c.beginPath(); c.ellipse(X(x), Y(y + h / 2), S(w), S(h / 2), 0, 0, 7);
    const g = c.createLinearGradient(X(x - w), 0, X(x + w), 0); g.addColorStop(0, '#7e4a2a'); g.addColorStop(1, '#4e2c17');
    strokeFill(c, g, 0.022);
    if (laces) {
      c.strokeStyle = '#efe2c6'; c.lineWidth = S(0.007);
      for (let i = 0; i < 4; i++) { const yy = y + h - 0.05 - i * 0.03; c.beginPath(); c.moveTo(X(x - 0.014), Y(yy)); c.lineTo(X(x + 0.014), Y(yy - 0.018)); c.moveTo(X(x + 0.014), Y(yy)); c.lineTo(X(x - 0.014), Y(yy - 0.018)); c.stroke(); }
    }
    c.restore();
    return;
  }
  const H = 0.15, top = 0.034, bot = 0.06;
  const bp = () => {
    c.beginPath();
    c.moveTo(X(x - top), Y(y + H));
    c.lineTo(X(x + top), Y(y + H));
    c.quadraticCurveTo(X(x + bot * 0.95), Y(y + H * 0.45), X(x + bot), Y(y + 0.02));
    c.quadraticCurveTo(X(x + bot), Y(y), X(x + bot - 0.015), Y(y));
    c.lineTo(X(x - bot + 0.015), Y(y));
    c.quadraticCurveTo(X(x - bot), Y(y), X(x - bot), Y(y + 0.02));
    c.quadraticCurveTo(X(x - bot * 0.95), Y(y + H * 0.45), X(x - top), Y(y + H));
    c.closePath();
  };
  bp();
  const g = c.createLinearGradient(X(x - bot), 0, X(x + bot), 0);
  g.addColorStop(0, '#8b5432'); g.addColorStop(0.6, '#71411f'); g.addColorStop(1, '#55301a');
  strokeFill(c, g, 0.022);
  // welt + sole, toe cap seam, sun highlight
  c.save(); c.clip();
  c.fillStyle = '#2a1a10'; c.fillRect(X(x - bot), Y(y + 0.024), S(2 * bot), S(0.03));
  c.strokeStyle = 'rgba(25,14,8,0.8)'; c.lineWidth = S(0.008);
  c.beginPath(); c.moveTo(X(x - bot), Y(y + 0.05)); c.quadraticCurveTo(X(x), Y(y + 0.075), X(x + bot), Y(y + 0.05)); c.stroke();
  c.fillStyle = 'rgba(255,214,170,0.22)'; c.beginPath(); c.ellipse(X(x - bot * 0.5), Y(y + 0.09), S(0.012), S(0.045), 0.15, 0, 7); c.fill();
  c.fillStyle = 'rgba(30,15,5,0.28)'; c.fillRect(X(x + bot * 0.45), Y(y + H), S(bot), S(H));
  c.restore();
  bp(); c.lineWidth = S(0.022); c.strokeStyle = OUT; c.stroke();
  // tongue + laces
  c.fillStyle = 'rgba(255,225,190,0.16)'; c.fillRect(X(x - 0.016), Y(y + H - 0.005), S(0.032), S(H - 0.04));
  if (laces) {
    c.strokeStyle = '#f0e4c8'; c.lineWidth = S(0.0075);
    for (let i = 0; i < 4; i++) {
      const yy = y + H - 0.022 - i * 0.026;
      c.beginPath(); c.moveTo(X(x - 0.014), Y(yy)); c.lineTo(X(x + 0.014), Y(yy - 0.017));
      c.moveTo(X(x + 0.014), Y(yy)); c.lineTo(X(x - 0.014), Y(yy - 0.017)); c.stroke();
    }
  }
  c.restore();
}

// ---------- scarf ----------
function ribbedTube(c: Ctx, pts: [number, number][], w: number) {
  if (pts.length < 2) return;
  const path = () => {
    c.beginPath(); c.moveTo(X(pts[0][0]), Y(pts[0][1]));
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      c.quadraticCurveTo(X(pts[i][0]), Y(pts[i][1]), X(mx), Y(my));
    }
    const e = pts[pts.length - 1]; c.lineTo(X(e[0]), Y(e[1]));
  };
  c.lineCap = 'butt'; c.lineJoin = 'round';
  path(); c.strokeStyle = OUT; c.lineWidth = S(w + LW * 1.6); c.stroke();
  path(); c.strokeStyle = '#efb52c'; c.lineWidth = S(w); c.stroke();
  // light side
  c.save(); c.translate(-S(w * 0.18), -S(w * 0.08));
  path(); c.strokeStyle = '#f8cd4c'; c.lineWidth = S(w * 0.45); c.stroke(); c.restore();
  // ribs
  c.strokeStyle = 'rgba(160,104,18,0.85)'; c.lineWidth = S(0.006);
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const L = Math.hypot(x1 - x0, y1 - y0);
    const nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    for (let d = (0.03 - (acc % 0.03)); d < L; d += 0.03) {
      const px = x0 + ((x1 - x0) * d) / L, py = y0 + ((y1 - y0) * d) / L;
      c.beginPath(); c.moveTo(X(px + nx * w * 0.42), Y(py + ny * w * 0.42)); c.lineTo(X(px - nx * w * 0.42), Y(py - ny * w * 0.42)); c.stroke();
    }
    acc += L;
  }
  // fringe
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
  c.strokeStyle = '#d99a22'; c.lineWidth = S(0.009);
  for (let k = -2; k <= 2; k++) {
    const px = b[0] - dy * k * w * 0.2, py = b[1] + dx * k * w * 0.2;
    c.beginPath(); c.moveTo(X(px), Y(py)); c.lineTo(X(px + dx * 0.035), Y(py + dy * 0.035)); c.stroke();
  }
}
export function scarfPts(t: number, wind: THREE.Vector3, hold: { x: number; y: number } | null, n = 9) {
  const pts: [number, number][] = [[0.15, 1.12]];
  let dx = 0.15, dy = -1;
  const seg = 0.068;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const fx = Math.sin(t * 9 + i * 0.9) * 0.4 * Math.abs(wind.x) * k;
    const fy = Math.sin(t * 7.3 + i * 1.2) * 0.35 * Math.abs(wind.x) * k;
    let tx = wind.x * 1.7 * k + fx, ty = -1 + wind.y * 1.5 * k + fy;
    const l = Math.hypot(tx, ty); tx /= l; ty /= l;
    dx = dx * 0.45 + tx * 0.55; dy = dy * 0.45 + ty * 0.55;
    const l2 = Math.hypot(dx, dy); dx /= l2; dy /= l2;
    pts.push([pts[i - 1][0] + dx * seg, pts[i - 1][1] + dy * seg]);
  }
  if (hold) {
    // bend the tail so its end meets the hand
    const e = pts[pts.length - 1];
    const ox = hold.x - e[0], oy = hold.y - e[1];
    for (let i = 1; i < pts.length; i++) {
      const k = Math.pow(i / (pts.length - 1), 1.6);
      pts[i] = [pts[i][0] + ox * k, pts[i][1] + oy * k];
    }
  }
  return pts;
}

// ---------- hero ----------
export function drawHero(c: Ctx, p: Pose2, eyes: Eyes2, mouth: Mouth2, t: number, wind: THREE.Vector3, back = false) {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  // squash & bob about the feet
  c.translate(X(0), Y(0)); c.scale(1 / Math.sqrt(p.squash), p.squash); c.translate(-X(0), -Y(0));
  c.translate(0, -S(p.bob));

  // inner coat shadow visible under the hem (gives the coat thickness)
  c.beginPath(); c.ellipse(X(0), Y(0.535), S(0.18), S(0.03), 0, 0, 7); c.fillStyle = '#123a44'; c.fill();
  // legs: soft two-segment legs (slight bow, visible knee when lifted) + asymmetric, splayed stance
  const hipY = 0.57;
  const still = 1 - (p.run ?? 0);
  for (const [s, ang, lift] of [[-1, p.legL, p.liftL], [1, p.legR, p.liftR]] as const) {
    const hx = s * 0.065;
    const stY = (s < 0 ? 0.014 : 0) * still;
    const stX = s * 0.045 * still + (s < 0 ? -0.006 : 0.004) * still;
    const fy = lift * 0.28 + stY, fx = hx + Math.sin(ang) * (hipY - fy) + s * 0.01 + stX;
    leg(c, hx, hipY, fx, fy + 0.1, s, 0.036, 0.018, '#2c2a2e', 0.012 + 0.012 * lift);
    const rot = (s < 0 ? 0.07 : -0.035) * still + s * lift * 0.05;
    c.save(); c.translate(X(fx), Y(fy)); c.rotate(rot); c.scale(1 + lift * 0.25, 1 + lift * 0.25); c.translate(-X(fx), -Y(fy));
    boot(c, fx, fy, lift);
    c.restore();
  }

  // upper body sits lower (shorter legs than a realistic figure)
  c.translate(0, S(0.07));
  const sh = 1.07;
  const Lp = armPts(-1, p.L, -0.175, sh), Rp = armPts(1, p.R, 0.175, sh);
  // arms that go behind the body (raised high) are drawn later anyway; draw low arms first
  const drawArm = (side: 1 | -1, a: Arm2, ap: ReturnType<typeof armPts>, sx: number) => {
    // smooth bendy arm through the elbow
    c.beginPath(); c.moveTo(X(sx), Y(sh));
    const cx2 = 2 * ap.ex - (sx + ap.hx) / 2, cy2 = 2 * ap.ey - (sh + ap.hy) / 2;
    c.quadraticCurveTo(X(cx2), Y(cy2), X(ap.hx), Y(ap.hy));
    c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = S(0.03); c.stroke();
    const ang = Math.atan2(ap.hx - ap.ex, -(ap.hy - ap.ey));
    mitten(c, ap.hx, ap.hy, -ang * 1 + (side < 0 ? 0 : 0) + (a.glove ?? 0), '#7b4527');
  };

  // coat (bottom edge is a curved, slightly tilted ellipse like the reference)
  const hemT = 0.012 + Math.sin(t * Math.PI * 2 * 1.9) * 0.012 * (p.liftL + p.liftR > 0.05 ? 1 : 0);
  c.save();
  c.translate(X(0), Y(0.85)); c.rotate(p.lean); c.translate(-X(0), -Y(0.85));
  // shorter coat, like the reference (bottom ~0.62)
  // body width measured against the head in the reference: coat ≈ head width (+4%), not wider
  c.translate(X(0), Y(1.17)); c.scale(0.89, 0.96); c.translate(-X(0), -Y(1.17));
  c.beginPath();
  c.moveTo(X(-0.225), Y(1.17));
  c.bezierCurveTo(X(-0.245), Y(1.0), X(-0.268), Y(0.8), X(-0.272), Y(0.69));
  // rounded, sagging hem: corners roll under, the middle hangs lowest (not a ruler line)
  c.bezierCurveTo(X(-0.274), Y(0.6 + hemT), X(-0.2), Y(0.535 + hemT), X(0), Y(0.525));
  c.bezierCurveTo(X(0.2), Y(0.535 - hemT), X(0.274), Y(0.6 - hemT), X(0.272), Y(0.69));
  c.bezierCurveTo(X(0.268), Y(0.8), X(0.245), Y(1.0), X(0.225), Y(1.17));
  c.closePath();
  const g = c.createLinearGradient(X(-0.27), 0, X(0.27), 0);
  g.addColorStop(0, '#4f97a1'); g.addColorStop(0.18, '#438a95'); g.addColorStop(0.75, '#3b7e89'); g.addColorStop(1, '#2d6670');
  strokeFill(c, g);
  c.save(); c.clip();
  // hem band following the curved bottom, with its own outline
  c.beginPath();
  c.moveTo(X(-0.3), Y(0.67 + hemT)); c.bezierCurveTo(X(-0.22), Y(0.6 + hemT), X(0.22), Y(0.6 - hemT), X(0.3), Y(0.67 - hemT));
  c.lineTo(X(0.3), Y(0.45)); c.lineTo(X(-0.3), Y(0.45)); c.closePath();
  c.fillStyle = '#2b6d78'; c.fill();
  // knit rib lines on the waistband
  c.strokeStyle = 'rgba(12,60,70,0.75)'; c.lineWidth = S(0.006);
  for (let i = -14; i <= 14; i++) { const xx = i * 0.02; c.beginPath(); c.moveTo(X(xx), Y(0.68)); c.lineTo(X(xx * 0.92), Y(0.45)); c.stroke(); }
  c.beginPath(); c.moveTo(X(-0.3), Y(0.67 + hemT)); c.bezierCurveTo(X(-0.22), Y(0.6 + hemT), X(0.22), Y(0.6 - hemT), X(0.3), Y(0.67 - hemT));
  c.strokeStyle = OUT; c.lineWidth = S(0.012); c.stroke();
  // left lit edge
  c.fillStyle = 'rgba(140,200,205,0.3)'; c.fillRect(X(-0.26), Y(1.2), S(0.035), S(0.6));
  // front seam
  c.strokeStyle = '#8fdbe4'; c.lineWidth = S(0.008);
  c.beginPath(); c.moveTo(X(0.02), Y(1.02)); c.lineTo(X(0.02), Y(0.6)); c.stroke();
  // collar lapels
  if (!back) {
  for (const sd of [-1, 1]) {
    c.beginPath();
    c.moveTo(X(sd * 0.25), Y(1.19)); c.lineTo(X(sd * 0.2), Y(1.02)); c.lineTo(X(sd * 0.02), Y(0.93)); c.lineTo(X(0), Y(1.19)); c.closePath();
    c.fillStyle = sd < 0 ? '#f1e6cb' : '#e2d3b2'; c.fill();
    c.strokeStyle = OUT; c.lineWidth = S(0.012); c.stroke();
  }
  c.beginPath(); c.moveTo(X(0.0), Y(1.19)); c.lineTo(X(0.02), Y(0.93)); c.lineTo(X(0.2), Y(1.02)); c.closePath();
  c.fillStyle = '#d6c6a3'; c.fill();
  }
  c.restore();
  // pockets (outlined slits)
  if (!back) for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(X(s * 0.102), Y(0.82)); c.lineTo(X(s * 0.116), Y(0.82)); c.lineTo(X(s * 0.134), Y(0.68)); c.lineTo(X(s * 0.12), Y(0.68)); c.closePath();
    strokeFill(c, '#2d6670', 0.008);
  }
  c.restore();

  // scarf neck wrap
  rrect(c, -0.215, 1.06, 0.215, 1.215, 0.07);
  const sg = c.createLinearGradient(0, Y(1.215), 0, Y(1.06));
  sg.addColorStop(0, '#f8cc4a'); sg.addColorStop(1, '#d99a22');
  strokeFill(c, sg);
  c.strokeStyle = 'rgba(150,96,16,0.85)'; c.lineWidth = S(0.007);
  for (let x = -0.19; x < 0.2; x += 0.03) { c.beginPath(); c.moveTo(X(x), Y(1.075)); c.lineTo(X(x + 0.008), Y(1.2)); c.stroke(); }

  // arms
  drawArm(-1, p.L, Lp, -0.175);
  const holdK = p.scarfHold;
  drawArm(1, p.R, Rp, 0.175);
  // running into the wind: the tail streams sideways across the chest, hands drawn over it
  if ((p.scarfFly ?? 0) > 0.5) {
    const pts: [number, number][] = [];
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      pts.push([-0.1 + k * 0.47, 1.02 - k * 0.05 + Math.sin(t * 15 - i * 0.9) * 0.018 * k]);
    }
    ribbedTube(c, pts, 0.125);
    mitten(c, Lp.hx, Lp.hy, -Math.atan2(Lp.hx - Lp.ex, -(Lp.hy - Lp.ey)), '#7b4527');
    mitten(c, Rp.hx, Rp.hy, -Math.atan2(Rp.hx - Rp.ex, -(Rp.hy - Rp.ey)), '#7b4527');
  } else {
  // scarf tail (over the right shoulder)
  if (holdK <= 0.5) {
    // second, shorter tail hanging in front
    const sp2 = scarfPts(t + 0.37, wind.clone().multiplyScalar(0.8), null, 8).map(([x, y]) => [x - 0.12, y - 0.02] as [number, number]);
    ribbedTube(c, sp2, 0.115);
  }
  const sp = scarfPts(t, wind, holdK > 0.5 ? { x: Rp.hx - 0.01, y: Rp.hy + 0.05 } : null);
  ribbedTube(c, sp, 0.125);
  if (holdK > 0.5) mitten(c, Rp.hx, Rp.hy, -Math.atan2(Rp.hx - Rp.ex, -(Rp.hy - Rp.ey)), '#7b4527');
  }

  // head
  const hx = 0, hy = 1.41, R = 0.27;
  c.save();
  c.translate(X(hx), Y(1.15)); c.rotate(p.tilt); c.scale(0.9, 0.9); c.translate(-X(hx), -Y(1.15));
  // ear flaps behind outline
  c.beginPath(); c.arc(X(hx), Y(hy), S(R), 0, 7);
  const hg = c.createRadialGradient(X(hx - 0.08), Y(hy + 0.06), S(0.05), X(hx), Y(hy), S(R));
  hg.addColorStop(0, '#fbf8ef'); hg.addColorStop(0.62, '#f1ede4'); hg.addColorStop(1, '#d3cfd8');
  strokeFill(c, hg, 0.026);
  // ear flaps hang from the cap, mostly outside the head circle
  for (const sd of [-1, 1]) {
    const fx = hx + sd * 0.25;
    rrect(c, fx - 0.03, hy - 0.06, fx + 0.03, hy + 0.15, 0.03);
    strokeFill(c, '#8f5b33', 0.018);
    rrect(c, fx - sd * 0.01 - 0.009, hy - 0.035, fx - sd * 0.01 + 0.009, hy + 0.12, 0.008);
    c.fillStyle = '#f3e6c9'; c.fill();
  }
  // the cap: a separate dome, wider than the head, sitting on top of it
  const CW2 = 0.285, lo = back ? -0.1 : 0;
  const capPath = () => {
    c.beginPath();
    c.moveTo(X(hx - CW2), Y(hy + 0.07 + lo));
    c.bezierCurveTo(X(hx - CW2 - 0.015), Y(hy + 0.31), X(hx - 0.18), Y(hy + 0.385), X(hx), Y(hy + 0.385));
    c.bezierCurveTo(X(hx + 0.18), Y(hy + 0.385), X(hx + CW2 + 0.015), Y(hy + 0.31), X(hx + CW2), Y(hy + 0.07 + lo));
    c.quadraticCurveTo(X(hx), Y(hy + 0.005 + lo), X(hx - CW2), Y(hy + 0.07 + lo));
    c.closePath();
  };
  capPath();
  const cg = c.createLinearGradient(0, Y(hy + 0.37), 0, Y(hy));
  cg.addColorStop(0, '#a87046'); cg.addColorStop(1, '#8a5632');
  c.fillStyle = cg; c.fill();
  c.save(); capPath(); c.clip();
  // seams
  c.strokeStyle = '#55331b'; c.lineWidth = S(0.008);
  for (const sx of [-1, 0, 1]) {
    c.beginPath(); c.moveTo(X(hx + sx * 0.025), Y(hy + 0.37));
    c.quadraticCurveTo(X(hx + sx * 0.17), Y(hy + 0.31), X(hx + sx * 0.2), Y(hy + 0.2)); c.stroke();
  }
  const band = (y0: number, y1: number, col: string) => {
    c.beginPath();
    c.moveTo(X(hx - CW2 - 0.02), Y(hy + y0 + 0.03)); c.quadraticCurveTo(X(hx), Y(hy + y0 - 0.02), X(hx + CW2 + 0.02), Y(hy + y0 + 0.03));
    c.lineTo(X(hx + CW2 + 0.02), Y(hy + y1 + 0.03)); c.quadraticCurveTo(X(hx), Y(hy + y1 - 0.02), X(hx - CW2 - 0.02), Y(hy + y1 + 0.03));
    c.closePath(); c.fillStyle = col; c.fill();
  };
  if (!back) {
    band(0.118, 0.232, '#221b18');
    band(0.1, 0.114, '#f2e9d4');
    c.beginPath(); c.moveTo(X(hx - 0.24), Y(hy + 0.205)); c.quadraticCurveTo(X(hx - 0.17), Y(hy + 0.19), X(hx - 0.13), Y(hy + 0.19));
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = S(0.006); c.stroke();
  } else {
    band(0.13, 0.2, '#221b18');
  }
  c.restore();
  capPath(); c.lineWidth = S(0.024); c.strokeStyle = OUT; c.stroke();
  // goggles
  if (!back) for (const sd of [-1, 1]) {
    const gx = hx + sd * 0.11, gy = hy + 0.19;
    c.beginPath(); c.arc(X(gx), Y(gy), S(0.052), 0, 7); strokeFill(c, '#b8903f', 0.02);
    c.beginPath(); c.arc(X(gx), Y(gy), S(0.035), 0, 7); strokeFill(c, '#a7d8c2', 0.007);
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(X(gx - 0.009), Y(gy + 0.009), S(0.01), S(0.007), -0.6, 0, 7); c.fill();
  }
  if (!back) { c.fillStyle = '#c8a050'; c.fillRect(X(hx - 0.06), Y(hy + 0.197), S(0.12), S(0.014)); }
  if (!back) heroFaceDraw(c, hx, hy, eyes, mouth);
  c.restore();

  c.restore();
}

// ---------- soldier ----------
export function drawSoldier(c: Ctx, p: Pose2, eyes: Eyes2, mouth: Mouth2, upper = false, tanker = false, peaked = false) {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  c.translate(X(0), Y(0)); c.scale(1 / Math.sqrt(p.squash), p.squash); c.translate(-X(0), -Y(0));
  if (!upper) {
    for (const s of [-1, 1]) {
      leg(c, s * 0.05, 0.5, s * 0.075 + (s < 0 ? -0.006 : 0.004), 0.07, s, 0.03, 0.014, '#2c2b2e');
      const bx = s * 0.075 + (s < 0 ? -0.006 : 0.004);
      c.save(); c.translate(X(bx), Y(0)); c.rotate(s < 0 ? 0.06 : -0.04); c.translate(-X(bx), -Y(0));
      rrect(c, bx - 0.042, 0, bx + 0.042, 0.11, 0.022);
      const bg = c.createLinearGradient(X(bx - 0.04), 0, X(bx + 0.04), 0); bg.addColorStop(0, '#3a3532'); bg.addColorStop(1, '#1b1817');
      strokeFill(c, bg, 0.014);
      c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(X(bx - 0.03), Y(0.1), S(0.012), S(0.07));
      c.restore();
    }
  }
  // arms
  for (const s of [-1, 1] as const) {
    const a = s < 0 ? p.L : p.R;
    const ap = armPts(s, a, s * 0.145, 0.98);
    stick(c, [[s * 0.145, 0.98], [ap.ex, ap.ey], [ap.hx, ap.hy]], 0.02);
    c.beginPath(); c.arc(X(ap.hx), Y(ap.hy), S(0.024), 0, 7); strokeFill(c, '#2a2826', 0.012);
  }
  // body: long greatcoat (narrower than the head, like the reference)
  c.beginPath();
  c.moveTo(X(-0.12), Y(1.08));
  c.bezierCurveTo(X(-0.2), Y(0.95), X(-0.215), Y(0.6), X(-0.15), Y(0.46));
  c.quadraticCurveTo(X(0), Y(0.42), X(0.15), Y(0.46));
  c.bezierCurveTo(X(0.215), Y(0.6), X(0.2), Y(0.95), X(0.12), Y(1.08));
  c.closePath();
  const g = c.createLinearGradient(X(-0.22), 0, X(0.22), 0);
  g.addColorStop(0, '#55575a'); g.addColorStop(0.35, '#424446'); g.addColorStop(1, '#27282a');
  strokeFill(c, g);
  c.save(); c.clip();
  // front opening, buttons, belt + buckle, pockets, collar tabs
  c.strokeStyle = '#1c1c1d'; c.lineWidth = S(0.008);
  c.beginPath(); c.moveTo(X(0.012), Y(1.06)); c.lineTo(X(0.012), Y(0.43)); c.stroke();
  c.fillStyle = '#9a9a8e';
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(X(0.045), Y(0.98 - i * 0.075), S(0.0085), 0, 7); c.fill(); }
  c.fillStyle = '#1d1a18'; c.fillRect(X(-0.25), Y(0.71), S(0.5), S(0.04));
  c.fillStyle = '#a89a6a'; c.fillRect(X(-0.02), Y(0.715), S(0.04), S(0.05));
  c.fillStyle = '#1d1a18'; c.fillRect(X(-0.01), Y(0.705), S(0.02), S(0.03));
  c.strokeStyle = 'rgba(20,20,20,0.7)'; c.lineWidth = S(0.006);
  for (const s of [-1, 1]) { c.strokeRect(X(s * 0.105 - 0.035), Y(0.9), S(0.07), S(0.05)); }
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(X(-0.2), Y(1.08), S(0.04), S(0.6));
  c.restore();
  // collar + tabs
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(X(s * 0.01), Y(1.04)); c.lineTo(X(s * 0.1), Y(1.1)); c.lineTo(X(s * 0.085), Y(1.02)); c.closePath();
    strokeFill(c, '#3d3f41', 0.01);
    c.fillStyle = tanker ? '#c9c4b2' : '#b02a2a'; c.fillRect(X(s * 0.065 - 0.012), Y(1.07), S(0.024), S(0.02));
  }
  if (tanker) {
    // pale chest insignia (wings/eagle-like squiggle)
    c.strokeStyle = '#e6e1d4'; c.lineWidth = S(0.009); c.lineCap = 'round';
    c.beginPath(); c.moveTo(X(-0.11), Y(0.93)); c.quadraticCurveTo(X(-0.07), Y(0.97), X(-0.04), Y(0.93)); c.quadraticCurveTo(X(-0.07), Y(0.92), X(-0.1), Y(0.9)); c.stroke();
    c.beginPath(); c.arc(X(-0.075), Y(0.875), S(0.014), 0, 7); c.fillStyle = '#e6e1d4'; c.fill();
  }
  // head with ears
  const hy = 1.27, R = 0.19;
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(X(s * (R + 0.005)), Y(hy - 0.01), S(0.04), S(0.05), 0, 0, 7); strokeFill(c, '#eeeceb', 0.016); c.beginPath(); c.ellipse(X(s * (R + 0.01)), Y(hy - 0.01), S(0.015), S(0.025), 0, 0, 7); c.fillStyle = 'rgba(190,170,165,0.55)'; c.fill(); }
  c.beginPath(); c.arc(X(0), Y(hy), S(R), 0, 7);
  strokeFill(c, '#f5f4f2', 0.02);
  // soft cheek shade on the shadow side
  c.save(); c.beginPath(); c.arc(X(0), Y(hy), S(R - 0.01), 0, 7); c.clip();
  c.fillStyle = 'rgba(150,145,160,0.13)'; c.beginPath(); c.arc(X(0.07), Y(hy - 0.02), S(R), 0, 7); c.fill(); c.restore();
  if (peaked) {
    // officer's peaked cap: tall crown, band, silver cockade, shiny visor
    c.beginPath();
    c.moveTo(X(-R + 0.005), Y(hy + 0.08));
    c.lineTo(X(-R - 0.06), Y(hy + 0.21)); c.quadraticCurveTo(X(0), Y(hy + 0.3), X(R + 0.06), Y(hy + 0.21));
    c.lineTo(X(R - 0.005), Y(hy + 0.08)); c.closePath();
    const cg = c.createLinearGradient(X(-R), 0, X(R), 0); cg.addColorStop(0, '#404342'); cg.addColorStop(1, '#232524');
    strokeFill(c, cg, 0.016);
    c.fillStyle = '#151615'; c.fillRect(X(-R + 0.0), Y(hy + 0.135), S(2 * R), S(0.045));
    c.fillStyle = '#cfcfc8'; c.beginPath(); c.arc(X(0), Y(hy + 0.115), S(0.018), 0, 7); c.fill();
    c.fillStyle = '#b8b8ae'; c.beginPath(); c.ellipse(X(0), Y(hy + 0.19), S(0.035), S(0.015), 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(X(0.0), Y(hy + 0.08), S(R * 1.02), S(0.034), 0, 0, Math.PI); strokeFill(c, '#121212', 0.01);
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(X(-0.07), Y(hy + 0.07), S(0.05), S(0.008), 0, 0, 7); c.fill();
    face(c, 0, hy - 0.005, 0.78, eyes, mouth);
    c.restore();
    return;
  }
  // helmet
  c.beginPath();
  c.moveTo(X(-R - 0.035), Y(hy + 0.04));
  c.quadraticCurveTo(X(-R - 0.01), Y(hy + R + 0.09), X(0), Y(hy + R + 0.07));
  c.quadraticCurveTo(X(R + 0.01), Y(hy + R + 0.09), X(R + 0.035), Y(hy + 0.04));
  c.quadraticCurveTo(X(0), Y(hy + 0.08), X(-R - 0.035), Y(hy + 0.04));
  c.closePath();
  const hg = c.createLinearGradient(X(-R), 0, X(R), 0); hg.addColorStop(0, '#3e413f'); hg.addColorStop(1, '#232524');
  strokeFill(c, hg, 0.016);
  c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.ellipse(X(-0.07), Y(hy + 0.19), S(0.055), S(0.02), -0.3, 0, 7); c.fill();
  if (tanker) {
    for (const s of [-1, 1]) { c.beginPath(); c.arc(X(s * (R + 0.01)), Y(hy + 0.02), S(0.05), 0, 7); strokeFill(c, '#2b2d2c', 0.014); c.beginPath(); c.arc(X(s * (R + 0.01)), Y(hy + 0.02), S(0.02), 0, 7); c.fillStyle = '#5a5a5a'; c.fill(); }
  }
  face(c, 0, hy - 0.005, 0.78, eyes, mouth);
  if (tanker) {
    c.strokeStyle = '#d4b04a'; c.lineWidth = S(0.008);
    c.beginPath(); c.arc(X(0.068), Y(hy - 0.05), S(0.028), 0, 7); c.stroke();
    c.beginPath(); c.moveTo(X(0.068), Y(hy - 0.078)); c.lineTo(X(0.075), Y(hy - 0.2)); c.stroke();
  }
  c.restore();
}


// =====================================================================
// SUPPORTING CAST #1 — "the Professor" (same cut-out rules as the hero:
// white round head, thick dark outline, stick limbs, mittens, flat colour + one soft shade)
// =====================================================================
export type ProfExpr = 'neutral' | 'happy' | 'shock' | 'think' | 'smug' | 'explain' | 'blink';
export const MZ = { slate: '#3d4655', slateDk: '#2c3340', cream: '#ebe6d3', sky: '#5ad1ff', orange: '#ff8a3d' };
function shoe(c: Ctx, x: number, y: number, side: number, col: [string, string] = ['#6a3f26', '#3e2414']) {
  c.save(); c.translate(X(x), Y(y)); c.rotate(side < 0 ? 0.05 : -0.03); c.translate(-X(x), -Y(y));
  c.beginPath();
  c.moveTo(X(x - 0.05), Y(y + 0.075)); c.lineTo(X(x + 0.05), Y(y + 0.075));
  c.quadraticCurveTo(X(x + 0.075), Y(y + 0.04), X(x + 0.072), Y(y + 0.012));
  c.lineTo(X(x - 0.072), Y(y + 0.012));
  c.quadraticCurveTo(X(x - 0.075), Y(y + 0.04), X(x - 0.05), Y(y + 0.075)); c.closePath();
  const g = c.createLinearGradient(X(x - 0.07), 0, X(x + 0.07), 0); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
  strokeFill(c, g, 0.02);
  c.fillStyle = '#1e140d'; c.fillRect(X(x - 0.07), Y(y + 0.02), S(0.14), S(0.016));
  c.fillStyle = 'rgba(255,220,180,0.3)'; c.beginPath(); c.ellipse(X(x - 0.03), Y(y + 0.055), S(0.018), S(0.008), -0.2, 0, 7); c.fill();
  c.restore();
}
export type ProfPal = { vest: string; vestDk: string; tie: string; tieDot: string; legs: string; glove: string; frame: string; coat: [string, string, string]; shoe: [string, string] };
export const PROF_PALS: Record<string, ProfPal> = {
  mizwala: { vest: '#e07a3a', vestDk: '#b85a24', tie: '#2fa9de', tieDot: '#ebe6d3', legs: '#3d4655', glove: '#f3efe6', frame: '#2c3340', coat: ['#fbf9f4', '#ece8df', '#cfcbc6'], shoe: ['#6a3f26', '#3e2414'] },
  classic: { vest: '#2f6b55', vestDk: '#214d3d', tie: '#c8413a', tieDot: '#f3e6c9', legs: '#5a4636', glove: '#f6f2ea', frame: '#6b4a2a', coat: ['#fbf9f4', '#ece8df', '#cfcbc6'], shoe: ['#4a2e1c', '#2a190f'] },
  bold: { vest: '#8a2f3b', vestDk: '#661f2a', tie: '#e2b33c', tieDot: '#7a2230', legs: '#26364f', glove: '#f6f2ea', frame: '#1f2a3d', coat: ['#f1f7f8', '#dcebee', '#b7cdd3'], shoe: ['#3a2a22', '#1e1510'] },
};
export function drawProf(c: Ctx, p: Pose2, expr: ProfExpr, mouth: Mouth2, t: number, flask = 1, pal: ProfPal = PROF_PALS.bold) {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  c.translate(X(0), Y(0)); c.scale(1 / Math.sqrt(p.squash), p.squash); c.translate(-X(0), -Y(0));
  c.translate(0, -S(p.bob));
  // legs + low brown shoes (asymmetric stance)
  for (const s of [-1, 1]) {
    const fx = s * 0.1 + (s < 0 ? -0.008 : 0.006), fy = s < 0 ? 0.012 : 0;
    leg(c, s * 0.06, 0.48, fx, fy + 0.06, s, 0.04, 0.024, pal.legs, 0.014);
    shoe(c, fx, fy, s, pal.shoe);
  }
  const sh = 1.05;
  const Lp = armPts(-1, p.L, -0.17, sh), Rp = armPts(1, p.R, 0.17, sh);
  const arm = (side: 1 | -1, ap: ReturnType<typeof armPts>, sx: number) => {
    c.beginPath(); c.moveTo(X(sx), Y(sh));
    const cx2 = 2 * ap.ex - (sx + ap.hx) / 2, cy2 = 2 * ap.ey - (sh + ap.hy) / 2;
    c.quadraticCurveTo(X(cx2), Y(cy2), X(ap.hx), Y(ap.hy));
    c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = S(0.03); c.stroke();
  };
  // lab coat: long, slight A-line, rounded hem, open front over a slate waistcoat
  c.save();
  c.translate(X(0), Y(0.8)); c.rotate(p.lean); c.translate(-X(0), -Y(0.8));
  const coat = () => {
    c.beginPath();
    c.moveTo(X(-0.19), Y(1.12));
    c.bezierCurveTo(X(-0.22), Y(0.95), X(-0.245), Y(0.62), X(-0.25), Y(0.44));
    c.bezierCurveTo(X(-0.245), Y(0.37), X(-0.14), Y(0.345), X(0), Y(0.35));
    c.bezierCurveTo(X(0.14), Y(0.345), X(0.245), Y(0.37), X(0.25), Y(0.44));
    c.bezierCurveTo(X(0.245), Y(0.62), X(0.22), Y(0.95), X(0.19), Y(1.12));
    c.closePath();
  };
  coat();
  const cg = c.createLinearGradient(X(-0.27), 0, X(0.27), 0);
  cg.addColorStop(0, pal.coat[0]); cg.addColorStop(0.55, pal.coat[1]); cg.addColorStop(1, pal.coat[2]);
  strokeFill(c, cg);
  c.save(); coat(); c.clip();
  // waistcoat + shirt in the opening
  c.beginPath(); c.moveTo(X(-0.105), Y(1.12)); c.lineTo(X(0.105), Y(1.12)); c.lineTo(X(0.08), Y(0.6)); c.lineTo(X(-0.08), Y(0.6)); c.closePath();
  { const vg = c.createLinearGradient(X(-0.1), 0, X(0.1), 0); vg.addColorStop(0, pal.vest); vg.addColorStop(1, pal.vestDk); c.fillStyle = vg; }
  c.fill(); c.lineWidth = S(0.01); c.strokeStyle = OUT; c.stroke();
  c.fillStyle = '#efe4c8'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(X(0), Y(0.95 - i * 0.1), S(0.01), 0, 7); c.fill(); }
  c.beginPath(); c.moveTo(X(-0.04), Y(1.12)); c.lineTo(X(0.04), Y(1.12)); c.lineTo(X(0), Y(1.01)); c.closePath(); c.fillStyle = '#f7f4ec'; c.fill();
  // coat front edges below the waistcoat, side shade, hem shadow, vent
  c.strokeStyle = 'rgba(40,38,36,0.85)'; c.lineWidth = S(0.009);
  c.beginPath(); c.moveTo(X(-0.08), Y(0.6)); c.quadraticCurveTo(X(-0.03), Y(0.48), X(-0.01), Y(0.35)); c.stroke();
  c.beginPath(); c.moveTo(X(0.08), Y(0.6)); c.quadraticCurveTo(X(0.04), Y(0.48), X(0.02), Y(0.35)); c.stroke();
  c.fillStyle = 'rgba(120,118,128,0.18)'; c.fillRect(X(0.12), Y(1.2), S(0.2), S(0.9));
  c.fillStyle = 'rgba(70,68,80,0.16)'; c.beginPath(); c.ellipse(X(0), Y(0.33), S(0.3), S(0.05), 0, 0, 7); c.fill();
  // breast pocket with pens, hip pockets
  c.fillStyle = '#2f7fc4'; c.fillRect(X(0.105), Y(1.02), S(0.012), S(0.07));
  c.fillStyle = '#d64545'; c.fillRect(X(0.125), Y(1.0), S(0.012), S(0.05));
  c.fillStyle = '#c9a54a'; c.fillRect(X(0.145), Y(1.01), S(0.01), S(0.06));
  c.strokeStyle = OUT; c.lineWidth = S(0.009);
  c.beginPath(); c.moveTo(X(0.09), Y(0.96)); c.lineTo(X(0.18), Y(0.96)); c.lineTo(X(0.175), Y(0.87)); c.lineTo(X(0.095), Y(0.87)); c.closePath();
  c.fillStyle = '#efebe3'; c.fill(); c.stroke();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.12), Y(0.6)); c.lineTo(X(s * 0.22), Y(0.6)); c.stroke(); }
  c.restore();
  // lapels
  for (const sd of [-1, 1]) {
    c.beginPath(); c.moveTo(X(sd * 0.105), Y(1.12)); c.lineTo(X(sd * 0.2), Y(1.11)); c.lineTo(X(sd * 0.15), Y(0.98)); c.lineTo(X(sd * 0.08), Y(0.64)); c.closePath();
    c.fillStyle = sd < 0 ? pal.coat[0] : pal.coat[2]; c.fill(); c.lineWidth = S(0.012); c.strokeStyle = OUT; c.stroke();
  }
  c.restore();
  // arms (white gloves, like the hero's mittens but cream)
  arm(-1, Lp, -0.17); arm(1, Rp, 0.17);
  mitten(c, Lp.hx, Lp.hy, -Math.atan2(Lp.hx - Lp.ex, -(Lp.hy - Lp.ey)), pal.glove);
  // flask in the right hand: conical glass, glowing sky-blue liquid, a bubble rising
  if (flask > 0) {
    const fx = Rp.hx + 0.005, fy = Rp.hy + 0.02;
    c.save(); c.translate(X(fx), Y(fy)); c.scale(1.55, 1.55);
    const fl = () => { c.beginPath(); c.moveTo(-S(0.018), -S(0.13)); c.lineTo(S(0.018), -S(0.13)); c.lineTo(S(0.018), -S(0.08)); c.lineTo(S(0.065), S(0.01)); c.quadraticCurveTo(S(0.068), S(0.03), S(0.045), S(0.03)); c.lineTo(-S(0.045), S(0.03)); c.quadraticCurveTo(-S(0.068), S(0.03), -S(0.065), S(0.01)); c.lineTo(-S(0.018), -S(0.08)); c.closePath(); };
    fl(); c.fillStyle = 'rgba(230,245,255,0.55)'; c.fill();
    c.save(); fl(); c.clip();
    const lg = c.createLinearGradient(0, -S(0.04), 0, S(0.03)); lg.addColorStop(0, '#9be8ff'); lg.addColorStop(1, '#2fb6ea');
    c.fillStyle = lg; c.fillRect(-S(0.08), -S(0.035) + S(Math.sin(t * 6) * 0.003), S(0.16), S(0.07));
    c.fillStyle = 'rgba(255,255,255,0.8)';
    const bph = (t * 0.9) % 1; c.beginPath(); c.arc(S(0.01 * Math.sin(t * 5)), S(0.02 - bph * 0.06), S(0.008), 0, 7); c.fill();
    c.restore();
    fl(); c.lineWidth = S(0.012); c.strokeStyle = OUT; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(-S(0.04), -S(0.02), S(0.008), S(0.035));
    c.restore();
  }
  mitten(c, Rp.hx, Rp.hy, -Math.atan2(Rp.hx - Rp.ex, -(Rp.hy - Rp.ey)), pal.glove);
  // bow tie (Mizwala slate, cream dots)
  c.save(); c.translate(X(0), Y(1.13));
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(S(sd * 0.095), -S(0.045)); c.lineTo(S(sd * 0.095), S(0.045)); c.closePath(); c.fillStyle = pal.tie; c.fill(); c.lineWidth = S(0.01); c.strokeStyle = OUT; c.stroke(); c.fillStyle = pal.tieDot; c.beginPath(); c.arc(S(sd * 0.055), 0, S(0.01), 0, 7); c.fill(); }
  c.beginPath(); c.arc(0, 0, S(0.018), 0, 7); c.fillStyle = pal.tie; c.fill(); c.stroke();
  c.restore();

  // ---- head ----
  const hx = 0, hy = 1.4, R = 0.245;
  c.save(); c.translate(X(hx), Y(1.15)); c.rotate(p.tilt); c.scale(1.12, 1.12); c.translate(-X(hx), -Y(1.15));
  // ears
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(X(hx + sd * (R - 0.005)), Y(hy - 0.02), S(0.045), S(0.06), 0, 0, 7); strokeFill(c, '#f1ede4', 0.018); c.beginPath(); c.ellipse(X(hx + sd * (R + 0.003)), Y(hy - 0.02), S(0.016), S(0.03), 0, 0, 7); c.fillStyle = 'rgba(200,170,160,0.6)'; c.fill(); }
  // grey hair tufts behind (cloud bumps at the sides, bald crown)
  for (const sd of [-1, 1]) {
    c.beginPath();
    const bumps: [number, number, number][] = [[0.2, 0.1, 0.075], [0.25, 0.03, 0.07], [0.24, -0.05, 0.06], [0.16, 0.16, 0.06]];
    for (const [bx, by, br] of bumps) { c.moveTo(X(hx + sd * bx + br), Y(hy + by)); c.arc(X(hx + sd * bx), Y(hy + by), S(br), 0, 7); }
    c.fillStyle = '#cfd3da'; c.fill(); c.lineWidth = S(0.022); c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#cfd3da'; for (const [bx, by, br] of bumps) { c.beginPath(); c.arc(X(hx + sd * bx), Y(hy + by), S(br - 0.012), 0, 7); c.fill(); }
    c.fillStyle = '#eef0f2'; c.beginPath(); c.arc(X(hx + sd * 0.21), Y(hy + 0.12), S(0.03), 0, 7); c.fill();
  }
  c.beginPath(); c.arc(X(hx), Y(hy), S(R), 0, 7);
  const hg = c.createRadialGradient(X(hx - 0.07), Y(hy + 0.07), S(0.05), X(hx), Y(hy), S(R));
  hg.addColorStop(0, '#fbf8ef'); hg.addColorStop(0.62, '#f1ede4'); hg.addColorStop(1, '#d3cfd8');
  strokeFill(c, hg, 0.026);
  // a wisp of hair on the crown + bald shine
  c.strokeStyle = OUT; c.lineWidth = S(0.012); c.lineCap = 'round';
  c.beginPath(); c.moveTo(X(hx - 0.02), Y(hy + R - 0.004)); c.quadraticCurveTo(X(hx + 0.02), Y(hy + R + 0.07), X(hx + 0.07), Y(hy + R + 0.03)); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(X(hx - 0.09), Y(hy + 0.15), S(0.045), S(0.018), -0.5, 0, 7); c.fill();
  // brows (bushy grey, very expressive)
  const brow = (sd: number, dy: number, ang: number) => {
    c.save(); c.translate(X(hx + sd * 0.095), Y(hy + 0.085 + dy)); c.rotate(ang * sd);
    c.beginPath(); c.ellipse(0, 0, S(0.055), S(0.018), 0, 0, 7); c.fillStyle = '#9ea2a8'; c.fill(); c.lineWidth = S(0.01); c.strokeStyle = OUT; c.stroke();
    c.restore();
  };
  const bU = expr === 'shock' ? 0.035 : expr === 'happy' ? 0.012 : 0;
  brow(-1, bU + (expr === 'think' ? -0.012 : 0), expr === 'think' ? -0.25 : expr === 'smug' ? 0.12 : -0.05);
  brow(1, bU + (expr === 'think' ? 0.03 : 0), expr === 'think' ? 0.2 : expr === 'smug' ? 0.12 : -0.05);
  // round glasses: slate frames, pale lenses, eyes inside
  for (const sd of [-1, 1]) {
    const ex = hx + sd * 0.09, ey = hy + 0.005;
    c.beginPath(); c.arc(X(ex), Y(ey), S(0.07), 0, 7); c.fillStyle = 'rgba(205,235,250,0.55)'; c.fill();
    c.lineWidth = S(0.016); c.strokeStyle = pal.frame; c.stroke();
    c.fillStyle = OUT; c.strokeStyle = OUT; c.lineWidth = S(0.016);
    if (expr === 'blink') { c.beginPath(); c.moveTo(X(ex - 0.026), Y(ey - 0.004)); c.lineTo(X(ex + 0.026), Y(ey - 0.004)); c.stroke(); }
    else if (expr === 'happy') { c.beginPath(); c.moveTo(X(ex - 0.03), Y(ey - 0.01)); c.quadraticCurveTo(X(ex), Y(ey + 0.03), X(ex + 0.03), Y(ey - 0.01)); c.stroke(); }
    else if (expr === 'shock') { c.beginPath(); c.arc(X(ex), Y(ey), S(0.034), 0, 7); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.fillStyle = OUT; c.beginPath(); c.arc(X(ex), Y(ey), S(0.011), 0, 7); c.fill(); }
    else if (expr === 'smug') { c.beginPath(); c.moveTo(X(ex - 0.028), Y(ey + 0.005)); c.lineTo(X(ex + 0.028), Y(ey + 0.005)); c.bezierCurveTo(X(ex + 0.028), Y(ey - 0.035), X(ex - 0.028), Y(ey - 0.035), X(ex - 0.028), Y(ey + 0.005)); c.fill(); }
    else { const lookX = expr === 'think' ? 0.018 : 0, lookY = expr === 'think' ? 0.015 : 0; c.beginPath(); c.ellipse(X(ex + lookX), Y(ey + lookY), S(0.016), S(0.022), 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(ex + lookX - 0.005), Y(ey + lookY + 0.008), S(0.005), 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(X(ex - 0.03), Y(ey + 0.035), S(0.018), S(0.008), -0.6, 0, 7); c.fill();
  }
  c.beginPath(); c.moveTo(X(hx - 0.022), Y(hy + 0.012)); c.quadraticCurveTo(X(hx), Y(hy + 0.03), X(hx + 0.022), Y(hy + 0.012)); c.lineWidth = S(0.012); c.strokeStyle = pal.frame; c.stroke();
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(X(hx + sd * 0.16), Y(hy + 0.01)); c.lineTo(X(hx + sd * 0.235), Y(hy + 0.03)); c.stroke(); }
  // mouth (shared mouth set, shifted under the moustache), then the bushy moustache on top
  heroFaceDraw(c, hx, hy + 0.04, 'neutral', mouth, true);
  c.beginPath();
  c.moveTo(X(hx), Y(hy - 0.075));
  c.bezierCurveTo(X(hx - 0.05), Y(hy - 0.05), X(hx - 0.12), Y(hy - 0.07), X(hx - 0.13), Y(hy - 0.12));
  c.bezierCurveTo(X(hx - 0.09), Y(hy - 0.11), X(hx - 0.04), Y(hy - 0.125), X(hx), Y(hy - 0.105));
  c.bezierCurveTo(X(hx + 0.04), Y(hy - 0.125), X(hx + 0.09), Y(hy - 0.11), X(hx + 0.13), Y(hy - 0.12));
  c.bezierCurveTo(X(hx + 0.12), Y(hy - 0.07), X(hx + 0.05), Y(hy - 0.05), X(hx), Y(hy - 0.075));
  c.closePath(); c.fillStyle = '#c4c7cc'; c.fill(); c.lineWidth = S(0.012); c.strokeStyle = OUT; c.stroke();
  c.strokeStyle = 'rgba(120,124,132,0.8)'; c.lineWidth = S(0.005);
  for (let i = -3; i <= 3; i++) { if (!i) continue; c.beginPath(); c.moveTo(X(hx + i * 0.03), Y(hy - 0.085)); c.lineTo(X(hx + i * 0.036), Y(hy - 0.105)); c.stroke(); }
  c.restore();
  // a hand raised to the chin/face goes in front of the head
  if (Lp.hy > 1.08) mitten(c, Lp.hx, Lp.hy, -Math.atan2(Lp.hx - Lp.ex, -(Lp.hy - Lp.ey)), pal.glove);
  c.restore();
}


// =====================================================================
// CAST #2 — "the Explorer" (Mizwala's young hero): curly hair, sky-blue field jacket,
// orange checked scarf, satchel, compass. Reuses the hero's traced face set (eyes + mouths).
// =====================================================================
function checkerTube(c: Ctx, pts: [number, number][], w: number) {
  if (pts.length < 2) return;
  const path = () => { c.beginPath(); c.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; c.quadraticCurveTo(X(pts[i][0]), Y(pts[i][1]), X(mx), Y(my)); } const e = pts[pts.length - 1]; c.lineTo(X(e[0]), Y(e[1])); };
  c.lineCap = 'butt'; c.lineJoin = 'round';
  path(); c.strokeStyle = OUT; c.lineWidth = S(w + LW * 1.6); c.stroke();
  path(); c.strokeStyle = '#f08a3c'; c.lineWidth = S(w); c.stroke();
  c.setLineDash([S(0.022), S(0.022)]); path(); c.strokeStyle = '#f7ead2'; c.lineWidth = S(w * 0.34); c.stroke();
  c.setLineDash([]);
  c.save(); c.translate(S(w * 0.28), 0); path(); c.strokeStyle = 'rgba(150,60,20,0.35)'; c.lineWidth = S(w * 0.25); c.stroke(); c.restore();
  const a = pts[pts.length - 2], b = pts[pts.length - 1]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
  c.strokeStyle = '#f7ead2'; c.lineWidth = S(0.008);
  for (let k = -2; k <= 2; k++) { const px = b[0] - dy * k * w * 0.2, py = b[1] + dx * k * w * 0.2; c.beginPath(); c.moveTo(X(px), Y(py)); c.lineTo(X(px + dx * 0.035), Y(py + dy * 0.035)); c.stroke(); }
}
export function drawExplorer(c: Ctx, p: Pose2, eyes: Eyes2, mouth: Mouth2, t: number, wind: THREE.Vector3) {
  // "the Explorer": curly hair, denim dungarees over an orange-striped tee, cream sneakers,
  // and his signature — a vintage camera hanging on a strap round his neck (instead of a scarf)
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  c.translate(X(0), Y(0)); c.scale(1 / Math.sqrt(p.squash), p.squash); c.translate(-X(0), -Y(0));
  c.translate(0, -S(p.bob));
  // legs (denim) + chunky cream sneakers
  const hipY = 0.55, still = 1 - (p.run ?? 0);
  for (const [s, ang, lift] of [[-1, p.legL, p.liftL], [1, p.legR, p.liftR]] as const) {
    const hx = s * 0.06;
    const fy = lift * 0.26 + (s < 0 ? 0.012 : 0) * still, fx = hx + Math.sin(ang) * (hipY - fy) + s * 0.04 * still + (s < 0 ? -0.006 : 0.004) * still;
    leg(c, hx, hipY, fx, fy + 0.07, s, 0.046, 0.03, '#3a69a0', 0.012 + 0.012 * lift);
    shoe(c, fx, fy, s, ['#f1ece2', '#c9c1b2']);
    c.fillStyle = '#e07a3a'; c.fillRect(X(fx - 0.05), Y(fy + 0.06), S(0.1), S(0.012));
  }
  const sh = 1.03;
  const Lp = armPts(-1, p.L, -0.165, sh), Rp = armPts(1, p.R, 0.165, sh);
  const arm = (ap: ReturnType<typeof armPts>, sx: number) => {
    c.beginPath(); c.moveTo(X(sx), Y(sh)); const cx2 = 2 * ap.ex - (sx + ap.hx) / 2, cy2 = 2 * ap.ey - (sh + ap.hy) / 2;
    c.quadraticCurveTo(X(cx2), Y(cy2), X(ap.hx), Y(ap.hy)); c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = S(0.03); c.stroke();
  };
  c.save();
  c.translate(X(0), Y(0.8)); c.rotate(p.lean); c.translate(-X(0), -Y(0.8));
  // striped long tee (the torso shape)
  const tee = () => {
    c.beginPath();
    c.moveTo(X(-0.18), Y(1.1));
    c.bezierCurveTo(X(-0.215), Y(0.95), X(-0.23), Y(0.74), X(-0.23), Y(0.62));
    c.bezierCurveTo(X(-0.23), Y(0.55), X(-0.15), Y(0.51), X(0), Y(0.505));
    c.bezierCurveTo(X(0.15), Y(0.51), X(0.23), Y(0.55), X(0.23), Y(0.62));
    c.bezierCurveTo(X(0.23), Y(0.74), X(0.215), Y(0.95), X(0.18), Y(1.1));
    c.closePath();
  };
  tee(); c.fillStyle = '#f5ecd8'; c.fill();
  c.save(); tee(); c.clip();
  c.fillStyle = '#ee8540'; for (let y = 0.52; y < 1.12; y += 0.07) c.fillRect(X(-0.3), Y(y + 0.032), S(0.6), S(0.032));
  c.fillStyle = 'rgba(90,60,40,0.16)'; c.fillRect(X(0.1), Y(1.12), S(0.2), S(0.62));
  // dungarees: bib + body in denim, with straps, brass buttons, stitched pocket
  const dung = () => {
    c.beginPath();
    c.moveTo(X(-0.115), Y(0.93)); c.lineTo(X(0.115), Y(0.93));
    c.lineTo(X(0.13), Y(0.76));
    c.bezierCurveTo(X(0.2), Y(0.75), X(0.24), Y(0.72), X(0.24), Y(0.62));
    c.bezierCurveTo(X(0.24), Y(0.55), X(0.15), Y(0.5), X(0), Y(0.495));
    c.bezierCurveTo(X(-0.15), Y(0.5), X(-0.24), Y(0.55), X(-0.24), Y(0.62));
    c.bezierCurveTo(X(-0.24), Y(0.72), X(-0.2), Y(0.75), X(-0.13), Y(0.76));
    c.closePath();
  };
  dung();
  const dg = c.createLinearGradient(X(-0.24), 0, X(0.24), 0); dg.addColorStop(0, '#5585bd'); dg.addColorStop(0.6, '#3d6ca3'); dg.addColorStop(1, '#2c5283');
  c.fillStyle = dg; c.fill(); c.lineWidth = S(0.016); c.strokeStyle = OUT; c.stroke();
  // denim texture + stitching
  c.save(); dung(); c.clip();
  c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = S(0.004); for (let x = -0.3; x < 0.3; x += 0.012) { c.beginPath(); c.moveTo(X(x), Y(0.95)); c.lineTo(X(x + 0.08), Y(0.45)); c.stroke(); }
  c.setLineDash([S(0.012), S(0.009)]); c.strokeStyle = '#e8b34a'; c.lineWidth = S(0.005);
  rrect(c, -0.075, 0.8, 0.075, 0.9, 0.012); c.stroke();
  c.beginPath(); c.moveTo(X(-0.2), Y(0.6)); c.bezierCurveTo(X(-0.1), Y(0.56), X(0.1), Y(0.56), X(0.2), Y(0.6)); c.stroke();
  c.setLineDash([]);
  c.strokeStyle = 'rgba(15,35,65,0.6)'; c.lineWidth = S(0.007); c.beginPath(); c.moveTo(X(0.005), Y(0.74)); c.lineTo(X(0.005), Y(0.52)); c.stroke();
  c.restore();
  // pocket flap + little pencil
  c.fillStyle = '#d64545'; c.fillRect(X(0.035), Y(0.935), S(0.012), S(0.06));
  c.restore();
  // straps over the shoulders with brass buttons
  for (const sd of [-1, 1]) {
    c.beginPath(); c.moveTo(X(sd * 0.1), Y(0.93)); c.lineTo(X(sd * 0.135), Y(1.1)); c.lineWidth = S(0.05); c.strokeStyle = OUT; c.stroke();
    c.beginPath(); c.moveTo(X(sd * 0.1), Y(0.93)); c.lineTo(X(sd * 0.135), Y(1.1)); c.lineWidth = S(0.032); c.strokeStyle = '#3d6ca3'; c.stroke();
    c.beginPath(); c.arc(X(sd * 0.1), Y(0.92), S(0.018), 0, 7); c.fillStyle = '#d9b25a'; c.fill(); c.lineWidth = S(0.008); c.strokeStyle = OUT; c.stroke();
  }
  tee(); c.lineWidth = S(LW); c.strokeStyle = OUT; c.stroke();
  // tee collar
  c.beginPath(); c.moveTo(X(-0.1), Y(1.1)); c.quadraticCurveTo(X(0), Y(1.03), X(0.1), Y(1.1)); c.lineWidth = S(0.014); c.stroke();
  c.restore();
  // arms
  arm(Lp, -0.165); arm(Rp, 0.165);
  mitten(c, Lp.hx, Lp.hy, -Math.atan2(Lp.hx - Lp.ex, -(Lp.hy - Lp.ey)), '#f3efe6');
  mitten(c, Rp.hx, Rp.hy, -Math.atan2(Rp.hx - Rp.ex, -(Rp.hy - Rp.ey)), '#f3efe6');
  // signature: vintage camera on a neck strap (swings a little)
  const cs = Math.sin(t * 3.1) * 0.012 + wind.x * 0.01;
  c.strokeStyle = OUT; c.lineWidth = S(0.03);
  c.beginPath(); c.moveTo(X(-0.12), Y(1.12)); c.quadraticCurveTo(X(-0.1 + cs), Y(0.98), X(-0.06 + cs), Y(0.9)); c.stroke();
  c.beginPath(); c.moveTo(X(0.12), Y(1.12)); c.quadraticCurveTo(X(0.1 + cs), Y(0.98), X(0.06 + cs), Y(0.9)); c.stroke();
  c.strokeStyle = '#8a5a34'; c.lineWidth = S(0.016);
  c.beginPath(); c.moveTo(X(-0.12), Y(1.12)); c.quadraticCurveTo(X(-0.1 + cs), Y(0.98), X(-0.06 + cs), Y(0.9)); c.stroke();
  c.beginPath(); c.moveTo(X(0.12), Y(1.12)); c.quadraticCurveTo(X(0.1 + cs), Y(0.98), X(0.06 + cs), Y(0.9)); c.stroke();
  c.save(); c.translate(X(cs), Y(0.85)); c.rotate(cs * 2); c.scale(1.3, 1.3);
  const cw = 0.15, chh = 0.1;
  c.beginPath(); c.roundRect(-S(cw / 2), -S(chh / 2), S(cw), S(chh), S(0.015)); c.fillStyle = '#d8d6d0'; c.fill(); c.lineWidth = S(0.014); c.strokeStyle = OUT; c.stroke();
  c.fillStyle = '#5a3a24'; c.fillRect(-S(cw / 2), -S(0.012), S(cw), S(chh / 2 + 0.012)); // leather lower half
  c.beginPath(); c.roundRect(-S(cw / 2), -S(chh / 2), S(cw), S(chh), S(0.015)); c.stroke();
  c.beginPath(); c.roundRect(-S(0.035), -S(chh / 2 + 0.022), S(0.03), S(0.024), S(0.004)); c.fillStyle = '#d8d6d0'; c.fill(); c.stroke(); // viewfinder hump
  c.beginPath(); c.arc(S(0.04), -S(chh / 2 - 0.0), S(0.009), 0, 7); c.fillStyle = '#e07a3a'; c.fill(); c.stroke(); // shutter button
  c.beginPath(); c.arc(0, S(0.006), S(0.04), 0, 7); c.fillStyle = '#2b2b2e'; c.fill(); c.stroke(); // lens barrel
  c.beginPath(); c.arc(0, S(0.006), S(0.026), 0, 7); const lg = c.createRadialGradient(-S(0.008), -S(0.004), 0, 0, S(0.006), S(0.026)); lg.addColorStop(0, '#bfeeff'); lg.addColorStop(0.5, '#3aa9d8'); lg.addColorStop(1, '#183b5a'); c.fillStyle = lg; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(-S(0.009), -S(0.004), S(0.006), 0, 7); c.fill();
  c.restore();
  // head: curly dark hair on top, ears, the shared traced face set
  const hx = 0, hy = 1.4, R = 0.245;
  c.save(); c.translate(X(hx), Y(1.15)); c.rotate(p.tilt); c.scale(1.12, 1.12); c.translate(-X(hx), -Y(1.15));
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(X(hx + sd * (R - 0.005)), Y(hy - 0.03), S(0.045), S(0.06), 0, 0, 7); strokeFill(c, '#f1ede4', 0.018); }
  c.beginPath(); c.arc(X(hx), Y(hy), S(R), 0, 7);
  const hg = c.createRadialGradient(X(hx - 0.07), Y(hy + 0.07), S(0.05), X(hx), Y(hy), S(R));
  hg.addColorStop(0, '#fbf8ef'); hg.addColorStop(0.62, '#f1ede4'); hg.addColorStop(1, '#d3cfd8');
  strokeFill(c, hg, 0.026);
  c.save(); c.beginPath(); c.arc(X(hx), Y(hy), S(R + 0.06), 0, 7); c.clip();
  const curls: [number, number, number][] = [];
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.08 + i * 0.105); curls.push([Math.cos(a) * (R - 0.01), 0.04 + Math.sin(a) * (R - 0.02), 0.065]); }
  curls.push([-0.06, 0.13, 0.07], [0.06, 0.14, 0.07], [0, 0.2, 0.07]);
  c.beginPath(); for (const [x, y, r] of curls) { c.moveTo(X(hx + x + r), Y(hy + y)); c.arc(X(hx + x), Y(hy + y), S(r), 0, 7); }
  c.fillStyle = '#2b1f19'; c.fill(); c.lineWidth = S(0.022); c.strokeStyle = OUT; c.stroke();
  c.fillStyle = '#2b1f19'; for (const [x, y, r] of curls) { c.beginPath(); c.arc(X(hx + x), Y(hy + y), S(r - 0.011), 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(120,90,70,0.6)'; c.lineWidth = S(0.008); for (const [x, y, r] of curls) { c.beginPath(); c.arc(X(hx + x - 0.01), Y(hy + y + 0.01), S(r * 0.5), Math.PI * 1.1, Math.PI * 1.7); c.stroke(); }
  c.restore();
  c.beginPath(); c.arc(X(hx), Y(hy), S(R), Math.PI * 1.05, Math.PI * 1.95, true); c.lineWidth = S(0.026); c.strokeStyle = OUT; c.stroke();
  heroFaceDraw(c, hx, hy + 0.03, eyes, mouth);
  c.restore();
  c.restore();
}


// ---------- "the Mechanic": flat cap, ginger moustache, work vest with a neckerchief ----------
export type WorkerPal = { name: string; vest: [string, string, string]; vestDk: string; kerchief: string; kerchiefDk: string; shirt: string; cap: [string, string]; hair: [string, string]; legs: string; glove: string; shoe: [string, string] };
export const WORKER_PALS: Record<string, WorkerPal> = {
  orange: { name: 'orange', vest: ['#f59a2a', '#ee7a0c', '#c85a06'], vestDk: '#8a3c04', kerchief: '#d6261e', kerchiefDk: '#8e1410', shirt: '#e9e2d4', cap: ['#a2a3aa', '#6c6d74'], hair: ['#e8862e', '#b5561a'], legs: '#252a40', glove: '#3b2a22', shoe: ['#5a3a26', '#30200f'] },
  mizwala: { name: 'mizwala', vest: ['#56637a', '#3d4655', '#2c3340'], vestDk: '#1c222c', kerchief: '#ff8a3d', kerchiefDk: '#b8561a', shirt: '#ebe6d3', cap: ['#efe9d6', '#c4bca6'], hair: ['#e8862e', '#b5561a'], legs: '#2a2c33', glove: '#6a4a30', shoe: ['#6a3f26', '#3e2414'] },
  olive: { name: 'olive', vest: ['#7d8a4a', '#626e35', '#454e22'], vestDk: '#2c3214', kerchief: '#c8302a', kerchiefDk: '#7e1712', shirt: '#efe6cf', cap: ['#8a6a4a', '#5a422c'], hair: ['#e8862e', '#b5561a'], legs: '#2b2a30', glove: '#4a3424', shoe: ['#5a3a26', '#30200f'] },
};
export function drawWorker(c: Ctx, p: Pose2, eyes: Eyes2, mouth: Mouth2, t: number, pal: WorkerPal = WORKER_PALS.orange) {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  c.translate(X(0), Y(0)); c.scale(1 / Math.sqrt(p.squash), p.squash); c.translate(-X(0), -Y(0));
  c.translate(0, -S(p.bob));
  // legs: work trousers + boots
  const hipY = 0.55, still = 1 - (p.run ?? 0);
  for (const [sd, ang, lift] of [[-1, p.legL, p.liftL], [1, p.legR, p.liftR]] as const) {
    const hx = sd * 0.065;
    const fy = lift * 0.26 + (sd < 0 ? 0.012 : 0) * still, fx = hx + Math.sin(ang) * (hipY - fy) + sd * 0.045 * still;
    leg(c, hx, hipY, fx, fy + 0.07, sd, 0.046, 0.03, pal.legs, 0.012 + 0.012 * lift);
    shoe(c, fx, fy, sd, pal.shoe);
  }
  const sh = 1.03;
  const Lp = armPts(-1, p.L, -0.17, sh), Rp = armPts(1, p.R, 0.17, sh);
  const arm = (ap: ReturnType<typeof armPts>, sx: number) => {
    c.beginPath(); c.moveTo(X(sx), Y(sh)); const cx2 = 2 * ap.ex - (sx + ap.hx) / 2, cy2 = 2 * ap.ey - (sh + ap.hy) / 2;
    c.quadraticCurveTo(X(cx2), Y(cy2), X(ap.hx), Y(ap.hy)); c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = S(0.03); c.stroke();
  };
  c.save();
  c.translate(X(0), Y(0.8)); c.rotate(p.lean); c.translate(-X(0), -Y(0.8));
  // body: a rounded, slightly pear-shaped vest that ends in a trouser band
  const body = () => {
    c.beginPath();
    c.moveTo(X(-0.17), Y(1.11));
    c.bezierCurveTo(X(-0.22), Y(0.98), X(-0.245), Y(0.78), X(-0.245), Y(0.64));
    c.bezierCurveTo(X(-0.245), Y(0.55), X(-0.16), Y(0.5), X(0), Y(0.495));
    c.bezierCurveTo(X(0.16), Y(0.5), X(0.245), Y(0.55), X(0.245), Y(0.64));
    c.bezierCurveTo(X(0.245), Y(0.78), X(0.22), Y(0.98), X(0.17), Y(1.11));
    c.closePath();
  };
  body();
  const vg = c.createLinearGradient(X(-0.25), 0, X(0.25), 0);
  vg.addColorStop(0, pal.vest[0]); vg.addColorStop(0.55, pal.vest[1]); vg.addColorStop(1, pal.vest[2]);
  c.fillStyle = vg; c.fill();
  c.save(); body(); c.clip();
  // shirt showing in the V of the vest
  c.beginPath(); c.moveTo(X(-0.11), Y(1.12)); c.lineTo(X(0), Y(0.9)); c.lineTo(X(0.11), Y(1.12)); c.closePath();
  c.fillStyle = pal.shirt; c.fill();
  c.strokeStyle = OUT; c.lineWidth = S(0.012); c.beginPath(); c.moveTo(X(-0.11), Y(1.12)); c.lineTo(X(0), Y(0.9)); c.lineTo(X(0.11), Y(1.12)); c.stroke();
  // trouser band + belt
  c.fillStyle = pal.legs; c.fillRect(X(-0.3), Y(0.6), S(0.6), S(0.12));
  c.fillStyle = '#3a2618'; c.fillRect(X(-0.3), Y(0.615), S(0.6), S(0.03));
  c.beginPath(); c.roundRect(X(-0.03), Y(0.62), S(0.06), S(0.04), S(0.006)); c.strokeStyle = '#d8b25a'; c.lineWidth = S(0.008); c.stroke();
  c.strokeStyle = OUT; c.lineWidth = S(0.012); c.beginPath(); c.moveTo(X(-0.3), Y(0.6)); c.lineTo(X(0.3), Y(0.6)); c.stroke();
  // soft form shading: lit from the upper left, darker rim on the right and along the bottom
  const rg = c.createRadialGradient(X(-0.08), Y(0.92), S(0.05), X(0.0), Y(0.78), S(0.34));
  rg.addColorStop(0, 'rgba(255,240,200,0.22)'); rg.addColorStop(0.7, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(40,10,0,0.22)');
  c.fillStyle = rg; c.fillRect(X(-0.3), Y(1.15), S(0.6), S(0.7));
  // fabric folds
  c.strokeStyle = pal.vestDk; c.globalAlpha = 0.45; c.lineWidth = S(0.006);
  c.beginPath(); c.moveTo(X(-0.2), Y(0.74)); c.quadraticCurveTo(X(-0.15), Y(0.7), X(-0.1), Y(0.72)); c.stroke();
  c.beginPath(); c.moveTo(X(0.12), Y(0.98)); c.quadraticCurveTo(X(0.17), Y(0.92), X(0.2), Y(0.85)); c.stroke();
  c.globalAlpha = 1;
  // two chest pockets with flaps and buttons, and a button placket
  for (const sd of [-1, 1]) {
    const px = sd * 0.125;
    c.beginPath(); c.roundRect(X(px - 0.055), Y(0.9), S(0.11), S(0.1), S(0.012));
    c.fillStyle = 'rgba(0,0,0,0.08)'; c.fill(); c.strokeStyle = pal.vestDk; c.lineWidth = S(0.007); c.stroke();
    c.beginPath(); c.moveTo(X(px - 0.058), Y(0.9)); c.lineTo(X(px + 0.058), Y(0.9)); c.lineTo(X(px + 0.05), Y(0.865)); c.quadraticCurveTo(X(px), Y(0.85), X(px - 0.05), Y(0.865)); c.closePath();
    c.fillStyle = pal.vest[sd < 0 ? 0 : 1]; c.fill(); c.stroke();
    c.beginPath(); c.arc(X(px), Y(0.862), S(0.009), 0, 7); c.fillStyle = '#d9b25a'; c.fill(); c.lineWidth = S(0.005); c.strokeStyle = OUT; c.stroke();
  }
  for (const by of [0.84, 0.76, 0.68]) { c.beginPath(); c.arc(X(0.006), Y(by), S(0.011), 0, 7); c.fillStyle = '#d9b25a'; c.fill(); c.lineWidth = S(0.006); c.strokeStyle = OUT; c.stroke(); }
  c.strokeStyle = pal.vestDk; c.globalAlpha = 0.6; c.lineWidth = S(0.006); c.beginPath(); c.moveTo(X(-0.012), Y(0.9)); c.lineTo(X(-0.012), Y(0.62)); c.stroke(); c.globalAlpha = 1;
  // pencil + folded rag sticking out of the pockets (work details)
  c.fillStyle = '#e8c04a'; c.fillRect(X(0.145), Y(0.955), S(0.014), S(0.06)); c.fillStyle = '#f2b8a0'; c.fillRect(X(0.145), Y(0.955), S(0.014), S(0.012));
  c.restore();
  body(); c.lineWidth = S(LW); c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
  // neckerchief: knot + two tails
  const kd = Math.sin(t * 2.3) * 0.006;
  c.beginPath(); c.moveTo(X(-0.095), Y(1.105)); c.quadraticCurveTo(X(0), Y(1.03), X(0.095), Y(1.105)); c.lineTo(X(0.06), Y(1.12)); c.quadraticCurveTo(X(0), Y(1.08), X(-0.06), Y(1.12)); c.closePath();
  strokeFill(c, pal.kerchief, 0.012);
  for (const sd of [-1, 1]) {
    c.beginPath(); c.moveTo(X(sd * 0.01), Y(1.05)); c.quadraticCurveTo(X(sd * 0.04 + kd), Y(0.99), X(sd * 0.03 + kd), Y(0.94)); c.lineTo(X(sd * 0.065 + kd), Y(0.955)); c.quadraticCurveTo(X(sd * 0.06), Y(1.0), X(sd * 0.035), Y(1.05)); c.closePath();
    strokeFill(c, sd < 0 ? pal.kerchief : pal.kerchiefDk, 0.011);
  }
  c.beginPath(); c.ellipse(X(0), Y(1.05), S(0.03), S(0.025), 0, 0, 7); strokeFill(c, pal.kerchief, 0.011);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(X(-0.008), Y(1.058), S(0.008), 0, 7); c.fill();
  c.restore();
  // arms + work gloves
  arm(Lp, -0.17); arm(Rp, 0.17);
  mitten(c, Lp.hx, Lp.hy, -Math.atan2(Lp.hx - Lp.ex, -(Lp.hy - Lp.ey)), pal.glove);
  mitten(c, Rp.hx, Rp.hy, -Math.atan2(Rp.hx - Rp.ex, -(Rp.hy - Rp.ey)), pal.glove);
  // head
  const hx = 0, hy = 1.4, R = 0.245;
  c.save(); c.translate(X(hx), Y(1.15)); c.rotate(p.tilt); c.scale(1.12, 1.12); c.translate(-X(hx), -Y(1.15));
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(X(hx + sd * (R - 0.005)), Y(hy - 0.03), S(0.045), S(0.06), 0, 0, 7); strokeFill(c, '#f1ede4', 0.018); }
  c.beginPath(); c.arc(X(hx), Y(hy), S(R), 0, 7);
  const hg = c.createRadialGradient(X(hx - 0.07), Y(hy + 0.07), S(0.05), X(hx), Y(hy), S(R));
  hg.addColorStop(0, '#fbf8ef'); hg.addColorStop(0.62, '#f1ede4'); hg.addColorStop(1, '#d3cfd8');
  strokeFill(c, hg, 0.026);
  // ginger hair under the cap: side tufts and sideburns
  c.save(); c.beginPath(); c.arc(X(hx), Y(hy), S(R - 0.004), 0, 7); c.clip();
  for (const sd of [-1, 1]) {
    c.beginPath();
    c.moveTo(X(hx + sd * 0.26), Y(hy + 0.12));
    c.lineTo(X(hx + sd * 0.12), Y(hy + 0.12));
    c.quadraticCurveTo(X(hx + sd * 0.15), Y(hy + 0.05), X(hx + sd * 0.19), Y(hy + 0.04));
    c.quadraticCurveTo(X(hx + sd * 0.185), Y(hy - 0.04), X(hx + sd * 0.205), Y(hy - 0.09));
    c.lineTo(X(hx + sd * 0.26), Y(hy - 0.09)); c.closePath();
    const g2 = c.createLinearGradient(X(hx + sd * 0.12), 0, X(hx + sd * 0.26), 0); g2.addColorStop(0, pal.hair[0]); g2.addColorStop(1, pal.hair[1]);
    c.fillStyle = g2; c.fill(); c.lineWidth = S(0.012); c.strokeStyle = OUT; c.stroke();
    c.strokeStyle = 'rgba(110,45,10,0.6)'; c.lineWidth = S(0.005);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(X(hx + sd * (0.15 + i * 0.03)), Y(hy + 0.1)); c.quadraticCurveTo(X(hx + sd * (0.17 + i * 0.03)), Y(hy + 0.04), X(hx + sd * (0.2 + i * 0.02)), Y(hy - 0.04)); c.stroke(); }
  }
  c.restore();
  c.beginPath(); c.arc(X(hx), Y(hy), S(R), 0, 7); c.lineWidth = S(0.026); c.strokeStyle = OUT; c.stroke();
  // flat cap: soft crown with panel seams, a top button, and a short brim
  const capTop = hy + 0.215, capBot = hy + 0.095;
  c.beginPath();
  c.moveTo(X(hx - 0.262), Y(capBot));
  c.bezierCurveTo(X(hx - 0.3), Y(capTop - 0.01), X(hx - 0.14), Y(capTop + 0.04), X(hx + 0.02), Y(capTop + 0.035));
  c.bezierCurveTo(X(hx + 0.19), Y(capTop + 0.035), X(hx + 0.31), Y(capTop - 0.02), X(hx + 0.262), Y(capBot));
  c.quadraticCurveTo(X(hx), Y(capBot - 0.03), X(hx - 0.262), Y(capBot));
  c.closePath();
  const cg = c.createLinearGradient(0, Y(capTop + 0.03), 0, Y(capBot));
  cg.addColorStop(0, pal.cap[0]); cg.addColorStop(1, pal.cap[1]);
  strokeFill(c, cg, 0.024);
  c.save(); c.clip();
  // herringbone weave hint
  c.strokeStyle = 'rgba(0,0,0,0.07)'; c.lineWidth = S(0.004);
  for (let x = -0.3; x < 0.3; x += 0.022) { c.beginPath(); c.moveTo(X(hx + x), Y(capBot)); c.lineTo(X(hx + x + 0.03), Y(capTop + 0.05)); c.stroke(); }
  c.restore();
  c.strokeStyle = 'rgba(30,30,35,0.55)'; c.lineWidth = S(0.006);
  for (const [a, b] of [[-0.09, -0.17], [0.09, 0.15]]) { c.beginPath(); c.moveTo(X(hx + a * 0.3), Y(capTop + 0.03)); c.quadraticCurveTo(X(hx + a), Y(capTop - 0.02), X(hx + b), Y(capBot + 0.0)); c.stroke(); }
  c.beginPath(); c.arc(X(hx + 0.005), Y(capTop + 0.035), S(0.016), 0, 7); strokeFill(c, pal.cap[1], 0.01);
  // brim (seen from the front: a shallow dark crescent)
  c.beginPath();
  c.moveTo(X(hx - 0.235), Y(capBot + 0.0));
  c.quadraticCurveTo(X(hx), Y(capBot - 0.095), X(hx + 0.235), Y(capBot + 0.0));
  c.quadraticCurveTo(X(hx), Y(capBot - 0.035), X(hx - 0.235), Y(capBot + 0.0));
  c.closePath();
  strokeFill(c, pal.cap[1], 0.02);
  heroFaceDraw(c, hx, hy + 0.0, eyes, mouth);
  // ginger moustache over the mouth
  const my = hy - 0.135, mw = 0.085 + (mouth === 'wide' || mouth === 'O' ? 0.008 : 0);
  c.beginPath();
  c.moveTo(X(hx), Y(my + 0.012));
  c.bezierCurveTo(X(hx - 0.03), Y(my + 0.038), X(hx - mw), Y(my + 0.03), X(hx - mw - 0.01), Y(my - 0.018));
  c.quadraticCurveTo(X(hx - 0.05), Y(my - 0.01), X(hx), Y(my - 0.008));
  c.quadraticCurveTo(X(hx + 0.05), Y(my - 0.01), X(hx + mw + 0.01), Y(my - 0.018));
  c.bezierCurveTo(X(hx + mw), Y(my + 0.03), X(hx + 0.03), Y(my + 0.038), X(hx), Y(my + 0.012));
  const mg = c.createLinearGradient(0, Y(my + 0.035), 0, Y(my - 0.02)); mg.addColorStop(0, pal.hair[0]); mg.addColorStop(1, pal.hair[1]);
  strokeFill(c, mg, 0.014);
  c.restore();
  c.restore();
}

// directional smear for fast 2D moves (the reference ghosts the cut-out on whip moves)
export function smearCanvas(c: Ctx, dxM: number, dyM = 0) {
  const d = Math.hypot(dxM, dyM);
  if (d < 0.004) return;
  const cv = c.canvas;
  const tmp = (smearCanvas as any)._t || ((smearCanvas as any)._t = document.createElement('canvas'));
  if (tmp.width !== cv.width || tmp.height !== cv.height) { tmp.width = cv.width; tmp.height = cv.height; }
  const tc = tmp.getContext('2d')!;
  tc.clearRect(0, 0, tmp.width, tmp.height); tc.drawImage(cv, 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cv.width, cv.height);
  const n = 9;
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1) - 0.5;
    c.globalAlpha = 1 / n;
    c.drawImage(tmp, S(dxM * k), -S(dyM * k));
  }
  c.restore();
}

// ---------- card component ----------
const SUN_YAW = Math.atan2(-0.82, 0.3);
const SHADOW_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 });
export const Card: React.FC<{
  draw: (c: Ctx) => void;
  grp: Grp;
  position: [number, number, number];
  flip?: number; // horizontal scale for 2D spins
  scale?: number;
  drawKey: string;
  shadow?: boolean;
}> = ({ draw, grp, position, flip = 1, scale = 1, drawKey, shadow = true }) => {
  const camera = useThree((s) => s.camera);
  const { cv, tex, mat, depth, geo } = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = Math.round(CW * PPM); cv.height = Math.round(CH * PPM);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = patch(new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, color: new THREE.Color(1.08, 1.08, 1.08) }), grp);
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    const geo = new THREE.PlaneGeometry(CW, CH);
    geo.translate(0, CH / 2 - 0.06, 0);
    return { cv, tex, mat, depth, geo };
  }, [grp]);
  useEffect(() => () => { tex.dispose(); mat.dispose(); depth.dispose(); geo.dispose(); }, []);
  if ((cv as any)._k !== drawKey) {
    draw(cv.getContext('2d')!);
    (cv as any)._k = drawKey;
    tex.needsUpdate = true;
  }
  const yaw = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);
  // the visible card faces the camera; a second, invisible copy faces the sun and casts the shadow,
  // so a low side-sun throws a full long silhouette instead of a grazing sliver
  return (
    <>
      <mesh geometry={geo} material={mat} position={position} rotation={[0, yaw, 0]}
        scale={[scale * flip, scale, scale]} renderOrder={2} />
      {shadow && (
        <mesh geometry={geo} material={SHADOW_ONLY} customDepthMaterial={depth} position={position} rotation={[0, SUN_YAW, 0]}
          scale={[scale * Math.max(0.35, Math.abs(flip)), scale, scale]} castShadow />
      )}
    </>
  );
};


// ---------- «الطالبة» (بريتني): ذيل حصان بربطة، كنزة صوف، تنورة، وقلم رصاص ورا الأذن ----------
export type StudentPal = { name: string; sweater: [string, string, string]; rib: string; skirt: [string, string]; tights: string; hair: [string, string]; tie: string; pencil: string; shoe: [string, string] };
export const STUDENT_PALS: Record<string, StudentPal> = {
  mizwala: { name: 'A  مزولة (كحلي)', sweater: ['#56627a', '#3d4655', '#2c3340'], rib: '#252b36', skirt: ['#c9b48f', '#a8926c'], tights: '#2c3340', hair: ['#5a3a26', '#3a2416'], tie: '#ff8a3d', pencil: '#ff8a3d', shoe: ['#5a3a28', '#33200f'] },
  mustard: { name: 'B  خردلي', sweater: ['#e8b54a', '#d29a2c', '#a8761c'], rib: '#8a5f14', skirt: ['#3d4655', '#2c3340'], tights: '#3a3236', hair: ['#2f2018', '#1c120c'], tie: '#5ad1ff', pencil: '#ff8a3d', shoe: ['#7a2e2a', '#4a1a17'] },
  teal: { name: 'C  تركوازي', sweater: ['#3fa39b', '#2c847d', '#1f625d'], rib: '#18504b', skirt: ['#7a3b2e', '#5a2a20'], tights: '#2e2a2c', hair: ['#8a4a26', '#5e3016'], tie: '#ff8a3d', pencil: '#f1c94a', shoe: ['#3a2a22', '#1e1510'] },
};

export function drawStudent(c: Ctx, p: Pose2, eyes: Eyes2, mouth: Mouth2, t: number, pal: StudentPal = STUDENT_PALS.mizwala, hold: 'none' | 'chin' = 'none') {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  c.translate(X(0), Y(0)); c.scale(1 / Math.sqrt(p.squash), p.squash); c.translate(-X(0), -Y(0));
  c.translate(0, -S(p.bob));
  // إجرين (جرابات غامقة) + حذاء
  const hipY = 0.55, still = 1 - (p.run ?? 0);
  for (const [s, ang, lift] of [[-1, p.legL, p.liftL], [1, p.legR, p.liftR]] as const) {
    const hx = s * 0.055;
    const fy = lift * 0.26 + (s < 0 ? 0.012 : 0) * still, fx = hx + Math.sin(ang) * (hipY - fy) + s * 0.035 * still + (s < 0 ? -0.006 : 0.004) * still;
    leg(c, hx, hipY, fx, fy + 0.07, s, 0.04, 0.026, pal.tights, 0.012 + 0.012 * lift);
    shoe(c, fx, fy, s, pal.shoe);
  }
  const sh = 1.03;
  const Lp = armPts(-1, p.L, -0.16, sh), Rp = armPts(1, p.R, 0.16, sh);
  // ذيل الحصان (ورا الراس، بيتمرجح)
  const hx = 0, hy = 1.4, R = 0.245;
  const sw = Math.sin(t * 2.6) * 0.035;
  c.save(); c.translate(X(hx), Y(1.15)); c.rotate(p.tilt); c.scale(1.12, 1.12); c.translate(-X(hx), -Y(1.15));
  c.beginPath();
  c.moveTo(X(hx + 0.13), Y(hy + 0.17));
  c.bezierCurveTo(X(hx + 0.36 + sw), Y(hy + 0.16), X(hx + 0.4 + sw * 1.5), Y(hy - 0.12), X(hx + 0.3 + sw * 2.2), Y(hy - 0.36));
  c.bezierCurveTo(X(hx + 0.28 + sw * 1.4), Y(hy - 0.18), X(hx + 0.24), Y(hy - 0.02), X(hx + 0.17), Y(hy + 0.07));
  c.closePath();
  const pg = c.createLinearGradient(X(hx + 0.15), 0, X(hx + 0.4), 0); pg.addColorStop(0, pal.hair[0]); pg.addColorStop(1, pal.hair[1]);
  strokeFill(c, pg, 0.022);
  c.strokeStyle = 'rgba(255,220,180,0.18)'; c.lineWidth = S(0.008);
  c.beginPath(); c.moveTo(X(hx + 0.2), Y(hy + 0.12)); c.bezierCurveTo(X(hx + 0.32 + sw), Y(hy + 0.08), X(hx + 0.33 + sw * 1.5), Y(hy - 0.1), X(hx + 0.29 + sw * 2), Y(hy - 0.26)); c.stroke();
  // خصل الشعر على الجنبين (ورا الراس، نازلة للكتف)
  for (const sd of [-1, 1]) {
    c.beginPath();
    c.moveTo(X(hx + sd * 0.2), Y(hy + 0.08));
    c.quadraticCurveTo(X(hx + sd * 0.29), Y(hy - 0.12), X(hx + sd * 0.23), Y(hy - 0.27));
    c.quadraticCurveTo(X(hx + sd * 0.17), Y(hy - 0.24), X(hx + sd * 0.16), Y(hy - 0.1));
    c.closePath();
    strokeFill(c, pal.hair[1], 0.02);
  }
  c.restore();
  // الجسم
  c.save();
  c.translate(X(0), Y(0.8)); c.rotate(p.lean); c.translate(-X(0), -Y(0.8));
  // التنورة (A-line بكسرات)
  const skirt = () => {
    c.beginPath();
    c.moveTo(X(-0.2), Y(0.66));
    c.lineTo(X(0.2), Y(0.66));
    c.bezierCurveTo(X(0.24), Y(0.52), X(0.27), Y(0.42), X(0.28), Y(0.36));
    c.quadraticCurveTo(X(0), Y(0.33), X(-0.28), Y(0.36));
    c.bezierCurveTo(X(-0.27), Y(0.42), X(-0.24), Y(0.52), X(-0.2), Y(0.66));
    c.closePath();
  };
  skirt();
  const kg = c.createLinearGradient(X(-0.28), 0, X(0.28), 0); kg.addColorStop(0, pal.skirt[0]); kg.addColorStop(1, pal.skirt[1]);
  c.fillStyle = kg; c.fill();
  c.save(); skirt(); c.clip();
  c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = S(0.008);
  for (const x of [-0.17, -0.085, 0, 0.085, 0.17]) { c.beginPath(); c.moveTo(X(x * 0.75), Y(0.64)); c.lineTo(X(x * 1.15), Y(0.34)); c.stroke(); }
  c.restore();
  skirt(); c.lineWidth = S(LW); c.strokeStyle = OUT; c.stroke();
  // الكنزة: بتغطي الخصر، حافة مدوّرة وحزام مضلّع
  const sweater = () => {
    c.beginPath();
    c.moveTo(X(-0.17), Y(1.1));
    c.bezierCurveTo(X(-0.205), Y(0.97), X(-0.22), Y(0.78), X(-0.215), Y(0.66));
    c.bezierCurveTo(X(-0.2), Y(0.6), X(-0.12), Y(0.57), X(0), Y(0.565));
    c.bezierCurveTo(X(0.12), Y(0.57), X(0.2), Y(0.6), X(0.215), Y(0.66));
    c.bezierCurveTo(X(0.22), Y(0.78), X(0.205), Y(0.97), X(0.17), Y(1.1));
    c.closePath();
  };
  sweater();
  const swg = c.createLinearGradient(X(-0.22), 0, X(0.22), 0); swg.addColorStop(0, pal.sweater[0]); swg.addColorStop(0.55, pal.sweater[1]); swg.addColorStop(1, pal.sweater[2]);
  c.fillStyle = swg; c.fill();
  c.save(); sweater(); c.clip();
  // نسيج صوف (ضفاير خفيفة)
  c.strokeStyle = 'rgba(255,255,255,0.09)'; c.lineWidth = S(0.006);
  for (const x of [-0.07, 0.07]) { for (let y = 0.62; y < 1.08; y += 0.045) { c.beginPath(); c.moveTo(X(x - 0.02), Y(y)); c.quadraticCurveTo(X(x), Y(y + 0.03), X(x + 0.02), Y(y)); c.stroke(); } }
  // حزام مضلّع ماشي مع منحنى الحافة
  c.fillStyle = pal.rib;
  c.beginPath(); c.moveTo(X(-0.23), Y(0.67)); c.bezierCurveTo(X(-0.12), Y(0.635), X(0.12), Y(0.635), X(0.23), Y(0.67)); c.lineTo(X(0.23), Y(0.5)); c.lineTo(X(-0.23), Y(0.5)); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = S(0.005);
  for (let x = -0.2; x <= 0.2; x += 0.025) { c.beginPath(); c.moveTo(X(x), Y(0.655 - Math.abs(x) * 0.05)); c.lineTo(X(x), Y(0.57)); c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,0.14)'; c.fillRect(X(0.1), Y(1.12), S(0.2), S(0.6));
  c.restore();
  sweater(); c.lineWidth = S(LW); c.strokeStyle = OUT; c.stroke();
  // ياقة القميص الأبيض
  for (const sd of [-1, 1]) {
    c.beginPath(); c.moveTo(X(0), Y(1.04)); c.lineTo(X(sd * 0.1), Y(1.1)); c.lineTo(X(sd * 0.085), Y(1.0)); c.closePath();
    strokeFill(c, '#f6f2ea', 0.012);
  }
  c.restore();
  // الإيدين (كمّ صوف + كف)
  const arm = (ap: ReturnType<typeof armPts>, sx: number) => {
    const cx2 = 2 * ap.ex - (sx + ap.hx) / 2, cy2 = 2 * ap.ey - (sh + ap.hy) / 2;
    c.beginPath(); c.moveTo(X(sx), Y(sh)); c.quadraticCurveTo(X(cx2), Y(cy2), X(ap.hx), Y(ap.hy)); c.lineCap = 'round';
    c.strokeStyle = OUT; c.lineWidth = S(0.07); c.stroke();
    c.strokeStyle = pal.sweater[1]; c.lineWidth = S(0.044); c.stroke();
  };
  arm(Lp, -0.16);
  if (hold !== 'chin') arm(Rp, 0.16);
  mitten(c, Lp.hx, Lp.hy, -Math.atan2(Lp.hx - Lp.ex, -(Lp.hy - Lp.ey)), '#f3e7d8');
  if (hold !== 'chin') mitten(c, Rp.hx, Rp.hy, -Math.atan2(Rp.hx - Rp.ex, -(Rp.hy - Rp.ey)), '#f3e7d8');
  // الراس
  c.save(); c.translate(X(hx), Y(1.15)); c.rotate(p.tilt); c.scale(1.12, 1.12); c.translate(-X(hx), -Y(1.15));
  // قلم رصاص ورا الأذن (قبل الراس، فالراس بيغطّي طرفه)
  c.save(); c.translate(X(hx + R + 0.02), Y(hy + 0.07)); c.rotate(-1.05);
  c.beginPath(); c.rect(-S(0.11), -S(0.013), S(0.2), S(0.026)); strokeFill(c, pal.pencil, 0.01);
  c.beginPath(); c.rect(S(0.09), -S(0.013), S(0.03), S(0.026)); strokeFill(c, '#e88a9a', 0.01);
  c.beginPath(); c.moveTo(-S(0.11), -S(0.013)); c.lineTo(-S(0.15), 0); c.lineTo(-S(0.11), S(0.013)); c.closePath(); strokeFill(c, '#f1d9b0', 0.01);
  c.beginPath(); c.moveTo(-S(0.135), -S(0.005)); c.lineTo(-S(0.15), 0); c.lineTo(-S(0.135), S(0.005)); c.closePath(); c.fillStyle = '#2b2b2e'; c.fill();
  c.restore();
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(X(hx + sd * (R - 0.005)), Y(hy - 0.03), S(0.042), S(0.056), 0, 0, 7); strokeFill(c, '#f4ead9', 0.018); }
  c.beginPath(); c.arc(X(hx), Y(hy), S(R), 0, 7);
  const hg = c.createRadialGradient(X(hx - 0.07), Y(hy + 0.07), S(0.05), X(hx), Y(hy), S(R));
  hg.addColorStop(0, '#fcf6ea'); hg.addColorStop(0.62, '#f4ead9'); hg.addColorStop(1, '#dccfc6');
  strokeFill(c, hg, 0.026);
  // الشعر: غطا فوق الراس أعرض منه، وغرّة بحافة متموّجة
  c.beginPath();
  c.moveTo(X(hx - R - 0.02), Y(hy + 0.02));
  c.bezierCurveTo(X(hx - R - 0.03), Y(hy + 0.3), X(hx + R + 0.03), Y(hy + 0.3), X(hx + R + 0.02), Y(hy + 0.02));
  c.quadraticCurveTo(X(hx + R - 0.02), Y(hy + 0.1), X(hx + 0.14), Y(hy + 0.1));
  c.quadraticCurveTo(X(hx + 0.08), Y(hy + 0.05), X(hx + 0.04), Y(hy + 0.12));
  c.quadraticCurveTo(X(hx - 0.02), Y(hy + 0.06), X(hx - 0.07), Y(hy + 0.12));
  c.quadraticCurveTo(X(hx - 0.13), Y(hy + 0.06), X(hx - 0.17), Y(hy + 0.12));
  c.quadraticCurveTo(X(hx - R + 0.02), Y(hy + 0.1), X(hx - R - 0.02), Y(hy + 0.02));
  c.closePath();
  const hgr = c.createLinearGradient(0, Y(hy + 0.28), 0, Y(hy + 0.02)); hgr.addColorStop(0, pal.hair[0]); hgr.addColorStop(1, pal.hair[1]);
  strokeFill(c, hgr, 0.022);
  c.strokeStyle = 'rgba(255,225,190,0.22)'; c.lineWidth = S(0.01);
  c.beginPath(); c.arc(X(hx - 0.04), Y(hy + 0.04), S(0.19), Math.PI * 1.18, Math.PI * 1.52); c.stroke();
  // ربطة الشعر (لون مزولة)
  c.beginPath(); c.ellipse(X(hx + 0.17), Y(hy + 0.16), S(0.04), S(0.052), 0.5, 0, 7); strokeFill(c, pal.tie, 0.016);
  heroFaceDraw(c, hx, hy + 0.0, eyes, mouth);
  // رموش صغيرة
  c.strokeStyle = OUT; c.lineWidth = S(0.01); c.lineCap = 'round';
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(X(hx + sd * 0.125), Y(hy - 0.04)); c.lineTo(X(hx + sd * 0.148), Y(hy - 0.03)); c.stroke(); }
  c.restore();
  // إيد عالدقن (تفكير): بعد الراس
  if (hold === 'chin') {
    const ex = 0.27, ey = 0.86, hx2 = 0.07, hy2 = 1.13;
    c.beginPath(); c.moveTo(X(0.16), Y(sh)); c.quadraticCurveTo(X(ex), Y(ey), X(hx2), Y(hy2)); c.lineCap = 'round';
    c.strokeStyle = OUT; c.lineWidth = S(0.07); c.stroke(); c.strokeStyle = pal.sweater[1]; c.lineWidth = S(0.044); c.stroke();
    mitten(c, hx2, hy2, 2.6, '#f3e7d8');
  }
  c.restore();
}
