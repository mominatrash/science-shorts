/** Small tools every part of a scene shares: textures, materials, noise, mapping, merging, and a builder for things made of many pieces. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const V = THREE.Vector3;
const loader = new THREE.TextureLoader();

/** a texture from pub/tex; srgb = 1 for colour, 0 for normal and roughness maps */
export const tex = async (f, srgb, rep = 1, rep2) => {
  const t = await loader.loadAsync('tex/' + f);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep2 ?? rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.updateMatrix();
  return t;
};
/** a colour in linear light */
export const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
/** a physical material; its `name` decides how the renderer treats it (see engine/render.js) */
export const M = (o) => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...o });
export const v2 = (a) => new THREE.Vector2(a, a);

// ---------- noise ----------
const P = new Uint8Array(512);
{
  let s = 1234567;
  const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const a = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  for (let i = 0; i < 512; i++) P[i] = a[i & 255];
}
const G = (h, x, y) => {
    const a = (h & 15) * 0.3927;
    return Math.cos(a) * x + Math.sin(a) * y;
  },
  F = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** smooth noise in the plane, about -1..1 */
export const n2 = (x, y) => {
  const X = Math.floor(x),
    Y = Math.floor(y);
  x -= X;
  y -= Y;
  const a = P[X & 255] + (Y & 255),
    b = P[(X + 1) & 255] + (Y & 255),
    u = F(x),
    v = F(y);
  const l = (p, q, t) => p + (q - p) * t;
  return 1.5 * l(l(G(P[a], x, y), G(P[b], x - 1, y), u), l(G(P[a + 1], x, y - 1), G(P[b + 1], x - 1, y - 1), u), v);
};
/** a repeatable random generator */
export const rnd = (sd) => () => {
  sd = (sd + 0x6d2b79f5) | 0;
  let t = Math.imul(sd ^ (sd >>> 15), 1 | sd);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** smooth step from a to b */
export const ss = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

// ---------- geometry ----------
/** world-space box projection: uv in metres and matching tangents */
export function boxUV(g) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position,
    n = g.attributes.normal,
    c = p.count,
    uv = new Float32Array(c * 2),
    tg = new Float32Array(c * 4);
  const N = new V(),
    T = new V(),
    B = new V(),
    C = new V(),
    a = new V();
  for (let i = 0; i < c; i += 3) {
    N.set(0, 0, 0);
    for (let k = 0; k < 3; k++) N.add(a.fromBufferAttribute(n, i + k));
    const x = Math.abs(N.x),
      y = Math.abs(N.y),
      z = Math.abs(N.z);
    const ax = x >= y && x >= z ? 0 : y >= z ? 1 : 2;
    for (let k = 0; k < 3; k++) {
      const j = i + k;
      const P = [p.getX(j), p.getY(j), p.getZ(j)];
      if (ax == 0) {
        uv[2 * j] = P[2];
        uv[2 * j + 1] = P[1];
        T.set(0, 0, 1);
        B.set(0, 1, 0);
      } else if (ax == 1) {
        uv[2 * j] = P[0];
        uv[2 * j + 1] = P[2];
        T.set(1, 0, 0);
        B.set(0, 0, 1);
      } else {
        uv[2 * j] = P[0];
        uv[2 * j + 1] = P[1];
        T.set(1, 0, 0);
        B.set(0, 1, 0);
      }
      a.fromBufferAttribute(n, j).normalize();
      T.addScaledVector(a, -T.dot(a)).normalize();
      const w = C.crossVectors(a, T).dot(B) < 0 ? -1 : 1;
      tg.set([T.x, T.y, T.z, w], 4 * j);
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('tangent', new THREE.BufferAttribute(tg, 4));
  return g;
}
/** walls keep one scale whatever they were built from */
export function flatUV(g) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i)),
      z = Math.abs(n.getZ(i));
    y > x && y > z
      ? u.setXY(i, p.getX(i), p.getZ(i))
      : x >= z
        ? u.setXY(i, -p.getZ(i), p.getY(i))
        : u.setXY(i, p.getX(i), p.getY(i));
  }
}
/** one mesh out of many small ones that share a material */
export function merge(L) {
  const o = new THREE.BufferGeometry(),
    A = {};
  L = L.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const k of Object.keys(L[0].attributes)) {
    const z = L[0].attributes[k].itemSize,
      n = L.reduce((a, g) => a + g.attributes[k].array.length, 0),
      F = new Float32Array(n);
    let q = 0;
    for (const g of L) {
      F.set(g.attributes[k].array, q);
      q += g.attributes[k].array.length;
    }
    o.setAttribute(k, new THREE.BufferAttribute(F, z));
  }
  return [o];
}
/** gives a geometry the index and tangents that normal maps need */
export const prep = (g) => {
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  if (!g.attributes.tangent) g.computeTangents();
  return g;
};
/** a hanging rope from a to b */
export const rope = (a, b, sag, r, n = 14) => {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.push(new V().lerpVectors(a, b, t).add(new V(0, -sag * 4 * t * (1 - t), 0)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n, r, 5);
};
/** a tapering round bar from a to b */
export const spar = (a, b, r0, r1) => {
  const d = new V().subVectors(b, a),
    g = new THREE.CylinderGeometry(r1, r0, d.length(), 10);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
};
export const canvasTex = (cv) => {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
/** a box with rounded edges */
export const roundedBox = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * 0.25));

/**
 * Merges many pieces into one mesh per material.
 *   const A = new Builder();
 *   A.box(...); A.cyl(...); A.at([x, y, z], [0, ry, 0], 1, () => A.box(...));
 *   parent.add(A.done());
 */
export class Builder {
  batches = new Map();
  spot = new THREE.Object3D();
  base = new THREE.Matrix4();

  #place(p, r, s) {
    this.spot.position.set(...p);
    this.spot.rotation.set(...r);
    if (typeof s === 'number') this.spot.scale.setScalar(s);
    else this.spot.scale.set(...s);
    this.spot.updateMatrix();
    return this.spot.matrix;
  }

  put(g, m, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const matrix = this.#place(p, r, s);
    const q = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
    if (!q.attributes.normal) q.computeVertexNormals();
    if (!q.attributes.uv)
      q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    q.clearGroups();
    q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.base, matrix));
    const list = this.batches.get(m);
    if (list) list.push(q);
    else this.batches.set(m, [q]);
    return this;
  }

  /** everything built inside fn stands at p, turned by r */
  at(p, r, s, fn) {
    const before = this.base.clone();
    this.base = before.clone().multiply(this.#place(p, r, s));
    fn();
    this.base = before;
    return this;
  }

  /** box with rounded edges (r = 0: sharp, for small or far pieces) */
  box(w, h, d, m, x = 0, y = 0, z = 0, r = 0.02, rot = [0, 0, 0]) {
    return this.put(r > 0 ? roundedBox(w, h, d, r) : new THREE.BoxGeometry(w, h, d), m, [x, y, z], rot);
  }

  /** cylinder along y; rot [0, 0, PI/2] lays it along x, [PI/2, 0, 0] along z; r2 = radius at the top */
  cyl(r, h, m, x = 0, y = 0, z = 0, rot = [0, 0, 0], n = 16, r2) {
    return this.put(new THREE.CylinderGeometry(r2 ?? r, r, h, n), m, [x, y, z], rot);
  }

  ball(r, m, x = 0, y = 0, z = 0, s = [1, 1, 1]) {
    return this.put(new THREE.SphereGeometry(r, 14, 10), m, [x, y, z], [0, 0, 0], s);
  }

  done() {
    const g = new THREE.Group();
    this.batches.forEach((list, m) => g.add(new THREE.Mesh(mergeGeometries(list, false), m)));
    this.batches.clear();
    return g;
  }
}
