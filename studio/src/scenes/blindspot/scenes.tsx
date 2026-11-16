import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, CamRig, EnableClipping, Post, StudioEnv, project} from '../../three/common';
import {BRAND, H, P, W, clamp, lerp, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {Beam, GlowDot} from '../internet/parts';
import {Blot, DISC_DIR, DashRing, Eyeball, NODAL, RetinaCells, SightLine, WALL_Z, Wall, blotOnWall, onRetina} from './parts';
import {TEST, TestCard} from './TestCard';

// حدود المشاهد (ثواني) — على توقيت الكلمات بعد زيادة وقفات التجربة (vo_ext.wav)
export const BB9 = [0, 4.76, 27.4, 35.9, 44.1, 50.2, 56.6];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {children}
  </ThreeCanvas>
);
const Lights: React.FC<{key1?: number; rim?: number}> = ({key1 = 2.6, rim = 1.2}) => (
  <>
    <StudioEnv />
    <ambientLight intensity={0.4} color="#9db4d6" />
    <directionalLight position={[-3, 6, 5]} intensity={key1} color="#ffd9b0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
    <directionalLight position={[5, 2, -4]} intensity={rim} color="#5ad1ff" />
  </>
);
const Label: React.FC<{x: number; y: number; txt: string; c: string; op: number; size?: number}> = ({x, y, txt, c, op, size = 50}) => (
  <div dir="rtl" style={{position: 'absolute', left: x - 300, top: y - size * 0.7, width: 600, whiteSpace: 'nowrap', textAlign: 'center', fontSize: size, fontWeight: 900, color: c, opacity: op, textShadow: '0 4px 24px #000d', transform: `translateY(${(1 - op) * 20}px)`}}>{txt}</div>
);
const XMark: React.FC<{x: number; y: number; op: number; c?: string; s?: number}> = ({x, y, op, c = BRAND.red, s = 120}) => (
  <div style={{position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, opacity: op, transform: `scale(${lerp(0.6, 1, op)})`}}>
    <svg width={s} height={s} viewBox="0 0 120 120"><circle cx={60} cy={60} r={52} fill="#0a0f18aa" stroke={c} strokeWidth={6} /><path d="M38 38 L82 82 M82 38 L38 82" stroke={c} strokeWidth={10} strokeLinecap="round" /></svg>
  </div>
);

// =====================================================================
// A: فيه نقطة بعينك… ما تشوف فيها أي شي؟ جرّب معي (0 → 4.76)
// =====================================================================
const camA = track({x: 1.0, y: 0.5, z: 6.4, tx: 0, ty: 0, tz: 0.2, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 2.4, y: 5.0, z: 2.6, tx: -0.05, ty: 0, tz: -0.2, fov: 36, duration: 1.9, ease: 'power3.inOut'}, 0.5)
    .to(o, {x: 1.9, y: 5.2, z: 2.1, duration: 1.2, ease: 'sine.inOut'}, 2.4)
    .to(o, {x: -0.05, y: 1.0, z: -0.15, tx: -0.25, ty: 0, tz: -0.93, fov: 34, duration: 1.1, ease: 'expo.in'}, 3.65);
});
export const BHook: React.FC = () => {
  const t = useEpTime(0);
  const cam = camA(t);
  const cut = P(t, 0.9, 2.2, 'power2.inOut');
  const disc = P(t, 2.0, 2.4) ;
  const pD = project(cam, onRetina(DISC_DIR));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <EnableClipping />
        <BrandBackground fog={[6, 30]} />
        <CamRig cam={cam} />
        <Lights />
        <Eyeball cut={cut} disc={disc} />
        <GlowDot p={onRetina(DISC_DIR)} s={0.35 * disc} color={BRAND.red} op={disc * 0.8} />
        <Post focus={t < 2 ? [0, 0, 0.6] : [-0.25, 0, -0.9]} bokeh={2} bloom={1.0} />
      </Canvas3D>
      <Label x={pD.x} y={pD.y + 130} txt="هنا" c={BRAND.red} op={P(t, 2.3, 2.6) * (1 - P(t, 3.6, 3.9))} size={56} />
    </AbsoluteFill>
  );
};

// =====================================================================
// B: التجربة الأولى (2D مقصود — لازم تكون ثابتة) (4.76 → 27.4)
// =====================================================================
export const BTest1: React.FC = () => {
  const t = useEpTime(4.76);
  const ring = P(t, 25.6, 25.95);
  const wait = clamp((t - 21.0) / 3.0);
  const {y, dotX, dotDy, dotR} = TEST;
  return (
    <AbsoluteFill>
      <TestCard hint={1} hintText={undefined} />
      {/* إخفاء سطور التعليمات اللي لسا ما انقالت (التعليمات بتطلع سطر سطر) */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1240, height: 200, background: '#151f30', opacity: 1, clipPath: `inset(${t < 6.58 ? 64 : t < 12.0 ? 128 : 200}px 0 0 0)`}} />
      {/* وقت التجربة: شريط تقدّم هادي تحت (بعيد عن النقطة) */}
      <div style={{position: 'absolute', left: 340, width: 400, top: 1500, height: 8, borderRadius: 4, background: '#ffffff22', opacity: t > 20.9 && t < 24.4 ? 1 : 0}}>
        <div style={{width: `${wait * 100}%`, height: '100%', borderRadius: 4, background: BRAND.orange}} />
      </div>
      {/* بعد التجربة: دايرة متقطعة حوالين النقطة */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: ring}}>
        <circle cx={dotX} cy={y + dotDy} r={dotR + 50 + 20 * (1 - ring)} fill="none" stroke={BRAND.red} strokeWidth={6} strokeDasharray="18 14" />
      </svg>
      <Label x={dotX - 80} y={y + dotDy + 150} txt="النقطة العمياء" c={BRAND.red} op={ring} size={48} />
    </AbsoluteFill>
  );
};

// =====================================================================
// C: هنا يطلع العصب البصري… ولا خلية تحس بالضوء… مخك ما يشوفها (27.4 → 35.9)
// =====================================================================
const D = onRetina(DISC_DIR);
const OBJ = NODAL.clone().add(V(Math.sin(0.2618), 0, Math.cos(0.2618)).multiplyScalar(2.4));
const camC = track({x: 0.3, y: 5.4, z: 2.4, tx: 0, ty: 0, tz: -0.1, fov: 40, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.0, y: 4.2, z: 1.6, tx: -0.15, tz: -0.4, duration: 1.8, ease: 'sine.inOut'}, 27.4)
    // ولا خلية: زوم عالقرص من جوا العين
    .to(o, {x: 0.08, y: 0.42, z: -0.42, tx: -0.24, ty: -0.02, tz: -0.92, fov: 38, duration: 1.4, ease: 'power3.inOut'}, 29.6)
    .to(o, {x: 0.02, y: 0.38, z: -0.5, duration: 1.2, ease: 'sine.inOut'}, 31.0)
    // الصورة اللي بتوصل لهناك
    .to(o, {x: 1.2, y: 3.6, z: 2.2, tx: 0.1, ty: 0, tz: 0.1, fov: 42, duration: 1.3, ease: 'power3.inOut'}, 32.1)
    .to(o, {x: 1.0, y: 3.8, z: 2.4, duration: 2.5, ease: 'sine.inOut'}, 33.4);
});
export const BRetina: React.FC = () => {
  const t = useEpTime(27.4);
  const cam = camC(t);
  const disc = P(t, 27.5, 27.9) * (1 - P(t, 29.6, 30.0)) + P(t, 33.0, 33.4);
  const nerve = P(t, 28.6, 29.0) * (1 - P(t, 29.8, 30.2));
  const cells = P(t, 30.7, 31.1);
  const ray = P(t, 32.4, 33.2, 'power2.inOut');
  const rayIn = Math.min(1, ray * 2), rayOut = clamp(ray * 2 - 1);
  const pD = project(cam, D), pO = project(cam, OBJ);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <EnableClipping />
        <BrandBackground fog={[6, 30]} />
        <CamRig cam={cam} />
        <Lights />
        <pointLight position={[0, 0.5, -0.3]} intensity={1.5} distance={2.5} color="#ffd9b0" />
        <Eyeball cut={1} disc={disc} nerveK={nerve} />
        <RetinaCells glow={cells * 0.8} fibers={1} />
        <GlowDot p={OBJ} s={0.3} color={BRAND.orange} op={P(t, 32.2, 32.5)} />
        {ray > 0 && <Beam a={OBJ} b={NODAL} len={rayIn} r={0.012} color={BRAND.orange} op={0.9} />}
        {rayOut > 0 && <Beam a={NODAL} b={D} len={rayOut} r={0.012} color={rayOut > 0.95 && t > 34.1 ? BRAND.red : BRAND.orange} op={0.9} />}
        <Post focus={t > 29.8 && t < 32.2 ? [D.x, D.y, D.z] : [0, 0, -0.3]} bokeh={t > 29.8 && t < 32.2 ? 3 : 1.5} bloom={1.0} />
      </Canvas3D>
      <Label x={pD.x} y={pD.y - 120} txt="العصب البصري" c={BRAND.cyan} op={P(t, 28.6, 29.0) * (1 - P(t, 29.6, 29.9))} size={50} />
      <Label x={pD.x} y={pD.y + 170} txt="ولا خلية ضوء هنا" c={BRAND.red} op={P(t, 30.8, 31.1) * (1 - P(t, 32.0, 32.2))} size={46} />
      <Label x={pO.x} y={pO.y + 90} txt="صورة" c={BRAND.orange} op={P(t, 32.3, 32.6) * (1 - P(t, 35.4, 35.8))} size={42} />
      <XMark x={pD.x} y={pD.y - 130} op={P(t, 34.15, 34.45)} />
    </AbsoluteFill>
  );
};

// =====================================================================
// D: ليش ما تشوف بقعة سودا؟ عينك الثانية تغطيها… ومخك يعبّيها (35.9 → 44.1)
// =====================================================================
const EYE_R = V(0.35, 0, 0), EYE_L = V(-0.35, 0, 0);
const BR = blotOnWall(EYE_R.x, 1);
const camD = track({x: 0.35, y: 0.1, z: 3.2, tx: 0.7, ty: -0.1, tz: WALL_Z, fov: 56, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.45, y: 0.15, z: 2.6, tx: 0.9, duration: 3.0, ease: 'sine.inOut'}, 35.9)
    // العينين
    .to(o, {x: -1.4, y: 2.6, z: 2.8, tx: 0.6, ty: -0.3, tz: -3.2, fov: 50, duration: 1.4, ease: 'power3.inOut'}, 38.95)
    // المخ بيعبّي
    .to(o, {x: 1.2, y: 0.6, z: -1.2, tx: BR.x, ty: BR.y, tz: WALL_Z, fov: 44, duration: 1.4, ease: 'power3.inOut'}, 41.2)
    .to(o, {x: 1.35, y: 0.5, z: -1.6, duration: 1.6, ease: 'sine.inOut'}, 42.6);
});
export const BWall: React.FC = () => {
  const t = useEpTime(35.9);
  const cam = camD(t);
  const blot = P(t, 37.4, 37.8);
  const cover = P(t, 39.9, 40.4);
  const closeL = P(t, 41.2, 41.6);
  const fill = P(t, 42.0, 43.6, 'power2.inOut');
  const eyesOn = P(t, 38.95, 39.4);
  const blotOp = blot * (1 - cover) + closeL * (1 - P(t, 43.5, 43.8));
  const target = V(BR.x, BR.y, WALL_Z);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[12, 40]} />
        <CamRig cam={cam} />
        <Lights key1={2.2} />
        <Wall />
        <Blot x={BR.x} y={BR.y} w={BR.w} h={BR.h} op={blotOp} fill={fill} />
        <DashRing x={BR.x} y={BR.y} w={BR.w * 1.08} h={BR.h * 1.08} op={Math.max(cover * (1 - closeL), P(t, 43.4, 43.8))} color={t > 43 ? BRAND.orange : BRAND.cyan} />
        {eyesOn > 0 && (
          <>
            <group position={EYE_R} rotation={[0, 0, 0]}><group rotation={[0, Math.PI, 0]}><Eyeball scale={0.12} nerve={false} /></group></group>
            <group position={EYE_L} scale={[1, 1, 1]}><group rotation={[0, Math.PI, 0]}>{closeL < 0.98 && <Eyeball scale={0.12 * (1 - closeL * 0.15)} nerve={false} />}</group></group>
            {/* العين اليسار بتشوف منطقة النقطة العمياء تبع اليمين */}
            <SightLine a={EYE_L} b={target.clone().add(V(0, BR.h * 0.35, 0))} color={BRAND.cyan} op={0.6 * cover * (1 - closeL)} />
            <SightLine a={EYE_L} b={target.clone().add(V(0, -BR.h * 0.35, 0))} color={BRAND.cyan} op={0.6 * cover * (1 - closeL)} />
            <SightLine a={EYE_R} b={target} color={BRAND.red} op={0.5 * eyesOn * (1 - fill)} />
          </>
        )}
        <Post focus={t < 38.9 ? [BR.x, BR.y, WALL_Z] : t < 41.2 ? [0, 0, -2.5] : [BR.x, BR.y, WALL_Z]} bokeh={1.5} bloom={0.9} />
      </Canvas3D>
      <XMark x={project(cam, EYE_L).x} y={project(cam, EYE_L).y - 110} op={closeL * (1 - P(t, 43.0, 43.3))} c={BRAND.red} s={100} />
      <Label x={project(cam, target).x} y={project(cam, target).y + 260} txt="مخك عبّاها" c={BRAND.orange} op={P(t, 43.0, 43.3)} size={50} />
    </AbsoluteFill>
  );
};

// =====================================================================
// E: التجربة التانية: الخط (2D مقصود) (44.1 → 50.2)
// =====================================================================
export const BTest2: React.FC = () => (
  <AbsoluteFill>
    <TestCard line hintText={<>سكّر عينك <span style={{color: BRAND.red}}>اليسار</span><br />وركّز بعينك <span style={{color: BRAND.cyan}}>اليمين</span> على +</>} />
  </AbsoluteFill>
);

// =====================================================================
// F: كل ما تسكّر عين… فيه جزء من اللي تشوفه… مخك راسمه لك (50.2 → 56.6)
// =====================================================================
const camF = track({x: 0.35, y: 0.0, z: 3.4, tx: 0.6, ty: -0.1, tz: WALL_Z, fov: 56, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.6, y: 0.1, z: 1.4, tx: BR.x * 0.8, ty: BR.y, duration: 3.6, ease: 'sine.inOut'}, 50.2)
    .to(o, {x: 1.0, y: 0.15, z: -0.6, tx: BR.x, duration: 2.6, ease: 'power2.inOut'}, 53.6);
});
export const BEnd: React.FC = () => {
  const t = useEpTime(50.2);
  const cam = camF(t);
  const ring = P(t, 52.1, 52.5);
  const paint = P(t, 54.1, 54.6);
  const pB = project(cam, [BR.x, BR.y, WALL_Z]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[12, 40]} />
        <CamRig cam={cam} />
        <Lights key1={2.2} />
        <Wall />
        <Blot x={BR.x} y={BR.y} w={BR.w} h={BR.h} op={0.28 * paint} color={BRAND.orange} />
        <DashRing x={BR.x} y={BR.y} w={BR.w * 1.08} h={BR.h * 1.08} op={ring} color={BRAND.orange} />
        <Post focus={[BR.x, BR.y, WALL_Z]} bokeh={1.2} bloom={0.9} />
      </Canvas3D>
      <Label x={pB.x} y={pB.y + 230} txt="مرسوم من مخك" c={BRAND.orange} op={paint} size={52} />
    </AbsoluteFill>
  );
};

export const BLIND_SCENES = [BHook, BTest1, BRetina, BWall, BTest2, BEnd];
