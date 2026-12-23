/** Outside: snow round the prison, a stony beach, the cold sea and mountains across the water. */
import * as THREE from 'three';
import { M, lin, n2, prep, rnd, ss, tex, v2 } from '../../engine/kit.js';
import { heap } from './cell.js';

const SEA = -1.5,
  LINE = 13.6; // where the sea begins (x)
/** height of the ground */
const ground = (x, z) => {
  const bay = LINE + 1.1 * n2(z * 0.13, 4) + 0.35 * n2(z * 0.6, 9),
    flat = -0.42 + 0.1 * n2(x * 0.5, z * 0.5) + 0.05 * n2(x * 1.6, z * 1.6);
  let y = flat + (SEA - 0.7 - flat) * ss(bay - 2.4, bay + 2.2, x);
  y += 0.9 * ss(6, 16, Math.abs(z - 24)) * (1 - ss(bay - 5, bay - 1, x)) * (0.5 + 0.5 * n2(x * 0.3, z * 0.2));
  return y;
};

export async function shore(add, B, m, o) {
  const r = rnd(77);
  // ---------- ground: snow, then wet pebbles ----------
  {
    const P = [],
      C = [],
      I = [],
      nx = 230,
      nz = 260,
      [x0, x1, z0, z1] = [6.36, 19, -4, 50];
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          v = j / nz,
          x = x0 + (x1 - x0) * u,
          z = z0 + (z1 - z0) * v,
          y = ground(x, z) + 0.02 * n2(x * 5, z * 5);
        P.push(x, y, z);
        // snow lies down to the reach of the waves
        const s = ss(SEA + 0.42, SEA + 0.62, y + 0.14 * n2(x * 2.2, z * 2.2) + 0.05 * n2(x * 9, z * 9)),
          g = 0.75 + 0.35 * n2(x * 7, z * 7) + 0.2 * n2(x * 21, z * 21),
          wet = 0.55 + 0.45 * ss(SEA + 0.05, SEA + 0.35, y);
        C.push(0.3 * g * wet * (1 - s) + 0.76 * s, 0.23 * g * wet * (1 - s) + 0.82 * s, 0.17 * g * wet * (1 - s) + 0.9 * s, 1);
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    g.setIndex(I);
    g.computeVertexNormals();
    add(prep(g), M({ vertexColors: true, roughness: 0.85 }));
  }
  // ---------- the sea, its foam at the edge ----------
  {
    const wn = await tex('water_n.png', 0, 1),
      g = new THREE.PlaneGeometry(3000, 3000);
    g.rotateX(-Math.PI / 2).translate(LINE + 1490, SEA, 24);
    const u = g.attributes.uv,
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 9, -p.getZ(i) / 9);
    const w = M({ color: lin(0.012, 0.1, 0.17), roughness: 0.09, ior: 1.33, normalMap: wn, normalScale: v2(0.55) });
    w.name = 'sea';
    add(prep(g), w);
    const foam = M({ color: lin(0.86, 0.92, 0.95), roughness: 0.7 });
    for (const [off, wide, seed] of [[0.05, 0.16, 3], [0.75, 0.09, 8], [1.7, 0.07, 15], [3.1, 0.06, 21]]) {
      const P = [],
        I = [],
        n = 900;
      for (let i = 0; i <= n; i++) {
        const z = 6 + (i / n) * 40,
          bay = LINE + 1.1 * n2(z * 0.13, 4) + 0.35 * n2(z * 0.6, 9) - 0.15 + off + 0.22 * n2(z * 0.5, seed) + 0.05 * n2(z * 3, seed),
          k = Math.max(0, wide * (0.75 + 0.9 * n2(z * 1.1, seed + 5) + 0.5 * n2(z * 5, seed)));
        P.push(bay - k, SEA + 0.012, z, bay + k, SEA + 0.012, z);
        if (i) I.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
      }
      const f = new THREE.BufferGeometry();
      f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      f.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
      f.setIndex(I);
      f.computeVertexNormals();
      add(prep(f), foam);
    }
  }
  // ---------- stones, caps of snow on them ----------
  {
    const stone = [lin(0.16, 0.14, 0.15), lin(0.24, 0.2, 0.18), lin(0.11, 0.11, 0.14)].map((c) => M({ color: c, roughness: 0.8 }));
    for (let k = 0; k < 90; k++) {
      const z = 10 + r() * 32,
        x = LINE - 1.6 + 3.2 * r() + 1.1 * n2(z * 0.13, 4),
        s = 0.07 + 0.42 * r() ** 4;
      const g = new THREE.IcosahedronGeometry(s, 3),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [a, b, c] = [p.getX(i) / s, p.getY(i) / s, p.getZ(i) / s],
          q = 1 + 0.22 * n2(a * 1.4 + k, b * 1.4 + c) + 0.08 * n2(a * 4 + k, c * 4 + b);
        p.setXYZ(i, a * s * q * 1.2, b * s * q * 0.72, c * s * q);
      }
      g.computeVertexNormals();
      const y = Math.max(ground(x, z), SEA - 0.1);
      B.put(g, stone[k % 3], [x, y + s * 0.2, z], [0, r() * 6, 0]);
      if (s > 0.14 && x < LINE + 0.6) heap(add, m.snow, { x, y: y + s * 0.66, z, rx: s * 0.8, rz: s * 0.7, h: s * 0.28, seed: k });
    }
  }
  // ---------- mountains across the water ----------
  {
    const P = [],
      C = [],
      I = [],
      nx = 260,
      ny = 26;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const a = -1.35 + (2.7 * i) / nx,
          v = j / ny,
          top = 26 + 34 * Math.max(0, n2(a * 3.1 + 2, 1)) + 15 * Math.abs(n2(a * 9, 5)) + 6 * n2(a * 25, 8),
          R = 620 + 130 * (v + 0.15 * n2(a * 20, v * 5)),
          y = SEA + top * v * (1 + 0.12 * n2(a * 40, v * 7));
        P.push(Math.cos(a) * R, y, 24 + Math.sin(a) * R);
        const s = ss(0.24, 0.5, v + 0.22 * n2(a * 46, v * 5) + 0.1 * n2(a * 120, v * 12));
        C.push(0.16 + 0.62 * s, 0.24 + 0.58 * s, 0.38 + 0.5 * s, 1);
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    g.setIndex(I);
    g.computeVertexNormals();
    add(prep(g), M({ vertexColors: true, roughness: 0.95 }));
  }
  // ---------- a fence towards the beach, half under snow ----------
  for (let z = 15; z < 34; z += 1.25) {
    if (Math.abs(z - 24) < 1.4) continue; // the gap before the window
    const x = 9.3 + 0.2 * n2(z, 2),
      y = ground(x, z),
      l = 1.0 + 0.2 * r();
    B.cyl(0.06, l, m.dark, x, y + l / 2 - 0.1, z, [0.1 * (r() - 0.5), 0, 0.12 * (r() - 0.5)], 10, 0.05);
    B.ball(0.085, m.snow, x, y + l - 0.1, z, [1, 0.7, 1]);
  }
}
