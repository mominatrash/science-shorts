import React from 'react';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {BrandBackground, CamRig, Cam, CloudField, StudioEnv} from '../../three/common';
import {PaperPost} from './PaperPost';
import {H, P, W, clamp, lerp, shake, track} from '../../lib/anim';
import {Motes, WoodTable} from '../thermos/parts';
import {BLOCK, SHEET0, TH} from './fold';
import {drawProf, drawStudent, PROF_PALS, STUDENT_PALS} from '../../char/Char2D';
import {britAt, profAt} from './charAnim';
import {Blackboard, MiniChar, ThoughtNumbers, Column, CrossSection, FogCtl, FoldStack, Floor, LENS_R, MOON, Moon, ROLL, RunwayLights, SEC_B, Stars, Strip, TissueRoll, TissueStack} from './parts';
import * as THREE from 'three';

/** طول الحلقة (ثواني): آخر فريم = أول فريم */
export const T_END = 52.0;
export const END_Z = -1900; // آخر لفّة المناديل (1.2 كم)
export const LIFT_Y = 7;
/** مركز العدسة (فوق الرزمة وقدّامها) */
export const LENS: [number, number, number] = [0.5, 5.6, 4];
const BH = BLOCK.layers * TH; // سماكة الرزمة بعد 6 طيّات

/* ---------- الكاميرا: لقطة وحدة ---------- */

const S = {x: SHEET0.cx, z: SHEET0.cz};
/** دوران بطيء فوق الورقة: نفسه بالبداية والنهاية */
const orbit = (tau: number): Cam & {roll: number} => {
  const a = 0.32 + 0.03 * tau, R = 64;
  return {x: S.x + R * Math.sin(a), y: 46 + 0.8 * Math.sin(tau * 0.4), z: S.z + R * Math.cos(a), tx: S.x - 1, ty: 0, tz: S.z - 3, fov: 30, roll: 0};
};

const camTrack = track({...orbit(0.9)}, (tl, o) => {
  // الطيّات: الكاميرا بتقرب مع ما الورقة بتصغر
  tl.to(o, {x: 10, y: 24, z: 31, tx: 1, ty: 0.8, tz: 1, fov: 30, duration: 2.3, ease: 'power2.inOut'}, 0.9)
    // السابعة: لقطة قريبة على الرزمة اللي ما بتنطوي
    .to(o, {x: 6.5, y: 9.5, z: 17, tx: 0, ty: 1.3, tz: 0, duration: 1.2, ease: 'power3.out'}, 3.25)
    .to(o, {x: 4.6, y: 7.4, z: 14, tx: 0, ty: 1.4, tz: 0, duration: 2.9, ease: 'sine.inOut'}, 4.5)
    // الأستاذ: نرجع لورا ويبين اللوح
    .to(o, {x: 6, y: 30, z: 66, tx: -2, ty: 22, tz: -40, fov: 34, duration: 1.3, ease: 'power3.inOut'}, 7.15)
    // «12 مرة؟»
    .to(o, {x: 2, y: 38, z: 84, tx: -2, ty: 26, tz: -50, fov: 34, duration: 1.4, ease: 'power2.inOut'}, 9.6)
    // بريتني بتحسب: التضاعف على اللوح
    .to(o, {x: 24, y: 20, z: 44, tx: 9, ty: 13, tz: -14, fov: 32, duration: 1.6, ease: 'power3.inOut'}, 11.95)
    .to(o, {x: 20, y: 20, z: 56, tx: 9, ty: 17, tz: -14, fov: 32, duration: 2.0, ease: 'sine.inOut'}, 13.9)
    // كل طيّة تضاعف: الرزمة بتطير وبتوقف على جنبها
    .to(o, {x: 3.5, y: 4.2, z: 16, tx: 0.4, ty: 1.6, tz: 0.5, fov: 30, duration: 1.8, ease: 'power3.inOut'}, 15.95)
    // 128 طبقة
    .to(o, {x: 1.2, y: LENS[1] + 1.6, z: LENS[2] + 30, tx: LENS[0], ty: LENS[1] + 0.9, tz: LENS[2], duration: 2.5, ease: 'sine.inOut'}, 17.75)
    // تسرق من طولها عند الحافة: الأقواس فوق
    .to(o, {x: LENS[0] + 3.4, y: LENS[1] + 0.8, z: LENS[2] + 12, tx: LENS[0] + SEC_B / 2 + 0.7, ty: LENS[1] - 0.2, tz: LENS[2], duration: 2.0, ease: 'power2.inOut'}, 20.3)
    // المعادلة
    .to(o, {x: -4, y: 30, z: 30, tx: 0, ty: 30, tz: -70, fov: 32, duration: 1.7, ease: 'power3.inOut'}, 22.6)
    // ×4
    .to(o, {x: 4, y: 20, z: 10, tx: 4, ty: 18, tz: -70, duration: 2.3, ease: 'sine.inOut'}, 24.5)
    // رقيقة جداً: اللفة
    .to(o, {x: ROLL.x + 26, y: 18, z: ROLL.z + 46, tx: ROLL.x, ty: 7, tz: ROLL.z, fov: 30, duration: 1.7, ease: 'power3.inOut'}, 26.95)
    // وطويلة جداً: اللوح بيطلع والممر بيبين
    .to(o, {x: ROLL.x + 6, y: 14, z: ROLL.z + 24, tx: ROLL.x, ty: 0, tz: -170, fov: 32, duration: 1.3, ease: 'power2.inOut'}, 28.95)
    // طيران على طول الشريط
    .to(o, {x: ROLL.x + 7, y: 11, z: END_Z + 75, tx: ROLL.x, ty: 2, tz: END_Z - 60, duration: 2.4, ease: 'power2.inOut'}, 30.25)
    // 12 طيّة
    .to(o, {x: ROLL.x + 40, y: 30, z: END_Z + 84, tx: ROLL.x, ty: 15, tz: END_Z - 6, fov: 30, duration: 2.4, ease: 'power2.out'}, 32.6)
    // طيّة زيادة: نطلع لفوق
    .to(o, {x: ROLL.x + 24, y: 110, z: END_Z + 120, tx: ROLL.x, ty: 0, tz: END_Z - 500, fov: 32, duration: 1.4, ease: 'power2.inOut'}, 35.1)
    // 16 كيلو: من فوق
    .to(o, {x: ROLL.x + 14, y: 70, z: END_Z + 140, tx: ROLL.x, ty: 0, tz: END_Z - 2600, fov: 34, duration: 3.3, ease: 'sine.inOut'}, 36.5)
    // رجعة على نفس المحور للطاولة
    .to(o, {x: 10, y: 12, z: 26, tx: 0, ty: 4, tz: 0, fov: 32, duration: 1.4, ease: 'expo.inOut'}, 39.85)
    // 42 طيّة: العمود
    .to(o, {x: 13, y: 6, z: 21, tx: 0, ty: 32, tz: 0, fov: 34, duration: 1.2, ease: 'power2.inOut'}, 41.25)
    .to(o, {x: 34, y: 650, z: 70, tx: 0, ty: 980, tz: 0, duration: 1.6, ease: 'power2.in'}, 42.45)
    .to(o, {x: 420, y: 6300, z: 760, tx: -100, ty: 6950, tz: -100, duration: 2.0, ease: 'power2.out'}, 44.05)
    // أبعد من القمر
    .to(o, {x: 320, y: 6950, z: 880, tx: -190, ty: 7330, tz: -190, fov: 32, duration: 1.7, ease: 'sine.inOut'}, 46.05);
});

export const camAt = (t: number) => {
  const a = orbit(t), b = camTrack(t), c = orbit(t - T_END);
  const wA = P(t, 0.6, 1.4, 'sine.inOut'), wB = P(t, 47.85, 49.8, 'expo.inOut');
  const mix = (k: keyof typeof a) => lerp(lerp(a[k] as number, b[k] as number, wA), c[k] as number, wB);
  return {x: mix('x'), y: mix('y'), z: mix('z'), tx: mix('tx'), ty: mix('ty'), tz: mix('tz'), fov: mix('fov'), roll: mix('roll')};
};

/** طول الشريط الممدود */
const stripLen = (t: number) => {
  const run = lerp(0, 170, P(t, 29.05, 30.3, 'power2.out'));
  const fly = lerp(0, -END_Z - 170 + ROLL.z, P(t, 30.25, 32.5, 'power2.inOut'));
  const far = lerp(0, 23000, P(t, 36.6, 38.6, 'power2.inOut'));
  const back = 1 - P(t, 39.9, 41.0, 'power2.in');
  return (run + fly + far) * back;
};

/** قمة العمود: بتلحق الكاميرا وهي طالعة، وبتعدّي القمر */
const colTop = (t: number, camY: number) => {
  const on = P(t, 41.35, 42.4, 'power2.out') * (1 - P(t, 49.2, 50.1, 'power2.in'));
  const follow = BH + Math.max(0, camY * 1.45 + 22 - BH) * on * (1 - P(t, 47.85, 48.75, 'power2.in'));
  const beyond = P(t, 45.5, 46.8, 'power2.inOut') * (1 - P(t, 47.9, 48.9, 'power2.in'));
  return lerp(follow, Math.max(follow, MOON.y + 2600), beyond);
};

export const paperState = (t: number) => {
  const cam = camAt(t);
  return {cam, top: colTop(t, cam.y), strip: stripLen(t)};
};


/* ---------- الشخصيات ---------- */
export const PROF_AT: [number, number, number] = [-4, 0, -26];
export const BRIT_AT: [number, number, number] = [11, 0, -14];
export const STACK_TOP = 8;

const Characters: React.FC<{t: number; cam: {x: number; z: number}}> = ({t, cam}) => {
  const q = Math.round(t * 30) / 30;
  // البروفيسور: بيقفز على «أستاذ»، بيقدّم حاله، بيتحدّى، وبيأشّر عاللوح
  const pIn = P(t, 8.22, 8.5, 'back.out(2.2)') * (1 - P(t, 12.2, 12.45, 'power2.in'));
  const pr = profAt(q);
  // بريتني: بتمشي من اليمين، بتسلّم، بتفكر… وبترجع فوق رزمة الـ12
  const b1 = P(t, 11.8, 11.86) * (1 - P(t, 15.9, 16.15, 'power2.in'));
  const b2 = P(t, 33.85, 34.13, 'back.out(2.2)') * (1 - P(t, 39.45, 39.7, 'power2.in'));
  const br = britAt(q);
  return (
    <>
      {pIn > 0.005 && <MiniChar draw={(c) => drawProf(c, pr.pose, pr.expr, pr.mouth, q, 0, PROF_PALS.bold)} drawKey={'p' + q} position={[PROF_AT[0] + pr.dx, PROF_AT[1], PROF_AT[2]]} size={26} cam={cam} appear={pIn} ring={P(t, 8.22, 8.9)} />}
      {b1 > 0.005 && <MiniChar draw={(c) => drawStudent(c, br.pose, br.eyes, br.mouth, q, STUDENT_PALS.mizwala, br.chin ? 'chin' : 'none')} drawKey={'b' + q} position={[BRIT_AT[0] + br.dx, BRIT_AT[1], BRIT_AT[2]]} size={24} cam={cam} appear={b1} ring={P(t, 12.95, 13.6)} />}
      {b2 > 0.005 && <MiniChar draw={(c) => drawStudent(c, br.pose, br.eyes, br.mouth, q, STUDENT_PALS.mizwala)} drawKey={'b2' + q} position={[ROLL.x, STACK_TOP, END_Z - 8]} size={24} cam={cam} appear={b2} ring={P(t, 33.85, 34.5)} />}
    </>
  );
};

/** خط رفيع بين نقطتين (خطوط العدسة) */
const beamGeo = new THREE.CylinderGeometry(0.02, 0.02, 1, 6);
const beamMat = new THREE.MeshBasicMaterial({color: '#bfe9ff', transparent: true, opacity: 0.5, toneMapped: false});
const _ya = new THREE.Vector3(0, 1, 0);
const Beam: React.FC<{a: [number, number, number]; b: [number, number, number]; op: number}> = ({a, b, op}) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(_ya, d.normalize());
  beamMat.opacity = 0.45 * Math.min(1, op);
  return <mesh geometry={beamGeo} material={beamMat} position={A.clone().lerp(B, 0.5)} quaternion={q} scale={[1, len * Math.min(1, op), 1]} />;
};

/** بعد ما كل المشهد يتحدّث: نرسم الفريم بإيدنا (frameloop=never) ونعلّم إنه انرسم */
const FrameSync: React.FC<{frame: number}> = ({frame}) => {
  const advance = useThree((st) => st.advance);
  React.useLayoutEffect(() => {
    advance(performance.now());
    const w = window as unknown as {__drawn?: number; __paperRedraw?: () => void};
    w.__drawn = frame;
    // الحلقة بترسم الفريم مرة كمان قبل ما تفلت المسكة مباشرة (لو الكانفس انمسح بـresize بالنص)
    w.__paperRedraw = () => advance(performance.now());
  }, [frame, advance]);
  return null;
};

/** للاختبار: عدد الـtextures والـgeometries (window.__gl) */
const GLProbe: React.FC = () => {
  const gl = useThree((st) => st.gl);
  (window as unknown as {__gl?: unknown}).__gl = gl;
  return null;
};

/** لما في شخصية بالكادر: التركيز عليها (لازم تكون حادّة) */
const charFocus = (t: number): [number, number, number] | null => {
  if (t > 8.15 && t < 12.3) return [PROF_AT[0], 13, PROF_AT[2]];
  if (t > 11.8 && t < 16.1) return [BRIT_AT[0], 12, BRIT_AT[2]];
  if (t > 33.8 && t < 39.6) return [ROLL.x, STACK_TOP + 12, END_Z - 8];
  return null;
};

/* ---------- العالم ---------- */

export const PaperWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const {cam, top, strip} = paperState(t);
  const sh = shake(t, [[4.07, 5], [10.0, 3], [34.3, 4]]);

  // الرزمة بتطير وبتوقف على جنبها (العدسة)
  const lift = 0;
  const macro = P(t, 17.3, 18.3, 'back.out(1.3)') * (1 - P(t, 22.5, 23.2, 'power2.in'));
  const steal = P(t, 20.6, 21.9, 'power2.out') * (1 - P(t, 22.5, 23.2));
  const boardLift = P(t, 28.9, 30.0, 'power3.in') * 130 * (1 - P(t, 50.5, 51.8, 'power2.out'));
  const high = clamp((cam.y - 300) / 2500);
  const space = clamp((cam.y - 2500) / 2500);
  const corridor = P(t, 29.2, 30.4) * (1 - P(t, 39.9, 40.8));
  const stack12 = P(t, 33.5, 34.4, 'back.out(1.6)') * (1 - P(t, 39.9, 40.6));
  const spin = -strip / ROLL.r;
  const far = Math.max(cam.y * 3 + 260, 260 + 1400 * corridor);

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} frameloop="never" resize={{scroll: false, debounce: 0}} gl={{antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'}} dpr={1} shadows>
        <GLProbe />
        <BrandBackground />
        <FogCtl near={lerp(90, 2000, high)} far={lerp(far, 30000, space)} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} offsetY={200} near={clamp(Math.hypot(cam.x - cam.tx, cam.y - cam.ty, cam.z - cam.tz) * 0.04, 0.05, 30)} far={Math.min(45000, 700 + 2600 * corridor + cam.y * 14)} />
        <StudioEnv warm={1.1} />
        <ambientLight intensity={0.34} color="#9db4d6" />
        <directionalLight position={[36, 70, 50]} intensity={3.0} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
          shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-camera-near={10} shadow-camera-far={220} />
        <directionalLight position={[-60, 24, -30]} intensity={0.9} color="#5ad1ff" />
        {/* ضو دافي من قدام للعدسة (الأقواس) */}
        <pointLight position={[2, LIFT_Y + 3, BLOCK.d / 2 + 6]} intensity={30 * macro} distance={20} decay={2} color="#ffe2c4" />

        <WoodTable size={320} />
        <Floor />
        <Blackboard t={t} lift={boardLift} />

        {/* الورقة / الرزمة */}
        <group position={[0, LIFT_Y * lift, 0]}>
          <group rotation={[0, 0, (Math.PI / 2) * lift]} position={[lift * (BH / 2), 0, 0]}>
            <group position={[0, 0.03, 0]}><FoldStack t={t} /></group>
          </group>

        </group>

        <Characters t={t} cam={cam} />
        {/* العدسة المكبّرة: بتطلع من حافة الرزمة */}
        {macro > 0.005 && (
          <>
            <group position={[lerp(BLOCK.w / 2, LENS[0], macro), lerp(BH / 2, LENS[1], macro), lerp(BLOCK.d / 2, LENS[2], macro)]} scale={[macro, macro, macro]}>
              <CrossSection op={Math.min(1, macro)} steal={steal} t={t} />
            </group>
            <Beam a={[BLOCK.w / 2, BH * 0.6, BLOCK.d / 2]} b={[LENS[0] - LENS_R * 0.62, LENS[1] - LENS_R * 0.78, LENS[2]]} op={macro} />
            <Beam a={[BLOCK.w / 2, BH * 0.6, BLOCK.d / 2]} b={[LENS[0] + LENS_R * 0.62, LENS[1] - LENS_R * 0.78, LENS[2]]} op={macro} />
          </>
        )}
        <ThoughtNumbers t={t} at={BRIT_AT} out={P(t, 15.85, 16.1)} />
        <Column top={top} base={BH} op={1} />

        <TissueRoll t={t} spin={spin} />
        <Strip len={strip} glowK={clamp((cam.y - 60) / 400)} />
        <RunwayLights z0={-200} z1={END_Z - 40} step={60} op={corridor} />
        <RunwayLights z0={END_Z - 100} z1={-25000} step={260} op={corridor * P(t, 36.6, 37.6)} size={9} />
        {stack12 > 0.01 && <TissueStack position={[ROLL.x, 0, END_Z - 8]} grow={stack12} />}

        <CloudField count={70} seed={8} area={[2600, 140, 2600]} center={[0, 560, 0]} size={[140, 360]} opacity={clamp((cam.y - 120) / 300) * (1 - space * 0.9)} tint="#dfe9ff" />
        <Stars op={space} />
        <Moon op={space} />
        <Motes t={t} period={T_END} n={70} box={[70, 30, 60]} center={[0, 0, 0]} size={0.08} op={0.4 * (1 - high)} />

{!(globalThis as any).__nopost && <PaperPost focus={charFocus(t) ?? [cam.tx, cam.ty, cam.tz]} focusRange={charFocus(t) ? 60 : lerp(lerp(7, 6, macro), 3000, Math.max(high, corridor * 0.6))} bokeh={lerp(2.0, 0.6, Math.max(high, corridor))} />}
        <FrameSync frame={frame} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
