import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post} from '../../three/common';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {Cup, Steam, Thermos, WoodTable} from './parts';
import {ThermosEnv} from './world';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** الكفر: ترمس مقطوع قريب، الفراغ بين الجدارين بيضوي، وجنبه فنجان قهوة طالع منه بخار */
export const ThermosCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[70, 260]} />
      <CamRig cam={{x: 25, y: 16, z: 64, tx: -2.5, ty: 9.5, tz: 0, fov: 30}} offsetY={300} />
      <ThermosEnv />
      <ambientLight intensity={0.32} color="#9db4d6" />
      <directionalLight position={[32, 70, 46]} intensity={3.0} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={10} shadow-camera-far={200} />
      <directionalLight position={[-60, 22, -30]} intensity={0.9} color="#5ad1ff" />
      <pointLight position={[1.5, 9, 4]} intensity={30} distance={14} decay={2} color="#ff8a3d" />
      <WoodTable />
      <group rotation={[0, 0.05, 0]}>
        <Thermos open={1} lid={0} gapGlow={0.75} hot={1} />
      </group>
      <group position={[-8.5, 0, 6]}>
        <Cup />
        <group position={[0, 3.3, 0]}>
          <Steam t={2.1} period={56.6} n={18} seed={5} r={1.3} rise={8} op={0.26} size={3.0} cycles={14} />
        </group>
      </group>
      <Post focus={[0, 10, 2]} focusRange={7} bokeh={2.4} bloom={0.8} />
    </ThreeCanvas>
    <CoverText title={<>كيف الترمس<br /><Hi>يحفظ</Hi> الحرارة؟</>} />
  </AbsoluteFill>
);
