import React, {useEffect, useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Toon ink line around 3D objects (the reference cars and sets carry a dark contour).
 * Inverted hull: each mesh gets a back-face twin pushed out along smoothed normals.
 * width is in world metres, corrected for the mesh's world scale. Meshes whose
 * positions change (the crumpling body) get their hull rebuilt when the attribute version moves.
 */
const shared = new Map<string, THREE.BufferGeometry>();
function buildHull(g: THREE.BufferGeometry) {
  const base = new THREE.BufferGeometry();
  base.setAttribute('position', g.attributes.position.clone());
  if (g.index) base.setIndex(g.index.clone());
  const h = mergeVertices(base, 1e-4);
  h.computeVertexNormals();
  base.dispose();
  return h;
}
function inkMat(width: number, color: string, below = 0) {
  const m = new THREE.MeshBasicMaterial({color, side: THREE.BackSide, toneMapped: false});
  m.onBeforeCompile = (sh) => {
    sh.uniforms.inkW = {value: width}; sh.uniforms.inkBelow = {value: below};
    // below > 0: the line only runs along the lower edges (it fades out above that world height)
    sh.vertexShader = 'uniform float inkW, inkBelow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float inkK = 1.0;
      if (inkBelow > 0.0) { float wy = (modelMatrix * vec4(transformed, 1.0)).y; inkK = 1.0 - smoothstep(inkBelow - 0.18, inkBelow, wy); }
      transformed += normalize(normal) * inkW * inkK;`);
  };
  m.customProgramCacheKey = () => `ink${width.toFixed(5)}b${below.toFixed(3)}`;
  return m;
}

/** objects get a thinner line than the figures (user, ep33); figure-like meshes pass keep */
const OBJ_INK = 0.3;
export const Ink: React.FC<{width?: number; color?: string; keep?: boolean; below?: number; children: React.ReactNode}> = ({width: w0 = 0.018, color = '#1d1820', keep = false, below = 0, children}) => {
  const width = keep ? w0 : w0 * OBJ_INK;
  const ref = useRef<THREE.Group>(null);
  const hulls = useRef<THREE.Mesh[]>([]);
  useLayoutEffect(() => {
    const g = ref.current; if (!g) return;
    g.updateWorldMatrix(true, true);
    const ws = new THREE.Vector3();
    const meshes: THREE.Mesh[] = [];
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as unknown as {isInstancedMesh?: boolean}).isInstancedMesh || m.userData.ink === false || m.userData.isInk) return;
      const mat = m.material as THREE.Material;
      if (mat.transparent || (mat as THREE.MeshBasicMaterial).colorWrite === false) return;
      meshes.push(m);
    });
    for (const m of meshes) {
      const pos = m.geometry.attributes.position as THREE.BufferAttribute;
      const key = `${m.geometry.uuid}:${pos.version}`;
      let hull = m.children.find((c) => c.userData.isInk) as THREE.Mesh | undefined;
      if (hull && hull.userData.key === key) continue;
      let geo = shared.get(key);
      if (!geo) {
        geo = buildHull(m.geometry);
        if (pos.version === 0) shared.set(key, geo);
      }
      if (!hull) {
        m.getWorldScale(ws);
        const s = (Math.abs(ws.x) + Math.abs(ws.y) + Math.abs(ws.z)) / 3 || 1;
        // below is measured up from the Ink group's own origin (the car's wheels-on-ground level), so a desk model works too
        const wb = below > 0 ? g.localToWorld(new THREE.Vector3(0, below, 0)).y : 0;
        hull = new THREE.Mesh(geo, inkMat(width / s, color, wb));
        hull.userData.isInk = true;
        m.add(hull); hulls.current.push(hull);
      } else {
        const old = hull.geometry;
        hull.geometry = geo;
        if (!(old.userData.shared) && ![...shared.values()].includes(old)) old.dispose();
      }
      hull.userData.key = key;
    }
  });
  useEffect(() => () => { for (const h of hulls.current) { h.removeFromParent(); (h.material as THREE.Material).dispose(); } hulls.current = []; }, []);
  return <group ref={ref}>{children}</group>;
};
