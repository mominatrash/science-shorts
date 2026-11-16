import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, Cam, CamRig, Post, StudioEnv, project, useLabel} from '../../three/common';
import {H, P, W, clamp, lerp, rng} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {Person, Dog, DOG_LOOKS, PersonLook, headCenter, SEAT} from './characters';
import {Pose, dogYawn, idlePose, mixPose, personYawn, spring} from './perf';
import {Bar, Brain, CinemaSeat, Hose, LivingRoom, Mask, OxygenTank, RingFloor, Stage, Steam, TmsCoil, ToonLights, ScreenBox, camSpline, drift, rbox} from './world';
import {Toon} from './toon';

const hosePoint = (pts: [number, number, number][], u: number) => new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))).getPoint(u);

/** حدود المشاهد (ثواني) على توقيت whisper الحقيقي */
export const TB = [0, 5.78, 12.86, 17.98, 25.32, 33.2, 36.7, 44.14, 51.92, 56.0];
export const T_END = 56.0;
const OFF = 220;
const C = {orange: '#ff8a3d', cyan: '#5ad1ff', red: '#ff4d5e'};

/* ───────────── الشخصيات الثابتة ───────────── */
const LOOK_A: PersonLook = {shirt: '#7b5cd6', hair: '#2b1d14', style: 'short'};
const LOOK_B: PersonLook = {shirt: '#2f9aa8', hair: '#5a3824', style: 'curly'};
/** الشخصية الرئيسية (أبو النظارات) */
const MAIN: PersonLook = {shirt: '#5f7d3c', hair: '#2a2420', style: 'short', glasses: true};
const MOM: PersonLook = {shirt: '#e06c8a', hair: '#6b3424', style: 'long'};
const DAD: PersonLook = {shirt: '#8a5a3c', hair: '#8c8c8c', style: 'short'};
const FRIEND1: PersonLook = {shirt: '#e8b04a', hair: '#1f1a17', style: 'bun'};
const FRIEND2: PersonLook = {shirt: '#d9573f', hair: '#3a2a1e', style: 'curly'};
const STRANGER: PersonLook = {shirt: '#6d7480', hair: '#1c1c1c', style: 'hat', hat: '#2f3a4a'};
const CROWD_SHIRTS = ['#2f9aa8', '#7b5cd6', '#e06c8a', '#5f7d3c', '#e8b04a', '#d9573f', '#3f6fc4', '#c97b3a'];
const CROWD_HAIR = ['#2b1d14', '#5a3824', '#1c1c1c', '#6b3424', '#8a5a2b'];
const STYLES = ['curly', 'short', 'long', 'bun', 'short', 'curly'] as const;

/* ───────────── غلاف المشهد ───────────── */

const Scene3D: React.FC<{cam: Cam; children: React.ReactNode; focus: [number, number, number]; bokeh?: number; fog?: [number, number]; overlay?: React.ReactNode}> = ({cam, children, focus, bokeh = 1.6, fog = [8, 26], overlay}) => (
  <AbsoluteFill style={{background: '#0a0f18'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={fog} />
      <CamRig cam={cam} offsetY={OFF} />
      <StudioEnv />
      {children}
      <Post focus={focus} bokeh={bokeh} focusRange={3.2} bloom={0.55} bloomThreshold={0.9} vignette={0.5} />
    </ThreeCanvas>
    {overlay}
  </AbsoluteFill>
);

/** ليبل HTML فوق نقطة 3D */
const Tag: React.FC<{cam: Cam; at: [number, number, number]; op: number; color: string; children: React.ReactNode; size?: number}> = ({cam, at, op, color, children, size = 64}) => {
  if (op <= 0.01) return null;
  const s = project(cam, at, OFF);
  return (
    <div dir="ltr" style={{position: 'absolute', left: clamp(s.x, 170, W - 260), top: Math.min(s.y, 1500), transform: `translate(-50%,-100%) scale(${0.85 + 0.15 * op})`, opacity: op,
      fontFamily: 'Cairo', fontWeight: 900, fontSize: size, color, textShadow: '0 4px 18px #000c, 0 0 3px #000', whiteSpace: 'nowrap', textAlign: 'center'}}>
      {children}
    </div>
  );
};

/* ═════════════ ١. الهوك: الصالون (0–5.78) ═════════════ */

const ROOM_START: Cam = {x: 0.3, y: 1.5, z: 6.2, tx: 0.25, ty: 0.88, tz: 0.2, fov: 36};
const DOG_ROOM: [number, number, number] = [0.98, 0, 0.85];

/** وضع الصالون العادي (نفسه بأول الهوك وآخر النهاية — للّوب) */
const roomPoses = (tt: number) => ({
  a: idlePose(tt, 0.3), b: idlePose(tt, 1.7), dog: idlePose(tt, 2.4),
});

const camHook = camSpline([
  {t: 0, p: [ROOM_START.x, ROOM_START.y, ROOM_START.z], q: [ROOM_START.tx, ROOM_START.ty, ROOM_START.tz], fov: 36},
  {t: 1.4, p: [-0.25, 1.42, 4.7], q: [-0.25, 1.08, 0], fov: 36},
  {t: 2.9, p: [0.42, 1.44, 4.3], q: [0.42, 1.12, 0], fov: 36},
  {t: 4.3, p: [0.45, 1.5, 3.4], q: [0.45, 1.34, 0], fov: 36},
  {t: 6.2, p: [0.45, 1.52, 2.85], q: [0.45, 1.42, 0], fov: 36},
]);

export const Hook: React.FC = () => {
  const t = useEpTime(0);
  const a = personYawn(t, 0.55, 0.3, 1, 0.75);
  const mY = personYawn(t, 1.55, 1.7, 1, 0.75);
  // بيلف عـA وهو عم يتثاوب، وبعدين بيرجع
  const mTurn = spring((s) => -0.5 * P(s, 0.7, 1.1, 'sine.inOut') * (1 - P(s, 1.5, 1.9, 'sine.inOut')), t, 110, 13);
  // «وهل هذا الفيديو بيخليك تتثاوب؟»: بيطّلع فيك بابتسامة خبيثة وحاجب مرفوع
  const sly = spring((s) => P(s, 3.55, 4.05, 'sine.inOut'), t, 120, 14);
  const m: Pose = {...mY, turn: mTurn - 0.06 * sly, lx: mTurn * 1.4 - 0.15 * sly, ly: -0.1 * sly,
    smile: 0.75 * sly * (1 - mY.mouth), brows: Math.max(mY.brows, 0.55 * sly), sway: mY.sway + 0.05 * sly};
  const dog = idlePose(t, 2.4);
  const cam = drift(camHook(t), t, 0.6);
  return (
    <Scene3D cam={cam} focus={t < 3.2 ? [0, 1.2, 0] : [0.45, 1.5, 0]} fog={[9, 30]}>
      <ToonLights warm box={3.5} key1={2.1} />
      <LivingRoom t={t} />
      <group position={[-0.45, 0, 0]} rotation={[0, 0.08, 0]}><Person p={a} look={LOOK_A} sit={1} /></group>
      <group position={[0.45, 0, 0]} rotation={[0, -0.08, 0]}><Person p={m} look={MAIN} sit={1} /></group>
      <group position={DOG_ROOM} rotation={[0, -0.3, 0]}><Dog p={dog} t={t} wag={0.5} /></group>
    </Scene3D>
  );
};

/* ═════════════ ٢. الأكسجين (5.78–12.86) ═════════════ */

const camOxy = camSpline([
  {t: 5.4, p: [0, 1.45, 6.4], q: [0, 1.12, 0], fov: 36},
  {t: 7.4, p: [0.1, 1.35, 6.0], q: [0.05, 1.15, 0], fov: 36},
  {t: 9.2, p: [0.7, 1.45, 5.6], q: [0.45, 1.05, 0], fov: 36},
  {t: 11.2, p: [0.45, 1.62, 4.0], q: [0.3, 1.32, 0], fov: 36},
  {t: 13.3, p: [0.3, 1.65, 3.6], q: [0.2, 1.36, 0], fov: 36},
]);

export const Oxygen: React.FC = () => {
  const t = useEpTime(TB[1]);
  const label = useLabel('O₂', {size: 92, color: '#0a1424', w: 300, h: 120});
  const bubbleLabel = useLabel('O₂', {size: 120, color: '#ffffff', w: 256, h: 160});
  // بيطّلع لفوق عالفقاعات، وبعدين التجربة
  const up = P(t, 6.0, 6.6, 'sine.inOut') * (1 - P(t, 7.9, 8.5, 'sine.inOut'));
  const y = personYawn(t, 10.9, 1.7, 1, 0.8);
  const p: Pose = {...y, head: y.head - 0.22 * up, ly: -1 * up, wow: 0.7 * up * (1 - y.mouth)};
  const tankIn = spring((s) => P(s, 7.95, 8.6, 'power3.out'), t, 120, 15);
  const maskOn = spring((s) => P(s, 9.0, 9.45, 'power2.out'), t, 140, 14);
  const needle = P(t, 9.4, 10.5, 'power2.out') * 0.82 + 0.06;
  const flow = P(t, 9.4, 9.8);
  // مكان الكمامة بالعالم (بيلحق ميلان الراس)
  const h = p.head + p.nod * 0.3;
  const pivotY = 0.72 + 0.8;
  // قدّام الكمامة: محلي (0, 0.145, 0.43) حوالين مفصل الرقبة
  const ly0 = 0.145, lz0 = 0.43;
  const mouth: [number, number, number] = [0, pivotY + ly0 * Math.cos(h) - lz0 * Math.sin(h), ly0 * Math.sin(h) + lz0 * Math.cos(h)];
  const tankX = lerp(2.4, 0.95, tankIn);
  const valve: [number, number, number] = [tankX, 1.33, 0.02];
  const cam = drift(camOxy(t), t, 0.5);
  // فقاعات O₂ طالعة حواليه (دورية وناعمة)
  const bubbles = useMemo(() => {
    const r = rng(11);
    return Array.from({length: 14}, () => ({x: (r() - 0.5) * 2.2, z: (r() - 0.5) * 1.2 - 0.2, ph: r(), s: 0.07 + r() * 0.08}));
  }, []);
  const bOp = P(t, 5.9, 6.5) * (1 - P(t, 8.0, 8.8));
  return (
    <Scene3D cam={cam} focus={[0.2, 1.5, 0]}>
      <ToonLights box={3} />
      <Stage />
      <Person p={p} look={MAIN}>
        <Mask on={maskOn} />
      </Person>
      <group position={[tankX, 0, -0.05]}><OxygenTank needle={needle} label={label} /></group>
      {maskOn > 0.05 && <Hose pts={[mouth, [mouth[0] + 0.05, mouth[1] - 0.3, mouth[2] + 0.12], [0.5, 0.95, 0.35], [tankX - 0.1, 1.15, 0.2], valve]} />}
      {/* نقاط أكسجين ماشية بالخرطوم */}
      {flow > 0 && maskOn > 0.5 && [0, 1, 2, 3, 4].map((i) => {
        const u = ((t * 0.8 + i / 5) % 1);
        const m = hosePoint([mouth, [mouth[0] + 0.05, mouth[1] - 0.3, mouth[2] + 0.12], [0.5, 0.95, 0.35], [tankX - 0.1, 1.15, 0.2], valve], 1 - u);
        return (
          <mesh key={i} position={m}>
            <sphereGeometry args={[0.025, 10, 8]} />
            <meshBasicMaterial color="#c9f3ff" transparent opacity={flow * 0.9} toneMapped={false} />
          </mesh>
        );
      })}
      {bOp > 0.01 && bubbles.map((b, i) => {
        const u = (t * 0.22 + b.ph) % 1;
        return (
          <group key={i} position={[b.x, 0.9 + u * 2.4, b.z]} scale={b.s * (0.6 + 0.4 * Math.sin(u * Math.PI)) * 6}>
            <mesh>
              <sphereGeometry args={[0.16, 20, 14]} />
              <meshPhysicalMaterial color="#9fe3ff" transparent opacity={0.3 * bOp} roughness={0.05} depthWrite={false} emissive="#5ad1ff" emissiveIntensity={0.3} />
            </mesh>
            <sprite scale={[0.2, 0.125, 1]}>
              <spriteMaterial map={bubbleLabel} transparent opacity={bOp * Math.sin(u * Math.PI)} depthWrite={false} />
            </sprite>
          </group>
        );
      })}
    </Scene3D>
  );
};

/* ═════════════ ٣. تجربة الفيديو (12.86–17.98) ═════════════ */

const SEATS: {x: number; z: number; y: number; look: PersonLook; yawn: number; seed: number}[] = [
  {x: -0.68, z: 0, y: 0, look: FRIEND2, yawn: 16.05, seed: 0.2},
  {x: 0, z: 0, y: 0, look: {shirt: '#3f6fc4', hair: '#1f1a17', style: 'short', glasses: true}, yawn: -1, seed: 1.1},
  {x: 0.68, z: 0, y: 0, look: MOM, yawn: 16.35, seed: 2.3},
  {x: -0.68, z: -0.9, y: 0.32, look: FRIEND1, yawn: 16.7, seed: 3.1},
  {x: 0, z: -0.9, y: 0.32, look: DAD, yawn: 16.95, seed: 0.7},
  {x: 0.68, z: -0.9, y: 0.32, look: {shirt: '#c97b3a', hair: '#8a5a2b', style: 'curly'}, yawn: -1, seed: 4.2},
];

const camVideo = camSpline([
  {t: 12.4, p: [0.4, 3.0, -3.6], q: [0, 1.85, 6.6], fov: 38},
  {t: 14.2, p: [0.2, 2.6, -1.9], q: [0, 1.95, 6.6], fov: 38},
  {t: 15.3, p: [0.35, 2.55, -1.6], q: [0, 1.95, 6.6], fov: 38},
  {t: 15.95, p: [3.2, 2.2, 2.6], q: [0, 1.2, -0.3], fov: 38},
  {t: 16.7, p: [0.3, 2.15, 6.0], q: [0, 1.2, -0.4], fov: 38},
  {t: 18.4, p: [0.1, 2.1, 6.2], q: [0, 1.2, -0.4], fov: 38},
]);

export const Video: React.FC = () => {
  const t = useEpTime(TB[2]);
  const sp = personYawn(t, 13.35, 0.9, 1, 1);
  const cam = drift(camVideo(t), t, 0.5);
  return (
    <Scene3D cam={cam} focus={t < 15.6 ? [0, 2.0, 6.6] : [0, 1.2, -0.4]}>
      <ToonLights box={3.5} key1={1.6} target={[0, 0, 0]} />
      <Stage color="#1a2638" />
      {/* درجة للصف الورا */}
      <Toon color="#2a2030" geometry={rbox(2.3, 0.32, 0.95, 0.04)} position={[0, 0.16, -0.92]} line={0.9} />
      <group position={[0, 2.0, 6.6]} rotation={[0, Math.PI, 0]} scale={1.5}>
        <ScreenBox>
          {/* الشخص اللي بالفيديو: شخصية 3D كاملة من نفس العالم (من الخصر لفوق) */}
          <group position={[0.12, -1.72, -0.5]} scale={0.95}>
            <Person p={sp} look={LOOK_B} bust />
          </group>
        </ScreenBox>
      </group>
      {SEATS.map((s, i) => {
        const p = s.yawn > 0 ? personYawn(t, s.yawn, s.seed, 0.95, 0.55) : {...idlePose(t, s.seed), smile: i === 1 ? P(t, 16.4, 16.9) * 0.6 : 0};
        return (
          <group key={i} position={[s.x, s.y, s.z]}>
            <CinemaSeat />
            <group position={[0, SEAT - 0.46 + 0.0, 0.05]}><Person p={p} look={s.look} sit={1} tex={256} /></group>
          </group>
        );
      })}
    </Scene3D>
  );
};

/* ═════════════ ٤. المخ (17.98–25.32) ═════════════ */

const camBrain = camSpline([
  {t: 17.6, p: [-0.4, 1.5, 6.0], q: [0, 1.15, 0], fov: 36},
  {t: 19.6, p: [0.2, 1.62, 4.6], q: [0, 1.38, 0], fov: 36},
  {t: 21.4, p: [0.35, 1.85, 3.3], q: [0, 1.68, 0], fov: 36},
  {t: 23.2, p: [0.55, 2.15, 3.4], q: [0, 1.82, 0], fov: 36},
  {t: 25.8, p: [-0.35, 2.15, 3.3], q: [0, 1.82, 0], fov: 36},
]);

export const BrainScene: React.FC = () => {
  const t = useEpTime(TB[3]);
  // نَفَس: نقاط سماوية طالعة من التم (بتختفي عند "ما له علاقة بالنفس")
  const breathOp = P(t, 18.2, 18.7) * (1 - P(t, 19.7, 20.5));
  const ghost = P(t, 20.9, 21.7, 'sine.inOut');
  const coil = spring((s) => P(s, 22.15, 22.9, 'power2.out'), t, 90, 13);
  const motor = P(t, 24.1, 24.7, 'power2.out');
  const pulse = motor * (0.5 + 0.5 * Math.sin((t - 24.1) * 4));
  const p0 = idlePose(t, 1.7);
  const p: Pose = {...p0, eyes: Math.max(p0.eyes, 0.0), lx: -0.4 * P(t, 22.3, 22.8) * (1 - P(t, 23.6, 24)), ly: -0.8 * P(t, 22.3, 22.8) * (1 - P(t, 23.6, 24)), wow: 0.6 * P(t, 22.4, 22.9) * (1 - P(t, 23.5, 24))};
  const cam = drift(camBrain(t), t, 0.4);
  const hc = headCenter(0);
  return (
    <Scene3D cam={cam} focus={[0, hc[1], 0]} bokeh={1.2}>
      <ToonLights box={3} />
      <Stage />
      <Person p={p} look={MAIN} ghost={ghost}>
        <group position={[0, 0.02, -0.02]} visible={ghost > 0.05}>
          <Brain motor={motor} scale={0.26} pulse={pulse} />
        </group>
      </Person>
      {/* ملف TMS نازل فوق منطقة الحركة */}
      <group position={[0, hc[1] + lerp(0.85, 0.47, coil), 0.02]} visible={coil > 0.01} scale={0.8 * Math.min(1, coil * 1.2)}>
        <TmsCoil glow={motor} />
      </group>
      {breathOp > 0.01 && [0, 1, 2, 3, 4, 5].map((i) => {
        const u = ((t * 0.7 + i / 6) % 1);
        return (
          <mesh key={i} position={[Math.sin(u * 5 + i) * 0.06, hc[1] - 0.14 + u * 0.12, 0.5 + u * 0.8]} scale={0.012 + u * 0.03}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#9fe3ff" transparent opacity={breathOp * 0.7 * Math.sin(u * Math.PI)} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </Scene3D>
  );
};

/* ═════════════ ٥. الـ36 شخص (25.32–33.2) ═════════════ */

const CROWD = (() => {
  const r = rng(36);
  const out = [];
  for (let i = 0; i < 36; i++) {
    const row = Math.floor(i / 4), col = i % 4;
    out.push({
      x: (col - 1.5) * 0.74 + (row % 2 ? 0.1 : -0.1), z: -row * 0.62, y: 0.15 + row * 0.26,
      look: {shirt: CROWD_SHIRTS[(i * 5) % CROWD_SHIRTS.length], hair: CROWD_HAIR[(i * 3) % CROWD_HAIR.length], style: STYLES[(i * 7) % STYLES.length]} as PersonLook,
      act: [0.08, 0.95, 0.15, 0.25, 0.9, 0.1, 0.2, 1, 0.12, 0.3, 0.85, 0.18][i % 12] * (0.85 + r() * 0.15), seed: r() * 6, pop: 25.55 + (row * 4 + col) * 0.028 + r() * 0.05,
    });
  }
  // الأنشط بيتثاوبوا (بالترتيب من الأنشط)
  const order = out.map((c, i) => ({i, a: c.act})).sort((p, q) => q.a - p.a);
  const yawners = new Map<number, number>();
  order.slice(0, 12).forEach((o, k) => yawners.set(o.i, 31.5 + k * 0.08));
  return out.map((c, i) => ({...c, yawn: yawners.get(i) ?? -1}));
})();

const camCrowd = camSpline([
  {t: 25.0, p: [0, 2.6, 5.4], q: [0, 1.6, -1.5], fov: 40},
  {t: 27.6, p: [-0.7, 3.2, 6.0], q: [0, 1.9, -2.2], fov: 40},
  {t: 30.2, p: [0.6, 2.8, 5.6], q: [0, 1.9, -2.2], fov: 40},
  {t: 33.6, p: [0.1, 2.6, 5.0], q: [0, 1.8, -2.0], fov: 40},
]);

export const Crowd: React.FC = () => {
  const t = useEpTime(TB[4]);
  const show = P(t, 28.85, 29.6, 'sine.inOut');
  const watch = P(t, 27.0, 27.5) * (1 - P(t, 31.4, 31.8));
  const cam = drift(camCrowd(t), t, 0.4);
  const arc = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = -1.15 + (i / 24) * 2.3;
      pts.push(new THREE.Vector3(Math.sin(a) * 0.385, Math.cos(a) * 0.385, 0.02));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.032, 8, false);
  }, []);
  return (
    <Scene3D cam={cam} focus={[0, 1.9, -2.2]} bokeh={0.8} fog={[10, 30]}>
      <ToonLights box={6} target={[0, 0, -2.4]} />
      <Stage />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
        <Toon key={row} color={row % 2 ? '#24334d' : '#2a3b57'} geometry={rbox(3.5, 0.15 + row * 0.26, 0.62, 0.03)} position={[0, (0.15 + row * 0.26) / 2, -row * 0.62]} line={0.6} />
      ))}
      {CROWD.map((c, i) => {
        const pop = spring((s) => P(s, c.pop, c.pop + 0.25, 'power2.out'), t, 160, 12);
        if (pop < 0.01) return null;
        const p0 = c.yawn > 0 ? personYawn(t, c.yawn, c.seed, 0.9, 0) : idlePose(t, c.seed);
        const p: Pose = {...p0, ly: -0.6 * watch * (1 - p0.mouth), wow: 0};
        const glow = show * c.act * c.act;
        return (
          <group key={i} position={[c.x, c.y - 0.72 + 0.1, c.z]} scale={pop}>
            <Person p={p} look={c.look} bust tex={256}>
              {/* شريط منطقة الحركة فوق الراس: قد ما هو أنشط بيضوي أكتر */}
              {glow > 0.01 && (
                <mesh geometry={arc} rotation={[-0.25, 0, 0]}>
                  <meshToonMaterial color="#ff8a3d" emissive="#ff8a3d" emissiveIntensity={0.1 + 2.6 * glow} transparent opacity={Math.min(1, 0.15 + 1.1 * glow)} depthWrite={false} />
                </mesh>
              )}
            </Person>
          </group>
        );
      })}
    </Scene3D>
  );
};

/* ═════════════ ٦. المقاومة (33.2–36.7) ═════════════ */

const camResist = camSpline([
  {t: 32.8, p: [-0.15, 1.62, 4.8], q: [0.28, 1.3, 0], fov: 36},
  {t: 34.8, p: [0.2, 1.62, 4.1], q: [0.3, 1.35, 0], fov: 36},
  {t: 36.2, p: [0.35, 1.6, 4.6], q: [0.3, 1.3, 0], fov: 36},
  {t: 37.2, p: [0.4, 1.6, 5.6], q: [0.3, 1.25, 0], fov: 36},
]);

export const Resist: React.FC = () => {
  const t = useEpTime(TB[5]);
  const startY = P(t, 33.35, 33.85, 'sine.inOut') * 0.45;
  const cover = spring((s) => P(s, 33.85, 34.15, 'power2.out') * (1 - P(s, 36.05, 36.2)), t, 170, 14);
  const puff = P(t, 34.0, 34.4) * (1 - P(t, 36.05, 36.2));
  const burst = personYawn(t, 35.6, 1.7, 1, 1);
  const urge = P(t, 34.3, 36.1, 'power1.in');
  const tremble = Math.sin(t * 34) * 0.012 * puff * (0.4 + urge);
  const base = idlePose(t, 1.7);
  const resisting: Pose = {...base, mouth: startY * (1 - P(t, 33.85, 34.0)), eyes: Math.max(base.eyes, P(t, 33.5, 34.1)), cover, puff, brows: 0.3, sway: tremble, head: -0.05 * puff};
  const p = t < 36.05 ? resisting : mixPose(resisting, burst, P(t, 36.05, 36.25));
  const cam = drift(camResist(t), t, 0.4);
  // عدّاد الرغبة (أنبوب زجاج بيتعبى برتقالي ← أحمر)
  const fillH = 0.08 + 1.05 * urge + 0.03 * Math.sin(t * 9) * urge;
  const col = new THREE.Color('#ff8a3d').lerp(new THREE.Color('#ff4d5e'), urge);
  const meterX = 0.82;
  const label = P(t, 34.4, 34.8) * (1 - P(t, 36.4, 36.7));
  return (
    <Scene3D cam={cam} focus={[0, 1.5, 0]} bokeh={1.3}
      overlay={<Tag cam={cam} at={[meterX, 1.62, 0]} op={label} color="#ffffff" size={52}>الرغبة</Tag>}>
      <ToonLights box={3} />
      <Stage />
      <group rotation={[0, -0.12, 0]}><Person p={p} look={MAIN} /></group>
      <group position={[meterX, 0.2, 0]}>
        <Toon color="#22314a" geometry={rbox(0.32, 0.12, 0.32, 0.03)} position={[0, -0.14, 0]} line={0.8} />
        <mesh position={[0, 0.6, 0]} renderOrder={3}>
          <cylinderGeometry args={[0.1, 0.1, 1.25, 32, 1, true]} />
          <meshPhysicalMaterial color="#dff6ff" transparent opacity={0.25} roughness={0.05} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.02 + fillH / 2, 0]}>
          <cylinderGeometry args={[0.078, 0.078, fillH, 32]} />
          <meshToonMaterial color={col} emissive={col} emissiveIntensity={0.5 + urge} />
        </mesh>
      </group>
    </Scene3D>
  );
};

/* ═════════════ ٧. القرابة (36.7–44.14) ═════════════ */

const CENTER: [number, number] = [0, 1.0];
const ring = (d: number, ang: number): [number, number] => [CENTER[0] + Math.sin(ang) * d, CENTER[1] - Math.cos(ang) * d];
const KIN = [
  {look: MOM, at: ring(0.95, -0.9), yawn: 40.05, amt: 1, arms: 0.8, pop: 37.4},
  {look: DAD, at: ring(0.95, 0.9), yawn: 40.25, amt: 1, arms: 0.6, pop: 37.5},
  {look: FRIEND1, at: ring(1.72, -0.68), yawn: 41.3, amt: 0.62, arms: 0, pop: 37.65},
  {look: FRIEND2, at: ring(1.72, 0.68), yawn: 41.6, amt: 0.4, arms: 0, pop: 37.75},
  {look: STRANGER, at: ring(2.55, 0.14), yawn: 42.85, amt: 0.14, arms: 0, pop: 37.9},
];

const camKin = camSpline([
  {t: 36.3, p: [0, 3.2, 7.6], q: [0, 1.1, 0.2], fov: 38},
  {t: 38.6, p: [-0.5, 4.8, 8.6], q: [0, 0.85, -0.3], fov: 38},
  {t: 40.6, p: [-0.9, 4.2, 7.8], q: [0, 0.95, -0.2], fov: 38},
  {t: 42.2, p: [0.8, 4.3, 7.8], q: [0.1, 0.95, -0.5], fov: 38},
  {t: 44.6, p: [1.0, 4.0, 7.2], q: [0.2, 1.0, -0.8], fov: 38},
]);

export const Kin: React.FC = () => {
  const t = useEpTime(TB[6]);
  const ringsIn = P(t, 36.85, 37.6, 'power2.out');
  const center = personYawn(t, 38.45, 1.7, 1, 0.9);
  const lit = (a: number) => P(t, a, a + 0.35) * (1 - P(t, 43.9, 44.3) * 0.5);
  const wave = clamp((t - 38.9) / 2.2);
  const cam = drift(camKin(t), t, 0.4);
  return (
    <Scene3D cam={cam} focus={[0, 1, 0]} bokeh={0.8}>
      <ToonLights box={4.5} target={[0, 0, 0]} />
      <Stage />
      <group position={[CENTER[0], 0, CENTER[1]]} scale={[ringsIn, 1, ringsIn]}>
        <RingFloor r0={0.45} r1={1.3} color={C.orange} on={lit(40.3)} />
        <RingFloor r0={1.3} r1={2.1} color={C.cyan} on={lit(41.4)} />
        <RingFloor r0={2.1} r1={2.95} color={C.red} on={lit(42.7)} />
        {/* موجة التثاؤب طالعة من النص */}
        {wave > 0 && wave < 1 && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
            <ringGeometry args={[wave * 2.9, wave * 2.9 + 0.08, 96]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.55 * (1 - wave)} />
          </mesh>
        )}
      </group>
      <group position={[CENTER[0], 0, CENTER[1]]}>
        <Person p={center} look={MAIN} />
      </group>
      {KIN.map((k, i) => {
        const pop = spring((s) => P(s, k.pop, k.pop + 0.3, 'power2.out'), t, 150, 12);
        if (pop < 0.01) return null;
        const face = Math.atan2(CENTER[0] - k.at[0], CENTER[1] - k.at[1]);
        const y = personYawn(t, k.yawn, i * 1.3, k.amt, k.arms);
        // الغريب: بس بيرفع كتافه شوي
        const p: Pose = i === 4 ? {...y, smile: P(t, 43.4, 43.8) * 0.7, brows: P(t, 43.3, 43.7) * 0.4} : y;
        return (
          <group key={i} position={[k.at[0], 0, k.at[1]]} rotation={[0, face, 0]} scale={pop}>
            <Person p={p} look={k.look} tex={256} />
          </group>
        );
      })}
    </Scene3D>
  );
};

/* ═════════════ ٨. الكلاب (44.14–51.92) ═════════════ */

const DOGS = (() => {
  const r = rng(29);
  const rows = [5, 5, 5, 5, 5, 4];
  const out: {x: number; z: number; look: number; seed: number; pop: number; yawn: number}[] = [];
  rows.forEach((n, row) => {
    for (let c = 0; c < n; c++) {
      out.push({x: (c - (n - 1) / 2) * 0.62 + (r() - 0.5) * 0.06, z: -0.2 - row * 0.6 + (r() - 0.5) * 0.06, look: Math.floor(r() * DOG_LOOKS.length), seed: r() * 6, pop: 46.9 + (row * 5 + c) * 0.035, yawn: -1});
    }
  });
  // 21 من 29 بيتثاوبوا، بترتيب عشوائي
  const idx = out.map((_, i) => i).sort(() => r() - 0.5).slice(0, 21);
  idx.forEach((i, k) => { out[i].yawn = 50.3 + k * 0.04 + r() * 0.03; });
  return out;
})();
const MAN: [number, number] = [-1.15, 1.2];

const camDogs = camSpline([
  {t: 43.8, p: [1.7, 1.35, -2.1], q: [-0.4, 0.75, 0.4], fov: 36},
  {t: 46.2, p: [1.6, 2.2, -4.3], q: [-0.5, 0.9, 0.3], fov: 38},
  {t: 48.2, p: [0.4, 2.6, -5.6], q: [-0.9, 1.3, 1.0], fov: 40},
  {t: 49.35, p: [0.0, 2.6, -5.5], q: [-1.0, 1.4, 1.1], fov: 40},
  {t: 49.9, p: [3.4, 3.4, -1.2], q: [-0.4, 0.9, -0.6], fov: 40},
  {t: 50.45, p: [0.8, 4.1, 6.2], q: [-0.1, 0.95, -1.4], fov: 40},
  {t: 52.4, p: [0.4, 3.9, 5.5], q: [-0.1, 0.9, -1.4], fov: 40},
]);

export const Dogs: React.FC = () => {
  const t = useEpTime(TB[7]);
  const cam = drift(camDogs(t), t, 0.4);
  const man = personYawn(t, 48.25, 1.7, 1, 1);
  const count = DOGS.filter((d) => d.yawn > 0 && t > d.yawn + 0.45).length;
  const counterOp = P(t, 50.1, 50.4) * (1 - P(t, 51.7, 51.92));
  return (
    <Scene3D cam={cam} focus={[0, 0.6, -1.2]} bokeh={0.8} fog={[10, 30]}
      overlay={counterOp > 0.01 && (
        <div dir="ltr" style={{position: 'absolute', left: 0, right: 0, top: 690, textAlign: 'center', opacity: counterOp, fontFamily: 'Cairo', fontWeight: 900, fontSize: 96, color: '#fff', textShadow: '0 6px 24px #000c'}}>
          <span style={{color: C.red}}>{count}</span><span style={{color: '#ffffff99', fontSize: 70}}> / 29</span>
        </div>
      )}>
      <ToonLights box={5.5} target={[-0.3, 0, -1.2]} />
      <Stage />
      <group position={[MAN[0], 0, MAN[1]]} rotation={[0, Math.atan2(1.15, -2.9), 0]}>
        <Person p={man} look={MAIN} />
      </group>
      {DOGS.map((d, i) => {
        // الكلب الأول موجود من الأول (اللي جنب الشخص)، الباقي بيطلعوا
        const first = i === 2;
        const pop = first ? 1 : spring((s) => P(s, d.pop, d.pop + 0.25, 'power2.out'), t, 160, 12);
        if (pop < 0.01) return null;
        const p0 = d.yawn > 0 ? dogYawn(t, d.yawn, d.seed, 0.95) : idlePose(t, d.seed);
        // كلهم بيطّلعوا عالشخص لما يتثاوب
        const watch = P(t, 48.3, 48.8) * (1 - P(t, 50.8, 51.4));
        const toMan = Math.atan2(MAN[0] - d.x, MAN[1] - d.z);
        return (
          <group key={i} position={[d.x, 0, d.z]} scale={pop * 0.92}>
            <Dog p={{...p0, lx: 0}} t={t + d.seed} look={DOG_LOOKS[d.look]} turn={toMan * watch * 0.8} wag={0.4 + 0.6 * ((i * 7) % 3) / 2} tex={256} />
          </group>
        );
      })}
    </Scene3D>
  );
};

/* ═════════════ ٩. النهاية: الصالون + المقارنة ← لوب (51.92–56) ═════════════ */

const camEnd = camSpline([
  {t: 51.5, p: [0.25, 1.55, 6.9], q: [0.22, 0.9, 0.5], fov: 40},
  {t: 53.6, p: [0.25, 1.52, 6.7], q: [0.22, 0.9, 0.4], fov: 39},
  {t: 56.0, p: [ROOM_START.x, ROOM_START.y, ROOM_START.z], q: [ROOM_START.tx, ROOM_START.ty, ROOM_START.tz], fov: 36},
]);

export const End: React.FC = () => {
  const t = useEpTime(TB[8]);
  const tt = t - T_END; // زمن اللوب: عند 56 = نفس أول فريم
  const base = roomPoses(tt);
  const dogBar = spring((s) => P(s, 52.4, 53.3, 'power3.out') * (1 - P(s, 54.8, 55.6, 'power2.in')), t, 120, 14);
  const humBar = spring((s) => P(s, 53.0, 53.7, 'power3.out') * (1 - P(s, 54.9, 55.6, 'power2.in')), t, 120, 14);
  const dogHappy = P(t, 53.6, 53.9) * (1 - P(t, 54.8, 55.3));
  const cam = drift(camEnd(t), tt, 0.6);
  const BH = 1.1; // ارتفاع 100%
  const dX: [number, number, number] = [0.32, 0, 1.5], hX: [number, number, number] = [-0.32, 0, 1.5];
  const lbl = (v: number) => clamp(v * 1.4 - 0.3);
  return (
    <Scene3D cam={cam} focus={[0.25, 0.9, 0.5]} fog={[9, 30]}
      overlay={<>
        <Tag cam={cam} at={[dX[0], 0.72 * BH * dogBar + 0.12, dX[2]]} op={lbl(dogBar)} color={C.orange} size={72}><div dir="rtl" style={{fontSize: 40, color: '#fff', lineHeight: 1}}>الكلاب</div>72%</Tag>
        <Tag cam={cam} at={[hX[0], 0.6 * BH * humBar + 0.12, hX[2]]} op={lbl(humBar)} color={C.cyan} size={58}><div dir="rtl" style={{fontSize: 40, color: '#fff', lineHeight: 1}}>البشر</div>45–60%</Tag>
      </>}>
      <ToonLights warm box={3.5} key1={2.1} />
      <LivingRoom t={tt} />
      <group position={[-0.45, 0, 0]} rotation={[0, 0.08, 0]}><Person p={base.a} look={LOOK_A} sit={1} /></group>
      <group position={[0.45, 0, 0]} rotation={[0, -0.08, 0]}><Person p={base.b} look={MAIN} sit={1} /></group>
      <group position={DOG_ROOM} rotation={[0, -0.3, 0]}>
        <Dog p={{...base.dog, head: -0.12 * dogHappy}} t={tt} wag={0.5 + 1.2 * dogHappy} />
      </group>
      {/* عمود الكلاب (72%) وعمود البشر (45–60%) */}
      <group position={dX} visible={dogBar > 0.005}><Bar h={0.72 * BH * dogBar} color={C.orange} w={0.3} /></group>
      <group position={hX} visible={humBar > 0.005}>
        <Bar h={0.45 * BH * humBar} color={C.cyan} w={0.3} />
        {/* المدى 45–60% فاتح فوقه */}
        <mesh position={[0, (0.45 + 0.075) * BH * humBar, 0]}>
          <boxGeometry args={[0.28, 0.15 * BH * humBar + 0.001, 0.28]} />
          <meshToonMaterial color={C.cyan} transparent opacity={0.35} depthWrite={false} />
        </mesh>
      </group>
    </Scene3D>
  );
};

export const TOON_SCENES = [Hook, Oxygen, Video, BrainScene, Crowd, Resist, Kin, Dogs, End];
export {Steam};
