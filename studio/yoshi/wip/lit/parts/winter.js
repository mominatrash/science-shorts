/** Winter outside: firs whose boughs carry needles and snow, a field of drifted and trodden snow with its own grain. */
import * as THREE from 'three';
import { M, n2, prep, rnd, ss, v2 } from '../engine/kit.js';

const V = THREE.Vector3;

/** the grain of old snow: a normal map that repeats without a seam; one tile is `metres` wide */
export function snowGrain(metres = 1.6, k = 0.55) {
  const N = 1024,
    c = document.createElement('canvas'),
    x = c.getContext('2d'),
    d = x.createImageData(N, N),
    H = new Float32Array(N * N);
  // noise whose lattice closes on itself: n2 repeats after 256 cells
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const u = i / N,
        v = j / N,
        wrap = (f, s) => {
          const a = n2(u * f + s, v * f + s),
            b = n2((u - 1) * f + s, v * f + s),
            e = n2(u * f + s, (v - 1) * f + s),
            g = n2((u - 1) * f + s, (v - 1) * f + s),
            p = ss(0.75, 1, u),
            q = ss(0.75, 1, v);
          return (a * (1 - p) + b * p) * (1 - q) + (e * (1 - p) + g * p) * q;
        };
      H[j * N + i] = 1.5 * wrap(9, 3) + 0.8 * wrap(27, 11) + 0.55 * Math.max(0, wrap(90, 5)) + 0.5 * wrap(220, 31);
    }
  const at = (i, j) => H[((j + N) % N) * N + ((i + N) % N)];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = -(at(i + 1, j) - at(i - 1, j)) * k,
        b = (at(i, j + 1) - at(i, j - 1)) * k,
        l = Math.hypot(a, b, 1);
      d.data.set([((a / l) * 0.5 + 0.5) * 255, ((b / l) * 0.5 + 0.5) * 255, ((1 / l) * 0.5 + 0.5) * 255, 255], (j * N + i) * 4);
    }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / metres, 1 / metres);
  t.updateMatrix();
  return t;
}

/** a grid over [x0, x1] x [z0, z1] with the height h(x, z); uv in metres */
export function terrain([x0, x1], [z0, z1], cell, h) {
  const nx = Math.round((x1 - x0) / cell),
    nz = Math.round((z1 - z0) / cell),
    P = new Float32Array((nx + 1) * (nz + 1) * 3),
    U = new Float32Array((nx + 1) * (nz + 1) * 2),
    I = new Uint32Array(nx * nz * 6);
  let p = 0,
    u = 0,
    q = 0;
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx,
        z = z1 - ((z1 - z0) * j) / nz;
      P[p++] = x;
      P[p++] = h(x, z);
      P[p++] = z;
      U[u++] = x;
      U[u++] = z;
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      I.set([a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1], q);
      q += 6;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeVertexNormals();
  return prep(g);
}

/** a print of a foot at (x, z), pointing along a: how deep the snow is pressed there, with the rim it throws up */
export const print = (x, z, a, long, wide, deep) => (X, Z) => {
  const dx = X - x,
    dz = Z - z;
  if (Math.abs(dx) > 0.3 || Math.abs(dz) > 0.3) return 0;
  const f = (dx * Math.sin(a) + dz * Math.cos(a)) / long,
    s = (dx * Math.cos(a) - dz * Math.sin(a)) / (wide * (1 + 0.18 * f)),
    r = Math.hypot(f, s);
  return -deep * ss(1.08, 0.72, r) + deep * 0.22 * ss(1.55, 1.2, r) * ss(0.95, 1.12, r);
};

/** a wood of firs: tree(x, y, z, size), then done(add) */
export class Firs {
  constructor(snow, seed = 5) {
    this.r = rnd(seed);
    this.snow = snow;
    this.green = [[], [], []]; // positions, normals, colours
    this.white = [[], []];
    this.bark = [];
  }
  #tri(list, a, b, c, n, col) {
    for (const [i, p] of [a, b, c].entries()) {
      list[0].push(...p);
      list[1].push(...n);
      if (col) list[2].push(...col[i], 1);
    }
  }
  tree(x, y, z, k = 1, rows = 18) {
    const { r } = this,
      H = 3.35 * k,
      trunk = new THREE.CylinderGeometry(0.02 * k, 0.1 * k, H, 10);
    trunk.translate(x, y + H / 2, z);
    this.bark.push(trunk.toNonIndexed());
    for (let q = 0; q < rows; q++) {
      const u = q / (rows - 1),
        L = k * (1.0 * (1 - u) ** 0.86 + 0.1),
        h = y + k * (0.62 + 2.62 * u ** 0.94),
        n = Math.max(6, Math.round(14 - 7 * u));
      for (let i = 0; i < n; i++) {
        const a = ((i + (q % 2) / 2 + 0.4 * (r() - 0.5)) / n) * 6.2832;
        this.#bough([x, h + 0.05 * k * (r() - 0.5), z], a, L * (0.84 + 0.3 * r()), 0.42 - 0.75 * u + 0.14 * (r() - 0.5), k);
      }
    }
    // the tip
    for (let i = 0; i < 5; i++) this.#bough([x, y + 3.2 * k, z], i * 1.257, 0.13 * k, -1.1, k);
  }
  /** one bough: twigs left and right of a drooping stem, each a tuft of needles, and the snow that lies on it */
  #bough([x, y, z], a, L, droop, k) {
    const { r } = this,
      out = new V(Math.sin(a), 0, Math.cos(a)),
      side = new V(out.z, 0, -out.x),
      up = new V(0, 1, 0),
      m = Math.max(4, Math.round((L / k) * 11)),
      stem = (u) => out.clone().multiplyScalar(L * u).add(new V(x, y - L * (Math.sin(droop) * u + 0.22 * u * u - 0.16 * u ** 4), z)),
      arr = (v) => [v.x, v.y, v.z];
    const tuft = (from, dir, l, w) => {
      // a blade with teeth: needles seen from any side, two crossed
      const d = dir.clone().normalize(),
        teeth = 4;
      for (const across of [new V().crossVectors(up, d).normalize(), new V().crossVectors(up, d).normalize().multiplyScalar(0.45).addScaledVector(up, 0.8)]) {
        const nn = new V().crossVectors(d, across).normalize();
        if (nn.y < 0) nn.negate();
        nn.addScaledVector(d, 0.35).normalize();
        for (let t = 0; t < teeth; t++)
          for (const s of [-1, 1]) {
            const b = from.clone().addScaledVector(d, (l * t) / teeth),
              e = from.clone().addScaledVector(d, (l * (t + 0.95)) / teeth),
              q = w * (1 - 0.55 * (t / teeth)) * (0.8 + 0.4 * r()),
              tip = e.clone().addScaledVector(d, l * 0.12).addScaledVector(across, s * q).addScaledVector(up, -0.25 * q),
              g = 0.62 + 0.3 * (t / teeth) + 0.2 * r();
            this.#tri(this.green, arr(b), arr(e), arr(tip), arr(nn), [[g * 0.55, g * 0.55, g * 0.6], [g * 0.8, g * 0.8, g * 0.8], [g * 1.25, g * 1.2, g]]);
          }
      }
    };
    for (let i = 1; i <= m; i++) {
      const u = i / m,
        p = stem(u * 0.96),
        w = L * 0.36 * (1 - 0.72 * u) * (0.5 + 0.5 * ss(0, 0.3, u)) + 0.05 * k;
      for (const s of [-1, 1]) {
        const dir = side.clone().multiplyScalar(s).addScaledVector(out, 0.75 + 0.35 * r()).addScaledVector(up, -0.18 - 0.2 * r());
        tuft(p, dir, w * (0.9 + 0.3 * r()), 0.055 * k + w * 0.13);
      }
    }
    tuft(stem(0.9), out.clone().addScaledVector(up, -0.35), 0.15 * L + 0.05 * k, 0.06 * k);
    // snow: a soft loaf on the outer half, now and then none
    if (r() < 0.2) return;
    const c = stem(0.62),
      e = stem(0.95).sub(stem(0.35)),
      len = (e.length() / 2) * (0.85 + 0.3 * r()),
      wide = L * (0.17 + 0.07 * r()),
      g = new THREE.SphereGeometry(1, 14, 9),
      P = g.attributes.position,
      seed = r() * 50;
    for (let i = 0; i < P.count; i++) {
      const s = 1 + 0.32 * n2(P.getX(i) * 1.7 + seed, P.getZ(i) * 1.7 + P.getY(i));
      P.setXYZ(i, P.getX(i) * s * wide, P.getY(i) * (P.getY(i) > 0 ? 0.05 : 0.018) * (k + L) * s, P.getZ(i) * s * len);
    }
    g.computeVertexNormals();
    const o = new THREE.Object3D();
    o.position.copy(c).addScaledVector(up, 0.022 * k);
    o.lookAt(c.clone().add(e).addScaledVector(up, 0.022 * k));
    o.updateMatrix();
    const f = g.applyMatrix4(o.matrix).toNonIndexed();
    for (const v of f.attributes.position.array) this.white[0].push(v);
    for (const v of f.attributes.normal.array) this.white[1].push(v);
  }
  done(add, dark) {
    const make = ([P, N, C]) => {
      const g = new THREE.BufferGeometry(),
        n = P.length / 3,
        U = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        U[2 * i] = P[3 * i] + 0.3 * P[3 * i + 1];
        U[2 * i + 1] = P[3 * i + 2] + 0.7 * P[3 * i + 1];
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      return prep(g);
    };
    add(make(this.green), M({ color: new THREE.Color('#2f7a4e'), roughness: 0.62, vertexColors: true }));
    add(make(this.white), this.snow);
    for (const b of this.bark) {
      b.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(b.attributes.position.count * 4).fill(1), 4));
      add(prep(b), dark);
    }
  }
}
/** the material of snow: bright, soft, with its grain */
export const snowStuff = (colour = '#dce6f2', grain = snowGrain()) => M({ color: new THREE.Color(colour), roughness: 0.62, normalMap: grain, normalScale: v2(0.8) });
