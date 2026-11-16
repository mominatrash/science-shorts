import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {HdriEnv, PBRTable, Prop} from '../../three/assets';
import {FPS, H, P, W, lerp, rng} from '../../lib/anim';
import {Cerebrum} from '../yawn/Brain';
import {Pulse} from './nerve';
import {Gauge, InkGroup, Oscilloscope, SkinHairs, SkinPins, SkinSurface} from './worlds';

export const TINGLE_WORLDS_FRAMES = 360;

/** مثال للجلد من قريب: ضو مايل بيبيّن الخطوط والمسامات، ووخزات ضو تحته */
const SkinWorld: React.FC<{t: number}> = ({t}) => {
  const push = P(t, 0, 2, 'sine.inOut');
  const cam = {x: lerp(-0.1, 0.1, push), y: lerp(1.25, 1.1, push), z: 0.9, tx: 0, ty: 0, tz: -0.15, fov: 34};
  return (
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[2.5, 6.5]} fogColor="#121a28" />
      <CamRig cam={cam} offsetY={260} />
      <StudioEnv warm={0.7} />
      <ambientLight intensity={0.25} color="#a9bcd8" />
      <directionalLight position={[-4, 1.2, -1]} intensity={2.8} color="#ffeadc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0003} />
      <directionalLight position={[3, 2, -5]} intensity={0.6} color="#9fd8ff" />
      <SkinSurface />
      <SkinHairs t={t} />
      <SkinPins t={t} on={1} />
      <Post focus={[0, 0, 0.2]} focusRange={0.5} bokeh={6} bloom={1} bloomThreshold={0.75} vignette={0.6} />
    </ThreeCanvas>
  );
};

/** مثال للمختبر: راسم إشارات قديم، عدّاد ضغط، ميكروسكوب، طاولة خشب */
const LabWorld: React.FC<{t: number}> = ({t}) => {
  const orbit = lerp(-0.25, 0.1, P(t, 0, 2, 'sine.inOut'));
  const cam = {x: 0.55 + orbit * 0.6, y: 0.78, z: 1.25, tx: -0.22, ty: 0.58, tz: 0.1, fov: 32};
  return (
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[5, 12]} fogColor="#121a28" />
      <HdriEnv file="assets/brown_photostudio_02_1k.hdr" intensity={0.6} />
      <CamRig cam={cam} offsetY={260} />
      <ambientLight intensity={0.2} />
      <spotLight position={[1.5, 3.5, 2]} angle={0.6} penumbra={0.8} intensity={30} color="#ffdcb4" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} />
      <directionalLight position={[-3, 2, -3]} intensity={1.5} color="#5ad1ff" />
      <PBRTable dir="assets/wood_table_001" size={10} repeat={3} />
      <InkGroup>
        <group position={[0.1, 0, -0.4]} rotation={[0, -0.1, 0]}>
          <Oscilloscope t={t} burst={P(t, 0.6, 1.0)} />
        </group>
        <group position={[-0.45, 0.36, 0.95]} rotation={[-0.25, 0.3, 0]} scale={0.85}>
          <Gauge mmHg={lerp(200, 20, P(t, 0.2, 1.6, 'power2.out'))} />
        </group>
      </InkGroup>
      <Prop url="assets/vintage_microscope/vintage_microscope_1k.gltf" size={0.95} position={[0.75, 0, -1.6]} rotation={[0, -0.7, 0]} />
      <Post focus={[-0.2, 0.58, 0.15]} focusRange={0.5} bokeh={3} bloom={0.9} bloomThreshold={0.8} vignette={0.55} />
    </ThreeCanvas>
  );
};

/** مثال للمخ: مخ عضوي، ونبضات برتقالية طالعة من الحبل الشوكي وماشية على سطحه */
const BrainWorld: React.FC<{t: number}> = ({t}) => {
  const arcs = useMemo(() => {
    const r = rng(8);
    return Array.from({length: 26}, () => {
      const a = new THREE.Vector3(r() - 0.5, r() - 0.2, r() - 0.5).normalize();
      const b = new THREE.Vector3(r() - 0.5, r() * 0.8, r() - 0.5).normalize();
      return {a, b, ph: r(), sp: 0.35 + r() * 0.3};
    });
  }, []);
  const orbit = lerp(0.6, 0.95, P(t, 0, 2, 'sine.inOut'));
  const cam = {x: Math.sin(orbit) * 4.2, y: 0.5, z: Math.cos(orbit) * 4.2, tx: 0, ty: -0.25, tz: 0, fov: 36};
  const S = 1.25;
  const pulses = arcs.map((c, i) => {
    const u = (c.ph + t * c.sp) % 1;
    const d = new THREE.Vector3().copy(c.a).lerp(c.b, u).normalize();
    const p = new THREE.Vector3(d.x * 0.78, d.y * 0.66, d.z * 0.99).multiplyScalar(S);
    const a = Math.sin(u * Math.PI);
    return <Pulse key={i} p={p} color="#ff8a3d" a={a} size={0.42} />;
  });
  const cord = Array.from({length: 6}, (_, k) => {
    const u = ((t * 0.8 + k / 6) % 1);
    return <Pulse key={'c' + k} p={new THREE.Vector3(0, lerp(-3.2, -0.9, u) * 1, lerp(-0.8, -0.55, u))} color="#ff8a3d" a={Math.sin(u * Math.PI)} size={0.5} />;
  });
  return (
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1}>
      <BrandBackground fog={[5, 12]} fogColor="#121a28" />
      <CamRig cam={cam} offsetY={220} />
      <StudioEnv warm={0.8} />
      <ambientLight intensity={0.3} color="#a9bcd8" />
      <directionalLight position={[3, 4, 3]} intensity={2.4} color="#ffe2c8" />
      <directionalLight position={[-4, 1, -4]} intensity={2.2} color="#5ad1ff" />
      <pointLight position={[0, 0, 0]} intensity={3} distance={3} color="#ff8a3d" />
      <InkGroup>
        <group scale={S}>
          <Cerebrum />
        </group>
        <mesh position={[0, -2.1, -0.72]} rotation={[0.08, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.07, 2.8, 32]} />
          <meshPhysicalMaterial color="#d3a597" roughness={0.5} sheen={0.6} sheenColor="#ffd2c4" clearcoat={0.3} />
        </mesh>
      </InkGroup>
      {pulses}
      {cord}
      <Post focus={[0, 0, 0]} focusRange={4} bokeh={2} bloom={0.9} bloomThreshold={0.75} vignette={0.6} />
    </ThreeCanvas>
  );
};

/** تلات أمثلة للعوالم برا العصب: 0–119 جلد، 120–239 مختبر، 240–359 مخ */
export const TingleWorlds: React.FC = () => {
  const f = useCurrentFrame();
  const which = f < 120 ? 0 : f < 240 ? 1 : 2;
  const t = (f % 120) / FPS;
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      {which === 0 && <SkinWorld t={t} />}
      {which === 1 && <LabWorld t={t} />}
      {which === 2 && <BrainWorld t={t} />}
    </AbsoluteFill>
  );
};
