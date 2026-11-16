import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, getInputProps, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {SkinPart} from '../../three/anatomy/Arm';
import {PainPulse} from '../../three/anatomy/PainPulse';
import {Pill} from '../../three/anatomy/Pill';
import {Molecule} from '../../three/anatomy/Vessel';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {HAND_PAIN} from './PainStill';
import {HAND_W} from './scenes';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** الكفر بنفس ستايل الحلقات القديمة: خلفية الهوية الكحلية، العنوان فوق، والبطل (إيد بوجع الرسغ + الحبة) بالنص السفلي */
export const PainkillerCover: React.FC = () => {
  const ip = getInputProps() as {cx?: number; cy?: number; cz?: number};
  const c = HAND_W;
  const cam = {x: c.x + (ip.cx ?? 0.7), y: c.y + (ip.cy ?? -0.1), z: c.z + (ip.cz ?? 7.4), tx: c.x - 0.35, ty: c.y - 0.75, tz: c.z + 0.4, fov: 34};
  const pill = {x: c.x - 0.75, y: c.y - 1.3, z: c.z + 1.5};
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[10, 34]} />
        <CamRig cam={cam} offsetY={300} />
        <StudioEnv />
        <ambientLight intensity={0.3} color="#9db4d6" />
        <directionalLight position={[c.x + 3, c.y + 6, c.z + 5]} intensity={3.0} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-0.0005} shadow-normalBias={0.012} />
        <directionalLight position={[c.x - 5, c.y + 2, c.z - 3]} intensity={1.4} color="#5ad1ff" />
        <pointLight position={[c.x + 0.6, c.y + 0.2, c.z + 1.2]} intensity={1.6} distance={3} color="#ff5a3a" />
        {/* الإيد (نفس تكوين الذراع المعتمد) والوجع بالرسغ */}
        <group position={[-0.82, 1.95, 0]} rotation={[0, 0, 0.37]}>
          <group rotation={[-0.3, 0, 0]}>
            <group rotation={[0, -0.5, 0]}>
              <SkinPart pain={{at: HAND_PAIN, r: [0.55, 0.5, 0.55], w: 1, glow: 0.8}} />
              <PainPulse at={[0.2, -2.85, 0.05]} normal={[1, 0.05, 0.35]} size={1.15} t={0.5} alpha={0.9} />
            </group>
          </group>
        </group>
        {/* الحبة كبيرة قدّام */}
        <group position={[pill.x, pill.y, pill.z]} rotation={[0.55, 0.9, -0.35]} scale={0.72}>
          <Pill />
        </group>
        {/* جزيئات الدواء حواليها */}
        {[[-0.95, -0.45, 1.3, 0.07], [0.05, -1.7, 1.7, 0.055], [-1.55, -1.75, 1.1, 0.055], [0.5, -1.35, 1.2, 0.05]].map(([dx, dy, dz, s], i) => (
          <group key={i} position={[c.x + dx, c.y + dy, c.z + dz]} rotation={[0.6 * i + 0.4, 1.1 * i, 0.3]}>
            <Molecule scale={s} />
          </group>
        ))}
        <Post focus={[pill.x, pill.y, pill.z]} focusRange={3.5} bokeh={3} bloom={0.6} />
      </ThreeCanvas>
      <CoverText title={<>كيف المسكّن<br />يعرف مكان <Hi>الوجع؟</Hi></>} titleSize={112} />
    </AbsoluteFill>
  );
};
