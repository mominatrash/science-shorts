import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, EnableClipping, Post, StudioEnv} from '../../three/common';
import {DISC_DIR, Eyeball, onRetina} from './parts';
import {GlowDot} from '../internet/parts';
import {BRAND, H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** كفر حلقة النقطة العمياء: عين مقطوعة، والقرص البصري بيضوي أحمر */
export const BlindCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <EnableClipping />
      <BrandBackground fog={[6, 30]} />
      <CamRig cam={{x: 2.6, y: 4.2, z: 3.4, tx: -0.05, ty: -0.1, tz: -0.15, fov: 36}} offsetY={330} />
      <StudioEnv />
      <ambientLight intensity={0.4} color="#9db4d6" />
      <directionalLight position={[-3, 6, 5]} intensity={2.8} color="#ffd9b0" castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[5, 2, -4]} intensity={1.3} color="#5ad1ff" />
      <Eyeball cut={1} disc={1} />
      <GlowDot p={onRetina(DISC_DIR)} s={0.4} color={BRAND.red} op={0.85} />
      <Post focus={[-0.2, 0, -0.6]} bokeh={1.5} bloom={1.1} />
    </ThreeCanvas>
    <CoverText title={<>تقدر تلاقي النقطة<br /><Hi>العمياء</Hi> بعينك؟</>} titleSize={112} />
  </AbsoluteFill>
);
