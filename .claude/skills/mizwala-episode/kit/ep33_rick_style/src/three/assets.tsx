import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {useGLB} from './glb';

/**
 * أدوات للموديلات والخامات الجاهزة من النت (Poly Haven, CC0) — public/assets/.
 * كلها بتمسك الريندر لحد ما تحمّل، فالريندر حتمي.
 * تنزيل أصول جديدة: python -I tools/polyhaven.py studio/public/assets model:<id>:1k hdri:<id>:1k tex:<id>:1k
 */

const hdrCache = new Map<string, Promise<THREE.DataTexture>>();

/**
 * إضاءة بيئة حقيقية من HDRI (للانعكاسات والإضاءة).
 * background: إذا موجود، المكان نفسه بيبين ورا الموضوع ومضبّش (blur 0..1) بدل خلفية الهوية.
 */
export const HdriEnv: React.FC<{file: string; intensity?: number; rotation?: number; background?: {blur?: number; intensity?: number}}> = ({file, intensity = 1, rotation = 0, background}) => {
  const {scene} = useThree();
  const [hold] = useState(() => delayRender('hdri ' + file));
  const bg = !!background;
  useLayoutEffect(() => {
    const url = staticFile(file);
    let p = hdrCache.get(url);
    if (!p) { p = new HDRLoader().loadAsync(url); hdrCache.set(url, p); }
    p.then((tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = tex;
      if (bg) scene.background = tex;
      continueRender(hold);
    }).catch((e) => cancelRender(e));
  }, [file, scene, hold, bg]);
  useLayoutEffect(() => {
    scene.environmentIntensity = intensity;
    scene.environmentRotation.set(0, rotation, 0);
    if (background) {
      scene.backgroundBlurriness = background.blur ?? 0.5;
      scene.backgroundIntensity = background.intensity ?? intensity;
      scene.backgroundRotation.set(0, rotation, 0);
    }
  });
  return null;
};

const texCache = new Map<string, THREE.Texture>();
const loadTex = (url: string, srgb: boolean, repeat: number, onDone: () => void) => {
  const key = url + repeat;
  const hit = texCache.get(key);
  if (hit) { queueMicrotask(onDone); return hit; }
  const t = new THREE.TextureLoader().load(url, onDone, undefined, (e) => cancelRender(e));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
};

/** خامة PBR (diff / nor_gl / rough) من مجلد tools/polyhaven.py */
export const usePBR = (dir: string, repeat = 1) => {
  const [hold] = useState(() => delayRender('pbr ' + dir));
  return useMemo(() => {
    let left = 3;
    const done = () => { left -= 1; if (left === 0) continueRender(hold); };
    return {
      map: loadTex(staticFile(`${dir}/diff.jpg`), true, repeat, done),
      normalMap: loadTex(staticFile(`${dir}/nor_gl.jpg`), false, repeat, done),
      roughnessMap: loadTex(staticFile(`${dir}/rough.jpg`), false, repeat, done),
    };
  }, [dir, repeat, hold]);
};

/** سطح طاولة بخامة حقيقية */
export const PBRTable: React.FC<{dir: string; size?: number; repeat?: number; y?: number}> = ({dir, size = 12, repeat = 4, y = 0}) => {
  const m = usePBR(dir, repeat);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial {...m} normalScale={new THREE.Vector2(0.8, 0.8)} envMapIntensity={0.6} />
    </mesh>
  );
};

/**
 * موديل glTF ثابت (من Poly Haven أو غيره): بيتطبّع لارتفاع size، وقاعدته على y=0.
 * axis = البعد اللي بيتطبّع عليه. pre = تدوير الموديل قبل التطبيع (مثلاً لتمديده عالطاولة).
 */
/** skip: regex on node names to leave out (a file holding two variants, a loose lid) */
export const Prop: React.FC<{url: string; size?: number; axis?: 'x' | 'y' | 'z'; pre?: [number, number, number]; skip?: string} & React.ComponentProps<'group'>> = ({url, size = 1, axis = 'y', pre, skip, ...rest}) => {
  const {gltf, hold} = useGLB(staticFile(url));
  const {advance} = useThree();
  const released = useRef(false);
  const preKey = (pre?.join(',') ?? '') + '|' + (skip ?? '');
  const inst = useMemo(() => {
    if (!gltf) return null;
    const root = new THREE.Group();
    root.add(gltf.scene.clone(true));
    if (skip) { const re = new RegExp(skip), drop: THREE.Object3D[] = []; root.traverse((o) => { if (o !== root && re.test(o.name)) drop.push(o); }); drop.forEach((o) => o.parent?.remove(o)); }
    if (pre) root.rotation.set(...pre);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const dim = box.getSize(new THREE.Vector3());
    const ctr = box.getCenter(new THREE.Vector3());
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; }
    });
    return {root, s: size / dim[axis], offset: new THREE.Vector3(-ctr.x, -box.min.y, -ctr.z)};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf, size, axis, preKey]);
  useLayoutEffect(() => {
    if (!inst || released.current) return;
    released.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { advance(performance.now()); continueRender(hold); }));
  });
  if (!inst) return null;
  return (
    <group {...rest}>
      <group scale={inst.s}>
        <group position={inst.offset}>
          <primitive object={inst.root} />
        </group>
      </group>
    </group>
  );
};
