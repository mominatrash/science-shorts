import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, getInputProps} from 'remotion';
import {BrandBackground, Cam, CamRig, StudioEnv} from '../../three/common';
import {LockPost} from '../lock/post';
import {BRAND, H, P, W, clamp, lerp, rng, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {glow} from '../../three/textures';
import {Brain, GlassHead, BULB_POS} from '../smell/parts';
import {WoodTable} from '../thermos/parts';
import {AirStream, Bread, Bulb, Cell, GroundLine, Grass, Inst, Molecule, NasalSection, OlfactoryLayer, makeCells, receptorColor, sm} from './parts';

/*
 * حلقة 26 — كيف أنفك يشم؟  حدود المشاهد بالثواني (من توقيت whisper الحقيقي).
 */
export const NB = [0, 5.8, 13.1, 23.25, 27.8, 37.15, 46.15, 58.9, 64.75];

/* ---------- مسرح مشترك ---------- */

const Stage: React.FC<{
  cam: Cam; focus: [number, number, number]; range: number; bokeh?: number; children: React.ReactNode; sx?: number; sy?: number;
  fog?: [number, number]; key0?: [number, number, number]; keyI?: number; amb?: number; bloom?: number; cols?: [string, string, string]; fogColor?: string; offsetY?: number;
}> = ({cam, focus, range, bokeh = 2.2, children, sx = 0, sy = 0, fog, key0 = [6, 10, 6], keyI = 2.4, amb = 0.5, bloom = 0.85, cols, fogColor, offsetY = 170}) => {
  const dpr = (getInputProps() as {dpr?: number}).dpr ?? 1;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={dpr} shadows>
        <BrandBackground fog={fog} cols={cols} fogColor={fogColor} />
        <CamRig cam={cam} sx={sx} sy={sy} offsetY={offsetY} />
        <StudioEnv />
        <ambientLight intensity={amb} color="#9db4d6" />
        <directionalLight position={key0} intensity={keyI} color="#fff1dc" castShadow shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} />
        <directionalLight position={[-8, 3, -6]} intensity={1.1} color="#5ad1ff" />
        {children}
        <LockPost focus={focus} focusRange={range} bokeh={bokeh} bloom={bloom} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** الراس الزجاجي مع المخ جواته (نفس تركيبة حلقة 5) */
const BRAIN_IN_HEAD = {pos: [0, 0.28, -0.05] as [number, number, number], s: 0.6};
const bulbInHead = (side: 1 | -1) => new THREE.Vector3(BULB_POS.x * side * 0.6, 0.28 + BULB_POS.y * 0.6, -0.05 + BULB_POS.z * 0.6);
const HeadBrain: React.FC<{t: number; headOp?: number; brainOp?: number; bulb?: number; brain?: boolean}> = ({t, headOp = 1, brainOp = 0.55, bulb = 0, brain = true}) => (
  <group>
    {brain && (
      <group position={BRAIN_IN_HEAD.pos} scale={BRAIN_IN_HEAD.s}>
        <Brain op={brainOp} bulb={bulb} t={t} />
      </group>
    )}
    <GlassHead op={headOp} />
    {/* فتحتين الأنف */}
    {[1, -1].map((s) => (
      <mesh key={s} position={nostril(s as 1 | -1).clone().add(new THREE.Vector3(0, 0.012, -0.02))} rotation={[0.5, 0, s * 0.25]} scale={[0.05, 0.022, 0.035]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#0a1220" roughness={0.6} transparent opacity={0.75 * headOp} depthWrite={false} />
      </mesh>
    ))}
  </group>
);

/** سقف الأنف (منطقة الشم) بإحداثيات الراس */
const PATCH = new THREE.Vector3(0, -0.06, 0.72);
const nostril = (side: 1 | -1) => new THREE.Vector3(0.075 * side, -0.47, 1.28);
const INTAKE = (side: 1 | -1, from: THREE.Vector3) => new THREE.CatmullRomCurve3([
  from, nostril(side).clone().add(new THREE.Vector3(0, -0.1, 0.12)), nostril(side), new THREE.Vector3(0.06 * side, -0.32, 1.08), new THREE.Vector3(0.03 * side, -0.14, 0.86), PATCH.clone().add(new THREE.Vector3(0.02 * side, 0, 0)),
]);

/** نقط "ملايين الخلايا" على سقف الأنف */
const PatchDots: React.FC<{k: number; t: number}> = ({k, t}) => {
  const N = 900;
  const geo = useMemo(() => new THREE.SphereGeometry(0.0016, 6, 4), []);
  const ds = useMemo(() => {
    const q = rng(77);
    return Array.from({length: N}, () => {
      const a = q() * Math.PI * 2, r = Math.sqrt(q());
      return {x: Math.cos(a) * r * 0.045, z: Math.sin(a) * r * 0.09, ph: q() * 6.28, d: q()};
    });
  }, []);
  const halo = useMemo(() => glow('#ffd9a8', '#ff8a3d'), []);
  const pv = new THREE.Vector3(), qq = new THREE.Quaternion(), s = new THREE.Vector3();
  if (k < 0.01) return null;
  return (
    <group position={PATCH}>
      <Inst count={N} geo={geo} fill={(i, m) => {
        const d = ds[i];
        const on = clamp((k - d.d * 0.7) / 0.3);
        if (on <= 0) return false;
        m.compose(pv.set(d.x, 0.01 * Math.sin(t * 3 + d.ph), d.z), qq, s.setScalar(on * (0.8 + 0.4 * Math.sin(t * 4 + d.ph))));
      }}>
        <meshBasicMaterial color="#ffc27a" toneMapped={false} />
      </Inst>
      <mesh position={[0, 0.006, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.075, 0.14, 1]}>
        <circleGeometry args={[1, 48]} />
        <meshPhysicalMaterial color="#e89a8c" roughness={0.35} sheen={0.6} sheenColor="#ffd0c4" transparent opacity={0.85 * k} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <sprite position={[0, -0.01, 0]} scale={[0.2 * k, 0.2 * k, 1]}>
        <spriteMaterial map={halo} transparent opacity={0.4 * k} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
    </group>
  );
};

/* =====================================================================
 * 1) كيف أنفك يشم؟ داخل أنفك، بين عيونك… ملايين الخلايا العصبية (0 → 5.8)
 * ===================================================================== */

const cam1 = track({x: 4.4, y: 0.0, z: 1.6, tx: 0, ty: -0.25, tz: 0.55, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 3.9, y: -0.1, z: 1.9, tx: 0, ty: -0.28, tz: 0.7, fov: 32, duration: 1.3, ease: 'sine.inOut'}, 0)
    // داخل أنفك: نقرّب على الأنف من الجنب
    .to(o, {x: 1.9, y: -0.3, z: 1.7, tx: 0, ty: -0.3, tz: 1.0, fov: 28, duration: 1.2, ease: 'power2.inOut'}, 1.25)
    // بين عيونك: نفوت لجوا ونطّلع لسقف الأنف من تحت
    .to(o, {x: 0.3, y: -0.38, z: 1.0, tx: PATCH.x, ty: PATCH.y, tz: PATCH.z, fov: 30, duration: 1.6, ease: 'power2.inOut'}, 2.4)
    // ملايين الخلايا
    .to(o, {x: 0.2, y: -0.33, z: 0.95, tx: PATCH.x, ty: PATCH.y, tz: PATCH.z - 0.01, fov: 30, duration: 1.9, ease: 'sine.inOut'}, 3.9);
});

export const NoseHook: React.FC = () => {
  const t = useEpTime(NB[0]);
  const c = cam1(t);
  const from = new THREE.Vector3(0.1, -0.95, 2.1);
  const pathL = useMemo(() => INTAKE(1, from), []);
  const pathR = useMemo(() => INTAKE(-1, from.clone().setX(-0.1)), []);
  const headOp = lerp(1, 0.55, P(t, 2.4, 3.6));
  const patch = P(t, 2.9, 3.5) * 0.5 + P(t, 4.1, 5.0) * 0.5;
  return (
    <Stage cam={c} focus={t < 2.6 ? [0, -0.3, 1.1] : [PATCH.x, PATCH.y, PATCH.z]} range={lerp(1.6, 0.5, P(t, 2.4, 3.8))} bokeh={2.2}>
      <HeadBrain t={t} headOp={headOp} brainOp={0.4} bulb={0.25} brain={t < 2.5} />
      <AirStream t={t} path={pathL} n={70} seed={2} speed={0.32} spread={0.018} size={0.035} />
      <AirStream t={t} path={pathR} n={50} seed={3} speed={0.28} spread={0.018} size={0.03} />
      <PatchDots k={patch} t={t} />
    </Stage>
  );
};

/* =====================================================================
 * 2) خلايا مثل خلايا مخك… طالعة برا وتلمس الهوا… 400 نوع (5.8 → 13.1)
 * ===================================================================== */

const CELLS: Cell[] = makeCells(70, 9, 5.5, 4);
const AIR_UNDER = new THREE.CatmullRomCurve3([new THREE.Vector3(-8, -0.75, 1.2), new THREE.Vector3(-3, -0.6, 0.6), new THREE.Vector3(2, -0.7, 0.2), new THREE.Vector3(8, -0.65, -0.4)]);

const cam2 = track({x: 3.0, y: 0.3, z: 6.8, tx: 0, ty: 1.5, tz: 0, fov: 36, roll: 0}, (tl, o) => {
  // خلايا مثل خلايا مخك: من تحت لفوق، الخلية والبصلة
  tl.to(o, {x: 2.2, y: 0.6, z: 6.2, tx: 0.2, ty: 1.8, tz: 0, fov: 36, duration: 1.6, ease: 'sine.inOut'}, 5.8)
    // طالعة برا… وتلمس الهوا: ننزل للأهداب
    .to(o, {x: 1.8, y: -0.35, z: 4.4, tx: 0.4, ty: -0.25, tz: 0.4, fov: 32, duration: 1.8, ease: 'power2.inOut'}, 7.2)
    .to(o, {x: 1.2, y: -0.55, z: 3.6, tx: 0.2, ty: -0.3, tz: 0.4, fov: 30, duration: 1.2, ease: 'sine.inOut'}, 9.0)
    // كل خلية فيها حساس واحد… من 400 نوع: من تحت لفوق
    .to(o, {x: -0.4, y: -1.4, z: 3.4, tx: 0, ty: 0.1, tz: 0, fov: 40, duration: 2.0, ease: 'power2.inOut'}, 10.2)
    .to(o, {x: -0.9, y: -1.6, z: 2.9, tx: -0.2, ty: 0.15, tz: -0.2, fov: 42, duration: 1.0, ease: 'sine.inOut'}, 12.2);
});

export const NoseCells: React.FC = () => {
  const t = useEpTime(NB[1]);
  const c = cam2(t);
  // نبضة طالعة من كل الخلايا للبصلة (خلايا مثل خلايا مخك)
  const wave = (i: number) => {
    const u = t - 6.0 - CELLS[i].x * 0.04 - (i % 7) * 0.05;
    return u > 0 && u < 1.6 ? Math.sin((u / 1.6) * Math.PI) : 0;
  };
  const typeK = P(t, 10.0, 11.2) * 0.6 + P(t, 12.2, 12.9) * 0.4;
  const air = P(t, 7.6, 8.6);
  const focusY = t < 7.4 ? 1.6 : t < 10.2 ? -0.3 : 0;
  return (
    <Stage cam={c} focus={[0.2, focusY, 0.2]} range={t < 7.4 ? 4 : 1.6} bokeh={2.6} key0={[5, 9, 7]} fog={[6, 18]} fogColor="#1a2234">
      <OlfactoryLayer t={t} cells={CELLS} typeK={typeK} pulse={wave} />
      <Bulb k={0.15 + 0.6 * P(t, 6.6, 7.2) * (1 - P(t, 8.0, 8.8))} />
      <AirStream t={t} path={AIR_UNDER} n={140} seed={9} speed={0.12} spread={0.35} size={0.08} op={air} />
    </Stage>
  );
};

/* =====================================================================
 * 3) والريحة نفسها؟… قطع حقيقية من الشي نفسه… لما تشم خبز (13.1 → 23.25)
 *    وحدة = 10 سم. الخبز بالنص، والراس الزجاجي على اليمين.
 * ===================================================================== */

const HEAD3 = {pos: new THREE.Vector3(6.2, 2.7, 0.2), s: 1.9};
// الراس بيطلع لجهة الخبز (-x)
const headToWorld = (v: THREE.Vector3) => v.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2).multiplyScalar(HEAD3.s).add(HEAD3.pos);
const NOSE3 = headToWorld(nostril(1));

type Mol = {seed: number; x: number; z: number; t0: number; spin: number; drift: number};
const MOLS: Mol[] = (() => {
  const q = rng(31);
  return Array.from({length: 26}, (_, i) => ({seed: i % 7, x: (q() - 0.5) * 3, z: (q() - 0.5) * 1.2, t0: 13.4 + q() * 7.5, spin: q() * 6.28, drift: q()}));
})();
/** مكان الجزيء: بيطلع من القشرة، بعدين بيلحق تيار الهوا للأنف */
const molPos = (m: Mol, t: number) => {
  const u = t - m.t0;
  if (u < 0) return null;
  const start = new THREE.Vector3(m.x, 0.62 + 0.25 * (1 - Math.abs(m.x) / 2), m.z);
  const rise = start.clone().add(new THREE.Vector3(0.2 * Math.sin(u + m.spin), Math.min(u, 2.2) * 0.75, 0.15 * Math.cos(u * 0.8 + m.spin)));
  // بعد 18.6 كلها بتنسحب للأنف
  const pull = sm(18.6 + m.drift * 1.2, 22.2 + m.drift * 0.6, t);
  const side = new THREE.Vector3(0, 0.3 * Math.sin(m.spin) , 0.4 * Math.cos(m.spin)).multiplyScalar(1 - pull);
  return rise.lerp(NOSE3, pull * pull).add(side);
};

const cam3 = track({x: 1.4, y: 1.3, z: 4.4, tx: 0.2, ty: 0.75, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.9, y: 1.5, z: 3.8, tx: 0.0, ty: 0.95, tz: 0, fov: 28, duration: 2.6, ease: 'sine.inOut'}, 13.1)
    // قطع حقيقية من الشي نفسه: قريب جداً على جزيء طالع من القشرة
    .to(o, {x: 0.25, y: 1.75, z: 1.7, tx: 0.05, ty: 1.55, tz: 0.1, fov: 24, duration: 1.6, ease: 'power2.inOut'}, 15.5)
    // لما تشم خبز: نرجع لورا نشوف الرغيف كله
    .to(o, {x: 1.6, y: 2.4, z: 7.6, tx: 0.6, ty: 1.2, tz: 0, fov: 32, duration: 1.8, ease: 'power2.inOut'}, 17.9)
    // طارت منه… ودخلت أنفك: نلحق التيار لعند الراس
    .to(o, {x: 4.2, y: 3.2, z: 5.6, tx: 4.2, ty: 2.4, tz: 0, fov: 30, duration: 2.4, ease: 'sine.inOut'}, 19.8)
    .to(o, {x: NOSE3.x - 2.4, y: NOSE3.y + 0.7, z: NOSE3.z + 3.8, tx: NOSE3.x + 0.6, ty: NOSE3.y + 0.4, tz: NOSE3.z, fov: 32, duration: 1.2, ease: 'power2.inOut'}, 22.0);
});

export const NoseBread: React.FC = () => {
  const t = useEpTime(NB[2]);
  const c = cam3(t);
  const steam = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.7, 0), new THREE.Vector3(0.2, 1.6, 0), new THREE.Vector3(-0.1, 2.6, 0.1)]), []);
  const focus: [number, number, number] = t < 17.6 ? [0.05, 1.5, 0.1] : t < 19.8 ? [0.4, 0.9, 0] : [NOSE3.x - 0.6, NOSE3.y, NOSE3.z];
  return (
    <Stage cam={c} focus={focus} range={t < 17.6 ? 1.4 : 3.5} bokeh={1.8} key0={[-3, 9, 6]} keyI={2.6}>
      <group position={[0, 0, 0]}><WoodTable size={60} /></group>
      <Bread />
      <group position={HEAD3.pos} rotation={[0, -Math.PI / 2, 0]} scale={HEAD3.s}>
        <HeadBrain t={t} headOp={1} brainOp={0.35} bulb={0.6 * P(t, 22.4, 23.0)} />
      </group>
      {MOLS.map((m, i) => {
        const p = molPos(m, t);
        if (!p) return null;
        const grow = P(t, m.t0, m.t0 + 0.6, 'back.out(1.6)');
        const big = i === 3 ? P(t, 15.6, 16.3, 'back.out(1.4)') * (1 - P(t, 18.2, 19.0)) : 0;
        const near = 1 - sm(0.2, 0.0, p.distanceTo(NOSE3));
        const s = (0.085 + 0.06 * big + 0.04 * sm(19.5, 21.5, t)) * grow * near;
        if (s < 0.002) return null;
        return (
          <group key={i} position={i === 3 && big > 0 ? p.clone().lerp(new THREE.Vector3(0.05, 1.55, 0.1), big) : p} rotation={[t * 0.6 + m.spin, t * 0.8, m.spin]} scale={s}>
            <Molecule seed={m.seed} glowK={0.35} />
          </group>
        );
      })}
      {/* بخار خفيف دافي من الرغيف */}
      <AirStream t={t} path={steam} n={30} seed={5} speed={0.08} spread={0.6} size={0.5} color={['#fff3e0', '#ffcf9a']} op={0.18} />
    </Stage>
  );
};

/* =====================================================================
 * 4) وكل قطعة تشغّل مجموعة من الحساسات… مثل كود… ومخك يقراه (23.25 → 27.8)
 * ===================================================================== */

// الخلايا اللي بتلقط جزيء الخبز (نمط ثابت)
const HIT = new Set([3, 8, 15, 22, 29, 33, 41, 47, 52, 60, 66]);
const PATTERN = Array.from({length: 18}, (_, i) => ([1, 4, 5, 9, 12, 13, 16].includes(i) ? 1 : 0));

const cam4 = track({x: 0.8, y: -1.0, z: 3.6, tx: 0, ty: -0.2, tz: 0, fov: 38, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.4, y: -0.9, z: 3.2, tx: 0, ty: -0.1, tz: 0, fov: 38, duration: 1.4, ease: 'sine.inOut'}, 23.25)
    // مثل كود: نطلع لفوق مع الإشارات
    .to(o, {x: 0.6, y: 1.6, z: 7.2, tx: 0, ty: 1.7, tz: -0.3, fov: 36, duration: 1.8, ease: 'power2.inOut'}, 24.7)
    // ومخك يقراه: على البصلة
    .to(o, {x: 2.6, y: 0.8, z: 7.6, tx: 0, ty: 2.7, tz: -0.6, fov: 34, duration: 1.6, ease: 'power2.inOut'}, 26.0);
});

export const NoseCode: React.FC = () => {
  const t = useEpTime(NB[3]);
  const c = cam4(t);
  const hitT = (i: number) => 23.9 + (i % 5) * 0.12;
  const pulse = (i: number) => (HIT.has(CELLS[i] ? i : -1) ? P(t, hitT(i), hitT(i) + 0.35) * (0.75 + 0.25 * Math.sin(t * 8 + i)) : 0);
  // جزيئات بتوصل للأهداب
  const docks = useMemo(() => [...HIT].map((i, k) => ({i, seed: k % 7})), []);
  // إشارات طالعة على المحاور
  const sig = useMemo(() => glow('#fff1c9', '#ff8a3d'), []);
  return (
    <Stage cam={c} focus={t < 24.8 ? [0, -0.4, 0] : t < 26.2 ? [0, 1.6, 0] : [0, 3.0, -0.6]} range={2.2} bokeh={2.4} key0={[5, 9, 7]} fog={[6, 18]} fogColor="#1a2234">
      <OlfactoryLayer t={t} cells={CELLS} typeK={1} pulse={pulse} boneOp={lerp(1, 0.18, P(t, 25.4, 26.2))} />
      <Bulb k={0.15 + 0.4 * P(t, 25.6, 26.4)} pattern={PATTERN} patK={P(t, 25.9, 26.6)} />
      {docks.map(({i, seed}, k) => {
        const cell = CELLS[i];
        const a = P(t, hitT(i) - 0.9, hitT(i), 'power2.out');
        const pos = new THREE.Vector3(cell.x + (1 - a) * (k % 2 ? 1.4 : -1.4), -0.62 - (1 - a) * 0.5, cell.z + (1 - a) * 0.8);
        const op = 1 - P(t, 25.2, 25.8);
        if (op < 0.01 || t < hitT(i) - 0.9) return null;
        return (
          <group key={k} position={pos} rotation={[t + k, t * 0.7, k]} scale={0.06 * op}>
            <Molecule seed={seed} glowK={0.5} />
          </group>
        );
      })}
      {/* الإشارة طالعة من الخلايا اللي اشتغلت للبصلة */}
      {[...HIT].map((i, k) => {
        const u = clamp((t - hitT(i) - 0.3) / 1.4);
        if (u <= 0 || u >= 1) return null;
        const cell = CELLS[i];
        const y = lerp(0.95 * cell.h, 2.6, u);
        return (
          <sprite key={k} position={[cell.x * (1 - 0.6 * sm(0.7, 1, u)), y + 0.6 * sm(0.75, 1, u), cell.z * (1 - sm(0.7, 1, u)) - 0.6 * sm(0.75, 1, u)]} scale={[0.35, 0.35, 1]}>
            <spriteMaterial map={sig} transparent opacity={Math.sin(u * Math.PI)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} color={receptorColor(CELLS[i].type)} />
          </sprite>
        );
      })}
    </Stage>
  );
};

/* =====================================================================
 * 5) بس فيه شي غريب… ما يتنفس من الفتحتين بنفس القوة… جرّب الحين (27.8 → 37.15)
 * ===================================================================== */

const cam5 = track({x: 3.2, y: -0.3, z: 3.0, tx: 0, ty: -0.35, tz: 0.9, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 2.6, y: -0.6, z: 3.1, tx: 0, ty: -0.42, tz: 1.0, fov: 30, duration: 3.6, ease: 'sine.inOut'}, 27.8)
    // جرّب الحين: 3/4 من تحت، الفتحتين بوضوح
    .to(o, {x: 1.5, y: -1.3, z: 2.7, tx: 0, ty: -0.5, tz: 1.15, fov: 26, duration: 2.0, ease: 'power2.inOut'}, 31.5)
    .to(o, {x: 1.1, y: -1.35, z: 2.9, tx: 0, ty: -0.5, tz: 1.15, fov: 26, duration: 3.6, ease: 'sine.inOut'}, 33.5);
});

/** قوة الهوا بكل فتحة: يسار أقوى بالأول، وبالتجربة منبيّن كل وحدة لحالها */
export const flow5 = (t: number) => {
  const L = 1, R = 0.32;
  const onlyL = P(t, 33.2, 33.5) * (1 - P(t, 33.9, 34.2));
  const onlyR = P(t, 34.3, 34.6) * (1 - P(t, 35.0, 35.3));
  return {L: L * (1 - onlyR), R: R * (1 - onlyL)};
};

export const NoseTwo: React.FC = () => {
  const t = useEpTime(NB[4]);
  const c = cam5(t);
  const f = flow5(t);
  const mk = (side: 1 | -1) => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22 * side, -1.25, 2.1), new THREE.Vector3(0.12 * side, -0.7, 1.5), nostril(side), new THREE.Vector3(0.06 * side, -0.3, 1.05), new THREE.Vector3(0.04 * side, -0.12, 0.8),
  ]);
  const pL = useMemo(() => mk(1), []);
  const pR = useMemo(() => mk(-1), []);
  return (
    <Stage cam={c} focus={[0, -0.45, 1.25]} range={1.2} bokeh={2}>
      <HeadBrain t={t} headOp={1} brain={false} />
      <AirStream t={t} path={pL} n={90} seed={11} speed={0.22 + 0.25 * f.L} spread={0.022} size={0.045} density={0.15 + 0.85 * f.L} />
      <AirStream t={t} path={pR} n={90} seed={12} speed={0.22 + 0.25 * f.R} spread={0.022} size={0.045} density={0.15 + 0.85 * f.R} />
    </Stage>
  );
};

/* =====================================================================
 * 6) لأن داخل أنفك أنسجة تنتفخ بجهة… وكل كم ساعة يتبدلون… ليش فتحتين؟ (37.15 → 46.15)
 * ===================================================================== */

/** الانتفاخ: يسار منتفخ بالأول (الهوا يمر من اليمين)، وبيتبدلوا عند "يتبدلون" */
export const swell6 = (t: number) => {
  const sw = P(t, 41.2, 42.6, 'sine.inOut');
  return {L: lerp(0.95, 0.1, sw), R: lerp(0.1, 0.95, sw), sw};
};

const cam6 = track({x: 2.2, y: 1.0, z: 12.5, tx: 0, ty: 0.2, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.4, y: 0.6, z: 11, tx: 0, ty: 0.1, tz: 0, fov: 34, duration: 2.0, ease: 'sine.inOut'}, 37.15)
    // تنتفخ بجهة: قريب عالجهة المنتفخة
    .to(o, {x: 3.0, y: 0.4, z: 8.6, tx: 1.3, ty: 0.1, tz: 0, fov: 32, duration: 1.8, ease: 'power2.inOut'}, 38.0)
    // وتنفتح الجهة الثانية
    .to(o, {x: -2.6, y: 0.4, z: 8.8, tx: -1.3, ty: 0.1, tz: 0, fov: 32, duration: 1.6, ease: 'power2.inOut'}, 39.6)
    // كل كم ساعة يتبدلون: نرجع للوسط
    .to(o, {x: 0.0, y: 0.8, z: 11.5, tx: 0, ty: 0.2, tz: 0, fov: 34, duration: 1.6, ease: 'power2.inOut'}, 41.1)
    // ليش عندك فتحتين أصلاً؟ نبعد ونلف شوي
    .to(o, {x: -3.5, y: 3.0, z: 14.5, tx: 0, ty: 0.3, tz: 0, fov: 34, duration: 3.4, ease: 'sine.inOut'}, 42.8);
});

export const NoseTissue: React.FC = () => {
  const t = useEpTime(NB[5]);
  const c = cam6(t);
  const s = swell6(t);
  // الهوا بيمر بالممر المفتوح (لجوا الشاشة)
  const flowPath = (side: 1 | -1) => new THREE.CatmullRomCurve3([new THREE.Vector3(side * 1.0, -1.6, 3.2), new THREE.Vector3(side * 1.05, -0.4, 1.2), new THREE.Vector3(side * 1.0, 0.8, -0.6), new THREE.Vector3(side * 0.8, 1.6, -3)]);
  const pL = useMemo(() => flowPath(1), []);
  const pR = useMemo(() => flowPath(-1), []);
  const both = P(t, 44.9, 45.5);
  return (
    <Stage cam={c} focus={[0, 0, 0.3]} range={3} bokeh={1.8} key0={[4, 7, 9]} keyI={2.8}>
      <NasalSection swellL={s.L} swellR={s.R} t={t} />
      <AirStream t={t} path={pL} n={70} seed={21} speed={0.35} spread={0.28} size={0.16} density={lerp(0.15, 1, 1 - s.L) + both * 0.4} />
      <AirStream t={t} path={pR} n={70} seed={22} speed={0.35} spread={0.28} size={0.16} density={lerp(0.15, 1, 1 - s.R) + both * 0.4} />
    </Stage>
  );
};

/* =====================================================================
 * 7) تجربة الشوكولاتة بحقل ليلي (46.15 → 58.9)  — وحدة = متر
 * ===================================================================== */

const TWINE = new THREE.CatmullRomCurve3(
  [[-5, 0.4], [-3.6, -0.9], [-2.2, 0.6], [-0.8, -0.5], [0.6, 0.9], [2.0, -0.6], [3.4, 0.5], [5, -0.3]].map(([x, z]) => new THREE.Vector3(x, 0.03, z)),
  false, 'catmullrom', 0.4,
);
/** مسار متتبّع: ماشي ورا الخيط مع تمايل (بالأنف بس) */
const trackPath = (amp: number, seed: number, drift = 0) => {
  const q = rng(seed);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60, p = TWINE.getPointAt(u), tg = TWINE.getTangentAt(u);
    const nrm = new THREE.Vector3(-tg.z, 0, tg.x);
    const w = amp * Math.sin(u * 38 + q() * 0.5) + (q() - 0.5) * amp * 0.6 + drift * Math.sin(u * 7) * u;
    pts.push(p.clone().addScaledVector(nrm, w).setY(0.05));
  }
  return new THREE.CatmullRomCurve3(pts);
};

const cam7 = track({x: -6.5, y: 4.6, z: 8.5, tx: -1.5, ty: 0, tz: 0, fov: 36, roll: 0}, (tl, o) => {
  tl.to(o, {x: -5.0, y: 4.2, z: 7.6, tx: -1.2, ty: 0, tz: 0, fov: 36, duration: 3.2, ease: 'sine.inOut'}, 46.15)
    // حطوا في العشب خيط: نلحق الخيط وهو ينرسم
    .to(o, {x: 0.5, y: 6.5, z: 9.5, tx: 0, ty: 0, tz: 0, fov: 40, duration: 3.6, ease: 'power2.inOut'}, 49.2)
    // 21 منهم لحقوا الخيط: قريب ورا المسار
    .to(o, {x: 1.2, y: 2.4, z: 4.8, tx: 2.6, ty: 0, tz: 0, fov: 34, duration: 3.0, ease: 'power2.inOut'}, 52.9)
    // ولما سكروا لهم فتحة: نطلع لفوق نشوف الضياع
    .to(o, {x: 0.0, y: 9.0, z: 8.0, tx: 0, ty: 0, tz: 0.4, fov: 40, duration: 2.8, ease: 'power2.inOut'}, 55.9);
});

export const NoseField: React.FC = () => {
  const t = useEpTime(NB[6]);
  const c = cam7(t);
  const good = useMemo(() => trackPath(0.16, 3), []);
  const lost = useMemo(() => trackPath(0.75, 8, 1.8), []);
  const tw = P(t, 49.4, 52.4, 'power1.inOut');
  const g = P(t, 53.1, 56.0, 'power1.inOut');
  const l = P(t, 56.2, 58.8, 'power1.inOut');
  const choc = useMemo(() => glow('#ffcf9a', '#a3521c'), []);
  // نقطة راس المسار
  const head = (curve: THREE.CatmullRomCurve3, u: number) => curve.getPointAt(clamp(u));
  return (
    <Stage cam={c} focus={t < 52.9 ? [0, 0, 0] : t < 55.9 ? [2.6, 0, 0] : [0, 0, 0.4]} range={8} bokeh={1.4}
      key0={[-6, 12, -4]} keyI={1.2} amb={0.75} fog={[14, 40]} fogColor="#16223a" cols={['#2a3d5e', '#16233a', '#0b111c']}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#1f3a26" roughness={0.95} />
      </mesh>
      <Grass t={t} />
      {/* القمر */}
      <directionalLight position={[-8, 10, -10]} intensity={2.4} color="#b8d0ff" />
      <pointLight position={[-4, 6, -6]} intensity={30} distance={30} color="#bcd4ff" />
      {/* خيط الشوكولاتة: لونه بني ودافي، وريحته طالعة منه */}
      <GroundLine curve={TWINE} reveal={tw} r={0.025} color="#c8732e" emissive={0.9} />
      {Array.from({length: 46}, (_, i) => {
        const u = i / 45;
        if (u > tw) return null;
        const p = TWINE.getPointAt(u);
        const b = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
        return (
          <sprite key={i} position={[p.x, 0.25 + 0.15 * b, p.z]} scale={[0.9, 0.6, 1]}>
            <spriteMaterial map={choc} transparent opacity={0.12 * (0.6 + 0.4 * b)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
      {/* مسطرة 10 متر */}
      {(() => {
        const k = P(t, 51.7, 52.3) * (1 - P(t, 53.0, 53.5));
        if (k < 0.01) return null;
        return (
          <group position={[0, 0.06, 1.7]}>
            <mesh scale={[10 * k, 1, 1]}><boxGeometry args={[1, 0.03, 0.03]} /><meshBasicMaterial color={BRAND.cyan} toneMapped={false} /></mesh>
            {[-1, 1].map((s) => <mesh key={s} position={[s * 5 * k, 0.15, 0]}><boxGeometry args={[0.04, 0.3, 0.04]} /><meshBasicMaterial color={BRAND.cyan} toneMapped={false} /></mesh>)}
          </group>
        );
      })()}
      {/* مسار اللي لحقوا الخيط (سماوي) */}
      <GroundLine curve={good} reveal={g} r={0.03} color={BRAND.cyan} emissive={1.6} op={1 - P(t, 57.6, 58.4) * 0.6} />
      {g > 0.001 && g < 1 && (
        <pointLight position={head(good, g).clone().setY(0.3)} intensity={3} distance={2} color={BRAND.cyan} />
      )}
      {/* بفتحة وحدة: مسار تايه (أحمر) */}
      <GroundLine curve={lost} reveal={l} r={0.03} color={BRAND.red} emissive={1.6} />
      {l > 0.001 && l < 1 && <pointLight position={head(lost, l).clone().setY(0.3)} intensity={3} distance={2} color={BRAND.red} />}
    </Stage>
  );
};

/* =====================================================================
 * 8) لأن مخك يقارن بين الفتحتين… من أي جهة… مثل الصوت بالضبط (58.9 → النهاية)
 * ===================================================================== */

const cam8 = track({x: 1.6, y: 0.6, z: 4.4, tx: -0.6, ty: -0.2, tz: 0.8, fov: 36, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.2, y: 0.9, z: 4.2, tx: -0.7, ty: -0.2, tz: 0.9, fov: 36, duration: 2.6, ease: 'sine.inOut'}, 58.9)
    // من أي جهة: نطلع لفوق نشوف المصدر والسهم
    .to(o, {x: 0.4, y: 3.2, z: 4.0, tx: -1.0, ty: -0.4, tz: 0.9, fov: 38, duration: 2.2, ease: 'power2.inOut'}, 61.2)
    // مثل الصوت: نبعد شوي
    .to(o, {x: 0.6, y: 3.6, z: 4.6, tx: -1.0, ty: -0.4, tz: 0.8, fov: 40, duration: 2.6, ease: 'sine.inOut'}, 63.1);
});

export const NoseCompare: React.FC = () => {
  const t = useEpTime(NB[7]);
  const c = cam8(t);
  const SRC = useMemo(() => new THREE.Vector3(-1.55, -0.55, 1.5), []);
  // الريحة جاية من اليسار: الفتحة اليسار بتاخد أكتر
  const mk = (side: 1 | -1) => new THREE.CatmullRomCurve3([
    SRC.clone().add(new THREE.Vector3(0.15, 0.2, 0)), new THREE.Vector3(-0.75, -0.6, 1.55 + 0.05 * side), nostril(side).clone().add(new THREE.Vector3(0, -0.12, 0.1)), nostril(side), new THREE.Vector3(0.05 * side, -0.25, 1.0), PATCH.clone(),
  ]);
  const pL = useMemo(() => mk(-1), []);
  const pR = useMemo(() => mk(1), []);
  // إشارتين من البصلتين للمقارنة
  const cmp = P(t, 59.4, 60.4);
  const arrow = P(t, 62.3, 63.0, 'back.out(1.6)');
  const ring = useMemo(() => new THREE.TorusGeometry(1, 0.012, 8, 96), []);
  return (
    <Stage cam={c} focus={t < 61.2 ? [0, -0.1, 0.6] : [-0.9, -0.2, 0.9]} range={2.2} bokeh={1.8}>
      <HeadBrain t={t} headOp={0.9} brainOp={0.45} bulb={0.3 + 0.7 * cmp} />
      {/* المصدر: قطعة شوكولاتة */}
      <group position={SRC} rotation={[0.3, 0.6, 0.1]}>
        <mesh castShadow><boxGeometry args={[0.36, 0.08, 0.24]} /><meshPhysicalMaterial color="#4a2614" roughness={0.35} clearcoat={0.6} /></mesh>
        {[-1, 0, 1].map((k) => <mesh key={k} position={[k * 0.12, 0.045, 0]}><boxGeometry args={[0.1, 0.03, 0.2]} /><meshPhysicalMaterial color="#55301b" roughness={0.3} clearcoat={0.6} /></mesh>)}
      </group>
      <AirStream t={t} path={pL} n={80} seed={31} speed={0.25} spread={0.05} size={0.06} color={['#ffe2c2', '#c8732e']} density={1} />
      <AirStream t={t} path={pR} n={80} seed={32} speed={0.22} spread={0.05} size={0.06} color={['#ffe2c2', '#c8732e']} density={0.35} />
      {/* المقارنة: نقطتين بالبصلتين، اليسار أقوى */}
      {[-1, 1].map((s) => {
        const b = bulbInHead(s as 1 | -1);
        const k = cmp * (s < 0 ? 1 : 0.4) * (0.75 + 0.25 * Math.sin(t * 6 + s));
        return (
          <mesh key={s} position={b}>
            <sphereGeometry args={[0.035 + 0.03 * k, 16, 12]} />
            <meshBasicMaterial color={s < 0 ? BRAND.orange : '#ffcf9a'} toneMapped={false} transparent opacity={0.3 + 0.7 * k} />
          </mesh>
        );
      })}
      {/* سهم الاتجاه */}
      {arrow > 0.01 && (
        <group position={[-0.5, -0.25, 1.4]} rotation={[0, 0, Math.PI / 2]} scale={arrow * 0.8}>
          <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.03, 0.03, 0.5, 16]} /><meshBasicMaterial color={BRAND.orange} toneMapped={false} /></mesh>
          <mesh position={[0, 0.58, 0]}><coneGeometry args={[0.08, 0.18, 24]} /><meshBasicMaterial color={BRAND.orange} toneMapped={false} /></mesh>
        </group>
      )}
      {/* مثل الصوت: موجات واصلة للأذن من نفس الجهة */}
      {[0, 1, 2].map((k) => {
        const u = ((t - 63.2) * 0.7 + k / 3) % 1;
        if (t < 63.2) return null;
        const op = Math.sin(u * Math.PI) * P(t, 63.2, 63.6);
        return (
          <mesh key={k} geometry={ring} position={[SRC.x, SRC.y - 0.02, SRC.z]} rotation={[-Math.PI / 2, 0, 0]} scale={0.25 + u * 1.3}>
            <meshBasicMaterial color={BRAND.cyan} toneMapped={false} transparent opacity={op * 0.8} />
          </mesh>
        );
      })}
    </Stage>
  );
};

export const NOSE_SCENES = [NoseHook, NoseCells, NoseBread, NoseCode, NoseTwo, NoseTissue, NoseField, NoseCompare];

/* =====================================================================
 * الكفر: الراس الزجاجي من الجنب، الهوا داخل الأنف، وسقف الأنف ضاوي
 * ===================================================================== */

export const NoseCoverScene: React.FC<{t?: number}> = ({t = 2.2}) => {
  const from = new THREE.Vector3(0.1, -0.95, 2.1);
  const pathL = useMemo(() => INTAKE(1, from), []);
  const pathR = useMemo(() => INTAKE(-1, from.clone().setX(-0.1)), []);
  const cam: Cam = {x: 5.2, y: 0.25, z: 2.9, tx: 0, ty: -0.05, tz: 0.85, fov: 30, roll: 0};
  return (
    <Stage cam={cam} focus={[0, -0.25, 0.9]} range={2.2} bokeh={1.6} offsetY={360} bloom={1.0}>
      <HeadBrain t={t} headOp={1} brainOp={0.5} bulb={0.6} />
      <AirStream t={t} path={pathL} n={110} seed={2} speed={0.32} spread={0.02} size={0.04} />
      <AirStream t={t} path={pathR} n={70} seed={3} speed={0.28} spread={0.02} size={0.035} />
    </Stage>
  );
};
