import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BRAND, H, W} from '../../lib/anim';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {LockPost} from '../lock/post';
import {CoverText, Hi} from '../../components/CoverText';
import {GLOW_O, LAYOUT, SlicedDisc, Watch} from './parts';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});
const TAU = Math.PI * 2;
const SEC = (47 / 60) * TAU;

/** توهج على راس عقرب الثواني */
const TipGlow: React.FC<{s?: number}> = ({s = 1.6}) => (
  <sprite position={[Math.sin(SEC) * 3.55, 0.3, -Math.cos(SEC) * 3.55]} scale={[s, s, 1]}>
    <spriteMaterial map={GLOW_O()} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
  </sprite>
);

/** A: الساعة من قريب بزاوية واطية ودرامية */
const CoverA: React.FC = () => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    <BrandBackground />
    <CamRig cam={{x: 7.8, y: 10.2, z: 23.5, tx: 0.1, ty: 1.0, tz: -0.2, fov: 30, roll: -0.07}} offsetY={330} />
    <StudioEnv warm={1.3} />
    <ambientLight intensity={0.3} color="#9db4d6" />
    <directionalLight position={[9, 10, 5]} intensity={3.2} color="#ffd9b0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <directionalLight position={[-10, 4, -8]} intensity={2.2} color="#5ad1ff" />
    <pointLight position={[-2.5, 2.5, -2.5]} intensity={30} distance={12} decay={2} color="#ff8a3d" />
    <group position={[0, 0.9, 0]} rotation={[0.18, 0.35, 0.05]}>
      <Watch t={0} ticks={{a: LAYOUT.o60, b: LAYOUT.o60, p: 1}} secAng={SEC} minAng={(10.2 / 60) * TAU} hrAng={(1.85 / 12) * TAU} />
      <TipGlow />
    </group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial color="#0e1624" roughness={0.3} metalness={0.5} />
    </mesh>
    <LockPost focus={[0.3, 1.0, 0.3]} focusRange={9} bokeh={2.0} bloom={1.05} vignette={0.6} />
  </ThreeCanvas>
);

/** B: الساعة قدام قرص الزجاج المقسوم 60 شريحة، وشريحة برتقالي طالعة منه */
const CoverB: React.FC = () => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    <BrandBackground />
    <CamRig cam={{x: 3.8, y: 19, z: 38, tx: 0, ty: 1.6, tz: -2.2, fov: 30, roll: -0.04}} offsetY={300} />
    <StudioEnv />
    <ambientLight intensity={0.35} color="#9db4d6" />
    <directionalLight position={[8, 14, 8]} intensity={2.4} color="#fff1dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
    <directionalLight position={[-8, 3, -6]} intensity={1.6} color="#5ad1ff" />
    {/* قرص الزجاج ورا الساعة */}
    <group position={[0, 4.2, -6.5]} rotation={[1.0, 0, 0]} scale={1.9}>
      <SlicedDisc split={0.7} color="#bfe9ff" pick={30} pickLift={1} />
    </group>
    <group position={[0, 1.2, 1.4]} rotation={[0.5, 0.2, 0]} scale={0.78}>
      <Watch t={0} ticks={{a: LAYOUT.o60, b: LAYOUT.o60, p: 1}} secAng={SEC} minAng={(10.2 / 60) * TAU} hrAng={(1.85 / 12) * TAU} />
      <TipGlow s={1.3} />
    </group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial color="#0e1624" roughness={0.35} metalness={0.4} />
    </mesh>
    <LockPost focus={[0, 1.6, 1.4]} focusRange={10} bokeh={1.6} bloom={1.0} vignette={0.6} />
  </ThreeCanvas>
);

/** الكفر الأصلي (المعتمد): الساعة كاملة من فوق، علاماتها الـ60 برتقالي */
const CoverOrig: React.FC = () => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    <BrandBackground />
    <CamRig cam={{x: 3.6, y: 17.5, z: 17.5, tx: 0, ty: 0.6, tz: 0.4, fov: 30, roll: -0.05}} offsetY={360} />
    <StudioEnv />
    <ambientLight intensity={0.45} color="#9db4d6" />
    <directionalLight position={[7, 14, 9]} intensity={2.6} color="#fff1dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <directionalLight position={[-8, 3, -6]} intensity={1.2} color="#5ad1ff" />
    <group position={[0, 0.9, 0]}>
      <Watch t={0} ticks={{a: LAYOUT.o60, b: LAYOUT.o60, p: 1}} secAng={SEC} minAng={(10.2 / 60) * TAU} hrAng={(1.85 / 12) * TAU} />
    </group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial color="#121b2a" roughness={0.55} metalness={0.25} />
    </mesh>
    <Post focus={[0, 1, 0]} focusRange={9} bokeh={1.6} bloom={0.9} />
  </ThreeCanvas>
);

/** الكفر: فريم 0 = الأصلي (المعتمد)، 1 = A، 2 = B */
export const SixtyCover: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <AbsoluteFill>{f === 2 ? <CoverB /> : f === 1 ? <CoverA /> : <CoverOrig />}</AbsoluteFill>
      <CoverText title={<>ليش الدقيقة<br /><Hi c={BRAND.orange}>60</Hi> ثانية؟</>} />
    </AbsoluteFill>
  );
};
