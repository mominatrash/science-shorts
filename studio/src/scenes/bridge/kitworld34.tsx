/*
 * ep34 · the near world, per the cartoon-shorts-kit look sheet (references/look_and_light.md §6, "Set detail"):
 *  - materials painted by code: clean base colour + simple texture (joints) + little relief; rounded edges; nothing photoreal
 *  - floors never plain; lots of small things; repeated pieces with variation (±5 % value, ±3° hue) from a fixed seed
 *  - one hero object per place: the bridge's stone towers get a plinth, bands, a cornice, a cap with a finial and a sign
 * Everything here is used only while WORLD.kit is on (DBG 9 = the world before).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Builder} from '../../kit34/builder';
import {GrassField, Patch} from './nature';

const rnd = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const BED = -1.6, WY = -1.0;

// ---------------- painted stone (kit: clean colour + joints + a little relief), mapped in world space so every block is the same size ----------------
function stoneCanvas(base: string, joint: string, seed: number) {
  const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!, r = rnd(seed);
  x.fillStyle = joint; x.fillRect(0, 0, W, H);
  const rows = 8, rh = H / rows, b = new THREE.Color(base);
  for (let j = 0; j < rows; j++) {
    let u = j % 2 ? -0.5 * (W / 4) : 0;
    while (u < W) {
      const w = (W / 4) * (0.75 + r() * 0.5), col = b.clone().offsetHSL((r() - 0.5) * 0.016, (r() - 0.5) * 0.06, (r() - 0.5) * 0.09);
      const gx = 5, gy = 5;
      x.fillStyle = `#${col.getHexString()}`; roundRect(x, u + gx / 2, j * rh + gy / 2, w - gx, rh - gy, 7); x.fill();
      // light top edge, darker foot: each block reads as a block (relief by paint)
      x.fillStyle = 'rgba(255,250,235,0.22)'; x.fillRect(u + 6, j * rh + 5, w - 12, 4);
      x.fillStyle = 'rgba(60,35,20,0.16)'; x.fillRect(u + 6, (j + 1) * rh - 9, w - 12, 4);
      for (let k = 0; k < 14; k++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(70,45,25,0.10)'; x.beginPath(); x.arc(u + 8 + r() * (w - 16), j * rh + 8 + r() * (rh - 16), 1.5 + r() * 3, 0, 6.3); x.fill(); }
      if (u + w > W) { /* wrap the overflowing block to the left edge so the tile repeats cleanly */ x.fillStyle = `#${col.getHexString()}`; roundRect(x, u - W + gx / 2, j * rh + gy / 2, w - gx, rh - gy, 7); x.fill(); }
      u += w;
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function roundRect(x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

/** world-space (triplanar) painted stone: one tile = `tile` metres, blocks ~tile/4 x tile/8 */
export function paintedStone(base: string, joint: string, tile = 2.4, seed = 11) {
  const map = stoneCanvas(base, joint, seed);
  const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.9, metalness: 0, emissive: new THREE.Color(base).multiplyScalar(0.06)});
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uStone = {value: map};
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW; varying vec3 vSN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSW = (modelMatrix * vec4(transformed, 1.0)).xyz; vSN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uStone; varying vec3 vSW; varying vec3 vSN;')
      .replace('#include <map_fragment>', `{
        vec3 n = abs(normalize(vSN)); vec3 p = vSW / ${tile.toFixed(2)};
        vec4 a = texture2D(uStone, p.zy), b = texture2D(uStone, p.xy), c = texture2D(uStone, p.xz * 1.7);
        vec4 s = n.y > 0.7 ? c : (n.x > n.z ? a : b);
        diffuseColor *= s; }`);
  };
  m.customProgramCacheKey = () => `pstone${base}${joint}${tile}${seed}`;
  return m;
}

// ---------------- the stone towers at both ends of the 1831 bridge ----------------
function signTex(text: string) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d')!;
  x.fillStyle = '#2b3a5c'; roundRect(x, 4, 4, 1016, 152, 22); x.fill();
  x.strokeStyle = '#e8c467'; x.lineWidth = 8; roundRect(x, 16, 16, 992, 128, 16); x.stroke();
  x.fillStyle = '#f6e7b8'; x.font = 'bold 92px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 512, 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** TOWER_X, TOWER_Z, TOWER_H, HALF, DECK_W from world.tsx; the shaft keeps its size so the chains and the bolt still meet it */
export function kitTowers(T: {X: number; Z: number; H: number; HALF: number; DECK_W: number}) {
  const st = paintedStone('#e7cfa2', '#9c8467', 2.4, 11), dark = paintedStone('#cdb184', '#8b7356', 2.4, 12), cap = paintedStone('#f1dfba', '#a99173', 1.6, 13);
  const B = new Builder();
  for (const e of [-1, 1]) {
    for (const s of [-1, 1]) {
      const x = s * T.X, z = e * T.Z;
      B.box(0.95, T.H, 1.1, st, x, T.H / 2, z, 0.05);                       // shaft
      B.box(1.4, 0.95, 1.55, dark, x, 0.475, z, 0.08);                        // plinth
      B.box(1.22, 0.16, 1.37, cap, x, 1.0, z, 0.05);                          // plinth moulding
      for (const y of [2.7, 5.15]) B.box(1.07, 0.16, 1.22, cap, x, y, z, 0.05); // bands
      B.box(1.2, 0.25, 1.35, cap, x, T.H + 0.12, z, 0.06);                    // cornice
      B.box(1.05, 0.18, 1.2, cap, x, T.H + 0.33, z, 0.05);
      B.put(new THREE.CylinderGeometry(0, 0.6, 0.55, 4, 1).rotateY(Math.PI / 4), dark, [x, T.H + 0.69, z], [0, 0, 0], [1, 1, 1.12]); // pyramid cap
      B.ball(0.13, cap, x, T.H + 1.04, z);                                      // finial
      B.box(1.2, 0.72, 1.2, dark, x, 0.36, e * (T.Z + 7.5), 0.08);             // chain anchor block
      B.box(1.3, 0.12, 1.3, cap, x, 0.78, e * (T.Z + 7.5), 0.04);
    }
    // the beam over the road, with a cornice and a carved keystone
    B.box(2 * T.X + 0.9, 0.7, 1.0, st, 0, T.H - 0.35, e * T.Z, 0.05);
    B.box(2 * T.X + 1.1, 0.14, 1.15, cap, 0, T.H + 0.02, e * T.Z, 0.04);
    B.box(0.5, 0.82, 1.06, cap, 0, T.H - 0.38, e * T.Z, 0.05);
    // the abutment under the deck end, with a coping
    B.box(T.DECK_W + 2.4, 1.7, 1.6, dark, 0, -0.85, e * (T.HALF + 0.4), 0.06);
    B.box(T.DECK_W + 2.6, 0.16, 1.75, cap, 0, -0.09, e * (T.HALF + 0.4), 0.04); // top 1 cm under the road: feet never sink into it
  }
  const g = B.done();
  // the sign over the road, facing the people coming onto the bridge, on both ends (kit: bold, 1-4 words, emissive so the light does not wash it out)
  const sm = new THREE.MeshBasicMaterial({map: signTex('BROUGHTON BRIDGE'), toneMapped: false});
  for (const e of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.5), sm);
    m.position.set(0, T.H - 0.36, e * (T.Z + 0.51)); m.rotation.y = e > 0 ? 0 : Math.PI; g.add(m);
  }
  return g;
}

// ---------------- the river banks under and beside the old bridge: rocks, pebbles, reeds with bulrushes ----------------
const bankY = (z: number) => { const a = Math.abs(z); return a <= 12 ? BED : a >= 15.5 ? 0 : BED * (1 - (a - 12) / 3.5); };
function rockGeo(seed: number) {
  const g0 = new THREE.IcosahedronGeometry(1, 2); g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
  const g = mergeVertices(g0), P = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), r = rnd(seed), f = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const k = 1 + 0.18 * Math.sin(v.x * 3 + f[0]) * Math.sin(v.y * 4 + f[1]) + 0.1 * Math.sin(v.z * 7 + f[2]); P.setXYZ(i, v.x * k, v.y * k * 0.62, v.z * k); }
  g.computeVertexNormals(); return g;
}
type It = {p: [number, number, number]; s: number; ry: number; c: THREE.Color};
const ROCK_COLS = ['#b9a58a', '#a99a86', '#c8b392', '#8f8578', '#bfae96'].map((c) => new THREE.Color(c));
const BANK_ROCKS: It[] = (() => {
  const r = rnd(4401), out: It[] = [];
  for (let i = 0; i < 900; i++) {
    const x = (r() - 0.5) * 150, side = r() < 0.5 ? -1 : 1, z = side * (11.2 + r() * 4.0);
    const big = r() < 0.08 && Math.abs(x) > 8, s0 = big ? 0.35 + r() * 0.45 : 0.05 + r() * r() * 0.24, s = Math.abs(x) < 3.6 ? Math.min(s0, 0.11) : s0; // under the deck only pebbles: the deck falls onto them
    out.push({p: [x, bankY(z) - s * 0.25, z], s, ry: r() * 6.28, c: ROCK_COLS[Math.floor(r() * 5)].clone().offsetHSL(0, 0, (r() - 0.5) * 0.08)});
  }
  return out;
})();
const REED_PATCHES: Patch[] = (() => {
  const r = rnd(4471), out: Patch[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const x = -100 + i * 9.5 + (r() - 0.5) * 5; if (Math.abs(x) < 5 || r() < 0.25) continue; out.push({c: [x, s * (13.35 + (r() - 0.5) * 0.3)], r: 0.9 + r() * 1.4}); }
  return out;
})();
const CATTAILS: It[] = (() => {
  const r = rnd(4481), out: It[] = [];
  REED_PATCHES.forEach((p) => { for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * p.r * 0.7; out.push({p: [p.c[0] + Math.cos(a) * d, WY + 0.9 + r() * 0.5, p.c[1] + Math.sin(a) * d], s: 1, ry: (r() - 0.5) * 0.3, c: new THREE.Color('#7a4b2a').offsetHSL(0, 0, (r() - 0.5) * 0.08)}); } });
  return out;
})();
// wildflowers in the meadows and along the bank top (kit: lots of small things, clean saturated colour)
const FLOWER_COLS = ['#ffffff', '#ffd23a', '#f4f0e0', '#c58cf0', '#ff8fb1', '#ffe066', '#7fb2ff'].map((c) => new THREE.Color(c));
export function flowersIn(patches: Patch[], perM2: number, seed: number, out?: (x: number, z: number) => boolean): It[] {
  const r = rnd(seed), items: It[] = [];
  patches.forEach((p) => { const n = Math.round(Math.PI * p.r * p.r * perM2); for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * p.r, x = p.c[0] + Math.cos(a) * d, z = p.c[1] + Math.sin(a) * d; if (out && out(x, z)) continue;
    // in little drifts: most flowers of a spot share a colour
    const k = Math.floor((Math.sin(x * 0.7) * Math.sin(z * 0.9) * 0.5 + 0.5) * 7 + r() * 1.6) % 7;
    items.push({p: [x, 0.18 + r() * 0.2, z], s: 0.8 + r() * 0.5, ry: r() * 6.28, c: FLOWER_COLS[k].clone()}); } });
  return items;
}

const InstancedItems: React.FC<{geo: THREE.BufferGeometry; mat: THREE.Material; items: It[]; shadow?: boolean; scaleY?: number}> = ({geo, mat, items, shadow = false, scaleY = 1}) => {
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, items.length), o = new THREE.Object3D();
    items.forEach((it, i) => { o.position.set(...it.p); o.scale.set(it.s, it.s * scaleY, it.s); o.rotation.set(0, it.ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, it.c); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
    return m;
  }, [geo, mat, items, shadow, scaleY]);
  return <primitive object={im} />;
};

export const KitBanks: React.FC<{t: number}> = ({t}) => {
  const L = useMemo(() => ({
    rock: rockGeo(7), rockMat: new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.84}),
    tail: new THREE.CapsuleGeometry(0.035, 0.16, 3, 8), tailMat: new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.8}),
  }), []);
  return (
    <group>
      <InstancedItems geo={L.rock} mat={L.rockMat} items={BANK_ROCKS} shadow />
      {/* reeds at the waterline: the same swaying blades as the meadow, taller, standing in the water */}
      <group position={[0, WY - 0.08, 0]}><GrassField t={t} patches={REED_PATCHES} perM2={70} seed={91} h={[0.9, 1.6]} /></group>
      <InstancedItems geo={L.tail} mat={L.tailMat} items={CATTAILS} />
    </group>
  );
};

export const Wildflowers: React.FC<{items: It[]}> = ({items}) => {
  const L = useMemo(() => {
    const head = new THREE.SphereGeometry(0.045, 8, 5); head.scale(1, 0.45, 1);
    const stem = new THREE.CylinderGeometry(0.004, 0.006, 1, 4); stem.translate(0, -0.5, 0);
    return {head, stem, hm: new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.6, emissive: new THREE.Color('#222222')}), sm: new THREE.MeshStandardMaterial({color: '#4f8a2c', roughness: 0.9})};
  }, []);
  const stems = useMemo(() => items.map((it) => ({...it, s: 1, c: new THREE.Color('#ffffff')})), [items]);
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(L.stem, L.sm, stems.length), o = new THREE.Object3D();
    stems.forEach((it, i) => { o.position.set(...it.p); o.scale.set(1, it.p[1], 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; return m;
  }, [L, stems]);
  return (
    <group>
      <primitive object={im} />
      <InstancedItems geo={L.head} mat={L.hm} items={items} />
    </group>
  );
};

/** the lawn: two more samplings of the same photo at other scales and turns, blended by world noise, so no tile repeats from far away.
 *  Call after macroVary (it uses its noise and world position). */
export function antiTile(mat: THREE.MeshStandardMaterial) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
      vec4 tA = texture2D(map, vMapUv), tB = texture2D(map, vMapUv * 0.371 + vec2(0.37, 0.11)), tC = texture2D(map, vec2(vMapUv.y, -vMapUv.x) * 0.613 + vec2(0.71, 0.23));
      vec2 q2 = vMWP.xz / 6.0; float w1 = smoothstep(0.32, 0.68, mvN(q2)), w2 = smoothstep(0.4, 0.62, mvN(q2 * 1.7 + 11.0));
      diffuseColor *= mix(mix(tA, tB, w1), tC, w2 * 0.6);
      #endif`);
  };
  mat.customProgramCacheKey = ((k) => () => k + 'at')(mat.customProgramCacheKey());
}

// ---------------- 1831 houses and the barracks: windows on every side with frames, sills and shutters, a framed door with a step,
// a plinth, eave boards and a capped chimney; brick or whitewash, slate roof; each house its own shutter colour (kit: repeated pieces with variation) ----------------
const SHUTTERS = ['#2f6b4f', '#2b4f86', '#a8432f', '#3f7a8c', '#6a4a8a'];
const WALLS: [string, string][] = [['#b9583b', '#e6d6bc'], ['#efe6d2', '#c9b89a'], ['#c46a45', '#ead9c0'], ['#e9dcc0', '#b9a483']];
const houseMats = (() => { let c: ReturnType<typeof make> | null = null; function make() {
  const glass = new THREE.MeshStandardMaterial({color: '#2c4a6e', roughness: 0.15, metalness: 0.1, emissive: new THREE.Color('#0d1a2c'), emissiveIntensity: 1});
  const glint = new THREE.MeshBasicMaterial({color: '#cfe6ff', transparent: true, opacity: 0.55});
  const frame = new THREE.MeshStandardMaterial({color: '#f4efe4', roughness: 0.6});
  const sill = paintedStone('#e9dcc2', '#b09a7c', 1.2, 21);
  const roof = paintedStone('#56627a', '#353d4e', 1.0, 22);
  const chim = paintedStone('#b5573c', '#e2d0b4', 1.2, 23);
  const shut = SHUTTERS.map((s) => new THREE.MeshStandardMaterial({color: s, roughness: 0.7}));
  const walls = WALLS.map(([a, b], i) => i % 2 ? paintedStone(a, b, 3.0, 30 + i) : paintedStone(a, b, 1.3, 30 + i)); // brick (small courses) or whitewash (big blocks)
  return {glass, glint, frame, sill, roof, chim, shut, walls}; } return () => (c ??= make()); })();
export function kitHouse(w: number, d: number, h: number, wins: number, door: boolean, seed: number) {
  const M = houseMats(), r = rnd(seed * 7 + 3), B = new Builder(), wall = M.walls[seed % M.walls.length], sh = M.shut[seed % M.shut.length];
  B.box(w, h, d, wall, 0, h / 2, 0, 0.04);
  B.box(w + 0.16, 0.45, d + 0.16, M.sill, 0, 0.225, 0, 0.04);                                     // plinth
  // roof: gable along x, eaves out 0.3, a board under each eave and a ridge
  const rh = h * 0.45, s = new THREE.Shape(); s.moveTo(-d / 2 - 0.35, 0); s.lineTo(0, rh); s.lineTo(d / 2 + 0.35, 0); s.closePath();
  const rg = new THREE.ExtrudeGeometry(s, {depth: w + 0.6, bevelEnabled: false}); rg.translate(0, 0, -(w + 0.6) / 2); rg.rotateY(Math.PI / 2);
  B.put(rg, M.roof, [0, h, 0]);
  B.box(w + 0.62, 0.12, 0.16, M.frame, 0, h + 0.02, d / 2 + 0.3, 0.02); B.box(w + 0.62, 0.12, 0.16, M.frame, 0, h + 0.02, -d / 2 - 0.3, 0.02);
  B.box(w + 0.7, 0.14, 0.2, M.roof, 0, h + rh + 0.02, 0, 0.03);
  // chimney with a cap
  const cx = w * 0.3 * (r() < 0.5 ? 1 : -1); B.box(0.7, h * 0.75, 0.7, M.chim, cx, h + h * 0.32, 0, 0.03); B.box(0.86, 0.14, 0.86, M.sill, cx, h + h * 0.7, 0, 0.03);
  B.cyl(0.11, 0.3, M.chim, cx - 0.14, h + h * 0.8, 0, [0, 0, 0], 10); B.cyl(0.11, 0.24, M.chim, cx + 0.16, h + h * 0.78, 0.05, [0, 0, 0], 10);
  // a window: frame, glass with a glint, cross bars, sill and two shutters; on the face at distance `out` along (nx, nz)
  const win = (x: number, y: number, side: number, along: 'x' | 'z') => {
    const out = (along === 'x' ? d : w) / 2, rot: [number, number, number] = [0, along === 'x' ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2), 0];
    const px = along === 'x' ? x : side * out, pz = along === 'x' ? side * out : x;
    B.at([px, y, pz], rot, 1, () => {
      B.box(1.05, 1.35, 0.1, M.frame, 0, 0, 0.02, 0.02); B.box(0.85, 1.15, 0.06, M.glass, 0, 0, 0.06, 0);
      B.box(0.06, 1.15, 0.05, M.frame, 0, 0, 0.1, 0); B.box(0.85, 0.06, 0.05, M.frame, 0, 0.1, 0.1, 0);
      B.box(1.25, 0.1, 0.22, M.sill, 0, -0.72, 0.1, 0.02);
      B.box(0.46, 1.3, 0.05, sh, -0.78, 0, 0.06, 0.02); B.box(0.46, 1.3, 0.05, sh, 0.78, 0, 0.06, 0.02);
      for (const yy of [-0.35, 0, 0.35]) { B.box(0.38, 0.04, 0.03, M.frame, -0.78, yy, 0.09, 0); B.box(0.38, 0.04, 0.03, M.frame, 0.78, yy, 0.09, 0); }
    });
  };
  for (let i = 0; i < wins; i++) {
    const x = -w / 2 + (w / wins) * (i + 0.5);
    for (const [y, j] of [[h * 0.3, 0], [h * 0.72, 1]] as const) {
      for (const side of [1, -1]) {
        if (j === 0 && door && side > 0 && i === Math.floor(wins / 2)) {
          // the door: frame, panelled door, a lintel and a stone step
          B.at([x, 0, d / 2], [0, 0, 0], 1, () => {
            B.box(1.3, 2.4, 0.1, M.frame, 0, 1.2, 0.02, 0.02); B.box(1.0, 2.15, 0.08, sh, 0, 1.1, 0.06, 0.02);
            B.box(0.36, 0.7, 0.03, M.frame, -0.22, 1.55, 0.11, 0.01); B.box(0.36, 0.7, 0.03, M.frame, 0.22, 1.55, 0.11, 0.01);
            B.ball(0.05, M.sill, 0.34, 1.05, 0.13); B.box(1.5, 0.18, 0.5, M.sill, 0, 0.09, 0.3, 0.03); B.box(1.5, 0.16, 0.16, M.sill, 0, 2.48, 0.08, 0.02);
          });
        } else win(x, y, side, 'x');
      }
    }
  }
  if (d > 4.5) for (const side of [1, -1]) win(0, h * 0.62, side, 'z'); // gable ends get a window too
  const g = B.done();
  // the glints: one pale streak on each pane (kit: clear glass with a reflection, never milky)
  return g;
}
