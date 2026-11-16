import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, CamRig, Cam, Post, StudioEnv, project} from '../../three/common';
import {BRAND, H, P, W, lerp, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {Current, Eagle, Ground, Helicopter, Pole, Tower, WaterFlow, Wire, Worker, poleTops, wireAt} from './parts';
import {HouseSparrow} from './sparrow';
import {Motes} from '../popcorn/parts';

// حدود المشاهد (ثواني) — على توقيت الكلمات بالتسجيل (whisper)
export const BB = [0, 7.55, 21.5, 27.2, 38.5, 57.4];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {children}
  </ThreeCanvas>
);
const Lights: React.FC<{key1?: number}> = ({key1 = 2.6}) => (
  <>
    <StudioEnv />
    <ambientLight intensity={0.35} color="#9db4d6" />
    <directionalLight position={[-6, 9, 5]} intensity={key1} color="#ffd9b0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={10} shadow-camera-bottom={-4} shadow-bias={-0.0004} />
    <directionalLight position={[6, 3, -4]} intensity={1.0} color="#5ad1ff" />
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
/** عدّاد ضغط (2D) */
const Gauge: React.FC<{x: number; y: number; v: number; op: number; c?: string}> = ({x, y, v, op, c = BRAND.cyan}) => {
  const a = -Math.PI * 0.75 + v * Math.PI * 1.5;
  return (
    <svg width={140} height={140} style={{position: 'absolute', left: x - 70, top: y - 70, opacity: op}}>
      <circle cx={70} cy={70} r={60} fill="#0a0f18dd" stroke={c} strokeWidth={5} />
      {Array.from({length: 7}, (_, i) => { const t = -Math.PI * 0.75 + (i / 6) * Math.PI * 1.5; return <line key={i} x1={70 + Math.sin(t) * 46} y1={70 - Math.cos(t) * 46} x2={70 + Math.sin(t) * 56} y2={70 - Math.cos(t) * 56} stroke="#ffffff88" strokeWidth={3} />; })}
      <line x1={70} y1={70} x2={70 + Math.sin(a) * 44} y2={70 - Math.cos(a) * 44} stroke={c} strokeWidth={6} strokeLinecap="round" />
      <circle cx={70} cy={70} r={7} fill={c} />
    </svg>
  );
};

// خط الأعمدة (للمشاهد A وC وD)
const SPREAD = 1.0;
const P1 = poleTops(-6, 0, SPREAD), P2 = poleTops(6, 0, SPREAD);
const SAG = 0.5;
const MID = wireAt(P1[1], P2[1], SAG, 0.5); // نص السلك الأوسط (مكان العصفور)
const Lines: React.FC<{t: number; current?: number; glass?: number; hot?: number[]}> = ({t, current = 0, glass = 0, hot = []}) => (
  <>
    <Pole x={-6} z={0} spread={SPREAD} />
    <Pole x={6} z={0} spread={SPREAD} />
    <Pole x={18} z={0} spread={SPREAD} />
    {[0, 1, 2].map((k) => (
      <React.Fragment key={k}>
        <Wire a={P1[k]} b={P2[k]} sag={SAG} glass={glass > 0.5 && k === 1} glowK={hot[k] ?? 0} />
        <Wire a={P2[k]} b={poleTops(18, 0, SPREAD)[k]} sag={SAG} />
        {current > 0 && <Current a={P1[k]} b={P2[k]} sag={SAG} t={t + k * 0.3} op={current * (glass > 0.5 && k === 1 ? 0 : 1)} size={0.04} speed={0.12} n={22} />}
      </React.Fragment>
    ))}
  </>
);

// =====================================================================
// A: العصفور بينزل على السلك… ومو لأن رجليه عازلة (0 → 7.55)
// =====================================================================
const camA = track({x: 3.5, y: 5.0, z: 6.5, tx: 0, ty: 5.8, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.6, y: 5.9, z: 3.2, tx: 0, ty: MID.y + 0.1, tz: 0, duration: 2.6, ease: 'power2.inOut'}, 0)
    .to(o, {x: 1.2, y: 6.0, z: 2.4, duration: 1.8, ease: 'sine.inOut'}, 2.6)
    // الرجلين على السلك
    .to(o, {x: 0.45, y: MID.y + 0.05, z: 0.75, tx: 0, ty: MID.y + 0.03, fov: 30, duration: 1.0, ease: 'expo.inOut'}, 5.3)
    .to(o, {x: 0.35, y: MID.y + 0.02, z: 0.65, duration: 1.4, ease: 'sine.inOut'}, 6.3);
});
/** مسار العصفور: جاي طاير ونازل على السلك عند ~2.4ث */
const birdPath = (t: number) => {
  const u = P(t, 0, 2.4, 'power2.out');
  return {pos: V(lerp(-3.5, MID.x, u), lerp(7.6, MID.y + 0.018, u), lerp(2.2, MID.z, u)), perch: P(t, 2.0, 2.7)};
};
export const BirdsHook: React.FC = () => {
  const t = useEpTime(0);
  const cam = camA(t);
  const b = birdPath(t);
  const volts = P(t, 4.1, 4.6);
  const myth = P(t, 6.9, 7.2);
  const pF = project(cam, [MID.x, MID.y, MID.z]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[18, 60]} />
        <CamRig cam={cam} />
        <Lights />
        <Ground />
        <Lines t={t} current={volts} />
        <group position={b.pos} rotation={[0, lerp(Math.PI / 2, 0.45, b.perch), 0]} scale={1.5}>
          <HouseSparrow t={t} fly={1 - b.perch} wireR={0.012} look={0.35 * Math.sin(Math.max(0, t - 3) * 1.4)} />
        </group>
        <Motes t={t} seed={71} center={[0, 6, 1]} box={[8, 4, 5]} color="#f2e2c8" />
        <Post focus={[b.pos.x, b.pos.y, b.pos.z]} bokeh={t < 5.3 ? 2.5 : 4} bloom={0.9} />
      </Canvas3D>
      <Chip y={800} op={volts} color={BRAND.red}><span dir="rtl" style={{fontSize: 40, fontWeight: 900, color: '#fff'}}>⚡ آلاف الفولتات</span></Chip>
      {/* "عازلة" مشطوبة */}
      <div style={{position: 'absolute', left: pF.x - 160, top: pF.y + 150, width: 320, textAlign: 'center', opacity: myth}}>
        <span dir="rtl" style={{position: 'relative', fontSize: 64, fontWeight: 900, color: BRAND.cyan, textShadow: '0 4px 24px #000d'}}>
          عازلة
          <span style={{position: 'absolute', left: -10, right: -10, top: '52%', height: 8, borderRadius: 4, background: BRAND.red, transform: `scaleX(${P(t, 7.1, 7.4)})`, transformOrigin: 'right'}} />
        </span>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// B: كأنها موية — فرق الضغط، ونفس السلك = نفس الضغط (7.55 → 21.5)
// =====================================================================
const camB = track({x: 0, y: MID.y + 0.6, z: 4.8, tx: 0, ty: MID.y + 0.1, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {z: 4.2, duration: 4.0, ease: 'sine.inOut'}, 7.55)
    // العصفور على "الأنبوب"
    .to(o, {x: 0.6, y: MID.y + 0.35, z: 1.6, tx: 0, ty: MID.y + 0.05, duration: 1.4, ease: 'power3.inOut'}, 12.6)
    .to(o, {x: 0.4, y: MID.y + 0.3, z: 1.4, duration: 3.0, ease: 'sine.inOut'}, 14.0)
    // التيار بيكمّل بالسلك
    .to(o, {x: 1.2, y: MID.y + 0.5, z: 2.6, duration: 1.6, ease: 'power2.inOut'}, 17.8);
});
export const BirdsWater: React.FC = () => {
  const t = useEpTime(7.55);
  const cam = camB(t);
  const pipe = P(t, 8.5, 9.2);
  const gauges1 = P(t, 11.1, 11.5) * (1 - P(t, 12.5, 12.8));
  const bird = P(t, 12.7, 13.3, 'back.out(1.4)');
  const gauges2 = P(t, 16.4, 16.8);
  const flow = P(t, 17.9, 18.4);
  const A = wireAt(P1[1], P2[1], SAG, 0.465), B = wireAt(P1[1], P2[1], SAG, 0.535);
  const pA = project(cam, A), pB = project(cam, B);
  const pL = project(cam, [MID.x - 0.03, MID.y - 0.02, MID.z]), pR = project(cam, [MID.x + 0.03, MID.y - 0.02, MID.z]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[16, 50]} />
        <CamRig cam={cam} />
        <Lights />
        <Ground />
        <Lines t={t} glass={pipe} />
        {pipe > 0.5 && <WaterFlow a={P1[1]} b={P2[1]} sag={SAG} t={t} r={0.07} op={pipe} n={260} />}
        {pipe > 0.5 && <Wire a={P1[1]} b={P2[1]} sag={SAG} r={0.075} glass />}
        <group position={[MID.x, MID.y + 0.075, MID.z]} rotation={[0, 0.35, 0]} scale={1.5 * bird}>
          <HouseSparrow t={t} wireR={0.05} look={0.3 * Math.sin(t * 1.2)} />
        </group>
        {flow > 0 && <Current a={P1[1]} b={P2[1]} sag={SAG} t={t} size={0.035} speed={0.1} n={30} op={flow} />}
        <Post focus={[0, MID.y, 0]} bokeh={2} bloom={0.9} />
      </Canvas3D>
      {/* فرق ضغط بين نقطتين */}
      <Gauge x={pA.x} y={pA.y - 160} v={0.85} op={gauges1} c={BRAND.orange} />
      <Gauge x={pB.x} y={pB.y - 160} v={0.25} op={gauges1} c={BRAND.cyan} />
      <Label x={pA.x} y={pA.y - 270} txt="ضغط عالي" c={BRAND.orange} op={gauges1} size={40} />
      <Label x={pB.x} y={pB.y - 270} txt="ضغط واطي" c={BRAND.cyan} op={gauges1} size={40} />
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: gauges1}}>
        <defs><marker id="fa" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill={BRAND.cyan} /></marker></defs>
        <line x1={pA.x + 40} y1={pA.y + 60} x2={pB.x - 40} y2={pB.y + 60} stroke={BRAND.cyan} strokeWidth={8} markerEnd="url(#fa)" />
      </svg>
      {/* نفس الضغط تحت الرجلين */}
      <Gauge x={pL.x - 120} y={pL.y + 170} v={0.7} op={gauges2} />
      <Gauge x={pR.x + 120} y={pR.y + 170} v={0.7} op={gauges2} />
      <Label x={(pL.x + pR.x) / 2} y={pL.y + 330} txt="=" c={BRAND.cyan} op={gauges2} size={90} />
    </AbsoluteFill>
  );
};

// =====================================================================
// C: متى ينصعق؟ سلكين، أو سلك وعمود (21.5 → 27.2)
// =====================================================================
const camC = track({x: 2.6, y: 6.6, z: 3.2, tx: 0, ty: MID.y + 0.3, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.8, y: 6.4, z: 2.8, duration: 2.2, ease: 'sine.inOut'}, 21.5)
    .to(o, {x: 1.4, y: 6.3, z: 2.2, duration: 1.6, ease: 'power2.inOut'}, 23.7)
    // العمود
    .to(o, {x: -4.2, y: 6.7, z: 3.0, tx: -6, ty: 6.1, tz: 0.6, duration: 1.2, ease: 'expo.inOut'}, 25.6);
});
export const BirdsWhen: React.FC = () => {
  const t = useEpTime(21.5);
  const cam = camC(t);
  const two = P(t, 23.9, 24.3) * (1 - P(t, 25.4, 25.7));
  const pole = P(t, 26.4, 26.8);
  // طير "تخيّلي" بجناحين مفتوحين بين سلكين (رسم توضيحي)
  const sp = wireAt(P1[1], P2[1], SAG, 0.5), sp2 = wireAt(P1[2], P2[2], SAG, 0.5);
  const near = wireAt(P1[1], P2[1], SAG, 0.04);
  const pBird = project(cam, [sp.x, sp.y + 0.1, (sp.z + sp2.z) / 2]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[16, 50]} />
        <CamRig cam={cam} />
        <Lights />
        <Ground />
        <Lines t={t} current={1} hot={[0, two, two]} />
        {/* سلكين: الطير بجناحه واصل للسلك التاني */}
        <group position={[sp.x, sp.y - 0.09, (sp.z + sp2.z) / 2]} rotation={[0, Math.PI / 2, 0]} scale={3.6 * Math.max(two, 0.001)}>
          <HouseSparrow t={0} fly={1} flap={0.12} />
        </group>
        {two > 0.01 && <Current a={V(sp.x, sp.y + 0.02, sp.z)} b={V(sp2.x, sp2.y + 0.02, sp2.z)} sag={0} t={t} n={8} color="#ff4d5e" size={0.05} speed={0.6} op={two} />}
        {/* سلك وعمود */}
        <group position={[-6, 5.95, 0.72]} rotation={[0, Math.PI / 2, 0]} scale={2.2 * Math.max(pole, 0.001)}>
          <HouseSparrow t={0} fly={1} flap={0.1} />
        </group>
        {pole > 0.01 && <Current a={V(-6, P1[2].y, 1.0)} b={V(-6, 5.97, 0.45)} sag={0} t={t} n={6} color="#ff4d5e" size={0.05} speed={0.6} op={pole} />}
        <Post focus={t < 25.6 ? [sp.x, sp.y, 0.5] : [-6, 6, 0]} bokeh={2.5} bloom={1.0} />
      </Canvas3D>
      <Label x={pBird.x} y={pBird.y + 210} txt="سلكين = خطر" c={BRAND.red} op={two} size={56} />
    </AbsoluteFill>
  );
};

// =====================================================================
// D: النسور — جناح عريض، والشركات بتبعّد الأسلاك (27.2 → 38.5)
// =====================================================================
const camD = track({x: 4.5, y: 7.4, z: 7.5, tx: 0, ty: 6.0, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 3.2, y: 6.8, z: 6.4, duration: 3.8, ease: 'sine.inOut'}, 27.2)
    // جناحها عريض
    .to(o, {x: 2.4, y: 7.6, z: 4.4, tx: 0, ty: 6.3, duration: 1.4, ease: 'power3.inOut'}, 30.8)
    // تبعيد الأسلاك
    .to(o, {x: 4.0, y: 7.8, z: 6.8, ty: 6.2, duration: 1.6, ease: 'power2.inOut'}, 32.3)
    .to(o, {x: 3.4, y: 7.4, z: 6.0, duration: 4.4, ease: 'sine.inOut'}, 34.0);
});
export const BirdsEagle: React.FC = () => {
  const t = useEpTime(27.2);
  const cam = camD(t);
  const spread = lerp(0.42, 1.25, P(t, 33.2, 34.8, 'power2.inOut'));
  const tops = poleTops(0, 0, spread);
  const fly = P(t, 29.5, 31.0, 'power2.out');
  const ePos = V(lerp(-6, 0, fly), lerp(9, 6.85, fly), lerp(3, 0, fly));
  const hot = P(t, 31.0, 31.4) * (1 - P(t, 32.6, 33.0));
  const ok = P(t, 36.3, 36.8);
  const wl = project(cam, [0, 6.6, -0.8]), wr = project(cam, [0, 6.6, 0.8]);
  const sl = project(cam, [0, 6.25, -spread]), sr = project(cam, [0, 6.25, spread]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[16, 50]} />
        <CamRig cam={cam} />
        <Lights />
        <Ground />
        <Pole x={0} z={0} spread={spread} />
        {[0, 1, 2].map((k) => (
          <React.Fragment key={k}>
            <Wire a={V(-12, tops[k].y - 0.1, tops[k].z)} b={tops[k]} sag={0.6} glowK={k > 0 ? hot : 0} />
            <Wire a={tops[k]} b={V(12, tops[k].y - 0.1, tops[k].z)} sag={0.6} glowK={k > 0 ? hot : 0} />
          </React.Fragment>
        ))}
        {fly > 0 && (
          <group position={ePos} rotation={[0, Math.PI / 2, 0]}>
            <Eagle t={t * 0.9} size={1.7} />
          </group>
        )}
        <Post focus={[ePos.x, ePos.y, ePos.z]} bokeh={2} bloom={0.9} />
      </Canvas3D>
      {/* عرض الجناح مقابل المسافة بين الأسلاك */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <g opacity={P(t, 31.0, 31.4)}>
          <line x1={wl.x} y1={wl.y - 120} x2={wr.x} y2={wr.y - 120} stroke={BRAND.orange} strokeWidth={6} />
          <line x1={wl.x} y1={wl.y - 140} x2={wl.x} y2={wl.y - 100} stroke={BRAND.orange} strokeWidth={6} />
          <line x1={wr.x} y1={wr.y - 140} x2={wr.x} y2={wr.y - 100} stroke={BRAND.orange} strokeWidth={6} />
        </g>
        <g opacity={P(t, 33.0, 33.4)}>
          <line x1={sl.x} y1={sl.y + 90} x2={sr.x} y2={sr.y + 90} stroke={ok > 0.5 ? BRAND.cyan : BRAND.red} strokeWidth={6} />
          <line x1={sl.x} y1={sl.y + 70} x2={sl.x} y2={sl.y + 110} stroke={ok > 0.5 ? BRAND.cyan : BRAND.red} strokeWidth={6} />
          <line x1={sr.x} y1={sr.y + 70} x2={sr.x} y2={sr.y + 110} stroke={ok > 0.5 ? BRAND.cyan : BRAND.red} strokeWidth={6} />
        </g>
      </svg>
      <Label x={(wl.x + wr.x) / 2} y={wl.y - 200} txt="الجناح" c={BRAND.orange} op={P(t, 31.0, 31.4)} size={48} />
      <Label x={(sl.x + sr.x) / 2} y={sl.y + 190} txt={ok > 0.5 ? 'ما يوصل ✓' : 'المسافة'} c={ok > 0.5 ? BRAND.cyan : BRAND.red} op={P(t, 33.0, 33.4)} size={48} />
    </AbsoluteFill>
  );
};

// =====================================================================
// E: العمال والهليكوبتر — نفس الضغط (38.5 → 57.4)
// =====================================================================
const TOW_H = 14;
const LINE_Y = TOW_H * 0.82 - 1.25;
const camE = track({x: 14, y: 6, z: 16, tx: 0, ty: 9, tz: 0, fov: 36, roll: 0}, (tl, o) => {
  tl.to(o, {x: 11, y: 8, z: 14, duration: 6.5, ease: 'sine.inOut'}, 38.5)
    // الهليكوبتر
    .to(o, {x: 13.5, y: LINE_Y + 2.6, z: 14.5, tx: 6.3, ty: LINE_Y + 1.9, tz: 4.4, fov: 38, duration: 1.4, ease: 'power3.inOut'}, 44.6)
    // البدلة والتوصيل
    .to(o, {x: 10.6, y: LINE_Y + 1.4, z: 11.2, tx: 6.2, ty: LINE_Y + 0.9, tz: 4.2, fov: 34, duration: 1.4, ease: 'power3.inOut'}, 47.0)
    .to(o, {x: 9.2, y: LINE_Y + 0.8, z: 9.4, duration: 2.0, ease: 'sine.inOut'}, 48.8)
    // متل الطير بالزبط
    .to(o, {x: 10.2, y: LINE_Y + 1.0, z: 10.6, tx: 5.8, ty: LINE_Y + 0.1, tz: 4.0, duration: 1.4, ease: 'power2.inOut'}, 50.9)
    .to(o, {x: 11.2, y: LINE_Y + 1.6, z: 12.0, duration: 4.6, ease: 'sine.inOut'}, 52.4);
});
export const BirdsWorkers: React.FC = () => {
  const t = useEpTime(38.5);
  const cam = camE(t);
  const heli = P(t, 44.6, 46.2, 'power2.out');
  const hPos = V(lerp(14, 6.3, heli), LINE_Y + 0.15 + lerp(4, 0, heli), 3.6 + 1.3);
  const suit = P(t, 47.1, 47.6);
  const bond = P(t, 49.0, 49.8);
  const bird = P(t, 51.6, 52.2, 'back.out(1.4)');
  const same = P(t, 53.8, 54.3);
  const A = V(-30, LINE_Y, 3.6), B = V(30, LINE_Y, 3.6);
  const wand = hPos.clone().add(V(0.15, 0.4, -0.6));
  const pW = project(cam, [hPos.x, hPos.y + 0.6, 3.0]), pB2 = project(cam, [5.2, wireAt(A, B, 0.9, 35.2 / 60).y + 0.1, 3.6]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[25, 80]} />
        <CamRig cam={cam} />
        <Lights key1={3} />
        <Ground />
        <group position={[0, 0, 0]}><Tower h={TOW_H} /></group>
        <group position={[30, 0, 0]}><Tower h={TOW_H} /></group>
        {[-3.6, 0, 3.6].map((z) => (
          <Wire key={z} a={V(-30, LINE_Y, z)} b={V(30, LINE_Y, z)} sag={0.9} r={0.035} />
        ))}
        <Current a={A} b={B} sag={0.9} t={t} n={40} size={0.06} speed={0.05} op={P(t, 41.8, 42.4)} />
        {/* الهليكوبتر ومنصة العامل */}
        <group position={hPos}>
          <group position={[0, 2.6, 0.9]}><Helicopter t={t} /></group>
          {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, 0.85, -0.45]} rotation={[0.35, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 1.85, 6]} /><meshStandardMaterial color="#8592a8" metalness={0.8} /></mesh>)}
          <mesh position={[0, -0.05, -0.6]} castShadow><boxGeometry args={[1.2, 0.06, 0.6]} /><meshStandardMaterial color="#56647b" metalness={0.7} roughness={0.4} /></mesh>
          <group position={[0, 0, -0.6]} scale={0.6}>
            <Worker arm={bond} glow={0.35 * suit + 0.65 * bond} />
          </group>
        </group>
        {bond > 0 && (
          <mesh position={wand.clone().lerp(V(hPos.x + 0.15, LINE_Y, 3.6), 0.5)}><cylinderGeometry args={[0.012, 0.012, Math.abs(wand.y - LINE_Y) + 0.05, 8]} /><meshStandardMaterial color="#ffd27a" metalness={0.8} roughness={0.3} emissive="#ffb070" emissiveIntensity={bond} /></mesh>
        )}
        {/* العصفور على نفس السلك */}
        <group position={[5.0, wireAt(A, B, 0.9, 35 / 60).y + 0.035, 3.6]} rotation={[0, 0.6, 0]} scale={3.2 * bird}>
          <HouseSparrow t={t} wireR={0.011} look={0.4 * Math.sin(t)} />
        </group>
        <Post focus={t < 45.5 ? [0, 9, 0] : [6, LINE_Y, 3.6]} bokeh={2} bloom={0.9} />
      </Canvas3D>
      <Chip y={800} op={P(t, 41.8, 42.3) * (1 - P(t, 45.3, 45.6))} color={BRAND.red}><span dir="rtl" style={{fontSize: 40, fontWeight: 900, color: '#fff'}}>⚡ ميات آلاف الفولتات</span></Chip>
      <Label x={pW.x} y={pW.y - 200} txt="بدلة موصّلة" c={BRAND.orange} op={suit * (1 - P(t, 50.8, 51.2))} size={50} />
      <Gauge x={pW.x + 90} y={pW.y + 260} v={0.7} op={same} />
      <Gauge x={pB2.x - 90} y={pB2.y + 260} v={0.7} op={same} />
      <Label x={(pW.x + pB2.x) / 2} y={pW.y + 430} txt="نفس الضغط" c={BRAND.cyan} op={same} size={54} />
    </AbsoluteFill>
  );
};

