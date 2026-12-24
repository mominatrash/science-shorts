/** A camp in the open: a round of wood to sit on, a fire place with stones, charred wood and embers. The flames are `fire` in people/effects.ts. */
import * as THREE from 'three';
import { M, lin, n2, prep, rnd } from '../engine/kit.js';
import { barkMaps, emberMap, ringMap, stoneMap } from '../people/real.js';

const flat = (p, k = 1) => ({ map: p.map, normalMap: p.normalMap, normalScale: new THREE.Vector2(k, k) });

/** returns trunk(from, to, radius there, radius here, charred): a round of wood with bark, knots and sawn ends */
export function rounds(add, seed = 8) {
  const bark = M({ ...flat(barkMaps()), roughness: 0.9 }),
    burnt = M({ ...flat(barkMaps(1)), roughness: 0.85 }),
    cut = M({ map: ringMap(), roughness: 0.8 }),
    q = rnd(seed);
  return (p, e, r0, r1, charred = false) => {
    const A = new THREE.Vector3(...p),
      C = new THREE.Vector3(...e),
      L = A.distanceTo(C),
      g = new THREE.CylinderGeometry(r1, r0, L, 48, 24, true),
      P = g.attributes.position,
      U = g.attributes.uv,
      k = q() * 20;
    for (let i = 0; i < P.count; i++) {
      const a = Math.atan2(P.getZ(i), P.getX(i)),
        s = 1 + 0.05 * n2(Math.cos(a) * 1.6 + k, P.getY(i) * 5) + 0.025 * n2(Math.cos(a) * 7, Math.sin(a) * 7 + P.getY(i) * 20 + k);
      P.setX(i, P.getX(i) * s);
      P.setZ(i, P.getZ(i) * s);
      U.setXY(i, U.getX(i), (U.getY(i) * L) / (6.28 * r0));
    }
    g.computeVertexNormals();
    const T = new THREE.Matrix4().compose(
      A.clone().add(C).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), C.clone().sub(A).normalize()),
      new THREE.Vector3(1, 1, 1),
    );
    const put = (h, w) => {
      h.applyMatrix4(T);
      if (w.normalMap) h.computeTangents();
      add(prep(h), w);
    };
    put(g, charred ? burnt : bark);
    if (!charred) for (const s of [-1, 1]) put(new THREE.CircleGeometry((s > 0 ? r1 : r0) * 0.985, 48).rotateX((-s * Math.PI) / 2).translate(0, (s * L) / 2, 0), cut);
  };
}

/** the fire place at [x, y, z]: bare wet ground, embers, charred wood leaning together, a ring of twelve stones */
export function firePlace(add, [fx, fy, fz], trunk = rounds(add), seed = 9) {
  const q = rnd(seed),
    hot = emberMap(),
    stone = M({ map: stoneMap(), roughness: 0.75 }),
    embers = M({ map: hot, roughness: 1, emissive: lin(1, 1, 1), emissiveMap: hot, emissiveIntensity: 1.6 });
  const wetGround = M({ color: lin(0.06, 0.034, 0.02), roughness: 0.7 });
  const pan = new THREE.CircleGeometry(0.44, 60).rotateX(-Math.PI / 2),
    p = pan.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      s = 1 + 0.12 * Math.sin(a * 3) + 0.08 * Math.sin(a * 5 + 1);
    p.setX(i, p.getX(i) * s);
    p.setZ(i, p.getZ(i) * s);
  }
  add(prep(pan.translate(fx, fy - 0.022, fz)), wetGround);
  const bed = new THREE.SphereGeometry(1, 40, 14, 0, 6.2832, 0, Math.PI / 2);
  bed.scale(0.25, 0.045, 0.25);
  const e = bed.attributes.position,
    eu = bed.attributes.uv;
  for (let i = 0; i < e.count; i++) {
    e.setY(i, e.getY(i) * (1 + 0.5 * n2(e.getX(i) * 22, e.getZ(i) * 22)));
    eu.setXY(i, 0.5 + e.getX(i) * 2, 0.5 + e.getZ(i) * 2);
  }
  bed.computeVertexNormals();
  add(prep(bed.translate(fx, fy - 0.022, fz)), embers);
  for (const [a, l] of [[0.2, 0.3], [1.5, 0.27], [2.7, 0.31], [3.9, 0.28], [5.1, 0.3]]) trunk([fx + Math.cos(a) * l, fy + 0.045, fz + Math.sin(a) * l], [fx + Math.cos(a) * 0.05, fy + 0.2, fz + Math.sin(a) * 0.05], 0.036, 0.028, true);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832 + 0.15 * q(),
      r = 0.055 + 0.022 * q(),
      g = new THREE.SphereGeometry(1, 40, 26),
      P = g.attributes.position;
    for (let k = 0; k < P.count; k++) {
      const v = new THREE.Vector3().fromBufferAttribute(P, k),
        s = 1 + 0.22 * n2(v.x * 1.3 + i * 5, v.y * 1.3 + v.z) + 0.05 * n2(v.x * 6, v.z * 6 + i);
      P.setXYZ(k, v.x * s * r * 1.2, v.y * s * r * 0.82, v.z * s * r);
    }
    const h = prep(g.rotateY(a * 3));
    h.computeVertexNormals();
    h.translate(fx + Math.cos(a) * 0.38, fy + r * 0.62, fz + Math.sin(a) * 0.38);
    add(h, stone);
  }
}
/** a soft heap of snow */
export function heap(add, m, { x, y, z, rx, rz, h, seed = 1 }) {
  const P = [],
    I = [],
    n = 60,
    k = 18;
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        q = j / k,
        R = q * (1 + 0.16 * n2(Math.cos(a) * 1.4 + seed, Math.sin(a) * 1.4)),
        X = Math.cos(a) * R,
        Z = Math.sin(a) * R;
      P.push(x + X * rx, y + h * Math.pow(Math.cos((q * Math.PI) / 2), 0.7) * (1 + 0.3 * n2(X * 2.4 + seed, Z * 3.1)) - 0.004, z + Z * rz);
    }
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(I);
  g.computeVertexNormals();
  add(prep(g), m);
}
