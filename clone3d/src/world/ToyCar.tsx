import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import { delayRender, continueRender, staticFile } from 'remotion';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { patch } from '../shader';

// Khronos "ToyCar" (CC0, Guido Odendahl): a 1950s-style car. We drop the display cloth + cameras,
// swap the heavy transmission glass for a cheap tinted glass, keep the clear-coat paint, scale it to a real car.
const asset = (p: string) => {
  const base = typeof window !== 'undefined' ? (window as any).__assetBase : undefined;
  return base ? base + p : staticFile(p);
};
let cache: THREE.Object3D | null = null;
let pending: Promise<THREE.Object3D> | null = null;
function load() {
  if (!pending) {
    pending = Promise.all([new GLTFLoader().loadAsync(asset('ToyCar.json')), new THREE.TextureLoader().loadAsync(asset('spruit_env.jpg'))]).then(([g, env]) => {
      // real sky reflections on the paint and chrome (CC0 HDRI) — without it glossy paint reads black
      env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace;
      const root = g.scene;
      const drop: THREE.Object3D[] = [];
      root.traverse((o) => { if (o.name === 'Fabric' || (o as any).isCamera || /^Camera/.test(o.name)) drop.push(o); });
      drop.forEach((o) => o.removeFromParent());
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.castShadow = true; m.receiveShadow = true;
        const mat = m.material as THREE.MeshPhysicalMaterial;
        if (o.name === 'Glass' || mat.name === 'Glass') {
          m.material = patch(new THREE.MeshStandardMaterial({ color: '#202a36', roughness: 0.05, metalness: 0.8, transparent: true, opacity: 0.6, envMap: env, envMapIntensity: 1.4 }), 3);
          m.castShadow = false;
        } else {
          mat.envMap = env; mat.envMapIntensity = 1.3; mat.needsUpdate = true;
          patch(mat, 0);
        }
      });
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
      const k = 4.3 / Math.max(size.x, size.z);
      const wrap = new THREE.Group();
      root.position.set(-ctr.x, -box.min.y, -ctr.z);
      const inner = new THREE.Group(); inner.add(root); inner.scale.setScalar(k);
      // make the long axis run along local z
      if (size.x > size.z) inner.rotation.y = Math.PI / 2;
      wrap.add(inner);
      cache = wrap;
      return wrap;
    });
  }
  return pending;
}
// call from the top-level composition (outside the 3D canvas) so the frame waits for the model
// returns true once the model is in memory (or not needed), so the caller can hold back the 3D canvas until then
export function useToyCarPreload(enabled: boolean): boolean {
  const [v, setV] = useState(0);
  useState(() => {
    if (!enabled || cache) return 0;
    const h = delayRender('toycar');
    load().then(() => { setV(1); setTimeout(() => continueRender(h), 300); })
      .catch((e) => { (window as any).__toyErr = String((e && (e.message || e.type)) || e); setV(2); continueRender(h); });
    return 0;
  });
  return !enabled || !!cache || v === 2;
}
export const toyErr = () => (typeof window !== 'undefined' ? (window as any).__toyErr : '') || '';
export function ToyCar({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const [obj, setObj] = useState<THREE.Object3D | null>(cache);
  useEffect(() => { if (!obj) load().then((o) => setObj(o)).catch(() => {}); }, [obj]);
  return obj ? <primitive object={obj} position={position} rotation={[0, rotY, 0]} /> : null;
}
