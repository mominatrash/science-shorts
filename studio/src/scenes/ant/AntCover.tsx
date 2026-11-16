import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {Ant, HeldLeaf, Soil} from './parts';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** كفر حلقة النملة: لقطة واطية قريبة لنملة شايلة ورقة أكبر منها */
export const AntCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[6, 22]} />
      <CamRig cam={{x: 3.4, y: 0.9, z: 4.4, tx: 0.45, ty: 0.85, tz: 0, fov: 34}} offsetY={260} />
      <StudioEnv />
      <ambientLight intensity={0.3} color="#9db4d6" />
      <directionalLight position={[3, 6, 4]} intensity={3.2} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[-5, 2.5, -3]} intensity={1.3} color="#5ad1ff" />
      <Soil seed={31} />
      <Ant t={0.35} walk={1} jaw={0.15} hiNeck={0.7} load={<HeldLeaf scale={1.4} />} />
      <Post focus={[0.45, 0.45, 0]} bokeh={4} bloom={0.8} />
    </ThreeCanvas>
    <CoverText titleSize={112} title={<>كيف النملة<br />تشيل <Hi>أثقل منها؟</Hi></>} badgeBig="×5000" badgeSmall="وزنها… تتحمله رقبتها" badgeColor="#ff4d5e" />
  </AbsoluteFill>
);
