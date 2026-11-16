import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, CamRig, Cam, Post, StudioEnv, project} from '../../three/common';
import {BRAND, H, P, W, clamp, fmt, lerp, shake, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {
  Anchor, Beam, CablePulses, CableSection, Chain, Earth, FiberPulse, GardenHose, GlassFiber, GlowDot, Hair, Island, LightShafts, MarineSnow,
  Phone, Puffs, Satellite, SeaBackground, SeaTop, Seabed, Shark, Stars, StraightCable, SurfaceFromBelow, Volcano, arcPts, fiberEnd, hub, llv,
} from './parts';

// حدود المشاهد (ثواني) — على توقيت كلمات التسجيل (whisper)
export const IB = [0, 6.76, 14.32, 17.9, 23.6, 29.0, 38.76, 45.48, 49.0, 57.0];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {children}
  </ThreeCanvas>
);
const Lights: React.FC<{key1?: number; rim?: number; sea?: boolean}> = ({key1 = 2.6, rim = 1.1, sea = false}) => (
  <>
    <StudioEnv />
    <ambientLight intensity={sea ? 0.55 : 0.35} color={sea ? '#7fb2d6' : '#9db4d6'} />
    <directionalLight position={[-5, 10, 5]} intensity={key1} color={sea ? '#ffe6c8' : '#ffd9b0'} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
    <directionalLight position={[6, 3, -4]} intensity={rim} color="#5ad1ff" />
  </>
);
const Chip: React.FC<{y: number; x?: number; children: React.ReactNode; color?: string; op: number}> = ({y, x, children, color = BRAND.orange, op}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', opacity: op, pointerEvents: 'none'}}>
    <div dir="rtl" style={{display: 'flex', alignItems: 'center', gap: 14, padding: '12px 30px', borderRadius: 44, background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 24px ${color}44`,
      transform: `translateX(${x ?? 0}px) scale(${lerp(0.85, 1, op)})`, fontSize: 44, fontWeight: 900, color: '#fff', whiteSpace: 'nowrap'}}>
      {children}
    </div>
  </div>
);
const Label: React.FC<{x: number; y: number; txt: string; c: string; op: number; size?: number}> = ({x, y, txt, c, op, size = 54}) => (
  <div dir="rtl" style={{position: 'absolute', left: x - 300, top: y - size * 0.7, width: 600, whiteSpace: 'nowrap', textAlign: 'center', fontSize: size, fontWeight: 900, color: c, opacity: op, textShadow: '0 4px 24px #000d', transform: `translateY(${(1 - op) * 20}px)`}}>{txt}</div>
);
const C = (c: string) => <span style={{color: c}} />;
void C;
const shaken = (cam: Cam, t: number, hits: [number, number][]) => {
  const s = shake(t, hits);
  return {...cam, x: cam.x + s.x * 0.06, y: cam.y + s.y * 0.06, roll: (cam.roll ?? 0) + s.r * 0.02};
};

// =====================================================================
// A: الجوال والقمر الصناعي… لا! ونزلة لتحت البحر (0 → 6.76)
// =====================================================================
const PH = V(0, 2.2, 0);
const PH_TOP = V(0, 2.97, 0), PH_BOT = V(0, 1.43, 0);
const SAT = V(-2.2, 8.8, -6);
const camA = track({x: 0.5, y: 2.35, z: 2.6, tx: 0, ty: 2.15, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 3.6, y: 1.2, z: 8.6, tx: -0.9, ty: 5.9, tz: -2.6, fov: 44, duration: 2.1, ease: 'power3.inOut'}, 0.35)
    .to(o, {x: 3.2, y: 1.4, z: 8.1, duration: 0.8, ease: 'sine.inOut'}, 2.45)
    // نزلة لتحت مع النبضة
    .to(o, {x: 2.4, y: 3.6, z: 5.6, tx: 0, ty: 0.5, tz: 0, fov: 40, duration: 2.2, ease: 'power2.inOut'}, 3.2)
    .to(o, {x: 0.7, y: 1.1, z: 2.0, tx: 0, ty: -0.6, tz: 0, fov: 38, duration: 1.2, ease: 'power2.in'}, 5.55);
});
export const IHook: React.FC = () => {
  const t = useEpTime(0);
  const cam = shaken(camA(t), t, [[2.8, 0.6]]);
  const up = P(t, 0.5, 1.5, 'power2.out');
  const no = P(t, 2.76, 3.0);
  const upOp = 1 - P(t, 2.95, 3.5);
  const down = P(t, 3.25, 4.1, 'power2.in');
  const ripple = clamp((t - 4.05) / 1.6);
  const pSat = project(cam, SAT, 110);
  const upCol = new THREE.Color(BRAND.cyan).lerp(new THREE.Color(BRAND.red), no);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[18, 90]} />
        <CamRig cam={cam} offsetY={110} />
        <Lights />
        <Stars n={300} op={0.5} />
        <SeaTop t={t} />
        <group position={PH} rotation={[0.05, 0.35, 0]}><Phone mode="home" /></group>
        <group position={SAT} rotation={[0.4, 0.7, 0.2]} scale={0.9}><Satellite /></group>
        {upOp > 0 && <Beam a={PH_TOP} b={SAT.clone().add(V(0, -0.9, 0))} len={up} r={0.025} color={`#${upCol.getHexString()}`} op={0.75 * upOp} />}
        {upOp > 0 && Array.from({length: 4}, (_, i) => {
          const u = ((i / 4 + t * 0.55) % 1) * up;
          return <GlowDot key={i} p={PH_TOP.clone().lerp(SAT.clone().add(V(0, -0.9, 0)), u)} s={0.35} color={no > 0.5 ? BRAND.red : BRAND.cyan} op={upOp * up} />;
        })}
        {down > 0 && <Beam a={PH_BOT} b={V(0, -0.05, 0)} len={down} r={0.028} color={BRAND.orange} op={0.85} />}
        {down > 0.98 && Array.from({length: 3}, (_, i) => <GlowDot key={i} p={PH_BOT.clone().lerp(V(0, 0, 0), (i / 3 + t * 0.8) % 1)} s={0.3} op={0.9} />)}
        {ripple > 0 && ripple < 1 && [0, 0.35].map((d) => {
          const k = clamp(ripple - d);
          return k > 0 && (
            <mesh key={d} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.1 + k * 2.2, 0.14 + k * 2.2, 64]} />
              <meshBasicMaterial color={BRAND.orange} transparent opacity={0.7 * (1 - k)} toneMapped={false} depthWrite={false} />
            </mesh>
          );
        })}
        <GlowDot p={[0, 0.05, 0]} s={0.9 * down} op={down} />
        <Post focus={t < 3.2 ? [PH.x, PH.y + (t > 1 ? 2 : 0), PH.z] : [0, 0.5, 0]} bokeh={t < 0.6 ? 4 : 2} bloom={1.0} />
      </Canvas3D>
      {/* ✗ على القمر الصناعي */}
      <div style={{position: 'absolute', left: pSat.x - 70, top: pSat.y - 70, width: 140, height: 140, opacity: no * (1 - P(t, 4.6, 5.0)), transform: `scale(${lerp(0.6, 1, P(t, 2.76, 3.1, 'back.out(2)'))})`}}>
        <svg width={140} height={140}><circle cx={70} cy={70} r={62} fill="#0a0f18aa" stroke={BRAND.red} strokeWidth={6} /><path d="M45 45 L95 95 M95 45 L45 95" stroke={BRAND.red} strokeWidth={12} strokeLinecap="round" /></svg>
      </div>
      <Chip y={1560} op={P(t, 5.55, 5.9) * (1 - P(t, 6.5, 6.76))} color={BRAND.red}><span style={{color: BRAND.red}}>99%</span> بين القارات… تحت البحر</Chip>
    </AbsoluteFill>
  );
};

// =====================================================================
// B: كيبلات على قاع البحر… ضخمة؟ لا: بعرض خرطوم موية (6.76 → 14.32)
// =====================================================================
const camB = track({x: 2.6, y: 6.0, z: 5.4, tx: 0, ty: 0, tz: 0, fov: 40, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.7, y: 0.95, z: 2.7, tx: 0, ty: 0.05, tz: 0, fov: 36, duration: 2.0, ease: 'power2.inOut'}, 6.76)
    // ضخمة؟
    .to(o, {x: 4.6, y: 2.4, z: 8.2, tx: 0, ty: 0.9, tz: 0, fov: 40, duration: 1.2, ease: 'power3.inOut'}, 8.8)
    .to(o, {x: 4.2, y: 2.2, z: 7.6, duration: 0.8, ease: 'sine.inOut'}, 10.0)
    // بالأعماق… حجمه الحقيقي
    .to(o, {x: 0.34, y: 0.1, z: 0.46, tx: 0, ty: 0.012, tz: 0.02, fov: 34, duration: 1.3, ease: 'expo.inOut'}, 10.8)
    .to(o, {x: 0.16, y: 0.075, z: 0.36, tx: 0.01, ty: 0.012, tz: 0.035, duration: 2.2, ease: 'sine.inOut'}, 12.1);
});
export const ISeabed: React.FC = () => {
  const t = useEpTime(6.76);
  const cam = camB(t);
  const big = P(t, 9.35, 10.0, 'back.out(1.3)') * (1 - P(t, 10.8, 11.5, 'expo.inOut'));
  const rc = 0.01 + 0.89 * big;
  const close = t > 11.2;
  const hose = P(t, 12.9, 13.6, 'power3.out');
  const pC = project(cam, [0.03, 0.025, 0.0]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <SeaBackground fog={close ? [0.6, 9] : [3, 26]} />
        <CamRig cam={cam} />
        <Lights sea key1={2.2} />
        <Seabed t={t} />
        <SurfaceFromBelow t={t} y={9} />
        <LightShafts t={t} top={9} len={12} op={0.24} />
        <StraightCable x0={-40} x1={40} r={rc} y={rc} />
        <CablePulses t={t} x0={-12} x1={12} y={rc} n={16} speed={0.05} size={close ? 0.012 : 0.05 + rc * 0.6} op={close ? 0.7 : 1} through={!close} />
        {hose > 0 && <group position={[lerp(1.6, 0, hose), 0.0095, 0.055]}><GardenHose len={1.4} /></group>}
        <MarineSnow t={t} center={close ? [0.1, 0.12, 0.1] : [0, 1.5, 0]} box={close ? [0.8, 0.3, 0.8] : [8, 4, 8]} n={close ? 60 : 160} size={close ? 0.12 : 1} />
        <Post focus={close ? [0.02, 0.01, 0.03] : [0, rc, 0]} bokeh={close ? 3 : 2} bloom={0.9} />
      </Canvas3D>
      <Label x={540} y={900} txt="؟" c={BRAND.orange} op={P(t, 9.95, 10.2) * (1 - P(t, 10.75, 10.95))} size={150} />
      <Chip y={pC.y + 160} op={P(t, 13.55, 13.85) * (1 - P(t, 14.1, 14.32))} color={BRAND.cyan}>عرضه ≈ <span style={{color: BRAND.cyan}}>2 سم</span></Chip>
    </AbsoluteFill>
  );
};

// =====================================================================
// C: جوّا الكيبل — شعيرات زجاج بسماكة الشعرة (14.32 → 17.9)
// =====================================================================
const camC = track({x: -3.6, y: 2.4, z: 6.6, tx: 0, ty: 0, tz: 0, fov: 36, roll: 0}, (tl, o) => {
  tl.to(o, {x: 5.8, y: 1.7, z: 4.8, tx: 1.0, ty: 0, tz: 0, duration: 0.95, ease: 'power3.inOut'}, 14.3)
    .to(o, {x: 4.2, y: 0.8, z: 2.2, tx: 2.2, ty: 0, tz: 0.05, fov: 34, duration: 1.0, ease: 'power2.inOut'}, 15.3)
    .to(o, {x: 3.4, y: 0.3, z: 1.05, tx: 2.5, ty: 0.02, tz: 0.28, fov: 32, duration: 1.2, ease: 'power3.inOut'}, 16.4)
    .to(o, {x: 3.25, y: 0.24, z: 0.95, duration: 0.6, ease: 'sine.inOut'}, 17.6);
});
export const IInside: React.FC = () => {
  const t = useEpTime(14.32);
  const cam = camC(t);
  const glowK = P(t, 15.2, 15.6);
  const splay = P(t, 15.2, 16.0, 'power2.out');
  const hair = P(t, 16.8, 17.35, 'power3.out');
  const f0 = fiberEnd(0);
  const pF = project(cam, [f0.x - 0.15, f0.y, f0.z]);
  const pH = project(cam, [f0.x - 0.15, 0, 0.42]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 30]} />
        <CamRig cam={cam} />
        <Lights key1={2.8} rim={1.4} />
        <CableSection fiberGlow={glowK} splay={splay} />
        {hair > 0 && <group position={[2.9, 0, lerp(1.9, 0.42, hair)]}><Hair len={2.2} r={0.026} /></group>}
        <Post focus={t < 15.3 ? [0.8, 0, 0] : [f0.x, 0, 0.25]} bokeh={t < 16.3 ? 2 : 3.5} bloom={1.1} />
      </Canvas3D>
      <Label x={pF.x} y={pF.y - 150} txt="زجاج" c={BRAND.cyan} op={P(t, 17.3, 17.55)} size={52} />
      <Label x={pH.x} y={pH.y + 140} txt="شعرة" c={BRAND.orange} op={P(t, 17.3, 17.55)} size={52} />
    </AbsoluteFill>
  );
};

// =====================================================================
// D: البيانات = ضوء… 200 ألف كم بالثانية (17.9 → 23.6)
// =====================================================================
const FL = 16, FR = 0.5;
const camD = track({x: -0.8, y: 0.4, z: 6.4, tx: 0, ty: 0.2, tz: 0, fov: 38, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.6, y: 0.2, z: 5.6, tx: 0, duration: 2.6, ease: 'sine.inOut'}, 17.9)
    .to(o, {x: 7.5, y: 1.3, z: 3.4, tx: -2.5, ty: 0, tz: 0, fov: 42, duration: 1.4, ease: 'power3.inOut'}, 20.6)
    .to(o, {x: 8.2, y: 1.6, z: 3.8, roll: 0.05, duration: 1.6, ease: 'sine.inOut'}, 22.0);
});
const pulseU = (t: number, k: number) => {
  const s = 0.06 * (t - 17.9) + 0.16 * Math.max(0, t - 20.8) ** 2;
  return ((s + k / 5) % 1 + 1) % 1;
};
export const ILight: React.FC = () => {
  const t = useEpTime(17.9);
  const cam = camD(t);
  const bright = 0.75 + 0.35 * P(t, 20.0, 20.4);
  const fast = P(t, 20.8, 22.2);
  const num = P(t, 21.55, 22.5, 'power2.out') * 200000;
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[10, 40]} />
        <CamRig cam={cam} />
        <Lights key1={2.2} rim={1.4} />
        <group rotation={[0, 0, 1.1]}>
          <GlassFiber len={FL} r={FR} />
          {[0, 1, 2, 3, 4].map((k) => (
            <FiberPulse key={k} u={pulseU(t, k)} len={FL} r={FR} bounces={9} trail={22 + Math.round(fast * 18)} gap={0.004 + fast * 0.006} op={bright} />
          ))}
        </group>
        <Post focus={[0, 0, 0]} bokeh={1.6} bloom={1.2} />
      </Canvas3D>
      <Chip y={1520} op={P(t, 21.5, 21.8)} color={BRAND.red}><span dir="ltr" style={{color: BRAND.red, minWidth: 210, textAlign: 'center'}}>{fmt(num)}</span> كم/ثانية</Chip>
    </AbsoluteFill>
  );
};

// =====================================================================
// E: لو فيه كيبل حول الأرض… الضوء يلفّه 5 مرات بثانية (23.6 → 29.0)
// =====================================================================
const camE = track({x: 0.6, y: 0.4, z: 4.2, tx: 0, ty: 0, tz: 0, fov: 36, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.2, y: 2.4, z: 6.0, duration: 1.6, ease: 'power3.out'}, 23.6)
    .to(o, {x: -0.6, y: 2.7, z: 6.1, duration: 3.8, ease: 'sine.inOut'}, 25.2);
});
const RING_R = 1.13, RING_T: [number, number, number] = [0.95, 0, 0.3];
export const IEarthRing: React.FC = () => {
  const t = useEpTime(23.6);
  const cam = camE(t);
  const grow = P(t, 24.1, 24.9, 'power2.inOut');
  const laps = 5 * clamp((t - 25.45) / 3.0);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(RING_R, 0.007, 8, 256, Math.max(0.001, Math.PI * 2 * grow)), [grow]);
  const ang = (a: number) => V(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0);
  const lapN = Math.min(5, Math.floor(laps + 1e-6));
  const pulseOn = t > 25.4;
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground />
        <CamRig cam={cam} offsetY={300} />
        <Lights key1={3.0} rim={1.4} />
        <Stars />
        <group rotation={[0.35, -0.6 + t * 0.08, 0]}><Earth routes={0.35} /></group>
        <group rotation={RING_T}>
          <mesh geometry={ringGeo}><meshBasicMaterial color={BRAND.orange} toneMapped={false} transparent opacity={0.85} /></mesh>
          {pulseOn && Array.from({length: 26}, (_, i) => (
            <GlowDot key={i} p={ang(laps * Math.PI * 2 - i * 0.045)} s={0.16 * (1 - i / 26) + 0.03} op={(1 - i / 26) * (laps < 5 ? 1 : 0.6)} through={false} />
          ))}
        </group>
        <Post focus={[0, 0, 1]} bokeh={0.6} bloom={1.2} />
      </Canvas3D>
      <Chip y={1680} op={P(t, 25.5, 25.8)} color={BRAND.orange}>
        <span style={{color: BRAND.orange, fontSize: 60}}>{lapN}×</span>
        <span style={{opacity: 0.85}}>حول الأرض</span>
        <span dir="ltr" style={{fontSize: 36, color: BRAND.cyan, minWidth: 120}}>{(laps / 5).toFixed(2)} s</span>
      </Chip>
      <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 1790, textAlign: 'center', fontSize: 30, fontWeight: 700, color: '#ffffff99', opacity: P(t, 25.5, 25.8)}}>(بالتصوير البطيء)</div>
    </AbsoluteFill>
  );
};

// =====================================================================
// F: وإذا انقطع؟ 200 مرة بالسنة… القروش؟ لا… المراسي وشباك الصيد (29.0 → 38.76)
// =====================================================================
const sharkX = (t: number) => lerp(-5.5, 5.0, P(t, 32.7, 36.3, 'none'));
const ANC_X = 1.4;
const anchorPos = (t: number) => {
  const drop = P(t, 35.95, 36.75, 'power2.in');
  const drag = P(t, 36.85, 38.4, 'power1.inOut');
  return V(ANC_X, lerp(7.5, 0.06, drop), lerp(-2.4, 0.6, drag));
};
const camF = track({x: -3.4, y: 1.25, z: 3.6, tx: -0.4, ty: 0.15, tz: 0, fov: 38, roll: 0}, (tl, o) => {
  tl.to(o, {x: -1.4, y: 0.9, z: 3.0, tx: 0.2, duration: 3.6, ease: 'sine.inOut'}, 29.0)
    // القرش
    .to(o, {x: -2.2, y: 1.5, z: 7.4, tx: -1.6, ty: 0.75, tz: 0.4, fov: 42, duration: 1.2, ease: 'power2.inOut'}, 32.6)
    .to(o, {x: 0.6, y: 1.4, z: 7.2, tx: 1.2, duration: 2.3, ease: 'sine.inOut'}, 33.8)
    // المرساة
    .to(o, {x: 3.4, y: 1.3, z: 4.2, tx: ANC_X, ty: 0.55, tz: -0.4, fov: 40, duration: 1.0, ease: 'power3.inOut'}, 35.9)
    .to(o, {x: 3.4, y: 1.1, z: 4.4, tx: ANC_X, ty: 0.35, tz: 0.1, duration: 1.8, ease: 'sine.inOut'}, 36.9);
});
export const IBreak: React.FC = () => {
  const t = useEpTime(29.0);
  const a = anchorPos(t);
  const push = Math.max(0, a.z + 0.3);
  const hit = 37.0;
  const cam = shaken(camF(t), t, [[hit, 0.9]]);
  const bend = useMemo(() => (push > 0.001 ? (x: number) => push * Math.exp(-(((x - ANC_X) / 1.1) ** 2)) : undefined), [push]);
  const sx = sharkX(t);
  const broken = P(t, 37.6, 37.9);
  const count = Math.round(P(t, 31.0, 32.5, 'power2.out') * 200);
  const pA = project(cam, [a.x, a.y + 0.9, a.z]);
  const pS = project(cam, [sx, 1.3, 0.7]);
  const chain0 = a.clone().add(V(0, 1.78, 0));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <SeaBackground fog={[3, 24]} />
        <CamRig cam={cam} />
        <Lights sea key1={2.2} />
        <Seabed seed={7} t={t} />
        <SurfaceFromBelow t={t} y={9} />
        <LightShafts t={t} top={9} len={12} seed={6} op={0.22} />
        <StraightCable x0={-40} x1={40} r={0.012} y={0.012} bend={bend} />
        <CablePulses t={t} x0={-12} x1={broken > 0.5 ? ANC_X : 12} y={0.012} n={18} speed={0.05} size={0.05} bend={bend} op={1 - 0.6 * broken} through={false} />
        {broken > 0 && <GlowDot p={[ANC_X, 0.03, (bend ? bend(ANC_X) : 0)]} s={0.35} color={BRAND.red} op={broken * 0.9} />}
        {t > 32.6 && t < 36.4 && (
          <group position={[sx, 0.9, 0.7]} rotation={[0, 0.05, 0]}><Shark t={t} /></group>
        )}
        {t > 35.9 && (
          <>
            <group position={a} rotation={[-0.55 * P(t, 36.75, 37.0), 0.2, 0]}><Anchor /></group>
            <Chain a={chain0} b={V(ANC_X + 0.6, 10, a.z - 4.5)} sag={0.3} />
            <Puffs t={t} t0={36.75} n={10} seed={3} origin={[a.x, 0.1, a.z]} vel={[0, 0.25, 0.4]} spread={0.5} size={[0.15, 0.35]} grow={0.5} color="#7d8478" op={0.32} rate={20} life={2.0} />
            <Puffs t={t} t0={hit} n={16} seed={5} origin={[ANC_X, 0.08, 0.1]} vel={[0, 0.3, 0.6]} spread={0.7} size={[0.15, 0.4]} grow={0.5} color="#7d8478" op={0.32} rate={16} life={2.0} />
          </>
        )}
        <MarineSnow t={t} center={[0, 1.4, 1]} box={[9, 3, 6]} n={120} />
        <Post focus={t < 32.6 ? [-0.4, 0.1, 0] : t < 35.9 ? [sx * 0.6, 0.9, 0.7] : [ANC_X, 0.4, a.z * 0.5]} bokeh={2} bloom={0.9} />
      </Canvas3D>
      <Label x={540} y={1180} txt="؟" c={BRAND.red} op={P(t, 29.6, 29.9) * (1 - P(t, 30.5, 30.8))} size={150} />
      <Chip y={1560} op={P(t, 30.9, 31.2) * (1 - P(t, 32.6, 32.9))} color={BRAND.orange}><span dir="ltr" style={{color: BRAND.orange, minWidth: 90, textAlign: 'center'}}>{count}</span> عطل بالسنة تقريباً</Chip>
      {/* القرش: مش هو السبب */}
      <div style={{position: 'absolute', left: clamp(pS.x, 160, 920) - 60, top: Math.max(820, pS.y - 220), width: 120, height: 120, opacity: P(t, 34.72, 35.0) * (1 - P(t, 35.7, 36.0)), transform: `scale(${lerp(0.6, 1, P(t, 34.72, 35.05, 'back.out(2)'))})`}}>
        <svg width={120} height={120}><circle cx={60} cy={60} r={52} fill="#0a0f18aa" stroke={BRAND.cyan} strokeWidth={6} /><path d="M38 38 L82 82 M82 38 L38 82" stroke={BRAND.cyan} strokeWidth={10} strokeLinecap="round" /></svg>
      </div>
      <Label x={pA.x - 40} y={pA.y - 170} txt="مراسي السفن" c={BRAND.red} op={P(t, 36.95, 37.2) * (1 - P(t, 38.5, 38.76))} size={50} />
      <Chip y={1600} op={P(t, 37.75, 38.0) * (1 - P(t, 38.55, 38.76))} color={BRAND.red}>+ شباك الصيد</Chip>
    </AbsoluteFill>
  );
};

// =====================================================================
// G: الطبيعة نفسها — بركان تونغا 2022 قطّع الكيبل (38.76 → 45.48)
// =====================================================================
const VZ = -17, VH = 7.5;
const camG = track({x: -7, y: 7.5, z: 9.5, tx: 0, ty: 4.4, tz: -12, fov: 42, roll: 0}, (tl, o) => {
  tl.to(o, {x: -4.5, y: 9.0, z: 8.0, ty: 5.0, duration: 3.2, ease: 'sine.inOut'}, 38.76)
    .to(o, {x: -3.5, y: 10.5, z: 8.2, tx: 0, ty: 8.0, tz: -15, fov: 46, duration: 0.9, ease: 'power2.inOut'}, 41.8)
    // التيار الطيني بيوصل للكيبل
    .to(o, {x: -3.2, y: 2.0, z: 5.4, tx: 0, ty: 0.3, tz: 0.4, fov: 40, duration: 0.75, ease: 'power3.inOut'}, 42.55)
    .to(o, {x: -2.6, y: 1.7, z: 5.0, duration: 1.4, ease: 'sine.inOut'}, 44.05);
});
const PIECES = [-4, -2, 0, 2];
export const IVolcano: React.FC = () => {
  const t = useEpTime(38.76);
  const cut = 43.26;
  const cam = shaken(camG(t), t, [[42.2, 0.5], [cut, 0.9]]);
  const glowK = P(t, 41.8, 42.3);
  const brk = P(t, cut - 0.05, cut + 1.4, 'power2.out');
  const pV = project(cam, [0, VH + 0.5, VZ]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <SeaBackground fog={[5, 55]} />
        <CamRig cam={cam} />
        <Lights sea key1={2.0} />
        <Seabed seed={11} rocks={18} t={t} />
        <SurfaceFromBelow t={t} y={14} />
        <LightShafts t={t} top={14} len={18} seed={8} area={[24, 16]} op={0.12} />
        <group position={[0, 0, VZ]}><Volcano glowK={glowK} h={VH} r={11} /></group>
        <Puffs t={t} t0={41.95} n={90} seed={2} origin={[0, VH - 0.2, VZ]} vel={[0.4, 8, 0.8]} spread={1.2} size={[1.4, 2.8]} grow={1.0} life={3.2} color="#76706a" op={0.9} rate={30} fadeIn={0.04} />
        <Puffs t={t} t0={42.25} n={70} seed={7} origin={[0, 0.7, VZ + 6]} vel={[0, 0.3, 12.5]} spread={7} size={[1.4, 3.2]} grow={0.5} life={3.6} color="#7a7468" op={0.75} rate={20} />
        {/* الكيبل: يمين ويسار ثابتين، والنص بيتقطّع قطع والتيار بيجرّها */}
        <StraightCable x0={-40} x1={-4} r={0.05} y={0.05} />
        <StraightCable x0={4} x1={40} r={0.05} y={0.05} />
        {PIECES.map((x0, k) => (
          <group key={k} position={[x0 + 1, 0.03 + brk * 0.25 * (k % 2), brk * (0.9 + 0.6 * (k % 2) + 0.3 * k)]} rotation={[0, brk * (k - 1.5) * 0.35, brk * 0.2 * (k % 2 ? 1 : -1)]}>
            <StraightCable x0={-0.97} x1={0.97} r={0.05} />
          </group>
        ))}
        <CablePulses t={t} x0={-14} x1={14} y={0.05} n={18} speed={0.04} size={0.12} op={1 - brk} through={false} />
        {brk > 0 && [-4, 4].map((x) => <GlowDot key={x} p={[x, 0.08, 0]} s={0.6} color={BRAND.red} op={brk * 0.9} />)}
        <Post focus={t < 42.9 ? [0, 5, VZ * 0.7] : [0, 0.2, 0.8]} bokeh={1.6} bloom={1.0} aberration={0} />
      </Canvas3D>
      <Chip y={1560} op={P(t, 41.2, 41.5) * (1 - P(t, 42.9, 43.2))} color={BRAND.orange}>
        <span style={{color: BRAND.orange}}>2022</span> بركان تحت البحر
      </Chip>
      <Label x={pV.x} y={pV.y - 40} txt="" c={BRAND.orange} op={0} />
      <Chip y={1600} op={P(t, 44.7, 44.95)} color={BRAND.cyan}>📍 <span style={{color: BRAND.cyan}}>تونغا</span></Chip>
    </AbsoluteFill>
  );
};

// =====================================================================
// H: دولة كاملة انقطعت عن العالم ~5 أسابيع (45.48 → 49.0)
// =====================================================================
const camH = track({x: 15, y: 9, z: 15, tx: 0, ty: 0.3, tz: 0, fov: 38, roll: 0}, (tl, o) => {
  tl.to(o, {x: 10.5, y: 6.2, z: 13.5, ty: 0.6, duration: 2.0, ease: 'power2.out'}, 45.48)
    .to(o, {x: 7.5, y: 5.0, z: 12.5, tx: 0.5, duration: 1.6, ease: 'sine.inOut'}, 47.4);
});
export const IIsland: React.FC = () => {
  const t = useEpTime(45.48);
  const cam = camH(t);
  const off = P(t, 46.68, 47.1);
  const days = Math.round(P(t, 47.2, 48.3, 'power1.out') * 38);
  const linkA = V(5.8, 0.06, -1.5), linkB = V(70, 0.06, -60);
  const mid = linkA.clone().lerp(linkB, 0.12);
  const pI = project(cam, [0, 1.6, 0]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[30, 140]} />
        <CamRig cam={cam} />
        <Lights key1={1.8} rim={1.2} />
        <Stars n={300} op={0.5} />
        <SeaTop t={t} />
        <Island lights={1} />
        {/* الرابط مع العالم (الكيبل) — بيقطع وبيصير أحمر */}
        <Beam a={linkA} b={mid.clone().lerp(linkA, 0.25 * off)} r={0.16} color={off > 0.4 ? BRAND.red : BRAND.cyan} op={0.85} />
        <Beam a={mid.clone().lerp(linkB, 0.12 * off)} b={linkB} r={0.16} color={off > 0.4 ? BRAND.red : BRAND.cyan} op={0.85 * (1 - 0.5 * off)} />
        {off < 0.5 && Array.from({length: 6}, (_, i) => <GlowDot key={i} p={linkB.clone().lerp(linkA, (i / 6 + t * 0.25) % 1)} s={0.8} color={BRAND.cyan} op={1 - off * 2} />)}
        <GlowDot p={mid} s={1.6 * off} color={BRAND.red} op={off} />
        <Post focus={[0, 0.5, 0]} bokeh={1.2} bloom={1.0} />
      </Canvas3D>
      <div style={{position: 'absolute', left: pI.x - 70, top: pI.y - 230, width: 140, height: 140, opacity: off, transform: `scale(${lerp(0.6, 1, P(t, 46.68, 47.0, 'back.out(2)'))})`}}>
        <svg width={140} height={140} viewBox="0 0 140 140">
          <circle cx={70} cy={70} r={62} fill="#0a0f18cc" stroke={BRAND.red} strokeWidth={6} />
          <circle cx={70} cy={70} r={34} fill="none" stroke="#fff" strokeWidth={5} />
          <ellipse cx={70} cy={70} rx={15} ry={34} fill="none" stroke="#fff" strokeWidth={5} />
          <line x1={36} y1={70} x2={104} y2={70} stroke="#fff" strokeWidth={5} />
          <path d="M30 110 L110 30" stroke={BRAND.red} strokeWidth={10} strokeLinecap="round" />
        </svg>
      </div>
      <Chip y={1600} op={P(t, 47.2, 47.5)} color={BRAND.red}>
        <span dir="ltr" style={{color: BRAND.red, minWidth: 70, textAlign: 'center'}}>{days}</span> يوم ≈ <span style={{color: BRAND.red}}>5 أسابيع</span>
      </Chip>
    </AbsoluteFill>
  );
};

// =====================================================================
// I: لما تفتح فيديو من آخر الدنيا… يقطع نص الأرض تحت البحر… بأقل من ثانية (49.0 → 57)
// =====================================================================
const ROUTE: [number, number][] = [hub('ca'), hub('tk'), hub('hk'), hub('sg'), hub('sl'), hub('dji'), hub('jed')];
const routePts = (() => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const seg = arcPts(ROUTE[i], ROUTE[i + 1], 1.008, 60, 0.01);
    pts.push(...(i ? seg.slice(1) : seg));
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return {pts, cum, L: cum[cum.length - 1]};
})();
const routeAt = (u: number) => {
  const d = u * routePts.L; const {pts, cum} = routePts;
  let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
  const k = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  return {p: pts[i - 1].clone().lerp(pts[i], clamp(k)), i};
};
const toLatLon = (v: THREE.Vector3) => {
  const n = v.clone().normalize();
  const lat = (Math.asin(n.y) * 180) / Math.PI;
  const phi = Math.atan2(n.z, -n.x); // معكوس llv
  let lon = ((phi < 0 ? phi + Math.PI * 2 : phi) / (Math.PI * 2)) * 360 - 180;
  return {lat, lon};
};
const JED = hub('jed'), CA = hub('ca');
export const IGlobe: React.FC = () => {
  const t = useEpTime(49.0);
  const u = P(t, 51.98, 54.1, 'power1.inOut');
  const rp = routeAt(u);
  // زاوية النظر: على السعودية، بعدين لكاليفورنيا، بعدين بتلحق النبضة
  let lat: number, lon: number;
  if (t < 51.98) {
    const k = P(t, 50.55, 51.9, 'power2.inOut');
    lat = lerp(JED[0], CA[0], k) - 8;
    lon = lerp(JED[1], CA[1] + 360, k);
  } else {
    const ll = toLatLon(rp.p);
    let L = ll.lon; if (L < JED[1] - 10) L += 360;
    lat = ll.lat - 8; lon = L;
  }
  const ry = Math.PI / 2 - ((lon + 180) / 360) * Math.PI * 2, rx = (lat * Math.PI) / 180;
  const eul = new THREE.Euler(rx, ry, 0, 'XYZ');
  const cam: Cam = {x: 0, y: 0, z: lerp(5.2, 4.6, P(t, 49, 57, 'sine.inOut')), tx: 0, ty: 0, tz: 0, fov: 36, roll: 0};
  const w = (v: THREE.Vector3) => v.clone().applyEuler(eul);
  const pJ = project(cam, w(llv(JED[0], JED[1], 1.01)), 300), pC = project(cam, w(llv(CA[0], CA[1], 1.01)), 300);
  const visJ = w(llv(JED[0], JED[1])).z > 0.2 ? 1 : 0, visC = w(llv(CA[0], CA[1])).z > 0.2 ? 1 : 0;
  const trailGeo = useMemo(() => {
    const n = Math.max(2, rp.i + 1);
    const pts = routePts.pts.slice(0, n - 1).concat([rp.p]);
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.length > 1 ? pts : [rp.p, rp.p.clone().addScalar(0.001)]), Math.max(8, n * 2), 0.006, 6, false);
  }, [rp.i, rp.p]);
  const arrived = P(t, 54.05, 54.4);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground />
        <CamRig cam={cam} offsetY={300} />
        <Lights key1={3.0} rim={1.4} />
        <Stars />
        <group rotation={[rx, 0, 0]}>
          <group rotation={[0, ry, 0]}>
            <Earth routes={0.55} />
            <GlowDot p={llv(JED[0], JED[1], 1.015)} s={0.18 + 0.2 * arrived} color={BRAND.orange} op={P(t, 50.2, 50.5)} />
            <GlowDot p={llv(CA[0], CA[1], 1.015)} s={0.18} color={BRAND.cyan} op={P(t, 51.2, 51.5)} />
            {t > 51.98 && <mesh geometry={trailGeo}><meshBasicMaterial color={BRAND.orange} toneMapped={false} /></mesh>}
            {t > 51.98 && u < 1 && <GlowDot p={rp.p} s={0.22} color={BRAND.orange} />}
          </group>
        </group>
        <Post focus={[0, 0, 1]} bokeh={0.5} bloom={1.2} />
      </Canvas3D>
      <Label x={pJ.x} y={pJ.y - 90} txt="أنت" c={BRAND.orange} op={P(t, 50.2, 50.5) * visJ} size={46} />
      <Label x={pC.x} y={pC.y - 90} txt="آخر الدنيا" c={BRAND.cyan} op={P(t, 51.2, 51.5) * visC * (1 - P(t, 52.6, 52.9))} size={46} />
      <Chip y={1640} op={P(t, 54.78, 55.05)} color={BRAND.cyan}>
        ⏱ <span style={{color: BRAND.cyan}}>أقل من ثانية</span>
      </Chip>
    </AbsoluteFill>
  );
};

export const INTERNET_SCENES = [IHook, ISeabed, IInside, ILight, IEarthRing, IBreak, IVolcano, IIsland, IGlobe];
