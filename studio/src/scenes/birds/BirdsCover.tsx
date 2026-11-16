import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {Current, Ground, Pole, Wire, poleTops, wireAt} from './parts';
import {HouseSparrow} from './sparrow';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

const P1 = poleTops(-6, 0, 1.0), P2 = poleTops(6, 0, 1.0);
const MID = wireAt(P1[1], P2[1], 0.5, 0.5);

/** كفر حلقة الطيور: عصفور قاعد على سلك فيه تيار */
export const BirdsCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[16, 50]} />
      <CamRig cam={{x: 0.3, y: MID.y + 0.16, z: 1.05, tx: 0, ty: MID.y + 0.14, tz: 0, fov: 30}} offsetY={300} />
      <StudioEnv />
      <ambientLight intensity={0.35} color="#9db4d6" />
      <directionalLight position={[-6, 9, 5]} intensity={2.8} color="#ffd9b0" castShadow />
      <directionalLight position={[6, 3, -4]} intensity={1.2} color="#5ad1ff" />
      <Ground />
      <Pole x={-6} z={0} spread={1} />
      <Pole x={6} z={0} spread={1} />
      {[0, 1, 2].map((k) => (
        <React.Fragment key={k}>
          <Wire a={P1[k]} b={P2[k]} sag={0.5} />
          <Current a={P1[k]} b={P2[k]} sag={0.5} t={0.4 + k * 0.3} n={60} size={0.025} />
        </React.Fragment>
      ))}
      <group position={[MID.x, MID.y + 0.018, MID.z]} rotation={[0, 0.45, 0]} scale={1.6}>
        <HouseSparrow t={0} look={0.35} wireR={0.0112} />
      </group>
      <Post focus={[MID.x, MID.y + 0.15, MID.z]} bokeh={1.2} bloom={1.0} />
    </ThreeCanvas>
    <CoverText title={<>ليش الطير<br />ما <Hi>ينصعق؟</Hi></>} />
  </AbsoluteFill>
);
