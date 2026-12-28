/** The lava and what men brought against it: the flow, the yard before it, the ship with its pump, the bulldozer, the pipes. */
import * as THREE from 'three';
import { Builder, M, lin, n2, rnd, rope, ss } from '../../engine/kit.js';
import { blocks, crust, flow, heap } from '../../parts/lava.js';
import { terrain } from '../../parts/winter.js';
import { boat } from './boat.js';
import { FLOWS, free, inside, top } from './flows.js';
import { CREAM, NAVY, ORANGE, sign } from './mark.js';
import { LEVEL } from './places.js';
import { deliver, house, paintOver } from './town.js';

const PI = Math.PI,
  V = THREE.Vector3,
  paint = (c, r = 0.5, more = {}) => M({ color: new THREE.Color(c), roughness: r, ...more });
/** o.lava: which flow; o.rolls: so many blocks that roll by themselves (rides roll0, roll1, …); o.creeps: the flow itself is a ride, 'lava' */
export function lava(s, add, m, o) {
  const name = o.lava,
    f = FLOWS[name],
    mat = crust(m.rough),
    q = rnd(31);
  let into = add;
  if (o.creeps) {
    const g = new THREE.Group();
    g.userData.ride = 'lava';
    s.add(g);
    into = (geo, mt) => (g.add(new THREE.Mesh(geo, mt)), g);
  }
  flow(into, mat, { top: (x, z) => top(name, x, z), inside: (x, z) => inside(name, x, z), free: (x, z) => free(name, x, z), near: f.near, box: o.wide ? [66, 215, -110, 96] : [66, 150, -60, 44], fine: 2 });
  // blocks that came down first and lie before it
  const kinds = blocks(3, 6, 12),
    lie = [];
  for (let i = 0; i < 46; i++) {
    const z = -9 + 17 * q(),
      x = 71 - 0.4 - 3.4 * q() ** 2.2;
    if (Math.abs(z - 1.1) < 3 && f.lane) continue;
    if (inside(name, x, z) > 0.4) continue;
    const r = 0.08 + 0.42 * q() ** 2.5;
    lie.push([i, [x, 0.03 + r * 0.42, z], [q() * 6, q() * 6, q() * 6], r, q(), 0.35 * (r > 0.25 ? 1 : 0)]);
  }
  into(heap(kinds, lie), mat);
  for (let i = 0; i < (o.rolls ?? 0); i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(heap(kinds, [[i, [0, 0, 0], [0, 0, 0], 1, 0.3 + 0.4 * q(), 1.1, 0.5]]), mat));
    g.scale.setScalar(1);
    g.userData.ride = 'roll' + i;
    g.position.set(0, -20, 0);
    s.add(g);
  }
  // the yard before it: black ash with wheel tracks, thin snow at its rim
  const yard = (x, z) => 0.03 + 0.03 * n2(x * 0.9, z * 0.9) + 0.012 * n2(x * 4, z * 4) - 0.035 * (ss(0.3, 0.12, Math.abs(Math.abs(z - 1.1) - 0.95)) + 0) - 0.5 * ss(6.6, 8.4, z);
  add(
    paintOver(terrain([49, 78], [-3.2, 8.4], 0.09, yard), (x, z) => {
      const snow = ss(0.28, 0.52, n2(x * 0.32 + 11, z * 0.4) + 0.4 * n2(x * 1.7, z * 1.7) - 0.6 * ss(3, 0.8, Math.abs(z - 1.1)) - 0.8 * ss(63, 68, x)),
        k = 0.8 + 0.35 * n2(x * 2.6, z * 2.6);
      return [0, 1, 2].map((i) => k * ((1 - snow) * [0.062, 0.056, 0.055][i] + snow * [0.55, 0.58, 0.63][i]));
    }),
    m.field,
  );
  const B = new Builder(),
    stone = paint('#4a474a', 0.95, { normalMap: m.rough });
  for (let i = 0; i < 90; i++) B.put(blocks_[i % 4], stone, [49 + i * 0.33, -0.35 + 0.15 * q(), 8.3 + 0.7 * q()], [q() * 6, q() * 6, q() * 6], 0.35 + 0.3 * q());
  extras(s, B, m, o, q);
  deliver(s, B);
}
const blocks_ = blocks(1, 4, 3);
const yellow = '#f0ac22';

function extras(s, B, m, o, q) {
  const wood = paint('#a98456', 0.9),
    board = paint('#8a6a48', 0.9),
    fish = paint('#a89a72', 0.8),
    red = paint('#b8342a', 0.4),
    black = paint('#1d1c20', 0.7);
  /** cod drying on a rack, along x */
  const rack = (b, n, x0, z0) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 2.1;
      for (const e of [-1, 1]) b.box(0.1, 3.1, 0.1, wood, x, 1.4, z0 + e * 0.75, 0.015, [-e * 0.5, 0, 0]);
      if (i === n - 1) break;
      for (const h of [1.25, 1.9, 2.6])
        for (const e of [-1, 1]) {
          const z = z0 + e * (1.32 - h * 0.52);
          b.cyl(0.035, 2.2, wood, x + 1.05, h, z, [0, 0, PI / 2], 8);
          for (let k = 0; k < 7; k++) {
            const X = x + 0.17 + k * 0.29,
              a = 0.15 * (q() - 0.5);
            b.put(new THREE.SphereGeometry(1, 12, 8).scale(0.085, 0.24, 0.045), fish, [X, h - 0.27, z], [0, 0, a]);
            b.put(new THREE.ConeGeometry(0.09, 0.13, 4).scale(1, 1, 0.3), fish, [X, h - 0.52, z], [0, 0, a]);
          }
        }
    }
  };
  if (o.racks) rack(B, 6, 53.2, -1.6);
  if (o.shack) {
    // a fish shed that stands in its way
    const b = new Builder(),
      g = new THREE.Group();
    house(b, m, { at: [0, 0, 0], ry: 0, w: 4.2, d: 4.4, h: 2.5, rise: 1.7, foot: 0.15, wall: '#c9614c', roof: '#33475c', ribbed: true, front: [[-0.9, 0.15, 1.0, 1.95, 'door', '#efe9dc'], [0.95, 1.1, 0.95, 1.0, 'off']], left: [[0, 1.1, 1.0, 1.0, 'off']] });
    g.userData.ride = 'shack';
    deliver(g, b);
    g.position.set(67.4, 0, -3.6);
    s.add(g);
  }
  if (o.crates)
    for (const [i, [x, y, z]] of [[65.2, 0.03, 1.9], [65.3, 0.29, 1.95], [66.2, 0.03, 2.1], [65.7, 0.55, 2.0], [66.1, 0.03, 3.0]].entries()) {
      const b = new Builder(),
        g = new THREE.Group();
      for (const e of [-1, 1]) for (const h of [0.07, 0.19]) (b.box(0.78, 0.09, 0.02, wood, 0, h, e * 0.24, 0.004), b.box(0.02, 0.09, 0.46, wood, e * 0.38, h, 0, 0.004));
      b.box(0.76, 0.018, 0.46, wood, 0, 0.015, 0, 0);
      for (let k = 0; k < 9; k++) b.put(new THREE.SphereGeometry(1, 12, 8).scale(0.19, 0.05, 0.075), paint('#9fb4c4', 0.25, { clearcoat: 1 }), [0.36 * (q() - 0.5), 0.12 + 0.012 * k, 0.24 * (q() - 0.5)], [0, 3 * q(), 0.2 * (q() - 0.5)]);
      g.userData.ride = 'crate' + i;
      deliver(g, b);
      g.position.set(x, y, z);
      s.add(g);
    }
  if (o.hoses) {
    // a small fire pump, and hoses that run from it to the men
    B.at([57.6, 0.05, 4.6], [0, 0.3, 0], 1, () => {
      B.box(1.7, 0.75, 0.95, red, 0, 0.75, 0, 0.06);
      B.box(1.2, 0.3, 0.7, black, 0, 1.24, 0, 0.05);
      B.put(new THREE.PlaneGeometry(1.0, 0.42), sign(1.0, 0.42, { show: 'logo' }), [0, 0.78, 0.49]);
      for (const x of [-0.62, 0.62]) for (const e of [-1, 1]) B.cyl(0.32, 0.14, black, x, 0.32, e * 0.52, [PI / 2, 0, 0], 22);
      for (const x of [-0.4, 0.1, 0.6]) B.cyl(0.1, 0.22, m.steel, x, 0.85, -0.56, [PI / 2, 0, 0], 16);
      B.cyl(0.05, 0.7, m.steel, 0.4, 1.7, 0.1, [0, 0, 0], 12);
    });
    for (const list of o.hoses) B.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.map((p) => new V(...p))), 60, 0.055, 10), paint('#c9bfa4', 0.85));
  }
  if (o.ship) {
    // the ship with the great pump: a fishing boat's larger sister, a cannon for water at her bow
    const g = boat(s, m, { ride: undefined, at: [0, 0, 0, 0, 0, 0], hull: NAVY, name: true, seed: 6 }),
      b = new Builder();
    b.box(1.5, 1.0, 1.7, red, 0, 1.55, 2.1, 0.1);
    b.cyl(0.52, 0.5, m.steel, 0, 2.05, 2.1, [0, 0, 0], 28, 0.42);
    b.cyl(0.13, 1.3, m.steel, 0, 2.6, 2.1, [0, 0, 0], 18);
    for (const e of [-1, 1]) (b.put(new THREE.PlaneGeometry(1.1, 0.46), sign(1.1, 0.46, { show: 'logo' }), [e * 0.77, 1.55, 2.1], [0, (e * PI) / 2, 0]), b.cyl(0.1, 1.5, m.steel, e * 0.5, 1.2, 3.2, [PI / 2, 0, 0], 14));
    b.put(new THREE.TorusGeometry(0.24, 0.035, 10, 28), black, [0.34, 2.15, 1.35], [0.3, 0, 0]);
    deliver(g, b);
    g.scale.setScalar(o.ship.size);
    g.position.set(...o.ship.at);
    g.rotation.set(0, o.ship.turn, 0);
    // the cannon turns with the jet
    B.at(o.ship.gun, [0, 0, 0], 1, () => {
      const v = new V(...o.ship.aim).normalize();
      B.put(new THREE.CylinderGeometry(0.09, 0.17, 1.7, 18).translate(0, 0.45, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), v)), paint(ORANGE, 0.35), [0, 0, 0]);
      B.ball(0.24, m.steel, 0, 0, 0);
    });
  }
  if (o.dozer) dozer(s, m);
  if (o.pipes) {
    const y = (x, z) => top(o.lava, x, z),
      pipe = paint('#8b929b', 0.32, { metalness: 0.7 });
    for (const [z0, from, to, gap] of o.pipes) {
      for (let x = from; x < to; x += 2.6) {
        if (gap && Math.abs(x - gap) < 0.1) continue;
        const [a, b] = [new V(x, y(x, z0) + 0.42, z0), new V(x + 2.6, y(x + 2.6, z0) + 0.42, z0)],
          d = b.clone().sub(a);
        B.put(new THREE.CylinderGeometry(0.15, 0.15, d.length() - 0.02, 22).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize())), pipe, a.clone().add(b).multiplyScalar(0.5).toArray());
        B.put(new THREE.CylinderGeometry(0.23, 0.23, 0.12, 22).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize())), pipe, a.toArray());
        // wooden trestles
        for (const e of [-1, 1]) B.box(0.09, 0.75, 0.09, board, x + 0.4, a.y - 0.25, z0 + e * 0.2, 0.01, [e * 0.35, 0, 0]);
        B.box(0.1, 0.09, 0.62, board, x + 0.4, a.y - 0.2, z0, 0.01);
      }
    }
    for (const [i, p] of [[0], [1]].entries()) {
      const b = new Builder(),
        g = new THREE.Group();
      b.cyl(0.15, 2.5, i ? paint('#aab1ba', 0.25, { metalness: 0.7 }) : pipe, 0, 0, 0, [0, 0, PI / 2], 22);
      for (const e of [-1, 1]) b.cyl(0.23, 0.1, pipe, e * 1.2, 0, 0, [0, 0, PI / 2], 22);
      g.userData.ride = i ? 'fresh' : 'burst';
      deliver(g, b);
      g.position.set(0, -20, 0);
      s.add(g);
    }
  }
}
/** a yellow bulldozer, its nose along +x, built round the middle of its tracks on the ground */
function dozer(s, m) {
  const b = new Builder(),
    g = new THREE.Group(),
    y = paint(yellow, 0.35),
    dark = paint('#222127', 0.6),
    steel = paint('#8a8f97', 0.35, { metalness: 0.6 });
  for (const e of [-1, 1]) {
    // tracks
    const t = new THREE.Shape();
    t.absarc(-1.1, 0.42, 0.42, PI / 2, (3 * PI) / 2);
    t.absarc(1.1, 0.42, 0.42, -PI / 2, PI / 2);
    b.put(new THREE.ExtrudeGeometry(t, { depth: 0.46, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0, -0.23), dark, [0, 0, e * 0.86]);
    for (let i = 0; i < 12; i++) for (const h of [0.0, 0.86]) b.box(0.05, 0.06, 0.5, steel, -1.05 + i * 0.19, h, e * 0.86, 0.01);
    for (const x of [-1.1, 1.1]) b.cyl(0.29, 0.08, y, x, 0.42, e * 1.13, [PI / 2, 0, 0], 24);
    for (const x of [-0.5, 0, 0.5]) b.cyl(0.15, 0.08, steel, x, 0.27, e * 1.13, [PI / 2, 0, 0], 18);
    b.box(2.5, 0.12, 0.16, y, 0.9, 0.62, e * 1.24, 0.03);
  }
  b.box(1.75, 0.85, 1.05, y, 0.55, 1.25, 0, 0.09); // the engine under its hood
  for (let i = 0; i < 6; i++) b.box(0.04, 0.55, 0.85, dark, 1.44, 1.25, -0.0, 0.01);
  for (const e of [-1, 1]) (b.put(new THREE.PlaneGeometry(1.05, 0.44), sign(1.05, 0.44, { show: 'logo' }), [0.55, 1.3, e * 0.54], [0, e > 0 ? 0 : PI, 0]), b.ball(0.11, M({ color: lin(1, 0.95, 0.8), emissive: lin(1, 0.86, 0.6), emissiveIntensity: 3 }), 1.45, 1.55, e * 0.36, [0.5, 1, 1]));
  b.cyl(0.07, 0.9, dark, 0.85, 2.05, 0.25, [0, 0, 0], 14);
  b.box(1.0, 0.5, 1.35, y, -0.85, 1.05, 0, 0.06); // the seat and its floor
  b.box(0.2, 0.75, 0.85, dark, -1.25, 1.6, 0, 0.06);
  b.box(0.6, 0.16, 0.8, dark, -0.95, 1.36, 0, 0.05);
  for (const e of [-1, 1]) b.cyl(0.03, 0.75, steel, -0.35, 1.6, e * 0.2, [0, 0, 0.25], 8);
  // the blade
  b.put(new THREE.CylinderGeometry(1.0, 1.0, 3.1, 24, 1, true, -0.62, 1.15).rotateX(PI / 2), y, [1.25, 0.72, 0]);
  b.box(0.1, 0.16, 3.14, steel, 2.12, 0.14, 0, 0.02);
  g.userData.ride = 'dozer';
  deliver(g, b);
  s.add(g);
}
