/**
 * Ready-made objects (CC0 and CC BY: credit them, see the scene's objects/CREDITS.md), packed for a scene by textures/props.mjs: few triangles, all their pictures on shared sheets.
 *   const P = await props('volcano');            the scene's pub/props/props.json, props.dat, props_0_d.jpg …
 *   P.put(B, 'ocean_buoy', [x, y, z], [0, 1, 0], 1, { sub: /ring/, foot: true, tint: '#2d5f8f' })
 * sub / not: only the parts with such names / without them. tint: a colour, or colours by material: { BodyPaint: '#a33' }
 * Objects far from every camera use coarser versions (objects/far.mjs makes them): tell where the camera passes with
 * seenFrom(KEYS) before the scene is built. For a group that travels, set B.near = the nearest it comes to the camera, in metres.
 * `foot` (default) stands the object's lowest point at y and its middle at x, z.
 */
import * as THREE from 'three';
import { M, lin, tex, v2 } from '../engine/kit.js';

let eyes = null;
/** the camera's keys [seconds, eye, look, ...]: from now on objects are as fine as these places need */
export const seenFrom = (keys) => {
  eyes = keys.flatMap((k, i) => {
    const to = keys[i + 1]?.[1] ?? k[1],
      n = Math.max(1, Math.ceil(Math.hypot(...to.map((v, c) => v - k[1][c])) / 1.5));
    return Array.from({ length: n }, (_, j) => new THREE.Vector3(...k[1].map((v, c) => v + ((to[c] - v) * j) / n)));
  });
};
const FINE = 0.12, // triangles for each pixel the object covers in the picture
  TALL = 1400; // pixels a thing of 1 m has from 1 m away

export async function props(where = 'props') {
  const [list, data, far, farData] = await Promise.all([
      fetch(`${where}/props.json`).then((r) => r.json()),
      fetch(`${where}/props.dat`).then((r) => r.arrayBuffer()),
      fetch(`${where}/props_far.json`).then((r) => (r.ok ? r.json() : {})),
      fetch(`${where}/props_far.dat`).then((r) => (r.ok ? r.arrayBuffer() : new ArrayBuffer(0))),
    ]),
    J = new Uint32Array(farData),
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
  /** how coarse an object may be, seen from `d` metres: 0 as packed, 1, 2, ... coarser */
  const level = (name, d, s) => {
    const m = list.models[name],
      steps = far[name] ?? [],
      px = (Math.hypot(...m.box[1].map((v, k) => v - m.box[0][k])) * s * TALL) / Math.max(d, 0.1),
      want = FINE * px * px;
    let l = steps.length;
    while (l > 0 && steps[l - 1].n < want) l--;
    return l;
  };
  /** the parts of an object: [geometry, sheet]; its lowest point at 0 and its middle at 0, 0 when `foot` */
  const shape = (name, o = {}, l = 0) => {
    const m = list.models[name];
    if (!m) throw new Error('no object named ' + name);
    const k = name + (o.sub ?? '') + (o.not ?? '') + (o.foot ?? true) + l;
    if (shapes.has(k)) return shapes.get(k);
    const box = new THREE.Box3(),
      out = [];
    for (const [q, p] of m.parts.entries()) {
      if ((o.sub && !o.sub.test(p.sub ?? '')) || (o.not && o.not.test(`${p.sub ?? ''} ${p.mat ?? ''}`))) continue;
      // the measure is taken from all points, so a coarser one stands exactly where the fine one would
      const v = new THREE.Vector3();
      for (let i = 0; i < p.n; i++) box.expandByPoint(v.fromArray(F, (p.v + i) * 8));
      const [from, n] = l ? far[name][l - 1].parts[q] : [p.i, p.k],
        ix = (l ? J : I).subarray(from, from + n);
      if (!n) continue;
      const g = new THREE.BufferGeometry(),
        P = new Float32Array(n * 3),
        N = new Float32Array(n * 3),
        U = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const a = (p.v + ix[i]) * 8;
        P.set(F.subarray(a, a + 3), i * 3);
        N.set(F.subarray(a + 3, a + 6), i * 3);
        U.set(F.subarray(a + 6, a + 8), i * 2);
      }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      out.push([g, p.page, p.mat ?? '']);
    }
    if (!out.length) throw new Error(`${name} has no part ${o.sub}: ${m.parts.map((p) => p.sub).join(', ')}`);
    if (o.foot ?? true) for (const [g] of out) g.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    out.size = box.getSize(new THREE.Vector3());
    shapes.set(k, out);
    return out;
  };
  const spot = new THREE.Vector3();
  return {
    list,
    shape,
    look,
    put(B, name, at = [0, 0, 0], rot = [0, 0, 0], s = 1, o = {}) {
      let d = B.near ?? 0;
      if (eyes && !B.near) {
        spot.set(...at).applyMatrix4(B.base);
        d = Math.sqrt(eyes.reduce((a, e) => Math.min(a, e.distanceToSquared(spot)), 1e9));
        const b = list.models[name].box;
        d = Math.max(0, d - 0.5 * Math.hypot(b[1][0] - b[0][0], b[1][2] - b[0][2])); // its near side
      }
      const L = shape(name, o, level(name, d, typeof s === 'number' ? s : Math.max(...s)));
      if (globalThis.COUNT) (globalThis.COUNT[name] ??= [0, 0]), COUNT[name][0]++, (COUNT[name][1] += L.reduce((a, [g]) => a + g.attributes.position.count / 3, 0));
      for (const [g, page, mat] of L) B.put(g, look(page, typeof o.tint === 'object' ? o.tint[mat] : o.tint), at, rot, s);
      return L.size;
    },
  };
}
