/** The lava and what men brought against it: the flow, the yard before it, the ship with its pump, the bulldozer, the pipes. */
import * as THREE from 'three';
import { boxUV, Builder, M, lin, n2, rnd, rope, ss } from '../../engine/kit.js';
import { blocks, crust, flow, heap } from '../../parts/lava.js';
import { terrain } from '../../parts/winter.js';
import { even, FLOWS, free, inside, ROLLS, top, yard } from './flows.js';
import { eldfell } from './cone.js';
import { CREAM, NAVY, ORANGE, sign } from './mark.js';
import { LEVEL } from './places.js';
import { deliver, house, paintOver, windowIn } from './town.js';
import { props } from '../../parts/props.js';
import { boxed, worn } from '../../parts/worn.js';

const PI = Math.PI,
  V = THREE.Vector3,
  paint = (c, r = 0.5, more = {}) => M({ color: new THREE.Color(c), roughness: r, ...more });
/** o.lava: which flow; o.rolls: so many blocks that roll by themselves (rides roll0, roll1, …); o.creeps: the flow itself is a ride, 'lava' */
export async function lava(s, add, m, o) {
  const P = await props('props');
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
  flow(into, mat, { top: (x, z) => top(name, x, z), inside: (x, z) => inside(name, x, z), free: (x, z) => free(name, x, z), even: (x, z) => even(name, x, z), near: f.near, rubble: f.rubble, box: o.wide ? [66, 215, -110, 96] : [66, 160, -110, 44], fine: 2 });
  eldfell(add, m, mat);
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
  for (const [x, y, z, size, heat] of o.stones ?? []) lie.push([2, [x, y, z], [0.4, x, 0.2], size, 0.4, heat, heat]); // glowing blocks that somebody cools
  into(heap(kinds, lie), mat);
  if (f.lane) {
    // the road over it: rubble pushed aside, small stones, the marks of the tracks
    const road = [],
      B = new Builder(),
      dark = paint('#302b28', 0.98),
      worn = paint('#37312e', 0.98);
    const z0 = (x) => {
      let k = 0;
      while (k < f.lane.length - 2 && x > f.lane[k + 1][0]) k++;
      const [a, b] = [f.lane[k], f.lane[k + 1]];
      return a[2] + ((b[2] - a[2]) * (x - a[0])) / (b[0] - a[0]);
    };
    for (let i = 0; i < 900; i++) {
      const x = 69 + 34 * q(),
        e = q() < 0.5 ? -1 : 1,
        u = q(),
        off = i < 420 ? 2.75 + 1.1 * u : 3.2 * u,
        z = z0(x) + e * off,
        r = i < 420 ? 0.1 + 0.3 * q() ** 2 : 0.02 + 0.075 * q() ** 3;
      if (i < 420 && e > 0 && x > 90.5 && x < 96) continue; // two men stand there
      road.push([i, [x, top(name, x, z) + r * 0.3, z], [q() * 6, q() * 6, q() * 6], r, q(), i < 420 ? 0.5 * q() : 0]);
    }
    into(heap(kinds, road), mat);
    // the prints of the tracks: shallow bars, broken, worn off here and there, no two alike
    for (let x = 69; x < 103; x += 0.19) for (const e of [-1, 1]) for (const part of [-1, 0, 1]) {
      if (q() < 0.3) continue;
      const z = z0(x) + e * 0.86 + 0.05 + part * 0.145 + 0.03 * (q() - 0.5),
        at = x + 0.02 * (q() - 0.5);
      B.box(0.028 + 0.03 * q(), 0.02, 0.09 + 0.06 * q(), q() < 0.5 ? dark : worn, at, top(name, at, z) - 0.006, z, 0.008, [0, 0.16 * (q() - 0.5), Math.atan2(top(name, x + 0.5, z) - top(name, x - 0.5, z), 1)]);
    }
    deliver(s, B);
  }
  for (let i = 0; i < (o.rolls ?? 0); i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(heap(kinds, [[i, [0, 0, 0], [0, 0, 0], ROLLS[i % ROLLS.length], 0.3 + 0.4 * q(), 1.1, 0.42]]), mat));
    g.userData.ride = 'roll' + i;
    g.position.set(0, -20, 0);
    s.add(g);
  }
  // the yard before it: black ash with wheel tracks, thin snow at its rim
  add(
    paintOver(terrain([49, 78], [-3.2, 8.4], 0.09, yard), (x, z) => {
      const snow = ss(0.28, 0.52, n2(x * 0.32 + 11, z * 0.4) + 0.4 * n2(x * 1.7, z * 1.7) - 0.6 * ss(3, 0.8, Math.abs(z - 1.1)) - 0.8 * ss(63, 68, x)) * (o.snow ?? 1),
        k = 0.8 + 0.35 * n2(x * 2.6, z * 2.6);
      return [0, 1, 2].map((i) => k * ((1 - snow) * [0.062, 0.056, 0.055][i] + snow * [0.55, 0.58, 0.63][i]));
    }),
    m.field,
  );
  const B = new Builder(),
    stones = ['#4a474a', '#5f5a55', '#3b393d'].map((c) => paint(c, 0.95, { normalMap: m.rough }));
  for (let i = 0; i < 90; i++) B.put(blocks_[i % 4], stones[i % 3], [49 + i * 0.33, -0.35 + 0.15 * q(), 8.3 + 0.7 * q()], [q() * 6, q() * 6, q() * 6], 0.35 + 0.3 * q());
  // its edge to the harbour basin on the west: the ground must not end in the air
  for (let i = 0; i < 64; i++) B.put(blocks_[i % 4], stones[i % 3], [48.75 + 0.75 * q(), -1.15 + 1.05 * (i % 3) / 2 - 0.1 * q(), 1.2 + 7.4 * q()], [q() * 6, q() * 6, q() * 6], 0.42 + 0.3 * q());
  // what lies on the yard: crumbs of basalt and pumice that rained down, thicker towards the flow
  const crumbs = blocks(1, 5, 21).map((g) => boxUV(g)),
    kindsOf = ['#2a2628', '#3a3331', '#56463c', '#1f1c1f', '#6b5a4c'].map((c) => paint(c, 0.95));
  for (let i = 0; i < 1500; i++) {
    const x = 78 - 27 * q() ** 0.75,
      z = -3 + 11 * q(),
      r = 0.012 + 0.05 * q() ** 4 + (x > 64 ? 0.012 : 0);
    B.put(crumbs[i % 5], kindsOf[Math.floor(q() * 5)], [x, yard(x, z) + r * 0.3, z], [q() * 6, q() * 6, q() * 6], r);
  }
  if (o.bank) {
    // the bank of ash that the bulldozers threw up: o.bank = [[x0, x1], [z0, z1], height]
    const [[x0, x1], [z0, z1], high] = o.bank,
      form = (x, z) => 0.02 + 0.24 * ss(z1, z1 - 0.45, z) * ss(z0, z0 + 1, z) * ss(x0, x0 + 1.5, x) + high * Math.sin(PI * Math.min(1, Math.max(0, (z - z0) / (z1 - z0)))) ** 1.3 * ss(x0, x0 + 1.5, x) * (0.62 + 0.5 * n2(x * 0.5, z * 0.4) + 0.16 * n2(x * 2.1, z * 2.1)) + 0.03 * n2(x * 6, z * 6);
    add(
      paintOver(terrain([x0, x1], [z0, z1], 0.1, form), (x, z) => {
        const k = 0.78 + 0.45 * n2(x * 2.2, z * 2.2);
        return [0.078 * k, 0.064 * k, 0.062 * k];
      }),
      m.field,
    );
    for (let i = 0; i < 260; i++) {
      const x = x0 + (x1 - x0) * q(),
        z = z0 + (z1 - z0) * (0.3 + 0.7 * q()),
        r = 0.03 + 0.13 * q() ** 3;
      B.put(crumbs[i % 5], kindsOf[Math.floor(q() * 5)], [x, form(x, z) + r * 0.25, z], [q() * 6, q() * 6, q() * 6], r);
    }
  }
  extras(s, B, m, o, q, P);
  deliver(s, B);
}
const blocks_ = blocks(2, 4, 3).map((g) => boxUV(g)),
  FISH = 1.75, // a herring is made a cod
  PUMP = { sign: [0, 0.62, 0.42] };

function extras(s, B, m, o, q, P) {
  const wood = worn('#a98456', { chips: 0.15, dirt: 0.45, seed: 12, rough: 0.8, under: '#4a3424' }),
    board = worn('#8a6a48', { chips: 0.2, dirt: 0.6, seed: 13, rough: 0.85, under: '#3c2a1c' }),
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
          // whole fish, two and two over the pole, dried to leather
          for (let k = 0; k < 7; k++) P.put(b, 'herring', [x + 0.17 + k * 0.29, h - 0.29 - 0.02 * q(), z + 0.03 * (k % 2 ? 1 : -1)], [PI / 2 + 0.08 * (q() - 0.5), 0, 0.2 * (q() - 0.5)], FISH * (0.88 + 0.24 * q()), { tint: ['#e8cf9c', '#d9b987', '#f0dcb0'][k % 3] });
        }
    }
  };
  if (o.racks) rack(B, o.racks === true ? 6 : o.racks, 53.2, -1.6);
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
      b.near = 3;
      for (let k = 0; k < 9; k++) P.put(b, 'herring', [0.2 * (q() - 0.5), 0.05 + 0.016 * k, 0.24 * (q() - 0.5)], [0, PI / 2 + PI * (k % 2) + 0.4 * (q() - 0.5), PI / 2 + 0.25 * (q() - 0.5)], FISH * 0.95);
      g.userData.ride = 'crate' + i;
      deliver(g, b);
      g.position.set(x, y, z);
      s.add(g);
    }
  if (o.hoses) {
    // a small fire pump, and hoses that run from it to the men
    B.at([57.5, 0.04, 4.4], [0, 0.3, 0], 1, () => {
      P.put(B, 'old_military_compressor', [0, 0, 0], [0, 0, 0], 1.25);
      B.put(new THREE.PlaneGeometry(0.62, 0.26), sign(0.62, 0.26), PUMP.sign, [0, 0, 0]);
      // where the hoses leave it: a block of brass with its valves
      const brass = worn('#b98a32', { chips: 0.1, dirt: 0.3, seed: 15, rough: 0.28, metal: 0.9, under: '#4b3a1a' });
      B.box(0.9, 0.16, 0.16, brass, 0.75, 0.16, 0.5, 0.04);
      for (const x of [0.5, 0.95]) (B.cyl(0.06, 0.2, brass, x, 0.16, 0.62, [PI / 2, 0, 0], 18), B.cyl(0.016, 0.16, brass, x, 0.3, 0.5, [0, 0, 0], 8), B.put(new THREE.TorusGeometry(0.06, 0.014, 8, 20), red, [x, 0.38, 0.5], [PI / 2, 0, 0]));
    });
    P.put(B, 'portable_generator', [55.9, 0.04, 5.0], [0, 0.6, 0], 1.1);
    P.put(B, 'metal_jerrycan', [55.2, 0.04, 4.4], [0, 1.1, 0], 1);
    P.put(B, 'metal_jerrycan_green', [55.25, 0.04, 3.9], [0, 0.4, 0], 1);
    P.put(B, 'metal_toolbox', [56.4, 0.04, 5.7], [0, 0.3, 0], 1);
    P.put(B, 'Barrel_02', [54.4, 0.04, 4.6], [0, 1, 0], 1);
    P.put(B, 'barrel_03', [53.7, 0.04, 4.2], [0, 2, 0], 1);
    // a brass nozzle at the end of each, pointing where it sprays
    for (const [i, list] of o.hoses.entries()) {
      const a = new V(...list.at(-1)),
        v = new V(...(o.aims?.[i] ?? [1, 0.4, 0])).normalize(),
        turn = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), v).normalize();
      B.put(new THREE.CylinderGeometry(0.035, 0.062, 0.5, 18).applyQuaternion(turn), worn('#c9973a', { chips: 0.1, dirt: 0.2, seed: 16, rough: 0.24, metal: 0.95, under: '#4b3a1a' }), a.clone().addScaledVector(v, 0.2).toArray());
      B.put(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 18).applyQuaternion(turn), red, a.clone().addScaledVector(v, 0.44).toArray());
    }
    for (const list of o.hoses) B.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.map((p) => new V(...p))), 60, 0.043, 10), worn('#b9ab8a', { chips: 0, dirt: 0.7, seed: 17, rough: 0.88 }));
  }
  if (o.gauge) {
    // how far it still is: a dashed line on the water and a board that says it. o.gauge: [from, to, words]; both rise out of the sea (ride 'gauge')
    const [a, c, words] = o.gauge,
      b = new Builder(),
      g = new THREE.Group(),
      d = [c[0] - a[0], c[1] - a[1]],
      l = Math.hypot(...d),
      turn = -Math.atan2(d[1], d[0]),
      pale = paint('#fff6e2', 0.5),
      n = Math.round(l / 2.6);
    for (let i = 0; i < n; i++) b.box(1.5, 0.3, 0.75, i % 2 ? pale : paint(ORANGE, 0.45), a[0] + (d[0] * (i + 0.5)) / n, 0.18, a[1] + (d[1] * (i + 0.5)) / n, 0.12, [0, turn, 0]);
    for (const p of [a, c]) b.box(0.7, 0.42, 5.4, pale, p[0], 0.24, p[1], 0.16, [0, turn, 0]);
    const w = 13,
      h = 5.4,
      mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 1.2];
    b.box(w + 0.7, h + 0.7, 0.5, paint(ORANGE, 0.45), mid[0], h / 2 + 1.3, mid[1] - 0.3, 0.3, [-0.42, 0, 0]);
    b.put(new THREE.PlaneGeometry(w, h), sign(w, h, { show: words, rim: false }), [mid[0], h / 2 + 1.42, mid[1] - 0.02], [-0.42, 0, 0]);
    // what carries it: two floats, a post on each, a bar across and a strut against the wind
    for (const e of [-1, 1]) {
      const x = mid[0] + e * w * 0.33,
        z = mid[1] - 0.95;
      b.box(2.6, 0.62, 2.4, paint(ORANGE, 0.45), x, 0.16, z, 0.2);
      b.box(2.62, 0.16, 2.42, pale, x, 0.2, z, 0.06);
      b.cyl(0.15, 4.5, pale, x, 2.6, z, [0, 0, 0], 16);
      b.cyl(0.09, 2.6, pale, x, 1.5, z - 0.62, [0.42, 0, 0], 12);
    }
    b.cyl(0.1, w * 0.66, pale, mid[0], 1.15, mid[1] - 0.95, [0, 0, PI / 2], 12);
    g.userData.ride = 'gauge';
    deliver(g, b);
    g.position.set(0, -30, 0);
    s.add(g);
  }
  if (o.bucket) {
    // a zinc bucket with sea water. Three things that travel, all from the middle of its brim: the bucket turns between its two
    // ears, the bail hangs from the hand or falls on the brim, the water is there until it is poured out
    const zinc = worn(o.bucket.zinc ?? '#aeb6bf', { chips: 0.12, dirt: 0.35, seed: 18, rough: o.bucket.zinc ? 0.5 : 0.34, metal: o.bucket.zinc ? 0.15 : 0.85, under: '#6b4a34' }).clone(),
      part = (ride, build) => {
        const b = new Builder(),
          g = new THREE.Group();
        build(b);
        g.userData.ride = ride;
        deliver(g, b);
        g.position.set(0, -20, 0);
        s.add(g);
      };
    zinc.side = THREE.DoubleSide;
    part('bucket', (b) => {
      b.put(new THREE.CylinderGeometry(0.17, 0.125, 0.3, 32, 1, true), zinc, [0, -0.15, 0]);
      b.cyl(0.125, 0.012, zinc, 0, -0.295, 0, [0, 0, 0], 28);
      b.put(new THREE.TorusGeometry(0.17, 0.011, 8, 36).rotateX(PI / 2), zinc, [0, 0, 0]);
      b.put(new THREE.TorusGeometry(0.152, 0.007, 8, 36).rotateX(PI / 2), zinc, [0, -0.15, 0]);
      for (const e of [-1, 1]) b.cyl(0.016, 0.02, zinc, e * 0.178, 0, 0, [0, 0, PI / 2], 14);
      // the page's name round its front, on the slant of the zinc
      const [wide, high, r] = [0.27, 0.066, (y) => 0.1475 + ((y + 0.15) * 0.045) / 0.3 + 0.0035];
      b.put(new THREE.CylinderGeometry(r(-0.052), r(-0.052 - high), high, 24, 1, true, -wide / 0.32, wide / 0.16), sign(wide, high), [0, -0.052 - high / 2, 0]);
    });
    part('bail', (b) => {
      b.put(new THREE.TorusGeometry(0.178, 0.008, 8, 28, PI).scale(1, 1.15, 1), black, [0, 0, 0]);
      b.cyl(0.015, 0.09, wood, 0, 0.204, 0, [0, 0, PI / 2], 14); // the wooden grip
    });
    part('brimful', (b) => b.put(new THREE.CircleGeometry(0.158, 28).rotateX(-PI / 2), M({ color: lin(...(o.bucket.water ?? [0.03, 0.1, 0.14])), roughness: 0.05 }), [0, -0.035, 0]));
  }
  if (o.ship) {
    // the ship with the great pump: a fishing boat's larger sister, a cannon for water at her bow
    const g = new THREE.Group(),
      b = new Builder();
    b.near = 5;
    P.put(b, 'tug', [0, SHIP.y, 0], [0, 0, 0], SHIP.s, { tint: { TugBoatT2Hull: '#ffffff' } });
    for (const e of [-1, 1]) {
      // her name along the wheelhouse, the page's sign beside it
      b.put(new THREE.PlaneGeometry(1.7, 0.72), sign(1.7, 0.72), [e * SHIP.side[0], SHIP.side[1] - 1.75, SHIP.side[2]], [0, (e * PI) / 2, 0]);
    }
    deliver(g, b);
    s.add(g);
    g.position.set(...o.ship.at);
    g.rotation.set(0, o.ship.turn, 0);
    // the cannon turns with the jet
    B.at(o.ship.gun, [0, 0, 0], 1, () => {
      const v = new V(...o.ship.aim).normalize();
      B.put(new THREE.CylinderGeometry(0.09, 0.17, 1.7, 18).translate(0, 0.45, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), v)), worn(ORANGE, { chips: 0.3, dirt: 0.2, seed: 21, rough: 0.3, clear: 0.4 }), [0, 0, 0]);
      B.ball(0.24, m.steel, 0, 0, 0);
      B.cyl(0.16, 1.5, m.steel, 0, -0.78, 0, [0, 0, 0], 20, 0.13);
      B.cyl(0.42, 0.1, m.steel, 0, -1.45, 0, [0, 0, 0], 24);
      for (let i = 0; i < 8; i++) B.cyl(0.03, 0.05, m.dark, 0.34 * Math.cos(i * 0.785), -1.38, 0.34 * Math.sin(i * 0.785), [0, 0, 0], 6);
      B.put(new THREE.TorusGeometry(0.26, 0.024, 8, 28), red, [0.2, -0.3, 0.2], [0, 0.8, 0]);
      for (const e of [-1, 1]) B.box(0.05, 0.5, 0.12, m.steel, e * 0.26, -0.1, 0, 0.02);
    });
  }
  if (o.flats) {
    // a house of six floors, to measure the lava by (ride 'flats'): each floor has its number, on top a terrace with a railing
    const b = new Builder(),
      g = new THREE.Group(),
      [W, D, H] = FLATS.size,
      wall = m.wall('#c9a766'),
      band = m.wall('#dccbaa');
    b.near = 5;
    b.box(W + 0.3, 1.6, D + 0.3, m.plinth, 0, -0.5, 0, 0.02);
    for (let i = 0; i < 6; i++) {
      const y = 0.3 + i * H;
      const less = i === 5 ? 0.04 : 0; // under the terrace, not in the same plane
      b.box(W, H - less, D, wall, 0, y + (H - less) / 2, 0, 0.02);
      b.box(W + 0.14, 0.2, D + 0.14, band, 0, y + H - 0.1, 0, 0.02);
      b.put(new THREE.PlaneGeometry(1.3, 1.3), sign(1.3, 1.3, { show: String(i + 1) }), [-W / 2 + 1.0, y + 1.5, D / 2 + 0.03]);
      for (const [turn, wide, deep] of [[0, W, D], [-PI / 2, D, W], [PI / 2, D, W]])
        b.at([0, 0, 0], [0, turn, 0], 1, () => b.at([0, 0, deep / 2 + 0.09], [0, 0, 0], 1, () => {
          for (const x of turn ? [-1.45, 1.45] : [-0.35, 2.0]) {
            if (!i && !turn && x < 0) {
              b.box(1.1, 2.1, 0.08, paint('#b8342a', 0.45), x, y + 1.05, -0.04, 0.012);
              b.box(1.7, 0.09, 0.9, m.trim, x, y + 2.3, 0.3, 0.02);
            } else windowIn(b, m, [x, y + 0.85, 1.25, 1.3], (i * 3 + (x > 0 ? 1 : 0)) % 4 ? m.off[i % 3] : m.on[0]);
          }
        }));
      // a balcony before the wide window of every other floor
      if (i % 2) {
        b.box(1.9, 0.1, 0.85, band, 2.0, y + 0.05, D / 2 + 0.42, 0.02);
        for (let k = 0; k < 9; k++) b.cyl(0.018, 0.9, m.steel, 1.12 + k * 0.22, y + 0.5, D / 2 + 0.8, [0, 0, 0], 8);
        b.box(1.9, 0.06, 0.06, m.trim, 2.0, y + 0.96, D / 2 + 0.8, 0.012);
      }
    }
    const roof = 0.3 + 6 * H;
    for (const [x, z, w, d] of [[0, D / 2 - 0.06, W, 0.12], [0, -D / 2 + 0.06, W, 0.12], [-W / 2 + 0.06, 0, 0.12, D], [W / 2 - 0.06, 0, 0.12, D]]) b.box(w, 0.42, d, band, x, roof + 0.21, z, 0.02);
    b.put(new THREE.PlaneGeometry(1.95, 0.34), sign(1.95, 0.34), [-0.15, roof + 0.19, D / 2 + 0.085]);
    b.box(1.1, 1.5, 1.1, wall, W / 2 - 1.0, roof + 0.75, -D / 2 + 1.0, 0.02);
    b.box(1.3, 0.12, 1.3, band, W / 2 - 1.0, roof + 1.54, -D / 2 + 1.0, 0.02);
    g.userData.ride = 'flats';
    deliver(g, b);
    g.position.set(0, -60, 0);
    s.add(g);
  }
  if (o.dozer) dozer(s, m, P);
  if (o.parked) dozer(s, m, P, o.parked); // [x, y, z, turn]: our own bulldozer stands there in place of the two old machines
  if (o.tools) {
    // what lies about where men have worked all night
    const b = new Builder(),
      lay = (n, x, z, ry, k = 1, more = {}) => P.put(b, n, [x, yard(x, z) + (more.up ?? 0), z], more.rot ?? [0, ry, 0], k, more);
    lay('wheelbarrow', 65.1, 0.2, 0.9, 1);
    lay('rusted_spade_01', 65.9, -0.5, 0.4, 1, { rot: [0, 0.4, 1.35] });
    lay('Barrel_02', 64.1, -1.2, 0.3);
    lay('barrel_03', 64.8, -1.6, 1.3);
    lay('metal_jerrycan', 63.9, -0.2, 0.8);
    lay('metal_toolbox', 65.35, 5.15, 0.6);
    lay('wooden_bucket_01', 64.75, 5.0, 0.2);
    deliver(s, b);
  }
  if (!o.parked) {
    // a second machine that waits by the road, and a lorry with pipes
    const b = new Builder();
    P.put(b, 'dozer', [64.4, 0.05, -7.4], [0, 0.75, 0], 0.92);
    P.put(b, 'flatbed', [60.6, 0.05, -8.4], [0, 1.45, 0], 1);
    deliver(s, b);
  }
  if (o.pipes) {
    const y = (x, z) => top(o.lava, x, z),
      PIPE = { sub: /pipe02/ },
      /** a pipe with its flanges from a to b, `wide` times as thick as it is long-scaled */
      laid = (b, a, d, o = PIPE) => {
        const L = P.shape('modular_industrial_pipes_01', o).size.y,
          e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize()));
        P.put(b, 'modular_industrial_pipes_01', a.toArray(), [e.x, e.y, e.z], [1.75, d.length() / L, 1.75], o);
      };
    for (const [z0, from, to, gap] of o.pipes) {
      for (let x = from; x < to; x += 2.6) {
        if (gap && Math.abs(x - gap) < 0.1) continue;
        const [a, b] = [new V(x, y(x, z0) + 0.42, z0), new V(x + 2.6, y(x + 2.6, z0) + 0.42, z0)],
          d = b.clone().sub(a);
        laid(B, a, d);
        if (Math.round((x - from) / 2.6) % 4 === 2) P.put(B, 'modular_industrial_pipes_01', [a.x, a.y + 0.16, a.z], [0, 0.4, 0], 1.3, { sub: /pipe08/ }); // a valve with its wheel
        // wooden trestles
        for (const e of [-1, 1]) B.box(0.09, 0.75, 0.09, board, x + 0.4, a.y - 0.25, z0 + e * 0.2, 0.01, [e * 0.35, 0, 0]);
        B.box(0.1, 0.09, 0.62, board, x + 0.4, a.y - 0.2, z0, 0.01);
      }
    }
    for (const [z0, , , gap, spare] of o.pipes) {
      // two timbers beside the piece that will burst: the spare one lies ready on them (ride 'fresh')
      if (spare) for (const e of [-1, 1]) B.box(0.15, 0.16, 0.5, board, gap + 1.3 + e * 0.72, y(gap + 1.3 + e * 0.72, z0 + spare) + 0.08, z0 + spare, 0.012, [0, 0.05 * e, 0]);
    }
    for (const [i, p] of [[0], [1]].entries()) {
      const b = new Builder(),
        g = new THREE.Group();
      b.near = 2.5; // it travels: without this the packer takes the coarse version for things far away
      laid(b, new V(-1.27, 0, 0), new V(2.54, 0, 0), i ? { ...PIPE, tint: '#ffffff' } : PIPE);
      g.userData.ride = i ? 'fresh' : 'burst';
      deliver(g, b);
      g.position.set(0, -20, 0);
      s.add(g);
    }
  }
}
/** the house of six floors: wide, deep, one floor's height; its roof lies at 0.3 + 6 floors */
export const FLATS = { size: [6.4, 6.0, 2.85] };
/** the tug with the pumps: how large, how deep she lies, where her signs hang */
const SHIP = { s: 0.66, y: -3.0, side: [2.18, 2.36 + 3.0, 3.0] };
/** the bulldozer, its nose along +x, built round the middle of its tracks on the ground: yellow paint that has worked, a blade worn bright */
function dozer(s, m, P, parked) {
  const b = new Builder(),
    g = new THREE.Group(),
    k = 1.0,
    lamp = M({ color: lin(1, 0.95, 0.8), emissive: lin(1, 0.86, 0.6), emissiveIntensity: 5 }),
    looks = {
      yellow: worn('#b88a3a', { chips: 0.68, dirt: 0.72, seed: 4, rough: 0.5, clear: 0.12 }) /* a working machine: dusty ochre, calm beside the lava */,
      black: worn('#2a2a2e', { chips: 0.3, dirt: 0.75, seed: 7, rough: 0.6 }),
      grey: worn('#8b8f95', { chips: 0.5, dirt: 0.55, seed: 9, rough: 0.34, metal: 0.85 }),
      orange: M({ color: lin(1, 0.33, 0.04), emissive: lin(1, 0.3, 0.03), emissiveIntensity: 1.2, roughness: 0.15, clearcoat: 1 }),
      white: lamp,
    };
  const L = P.shape('bulldozer', { not: /steering/ }); // it is steered with levers
  for (const [geo, , mat] of L) b.put(boxed(geo, 1.5), looks[mat] ?? looks.black, [0, 0, 0], [0, PI / 2, 0], k);
  // the page's sign on both sides of the hood
  for (const e of [-1, 1]) b.put(new THREE.PlaneGeometry(1.0, 0.42), sign(1.0, 0.42), [0.4, 1.78, e > 0 ? 0.655 : -0.555], [0, e > 0 ? 0 : PI, 0]);
  if (parked) (g.position.set(...parked.slice(0, 3)), (g.rotation.y = parked[3]), (g.userData.ride = 'parked')); // it stays there unless a scene moves it
  else g.userData.ride = 'dozer';
  deliver(g, b);
  s.add(g);
}
