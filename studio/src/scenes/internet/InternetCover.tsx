import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {CableSection} from './parts';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** كفر حلقة الإنترنت: مقطع كيبل بحري من قريب، والشعيرات بتضوي */
export const InternetCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[8, 30]} />
      <CamRig cam={{x: 6.3, y: 1.6, z: 4.6, tx: 1.5, ty: -0.05, tz: 0, fov: 36}} offsetY={330} />
      <StudioEnv />
      <ambientLight intensity={0.35} color="#9db4d6" />
      <directionalLight position={[-4, 8, 5]} intensity={3.0} color="#ffd9b0" castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[6, 3, -4]} intensity={1.5} color="#5ad1ff" />
      <pointLight position={[3.4, 0.4, 0.8]} intensity={4} distance={4} color="#ff8a3d" />
      <group rotation={[0, 0.15, -0.12]}>
        <CableSection fiberGlow={1} splay={1} />
      </group>
      <Post focus={[2.0, 0, 0]} bokeh={2.5} bloom={1.2} />
    </ThreeCanvas>
    <CoverText title={<>من وين يجي<br /><Hi>الإنترنت؟</Hi></>} badgeBig="99%" badgeSmall="بين القارات تحت البحر" />
  </AbsoluteFill>
);
