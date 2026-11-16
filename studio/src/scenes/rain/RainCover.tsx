import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig} from '../../three/common';
import {LockPost as Post} from '../lock/post';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {Motes} from '../thermos/parts';
import {CrackedGround, RainStreaks, ScentWisps, useRimMat} from './parts';
import {SunLights} from './scenes';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** قطرة المي بالشكل المعروف: راس مدبب فوق وقاعدة مدورة (x = sin t · sin(t/2), y = cos t) */
const useTeardrop = () => useMemo(() => {
  const pts: THREE.Vector2[] = [];
  const n = 160;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI;
    const x = Math.sin(t) * Math.pow(Math.sin(t / 2), 1.15);
    pts.push(new THREE.Vector2(Math.max(0.0001, x), Math.cos(t)));
  }
  const g = new THREE.LatheGeometry(pts, 160);
  g.computeVertexNormals();
  return g;
}, []);

const Teardrop: React.FC<{s: number}> = ({s}) => {
  const geo = useTeardrop();
  const water = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.01, metalness: 0, transmission: 1, thickness: 2.6, ior: 1.33,
    attenuationColor: new THREE.Color('#cfeaff'), attenuationDistance: 6, clearcoat: 1, clearcoatRoughness: 0.02,
    envMapIntensity: 2.2, specularIntensity: 1, dispersion: 0.4,
  }), []);
  const rim = useRimMat('#e4f4ff', 3.0, 0.7);
  return (
    <group scale={[s * 0.82, s, s * 0.82]}>
      <mesh geometry={geo} material={water} />
      <mesh geometry={geo} material={rim} scale={1.003} />
      {/* لمعة صغيرة حادة */}
      <mesh position={[-0.28, 0.05, 0.42]} scale={[0.07, 0.12, 0.04]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
};

/**
 * الكفر: قطرة مطر بالشكل الكلاسيكي بنص المسافة بين العنوان وتحت، حادة (فوكس)،
 * وورها تراب ناشف متشقق وريحة برتقالي خفيفة طالعة — كلها ضبابية (اوت فوكس).
 */
export const RainCover: React.FC = () => {
  const drop: [number, number, number] = [0, 20, 0];
  const cam = {x: -3.2, y: 22.5, z: 15.5, tx: drop[0], ty: drop[1], tz: drop[2], fov: 30};
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground cols={['#2a3a55', '#182335', '#0b111b']} fog={[70, 300]} fogColor="#1a2436" />
        {/* offsetY: مركز القطرة على ارتفاع ~1290px (نص المسافة بين العنوان وآخر الصورة) */}
        <CamRig cam={cam} offsetY={330} />
        <SunLights span={30} />
        <CrackedGround size={1400} repeat={30} pebbles={900} fine={500} fineR={9} clear={0} />
        <RainStreaks t={1.3} n={150} box={[700, 420, 420]} center={[0, 160, -330]} speed={900} len={30} width={0.45} op={0.35} />
        <ScentWisps t={2.2} n={80} area={60} rise={18} op={1.3} size={8} period={6} center={[8, 0, -30]} />
        <group position={drop}>
          <Teardrop s={1.5} />
        </group>
        <Motes t={2} period={57.64} n={70} box={[60, 30, 50]} center={[0, 6, -10]} size={0.2} op={0.45} />
        <Post focus={drop} focusRange={1.6} bokeh={9} bloom={0.8} bloomThreshold={0.8} vignette={0.6} />
      </ThreeCanvas>
      <CoverText title={<>ليش في <Hi>ريحة</Hi><br />للمطر؟</>} />
    </AbsoluteFill>
  );
};
