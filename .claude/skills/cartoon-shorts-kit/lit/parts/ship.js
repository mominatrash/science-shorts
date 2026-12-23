/** A sailing ship at the quay or far out: hull, masts, yards, ropes, sails. */
import * as THREE from 'three';
import { prep, rope, spar } from '../engine/kit.js';

const V = THREE.Vector3;
/** level of the sea */
export const SEA = -1.7;

export function ship(add, m, x, z, L, ry, sails) {
  const G = new THREE.Matrix4().makeRotationY(ry).setPosition(x, SEA, z),
    put = (g, mt) => {
      g.applyMatrix4(G);
      return add(g, mt);
    };
  const B = L * 0.115,
    Hd = L * 0.095;
  // hull: stations from stern to bow, each a rounded section with sheer
  const ns = 40,
    nr = 16,
    pos = [],
    uv = [],
    idx = [],
    P = (u, v) => {
      const e = 2 * u - 1,
        w = B * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(Math.max(e, -0.93) * (e < 0 ? 0.97 : 1)), e < 0 ? 5 : 2.6)), 0.62),
        sh = Hd * (1 + 0.32 * e * e + (e > 0 ? 0.12 * e : 0.1)),
        y = -1.2 + (sh + 1.2) * v,
        b = w * (0.28 + 0.72 * Math.pow(v, 0.42)) * (1 - 0.07 * Math.max(0, v - 0.75) * 4);
      return [b, y, -((e * L) / 2 + (e > 0.6 ? (e - 0.6) * v * L * 0.1 : 0))];
    };
  for (const sd of [-1, 1]) {
    const b0 = pos.length / 3;
    for (let i = 0; i <= ns; i++)
      for (let j = 0; j <= nr; j++) {
        const [p, y, q] = P(i / ns, j / nr);
        pos.push(sd * p, y, q);
        uv.push(((i / ns) * L) / 2.4, ((j / nr) * (Hd + 1.2)) / 2.4);
      }
    for (let i = 0; i < ns; i++)
      for (let j = 0; j < nr; j++) {
        const a = b0 + i * (nr + 1) + j,
          c = a + nr + 1;
        sd > 0 ? idx.push(a, c, a + 1, a + 1, c, c + 1) : idx.push(a, a + 1, c, a + 1, c + 1, c);
      }
  }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  hg.setIndex(idx);
  hg.computeVertexNormals();
  put(prep(hg), m.hull);
  for (const [v0, v1, mt, o] of [
    [0.8, 0.9, m.cream, 0.03],
    [0.955, 1.0, m.gold, 0.07],
    [0.7, 0.725, m.gold, 0.05],
  ]) {
    const p = [],
      ix = [];
    for (const sd of [-1, 1]) {
      const b0 = p.length / 3;
      for (let i = 0; i <= ns; i++)
        for (const v of [v0, v1]) {
          const [a, y, q] = P(i / ns, v);
          p.push(sd * (a + o), y, q);
        }
      for (let i = 0; i < ns; i++) {
        const a = b0 + i * 2;
        ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    put(g, mt);
  }
  {
    const p = [],
      ix = [];
    for (let i = 0; i <= ns; i++) {
      const [a, y, q] = P(i / ns, 0.93);
      p.push(-a, y, q, a, y, q);
      if (i < ns) {
        const k = 2 * i;
        ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    put(g, m.deck);
  }
  for (let k = 0; k < 9; k++)
    for (const sd of [-1, 1]) {
      const [a, y, q] = P(0.2 + k * 0.07, 0.85),
        g = new THREE.BoxGeometry(0.12, Hd * 0.1, 0.75);
      g.translate(sd * (a + 0.02), y, q);
      put(g, m.dark);
    }
  const dk = Hd * 1.0,
    M3 = [
      [-0.27, 0.8],
      [0.02, 1],
      [0.27, 0.92],
    ];
  const T = [];
  for (const [f, k] of M3) {
    const z0 = -f * L,
      H = L * 0.66 * k,
      a = new V(0, dk - 1, z0),
      b = new V(0, dk + H, z0 + H * 0.03);
    T.push([a, b, H, k, z0]);
    put(spar(a, new V(0, dk + H * 0.5, z0 + H * 0.015), 0.3 * k, 0.24 * k), m.mast);
    put(spar(new V(0, dk + H * 0.44, z0 + H * 0.013 - 0.2), b, 0.19 * k, 0.07), m.mast);
    {
      const g = new THREE.CylinderGeometry(0.9 * k, 0.7 * k, 0.16, 16);
      g.translate(0, dk + H * 0.45, z0);
      put(g, m.mast);
    }
    [
      [0.2, 0.3, 0.27],
      [0.47, 0.255, 0.245],
      [0.72, 0.2, 0.2],
    ].forEach(([y, w, h], q) => {
      const yy = dk + H * (y + h),
        W = L * w * 0.62 * k,
        zz = z0 - 0.35;
      const yr = new THREE.CylinderGeometry(0.11 * k, 0.11 * k, W * 2.1, 8);
      yr.rotateZ(Math.PI / 2);
      yr.translate(0, yy, zz);
      put(yr, m.mast);
      const st = sails[(q + Math.round(f * 10) + 9) % sails.length];
      if (st) {
        const nx = 26,
          ny = 20,
          p = [],
          u = [],
          ix = [],
          wb = W * 1.12,
          hh = H * h * 0.93;
        for (let j = 0; j <= ny; j++)
          for (let i = 0; i <= nx; i++) {
            const s = (i / nx) * 2 - 1,
              t = j / ny,
              w2 = W + (wb - W) * t,
              bel = (1 - s * s) * Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.05)) * hh * 0.2;
            p.push(
              s * w2,
              yy - 0.1 - hh * t + (1 - s * s) * hh * 0.06 * t * t * 1,
              zz - 0.12 - bel - 0.05 * Math.sin(s * 9 + t * 4) * t,
            );
            u.push((s * w2) / 3, (-hh * t) / 3);
          }
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const a = j * (nx + 1) + i;
            ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
          }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
        g.setIndex(ix);
        g.computeVertexNormals();
        put(g, m.sail);
      } else {
        const p = [];
        for (let i = 0; i <= 40; i++) {
          const s = (i / 40) * 2 - 1;
          p.push(new V(s * W * 0.95, yy - 0.24 - 0.07 * Math.abs(Math.sin(s * 13)), zz - 0.1));
        }
        const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 90, 0.21 * k, 9);
        put(g, m.furl);
      }
    });
    // shrouds with ratlines
    for (const sd of [-1, 1]) {
      const top = new V(0, dk + H * 0.45, z0),
        ft = [];
      for (let r = 0; r < 6; r++) {
        const c = new V(sd * B * 0.98, dk + 0.1, z0 + 0.4 + r * 0.55);
        ft.push(c);
        put(rope(c, top, 0, 0.022, 1), m.rope);
      }
      for (let r = 1; r < 22; r++) {
        const t = r / 23,
          a = new V().lerpVectors(ft[0], top, t),
          b = new V().lerpVectors(ft[5], top, t);
        put(rope(a, b, 0.02, 0.012, 1), m.rope);
      }
      put(rope(new V(sd * B * 0.8, dk, z0 + 4.6), b, 0, 0.02, 1), m.rope);
    }
  }
  const bow = new V(0, dk + Hd * 0.35, -L * 0.53),
    tip = new V(0, dk + Hd * 1.5, -L * 0.74);
  put(spar(bow, tip, 0.24, 0.09), m.mast);
  for (let i = 0; i < 3; i++)
    for (const q of [1, 0.72, 0.47]) {
      const t = T[i][1].clone().lerp(T[i][0], 1 - q),
        e = i == 2 ? tip.clone().lerp(bow, 1 - q) : T[i + 1][0].clone().lerp(T[i + 1][1], q * 0.35 + 0.1);
      put(rope(t, e, 0.05, 0.02, 3), m.rope);
    }
  {
    const g = new THREE.PlaneGeometry(2.2, 1.3, 10, 3),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.13 * Math.sin(p.getX(i) * 3.2) * (1 + p.getX(i) / 2));
    g.rotateY(Math.PI / 2);
    g.translate(0.0, dk + L * 0.61, -0.02 * L + 1.6);
    put(g, m.flag);
  }
}
