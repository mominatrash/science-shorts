import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, getInputProps, staticFile} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {loadFont} from '@remotion/fonts';
import {CamRig, Post} from '../../three/common';
import {HdriEnv} from '../../three/assets';
import {SkinPart} from '../../three/anatomy/Arm';
import {PainPulse} from '../../three/anatomy/PainPulse';
import {Fabric} from '../../three/anatomy/Fabric';
import {SkyBackdrop} from '../veins/ArmStill';
import {H, W} from '../../lib/anim';
import kneeLm from '../../../public/anatomy/knee.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** مركز وجع الرسغ بإحداثيات الذراع (الكوع بالأصل، الرسغ عند y = -2.62) */
export const HAND_PAIN = [0.05, -2.8, 0.0];

export const KNEE = kneeLm as {kneecap: number[]; hip: number[]; ankle: number[]; kneeHalfWidth: number};

/** إضاءة الاستوديو المعتمدة (نفس ArmStill) */
export const StudioLights: React.FC<{keyPos?: [number, number, number]; shadow?: number}> = ({keyPos: k = [3.2, 5.5, 8], shadow = 5}) => (
  <>
    <HdriEnv file="assets/brown_photostudio_02_1k.hdr" intensity={0.55} rotation={2.4} />
    <hemisphereLight args={['#e6f4ff', '#d9b8a0', 0.7]} />
    <directionalLight position={k} intensity={2.7} color="#fff6ec" castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0006} shadow-normalBias={0.012}
      shadow-camera-left={-shadow} shadow-camera-right={shadow} shadow-camera-top={shadow * 1.2} shadow-camera-bottom={-shadow * 1.2} shadow-camera-near={1} shadow-camera-far={30} />
    <directionalLight position={[-5, 1, 3]} intensity={0.4} color="#cfeaff" />
  </>
);

/** صور ثابتة لحلقة المسكّنات. dbg = زاوية فحص للركبة (z, x, -x, xz) */
export const PainStill: React.FC = () => {
  const ip = getInputProps() as {view?: string; cz?: number; cy?: number; dbg?: string; pain?: number; t?: number; rx?: number; ry?: number; rz?: number; d?: number};
  const dbg = ip.dbg;
  const t = ip.t ?? 0.45;
  const D = 13;
  const dirs: Record<string, number[]> = {z: [0, 0, 1], x: [1, 0, 0], '-x': [-1, 0, 0], xz: [0.7, 0, 0.7], '-xz': [-0.7, 0, 0.7]};
  const d = dbg ? dirs[dbg] ?? dirs.xz : [0, 0, 1];
  const dist = dbg ? D : ip.d ?? 7.0;
  const cam = ip.view === 'hand' ? {x: -0.15, y: ip.cy ?? -0.9, z: ip.cz ?? 7.2, tx: -0.15, ty: ip.cy ?? -0.9, tz: 0, fov: 30} : {x: d[0] * dist, y: d[1] * dist, z: d[2] * dist, tx: 0, ty: 0, tz: 0, fov: 30};
  // تكوين الركبة: ميل قطري، الوجه الأمامي-الخارجي للكاميرا
  const rot: [number, number, number] = dbg ? [0, 0, 0] : [ip.rx ?? 0.18, ip.ry ?? 0.3, ip.rz ?? -0.38];
  const pain = ip.pain ?? 1;
  return (
    <AbsoluteFill style={{background: '#8fd0f3', fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1} shadows>
        <SkyBackdrop />
        <StudioLights />
        <CamRig cam={cam} offsetY={0} />
        {ip.view === 'hand' ? (
          // نفس تكوين الذراع المعتمد (ArmStill)، والوجع عند الرسغ وظهر اليد
          <group position={[-0.82, 1.95, 0]} rotation={[0, 0, 0.37]}>
            <group rotation={[-0.3, 0, 0]}>
              <group rotation={[0, -0.5, 0]}>
                <SkinPart pain={{at: HAND_PAIN, r: [0.55, 0.5, 0.55], w: pain, glow: 0.55}} />
                {pain > 0 && <PainPulse at={[0.2, -2.85, 0.05]} normal={[1, 0.05, 0.35]} size={1.25} t={t} alpha={pain} />}
              </group>
            </group>
          </group>
        ) : (
        <group rotation={rot} position={[-0.25, 0.25, 0]}>
          <Fabric file="anatomy/shorts.glb" />
          <SkinPart file="anatomy/knee.glb" hand={0} mottle={0.35} pain={{at: KNEE.kneecap, r: [0.8, 0.9, 0.7], w: pain, glow: 0.55}} />
          {pain > 0 && <PainPulse at={KNEE.kneecap} normal={[0, 0.12, 1]} size={2.1} t={t} alpha={pain} />}
        </group>
        )}
        <Post dof={false} bloom={0.12} bloomThreshold={0.92} ao={1.4} aoRadius={0.35} vignette={0.12} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
