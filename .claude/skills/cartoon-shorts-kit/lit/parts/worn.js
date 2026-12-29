/**
 * Paint that has been outside for years, for machines, boats, doors: uneven colour, chips down to primer and rust, runs, dust, scratches.
 *   const m = worn('#f0ac22', { chips: 0.5, dirt: 0.5, seed: 3 });   B.put(boxed(geometry), m);
 * `boxed` lays the picture over any shape from its three sides, in metres; one tile is `tile` metres (1.6). Without a picture of its own,
 * a shape with one flat colour looks like plastic: this is what makes it a thing that has worked.
 */
import * as THREE from 'three';
import { M } from '../engine/kit.js';

const N = 768;
const hash = (x, y, s) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** noise 0..1 that repeats after `p` cells */
const noise = (x, y, p, s) => {
  const [i, j] = [Math.floor(x), Math.floor(y)],
    [f, g] = [x - i, y - j],
    w = (a) => a * a * (3 - 2 * a),
    h = (a, b) => hash(((a % p) + p) % p, ((b % p) + p) % p, s),
    [u, v] = [w(f), w(g)];
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
};
const step = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const made = new Map();
export function worn(colour, { chips = 0.4, dirt = 0.4, seed = 1, rough = 0.36, metal = 0, under = '#5d3520', dust = '#6d6257', clear = 0 } = {}) {
  const key = [colour, chips, dirt, seed, rough, metal, under, dust, clear].join();
  if (made.has(key)) return made.get(key);
  const canvas = () => Object.assign(document.createElement('canvas'), { width: N, height: N }),
    [a, b, h] = [canvas(), canvas(), new Float32Array(N * N)],
    [A, R] = [a.getContext('2d').createImageData(N, N), b.getContext('2d').createImageData(N, N)],
    bytes = (c) => new THREE.Color(c).convertLinearToSRGB().toArray().map((v) => v * 255),
    [C, U, D] = [bytes(colour), bytes(under), bytes(dust)];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const [u, v] = [x / N, y / N],
        n = (f, s, g = f) => noise(u * f, v * g, f, seed + s),
        big = n(4, 1) * 0.6 + n(9, 2) * 0.4,
        mid = n(24, 3) * 0.6 + n(61, 4) * 0.4,
        fine = n(150, 5) * 0.5 + n(330, 6) * 0.5,
        // chips come in groups, with ragged rims
        chip = step(0.03, 0, 1.02 - 0.42 * chips * step(0.35, 0.85, big) - (0.55 * mid + 0.3 * fine + 0.33 * n(12, 7))),
        rim = step(0.1, 0, 1.02 - 0.42 * chips * step(0.35, 0.85, big) - (0.55 * mid + 0.3 * fine + 0.33 * n(12, 7))) - chip,
        runs = step(0.6, 0.95, n(70, 8, 4)) * step(0.3, 0.8, n(6, 9)),
        film = Math.min(1, dirt * (0.75 * step(0.4, 0.9, n(5, 10) * 0.6 + mid * 0.4) + 0.6 * runs + 0.25 * fine)),
        scratch = step(0.955, 0.99, n(4, 11, 420)) * step(0.5, 0.8, n(7, 12)),
        tone = 0.93 + 0.1 * big + 0.05 * (fine - 0.5),
        i = (y * N + x) * 4;
      for (let k = 0; k < 3; k++) {
        let c = C[k] * tone * (1 + 0.12 * rim + 0.12 * scratch);
        c += (D[k] - c) * 0.72 * film;
        c += (U[k] * (0.65 + 0.7 * fine) - c) * chip;
        A.data[i + k] = c;
      }
      const r = Math.min(1, rough + 0.1 * (mid - 0.5) + 0.42 * film + 0.45 * chip + 0.1 * scratch);
      R.data[i] = 255;
      R.data[i + 1] = r * 255;
      R.data[i + 2] = metal * (1 - 0.8 * film) * (1 - chip) * 255;
      A.data[i + 3] = R.data[i + 3] = 255;
      h[y * N + x] = -0.9 * chip + 0.25 * film * fine + 0.06 * n(40, 13) - 0.2 * scratch;
    }
  a.getContext('2d').putImageData(A, 0, 0);
  b.getContext('2d').putImageData(R, 0, 0);
  const n = canvas(),
    L = n.getContext('2d').createImageData(N, N),
    at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const [dx, dy] = [(at(x - 1, y) - at(x + 1, y)) * 1.1, (at(x, y + 1) - at(x, y - 1)) * 1.1],
        l = Math.hypot(dx, dy, 1),
        i = (y * N + x) * 4;
      L.data.set([(dx / l) * 127 + 128, (dy / l) * 127 + 128, (1 / l) * 127 + 128, 255], i);
    }
  n.getContext('2d').putImageData(L, 0, 0);
  const T = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const rm = T(b),
    m = M({ map: T(a, true), roughnessMap: rm, metalnessMap: rm, normalMap: T(n), roughness: 1, metalness: 1, clearcoat: clear, clearcoatRoughness: 0.2 });
  made.set(key, m);
  return m;
}
/** the picture laid on from the side each face looks to, one tile = `tile` metres; `s`: the size it is put at */
export function boxed(g, tile = 1.6, s = 1) {
  const q = g.index ? g.toNonIndexed() : g.clone(),
    p = q.attributes.position,
    uv = new Float32Array(p.count * 2),
    [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    const f = b.cross(c),
      [x, y, z] = [Math.abs(f.x), Math.abs(f.y), Math.abs(f.z)];
    for (let k = i; k < i + 3; k++) {
      const [X, Y, Z] = [p.getX(k), p.getY(k), p.getZ(k)],
        [u, v] = x > y && x > z ? [Z, Y] : y > z ? [X, Z] : [X, Y];
      uv[k * 2] = (u * s) / tile;
      uv[k * 2 + 1] = (v * s) / tile;
    }
  }
  q.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return q;
}
