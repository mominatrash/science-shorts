import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {Fly} from '../../three/Fly';
import {Hand, Table} from './parts';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** صورة الكفر: ذبانة قريبة بعيونها الحمرا، وإيد جاية من فوق، وعنوان كبير */
export const FlyCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[6, 26]} />
      <CamRig cam={{x: -1.15, y: 0.42, z: 1.9, tx: -0.15, ty: 0.18, tz: 0, fov: 36}} offsetY={260} />
      <StudioEnv />
      <ambientLight intensity={0.35} color="#9db4d6" />
      <directionalLight position={[2, 5, 4]} intensity={3.2} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[-4, 2, -2]} intensity={1.1} color="#5ad1ff" />
      <pointLight position={[-0.8, 0.4, 0.9]} intensity={3} distance={3} color="#ff8a3d" />
      <Table />
      <group rotation={[0, 0.55, 0]}>
        <Fly t={0.3} crouch={0.6} />
      </group>
      {/* الإيد جاية من فوق (ضبابية بعمق الميدان) */}
      <group position={[0.55, 0.95, -0.9]} rotation={[0.1, -0.7, -0.3]}>
        <Hand scale={0.55} />
      </group>
      <Post focus={[-0.4, 0.05, 0.1]} bokeh={5} bloom={0.8} />
    </ThreeCanvas>
    {/* تظليل تحت للعنوان */}
    <CoverText title={<>ليش الذبانة<br />صعب <Hi>تنمسك؟</Hi></>} badgeBig="×4" badgeSmall="أسرع من عينك" />
  </AbsoluteFill>
);
