import * as THREE from 'three';
import { heroZ, seg, easeInOut } from './timeline';

// Solved from the reference (35° vfov): hat-top / feet / horizon measurements per key time.
// [t, camX, camY, camZ(rel. to hero z), tgtX, tgtY]
const K: [number, number, number, number, number, number][] = [
  [0, 0.0, 1.1, 3.75, 0.12, 0.9],
  [0.5, 0.0, 1.09, 3.92, 0.1, 0.89],
  [1.0, -0.1, 1.14, 4.3, -0.05, 0.92],
  [1.5, 0.0, 1.13, 4.15, 0.04, 0.94],
  [2.0, 0.04, 1.31, 4.85, 0.04, 1.3],
  [2.4, 0.22, 2.01, 6.8, 0.22, 1.99],
  [3.0, 0.18, 2.82, 8.91, 0.18, 2.43],
  [3.5, 0.18, 2.59, 8.58, 0.18, 2.21],
  [4.0, 0.31, 2.06, 7.47, 0.31, 1.76],
  [4.5, 0.13, 1.89, 6.59, 0.13, 1.6],
  [5.0, 0.02, 1.78, 6.05, 0.02, 1.52],
  [5.5, 0.02, 1.71, 5.75, 0.02, 1.46],
  [6.0, 0.07, 1.65, 5.47, 0.07, 1.41],
  [6.25, -0.0, 1.65, 5.47, -0.0, 1.41],
  [6.6, 0.49, 5.06, 15.04, 0.49, 3.75],
  [7.2, 0.56, 5.58, 17.16, 0.56, 4.12],
  [7.9, 0.76, 3.89, 13.23, 0.76, 3.14],
  [8.2, -0.11, 2.32, 8.76, 0.5, 1.98],
  [8.5, 0.2, 2.1, 8.0, 0.95, 1.8],
  [9.0, 1.0, 2.0, 7.7, 0.95, 1.66],
  [9.4, 1.0, 2.05, 7.6, 0.9, 1.7],
  [9.7, 3.75, 2.98, 9.18, 0.91, 2.04],
  [9.95, 4.49, 3.32, 9.61, 1.09, 1.9],
  [10.1, 4.8, 3.44, 9.8, 1.18, 1.87],
];

function hermite(t: number, col: number) {
  const n = K.length;
  if (t <= K[0][0]) return K[0][col];
  if (t >= K[n - 1][0]) return K[n - 1][col];
  let i = 0;
  while (K[i + 1][0] < t) i++;
  const t0 = K[i][0], t1 = K[i + 1][0];
  const p0 = K[i][col], p1 = K[i + 1][col];
  const tan = (j: number) => {
    const a = K[Math.max(0, j - 1)], b = K[Math.min(n - 1, j + 1)];
    return b[0] === a[0] ? 0 : (b[col] - a[col]) / (b[0] - a[0]);
  };
  // monotone-ish: clamp tangents for flat segments
  let m0 = tan(i), m1 = tan(i + 1);
  const d = (p1 - p0) / (t1 - t0);
  if (d === 0) { m0 = 0; m1 = 0; } else {
    if (Math.sign(m0) !== Math.sign(d)) m0 = 0;
    if (Math.sign(m1) !== Math.sign(d)) m1 = 0;
    m0 = Math.min(Math.abs(m0), 3 * Math.abs(d)) * Math.sign(d);
    m1 = Math.min(Math.abs(m1), 3 * Math.abs(d)) * Math.sign(d);
  }
  const h = t1 - t0, s = (t - t0) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * h * m1;
}

export function camAt(t: number) {
  // the camera tracks the hero only until the final orbit; after that it holds its own path
  const hz = t > 9.4 ? 0 : heroZ(t);
  const cam = new THREE.Vector3(hermite(t, 1), hermite(t, 2), hz + hermite(t, 3));
  const tgt = new THREE.Vector3(hermite(t, 4), hermite(t, 5), hz);
  // handheld micro-motion
  const hh = 0.6 + 0.8 * seg(t, 9.25, 9.5);
  cam.x += Math.sin(t * 1.7) * 0.025 * hh + Math.sin(t * 3.1) * 0.01 * hh;
  cam.y += Math.sin(t * 2.3 + 1) * 0.02 * hh;
  // quick punch on "like"
  const pk = seg(t, 0.95, 1.12);
  if (pk > 0 && pk < 1) { const a = Math.sin(pk * Math.PI); cam.x += Math.sin(pk * 30) * 0.05 * a; tgt.x += Math.sin(pk * 30) * 0.09 * a; }
  // walking bob (camera tracks backwards with the hero)
  const wb = 1 - seg(t, 0.9, 1.2);
  cam.y += Math.sin(t * Math.PI * 2 * 1.85 * 2) * 0.012 * wb;
  return { cam, tgt, fov: 40 };
}
