/**
 * Ready-made objects (CC0 and CC BY: credit them, see the scene's objects/CREDITS.md), packed for a scene by textures/props.mjs: few triangles, all their pictures on shared sheets.
 *   const P = await props('volcano');            the scene's pub/props/props.json, props.dat, props_0_d.jpg …
 *   P.put(B, 'ocean_buoy', [x, y, z], [0, 1, 0], 1, { sub: /ring/, foot: true, tint: '#2d5f8f' })
 * sub / not: only the parts with such names / without them. tint: a colour, or colours by material: { BodyPaint: '#a33' }
 * `foot` (default) stands the object's lowest point at y and its middle at x, z.
 */
import * as THREE from 'three';
import { M, lin, tex, v2 } from '../engine/kit.js';

export async function props(where = 'props') {
  const [list, data] = await Promise.all([fetch(`${where}/props.json`).then((r) => r.json()), fetch(`${where}/props.dat`).then((r) => r.arrayBuffer())]),
    F = new Float32Array(data, 0, list.points * 8),
    I = new Uint32Array(data, list.points * 32, list.corners),
    sheets = await Promise.all(
      Array.from({ length: list.pages }, async (_, i) => {
        const [map, normalMap, arm] = await Promise.all([tex(`../${where}/props_${i}_d.jpg`, 1), tex(`../${where}/props_${i}_n.jpg`, 0), tex(`../${where}/props_${i}_r.jpg`, 0)]);
        for (const t of [map, normalMap, arm]) t.flipY = false;
        return { map, normalMap, roughnessMap: arm, metalnessMap: arm };
      }),
    ),
    looks = new Map(),
    glass = M({ color: lin(0.02, 0.03, 0.045), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }),
    shapes = new Map(),
    look = (page, tint = '') => {
      const k = page + tint;
      if (page < 0) return glass; // a car's windows
      if (!looks.has(k)) looks.set(k, M({ ...sheets[page], normalScale: v2(1), roughness: 1, metalness: 1, color: new THREE.Color(tint || '#ffffff') }));
      return looks.get(k);
    };
  /** the parts of an object: [geometry, sheet]; its lowest point at 0 and its middle at 0, 0 when `foot` */
  const shape = (name, o = {}) => {
    const m = list.models[name];
    if (!m) throw new Error('no object named ' + name);
    const k = name + (o.sub ?? '') + (o.not ?? '') + (o.foot ?? true);
    if (shapes.has(k)) return shapes.get(k);
    const box = new THREE.Box3(),
      out = [];
    for (const p of m.parts) {
      if ((o.sub && !o.sub.test(p.sub ?? '')) || (o.not && o.not.test(`${p.sub ?? ''} ${p.mat ?? ''}`))) continue;
      const g = new THREE.BufferGeometry(),
        P = new Float32Array(p.n * 3),
        N = new Float32Array(p.n * 3),
        U = new Float32Array(p.n * 2);
      for (let i = 0; i < p.n; i++) {
        const a = (p.v + i) * 8;
        P.set(F.subarray(a, a + 3), i * 3);
        N.set(F.subarray(a + 3, a + 6), i * 3);
        U.set(F.subarray(a + 6, a + 8), i * 2);
      }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      g.setIndex(Array.from(I.subarray(p.i, p.i + p.k)));
      g.computeBoundingBox();
      box.union(g.boundingBox);
      out.push([g, p.page, p.mat ?? '']);
    }
    if (!out.length) throw new Error(`${name} has no part ${o.sub}: ${m.parts.map((p) => p.sub).join(', ')}`);
    if (o.foot ?? true) for (const [g] of out) g.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    out.size = box.getSize(new THREE.Vector3());
    shapes.set(k, out);
    return out;
  };
  return {
    list,
    shape,
    look,
    put(B, name, at = [0, 0, 0], rot = [0, 0, 0], s = 1, o = {}) {
      const L = shape(name, o);
      for (const [g, page, mat] of L) B.put(g, look(page, typeof o.tint === 'object' ? o.tint[mat] : o.tint), at, rot, s);
      return L.size;
    },
  };
}
