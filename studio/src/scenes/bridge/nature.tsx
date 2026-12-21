import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {WORLD} from './horizon34';
import {useThree} from '@react-three/fiber';
import {continueRender, staticFile} from 'remotion';
import {useGLB} from '../../three/glb';
import {rnd} from '../crumple/pbr';

/*
 * Real scanned plants and props for ep34, all Poly Haven CC0 (see public/ep34_bridge/ASSETS.md):
 * island_tree_01 / island_tree_02 / tree_small_02 (light versions made on the runner: "lite" near, "far" for the background),
 * grass_medium_01 tufts, shrub_04 ground plants, boulder_01, street_lamp_01.
 */
type V3 = [number, number, number];
const url = (slug: string, file: string) => staticFile(`ep34_bridge/ph/${slug}/${file}`);

/** release the frame hold once the loaded model has been drawn once */
function useRelease(ready: boolean, hold: number) {
  const {advance} = useThree();
  const done = useRef(false);
  useLayoutEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { advance(performance.now()); continueRender(hold); }));
  });
}
/** leaves and grass come as alpha-blended cards: draw them alpha-tested instead (no sorting, they take shadows) */
function fixMats(root: THREE.Object3D, shadow: boolean) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = shadow; m.receiveShadow = true;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((mm) => {
      const s = mm as THREE.MeshStandardMaterial;
      if (s.transparent || s.alphaTest > 0 || /leaves|grass|shrub/.test(s.name)) { s.transparent = false; s.alphaTest = 0.45; s.depthWrite = true; s.side = THREE.DoubleSide; }
    });
  });
}

export type TreeKind = 'island_tree_01' | 'island_tree_02' | 'tree_small_02';
export type TreeSpot = {p: V3; h: number; kind: TreeKind; rot?: number};
/** a group of scanned trees sharing one loaded model per kind; h = height in metres */
export const Trees: React.FC<{spots: TreeSpot[]; lod: 'lite' | 'far'; shadow?: boolean}> = ({spots, lod, shadow = true}) => {
  const kinds = useMemo(() => Array.from(new Set(spots.map((s) => s.kind))), [spots]);
  return <>{kinds.map((k) => <TreeKindGroup key={k} kind={k} lod={lod} shadow={shadow} spots={spots.filter((s) => s.kind === k)} />)}</>;
};
const TreeKindGroup: React.FC<{kind: TreeKind; lod: 'lite' | 'far'; shadow: boolean; spots: TreeSpot[]}> = ({kind, lod, shadow, spots}) => {
  const {gltf, hold} = useGLB(url(kind, `${kind}_${lod}.gltf`));
  const objs = useMemo(() => {
    if (!gltf) return null;
    fixMats(gltf.scene, shadow);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const H = box.max.y - box.min.y;
    return spots.map((s) => {
      const o = gltf.scene.clone(true);
      const k = s.h / H;
      o.scale.setScalar(k); o.position.set(s.p[0], s.p[1] - box.min.y * k, s.p[2]); o.rotation.set(0, s.rot ?? 0, 0);
      return o;
    });
  }, [gltf, spots, shadow]);
  useRelease(!!objs, hold);
  return <group>{objs?.map((o, i) => <primitive key={i} object={o} />)}</group>;
};

/** many copies of a small scanned plant/prop as instanced meshes (one per sub-mesh of the model) */
export type Scatter = {p: V3; s: number; r: number};
export const Instanced: React.FC<{slug: string; items: Scatter[]; shadow?: boolean; variants?: boolean}> = ({slug, items, shadow = false, variants = false}) => {
  const {gltf, hold} = useGLB(url(slug, `${slug}_1k.gltf`));
  const meshes = useMemo(() => {
    if (!gltf) return null;
    fixMats(gltf.scene, shadow);
    gltf.scene.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = [];
    gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) parts.push(o as THREE.Mesh); });
    // variants: the model holds several separate tufts side by side; give each item one of them, recentred
    const groups = variants ? parts.map((m) => [m]) : [parts];
    const out: THREE.InstancedMesh[] = [];
    const tmp = new THREE.Object3D();
    groups.forEach((ms, gi) => {
      const mine = variants ? items.filter((_, i) => i % groups.length === gi) : items;
      if (!mine.length) return;
      ms.forEach((m) => {
        const geo = m.geometry.clone();
        geo.applyMatrix4(m.matrixWorld);
        if (variants) { geo.computeBoundingBox(); const b = geo.boundingBox!; geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); }
        const im = new THREE.InstancedMesh(geo, m.material, mine.length);
        mine.forEach((it, i) => { tmp.position.set(...it.p); tmp.rotation.set(0, it.r, 0); tmp.scale.setScalar(it.s); tmp.updateMatrix(); im.setMatrixAt(i, tmp.matrix); });
        im.instanceMatrix.needsUpdate = true; im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false;
        out.push(im);
      });
    });
    return out;
  }, [gltf, items, shadow, variants]);
  useRelease(!!meshes, hold);
  return <group>{meshes?.map((m, i) => <primitive key={i} object={m} />)}</group>;
};

/** scatter n items over rectangles [x0, x1, z0, z1], skipping anything a keep-out test rejects */
export function scatter(seed: number, n: number, rects: [number, number, number, number][], s: [number, number], y: (x: number, z: number) => number, out?: (x: number, z: number) => boolean): Scatter[] {
  const r = rnd(seed), res: Scatter[] = [];
  const area = rects.map(([a, b, c, d]) => Math.abs((b - a) * (d - c)));
  const tot = area.reduce((p, q) => p + q, 0);
  let tries = 0;
  while (res.length < n && tries++ < n * 20) {
    let u = r() * tot, k = 0;
    while (u > area[k] && k < rects.length - 1) { u -= area[k]; k++; }
    const [x0, x1, z0, z1] = rects[k];
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
    if (out && out(x, z)) continue;
    res.push({p: [x, y(x, z), z], s: s[0] + r() * (s[1] - s[0]), r: r() * Math.PI * 2});
  }
  return res;
}

/*
 * A real-looking meadow up close: thousands of single grass blades drawn as one instanced mesh.
 * Each blade is a thin curved, tapering strip; dark at the root, lit green / yellow-green / a few dry ones at the tip,
 * swaying in a slow breeze that moves across the field in one direction. Blades are shaded with up-facing normals
 * (like the lawn under them) so their back sides never go black, and they fade out in density and height toward the
 * edge of each patch so the lawn texture takes over without a line.
 */
export type Patch = {c: [number, number]; r: number};
export const GrassField: React.FC<{t: number; patches: Patch[]; perM2: number; seed: number; h: [number, number]; out?: (x: number, z: number) => boolean}> = ({t, patches, perM2, seed, h, out}) => {
  const mesh = useMemo(() => {
    // blade: 4 segments, curved forward along +z, 1 m tall before scaling
    const SEG = 4, pos: number[] = [], nor: number[] = [], hh: number[] = [], idx: number[] = [];
    for (let i = 0; i <= SEG; i++) {
      const v = i / SEG, w = 0.5 * (1 - Math.pow(v, 1.4)) * (i === SEG ? 0 : 1), y = v, z = 0.22 * v * v;
      pos.push(-w, y, z, w, y, z);
      const up = new THREE.Vector3(0, 1, 0).multiplyScalar(0.85).add(new THREE.Vector3(0, -0.44 * v, 1).multiplyScalar(0.15)).normalize();
      nor.push(up.x, up.y, up.z, up.x, up.y, up.z); hh.push(v, v);
      if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('bh', new THREE.Float32BufferAttribute(hh, 1));
    geo.setIndex(idx);
    // place blades: dense in the middle of each patch, thinning and shortening toward its edge
    const r = rnd(seed), items: {x: number; z: number; s: number; ry: number; w: number; c: THREE.Color}[] = [];
    // kit pass (WORLD.kit): cleaner, more saturated greens with a fresh light green and a few dry straw tips, as the look sheet asks
    const tips = (WORLD.kit ? ['#7fc040', '#9ad04c', '#62ad36', '#b6d75a', '#4f9a30', '#d8c36a'] : ['#8fb84a', '#a3c457', '#79a83d', '#b5c463', '#6f9e3a', '#c2b86a']).map((c) => new THREE.Color(c));
    patches.forEach((p) => {
      const n = Math.round(Math.PI * p.r * p.r * perM2 * 0.55);
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * p.r, x = p.c[0] + Math.cos(a) * d, z = p.c[1] + Math.sin(a) * d;
        const f = d / p.r, keep = f < 0.55 ? 1 : 1 - (f - 0.55) / 0.45;
        if (r() > keep * keep) continue;
        if (out && out(x, z)) continue;
        const k = r();
        items.push({x, z, s: (h[0] + r() * (h[1] - h[0])) * (0.45 + 0.55 * keep), ry: r() * Math.PI * 2, w: 0.022 + r() * 0.03,
          c: tips[k < 0.08 ? 5 : Math.floor(r() * 5)].clone().multiplyScalar(0.85 + r() * 0.3)});
      }
    });
    const mat = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.82, side: THREE.DoubleSide});
    const uT = {value: 0};
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = uT;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float bh;\nuniform float uT;\nvarying float vBH;')
        .replace('#include <project_vertex>', `
          vec4 wp = instanceMatrix * vec4(transformed, 1.0);
          vec3 ip = instanceMatrix[3].xyz;
          float g = sin(uT * 1.3 - ip.x * 0.21 - ip.z * 0.13) * 0.5 + 0.5;
          float wv = (0.05 + 0.16 * g + 0.04 * sin(uT * 3.1 + ip.x * 1.7 + ip.z * 2.3)) * bh * bh * length(instanceMatrix[1].xyz);
          wp.x += wv * 0.82; wp.z += wv * 0.57; wp.y -= wv * wv * 0.6;
          vec4 mvPosition = modelViewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;
          vBH = bh;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vBH;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb = mix(vec3(0.10, 0.17, 0.05), diffuseColor.rgb, smoothstep(0.0, 0.85, vBH));`)
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += diffuseColor.rgb * 0.06 * vBH;`);
    };
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    const tmp = new THREE.Object3D();
    items.forEach((it, i) => {
      tmp.position.set(it.x, 0, it.z); tmp.rotation.set(0, it.ry, 0); tmp.scale.set(it.w, it.s, it.s); tmp.updateMatrix();
      im.setMatrixAt(i, tmp.matrix); im.setColorAt(i, it.c);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
    (im.userData as {uT: {value: number}}).uT = uT;
    return im;
  }, [patches, perM2, seed, h, out]);
  (mesh.userData as {uT: {value: number}}).uT.value = t;
  return <primitive object={mesh} />;
};
