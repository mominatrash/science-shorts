import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {HouseSparrow} from './sparrow';
import {H, W} from '../../lib/anim';

/**
 * فحص الموديلات: 0 عصفور بالوضع الأصلي، 10/11/12/13 حركة الطيران بأطوار مختلفة،
 * 20 العصفور بجناحين مطويين (تجربة)، 30/31 النسر.
 */
export const BirdTest: React.FC = () => {
  const f = useCurrentFrame();
  const cams = [
    {x: 0.18, y: 0.1, z: 0.5, tx: 0, ty: 0.07, tz: 0, fov: 34},
    {x: 0.5, y: 0.09, z: 0.04, tx: 0, ty: 0.07, tz: 0, fov: 34},
    {x: 0.32, y: 0.22, z: 0.38, tx: 0, ty: 0.07, tz: 0, fov: 34},
    {x: 0.2, y: 0.3, z: 0.5, tx: 0, ty: 0.12, tz: 0, fov: 34},
    {x: -0.45, y: 0.12, z: 0.2, tx: 0, ty: 0.07, tz: 0, fov: 34},
    {x: 0.05, y: 0.14, z: -0.5, tx: 0, ty: 0.07, tz: 0, fov: 34},
  ];
  const cam = cams[Math.min(5, f)];
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[8, 30]} />
        <CamRig cam={cam} offsetY={0} />
        <StudioEnv />
        <ambientLight intensity={0.4} color="#9db4d6" />
        <directionalLight position={[-3, 6, 4]} intensity={3} color="#ffe6cc" castShadow />
        <directionalLight position={[5, 2.5, -3]} intensity={1.0} color="#5ad1ff" />
        <mesh rotation={[0, 0, Math.PI / 2]} position={[0, -0.018, 0]}><cylinderGeometry args={[0.018, 0.018, 3, 16]} /><meshStandardMaterial color="#2b2f36" metalness={0.85} roughness={0.35} /></mesh>
        {f < 3 || f > 3 ? <HouseSparrow t={1} look={f === 2 ? 0.5 : 0} /> : <group position={[0, 0.12, 0]}><HouseSparrow t={0.03} fly={1} /></group>}
        <Post focus={[0, 0.08, 0]} bokeh={1} bloom={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
