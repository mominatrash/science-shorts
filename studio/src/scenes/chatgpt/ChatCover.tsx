import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post} from '../../three/common';
import {BRAND, H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {ThermosEnv} from '../thermos/world';
import {C, PointSphere, Tile} from './parts';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** الكفر: كرة "الأرقام" المضوية، وقدامها الجملة والكلمة الجاية (الشمس) بالبرتقالي */
export const ChatCover: React.FC = () => {
  const z = C[2] + 17;
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1}>
        <BrandBackground fog={[90, 340]} />
        <CamRig cam={{x: 0.6, y: 11.0, z: C[2] + 46, tx: 0, ty: 9.4, tz: C[2], fov: 32}} offsetY={300} />
        <ThermosEnv />
        <ambientLight intensity={0.4} color="#9db4d6" />
        <pointLight position={[0, 12, z + 4]} intensity={60} distance={20} decay={2} color={BRAND.cyan} />
        <PointSphere op={0.95} scale={1} warm={0.15} rot={0.6} />
        <group position={[1.15, 11.3, z]} rotation={[0, -0.08, 0.03]}><Tile text="الأرض" /></group>
        <group position={[-1.15, 11.3, z]} rotation={[0, -0.08, -0.02]}><Tile text="تدور" /></group>
        <group position={[1.15, 10.1, z]} rotation={[0, -0.08, -0.02]}><Tile text="حول" /></group>
        <group position={[-1.15, 10.1, z + 0.35]} rotation={[0, -0.08, 0.06]} scale={1.08}><Tile text="الشمس" edge={BRAND.orange} glowK={1} /></group>
        <Post focus={[0, 10.6, z]} focusRange={4} bokeh={2.4} bloom={1.0} bloomThreshold={0.8} />
      </ThreeCanvas>
      <CoverText title={<>كيف تعلّم ChatGPT<br /><Hi>يكتب</Hi> زينا؟</>} titleSize={112} />
    </AbsoluteFill>
  );
};
