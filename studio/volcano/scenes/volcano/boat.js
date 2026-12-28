/** A fishing boat of the sixties: wooden hull with a bulwark, wheelhouse aft, mast with a boom, winch, nets. Built round its own middle at the water line, the bow along +z. */
import * as THREE from 'three';
import { Builder, M, lin, rnd, rope } from '../../engine/kit.js';
import { CREAM, NAVY, ORANGE, sign } from './mark.js';
import { deliver } from './town.js';

const PI = Math.PI,
  V = THREE.Vector3;
export const LONG = 12.6,
  WIDE = 1.85;
const end = (z) => (2 * z) / LONG; // -1 stern, 1 bow
const half = (e) => WIDE * (e < 0 ? 1 - 0.2 * Math.max(0, -e) ** 3 : (1 - e ** 2.7) ** 0.8);
/** height of the rail and of the deck over the water at z */
export const railAt = (z) => 1.44 + 0.72 * Math.max(0, end(z)) ** 2.2 + 0.2 * Math.max(0, -end(z)) ** 2;
export const deckAt = (z) => 0.92 + 0.5 * Math.max(0, end(z)) ** 2.2;
/** a point of the hull: u from stern to bow, v from the keel to the rail; `out` metres off the planks */
const P = (u, v, out = 0) => {
  const z = (u - 0.5) * LONG,
    e = end(z),
    fine = Math.max(0, e) ** 2,
    keel = -0.95 + 0.35 * fine,
    y = keel + (railAt(z) - keel) * v,
    b = half(Math.min(e, 0.9995)) * (0.12 + 0.88 * v ** (0.42 + 0.55 * fine));
  return [b + out, y, z + 0.85 * fine * (v - 0.55)];
};
/** a strip of the hull's skin between two heights */
/** at which part of the hull's height lies y: the water line is level, the planks are not */
const level = (y) => (u) => {
  const [k, r] = [P(u, 0)[1], P(u, 1)[1]];
  return Math.max(0, (y - k) / (r - k));
};
const skin = (u0, u1, v0, v1, nu, nv, out, side, map) => {
  const V0 = typeof v0 === 'number' ? () => v0 : v0,
    V1 = typeof v1 === 'number' ? () => v1 : v1,
    p = [],
    uv = [],
    ix = [];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const a = i / nu,
        b = j / nv,
        u = u0 + (u1 - u0) * a,
        [x, y, z] = P(u, V0(u) + (V1(u) - V0(u)) * b, out);
      p.push(side * x, y, z);
      uv.push(map ? (side > 0 ? 1 - a : a) : z, map ? b : y);
    }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j,
        c = a + nv + 1;
      side > 0 ? ix.push(a, a + 1, c, a + 1, c + 1, c) : ix.push(a, c, a + 1, a + 1, c, c + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};

/** o: { ride, at, hull, band, house, name (the page's name on the bow) } */
export function boat(s, m, o) {
  const B = new Builder(),
    q = rnd(o.seed ?? 3),
    paint = (c, r = 0.38, more = {}) => M({ color: new THREE.Color(c), roughness: r, ...more }),
    hull = paint(o.hull ?? NAVY),
    low = paint('#7a2a22', 0.6),
    band = paint(o.band ?? ORANGE, 0.4),
    cream = paint(o.house ?? CREAM, 0.45),
    wood = paint('#8a5c33', 0.6),
    plank = paint('#9a805c', 0.8),
    dark = m.dark,
    net = paint('#3f7f6d', 0.95),
    net2 = paint('#c56a2c', 0.95),
    glass = M({ color: lin(1, 0.75, 0.42), roughness: 0.3, emissive: lin(1, 0.62, 0.26), emissiveIntensity: 1.7 }),
    bulb = M({ color: lin(1, 0.9, 0.7), emissive: lin(1, 0.8, 0.5), emissiveIntensity: 9 }),
    red = M({ color: lin(1, 0.05, 0.02), emissive: lin(1, 0.05, 0.02), emissiveIntensity: 4 }),
    green = M({ color: lin(0.02, 0.9, 0.3), emissive: lin(0.02, 0.9, 0.3), emissiveIntensity: 3 });
  for (const e of [-1, 1]) {
    B.put(skin(0, 1, 0, level(0.15), 60, 10, 0, e), low);
    B.put(skin(0, 1, level(0.14), 1, 60, 14, 0.004, e), hull);
    B.put(skin(0, 1, level(0.13), level(0.24), 60, 1, 0.016, e), cream);
    B.put(skin(0, 1, 0.915, 0.96, 60, 2, 0.02, e), band);
    B.put(skin(0, 0.985, 0.74, 1, 60, 3, -0.07, e), cream); // the bulwark from inside
    // planks: thin dark joints
    for (const v of [0.63, 0.7, 0.77, 0.84]) B.put(skin(0.01, 0.99, v, v + 0.004, 60, 1, 0.007, e), dark);
    // cap rail and rubbing strake
    const line = (v, out, r, mt, a = 0, b = 1) => {
      const c = [];
      for (let i = 0; i <= 44; i++) c.push(new V(...((p) => [e * p[0], p[1], p[2]])(P(a + ((b - a) * i) / 44, v, out))));
      B.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 90, r, 8), mt);
    };
    line(1, -0.03, 0.062, wood);
    line(0.72, 0.02, 0.05, wood);
    for (let i = 0; i < 17; i++) {
      const [x, y, z] = P(0.05 + i * 0.052, 1);
      B.box(0.06, y - deckAt(z), 0.08, wood, e * (Math.min(x, P(0.05 + i * 0.052, 0.74)[0]) - 0.12), (y + deckAt(z)) / 2, z, 0.01);
    }
    // old tyres to keep it off the quay
    for (const u of [0.3, 0.46, 0.62]) {
      const [x, y, z] = P(u, 0.78);
      B.put(new THREE.TorusGeometry(0.22, 0.075, 12, 28), dark, [e * (x + 0.07), y - 0.12, z], [0, PI / 2, 0]);
      B.put(rope(new V(e * (x + 0.05), y + 0.08, z), new V(e * (P(u, 1)[0] + 0.03), P(u, 1)[1], z), 0, 0.014, 2), plank);
    }
    if (o.name) B.put(skin(0.69, 0.91, 0.765, 0.9, 26, 4, 0.014, e, true), sign(2.5, 0.36, { ink: CREAM, paper: o.hull ?? NAVY, rim: false }));
  }
  // the transom and the deck
  const flat = (list, mt) => {
    const g = new THREE.BufferGeometry(),
      p = [],
      uv = [],
      ix = [];
    for (const [x, y, z] of list) {
      p.push(-x, y, z, x, y, z);
      uv.push(-x, z, x, z);
    }
    for (let i = 0; i < list.length - 1; i++) ix.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    B.put(g, mt);
  };
  flat(Array.from({ length: 13 }, (_, i) => P(0, i / 12)), hull);
  const wide = (z) => {
    const u = z / LONG + 0.5,
      keel = P(u, 0)[1];
    return P(u, (deckAt(z) - keel) / (railAt(z) - keel))[0] - 0.05;
  };
  flat(Array.from({ length: 40 }, (_, i) => -LONG / 2 + 0.02 + (i / 39) * (LONG - 0.35)).map((z) => [Math.max(0.01, wide(z)), deckAt(z), z]), plank);
  for (let i = -8; i <= 8; i++) for (let z = -5.9; z < 5.4; z += 0.7) if (Math.abs(i * 0.2) < wide(z) - 0.05 && Math.abs(i * 0.2) < wide(z + 0.7) - 0.05) B.box(0.014, 0.012, 0.7, dark, i * 0.2, deckAt(z + 0.35), z + 0.35, 0, [-Math.atan2(deckAt(z + 0.7) - deckAt(z), 0.7), 0, 0]);
  // wheelhouse
  const D = deckAt(0);
  B.at([0, D, -3.1], [0, 0, 0], 1, () => {
    const [w, d, h] = [2.1, 2.5, 2.15];
    B.box(w, h, d, cream, 0, h / 2, 0, 0.05);
    B.box(w + 0.05, 0.5, d + 0.05, band, 0, 0.25, 0, 0.03);
    B.box(w + 0.42, 0.08, d + 0.5, wood, 0, h + 0.03, 0.05, 0.03);
    B.box(w + 0.3, 0.07, d + 0.38, cream, 0, h + 0.1, 0.05, 0.03);
    for (const x of [-0.66, 0, 0.66]) {
      B.box(0.58, 0.66, 0.05, wood, x, 1.6, d / 2 + 0.01, 0.02);
      B.box(0.48, 0.56, 0.05, glass, x, 1.6, d / 2 + 0.02, 0.01);
    }
    for (const e of [-1, 1])
      for (const z of [0.55, -0.3]) {
        B.box(0.05, 0.62, 0.56, wood, (e * w) / 2, 1.6, z, 0.02);
        B.box(0.05, 0.52, 0.46, glass, e * (w / 2 + 0.012), 1.6, z, 0.01);
      }
    // the page's mark under the middle window, a life ring on each side of it
    if (o.name) B.put(new THREE.PlaneGeometry(0.96, 0.4), sign(0.96, 0.4, { show: 'logo' }), [0, 0.92, d / 2 + 0.03]);
    for (const e of [-1, 1]) {
      B.put(new THREE.TorusGeometry(0.21, 0.06, 12, 36), band, [e * 0.79, 0.94, d / 2 + 0.07]);
      for (let i = 0; i < 4; i++) B.box(0.14, 0.13, 0.135, m.trim, e * 0.79 + 0.21 * Math.cos((i * PI) / 2), 0.94 + 0.21 * Math.sin((i * PI) / 2), d / 2 + 0.07, 0.03, [0, 0, (i * PI) / 2]);
    }
    B.cyl(0.2, 1.0, dark, 0.45, h + 0.6, -0.75, [0, 0, 0], 20, 0.18);
    B.cyl(0.205, 0.2, band, 0.45, h + 0.85, -0.75, [0, 0, 0], 20);
    B.cyl(0.045, 2.3, m.trim, -0.2, h + 1.2, 0.2, [0, 0, 0], 10, 0.03);
    B.box(0.9, 0.06, 0.08, m.trim, -0.2, h + 1.75, 0.2, 0.02);
    B.ball(0.075, bulb, -0.2, h + 2.42, 0.2);
    B.cyl(0.11, 0.2, m.steel, 0.35, h + 0.28, d / 2 - 0.05, [PI / 2, 0, 0], 18, 0.14);
    B.ball(0.1, bulb, 0.35, h + 0.28, d / 2 + 0.06, [1, 1, 0.4]);
    B.ball(0.07, red, w / 2 + 0.14, h + 0.02, d / 2 - 0.1);
    B.ball(0.07, green, -w / 2 - 0.14, h + 0.02, d / 2 - 0.1);
  });
  // mast, boom, stays
  const top = new V(0, D + 5.3, 0.65);
  B.cyl(0.085, 5.5, wood, 0, D + 2.7, 0.65, [0, 0, 0], 14, 0.055);
  B.cyl(0.05, 3.5, wood, 0, D + 2.95, -0.75, [-1.12, 0, 0], 12, 0.04);
  B.box(1.0, 0.07, 0.08, wood, 0, D + 4.3, 0.65, 0.02);
  B.cyl(0.13, 0.12, m.steel, 0, D + 3.85, 0.82, [0.5, 0, 0], 18, 0.06);
  B.ball(0.075, bulb, 0, D + 3.78, 0.87);
  for (const e of [-1, 1])
    for (const z of [-0.6, 0.65, 1.7]) {
      const [x, y] = P(z / LONG + 0.5, 1);
      B.put(rope(new V(e * (x - 0.05), y, z), top, 0, 0.011, 1), dark);
    }
  B.put(rope(new V(0, railAt(6.0), 6.35), top, 0, 0.012, 1), dark);
  B.put(rope(top, new V(-0.2, D + 4.3, -2.9), 0.1, 0.01, 8), dark);
  B.put(rope(top, new V(0, D + 3.72, -2.3), 0.05, 0.01, 4), dark);
  // hatch, winch, anchor bitt at the bow
  B.box(1.35, 0.3, 1.15, cream, 0, D + 0.15, -0.55, 0.03);
  B.box(1.45, 0.07, 1.25, wood, 0, D + 0.32, -0.55, 0.02);
  B.at([0, deckAt(5), 5.0], [0, 0, 0], 1, () => {
    B.cyl(0.09, 0.52, wood, 0, 0.26, 0, [0, 0, 0], 14);
    B.cyl(0.045, 0.5, m.steel, 0, 0.36, 0, [0, 0, PI / 2], 10);
    for (let i = 0; i < 4; i++) B.put(new THREE.TorusGeometry(0.13 + 0.006 * i, 0.024, 8, 26), plank, [0, 0.07 + i * 0.045, 0], [PI / 2, 0.05 * i, 0]);
  });
  // a heap of nets with its floats, along the side away from the quay
  for (let i = 0; i < 26; i++) {
    const z = -1.0 + 1.7 * q(),
      x = 1.12 + 0.3 * q(),
      y = D + 0.08 + 0.34 * q() * (1 - Math.abs(z + 0.15) / 1.3);
    B.put(new THREE.TorusGeometry(0.16 + 0.12 * q(), 0.035, 7, 20), i % 4 ? net : net2, [x, y, z], [PI / 2 + 0.7 * (q() - 0.5), 0.7 * (q() - 0.5), 0]);
  }
  for (let i = 0; i < 7; i++) B.ball(0.085, band, 1.0 + 0.4 * q(), D + 0.32 + 0.12 * q(), -0.9 + 1.5 * q());
  const g = new THREE.Group();
  g.userData.ride = o.ride;
  deliver(g, B);
  const [x, y, z, rx, ry, rz] = o.at;
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  s.add(g);
  return g;
}
