/** Lamps that a scene sets itself, and things that change while the film runs. Used by scenes/camp. */
import * as THREE from 'three';
import { PhysicalSpotLight } from 'three-gpu-pathtracer';
import { n2 } from '../engine/kit.js';

/**
 * Soft lamps the picture never shows, as a photographer would set them. scene.json, set.keys: a list of
 * [[where], [what it lights], radius, half angle in degrees, [r, g, b]]; a large radius makes soft shadows.
 */
export function keyLamps(s, keys = []) {
  for (const [p, at, radius, angle, [r, g, b]] of keys) {
    const m = Math.max(r, g, b),
      l = new PhysicalSpotLight(new THREE.Color().setRGB(r / m, g / m, b / m, THREE.LinearSRGBColorSpace), m, 0, (angle * Math.PI) / 180, 0.8, 2);
    l.radius = radius;
    l.position.set(...p);
    l.target.position.set(...at);
    s.add(l, l.target);
  }
}

/** the lights acting.ts moves (glows): for a still at the second t, or for the light plates when scene.json says light.steady */
export function glowLamps(s, list = []) {
  for (const [x, y, z, r, g, b] of list) {
    const m = Math.max(r, g, b);
    if (m <= 0) continue;
    const l = new THREE.PointLight(new THREE.Color().setRGB(r / m, g / m, b / m, THREE.LinearSRGBColorSpace), m * 5, 0, 2);
    l.position.set(x, y, z);
    s.add(l);
  }
}

/**
 * Things that travel while the film runs: a boat, a car. Build one round its own middle in a THREE.Group with
 * userData.ride = 'name'; acting.ts says where it is: export const rides = (t) => ({ name: [x, y, z, rx, ry, rz] }), metres
 * and radians. At the second light.home of scene.json (0 if nothing is said) it stands where the light plates see it: that light goes
 * with it, the lamps of glows() are worked out anew. Choose a second in the middle of the time it is in the picture.
 */
export function ride(s, now = {}) {
  s.traverse((x) => {
    const p = now[x.userData.ride];
    if (!p) return;
    x.position.set(p[0], p[1], p[2]);
    x.rotation.set(p[3] ?? 0, p[4] ?? 0, p[5] ?? 0);
    x.updateMatrixWorld(true);
  });
}

const between = ([a, b], t) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** a still shows what comes, goes, grows and rusts as it is at the second t (engine/render.js does the same for every frame) */
export function moment(s, t) {
  const done = new Set();
  s.traverse((x) => {
    if (!x.isMesh) return;
    const { show, grow, gone } = x.userData;
    if (show) x.visible = t >= show[0] && t < show[1];
    if (grow) {
      const k = between(grow, t) * (gone ? 1 - between(gone, t) : 1);
      x.visible = k > 0.01;
      x.scale.setScalar(Math.max(k, 0.01));
    }
    const m = x.material,
      rust = m.userData.rust;
    if (!rust || done.has(m)) return;
    done.add(m);
    const w = rust.when,
      i = w.findIndex((q) => t < q[0]),
      k = i < 0 ? w[w.length - 1][1] : i === 0 ? w[0][1] : w[i - 1][1] + (w[i][1] - w[i - 1][1]) * between([w[i - 1][0], w[i][0]], t);
    m.color.lerp(new THREE.Color(0.42, 0.15, 0.04), k * 0.9);
    m.metalness *= 1 - k;
    m.roughness += (0.95 - m.roughness) * k;
    m.clearcoat *= 1 - k;
  });
}

/** rust: colour, and in the fourth channel when it arrives at each spot (0 first, 1 last) */
export function rust(n = 512, seed = 3) {
  const d = new Uint8Array(n * n * 4),
    c = [
      [92, 38, 16],
      [168, 74, 24],
      [222, 122, 40],
      [246, 170, 84],
    ];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 8,
        v = (j / n) * 8,
        a = n2(u + seed, v) * 0.5 + n2(u * 2.3, v * 2.3 + seed) * 0.3 + n2(u * 6, v * 6) * 0.16 + n2(u * 17, v * 17) * 0.12,
        b = n2(u * 1.7 + 9, v * 1.7 + 4) * 0.5 + n2(u * 9, v * 9 + 7) * 0.4 + n2(u * 24, v * 24) * 0.25,
        q = Math.min(2.999, Math.max(0, 1.5 + b * 1.9)),
        k = Math.floor(q),
        f = q - k,
        o = (j * n + i) * 4;
      for (let e = 0; e < 3; e++) d[o + e] = c[k][e] + (c[k + 1][e] - c[k][e]) * f;
      d[o + 3] = 255 * Math.min(1, Math.max(0.004, 0.5 + a * 0.75));
    }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** lets a material rust: `when` = [[seconds, 0..1], ...]; the mapping of the surface is in metres, `size` = metres per picture */
export const rusting = (m, when, size = 0.5, seed) => {
  m.userData.rust = { map: rust(512, seed), when, size };
  return m;
};
