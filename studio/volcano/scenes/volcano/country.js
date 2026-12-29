/**
 * The land round the town: farms with turf houses and sheep, a landing strip with its plane, a radio mast, stone folds, cairns, cliffs,
 * stacks in the sea, a lighthouse, a freighter far out. Nothing here is seen from close by, all of it from the sky.
 */
import * as THREE from 'three';
import { M, rope } from '../../engine/kit.js';

const PI = Math.PI,
  V = THREE.Vector3;
export function countryside({ B, P, H, T, m, q, land, inland, day, gone, rockOf, stoneOf, hay, board }) {
  const paint = T.paint,
    free = (x, z, d = 0.8) => inland(x, z) > d && !gone?.(x, z),
    turf = M({ color: new THREE.Color('#4a5a30'), roughness: 0.98, normalMap: m.rough, normalScale: new THREE.Vector2(1.2, 1.2) }),
    earth = M({ color: new THREE.Color('#5a4a3a'), roughness: 0.98, normalMap: m.rough, normalScale: new THREE.Vector2(0.8, 0.8) });
  /** a strip that follows the ground: a road, a runway */
  const strip = (pts, w, mat, up = 0.1) => {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new V(x, 0, z))),
      n = Math.ceil(c.getLength() / 2.2),
      pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const p = c.getPoint(i / n),
        t = c.getTangent(i / n);
      for (const e of [-1, 0, 1]) {
        const [x, z] = [p.x - t.z * e * w * 0.5, p.z + t.x * e * w * 0.5];
        pos.push(x, land(x, z) + up, z);
        uv.push(e * w * 0.5, i * 2.2);
      }
      if (i < n) for (const k of [0, 1]) {
        const a = i * 3 + k;
        idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) (g.setIndex(idx.map((_, i) => idx[i - (i % 3) + 2 - (i % 3)])), g.computeVertexNormals());
    B.put(g, mat);
  };
  // ---------- farms ----------
  /** three gables of wood with thick walls of turf between them and grass on the roofs */
  const turfHouse = (x, z, ry) => {
    if (!free(x, z)) return;
    B.at([x, land(x, z), z], [0, ry, 0], 1, () => {
      for (let i = 0; i < 3; i++) {
        const X = -3.6 + i * 3.6,
          w = 2.9;
        H.face(paint(['#c9614c', '#e8e0cf', '#c9614c'][i], 0.8), [[X - w / 2, -0.3, 2.6], [X + w / 2, -0.3, 2.6], [X + w / 2, 1.5, 2.6], [X, 3.2, 2.6], [X - w / 2, 1.5, 2.6]]);
        for (const e of [-1, 1]) {
          const a = [[X + e * (w / 2 + 0.45), 1.1, 2.75], [X + e * (w / 2 + 0.45), 1.1, -3.2], [X, 3.35, -3.2], [X, 3.35, 2.75]];
          H.face(turf, e > 0 ? a : [a[1], a[0], a[3], a[2]]);
          H.bar([X + e * (w / 2 + 0.2), 1.25, 2.72], [X, 3.3, 2.72], 0.07, 0.22, m.trim);
        }
        B.at([X, 0, 2.6], [0, 0, 0], 1, () => (i === 1 ? H.door(0, 0, { c: '#3a5a3f', porch: false, foot: 0.18, h: 1.8 }) : H.win(0, 0.6, 0.8, 0.8)));
      }
      for (let i = 0; i < 4; i++) B.box(0.95, 2.6, 5.6, earth, -5.4 + i * 3.6, 0.2, -0.3, 0.3);
      B.box(11.6, 2.6, 0.8, earth, 0, 0.2, -3.1, 0.3);
    });
  };
  const barn = (x, z, ry) => free(x, z) && H.home(x, land(x, z), z, ry, { kind: 'barn', w: 7.4, d: 11, h: 3.2, wall: '#b8452f', roof: '#6b6660' });
  /** a wall of field stones, laid dry */
  const dry = (pts) => {
    for (let i = 1; i < pts.length; i++) {
      const [[ax, az], [bx, bz]] = [pts[i - 1], pts[i]],
        L = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < L; d += 0.62) {
        const [x, z] = [ax + ((bx - ax) * d) / L, az + ((bz - az) * d) / L];
        if (!free(x, z, 0.3)) continue;
        for (let k = 0; k < 2; k++) B.put(rockOf(Math.floor(q() * 4)), stoneOf(Math.floor(q() * 3)), [x + 0.1 * (q() - 0.5), land(x, z) + 0.12 + k * 0.42, z + 0.16 * (q() - 0.5)], [q() * 3, q() * 3, q() * 3], [0.42, 0.3, 0.34]);
      }
    }
  };
  const flock = (x, z, r, n) => {
    for (let i = 0; i < n; i++) {
      const a = q() * 6.28,
        d = r * Math.sqrt(q()),
        [X, Z] = [x + d * Math.cos(a), z + d * Math.sin(a)];
      if (free(X, Z)) P.put(B, q() < 0.8 ? 'sheep' : 'sheepgrey', [X, land(X, Z) + 0.01, Z], [0, q() * 6.28, 0], 0.9 + 0.2 * q());
    }
  };
  const farm = (x, z, ry) => {
    if (!free(x, z)) return;
    turfHouse(x, z, ry);
    barn(x + 13, z - 7, ry + 0.4);
    H.home(x - 13, land(x - 13, z - 3), z - 3, ry - 0.2, { kind: 'cottage', w: 6.6, d: 8, h: 2.9 });
    dry([[x - 7, z + 9], [x + 12, z + 8], [x + 15, z + 21], [x - 5, z + 23], [x - 7, z + 9]]);
    flock(x + 4, z + 15, 6.5, 11);
    if (free(x + 7, z + 4)) T.put('tractor', x + 7, z + 4, 1.1);
    for (let i = 0; i < 9; i++) {
      const [a, b] = [x - 5 + (i % 5) * 1.5, z - 6.5 - Math.floor(i / 5) * 1.5];
      if (free(a, b)) B.cyl(0.65, 1.2, i % 4 ? hay : T.snow, a, land(a, b) + 0.6, b, [PI / 2, 0, 0.1], 14);
    }
    for (let i = 0; i < 4; i++) T.bush(x - 9 + q() * 4, z + 3 + q() * 4, 0.8);
  };
  farm(-112, -78, 0.3);
  farm(-60, -98, 0.1);
  farm(14, -104, -0.15);
  farm(-140, -40, 0.6);
  if (!gone) farm(112, -88, -0.4);
  // ---------- roads out of the town ----------
  const gravel = M({ color: new THREE.Color('#4a4644'), roughness: 0.95, normalMap: m.rough, normalScale: new THREE.Vector2(0.7, 0.7) });
  strip([[-62, -61], [-64, -76], [-52, -90], [-58, -106], [-84, -122], [-110, -126]], 3.2, gravel);
  strip([[-87, -39.5], [-100, -44], [-112, -62], [-128, -66], [-146, -56]], 3.2, gravel);
  strip([[-1, -61], [2, -76], [10, -92], [26, -108], [24, -130]], 3.2, gravel);
  if (!gone) strip([[87, -39.5], [100, -48], [110, -68], [116, -84]], 3.2, gravel);
  // ---------- the landing strip ----------
  if (free(-60, -140, 0.2)) {
    strip([[-96, -146], [-60, -140], [-22, -134]], 9, m.asphalt, 0.16);
    for (let i = 0; i < 12; i++) {
      const u = i / 11,
        [x, z] = [-94 + 70 * u, -145.6 + 11.6 * u];
      B.box(2.2, 0.03, 0.3, m.trim, x, land(x, z) + 0.22, z, 0, [0, 0.16, 0]);
      if (!day) for (const e of [-1, 1]) B.ball(0.16, H.burn, x, land(x, z + e * 5) + 0.35, z + e * 5);
    }
    P.put(B, 'plane', [-52, land(-52, -132) + 0.05, -132], [0, 1.2, 0], 1);
    P.put(B, 'plane', [-42, land(-42, -130) + 0.05, -130], [0, 1.35, 0], 1);
    H.home(-66, land(-66, -130), -130, 0, { kind: 'funkis', w: 9, d: 7, h: 2.9 });
  }
  // ---------- a mast for the wireless, held by its wires ----------
  const mast = (x, z, h) => {
    if (!free(x, z)) return;
    const y = land(x, z),
      red = paint('#b0261e', 0.5);
    for (let i = 0; i < h / 1.5; i++) {
      const c = Math.floor(i / 3) % 2 ? m.trim : red;
      for (let k = 0; k < 3; k++) {
        const [a, b] = [(k * 2 * PI) / 3, ((k + 1) * 2 * PI) / 3];
        B.cyl(0.05, 1.5, c, x + 0.4 * Math.cos(a), y + i * 1.5 + 0.75, z + 0.4 * Math.sin(a), [0, 0, 0], 5);
        H.bar([x + 0.4 * Math.cos(a), y + i * 1.5, z + 0.4 * Math.sin(a)], [x + 0.4 * Math.cos(b), y + (i + 1) * 1.5, z + 0.4 * Math.sin(b)], 0.04, 0.04, c);
      }
    }
    for (let k = 0; k < 3; k++) for (const u of [0.55, 0.95]) {
      const a = (k * 2 * PI) / 3,
        [X, Z] = [x + h * 0.42 * Math.cos(a), z + h * 0.42 * Math.sin(a)];
      B.put(rope(new V(x, y + h * u, z), new V(X, land(X, Z), Z), 0.4, 0.025, 8), m.dark);
    }
    B.ball(0.3, day ? red : M({ color: new THREE.Color(1, 0.1, 0.05), emissive: new THREE.Color(1, 0.06, 0.03), emissiveIntensity: 12 }), x, y + h + 0.3, z);
    H.home(x + 6, land(x + 6, z + 3), z + 3, 0.4, { kind: 'cottage', w: 4.6, d: 5, h: 2.5 });
  };
  mast(-28, -84, 34);
  mast(-128, -96, 26);
  // ---------- cairns along the paths, single rocks, hay ----------
  for (const [x, z] of [[-74, -86], [-46, -80], [36, -86], [-90, -70], [-118, -56], [60, -92], [-20, -112]]) {
    if (!free(x, z)) continue;
    for (let i = 0; i < 16; i++) {
      const u = i / 16;
      B.put(rockOf(i), stoneOf(i), [x + 0.7 * (1 - u) * (q() - 0.5) * 1.6, land(x, z) + 0.15 + 1.7 * u, z + 0.7 * (1 - u) * (q() - 0.5) * 1.6], [q() * 3, q() * 3, q() * 3], 0.42 * (1.15 - 0.6 * u));
    }
  }
  for (let i = 0; i < 260; i++) {
    const [x, z] = [-170 + 340 * q(), -66 - 100 * q()];
    if (!free(x, z, 0.1)) continue;
    const s = 0.25 + 0.9 * q() ** 3;
    B.put(rockOf(i), stoneOf(i), [x, land(x, z) + 0.1 * s, z], [q() * 3, q() * 3, q() * 3], [s, 0.7 * s, s]);
    if (i % 3 === 0) T.bush(x + 1, z + 0.6, 0.5 + 0.5 * q());
  }
  // ---------- cliffs along the shore, stacks in the sea ----------
  const shore = [];
  for (let a = 0; a < 2 * PI; a += 0.012) {
    // the first dry place seen from outside along a ray to the middle of the island
    for (let r = 260; r > 60; r -= 2) {
      const [x, z] = [r * Math.cos(a), -75 + r * 0.72 * Math.sin(a)];
      if (inland(x, z) > 0) {
        shore.push([x, z, a]);
        break;
      }
    }
  }
  let last = [1e9, 0];
  for (const [x, z, a] of shore) {
    if (z > -14 || gone?.(x, z) || Math.hypot(x - last[0], z - last[1]) < 46) continue;
    last = [x, z];
    const n = shore.find((s) => s[2] > a + 0.05) ?? shore[0];
    P.put(B, 'coastal_cliff_01', [x, -3.2, z], [0, -Math.atan2(n[1] - z, n[0] - x) + PI, 0], 0.62 + 0.1 * q());
  }
  for (const [x, z, h] of [[-196, -60, 15], [-204, -72, 9], [196, -86, 13], [-188, -128, 18], [-60, 128, 7], [94, 118, 11]]) {
    if (gone?.(x, z)) continue;
    for (let i = 0; i < 9; i++) {
      const u = i / 9;
      B.put(rockOf(i), stoneOf(i), [x + (1 - u) * 3.4 * (q() - 0.5), -2 + h * u, z + (1 - u) * 3.4 * (q() - 0.5)], [0.3 * (q() - 0.5), q() * 6, 0.3 * (q() - 0.5)], [h * (0.42 - 0.27 * u), h * 0.19, h * (0.42 - 0.27 * u)]);
    }
    B.put(rockOf(1), day ? turf : T.snow, [x, -2 + h * 1.02, z], [0, 1, 0], [h * 0.14, h * 0.05, h * 0.14]);
  }
  // ---------- far out: a freighter, a trawler on its way ----------
  P.put(B, 'freighter', [96, -4.6, 176], [0, -1.9, 0], 1);
  P.put(B, 'trawler', [-88, -3.4, 118], [0, 2.3, 0], 1);
  P.put(B, 'lighthouse', [-101, land(-101, 2) - 0.3, 2], [0, 0.4, 0], 1);
}
