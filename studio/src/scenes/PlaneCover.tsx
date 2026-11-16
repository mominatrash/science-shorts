import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, CloudField, Post, StudioEnv} from '../three/common';
import {Comet} from '../three/Comet';
import {H, W} from '../lib/anim';
import {CoverText, Hi} from '../components/CoverText';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** كفر حلقة الطيارة: الكوميت فوق الغيوم، والشبابيك المربعة مبيّنة */
export const PlaneCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[14, 70]} />
      <CamRig cam={{x: -6.2, y: 2.6, z: 7.4, tx: 0.2, ty: -0.2, tz: 0, fov: 36}} offsetY={330} />
      <StudioEnv />
      <ambientLight intensity={0.25} color="#8fb0d8" />
      <directionalLight position={[6, 9, 6]} intensity={3.4} color="#ffe2c2" castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[-8, 2, -6]} intensity={0.8} color="#5ad1ff" />
      <CloudField count={90} seed={21} area={[90, 6, 40]} center={[0, -7.5, -12]} size={[6, 14]} tint="#9fb2cc" opacity={0.75} />
      <CloudField count={40} seed={7} area={[70, 10, 18]} center={[0, -1, -10]} size={[3, 7]} tint="#c9d8ea" opacity={0.45} />
      <group rotation={[0.08, 0, 0.06]}>
        <Comet exhaust={0.7} winHighlight={() => 1} />
      </group>
      <Post focus={[-0.6, 0, 0.4]} bokeh={2} bloom={1.0} />
    </ThreeCanvas>
    <CoverText title={<>ليش شبابيك<br />الطيارة <Hi>مدوّرة؟</Hi></>} badgeBig="1954" badgeSmall="طيارتين تفككت بالجو" />
  </AbsoluteFill>
);
