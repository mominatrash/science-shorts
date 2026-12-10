import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, StudioEnv} from '../../three/common';
import {H, W} from '../../lib/anim';
import {RealHand, CHAINS, flexChain, segPoint, countPose} from './hand';

const PALM = new THREE.Vector3(-1, 0, 0);
const curl = (k: number) => [0, -1.45 * k, -1.6 * k, -1.1 * k];

/** تجربة الإيد: الإبهام على مفصل، والإيد الثانية طاوية إصبعين */
export const HandTest27: React.FC = () => {
  const f = useCurrentFrame();
  const seg = [Math.floor(f / 3), f % 3];
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: true}} dpr={1} shadows>
        <BrandBackground />
        <CamRig cam={{x: 5, y: 6, z: 20, tx: 3.4, ty: 5, tz: 0, fov: 30}} offsetY={0} />
        <StudioEnv />
        <ambientLight intensity={0.45} />
        <directionalLight position={[6, 10, 14]} intensity={2.6} castShadow />
        <directionalLight position={[-8, 2, -6]} intensity={1.4} color="#5ad1ff" />
        <group position={[3.6, 2, 0]} rotation={[0, 0, Math.PI]}>
          <group rotation={[0, Math.PI / 2, 0]}>
            <RealHand side="right" scale={60} lit={[1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0]} pose={(b) => {
              countPose(b, f, f, 0);
              const T = segPoint(b, seg[0], seg[1], PALM, 0.0185);
              console.log('seg', seg.join(','), 'miss mm', (b['thumb-tip'].position.distanceTo(T) * 1000).toFixed(1));
            }} />
          </group>
        </group>
        <group position={[-4.2, 1.2, -2]} rotation={[0, 0, Math.PI]}>
          <group rotation={[0, -Math.PI / 2, 0]}>
            <RealHand side="left" scale={60} pose={(b) => {
              flexChain(b, CHAINS.index, curl(1));
              flexChain(b, CHAINS.middle, curl(1));
              flexChain(b, CHAINS.ring, curl(0.3));
            }} />
          </group>
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
const MEET = [0.25, 0.45, 0.65, 0.85];
const FINGERS_ALL = ['index', 'middle', 'ring', 'pinky'];
