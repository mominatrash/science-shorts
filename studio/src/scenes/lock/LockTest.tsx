import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground, Post} from '../../three/common';
import {BRAND, H, W} from '../../lib/anim';
import {KeyLight, LockEnv, Rig} from './rig';
import {Door, DoorFrame, Key, LockCylinder, LockState, PinState, useMetal} from './parts';
import {PIN_REST, RIGHT, WRONG, pinFoot} from './geo';

const pins = (cuts: number[] | null, zk: number, ring = BRAND.cyan): PinState[] =>
  [0, 1, 2, 3, 4].map((i) => ({foot: pinFoot(cuts, zk, i, PIN_REST), gap: 0, fly: [0, 0, 0], op: 1, springOp: 1, springFly: 0, ring, ringOp: 1, glow: 0, block: 0}));

/** صور اختبار للقطع: 0 مقطع بالمفتاح الصح، 1 مفتاح غلط، 2 الواجهة على الباب، 3 الباب، 4 مفتاح لحاله */
export const LockTest: React.FC = () => {
  const f = useCurrentFrame();
  const m = useMetal();
  const cut = f <= 1;
  const cuts = f === 1 ? WRONG : RIGHT;
  const st: LockState = {open: 1, rot: 0, pins: pins(cuts, 0, f === 1 ? BRAND.red : BRAND.cyan), shear: 0.9, plugGlow: 0, keyIn: {cuts, zk: 0, gold: f !== 1}};
  const cams = [
    {x: 0, y: 10, z: 120, tx: 0, ty: 6, tz: 0, fov: 30},
    {x: 30, y: 25, z: 110, tx: 0, ty: 6, tz: 0, fov: 30},
    {x: 70, y: 30, z: 150, tx: 0, ty: 0, tz: 0, fov: 30},
    {x: 900, y: 300, z: 3200, tx: -400, ty: 0, tz: 0, fov: 30},
    {x: 0, y: 0, z: 120, tx: 0, ty: 0, tz: 0, fov: 30},
  ];
  const cam = cams[Math.min(f, 4)];
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground />
        <Rig cam={cam} offsetY={0} fog={[6, 30]} />
        <LockEnv />
        <ambientLight intensity={0.25} color="#9db4d6" />
        <KeyLight target={[cam.tx, cam.ty, cam.tz]} span={f === 3 ? 2500 : 80} />
        <directionalLight position={[300, 40, -200]} intensity={1.2} color={BRAND.cyan} />
        {cut && (
          <group position={[0, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <group position={[0, 0, 15]}>
              <LockCylinder st={st} m={m} frontOp={0} />
            </group>
          </group>
        )}
        {(f === 2 || f === 3) && (
          <>
            <LockCylinder st={{...st, keyIn: null, shear: 0, pins: pins(null, 0)}} m={m} frontOp={1} />
            <Key cuts={RIGHT} gold m={m} position={[0, 0, 40]} />
            <Door m={m} />
            <DoorFrame />
          </>
        )}
        {f === 4 && <Key cuts={RIGHT} gold m={m} position={[0, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />}
        <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={f === 3 ? 900 : 40} bokeh={1.2} bloom={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
