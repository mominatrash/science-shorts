import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useRefTime} from '../lib/time';
import {BrandBackground, CamRig, Post, StudioEnv, WaterSurface, project} from '../three/common';
import {Comet} from '../three/Comet';
import {COMET, cloudPuff} from '../three/textures';
import {BRAND, FPS, H, P, W, clamp, fmt, lerp, rng, shake, track} from '../lib/anim';

// المشهد D: حوض المي (20.9 → 36.3)
const T0 = 20.9;
const TK = {w: 12, h: 4.2, d: 4.6, wl: 1.0}; // الحوض: مركزه عند الأصل، سطح المي على y=wl
const T_PRESS = 24.97, T_FAST = 27.3, T_CRACK = 32.53;
const WIN = 6; // الشباك اللي بيطلع عنده الشق

// زاوية الشباك (فوق، جهة الذيل) بإحداثيات الطيارة
const cornerLocal = (() => {
  const phi = COMET.winPhi, r = COMET.R, h = COMET.winSize / 2;
  const x = COMET.winX0 + WIN * COMET.winPitch + h;
  return new THREE.Vector3(x, Math.sin(phi) * r + Math.cos(phi) * h, Math.cos(phi) * r - Math.sin(phi) * h);
})();

const PY_END = -0.35;
const camAt = track(
  {x: -13, y: 12.5, z: 21, tx: 0, ty: 1.6, tz: 0, fov: 34, roll: 0},
  (tl, o) => {
    const at = (g: number) => g - T0;
    tl.to(o, {x: -11.5, y: 8.5, z: 19.5, ty: 0.2, duration: 2.7, ease: 'power2.inOut'}, at(21.5))
      .to(o, {x: -9.5, y: 6.8, z: 16.5, duration: 3.6, ease: 'sine.inOut'}, at(24.2))
      .to(o, {x: -6.5, y: 4.6, z: 12, tx: -0.6, ty: 0, duration: 5, ease: 'sine.inOut'}, at(27.4))
      // زوم على زاوية الشباك
      .to(o, {x: cornerLocal.x - 0.3, y: cornerLocal.y + PY_END + 0.4, z: cornerLocal.z + 1.3, tx: cornerLocal.x, ty: cornerLocal.y + PY_END, tz: cornerLocal.z, fov: 30, duration: 0.76, ease: 'expo.inOut'}, at(33.86))
      .to(o, {x: cornerLocal.x - 0.18, z: cornerLocal.z + 1.1, duration: 1.7, ease: 'sine.inOut'}, at(34.62));
  },
);

// طور الضغط: دورات بتسرع (chirp) من 0.8 لـ7 دورات بالثانية
const inflation = (t: number) => {
  if (t < T_PRESS || t > T_CRACK) return 0;
  let ph = 2 * Math.PI * 0.8 * (Math.min(t, T_FAST) - T_PRESS);
  if (t > T_FAST) {
    const tt = t - T_FAST, f0 = 0.8, f1 = 7;
    ph += 2 * Math.PI * (f0 * tt + (0.5 * (f1 - f0) / (T_CRACK - T_FAST)) * tt * tt);
  }
  return 0.5 - 0.5 * Math.cos(ph);
};

const Gauge: React.FC<{v: number; op: number}> = ({v, op}) => {
  const ang = -215 + 250 * v;
  return (
    <svg width={220} height={220} viewBox="-110 -110 220 220" style={{position: 'absolute', left: 690, top: 800, opacity: op}}>
      <circle r={100} fill="#151f30e6" stroke="#ffffff55" strokeWidth={6} />
      <path d="M-70,50 A86,86 0 1 1 70,50" fill="none" stroke="#ffffff22" strokeWidth={14} />
      <path d="M45,-74 A86,86 0 0 1 70,50" fill="none" stroke={BRAND.red} strokeWidth={14} />
      {Array.from({length: 11}, (_, i) => {
        const a = ((-215 + i * 25) * Math.PI) / 180;
        return <line key={i} x1={Math.cos(a) * 62} y1={Math.sin(a) * 62} x2={Math.cos(a) * 74} y2={Math.sin(a) * 74} stroke="#fff" strokeWidth={3} opacity={0.7} />;
      })}
      <path d="M0,-8 L66,0 L0,8 Z" fill={BRAND.orange} transform={`rotate(${ang})`} />
      <circle r={12} fill="#fff" />
      <text y={72} textAnchor="middle" fontSize={32} fontWeight={800} fill="#ffffffcc" style={{fontFamily: 'Cairo'}}>ضغط</text>
    </svg>
  );
};

export const SceneTank: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useRefTime(T0);
  const cam = camAt(t - T0);
  const sh = shake(t, [[T_CRACK, 18]]);
  const inf = inflation(t);

  // نزول الطيارة بالحبال
  const low = P(t, 21.5, 23.4, 'power2.inOut');
  const py = lerp(5.2, PY_END, low);
  const splashQ = t - 22.65;
  const cableOp = 1 - P(t, 24.5, 25.2);
  const zoom = P(t, 33.86, 34.62, 'power2.inOut');
  const waterOp = 1 - 0.85 * zoom;

  const puff = useMemo(() => cloudPuff(5), []);
  const bubbles = useMemo(() => {
    const r = rng(31);
    return Array.from({length: 40}, () => ({x: (r() - 0.5) * (TK.w - 1), z: (r() - 0.5) * (TK.d - 0.6), s: 0.04 + r() * 0.08, sp: 0.5 + r() * 0.8, ph: r() * 10}));
  }, []);
  const arrows = useMemo(() => Array.from({length: 10}, (_, i) => ({x: -3.4 + i * 0.75, up: i % 2 === 0})), []);

  const crackP = P(t, T_CRACK, T_CRACK + 0.4, 'power3.out');
  const count = t < T_FAST ? 0 : Math.round(1830 * Math.pow(clamp((t - T_FAST) / (T_CRACK - 0.05 - T_FAST)), 2.2));
  const needle = t > T_PRESS && t < T_CRACK ? 0.15 + 0.8 * inf : t >= T_CRACK ? 0.95 : 0.1;

  const cornerWorld: [number, number, number] = [cornerLocal.x, cornerLocal.y + py, cornerLocal.z];
  const cs = project(cam, cornerWorld);
  const ringOp = P(t, 34.6, 34.9);

  const steel = <meshStandardMaterial color="#56647b" metalness={0.8} roughness={0.35} />;
  const beams: [number, number, number, number, number, number][] = [];
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => beams.push([sx * TK.w / 2, 0, sz * TK.d / 2, 0.12, TK.h, 0.12])));
  [-1, 1].forEach((sy) => [-1, 1].forEach((sz) => beams.push([0, sy * TK.h / 2, sz * TK.d / 2, TK.w, 0.12, 0.12])));
  [-1, 1].forEach((sy) => [-1, 1].forEach((sx) => beams.push([sx * TK.w / 2, sy * TK.h / 2, 0, 0.12, 0.12, TK.d])));

  const waterH = TK.wl + TK.h / 2;

  return (
    <AbsoluteFill style={{fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[16, 60]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <StudioEnv />
        <ambientLight intensity={0.35} color="#8fb0d8" />
        <spotLight position={[-4, 12, 6]} angle={0.6} penumbra={0.8} intensity={420} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} />
        <directionalLight position={[6, 4, -6]} intensity={0.8} color="#5ad1ff" />
        <pointLight position={[cornerLocal.x, cornerLocal.y + py + 0.3, cornerLocal.z + 0.4]} intensity={t > T_CRACK ? 1.0 * (0.7 + 0.3 * Math.sin(t * 12)) : 0} distance={2} color="#ff4d5e" />

        {/* أرضية الهنغار */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -TK.h / 2 - 0.06, 0]} receiveShadow>
          <planeGeometry args={[80, 80]} />
          <meshStandardMaterial color="#1a2433" roughness={0.85} />
        </mesh>
        {/* هيكل الحوض */}
        {beams.map((b, i) => (
          <mesh key={i} position={[b[0], b[1], b[2]]} castShadow>
            <boxGeometry args={[b[3], b[4], b[5]]} />
            {steel}
          </mesh>
        ))}
        {/* قاع الحوض */}
        <mesh position={[0, -TK.h / 2 + 0.02, 0]} receiveShadow>
          <boxGeometry args={[TK.w, 0.04, TK.d]} />
          <meshStandardMaterial color="#123049" roughness={0.6} />
        </mesh>
        {/* زجاج */}
        <mesh position={[0, 0, 0]} renderOrder={3}>
          <boxGeometry args={[TK.w - 0.02, TK.h - 0.02, TK.d - 0.02]} />
          <meshPhysicalMaterial color="#cfe9ff" transparent opacity={0.08} roughness={0.05} metalness={0.1} envMapIntensity={1.5} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        {/* حجم المي */}
        <mesh position={[0, -TK.h / 2 + waterH / 2, 0]} renderOrder={2}>
          <boxGeometry args={[TK.w - 0.06, waterH, TK.d - 0.06]} />
          <meshStandardMaterial color="#1f7fc4" transparent opacity={0.32 * waterOp} roughness={0.2} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <WaterSurface t={t} size={[TK.w - 0.06, TK.d - 0.06]} repeat={4} color="#3fa9e8" opacity={0.55 * waterOp} position={[0, TK.wl + (splashQ > 0 && splashQ < 1.4 ? 0.05 * Math.sin(splashQ * 14) * Math.exp(-splashQ * 2) : 0), 0]} speed={0.03} />

        {/* الطيارة */}
        <group position={[0, py, 0]}>
          <Comet inflate={inf} crack={t > T_CRACK ? {i: WIN, p: crackP} : undefined} />
          {/* أسهم الضغط */}
          {t > T_PRESS && t < T_CRACK && arrows.map((a, i) => (
            <group key={i} position={[a.x, a.up ? 0.5 + 0.18 * inf : -0.5 - 0.18 * inf, 0.3]} rotation={[0, 0, a.up ? 0 : Math.PI]} scale={0.7 + 0.5 * inf}>
              <mesh position={[0, 0.08, 0]}>
                <cylinderGeometry args={[0.018, 0.018, 0.16, 8]} />
                <meshBasicMaterial color={new THREE.Color(BRAND.orange).multiplyScalar(1.6)} toneMapped={false} transparent opacity={0.3 + 0.7 * inf} />
              </mesh>
              <mesh position={[0, 0.2, 0]}>
                <coneGeometry args={[0.05, 0.1, 12]} />
                <meshBasicMaterial color={new THREE.Color(BRAND.orange).multiplyScalar(1.6)} toneMapped={false} transparent opacity={0.3 + 0.7 * inf} />
              </mesh>
            </group>
          ))}
        </group>
        {/* الحبال */}
        {cableOp > 0.01 && [-2.2, 2.2].map((x) => (
          <mesh key={x} position={[x, (py + 0.45 + 20) / 2, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 20 - py - 0.45, 6]} />
            <meshStandardMaterial color="#8fa0ba" metalness={0.7} roughness={0.4} transparent opacity={cableOp} />
          </mesh>
        ))}

        {/* رذاذ لحظة الدخول */}
        {splashQ > 0 && splashQ < 1.4 && (
          <>
            {[0, 1].map((k) => (
              <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[0, TK.wl + 0.02, 0]}>
                <ringGeometry args={[1 + splashQ * (3 - k), 1.15 + splashQ * (3 - k), 48]} />
                <meshBasicMaterial color="#e6f7ff" transparent opacity={1 - splashQ / 1.4} depthWrite={false} />
              </mesh>
            ))}
            {[-2.5, 0, 2.5].map((x) => (
              <sprite key={x} position={[x, TK.wl + 0.4 + splashQ * 0.9, 0.3]} scale={[1.6 + splashQ * 2, 1.2 + splashQ * 2.2, 1]}>
                <spriteMaterial map={puff} color="#eaf7ff" transparent opacity={Math.max(0, 0.9 - splashQ * 0.8)} depthWrite={false} />
              </sprite>
            ))}
          </>
        )}
        {/* فقاعات */}
        {t > 22.7 && bubbles.map((b, i) => {
          const y = -TK.h / 2 + ((b.ph + t * b.sp) % waterH);
          return (
            <mesh key={i} position={[b.x + 0.06 * Math.sin(t * 2 + b.ph), y, b.z]}>
              <sphereGeometry args={[b.s, 10, 8]} />
              <meshPhysicalMaterial color="#e8f7ff" transparent opacity={0.45 * (1 - P(t, 33.6, 34.2))} roughness={0} metalness={0.2} depthWrite={false} />
            </mesh>
          );
        })}

        <Post focus={zoom > 0.3 ? cornerWorld : [0, py, 0]} bokeh={zoom > 0.3 ? 6 : 2.5} bloom={1.1} aberration={t > T_CRACK && t < T_CRACK + 0.8 ? 0.008 * Math.exp(-(t - T_CRACK) * 5) : 0} />
      </ThreeCanvas>

      <Gauge v={needle} op={P(t, 24.8, 25.2) * (1 - P(t, 33.7, 34.1))} />
      <div style={{position: 'absolute', left: 150, top: 790, width: 300, textAlign: 'center', opacity: P(t, 27.2, 27.5) * (1 - P(t, 33.7, 34.1))}}>
        <div style={{fontSize: 120, fontWeight: 900, lineHeight: 1.1, color: t > T_CRACK ? BRAND.red : '#fff', fontVariantNumeric: 'tabular-nums', textShadow: '0 6px 30px #000a'}}>{fmt(count)}</div>
        <div dir="rtl" style={{fontSize: 42, fontWeight: 700, color: BRAND.cyan}}>رحلة</div>
      </div>
      {/* حلقة متقطعة حوالين الزاوية */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: ringOp}}>
        <circle cx={cs.x} cy={cs.y} r={120} fill="none" stroke={BRAND.red} strokeWidth={6} strokeDasharray="22 16" transform={`rotate(${t * 40},${cs.x},${cs.y})`} />
      </svg>
      <AbsoluteFill style={{background: '#ff3b3b', opacity: t > T_CRACK && t < T_CRACK + 0.5 ? 0.3 * (1 - (t - T_CRACK) / 0.5) : 0}} />
    </AbsoluteFill>
  );
};
