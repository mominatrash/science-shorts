import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, CamRig, Cam, Post, StudioEnv, project} from '../../three/common';
import {BRAND, H, P, W, lerp, shake, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {ANT_NECK, Ant, HeldLeaf, Mannequin, RobotArm, STEP_HZ, STRIDE, Soil} from './parts';
import {Motes} from '../popcorn/parts';

// حدود المشاهد (ثواني) — على توقيت الكلمات بالتسجيل (whisper)
export const AB = [0, 8.8, 14.32, 27.0, 31.88, 42.76, 48.2, 59.82, 66.4];
const SPEED = (2 * STRIDE) / (0.5 / STEP_HZ); // سرعة المشي اللي بتطابق الخطوات

const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {children}
  </ThreeCanvas>
);
const Lights: React.FC<{key1?: number}> = ({key1 = 3}) => (
  <>
    <StudioEnv />
    <ambientLight intensity={0.32} color="#9db4d6" />
    <directionalLight position={[3, 7, 4]} intensity={key1} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-0.0004} />
    <directionalLight position={[-5, 2.5, -3]} intensity={1.0} color="#5ad1ff" />
  </>
);
const Chip: React.FC<{x?: number; y: number; right?: boolean; children: React.ReactNode; color?: string; op: number}> = ({x = 64, y, right, children, color = BRAND.orange, op}) => (
  <div dir="ltr" style={{position: 'absolute', [right ? 'right' : 'left']: x, top: y, opacity: op, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', borderRadius: 40, background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 24px ${color}44`, transform: `scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);
const Label: React.FC<{x: number; y: number; txt: string; c: string; op: number; size?: number}> = ({x, y, txt, c, op, size = 54}) => (
  <div dir="rtl" style={{position: 'absolute', left: x - 260, top: y - size * 0.7, width: 520, whiteSpace: 'nowrap', textAlign: 'center', fontSize: size, fontWeight: 900, color: c, opacity: op, textShadow: '0 4px 24px #000d', transform: `translateY(${(1 - op) * 20}px)`}}>{txt}</div>
);
const Leaf = <HeldLeaf scale={1.35} />;

/** نملة ماشية على خط x: مكانها حسب الزمن */
const walkX = (t: number, t0: number, x0: number, w = 1) => x0 + SPEED * w * (t - t0);

// =====================================================================
// A: الهوك — نملة صغيرة شايلة ورقة أكبر منها (0 → 8.8)
// =====================================================================
const camA = track({dx: 3.4, y: 1.6, z: 6.2, ty: 0.6, fov: 32}, (tl, o) => {
  tl.to(o, {dx: 2.8, y: 1.3, z: 5.4, duration: 2.5, ease: 'sine.inOut'}, 0)
    // "أكبر منها وأثقل": ننزل ونبعد نشوف الورقة كلها
    .to(o, {dx: 2.0, y: 0.7, z: 6.4, ty: 0.85, duration: 1.6, ease: 'power3.inOut'}, 4.6)
    .to(o, {dx: -0.9, y: 1.0, z: 6.0, duration: 2.6, ease: 'sine.inOut'}, 6.4);
});
export const AntHook: React.FC = () => {
  const t = useEpTime(0);
  const c = camA(t);
  const ax = walkX(t, 0, -2.2);
  const cam: Cam = {x: ax + c.dx, y: c.y, z: c.z, tx: ax + 0.2, ty: c.ty, tz: 0, fov: c.fov};
  const pTail = project(cam, [ax - 0.98, 0.15, 0.45]);
  const pHead = project(cam, [ax + 0.9, 0.15, 0.45]);
  const dim = P(t, 2.5, 2.9) * (1 - P(t, 4.4, 4.8));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[7, 22]} />
        <CamRig cam={cam} />
        <Lights />
        <Soil />
        <group position={[ax, 0, 0]}><Ant t={t} walk={1} jaw={0.15} load={Leaf} /></group>
        <Motes t={t} seed={61} center={[ax, 1.2, 0.6]} box={[6, 3, 4]} color="#f2e2c8" />
        <Post focus={[ax + 0.2, 0.5, 0]} bokeh={3} bloom={0.6} />
      </Canvas3D>
      {/* خط القياس: أقل من 1 سم */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: dim}}>
        <line x1={pTail.x} y1={pTail.y + 40} x2={pHead.x} y2={pHead.y + 40} stroke={BRAND.orange} strokeWidth={5} />
        <line x1={pTail.x} y1={pTail.y + 20} x2={pTail.x} y2={pTail.y + 60} stroke={BRAND.orange} strokeWidth={5} />
        <line x1={pHead.x} y1={pHead.y + 20} x2={pHead.x} y2={pHead.y + 60} stroke={BRAND.orange} strokeWidth={5} />
      </svg>
      <Label x={(pTail.x + pHead.x) / 2} y={(pTail.y + pHead.y) / 2 + 120} txt="أقل من 1 سم" c={BRAND.orange} op={dim} size={60} />
    </AbsoluteFill>
  );
};

// =====================================================================
// A2: "كيف حشرة بهالحجم… وكيف رقبتها تتحمل؟" (8.8 → 14.32)
// =====================================================================
const camA2 = track({x: 3.4, y: 1.2, z: -4.2, tx: 0.3, ty: 0.6, tz: -0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 3.0, y: 1.1, z: -2.6, duration: 2.6, ease: 'sine.inOut'}, 8.8)
    // الرقبة
    .to(o, {x: 2.0, y: 0.85, z: -2.0, tx: 0.45, ty: 0.5, fov: 30, duration: 1.0, ease: 'power3.inOut'}, 11.6)
    .to(o, {x: 1.9, y: 0.95, z: -1.8, duration: 1.8, ease: 'sine.inOut'}, 12.6);
});
export const AntQuestion: React.FC = () => {
  const t = useEpTime(8.8);
  const cam = camA2(t);
  const neck = P(t, 11.9, 12.4);
  const pN = project(cam, ANT_NECK);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[6, 20]} />
        <CamRig cam={cam} />
        <Lights />
        <Soil seed={8} />
        <Ant t={t} walk={0} jaw={0.15} hiNeck={neck} load={Leaf} />
        <Motes t={t} seed={63} center={[0, 1.0, 0.6]} box={[4, 2.5, 3]} color="#f2e2c8" />
        <Post focus={t < 11.6 ? [0.3, 0.5, 0] : [ANT_NECK.x, ANT_NECK.y, 0]} bokeh={3} bloom={0.8} />
      </Canvas3D>
      <Label x={pN.x} y={pN.y + 150} txt="الرقبة" c={BRAND.red} op={neck} />
    </AbsoluteFill>
  );
};

// =====================================================================
// B: السر الأول — الحجم: الوزن بيقل أسرع من القوة (14.32 → 27.0)
// =====================================================================
const camB = track({x: 0.6, y: 2.4, z: 7.2, tx: 0.2, ty: 0.8, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: -0.4, y: 2.1, z: 6.6, duration: 3.6, ease: 'sine.inOut'}, 14.32)
    .to(o, {x: 0.4, y: 1.6, z: 5.4, ty: 0.55, duration: 2.0, ease: 'power3.inOut'}, 17.9)
    // النملة جنب المكعب الصغير
    .to(o, {x: 2.0, y: 0.9, z: 3.2, tx: 1.0, ty: 0.35, duration: 1.6, ease: 'power3.inOut'}, 22.0)
    .to(o, {x: 2.4, y: 1.0, z: 2.6, duration: 3.4, ease: 'sine.inOut'}, 23.6);
});
export const AntSize: React.FC = () => {
  const t = useEpTime(14.32);
  const cam = camB(t);
  const shrink = P(t, 18.1, 19.4, 'power2.inOut');
  const side = lerp(2, 0.5, shrink);
  const wOn = P(t, 18.9, 19.3), sOn = P(t, 21.1, 21.5);
  const antIn = P(t, 22.1, 22.7, 'back.out(1.6)');
  const ratio = P(t, 25.6, 26.3, 'power3.out');
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 26]} />
        <CamRig cam={cam} />
        <Lights />
        <Soil seed={11} />
        <mesh position={[-0.2, side / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[side, side, side]} />
          <meshPhysicalMaterial color="#d9b48a" roughness={0.45} clearcoat={0.5} />
        </mesh>
        <group position={[1.15, 0, 0.25]} rotation={[0, -0.5, 0]} scale={0.55 * antIn}><Ant t={t} walk={0} jaw={0.2} /></group>
        <Motes t={t} seed={65} center={[0, 1.2, 1]} box={[6, 3, 4]} color="#f2e2c8" />
        <Post focus={t < 22 ? [-0.2, side / 2, 0] : [1.1, 0.3, 0.2]} bokeh={2.5} bloom={0.6} />
      </Canvas3D>
      {/* عدادين: الحجم ÷4 ← الوزن ÷64، القوة ÷16 */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1480, display: 'flex', justifyContent: 'center', gap: 70, opacity: P(t, 18.2, 18.6) * (1 - P(t, 21.9, 22.3))}}>
        {[{l: 'الحجم', v: '÷4', c: '#ffffff', o: 1}, {l: 'الوزن', v: '÷64', c: BRAND.orange, o: wOn}, {l: 'القوة', v: '÷16', c: BRAND.cyan, o: sOn}].map((b) => (
          <div key={b.l} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: b.o, transform: `scale(${lerp(0.7, 1, b.o)})`}}>
            <span dir="ltr" style={{fontSize: 92, fontWeight: 900, color: b.c, textShadow: `0 0 30px ${b.c}66`}}>{b.v}</span>
            <span dir="rtl" style={{fontSize: 40, fontWeight: 800, color: '#ffffffcc'}}>{b.l}</span>
          </div>
        ))}
      </div>
      {/* قوة النملة بالنسبة لوزنها */}
      <div style={{position: 'absolute', left: 140, right: 140, top: 1560, opacity: P(t, 24.1, 24.5)}}>
        <div dir="rtl" style={{fontSize: 40, fontWeight: 800, color: '#fff', marginBottom: 12, textAlign: 'center'}}>القوة بالنسبة للوزن</div>
        <div style={{height: 34, borderRadius: 17, background: '#ffffff22', overflow: 'hidden', direction: 'rtl'}}>
          <div style={{height: '100%', width: `${lerp(20, 95, ratio)}%`, background: `linear-gradient(270deg, ${BRAND.cyan}, ${BRAND.orange})`, boxShadow: `0 0 30px ${BRAND.cyan}88`}} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// C: لو كبّرناها لحجم إنسان (27.0 → 31.88)
// =====================================================================
const camC = track({x: 0.9, y: 1.8, z: 9.0, tx: 0.5, ty: 0.9, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.4, y: 1.7, z: 8.6, duration: 1.4, ease: 'sine.inOut'}, 27.0)
    .to(o, {x: -0.4, y: 1.5, z: 7.8, ty: 0.8, duration: 3.4, ease: 'sine.inOut'}, 28.6);
});
export const AntGiant: React.FC = () => {
  const t = useEpTime(27.0);
  const cam = camC(t);
  const grow = P(t, 27.6, 28.6, 'power3.inOut');
  const sag = P(t, 29.5, 30.6, 'power2.inOut');
  const sh = shake(t, [[29.7, 4]]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[9, 28]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <Lights />
        <Soil seed={13} />
        <group position={[1.45, 0, -0.3]} rotation={[0, -0.2, 0]}><Mannequin /></group>
        <group position={[-0.25, 0, 0.3]} rotation={[0, 0.35, 0]} scale={lerp(0.06, 1.05, grow)}>
          <Ant t={t} walk={0} jaw={0.2} sag={sag} />
        </group>
        <Post focus={[-0.4, 0.6, 0.2]} bokeh={1.5} bloom={0.6} />
      </Canvas3D>
      <Chip y={800} right op={P(t, 28.2, 28.6)} color={BRAND.red}><span dir="rtl" style={{fontSize: 40, fontWeight: 900, color: '#fff'}}>نفس الشكل… حجم إنسان</span></Chip>
    </AbsoluteFill>
  );
};

// =====================================================================
// D: السر الثاني — الفكوك، الصدر، الرجول (31.88 → 42.76)
// =====================================================================
const camD = track({x: 3.0, y: 1.6, z: 4.6, tx: 0.15, ty: 0.45, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 2.6, y: 1.4, z: 4.4, duration: 3.2, ease: 'sine.inOut'}, 31.88)
    // الفكوك
    .to(o, {x: 2.4, y: 0.85, z: 2.2, tx: 0.75, ty: 0.42, duration: 1.2, ease: 'power3.inOut'}, 35.1)
    // الصدر
    .to(o, {x: 1.0, y: 1.5, z: 3.4, tx: 0.2, ty: 0.42, duration: 1.2, ease: 'power3.inOut'}, 37.4)
    // الرجول
    .to(o, {x: 0.8, y: 2.4, z: 4.8, tx: 0.1, ty: 0.25, duration: 1.4, ease: 'power3.inOut'}, 39.6)
    .to(o, {x: -0.2, y: 2.5, z: 4.6, duration: 1.6, ease: 'sine.inOut'}, 41.0);
});
export const AntDesign: React.FC = () => {
  const t = useEpTime(31.88);
  const cam = camD(t);
  const xr = P(t, 33.0, 33.8);
  const jaw = P(t, 35.3, 35.8), chest = P(t, 37.7, 38.2), legs = P(t, 39.8, 40.3);
  const pJ = project(cam, [0.95, 0.38, 0]);
  const pC = project(cam, [0.18, 0.5, 0]);
  const pL = project(cam, [0.15, 0.05, 0.5]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[6, 20]} />
        <CamRig cam={cam} />
        <Lights />
        <Soil seed={17} />
        <Ant t={t} walk={0} jaw={0.15 + 0.15 * Math.sin(Math.max(0, t - 35.3) * 3) * (1 - P(t, 36.6, 37))} xray={xr} hiJaw={jaw} hiChest={chest} hiLegs={legs} load={<HeldLeaf scale={1.0} />} />
        <Post focus={t < 35.1 ? [0.2, 0.4, 0] : t < 37.4 ? [0.85, 0.4, 0] : [0.2, 0.3, 0]} bokeh={2.5} bloom={1.0} />
      </Canvas3D>
      <Label x={pJ.x} y={pJ.y + 170} txt="فكوك" c={BRAND.orange} op={jaw * (1 - P(t, 37.3, 37.6))} />
      <Label x={pC.x} y={pC.y - 170} txt="صدر صلب" c={BRAND.cyan} op={chest * (1 - P(t, 39.5, 39.8))} />
      <Label x={pL.x} y={pL.y + 120} txt="6 رجول" c={BRAND.red} op={legs} />
    </AbsoluteFill>
  );
};

// =====================================================================
// E: "كل هالحمل ماسك برأسها… كيف رقبتها تتحمل؟" (42.76 → 48.2)
// =====================================================================
const camE = track({x: 3.2, y: 1.8, z: -4.0, tx: 0.4, ty: 0.75, tz: -0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 3.0, y: 1.5, z: -3.4, duration: 3.6, ease: 'sine.inOut'}, 42.76)
    .to(o, {x: 2.0, y: 1.0, z: -2.0, tx: 0.47, ty: 0.5, fov: 30, duration: 1.0, ease: 'power3.inOut'}, 46.4);
});
export const AntNeck: React.FC = () => {
  const t = useEpTime(42.76);
  const cam = camE(t);
  const weight = P(t, 44.1, 44.7);
  const neck = P(t, 46.8, 47.3);
  const pTop = project(cam, [0.95, 1.55, 0]);
  const pHead = project(cam, [0.7, 0.66, 0]);
  const pN = project(cam, ANT_NECK);
  const bob = 10 * Math.sin(t * 6) * weight;
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[6, 20]} />
        <CamRig cam={cam} />
        <Lights />
        <Soil seed={19} />
        <Ant t={t} walk={0} jaw={0.15} hiNeck={neck} load={Leaf} />
        <Post focus={[0.5, 0.5, 0]} bokeh={3} bloom={0.8} />
      </Canvas3D>
      {/* سهم الثقل: من الحمل لتحت على الراس */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: weight * (1 - P(t, 46.3, 46.6))}}>
        <defs><marker id="wa" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill={BRAND.orange} /></marker></defs>
        <line x1={pTop.x} y1={pTop.y - 40 + bob} x2={pHead.x} y2={pHead.y - 60 + bob} stroke={BRAND.orange} strokeWidth={10} markerEnd="url(#wa)" />
      </svg>
      <Label x={pTop.x + 130} y={pTop.y + 10} txt="الحمل" c={BRAND.orange} op={weight * (1 - P(t, 46.3, 46.6))} size={50} />
      <Label x={pN.x} y={pN.y + 150} txt="الرقبة" c={BRAND.red} op={neck} />
    </AbsoluteFill>
  );
};

// =====================================================================
// F: تجربة 2014 — الرقبة بتتحمل لحد 5000 ضعف (48.2 → 59.82)
// =====================================================================
const camF = track({x: 3.4, y: 2.4, z: 4.8, tx: 0.2, ty: 0.5, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 2.6, y: 2.0, z: 4.2, duration: 3.6, ease: 'sine.inOut'}, 48.2)
    // مفصل الرقبة
    .to(o, {x: 2.0, y: 1.0, z: 2.0, tx: 0.47, ty: 0.48, fov: 30, duration: 1.4, ease: 'expo.inOut'}, 51.7)
    .to(o, {x: 1.8, y: 0.95, z: 2.2, duration: 3.0, ease: 'sine.inOut'}, 53.2)
    // الرقم
    .to(o, {x: 2.6, y: 1.5, z: 3.6, tx: 0.4, ty: 0.6, duration: 1.4, ease: 'power3.out'}, 56.4);
});
export const AntLab: React.FC = () => {
  const t = useEpTime(48.2);
  const cam = camF(t);
  const neck = P(t, 51.9, 52.4);
  const n = Math.round(lerp(0, 5000, P(t, 56.6, 58.7, 'power2.out')));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 26]} />
        <CamRig cam={cam} />
        <Lights key1={3.4} />
        {/* منصة مختبر بيضا */}
        <mesh position={[0, -0.06, 0]} receiveShadow castShadow><cylinderGeometry args={[2.2, 2.3, 0.12, 64]} /><meshPhysicalMaterial color="#eef2f7" roughness={0.3} clearcoat={0.8} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.13, 0]} receiveShadow><circleGeometry args={[30, 48]} /><meshStandardMaterial color="#1a2334" roughness={0.6} /></mesh>
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.95, 2.0, 64]} /><meshBasicMaterial color={BRAND.cyan} toneMapped={false} /></mesh>
        <Ant t={t} walk={0} jaw={0.15} hiNeck={neck * (0.6 + 0.4 * Math.sin(t * 4))} />
        <Motes t={t} seed={67} center={[0, 1.2, 0.5]} box={[5, 3, 4]} />
        <Post focus={t < 51.7 ? [0.2, 0.4, 0] : [ANT_NECK.x, ANT_NECK.y, 0]} bokeh={2.5} bloom={0.9} />
      </Canvas3D>
      <Chip y={800} op={P(t, 48.7, 49.1)}><span style={{fontSize: 44, fontWeight: 900, color: BRAND.orange}}>2014</span></Chip>
      <Chip y={800} right op={P(t, 50.7, 51.1)} color={BRAND.cyan}><span style={{fontSize: 38, fontWeight: 900, color: '#fff'}}>Ohio State</span></Chip>
      <div dir="ltr" style={{position: 'absolute', left: 0, right: 0, top: 1500, textAlign: 'center', opacity: P(t, 56.5, 56.9)}}>
        <span style={{fontSize: 150, fontWeight: 900, color: n >= 5000 ? BRAND.red : '#fff', fontVariantNumeric: 'tabular-nums', textShadow: n >= 5000 ? `0 0 50px ${BRAND.red}88` : '0 6px 30px #000a'}}>×{n.toLocaleString('en-US')}</span>
        <div dir="rtl" style={{fontSize: 40, fontWeight: 800, color: '#ffffffcc', marginTop: -14}}>وزن النملة</div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// G: المهندسين والروبوتات (59.82 → 66.4)
// =====================================================================
const camG = track({x: 2.4, y: 1.4, z: 4.4, tx: 0.3, ty: 0.55, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 2.0, y: 1.3, z: 4.0, duration: 2.6, ease: 'sine.inOut'}, 59.82)
    // الروبوت ورا
    .to(o, {x: 2.4, y: 2.2, z: 8.2, tx: -0.5, ty: 1.1, fov: 34, duration: 1.8, ease: 'power3.inOut'}, 62.6)
    .to(o, {x: 2.8, y: 2.4, z: 8.8, duration: 2.2, ease: 'sine.inOut'}, 64.4);
});
export const AntRobot: React.FC = () => {
  const t = useEpTime(59.82);
  const cam = camG(t);
  const robot = P(t, 62.8, 63.6, 'back.out(1.4)');
  const grip = P(t, 64.3, 64.9);
  const neck = P(t, 62.0, 62.4) * (1 - P(t, 63.2, 63.6));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 26]} />
        <CamRig cam={cam} />
        <Lights />
        <Soil seed={23} />
        <group position={[-1.5, 0, -1.6]} rotation={[0, 0.5, 0]} scale={0.95 * robot}><RobotArm t={t} grip={grip} /></group>
        <group position={[0.1, 0, 0]}><Ant t={t} walk={0} jaw={0.15} hiNeck={neck} load={Leaf} /></group>
        <Post focus={t < 62.6 ? [0.5, 0.5, 0] : [-0.5, 1.0, -0.6]} bokeh={2.5} bloom={0.7} />
      </Canvas3D>
    </AbsoluteFill>
  );
};
