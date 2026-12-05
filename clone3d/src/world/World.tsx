import React, { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { std, canvasTex, rng, U } from '../shader';
import { Tank, Booth, Flag, Barrier, Hedgehog, Tree, Poles, House, Haystack, ORANGE, RED, MIXED, CONIF, clumps, lumpyGeo, noise3, leafify } from './props';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ToyCar } from './ToyCar';
import { ptex, loadModel, modelInstance, need } from './pbr';
need(['rocky_trail_diff.jpg', 'rocky_trail_nor_gl.jpg', 'forrest_ground_01_diff.jpg']);
['rock_moss_set_01', 'tree_stump_01', 'wooden_crate_01', 'fern_02', 'dandelion_01', 'shrub_01'].forEach((id) => loadModel(id));
// scanned props scattered along the road edges: [model, x, z, rotY, scale] (x is relative to the road centre line)
const PROPS: [string, number, number, number, number][] = [
  ['rock_moss_set_01', 2.35, -2.6, 0.6, 1.25], ['rock_moss_set_01', -2.55, -4.6, 2.2, 1.1], ['rock_moss_set_01', 2.6, -7.9, 4.0, 1.0], ['rock_moss_set_01', -2.4, 0.4, 1.1, 0.9],
  ['rock_moss_set_01', -4.6, -9.5, 0.3, 1.5], ['rock_moss_set_01', 3.4, 1.4, 2.0, 1.2],
  ['tree_stump_01', 2.75, -0.9, 1.2, 1.25], ['tree_stump_01', -3.6, -12.5, 0.2, 1.1],
  ['wooden_crate_01', 2.7, -10.0, 0.25, 1.0], ['wooden_crate_01', 2.95, -10.8, -0.4, 1.0],
  ['shrub_01', -3.4, -2.2, 0.0, 1.1], ['shrub_01', 3.6, -13.5, 1.0, 1.3], ['shrub_01', -3.2, -8.6, 2.0, 1.0],
  ['fern_02', 2.05, -0.6, 0.3, 1.2], ['fern_02', -2.15, -2.8, 1.9, 1.1], ['fern_02', 2.2, -4.2, 2.6, 1.0], ['fern_02', -2.3, -7.4, 0.8, 1.2], ['fern_02', 2.4, -11.8, 1.4, 1.1], ['fern_02', -2.0, 1.2, 2.2, 1.0],
  ['dandelion_01', 1.85, 0.6, 0, 1.6], ['dandelion_01', -1.95, -1.0, 1, 1.6], ['dandelion_01', 2.0, -3.4, 2, 1.6], ['dandelion_01', -2.0, -5.6, 3, 1.6], ['dandelion_01', 1.95, -8.0, 4, 1.6], ['dandelion_01', 2.15, -1.8, 5, 1.5],
];
const SIZE: Record<string, number> = { rock_moss_set_01: 1.3, boulder_01: 1.1, tree_stump_01: 0.75, wooden_crate_01: 0.62, shrub_01: 0.95, fern_02: 0.6, dandelion_01: 0.28 };
function ScanProps() {
  const objs = useMemo(() => PROPS.map(([id, dx, z, ry, sc], i) => {
    const o = modelInstance(id);
    if (!o) return null;
    // normalise each scan to a believable real size, base on the ground
    const box = new THREE.Box3().setFromObject(o), sz = box.getSize(new THREE.Vector3());
    const k = (SIZE[id] ?? 1) * sc / Math.max(sz.x, sz.z, 1e-3);
    const g = new THREE.Group(); o.position.set(-(box.min.x + sz.x / 2), -box.min.y, -(box.min.z + sz.z / 2)); g.add(o);
    g.scale.setScalar(k); g.position.set(roadX(z) + dx, 0, z); g.rotation.y = ry;
    return g;
  }), []);
  return <>{objs.map((o, i) => (o ? <primitive key={i} object={o} /> : null))}</>;
}

export const roadX = (z: number) => (z > 0 ? -1.1 : z > -11 ? -1.1 - 0.6 * (-z / 11) : -1.7 + 0.02 * Math.pow(-z - 11, 1.15));

// ground detail texture: x[-40,40], z[-62,18]
const GX0 = -40, GZ0 = -62, GS = 80;
const groundTex = () =>
  canvasTex('ground', 2048, 2048, (c) => {
    const px = 2048 / GS;
    const r = rng(11);
    c.fillStyle = '#93a83f'; c.fillRect(0, 0, 2048, 2048);
    for (let i = 0; i < 9000; i++) {
      const g = ['#9fb24a', '#87a03a', '#aabd52', '#7f9636', '#98ac44'][Math.floor(r() * 5)];
      c.fillStyle = g; c.globalAlpha = 0.5;
      const s = 6 + r() * 30;
      c.beginPath(); c.ellipse(r() * 2048, r() * 2048, s, s * 0.6, r() * 3, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    // road
    for (let zz = GZ0; zz < GZ0 + GS; zz += 0.25) {
      const x = roadX(zz);
      const cx = (x - GX0) * px, cy = (zz - GZ0) * px;
      c.fillStyle = '#857b70';
      c.beginPath(); c.ellipse(cx, cy, 2.1 * px, 0.3 * px, 0, 0, 7); c.fill();
    }
    // dirt noise + ruts
    for (let i = 0; i < 14000; i++) {
      const zz = GZ0 + r() * GS; const x = roadX(zz) + (r() - 0.5) * 4.0;
      c.fillStyle = ['#938a7e', '#776e64', '#9e9488', '#6a6158'][Math.floor(r() * 4)];
      c.globalAlpha = 0.55;
      c.fillRect((x - GX0) * px, (zz - GZ0) * px, 2 + r() * 5, 2 + r() * 5);
    }
    c.globalAlpha = 0.35; c.fillStyle = '#3f3a34';
    for (let zz = GZ0; zz < GZ0 + GS; zz += 0.2) {
      for (const o of [-0.85, 0.85]) {
        const x = roadX(zz) + o;
        c.beginPath(); c.ellipse((x - GX0) * px, (zz - GZ0) * px, 0.22 * px, 0.25 * px, 0, 0, 7); c.fill();
      }
    }
    c.globalAlpha = 1;
  });


// fine gravel/sand detail (tiles every 1.6 m, ~640 px/m) blended over the road in the ground shader
const GRAVEL_M = 2.4;
const gravelTex = () => {
  const N = 1024;
  const t = canvasTex('gravel', N, N, (c) => {
    const r = rng(77);
    c.fillStyle = '#958d82'; c.fillRect(0, 0, N, N);
    const wrap = (fn: (ox: number, oy: number) => void) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) fn(ox, oy); };
    // sand grain noise
    for (let i = 0; i < 90000; i++) {
      const v = 95 + r() * 75; const w = r();
      c.fillStyle = `rgba(${v + 18 * w},${v + 8 * w},${v - 8},${0.35 + r() * 0.4})`;
      c.fillRect(r() * N, r() * N, 1 + r() * 2.2, 1 + r() * 2.2);
    }
    // soft darker/lighter blotches
    for (let i = 0; i < 160; i++) {
      const x = r() * N, y = r() * N, rad = 30 + r() * 90, dk = r() < 0.5;
      wrap((ox, oy) => {
        const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        g.addColorStop(0, dk ? 'rgba(60,52,44,0.16)' : 'rgba(190,180,165,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      });
    }
    // small stones: lit from the left (sun), shadow to the lower right
    const stone = (x: number, y: number, rx: number, ry: number, a: number, base: number[]) => {
      wrap((ox, oy) => {
        if (x + ox < -40 || x + ox > N + 40 || y + oy < -40 || y + oy > N + 40) return;
        c.save(); c.translate(x + ox, y + oy); c.rotate(a);
        c.fillStyle = 'rgba(35,30,26,0.4)'; c.beginPath(); c.ellipse(rx * 0.22, ry * 0.28, rx * 1.02, ry * 1.0, 0, 0, 7); c.fill();
        const g = c.createLinearGradient(-rx, -ry, rx, ry);
        g.addColorStop(0, `rgb(${base[0] + 45},${base[1] + 42},${base[2] + 38})`);
        g.addColorStop(0.55, `rgb(${base[0]},${base[1]},${base[2]})`);
        g.addColorStop(1, `rgb(${base[0] - 35},${base[1] - 35},${base[2] - 33})`);
        c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fill();
        c.restore();
      });
    };
    // packed cobble/gravel bed: jittered grid of rounded stones, dark gaps between them
    c.fillStyle = 'rgba(62,55,50,0.85)'; c.fillRect(0, 0, N, N);
    const pal = [[150, 140, 132], [136, 126, 118], [160, 150, 140], [122, 114, 108], [145, 132, 124], [130, 124, 120], [168, 158, 148], [114, 106, 100]];
    const G = 46; const cell = N / G;
    for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
      const x = (gx + 0.5 + (r() - 0.5) * 0.7) * cell, y = (gy + 0.5 + (r() - 0.5) * 0.7) * cell;
      const sz = cell * (0.42 + r() * 0.2);
      stone(x, y, sz, sz * (0.72 + r() * 0.28), r() * 3, pal[Math.floor(r() * pal.length)]);
    }
    // a few small chips on top
    for (let i = 0; i < 900; i++) { const sz = 2 + r() * 4; stone(r() * N, r() * N, sz, sz * 0.7, r() * 3, pal[Math.floor(r() * pal.length)]); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.needsUpdate = true;
  return t;
};
function groundMat() {
  const m = std('#ffffff', 0, { map: groundTex(), roughness: 0.95 });
  const prev = m.onBeforeCompile;
  const uGravel = { value: ptex('rocky_trail_diff.jpg', true) };
  const uRoadN = { value: ptex('rocky_trail_nor_gl.jpg', false) };
  const uForest = { value: ptex('forrest_ground_01_diff.jpg', true) };
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.uGravel = uGravel; sh.uniforms.uRoadN = uRoadN; sh.uniforms.uForest = uForest;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uGravel; uniform sampler2D uRoadN; uniform sampler2D uForest; float gRoad;\nfloat roadXg(float z){ return z > 0.0 ? -1.1 : (z > -11.0 ? -1.1 - 0.6*(-z/11.0) : -1.7 + 0.02*pow(-z-11.0,1.15)); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec2 wuv = vWPos.xz / ${GRAVEL_M.toFixed(2)};
          vec3 gv2 = texture2D(uGravel, wuv * 0.31 + 0.37).rgb;
          // two differently scaled/rotated samples blended by a low-frequency mask: no visible tiling
          vec2 ruv = mat2(0.8, -0.6, 0.6, 0.8) * wuv * 0.73 + 0.5;
          vec3 gvA = texture2D(uGravel, wuv).rgb, gvB = texture2D(uGravel, ruv).rgb;
          float lowN = texture2D(uGravel, wuv * 0.07 + 0.21).g;
          vec3 gv = mix(gvA, gvB, smoothstep(0.3, 0.7, gv2.b));
          float dx = abs(vWPos.x - roadXg(vWPos.z));
          float edgeN = (gv2.r - 0.33) * 2.2;
          float road = 1.0 - smoothstep(1.55, 2.15, dx + edgeN * 0.35);
          // wheel ruts slightly darker and smoother
          float rut = exp(-pow((dx - 0.85) / 0.22, 2.0));
          vec3 rc = gv * mix(0.92, 1.1, gv2.g) * (1.0 - rut * 0.1);
          // packed-earth patches (smooth, a little darker/damp) between gravel; tone the busy stones down
          float packed = smoothstep(0.42, 0.58, lowN) * 0.75 + rut * 0.35;
          vec3 earth = vec3(0.3, 0.26, 0.22) * mix(0.85, 1.1, gv2.r);
          rc = mix(rc, earth, clamp(packed * 0.35, 0.0, 0.4));
          rc = mix(rc, vec3(dot(rc, vec3(0.333))), 0.12);
          diffuseColor.rgb = mix(diffuseColor.rgb, rc, road);
          // off-road: modulate the grass ground with the fine noise so it is never flat
          vec3 fg = texture2D(uForest, vWPos.xz / 3.2).rgb;
          vec3 fg2 = texture2D(uForest, mat2(0.8, -0.6, 0.6, 0.8) * vWPos.xz / 5.1).rgb;
          vec3 fgm = mix(fg, fg2, smoothstep(0.3, 0.7, gv2.b));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.55 + 1.1 * fgm / max(0.2, dot(fgm, vec3(0.333)))) * 0.62, (1.0 - road) * 0.8);
          gRoad = road;
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec2 wuvN = vWPos.xz / ${GRAVEL_M.toFixed(2)};
          vec3 tnA = texture2D(uRoadN, wuvN).xyz * 2.0 - 1.0;
          vec3 tnB = texture2D(uRoadN, mat2(0.8, -0.6, 0.6, 0.8) * wuvN * 0.73 + 0.5).xyz * 2.0 - 1.0;
          vec3 tn = mix(tnA, tnB, 0.5);
          // ground is ~flat: tangent = +X, bitangent = -Z in world space
          vec3 wn = normalize(vec3(tn.x * 1.6, 1.0, -tn.y * 1.6));
          vec3 vn = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
          normal = normalize(mix(normal, vn, gRoad * 0.85));
        }`);
  };
  m.customProgramCacheKey = () => 'ground1';
  return m;
}

// loose pebbles on the road: real geometry so they catch the low sun and throw tiny shadows
function Pebbles() {
  const mesh = useMemo(() => {
    const N = 380;
    const geo = new THREE.DodecahedronGeometry(1, 0);
    const mat = std('#ffffff', 0, { roughness: 0.9 });
    const m = new THREE.InstancedMesh(geo, mat, N);
    const r = rng(91); const o = new THREE.Object3D(); const col = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const z = -16 + r() * 22;
      const x = roadX(z) + (r() - 0.5) * 3.4;
      const sz = 0.012 + Math.pow(r(), 2) * 0.03;
      o.position.set(x, sz * 0.25, z);
      o.rotation.set(r() * 3, r() * 3, r() * 3);
      o.scale.set(sz * (0.8 + r() * 0.5), sz * 0.55, sz * (0.8 + r() * 0.5));
      o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      const v = 0.16 + r() * 0.12; col.setRGB(v, v + 0.012, v - 0.01); m.setColorAt(i, col);
    }
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    return m;
  }, []);
  return <primitive object={mesh} />;
}

const hillGeos: THREE.BufferGeometry[] = [];
const hillGeo = (i: number) => (hillGeos[i] ||= lumpyGeo(1, 50 + i, 1, 4));

const cropTex = (key: string, row: string, soil: string) => {
  const t = canvasTex(key, 256, 256, (c) => {
    const r = rng(key.length * 7);
    c.fillStyle = soil; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) { c.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; c.fillRect(r() * 256, r() * 256, 3, 2); }
    for (let x = 0; x < 256; x += 16) {
      for (let y = 0; y < 256; y += 3) { c.fillStyle = row; c.globalAlpha = 0.65 + r() * 0.35; c.fillRect(x + 3 + (r() - 0.5) * 2, y, 8 + r() * 3, 3); }
    }
    c.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); return t;
};

// leaves drifting down from the near crowns (slow spin, sideways sway)
function FallingLeaves({ t }: { t: number }) {
  const { mesh, data } = useMemo(() => {
    const N = 140;
    const g = new THREE.CircleGeometry(0.04, 5); g.scale(1.5, 1, 1);
    const m = new THREE.InstancedMesh(g, std('#ffffff', 0, { roughness: 0.8, side: THREE.DoubleSide }), N);
    m.frustumCulled = false;
    const r = rng(808); const pal = ['#e9b45a', '#d98a3c', '#c95a30', '#f0c46a'].map((x) => new THREE.Color(x));
    const src: [number, number, number][] = [[3.2, 5, -12.8], [-5.4, 5, -15.5], [5.2, 4.5, -11], [-5.6, 4, -13], [6.8, 5, -17], [-7.5, 5, -19]];
    const data = Array.from({ length: N }, (_, i) => {
      const s0 = src[i % src.length];
      m.setColorAt(i, pal[Math.floor(r() * pal.length)]);
      return { x: s0[0] + (r() - 0.5) * 3, y: s0[1] + r() * 1.5, z: s0[2] + (r() - 0.5) * 2, ph: r() * 10, sp: 0.35 + r() * 0.35, sw: 0.3 + r() * 0.5, rot: r() * 6 };
    });
    return { mesh: m, data };
  }, []);
  const d = new THREE.Object3D();
  data.forEach((p, i) => {
    const fallT = (t * p.sp + p.ph) % (p.y / 0.5);
    const y = p.y - fallT * 0.5;
    d.position.set(p.x + Math.sin(t * 1.7 + p.ph) * p.sw + fallT * 0.25, Math.max(0.03, y), p.z + Math.cos(t * 1.3 + p.ph) * 0.2);
    d.rotation.set(t * 3 + p.rot, t * 2 + p.ph, Math.sin(t * 4 + p.ph));
    d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
}

// distant conifer forest: thousands of tiered spruces, varied height/tone; the fog turns them into hazy blue layers
function Forest() {
  const mesh = useMemo(() => {
    const tiers: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 4; k++) {
      const c = new THREE.ConeGeometry(0.42 - k * 0.08, 0.42, 7, 1, true);
      c.translate(0, 0.28 + k * 0.2, 0); tiers.push(c);
    }
    const trunk = new THREE.CylinderGeometry(0.025, 0.035, 0.3, 5); trunk.translate(0, 0.15, 0);
    const g = mergeGeometries([trunk, ...tiers.map((t) => t.toNonIndexed()) as any].map((x) => x.index ? x.toNonIndexed() : x))!;
    const mat = std('#ffffff', 0, { roughness: 1, side: THREE.DoubleSide });
    const N = 2200;
    const m = new THREE.InstancedMesh(g, mat, N);
    const r = rng(404); const d = new THREE.Object3D(); const col = new THREE.Color();
    let k = 0;
    while (k < N) {
      const x = (r() - 0.5) * 300, z = -78 - Math.pow(r(), 0.7) * 100;
      // forest patches, not a uniform carpet
      if (noise3(x * 0.03, 0, z * 0.03) < -0.15) continue;
      if (Math.abs(x - roadX(z)) < 6) continue;
      const h = 5 + r() * 6;
      d.position.set(x, 0, z); d.rotation.set(0, r() * 6, (r() - 0.5) * 0.05);
      d.scale.set(h * (0.33 + r() * 0.12), h, h * (0.33 + r() * 0.12));
      d.updateMatrix(); m.setMatrixAt(k, d.matrix);
      col.set(CONIF[Math.floor(r() * CONIF.length)]).multiplyScalar(0.75 + r() * 0.4);
      m.setColorAt(k, col); k++;
    }
    m.castShadow = false; m.receiveShadow = false;
    return m;
  }, []);
  return <primitive object={mesh} />;
}

// low autumn shrubs along the fields: clusters of lumpy masses (no capsules/spheres)
function Shrubs() {
  const mesh = useMemo(() => {
    const r = rng(515); const geos: THREE.BufferGeometry[] = [];
    const pals = [RED, ORANGE, ['#b8873a', '#9c6f30']];
    for (let i = 0; i < 26; i++) {
      const cx = (i % 2 ? 1 : -1) * (8 + (i % 7) * 4.2), cz = -20 - i * 2.2;
      const len = 2 + (i % 3);
      const pal = pals[i % 3];
      for (let j = 0; j < 4 + (i % 3); j++) {
        const rad = 0.35 + r() * 0.3;
        const g = lumpyGeo(rad, 700 + i * 10 + j, 0.7, 2);
        g.translate(cx + (r() - 0.5) * len, rad * 0.45, cz + (r() - 0.5) * 0.6);
        const base = new THREE.Color(pal[Math.floor(r() * pal.length)]);
        const nrm = g.attributes.normal as THREE.BufferAttribute; const cols = new Float32Array(nrm.count * 3); const t = new THREE.Color();
        for (let v = 0; v < nrm.count; v++) { t.set('#3f2614').lerp(base, 0.4 + 0.6 * Math.max(0, Math.min(1, nrm.getY(v) * 0.6 + 0.45))); cols[v * 3] = t.r; cols[v * 3 + 1] = t.g; cols[v * 3 + 2] = t.b; }
        g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        geos.push(g);
      }
    }
    const geo = mergeGeometries(geos)!;
    const m = new THREE.Mesh(geo, leafify(std('#ffffff', 0, { vertexColors: true, roughness: 1 }), 'leafC'));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }, []);
  return <primitive object={mesh} />;
}

const bladeGeo = (() => {
  const g = new THREE.BufferGeometry();
  const v = new Float32Array([-0.02, 0, 0, 0.02, 0, 0, 0.0, 1, 0.012, -0.008, 0.55, 0.004, 0.008, 0.55, 0.004]);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.setIndex([0, 1, 4, 0, 4, 3, 3, 4, 2]);
  const col = new Float32Array([0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 1.15, 1.15, 1.15, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9]);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // up-facing normals: soft, evenly lit blades instead of faceted low-poly shading
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0,1,0, 0,1,0, 0,1,0, 0,1,0, 0,1,0]), 3));
  return g;
})();

function Grass() {
  const mesh = useMemo(() => {
    const N = 95000;
    const mat = std('#ffffff', 0, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }, 0.08);
    const m = new THREE.InstancedMesh(bladeGeo, mat, N);
    const r = rng(5);
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    const fresh = ['#cadb62', '#b8cd58', '#d6e370', '#aec453', '#c3d566'].map((x) => new THREE.Color(x));
    const dry = ['#d2c770', '#c4b862', '#b9b25c'].map((x) => new THREE.Color(x));
    const deep = ['#8fae45', '#7f9f3e'].map((x) => new THREE.Color(x));
    let k = 0, guard = 0;
    while (k < N && guard++ < N * 6) {
      const z = -16 + r() * 26;
      const x = (r() - 0.5) * 22;
      const dr = Math.abs(x - roadX(z));
      if (dr < 1.95 + r() * 0.4) continue;
      if (Math.abs(x) > 4 + (z + 16) * 0.15 && r() < 0.5) continue;
      // meadow structure: bare/trampled patches, lush clumps, dry streaks — never a uniform carpet
      const nA = noise3(x * 0.9, 0, z * 0.9), nB = noise3(x * 0.35 + 7, 1, z * 0.35), nC = noise3(x * 2.2, 3, z * 2.2);
      if (nA < -0.45 && r() < 0.8) continue;
      if (dr < 2.6 && nC < -0.1 && r() < 0.6) continue; // ragged road edge
      const tuft = nC > 0.35 && r() < 0.5;
      const h = (0.05 + r() * 0.08 + Math.max(0, nB) * 0.07 + (tuft ? 0.1 + r() * 0.1 : 0)) * (dr < 2.4 ? 0.8 : 1);
      d.position.set(x, 0, z);
      d.rotation.set((r() - 0.5) * 0.7, r() * Math.PI, (r() - 0.5) * 0.7);
      d.scale.set(0.5 + r() * 0.5, h, 1);
      d.updateMatrix();
      m.setMatrixAt(k, d.matrix);
      const dk = Math.max(0, Math.min(1, nB * 1.3 + 0.2));
      if (r() < 0.12 + Math.max(0, -nB) * 0.3) c.copy(dry[Math.floor(r() * dry.length)]);
      else c.copy(fresh[Math.floor(r() * fresh.length)]).lerp(deep[Math.floor(r() * deep.length)], dk * 0.6);
      c.multiplyScalar(0.88 + r() * 0.24);
      m.setColorAt(k, c);
      k++;
    }
    m.count = k;
    m.receiveShadow = true;
    return m;
  }, []);
  return <primitive object={mesh} />;
}

function Leaves() {
  const mesh = useMemo(() => {
    const N = 1600;
    const g = new THREE.CircleGeometry(0.035, 5);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(g, std('#ffffff', 0, { roughness: 0.8 }), N);
    const r = rng(9);
    const d = new THREE.Object3D();
    const pal = ['#c23a24', '#d4502b', '#a82e1e', '#e07a2e'].map((x) => new THREE.Color(x));
    for (let k = 0; k < N; k++) {
      const z = -30 + r() * 38;
      let x = (r() - 0.5) * 18;
      if (Math.abs(x - roadX(z)) < 1.2 && r() < 0.6) x += 4; // some drift onto the road edges
      d.position.set(x, 0.02 + r() * 0.03, z);
      d.rotation.set(0, r() * 6, 0);
      const s = 0.7 + r() * 1.3;
      d.scale.set(s * 1.4, 1, s);
      d.updateMatrix();
      m.setMatrixAt(k, d.matrix);
      m.setColorAt(k, pal[Math.floor(r() * pal.length)]);
    }
    return m;
  }, []);
  return <primitive object={mesh} />;
}

const leafCardTex = () =>
  canvasTex('leafcard', 64, 64, (c) => {
    c.clearRect(0, 0, 64, 64); c.scale(1, 1);
    c.fillStyle = '#fff';
    // a sprig of 6 small pointed leaves
    for (const [x, y, a] of [[22, 30, 0.5], [40, 22, -0.4], [34, 44, 1.2], [46, 38, 0.2], [18, 44, -0.9], [30, 16, 1.6]] as const) {
      c.save(); c.translate(x, y); c.rotate(a);
      c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(0, -9, 12, 0); c.quadraticCurveTo(0, 9, -12, 0); c.fill();
      c.restore();
    }
  });
function LeafCards({ trees }: { trees: { p: [number, number, number]; h: number; w: number; kind: string; pal: string[]; seed: number; n: number }[] }) {
  const mesh = useMemo(() => {
    const list: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const r = rng(99);
    const d = new THREE.Object3D();
    for (const tr of trees) {
      if (tr.kind === 'cone') continue;
      const near = Math.abs(tr.p[2]) < 25;
      if (!near) continue; // far crowns are solid masses: no alpha cards to shimmer at distance
      for (const cl of clumps(tr.seed, tr.h, tr.w, tr.n, tr.kind as any)) {
        // a fringe of small leaf sprigs: hanging under each mass and breaking its silhouette (never covering it)
        const per = 55;
        const ctr = new THREE.Vector3(tr.p[0] + cl.x, tr.p[1] + cl.y, tr.p[2] + cl.z);
        for (let i = 0; i < per; i++) {
          const u = -0.9 + r() * 1.3, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
          const n = new THREE.Vector3(Math.cos(a) * s, u * 0.6, Math.sin(a) * s).normalize();
          d.position.copy(ctr).addScaledVector(n, cl.rad * (0.9 + r() * 0.25));
          if (u < -0.3) d.position.y -= cl.rad * 0.25 * r();
          d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
          d.rotateZ(r() * Math.PI * 2); d.rotateX((r() - 0.5) * 0.8);
          d.scale.setScalar(0.22 * (0.7 + r() * 0.6));
          d.updateMatrix();
          const base = new THREE.Color(tr.pal[Math.floor(r() * tr.pal.length)]);
          const lift = 0.55 + 0.35 * ((u + 1) / 2) + (r() - 0.5) * 0.12;
          list.push({ m: d.matrix.clone(), c: base.multiplyScalar(lift) });
        }
      }
    }
    const g = new THREE.PlaneGeometry(1, 1);
    const mat = std('#ffffff', 0, { map: leafCardTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 }, 0.0);
    const m = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach((it, i) => { m.setMatrixAt(i, it.m); m.setColorAt(i, it.c); });
    m.castShadow = true; m.receiveShadow = true;
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafCardTex(), alphaTest: 0.5 });
    return m;
  }, [trees]);
  return <primitive object={mesh} />;
}

function Flowers() {
  const mesh = useMemo(() => {
    const N = 7000;
    const g = new THREE.CircleGeometry(0.03, 6);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(g, std('#ffffff', 0, { roughness: 0.8 }), N);
    const r = rng(17);
    const d = new THREE.Object3D();
    const pal = ['#8fa8e8', '#f4f1e6', '#e8d06a', '#c9a0e0', '#e0473a', '#f2f0ea', '#d94a6a'].map((x) => new THREE.Color(x));
    let k = 0, guard = 0;
    while (k < N && guard++ < N * 20) {
      const z = -70 + r() * 76, x = (r() - 0.5) * 70;
      if (Math.abs(x - roadX(z)) < 2.4) continue;
      // flowers grow in drifts, not evenly sprinkled
      if (noise3(x * 0.25, 5, z * 0.25) < 0.1 && r() < 0.85) continue;
      d.position.set(x, 0.12 + r() * 0.12, z);
      d.scale.setScalar(0.6 + r() * 0.8);
      d.updateMatrix();
      m.setMatrixAt(k, d.matrix);
      m.setColorAt(k, pal[Math.floor(r() * pal.length)]);
      k++;
    }
    return m;
  }, []);
  return <primitive object={mesh} />;
}

// Sky dome: blue → gray
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uGray: { value: 0 }, uVoid: { value: 0 } },
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vD; uniform float uGray, uVoid;
    void main(){
      float h = clamp(vD.y, 0., 1.);
      vec3 blue = mix(vec3(0.24,0.44,0.78), vec3(0.045,0.15,0.5), pow(h, 0.42));
      vec3 gray = mix(vec3(0.33,0.33,0.34), vec3(0.20,0.20,0.215), pow(h, 0.6));
      vec3 vd = mix(vec3(0.27,0.265,0.275), vec3(0.18,0.178,0.195), pow(h, 0.6));
      vec3 c = mix(blue, gray, uGray);
      c = mix(c, vd, uVoid);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
});
export const SKY = skyMat.uniforms;

// Void grid floor
const gridMat = new THREE.ShaderMaterial({
  uniforms: { uFogC: { value: new THREE.Color('#8e8d90') } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW; uniform vec3 uFogC;
    void main(){
      vec2 g = abs(fract(vW.xz / 1.3 + 0.5) - 0.5) / fwidth(vW.xz / 1.3);
      float line = 1.0 - min(min(g.x, g.y), 1.0);
      float d = length(vW.xz - cameraPosition.xz);
      vec3 base = vec3(0.165, 0.16, 0.165);
      vec3 c = mix(base, vec3(0.62, 0.62, 0.64), line * 0.9);
      float shadow = 1.0 - 0.55 * exp(-dot(vW.xz, vW.xz) / 0.35);
      c *= shadow;
      float f = smoothstep(12.0, 70.0, d);
      c = mix(c, uFogC, f);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});

// Soft painted cumulus on camera-facing cards (no more sphere "bubbles")
function cloudTex(seed: number) {
  return canvasTex('cloud' + seed, 512, 256, (c) => {
    const r = rng(seed);
    c.clearRect(0, 0, 512, 256);
    const blobs: [number, number, number][] = [];
    const n = 26;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const x = 70 + u * 372 + (r() - 0.5) * 30;
      const hump = Math.sin(u * Math.PI);
      const rad = 28 + hump * 55 * (0.6 + r() * 0.5);
      blobs.push([x, 200 - rad * 0.75 - hump * 25 * r(), rad]);
    }
    // body: soft white blobs
    for (const [x, y, rad] of blobs) {
      const g = c.createRadialGradient(x, y - rad * 0.3, rad * 0.1, x, y, rad);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(250,251,253,0.95)'); g.addColorStop(1, 'rgba(240,244,250,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
    }
    // flat, slightly blue-grey underside
    c.globalCompositeOperation = 'source-atop';
    const sh = c.createLinearGradient(0, 120, 0, 215);
    sh.addColorStop(0, 'rgba(170,185,205,0)'); sh.addColorStop(1, 'rgba(150,168,192,0.75)');
    c.fillStyle = sh; c.fillRect(0, 0, 512, 256);
    c.globalCompositeOperation = 'destination-out';
    const cut = c.createLinearGradient(0, 196, 0, 214);
    cut.addColorStop(0, 'rgba(0,0,0,0)'); cut.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = cut; c.fillRect(0, 196, 512, 60);
    c.globalCompositeOperation = 'source-over';
  });
}
function Clouds() {
  const camera = useThree((st) => st.camera);
  const items = useMemo(() => {
    const spots: [number, number, number, number, number][] = [
      [-46, 30, -120, 44, 1], [-10, 36, -150, 38, 2], [26, 32, -135, 46, 3], [58, 27, -118, 40, 4], [-85, 40, -160, 52, 5], [92, 42, -170, 54, 6], [8, 46, -190, 40, 7], [-34, 50, -200, 48, 8],
    ];
    return spots.map(([x, y, z, w, sd]) => ({
      x, y, z, w,
      mat: new THREE.MeshBasicMaterial({ map: cloudTex(sd), transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.05, 1.05, 1.05) }),
    }));
  }, []);
  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} material={it.mat} position={[it.x, it.y, it.z]} quaternion={camera.quaternion} scale={[it.w, it.w / 1.7, 1]} renderOrder={-5}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
}

export const World: React.FC<{ t: number; cloudsOn: boolean; soldiers: React.ReactNode; tankSoldier: React.ReactNode; boothSoldier: React.ReactNode; carMode?: boolean }> = ({
  t, cloudsOn, soldiers, tankSoldier, boothSoldier, carMode,
}) => {
  const gMat = useMemo(() => groundMat(), []);
  const farMat = useMemo(() => std('#8fa83e', 0, { roughness: 1 }), []);
  const fieldRed = useMemo(() => std('#b8462c', 0, { roughness: 1 }), []);
  const fieldYel = useMemo(() => std('#c9a24a', 0, { roughness: 1 }), []);
  const bushMat = useMemo(() => std('#c8662e', 0, { roughness: 1 }), []);
  const hillMat = useMemo(() => std('#7f9a52', 0, { roughness: 1 }), []);
  // distant ridges keep their own baked haze (fog would flatten them into the sky colour)
  const mountFar = useMemo(() => std('#9cb0cc', 3, { roughness: 1, fog: false }), []);
  const mountNear = useMemo(() => std('#7f97b4', 3, { roughness: 1, fog: false }), []);
  const footMat = useMemo(() => leafify(std('#3f5a44', 0, { roughness: 1 }), 'leafD'), []);
  const cropMatA = useMemo(() => std('#ffffff', 0, { map: cropTex('cropA', '#7da23a', '#6b5038'), roughness: 1 }), []);
  const cropMatB = useMemo(() => std('#ffffff', 0, { map: cropTex('cropB', '#c9a94a', '#7a5a3c'), roughness: 1 }), []);
  const trees = useMemo(() => {
    const r = rng(33);
    const list: { p: [number, number, number]; h: number; w: number; kind: any; pal: string[]; seed: number; n: number }[] = [
      { p: [3.2, 0, -12.8], h: 6.6, w: 1.7, kind: 'birch', pal: ORANGE, seed: 1, n: 34 },
      { p: [-5.4, 0, -15.5], h: 6.8, w: 2.2, kind: 'birch', pal: ORANGE, seed: 2, n: 30 },
      { p: [5.2, 0, -11], h: 5.8, w: 2.4, kind: 'birch', pal: ORANGE, seed: 3, n: 30 },
      { p: [-5.6, 0, -13], h: 5.0, w: 2.6, kind: 'round', pal: MIXED, seed: 4, n: 30 },
      { p: [6.8, 0, -17], h: 6.0, w: 2.8, kind: 'birch', pal: ORANGE, seed: 5, n: 30 },
      { p: [-7.5, 0, -19], h: 6.4, w: 2.8, kind: 'birch', pal: ORANGE, seed: 6, n: 30 },
      { p: [5.5, 0, -24], h: 3.2, w: 2.4, kind: 'round', pal: RED, seed: 7, n: 22 },
      { p: [-4.6, 0, -22], h: 3.0, w: 2.2, kind: 'round', pal: RED, seed: 8, n: 22 },
    ];
    // shadow casters just out of frame on the sun side: their crowns throw the big soft blobs across the road
    // placed so the blobs land on the road in front of / behind the hero, leaving him in sun
    for (const [x, z, h] of [[-10.4, 5.5, 5.5], [-10, -3.5, 6], [-10.8, -10.5, 6]] as const) {
      list.push({ p: [x, 0, z], h, w: 2.2, kind: 'round', pal: ORANGE, seed: 60 + Math.round(-x * 3 + z), n: 10 });
    }
    // off-screen trees left of camera: they throw long shadows across the road
    for (let i = 0; i < 46; i++) {
      const side = r() < 0.5 ? -1 : 1;
      const z = -20 - r() * 45;
      const x = side * (4 + r() * 26);
      const kind = r() < 0.6 ? 'round' : 'birch';
      list.push({ p: [x, 0, z], h: 3 + r() * 4, w: 2 + r() * 2.5, kind, pal: r() < 0.4 ? RED : r() < 0.7 ? ORANGE : MIXED, seed: 100 + i, n: 16 });
    }
    for (let i = 0; i < 140; i++) {
      const x = -90 + i * 1.35 + r() * 1.2, z = -70 - r() * 30;
      // deciduous accents only: the conifer mass is the instanced Forest below
      if (r() < 0.3) list.push({ p: [x, 0, z], h: 5 + r() * 3, w: 3, kind: 'round', pal: r() < 0.5 ? RED : ORANGE, seed: 900 + i, n: 6 });
    }
    return list;
  }, []);
  return (
    <group>
      <mesh material={skyMat} renderOrder={-10}>
        <sphereGeometry args={[480, 32, 16]} />
      </mesh>
      {cloudsOn && <Clouds />}
      <mesh material={gridMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]}>
        <planeGeometry args={[600, 600]} />
      </mesh>
      {/* ground detail + far ground */}
      <mesh material={gMat} rotation={[-Math.PI / 2, 0, 0]} position={[GX0 + GS / 2, 0, GZ0 + GS / 2]} receiveShadow>
        <planeGeometry args={[GS, GS]} />
      </mesh>
      <mesh material={farMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, -150]} receiveShadow>
        <ringGeometry args={[0, 260, 48]} />
      </mesh>
      {/* field strips */}
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i} material={i % 3 === 0 ? fieldYel : fieldRed} rotation={[-Math.PI / 2, 0, 0]} position={[(i % 2 ? 1 : -1) * (14 + (i % 4) * 7), 0.01, -34 - i * 4.5]}>
          <planeGeometry args={[16, 0.9]} />
        </mesh>
      ))}
      {/* crop fields: rows of green on ploughed earth, laid in patchwork */}
      {[[11, -25, 0.08, 14, 7], [-15, -27, -0.1, 12, 6], [-26, -38, 0.12, 26, 10], [24, -42, -0.08, 30, 12], [-34, -52, 0.3, 30, 9], [32, -55, 0.2, 26, 10], [-12, -48, -0.15, 14, 6], [14, -32, 0.05, 12, 5]].map(([x, z, ry, w, d], i) => (
        <mesh key={'f' + i} material={i % 2 ? cropMatB : cropMatA} rotation={[-Math.PI / 2, 0, ry]} position={[x, 0.012, z]} receiveShadow>
          <planeGeometry args={[w, d]} />
        </mesh>
      ))}
      {/* far mountain ridge: hazed by the fog into pale blue layers */}
      {[[-140, -330, 170, 55], [10, -350, 190, 70], [170, -330, 160, 50], [-60, -300, 110, 34], [90, -305, 120, 38]].map(([x, z, w, h], i) => (
        <mesh key={'mt' + i} visible={t < 2.3 || t > 7.55} material={i < 3 ? mountFar : mountNear} position={[x, -6, z]} scale={[w, h, 40]} geometry={hillGeo(10 + i)} />
      ))}
      {/* forested foothills between the village and the mountains */}
      {[[-90, -140, 70, 16], [-20, -150, 80, 20], [60, -145, 75, 17], [130, -135, 60, 14], [-150, -130, 60, 13]].map(([x, z, w, h], i) => (
        <mesh key={'fh' + i} material={footMat} position={[x, -3, z]} scale={[w, h, 26]} geometry={hillGeo(20 + i)} />
      ))}
      <Shrubs />
      <Forest />
      <Flowers />
      {/* hills */}
      {[[-60, -200, 70, 18], [40, -210, 90, 22], [130, -190, 70, 16], [-150, -180, 70, 20]].map(([x, z, w, h], i) => (
        <mesh key={i} material={hillMat} position={[x, -2, z]} scale={[w, h * 1.6, 30]} geometry={hillGeo(i)} />
      ))}
      {/* village */}
      {[[-26, -58, 0.3], [-17, -63, -0.2], [-7, -66, 0.1], [12, -61, 0.4], [22, -57, -0.3], [33, -64, 0.2], [-36, -66, 0.1], [4, -74, 0], [44, -70, 0.5],
        [-48, -62, 0.2], [-55, -70, -0.4], [-30, -75, 0.6], [-20, -82, 0.1], [18, -80, -0.2], [28, -76, 0.3], [52, -63, 0.1], [60, -75, -0.3], [-64, -80, 0.4], [-8, -86, 0.2], [38, -88, 0.5], [-42, -90, -0.1]].map(([x, z, ry], i) => (
        <House key={i} position={[x, 0, z]} rotY={ry} s={0.8 + (i % 3) * 0.15} />
      ))}
      {[[9, -30], [13, -36], [-11, -33], [-16, -40], [19, -44], [-22, -28]].map(([x, z], i) => (
        <Haystack key={i} position={[x, 0, z]} s={0.9 + (i % 2) * 0.3} />
      ))}
      {trees.map((tr, i) => (
        <Tree key={i} position={tr.p} h={tr.h} w={tr.w} kind={tr.kind} palette={tr.pal} seed={tr.seed} n={tr.n} sway={i < 8} />
      ))}
      <LeafCards trees={trees} />
      <Grass />
      <Pebbles />
      <Leaves />
      <FallingLeaves t={t} />
      {/* border post */}
      {carMode ? <ToyCar position={[-0.35, 0, -10.6]} rotY={0.055} /> : <Tank position={[-1.75, 0, -11.0]} rotY={-0.42} s={1.09}>{tankSoldier}</Tank>}
      <Booth position={[1.75, 0, -10.6]} rotY={-0.5} s={0.84}>{boothSoldier}</Booth>
      <Flag position={[-2.0, 0, -8.6]} t={t} height={4.3} striped />
      <Barrier position={[-2.0, 0, -8.6]} />
      <ScanProps />
      <Hedgehog position={[-2.6, 0, -6.2]} rotY={0.4} />
      <Hedgehog position={[2.3, 0, -7.0]} rotY={-0.3} />
      <Hedgehog position={[2.9, 0, -6.4]} rotY={0.8} s={0.95} />
      <Hedgehog position={[-3.9, 0, -7.6]} rotY={-0.6} />
      <Hedgehog position={[2.05, 0, -8.2]} rotY={0.2} s={0.9} />
      <Hedgehog position={[-1.2, 0, -3.6]} rotY={1.1} s={0.85} />
      <Poles pts={[[2.4, -15], [4.2, -27], [6.5, -39], [9.2, -51]]} />
      {soldiers}
    </group>
  );
};
