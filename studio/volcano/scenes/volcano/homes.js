/**
 * Buildings of a northern port town, each kind another shape: gables, hips, dormers, wings, flat roofs, shops, a church, a factory.
 *   const H = homes(B, m, q);   B: Builder, m: the stuffs of town.js, q: rnd(seed)
 *   H.home(x, y, z, ry, { kind, w, d, h })      a dwelling whose door looks along its own +z; without `kind` it chooses one
 *   H.shop(x, y, z, ry, 'BAKARÍ', { colour })   a shop with lit windows, an awning, its sign
 * Everything is flat faces with pictures in metres, so a hundred of them stay cheap (1,000 to 3,000 triangles each).
 */
import * as THREE from 'three';
import { canvasTex, M, lin } from '../../engine/kit.js';
import { NAVY, sign } from './mark.js';

const PI = Math.PI,
  V = THREE.Vector3;
export const WALLS = ['#ece7da', '#d9a441', '#4f86a6', '#c9614c', '#dfe3e2', '#7f9f86', '#e4dccb', '#6f9ab0', '#b8574a', '#e8c46a', '#8fb0a0', '#f1ede2', '#d98c5f', '#a9bcc6'],
  ROOFS = ['#b03326', '#3d6b52', '#2d5f8f', '#7a2f2a', '#33475c', '#6b6660', '#b8452f', '#4a5a45', '#8a3b30'],
  DOORS = ['#2f6a86', '#7a2f2a', '#e8e0cf', '#3a5a3f', '#b8452f', '#d9a441', '#33475c'];
export function homes(B, m, q, { day = false } = {}) {
  const pick = (a) => a[Math.floor(q() * a.length)],
    kept = new Map(),
    keep = (k, f) => (kept.has(k) || kept.set(k, f()), kept.get(k)),
    col = (c) => new THREE.Color(c),
    paint = (c, r = 0.6) => keep('p' + c + r, () => M({ color: col(c), roughness: r })),
    wallOf = (c, rib) => keep('w' + c + rib, () => (rib ? m.iron(c) : m.wall(c))),
    roofOf = (c) => keep('r' + c, () => M({ color: col(c), roughness: 0.42, metalness: 0.08, normalMap: m.ribs, normalScale: new THREE.Vector2(1, 1) })),
    snow = keep('snow', () => M({ color: lin(0.62, 0.68, 0.78), roughness: 0.75 })),
    flag = (c) => keep('f' + c, () => M({ color: col(c), roughness: 0.85, side: THREE.DoubleSide })),
    burn = keep('burn', () => (day ? m.trim : M({ color: lin(1, 0.86, 0.6), emissive: lin(1, 0.72, 0.36), emissiveIntensity: 9 })));

  /** a flat face through points that go round it against the clock seen from outside; ribs run away from its first edge */
  const face = (mat, pts) => {
    const p = pts.map((a) => (a.isVector3 ? a : new V(...a))),
      u = p[1].clone().sub(p[0]).normalize(),
      n = u.clone().cross(p[2].clone().sub(p[0])).normalize(),
      v = n.clone().cross(u),
      P = [], N = [], U = [], I = [];
    for (const a of p) {
      const d = a.clone().sub(p[0]);
      P.push(a.x, a.y, a.z);
      N.push(n.x, n.y, n.z);
      U.push(d.dot(u), d.dot(v));
    }
    for (let i = 2; i < p.length; i++) I.push(0, i - 1, i);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    B.put(g, mat);
  };
  /** a bar from a to b */
  const bar = (a, b, w, h, mat) => {
    const [p, r] = [new V(...a), new V(...b)],
      d = r.clone().sub(p),
      L = d.length();
    B.put(new THREE.BoxGeometry(w, h, L).applyMatrix4(new THREE.Matrix4().lookAt(r, p, new V(0, 1, 0))), mat, p.add(r).multiplyScalar(0.5).toArray());
  };
  const panes = (lit) => (lit && !day ? pick(m.on) : pick(m.off));
  /** a window on the plane z = 0 */
  const win = (x, y, w = 1.15, h = 1.25, lit = q() < 0.38, trim = m.trim) => {
    B.put(new THREE.PlaneGeometry(w, h), panes(lit), [x, y + h / 2, 0.012]);
    for (const e of [-1, 1]) B.box(0.08, h + 0.12, 0.09, trim, x + e * (w / 2), y + h / 2, 0.03, 0);
    B.box(w + 0.2, 0.09, 0.1, trim, x, y + h + 0.02, 0.035, 0);
    B.box(w + 0.28, 0.06, 0.2, trim, x, y - 0.02, 0.08, 0);
    const k = w > 1.5 ? [-w / 6, w / 6] : [w * 0.18];
    for (const a of k) B.box(0.045, h, 0.06, trim, x + a, y + h / 2, 0.025, 0);
    B.box(w * (w > 1.5 ? 1 : 0.66), 0.045, 0.06, trim, x - (w > 1.5 ? 0 : w * 0.16), y + h * 0.7, 0.025, 0);
    if (q() < 0.16) (B.box(w * 0.9, 0.16, 0.2, paint('#7d5a3c', 0.9), x, y - 0.13, 0.14, 0), [-0.35, -0.1, 0.12, 0.34].forEach((a) => B.put(new THREE.IcosahedronGeometry(0.1, 0), paint(pick(['#5c6b34', '#4a5a30', '#7c3a30']), 0.95), [x + a * w, y + 0.0, 0.15])));
  };
  /** a door on the plane z = 0 with its steps, its little roof, its lamp */
  const door = (x, y, { c = pick(DOORS), w = 0.95, h = 2.1, porch = q() < 0.35, foot = 0.5 } = {}) => {
    const d = paint(c, 0.5);
    B.box(w, h, 0.05, d, x, y + h / 2, 0.02, 0);
    B.box(w * 0.6, h * 0.3, 0.02, m.trim, x, y + h * 0.72, 0.05, 0);
    B.put(new THREE.PlaneGeometry(w * 0.48, h * 0.23), panes(q() < 0.6), [x, y + h * 0.72, 0.064]);
    B.box(w * 0.6, h * 0.3, 0.02, d, x, y + h * 0.27, 0.05, 0);
    B.ball(0.035, m.steel, x + w * 0.38, y + h * 0.47, 0.08);
    for (const e of [-1, 1]) B.box(0.1, h + 0.1, 0.1, m.trim, x + e * (w / 2 + 0.04), y + h / 2, 0.03, 0);
    B.box(w + 0.28, 0.12, 0.12, m.trim, x, y + h + 0.05, 0.04, 0);
    const n = Math.max(1, Math.round(foot / 0.18));
    for (let i = 0; i < n; i++) B.box(w + 0.7, (foot / n) * (n - i) + 0.3, 0.32, m.plinth, x, ((foot / n) * (n - i) - 0.3) / 2 + y - foot, 0.2 + i * 0.3, 0);
    if (porch) {
      // a small gabled porch on two posts
      const R = roofOf(pick(ROOFS)),
        t = y + h + 0.25;
      for (const e of [-1, 1]) {
        B.box(0.1, h + 0.3, 0.1, m.trim, x + e * (w / 2 + 0.32), y + h / 2 + 0.1, 0.95, 0);
        const p = [[x, t + 0.55, 0], [x, t + 0.55, 1.15], [x + e * (w / 2 + 0.55), t, 1.15], [x + e * (w / 2 + 0.55), t, 0]];
        face(R, e > 0 ? [p[2], p[3], p[0], p[1]] : [p[3], p[2], p[1], p[0]]);
        bar([x, t + 0.52, 1.13], [x + e * (w / 2 + 0.55), t - 0.03, 1.13], 0.06, 0.13, m.trim);
      }
      face(m.trim, [[x - w / 2 - 0.4, t, 1.05], [x + w / 2 + 0.4, t, 1.05], [x, t + 0.5, 1.05]]);
    } else B.box(w + 0.7, 0.06, 0.75, m.dark, x, y + h + 0.34, 0.36, 0, [0.14, 0, 0]);
    B.box(0.12, 0.2, 0.12, m.dark, x + w / 2 + 0.3, y + h * 0.86, 0.08, 0);
    B.ball(0.075, burn, x + w / 2 + 0.3, y + h * 0.8, 0.12);
  };
  const chimney = (x, y, z, tall = 1.5) => {
    const c = pick([m.plinth, m.plinth, paint('#8e4a3c', 0.95)]);
    B.box(0.62, tall + 1, 0.62, c, x, y + tall / 2 - 0.5, z, 0);
    B.box(0.76, 0.12, 0.76, m.trim, x, y + tall, z, 0);
    for (const k of [-0.14, 0.14]) B.cyl(0.09, 0.3, paint('#9a5a3c', 0.9), x + k, y + tall + 0.2, z, [0, 0, 0], 8, 0.075);
  };
  const aerial = (x, y, z) => {
    B.cyl(0.025, 2.4, m.steel, x, y + 1.0, z, [0, 0, 0], 5);
    for (let i = 0; i < 6; i++) B.box(0.95 - i * 0.1, 0.02, 0.02, m.steel, x, y + 2.05, z - 0.5 + i * 0.2, 0);
    B.box(0.02, 0.02, 1.2, m.steel, x, y + 2.05, z, 0);
  };
  /** snow that stays on a roof: a ragged sheet a little above the plane given by corner o, its eave u, its side v and its ridge r (shorter than u on a hipped roof) */
  const patch = (o, u, v, k = 0.5, r = u) => {
    const on = (a, c) => new V(...o).addScaledVector(U, a * (1 - c)).addScaledVector(W, c).addScaledVector(new V(...r), a * c);
    const [U, W] = [new V(...u), new V(...v)],
      [lu, lv] = [U.length(), W.length()],
      nn = U.clone().cross(W).normalize(),
      n = 22,
      // it lies low, near the eave or beside a chimney, and thins out to its rim
      [ru, rv] = [Math.min(lu * 0.4, 0.5 + 1.5 * k * q()), Math.min(lv * 0.34, 0.35 + 0.8 * k * q())],
      [a0, b0] = [ru / lu + 0.02 + (0.96 - (2 * ru) / lu) * q(), rv / lv + 0.02 + (0.6 - rv / lv) * q() ** 1.5],
      f = [q() * 6, q() * 6, q() * 6],
      ring = (s, up) =>
        Array.from({ length: n }, (_, i) => {
          const t = (i / n) * 2 * PI,
            w = s * (1 + 0.2 * Math.sin(2 * t + f[0]) + 0.13 * Math.sin(3 * t + f[1]) + 0.08 * Math.sin(7 * t + f[2])),
            a = Math.min(0.99, Math.max(0.01, a0 + (w * ru * Math.cos(t)) / lu)),
            c = Math.min(0.99, Math.max(0.01, b0 + (w * rv * Math.sin(t)) / lv));
          return on(a, c).addScaledVector(nn, up);
        }),
      [r0, r1] = [ring(1, 0.02), ring(0.8, 0.085)],
      P = [], N = [];
    const tri = (...t) => t.forEach(([p, e]) => (P.push(p.x, p.y, p.z), N.push(...nn.clone().addScaledVector(e, 0.9).normalize().toArray())));
    const mid = on(a0, b0),
      out = (p) => p.clone().sub(mid).normalize(),
      no = new V();
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri([r0[i], out(r0[i])], [r0[j], out(r0[j])], [r1[j], no]);
      tri([r0[i], out(r0[i])], [r1[j], no], [r1[i], no]);
      tri([r1[i], no], [r1[j], no], [mid.clone().addScaledVector(nn, 0.1), no]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    B.put(g, snow);
  };
  /** one plane of a roof with its boards: eave from a to b, then c, d (d may be missing: a triangle) */
  const plane = (mat, a, b, c, d) => {
    face(mat, d ? [a, b, c, d] : [a, b, c]);
    if (d) {
      const f = [a, b, c, d].map((p) => [p[0], p[1] - 0.12, p[2]]);
      face(m.trim, [f[1], f[0], f[3], f[2]]);
    }
    bar([a[0], a[1] - 0.05, a[2]], [b[0], b[1] - 0.05, b[2]], 0.05, 0.17, m.trim);
    const u = b.map((v, i) => v - a[i]),
      v = (d ?? c).map((w, i) => w - a[i]);
    if (d) for (let i = 0; i < 4; i++) if (q() < (day ? 0.3 : 0.7)) patch(a, u, v, 1, c.map((w, i) => w - d[i]));
  };
  /** a gabled roof, its ridge along z, over w x d at the height y */
  const gable = (w, d, y, rise, R, { over = 0.35, end = 0.35 } = {}) => {
    const s = rise / (w / 2),
      [ex, ey, ez, top] = [w / 2 + over, y - over * s, d / 2 + end, y + rise];
    for (const e of [-1, 1]) {
      const [a, b] = [[e * ex, ey, e * ez], [e * ex, ey, -e * ez]];
      plane(R, a, b, [0, top, -e * ez], [0, top, e * ez]);
      for (const f of [-1, 1]) bar([e * ex, ey - 0.03, f * ez], [0, top - 0.03, f * ez], 0.06, 0.2, m.trim);
      B.cyl(0.06, 2 * ez, m.steel, e * (ex + 0.06), ey - 0.05, 0, [PI / 2, 0, 0], 6);
      B.cyl(0.045, ey - 0.1, m.steel, e * (w / 2 + 0.07), ey / 2, d / 2 - 0.15, [0, 0, 0], 6);
    }
    B.cyl(0.1, 2 * ez, R, 0, top + 0.03, 0, [PI / 2, 0, 0], 6);
  };
  /** walls of a box with gables front and back (rise > 0) or without */
  const walls = (w, d, foot, top, rise, W) => {
    const [a, b] = [w / 2, d / 2];
    for (const e of [-1, 1]) {
      const g = [[-e * a, foot, e * b], [e * a, foot, e * b], [e * a, top, e * b], ...(rise ? [[0, top + rise, e * b]] : []), [-e * a, top, e * b]];
      face(W, g);
      face(W, [[e * a, foot, e * b], [e * a, foot, -e * b], [e * a, top, -e * b], [e * a, top, e * b]]);
      for (const f of [-1, 1]) (B.box(0.2, top - foot, 0.06, m.trim, e * (a - 0.08), (top + foot) / 2, f * (b + 0.01), 0), B.box(0.06, top - foot, 0.2, m.trim, e * (a + 0.01), (top + foot) / 2, f * (b - 0.08), 0));
      B.box(w + 0.1, 0.09, 0.07, m.trim, 0, foot + 0.02, e * (b + 0.02), 0);
      B.box(0.07, 0.09, d + 0.1, m.trim, e * (a + 0.02), foot + 0.02, 0, 0);
    }
    B.box(w + 0.1, foot + 2.4, d + 0.1, m.plinth, 0, foot / 2 - 1.2, 0, 0);
  };
  /** what follows is said on one of the four walls: z = 0 is its face */
  const on = (side, w, d, fn) => B.at(side < 2 ? [0, 0, (side ? -1 : 1) * (d / 2)] : [(side == 2 ? 1 : -1) * (w / 2), 0, 0], [0, [0, PI, PI / 2, -PI / 2][side], 0], 1, fn);
  /** a row of windows along a wall of length L */
  const row = (L, y, gap = [], o = {}) => {
    const n = Math.max(1, Math.round((L - 1.4) / (o.step ?? 2.5)));
    for (let i = 0; i < n; i++) {
      const x = n == 1 ? 0 : -L / 2 + 1.35 + ((L - 2.7) * i) / (n - 1);
      if (!gap.some((g) => Math.abs(g - x) < 1.25)) win(x, y, o.w ?? (q() < 0.2 ? 1.6 : 1.1), o.h ?? 1.25);
    }
  };
  const dormer = (w, y, rise, z, W, R, e) => {
    // looks out of the roof plane on the side e; its own ridge runs along x
    const s = rise / (w / 2),
      x0 = w / 2 - 0.7,
      y0 = y + (w / 2 - x0) * s,
      [hw, hh, r] = [0.85, 1.15, 0.5],
      back = (h) => Math.max(0.05, x0 - h / s);
    const P = (x, yy, zz) => [e * x, yy, z + zz],
      F = (mat, pts) => face(mat, e > 0 ? pts : [...pts].reverse());
    F(W, [P(x0, y0, hw), P(x0, y0, -hw), P(x0, y0 + hh, -hw), P(x0, y0 + hh + r, 0), P(x0, y0 + hh, hw)]);
    F(W, [P(back(hh), y0 + hh, hw), P(x0, y0, hw), P(x0, y0 + hh, hw)]);
    F(W, [P(x0, y0 + hh, -hw), P(x0, y0, -hw), P(back(hh), y0 + hh, -hw)]);
    for (const k of [-1, 1]) {
      const a = [P(x0 + 0.25, y0 + hh - 0.1, k * (hw + 0.17)), P(back(hh) - 0.2, y0 + hh - 0.1, k * (hw + 0.17)), P(back(hh + r), y0 + hh + r + 0.02, 0), P(x0 + 0.25, y0 + hh + r + 0.02, 0)];
      const f = k * e > 0 ? a : [a[1], a[0], a[3], a[2]];
      face(R, f);
      bar(P(x0 + 0.24, y0 + hh - 0.12, k * (hw + 0.17)), P(x0 + 0.24, y0 + hh + r, 0), 0.06, 0.13, m.trim);
    }
    B.at([e * x0, 0, z], [0, (e * PI) / 2, 0], 1, () => win(0, y0 + 0.12, 0.95, 0.95));
  };
  const skylight = (w, y, rise, z, e) => {
    const s = rise / (w / 2),
      x = w * 0.26;
    B.at([e * x, y + (w / 2 - x) * s + 0.04, z], [0, 0, -e * Math.atan(s)], 1, () => (B.box(0.9, 0.1, 0.75, m.dark, 0, 0.03, 0, 0), B.box(0.76, 0.04, 0.6, q() < 0.4 && !day ? m.lampOn : m.off[0], 0, 0.075, 0, 0)));
  };

  const KIND = {
    /** one floor and an attic, gable to the street */
    cottage({ w, d, h, W, R }) {
      const [foot, rise] = [0.5, w * (0.33 + 0.1 * q())],
        top = foot + h;
      walls(w, d, foot, top, rise, W);
      gable(w, d, top, rise, R);
      const dx = pick([-1, 1]) * w * 0.27;
      on(0, w, d, () => (door(dx, foot), win(-dx * 0.85, foot + 0.9), rise > 2 && win(0, top + 0.25, 0.95, 1.05)));
      on(1, w, d, () => (row(w, foot + 0.9), rise > 2 && win(0, top + 0.25, 0.95, 1.05)));
      for (const s of [2, 3]) on(s, w, d, () => row(d, foot + 0.9));
      if (q() < 0.55) for (const e of [-1, 1]) if (q() < 0.7) dormer(w, top, rise, d * 0.12 * (q() - 0.5), W, R, e);
      if (q() < 0.4) skylight(w, top, rise, d * 0.28, pick([-1, 1]));
      chimney(0.35, top + rise, -d * 0.18, 0.9);
    },
    /** two floors under a steep roof, its long side to the street */
    tall({ w, d, h, W, R }) {
      const [a, b] = [d * 0.92, w * 0.98],
        [foot, rise] = [0.6, b * 0.3],
        top = foot + h + 2.5;
      B.at([0, 0, 0], [0, PI / 2, 0], 1, () => {
        walls(b, a, foot, top, rise, W);
        gable(b, a, top, rise, R);
        for (const s of [0, 1]) on(s, b, a, () => (row(b, foot + 0.9), row(b, foot + 3.55), win(0, top + 0.1, 0.85, 0.9)));
        for (const s of [2, 3]) on(s, b, a, () => ((s == 3 ? door(0.2, foot) : 0), row(a, foot + 0.9, s == 3 ? [0.2] : []), row(a, foot + 3.55)));
        chimney(0.3, top + rise, a * 0.22, 1.1);
        B.box(b + 0.12, 0.16, a + 0.12, m.trim, 0, foot + h - 0.05, 0, 0);
      });
    },
    /** a square house of two floors under a hipped roof */
    villa({ w, d, h, W, R }) {
      const [foot, s] = [0.7, 0.42],
        top = foot + h + 2.4,
        o = 0.45,
        [a, b] = [w / 2 + o, d / 2 + o],
        r = a * s * 1.15,
        y = top - 0.1,
        k = Math.max(0.2, b - a);
      walls(w, d, foot, top, 0, W);
      plane(R, [-a, y, b], [a, y, b], [0, y + r, k]);
      plane(R, [a, y, -b], [-a, y, -b], [0, y + r, -k]);
      plane(R, [a, y, b], [a, y, -b], [0, y + r, -k], [0, y + r, k]);
      plane(R, [-a, y, -b], [-a, y, b], [0, y + r, k], [0, y + r, -k]);
      for (const [e, f] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bar([e * a, y + 0.02, f * b], [0, y + r + 0.03, f * k], 0.14, 0.05, R);
      B.box(2 * a - 0.02, 0.06, 2 * b - 0.02, m.trim, 0, y - 0.1, 0, 0);
      on(0, w, d, () => {
        door(0, foot, { porch: true });
        for (const x of [-w * 0.32, w * 0.32]) (win(x, foot + 0.85, 1.5, 1.35), win(x, foot + 3.5, 1.2, 1.3));
        // a balcony above the door
        B.box(2.4, 0.12, 1.0, m.trim, 0, foot + 3.05, 0.5, 0);
        for (let i = 0; i <= 8; i++) B.box(0.05, 0.85, 0.05, m.trim, -1.15 + i * 0.2875, foot + 3.5, 0.95, 0);
        for (const e of [-1, 1]) (B.box(0.06, 0.06, 0.95, m.trim, e * 1.16, foot + 3.92, 0.5, 0), [0.25, 0.55].forEach((z) => B.box(0.05, 0.85, 0.05, m.trim, e * 1.16, foot + 3.5, z, 0)));
        B.box(2.4, 0.07, 0.07, m.trim, 0, foot + 3.94, 0.95, 0);
        win(0, foot + 3.2, 0.9, 1.7);
      });
      on(1, w, d, () => (row(w, foot + 0.9), row(w, foot + 3.5)));
      for (const g of [2, 3]) on(g, w, d, () => (row(d, foot + 0.9), row(d, foot + 3.5)));
      chimney(0.2, y + r - 0.3, 0.3, 1.2);
    },
    /** a low house of the sixties: a shallow roof, broad windows, wood beside the door, its garage */
    bungalow({ w, d, h, W, R }) {
      const [foot, a, b] = [0.35, d + 1.6, w * 0.95],
        top = foot + h - 0.2;
      B.at([0, 0, 0], [0, PI / 2, 0], 1, () => {
        walls(b, a, foot, top, 0.8, W);
        gable(b, a, top, 0.8, R, { over: 0.7, end: 0.6 });
        on(3, b, a, () => {
          B.box(2.6, h - 0.3, 0.05, paint('#7d5232', 0.8), 0.7, foot + h / 2 - 0.15, 0.02, 0);
          for (let i = 0; i < 9; i++) B.box(0.02, h - 0.3, 0.02, m.dark, -0.5 + i * 0.3, foot + h / 2 - 0.15, 0.05, 0);
          door(0.9, foot, { porch: false });
          win(-a * 0.27, foot + 0.55, 2.7, 1.6, q() < 0.7);
          win(a * 0.34, foot + 0.9, 1.5, 1.15);
        });
        for (const s of [0, 1]) on(s, b, a, () => row(b, foot + 0.9));
        on(2, b, a, () => row(a, foot + 0.9, [], { w: 1.7 }));
        chimney(b * 0.1, top + 0.8, -a * 0.12, 0.7);
      });
    },
    /** two wings that cross: a gable to the street and one to the side */
    cross({ w, d, h, W, R }) {
      const [foot, w1, w2] = [0.55, w * 0.62, w * 0.6],
        top = foot + h + 0.4,
        r1 = w1 * 0.46,
        r2 = w2 * 0.42;
      B.at([-w * 0.17, 0, 0], [0, 0, 0], 1, () => {
        walls(w1, d, foot, top, r1, W);
        gable(w1, d, top, r1, R);
        on(0, w1, d, () => (win(0, foot + 0.75, 1.9, 1.45), win(0, top + 0.05, 1.0, 1.15), B.box(1.5, 0.05, 0.05, m.trim, 0, top + r1 * 0.82, 0.03, 0)));
        on(1, w1, d, () => (row(w1, foot + 0.9), win(0, top + 0.1, 0.9, 1.0)));
        on(3, w1, d, () => row(d, foot + 0.9));
        chimney(0.25, top + r1, -d * 0.28, 1);
      });
      B.at([w * 0.2, 0, -d * 0.12], [0, PI / 2, 0], 1, () => {
        walls(w2, w * 0.86, foot, top - 0.25, r2, W);
        gable(w2, w * 0.86, top - 0.25, r2, R);
        on(0, w2, w * 0.86, () => (row(w2, foot + 0.9), win(0, top - 0.1, 0.8, 0.95)));
        on(3, w2, w * 0.86, () => door(w * 0.27, foot, { porch: true }));
      });
    },
    /** a gambrel roof: the attic is a full floor */
    barn({ w, d, h, W, R }) {
      const foot = 0.5,
        top = foot + h,
        [k, y1, y2] = [w * 0.3, top + w * 0.36, top + w * 0.5],
        [a, b] = [w / 2, d / 2];
      walls(w, d, foot, top, 0, W);
      for (const e of [-1, 1]) {
        face(W, e > 0 ? [[-a, top, b], [a, top, b], [k, y1, b], [0, y2, b], [-k, y1, b]] : [[a, top, -b], [-a, top, -b], [-k, y1, -b], [0, y2, -b], [k, y1, -b]]);
        const z = b + 0.35;
        plane(R, [e * (a + 0.25), top - 0.2, e * z], [e * (a + 0.25), top - 0.2, -e * z], [e * k, y1, -e * z], [e * k, y1, e * z]);
        plane(R, [e * k, y1, e * z], [e * k, y1, -e * z], [0, y2, -e * z], [0, y2, e * z]);
        for (const f of [-1, 1]) (bar([e * (a + 0.25), top - 0.22, f * z], [e * k, y1 - 0.03, f * z], 0.06, 0.2, m.trim), bar([e * k, y1 - 0.03, f * z], [0, y2 - 0.03, f * z], 0.06, 0.2, m.trim));
      }
      on(0, w, d, () => (door(-w * 0.24, foot), win(w * 0.2, foot + 0.8, 1.6, 1.35), win(-1, top + 0.5, 1.05, 1.2), win(1, top + 0.5, 1.05, 1.2)));
      on(1, w, d, () => (row(w, foot + 0.9), win(-1, top + 0.5), win(1, top + 0.5)));
      for (const s of [2, 3]) on(s, w, d, () => row(d, foot + 0.9));
      chimney(0.3, y2, d * 0.2, 0.9);
    },
    /** a cube of concrete with a flat roof, rounded corner window, railing on top */
    funkis({ w, d, h, W }) {
      const foot = 0.6,
        top = foot + h * 2 + 0.2,
        W2 = paint(pick(['#eae6da', '#e6d9b8', '#d5dcd8', '#e3b8a0']), 0.9);
      walls(w, d, foot, top, 0, W2);
      B.box(w + 0.3, 0.28, d + 0.3, m.trim, 0, top + 0.02, 0, 0);
      B.box(w - 0.3, 0.1, d - 0.3, paint('#55524f', 0.95), 0, top + 0.13, 0, 0);
      for (let i = 0; i < 5; i++) if (q() < 0.8) B.box(1 + 2 * q(), 0.06, 1 + 1.6 * q(), snow, (q() - 0.5) * (w - 3), top + 0.2, (q() - 0.5) * (d - 3), 0);
      for (const e of [-1, 1]) (B.box(0.05, 0.05, d, m.steel, e * (w / 2), top + 0.95, 0, 0), B.box(w, 0.05, 0.05, m.steel, 0, top + 0.95, e * (d / 2), 0));
      for (let i = 0; i < 6; i++) for (const e of [-1, 1]) (B.box(0.04, 0.85, 0.04, m.steel, e * (w / 2), top + 0.55, -d / 2 + (i * d) / 5, 0), B.box(0.04, 0.85, 0.04, m.steel, -w / 2 + (i * w) / 5, top + 0.55, e * (d / 2), 0));
      on(0, w, d, () => (door(w * 0.26, foot, { porch: false }), win(-w * 0.2, foot + 0.7, 2.6, 1.5), win(-w * 0.2, foot + h + 0.8, 2.6, 1.5), win(w * 0.28, foot + h + 0.9, 1.1, 1.3)));
      on(1, w, d, () => (row(w, foot + 0.9), row(w, foot + h + 0.9)));
      for (const s of [2, 3]) on(s, w, d, () => (row(d, foot + 0.9), row(d, foot + h + 0.9)));
      chimney(-w * 0.25, top + 0.2, -d * 0.25, 1.1);
      B.box(1.6, 1.3, 1.8, W2, w * 0.2, top + 0.7, -d * 0.2, 0);
    },
  };
  const KINDS = ['cottage', 'cottage', 'cross', 'tall', 'villa', 'bungalow', 'barn', 'cross', 'funkis', 'cottage'];
  const home = (x, y, z, ry, o = {}) => {
    const kind = o.kind ?? pick(KINDS),
      rib = q() < 0.55,
      s = { w: 6.8, d: 8, h: 2.9, W: wallOf(o.wall ?? pick(WALLS), rib), R: roofOf(o.roof ?? pick(ROOFS)), ...o };
    B.at([x, y, z], [0, ry, 0], 1, () => {
      KIND[kind](s);
      if (q() < 0.5) aerial(-0.6, s.h + (kind == 'tall' || kind == 'villa' ? 6 : 3.2), -s.d * 0.12);
    });
    return kind;
  };

  // ---------- houses with a trade ----------
  const stripes = (a, b) =>
    keep('s' + a + b, () => {
      const c = document.createElement('canvas'),
        g = c.getContext('2d');
      c.width = 512;
      c.height = 64;
      for (let i = 0; i < 16; i++) ((g.fillStyle = i % 2 ? a : b), g.fillRect(i * 32, 0, 32, 64));
      return M({ map: canvasTex(c), roughness: 0.85, side: THREE.DoubleSide });
    });
  const plate = (text, w, h, o) => keep('n' + text + w, () => sign(w, h, { show: text, ink: '#f6ebda', paper: NAVY, ...o }));
  /** a shop: broad lit windows, an awning, the sign above it and one that hangs over the pavement */
  const shop = (x, y, z, ry, text, { w = 9, d = 8, h = 3.3, colour = '#2f6a86', wall = pick(WALLS), roof = pick(ROOFS), awning = '#c9614c', floors = 2 } = {}) =>
    B.at([x, y, z], [0, ry, 0], 1, () => {
      const foot = 0.18,
        top = foot + h + (floors - 1) * 2.7,
        W = wallOf(wall, q() < 0.5),
        R = roofOf(roof),
        P = paint(colour, 0.5);
      B.at([0, 0, 0], [0, PI / 2, 0], 1, () => {
        walls(d, w, foot, top, d * 0.26, W);
        gable(d, w, top, d * 0.26, R);
        for (const s of [0, 1]) on(s, d, w, () => (row(d, foot + 1.0), floors > 1 && row(d, foot + h + 0.75), win(0, top + 0.1, 0.8, 0.9)));
        on(2, d, w, () => (row(w, foot + 1), floors > 1 && row(w, foot + h + 0.75)));
        chimney(0.3, top + d * 0.26, w * 0.25, 1);
      });
      on(0, w, d, () => {
        // the front of painted wood
        B.box(w - 0.3, h - 0.1, 0.1, P, 0, foot + h / 2, 0.04, 0);
        for (const e of [-1, 1]) {
          const cx = e * (w * 0.29);
          B.put(new THREE.PlaneGeometry(w * 0.32, 1.85), day ? m.off[1] : m.on[e > 0 ? 0 : 1], [cx, foot + 1.5, 0.1]);
          for (const k of [-0.5, 0, 0.5]) B.box(0.07, 1.95, 0.08, m.trim, cx + k * w * 0.32, foot + 1.5, 0.12, 0);
          for (const k of [-0.95, 0.95]) B.box(w * 0.32 + 0.1, 0.08, 0.1, m.trim, cx, foot + 1.5 + k, 0.12, 0);
          B.box(w * 0.34, 0.09, 0.4, m.trim, cx, foot + 0.55, 0.28, 0);
          // goods in the window
          for (let i = 0; i < 6; i++) B.box(0.18 + 0.12 * q(), 0.15 + 0.3 * q(), 0.16, paint(pick(['#d9a441', '#b8452f', '#e8e0cf', '#7f9f86', '#8a5a34']), 0.7), cx - w * 0.13 + i * w * 0.052, foot + 0.72, 0.24, 0);
          // the awning
          const [a, b] = [cx - w * 0.19, cx + w * 0.19],
            t = foot + 2.95;
          face(stripes(awning, '#f3eada'), [[a, t - 0.5, 1.15], [b, t - 0.5, 1.15], [b, t, 0.1], [a, t, 0.1]]);
          face(stripes(awning, '#f3eada'), [[a, t - 0.72, 1.17], [b, t - 0.72, 1.17], [b, t - 0.5, 1.15], [a, t - 0.5, 1.15]]);
          for (const k of [a, b]) bar([k, t - 0.5, 1.13], [k, t - 0.45, 0.1], 0.03, 0.03, m.steel);
        }
        door(0, foot, { c: '#f1e7d2', porch: false, foot: 0.18, w: 1.05, h: 2.2 });
        const L = Math.min(w - 0.8, 0.42 * text.length + 1.2);
        B.box(L + 0.14, 0.86, 0.12, m.trim, 0, foot + h + 0.12, 0.12, 0);
        B.put(new THREE.PlaneGeometry(L, 0.74), plate(text, L, 0.74, { paper: colour }), [0, foot + h + 0.12, 0.19]);
        for (const e of [-1, 1]) (B.cyl(0.02, 0.5, m.dark, (e * L) / 3, foot + h + 0.72, 0.3, [0.9, 0, 0], 5), B.ball(0.09, burn, (e * L) / 3, foot + h + 0.55, 0.52));
        if (floors > 1) row(w, foot + h + 0.75, [], { w: 1.2 });
        // the one that hangs
        B.box(0.05, 0.05, 1.0, m.dark, w / 2 - 0.35, foot + h + 0.5, 0.55, 0);
        B.at([w / 2 - 0.35, foot + h, 0.62], [0, PI / 2, 0], 1, () => (B.box(0.84, 0.84, 0.06, m.trim, 0, 0, 0, 0), [-1, 1].forEach((e) => B.put(new THREE.PlaneGeometry(0.76, 0.76), plate('logo', 0.76, 0.76), [0, 0, e * 0.035], [0, e > 0 ? 0 : PI, 0]))));
      });
    });
  /** a long house of flats: three floors, balconies, two stairs */
  const flats = (x, y, z, ry, { w = 22, d = 9, wall = '#e6d9b8', roof = '#33475c', floors = 3 } = {}) =>
    B.at([x, y, z], [0, ry, 0], 1, () => {
      const foot = 0.6,
        top = foot + floors * 2.8,
        W = paint(wall, 0.9);
      B.at([0, 0, 0], [0, PI / 2, 0], 1, () => (walls(d, w, foot, top, d * 0.18, W), gable(d, w, top, d * 0.18, roofOf(roof)), [0, 1].forEach((s) => on(s, d, w, () => { for (let f = 0; f < floors; f++) row(d, foot + 0.9 + f * 2.8); }))));
      for (const s of [0, 1]) on(s, w, d, () => {
        for (let f = 0; f < floors; f++) {
          for (let i = 0; i < 8; i++) {
            const X = -w / 2 + (i + 0.5) * (w / 8);
            if (s == 0 && (i == 2 || i == 5)) { if (f) win(X, foot + f * 2.8 - 0.3, 1.0, 1.5, true); continue; }
            win(X, foot + 0.85 + f * 2.8, 1.35, 1.35);
            if (s == 0 && i % 3 == 1 && f) {
              B.box(2.3, 0.12, 1.1, m.trim, X, foot + f * 2.8, 0.55, 0);
              B.box(2.3, 0.75, 0.05, paint(pick(['#c9614c', '#4f86a6', '#d9a441']), 0.6), X, foot + f * 2.8 + 0.5, 1.08, 0);
              for (const e of [-1, 1]) B.box(0.05, 0.8, 1.08, m.trim, X + e * 1.13, foot + f * 2.8 + 0.45, 0.55, 0);
            }
          }
        }
        if (s == 0) for (const i of [2, 5]) door(-w / 2 + (i + 0.5) * (w / 8), foot, { w: 1.2, porch: true });
      });
      for (const k of [-7, 0, 7]) chimney(k, top + d * 0.18, 0, 1.1);
      for (const k of [-4, 4]) aerial(k, top + d * 0.15, 0.4);
    });
  /** a factory hall of saw teeth: glass to one side, iron to the other; a loading ramp with doors, a chimney or two */
  const factory = (x, y, z, ry, text, { teeth = 5, w = 4.2, d = 10, h = 4.6, wall = '#e9e4d6', roof = '#2d5f8f', stacks = 2 } = {}) =>
    B.at([x, y, z], [0, ry, 0], 1, () => {
      const W = teeth * w,
        [a, b] = [W / 2, d / 2],
        C = wallOf(wall, true),
        R = roofOf(roof);
      for (const e of [-1, 1]) {
        face(C, [[-e * a, 0, e * b], [e * a, 0, e * b], [e * a, h, e * b], [-e * a, h, e * b]]);
        face(C, [[e * a, 0, e * b], [e * a, 0, -e * b], [e * a, h, -e * b], [e * a, h, e * b]]);
      }
      B.box(W + 0.2, 1.6, d + 0.2, m.plinth, 0, -0.4, 0, 0);
      B.box(W + 0.24, 0.3, d + 0.24, R, 0, h, 0, 0);
      for (let i = 0; i < teeth; i++) {
        const [l, r, t] = [-a + i * w, -a + (i + 1) * w, h + 2.1];
        face(R, [[r, h, b], [r, h, -b], [l, t, -b], [l, t, b]]);
        for (const e of [-1, 1]) face(C, e > 0 ? [[l, h, b], [r, h, b], [l, t, b]] : [[r, h, -b], [l, h, -b], [l, t, -b]]);
        face(m.trim, [[l - 0.02, h, -b], [l - 0.02, h, b], [l - 0.02, t, b], [l - 0.02, t, -b]]);
        for (let k = 0; k < 5; k++) B.put(new THREE.PlaneGeometry(d / 5 - 0.25, 1.5), day ? m.off[k % 3] : m.on[k % 2], [l - 0.04, h + 1.1, -b + (k + 0.5) * (d / 5)], [0, -PI / 2, 0]);
        for (const e of [-1, 1]) bar([l, t, e * (b + 0.03)], [r, h, e * (b + 0.03)], 0.08, 0.2, m.trim);
      }
      on(0, W, d, () => {
        for (let i = 0; i < teeth; i++) {
          const X = -a + (i + 0.5) * w;
          if (i % 2 == 0) {
            B.box(2.5, 2.8, 0.1, paint(pick(['#2f6a86', '#b8452f', '#3a5a3f']), 0.55), X, 1.85, 0.04, 0);
            for (let k = 0; k < 7; k++) B.box(2.5, 0.05, 0.05, m.dark, X, 0.65 + k * 0.4, 0.1, 0);
            B.box(2.9, 0.07, 1.2, R, X, 3.6, 0.55, 0, [0.15, 0, 0]);
            B.ball(0.12, burn, X + 1.6, 3.2, 0.25);
            for (const e of [-1, 1]) B.put(new THREE.TorusGeometry(0.3, 0.1, 6, 14), m.dark, [X + e * 0.9, 0.35, 0.95], [0, 0, 0]);
          } else (win(X, 1.5, 2.2, 1.3), win(X, 3.1, 2.2, 0.9));
        }
        B.box(W, 0.55, 1.7, m.slab, 0, 0.1, 0.85, 0);
        const L = 0.62 * text.length + 1.5;
        B.box(L + 0.2, 1.15, 0.1, m.trim, 0, h - 0.1, 0.12, 0);
        B.put(new THREE.PlaneGeometry(L, 1.0), plate(text, L, 1.0), [0, h - 0.1, 0.18]);
      });
      for (let i = 0; i < stacks; i++) {
        const X = -a + 2 + i * 3.4;
        B.cyl(0.85, 16, m.plinth, X, 8, -b - 1.3, [0, 0, 0], 20, 0.6);
        for (const k of [13.2, 14.6]) B.cyl(0.7, 0.7, paint('#b8452f', 0.6), X, k, -b - 1.3, [0, 0, 0], 20, 0.68);
        for (let k = 0; k < 20; k++) B.box(0.4, 0.04, 0.05, m.steel, X, 1 + k * 0.72, -b - 1.3 + 0.88 - k * 0.0115, 0);
      }
      for (const [X, Z, s] of [[-a + 5.2, 0, 1], [a - 3, 1.5, 0.8]]) (B.cyl(0.35 * s, 1.6, m.steel, X, h + 2, Z, [0, 0, 0], 12), B.cyl(0.55 * s, 0.4, m.steel, X, h + 2.9, Z, [0, 0, 0], 12, 0.2 * s));
    });
  /** the church: white, a red roof, a tower whose clock is the page's sundial */
  const church = (x, y, z, ry = 0) =>
    B.at([x, y, z], [0, ry, 0], 1, () => {
      const W = paint('#f1ede2', 0.8),
        R = roofOf('#b03326'),
        [w, d, foot, top, rise] = [7.6, 14, 0.7, 5.6, 4.6];
      walls(w, d, foot, top, rise, W);
      gable(w, d, top, rise, R, { over: 0.45 });
      for (const s of [2, 3]) on(s, w, d, () => {
        for (let i = 0; i < 5; i++) {
          const X = -5.4 + i * 2.7;
          B.put(new THREE.ShapeGeometry(new THREE.Shape([[-0.55, 0], [0.55, 0], [0.55, 2.0], [0.42, 2.5], [0, 2.95], [-0.42, 2.5], [-0.55, 2.0]].map((p) => new THREE.Vector2(...p)))), day ? m.off[i % 3] : m.lampOn, [X, 1.7, 0.02]);
          for (const [a, b] of [[[-0.6, 0], [-0.6, 2.0]], [[0.6, 0], [0.6, 2.0]], [[-0.6, 2.0], [0, 3.05]], [[0.6, 2.0], [0, 3.05]], [[0, 0], [0, 2.9]], [[-0.55, 1], [0.55, 1]], [[-0.55, 1.9], [0.55, 1.9]]]) bar([X + a[0], 1.7 + a[1], 0.05], [X + b[0], 1.7 + b[1], 0.05], 0.07, 0.07, m.trim);
          if (i < 4) (B.box(0.45, 4.2, 0.5, W, X + 1.35, 2.6, 0.2, 0), B.box(0.6, 0.1, 0.7, R, X + 1.35, 4.75, 0.25, 0, [0.5, 0, 0]));
        }
      });
      // the choir
      B.at([0, 0, -d / 2 - 1.4], [0, 0, 0], 1, () => (walls(5, 3, foot, 4.6, 2.6, W), gable(5, 3, 4.6, 2.6, R)));
      B.at([0, 0, d / 2 + 1.5], [0, 0, 0], 1, () => {
        walls(3.8, 3.8, foot, 13.2, 0, W);
        B.box(4.2, 0.3, 4.2, m.trim, 0, 13.3, 0, 0);
        B.box(4.05, 0.18, 4.05, m.trim, 0, 9.2, 0, 0);
        const [a, t] = [2.25, 13.45];
        for (let i = 0; i < 4; i++) B.at([0, 0, 0], [0, (i * PI) / 2, 0], 1, () => {
          face(R, [[-a, t, a], [a, t, a], [0.7, t + 2.2, 0.7], [-0.7, t + 2.2, 0.7]]);
          face(R, [[-0.7, t + 2.2, 0.7], [0.7, t + 2.2, 0.7], [0, t + 8.4, 0]]);
          // sound openings, and the dials
          for (let k = 0; k < 6; k++) B.box(1.3, 0.09, 0.2, m.dark, 0, 9.7 + k * 0.24, 1.9, 0, [0.6, 0, 0]);
          B.cyl(1.02, 0.12, m.trim, 0, 12.05, 1.9, [PI / 2, 0, 0], 32);
          B.put(new THREE.CircleGeometry(0.92, 32), keep('dial', () => M({ color: col(NAVY), roughness: 0.4 })), [0, 12.05, 1.975]);
          for (let k = 0; k < 12; k++) B.box(0.07, k % 3 ? 0.13 : 0.24, 0.03, k % 3 ? m.trim : paint('#ff8a3d', 0.4), 0.76 * Math.sin((k * PI) / 6), 12.05 + 0.76 * Math.cos((k * PI) / 6), 1.99, 0, [0, 0, (-k * PI) / 6]);
          B.box(0.09, 0.62, 0.03, m.trim, 0.14, 12.3, 2.0, 0, [0, 0, -0.5]);
          B.box(0.12, 0.42, 0.03, paint('#ff8a3d', 0.4), -0.14, 12.17, 2.01, 0, [0, 0, 0.9]);
        });
        B.cyl(0.05, 1.9, paint('#e6b23c', 0.3), 0, t + 9.1, 0, [0, 0, 0], 8);
        B.box(0.9, 0.09, 0.09, paint('#e6b23c', 0.3), 0, t + 9.5, 0, 0);
        B.ball(0.2, paint('#e6b23c', 0.3), 0, t + 8.4, 0);
        on(0, 3.8, 3.8, () => (door(0, foot, { w: 1.6, h: 2.7, c: '#2f6a86', porch: false, foot: 0.7 }), B.put(new THREE.CircleGeometry(0.6, 24), day ? m.off[0] : m.lampOn, [0, 6.2, 0.03]), B.put(new THREE.TorusGeometry(0.64, 0.07, 6, 28), m.trim, [0, 6.2, 0.04])));
        for (const s of [2, 3]) on(s, 3.8, 3.8, () => win(0, 6, 0.8, 1.5));
      });
    });
  return { home, shop, flats, factory, church, face, bar, win, door, walls, gable, on, row, plane, chimney, aerial, plate, paint, wallOf, roofOf, snow, flag, burn, pick, patch, stripes };
}
