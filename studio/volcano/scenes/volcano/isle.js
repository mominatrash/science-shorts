/** The whole island as one sees it from high up: its shore, rows of houses with their lights, streets, the two moles of the harbour. */
import * as THREE from 'three';
import { Builder, M, lin, n2, rnd, rope, ss } from '../../engine/kit.js';
import { terrain } from '../../parts/winter.js';
import { ORANGE } from './mark.js';
import { LEVEL, QUAY } from './places.js';
import { deliver, paintOver, rises, tarred } from './town.js';

const PI = Math.PI;
/** 1 well inside the island, 0 at the shore, less than 0 in the sea */
const inland = (x, z) => {
  const a = Math.atan2(z + 175, x - 35),
    r = Math.hypot((x - 35) / 235, (z + 175) / 200),
    coast = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7 + 2) + 0.05 * n2(x * 0.03, z * 0.03);
  return Math.min((coast - r) * 6, (QUAY - 1.2 - 60 * ss(50, 190, Math.abs(x)) - z) / 9 + (Math.abs(x) < 47 ? 3 : 0));
};
/** where the finer ground of the street lies; there this one keeps below it */
const near = (x, z) => ss(90, 87, Math.abs(x)) * ss(-87, -83, z) * (Math.abs(x) < 46 ? 1 : ss(6, 3, z));
const land = (x, z) => {
  const i = inland(x, z);
  const h = i > 0 ? -0.9 + 0.9 * ss(0, 0.6, i) + rises(x, Math.max(z, -76)) + (1.6 * ss(0.5, 3, i) + 0.9 * n2(x * 0.05, z * 0.05)) * ss(88, 120, Math.max(Math.abs(x), -z)) : -1.6 + Math.max(-4, i * 5);
  return h * (1 - near(x, z)) + (Math.min(h, rises(x, z)) - 3) * near(x, z);
};
const STREETS = [-14.2, -39.5], // across, besides the one that comes down
  LANES = [-62, -36, 36, 62];

/** how many cars drive (acting: car0, car1, …) and the lines of the moles */
export const CARS = 7;
const WEST = [[-50, 10], [-58, 32], [-53, 50], [-34, 66]],
  EAST = [[50, 10], [62, 36], [55, 56], [26, 72]];
/** gone(x, z): where the lava lies, or what else has no houses */
export function isle(s, add, m, taken, gone) {
  const q = rnd(23),
    g = terrain([-260, 330], [-430, 13], 2.4, land);
  paintOver(g, (x, z, y) => {
    const snow = ss(0.05, 0.5, n2(x * 0.06 + 7, z * 0.055) + 0.5 * n2(x * 0.21, z * 0.2)) * ss(0.5, 2, y),
      rock = ss(1.6, 0.2, y),
      k = 0.75 + 0.35 * n2(x * 0.4, z * 0.4);
    return [0, 1, 2].map((i) => k * ((1 - snow) * ([0.1, 0.1, 0.055][i] * (1 - rock) + [0.045, 0.042, 0.045][i] * rock) + snow * [0.5, 0.55, 0.64][i]));
  });
  add(g, m.field);
  // streets
  for (const z of STREETS)
    for (const e of [-1, 1]) add(tarred(terrain(e < 0 ? [-88, -3.7] : [3.7, 88], [z - 1.9, z + 1.9], 0.5, (x, zz) => rises(x, zz) + 0.12)), m.asphalt);
  for (const x of LANES) add(tarred(terrain([x - 1.7, x + 1.7], [-62, 5], 0.5, (xx, z) => rises(xx, z) + 0.14)), m.asphalt);
  // houses
  const B = new Builder(),
    paint = (c, r) => M({ color: new THREE.Color(c), roughness: r }),
    walls = ['#ece7da', '#d9a441', '#4f86a6', '#c9614c', '#dfe3e2', '#7f9f86', '#e4dccb', '#6f9ab0'].map((c) => paint(c, 0.85)),
    roofs = ['#b03326', '#3d6b52', '#2d5f8f', '#7a2f2a', '#33475c', '#6b6660', '#b03326'].map((c) => paint(c, 0.45)),
    glow = M({ color: lin(1, 0.75, 0.42), emissive: lin(1, 0.62, 0.26), emissiveIntensity: 2.2, roughness: 0.5 }),
    pane = paint('#141b28', 0.2),
    bulb = M({ color: lin(1, 0.8, 0.5), emissive: lin(1, 0.72, 0.38), emissiveIntensity: 14 }),
    prism = (w, d, h) => {
      const f = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
      return new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
    };
  const home = (x, y, z, ry, w, d, h) => {
    const W = walls[Math.floor(q() * walls.length)],
      R = roofs[Math.floor(q() * roofs.length)],
      rise = w * (0.3 + 0.08 * q()),
      a = Math.atan2(rise, w / 2),
      L = Math.hypot(rise, w / 2) + 0.35;
    B.at([x, y, z], [0, ry, 0], 1, () => {
      B.box(w, h + 2, d, W, 0, h / 2 - 1, 0, 0);
      B.put(prism(w, d, rise), W, [0, h, 0]);
      for (const e of [-1, 1]) {
        B.box(L, 0.12, d + 0.7, R, (e * (w / 2 + 0.15)) / 2, h + rise / 2 + 0.02, 0, 0, [0, 0, -e * a]);
        for (const k of [-0.3, 0.05, 0.32]) B.box(0.05, 1.1, 0.95, q() < 0.36 ? glow : pane, e * (w / 2 + 0.01), 1.75, k * d, 0);
        for (const k of [-0.25, 0.25]) B.box(0.95, 1.1, 0.05, q() < 0.3 ? glow : pane, k * w, 1.75, e * (d / 2 + 0.01), 0);
      }
      B.box(0.6, 1.2, 0.6, m.plinth, 0.4, h + rise + 0.25, -d * 0.18, 0);
    });
  };
  const rock = [0, 1, 2, 3].map((k) => {
      const r = new THREE.IcosahedronGeometry(1, 1),
        p = r.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = 1 + 0.35 * n2(p.getX(i) * 1.7 + k * 9, p.getY(i) * 1.7 + p.getZ(i) * 1.3);
        p.setXYZ(i, p.getX(i) * v, p.getY(i) * v * 0.8, p.getZ(i) * v);
      }
      r.computeVertexNormals();
      return r;
    }),
    stone = [paint('#4c4a4c', 0.95), paint('#5f5b58', 0.95), paint('#3a393d', 0.95)],
    rockOf = (i) => rock[i % 4],
    stoneOf = (i) => stone[i % 3],
    ORANGE_ = paint(ORANGE, 0.45);
  // ---------- what makes a place lived in ----------
  const P = {
      white: paint('#ece8dd', 0.7), red: paint('#b03326', 0.45), green: paint('#3f7a52', 0.6), blue: paint('#2d5f8f', 0.4), yellow: paint('#e6b23c', 0.45), black: paint('#1c1c20', 0.6), rust: paint('#7d4a2c', 0.9), hay: paint('#8f7b45', 0.95),
      board: paint('#8a6a48', 0.9), net: paint('#3f7f6d', 0.95), steel: m.steel, snow: paint('#c4cede', 0.75), bush: paint('#3b4327', 0.95), head: M({ color: lin(1, 0.95, 0.8), emissive: lin(1, 0.88, 0.62), emissiveIntensity: 16 }), tail: M({ color: lin(1, 0.05, 0.02), emissive: lin(1, 0.04, 0.02), emissiveIntensity: 6 }) },
    pick = (...a) => a[Math.floor(q() * a.length)],
    beam = new THREE.CanvasTexture(
      (() => {
        const c = document.createElement('canvas'),
          x = c.getContext('2d');
        c.width = c.height = 128;
        x.fillStyle = '#000';
        x.fillRect(0, 0, 128, 128);
        const h = x.createRadialGradient(64, 64, 0, 64, 64, 63);
        for (const [a, k] of [[0, 1], [0.25, 0.6], [0.55, 0.2], [1, 0]]) h.addColorStop(a, `rgb(${255 * k},${176 * k},${84 * k})`);
        x.fillStyle = h;
        x.fillRect(0, 0, 128, 128);
        return c;
      })(),
    ),
    pool = M({ color: lin(0.05, 0.048, 0.046), roughness: 0.95, emissive: lin(1, 1, 1), emissiveMap: beam, emissiveIntensity: 0.34 });
  beam.colorSpace = THREE.SRGBColorSpace;
  /** the ring of light a lamp throws on the tar */
  const shine = (x, z, w = 5.2, d = 3.6, up = 0.15) => {
    const g = new THREE.PlaneGeometry(w, d, 8, 6).rotateX(-PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, rises(x + p.getX(i), z + p.getZ(i)) + up);
    g.computeVertexNormals();
    B.put(g, pool, [x, 0, z]);
  };
  const car = (b, c) => {
    b.box(1.6, 0.5, 3.9, c, 0, 0.62, 0, 0.16);
    b.box(1.36, 0.52, 2.0, c, 0, 1.08, -0.15, 0.2);
    b.box(1.4, 0.32, 1.7, pane, 0, 1.12, -0.15, 0.08);
    b.box(1.2, 0.3, 2.04, pane, 0, 1.12, -0.15, 0.08);
    b.box(1.62, 0.09, 0.1, P.steel, 0, 0.5, 1.95, 0.03);
    for (const e of [-1, 1]) {
      for (const z of [-1.2, 1.25]) b.cyl(0.31, 0.2, P.black, e * 0.72, 0.31, z, [0, 0, PI / 2], 14);
      b.ball(0.12, P.head, e * 0.55, 0.68, 1.93);
      b.ball(0.08, P.tail, e * 0.6, 0.68, -1.95);
    }
  };
  const colours = [P.red, P.blue, P.yellow, P.white, P.green, paint('#5f8fa6', 0.4), paint('#8c3f2f', 0.4)];
  /** a garden behind its fence: a shed, a washing line, bushes, snow that stays, whatever leans on the wall */
  const garden = (x, z, w, d, ry) => {
    const y = (a, b) => rises(a, b),
      [hw, hd] = [w / 2 + 2, d / 2 + 1.9],
      c = pick(P.white, P.board, P.white, P.green);
    const run = (ax, az, bx, bz) => {
      const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.42);
      for (let i = 0; i <= n; i++) {
        const [a, b] = [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n];
        B.box(0.12, 0.85, 0.05, c, a, y(a, b) + 0.42, b, 0, [0, Math.atan2(bx - ax, bz - az) + PI / 2, 0]);
      }
    };
    if (q() < 0.72) {
      run(x - hw, z + hd, x + hw, z + hd);
      run(x - hw, z - hd, x - hw, z + hd);
      run(x + hw, z - hd, x + hw, z + hd);
    }
    const corner = [pick(-1, 1) * (hw - 1), -(hd - 0.6)];
    if (q() < 0.6) {
      const [a, b] = [x + corner[0], z + corner[1]];
      B.box(1.7, 2, 1.5, pick(P.board, P.rust, ...walls), a, y(a, b) + 0.9, b, 0);
      B.box(2.0, 0.09, 1.9, pick(...roofs), a, y(a, b) + 1.98, b, 0, [0.16, 0, 0]);
    }
    for (let i = 0; i < 4; i++) {
      const [a, b, r] = [x + (q() - 0.5) * 2 * hw, z + hd - 0.7 - 0.5 * q(), 0.3 + 0.35 * q()];
      B.put(new THREE.IcosahedronGeometry(r, 1), q() < 0.6 ? P.bush : P.snow, [a, y(a, b) + r * 0.35, b], [q() * 3, q() * 3, 0]);
    }
    if (q() < 0.4) {
      const [a, b] = [x - corner[0], z + hd - 1.3];
      for (const e of [-1.5, 1.5]) B.cyl(0.05, 1.8, P.board, a + e, y(a, b) + 0.9, b, [0, 0, 0], 6);
      B.box(3, 0.02, 0.02, P.black, a, y(a, b) + 1.75, b, 0);
      for (let i = 0; i < 5; i++) B.box(0.42, 0.5 + 0.3 * q(), 0.03, pick(...colours), a - 1.2 + i * 0.6, y(a, b) + 1.4, b, 0);
    }
    if (q() < 0.35) {
      const [a, b] = [x + hw + 0.9, z + 1.5 * (q() - 0.5)];
      B.at([a, y(a, b) + 0.02, b], [0, (q() < 0.5 ? 0 : PI) + 0.1 * q(), 0], 1, () => (B.box(1.6, 0.5, 3.9, pick(...colours), 0, 0.62, 0, 0.16), B.box(1.36, 0.5, 2, pane, 0, 1.08, -0.15, 0.2), B.box(1.2, 0.06, 1.7, P.snow, 0, 1.35, -0.15, 0.03), [-1, 1].forEach((e) => [-1.2, 1.25].forEach((k) => B.cyl(0.31, 0.2, P.black, e * 0.72, 0.31, k, [0, 0, PI / 2], 12)))));
    }
  };
  /** a heap of anything along the quay */
  const crates = (x, z, n) => {
    for (let i = 0; i < n; i++) B.box(0.75, 0.25, 0.46, pick(P.board, P.board, P.yellow, P.blue), x + (i % 3) * 0.8 + 0.05 * q(), 0.13 + 0.26 * Math.floor(i / 3), z + 0.06 * q(), 0, [0, 0.1 * (q() - 0.5), 0]);
  };
  const put = [];
  for (let z = -6.5; z > -64; z -= 11)
    for (let x = -168; x <= 168; x += 11.5) {
      const [X, Z] = [x + 2.4 * (q() - 0.5), z + 2.4 * (q() - 0.5)];
      if (Math.abs(X) < 14.5 || inland(X, Z) < 0.7 || q() < 0.1) continue;
      if (taken.some(([a, b]) => Math.hypot(a - X, b - Z) < 10.5) || LANES.some((l) => Math.abs(l - X) < 6.4) || (Math.abs(X) < 90 && STREETS.some((l) => Math.abs(l - Z) < 6.9))) continue;
      put.push([X, Z]);
    }
  // the church, the school, the tanks and the pitch take the place of some houses
  const TAKEN = [[-49, -26.5, 9], [49, -27, 12], [75, -7, 11], [-75, -27, 13]],
    free = put.filter(([x, z]) => !gone?.(x, z) && !TAKEN.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 3));
  for (const [x, z] of free) {
    const far = Math.abs(x) >= 88,
      [w, d, turn] = [6.4 + 1.2 * q(), 7.6 + 1.6 * q(), q() < 0.6];
    home(x, far ? land(x, z) : rises(x, z), z, turn ? 0 : PI / 2, w, d, 3 + 0.8 * q());
    if (!far) garden(x, z, turn ? w : d, turn ? d : w);
  }
  {
    // the church: white, a red roof, a tower with a spire and a clock
    const [x, z] = TAKEN[0],
      y = rises(x, z);
    B.at([x, y, z], [0, 0, 0], 1, () => {
      B.box(7, 7, 13, P.white, 0, 2.5, -1, 0);
      B.put(prism(7, 13, 4), P.white, [0, 6, -1]);
      for (const e of [-1, 1]) {
        B.box(5.7, 0.14, 13.6, P.red, e * 1.85, 8.05, -1, 0, [0, 0, -e * Math.atan2(4, 3.5)]);
        for (const k of [-5, -2, 1, 4]) B.box(0.06, 2.6, 0.9, glow, e * 3.52, 3.2, k - 1, 0);
      }
      B.box(3.4, 14, 3.4, P.white, 0, 5.5, 7, 0);
      B.box(3.7, 0.25, 3.7, m.trim, 0, 12.5, 7, 0);
      B.put(new THREE.ConeGeometry(2.55, 6.5, 4).rotateY(PI / 4), P.red, [0, 15.8, 7]);
      B.box(0.12, 1.5, 0.12, P.yellow, 0, 19.6, 7, 0);
      B.box(0.8, 0.12, 0.12, P.yellow, 0, 19.8, 7, 0);
      B.cyl(0.85, 0.1, glow, 0, 10.4, 8.72, [PI / 2, 0, 0], 28);
      B.box(1.4, 2.6, 0.1, P.blue, 0, 1.3, 8.72, 0);
    });
    for (let i = 0; i < 16; i++) B.box(0.35, 0.7, 0.12, m.plinth, x - 5.5 - (i % 4) * 1.1, rises(x - 6, z) + 0.35, z - 5 + Math.floor(i / 4) * 2, 0);
  }
  {
    // the school: two floors, a row of windows
    const [x, z] = TAKEN[1],
      y = rises(x, z);
    B.box(20, 8.6, 8.5, walls[1], x, y + 3.3, z, 0);
    B.box(20.6, 0.3, 9.1, P.white, x, y + 7.7, z, 0);
    for (let i = 0; i < 9; i++) for (const f of [1.9, 5.2]) for (const e of [-1, 1]) B.box(1.4, 1.7, 0.06, q() < 0.4 ? glow : pane, x - 8.6 + i * 2.15, y + f, z + e * 4.27, 0);
    for (const k of [-6, 2, 7]) B.box(1.4, 1, 1.4, m.plinth, x + k, y + 8.2, z - 1, 0);
  }
  for (const [dx, dz, r, h] of gone ? [] : [[-4, -2, 3.6, 6], [4, -1.5, 3.6, 6], [0, 4.2, 2.8, 4.6]]) {
    // oil tanks
    const [x, z] = [TAKEN[2][0] + dx, TAKEN[2][1] + dz];
    B.cyl(r, h, P.white, x, h / 2 - 0.2, z, [0, 0, 0], 36);
    B.cyl(r + 0.08, 0.5, ORANGE_, x, h - 0.8, z, [0, 0, 0], 36);
    B.put(new THREE.ConeGeometry(r + 0.05, 0.7, 36), P.white, [x, h + 0.14, z]);
    for (let i = 0; i < 14; i++) B.box(0.5, 0.05, 0.3, P.steel, x + (r + 0.2) * Math.cos(i * 0.16), i * (h / 14), z + (r + 0.2) * Math.sin(i * 0.16), 0, [0, -i * 0.16, 0]);
  }
  {
    // the football pitch: lines, two goals
    const [x, z] = TAKEN[3],
      f = paint('#3c5a2e', 0.95),
      on = (g, mt, a, up) => {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, rises(a[0] + p.getX(i), a[1] + p.getZ(i)) + up);
        g.computeVertexNormals();
        B.put(g, mt, [a[0], 0, a[1]]);
      },
      flat = (w, d) => new THREE.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)).rotateX(-PI / 2);
    on(flat(22, 15), f, [x, z], 0.16);
    for (const e of [-1, 1]) {
      on(flat(21, 0.16), P.white, [x, z + e * 7], 0.2);
      on(flat(0.16, 14), P.white, [x + e * 10.5, z], 0.2);
      for (const k of [-1.8, 1.8]) B.cyl(0.07, 2.2, P.white, x + e * 10.5, rises(x, z) + 1.1, z + k, [0, 0, 0], 8);
      B.box(0.12, 0.12, 3.7, P.white, x + e * 10.5, rises(x, z) + 2.2, z, 0);
    }
    on(flat(0.16, 14), P.white, [x, z], 0.2);
    on(new THREE.RingGeometry(2.4, 2.56, 40).rotateX(-PI / 2), P.white, [x, z], 0.2);
  }
  // outside the town: walls of stones along the fields, stacks of hay, a few sheds
  for (let k = 0; k < 26; k++) {
    const [a, b, w] = [-170 + 340 * q(), -95 - 200 * q(), q() * PI],
      n = 14 + Math.floor(24 * q());
    for (let i = 0; i < n; i++) {
      const [x, z] = [a + Math.cos(w) * i * 1.5, b + Math.sin(w) * i * 1.5];
      if (inland(x, z) > 0.4) B.put(rockOf(k + i).clone().scale(0.7, 0.55, 0.7), stoneOf(i), [x, land(x, z) + 0.2, z], [q() * 6, q() * 6, 0]);
    }
    if (inland(a, b) > 0.8 && k % 2) home(a, land(a, b), b, w, 6, 8, 3);
    else if (inland(a, b) > 0.8) for (let i = 0; i < 5; i++) B.put(new THREE.SphereGeometry(1.1, 10, 6), P.hay, [a + (i % 3) * 3, land(a, b) + 0.4, b + Math.floor(i / 3) * 3]);
  }
  // halls along the quay
  for (const x of [-41, -29, 24, 38]) home(x, 0, 6.4, PI / 2, 8, 10.5, 4.6);
  // lamps in the other streets: from up there one sees their dots and the light they throw on the ground
  const spot = (x, z) => {
    const y = rises(x, z);
    B.cyl(0.07, 5.5, m.plinth, x, y + 2.75, z, [0, 0, 0], 6);
    B.ball(0.2, bulb, x, y + 5.5, z);
    if (z < 5) shine(x, z - (STREETS.some((l) => Math.abs(l + 2.3 - z) < 0.1) ? 1.9 : 0));
  };
  for (const z of STREETS) for (let x = -84; x <= 84; x += 14) if (Math.abs(x) > 9) spot(x, z + 2.3);
  for (const x of LANES) for (const z of [-5, -26, -52]) spot(x + 2.1, z);
  for (let x = -43; x <= 44; x += 12.4) if (Math.abs(x) > 14) spot(x, 12.7);
  // the two moles: heaps of rock, a light on each head
  const mole = (way, colour) => {
    const c = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z))),
      n = Math.round(c.getLength() / 0.8);
    for (let i = 0; i <= n; i++) {
      const p = c.getPointAt(i / n);
      for (let j = 0; j < 4; j++) {
        const e = (q() - 0.5) * 8,
          r = 1 + 0.9 * q();
        B.put(rock[Math.floor(q() * 4)].clone().scale(r, r, r), stone[Math.floor(q() * 3)], [p.x + e, -0.4 - 0.3 * Math.abs(e), p.z + (q() - 0.5) * 3], [q() * 6, q() * 6, 0]);
      }
    }
    const [x, z] = way[way.length - 1];
    B.cyl(1.0, 6.5, m.trim, x, 3.4, z, [0, 0, 0], 20, 0.75);
    B.cyl(0.92, 1.3, paint(colour, 0.5), x, 3.6, z, [0, 0, 0], 20);
    B.cyl(1.1, 0.2, m.dark, x, 6.7, z, [0, 0, 0], 20);
    B.ball(0.6, M({ color: new THREE.Color(colour), emissive: new THREE.Color(colour), emissiveIntensity: 9 }), x, 7.3, z);
  };
  mole(WEST, '#d8322a');
  mole(EAST, '#2aa85a');
  // ---------- the port ----------
  const wood = P.board,
    pier = (x, z1, w = 2) => {
      for (let z = QUAY; z < z1; z += 0.34) B.box(w, 0.09, 0.3, wood, x, -0.08, z, 0, [0, 0.02 * (q() - 0.5), 0]);
      for (let z = QUAY + 2; z <= z1; z += 3.4) for (const e of [-1, 1]) B.cyl(0.16, 3.4, P.rust, x + e * (w / 2), -1.2, z, [0, 0, 0], 8);
    };
  for (const x of [-22, -30.2, 22.6, 31.4]) pier(x, 25 + 3 * q());
  // rowing boats at the piers, buoys in rows
  const dinghy = (x, z, ry, c) =>
    B.at([x, LEVEL + 0.12, z], [0, ry, 0], 1, () => {
      const g = new THREE.SphereGeometry(1, 14, 6, 0, 2 * PI, PI / 2, PI / 2).scale(0.75, 0.5, 1.9);
      B.put(g, c, [0, 0.3, 0]);
      B.put(new THREE.TorusGeometry(1, 0.06, 6, 24).rotateX(PI / 2).scale(0.75, 1, 1.9), P.white, [0, 0.3, 0]);
      B.box(1.2, 0.05, 2.9, wood, 0, 0.12, 0, 0);
      for (const k of [-0.6, 0.5]) B.box(1.35, 0.06, 0.3, wood, 0, 0.3, k, 0);
    });
  for (const [x, z] of [[-23.9, 17.5], [-23.8, 22], [-28.4, 19], [24.4, 18], [24.6, 22.6], [29.5, 20.4], [-43, 18], [-41, 20.5], [43.5, 18.5], [41.2, 21]]) dinghy(x, z, 0.3 * (q() - 0.5), pick(...colours));
  for (const [x, z] of [[-40, 34], [-37, 45], [-44, 53], [40, 36], [43, 48], [37, 58], [-14, 40], [15, 44]]) {
    B.put(new THREE.SphereGeometry(0.55, 14, 10), ORANGE_, [x, LEVEL + 0.25, z]);
    B.cyl(0.05, 1.3, P.black, x, LEVEL + 1.2, z, [0, 0, 0], 6);
  }
  // cranes on rails, heaps of crates, barrels, nets, boats pulled up on land
  for (const x of [-24.5, 27.8]) {
    B.at([x, 0, 11.4], [0, x < 0 ? 0.5 : -0.4, 0], 1, () => {
      for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(0.22, 4, 0.22, P.yellow, a * 1.1, 2, b * 1.1, 0);
      B.box(2.7, 0.3, 2.7, P.yellow, 0, 4, 0, 0);
      B.box(1.7, 1.7, 1.9, P.yellow, 0, 5, 0, 0.1);
      B.box(1.3, 0.8, 0.06, glow, 0, 5.3, 0.97, 0);
      for (const e of [-1, 1]) B.box(0.14, 0.14, 9, P.yellow, e * 0.4, 7.6, 4.6, 0, [-0.62, 0, 0]);
      for (let i = 0; i < 9; i++) B.box(0.8, 0.09, 0.09, P.yellow, 0, 5.2 + i * 0.6, 1.2 + i * 0.86, 0);
      B.cyl(0.03, 7.5, P.black, 0, 6.3, 8.2, [0, 0, 0], 5);
      B.box(0.35, 0.5, 0.35, P.black, 0, 2.5, 8.2, 0.05);
    });
  }
  for (const [x, z, n] of [[-20, 11.6, 14], [-33, 11.8, 11], [-37, 11.2, 17], [18, 11.8, 12], [21, 11.0, 15], [34, 11.7, 13], [42, 11.2, 9]]) crates(x, z, n);
  for (let i = 0; i < 26; i++) B.cyl(0.29, 0.86, pick(P.red, P.blue, P.rust, P.yellow), pick(-1, 1) * (17 + 27 * q()), 0.43, 9.6 + 0.8 * q(), [0, 0, 0], 14);
  for (const x of [-17.5, 38.2]) for (let i = 0; i < 40; i++) B.put(new THREE.TorusGeometry(0.4 + 0.3 * q(), 0.06, 5, 14), pick(P.net, P.net, ORANGE_), [x + 2.6 * (q() - 0.5), 0.1 + 0.4 * q(), 9.8 + 1.4 * (q() - 0.5)], [PI / 2 + 0.5 * (q() - 0.5), 0.5 * (q() - 0.5), 0]);
  // racks where cod dries, by the shore on both sides
  for (const [x0, z0] of [[-84, -1], [-84, 3.6], ...(gone ? [] : [[55, 1.5], [58, -52]])])
    for (let i = 0; i < 6; i++) {
      const x = x0 + i * 2.1,
        y = rises(x, z0);
      for (const e of [-1, 1]) B.box(0.1, 2.9, 0.1, wood, x, y + 1.3, z0 + e * 0.75, 0, [-e * 0.5, 0, 0]);
      if (i < 5) for (const h of [1.2, 1.8, 2.5]) for (const e of [-1, 1]) {
        B.box(2.1, 0.06, 0.06, wood, x + 1.05, y + h, z0 + e * (1.32 - h * 0.52), 0);
        for (let k = 0; k < 7; k++) B.box(0.14, 0.42, 0.05, P.hay, x + 0.15 + k * 0.29, y + h - 0.24, z0 + e * (1.32 - h * 0.52), 0);
      }
    }
  // the plant that makes meal of the fish: a hall with two tall chimneys
  B.box(15, 6, 9, P.white, -52, 2.6, 0.4, 0);
  B.box(15.6, 0.3, 9.6, P.blue, -52, 5.7, 0.4, 0);
  for (let i = 0; i < 6; i++) B.box(1.7, 1.4, 0.08, i % 3 ? glow : pane, -57.6 + i * 2.25, 3.4, 4.93, 0);
  for (const x of [-56, -52.5]) {
    B.cyl(0.8, 15, m.plinth, x, 7, -1.5, [0, 0, 0], 20, 0.6);
    B.cyl(0.72, 1.2, P.red, x, 13.4, -1.5, [0, 0, 0], 20, 0.68);
  }
  // power lines along the streets
  for (const z of STREETS)
    for (const e of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const [a, b] = [e * (9 + i * 16), e * (9 + (i + 1) * 16)],
          zz = z - 2.6;
        B.cyl(0.09, 7, P.rust, a, rises(a, zz) + 3.4, zz, [0, 0, 0], 7);
        B.box(0.09, 0.09, 1.3, P.rust, a, rises(a, zz) + 6.5, zz, 0);
        if (Math.abs(b) < 88) for (const k of [-0.5, 0.5]) B.put(rope(new THREE.Vector3(a, rises(a, zz) + 6.55, zz + k), new THREE.Vector3(b, rises(b, zz) + 6.55, zz + k), 0.5, 0.022, 8), P.black);
      }
  // surf along the moles and the shore, whitecaps outside: the storm is not long gone
  const white = M({ color: lin(0.6, 0.68, 0.78), roughness: 0.9 }),
    fleck = (x, z, r, long, ry) => B.put(new THREE.CircleGeometry(r, 7).rotateX(-PI / 2).scale(1, 1, long), white, [x, LEVEL + 0.05 + 0.03 * q(), z], [0, ry, 0]);
  for (const [way, e] of [[WEST, -1], [EAST, 1]]) {
    const c = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    for (let i = 0; i < 620; i++) {
      const u = q(),
        p = c.getPointAt(u),
        t = c.getTangentAt(u),
        o = e * (q() < 0.75 ? 1 : -1) * (4.6 + 2.6 * q() ** 2);
      fleck(p.x + t.z * o * (e > 0 ? 1 : 1), p.z - t.x * o, 0.1 + 0.3 * q(), 1 + 1.6 * q(), Math.atan2(t.x, t.z) + 0.4 * (q() - 0.5));
    }
  }
  for (let i = 0; i < 1700; i++) {
    const a = q() * 2 * PI,
      k = 0.98 + 0.5 * q() ** 2,
      [x, z] = [35 + 235 * k * Math.cos(a), -175 + 200 * k * Math.sin(a)];
    if (inland(x, z) < -0.03 && inland(x, z) > -0.5 && Math.abs(x) > 48) fleck(x, z, 0.3 + 0.7 * q(), 1.5 + 2 * q(), a + PI / 2);
  }
  for (let i = 0; i < 420; i++) {
    const [x, z] = [-190 + 380 * q(), 88 + 60 * q()],
      n = 3 + Math.floor(6 * q()),
      w = 0.35 + 0.2 * (q() - 0.5);
    if (n2(x * 0.05, z * 0.05) > -0.05) for (let j = 0; j < n; j++) fleck(x + j * 0.6 * Math.cos(w), z + j * 0.6 * Math.sin(w) + 0.3 * (q() - 0.5), 0.1 + 0.22 * q(), 1.2, PI / 2 - w);
  }
  // rocks and small islands far out
  for (const [x, z, r, h] of [[-330, -260, 44, 34], [-398, -340, 26, 44], [-300, -520, 60, 52], [420, -210, 40, 34], [-190, -640, 40, 38], [-60, -760, 70, 60], [120, -820, 44, 40]]) {
    // a crag: steep, broken, higher on one side, grass and snow on its back
    const g = terrain([-r * 1.5, r * 1.5], [-r * 1.3, r * 1.3], r / 26, (a, b) => {
        const k = Math.hypot(a / (1.35 * r), b / (1.05 * r)) + 0.16 * n2(a * 0.055 + x, b * 0.055) + 0.07 * n2(a * 0.17, b * 0.17 + z);
        return -4 + (h + 4) * ss(1, 0.62, k) * (0.62 + 0.3 * n2(a * 0.045 + z, b * 0.045) + (0.22 * a) / r + 0.1 * n2(a * 0.2, b * 0.2));
      });
    paintOver(g, (a, b, y) => {
      const k = 0.8 + 0.5 * n2(a * 0.3, b * 0.3),
        top = ss(h * 0.45, h * 0.62, y),
        snow = top * ss(0.1, 0.45, n2(a * 0.12, b * 0.12));
      return [0, 1, 2].map((i) => k * ([0.05, 0.046, 0.05][i] * (1 - top) + top * ((1 - snow) * [0.085, 0.09, 0.05][i] + snow * [0.5, 0.55, 0.64][i])));
    });
    const e = new THREE.Mesh(g, m.field);
    e.position.set(x, 0, z);
    s.add(e);
  }
  deliver(s, B);
  // cars that hurry to the port with their lamps on
  for (let i = 0; i < CARS; i++) {
    const b = new Builder(),
      g = new THREE.Group();
    car(b, colours[i % colours.length]);
    const l = new THREE.PlaneGeometry(3.4, 8).rotateX(-PI / 2);
    b.put(l, pool, [0, 0.17, 6.4]);
    g.userData.ride = 'car' + i;
    deliver(g, b);
    g.position.set(0, -9, 0);
    s.add(g);
  }
}
/** the foam a boat leaves: two arms that open and the churned water between them; the boat sails along +z */
export function wake(s, name) {
  const q = rnd(5),
    B = new Builder(),
    foam = M({ color: lin(0.5, 0.58, 0.68), roughness: 0.9 });
  for (let i = 0; i < 520; i++) {
    const k = q() ** 1.4,
      z = -5.8 - 34 * k + 10 * (i % 3 > 0 ? 1 - k : 0),
      arm = i % 3 ? (i % 2 ? -1 : 1) * (1.7 + 0.24 * Math.max(0, 5 - z)) : (q() - 0.5) * 2.6,
      r = (0.05 + 0.2 * q() ** 2) * (1 - 0.5 * k);
    B.put(new THREE.CircleGeometry(r, 9).rotateX(-PI / 2).scale(0.55 + 0.5 * q(), 1, 1.3 + 1.4 * q()), foam, [arm + 0.5 * (q() - 0.5), 0.03 + 0.01 * q(), z], [0, i % 3 ? Math.sign(-arm) * 0.24 : 0, 0]);
  }
  const g = new THREE.Group();
  g.userData.ride = name;
  deliver(g, B);
  g.position.set(0, -9, 0);
  s.add(g);
}
