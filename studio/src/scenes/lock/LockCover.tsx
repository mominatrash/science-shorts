import React from 'react';
import * as THREE from 'three';
import {Motes} from '../thermos/parts';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground} from '../../three/common';
import {BRAND, H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {PIN_REST, PZ, RIGHT} from './geo';
import {Door, Key, LockCylinder, LockState, useMetal} from './parts';
import {KeyLight, LockEnv, Rig} from './rig';
import {LockPost} from './post';
import {HeroHouse} from './town';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/**
 * الكفر: السؤال بدون الجواب — قفل مسكّر على الباب، مفتاح دهبي على وشك يفوت،
 * ومفتاح فضّي تاني ورا (مين فيهم؟). ما في مقطع ولا دبابيس.
 */
export const LockCover: React.FC = () => {
  const m = useMetal();
  const st: LockState = {
    open: 0, rot: 0, shear: 0, plugGlow: 0, keyIn: null,
    pins: PZ.map(() => ({foot: PIN_REST, gap: 0, fly: [0, 0, 0], op: 1, springOp: 1, springFly: 0, ring: BRAND.cyan, ringOp: 0, glow: 0, block: 0})),
  };
  const q: [number, number, number] = [-7, 0, 26];
  const cam = {x: 112, y: 32, z: 188, tx: q[0], ty: q[1], tz: q[2], fov: 30};
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground cols={['#24344d', '#131c2c', '#090d15']} />
        <Rig cam={cam} offsetY={360} fog={[2.2, 9]} fogColor="#0e1624" />
        <LockEnv k={0.72} />
        <ambientLight intensity={0.2} color="#9db4d6" />
        <KeyLight target={q} span={70} intensity={1.1} dir={[-0.4, 0.8, 0.5]} />
        {/* حافة سماوية من ورا الشمال على المفتاح */}
        <directionalLight position={[-300, 160, -120]} intensity={2.4} color={BRAND.cyan} />
        <directionalLight position={[400, 120, -200]} intensity={0.8} color={BRAND.cyan} />
        {/* ضو دافي طالع من فتحة القفل (كأن في ضو ورا الباب) */}
        <pointLight position={[0, 0, 6]} intensity={450} distance={30} decay={2} color="#ffb060" />
        <mesh position={[0, -1.2, -1.5]}>
          <planeGeometry args={[3.2, 9]} />
          <meshBasicMaterial color={new THREE.Color('#ffc070').multiplyScalar(4)} toneMapped={false} />
        </mesh>
        <LockCylinder st={st} m={m} frontOp={1} />
        <group rotation={[0, 0, 0.06]}>
          <Key cuts={RIGHT} gold m={m} position={[0, 0, 47]} glint={0.5} />
        </group>
        <Door m={m} />
        <HeroHouse interior={0} />
        <group position={[0, 10, 60]}>
          <Motes t={3} period={56.5} n={40} box={[160, 120, 120]} center={[-40, -60, 0]} size={0.5} op={0.6} />
        </group>
        <LockPost focus={[-4, 1, 24]} focusRange={26} bokeh={3.2} bloom={1.1} bloomThreshold={0.8} vignette={0.65} />
      </ThreeCanvas>
      <CoverText title={<>كيف القفل يعرف<br /><Hi>مفتاحك</Hi>؟</>} />
    </AbsoluteFill>
  );
};
