import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, CamRig, Cam, StudioEnv, WaterSurface} from '../../three/common';
import {LockPost as Post} from '../lock/post';
import {BRAND, H, P, W, clamp, lerp, rng} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {crackedSoilTex} from './parts';
import {Arm} from '../../three/anatomy/Arm';
import {RB, T_END, breathe, camPath, monotone} from './cam';
import {
  Bubble, Colony, CrackedGround, Geosmin, Grains, LaneRopes, PoolDeck, PoolTiles, Puff, Puffs, RainDrop, RainStreaks, RiceGrain,
  Ripples, ScentWisps, Springtail, makeColony, makeGrains, makeTrapped, scentTex, smooth, sporePoints,
} from './parts';

const pulse = (t: number, a: number, b: number, c: number, d: number, e = 'power2.inOut') => P(t, a, b, e) * (1 - P(t, c, d, e));

const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {children}
  </ThreeCanvas>
);

/** إضاءة غروب دافية للسطح (وحدات ملم) */
export const SunLights: React.FC<{span?: number; k?: number; target?: [number, number, number]}> = ({span = 40, k = 1, target = [0, 0, 0]}) => (
  <>
    <StudioEnv warm={1.2} />
    <ambientLight intensity={0.32 * k} color="#9fb3d4" />
    <directionalLight position={[target[0] - span * 1.6, target[1] + span * 1.1, target[2] + span * 0.9]} intensity={2.8 * k} color="#ffcf9c" castShadow
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} shadow-camera-near={0.5} shadow-camera-far={span * 6} shadow-bias={-0.0004}>
      <object3D attach="target" position={target} />
    </directionalLight>
    {/* حافة دافية من ورا (بتلمّع القطرة) */}
    <directionalLight position={[target[0] + span * 0.4, target[1] + span * 0.5, target[2] - span * 1.4]} intensity={1.6 * k} color="#ffb877">
      <object3D attach="target" position={target} />
    </directionalLight>
    <directionalLight position={[target[0] + span * 1.5, target[1] + span * 0.4, target[2] + span * 0.3]} intensity={0.55 * k} color={BRAND.cyan}>
      <object3D attach="target" position={target} />
    </directionalLight>
  </>
);

/** إضاءة تحت التراب: دافية خافتة + أشعة من فوق + حافة سماوية */
const SoilLights: React.FC<{k?: number}> = ({k = 1}) => (
  <>
    <StudioEnv warm={0.9} />
    <ambientLight intensity={0.22 * k} color="#8c7a68" />
    <directionalLight position={[-6, 18, 8]} intensity={2.2 * k} color="#ffd4a1" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-bias={-0.0005} />
    <directionalLight position={[10, 4, -8]} intensity={0.7 * k} color={BRAND.cyan} />
    <pointLight position={[0, 2, 4]} intensity={6 * k} distance={18} decay={2} color="#ffb072" />
  </>
);

/* =====================================================================
 * المشهد 0: القطرة (0 → 18.0)
 * ===================================================================== */
export const T_HIT = 9.86;      // «تضرب» — القطرة بتلمس التراب
const R_DROP = 1.5;            // ملم
const HERO_Y0 = 30;            // ارتفاع مركز القطرة بأول فريم (ونفسه بآخر فريم — لوب)

/** ارتفاع مركز القطرة البطلة (قبل الضربة) — بطيئة جداً وقت «التصوير البطيء» */
const heroY = monotone([0, 2.2, 4.6, 8.4, T_HIT], [HERO_Y0, 22.5, 19.5, 14.0, R_DROP * 0.9]);

/** كاميرا بأول فريم (ونفسها بآخر فريم من المشهد الأخير) */
export const HOOK_KEY = {p: [-6.5, 36.5, 15] as [number, number, number], q: [0, 30.8, 0] as [number, number, number], fov: 30};

const camDrop = camPath([
  {t: 0, ...HOOK_KEY},
  {t: 2.1, p: [-5, 29.5, 14], q: [0, 24.2, 0], fov: 30},
  {t: 4.4, p: [5, 26, 17], q: [0, 19.6, 0], fov: 28},
  {t: 6.5, p: [9, 21, 11], q: [0, 17.2, 0], fov: 28},
  {t: 8.6, p: [-4, 22, 34], q: [0, 7.5, 0], fov: 30},
  {t: 9.9, p: [-6, 5.5, 15], q: [0, 1.2, 0], fov: 30},
  {t: 11.2, p: [-2.5, 1.9, 8.2], q: [0, 0.55, 0], fov: 30},
  {t: 12.7, p: [2.2, 1.7, 7.0], q: [0, 0.6, 0], fov: 30},
  {t: 14.4, p: [3.6, 2.6, 6.3], q: [0, 1.15, 0], fov: 30},
  {t: 16.0, p: [2, 6.5, 10.5], q: [0.2, 3.6, 0], fov: 30},
  {t: 17.3, p: [1.4, 7.6, 3.6], q: [0.6, 6.9, 0.3], fov: 30},
  {t: 18.4, p: [0.2, 8.0, 3.0], q: [0.6, 6.95, 0.3], fov: 30},
]);

/** فقاعات الهوا اللي بتطلع من مسامات التراب جوا القطرة */
const BUBBLES = (() => {
  const r = rng(51);
  return Array.from({length: 16}, (_, i) => {
    const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 2.3;
    return {x: Math.cos(a) * rr, z: Math.sin(a) * rr, s: 0.05 + r() * 0.1, born: 10.9 + r() * 1.3, rise: 13.6 + r() * 0.9, pop: 14.5 + r() * 1.25, i};
  });
})();
/** سطح العدسة (القطرة المنبطحة): ارتفاع السطح فوق نقطة (x,z) */
const lensTop = (x: number, z: number) => {
  const a = R_DROP * 2.15, h = R_DROP * 0.42 * 2;
  const q = 1 - (x * x + z * z) / (a * a);
  return q > 0 ? h * Math.sqrt(q) : 0;
};
/** رذاذ طالع من كل فقاعة بتنفجر */
const sprayOf = (t: number) => {
  const out: Puff[] = [];
  BUBBLES.forEach((b) => {
    const age = t - b.pop;
    if (age <= 0) return;
    const r = rng(100 + b.i);
    const top = lensTop(b.x, b.z);
    for (let k = 0; k < 3; k++) {
      const v = 2.2 + r() * 3.2, dx = (r() - 0.5) * 0.9, dz = (r() - 0.5) * 0.9;
      const kk = 1.6;
      const rise = (v * (1 - Math.exp(-kk * age))) / kk + age * 0.35;
      const wob = Math.sin(age * 2 + k) * 0.15 * age;
      const big = k === 0;
      out.push({x: b.x + dx * rise * 0.35 + wob, y: top + rise, z: b.z + dz * rise * 0.35, s: (big ? 0.34 : 0.07 + r() * 0.12) + age * 0.04, op: clamp(age * 6) * Math.exp(-age * 0.12) * (big ? 0.55 : 0.95)});
    }
  });
  return out;
};
/** مكان جزيء الجيوسمين: بقلب واحدة من قطرات الرذاذ */
const MOL: [number, number, number] = [0.6, 6.95, 0.3];

export const SceneDrop: React.FC = () => {
  const t = useEpTime(RB[0]);
  const cam = breathe(camDrop(t), t, 0.006);
  const fallen = t >= T_HIT;
  const y = fallen ? 0 : heroY(t);
  const squash = P(t, T_HIT, T_HIT + 0.55, 'power3.out');
  const wob = fallen ? Math.exp(-(t - T_HIT) * 3) : 0;
  // «تصوير بطيء»: المطر بالخلفية بيبطّى لحد ما يوقف تقريباً
  const slow = P(t, 2.1, 3.0) * (1 - P(t, 8.6, 9.6));
  const spray = t > 14.4 ? sprayOf(t) : [];
  const molOp = P(t, 16.8, 17.5, 'power2.out');
  const dist = Math.hypot(cam.x - cam.tx, cam.y - cam.ty, cam.z - cam.tz);
  const focus: [number, number, number] = t < 16.4 ? [0, fallen ? 0.7 : y, 0] : [cam.tx, cam.ty, cam.tz];
  const hit = t - T_HIT;
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground cols={['#2a3a55', '#182335', '#0b111b']} fog={[60, 260]} fogColor="#1a2436" />
        <CamRig cam={cam} />
        <SunLights span={30} />
        <CrackedGround size={1400} repeat={30} pebbles={160} fine={60} fineR={9} clear={2.9} wet={[{x: 0, z: 0, r: 3.6, k: P(t, T_HIT + 0.3, T_HIT + 3.0)}]} />
        <RainStreaks t={t * (1 - slow * 0.985)} n={70} box={[700, 420, 420]} center={[0, 160, -330]} speed={900} len={lerp(40, 3, slow)} width={0.45} op={0.4} />
        {/* القطرة البطلة */}
        <group position={[0, fallen ? 0 : y - R_DROP * 0.9 * 0, 0]}>
          {!fallen ? (
            <group position={[0, -R_DROP * 0.9, 0]}>
              <RainDrop r={R_DROP} squash={0} t={t} />
            </group>
          ) : (
            <RainDrop r={R_DROP} squash={squash} wobble={wob} t={t} opacity={lerp(0.32, 0.22, P(t, 10.4, 11.2))} rim={lerp(1, 0.75, P(t, 10.4, 11.2))} />
          )}
        </group>
        {/* حلقة رذاذ صغيرة لحظة الضربة */}
        {hit > 0 && hit < 0.8 && Array.from({length: 18}, (_, k) => {
          const a = (k / 18) * Math.PI * 2, rr = 2.4 + hit * 3.2;
          return <mesh key={k} position={[Math.cos(a) * rr, 0.15 + Math.sin(hit * 4) * 0.5 * (1 - hit), Math.sin(a) * rr]} scale={0.06 * (1 - hit)}><sphereGeometry args={[1, 10, 8]} /><meshPhysicalMaterial color="#e6f5ff" roughness={0} clearcoat={1} transparent opacity={0.7} /></mesh>;
        })}
        {/* فقاعات الهوا */}
        {BUBBLES.map((b) => {
          if (t < b.born || t > b.pop + 0.08) return null;
          const g = smooth(b.born, b.born + 0.5, t);
          const u = smooth(b.rise, b.pop, t);
          const top = lensTop(b.x, b.z) - b.s * 0.9;
          const yy = lerp(0.12 + b.s, top, u);
          const pop = 1 - smooth(b.pop - 0.02, b.pop + 0.08, t);
          return <group key={b.i} position={[b.x + Math.sin(t * 3 + b.i) * 0.04 * u, yy, b.z]}><Bubble r={b.s * g * pop * (1 + 0.15 * u)} /></group>;
        })}
        {/* الرذاذ: قطرات صغيرة كتير فيها الريحة */}
        <Puffs items={spray} />
        {spray.filter((_, i) => i % 3 === 0).map((p, i) => (
          <mesh key={'d' + i} position={[p.x, p.y, p.z]} scale={0.035 + p.s * 0.06}><sphereGeometry args={[1, 10, 8]} /><meshPhysicalMaterial color="#fff2e2" roughness={0} clearcoat={1} transparent opacity={0.8 * p.op} emissive="#ff9a52" emissiveIntensity={0.6} /></mesh>
        ))}
        {/* جزيء الجيوسمين */}
        {molOp > 0.01 && (
          <group position={MOL} rotation={[0.4 + t * 0.35, t * 0.6, 0.2]} scale={0.16 * lerp(0.6, 1, molOp)}>
            <Geosmin op={molOp} glowK={0} />
          </group>
        )}
        <Post focus={focus} focusRange={Math.max(1.2, dist * 0.22)} bokeh={3.2} bloom={0.75} bloomThreshold={0.82} aberration={hit > 0 && hit < 0.5 ? 0.0028 * Math.exp(-hit * 7) : 0} />
      </Canvas3D>
      <SlowMoHud t={t} />
      <Chip t={t} a={17.35} b={17.95} y={1420} text="geosmin" sub="جيوسمين" />
    </AbsoluteFill>
  );
};

/** إطار كاميرا التصوير البطيء (بدون وميض) */
const SlowMoHud: React.FC<{t: number}> = ({t}) => {
  const op = P(t, 2.05, 2.6, 'power2.out') * (1 - P(t, 8.4, 9.0));
  if (op < 0.01) return null;
  const fr = Math.floor(lerp(0, 2400, clamp((t - 2.1) / 6.5)) * 1);
  const C = 64, x0 = 110, x1 = 910, y0 = 820, y1 = 1500;
  const br = (x: number, y: number, sx: number, sy: number) => (
    <path d={`M${x + sx * C},${y} L${x},${y} L${x},${y + sy * C}`} stroke="#ffffffcc" strokeWidth={5} fill="none" strokeLinecap="round" />
  );
  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {br(x0, y0, 1, 1)}{br(x1, y0, -1, 1)}{br(x0, y1, 1, -1)}{br(x1, y1, -1, -1)}
        <line x1={510} y1={1160} x2={570} y2={1160} stroke="#ffffff55" strokeWidth={3} />
        <line x1={540} y1={1130} x2={540} y2={1190} stroke="#ffffff55" strokeWidth={3} />
      </svg>
      <div style={{position: 'absolute', left: x0 + 6, top: y1 + 18, display: 'flex', alignItems: 'center', gap: 14, fontFamily: 'monospace', fontSize: 34, color: '#ffffffdd', letterSpacing: 2}}>
        <span style={{width: 18, height: 18, borderRadius: 9, background: BRAND.red, boxShadow: `0 0 14px ${BRAND.red}`}} />
        <span>SLOW&nbsp;MOTION</span>
      </div>
      <div style={{position: 'absolute', right: W - x1 + 6, top: y1 + 18, fontFamily: 'monospace', fontSize: 34, color: '#ffffffdd', fontVariantNumeric: 'tabular-nums'}}>
        {String(fr).padStart(5, '0')}
      </div>
    </AbsoluteFill>
  );
};

/** شارة صغيرة تحت (2D) */
export const Chip: React.FC<{t: number; a: number; b: number; y?: number; text: string; sub?: string; color?: string}> = ({t, a, b, y = 1420, text, sub, color = BRAND.orange}) => {
  const op = P(t, a, a + 0.4, 'back.out(2)') * (1 - P(t, b, b + 0.35));
  if (op < 0.01) return null;
  return (
    <div style={{position: 'absolute', left: 540, top: y, opacity: op, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`, display: 'flex', alignItems: 'baseline', gap: 18, padding: '12px 34px', borderRadius: 46, whiteSpace: 'nowrap',
      background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 28px ${color}44`}}>
      <span style={{fontSize: 58, fontWeight: 800, color: '#fff', fontFamily: 'Cairo'}}>{text}</span>
      {sub && <span dir="rtl" style={{fontSize: 44, fontWeight: 700, color, fontFamily: 'Cairo'}}>{sub}</span>}
    </div>
  );
};

/* =====================================================================
 * عالم التراب من جوا (المشاهد 1، 3، 5) — ملم
 * ===================================================================== */
const FLOOR_Y = -2.0;
const useSoil = () => useMemo(() => {
  // كهف كبير بالنص (مكان المستعمرة وقافز الذيل)، وحيطانه حبات تراب
  const grains = makeGrains(700, [44, 22, 44], [0, 2, 0], 77, (p) => {
    const cave = Math.hypot(p.x / 10, (p.y + 0.2) / 8, p.z / 10) - 1;
    return cave * 5.2 + 1.5;
  }).filter((g) => g.p.y - g.R < 7);
  // أرضية الكهف: حبات صغيرة
  const floor = makeGrains(140, [16, 0.35, 14], [0, FLOOR_Y - 0.15, 0], 88, undefined, 0.42);
  return {all: [...grains, ...floor]};
}, []);

/** أرضية الكهف: تراب ناعم غامق */
const SoilFloor: React.FC = () => {
  const {bump} = crackedSoilTex();
  const b = useMemo(() => { const x = bump.clone(); x.needsUpdate = true; x.repeat.set(5, 5); return x; }, [bump]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.12, 0]} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <meshStandardMaterial color="#5a4331" roughness={0.97} bumpMap={b} bumpScale={1.5} />
    </mesh>
  );
};

/** «النداء»: موجات برتقالية بتطلع من المستعمرة */
const CallWaves: React.FC<{t: number; at: THREE.Vector3; op: number; t0: number}> = ({t, at, op, t0}) => {
  if (op <= 0.01) return null;
  const tex = scentTex();
  return (
    <group position={at}>
      {[0, 1, 2, 3].map((k) => {
        const u = ((((t - t0) / 1.6 + k / 4) % 1) + 1) % 1;
        const R = 0.6 + u * 7;
        return (
          <mesh key={k} scale={R}>
            <sphereGeometry args={[1, 40, 28]} />
            <meshBasicMaterial color="#ff9a52" transparent opacity={op * 0.11 * Math.sin(u * Math.PI)} depthWrite={false} side={THREE.BackSide} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        );
      })}
      <sprite scale={[5, 5, 1]}><spriteMaterial map={tex} color="#ffa060" transparent opacity={op * 0.5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
    </group>
  );
};

const COL_AT = new THREE.Vector3(2.6, FLOOR_Y + 0.1, -1.2); // مكان المستعمرة (على أرضية الكهف)
const NEW_AT = new THREE.Vector3(-3.6, FLOOR_Y + 0.1, -2.6); // المكان الجديد بعد القفزة

/* ---------- المشهد 1: محبوسة بالتراب الناشف (18.0 → 20.85) ---------- */
/** لقطة هادية لسطح التراب المتشقق، وفيه نقط ريحة صغيرة محبوسة عم تلمع بهدوء */
const camTrap = camPath([
  {t: 17.7, p: [-10, 26, 34], q: [2, 0, -2], fov: 32},
  {t: 19.4, p: [-6, 15, 22], q: [2, 0, -2], fov: 32},
  {t: 21.2, p: [-3, 9, 14], q: [2.5, 0, -2.5], fov: 32},
]);
const TRAPPED = (() => {
  const r = rng(13);
  return Array.from({length: 70}, () => ({x: 2 + (r() - 0.5) * 34, z: -2 + (r() - 0.5) * 34, s: 0.5 + r() * 0.6, ph: r() * 6.28}));
})();
export const SceneTrapped: React.FC = () => {
  const t = useEpTime(RB[1]);
  const cam = camTrap(t);
  const op = P(t, 18.1, 18.9);
  const items: Puff[] = TRAPPED.map((d) => ({x: d.x, y: 0.25, z: d.z, s: d.s * (1 + 0.1 * Math.sin(t * 2 + d.ph)), op: op * (0.55 + 0.25 * Math.sin(t * 1.6 + d.ph))}));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground cols={['#2a3a55', '#182335', '#0b111b']} fog={[60, 260]} fogColor="#1a2436" />
        <CamRig cam={cam} />
        <SunLights span={30} />
        <CrackedGround size={1400} repeat={30} pebbles={120} seed={5} />
        <Puffs items={items} />
        <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={14} bokeh={2.6} bloom={0.85} bloomThreshold={0.78} />
      </Canvas3D>
    </AbsoluteFill>
  );
};

/* ---------- المشهد 3: البكتيريا (26.6 → 29.05) ---------- */
const camBact = camPath([
  {t: 26.3, p: [-0.5, 1.2, 9.5], q: [2.2, -1.5, -1.0], fov: 32},
  {t: 27.8, p: [0.6, 0.0, 5.6], q: [2.5, -1.45, -1.2], fov: 32},
  {t: 29.4, p: [1.0, -0.6, 4.3], q: [2.6, -1.5, -1.2], fov: 32},
]);
export const SceneBacteria: React.FC = () => {
  const t = useEpTime(RB[3]);
  const cam = camBact(t);
  const {all} = useSoil();
  const fils = useMemo(() => makeColony(COL_AT, new THREE.Vector3(0, 1, 0.2), 21, 16, 1.9), []);
  const grow = clamp((t - 26.75) / 1.7);
  const puffs: Puff[] = useMemo(() => {
    const r = rng(9);
    return Array.from({length: 40}, () => ({x: (r() - 0.5) * 3, y: r(), z: (r() - 0.5) * 3, s: 0.4 + r() * 0.4, op: r()}));
  }, []);
  const items = puffs.map((p) => {
    const u = ((p.y + t * 0.35) % 1);
    return {x: COL_AT.x + p.x * (0.4 + u), y: COL_AT.y + 0.3 + u * 3, z: COL_AT.z + p.z * (0.4 + u), s: p.s * (0.25 + 0.4 * u), op: P(t, 27.6, 28.4) * Math.sin(u * Math.PI) * 0.55};
  });
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground cols={['#2a2420', '#17120f', '#0a0806']} fog={[5, 20]} fogColor="#120e0b" />
        <CamRig cam={cam} offsetY={160} />
        <SoilLights />
        <Grains grains={all} />
        <SoilFloor />
        <Colony fils={fils} grow={grow} glowK={P(t, 27.7, 28.3) * 0.6} />
        <Puffs items={items} />
        <Post focus={[cam.tx, cam.ty + 0.4, cam.tz]} focusRange={2.2} bokeh={3.2} bloom={0.9} bloomThreshold={0.78} />
      </Canvas3D>
      <Chip t={t} a={27.8} b={28.75} y={1420} text="Streptomyces" color={BRAND.cyan} />
    </AbsoluteFill>
  );
};

/* ---------- المشهد 5: ليش؟ + قافز الذيل (33.38 → 51.2) ---------- */
const ST_PATH = (() => {
  // مسار المشي: من الشمال (برا الكادر) لعند المستعمرة
  const Y = FLOOR_Y + 0.12;
  const pts = [new THREE.Vector3(-8.5, Y, 2.4), new THREE.Vector3(-6, Y, 1.9), new THREE.Vector3(-3.4, Y, 1.4), new THREE.Vector3(-0.6, Y, 0.2), new THREE.Vector3(1.25, Y, -0.75)];
  return new THREE.CatmullRomCurve3(pts);
})();
/** وين قافز الذيل (موقع واتجاه وطور المشي) */
const stPose = (t: number) => {
  // 38.8 بيطلع، 39.8 بيوقف جنب حبة الرز، 43.3 بيكمّل لعند المستعمرة، 44.6 بياكل
  const u = lerp(0, 0.46, smooth(38.6, 40.0, t)) + lerp(0, 0.54, smooth(43.2, 44.6, t));
  const p = ST_PATH.getPointAt(clamp(u));
  const tan = ST_PATH.getTangentAt(clamp(u));
  const walking = (t > 38.6 && t < 40.0) || (t > 43.2 && t < 44.6);
  const walk = u * 26;
  let pos = p.clone(), yaw = Math.atan2(-tan.z, tan.x), hop = 0, furca = 0, pitch = 0;
  // ياكل: راسه لتحت شوي ونقرات
  if (t > 44.6 && t < 49.1) pitch = -0.12 - 0.06 * Math.max(0, Math.sin((t - 44.6) * 7));
  // القفزة (49.16 → 50.15): قوس من مكانه للمكان الجديد
  const j = clamp((t - 49.16) / 0.95);
  if (t > 49.0) furca = smooth(49.0, 49.2, t) * (1 - smooth(50.1, 50.6, t));
  if (t > 49.16) {
    const end = ST_PATH.getPointAt(1);
    const e = j * j * (3 - 2 * j);
    pos = end.clone().lerp(NEW_AT.clone().add(new THREE.Vector3(0.6, 0, 0.8)), e);
    pos.y += Math.sin(j * Math.PI) * 2.6;
    hop = j;
    yaw = lerp(yaw, yaw + Math.PI * 1.1, e);
    pitch = Math.sin(j * Math.PI * 2) * 0.6 * (1 - j);
  }
  return {pos, yaw, walk, walking, hop, furca, pitch};
};

const camSpring = camPath([
  {t: 33.0, p: [4.6, 0.4, 4.6], q: [2.4, -1.3, -1.0], fov: 36},
  {t: 35.6, p: [3.0, 0.9, 5.2], q: [2.2, -1.1, -1.0], fov: 36},
  {t: 38.1, p: [2.6, 0.6, 5.0], q: [1.6, -1.3, -0.8], fov: 38},
  {t: 39.5, p: [-2.8, 1.6, 6.0], q: [-4.4, -1.5, 1.3], fov: 40},
  {t: 40.6, p: [-4.6, 4.8, 5.4], q: [-5.0, -1.6, 1.1], fov: 44},
  {t: 41.6, p: [-1.8, -0.6, 4.3], q: [-3.6, -1.6, 1.3], fov: 34},
  {t: 43.0, p: [-1.0, -0.5, 4.2], q: [-2.6, -1.6, 1.1], fov: 34},
  {t: 44.6, p: [2.6, -0.6, 3.3], q: [1.3, -1.65, -0.6], fov: 34},
  {t: 46.4, p: [3.0, -0.9, 2.0], q: [1.7, -1.6, -0.9], fov: 32},
  {t: 48.3, p: [2.8, -0.6, 2.6], q: [1.4, -1.6, -0.7], fov: 32},
  {t: 49.7, p: [1.6, 1.2, 5.2], q: [-0.8, -0.6, -1.2], fov: 38},
  {t: 51.6, p: [-1.0, -0.4, 3.4], q: [-3.0, -1.7, -1.8], fov: 34},
]);

export const SceneSpringtail: React.FC = () => {
  const t = useEpTime(RB[5]);
  const cam = camSpring(t);
  const {all} = useSoil();
  const fils = useMemo(() => makeColony(COL_AT, new THREE.Vector3(0, 1, 0.2), 21, 16, 1.9), []);
  const fils2 = useMemo(() => makeColony(NEW_AT, new THREE.Vector3(0, 1, 0), 33, 7, 1.6), []);
  const spores = useMemo(() => sporePoints(fils), [fils]);
  const st = stPose(t);
  const callOp = P(t, 33.5, 34.4) * (1 - P(t, 44.0, 45.0)) * (0.6 + 0.4 * P(t, 37.3, 38.4));
  const eaten = 0.35 * smooth(44.7, 46.0, t);
  const hi = P(t, 45.9, 46.6) * (1 - P(t, 50.4, 51.0));
  const rice = P(t, 39.7, 40.4, 'power3.out') * (1 - P(t, 41.4, 42.0));
  // خلايا لازقة بجسمه: من 48.2 بتطير لعنده وبتضل عليه، وبـ50.5 بتنزل بالمكان الجديد
  const stick = smooth(48.15, 48.9, t);
  const drop = smooth(50.35, 50.9, t);
  const local = useMemo(() => {
    const r = rng(4);
    return spores.slice(0, 14).map(() => new THREE.Vector3(-0.6 + r() * 1.3, 0.34 + 0.18 + r() * 0.06, (r() - 0.5) * 0.42));
  }, [spores]);
  const bodyQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, st.yaw, st.pitch, 'YXZ'));
  const stuck = local.map((l, i) => {
    const onBody = l.clone().applyQuaternion(bodyQ).add(st.pos);
    const from = spores[i];
    const p = from.clone().lerp(onBody, smooth(48.15 + i * 0.04, 48.75 + i * 0.04, t));
    const ground = NEW_AT.clone().add(new THREE.Vector3((i % 4 - 1.5) * 0.25, 0.1, (Math.floor(i / 4) - 1.5) * 0.25));
    return p.lerp(ground, drop);
  });
  const grow2 = clamp((t - 50.55) / 0.9);
  const tex = scentTex();
  const dist = Math.hypot(cam.x - cam.tx, cam.y - cam.ty, cam.z - cam.tz);
  const focus: [number, number, number] = t > 38.4 && t < 49.3 ? [st.pos.x, st.pos.y + 0.3, st.pos.z] : [cam.tx, cam.ty, cam.tz];
  // أثر الريحة على الأرض (الطريق اللي بيتبعه)
  const trail: Puff[] = useMemo(() => Array.from({length: 26}, (_, k) => {
    const p = ST_PATH.getPointAt(0.3 + (k / 25) * 0.7);
    return {x: p.x, y: p.y + 0.25, z: p.z, s: 0.5, op: k};
  }), []);
  const trailOp = P(t, 42.6, 43.4) * (1 - P(t, 45.0, 45.8));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground cols={['#2a2420', '#17120f', '#0a0806']} fog={[5, 22]} fogColor="#120e0b" />
        <CamRig cam={cam} offsetY={160} />
        <SoilLights />
        <Grains grains={all} />
        <SoilFloor />
        <Colony fils={fils} grow={1} eaten={eaten} spores={1 - stick * 0.85} hi={hi} glowK={0.4 + callOp * 0.6} />
        {grow2 > 0 && <Colony fils={fils2} grow={grow2} spores={0} />}
        <CallWaves t={t} at={COL_AT.clone().add(new THREE.Vector3(0, 0.6, 0))} op={callOp} t0={33.5} />
        <Puffs items={trail.map((p) => ({...p, op: trailOp * 0.35 * (0.6 + 0.4 * Math.sin(t * 3 - p.op * 0.6)), s: 0.6}))} />
        {/* الخلايا اللي لزقت فيه */}
        {stick > 0.01 && stuck.map((p, i) => (
          <mesh key={i} position={p} scale={0.05}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshPhysicalMaterial color="#dff6ff" roughness={0.4} clearcoat={0.6} emissive={BRAND.cyan} emissiveIntensity={hi * 1.4} />
          </mesh>
        ))}
        {t > 38.5 && (
          <group position={st.pos} quaternion={bodyQ}>
            <Springtail walk={st.walk} ant={t} furca={st.furca} bob={st.walking ? Math.abs(Math.sin(st.walk * Math.PI * 2)) * 0.015 : 0} />
          </group>
        )}
        {/* حبة الرز للمقارنة */}
        {rice > 0.01 && (
          <group position={[-5.4, FLOOR_Y + 0.95, 1.0]} rotation={[0, Math.PI / 2 + 0.08, 0]} scale={lerp(0.85, 1, rice)}>
            <RiceGrain op={rice} />
          </group>
        )}
        {/* توهج الريحة فوق المستعمرة */}
        <sprite position={[COL_AT.x, COL_AT.y + 0.8, COL_AT.z]} scale={[3, 3, 1]}>
          <spriteMaterial map={tex} color="#ff9a52" transparent opacity={0.25 + callOp * 0.25} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
        <Post focus={focus} focusRange={Math.max(1.6, dist * 0.3) + rice * 3} bokeh={3} bloom={0.85} bloomThreshold={0.8} />
      </Canvas3D>
      <Chip t={t} a={39.9} b={41.2} y={1420} text="~6 ملم" sub="حبة رز" color={BRAND.cyan} />
      <Chip t={t} a={41.55} b={43.0} y={1420} text="Springtail" sub="قافز الذيل" />
    </AbsoluteFill>
  );
};

/* =====================================================================
 * المشهد 2: المسبح (20.85 → 26.6) — متر
 * ===================================================================== */
const camPool = camPath([
  {t: 20.5, p: [-20, 30, 30], q: [0, 0, 0], fov: 34},
  {t: 22.9, p: [-9, 15, 16], q: [0, 4.0, 0], fov: 34},
  {t: 23.7, p: [-7, 11, 13], q: [0, 2.6, 0], fov: 34},
  {t: 24.3, p: [-5, 7, 10], q: [0, 0.4, 0], fov: 34},
  {t: 25.5, p: [-10, 34, 26], q: [0, 0, 0], fov: 34},
  {t: 27.0, p: [-6, 48, 30], q: [0, 0, 0], fov: 34},
]);
export const ScenePool: React.FC = () => {
  const t = useEpTime(RB[2]);
  const cam = camPool(t);
  const fall = P(t, 23.2, 24.3, 'power2.in');
  const dropY = lerp(6.5, 0.15, fall);
  const age = t - 24.3;
  const spread = smooth(24.6, 26.2, t);
  const tex = scentTex();
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground cols={['#2a3a55', '#182335', '#0b111b']} fog={[60, 200]} fogColor="#1a2436" />
        <CamRig cam={cam} />
        <StudioEnv warm={1.2} />
        <ambientLight intensity={0.45} color="#a8bedf" />
        <directionalLight position={[-30, 40, 20]} intensity={2.4} color="#ffd9b0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} />
        <directionalLight position={[30, 10, -20]} intensity={0.6} color={BRAND.cyan} />
        <PoolDeck />
        <PoolTiles />
        <WaterSurface t={t} size={[50, 25]} repeat={8} color="#2f8fd0" opacity={0.78} position={[0, 0, 0]} speed={0.01} />
        <LaneRopes />
        {/* القطرة الوحدة */}
        {t > 23.1 && t < 24.35 && (
          <group position={[0, dropY, 0]}>
            <mesh scale={[0.3, 0.36, 0.3]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#ffb070" emissive="#ff8a3d" emissiveIntensity={1.6} toneMapped={false} /></mesh>
            <sprite scale={[1.3, 1.3, 1]}><spriteMaterial map={tex} color="#ffa060" transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
          </group>
        )}
        <Ripples age={age} at={[0, 0.05, 0]} n={5} speed={3.2} op={0.8} />
        {/* الريحة بتنتشر بكل المسبح (خفيف كتير) */}
        {spread > 0.01 && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} scale={[lerp(0.5, 25, spread), lerp(0.5, 12.5, spread), 1]}>
            <circleGeometry args={[1, 64]} />
            <meshBasicMaterial map={tex} color="#ff9a52" transparent opacity={0.42 * (1 - spread * 0.55)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        )}
        <Post focus={t < 24.4 ? [0, dropY, 0] : [0, 0, 0]} focusRange={30} bokeh={0.8} bloom={0.8} bloomThreshold={0.8} />
      </Canvas3D>
      <Chip t={t} a={24.5} b={26.2} y={1420} text="50 × 25 م" sub="مسبح أولمبي" color={BRAND.cyan} />
    </AbsoluteFill>
  );
};

/* =====================================================================
 * المشهد 4: الإيد بترش موية (29.05 → 33.38) — سم
 * ===================================================================== */
const camHand = camPath([
  {t: 28.7, p: [22, 30, 62], q: [2, 15, 0], fov: 34},
  {t: 30.4, p: [16, 25, 56], q: [0, 13, 0], fov: 34},
  {t: 31.8, p: [10, 18, 50], q: [-2, 9, 0], fov: 34},
  {t: 33.8, p: [6, 16, 46], q: [-3, 8, 0], fov: 34},
]);
const DRIPS = (() => {
  const r = rng(61);
  return Array.from({length: 14}, (_, i) => ({x: -4.6 + (r() - 0.5) * 2.6, z: (r() - 0.5) * 2.4, t0: 29.6 + r() * 0.9, s: 0.18 + r() * 0.14, i}));
})();
const HAND_Y = 11;
export const SceneHand: React.FC = () => {
  const t = useEpTime(RB[4]);
  const cam = camHand(t);
  // نفضة خفيفة للإيد
  const flick = Math.sin(clamp((t - 29.45) / 0.7) * Math.PI) * 0.22;
  const wet = DRIPS.map((d) => {
    const hitT = d.t0 + Math.sqrt((2 * HAND_Y) / 980) * 3.2; // سقوط بطيء شوي (للوضوح)
    return {x: d.x, z: d.z, r: 0.5 + d.s * 2.2, k: P(t, hitT, hitT + 0.4), hitT};
  });
  const scentOp = P(t, 30.9, 31.9) * (1 - P(t, 33.0, 33.4) * 0.3);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground cols={['#2a3a55', '#182335', '#0b111b']} fog={[40, 120]} fogColor="#1a2436" />
        <CamRig cam={cam} />
        <SunLights span={22} />
        <CrackedGround size={240} repeat={4} pebbles={90} seed={7} wet={wet} />
        {/* ذراع بشرية واقعية (نفس مجسّم حلقة المسكنات). الوحدة دسم → ×10 سم. الأصابع لتحت-شمال، الكف لتحت */}
        <group position={[30.4, 36.7 + flick * 3, 2]} rotation={[0, 0.35, 0]}>
          <group rotation={[0, 0, -1.17 + flick * 0.35]}>
            <group rotation={[0, Math.PI, 0]} scale={10}>
              <Arm />
            </group>
          </group>
        </group>
        {/* قطرات نازلة من الأصابع */}
        {DRIPS.map((d, i) => {
          const hitT = wet[i].hitT;
          if (t < d.t0 || t > hitT) return null;
          const u = (t - d.t0) / (hitT - d.t0);
          const y = lerp(HAND_Y - 0.4, d.s, u * u);
          return <mesh key={i} position={[d.x, y, d.z]} scale={[d.s, d.s * 1.15, d.s]}><sphereGeometry args={[1, 20, 14]} /><meshPhysicalMaterial color="#e2f4ff" roughness={0} clearcoat={1} transparent opacity={0.6} envMapIntensity={2.5} /></mesh>;
        })}
        {/* ريحة طالعة من التراب المبلول */}
        <ScentWisps t={t} n={46} area={6} rise={8} op={scentOp * 0.6} size={1.6} period={2.8} center={[-3.4, 0, 0]} toward={[cam.x, cam.y * 0.6, cam.z * 0.6]} />
        <Post focus={[-3, 2, 0]} focusRange={8} bokeh={2.4} bloom={0.75} bloomThreshold={0.82} />
      </Canvas3D>
    </AbsoluteFill>
  );
};

/* =====================================================================
 * المشهد 6: مطر خفيف بعد أيام ناشفة (51.2 → 57.64) — ملم، نفس عالم المشهد 0
 * ===================================================================== */
const camRainEnd = camPath([
  {t: 50.9, p: [-11, 9, 22], q: [3, 1.0, -3], fov: 34},
  {t: 53.4, p: [-9, 8, 18], q: [2, 2.0, -2.5], fov: 32},
  {t: 55.5, p: [-10, 21, 23], q: [0, 13, -1], fov: 30},
  {t: T_END, ...HOOK_KEY},
]);
const LIGHT_RAIN = (() => {
  const r = rng(71);
  const out: {x: number; z: number; hit: number; s: number; i: number}[] = [];
  let i = 0;
  while (out.length < 22) {
    const x = -6 + r() * 20, z = -16 + r() * 20;
    if (Math.hypot(x, z) < 4.2) continue;
    // كثافة بتزيد مع الوقت (مطر خفيف عم يبلّش)
    const u = Math.pow(r(), 0.7);
    out.push({x, z, hit: 51.3 + u * 4.7, s: 0.9 + r() * 0.6, i: i++});
  }
  return out;
})();
/** القطرة البطلة بآخر الحلقة: بتنزل لحد ما توصل وضع أول فريم (HERO_Y0) */
const heroEndY = monotone([55.7, T_END], [HERO_Y0 + 22, HERO_Y0]);
export const SceneRainEnd: React.FC = () => {
  const t = useEpTime(RB[6]);
  const cam = camRainEnd(t);
  const fadeEnd = 1 - P(t, 56.3, 57.5);
  const wet = LIGHT_RAIN.map((d) => ({x: d.x, z: d.z, r: d.s * 2.3, k: P(t, d.hit, d.hit + 0.35) * fadeEnd}));
  const haze: Puff[] = [], spark: Puff[] = [];
  LIGHT_RAIN.forEach((d) => {
    const age = t - d.hit;
    if (age <= 0 || age > 4.5) return;
    const r = rng(300 + d.i);
    // رذاذ ناعم طالع (نفس اللي شفناه بالتصوير البطيء)
    for (let k = 0; k < 8; k++) {
      const v = 3 + r() * 5, kk = 1.4;
      const up = (v * (1 - Math.exp(-kk * age))) / kk + age * 0.4;
      spark.push({x: d.x + (r() - 0.5) * 2.2 * (0.4 + age * 0.3), y: up + 0.3, z: d.z + (r() - 0.5) * 2.2 * (0.4 + age * 0.3), s: 0.16 + r() * 0.18, op: clamp(age * 8) * Math.exp(-age * 0.6)});
    }
    // غيمة ريحة دافية خفيفة
    for (let k = 0; k < 3; k++) {
      haze.push({x: d.x + Math.sin(age + k * 2) * 1.2, y: 1 + age * (1.6 + k * 0.6), z: d.z + Math.cos(age + k) * 1.2, s: 3 + age * 1.8, op: clamp(age * 2) * Math.exp(-age * 0.5) * 0.3, col: '#ffb27a'});
    }
  });
  const rainOp = lerp(0.12, 0.4, P(t, 51.5, 54));
  const fallingDrop = (d: typeof LIGHT_RAIN[number]) => {
    const u = (t - (d.hit - 0.6)) / 0.6;
    if (u < 0 || u > 1) return null;
    return <group key={d.i} position={[d.x, lerp(45, d.s * 0.95, u)  - d.s * 0.95, d.z]}><RainDrop r={d.s} /></group>;
  };
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground cols={['#2a3a55', '#182335', '#0b111b']} fog={[60, 260]} fogColor="#1a2436" />
        <CamRig cam={cam} />
        <SunLights span={30} />
        <CrackedGround size={1400} repeat={30} pebbles={160} fine={60} fineR={9} clear={2.9} wet={wet} />
        <RainStreaks t={t} n={70} box={[700, 420, 420]} center={[0, 160, -330]} speed={900} len={40} width={0.45} op={rainOp} />
        {LIGHT_RAIN.map(fallingDrop)}
        {/* حلقة رذاذ عند كل ضربة */}
        {LIGHT_RAIN.map((d) => {
          const h = t - d.hit;
          if (h <= 0 || h > 0.6) return null;
          return Array.from({length: 10}, (_, k) => {
            const a = (k / 10) * Math.PI * 2, rr = d.s * (1.4 + h * 4);
            return <mesh key={d.i * 20 + k} position={[d.x + Math.cos(a) * rr, 0.2 + Math.sin(h * 5) * 0.9 * (1 - h / 0.6), d.z + Math.sin(a) * rr]} scale={0.09 * (1 - h / 0.6)}><sphereGeometry args={[1, 8, 6]} /><meshPhysicalMaterial color="#e6f5ff" roughness={0} clearcoat={1} transparent opacity={0.75} /></mesh>;
          });
        })}
        <Puffs items={haze.map((p) => ({...p, op: p.op * fadeEnd}))} />
        <Puffs items={spark.map((p) => ({...p, op: p.op * fadeEnd}))} />
        {t > 55.7 && (
          <group position={[0, heroEndY(t) - R_DROP * 0.9, 0]}>
            <RainDrop r={R_DROP} t={t} />
          </group>
        )}
        <Post focus={t > 55.7 ? [0, heroEndY(t), 0] : [cam.tx, cam.ty, cam.tz]} focusRange={t > 55.7 ? 6 : 14} bokeh={3.2} bloom={0.75} bloomThreshold={0.82} />
      </Canvas3D>
    </AbsoluteFill>
  );
};

export const SCENES = [SceneDrop, SceneTrapped, ScenePool, SceneBacteria, SceneHand, SceneSpringtail, SceneRainEnd];
