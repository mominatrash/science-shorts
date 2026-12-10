import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone as skeletonClone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {cancelRender, continueRender, delayRender} from 'remotion';

const cache = new Map<string, Promise<GLTF>>();
/** تحميل ملف glb مرة وحدة، والريندر بيستنى لحد ما يجهز */
export const useGLB = (url: string) => {
  const [g, setG] = useState<GLTF | null>(null);
  // منمسك الريندر لحد ما الموديل ينحمّل وينرسم فريم واحد على الأقل
  const [hold] = useState(() => delayRender('glb ' + url));
  useLayoutEffect(() => {
    let p = cache.get(url);
    if (!p) { p = new GLTFLoader().loadAsync(url); cache.set(url, p); }
    p.then((x) => setG(x)).catch((e) => cancelRender(e));
  }, [url]);
  return {gltf: g, hold};
};

export type BonePose = (bones: Record<string, THREE.Bone>, t: number) => void;

/**
 * موديل متحرك (هيكل عظمي) محكوم بالفريم:
 * - clipT: زمن الحركة الجاهزة (null = بدون حركة جاهزة، الوضع الأصلي)
 * - pose: تعديلات يدوية على العضمات بعد الحركة (بالاسم بدون الرقم بالآخر)
 * - size: طول الموديل بعد التطبيع (على المحور axis)
 */
export const RiggedModel: React.FC<{url: string; clipT: number | null; clip?: number; pose?: BonePose; t?: number; size?: number; axis?: 'x' | 'y' | 'z'; tint?: (m: THREE.MeshStandardMaterial) => void}> = ({url, clipT, clip = 0, pose, t = 0, size = 1, axis = 'z', tint}) => {
  const {gltf, hold} = useGLB(url);
  const {advance} = useThree();
  const released = useRef(false);
  const inst = useMemo(() => {
    if (!gltf) return null;
    const root = skeletonClone(gltf.scene) as THREE.Object3D;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const dim = box.getSize(new THREE.Vector3());
    const ctr = box.getCenter(new THREE.Vector3());
    const s = size / dim[axis];
    const bones: Record<string, THREE.Bone> = {};
    root.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isMesh) {
        m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
        const mat = (m.material as THREE.MeshStandardMaterial).clone();
        if (tint) tint(mat);
        m.material = mat;
      }
      if ((o as THREE.Bone).isBone) bones[o.name.replace(/_\d+$/, '')] = o as THREE.Bone;
    });
    const rest: Record<string, THREE.Quaternion> = {};
    Object.entries(bones).forEach(([k, b]) => { rest[k] = b.quaternion.clone(); });
    const mixer = new THREE.AnimationMixer(root);
    const action = gltf.animations[clip] ? mixer.clipAction(gltf.animations[clip]) : null;
    action?.play();
    return {root, mixer, action, bones, rest, s, offset: new THREE.Vector3(-ctr.x, -box.min.y, -ctr.z), dur: gltf.animations[clip]?.duration ?? 1};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf, size, axis, clip]);
  useLayoutEffect(() => {
    if (!inst) return;
    if (clipT !== null && inst.action) {
      inst.action.enabled = true;
      inst.mixer.setTime(((clipT % inst.dur) + inst.dur) % inst.dur);
    } else {
      if (inst.action) inst.action.enabled = false;
      Object.entries(inst.rest).forEach(([k, q]) => inst.bones[k].quaternion.copy(q));
    }
    pose?.(inst.bones, t);
    inst.root.updateMatrixWorld(true);
    if (!released.current) {
      released.current = true;
      requestAnimationFrame(() => requestAnimationFrame(() => { advance(performance.now()); continueRender(hold); }));
    }
  });
  if (!inst) return null;
  return (
    <group scale={inst.s}>
      <group position={inst.offset}>
        <primitive object={inst.root} />
      </group>
    </group>
  );
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _wq = new THREE.Quaternion(), _pq = new THREE.Quaternion();
/** يدوّر العضمة (بإحداثيات العالم) لحتى تأشّر من عندها لعند ابنها باتجاه dir. k للمزج 0..1 */
export const aimBone = (bone: THREE.Object3D | undefined, child: THREE.Object3D | undefined, dir: THREE.Vector3, k = 1) => {
  if (!bone || !child || !bone.parent || k <= 0) return;
  bone.updateWorldMatrix(true, false);
  child.updateWorldMatrix(true, false);
  bone.getWorldPosition(_a);
  child.getWorldPosition(_b);
  const cur = _b.sub(_a).normalize();
  const full = new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize());
  const qw = new THREE.Quaternion().slerp(full, Math.min(1, k));
  bone.getWorldQuaternion(_wq);
  bone.parent.getWorldQuaternion(_pq);
  bone.quaternion.copy(_pq.invert().multiply(qw.multiply(_wq)));
  bone.updateWorldMatrix(false, true);
};
