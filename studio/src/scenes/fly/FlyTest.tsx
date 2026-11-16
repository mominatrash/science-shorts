import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {Fly} from '../../three/Fly';
import {FPS, H, W} from '../../lib/anim';

export const FlyTest: React.FC<{kind?: 'house' | 'fruit'; flap?: number; crouch?: number; brain?: number; view?: number}> = ({kind = 'house', flap = 0, crouch = 0, brain = 0, view = 0}) => {
  const t = useCurrentFrame() / FPS;
  const views = [
    {x: -1.2, y: 1.0, z: 2.4},
    {x: 0.2, y: 2.6, z: 0.4},
    {x: -2.6, y: 0.2, z: 0.2},
  ];
  const v = views[view];
  return (
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground />
      <CamRig cam={{...v, tx: 0.05, ty: 0, tz: 0, fov: 30}} offsetY={0} />
      <StudioEnv />
      <ambientLight intensity={0.4} />
      <directionalLight position={[2, 4, 3]} intensity={3} castShadow />
      <Fly kind={kind} flap={flap} t={t} crouch={crouch} brain={brain} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#3a2a1e" />
      </mesh>
      <Post focus={[0, 0, 0]} bokeh={1} bloom={0.8} />
    </ThreeCanvas>
  );
};
