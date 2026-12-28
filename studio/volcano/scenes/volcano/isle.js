/** The whole island as one sees it from high up: its shore, rows of houses with their lights, streets, the two moles of the harbour. */
import * as THREE from 'three';
import { Builder, M, lin, n2, rnd, ss } from '../../engine/kit.js';
import { terrain } from '../../parts/winter.js';
import { QUAY } from './places.js';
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

export function isle(s, add, m, taken) {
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
  const put = [];
  for (let z = -6.5; z > -64; z -= 11)
    for (let x = -168; x <= 168; x += 11.5) {
      const [X, Z] = [x + 2.4 * (q() - 0.5), z + 2.4 * (q() - 0.5)];
      if (Math.abs(X) < 14.5 || inland(X, Z) < 0.7 || q() < 0.1) continue;
      if (taken.some(([a, b]) => Math.hypot(a - X, b - Z) < 10.5) || LANES.some((l) => Math.abs(l - X) < 6.4) || (Math.abs(X) < 90 && STREETS.some((l) => Math.abs(l - Z) < 6.9))) continue;
      put.push([X, Z]);
    }
  for (const [x, z] of put) home(x, Math.abs(x) < 88 ? rises(x, z) : land(x, z), z, q() < 0.6 ? 0 : PI / 2, 6.4 + 1.2 * q(), 7.6 + 1.6 * q(), 3 + 0.8 * q());
  // halls along the quay
  for (const x of [-41, -29, 24, 38]) home(x, 0, 6.4, PI / 2, 8, 10.5, 4.6);
  // lamps in the other streets: from up there one sees their dots and the light they throw on the ground
  const spot = (x, z) => {
    const y = rises(x, z);
    B.cyl(0.07, 5.5, m.plinth, x, y + 2.75, z, [0, 0, 0], 6);
    B.ball(0.2, bulb, x, y + 5.5, z);
  };
  for (const z of STREETS) for (let x = -84; x <= 84; x += 14) if (Math.abs(x) > 9) spot(x, z + 2.3);
  for (const x of LANES) for (const z of [-5, -26, -52]) spot(x + 2.1, z);
  for (let x = -43; x <= 44; x += 12.4) if (Math.abs(x) > 14) spot(x, 12.7);
  // the two moles: heaps of rock, a light on each head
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
    stone = [paint('#4c4a4c', 0.95), paint('#5f5b58', 0.95), paint('#3a393d', 0.95)];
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
  mole([[-50, 10], [-58, 32], [-53, 50], [-34, 66]], '#d8322a');
  mole([[50, 10], [62, 36], [55, 56], [26, 72]], '#2aa85a');
  deliver(s, B);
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
