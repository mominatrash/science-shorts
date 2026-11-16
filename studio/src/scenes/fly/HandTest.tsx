import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {Hand, Table} from './parts';
import {H, W} from '../../lib/anim';

export const HandTest: React.FC<{view?: number}> = ({view = 0}) => {
  const v = [{x: -1.5, y: 2.2, z: 4.2}, {x: 0.5, y: 0.4, z: 4.5}, {x: -3.5, y: 1.0, z: 0.5}][view];
  return (
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground />
      <CamRig cam={{...v, tx: 0, ty: 0.4, tz: 0, fov: 34}} offsetY={0} />
      <StudioEnv />
      <ambientLight intensity={0.35} color="#9db4d6" />
      <directionalLight position={[3, 6, 4]} intensity={3} color="#ffe6cc" castShadow />
      <group position={[0, 0.5, 0]}><Hand /></group>
      <Table y={-0.42} />
      <Post focus={[0, 0.5, 0]} bokeh={1} bloom={0.6} />
    </ThreeCanvas>
  );
};
