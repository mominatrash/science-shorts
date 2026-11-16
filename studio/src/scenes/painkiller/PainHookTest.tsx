import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamRig, Post} from '../../three/common';
import {SkinPart} from '../../three/anatomy/Arm';
import {PainPulse} from '../../three/anatomy/PainPulse';
import {Fabric} from '../../three/anatomy/Fabric';
import {SkyBackdrop} from '../veins/ArmStill';
import {FPS, H, P, W, lerp} from '../../lib/anim';
import {HAND_PAIN, KNEE, StudioLights} from './PainStill';

/**
 * تجربة حركة (مش الحلقة): اليد بوجع الرسغ → حركة كاميرا جانبية ناعمة → الركبة بوجعها.
 * الهدف فحص نعومة الحركة: دفع كاميرا بطيء، تمايل خفيف للطرف، نبضات الألم، وانتقال مستمر بدون قطع.
 */
export const PAIN_HOOK_TEST_FRAMES = Math.round(4.6 * FPS);
const KNEE_X = 3.4;

export const PainHookTest: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  // الانتقال من اليد للركبة (2.1s → 3.0s)
  const pan = P(t, 2.1, 3.0, 'power3.inOut');
  const handCam = {x: -0.15 + 0.12 * P(t, 0, 2.4, 'sine.inOut'), y: -0.9, z: lerp(7.8, 6.9, P(t, 0, 2.4, 'sine.out'))};
  const kneeCam = {x: KNEE_X + 0.1 - 0.15 * P(t, 2.6, 4.6, 'sine.inOut'), y: 0, z: lerp(7.4, 6.6, P(t, 2.6, 4.6, 'sine.out'))};
  const cam = {
    x: lerp(handCam.x, kneeCam.x, pan), y: lerp(handCam.y, kneeCam.y, pan), z: lerp(handCam.z, kneeCam.z, pan),
    tx: lerp(handCam.x, kneeCam.x, pan), ty: lerp(handCam.y, kneeCam.y, pan), tz: 0, fov: 30,
  };
  // الوجع يطلع تدريجياً بكل مكان
  const handPain = P(t, 0.25, 0.9, 'power2.out');
  const kneePain = P(t, 2.7, 3.3, 'power2.out');
  // تمايل خفيف (الطرف مش جامد)
  const sway = (f: number, ph: number) => 0.012 * Math.sin(t * f + ph);
  return (
    <AbsoluteFill style={{background: '#8fd0f3'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1} shadows>
        <SkyBackdrop shift={[cam.x * 0.06, 0]} />
        <StudioLights shadow={9} />
        <CamRig cam={cam} offsetY={0} />
        <group position={[-0.82, 1.95, 0]} rotation={[sway(1.3, 0), 0, 0.37 + sway(1.1, 1)]}>
          <group rotation={[-0.3, 0, 0]}>
            <group rotation={[0, -0.5, 0]}>
              <SkinPart pain={{at: HAND_PAIN, r: [0.55, 0.5, 0.55], w: handPain, glow: 0.55}} />
              {handPain > 0 && <PainPulse at={[0.2, -2.85, 0.05]} normal={[1, 0.05, 0.35]} size={1.25} t={t} alpha={handPain} />}
            </group>
          </group>
        </group>
        <group position={[KNEE_X - 0.25, 0.25, 0]} rotation={[0.18 + sway(1.2, 2), 0.3, -0.38 + sway(0.9, 3)]}>
          <Fabric file="anatomy/shorts.glb" />
          <SkinPart file="anatomy/knee.glb" hand={0} mottle={0.35} pain={{at: KNEE.kneecap, r: [0.8, 0.9, 0.7], w: kneePain, glow: 0.55}} />
          {kneePain > 0 && <PainPulse at={KNEE.kneecap} normal={[0, 0.12, 1]} size={2.1} t={t - 2.7} alpha={kneePain} />}
        </group>
        <Post dof={false} bloom={0.12} bloomThreshold={0.92} ao={1.4} aoRadius={0.35} vignette={0.12} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
