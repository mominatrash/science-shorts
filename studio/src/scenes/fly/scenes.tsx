import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, CamRig, Cam, Post, StudioEnv, project} from '../../three/common';
import {Fly} from '../../three/Fly';
import {glow, cloudPuff} from '../../three/textures';
import {BRAND, H, P, W, clamp, lerp, rng, shake, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {CompoundEye, Hand, HumanEye, Sesame, Table} from './parts';

// حدود المشاهد (ثواني) — متزبطة على توقيت الكلمات بالتسجيل
export const FB = [0, 7.0, 27.15, 36.55, 42.1, 62.9, 69.4];

const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {children}
  </ThreeCanvas>
);

const Lights: React.FC<{key1?: number}> = ({key1 = 3}) => (
  <>
    <StudioEnv />
    <ambientLight intensity={0.35} color="#9db4d6" />
    <directionalLight position={[3, 6, 4]} intensity={key1} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
    <directionalLight position={[-5, 2, -3]} intensity={0.6} color="#5ad1ff" />
  </>
);

/** ظلال حركة رخيصة: نسخ شفافة من الإيد ورا بعض */
const HandTrail: React.FC<{at: (t: number) => [number, number, number]; t: number; dt?: number; n?: number; rot?: (t: number) => number}> = ({at, t, dt = 0.025, n = 3, rot = () => 0}) => (
  <>
    {Array.from({length: n + 1}, (_, k) => {
      const tt = t - k * dt;
      return (
        <group key={k} position={at(tt)} rotation={[0, 0, rot(tt)]}>
          <Hand opacity={k === 0 ? 1 : 0.22 / k} scale={0.72} />
        </group>
      );
    })}
  </>
);

// ============ A: الهوك — الضربة (0 → 7.0)
const camA = track({x: -2.4, y: 1.4, z: 6.0, tx: 0, ty: 0.2, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: -2.0, y: 1.1, z: 5.0, duration: 4, ease: 'sine.inOut'}, 0)
    .to(o, {x: -1.6, y: 1.6, z: 5.6, ty: 0.8, duration: 1.2, ease: 'power3.out'}, 5.2)
    .to(o, {x: -1.0, y: 1.9, z: 6.2, tx: -0.6, ty: 1.6, duration: 1.6, ease: 'sine.inOut'}, 6.0);
});
export const FlyHook: React.FC = () => {
  const t = useEpTime(0);
  const cam = camA(t);
  const sh = shake(t, [[5.3, 22]]);
  const TS = 5.3; // لحظة الضربة
  const handAt = (tt: number): [number, number, number] => {
    const q = P(tt, 3.9, TS, 'power3.in');
    return [lerp(2.6, 0.3, q), lerp(4.2, 0.05, q), lerp(-0.6, 0.0, q)];
  };
  const fly = P(t, 4.5, 5.8, 'power2.out');
  const flyPos: [number, number, number] = [lerp(0, -2.6, fly), lerp(0, 3.2, fly) + 0.25 * Math.sin(t * 9) * fly, lerp(0, -1.2, fly)];
  const dust = useMemo(() => cloudPuff(3), []);
  const q = t - TS;
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 30]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <Lights />
        <Table />
        <group position={flyPos} rotation={[0, 0.4 + fly * 1.2, fly * 0.4]} scale={0.9}>
          <Fly flap={t > 4.5 ? 1 : 0} t={t} crouch={P(t, 4.2, 4.55)} />
        </group>
        {t > 3.6 && <HandTrail at={handAt} t={Math.min(t, TS)} />}
        {q > 0 && q < 1.2 && [0, 1, 2, 3, 4, 5].map((k) => (
          <sprite key={k} position={[0.35 + Math.cos(k) * (0.4 + q * 1.4), -0.3 + q * 0.4, Math.sin(k) * (0.4 + q * 1.2)]} scale={[0.6 + q, 0.4 + q * 0.6, 1]}>
            <spriteMaterial map={dust} color="#d8c3a5" transparent opacity={Math.max(0, 0.5 - q * 0.45)} depthWrite={false} />
          </sprite>
        ))}
        <Post focus={t < 5.2 ? [0, 0, 0] : [flyPos[0], flyPos[1], flyPos[2]]} bokeh={3} bloom={0.7} aberration={q > 0 && q < 0.6 ? 0.007 * Math.exp(-q * 6) : 0} />
      </Canvas3D>
    </AbsoluteFill>
  );
};

// ============ B: العين أسرع — الوميض (7.0 → 27.15)
const camB = track({x: -1.0, y: 0.25, z: 1.6, tx: -0.3, ty: 0.05, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: -1.25, z: 1.25, duration: 4.5, ease: 'sine.inOut'}, 7.0)
    // نبعد لنشوف العينين واللمبة
    .to(o, {x: 0, y: 1.0, z: 10.5, tx: 0, ty: 0.2, tz: 0, fov: 34, duration: 1.0, ease: 'expo.inOut'}, 11.5)
    .to(o, {y: 0.9, z: 10.0, duration: 10, ease: 'sine.inOut'}, 12.5)
    .to(o, {x: 0.3, y: 1.0, z: 10.6, duration: 4, ease: 'sine.inOut'}, 22.5);
});
/** التردد اللي عم نعرضه (Hz) مع الكلام */
const freqAt = (t: number) => {
  if (t < 11.8) return 0;
  if (t < 13.4) return lerp(2, 60, P(t, 11.8, 13.4, 'power2.in'));
  if (t < 15.4) return 60;
  if (t < 18.5) return lerp(60, 90, P(t, 15.4, 17.4));
  if (t < 21.3) return lerp(90, 250, P(t, 18.5, 21.2, 'power2.inOut'));
  return 250;
};
const Wave: React.FC<{f: number; t: number; steady: boolean; color: string; x: number; y: number; label: string; sub: string; op: number}> = ({f, t, steady, color, x, y, label, sub, op}) => {
  const w = 400, h = 90;
  let d = '';
  const cycles = Math.max(1, f / 12); // كم دورة بالعرض (تمثيل)
  for (let i = 0; i <= 200; i++) {
    const u = i / 200;
    const on = steady ? 1 : Math.sin((u * cycles + t * 0.6) * Math.PI * 2) > 0 ? 1 : 0;
    d += `${i ? 'L' : 'M'}${(u * w).toFixed(1)},${(on ? 10 : h - 10).toFixed(1)}`;
  }
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, opacity: op}}>
      <div dir="rtl" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8}}>
        <span style={{fontSize: 40, fontWeight: 800, color}}>{label}</span>
        <span style={{fontSize: 30, fontWeight: 700, color: '#ffffffaa'}}>{sub}</span>
      </div>
      <svg width={w} height={h} style={{background: '#0a0f18aa', borderRadius: 12, border: '1px solid #ffffff22'}}>
        <path d={d} fill="none" stroke={color} strokeWidth={4} style={{filter: `drop-shadow(0 0 6px ${color})`}} />
      </svg>
    </div>
  );
};
export const FlyFlicker: React.FC = () => {
  const t = useEpTime(7.0);
  const cam = camB(t);
  const f = freqAt(t);
  const halo = useMemo(() => glow('#fff6dd', '#ffd27a'), []);
  // اللمبة: وميض واضح لما التردد واطي، بعدين بتصير ثابتة
  // بدون وميض حقيقي (مزعج للعين وممكن يضر ناس عندهم حساسية للضو):
  // اللمبة بتضوي بنعومة مع نبض خفيف وبطيء، والوميض نفسه بيبين بالرسم البياني والعداد بس
  const lampOn = f === 0 ? 0.15 * P(t, 10.8, 11.8) : 0.85 + 0.1 * Math.sin(t * Math.PI * 2 * 1.2);
  const wide = P(t, 11.5, 12.5);
  const humanSteady = t > 16.6;
  const bars = P(t, 22.3, 23.2, 'power3.out');
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[10, 40]} />
        <CamRig cam={cam} />
        <Lights key1={2.4} />
        {/* راس الذبانة (قريب بالأول، وبعدين على اليمين) */}
        <group position={[lerp(0, 1.5, wide), lerp(0, -0.5, wide), 0]} rotation={[0, lerp(0, -0.7, wide), 0]} scale={lerp(1, 1.9, wide)}>
          <Fly t={t} />
        </group>
        {/* عين الإنسان على اليسار */}
        <group position={[-1.5, -0.45, 0]} scale={0.7 * wide} rotation={[0, 0.5, 0]}>
          <HumanEye />
        </group>
        {/* اللمبة */}
        <group position={[0, 1.75, 0]} scale={0.8 * wide}>
          <mesh>
            <sphereGeometry args={[0.45, 32, 24]} />
            <meshBasicMaterial color={new THREE.Color('#fff2cc').multiplyScalar(0.4 + 2.6 * lampOn)} toneMapped={false} />
          </mesh>
          <sprite scale={[3 * lampOn + 0.2, 3 * lampOn + 0.2, 1]}>
            <spriteMaterial map={halo} transparent opacity={0.8 * lampOn} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
          <mesh position={[0, -0.6, 0]}>
            <cylinderGeometry args={[0.18, 0.22, 0.4, 24]} />
            <meshStandardMaterial color="#8592a8" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
        <Post focus={t < 11.5 ? [-0.45, 0.05, 0.15] : [0, 0, 0]} bokeh={t < 11.5 ? 4 : 1.5} bloom={1.1} />
      </Canvas3D>
      {/* عداد التردد */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1130, textAlign: 'center', opacity: P(t, 11.8, 12.2) * (1 - P(t, 22.2, 22.6))}}>
        <span style={{fontSize: 120, fontWeight: 900, color: '#fff', fontVariantNumeric: 'tabular-nums', textShadow: '0 6px 30px #000a'}}>{Math.round(f)}</span>
        <div dir="rtl" style={{fontSize: 38, fontWeight: 700, color: BRAND.cyan, marginTop: -16}}>ومضة بالثانية</div>
      </div>
      <Wave f={Math.min(f, 60)} t={t} steady={humanSteady} color={BRAND.cyan} x={70} y={1560} label="عينك" sub={humanSteady ? 'ضو ثابت' : `${Math.round(Math.min(f, 60))}`} op={P(t, 12.4, 12.9) * (1 - P(t, 22.2, 22.6))} />
      <Wave f={f} t={t} steady={false} color={BRAND.orange} x={610} y={1560} label="الذبانة" sub={`${Math.round(f)}`} op={P(t, 18.4, 18.9) * (1 - P(t, 22.2, 22.6))} />
      {/* المقارنة: 60 مقابل 250 */}
      <div style={{position: 'absolute', left: 140, right: 140, top: 1240, height: 520, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 120, opacity: bars}}>
        {[{v: 60, c: BRAND.cyan, l: 'عينك'}, {v: 250, c: BRAND.orange, l: 'الذبانة'}].map((b) => (
          <div key={b.l} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
            <div style={{fontSize: 56, fontWeight: 900, color: b.c}}>{b.v}</div>
            <div style={{width: 150, height: (b.v / 250) * 380 * bars, borderRadius: 18, background: `linear-gradient(${b.c}, ${b.c}55)`, boxShadow: `0 0 40px ${b.c}66`}} />
            <div dir="rtl" style={{fontSize: 40, fontWeight: 800, color: '#fff'}}>{b.l}</div>
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1000, textAlign: 'center', fontSize: 180, fontWeight: 900, color: BRAND.orange, opacity: P(t, 25.6, 26.0), transform: `scale(${lerp(1.4, 1, P(t, 25.6, 26.1, 'back.out(2)'))})`, textShadow: `0 0 50px ${BRAND.orange}88`}}>×4</div>
    </AbsoluteFill>
  );
};

// ============ C: التصوير البطيء (27.15 → 36.55)
const camC = track({x: -2.4, y: 0.6, z: 3.6, tx: 0, ty: 0.3, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: -2.0, y: 0.5, z: 3.0, duration: 5, ease: 'sine.inOut'}, 27.15)
    .to(o, {x: -3.0, y: 1.2, z: 4.6, ty: 0.8, duration: 0.6, ease: 'power2.inOut'}, 32.5)
    .to(o, {x: -1.1, y: 0.3, z: 1.7, tx: 0.9, ty: 1.2, tz: 0.3, fov: 42, duration: 0.8, ease: 'power2.inOut'}, 34.3);
});
const HexOverlay: React.FC<{op: number}> = ({op}) => {
  // فسيفساء سداسية خفيفة (كأنك عم تشوف من عين الذبانة)
  const pat = useMemo(() => {
    const r = 26, h = Math.sqrt(3) * r;
    const pts = Array.from({length: 6}, (_, k) => `${(r + r * Math.cos((Math.PI / 3) * k)).toFixed(1)},${(h / 2 + r * Math.sin((Math.PI / 3) * k)).toFixed(1)}`).join(' ');
    return {r, h, pts};
  }, []);
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: op, mixBlendMode: 'screen'}}>
      <defs>
        <pattern id="hex" width={pat.r * 3} height={pat.h} patternUnits="userSpaceOnUse">
          <polygon points={pat.pts} fill="none" stroke="#ffb067" strokeWidth={1.5} opacity={0.35} />
          <polygon points={pat.pts} transform={`translate(${pat.r * 1.5},${pat.h / 2})`} fill="none" stroke="#ffb067" strokeWidth={1.5} opacity={0.35} />
          <polygon points={pat.pts} transform={`translate(${pat.r * 1.5},${-pat.h / 2})`} fill="none" stroke="#ffb067" strokeWidth={1.5} opacity={0.35} />
        </pattern>
        <radialGradient id="vg" cx="50%" cy="55%" r="65%">
          <stop offset="55%" stopColor="#000" stopOpacity={0} />
          <stop offset="100%" stopColor="#3a0d06" stopOpacity={0.85} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#hex)" />
      <rect width={W} height={H} fill="url(#vg)" />
    </svg>
  );
};
export const FlySlowMo: React.FC = () => {
  const t = useEpTime(27.15);
  const cam = camC(t);
  // الضربة: سريعة (32.8 → 33.5) وبعدين نفسها بالبطيء (34.4 →)
  const fast = t > 32.7 && t < 34.3;
  const slow = t >= 34.3;
  const handAt = (tt: number): [number, number, number] => {
    const q = fast ? 0.8 * P(tt, 32.85, 33.4, 'power3.in') : slow ? clamp((tt - 34.4) / 2.6) * 0.7 : 0;
    return [lerp(2.4, 0.45, q), lerp(2.6, 0.15, q), lerp(0.9, 0, q)];
  };
  const dust = useMemo(() => {
    const r = rng(6);
    return Array.from({length: 60}, () => ({x: (r() - 0.5) * 8, y: r() * 4, z: (r() - 0.5) * 6, s: 0.01 + r() * 0.03, v: 0.1 + r() * 0.3}));
  }, []);
  const speed = t < 28.5 ? 1 : t < 32.6 ? 0.25 : fast ? 1 : 0.25;
  const pov = P(t, 28.2, 29.0) * (1 - P(t, 32.5, 32.8)) + (slow ? P(t, 34.3, 34.7) : 0);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 30]} />
        <CamRig cam={cam} />
        <Lights />
        <Table />
        <group rotation={[0, 0.3 + (slow ? 0.25 * P(t, 35.3, 36.4) : 0), 0]}>
          <Fly t={t * speed} crouch={slow ? P(t, 35.4, 36.3) : 0} />
        </group>
        {/* غبار عالق بالهوا: بيبطّأ لما ندخل "وقت الذبانة" */}
        {dust.map((d, i) => (
          <mesh key={i} position={[d.x, (d.y + (t - 27.15) * d.v * speed) % 4, d.z]}>
            <sphereGeometry args={[d.s, 6, 4]} />
            <meshBasicMaterial color="#fff3dd" transparent opacity={0.5} />
          </mesh>
        ))}
        {(fast || slow) && <HandTrail at={handAt} t={t} dt={slow ? 0.12 : 0.02} n={slow ? 4 : 3} />}
        <Post focus={[0, 0.1, 0]} bokeh={3} bloom={0.7} />
      </Canvas3D>
      <HexOverlay op={pov * 0.9} />
      {/* شارة السرعة */}
      <div dir="ltr" style={{position: 'absolute', right: 70, top: 800, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 22px', borderRadius: 40, background: '#0a0f18cc', border: `2px solid ${slow || (t > 28.5 && t < 32.6) ? BRAND.orange : '#ffffff55'}`, opacity: P(t, 28.2, 28.6)}}>
        <span style={{width: 18, height: 18, borderRadius: 9, background: slow || (t > 28.5 && t < 32.6) ? BRAND.orange : BRAND.cyan, boxShadow: `0 0 12px ${BRAND.orange}`}} />
        <span style={{fontSize: 40, fontWeight: 900, color: '#fff', fontVariantNumeric: 'tabular-nums'}}>{fast ? '×1' : '×¼'}</span>
      </div>
      <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 1700, textAlign: 'center', fontSize: 44, fontWeight: 800, color: fast ? BRAND.cyan : BRAND.orange, opacity: fast || slow ? 1 : 0}}>{fast ? 'بعينك' : 'بعين الذبانة'}</div>
    </AbsoluteFill>
  );
};

// ============ D: آلاف العدسات (36.55 → 42.1)
const camD = track({x: -6, y: 0.8, z: 9, tx: 0, ty: 0, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: -2.6, y: 0.6, z: 5.2, duration: 2.2, ease: 'power2.inOut'}, 36.55)
    .to(o, {x: 0.3, y: 0.4, z: 2.75, tx: 0, ty: 0.2, tz: 1.9, fov: 30, duration: 2.6, ease: 'expo.inOut'}, 38.6)
    .to(o, {z: 2.55, duration: 1.2, ease: 'sine.inOut'}, 41.2);
});
export const FlyFacets: React.FC = () => {
  const t = useEpTime(36.55);
  const cam = camD(t);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[10, 40]} />
        <CamRig cam={cam} />
        <Lights key1={3.4} />
        <pointLight position={[-1, 2, 4]} intensity={20} color="#ffffff" />
        <group rotation={[0, 0.2 + (t - 36.55) * 0.05, 0]}>
          <CompoundEye count={3200} radius={2} />
        </group>
        <Post focus={[0, 0.2, 1.9]} bokeh={t > 39 ? 4 : 2} bloom={0.8} />
      </Canvas3D>
      <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 1600, textAlign: 'center', opacity: P(t, 39.8, 40.3)}}>
        <span style={{fontSize: 64, fontWeight: 900, color: BRAND.orange, textShadow: '0 6px 30px #000c'}}>آلاف العدسات</span>
      </div>
    </AbsoluteFill>
  );
};

// ============ E: تجربة 2008 — الخطة (42.1 → 62.9)
const camE = track({x: 6, y: 2.2, z: 7.5, tx: 0, ty: 0.4, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 4.6, y: 1.6, z: 5.6, duration: 4, ease: 'sine.inOut'}, 42.1)
    // ندخل بعدسة الكاميرا السريعة
    .to(o, {x: -0.6, y: 1.5, z: 5.6, tx: 0.4, ty: 0.3, tz: 0, fov: 34, duration: 1.4, ease: 'expo.inOut'}, 46.6)
    .to(o, {x: -1.0, y: 1.6, z: 5.2, duration: 8, ease: 'sine.inOut'}, 48.0)
    // نبعد ونطلع لفوق نشوف الخطة
    .to(o, {x: 0.6, y: 5.2, z: 3.6, tx: -0.6, ty: 0, tz: -0.4, fov: 36, duration: 1.2, ease: 'power3.inOut'}, 58.4);
});
export const FlyPlan: React.FC = () => {
  const t = useEpTime(42.1);
  const cam = camE(t);
  // القرص الأسود اللي بيقرّب (المحفّز بالتجربة) من اليمين/قدّام
  const loom = P(t, 48.4, 56.9, 'power2.in');
  const diskPos: [number, number, number] = [lerp(4, 1.3, loom), lerp(1.4, 0.6, loom), lerp(2.2, 0.8, loom)];
  const crouch = P(t, 55.5, 56.2, 'back.out(1.5)');
  const jump = P(t, 57.0, 58.0, 'power2.out');
  const escape = new THREE.Vector3(-1, 0, -0.6).normalize();
  const flyPos: [number, number, number] = [escape.x * 3 * jump, 1.6 * jump - 1.6 * jump * jump * 0.3, escape.z * 3 * jump];
  // الطيارة لنرجع نشوفها بالخطة (58.4+): مكانها عالمنصة مع خط
  const showPlan = t > 58.4;
  const timer = clamp((t - 48.3) / (52.4 - 48.3)) * 0.2;
  const rec = t > 46.6 && t < 58.4;
  const camBody = (
    <group position={[2.6, 0.2, 2.6]} rotation={[0, Math.PI * 0.75, 0]}>
      <mesh castShadow><boxGeometry args={[0.9, 0.6, 1.2]} /><meshStandardMaterial color="#1c2230" metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[0, 0, -0.85]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.26, 0.3, 0.6, 32]} /><meshStandardMaterial color="#0d1018" metalness={0.8} roughness={0.25} /></mesh>
      <mesh position={[0, 0, -1.16]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.22, 32]} /><meshPhysicalMaterial color="#20365a" roughness={0.05} clearcoat={1} /></mesh>
      <mesh position={[0.3, 0.35, 0.3]}><sphereGeometry args={[0.05, 12, 8]} /><meshBasicMaterial color={new THREE.Color(rec && Math.floor(t * 2) % 2 ? '#ff4d5e' : '#551a20').multiplyScalar(rec ? 2 : 1)} toneMapped={false} /></mesh>
      <mesh position={[0, -0.7, 0]}><cylinderGeometry args={[0.04, 0.04, 1.2, 8]} /><meshStandardMaterial color="#56647b" metalness={0.8} /></mesh>
    </group>
  );
  const arrowOp = P(t, 53.2, 53.7) * (1 - P(t, 58.3, 58.6));
  const ringQ = Math.max(0, ((t - 53.2) % 0.9) / 0.9);
  const pFly = project(cam, [0, 0.1, 0]);
  const pDisk = project(cam, diskPos);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[10, 40]} />
        <CamRig cam={cam} />
        <Lights />
        <Table size={30} />
        {/* المنصة */}
        <mesh position={[0, -0.32, 0]} receiveShadow castShadow><cylinderGeometry args={[0.7, 0.75, 0.18, 48]} /><meshStandardMaterial color="#c9d1dd" metalness={0.3} roughness={0.4} /></mesh>
        <group position={showPlan ? [0, 0, 0] : flyPos} rotation={[0, 0.6, 0]} scale={0.75}>
          <Fly kind="fruit" t={t} crouch={showPlan ? 0 : crouch} flap={!showPlan && t > 57.0 ? 1 : 0} />
        </group>
        {camBody}
        {/* القرص الأسود اللي بيقرّب */}
        {t > 48.3 && !showPlan && (
          <mesh position={diskPos} rotation={[0, -0.9, 0]}>
            <circleGeometry args={[0.2 + loom * 0.35, 48]} />
            <meshBasicMaterial color="#05070b" side={THREE.DoubleSide} />
          </mesh>
        )}
        {/* الخطة: طريق الهروب المحسوب (خط متقطع) + طرق عشوائية باهتة */}
        {showPlan && (
          <>
            {[[1, 0.2], [0.3, 1], [-0.2, -1]].map(([x, z], i) => (
              <mesh key={i} position={[x * 0.9, 0.02, z * 0.9]} rotation={[-Math.PI / 2, 0, Math.atan2(-z, x)]}>
                <planeGeometry args={[1.8, 0.03]} />
                <meshBasicMaterial color="#8592a8" transparent opacity={0.35 * P(t, 58.6, 59.2) * (1 - P(t, 60.0, 60.5))} />
              </mesh>
            ))}
            {Array.from({length: 12}, (_, k) => {
              const u = (k + 0.5) / 12;
              const on = P(t, 60.3 + k * 0.06, 60.5 + k * 0.06);
              return (
                <mesh key={k} position={[escape.x * 3 * u, 1.6 * u - 0.48 * u * u + 0.05, escape.z * 3 * u]}>
                  <sphereGeometry args={[0.05, 10, 8]} />
                  <meshBasicMaterial color={new THREE.Color(BRAND.cyan).multiplyScalar(2)} toneMapped={false} transparent opacity={on} />
                </mesh>
              );
            })}
          </>
        )}
        <Post focus={[0, 0, 0]} bokeh={2.5} bloom={1.0} />
      </Canvas3D>
      {/* واجهة الكاميرا السريعة */}
      <div style={{position: 'absolute', inset: 0, opacity: rec ? 1 : 0}}>
        <div style={{position: 'absolute', left: 60, top: 800, display: 'flex', alignItems: 'center', gap: 14}} dir="ltr">
          <span style={{width: 22, height: 22, borderRadius: 11, background: Math.floor(t * 2) % 2 ? BRAND.red : '#551a20'}} />
          <span style={{fontSize: 36, fontWeight: 900, color: '#fff', letterSpacing: 2}}>HIGH-SPEED</span>
        </div>
        <div dir="ltr" style={{position: 'absolute', right: 60, top: 800, fontSize: 36, fontWeight: 900, color: BRAND.orange}}>2008</div>
        {['left:40px;top:780px', 'right:40px;top:780px', 'left:40px;bottom:200px', 'right:40px;bottom:200px'].map((p, i) => {
          const st: React.CSSProperties = {position: 'absolute', width: 70, height: 70, borderColor: '#ffffffaa', borderStyle: 'solid', borderWidth: 0};
          p.split(';').forEach((kv) => { const [k, v] = kv.split(':'); (st as Record<string, string>)[k] = v; });
          if (i === 0) { st.borderTopWidth = 4; st.borderLeftWidth = 4; }
          if (i === 1) { st.borderTopWidth = 4; st.borderRightWidth = 4; }
          if (i === 2) { st.borderBottomWidth = 4; st.borderLeftWidth = 4; }
          if (i === 3) { st.borderBottomWidth = 4; st.borderRightWidth = 4; }
          return <div key={i} style={st} />;
        })}
      </div>
      {/* عداد ربع الثانية */}
      <div dir="ltr" style={{position: 'absolute', left: 0, right: 0, top: 1580, textAlign: 'center', opacity: P(t, 48.4, 48.8) * (1 - P(t, 58.2, 58.5))}}>
        <span style={{fontSize: 96, fontWeight: 900, color: timer >= 0.2 ? BRAND.orange : '#fff', fontVariantNumeric: 'tabular-nums'}}>{timer.toFixed(2)}</span>
        <span style={{fontSize: 48, fontWeight: 800, color: '#ffffffaa', marginLeft: 12}}>s</span>
      </div>
      {/* سهم الخطر + تموجات الإحساس */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: arrowOp}}>
        <defs><marker id="ah" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill={BRAND.red} /></marker></defs>
        <line x1={pDisk.x} y1={pDisk.y} x2={lerp(pDisk.x, pFly.x, 0.7)} y2={lerp(pDisk.y, pFly.y, 0.7)} stroke={BRAND.red} strokeWidth={8} markerEnd="url(#ah)" />
        <circle cx={pFly.x} cy={pFly.y} r={60 + 120 * ringQ} fill="none" stroke={BRAND.red} strokeWidth={4} opacity={1 - ringQ} />
      </svg>
      {/* "خطة" */}
      <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 1560, textAlign: 'center', opacity: P(t, 61.6, 62.0)}}>
        <span style={{display: 'inline-block', padding: '10px 40px', borderRadius: 50, background: BRAND.cyan, color: '#0a0f18', fontSize: 64, fontWeight: 900, boxShadow: `0 0 40px ${BRAND.cyan}88`, transform: `scale(${lerp(1.3, 1, P(t, 61.6, 62.1, 'back.out(2)'))})`}}>خطة</span>
      </div>
    </AbsoluteFill>
  );
};

// ============ F: مخ أصغر من حبة سمسم (62.9 → 69.4)
const camF = track({x: -1.4, y: 0.55, z: 2.3, tx: -0.3, ty: 0.05, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: -1.2, z: 2.0, duration: 2.4, ease: 'sine.inOut'}, 62.9)
    .to(o, {x: 0.8, y: 3.4, z: 8.0, tx: 0.8, ty: -0.1, tz: 0.1, fov: 34, duration: 1.4, ease: 'power3.inOut'}, 65.3)
    .to(o, {y: 3.1, z: 7.4, duration: 2.8, ease: 'sine.inOut'}, 66.7);
});
export const FlyBrain: React.FC = () => {
  const t = useEpTime(62.9);
  const cam = camF(t);
  const brain = P(t, 63.6, 64.3);
  const seed = P(t, 65.6, 66.4, 'back.out(1.6)');
  const pBrain = project(cam, [-0.33, 0.02, 0]);
  const pSeed = project(cam, [1.5, -0.1, 0.3]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 30]} />
        <CamRig cam={cam} />
        <Lights />
        <Table />
        <group rotation={[0, 0.2, 0]}>
          <Fly kind="fruit" t={t} brain={brain} />
        </group>
        {/* حبة السمسم: أطول من الذبانة كلها (حوالي 3–4 ملم) */}
        <group position={[1.5, -0.25, 0.3]} rotation={[0, -0.4, 0.1]} scale={0.85 * seed}>
          <Sesame />
        </group>
        <Post focus={t < 65.3 ? [-0.33, 0.02, 0] : [0.8, 0, 0]} bokeh={3} bloom={0.45} />
      </Canvas3D>
      <div dir="rtl" style={{position: 'absolute', left: pBrain.x - 100, top: pBrain.y - 150, width: 200, textAlign: 'center', fontSize: 40, fontWeight: 900, color: BRAND.orange, opacity: P(t, 65.4, 65.8), textShadow: '0 4px 20px #000c'}}>المخ</div>
      <div dir="rtl" style={{position: 'absolute', left: pSeed.x - 150, top: pSeed.y - 190, width: 300, textAlign: 'center', fontSize: 40, fontWeight: 900, color: '#fff', opacity: P(t, 66.6, 67.0), textShadow: '0 4px 20px #000c'}}>حبة سمسم</div>
    </AbsoluteFill>
  );
};
