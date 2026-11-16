import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {Ant, HeldLeaf, Soil} from './parts';
import {H, W} from '../../lib/anim';

/** فحص سريع لموديل النملة: فريم 0 عادي، 30 أشعة، 60 من الجنب */
export const AntTest: React.FC = () => {
  const f = useCurrentFrame();
  const x = f >= 30 && f < 60 ? 1 : 0;
  const side = f >= 60;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[6, 24]} />
        <CamRig cam={side ? {x: 0.1, y: 0.7, z: 5.2, tx: 0.15, ty: 0.4, tz: 0, fov: 32} : {x: 3.2, y: 2.0, z: 3.8, tx: 0.15, ty: 0.45, tz: 0, fov: 32}} />
        <StudioEnv />
        <ambientLight intensity={0.3} color="#9db4d6" />
        <directionalLight position={[3, 6, 4]} intensity={3} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} />
        <directionalLight position={[-5, 2.5, -3]} intensity={1.0} color="#5ad1ff" />
        <Soil />
        <Ant t={f / 60} walk={1} xray={x} hiChest={x} hiJaw={x} load={<HeldLeaf scale={1.1} />} />
        <Post focus={[0.2, 0.4, 0]} bokeh={2} bloom={0.8} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
