import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useRefTime} from '../lib/time';
import {BrandBackground, CamRig, Post, StudioEnv} from '../three/common';
import {Crack} from '../three/Crack';
import {glow} from '../three/textures';
import {BRAND, FPS, H, P, W, clamp, lerp, rng, shake, track} from '../lib/anim';

// المشهد G: الزاوية بتنثني مع كل رحلة، المشبك، و"إجهاد المعدن" (58.4 → 68.8)
const T0 = 58.4;
const CLIP_X = 22; // مكان المشبك بالعالم
const T_BREAK = 65.19;

const camAt = track(
  {x: 2.6, y: 1.9, z: 7.2, tx: 0.2, ty: 0.1, tz: 0, fov: 34, roll: -0.02},
  (tl, o) => {
    const at = (g: number) => g - T0;
    tl.to(o, {x: 1.9, y: 1.4, z: 5.6, tx: 0.25, ty: 0.15, roll: -0.05, duration: 3.6, ease: 'sine.inOut'}, 0)
      // انتقال سريع للمشبك
      .to(o, {x: CLIP_X - 1.2, y: 0.6, z: 9.5, tx: CLIP_X, ty: 0.2, tz: 0, roll: 0, duration: 0.7, ease: 'expo.inOut'}, at(62.0))
      .to(o, {x: CLIP_X - 0.6, y: 0.3, z: 8.4, duration: 1.0, ease: 'sine.inOut'}, at(62.7))
      .to(o, {x: CLIP_X - 0.9, y: 1.4, z: 6.4, ty: 0, duration: 2.4, ease: 'sine.inOut'}, at(63.1))
      .to(o, {x: CLIP_X + 0.5, y: 0.8, z: 10, ty: -0.5, duration: 2.2, ease: 'power2.out'}, at(66.3));
  },
);

/** نقاط شكل المشبك (y لفوق) */
const clipPoints = () => {
  const pts: THREE.Vector3[] = [];
  const line = (a: [number, number], b: [number, number], n = 12) => {
    for (let i = 0; i < n; i++) pts.push(new THREE.Vector3(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), 0));
  };
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 24) => {
    for (let i = 0; i < n; i++) {
      const a = lerp(a0, a1, i / n);
      pts.push(new THREE.Vector3(cx + r * Math.cos(a), cy + r * Math.sin(a), 0));
    }
  };
  line([-0.4, 1.6], [-0.4, -1.5]);
  arc(0, -1.5, 0.4, Math.PI, 2 * Math.PI);
  line([0.4, -1.5], [0.4, 2.0]);
  arc(-0.2, 2.0, 0.6, 0, Math.PI);
  line([-0.8, 2.0], [-0.8, -1.7]);
  arc(0, -1.7, 0.8, Math.PI, 2 * Math.PI);
  line([0.8, -1.7], [0.8, 0.9], 10);
  pts.push(new THREE.Vector3(0.8, 0.9, 0));
  return pts;
};

const chrome = <meshStandardMaterial color="#e3e9f2" metalness={1} roughness={0.18} envMapIntensity={1.4} />;

export const SceneFatigue: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useRefTime(T0);
  const cam = camAt(t - T0);
  const sh = shake(t, [[T_BREAK, 12]]);

  // الجزء 1: الزاوية
  const f = 1.4;
  const cyc = t > 58.9 ? (t - 58.9) * f : 0;
  const pulse = t > 58.9 ? 0.5 - 0.5 * Math.cos(2 * Math.PI * cyc) : 0;
  const crackP = clamp(Math.floor(cyc) / 5 + (0.2 * pulse) / 5);

  const plateGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-6, -6); s.lineTo(6, -6); s.lineTo(6, 6); s.lineTo(-6, 6); s.closePath();
    const h = new THREE.Path();
    h.moveTo(-5, -5); h.lineTo(-5, 0); h.lineTo(0, 0); h.lineTo(0, -5); h.closePath();
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.3, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2});
    g.translate(0, 0, -0.3);
    return g;
  }, []);
  const hot = useMemo(() => glow('#ffd27a', '#ff3b3b'), []);
  const spark = useMemo(() => glow('#fffbe0', '#ffb347'), []);

  // الجزء 2: المشبك
  const clipGeo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(clipPoints(), false, 'centripetal', 0.1), 400, 0.07, 14, false), []);
  const bt = t - 63.0, fq = 1.9;
  const th = t > 63 && t < T_BREAK ? (55 * Math.PI / 180) * Math.sin(2 * Math.PI * fq * bt) : 0;
  const heat = clamp((t - 63) / 2.2);
  const brk = t >= T_BREAK, q = t - T_BREAK;
  const n = t > 63 && t < T_BREAK ? Math.floor(bt * fq * 2) + 1 : brk ? Math.floor(2.19 * fq * 2) + 1 : 0;
  const sparks = useMemo(() => {
    const r = rng(19);
    return Array.from({length: 26}, () => ({a: r() * 6.28, b: (r() - 0.5) * 1.5, v: 2 + r() * 4}));
  }, []);

  const titleP = P(t, 66.7, 67.3, 'power3.out');

  return (
    <AbsoluteFill style={{fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[10, 40]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <StudioEnv />
        <ambientLight intensity={0.3} color="#8fb0d8" />
        <directionalLight position={[3, 4, 6]} intensity={2.6} color="#ffe2c2" castShadow />
        <directionalLight position={[-5, 2, 3]} intensity={0.8} color="#5ad1ff" />
        <pointLight position={[CLIP_X, 0, 0.6]} intensity={t > 63 && !brk ? 2.5 * heat : brk ? 6 * Math.max(0, 1 - q * 2) : 0} distance={3} color="#ff8a3d" />

        {/* الجزء 1: زاوية مربعة بلوح معدن */}
        <group visible={t < 62.8} rotation={[0, 0, -0.012 * pulse]}>
          <mesh geometry={plateGeo} receiveShadow>
            <meshStandardMaterial color="#8492a8" metalness={0.75} roughness={0.32} />
          </mesh>
          <Crack origin={[0.03, 0.03, 0.035]} progress={crackP} scale={0.5} />
          {t > 58.9 && (
            <sprite position={[0.05, 0.05, 0.15]} scale={[0.7 + 0.25 * pulse, 0.7 + 0.25 * pulse, 1]}>
              <spriteMaterial map={hot} transparent opacity={0.15 + 0.6 * pulse} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
            </sprite>
          )}
        </group>

        {/* الجزء 2: المشبك ثم السلك */}
        <group position={[CLIP_X, 0, 0]}>
          <mesh geometry={clipGeo} castShadow visible={t < 63.05} scale={1 - 0.3 * P(t, 62.75, 63.05)}>
            {chrome}
          </mesh>
          <group visible={t > 62.8 && t < 66.75}>
            {/* الجزء الثابت */}
            <mesh position={[-1.7, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.08, 0.08, 3.4, 20]} />
              {chrome}
            </mesh>
            {/* الذراع اللي بتنثني */}
            <group position={brk ? [0.6 * q * 1.5, 1.2 * q - 4 * q * q, 0.5 * q] : [0, 0, 0]} rotation={[0, 0, brk ? -0.5 - 4.5 * q : th]} visible={!brk || q < 1.2}>
              <mesh position={[1.7, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.08, 0.08, 3.4, 20]} />
                {chrome}
              </mesh>
            </group>
            {/* نقطة الثني بتسخن */}
            <mesh>
              <sphereGeometry args={[0.1, 20, 16]} />
              <meshStandardMaterial color="#d8dee8" metalness={0.9} roughness={0.25} emissive={new THREE.Color('#ff6a2b')} emissiveIntensity={brk ? 3 * Math.max(0, 1 - q) : 3 * heat} />
            </mesh>
            {t > 63 && (
              <sprite position={[0, 0, 0.1]} scale={[0.5 + 0.9 * heat, 0.5 + 0.9 * heat, 1]}>
                <spriteMaterial map={hot} transparent opacity={brk ? Math.max(0, 1 - q * 1.5) : 0.2 + 0.8 * heat} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
              </sprite>
            )}
            {/* شرار لحظة الكسر */}
            {brk && q < 0.7 && sparks.map((s, i) => (
              <sprite key={i} position={[Math.cos(s.a) * s.v * q, Math.sin(s.a) * s.v * q - 2 * q * q, s.b * q]} scale={[0.12, 0.12, 1]}>
                <spriteMaterial map={spark} transparent opacity={1 - q / 0.7} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
              </sprite>
            ))}
          </group>
        </group>

        <Post focus={t < 62.4 ? [0.1, 0.1, 0] : [CLIP_X, 0, 0]} bokeh={t < 62.4 ? 5 : 3} bloom={1.1} aberration={brk && q < 0.6 ? 0.008 * Math.exp(-q * 6) : 0} />
      </ThreeCanvas>

      {/* عداد الرحلات */}
      <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 800, textAlign: 'center', fontSize: 64, fontWeight: 900, color: '#fff', opacity: t > 58.9 ? 1 - P(t, 61.9, 62.2) : 0, textShadow: '0 4px 24px #000c'}}>
        رحلة <span style={{color: BRAND.orange, fontVariantNumeric: 'tabular-nums'}}>{Math.floor(cyc) + 1}</span>
      </div>
      {/* عداد الثنيات */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontSize: 76, fontWeight: 900, color: BRAND.orange, opacity: n ? 1 - P(t, 66.2, 66.5) : 0, textShadow: '0 4px 24px #000c'}}>×{n}</div>

      {/* العنوان: إجهاد المعدن */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1060, display: 'flex', flexDirection: 'column', alignItems: 'center',
        clipPath: `inset(0 0 0 ${(1 - titleP) * 100}%)`, opacity: P(t, 66.6, 66.8)}}>
        <div dir="rtl" style={{fontSize: 150, fontWeight: 900, lineHeight: 1.2, background: 'linear-gradient(#ffb067,#ff6a2b)', WebkitBackgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 8px 40px #ff6a2b55)'}}>إجهاد المعدن</div>
        <div dir="ltr" style={{fontSize: 48, fontWeight: 700, letterSpacing: 14, color: BRAND.cyan}}>METAL FATIGUE</div>
      </div>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {(() => {
          const d = 'M120,1360 l90,30 l60,-40 l110,50 l70,-30 l120,40 l90,-30 l110,40 l80,-20';
          const L = 900;
          return <path d={d} stroke={BRAND.red} strokeWidth={6} fill="none" opacity={0.85} strokeDasharray={L} strokeDashoffset={L * (1 - P(t, 66.9, 67.6))} />;
        })()}
      </svg>
      <AbsoluteFill style={{background: '#fff', opacity: brk ? 0.5 * Math.max(0, 1 - q * 5) : 0}} />
    </AbsoluteFill>
  );
};
