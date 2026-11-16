import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, continueRender, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, Cam, CamRig, Post} from '../../three/common';
import {useGLB} from '../../three/glb';
import {H, W, rng} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {glowTex} from './nerve';
import {useRimMat} from '../rain/parts';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/**
 * كفر حلقة 20 (مشهد مش موجود بالفيديو): رجل زجاجية غامقة بحافة ضو سماوية،
 * جواتها العصب ماشي من جنب الركبة لظهر القدم، ونجوم وخز برتقالية على الساق والقدم.
 * الرجل من knee.glb (MakeHuman CC0)؛ الوحدات ديسيمتر، الركبة عند الأصل والكاحل تحت (y≈-4.37).
 */

const NERVE = new THREE.CatmullRomCurve3([
  [0.3, 1.6, -1.5], [0.55, 0.4, -0.45], [0.62, -0.45, -0.05], [0.5, -1.8, 0.2], [0.3, -3.3, 0.25], [0.12, -4.25, 0.35], [0.0, -4.55, 0.75],
].map((p) => new THREE.Vector3(...p)), false, 'centripetal');

const GlassLeg: React.FC = () => {
  const {gltf, hold} = useGLB(staticFile('anatomy/knee.glb'));
  const {advance} = useThree();
  const released = useRef(false);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#16243b', roughness: 0.22, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1,
    transparent: true, opacity: 0.62, depthWrite: false, side: THREE.FrontSide,
  }), []);
  const rim = useRimMat('#a8e6ff', 2.0, 1.5);
  const geo = useMemo(() => {
    let g: THREE.BufferGeometry | null = null;
    gltf?.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) g = m.geometry;
    });
    return g as THREE.BufferGeometry | null;
  }, [gltf]);
  useLayoutEffect(() => {
    if (!geo || released.current) return;
    released.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      advance(performance.now());
      continueRender(hold);
    }));
  }, [geo, advance, hold]);
  if (!geo) return null;
  return (
    <group>
      <mesh geometry={geo} material={glass} renderOrder={1} />
      <mesh geometry={geo} material={rim} scale={1.004} renderOrder={2} />
    </group>
  );
};

const NerveGlow: React.FC = () => {
  const tube = useMemo(() => new THREE.TubeGeometry(NERVE, 200, 0.028, 12, false), []);
  const halo = useMemo(() => new THREE.TubeGeometry(NERVE, 200, 0.075, 12, false), []);
  return (
    <group>
      <mesh geometry={tube} renderOrder={3}><meshBasicMaterial color="#8fe0ff" toneMapped={false} /></mesh>
      <mesh geometry={halo} renderOrder={3}><meshBasicMaterial color="#5ad1ff" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
    </group>
  );
};

/** نجوم الوخز: أكتفها عالساق والقدم، حوالين مسار العصب، بأحجام مختلفة */
const Pins: React.FC = () => {
  const pts = useMemo(() => {
    const r = rng(20);
    return Array.from({length: 46}, () => {
      const u = 0.35 + 0.65 * Math.pow(r(), 0.7);
      const c = NERVE.getPointAt(u);
      const off = new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.6, r() - 0.5).normalize().multiplyScalar(0.15 + r() * 0.45);
      return {p: c.add(off), s: 0.18 + r() * 0.4, a: 0.6 + r() * 0.4};
    });
  }, []);
  return <>{pts.map((q, i) => <Spark key={i} p={q.p} a={q.a} size={q.s} />)}</>;
};

/** شرارة وخز: نقطة بيضا حادة وهالة برتقالية صغيرة ونجمة خفيفة (بلا ذيل) */
const Spark: React.FC<{p: THREE.Vector3; a: number; size: number}> = ({p, a, size}) => {
  const tex = glowTex();
  const mat = (color: string, op: number) => (
    <spriteMaterial map={tex} color={color} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
  );
  return (
    <group position={p}>
      <sprite scale={[0.55 * size, 0.55 * size, 1]} renderOrder={10}>{mat('#ff8a3d', 0.45 * a)}</sprite>
      <sprite scale={[0.9 * size, 0.07 * size, 1]} renderOrder={11}>{mat('#ffc08a', 0.55 * a)}</sprite>
      <sprite scale={[0.07 * size, 0.9 * size, 1]} renderOrder={11}>{mat('#ffc08a', 0.55 * a)}</sprite>
      <sprite scale={[0.14 * size, 0.14 * size, 1]} renderOrder={12}>{mat('#ffffff', 0.95 * a)}</sprite>
    </group>
  );
};

export const TingleLegCover: React.FC<{cam?: Cam; offsetY?: number}> = ({cam = {x: -6.5, y: -0.8, z: 10.5, tx: 0, ty: -3.3, tz: 0.2, fov: 32}, offsetY = 60}) => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1}>
      <BrandBackground cols={['#2a3a55', '#182335', '#0b111b']} fog={[30, 80]} fogColor="#141d2e" />
      <CamRig cam={cam} offsetY={offsetY} />
      <ambientLight intensity={0.35} color="#8aa4d6" />
      <directionalLight position={[4, 6, 5]} intensity={1.6} color="#ffe2c4" />
      <directionalLight position={[-5, 1, -3]} intensity={1.4} color="#5ad1ff" />
      <pointLight position={[0.3, -3.6, 0.6]} intensity={3} distance={4} color="#ff8a3d" />
      <GlassLeg />
      <NerveGlow />
      <Pins />
      <Post focus={[0.3, -3.0, 0.3]} focusRange={3.5} bokeh={1.5} bloom={1.0} bloomThreshold={0.7} vignette={0.6} />
    </ThreeCanvas>
    <CoverText title={<>ليش رجلك<br /><Hi>تنمّل</Hi>؟</>} />
  </AbsoluteFill>
);
