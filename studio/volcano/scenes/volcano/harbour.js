/** The harbour at the end of the street: quay, pier, fishing boats; behind it the houses and the hill that burns. */
import * as THREE from 'three';
import { Builder, M, lin, n2, prep, rnd } from '../../engine/kit.js';
import { Timber, woods } from '../../parts/timber.js';
import { terrain } from '../../parts/winter.js';
import { boat } from './boat.js';
import { isle, wake } from './isle.js';
import { buried } from './cone.js';
import { inside } from './flows.js';
import { props } from '../../parts/props.js';
import { lava } from './lava.js';
import { things } from './things.js';
import { BOATS, LEVEL, PIER, QUAY } from './places.js';
import { barrel, deliver, drift, house, lamp, stuffs, tarred } from './town.js';
import { ORANGE } from './mark.js';
import { street } from './street.js';

const PI = Math.PI;
const win = (cx, y, on = 'off', w = 1.15, h = 1.25) => [cx, y, w, h, on];
export async function harbour(s, add, o) {
  await street(s, add, { ...o, pud: [], room: false, engine: false, town: true });
  const m = await stuffs(),
    B = new Builder(),
    T = new Timber(7),
    r = rnd(11),
    w = await woods({ deck: ['bare', '#a08c74', 0.95], pile: ['bare', '#5a4a3c', 0.95], crate: ['bare', '#c79a62', 0.9] });
  // the sea and its floor
  const water = M({ color: lin(0.02, 0.024, 0.03), roughness: 0.02, ior: 1.33, clearcoat: 1, clearcoatRoughness: 0 });
  water.name = 'water';
  add(prep(new THREE.PlaneGeometry(3000, 3000).rotateX(-PI / 2).translate(0, LEVEL, 0)), water);
  add(prep(new THREE.PlaneGeometry(3000, 3000).rotateX(-PI / 2).translate(0, LEVEL - 9, 0)), M({ color: lin(0.006, 0.012, 0.02), roughness: 1 }));
  // the quay: concrete with a row of blocks along its edge
  const top = (x, z) => 0.012 * n2(x * 0.8, z * 0.8) + 0.004 * n2(x * 7, z * 7);
  add(tarred(terrain([-13.3, 13.3], [3.9, QUAY - 0.7], 0.07, top)), m.asphalt);
  drift(add, m, [-13, -8.4], [11.6, 13.2], top, { high: 0.2, much: 0.25, seed: 4 });
  drift(add, m, [7.6, 13], [11.2, 13.2], top, { high: 0.2, much: 0.25, seed: 9 });
  for (const e of [-1, 1]) add(tarred(terrain(e < 0 ? [-46, -13.3] : [13.3, 46], [5.9, QUAY - 0.7], 0.3, top)), m.asphalt);
  for (let x = -45; x < 45; x += 1.6) B.box(1.58, 0.5, 0.74, m.slab, x + 0.8, -0.18 + 0.008 * r(), QUAY - 0.36, 0.03);
  B.box(92, 4, 0.6, m.plinth, 0, -2.4, QUAY - 0.4, 0);
  for (let x = -44; x < 45; x += 2.2) if (x < PIER[0] - 0.4 || x > PIER[1] + 0.4) T.box(w.pile, 0.28, 3.4, 0.24, x, -1.55, QUAY + 0.06, { r: 0.03, vary: 0.2 });
  // the pier: planks across, beams, piles
  const [x0, x1, z1] = PIER;
  for (let z = QUAY; z < z1; z += 0.215) T.box(w.deck, x1 - x0, 0.06, 0.205, (x0 + x1) / 2 + 0.03 * (r() - 0.5), -0.03 + 0.006 * r(), z + 0.1, { rot: [0, 0.008 * (r() - 0.5), 0], vary: 0.22 });
  for (const x of [x0 + 0.1, x1 - 0.1]) {
    for (let z = QUAY; z < z1; z += 3) T.box(w.pile, 0.2, 0.17, Math.min(2.9, z1 - z), x, 0.08, z + Math.min(3, z1 - z) / 2, { r: 0.02 });
    T.box(w.pile, 0.24, 0.3, z1 - QUAY, x, -0.22, (QUAY + z1) / 2, { r: 0.02 });
    for (let z = QUAY + 1.4; z <= z1; z += 2.6) {
      B.cyl(0.16, 3.6, m.plinth, x + (x < (x0 + x1) / 2 ? -0.02 : 0.02), -1.95, z, [0, 0, 0], 14);
      T.box(w.pile, 0.27, 3.4, 0.27, x + (x < (x0 + x1) / 2 ? -0.17 : 0.17) * 0.8, -1.72, z, { r: 0.05, vary: 0.2 });
    }
  }
  // bollards, coils of rope, crates of fish, a net hung up to dry
  const bollard = (x, z, y = 0) => {
    B.cyl(0.12, 0.36, m.dark, x, y + 0.18, z, [0, 0, 0], 20, 0.1);
    B.cyl(0.17, 0.1, m.dark, x, y + 0.38, z, [0, 0, 0], 20, 0.15);
    for (let i = 0; i < 3; i++) B.put(new THREE.TorusGeometry(0.135, 0.022, 8, 24), m.slab, [x, y + 0.08 + i * 0.045, z], [PI / 2, 0.06, 0]);
  };
  for (const z of [17.4, 25.6]) bollard(x1 - 0.42, z);
  for (const x of [-11, -6.4, 4.2, 9.4, 14]) bollard(x, QUAY - 0.5, 0.06);
  // what lies on the quay between the sheds: boxes of fish, drums, nets, a pair of scales' worth of herring on ice
  const O = await props('props'),
    Q = things(B, O, m, r, { day: !!o.lava });
  for (const [x, z, a, n] of [[-5.6, 12.0, 0.1, 5], [3.0, 11.8, 0.05, 5], [7.6, 12.3, 0.2, 4]]) Q.crates(x, z, a, n);
  Q.barrels(-8.7, 11.7, 4);
  Q.barrels(6.0, 10.6, 3);
  Q.nets(-10.6, 11.9, 1.0);
  Q.coil(4.8, 13.0, 0.34);
  Q.coil(-7.4, 13.0, 0.3);
  Q.pots(10.2, 11.9, 6);
  O.put(B, 'hand_truck', [-3.9, 0, 11.3], [0, 0.6, 0], 1);
  O.put(B, 'lifebuoy', [-4.45, 1.5, 12.6], [0, PI / 2, 0], 0.9, { foot: false });
  for (let i = 0; i < 9; i++) O.put(B, 'herring', [2.2 + 0.25 * r(), 0.02, 11.0 + 0.35 * r()], [0, 6 * r(), PI / 2], 1.1);
  lamp(B, m, -4.6, 0, 12.6, 1, true);
  lamp(B, m, 6.4, 0, 12.6, -1, true);
  // the fish hall and the sheds along the quay
  house(B, m, { at: [-13.6, 0, 7.4], ry: 0, w: 9.6, d: 7.2, h: 4.1, rise: 2.4, foot: 0.3, wall: '#e9e4d6', roof: '#2d5f8f', ribbed: true,
    front: [[-2.4, 0.3, 2.3, 2.8, 'door', '#2f6a86'], win(1.2, 1.5, 'on'), win(3.2, 1.5, 'on'), win(-1.4, 4.3, 'off', 1.0, 1.0), win(1.4, 4.3, 'on', 1.0, 1.0)], right: [win(1.9, 1.5, 'on'), win(-0.6, 1.5)] });
  house(B, m, { at: [11.6, 0, 7.6], ry: 0, w: 7.6, d: 6.8, h: 3.3, rise: 2.5, foot: 0.3, wall: '#c9614c', roof: '#3f3f46', ribbed: true,
    front: [[1.7, 0.3, 1.9, 2.4, 'door', '#efe9dc'], win(-1.6, 1.4, 'on')], left: [win(-1.6, 1.4), win(1.5, 1.4, 'on')] });
  deliver(s, B);
  T.done(add);
  const built = {};
  for (const b of BOATS) if (!b.like) built[b.ride] = boat(s, m, b);
  for (const b of BOATS) {
    if (b.model) {
      // boats of another build
      const g = new THREE.Group(),
        c = new Builder();
      c.near = b.near ?? 14;
      O.put(c, b.model, [0, -b.deep, 0], [0, 0, 0], b.size ?? 1, { tint: b.tint });
      g.userData.ride = b.ride;
      deliver(g, c);
      g.position.set(...b.at.slice(0, 3));
      g.rotation.set(...b.at.slice(3));
      s.add(g);
    } else if (b.like) {
      const g = built[b.like].clone();
      g.userData.ride = b.ride;
      g.position.set(...b.at.slice(0, 3));
      g.rotation.set(...b.at.slice(3));
      if (b.size) g.scale.setScalar(b.size);
      s.add(g);
    }
    if (!b.size || b.model === 'fishboat') wake(s, 'wake_' + b.ride);
  }
  if (o.lava) await lava(s, add, m, o);
  /** where the pump ship lies there are no rocks */
  const inShip = (x, z) => {
    const [dx, dz, c, k] = [x - o.ship.at[0], z - o.ship.at[2], Math.cos(o.ship.turn), Math.sin(o.ship.turn)];
    return Math.abs(dx * c - dz * k) < 6.2 && Math.abs(dx * k + dz * c) < 12.6;
  };
  await isle(s, add, m, [[-13.6, 7.4], [11.6, 7.6]], o.lava ? (x, z) => inside(o.lava, x, z) > -8 || (x > 47 && x < 80 && z > -9) || buried(x, z) : undefined, { free: o.ship && inShip });
}
