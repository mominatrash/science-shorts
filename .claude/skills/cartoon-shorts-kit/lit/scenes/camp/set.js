/** The place: trodden snow round a fire, a log to sit on, firs and hills in the dark. */
import * as THREE from 'three';
import { M, n2, rnd, ss } from '../../engine/kit.js';
import { firePlace, heap, rounds } from '../../parts/camp.js';
import { Firs, print, snowStuff, terrain } from '../../parts/winter.js';

export async function camp(add, { log, fire }) {
  const field = snowStuff(),
    [fx, , fz] = fire,
    [x, y, z] = log,
    near = [[-4.4, 4.8], [-7.5, 5.6]],
    q = rnd(23),
    steps = [];
  /** flat where people stand (y = 0), drifts further out, hills behind */
  const land = (X, Z) => {
    const flat = ss(3.4, 6, Math.hypot(X, Z + 0.6));
    return flat * (0.04 + 0.35 * n2(X * 0.3, Z * 0.3) + ss(12, 64, -Z) * (1.6 + 2.2 * n2(X * 0.06 + 3, Z * 0.05)));
  };
  // every step has left its mark: the track that leads here, and the trampled ground round the fire
  const way = new THREE.CatmullRomCurve3([[2.9, -7.4], [2.5, -5.2], [2.1, -3.4], [1.5, -1.6]].map(([a, b]) => new THREE.Vector3(a, 0, b)));
  for (let i = 0; i < 20; i++) {
    const p = way.getPointAt(i / 19),
      d = way.getTangentAt(i / 19),
      side = i % 2 ? 0.075 : -0.075;
    steps.push(print(p.x + d.z * side, p.z - d.x * side, Math.atan2(d.x, d.z), 0.115, 0.042, 0.035));
  }
  for (let i = 0; i < 46; i++) {
    const a = q() * 6.28,
      r = 0.62 + 1.5 * q() ** 1.4;
    steps.push(print(fx - 0.45 + Math.cos(a) * r, fz + Math.sin(a) * r * 0.8, q() * 6.28, 0.11, 0.042, 0.012 + 0.012 * q()));
  }
  const fine = (X, Z) => {
    const edge = Math.min(X - near[0][0], near[0][1] - X, Z - near[1][0], near[1][1] - Z),
      r = Math.hypot(X - fx, Z - fz) + 0.05 * n2(X * 5, Z * 5 + 3) + 0.02 * n2(X * 16, Z * 16);
    let h = land(X, Z) - 0.012 + 0.012 * n2(X * 1.7, Z * 1.7) + 0.006 * n2(X * 6, Z * 6) + 0.003 * n2(X * 19, Z * 19);
    for (const f of steps) h += f(X, Z);
    h += 0.016 * ss(0.75, 0.52, r) - 0.075 * ss(0.47, 0.36, r); // a rim of old snow round the fire, and the hole it has melted
    return h - 0.12 * ss(0.5, 0, edge); // the edge dips under the wide field
  };
  const inside = (X, Z, m) => X > near[0][0] + m && X < near[0][1] - m && Z > near[1][0] + m && Z < near[1][1] - m;
  add(terrain(...near, 0.022, fine), field);
  add(terrain([-40, 40], [-74, 12], 0.5, (X, Z) => land(X, Z) - (inside(X, Z, 0.75) ? 0.2 : 0)), field);

  const firs = new Firs(field);
  for (const [a, b, k, rows] of [[-2.9, -4.0, 0.9, 20], [3.9, -4.8, 1.15, 20], [-5.0, -6.5, 1.25, 19], [5.4, -9.5, 1.3, 14], [0.9, -10.5, 0.95, 18], [-3.6, -11, 1.1, 18], [-7.5, -12, 1.4, 13], [8, -17, 1.5, 12], [1.8, -18, 1.0, 13]])
    firs.tree(a, Math.min(land(a, b), land(a + 0.3, b), land(a, b + 0.3)) - 0.05, b, k, rows);
  firs.done(add, M({ color: new THREE.Color('#3a2a22'), roughness: 0.9 }));

  const trunk = rounds(add);
  trunk([x - 0.52, y + 0.165, z + 0.04], [x + 0.52, y + 0.165, z - 0.05], 0.17, 0.16);
  heap(add, field, { x: x - 0.42, y: y + 0.315, z, rx: 0.13, rz: 0.09, h: 0.05, seed: 3 });
  firePlace(add, fire, trunk);
}
