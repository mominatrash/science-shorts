/*
 * ep34 · the far world, per the cartoon-shorts-kit look sheet (references/look_and_light.md §4 and §6):
 * "4-5 depth layers", "background haze lightens and cools what is far", repeated pieces with variation from a fixed seed,
 * clean painted colour, nothing photoreal. Before this the land faded into the fog at ~300 m and the horizon was an empty band.
 *
 * Layers, far to near, all rising out of the same haze the near land fades into (so there is no seam):
 *   1. blue mountains (1.5 km)   2. green rolling hills (1 km)   3. a tree line with farms and a church (1831)
 *   or a city skyline (London)  ·  plus a far ground in the haze colour, so a high camera never sees the land end.
 * They are painted, unlit and unfogged: each colour is mixed toward the haze of the act by hand, every frame.
 * WORLD.kit false (or DBG 9): the world as it was.
 */
import React, {useMemo, useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const WORLD = {kit: true};

const C0: [number, number] = [150, 0]; // centre of the far rings: between the old bridge (x 0) and London (x 300)
const rnd = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

/** painted, hazed material: colour from base (foot) to top, darkened on the side away from the sun, then mixed toward the haze */
function hazeMat(base: string, top: string, haze: number) {
  return new THREE.ShaderMaterial({
    uniforms: {uFog: {value: new THREE.Color('#b9c6d6')}, uBase: {value: new THREE.Color(base)}, uTop: {value: new THREE.Color(top)}, uHaze: {value: haze},
      uSun: {value: new THREE.Vector3(-0.6, 0.5, 0.55).normalize()}},
    vertexShader: `
      attribute float hf; varying float vH; varying vec3 vC; varying vec3 vN;
      void main() {
        vH = hf; vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(1.0);
        #endif
        vN = normalize(mat3(modelMatrix) * n);
        gl_Position = projectionMatrix * modelViewMatrix * p;
      }`,
    fragmentShader: `
      uniform vec3 uFog, uBase, uTop, uSun; uniform float uHaze; varying float vH; varying vec3 vC; varying vec3 vN;
      void main() {
        vec3 c = mix(uBase, uTop, clamp(vH, 0.0, 1.0)) * vC;
        c *= 0.8 + 0.28 * max(dot(normalize(vN), uSun), 0.0);
        c = mix(c, uFog, uHaze);
        c = mix(uFog, c, smoothstep(0.0, 0.3, vH)); // the foot melts into the haze, where the near land has faded
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide, fog: false,
  });
}

/** far city blocks: painted facades with a grid of windows from world position (floors 3.6 m, bays 3.2 m), a few lit; colour per block */
function cityMat(haze: number) {
  return new THREE.ShaderMaterial({
    uniforms: {uFog: {value: new THREE.Color('#b9c6d6')}, uHaze: {value: haze}, uSun: {value: new THREE.Vector3(-0.6, 0.5, 0.55).normalize()}},
    vertexShader: `
      attribute float hf; varying float vH; varying vec3 vC; varying vec3 vN; varying vec3 vW; varying vec3 vL;
      void main() {
        vH = hf; vec4 p = vec4(position, 1.0); vec3 n = normal; vL = position;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(1.0);
        #endif
        vN = normalize(mat3(modelMatrix) * n); vec4 w = modelMatrix * p; vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform vec3 uFog, uSun; uniform float uHaze; varying float vH; varying vec3 vC; varying vec3 vN; varying vec3 vW; varying vec3 vL;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main() {
        vec3 n = normalize(vN), c = vC;
        float side = abs(n.y) < 0.5 ? 1.0 : 0.0;
        if (side > 0.5) {
          float u = abs(n.x) > abs(n.z) ? vW.z : vW.x;
          vec2 g = vec2(u / 3.2, vW.y / 3.6), f = fract(g), id = floor(g);
          float win = step(0.22, f.x) * step(f.x, 0.78) * step(0.28, f.y) * step(f.y, 0.8) * step(1.0, vW.y) * step(vL.y, 0.97);
          float lit = step(0.9, h1(id + floor(vW.xz * 0.02)));
          vec3 glass = mix(vec3(0.28, 0.36, 0.5), vec3(1.0, 0.86, 0.55), lit * 0.8);
          c = mix(c, glass, win * 0.85);
          c *= 1.0 - 0.18 * step(f.y, 0.08) * step(1.0, vW.y); // a thin floor line
        } else c *= 0.82; // roofs a shade darker
        c *= 0.78 + 0.3 * max(dot(n, uSun), 0.0);
        c = mix(c, uFog, uHaze);
        c = mix(uFog, c, smoothstep(0.0, 0.25, vH));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide, fog: false,
  });
}

/** a ring of ridges: a band from below the horizon up to a rolling skyline h(angle) */
function ridgeGeo(R: number, seg: number, h: (a: number) => number, y0: number) {
  const pos: number[] = [], hf: number[] = [], idx: number[] = [];
  let hmax = 1;
  for (let i = 0; i <= seg; i++) hmax = Math.max(hmax, h((i / seg) * Math.PI * 2));
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2, x = C0[0] + Math.cos(a) * R, z = C0[1] + Math.sin(a) * R, y = h(a);
    pos.push(x, y0, z, x, y, z); hf.push(0, 0.35 + 0.65 * (y / hmax));
    if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('hf', new THREE.Float32BufferAttribute(hf, 1)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** smooth rolling profile from a few sines with seeded phases (no repeat around the ring) */
const profile = (seed: number, base: number, amp: number, oct: number[]) => {
  const r = rnd(seed), ph = oct.map(() => r() * 6.28);
  return (a: number) => base + amp * oct.reduce((s, f, i) => s + (0.5 + 0.5 * Math.sin(a * f + ph[i])) / (i + 1), 0) / oct.reduce((s, _f, i) => s + 1 / (i + 1), 0);
};

/** lumpy round crown, like the near trees but a painted silhouette; hf = height in the crown */
function crownGeo() {
  const g0 = new THREE.IcosahedronGeometry(1, 2); g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
  const g = mergeVertices(g0), P = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), hf: number[] = [];
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize();
    const k = 1 + 0.14 * Math.sin(v.x * 5 + v.y * 3) * Math.sin(v.z * 4 + v.y * 2);
    P.setXYZ(i, v.x * k, v.y * k * 0.9 + 0.9, v.z * k); hf.push(0.25 + 0.75 * (v.y * 0.5 + 0.5));
  }
  g.setAttribute('hf', new THREE.Float32BufferAttribute(hf, 1)); g.computeVertexNormals();
  return g;
}
function boxGeo() { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); const P = g.attributes.position as THREE.BufferAttribute, hf: number[] = [];
  for (let i = 0; i < P.count; i++) hf.push(0.45 + 0.55 * P.getY(i)); g.setAttribute('hf', new THREE.Float32BufferAttribute(hf, 1)); return g; }
function roofGeo() { const g = new THREE.CylinderGeometry(0, 0.75, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); const P = g.attributes.position as THREE.BufferAttribute, hf: number[] = [];
  for (let i = 0; i < P.count; i++) hf.push(0.7 + 0.3 * P.getY(i)); g.setAttribute('hf', new THREE.Float32BufferAttribute(hf, 1)); return g; }

type Inst = {p: [number, number, number]; s: [number, number, number]; ry: number; c: number; rgb?: string};
const Instances: React.FC<{geo: THREE.BufferGeometry; mat: THREE.Material; items: Inst[]}> = ({geo, mat, items}) => {
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, items.length), o = new THREE.Object3D(), c = new THREE.Color();
    items.forEach((it, i) => { o.position.set(...it.p); o.scale.set(...it.s); o.rotation.set(0, it.ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, it.rgb ? c.set(it.rgb).multiplyScalar(it.c) : c.setScalar(it.c)); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false;
    return m;
  }, [geo, mat, items]);
  return <primitive object={im} />;
};

/** the tree line on a ring, in clumps with gaps (fields between), and for 1831 a few farms and a village church */
const TREE_LINE: Inst[] = (() => {
  const r = rnd(9341), out: Inst[] = [];
  for (let i = 0; i < 520; i++) {
    const a = r() * Math.PI * 2;
    if (Math.sin(a * 7 + 1.3) + Math.sin(a * 17 + 4.1) * 0.6 < -0.55) continue; // open fields between the woods
    const R = 470 + r() * 110, s = 7 + r() * 7;
    out.push({p: [C0[0] + Math.cos(a) * R, 0, C0[1] + Math.sin(a) * R], s: [s * (0.9 + r() * 0.4), s * (0.85 + r() * 0.35), s * (0.9 + r() * 0.4)], ry: r() * 6.28, c: 0.82 + r() * 0.3});
  }
  return out;
})();
const FARMS: {walls: Inst[]; roofs: Inst[]} = (() => {
  const r = rnd(5521), walls: Inst[] = [], roofs: Inst[] = [];
  const put = (a: number, R: number, w: number, d: number, h: number, ry: number) => {
    const x = C0[0] + Math.cos(a) * R, z = C0[1] + Math.sin(a) * R;
    walls.push({p: [x, 0, z], s: [w, h, d], ry, c: 0.9 + r() * 0.15}); roofs.push({p: [x, h, z], s: [w * 0.95, h * 0.55, d * 0.95], ry, c: 0.85 + r() * 0.2});
  };
  // three hamlets and a church with its spire, set on the open fields between the woods
  [[0.7, 450], [2.3, 455], [3.9, 445], [5.1, 450]].forEach(([a, R]) => { for (let i = 0; i < 6; i++) put(a + (r() - 0.5) * 0.06, R + (r() - 0.5) * 30, 9 + r() * 7, 7 + r() * 5, 5 + r() * 3, r() * 3); });
  const ca = 2.3, cx = C0[0] + Math.cos(ca) * 440, cz = C0[1] + Math.sin(ca) * 440;
  walls.push({p: [cx, 0, cz], s: [6, 26, 6], ry: 0.3, c: 1.05}); roofs.push({p: [cx, 26, cz], s: [5, 14, 5], ry: 0.3, c: 0.9});
  return {walls, roofs};
})();
/** London: a skyline ring around the city, taller toward a centre, with a few towers */
const FACADES = ['#e8d8b8', '#d98f6a', '#c9b49a', '#8fa9c4', '#e6c9a0', '#b9c3cc', '#d4a37f', '#a9b8a0'];
const SKYLINE: {blocks: Inst[]; tops: Inst[]} = (() => {
  const r = rnd(7707), blocks: Inst[] = [], tops: Inst[] = [], MX = 300;
  for (let i = 0; i < 230; i++) {
    const a = r() * Math.PI * 2, R = 420 + r() * 220, x = MX + Math.cos(a) * R, z = Math.sin(a) * R;
    if (Math.abs(z) < 60) continue; // the river stays open in the middle of the view
    const w = 18 + r() * 30, d = 18 + r() * 28, tall = r() < 0.08, h = tall ? 70 + r() * 60 : 18 + r() * 40 * (1 - (R - 420) / 330);
    blocks.push({p: [x, 0, z], s: [w, h, d], ry: r() * 0.6 - 0.3, c: 0.9 + r() * 0.18, rgb: FACADES[Math.floor(r() * FACADES.length)]});
    if (tall && r() < 0.6) tops.push({p: [x, h, z], s: [w * 0.45, 12 + r() * 14, d * 0.45], ry: 0, c: 0.95});
  }
  return {blocks, tops};
})();

export const Horizon: React.FC<{fog: string; old: boolean}> = ({fog, old}) => {
  const L = useMemo(() => {
    const mtn = hazeMat('#6a7fa3', '#93a8c8', 0.42), hil = hazeMat('#58794a', '#86a466', 0.3), tree = hazeMat('#3f5f34', '#7d9f52', 0.3);
    const wall = hazeMat('#d9c7a4', '#efe2c6', 0.32), roof = hazeMat('#9a4a36', '#b8664a', 0.32), city = cityMat(0.2), cityTop = hazeMat('#6f7f93', '#a9b6c6', 0.22);
    const mtnGeo = ridgeGeo(1500, 720, profile(31, 30, 150, [3, 7, 13, 29]), -60);
    const hilGeo = ridgeGeo(1000, 720, profile(57, 6, 60, [5, 11, 23, 41]), -40);
    const far = new THREE.Shape(); far.moveTo(-3000, -3000); far.lineTo(3300, -3000); far.lineTo(3300, 3000); far.lineTo(-3000, 3000); far.lineTo(-3000, -3000);
    const hole = new THREE.Path(); hole.moveTo(-229, -274); hole.lineTo(-229, 274); hole.lineTo(529, 274); hole.lineTo(529, -274); hole.lineTo(-229, -274); far.holes.push(hole);
    const farGeo = new THREE.ShapeGeometry(far); farGeo.rotateX(Math.PI / 2);
    const farMat = new THREE.MeshBasicMaterial({color: '#b9c6d6', fog: false, side: THREE.DoubleSide});
    return {mtn, hil, tree, wall, roof, city, cityTop, mtnGeo, hilGeo, farGeo, farMat, crown: crownGeo(), box: boxGeo(), cone: roofGeo()};
  }, []);
  useLayoutEffect(() => {
    [L.mtn, L.hil, L.tree, L.wall, L.roof, L.city, L.cityTop].forEach((m: THREE.ShaderMaterial) => (m.uniforms.uFog.value as THREE.Color).set(fog));
    L.farMat.color.set(fog);
  });
  return (
    <group>
      <mesh geometry={L.farGeo} material={L.farMat} position={[0, -0.06, 0]} />
      <mesh geometry={L.mtnGeo} material={L.mtn} frustumCulled={false} />
      <mesh geometry={L.hilGeo} material={L.hil} frustumCulled={false} />
      <Instances geo={L.crown} mat={L.tree} items={TREE_LINE} />
      {old && <Instances geo={L.box} mat={L.wall} items={FARMS.walls} />}
      {old && <Instances geo={L.cone} mat={L.roof} items={FARMS.roofs} />}
      {!old && <Instances geo={L.box} mat={L.city} items={SKYLINE.blocks} />}
      {!old && <Instances geo={L.cone} mat={L.cityTop} items={SKYLINE.tops} />}
    </group>
  );
};

/** the shared camera rig cuts everything past 400 m: the far layers need the view to reach 4 km (put right after CamRig) */
export const FarPlane: React.FC = () => {
  const {camera} = useThree();
  useLayoutEffect(() => { const c = camera as THREE.PerspectiveCamera; c.far = 4000; c.updateProjectionMatrix(); });
  return null;
};
