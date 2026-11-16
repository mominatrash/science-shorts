import React, {useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Environment, Lightformer} from '@react-three/drei';
import {Cam} from '../../three/common';

/**
 * كاميرا بمدى near/far متغيّر حسب بعد الهدف — عشان ننتقل من ماكرو (ملّيمترات)
 * لحي كامل (عشرات الأمتار) بلقطة وحدة بدون مشاكل بالعمق.
 * كمان بتحرّك الضباب وصندوق ظل الضو الرئيسي مع الكاميرا.
 */
export const Rig: React.FC<{cam: Cam; offsetY?: number; sx?: number; sy?: number; fog?: [number, number]; fogColor?: string}> = ({cam, offsetY = 200, sx = 0, sy = 0, fog = [3, 14], fogColor = '#121b2a'}) => {
  const {camera, size, scene} = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    const d = Math.hypot(cam.x - cam.tx, cam.y - cam.ty, cam.z - cam.tz);
    c.fov = cam.fov;
    c.near = Math.max(0.2, d * 0.012);
    c.far = Math.max(4000, d * 90);
    c.position.set(cam.x, cam.y, cam.z);
    c.up.set(0, 1, 0);
    c.lookAt(cam.tx, cam.ty, cam.tz);
    if (cam.roll) c.rotateZ(cam.roll);
    c.setViewOffset(size.width, size.height, sx, -offsetY + sy, size.width, size.height);
    c.updateProjectionMatrix();
    if (!scene.fog) scene.fog = new THREE.Fog(fogColor, 1, 2);
    const f = scene.fog as THREE.Fog;
    f.color.set(fogColor);
    f.near = d * fog[0];
    f.far = d * fog[1];
  });
  return null;
};

/** ضو رئيسي بظل، صندوق الظل بيتبع الهدف وبيكبر مع البعد */
export const KeyLight: React.FC<{target: [number, number, number]; span: number; dir?: [number, number, number]; intensity?: number; color?: string}> = ({target, span, dir = [-0.55, 0.75, 0.45], intensity = 3, color = '#ffe2c2'}) => {
  const ref = React.useRef<THREE.DirectionalLight>(null);
  useLayoutEffect(() => {
    const l = ref.current;
    if (!l) return;
    const n = new THREE.Vector3(...dir).normalize();
    l.position.set(target[0] + n.x * span * 4, target[1] + n.y * span * 4, target[2] + n.z * span * 4);
    l.target.position.set(...target);
    l.target.updateMatrixWorld();
    const sc = l.shadow.camera as THREE.OrthographicCamera;
    sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span;
    sc.near = span * 0.5; sc.far = span * 9;
    sc.updateProjectionMatrix();
    l.shadow.bias = -0.0003;
    l.shadow.normalBias = span * 0.0008;
  });
  return <directionalLight ref={ref} intensity={intensity} color={color} castShadow shadow-mapSize={[2048, 2048]} />;
};

/** بيئة انعكاسات للنحاس (استوديو دافي مع حافة سماوية) */
export const LockEnv: React.FC<{k?: number}> = ({k = 1}) => (
  <Environment resolution={512} frames={1}>
    <color attach="background" args={['#1a2335']} />
    {/* softbox كبير قدام (ورا الكاميرا عادةً) — دافي */}
    <Lightformer form="rect" intensity={2.6 * k} color="#ffe3bf" position={[0, 2, 9]} scale={[9, 6, 1]} target={[0, 0, 0]} />
    {/* شريط أبيض فوق */}
    <Lightformer form="rect" intensity={3.2 * k} color="#fff6ea" position={[0, 9, 2]} scale={[14, 2.2, 1]} target={[0, 0, 0]} />
    {/* يسار دافي قوي */}
    <Lightformer form="rect" intensity={4 * k} color="#ffc98a" position={[-9, 4, 3]} scale={[3, 10, 1]} target={[0, 0, 0]} />
    {/* يمين سماوي (حافة) */}
    <Lightformer form="rect" intensity={1.5 * k} color="#b5dcff" position={[-9, 2, -6]} scale={[2.5, 10, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={2.6 * k} color="#ffd29a" position={[7, 2, -7]} scale={[4, 8, 1]} target={[0, 0, 0]} />
    {/* أرضية دافية خفيفة (انعكاس من تحت) */}
    <Lightformer form="rect" intensity={0.9 * k} color="#b0875a" position={[0, -9, 3]} scale={[16, 6, 1]} target={[0, 0, 0]} />
    {/* لورا: غامق مع شريط بارد */}
    <Lightformer form="rect" intensity={0.8 * k} color="#6f8fbf" position={[0, 3, -9]} scale={[12, 2, 1]} target={[0, 0, 0]} />
    <Lightformer form="ring" intensity={2 * k} color="#ffffff" position={[5, 6, 7]} scale={1.6} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={2.2 * k} color="#ffd9a8" position={[9, 3, 5]} scale={[3, 6, 1]} target={[0, 0, 0]} />
  </Environment>
);
