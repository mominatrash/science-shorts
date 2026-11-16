import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {Kernel, Popcorn, Pot, ScatterKernels, Steam} from './parts';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

const LIE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));

/** صورة الكفر: فشارة منفوشة قريبة جنب حبة لسا ما فرقعت، بقاع القدر، وعنوان كبير */
export const PopcornCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[8, 30]} />
      <CamRig cam={{x: -1.9, y: 1.7, z: 5.2, tx: 0.1, ty: 0.75, tz: 0, fov: 34}} offsetY={300} />
      <StudioEnv />
      <ambientLight intensity={0.3} color="#9db4d6" />
      <directionalLight position={[2, 6, 4]} intensity={3.2} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[-4, 2.5, -2]} intensity={1.4} color="#5ad1ff" />
      <pointLight position={[1.4, 1.2, -1.2]} intensity={6} distance={5} color="#ff8a3d" />
      <Pot />
      <ScatterKernels n={24} seed={61} exclude={2.0} area={5.5} />
      {/* الفشارة البطلة */}
      <group position={[0.35, 0.95, 0]} rotation={[0.25, 4.0, 0.45]}>
        <group quaternion={LIE} position={[-0.3, -0.35, 0]}>
          <Popcorn seed={3} lod="hi" />
        </group>
      </group>
      {/* حبة لسا ما فرقعت (قدّام) */}
      <group position={[-0.95, 0.26, 0.9]} rotation={[0, 0.7, 0]}>
        <group quaternion={LIE}><Kernel heat={0.3} /></group>
      </group>
      <Steam t={1.2} n={8} op={0.12} area={[3, 2]} />
      <Post focus={[0.3, 0.8, 0]} bokeh={4} bloom={0.8} />
    </ThreeCanvas>
    <CoverText title={<>كيف تنفجر<br />حبة <Hi>الفشار؟</Hi></>} badgeBig="180°C" badgeSmall="وتنفجر القشرة" />
  </AbsoluteFill>
);
