import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, getInputProps, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Post} from '../../three/common';
import {FPS, H, P, W, lerp} from '../../lib/anim';
import {Person, Dog} from './characters';
import {dogYawn, personYawn, spring} from './perf';

export const TOON_TEST_FRAMES = 360;

/** تجربة الشخصيات: الشخص بيتثاوب، الكلب بيطلّع عليه، وبعدين بيعديه التثاؤب */
export const ToonTest: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const ip = getInputProps() as {close?: string};
  const pp = personYawn(t, 0.5, 0);
  const dp = dogYawn(t, 2.75, 1);
  // الكلب بيلف راسه عالشخص وهو عم يتثاوب، وبعدين بيرجع (بنابض)
  const look = spring((s) => -0.5 * P(s, 0.9, 1.3, 'sine.inOut') * (1 - P(s, 2.35, 2.7, 'sine.inOut')), t, 110, 13);
  const wag = 0.4 + 0.8 * P(t, 4.6, 5.0);
  const close = ip.close;
  const push = P(t, 0, 6, 'sine.inOut');
  const cam = close === 'person'
    ? {x: -0.25, y: 1.7, z: 3.1, tx: -0.38, ty: 1.4, tz: 0, fov: 34}
    : close === 'dog'
      ? {x: -0.1, y: 1.0, z: 2.9, tx: 0.5, ty: 0.66, tz: 0.3, fov: 34}
      : {x: lerp(-0.3, 0.15, push), y: 1.4, z: lerp(6.6, 6.0, push), tx: 0.05, ty: 1.02, tz: 0, fov: 34};
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[7, 22]} />
        <CamRig cam={cam} offsetY={180} />
        <ambientLight intensity={1.1} color="#b9c9e6" />
        <directionalLight position={[2.5, 5, 4]} intensity={2.6} color="#fff0dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-bias={-0.0004} shadow-normalBias={0.02} />
        <directionalLight position={[-4, 2, -3]} intensity={1.2} color="#5ad1ff" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[3.2, 64]} />
          <meshStandardMaterial color="#22314a" roughness={0.85} />
        </mesh>
        <group position={[-0.42, 0, 0]} rotation={[0, 0.2, 0]}>
          <Person p={pp} look={{shirt: '#2f9aa8', hair: '#5a3824'}} />
        </group>
        <group position={[0.55, 0, 0.3]} rotation={[0, -0.3, 0]}>
          <Dog p={dp} t={t} turn={look} wag={wag} />
        </group>
        <Post dof={false} bloom={0.4} bloomThreshold={0.95} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
