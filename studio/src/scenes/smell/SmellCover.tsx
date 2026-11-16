import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {Brain, Floor, GlassHead, MemoryBubble, PerfumeBottle} from './parts';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** صورة الكفر: راس زجاجي ومخ بيضوي، وفقاعة ذكرى طالعة، وقنينة عطر قدّام */
export const SmellCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[8, 26]} />
      <CamRig cam={{x: 5.6, y: 1.2, z: 4.4, tx: 0.2, ty: 0.55, tz: 0.4, fov: 34}} offsetY={330} />
      <StudioEnv />
      <ambientLight intensity={0.3} color="#9db4d6" />
      <directionalLight position={[3, 6, 4]} intensity={2.8} color="#ffe6cc" castShadow />
      <directionalLight position={[-5, 2.5, -3]} intensity={1.2} color="#5ad1ff" />
      <pointLight position={[1.5, 1.8, 2.5]} intensity={6} distance={8} color="#ffb070" />
      <Floor y={-1.95} />
      <group position={[0, 0.28, -0.05]} scale={0.6}>
        <Brain op={0.32} bulb={1} amyg={0.8} hippo={0.8} links={1} t={0.4} />
      </group>
      <GlassHead op={0.8} />
      <group position={[0.45, 1.75, -0.25]} scale={0.75}><MemoryBubble kind="house" t={0.6} lit={1} /></group>
      <group position={[1.4, -1.95, 1.9]} scale={0.7} rotation={[0, -0.5, 0]}><PerfumeBottle /></group>
      <Post focus={[0, 0.4, 0.3]} bokeh={3} bloom={0.9} />
    </ThreeCanvas>
    <CoverText title={<>ليش الريحة<br />ترجّع <Hi>ذكرياتك؟</Hi></>} badgeBig="10 سنين" badgeSmall="لورا… بثانية" />
  </AbsoluteFill>
);
