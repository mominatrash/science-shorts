import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, CamRig, Post, StudioEnv, project} from '../../three/common';
import {glow} from '../../three/textures';
import {BRAND, H, P, W, clamp, lerp, shake, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {AMYG_POS, BULB_POS, Brain, Floor, GlassHead, MemoryBubble, NOSE_TIP, PerfumeBottle, PhotoFrame, Scanner, ScentTrail} from './parts';
import {Motes} from '../popcorn/parts';

// حدود المشاهد (ثواني) — على توقيت الكلمات بالتسجيل (whisper)
export const SB = [0, 4.65, 14.32, 17.86, 33.04, 41.22, 55.78, 65.9];

const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {children}
  </ThreeCanvas>
);
const Lights: React.FC<{key1?: number; warm?: number}> = ({key1 = 2.8, warm = 0}) => (
  <>
    <StudioEnv />
    <ambientLight intensity={0.3} color="#9db4d6" />
    <directionalLight position={[3, 6, 4]} intensity={key1} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-0.0004} />
    <directionalLight position={[-5, 2.5, -3]} intensity={1.0} color="#5ad1ff" />
    {warm > 0 && <pointLight position={[0, 1.5, 2.5]} intensity={6 * warm} distance={8} color="#ffb070" />}
  </>
);
const Chip: React.FC<{x?: number; y: number; right?: boolean; children: React.ReactNode; color?: string; op: number}> = ({x = 64, y, right, children, color = BRAND.orange, op}) => (
  <div dir="ltr" style={{position: 'absolute', [right ? 'right' : 'left']: x, top: y, opacity: op, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', borderRadius: 40, background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 24px ${color}44`, transform: `scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);
const Label: React.FC<{x: number; y: number; txt: string; c: string; op: number; size?: number}> = ({x, y, txt, c, op, size = 54}) => (
  <div dir="rtl" style={{position: 'absolute', left: x - 160, top: y - size * 0.7, width: 320, textAlign: 'center', fontSize: size, fontWeight: 900, color: c, opacity: op, textShadow: '0 4px 24px #000d', transform: `translateY(${(1 - op) * 20}px)`}}>{txt}</div>
);

// =====================================================================
// A: الهوك — قنينة عطر بتبخّ، والسنين بترجع لورا (0 → 4.65)
// =====================================================================
const SPRAY = new THREE.CatmullRomCurve3([new THREE.Vector3(0.05, 1.35, 0.2), new THREE.Vector3(-0.6, 1.5, 0.9), new THREE.Vector3(-1.4, 1.8, 1.4), new THREE.Vector3(-2.4, 2.3, 1.2), new THREE.Vector3(-3.4, 2.6, 0.4)]);
const camA = track({x: 1.9, y: 1.7, z: 5.6, tx: 0, ty: 0.75, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.4, y: 1.55, z: 4.8, duration: 0.9, ease: 'sine.inOut'}, 0)
    .to(o, {x: -0.3, y: 1.9, z: 5.2, tx: -1.0, ty: 1.5, tz: 0.6, fov: 34, duration: 1.6, ease: 'power3.inOut'}, 1.0)
    .to(o, {x: -1.2, y: 2.2, z: 5.6, tx: -1.7, ty: 1.8, tz: 0.8, duration: 2.0, ease: 'sine.inOut'}, 2.6);
});
export const SmellHook: React.FC = () => {
  const t = useEpTime(0);
  const cam = camA(t);
  const spray = P(t, 0.55, 1.2);
  const year = Math.round(lerp(2026, 2016, P(t, 2.0, 3.5, 'power2.inOut')));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[7, 24]} />
        <CamRig cam={cam} />
        <Lights />
        <Floor y={0} />
        <group position={[0, 0, 0]} scale={0.95}><PerfumeBottle /></group>
        <ScentTrail t={t} path={SPRAY} n={70} reveal={spray} speed={0.16} />
        <Motes t={t} seed={41} center={[-1, 1.6, 0.5]} color="#ffe2ea" />
        <Post focus={t < 1.0 ? [0, 1.0, 0] : [-1.4, 1.8, 1.2]} bokeh={3.5} bloom={0.9} />
      </Canvas3D>
      <div dir="ltr" style={{position: 'absolute', left: 0, right: 0, top: 1580, textAlign: 'center', opacity: P(t, 1.9, 2.2) * (1 - P(t, 4.3, 4.6))}}>
        <span style={{fontSize: 132, fontWeight: 900, color: year <= 2016 ? BRAND.orange : '#fff', fontVariantNumeric: 'tabular-nums', textShadow: '0 6px 30px #000a'}}>{year}</span>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// B: العطر بالشارع → بيت الجدة وأول يوم مدرسة (4.65 → 14.32)
// =====================================================================
const TRAIL = new THREE.CatmullRomCurve3([new THREE.Vector3(4.5, 1.2, -1.5), new THREE.Vector3(2.0, 1.4, 0.2), new THREE.Vector3(0.2, 1.3, 0.4), new THREE.Vector3(-1.4, 1.5, -0.2), new THREE.Vector3(-3.6, 1.7, -1.4)]);
const camB = track({x: 2.8, y: 1.6, z: 5.6, tx: 1.4, ty: 1.4, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.9, y: 1.6, z: 5.4, tx: 0.2, ty: 1.45, duration: 2.8, ease: 'sine.inOut'}, 4.65)
    .to(o, {x: -0.3, y: 1.6, z: 4.4, tx: -0.4, ty: 1.3, duration: 1.4, ease: 'power3.inOut'}, 7.5)
    .to(o, {x: 0.3, y: 1.9, z: 5.6, tx: 0.05, ty: 1.7, duration: 1.6, ease: 'power2.inOut'}, 9.6)
    .to(o, {x: 0.5, y: 2.0, z: 5.1, duration: 3.2, ease: 'sine.inOut'}, 11.3);
});
export const SmellStreet: React.FC = () => {
  const t = useEpTime(4.65);
  const cam = camB(t);
  const hb = P(t, 8.8, 9.4, 'back.out(1.8)');
  const sb = P(t, 10.2, 10.8, 'back.out(1.8)');
  const feel = P(t, 12.6, 13.4);
  const halo = useMemo(() => glow('#ffe6c8', '#ffb070'), []);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 26]} />
        <CamRig cam={cam} />
        <Lights warm={feel} />
        <Floor y={0} />
        <ScentTrail t={t} path={TRAIL} n={90} reveal={P(t, 4.8, 7.4)} speed={0.09} spread={0.25} />
        <group position={[-0.42, 1.25, 0.3]} scale={0.8 * hb} rotation={[0, 0.3, 0]}><MemoryBubble kind="house" t={t} lit={0.5 + 0.5 * feel} /></group>
        <group position={[0.48, 2.2, -0.2]} scale={0.7 * sb} rotation={[0, -0.3, 0]}><MemoryBubble kind="school" t={t + 2} lit={0.5 + 0.5 * feel} /></group>
        <sprite position={[0, 1.6, -0.5]} scale={[4.5 * feel + 0.01, 4.5 * feel + 0.01, 1]}>
          <spriteMaterial map={halo} transparent opacity={0.35 * feel} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <Motes t={t} seed={43} center={[0, 1.6, 1]} color="#ffe2ea" />
        <Post focus={t < 8.6 ? [0.2, 1.35, 0.3] : t < 10.1 ? [-0.42, 1.25, 0.3] : [0, 1.7, 0]} bokeh={3} bloom={0.9} />
      </Canvas3D>
    </AbsoluteFill>
  );
};

// =====================================================================
// C: "إيش علاقة أنفك بذكرياتك؟" — راس زجاجي ومخ (14.32 → 17.86)
// =====================================================================
const BRAIN_IN_HEAD = {pos: [0, 0.28, -0.05] as [number, number, number], s: 0.6};
const NOSE_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.0, -0.36, 1.75), NOSE_TIP.clone().add(new THREE.Vector3(0, -0.08, 0.05)), new THREE.Vector3(0, -0.18, 0.95), new THREE.Vector3(0.03, -0.02, 0.7),
  new THREE.Vector3(BULB_POS.x * 0.6, 0.28 + BULB_POS.y * 0.6, -0.05 + BULB_POS.z * 0.6),
]);
const HeadBrain: React.FC<{t: number; headOp?: number; brainOp?: number; bulb?: number; amyg?: number; hippo?: number; links?: number}> = ({t, headOp = 1, brainOp = 1, bulb = 0, amyg = 0, hippo = 0, links = 0}) => (
  <group>
    <group position={BRAIN_IN_HEAD.pos} scale={BRAIN_IN_HEAD.s}>
      <Brain op={brainOp} bulb={bulb} amyg={amyg} hippo={hippo} links={links} t={t} />
    </group>
    <GlassHead op={headOp} />
  </group>
);
const camC = track({x: 6.6, y: 0.9, z: 4.4, tx: 0, ty: 0.0, tz: 0.2, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 7.4, y: 0.8, z: 2.4, duration: 1.6, ease: 'sine.inOut'}, 14.32)
    .to(o, {x: 7.0, y: 0.6, z: 1.2, tx: 0, ty: 0.05, duration: 1.9, ease: 'sine.inOut'}, 15.9);
});
export const SmellQuestion: React.FC = () => {
  const t = useEpTime(14.32);
  const cam = camC(t);
  const line = P(t, 15.9, 16.7);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 24]} />
        <CamRig cam={cam} />
        <Lights />
        <group rotation={[0, 0, 0]}>
          <HeadBrain t={t} brainOp={0.95} bulb={line} />
          <ScentTrail t={t} path={NOSE_PATH} n={36} reveal={line} speed={0.3} spread={0.05} color="#ffb3c8" />
        </group>
        <Motes t={t} seed={45} center={[0, 0.3, 0.5]} box={[5, 4, 4]} />
        <Post focus={[0, 0.1, 0.5]} bokeh={2.5} bloom={0.9} />
      </Canvas3D>
    </AbsoluteFill>
  );
};

// =====================================================================
// D: تجربة 2004 — ريحة مقابل صورة، وجهاز الرنين (17.86 → 33.04)
// =====================================================================
const FLOOR_D = -1.85;
const camD = track({x: 4.6, y: 1.4, z: 11.0, tx: 0, ty: -0.3, tz: 0.8, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 3.2, y: 1.0, z: 10.2, duration: 4.2, ease: 'sine.inOut'}, 17.86)
    // المقارنة: ريحة ↔ صورة (قدّام السرير)
    .to(o, {x: 0, y: -0.2, z: 12.2, tx: 0, ty: -0.75, tz: 5.4, duration: 1.4, ease: 'power3.inOut'}, 22.1)
    .to(o, {x: -0.25, y: -0.2, z: 12.0, tx: -0.08, duration: 2.6, ease: 'sine.inOut'}, 23.5)
    .to(o, {x: 0.25, y: -0.25, z: 12.0, tx: 0.08, duration: 2.2, ease: 'sine.inOut'}, 26.2)
    // الرنين: السرير بيدخل
    .to(o, {x: 4.4, y: 1.5, z: 8.6, tx: 0, ty: -0.3, tz: 0.5, fov: 34, duration: 1.4, ease: 'expo.inOut'}, 29.3)
    .to(o, {x: 3.2, y: 0.9, z: 7.0, tx: 0, ty: -0.2, tz: 0, duration: 2.3, ease: 'sine.inOut'}, 30.7);
});
const Person: React.FC<{c: string}> = ({c}) => (
  <svg width={70} height={90} viewBox="0 0 70 90"><circle cx={35} cy={22} r={16} fill={c} /><path d="M8 88 Q8 48 35 46 Q62 48 62 88 Z" fill={c} /></svg>
);
export const SmellExperiment: React.FC = () => {
  const t = useEpTime(17.86);
  const cam = camD(t);
  const cmp = P(t, 22.1, 22.9);
  const bed = P(t, 29.6, 31.4, 'power2.inOut');
  const scan = P(t, 31.3, 31.9);
  const smellOn = P(t, 23.0, 23.6);
  const picOn = P(t, 27.3, 27.8);
  const SPR = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-0.58, FLOOR_D + 0.9, 5.5), new THREE.Vector3(-0.42, FLOOR_D + 1.5, 5.6), new THREE.Vector3(-0.1, FLOOR_D + 2.1, 5.4)]), []);
  const pb = project(cam, [-0.58, FLOOR_D + 0.4, 5.4]);
  const pf = project(cam, [0.6, FLOOR_D + 0.5, 5.4]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[10, 30]} />
        <CamRig cam={cam} />
        <Lights warm={0.3 * smellOn} />
        <Floor y={FLOOR_D} />
        <Scanner bed={bed} glowK={scan} />
        {/* المقارنة: قنينة عطر (يسار) وبرواز صورة (يمين) وذكرى بالنص */}
        <group position={[-0.58, FLOOR_D, 5.4]} scale={0.55 * cmp}><PerfumeBottle /></group>
        <group position={[0.6, FLOOR_D + 0.58, 5.4]} rotation={[0, -0.2, 0]} scale={0.52 * cmp}><PhotoFrame /></group>
        <mesh position={[0.6, FLOOR_D + 0.1, 5.35]} scale={cmp}><boxGeometry args={[0.36, 0.2, 0.22]} /><meshStandardMaterial color="#56647b" metalness={0.6} roughness={0.4} /></mesh>
        <group position={[0, FLOOR_D + 1.95, 5.2]} scale={0.55 * P(t, 24.7, 25.3, 'back.out(1.6)')}><MemoryBubble kind="house" t={t} lit={0.6 + 0.4 * smellOn} /></group>
        <ScentTrail t={t} path={SPR} n={40} reveal={smellOn} speed={0.18} spread={0.12} op={1 - P(t, 29.2, 29.6)} />
        <Motes t={t} seed={47} center={[0, 0, 2]} box={[8, 4, 6]} />
        <Post focus={t < 22.1 || t > 29.3 ? [0, -0.3, 0.6] : [0, FLOOR_D + 1.0, 5.4]} bokeh={2.5} bloom={0.8} />
      </Canvas3D>
      <Chip y={800} op={P(t, 18.2, 18.6) * (1 - P(t, 29.2, 29.6))}><span style={{fontSize: 44, fontWeight: 900, color: BRAND.orange}}>2004</span></Chip>
      {/* 5 مشاركات */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1560, display: 'flex', justifyContent: 'center', gap: 22, opacity: P(t, 20.9, 21.3) * (1 - P(t, 22.0, 22.4))}}>
        {[0, 1, 2, 3, 4].map((k) => (
          <div key={k} style={{transform: `scale(${1.5 * P(t, 20.95 + k * 0.08, 21.3 + k * 0.08, 'back.out(2)')})`, margin: '0 18px'}}><Person c={BRAND.orange} /></div>
        ))}
      </div>
      <Label x={pb.x} y={pb.y + 110} txt="ريحة" c={BRAND.cyan} op={smellOn * (1 - P(t, 29.2, 29.6))} />
      <Label x={pf.x} y={pf.y + 110} txt="صورة" c={BRAND.orange} op={picOn * (1 - P(t, 29.2, 29.6))} />
      {/* واجهة المسح */}
      <div style={{position: 'absolute', inset: 0, opacity: scan}}>
        <Chip y={800} right op={1} color={BRAND.cyan}><span style={{width: 18, height: 18, borderRadius: 9, background: BRAND.cyan}} /><span style={{fontSize: 38, fontWeight: 900, color: '#fff'}}>MRI</span></Chip>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// E: النتيجة — مشاعر أقوى، ومناطق الذاكرة والعاطفة (33.04 → 41.22)
// =====================================================================
const camE = track({x: -5.6, y: 2.0, z: 4.8, tx: 0, ty: -0.05, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: -4.8, y: 1.7, z: 5.4, duration: 4.0, ease: 'sine.inOut'}, 33.04)
    // نصير نشوف جوا
    .to(o, {x: -6.0, y: 0.9, z: 3.0, tx: -0.1, ty: -0.2, tz: 0, duration: 1.6, ease: 'power3.inOut'}, 37.6)
    .to(o, {x: -5.6, y: 0.8, z: 2.4, duration: 2.0, ease: 'sine.inOut'}, 39.2);
});
export const SmellResult: React.FC = () => {
  const t = useEpTime(33.04);
  const cam = camE(t);
  const xr = P(t, 37.6, 38.6);
  const hippo = P(t, 39.6, 40.1);
  const amyg = P(t, 40.2, 40.7);
  const bars = P(t, 36.1, 36.9, 'power3.out');
  const pH = project(cam, [-0.4, -0.2, -0.25], 80);
  const pA = project(cam, [-AMYG_POS.x, AMYG_POS.y, AMYG_POS.z], 80);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[9, 26]} />
        <CamRig cam={cam} offsetY={80} />
        <Lights />
        <group rotation={[0, 0.25 * Math.sin(t * 0.25), 0]}>
          <Brain op={lerp(1, 0.3, xr)} hippo={hippo} amyg={amyg} t={t} />
        </group>
        <Motes t={t} seed={49} center={[0, 0, 0]} box={[5, 4, 4]} />
        <Post focus={[0, -0.2, 0]} bokeh={2} bloom={1.0} />
      </Canvas3D>
      {/* مشاعر: ريحة مقابل صورة (رسم بياني) */}
      <div style={{position: 'absolute', left: 200, right: 200, top: 1420, height: 380, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 120, opacity: bars * (1 - P(t, 37.4, 37.8))}}>
        {[{v: 1, c: BRAND.cyan, l: 'ريحة'}, {v: 0.55, c: BRAND.orange, l: 'صورة'}].map((b) => (
          <div key={b.l} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
            <div style={{width: 140, height: 300 * b.v * bars, borderRadius: 18, background: `linear-gradient(${b.c}, ${b.c}55)`, boxShadow: `0 0 40px ${b.c}66`}} />
            <div dir="rtl" style={{fontSize: 44, fontWeight: 800, color: '#fff'}}>{b.l}</div>
          </div>
        ))}
      </div>
      <Label x={pH.x - 60} y={pH.y + 150} txt="ذاكرة" c={BRAND.cyan} op={hippo} />
      <Label x={pA.x - 40} y={pA.y - 130} txt="عاطفة" c={BRAND.red} op={amyg} />
    </AbsoluteFill>
  );
};

// =====================================================================
// F: ليش؟ — الشم مربوط بالذاكرة والمشاعر، والذكرى بترجع (41.22 → 55.78)
// =====================================================================
const camF = track({x: 7.6, y: 1.4, z: 3.4, tx: 0, ty: 0.1, tz: 0.2, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 8.0, y: 1.1, z: 1.6, duration: 2.8, ease: 'sine.inOut'}, 41.22)
    // مناطق الشم: زوم على البصلة الشمية
    .to(o, {x: 4.6, y: 0.5, z: 2.6, tx: 0, ty: 0.05, tz: 0.45, duration: 1.2, ease: 'power3.inOut'}, 44.1)
    // الروابط: نبعد شوي
    .to(o, {x: 6.0, y: 0.8, z: 2.0, tx: 0, ty: 0.1, tz: 0.1, duration: 1.3, ease: 'power2.inOut'}, 45.9)
    // الريحة داخلة من الأنف
    .to(o, {x: 6.6, y: 0.4, z: 3.8, tx: 0, ty: -0.05, tz: 0.6, duration: 1.4, ease: 'power3.inOut'}, 49.1)
    // الذكرى طالعة فوق الراس
    .to(o, {x: 8.2, y: 2.0, z: 4.0, tx: 0, ty: 0.8, tz: 0.2, fov: 34, duration: 1.6, ease: 'expo.inOut'}, 51.8);
});
export const SmellWhy: React.FC = () => {
  const t = useEpTime(41.22);
  const cam = camF(t);
  const inside = P(t, 43.9, 44.6);
  const bulb = P(t, 44.6, 45.0) + 0.6 * P(t, 49.9, 50.6);
  const links = P(t, 46.0, 46.6);
  const mem = P(t, 47.6, 48.2);
  const emo = P(t, 48.1, 48.6);
  const scent = P(t, 49.4, 51.0);
  const bub = P(t, 52.1, 52.9, 'back.out(1.6)');
  const feel = P(t, 54.2, 55.0);
  const sh = shake(t, [[52.1, 3]]);
  const halo = useMemo(() => glow('#ffe6c8', '#ffb070'), []);
  const pBulb = project(cam, [BULB_POS.x * 0.6, 0.28 + BULB_POS.y * 0.6 - 0.05, -0.05 + BULB_POS.z * 0.6]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 24]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <Lights warm={feel} />
        <HeadBrain t={t} headOp={1 - 0.4 * inside} brainOp={lerp(0.95, 0.28, inside)} bulb={Math.min(1, bulb)} hippo={mem + 0.4 * scent} amyg={emo + 0.4 * scent} links={links} />
        <ScentTrail t={t} path={NOSE_PATH} n={44} reveal={scent} speed={0.32} spread={0.05} op={1 - P(t, 52.5, 53.5)} />
        <group position={[0, 1.55, 0.1]} scale={0.8 * bub}><MemoryBubble kind="house" t={t} lit={0.4 + 0.6 * feel} /></group>
        <sprite position={[0, 1.55, -0.2]} scale={[3.2 * feel + 0.01, 3.2 * feel + 0.01, 1]}>
          <spriteMaterial map={halo} transparent opacity={0.4 * feel} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <Motes t={t} seed={51} center={[0, 0.4, 0.5]} box={[5, 4, 4]} />
        <Post focus={t < 51.8 ? [0, 0.1, 0.3] : [0, 1.2, 0.1]} bokeh={2.5} bloom={1.0} />
      </Canvas3D>
      <Label x={pBulb.x} y={pBulb.y + 120} txt="منطقة الشم" c={BRAND.orange} op={P(t, 44.7, 45.1) * (1 - P(t, 46.0, 46.4))} size={48} />
    </AbsoluteFill>
  );
};

// =====================================================================
// G: عطر قديم بيرجّع لحظة نسيتها (55.78 → 65.9)
// =====================================================================
const MIST_G = new THREE.CatmullRomCurve3([new THREE.Vector3(0.55, 1.15, 0.1), new THREE.Vector3(0.1, 1.5, 0.5), new THREE.Vector3(-0.3, 2.0, 0.6), new THREE.Vector3(-0.2, 2.6, 0.3)]);
const camG = track({x: 2.3, y: 1.5, z: 5.8, tx: 0.1, ty: 0.7, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.8, y: 1.4, z: 5.0, duration: 1.4, ease: 'sine.inOut'}, 55.78)
    .to(o, {x: 0.8, y: 2.0, z: 5.2, tx: -0.1, ty: 1.6, duration: 2.2, ease: 'power3.inOut'}, 57.2)
    .to(o, {x: 0.5, y: 2.3, z: 4.9, ty: 2.05, duration: 2.6, ease: 'sine.inOut'}, 59.6)
    // "وأنت": نبعد
    .to(o, {x: 1.2, y: 2.3, z: 7.8, tx: 0.2, ty: 1.7, fov: 34, duration: 2.8, ease: 'power2.inOut'}, 62.4);
});
export const SmellEnd: React.FC = () => {
  const t = useEpTime(55.78);
  const cam = camG(t);
  const mist = P(t, 56.9, 57.6);
  const bub = P(t, 59.7, 60.5, 'back.out(1.6)');
  const color = P(t, 60.4, 61.8);
  const second = P(t, 63.5, 64.2, 'back.out(1.6)');
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[7, 24]} />
        <CamRig cam={cam} />
        <Lights key1={lerp(1.6, 2.8, color)} warm={color} />
        <Floor y={0} />
        <group scale={0.9} rotation={[0, -0.4, 0]}>
          <group scale={[1, 1 - 0.05 * Math.sin(clamp((t - 56.9) / 0.5) * Math.PI), 1]}><PerfumeBottle vintage tint="#ffe9c9" liquid="#e9a65a" fill={0.45} /></group>
        </group>
        <ScentTrail t={t} path={MIST_G} n={50} reveal={mist} speed={0.12} spread={0.18} color="#ffd2a6" />
        <group position={[-0.2, 2.15, 0.3]} scale={0.95 * bub}><MemoryBubble kind="house" t={t} lit={color} sat={color} /></group>
        <group position={[1.4, 2.4, -0.6]} scale={0.7 * second}><MemoryBubble kind="school" t={t + 3} lit={0.8} /></group>
        <Motes t={t} seed={53} center={[0, 1.6, 0.5]} color="#ffe6cc" />
        <Post focus={t < 59.6 ? [0, 1.0, 0] : [-0.2, 2.1, 0.3]} bokeh={3} bloom={0.9} />
      </Canvas3D>
      {/* بالأول الصورة باهتة، ولما ترجع الذكرى بترجع الألوان */}
      <AbsoluteFill style={{background: '#0a0f18', mixBlendMode: 'saturation', opacity: 0.75 * (1 - color)}} />
    </AbsoluteFill>
  );
};
