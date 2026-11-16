import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {RoundedBox} from '@react-three/drei';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useRefTime} from '../lib/time';
import {BrandBackground, CamRig, Post, StudioEnv, project, useLabel} from '../three/common';
import {BRAND, FPS, H, P, W, clamp, lerp, rng, track} from '../lib/anim';

// المشهد E: الضغط جوا وبرا، الانتفاخ زي البالون، و6 طن على كل متر مربع (36.3 → 48.0)
const T0 = 36.3;
const R0 = 1.6; // نص قطر مقطع جسم الطيارة
const PLATE_Y = -9; // مكان لوح المتر المربع (تحت)

const camAt = track(
  {x: -3.2, y: 2.2, z: 15.5, tx: 0, ty: 0.1, tz: 0, fov: 34, roll: 0},
  (tl, o) => {
    const at = (g: number) => g - T0;
    tl.to(o, {x: -1.8, y: 1.5, z: 14.2, duration: 4.5, ease: 'sine.inOut'}, 0)
      // ننزل شوي لنشوف البالون تحته
      .to(o, {x: -1.2, y: 0.4, z: 16.5, ty: -1.7, duration: 0.8, ease: 'power2.inOut'}, at(41.1))
      .to(o, {x: -0.6, z: 16, duration: 3, ease: 'sine.inOut'}, at(41.9))
      // ننزل للوح المتر المربع
      .to(o, {x: -3.8, y: PLATE_Y + 5.2, z: 10.5, tx: 0.6, ty: PLATE_Y + 1.8, tz: 0, duration: 0.6, ease: 'power3.inOut'}, at(44.75))
      .to(o, {x: -3.0, y: PLATE_Y + 4.6, z: 9.8, duration: 2.6, ease: 'sine.inOut'}, at(45.4));
  },
);

const Arrow: React.FC<{len: number; color: THREE.Color; op: number}> = ({len, color, op}) => (
  <group>
    <mesh position={[0, len / 2, 0]}>
      <cylinderGeometry args={[0.035, 0.035, len, 10]} />
      <meshBasicMaterial color={color} toneMapped={false} transparent opacity={op} />
    </mesh>
    <mesh position={[0, len + 0.09, 0]}>
      <coneGeometry args={[0.1, 0.2, 16]} />
      <meshBasicMaterial color={color} toneMapped={false} transparent opacity={op} />
    </mesh>
  </group>
);

export const ScenePressure: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useRefTime(T0);
  const cam = camAt(t - T0);

  const bp = t > 41.1 ? 2 * Math.PI * 0.75 * (t - 41.1) : 0;
  const inf = t > 41.1 && t < 44.9 ? 0.5 - 0.5 * Math.cos(bp) : 0;
  const R = R0 * (1 + 0.07 * inf);

  const ringGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, R0 + 0.16, 0, Math.PI * 2, false);
    const h = new THREE.Path();
    h.absarc(0, 0, R0, 0, Math.PI * 2, true);
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, {depth: 2.4, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 96});
    g.translate(0, 0, -2.4);
    return g;
  }, []);

  const inside = useMemo(() => {
    const r = rng(12);
    return Array.from({length: 160}, () => ({r: Math.sqrt(r()) * (R0 - 0.15), a: r() * 6.28, z: -r() * 2.3, w: (r() - 0.5) * 1.6, j: r() * 6}));
  }, []);
  const outside = useMemo(() => {
    const r = rng(5);
    const out: {x: number; y: number; z: number; ph: number}[] = [];
    while (out.length < 34) {
      const x = (r() - 0.5) * 12, y = (r() - 0.5) * 9, z = -r() * 5 + 1;
      if (Math.hypot(x, y) > R0 + 0.7) out.push({x, y, z, ph: r() * 6});
    }
    return out;
  }, []);

  const inG = P(t, 36.5, 37.4);
  const arrowsQ = (i: number) => clamp(P(t, 39.8 + i * 0.04, 40.2 + i * 0.04, 'back.out(2)'), 0, 1.3);
  const topOp = 1 - P(t, 44.8, 45.3);

  const tonLabel = useLabel('طن', {size: 110, w: 256, h: 160});
  const m2Label = useLabel('1 م²', {size: 90, color: BRAND.cyan, w: 512, h: 160});

  const blocks = Array.from({length: 6}, (_, i) => {
    const t0 = 45.15 + i * 0.32;
    const q = P(t, t0, t0 + 0.28, 'power2.in');
    const land = t > t0 + 0.28 ? -0.08 * Math.exp(-(t - t0 - 0.28) * 12) * Math.sin((t - t0 - 0.28) * 30) : 0;
    const yTop = PLATE_Y + 0.15 + 0.3 + i * 0.62;
    return {y: lerp(yTop + 6, yTop, q) + land, on: t > t0, done: t > t0 + 0.28};
  });
  const n = blocks.filter((b) => b.done).length;

  // تسميات HTML مسقطة
  const pIn = project(cam, [0, 0.3, 0]);
  const pOut = project(cam, [R0 + 1.9, R0 + 1.4, -1]);

  return (
    <AbsoluteFill style={{fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[12, 50]} />
        <CamRig cam={cam} />
        <StudioEnv />
        <ambientLight intensity={0.35} color="#8fb0d8" />
        <directionalLight position={[4, 8, 8]} intensity={3} color="#ffe2c2" castShadow shadow-mapSize={[2048, 2048]} />
        <directionalLight position={[-6, 2, -4]} intensity={0.8} color="#5ad1ff" />
        <pointLight position={[0, 0, -0.8]} intensity={4 * inG} distance={4} color="#ff8a3d" />

        {/* مقطع جسم الطيارة */}
        <group visible={topOp > 0.01}>
          <mesh geometry={ringGeo} scale={[R / R0, R / R0, 1]} castShadow receiveShadow>
            <meshStandardMaterial color="#dfe5ee" metalness={0.5} roughness={0.3} />
          </mesh>
          {/* هوا كثيف جوا (برتقالي) */}
          {inside.map((p, i) => {
            const a = p.a + t * p.w, r = p.r * (R / R0) + 0.05 * Math.sin(t * 3 + p.j);
            return (
              <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, p.z]} scale={inG}>
                <sphereGeometry args={[0.055, 10, 8]} />
                <meshBasicMaterial color={new THREE.Color(BRAND.orange).multiplyScalar(1.5)} toneMapped={false} />
              </mesh>
            );
          })}
          {/* هوا خفيف برا (سماوي) */}
          {outside.map((p, i) => (
            <mesh key={i} position={[p.x + 0.2 * Math.sin(t * 0.7 + p.ph), p.y + 0.2 * Math.cos(t * 0.6 + p.ph), p.z]}>
              <sphereGeometry args={[0.06, 10, 8]} />
              <meshBasicMaterial color={new THREE.Color(BRAND.cyan).multiplyScalar(1.3)} toneMapped={false} transparent opacity={0.8} />
            </mesh>
          ))}
          {/* أسهم الدفع لبرا */}
          {Array.from({length: 12}, (_, i) => {
            const a = (i / 12) * Math.PI * 2, q = arrowsQ(i);
            const rr = R + 0.3 + 0.08 * Math.sin(t * 5) + 0.15 * inf;
            return (
              <group key={i} position={[Math.cos(a) * rr, Math.sin(a) * rr, 0.25]} rotation={[0, 0, a - Math.PI / 2]} scale={q}>
                <Arrow len={0.4} color={new THREE.Color(BRAND.orange).multiplyScalar(1.6)} op={clamp(q)} />
              </group>
            );
          })}
          {/* البالون */}
          <group position={[0, -4.1 + 0.08 * Math.sin(t * 1.5), -0.5]} scale={P(t, 41.1, 41.5)}>
            <mesh scale={(0.75 + 0.3 * inf) * 1.1}>
              <sphereGeometry args={[1, 48, 32]} />
              <meshPhysicalMaterial color="#ff4a3d" roughness={0.18} clearcoat={1} clearcoatRoughness={0.1} />
            </mesh>
            <mesh position={[0, -(0.75 + 0.3 * inf) * 1.1 - 0.05, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.1, 0.14, 12]} />
              <meshStandardMaterial color="#c22b3b" />
            </mesh>
            <mesh position={[0, -(0.75 + 0.3 * inf) * 1.1 - 0.7, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 1.2, 4]} />
              <meshBasicMaterial color="#ffffffaa" />
            </mesh>
          </group>
        </group>

        {/* المتر المربع + الأطنان */}
        <group visible={t > 44.5}>
          <RoundedBox args={[2.4, 0.3, 2.4]} radius={0.05} position={[0, PLATE_Y, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#7c8aa2" metalness={0.7} roughness={0.3} />
          </RoundedBox>
          <mesh position={[0, PLATE_Y + 0.16, 1.21]}>
            <planeGeometry args={[1.2, 0.375]} />
            <meshBasicMaterial map={m2Label} transparent toneMapped={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, PLATE_Y - 0.16, 0]} receiveShadow>
            <planeGeometry args={[40, 40]} />
            <meshStandardMaterial color="#141d2b" roughness={0.9} />
          </mesh>
          {blocks.map((b, i) => (
            <group key={i} position={[0.03 * Math.sin(i * 2.1), b.y, 0.03 * Math.cos(i * 1.7)]} rotation={[0, 0.06 * Math.sin(i * 3.3), 0]} visible={b.on}>
              <RoundedBox args={[1.5, 0.58, 1.5]} radius={0.06} castShadow receiveShadow>
                <meshStandardMaterial color={BRAND.orange} roughness={0.45} metalness={0.1} />
              </RoundedBox>
              <mesh position={[0, 0, 0.751]}>
                <planeGeometry args={[0.7, 0.44]} />
                <meshBasicMaterial map={tonLabel} transparent />
              </mesh>
            </group>
          ))}
        </group>

        <Post focus={t < 44.8 ? [0, 0, 0] : [0, PLATE_Y + 1, 0]} bokeh={2.5} bloom={0.9} />
      </ThreeCanvas>

      {/* داخل / برا */}
      <div dir="rtl" style={{position: 'absolute', left: pIn.x - 200, width: 400, top: pIn.y - 60, textAlign: 'center', fontSize: 78, fontWeight: 900, color: '#fff', opacity: P(t, 38.0, 38.4) * topOp, textShadow: '0 4px 24px #000c'}}>داخل</div>
      <div dir="rtl" style={{position: 'absolute', left: pOut.x - 150, width: 300, top: pOut.y - 50, textAlign: 'center', fontSize: 60, fontWeight: 900, color: BRAND.cyan, opacity: P(t, 39.2, 39.6) * topOp * (1 - P(t, 41.0, 41.3)), textShadow: '0 4px 24px #000c'}}>برا</div>
      {/* مؤشر الارتفاع */}
      <div style={{position: 'absolute', left: 60, top: 860, height: 760, width: 40, opacity: 1 - P(t, 40.8, 41.2)}}>
        <div style={{position: 'absolute', left: 17, top: 0, bottom: 0, width: 6, borderRadius: 3, background: '#ffffff33'}} />
        <div style={{position: 'absolute', left: 8, top: lerp(740, 20, P(t, 36.5, 39.0)), width: 24, height: 24, borderRadius: 12, background: '#fff', boxShadow: `0 0 16px ${BRAND.cyan}`}} />
        <div style={{position: 'absolute', left: 48, top: lerp(735, 15, P(t, 36.5, 39.0)), fontSize: 28, fontWeight: 800, color: '#ffffffcc', whiteSpace: 'nowrap'}} dir="ltr">{Math.round(lerp(0, 11000, P(t, 36.5, 39.0))).toLocaleString('en-US')} m</div>
      </div>
      {/* عداد الأطنان */}
      <div style={{position: 'absolute', right: 70, top: 900, textAlign: 'center', opacity: n > 0 ? 1 : 0}}>
        <div style={{fontSize: 170, fontWeight: 900, lineHeight: 1, color: BRAND.red, textShadow: `0 0 40px ${BRAND.red}66`}}>{n}</div>
        <div dir="rtl" style={{fontSize: 56, fontWeight: 800, color: '#fff'}}>طن</div>
      </div>
    </AbsoluteFill>
  );
};
