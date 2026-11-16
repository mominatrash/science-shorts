import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {IceBlock, SplitAC, TonWeight} from './parts';
import {AC_POS, CONSOLE_TOP, ModernRoom, PILE, WEIGHT_AT, W_SCALE} from './scenes';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** الكفر: المكيف على الحيط، تحته ثقل "1 طن"، وجنبه كومة قوالب ثلج */
export const AcCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[14, 40]} />
      <CamRig cam={{x: 1.35, y: 1.95, z: 9.6, tx: 0.85, ty: 1.55, tz: 0.4, fov: 38}} offsetY={260} />
      <StudioEnv />
      <ambientLight intensity={0.45} color="#a9bddb" />
      <directionalLight position={[3.5, 5.5, 5.5]} intensity={2.4} color="#ffe2c4" castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4.5} shadow-camera-right={4.5} shadow-camera-top={4.5} shadow-camera-bottom={-4.5} shadow-camera-near={0.5} shadow-camera-far={60} />
      <directionalLight position={[-4, 2.5, 3]} intensity={0.8} color="#5ad1ff" />
      <spotLight position={[0.2, 3.6, 2.2]} angle={0.55} penumbra={0.8} intensity={6} distance={7} decay={1.6} color="#fff0de" />
      <pointLight position={[1.56, 1.6, 1.6]} intensity={3} distance={3} color="#7fd6ff" />
      <ModernRoom t={0} skyDay={0} />
      <group position={AC_POS}>
        <SplitAC louver={1} power={1} />
      </group>
      <group position={[WEIGHT_AT[0], CONSOLE_TOP, WEIGHT_AT[2]]} scale={W_SCALE}>
        <TonWeight />
      </group>
      {PILE.map((b) => (
        <group key={b.idx} position={b.p} rotation={[0, b.rot, 0]}>
          <IceBlock size={[0.5, 0.35, 0.35]} glowK={0.05} />
        </group>
      ))}
      <Post focus={[0.6, 1.4, 0.5]} focusRange={2.6} bokeh={1.6} bloom={0.8} bloomThreshold={0.82} />
    </ThreeCanvas>
    <CoverText title={<>ليش المكيف<br />ينقاس <Hi>بالطن؟</Hi></>} />
  </AbsoluteFill>
);
