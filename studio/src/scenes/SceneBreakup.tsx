import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useRefTime} from '../lib/time';
import {BrandBackground, CamRig, EnableClipping, Post, StudioEnv, WaterSurface} from '../three/common';
import {Comet} from '../three/Comet';
import {glow, cloudPuff} from '../three/textures';
import {BRAND, FPS, H, P, W, clamp, lerp, rng, shake, track} from '../lib/anim';

// المشهد C: خط زمني 1954 + تفكك الطيارة فوق البحر المتوسط (14.6 → 20.9)
const T0 = 14.6;
const TB = 17.9; // لحظة التفكك (متزامنة مع صوت الانفجار)
const ALT = 6.5;
const G = 2.3;

const PIECES = [
  {clip: [-5, -1.25] as [number, number], cx: -2.6, vx: -1.6, vy: 0.5, rz: 0.7, rx: -0.15},
  {clip: [-1.25, 1.85] as [number, number], cx: 0.3, vx: -0.5, vy: 0.25, rz: -0.2, rx: 0.35},
  {clip: [1.85, 5] as [number, number], cx: 3.2, vx: 1.1, vy: 0.7, rz: -1.0, rx: 0.25},
];

const camAt = track(
  {x: -10, y: 9.2, z: 19.5, tx: -0.3, ty: 5.8, tz: 0, fov: 36, roll: 0},
  (tl, o) => {
    const at = (g: number) => g - T0;
    tl.to(o, {x: -8.4, z: 18, duration: 3.2, ease: 'sine.inOut'}, 0)
      .to(o, {x: -7.2, y: 8.6, z: 20.5, ty: 4.8, duration: 1.0, ease: 'power3.out'}, at(TB))
      .to(o, {x: -6.4, y: 6.6, z: 21.5, ty: 2.2, duration: 2.0, ease: 'sine.inOut'}, at(18.9));
  },
);

const Timeline: React.FC<{t: number}> = ({t}) => {
  const op = P(t, 14.75, 15.05) * (1 - P(t, 17.35, 17.75));
  const fp = P(t, 15.1, 16.95);
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل'];
  const x0 = 900, x1 = 180; // من اليمين لليسار
  const pins = [{x: x0, n: 'إلبا', tt: 15.2}, {x: x1, n: 'نابولي', tt: 16.95}];
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 610, height: 300, opacity: op, transform: `translateY(${(1 - op) * 30}px)`}}>
      <svg width={960} height={300} viewBox="60 790 960 300" style={{overflow: 'visible'}}>
        <text x={x0} y={850} textAnchor="middle" fontSize={46} fontWeight={800} fill={BRAND.orange} style={{fontFamily: 'Cairo'}}>1954</text>
        <line x1={x1} y1={910} x2={x0} y2={910} stroke="#ffffff33" strokeWidth={10} strokeLinecap="round" />
        <line x1={x0} y1={910} x2={lerp(x0, x1, fp)} y2={910} stroke={BRAND.orange} strokeWidth={10} strokeLinecap="round" />
        {months.map((m, i) => {
          const x = x0 - (i * (x0 - x1)) / 3;
          return (
            <g key={m}>
              <circle cx={x} cy={910} r={12} fill="#151f30" stroke="#ffffff88" strokeWidth={4} />
              <text x={x} y={980} textAnchor="middle" fontSize={38} fontWeight={700} fill="#ffffffcc" style={{fontFamily: 'Cairo'}}>{m}</text>
            </g>
          );
        })}
        {pins.map((p) => {
          const q = clamp(P(t, p.tt, p.tt + 0.35, 'back.out(2)'), 0, 1.2);
          const pr = ((t - p.tt) % 1.2) / 1.2;
          return (
            <g key={p.n} opacity={clamp(q * 2)} transform={`translate(${p.x},910) scale(${q}) translate(${-p.x},-910)`}>
              {t > p.tt && <circle cx={p.x} cy={910} r={20 + pr * 50} fill="none" stroke={BRAND.red} strokeWidth={4} opacity={1 - pr} />}
              <circle cx={p.x} cy={910} r={16} fill={BRAND.red} />
              <rect x={p.x - 85} y={1010} width={170} height={64} rx={32} fill={BRAND.red} />
              <text x={p.x} y={1054} textAnchor="middle" fontSize={38} fontWeight={800} fill="#fff" style={{fontFamily: 'Cairo'}}>{p.n}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const SceneBreakup: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useRefTime(T0);
  const cam = camAt(t - T0);
  const sh = shake(t, [[TB, 14]]);
  const tau = Math.max(0, t - TB);
  const pre = t > 17.35 && t < TB ? (t - 17.35) / 0.55 : 0;

  const fire = useMemo(() => glow('#fff3c4', '#ff6a2b'), []);
  const smokeTex = useMemo(() => cloudPuff(7), []);
  const debris = useMemo(() => {
    const r = rng(77);
    return Array.from({length: 40}, () => ({vx: (r() - 0.5) * 5, vy: r() * 3 + 0.5, vz: (r() - 0.5) * 3, rs: (r() - 0.5) * 20, s: 0.04 + r() * 0.1, orange: r() < 0.3}));
  }, []);
  const smoke = useMemo(() => {
    const r = rng(9);
    return Array.from({length: 16}, () => ({a: r() * 6.28, v: 0.6 + r() * 1.4, d: r() * 0.4, x0: (r() - 0.5) * 1.5}));
  }, []);

  // موقع كل قطعة
  const pieceAt = (pc: (typeof PIECES)[number]) => {
    if (t < TB) {
      const j = pre * 0.03 * Math.sin(t * 80 + pc.cx);
      return {p: [j, ALT + 0.06 * Math.sin(t * 1.4), 0] as [number, number, number], r: [0.01 * Math.sin(t), 0, 0] as [number, number, number], y: ALT};
    }
    const x = pc.vx * tau, y = ALT + pc.vy * tau - 0.5 * G * tau * tau;
    // القطعة بتدور حول مركزها
    const rz = pc.rz * tau, rx = pc.rx * tau;
    const c = Math.cos(rz), s = Math.sin(rz);
    // تعويض الدوران حول مركز القطعة (cx)
    const px = x + pc.cx - (pc.cx * c), py = y - pc.cx * s;
    return {p: [px, Math.max(py, -1), 0] as [number, number, number], r: [rx, 0, rz] as [number, number, number], y};
  };

  const tHit = (pc: (typeof PIECES)[number]) => TB + (pc.vy + Math.sqrt(pc.vy * pc.vy + 2 * G * ALT)) / G;

  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <EnableClipping />
        <BrandBackground fog={[18, 90]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <StudioEnv />
        <ambientLight intensity={0.3} color="#8fb0d8" />
        <directionalLight position={[8, 14, 6]} intensity={3.2} color="#ffe2c2" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
        <directionalLight position={[-8, 3, -6]} intensity={0.6} color="#5ad1ff" />
        {tau > 0 && <pointLight position={[0.3, ALT, 1]} intensity={60 * Math.exp(-tau * 1.5)} distance={14} color="#ff7a2e" />}

        <WaterSurface t={t} size={[400, 400]} repeat={60} color="#0b3a66" position={[0, 0, 0]} speed={0.05} />

        {PIECES.map((pc, i) => {
          const st = pieceAt(pc);
          const sunk = t > tHit(pc) ? P(t, tHit(pc), tHit(pc) + 0.6) : 0;
          return (
            <group key={i} position={st.p} rotation={st.r} visible={sunk < 1}>
              <Comet clipX={pc.clip} />
              {/* حواف القص بتولّع */}
              {tau > 0 && pc.clip.map((cx, k) => (Math.abs(cx) < 4.5 ? (
                <mesh key={k} position={[cx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.43, 0.035, 8, 40]} />
                  <meshBasicMaterial color={new THREE.Color('#ff8a3d').multiplyScalar(3)} transparent opacity={Math.max(0, 1 - tau * 0.45)} toneMapped={false} />
                </mesh>
              ) : null))}
            </group>
          );
        })}

        {/* كرة النار + الدخان */}
        {tau > 0 && (
          <>
            <sprite position={[0.3, ALT, 0.5]} scale={[2 + tau * 4, 2 + tau * 4, 1]}>
              <spriteMaterial map={fire} transparent opacity={Math.max(0, 1 - tau * 1.4)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
            </sprite>
            {smoke.map((s, i) => {
              const q = tau - s.d;
              if (q <= 0) return null;
              return (
                <sprite key={i} position={[0.3 + s.x0 + Math.cos(s.a) * s.v * q, ALT + Math.sin(s.a) * s.v * q * 0.6 + 0.2 * q, 0.2]} scale={[0.6 + q * 1.8, 0.6 + q * 1.8, 1]}>
                  <spriteMaterial map={smokeTex} color="#5b6474" transparent opacity={Math.max(0, 0.65 - q * 0.25)} depthWrite={false} />
                </sprite>
              );
            })}
            {debris.map((d, i) => {
              const y = ALT + d.vy * tau - 0.5 * G * 1.3 * tau * tau;
              if (y < 0) return null;
              return (
                <mesh key={i} position={[0.3 + d.vx * tau, y, d.vz * tau]} rotation={[d.rs * tau, d.rs * tau * 0.7, 0]}>
                  <boxGeometry args={[d.s, d.s * 0.4, d.s * 0.7]} />
                  {d.orange ? <meshBasicMaterial color={new THREE.Color('#ffa24d').multiplyScalar(2)} toneMapped={false} /> : <meshStandardMaterial color="#c9d1dd" metalness={0.6} roughness={0.4} />}
                </mesh>
              );
            })}
          </>
        )}

        {/* رذاذ لما القطع تضرب المي */}
        {PIECES.map((pc, i) => {
          const th = tHit(pc), q = t - th;
          if (q < 0 || q > 1.8) return null;
          const x = pieceAt({...pc}).p[0];
          return (
            <group key={i} position={[x, 0.02, 0]}>
              {[0, 1].map((k) => (
                <mesh key={k} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.4 + q * (2.4 - k), 0.5 + q * (2.4 - k), 48]} />
                  <meshBasicMaterial color="#cfefff" transparent opacity={Math.max(0, 0.8 - q / 1.8)} depthWrite={false} />
                </mesh>
              ))}
              <sprite position={[0, 0.6 + q * 0.8, 0]} scale={[1.2 + q * 2, 1.6 + q * 2.4, 1]}>
                <spriteMaterial map={smokeTex} color="#e8f6ff" transparent opacity={Math.max(0, 0.9 - q * 0.7)} depthWrite={false} />
              </sprite>
            </group>
          );
        })}

        <Post focus={t < TB + 1 ? [0, ALT, 0] : [0, lerp(ALT, 1, P(t, TB + 1, 20.5)), 0]} bokeh={2.5} bloom={1.1} aberration={tau > 0 && tau < 0.8 ? 0.008 * Math.exp(-tau * 5) : 0} />
      </ThreeCanvas>
      <Timeline t={t} />
      <AbsoluteFill style={{background: '#ff6a3d', opacity: tau > 0 && tau < 0.5 ? 0.35 * (1 - tau / 0.5) : 0}} />
      <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 1780, textAlign: 'center', fontSize: 44, fontWeight: 700, color: '#ffffff88', opacity: P(t, 18.3, 18.8)}}>البحر المتوسط</div>
    </AbsoluteFill>
  );
};
