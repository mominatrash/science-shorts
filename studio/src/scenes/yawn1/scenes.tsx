import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {RoundedBox} from '@react-three/drei';
import {BrandBackground, CamRig, Cam, Post, StudioEnv, project} from '../../three/common';
import {H, P, W, clamp, lerp, rng, shake, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {Hand} from '../fly/parts';
import {Pipe, Dust, MotorStrip} from '../yawn/parts';
import {Cerebrum} from '../yawn/Brain';
import {FACE, PEDESTAL_H, Pedestal, Person, PersonProps, Pup, yawn} from './people';
import settings from '../../generated/ep13_yawn1.settings.json';

// الإعدادات من البرنامج (مش ثابتة بالكود)
export const SET = settings;
const CAMS = settings.camera;
const C = {orange: settings.brand.orange, cyan: settings.brand.cyan, red: settings.brand.red, bg: [settings.brand.bg0, settings.brand.bg1, settings.brand.bg2] as [string, string, string]};

// حدود المشاهد (ثواني) — على توقيت whisper الحقيقي
// 0 هوك · 5.78 أكسجين · 12.86 فيديو · 17.98 المخ/نوتنغهام · 33.2 المقاومة · 36.7 القرب · 44.14 الكلاب · 51.92 النهاية/لوب
export const YB = [0, 5.78, 12.86, 17.98, 33.2, 36.7, 44.14, 51.92, 56.0];

type V3 = [number, number, number];
const v3 = (a: V3) => new THREE.Vector3(...a);
const rotY = (v: THREE.Vector3, a: number) => new THREE.Vector3(v.x * Math.cos(a) + v.z * Math.sin(a), v.y, -v.x * Math.sin(a) + v.z * Math.cos(a));
/** مكان التم بالعالم لشخص (موقع، دوران، حجم) */
const mouthW = (p: V3, ry: number, s = 1): V3 => {
  const m = rotY(FACE.mouth.clone().multiplyScalar(s), ry).add(v3(p));
  return [m.x, m.y, m.z];
};
const faceTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);

const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {children}
  </ThreeCanvas>
);

const Lights: React.FC<{key1?: number; rim?: number}> = ({key1 = 2.6, rim = 1}) => (
  <>
    <StudioEnv />
    <ambientLight intensity={0.33} color="#9db4d6" />
    <directionalLight position={[3, 6, 5]} intensity={key1} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-normalBias={0.02} />
    <directionalLight position={[-5, 2.5, -3]} intensity={0.9 * rim} color={C.cyan} />
    <directionalLight position={[-1, 4, -6]} intensity={1.1 * rim} color="#ffd2a8" />
  </>
);

const FX: React.FC<{focus: V3; bokeh?: number; ca?: number}> = ({focus, bokeh = 1, ca = 0}) => (
  <Post focus={focus} dof={CAMS.dof} bokeh={CAMS.bokeh * bokeh} focusRange={CAMS.focusRange} bloom={CAMS.bloom} vignette={CAMS.vignette} ao={CAMS.ao} aberration={ca} />
);

const Floor: React.FC<{y: number; color?: string; op?: number}> = ({y, color = '#162233', op = 1}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow visible={op > 0.003}>
    <circleGeometry args={[60, 64]} />
    <meshPhysicalMaterial color={color} roughness={0.38} metalness={0.15} clearcoat={0.5} clearcoatRoughness={0.35} transparent={op < 1} opacity={op} depthWrite={op >= 1} />
  </mesh>
);
/** أرضية المشاهد الكبيرة (هوك، أكسجين، مقاومة، نهاية) — نفسها عشان اللوب */
const FLE = -4.4;
const BIG = 2.2; // طول الصدر للأشخاص الكبار

/** شخص بمكان (موقع/دوران/حجم) */
const At: React.FC<{p: V3; ry?: number; s?: number; ped?: boolean; pedGlow?: number; pedRing?: string} & PersonProps> = ({p, ry = 0, s = 1, ped = false, pedGlow, pedRing, ...rest}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <Person {...rest} />
    {ped && <Pedestal glow={pedGlow} ring={pedRing} />}
  </group>
);

/** قوس عدوى بين تمّين، بينرسم تدريجياً (u من 0 لـ1) */
const Arc: React.FC<{a: V3; b: V3; u: number; h?: number; r?: number; color?: string; glow?: number; op?: number}> = ({a, b, u, h = 0.6, r = 0.02, color = C.orange, glow = 1.4, op = 1}) => {
  if (u < 0.03 || op < 0.01) return null;
  const A = v3(a), B = v3(b), M = A.clone().lerp(B, 0.5).add(new THREE.Vector3(0, h, 0));
  const pts: V3[] = [];
  const n = 16;
  for (let i = 0; i <= n; i++) {
    const k = (i / n) * u;
    const p = A.clone().multiplyScalar((1 - k) ** 2).add(M.clone().multiplyScalar(2 * k * (1 - k))).add(B.clone().multiplyScalar(k * k));
    pts.push([p.x, p.y, p.z]);
  }
  return <Pipe points={pts} r={r} color={color} glow={glow} opacity={op} />;
};

/** لافتة صغيرة فوق نقطة 3D */
const Tag: React.FC<{cam: Cam; p: V3; text: string; color?: string; op: number; dy?: number; size?: number}> = ({cam, p, text, color = '#fff', op, dy = -60, size = 42}) => {
  if (op < 0.01) return null;
  const s = project(cam, p);
  return (
    <div dir="rtl" style={{position: 'absolute', left: s.x - 200, top: s.y + dy, width: 400, textAlign: 'center', opacity: op, transform: `scale(${lerp(0.85, 1, op)})`}}>
      <span style={{display: 'inline-block', padding: '6px 22px', borderRadius: 40, background: '#0a0f18cc', border: `2px solid ${color}`, color, fontSize: size, fontWeight: 900, boxShadow: `0 0 26px ${color}55`}}>{text}</span>
    </div>
  );
};

/** شارة رقم كبير تحت الكادر */
const Badge: React.FC<{op: number; top?: number; children: React.ReactNode; color?: string}> = ({op, top = 1640, children, color = C.orange}) => (
  <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: op, transform: `scale(${lerp(1.25, 1, clamp(op * 1.2))})`}}>
    <span style={{display: 'inline-block', padding: '10px 34px', borderRadius: 26, background: '#0a0f18d9', border: `2px solid ${color}99`, color: '#fff', fontSize: 50, fontWeight: 900, boxShadow: `0 10px 40px #0008, 0 0 30px ${color}33`}}>{children}</span>
  </div>
);

const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({
  x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), tx: lerp(a.tx, b.tx, k), ty: lerp(a.ty, b.ty, k), tz: lerp(a.tz, b.tz, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll ?? 0, b.roll ?? 0, k),
});

// شاشة فيها حدا عم يتثاوب (وجه 3D بارز جوّا الشاشة)
const Screen: React.FC<{t: number; start: number; dur?: number; w?: number; h?: number; stand?: number}> = ({t, start, dur = 2.6, w = 4.0, h = 2.4, stand = 0}) => {
  const s = h * 0.21;
  const prog = clamp((t - start + 2.5) / 6);
  return (
    <group>
      <RoundedBox args={[w + 0.24, h + 0.24, 0.16]} radius={0.07} smoothness={4} castShadow>
        <meshPhysicalMaterial color="#161d29" metalness={0.7} roughness={0.3} clearcoat={0.6} />
      </RoundedBox>
      <mesh position={[0, 0, 0.085]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#1b3a57" emissive="#1e4a70" emissiveIntensity={0.85} />
      </mesh>
      <pointLight position={[0.8, 0.7, 1.8]} intensity={5} distance={4.5} color="#ffe6cc" />
      <group position={[0, h * 0.14, 0.1]} scale={[s, s, s * 0.33]}>
        <Person q={yawn(t, start, dur)} t={t} chest={false} seg={56} shirt="#5a7d9a" skin="#d39a74" hair="#241a14" seed={3} />
      </group>
      <mesh position={[-w / 2 + 0.15 + (w - 0.3) * prog * 0.5, -h / 2 + 0.12, 0.1]}>
        <boxGeometry args={[(w - 0.3) * prog, 0.04, 0.01]} />
        <meshBasicMaterial color={new THREE.Color(C.red).multiplyScalar(1.6)} toneMapped={false} />
      </mesh>
      {stand > 0 && (
        <mesh position={[0, -h / 2 - stand / 2, -0.05]} castShadow>
          <cylinderGeometry args={[0.07, 0.09, stand, 16]} />
          <meshStandardMaterial color="#56647b" metalness={0.8} roughness={0.3} />
        </mesh>
      )}
    </group>
  );
};

// ================= A: الهوك (0 → 5.78)
const PA: V3 = [-1.0, 0, 0.3], PB: V3 = [0.6, 0.3, -1.6];
const RA = 0.35, RB = -0.4;
export const camHook = track({x: -0.3, y: 0.9, z: 9.6, tx: -0.4, ty: 0.1, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.3, y: 1.0, z: 9.1, tx: 0.0, ty: 0.25, duration: 1.7, ease: 'sine.inOut'}, 1.0)
    .to(o, {x: -0.85, y: 0.3, z: 8.1, tx: -1.0, ty: 0.0, tz: 0.2, fov: 30, duration: 1.7, ease: 'expo.inOut'}, 3.3)
    .to(o, {z: 7.8, x: -0.95, duration: 1.2, ease: 'sine.inOut'}, 5.0);
});
const hookPose = (t: number) => ({
  qA: yawn(t, 0.12, 2.6) + yawn(t, 4.0, 2.3),
  qB: yawn(t, 1.72, 2.5),
  lookA: [lerp(0, -0.3, P(t, 3.3, 4.0)), lerp(0, -0.04, P(t, 3.3, 4.0))] as [number, number],
  lookB: [lerp(-0.32, 0.05, P(t, 2.3, 3.2)), 0.04] as [number, number],
  gazeB: [lerp(-0.25, 0, P(t, 2.3, 3.2)), 0] as [number, number],
});
const HookPeople: React.FC<{t: number; op?: number}> = ({t, op = 1}) => {
  const h = hookPose(t);
  return (
    <>
      <At p={PA} ry={RA} q={h.qA} t={t} look={h.lookA} skin="#d9a07e" hair="#2a1c16" shirt="#3d5a80" seed={0} opacity={op} chestLen={BIG} />
      <At p={PB} ry={RB} q={h.qB} t={t} look={h.lookB} gaze={h.gazeB} skin="#c68e6a" hair="#171111" shirt="#8a4f3a" iris="#3b2a1a" long seed={1} opacity={op} chestLen={BIG + 0.3} />
    </>
  );
};
const FOC_A: V3 = [-1.0, 0, 0.6], FOC_B: V3 = [0.6, 0.3, -1.3];
export const Yawn1Hook: React.FC = () => {
  const t = useEpTime(YB[0]);
  const cam = camHook(t);
  const arc = P(t, 1.25, 1.95, 'power2.out');
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[10, 34]} cols={C.bg} />
        <CamRig cam={cam} />
        <Lights />
        <Dust t={t} />
        <Floor y={FLE} />
        <HookPeople t={t} />
        <Arc a={mouthW(PA, RA)} b={mouthW(PB, RB)} u={arc} h={0.9} r={0.022} op={1 - P(t, 2.9, 3.4)} />
        <FX focus={t > 1.6 && t < 3.3 ? FOC_B : FOC_A} />
      </Canvas3D>
    </AbsoluteFill>
  );
};

// ================= B: الأكسجين (5.78 → 12.86)
const PO: V3 = [0.9, 0, 0];
const RO = -0.35;
const TANK: V3 = [-1.6, -4.4, 0.3];
const camOx = track({x: 0.5, y: 0.35, z: 8.4, tx: 0.75, ty: 0.0, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.3, z: 8.0, duration: 2.2, ease: 'sine.inOut'}, 5.78)
    .to(o, {x: -0.6, y: 0.9, z: 10.8, tx: -0.35, ty: -0.25, fov: 32, duration: 1.4, ease: 'power3.inOut'}, 7.95)
    .to(o, {x: -0.4, z: 10.4, duration: 1.6, ease: 'sine.inOut'}, 9.35)
    .to(o, {x: 0.5, y: 0.45, z: 8.9, tx: 0.55, ty: -0.05, fov: 30, duration: 1.5, ease: 'power3.inOut'}, 10.9);
});
const Tank: React.FC<{glow: number}> = ({glow}) => (
  <group position={TANK}>
    <mesh position={[0, 1.9, 0]} castShadow receiveShadow>
      <capsuleGeometry args={[0.42, 2.9, 12, 40]} />
      <meshPhysicalMaterial color="#e3eaee" metalness={0.55} roughness={0.25} clearcoat={0.8} />
    </mesh>
    <mesh position={[0, 3.05, 0]}>
      <cylinderGeometry args={[0.425, 0.425, 0.5, 48]} />
      <meshStandardMaterial color={C.cyan} roughness={0.35} metalness={0.3} emissive={C.cyan} emissiveIntensity={0.25 + 1.4 * glow} />
    </mesh>
    <mesh position={[0, 3.9, 0]} castShadow>
      <cylinderGeometry args={[0.12, 0.14, 0.32, 24]} />
      <meshStandardMaterial color="#b89c62" metalness={0.9} roughness={0.25} />
    </mesh>
    <mesh position={[0, 4.08, 0]} castShadow>
      <boxGeometry args={[0.26, 0.2, 0.26]} />
      <meshStandardMaterial color="#9aa6b5" metalness={0.85} roughness={0.25} />
    </mesh>
    <mesh position={[0, 4.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.16, 0.025, 10, 32]} />
      <meshStandardMaterial color={C.orange} metalness={0.6} roughness={0.35} />
    </mesh>
    <group position={[0, 4.08, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh><cylinderGeometry args={[0.12, 0.12, 0.06, 32]} /><meshStandardMaterial color="#c9d3dc" metalness={0.8} roughness={0.2} /></mesh>
      <mesh position={[0, 0.032, 0]}><cylinderGeometry args={[0.1, 0.1, 0.01, 32]} /><meshStandardMaterial color="#f5f5f0" roughness={0.5} /></mesh>
    </group>
  </group>
);
const TUBE: V3[] = [[-1.45, -0.32, 0.45], [-1.1, 0.25, 0.75], [-0.55, -1.0, 1.3], [0.12, -1.0, 1.45], [0.46, -0.55, 1.15]];
export const Yawn1Oxygen: React.FC = () => {
  const t = useEpTime(YB[1]);
  const cam = camOx(t);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(TUBE.map(v3)), []);
  const air = useMemo(() => {
    const r = rng(11);
    return Array.from({length: 22}, () => ({a: r() * 6.28, b: r() * 6.28, rad: 0.6 + r() * 1.6, y: (r() - 0.5) * 2, sp: 0.15 + r() * 0.25}));
  }, []);
  const pure = P(t, 9.6, 10.3);
  const airOp = P(t, 5.9, 6.6) * (1 - P(t, 8.4, 9.2));
  const q = yawn(t, 11.0, 2.4);
  const nose = rotY(FACE.nose.clone(), RO).add(v3(PO));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[10, 34]} cols={C.bg} />
        <CamRig cam={cam} />
        <Lights />
        <Dust t={t} />
        <Floor y={FLE} />
        <At p={PO} ry={RO} q={q} t={t} skin="#e0ac88" hair="#3b2a20" shirt="#4f6d5a" seed={2} gaze={[t < 8 ? 0.15 : -0.2, 0]} chestLen={BIG} />
        {/* أكسجين بالهوا حوالين الأنف (الفكرة الشائعة) */}
        {airOp > 0.01 && air.map((m, i) => {
          const a = m.a + t * m.sp;
          const p = new THREE.Vector3(nose.x + Math.cos(a) * m.rad * 0.6 - 0.4, nose.y + m.y * 0.6 + Math.sin(t * 0.7 + i) * 0.1, nose.z + Math.sin(a) * m.rad * 0.4 + 0.3);
          return (
            <group key={i} position={p} rotation={[m.b, m.a, 0]}>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.035, 0, 0]}>
                  <sphereGeometry args={[0.04, 14, 10]} />
                  <meshStandardMaterial color={C.cyan} emissive={C.cyan} emissiveIntensity={1.4} transparent opacity={airOp} toneMapped={false} />
                </mesh>
              ))}
            </group>
          );
        })}
        {/* الأسطوانة والأنبوب */}
        <group position={[0, (1 - P(t, 7.9, 9.0, 'power3.out')) * -1.5, 0]}>
          <Tank glow={pure} />
          <Pipe points={TUBE} r={0.03} color="#9cc6d6" />
        </group>
        {/* أكسجين صافي ماشي بالأنبوب */}
        {pure > 0.01 && Array.from({length: 16}, (_, i) => {
          const u = (t * 0.22 + i / 16) % 1;
          const p = curve.getPointAt(u);
          return (
            <group key={i} position={p} rotation={[i, i * 2, 0]}>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.03, 0, 0]}>
                  <sphereGeometry args={[0.034, 12, 8]} />
                  <meshStandardMaterial color={C.cyan} emissive={C.cyan} emissiveIntensity={2} transparent opacity={pure * Math.min(1, Math.sin(u * Math.PI) * 3)} toneMapped={false} />
                </mesh>
              ))}
            </group>
          );
        })}
        <FX focus={t > 8.2 && t < 10.8 ? [-0.4, -0.6, 0.6] : [0.6, -0.1, 0.8]} />
      </Canvas3D>
      <Tag cam={cam} p={[TANK[0], -0.95, TANK[2] + 0.4]} text="O₂ 100%" color={C.cyan} op={pure * (1 - P(t, 11.0, 11.4))} dy={-30} size={46} />
      {/* المقارنة: نفس عدد التثاؤب */}
      <div dir="rtl" style={{position: 'absolute', left: 60, top: 1430, width: 430, padding: '18px 22px', borderRadius: 26, background: '#0a0f18d9', border: '1.5px solid #ffffff22', opacity: P(t, 11.6, 12.0), transform: `translateY(${(1 - P(t, 11.6, 12.1, 'power3.out')) * 30}px)`}}>
        <div style={{fontSize: 30, fontWeight: 800, color: '#ffffffcc', textAlign: 'center', marginBottom: 12}}>عدد مرات التثاؤب</div>
        <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', height: 200}}>
          {[{l: 'هوا عادي', c: '#9fb3c8'}, {l: 'أكسجين 100%', c: C.cyan}].map((b, i) => (
            <React.Fragment key={b.l}>
              {i === 1 && <div style={{fontSize: 72, fontWeight: 900, color: C.red, alignSelf: 'center', textShadow: `0 0 20px ${C.red}88`}}>=</div>}
              <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8}}>
                <div style={{width: 92, height: 130 * P(t, 11.7, 12.3, 'power3.out'), borderRadius: 14, background: `linear-gradient(${b.c}, ${b.c}55)`, boxShadow: `0 0 26px ${b.c}55`}} />
                <div style={{fontSize: 28, fontWeight: 800, color: b.c}}>{b.l}</div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ================= C: فيديو التثاؤب (12.86 → 17.98)
const FL = -1.6; // الأرض بالمشاهد الواسعة
const MS = 0.42; // حجم الأشخاص الصغار
const baseY = (s: number) => FL + PEDESTAL_H * s;
const TV: V3 = [0, 0.9, -3.4];
const SKINS = ['#d9a07e', '#c68e6a', '#e6b896', '#b77d58', '#d39a74', '#a86d4b'];
const HAIRS = ['#2a1c16', '#171111', '#4a3324', '#5b4030', '#1f1a18'];
const SHIRTS = ['#3d5a80', '#8a4f3a', '#4f6d5a', '#6b4c7a', '#7d6a4a', '#2f6f78', '#9a5a5a', '#56657a'];
const camVid = track({x: 1.4, y: 2.4, z: 9.0, tx: 0, ty: 0.4, tz: -2.6, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.6, y: 1.95, z: 6.8, ty: 0.7, tz: -3.0, duration: 2.1, ease: 'sine.inOut'}, 12.86)
    .to(o, {x: 0.3, y: 1.6, z: 5.0, ty: 0.8, tz: -3.4, duration: 1.0, ease: 'sine.inOut'}, 14.96)
    .to(o, {x: 4.4, y: 1.6, z: -0.4, tx: 0, ty: -0.1, tz: 2.2, duration: 0.55, ease: 'power2.in'}, 15.95)
    .to(o, {x: 1.0, y: 1.25, z: -2.7, tx: 0, ty: -0.25, tz: 2.0, duration: 0.65, ease: 'power2.out'}, 16.5)
    .to(o, {x: 0.6, z: -2.4, duration: 1.4, ease: 'sine.inOut'}, 17.15);
});
export const Yawn1Video: React.FC = () => {
  const t = useEpTime(YB[2]);
  const cam = camVid(t);
  const crowd = useMemo(() => {
    const r = rng(23);
    const list = Array.from({length: 20}, (_, i) => {
      const row = Math.floor(i / 5), col = i % 5;
      return {row, p: [(col - 2) * 1.15 + (row % 2) * 0.28, baseY(MS) + row * 0.3, 0.8 + row * 1.25] as V3, skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIRS[Math.floor(r() * HAIRS.length)], shirt: SHIRTS[Math.floor(r() * SHIRTS.length)], long: r() < 0.4, yawn: -1, seed: i};
    });
    // 11 من 20 (حوالي 55%) بيتثاوبوا
    const order = list.map((_, i) => i).sort(() => r() - 0.5).slice(0, 11);
    order.forEach((idx, k) => { list[idx].yawn = 16.05 + k * 0.085; });
    return list;
  }, []);
  const front = t > 16.3;
  const n = crowd.filter((c) => c.yawn > 0 && t > c.yawn + 0.3).length;
  const ring = P(t, 16.8, 17.4, 'power3.out') * 0.55;
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[9, 30]} cols={C.bg} />
        <CamRig cam={cam} sy={shake(t, [[16.82, CAMS.shake * 0.25]]).y} />
        <Lights />
        <Floor y={FL} />
        <group position={TV}>
          <Screen t={t} start={15.05} dur={2.7} stand={1.1} />
        </group>
        {[0, 1, 2, 3].map((r) => (
          <mesh key={r} position={[0.14, FL + (r * 0.3) / 2, 0.8 + r * 1.25]} receiveShadow castShadow>
            <boxGeometry args={[6.6, Math.max(0.01, r * 0.3), 1.25]} />
            <meshPhysicalMaterial color="#1c2a3d" roughness={0.45} metalness={0.2} clearcoat={0.4} />
          </mesh>
        ))}
        {crowd.map((c, i) => (
          <At key={i} p={c.p} ry={faceTo(c.p, TV) } s={MS} ped pedGlow={c.yawn > 0 && t > c.yawn ? 1 : 0.15} pedRing={c.yawn > 0 && t > c.yawn ? C.orange : '#5a7590'}
            q={c.yawn > 0 ? yawn(t, c.yawn, 2.2) : 0} t={t} seg={36} skin={c.skin} hair={c.hair} shirt={c.shirt} long={c.long} seed={c.seed} look={[0, -0.05]} />
        ))}
        <FX focus={front ? [0, 0, 0.9] : t > 14.9 ? [0, 0.9, -3.2] : [0, 0.4, 1.6]} bokeh={0.8} />
      </Canvas3D>
      {/* عدّاد: أكثر من النص */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1500, display: 'flex', justifyContent: 'center', opacity: P(t, 16.6, 16.95)}}>
        <div style={{position: 'relative', width: 270, height: 270}}>
          <svg width={270} height={270} style={{position: 'absolute', inset: 0}}>
            <circle cx={135} cy={135} r={110} fill="#0a0f18d9" stroke="#ffffff22" strokeWidth={22} />
            <circle cx={135} cy={135} r={110} fill="none" stroke={C.orange} strokeWidth={22} strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 110 * ring} 999`} transform="rotate(-90 135 135)" style={{filter: `drop-shadow(0 0 10px ${C.orange})`}} />
            <line x1={135} y1={14} x2={135} y2={40} stroke="#fff" strokeWidth={4} transform="rotate(180 135 135)" opacity={0.7} />
          </svg>
          <div dir="rtl" style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
            <div style={{fontSize: 64, fontWeight: 900, color: '#fff', lineHeight: 1}}>{n}<span style={{fontSize: 36, color: '#ffffffaa'}}>/20</span></div>
            <div style={{fontSize: 26, fontWeight: 800, color: C.orange, marginTop: 6}}>حوالي 55%</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ================= D: مش النفس… المخ · نوتنغهام · 36 شخص (17.98 → 33.2)
const RH = 0.55;
const TV2: V3 = [-5.2, 0.1, -0.6];
const camBrain = track({x: 1.7, y: 0.25, z: 8.2, tx: 0.35, ty: -0.2, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.3, z: 7.8, duration: 2.9, ease: 'sine.inOut'}, 17.98)
    .to(o, {x: 2.1, y: 0.9, z: 7.6, tx: 0.0, ty: 0.15, duration: 1.1, ease: 'power3.inOut'}, 20.9)
    .to(o, {x: -0.8, y: 2.0, z: 7.6, ty: 0.3, duration: 2.2, ease: 'sine.inOut'}, 22.0)
    .to(o, {x: -0.4, y: 2.9, z: 6.6, tx: 0.05, ty: 0.55, fov: 28, duration: 1.0, ease: 'power3.inOut'}, 24.15)
    .to(o, {x: 1.2, y: 7.2, z: 12.6, tx: -1.2, ty: -1.3, tz: 0, fov: 34, duration: 1.1, ease: 'expo.inOut'}, 25.25)
    .to(o, {x: 0.4, y: 6.6, z: 11.8, duration: 4.0, ease: 'sine.inOut'}, 26.4)
    .to(o, {x: -0.4, y: 5.2, z: 9.6, tx: -1.4, ty: -1.0, duration: 2.6, ease: 'sine.inOut'}, 30.4);
});
const Coil: React.FC = () => (
  <group>
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.23, 0, 0]}>
        <mesh><torusGeometry args={[0.24, 0.052, 12, 48]} /><meshStandardMaterial color="#2b3545" roughness={0.4} metalness={0.65} /></mesh>
        <mesh position={[0, 0, 0.04]}><torusGeometry args={[0.2, 0.012, 8, 48]} /><meshStandardMaterial color={C.orange} emissive={C.orange} emissiveIntensity={0.8} toneMapped={false} /></mesh>
      </group>
    ))}
    <Pipe points={[[0, 0, 0], [0, 0.33, -0.08], [-0.2, 0.65, -0.13], [-0.5, 0.8, -0.17]]} r={0.07} color="#2b3545" />
  </group>
);
/** حزام منطقة الحركة فوق راس الأشخاص الصغار */
const BAND = (() => {
  const g = new THREE.TorusGeometry(1, 0.045, 8, 48, Math.PI);
  g.scale(0.9, 1.15, 1);
  return g;
})();
export const Yawn1Brain: React.FC = () => {
  const t = useEpTime(YB[3]);
  const cam = camBrain(t);
  const glass = P(t, 21.1, 21.9);
  const strip = P(t, 24.2, 24.7);
  const hero = 1 - P(t, 25.2, 25.85, 'power2.in');
  const coil = P(t, 22.5, 23.3, 'power3.out');
  const breath = P(t, 18.1, 18.6) * (1 - P(t, 20.0, 20.8));
  const dead = P(t, 19.5, 19.9);
  const grid = useMemo(() => {
    const r = rng(36);
    return Array.from({length: 36}, (_, i) => {
      const row = Math.floor(i / 6), col = i % 6;
      const p: V3 = [(col - 2.5) * 1.05 - 0.6, baseY(0.36), (row - 2.5) * 1.15];
      return {p, e: r(), skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIRS[Math.floor(r() * HAIRS.length)], shirt: SHIRTS[Math.floor(r() * SHIRTS.length)], long: r() < 0.4, pop: 25.5 + r() * 0.7};
    });
  }, []);
  const ranked = useMemo(() => grid.map((g, i) => ({i, e: g.e})).sort((a, b) => b.e - a.e), [grid]);
  const high = useMemo(() => new Set(ranked.slice(0, 12).map((x) => x.i)), [ranked]);
  const sorted = P(t, 30.2, 31.0);
  const nose = rotY(FACE.nose.clone(), RH);
  const heroQ = 0;
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[12, 40]} cols={C.bg} />
        <CamRig cam={cam} />
        <Lights />
        <Dust t={t} />
        <Floor y={FL} op={P(t, 24.9, 25.6)} />
        {/* الشخص: بيصير زجاج ونشوف المخ */}
        {hero > 0.001 && (
          <group scale={hero} position={[0, (1 - hero) * -1.2, 0]}>
            <At p={[0, 0, 0]} ry={RH} q={heroQ} t={t} glass={glass} skin="#d6a07c" hair="#2a1c16" shirt="#3d5a80" seed={4} chest={false}>
              <group position={[0, 0.3, -0.08]} scale={0.8}>
                <Cerebrum />
                <MotorStrip t={t} amount={strip} />
              </group>
              {coil > 0.001 && (
                <group position={[-0.25, lerp(3.2, 1.38, coil), -0.1]} rotation={[-Math.PI / 2 + 0.25, 0, 0.3]} scale={0.8}>
                  <Coil />
                </group>
              )}
            </At>
            {/* النفس: داخل وطالع من الأنف */}
            {breath > 0.01 && Array.from({length: 18}, (_, i) => {
              const u = (t * 0.45 + i / 18) % 1;
              const dir = rotY(new THREE.Vector3(0.12 * Math.sin(i * 2.3), -0.25 + 0.15 * Math.cos(i * 1.7), 1), RH).normalize();
              const p = nose.clone().add(dir.multiplyScalar(0.15 + u * 1.5));
              const col = new THREE.Color(C.cyan).lerp(new THREE.Color('#5d6878'), dead);
              return (
                <mesh key={i} position={p}>
                  <sphereGeometry args={[0.035 + 0.02 * u, 12, 8]} />
                  <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.4 * (1 - dead * 0.8)} transparent opacity={breath * Math.sin(u * Math.PI)} toneMapped={false} depthWrite={false} />
                </mesh>
              );
            })}
          </group>
        )}
        {/* 36 شخص */}
        {t > 25.3 && (
          <>
            <group position={TV2} rotation={[0, faceTo(TV2, [-0.6, 0, 0]), 0]} scale={Math.max(0.001, P(t, 26.8, 27.4, 'back.out(1.6)')) * 0.62}>
              <Screen t={t} start={27.85} dur={2.8} stand={1.4} />
            </group>
            {grid.map((g, i) => {
              const k = P(t, g.pop, g.pop + 0.45, 'back.out(1.8)');
              if (k < 0.001) return null;
              const hi = high.has(i);
              const lvl = lerp(0.25 + 0.75 * g.e, hi ? 1.3 : 0.12, sorted);
              const col = new THREE.Color(hi || sorted < 0.5 ? C.orange : '#6c7f96').lerp(new THREE.Color('#6c7f96'), hi ? 0 : sorted);
              const rank = ranked.findIndex((x) => x.i === i);
              const q = hi ? yawn(t, 31.7 + rank * 0.07, 2.3) : 0;
              const ry = faceTo(g.p, TV2);
              return (
                <group key={i} position={[g.p[0], g.p[1] - (1 - k) * 0.8, g.p[2]]} rotation={[0, ry, 0]} scale={0.36 * Math.max(0.001, k)}>
                  <Person q={q} t={t} seg={32} skin={g.skin} hair={g.hair} shirt={g.shirt} long={g.long} seed={i} look={[0, 0.05]}>
                    <mesh geometry={BAND} position={[0, 0.0, -0.18]} rotation={[-0.32, 0, 0]}>
                      <meshStandardMaterial color={col} emissive={col} emissiveIntensity={lvl * 2.2} toneMapped={false} />
                    </mesh>
                  </Person>
                  <Pedestal glow={hi ? 0.2 + 0.8 * sorted : 0.15} ring={hi ? C.orange : '#5a7590'} />
                </group>
              );
            })}
          </>
        )}
        <FX focus={t < 25.3 ? (t > 23.9 ? [0, 1.0, 0] : [0.25, 0.1, 0.5]) : [-0.6, -0.4, 0]} bokeh={t < 25.3 ? 1 : 0.6} />
      </Canvas3D>
      {/* ما له علاقة بالنفس */}
      {(() => {
        const s = project(cam, nose.clone().add(rotY(new THREE.Vector3(0, -0.2, 0.9), RH)).toArray() as V3);
        const op = dead * (1 - P(t, 20.6, 21.0));
        return (
          <div style={{position: 'absolute', left: s.x - 90, top: s.y - 90, width: 180, height: 180, opacity: op, transform: `scale(${lerp(1.4, 1, P(t, 19.5, 19.9, 'back.out(2)'))})`}}>
            <svg width={180} height={180}>
              <circle cx={90} cy={90} r={76} fill="#0a0f18aa" stroke={C.red} strokeWidth={10} />
              <line x1={38} y1={38} x2={142} y2={142} stroke={C.red} strokeWidth={14} strokeLinecap="round" />
            </svg>
          </div>
        );
      })()}
      <Badge op={P(t, 22.4, 22.8) * (1 - P(t, 25.0, 25.3))} color={C.cyan}>جامعة نوتنغهام <span style={{fontSize: 34, color: '#b9cbd8'}}>· 2017</span></Badge>
      <Tag cam={cam} p={[0.0, 1.25, 0]} text="منطقة الحركة" color={C.orange} op={strip * (1 - P(t, 25.0, 25.3))} dy={-110} size={40} />
      <Badge op={P(t, 25.7, 26.0)} top={1680} color={C.orange}><span style={{fontSize: 66, color: C.orange}}>36</span> شخص</Badge>
      <div dir="rtl" style={{position: 'absolute', bottom: 60, left: 0, right: 0, textAlign: 'center', fontSize: 24, color: '#a4bacb', opacity: glass * (1 - P(t, 25.0, 25.3)) * 0.9}}>تمثيل توضيحي للمخ ومنطقة الحركة</div>
    </AbsoluteFill>
  );
};

// ================= E: المقاومة (33.2 → 36.7) — الشدّة بالنص
const camRes = track({x: 0.9, y: 0.3, z: 9.0, tx: 0.35, ty: -0.05, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.6, z: 8.5, duration: 2.0, ease: 'sine.inOut'}, 33.2)
    .to(o, {x: 0.45, y: 0.2, z: 7.9, tx: 0.3, roll: 0.015, duration: 1.6, ease: 'power2.inOut'}, 35.1);
});
export const Yawn1Resist: React.FC = () => {
  const t = useEpTime(YB[4]);
  const cam = camRes(t);
  const sh = shake(t, [[35.22, CAMS.shake]]);
  const handK = P(t, 33.7, 34.35, 'power3.out');
  const strain = P(t, 34.0, 34.7) * (0.8 + 0.2 * P(t, 35.2, 35.8));
  const q = 0.3 * P(t, 33.9, 34.6) + 0.18 * P(t, 35.2, 35.9) + 0.05 * Math.sin(t * 7) * strain;
  const RY = 0.15;
  const m = mouthW([0, 0, 0], RY);
  const urge = lerp(0.3, 0.55, P(t, 34.2, 34.8)) + 0.45 * P(t, 35.22, 36.1, 'power2.out');
  const urgeCol = new THREE.Color(C.cyan).lerp(new THREE.Color(C.red), P(t, 35.1, 35.8)).getStyle();
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[10, 34]} cols={C.bg} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <Lights />
        <Dust t={t} />
        <Floor y={FLE} />
        <At p={[0, 0, 0]} ry={RY} q={q} strain={strain} t={t} skin="#cf9874" hair="#231915" shirt="#6b4c7a" seed={5} chestLen={BIG} />
        <group position={[lerp(0.9, m[0] + 0.24, handK), lerp(-3.0, m[1] - 0.02, handK), lerp(1.6, m[2] + 0.22, handK)]} rotation={[0, RY, -0.5 + 0.03 * Math.sin(t * 31) * strain]}>
          <group rotation={[Math.PI / 2, 0, 0]}>
            <Hand scale={0.42} />
          </group>
        </group>
        <FX focus={[m[0], m[1] + 0.4, m[2]]} ca={sh.x !== 0 ? 0.004 * Math.exp(-(t - 35.22) * 6) : 0} />
      </Canvas3D>
      {/* مؤشر الرغبة بالتثاؤب */}
      <div style={{position: 'absolute', right: 70, top: 1150, width: 110, opacity: P(t, 34.0, 34.4)}}>
        <div dir="rtl" style={{fontSize: 28, fontWeight: 800, color: '#fff', textAlign: 'center', marginBottom: 12, lineHeight: 1.2}}>الرغبة<br />بالتثاؤب</div>
        <div style={{position: 'relative', width: 70, height: 480, margin: '0 auto', borderRadius: 35, background: '#0a0f18d9', border: '2px solid #ffffff33', overflow: 'hidden'}}>
          <div style={{position: 'absolute', left: 6, right: 6, bottom: 6, height: (480 - 12) * urge, borderRadius: 30, background: `linear-gradient(${urgeCol}, ${urgeCol}66)`, boxShadow: `0 0 30px ${urgeCol}`}} />
        </div>
        <div style={{fontSize: 60, fontWeight: 900, color: C.red, textAlign: 'center', marginTop: 4, opacity: P(t, 35.22, 35.5), transform: `translateY(${-14 * Math.abs(Math.sin(t * 5))}px)`}}>↑</div>
      </div>
    </AbsoluteFill>
  );
};

// ================= F: حسب القرب (36.7 → 44.14)
const YS = baseY(MS);
const ME: V3 = [0, YS, 0];
const FAM: V3[] = [[-1.6, YS, 0.85], [1.45, YS, 1.05]];
const FRI: V3[] = [[2.9, YS, -1.35], [-2.5, YS, -2.0], [0.6, YS, -3.15]];
const STR: V3[] = [[-4.1, YS, -2.1], [3.6, YS, -2.9], [-1.1, YS, -4.5], [1.9, YS, -4.2]];
const RINGS: [number, string][] = [[1.8, C.orange], [3.2, C.cyan], [4.6, '#8a9bb0']];
const camSoc = track({x: 0.8, y: 3.8, z: 9.0, tx: 0, ty: -0.6, tz: -0.6, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.3, y: 3.4, z: 8.4, duration: 3.2, ease: 'sine.inOut'}, 36.7)
    .to(o, {x: -1.3, y: 1.7, z: 5.4, tx: -0.75, ty: -0.05, tz: 0.35, fov: 32, duration: 0.9, ease: 'power3.inOut'}, 40.05)
    .to(o, {x: 2.4, y: 1.9, z: 4.9, tx: 1.35, ty: -0.05, tz: -0.65, duration: 0.9, ease: 'power3.inOut'}, 41.45)
    .to(o, {x: -1.4, y: 3.6, z: 7.6, tx: -1.9, ty: -0.45, tz: -1.4, fov: 34, duration: 1.0, ease: 'power3.inOut'}, 42.85);
});
export const Yawn1Social: React.FC = () => {
  const t = useEpTime(YB[5]);
  const cam = camSoc(t);
  const qMe = clamp(yawn(t, 40.95, 2.0) + yawn(t, 42.45, 1.6, 0.55) + yawn(t, 43.95, 1.3, 0.2));
  const rings = [P(t, 38.9, 39.3), P(t, 39.15, 39.55), P(t, 39.4, 39.8)];
  const mMe = mouthW(ME, 0, MS);
  const people = [
    {p: FAM[0], q: yawn(t, 40.25, 2.2), skin: '#d9a07e', hair: '#2a1c16', shirt: '#9a5a5a', long: true},
    {p: FAM[1], q: 0, skin: '#c68e6a', hair: '#4a3324', shirt: '#7d6a4a', long: false},
    {p: FRI[0], q: yawn(t, 41.55, 2.0), skin: '#e6b896', hair: '#5b4030', shirt: '#2f6f78', long: false},
    {p: FRI[1], q: 0, skin: '#b77d58', hair: '#171111', shirt: '#56657a', long: true},
    {p: FRI[2], q: 0, skin: '#d39a74', hair: '#1f1a18', shirt: '#4f6d5a', long: false},
    {p: STR[0], q: yawn(t, 43.1, 2.0), skin: '#a86d4b', hair: '#1f1a18', shirt: '#3d5a80', long: false},
    {p: STR[1], q: 0, skin: '#e6b896', hair: '#4a3324', shirt: '#6b4c7a', long: true},
    {p: STR[2], q: 0, skin: '#c68e6a', hair: '#2a1c16', shirt: '#8a4f3a', long: false},
    {p: STR[3], q: 0, skin: '#d9a07e', hair: '#5b4030', shirt: '#56657a', long: false},
  ];
  const arc = (from: V3, a: number, x: {r: number; color: string; glow: number; op?: number}) => (
    <Arc a={mouthW(from, faceTo(from, ME), MS)} b={mMe} u={P(t, a, a + 0.6, 'power2.out')} h={0.5} {...x} />
  );
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[11, 36]} cols={C.bg} />
        <CamRig cam={cam} />
        <Lights />
        <Floor y={FL} />
        <Dust t={t} />
        {RINGS.map(([r, c], i) => (
          <mesh key={i} position={[0, FL + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r, 0.03, 8, 128]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.3 + 1.6 * rings[i]} toneMapped={false} transparent opacity={0.35 + 0.65 * rings[i]} />
          </mesh>
        ))}
        <At p={ME} s={MS} q={qMe} t={t} ped pedGlow={0.6} pedRing="#ffffff" skin="#cf9874" hair="#231915" shirt="#c46a35" seed={7} />
        {people.map((h, i) => (
          <At key={i} p={h.p} ry={faceTo(h.p, ME)} s={MS} ped pedGlow={0.3} pedRing={i < 2 ? C.orange : i < 5 ? C.cyan : '#8a9bb0'} q={h.q} t={t} seg={44} skin={h.skin} hair={h.hair} shirt={h.shirt} long={h.long} seed={i + 10} />
        ))}
        {/* قوة العدوى: سميك من الأهل، أرفع من الصحاب، باهت من الغريب */}
        {arc(FAM[0], 40.5, {r: 0.032, color: C.orange, glow: 1.6})}
        {arc(FRI[0], 41.85, {r: 0.018, color: C.cyan, glow: 1.0})}
        {arc(STR[0], 43.4, {r: 0.008, color: '#9aa9bb', glow: 0.3, op: 0.6})}
        <FX focus={t < 40.0 ? [0, -0.3, 0] : t < 41.4 ? [-0.8, 0, 0.4] : t < 42.8 ? [1.4, 0, -0.6] : [-2.0, -0.2, -1.0]} bokeh={0.8} />
      </Canvas3D>
      <Tag cam={cam} p={[FAM[0][0], FAM[0][1] + 0.7, FAM[0][2]]} text="أهلك" color={C.orange} op={P(t, 40.45, 40.75) * (1 - P(t, 41.4, 41.6))} />
      <Tag cam={cam} p={[FRI[0][0], FRI[0][1] + 0.7, FRI[0][2]]} text="صحابك" color={C.cyan} op={P(t, 41.85, 42.15) * (1 - P(t, 42.8, 43.0))} />
      <Tag cam={cam} p={[STR[0][0], STR[0][1] + 0.7, STR[0][2]]} text="الغريب" color="#b4c2d0" op={P(t, 43.4, 43.7)} />
    </AbsoluteFill>
  );
};

// ================= G: الكلاب (44.14 → 51.92)
const HUM: V3 = [-4.0, baseY(0.5), 3.6];
const camDog = track({x: -2.4, y: 0.75, z: 7.8, tx: -3.9, ty: 0.25, tz: 3.4, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: -2.2, z: 7.5, duration: 0.8, ease: 'sine.inOut'}, 44.14)
    .to(o, {x: -0.9, y: 0.5, z: 6.4, tx: 0.45, ty: -0.85, tz: 2.0, duration: 0.95, ease: 'power3.inOut'}, 44.95)
    .to(o, {x: -1.2, z: 6.0, duration: 0.8, ease: 'sine.inOut'}, 45.9)
    .to(o, {x: -3.2, y: 5.4, z: 10.8, tx: 0.2, ty: -1.4, tz: 0.6, fov: 34, duration: 1.2, ease: 'expo.inOut'}, 46.5)
    .to(o, {x: -2.4, y: 4.8, z: 10.0, duration: 4.3, ease: 'sine.inOut'}, 47.7);
});
export const Yawn1Dogs: React.FC = () => {
  const t = useEpTime(YB[6]);
  const cam = camDog(t);
  const pups = useMemo(() => {
    const r = rng(29);
    const cols = ['#b98a5e', '#d8c3a5', '#6e5240', '#e8dccb', '#3c3330', '#c79b62', '#9a7a5e'];
    const list = Array.from({length: 29}, (_, i) => {
      const row = Math.floor(i / 6), col = i % 6;
      return {p: [-1.5 + col * 1.0 + (row % 2) * 0.2, FL, 2.0 - row * 1.0] as V3, color: cols[Math.floor(r() * cols.length)], start: -1, hero: i === 2};
    });
    // 21 من 29 بيتثاوبوا (منهم البطل)
    const rest = list.map((_, i) => i).filter((i) => i !== 2).sort(() => r() - 0.5).slice(0, 20);
    [2, ...rest].forEach((idx, k) => { list[idx].start = 50.0 + k * 0.052; });
    return list;
  }, []);
  const reveal = P(t, 46.5, 47.3);
  const count = pups.filter((p) => p.start > 0 && t >= p.start).length;
  const qH = yawn(t, 48.8, 2.8);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[11, 38]} cols={C.bg} />
        <CamRig cam={cam} />
        <Lights />
        <Floor y={FL} />
        <Dust t={t} />
        <At p={HUM} ry={faceTo(HUM, [0.8, 0, 0])} s={0.5} ped pedGlow={0.4} q={qH} t={t} skin="#d9a07e" hair="#2a1c16" shirt="#3d5a80" seed={0} />
        {pups.map((d, i) => {
          const k = d.hero ? 1 : P(t, 46.6 + (i % 7) * 0.05 + Math.floor(i / 6) * 0.08, 47.1 + (i % 7) * 0.05 + Math.floor(i / 6) * 0.08, 'back.out(1.7)');
          if (k < 0.001) return null;
          const on = d.start > 0 && t >= d.start;
          return (
            <group key={i} position={d.p}>
              <group rotation={[0, faceTo(d.p, HUM), 0]} scale={(d.hero ? 1.0 : 0.85) * k}>
                <Pup q={d.start > 0 ? yawn(t, d.start, 1.9) : 0} color={d.color} t={t} seed={i} hi={d.hero} />
              </group>
              <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.42, 0.022, 6, 40]} />
                <meshStandardMaterial color={on ? C.orange : '#45566b'} emissive={on ? C.orange : '#000'} emissiveIntensity={on ? 2 : 0} toneMapped={false} transparent opacity={k * (0.4 + 0.6 * reveal)} />
              </mesh>
            </group>
          );
        })}
        <FX focus={t < 44.95 ? [-4.0, 0.2, 3.6] : t < 46.5 ? [0.5, -0.9, 2.0] : [0.2, -1.2, 0.8]} bokeh={t < 46.5 ? 1 : 0.6} />
      </Canvas3D>
      <Badge op={P(t, 47.1, 47.45)} top={1660} color={t > 50 ? C.orange : C.cyan}>
        {t < 50 ? <><span style={{fontSize: 66, color: C.cyan}}>29</span> كلب</> : <><span style={{fontSize: 66, color: C.orange}}>{count}</span> <span style={{color: '#ffffffaa'}}>/ 29</span></>}
      </Badge>
    </AbsoluteFill>
  );
};

// ================= H: النسبة أعلى · ورجعة للبداية (51.92 → 56.0)
const BAR_X = {dog: -1.25, hum: 1.45};
const BAR_Z = -2.6;
const BH = 6.0; // ارتفاع 100%
const camBars: Cam = {x: 0.1, y: 0.4, z: 12.4, tx: 0.1, ty: -0.9, tz: BAR_Z, fov: 34, roll: 0};
const camEndT = track({...camBars} as Required<Cam>, (tl, o) => {
  tl.to(o, {x: -0.1, y: 0.6, z: 12.0, duration: 3.0, ease: 'sine.inOut'}, 51.92);
});
export const Yawn1End: React.FC = () => {
  const t = useEpTime(YB[7]);
  const back = P(t, 54.95, YB[8], 'power2.inOut');
  const cam = lerpCam(camEndT(t), camHook(0), back);
  const sh = shake(t, [[53.7, CAMS.shake * 0.5]]);
  const grow = P(t, 52.0, 53.1, 'power3.out') * (1 - P(t, 54.95, 55.75, 'power2.in'));
  const dogH = (21 / 29) * BH * grow, humLo = 0.45 * BH * grow, humHi = 0.6 * BH * grow;
  const pulse = P(t, 53.65, 53.9) * (1 - P(t, 54.2, 54.8));
  const people = P(t, 55.1, 55.85);
  const labOp = 1 - P(t, 54.9, 55.25);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[10, 34]} cols={C.bg} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <Lights />
        <Dust t={t} />
        <Floor y={FLE} />
        {grow > 0.002 && (
          <>
            <RoundedBox args={[1.3, Math.max(0.02, dogH), 1.3]} radius={0.08} smoothness={4} position={[BAR_X.dog, FLE + dogH / 2, BAR_Z]} castShadow receiveShadow>
              <meshPhysicalMaterial color={C.orange} emissive={C.orange} emissiveIntensity={0.35 + 0.9 * pulse} roughness={0.3} clearcoat={0.6} />
            </RoundedBox>
            <group position={[BAR_X.dog, FLE + dogH, BAR_Z]} rotation={[0, 0.5, 0]} scale={0.9 * grow}>
              <Pup q={yawn(t, 53.5, 1.8, 0.8)} color="#b98a5e" t={t} hi />
            </group>
            <RoundedBox args={[1.3, Math.max(0.02, humLo), 1.3]} radius={0.08} smoothness={4} position={[BAR_X.hum, FLE + humLo / 2, BAR_Z]} castShadow receiveShadow>
              <meshPhysicalMaterial color={C.cyan} emissive={C.cyan} emissiveIntensity={0.3} roughness={0.3} clearcoat={0.6} />
            </RoundedBox>
            <mesh position={[BAR_X.hum, FLE + (humLo + humHi) / 2, BAR_Z]}>
              <boxGeometry args={[1.28, Math.max(0.01, humHi - humLo), 1.28]} />
              <meshPhysicalMaterial color={C.cyan} emissive={C.cyan} emissiveIntensity={0.2} transparent opacity={0.32} roughness={0.2} depthWrite={false} />
            </mesh>
            <group position={[BAR_X.hum, FLE + humHi + PEDESTAL_H * 0.3 - 0.02, BAR_Z]} rotation={[0, -0.4, 0]} scale={0.3 * grow}>
              <Person t={t} q={yawn(t, 54.8, 1.6, 0.6)} seg={44} skin="#d39a74" hair="#241a14" shirt="#3d5a80" seed={9} />
              <Pedestal glow={0.5} ring={C.cyan} r={0.95} />
            </group>
          </>
        )}
        {/* نفس أشخاص وكادر أول فريم (لوب) */}
        {people > 0.002 && <HookPeople t={0} op={people} />}
        <FX focus={back > 0.6 ? FOC_A : [0.1, -1.4, BAR_Z]} bokeh={lerp(0.6, 1, back)} />
      </Canvas3D>
      <Tag cam={cam} p={[BAR_X.dog, FLE + dogH + 1.45, BAR_Z]} text="الكلاب 72%" color={C.orange} op={P(t, 52.6, 53.0) * labOp} size={46} />
      <Tag cam={cam} p={[BAR_X.hum, FLE + humHi + 1.6, BAR_Z]} text="البشر 45–60%" color={C.cyan} op={P(t, 52.8, 53.2) * labOp} size={42} />
      <div dir="rtl" style={{position: 'absolute', bottom: 70, left: 0, right: 0, textAlign: 'center', fontSize: 24, color: '#a4bacb', opacity: P(t, 53.0, 53.4) * labOp * 0.9}}>نسبة البشر من دراسات تانية</div>
    </AbsoluteFill>
  );
};

export const YAWN1_SCENES = [Yawn1Hook, Yawn1Oxygen, Yawn1Video, Yawn1Brain, Yawn1Resist, Yawn1Social, Yawn1Dogs, Yawn1End];
