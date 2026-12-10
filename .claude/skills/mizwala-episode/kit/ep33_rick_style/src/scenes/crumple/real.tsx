import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {tex} from './office';

/*
 * Gives every plain surface under it a real scanned micro-surface: painted things get the plaster scan's
 * relief and roughness breakup, metals get fine pitting from the rust scan, wood-photo surfaces get their
 * own wood relief, cloth-like matte colours get the fabric weave. Runs once per material.
 * Skips materials with their own normal map or shader hooks (car paint, glass), emissive bulbs and see-through things.
 */
const BASE = THREE.Material.prototype.onBeforeCompile;
function realify(m: THREE.MeshStandardMaterial) {
  if (m.userData.real || m.transparent || m.normalMap || m.onBeforeCompile !== BASE) return;
  m.userData.real = true;
  if (m.emissiveIntensity > 1 && m.emissive.getHex() !== 0) return;
  const src = (m.map?.image as HTMLImageElement | undefined)?.src ?? '';
  if (/rough_wood|wood_table/.test(src)) {
    const f = src.includes('wood_table') ? 'wood_table' : 'rough_wood';
    const r = [m.map!.repeat.x, m.map!.repeat.y] as [number, number];
    m.normalMap = tex(`${f}_nor_gl.jpg`, r, false); m.normalScale.set(1.2, 1.2);
    m.roughnessMap = tex(`${f}_rough.jpg`, r, false); m.roughness = Math.max(m.roughness, 0.8);
  } else if (m.metalness >= 0.5) {
    m.normalMap = tex('rust_coarse_01_nor_gl.jpg', [2, 2], false); m.normalScale.set(0.15, 0.15);
    m.roughnessMap = tex('concrete_floor_worn_001_rough.jpg', [2, 2], false); m.roughness = Math.min(1, m.roughness * 1.3);
  } else if (m.map) {
    m.normalMap = tex('painted_plaster_wall_nor_gl.jpg', [1, 1], false); m.normalScale.set(0.25, 0.25);
  } else if (m.roughness >= 0.85) {
    m.normalMap = tex('fabric_pattern_05_nor_gl.jpg', [3, 3], false); m.normalScale.set(0.6, 0.6);
    m.roughnessMap = tex('fabric_pattern_05_Rough.jpg', [3, 3], false); m.roughness = 1;
  } else {
    m.normalMap = tex('painted_plaster_wall_nor_gl.jpg', [1, 1], false); m.normalScale.set(0.35, 0.35);
    m.roughnessMap = tex('concrete_floor_worn_001_rough.jpg', [1, 1], false); m.roughness = Math.min(1, m.roughness * 1.15);
  }
  m.needsUpdate = true;
}

export const Real: React.FC<{children: React.ReactNode}> = ({children}) => {
  const g = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    g.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || mesh.userData.ink === false) return;
      for (const m of ([] as THREE.Material[]).concat(mesh.material)) if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) realify(m as THREE.MeshStandardMaterial);
    });
  });
  return <group ref={g}>{children}</group>;
};
