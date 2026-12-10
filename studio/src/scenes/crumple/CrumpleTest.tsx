import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {CamRig, Post, StudioEnv} from '../../three/common';
import {Car, PAINTS} from './car';
import {CamPos, Fig} from './card';
import {LOOKS, REST} from './fig';

const CAM = {x: 4.2, y: 1.6, z: 5.2, tx: 0.6, ty: 0.9, tz: 0.8, fov: 40};
export const CrumpleTest: React.FC = () => {
  const f = useCurrentFrame();
  const crush = f >= 1 ? 1 : 0;
  return (
    <AbsoluteFill style={{background: '#9cc4e4'}}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false}} dpr={1}>
        <CamRig cam={CAM} offsetY={0} />
        <CamPos.Provider value={[CAM.x, CAM.y, CAM.z]}>
        <StudioEnv />
        <color attach="background" args={['#9cc4e4']} />
        <ambientLight intensity={0.6} color="#bcd4ff" />
        <directionalLight position={[6, 8, 4]} intensity={3} color="#fff0d8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#b9b3a6" /></mesh>
        <Car crush={crush} paint={PAINTS.mint} />
        {(['engineer', 'coworker', 'boss', 'salesman'] as const).map((k, i) => (
          <Fig key={k} look={LOOKS[k]} pose={REST} face={{eyes: i % 2 ? 'lid' : 'open', mouth: i === 1 ? 'teeth' : 'smile'}} position={[2.4 - i * 1.0, 0, 2.2 + i * 0.3]} />
        ))}
        </CamPos.Provider>
        <Post dof={false} bloom={0.3} vignette={0.3} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
