import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {ThreeCanvas} from '@remotion/three';
import {RoundedBox} from '@react-three/drei';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, CamRig, Cam, Post, StudioEnv} from '../../three/common';
import {glow} from '../../three/textures';
import {H, P, W, clamp, lerp, rng, shake, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {Thermos} from '../thermos/parts';
import {
  AC_D, AC_H, Beam, ColdAir, ColdMist, Drips, Dust, Flow, IceBlock, IceMat, Machine, Pine, Puddle, ScaleDial, Snow, Sparkles, SplitAC, Thermometer, TonWeight, WallClock,
  barnTex, concreteTex, heatGlow, iceTex, lakeTex, modernFloorTex, oldFloorTex, oldWallTex, plasterTex, puffTex, sawdustTex, useCanvasTex,
} from './parts';

/** حدود المشاهد (ثواني، من توقيت whisper) */
export const B = [0, 4.1, 10.6, 15.8, 20.9, 24.0, 39.4, 44.15, 60.9];
export const T_END = B[B.length - 1];

type V3 = [number, number, number];
type CamR = Cam & {roll: number};
const frac = (x: number) => ((x % 1) + 1) % 1;

const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);

/** ضو رئيسي مع ظل (حدود الظل حوالين center) */
const Key: React.FC<{pos: V3; target?: V3; i: number; color?: string; ext?: number; map?: number}> = ({pos, target = [0, 0, 0], i, color = '#ffe2c4', ext = 5, map = 2048}) => {
  const ref = useRef<THREE.DirectionalLight>(null);
  useLayoutEffect(() => {
    const l = ref.current;
    if (!l) return;
    l.target.position.set(...target);
    l.target.updateMatrixWorld();
  });
  return (
    <directionalLight ref={ref} position={pos} intensity={i} color={color} castShadow shadow-mapSize={[map, map]} shadow-bias={-0.0004} shadow-normalBias={0.02}
      shadow-camera-left={-ext} shadow-camera-right={ext} shadow-camera-top={ext} shadow-camera-bottom={-ext} shadow-camera-near={0.5} shadow-camera-far={60} />
  );
};

/** غبار يتطاير لما شي تقيل يوقع */
const Impact: React.FC<{t: number; t0: number; at: V3; color?: string; n?: number; r?: number}> = ({t, t0, at, color = '#c9d3df', n = 14, r = 0.7}) => {
  const tex = puffTex();
  const ps = useMemo(() => {
    const q = rng(Math.round(t0 * 100));
    return Array.from({length: n}, () => ({a: q() * 6.28, s: 0.6 + q() * 0.7, up: q()}));
  }, [n, t0]);
  const u = (t - t0) / 1.6;
  if (u < 0 || u > 1) return null;
  const e = 1 - (1 - u) ** 3;
  return (
    <group position={at}>
      {ps.map((p, i) => (
        <sprite key={i} position={[Math.cos(p.a) * r * e, 0.08 + p.up * 0.25 * e, Math.sin(p.a) * r * e * 0.7]} scale={[0.45 * p.s * (0.5 + e), 0.3 * p.s * (0.5 + e), 1]}>
          <spriteMaterial map={tex} color={color} transparent opacity={0.5 * (1 - u) ** 1.5} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
};

/** ذرات حرارة طالعة لفوق ببطء (حر الصيف) */
const HeatRise: React.FC<{t: number; op: number; box: V3; center: V3; n?: number}> = ({t, op, box, center, n = 50}) => {
  const tex = heatGlow();
  const ps = useMemo(() => {
    const q = rng(71);
    return Array.from({length: n}, () => ({x: (q() - 0.5) * box[0], z: (q() - 0.5) * box[2], ph: q(), k: 0.7 + q() * 0.6, s: 0.5 + q()}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  if (op < 0.01) return null;
  return (
    <group position={center}>
      {ps.map((p, i) => {
        const u = frac(t * 0.12 * p.k + p.ph);
        return (
          <sprite key={i} position={[p.x + 0.12 * Math.sin(t * 1.3 + i), u * box[1], p.z]} scale={[0.07 * p.s, 0.07 * p.s, 1]}>
            <spriteMaterial map={tex} transparent opacity={op * 0.5 * Math.sin(u * Math.PI)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/** قوالب ثلج كتير بشكل instanced (للمخزن) */
const IceStacks: React.FC<{items: {p: V3; s: V3}[]}> = ({items}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.06), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    items.forEach((it, i) => {
      M.compose(new THREE.Vector3(...it.p), Q, new THREE.Vector3(...it.s));
      m.setMatrixAt(i, M);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length]} castShadow receiveShadow frustumCulled={false}>
      <IceMat />
    </instancedMesh>
  );
};
const BoxesInst: React.FC<{items: {p: V3; s: V3}[]; children: React.ReactNode; cast?: boolean}> = ({items, children, cast = true}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    items.forEach((it, i) => {
      M.compose(new THREE.Vector3(...it.p), Q, new THREE.Vector3(...it.s));
      m.setMatrixAt(i, M);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow={cast} receiveShadow frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      {children}
    </instancedMesh>
  );
};

/** لافتة خشب معلّقة بحبلين */
const HangSign: React.FC<{text: string; swing: number}> = ({text, swing}) => {
  const tex = useCanvasTex(512, 256, (g) => {
    g.fillStyle = '#7a5434'; g.fillRect(0, 0, 512, 256);
    const q = rng(3);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(40,22,10,${0.1 + q() * 0.2})`; g.lineWidth = 1 + q() * 3; const y = q() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y + 2); g.stroke(); }
    g.strokeStyle = '#3a2412'; g.lineWidth = 14; g.strokeRect(7, 7, 498, 242);
    g.fillStyle = '#f6ecd8'; g.font = '900 150px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.fillText(text, 256, 140);
  }, [text]);
  return (
    <group rotation={[0, 0, swing]}>
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, -0.45, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.9, 6]} />
          <meshStandardMaterial color="#b49a6a" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, -1.02, 0]} castShadow>
        <boxGeometry args={[0.66, 0.33, 0.03]} />
        <meshStandardMaterial map={tex} roughness={0.8} />
      </mesh>
    </group>
  );
};

/** فانوس قديم بضو دافي */
const Lantern: React.FC<{k: number; t: number}> = ({k, t}) => {
  const tex = useMemo(() => glow('#fff2d0', '#ff9a40'), []);
  const fl = 0.92 + 0.08 * Math.sin(t * 9.3 + k * 2) * Math.sin(t * 5.1 + k);
  return (
    <group>
      <mesh position={[0, 0.17, 0]}><coneGeometry args={[0.12, 0.1, 8]} /><meshStandardMaterial color="#1e2226" metalness={0.8} roughness={0.4} /></mesh>
      <mesh><cylinderGeometry args={[0.08, 0.09, 0.22, 10, 1, true]} /><meshPhysicalMaterial color="#fff3dc" transparent opacity={0.35} roughness={0.1} side={THREE.DoubleSide} emissive="#ffb35c" emissiveIntensity={1.2 * fl} depthWrite={false} /></mesh>
      <mesh position={[0, -0.13, 0]}><cylinderGeometry args={[0.1, 0.1, 0.04, 10]} /><meshStandardMaterial color="#1e2226" metalness={0.8} roughness={0.4} /></mesh>
      <sprite scale={[0.9 * fl, 0.9 * fl, 1]}><spriteMaterial map={tex} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
      <pointLight intensity={2.2 * fl} distance={6} decay={2} color="#ffb060" />
    </group>
  );
};

/* ======================================================================
   A) الغرفة الحديثة — الهوك (0 → 4.1) والنهاية (44.15 → 60.9)
   ====================================================================== */

export const AC_POS: V3 = [0, 2.3, 0];
export const CONSOLE_TOP = 0.86;
export const WEIGHT_AT: V3 = [0.26, CONSOLE_TOP, 0.24];
export const W_SCALE = 0.62;

const hookCam = (tau: number): CamR => {
  const a = 0.34 - 0.04 * tau, R = 2.75;
  return {x: R * Math.sin(a), y: 2.02 + 0.05 * Math.sin(tau * 0.55), z: 0.2 + R * Math.cos(a), tx: 0, ty: 2.12, tz: 0.15, fov: 34, roll: 0};
};

const modernTrack = track({...hookCam(2.45)}, (tl, o) => {
  // "بالطن": نرجع لورا ونشوف الثقل وهو نازل
  tl.to(o, {x: 1.15, y: 1.86, z: 6.0, tx: 0.22, ty: 1.62, tz: 0.3, fov: 36, roll: 0, duration: 0.8, ease: 'power3.out'}, 2.5)
    .to(o, {x: 0.85, y: 1.78, z: 5.2, tx: 0.2, ty: 1.6, tz: 0.3, duration: 1.8, ease: 'sine.inOut'}, 3.3)
    // ===== النهاية
    .set(o, {x: -0.62, y: 2.1, z: 2.35, tx: 0.08, ty: 2.2, tz: 0.1, fov: 34, roll: 0.02}, 44.0)
    .to(o, {x: -0.4, y: 2.16, z: 2.0, roll: 0, duration: 2.0, ease: 'sine.inOut'}, 44.15)
    // يوم كامل: ساعة وشباك
    .to(o, {x: 0.25, y: 1.95, z: 4.7, tx: 0.0, ty: 1.92, tz: 0, fov: 36, duration: 1.1, ease: 'power2.inOut'}, 46.1)
    // كومة الثلج
    .to(o, {x: 1.6, y: 1.7, z: 8.0, tx: 0.9, ty: 1.38, tz: 0.6, fov: 41, duration: 1.0, ease: 'power2.inOut'}, 47.95)
    .to(o, {x: 1.35, y: 2.35, z: 8.3, tx: 0.88, ty: 1.55, tz: 0.6, duration: 2.6, ease: 'sine.inOut'}, 48.95)
    // مو وزن المكيف
    .to(o, {x: -0.35, y: 1.42, z: 3.15, tx: 0.2, ty: 1.2, tz: 0.25, fov: 34, duration: 1.0, ease: 'power2.inOut'}, 51.4)
    // سرعة سحب الحرارة: نشوف الكل
    .to(o, {x: 1.25, y: 1.95, z: 6.1, tx: 0.75, ty: 1.62, tz: 0.4, fov: 36, duration: 1.4, ease: 'power2.inOut'}, 53.55)
    .to(o, {x: 0.6, y: 2.05, z: 5.2, tx: 0.4, ty: 1.85, tz: 0.3, duration: 3.0, ease: 'sine.inOut'}, 55.0);
});

const modernCam = (t: number): CamR => {
  const a = hookCam(t), b = modernTrack(t), c = hookCam(t - T_END);
  const wA = P(t, 2.3, 2.6, 'sine.inOut'), wB = P(t, 57.0, 59.6, 'sine.inOut');
  const mix = (k: keyof CamR) => lerp(lerp(a[k] as number, b[k] as number, wA), c[k] as number, wB);
  return {x: mix('x'), y: mix('y'), z: mix('z'), tx: mix('tx'), ty: mix('ty'), tz: mix('tz'), fov: mix('fov'), roll: mix('roll')};
};

/** 32 قالب × حوالي 56 كيلو ≈ 1800 كيلو (2 م³ تقريباً) */
export const PILE = (() => {
  const out: {p: V3; k: number; idx: number; land: number; rot: number}[] = [];
  const q = rng(19);
  let idx = 0;
  for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
    out.push({p: [0.78 + i * 0.52 + (q() - 0.5) * 0.03, 0.175 + k * 0.355, 0.72 + j * 0.37 + (q() - 0.5) * 0.03], k, idx, land: 48.2 + idx * 0.093, rot: (q() - 0.5) * 0.12});
    idx++;
  }
  return out;
})();
export const PILE_LAND = (t: number) => PILE.filter((b) => t >= b.land).length;

export const ModernRoom: React.FC<{t: number; skyDay: number}> = ({t, skyDay}) => {
  const night = new THREE.Color('#0c1729'), day = new THREE.Color('#8fc6ff');
  const sky = night.clone().lerp(day, skyDay);
  const city = useMemo(() => {
    const q = rng(61);
    return Array.from({length: 40}, () => ({x: -2.15 + q() * 1.0, y: 1.1 + q() * 0.7, s: 0.02 + q() * 0.03}));
  }, []);
  const ctex = useMemo(() => glow('#fff2d0', '#ffb060'), []);
  return (
    <group>
      {/* الجدار (فيه فتحة للشباك) */}
      {([
        [[-3.1, 1.6, 0], [1.9, 3.2]], [[1.1, 1.6, 0], [4.2, 3.2]], [[-1.65, 0.55, 0], [1.02, 1.1]], [[-1.65, 2.85, 0], [1.02, 0.7]],
      ] as [V3, [number, number]][]).map(([p, s], i) => (
        <mesh key={i} position={p} receiveShadow>
          <planeGeometry args={s} />
          <meshStandardMaterial map={plasterTex()} color="#7f8ea3" roughness={0.92} />
        </mesh>
      ))}
      {/* الأرض */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 3]} receiveShadow>
        <planeGeometry args={[12, 8]} />
        <meshStandardMaterial map={modernFloorTex()} roughness={0.45} metalness={0.05} envMapIntensity={0.7} />
      </mesh>
      {/* نعلة */}
      <mesh position={[0, 0.05, 0.01]}><boxGeometry args={[12, 0.1, 0.02]} /><meshStandardMaterial color="#e8ecf0" roughness={0.5} /></mesh>
      {/* الشباك */}
      <group position={[-1.65, 1.75, 0]}>
        {([[0, 0.56, 1.06, 0.06], [0, -0.56, 1.06, 0.06], [-0.53, 0, 0.06, 1.18], [0.53, 0, 0.06, 1.18], [0, 0, 0.03, 1.1]] as number[][]).map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.02]} castShadow><boxGeometry args={[w, h, 0.08]} /><meshStandardMaterial color="#e6eaee" roughness={0.4} /></mesh>
        ))}
        <mesh position={[0, 0, -0.35]}>
          <planeGeometry args={[2.4, 2.0]} />
          <meshBasicMaterial color={sky} toneMapped={false} />
        </mesh>
        {city.map((c, i) => (
          <sprite key={i} position={[c.x + 1.65, c.y - 1.75 - 0.25, -0.3]} scale={[c.s * 2, c.s * 2, 1]}>
            <spriteMaterial map={ctex} transparent opacity={0.8 * (1 - skyDay)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        ))}
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[1.0, 1.1]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.06} roughness={0.02} clearcoat={1} envMapIntensity={2} depthWrite={false} />
        </mesh>
      </group>
      {/* الكونسول */}
      <group position={[0, 0, 0.24]}>
        <RoundedBox args={[1.8, 0.05, 0.48]} radius={0.015} smoothness={2} position={[0, CONSOLE_TOP - 0.025, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#5a3b28" roughness={0.38} />
        </RoundedBox>
        <RoundedBox args={[1.74, 0.5, 0.44]} radius={0.02} smoothness={2} position={[0, 0.56, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#1c2430" roughness={0.55} metalness={0.2} />
        </RoundedBox>
        {[-0.43, 0.43].map((x) => (
          <mesh key={x} position={[x, 0.56, 0.222]}><boxGeometry args={[0.84, 0.46, 0.006]} /><meshStandardMaterial color="#222c3a" roughness={0.45} /></mesh>
        ))}
        {[-0.8, 0.8].map((x) => [-0.17, 0.17].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.155, z]}><cylinderGeometry args={[0.018, 0.012, 0.31, 8]} /><meshStandardMaterial color="#c9a14a" metalness={1} roughness={0.3} /></mesh>
        )))}
      </group>
      {/* ترمس الحلقة 13 */}
      <group position={[-0.6, CONSOLE_TOP, 0.24]} scale={0.0165}>
        <Thermos open={0} lid={0} />
      </group>
      {/* نبتة صغيرة */}
      <group position={[-0.25, CONSOLE_TOP, 0.18]}>
        <mesh position={[0, 0.07, 0]} castShadow><cylinderGeometry args={[0.07, 0.055, 0.14, 16]} /><meshStandardMaterial color="#d9d4cb" roughness={0.6} /></mesh>
        {Array.from({length: 9}, (_, i) => (
          <mesh key={i} position={[0.03 * Math.cos(i * 2.4), 0.2 + (i % 3) * 0.035, 0.03 * Math.sin(i * 2.4)]} rotation={[0.5 * Math.cos(i * 2.4), i * 2.4, 0.5 * Math.sin(i * 2.4)]} castShadow>
            <sphereGeometry args={[0.055, 10, 6]} />
            <meshStandardMaterial color="#2f6b45" roughness={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export const ModernScene: React.FC = () => {
  const t = useEpTime(0);
  const cam = modernCam(t);
  const sh = shake(t, [[2.95, 16], [52.35, 5]]);
  // الثقل
  const fall = P(t, 2.6, 2.95, 'power2.in');
  const land = t - 2.95;
  const bounce = land > 0 ? 0.035 * Math.exp(-land * 9) * Math.abs(Math.sin(land * 22)) : 0;
  const wGone = P(t, 52.9, 53.6, 'power2.in');
  const wY = lerp(3.6, WEIGHT_AT[1], fall) + bounce - wGone * 0.3;
  const wOp = (t > 2.55 ? 1 : 0) * (1 - wGone);
  const cross = P(t, 52.3, 52.6, 'back.out(2)') * (1 - P(t, 53.2, 53.6));
  // ساعة: يوم كامل
  const hours = 10.17 + 24 * P(t, 46.25, 48.0, 'sine.inOut');
  const skyDay = Math.sin(Math.PI * P(t, 46.25, 48.0, 'sine.inOut')) ** 1.5;
  const disp = P(t, 44.9, 45.3) * (1 - P(t, 56.4, 56.8));
  // الكومة
  const melt = (k: number) => P(t, 53.8 + (3 - k) * 0.55, 55.25 + (3 - k) * 0.55, 'power2.in');
  const mAll = P(t, 53.8, 56.9, 'power1.inOut');
  const puddle = lerp(0.2, 1.6, mAll) * (t > 53.8 ? 1 : 0) * (1 - P(t, 57.6, 58.6));
  const heat = P(t, 53.7, 54.3) * (1 - P(t, 57.0, 57.8));
  const pileGlow = 0.35 * P(t, 55.85, 56.2) * (1 - P(t, 56.4, 57.0));
  return (
    <Canvas3D>
      <BrandBackground fog={[14, 40]} />
      <CamRig cam={cam} sx={sh.x} sy={sh.y} offsetY={200} />
      <StudioEnv />
      <ambientLight intensity={0.45} color="#a9bddb" />
      <Key pos={[3.5, 5.5, 5.5]} target={[0.5, 1.2, 0.5]} i={2.4} ext={4.5} />
      <directionalLight position={[-4, 2.5, 3]} intensity={0.7} color="#5ad1ff" />
      <spotLight position={[0.2, 3.6, 2.2]} angle={0.55} penumbra={0.8} intensity={6} distance={7} decay={1.6} color="#fff0de" />
      <pointLight position={[-1.65, 1.75, -0.6]} intensity={6 * skyDay} distance={5} color="#cfe6ff" />

      <ModernRoom t={t} skyDay={skyDay} />
      <group position={AC_POS}>
        <SplitAC louver={1} power={1} dispMix={disp} />
      </group>
      <ColdAir t={t} origin={[AC_POS[0], AC_POS[1] - AC_H / 2 - 0.02, AC_D + 0.05]} width={0.85} op={1} period={T_END / 38} n={22} />
      <group position={[1.25, 2.28, 0]}>
        <WallClock hours={hours} r={0.19} dark />
      </group>

      {/* الثقل */}
      {wOp > 0.01 && (
        <group position={[WEIGHT_AT[0], wY, WEIGHT_AT[2]]} scale={W_SCALE}>
          <TonWeight op={wOp} />
        </group>
      )}
      <Impact t={t} t0={2.95} at={[WEIGHT_AT[0], CONSOLE_TOP, WEIGHT_AT[2]]} r={0.5} />
      {cross > 0.01 && (
        <group position={[WEIGHT_AT[0], CONSOLE_TOP + 0.22, WEIGHT_AT[2] + 0.22]} scale={cross}>
          {[0.78, -0.78].map((r) => (
            <mesh key={r} rotation={[0, 0, r]}>
              <boxGeometry args={[0.62, 0.05, 0.02]} />
              <meshBasicMaterial color="#ff4d5e" toneMapped={false} />
            </mesh>
          ))}
        </group>
      )}

      {/* كومة الثلج */}
      {PILE.map((b) => {
        const f = P(t, b.land - 0.34, b.land, 'power2.in');
        if (t < b.land - 0.34) return null;
        const m = melt(b.k);
        if (m > 0.995) return null;
        const after = t - b.land;
        const bnc = after > 0 ? 0.03 * Math.exp(-after * 10) * Math.abs(Math.sin(after * 26)) : 0;
        const h = 0.35 * (1 - m);
        const y = lerp(b.p[1] + 2.6, b.p[1], f) + bnc - (0.35 - h) / 2;
        return (
          <group key={b.idx} position={[b.p[0], y, b.p[2]]} rotation={[0, b.rot + (1 - f) * 0.6, (1 - f) * 0.3]} scale={[1 - m * 0.25, 1 - m, 1 - m * 0.25]}>
            <IceBlock size={[0.5, 0.35, 0.35]} glowK={pileGlow} />
          </group>
        );
      })}
      <Impact t={t} t0={48.2} at={[1.56, 0, 0.9]} color="#dff2ff" r={1.0} />
      <group position={[1.56, 0, 0.9]}>
        <Puddle r={puddle} />
      </group>
      <Sparkles t={t} pts={PILE.map((b) => [b.p[0], b.p[1] + 0.18, b.p[2] + 0.18] as V3)} op={pileGlow * 2.5} size={0.12} />
      {/* حرارة الغرفة بتنسحب للمكيف */}
      <Flow t={t} from={[0.8, 1.3, 2.0]} spread={[4.2, 2.2, 3.2]} to={[0, AC_POS[1] + AC_H / 2, 0.12]} op={heat} n={80} rate={0.62} size={0.1} swirl={0.35} />
      <Flow t={t} from={[1.56, 0.8, 0.9]} spread={[2.2, 1.4, 1.2]} to={[1.56, 0.3, 0.9]} op={heat * 0.7} n={30} seed={4} rate={0.5} size={0.08} swirl={0.2} />

      <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={2.6} bokeh={1.8} bloom={0.8} bloomThreshold={0.82} />
    </Canvas3D>
  );
};

/* ======================================================================
   B) الغرفة القديمة (4.1 → 10.6) و(15.8 → 20.9)
   ====================================================================== */

const TABLE: V3 = [0.45, 0, 0.95];
const TABLE_TOP = 0.76;
const TRAY_Y = TABLE_TOP + 0.012;
const BLOCK_OLD: V3 = [0.45, TRAY_Y + 0.14, 0.95];
const THERMO: V3 = [1.22, 1.45, 0.02];

const oldTrack = track({x: -0.75, y: 1.62, z: 1.55, tx: -1.1, ty: 1.62, tz: 0, fov: 34, roll: 0.03}, (tl, o) => {
  tl.to(o, {x: 0.25, y: 1.55, z: 4.6, tx: -0.05, ty: 1.28, tz: 0.4, fov: 36, roll: 0, duration: 3.0, ease: 'sine.inOut'}, 4.1)
    // "حار": ميزان الحرارة
    .to(o, {x: 0.95, y: 1.5, z: 1.45, tx: 1.2, ty: 1.48, tz: 0, fov: 32, duration: 1.0, ease: 'power3.inOut'}, 7.35)
    .to(o, {x: -0.1, y: 1.75, z: 5.0, tx: -0.15, ty: 1.22, tz: 0.5, fov: 36, duration: 1.35, ease: 'power2.inOut'}, 8.5)
    .to(o, {x: -0.3, y: 1.7, z: 4.6, duration: 1.0, ease: 'sine.inOut'}, 9.85)
    // ===== القالب على الطاولة
    .set(o, {x: -0.55, y: 1.36, z: 2.65, tx: 0.45, ty: 0.98, tz: 0.9, fov: 34, roll: 0}, 15.6)
    .to(o, {x: -0.3, y: 1.26, z: 2.2, tx: 0.45, ty: 0.9, tz: 0.9, duration: 1.7, ease: 'sine.inOut'}, 15.8)
    .to(o, {x: 0.25, y: 1.62, z: 2.85, tx: 0.5, ty: 1.02, tz: 0.8, duration: 1.8, ease: 'power2.inOut'}, 17.55)
    .to(o, {x: 0.55, y: 1.42, z: 2.95, tx: 0.86, ty: 1.18, tz: 0.5, duration: 1.4, ease: 'power2.inOut'}, 19.4);
});

const OldRoom: React.FC<{t: number; sun: number}> = ({t, sun}) => {
  const wall = oldWallTex(), floor = oldFloorTex();
  return (
    <group>
      {/* الجدار الخلفي حوالين الشباك (الشباك: x -1.55..-0.65، y 1.05..2.15) */}
      {([
        [[-2.8, 1.6, 0], [2.5, 3.2]], [[1.6, 1.6, 0], [4.5, 3.2]], [[-1.1, 0.525, 0], [0.9, 1.05]], [[-1.1, 2.675, 0], [0.9, 1.05]],
      ] as [V3, [number, number]][]).map(([p, s], i) => {
        const m = wall.clone(); m.needsUpdate = true; m.repeat.set(s[0] / 1.4, 1);
        return (
          <mesh key={i} position={p} receiveShadow castShadow>
            <boxGeometry args={[s[0], s[1], 0.06]} />
            <meshStandardMaterial map={m} roughness={0.85} />
          </mesh>
        );
      })}
      {/* جدار جانبي */}
      <mesh position={[-2.6, 1.6, 2]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[5, 3.2]} />
        <meshStandardMaterial map={wall} roughness={0.85} color="#b59b86" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2.5]} receiveShadow>
        <planeGeometry args={[8, 6]} />
        <meshStandardMaterial map={floor} roughness={0.7} />
      </mesh>
      {/* إطار الشباك */}
      <group position={[-1.1, 1.6, 0.04]}>
        {([[0, 0.55, 1.0, 0.07], [0, -0.55, 1.0, 0.07], [-0.47, 0, 0.07, 1.16], [0.47, 0, 0.07, 1.16], [0, 0, 0.04, 1.1], [0, 0, 0.94, 0.04]] as number[][]).map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0]} castShadow><boxGeometry args={[w, h, 0.08]} /><meshStandardMaterial color="#3d2a1b" roughness={0.8} /></mesh>
        ))}
        <mesh position={[0, -0.6, 0.08]} castShadow><boxGeometry args={[1.1, 0.04, 0.16]} /><meshStandardMaterial color="#3d2a1b" roughness={0.8} /></mesh>
        <mesh position={[0, 0, -0.5]}>
          <planeGeometry args={[2.6, 2.4]} />
          <meshBasicMaterial color={new THREE.Color('#fff4dc').multiplyScalar(1.6 * (0.7 + 0.3 * sun))} toneMapped={false} />
        </mesh>
      </group>
      {/* الشعاع */}
      <Beam a={[-1.1, 1.6, 0.05]} b={[0.4, 0, 2.4]} w={1.05} op={0.85 * sun} />
      {/* الطاولة */}
      <group position={TABLE}>
        <RoundedBox args={[1.3, 0.05, 0.78]} radius={0.012} smoothness={2} position={[0, TABLE_TOP - 0.025, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={floor} color="#c79a72" roughness={0.6} />
        </RoundedBox>
        {[-0.58, 0.58].map((x) => [-0.32, 0.32].map((z) => (
          <mesh key={`${x}${z}`} position={[x, (TABLE_TOP - 0.05) / 2, z]} castShadow><boxGeometry args={[0.05, TABLE_TOP - 0.05, 0.05]} /><meshStandardMaterial color="#4a3322" roughness={0.7} /></mesh>
        )))}
        {/* صينية معدن */}
        <RoundedBox args={[0.72, 0.022, 0.52]} radius={0.01} smoothness={2} position={[0, TRAY_Y - TABLE_TOP + 0.001, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#aab2b8" metalness={0.9} roughness={0.35} />
        </RoundedBox>
        {/* إبريق قديم */}
        <group position={[-0.45, TABLE_TOP, -0.15]}>
          <mesh position={[0, 0.11, 0]} castShadow><cylinderGeometry args={[0.07, 0.09, 0.22, 18]} /><meshStandardMaterial color="#d8cfbd" roughness={0.4} /></mesh>
          <mesh position={[0.09, 0.15, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.045, 0.012, 8, 16, Math.PI]} /><meshStandardMaterial color="#d8cfbd" roughness={0.4} /></mesh>
        </group>
      </group>
      {/* كرسي */}
      <group position={[1.35, 0, 1.6]} rotation={[0, -0.6, 0]}>
        <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[0.44, 0.04, 0.42]} /><meshStandardMaterial color="#4a3322" roughness={0.7} /></mesh>
        <mesh position={[0, 0.72, -0.2]} castShadow><boxGeometry args={[0.44, 0.5, 0.04]} /><meshStandardMaterial color="#4a3322" roughness={0.7} /></mesh>
        {[-0.19, 0.19].map((x) => [-0.18, 0.18].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.22, z]} castShadow><boxGeometry args={[0.035, 0.44, 0.035]} /><meshStandardMaterial color="#3a271a" roughness={0.7} /></mesh>
        )))}
      </group>
      {/* رف مع مرطبانات */}
      <group position={[0.15, 2.05, 0.1]}>
        <mesh castShadow><boxGeometry args={[0.9, 0.03, 0.18]} /><meshStandardMaterial color="#3d2a1b" roughness={0.8} /></mesh>
        {[-0.3, -0.08, 0.15, 0.32].map((x, i) => (
          <mesh key={i} position={[x, 0.09 + (i % 2) * 0.02, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 0.16 + (i % 2) * 0.04, 14]} />
            <meshPhysicalMaterial color={['#c9e3d0', '#e8d6a8', '#d8c9e8', '#cfe1f0'][i]} roughness={0.15} transparent opacity={0.75} clearcoat={1} />
          </mesh>
        ))}
      </group>
      <Dust t={t} n={110} box={[1.4, 1.6, 2.2]} center={[-0.45, 0.9, 1.3]} op={0.7 * sun} size={0.022} />
    </group>
  );
};

export const OldScene: React.FC = () => {
  const t = useEpTime(B[1]);
  const cam = oldTrack(t);
  const sh = shake(t, [[16.15, 5]]);
  const sun = 1 - 0.25 * P(t, 18.4, 20.4);
  const thermo = t < 12 ? lerp(0.5, 0.9, P(t, 7.6, 8.7, 'power2.out')) : lerp(0.9, 0.72, P(t, 19.5, 20.6, 'power2.inOut'));
  // القالب
  const drop = P(t, 15.86, 16.15, 'power2.in');
  const shown = t > 15.8;
  const after = t - 16.15;
  const bnc = after > 0 ? 0.02 * Math.exp(-after * 10) * Math.abs(Math.sin(after * 24)) : 0;
  const m = 0.18 * P(t, 17.6, 21.0, 'power1.inOut');
  const heat = P(t, 18.0, 18.5) * (1 - P(t, 20.2, 20.9));
  const hotRoom = t < 12 ? P(t, 7.6, 8.4) : 1 - 0.6 * P(t, 19.4, 20.6);
  const bs: V3 = [0.42 * (1 - m * 0.4), 0.28 * (1 - m), 0.3 * (1 - m * 0.4)];
  return (
    <Canvas3D>
      <BrandBackground fog={[9, 24]} />
      <CamRig cam={cam} sx={sh.x} sy={sh.y} offsetY={200} />
      <StudioEnv warm={1.2} />
      <ambientLight intensity={0.42} color="#c9a98a" />
      <hemisphereLight args={['#ffd9b0', '#2a1a10', 0.75]} />
      <Key pos={[-4.6, 5.0, -5.5]} target={[0.2, 0.6, 1.4]} i={4.2 * sun} color="#ffd9a8" ext={4} />
      <directionalLight position={[3, 3, 5]} intensity={1.3} color="#ffe3c8" />
      <pointLight position={[-1.0, 1.4, 1.2]} intensity={3.5 * sun} distance={4.5} decay={1.6} color="#ffc98a" />
      <directionalLight position={[3, 1.5, -2]} intensity={0.35} color="#5ad1ff" />
      <pointLight position={[0.4, 1.4, 1.8]} intensity={1.6} distance={4} color="#ffb47a" />
      <OldRoom t={t} sun={sun} />
      <group position={THERMO}>
        <Thermometer level={thermo} />
      </group>
      <HeatRise t={t} op={0.8 * hotRoom} box={[3.2, 2.4, 2.4]} center={[0.1, 0.1, 1.4]} />
      {shown && (
        <group position={[BLOCK_OLD[0], lerp(BLOCK_OLD[1] + 0.9, BLOCK_OLD[1], drop) + bnc - (0.28 - bs[1]) / 2, BLOCK_OLD[2]]} rotation={[0, 0.25 + (1 - drop) * 0.4, (1 - drop) * 0.2]}>
          <IceBlock size={bs} hero />
          <pointLight intensity={0.35} distance={1} color="#9fe2ff" />
          <group position={[0, -bs[1] / 2, 0]}>
            <ColdMist t={t} op={P(t, 16.3, 17.0)} r={0.22} fall={0.12} size={0.32} n={12} />
          </group>
        </group>
      )}
      <group position={[BLOCK_OLD[0], TRAY_Y + 0.002, BLOCK_OLD[2]]}>
        <Puddle r={lerp(0.2, 0.32, P(t, 16.2, 21))} op={shown ? 0.7 * P(t, 16.15, 16.8) : 0} />
      </group>
      <Drips t={t} pts={[[BLOCK_OLD[0] + 0.19, TRAY_Y + 0.2, BLOCK_OLD[2] + 0.12], [BLOCK_OLD[0] - 0.16, TRAY_Y + 0.18, BLOCK_OLD[2] + 0.14], [BLOCK_OLD[0] + 0.05, TRAY_Y + 0.2, BLOCK_OLD[2] + 0.15]]} fall={0.16} op={P(t, 17.4, 18) * (shown ? 1 : 0)} />
      <Impact t={t} t0={16.15} at={[BLOCK_OLD[0], TRAY_Y, BLOCK_OLD[2]]} color="#e6f4ff" r={0.25} n={10} />
      {/* حرارة الغرفة بتنسحب للقالب */}
      <Flow t={t} from={[0.3, 1.2, 1.4]} spread={[3.6, 2.2, 2.6]} to={[BLOCK_OLD[0], BLOCK_OLD[1], BLOCK_OLD[2]]} op={heat} n={90} rate={0.55} size={0.075} swirl={0.3} />
      <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={1.8} bokeh={2.0} bloom={0.75} bloomThreshold={0.85} />
    </Canvas3D>
  );
};

/* ======================================================================
   C) البحيرة المتجمدة (10.6 → 15.8)
   ====================================================================== */

const HX = 0.28, HZ = 0.41, BH = 0.5;
const lakeTrack = track({x: 1.05, y: 0.5, z: 1.45, tx: 0.05, ty: 0.0, tz: -0.05, fov: 34, roll: 0.02}, (tl, o) => {
  tl.to(o, {x: 0.75, y: 0.55, z: 1.6, tx: -0.05, ty: 0.02, roll: 0, duration: 1.5, ease: 'sine.inOut'}, 10.6)
    .to(o, {x: 1.2, y: 1.05, z: 2.0, tx: 0, ty: 0.62, tz: 0, duration: 1.2, ease: 'power2.inOut'}, 12.0)
    .to(o, {x: 1.8, y: 1.9, z: 3.6, tx: 0, ty: 0.48, tz: -0.3, duration: 0.95, ease: 'power2.inOut'}, 13.3)
    .to(o, {x: 2.7, y: 3.9, z: 7.4, tx: 0, ty: 0.55, tz: -1.8, fov: 38, duration: 1.8, ease: 'sine.inOut'}, 14.2);
});

/** خطوط القص: المستطيل (بالمنشار) وبعدين شبكة حواليه */
const CUT_RECT: [V3, V3][] = [
  [[-HX, 0, HZ], [HX, 0, HZ]], [[HX, 0, HZ], [HX, 0, -HZ]], [[HX, 0, -HZ], [-HX, 0, -HZ]], [[-HX, 0, -HZ], [-HX, 0, HZ]],
];
const RECT_T = [10.65, 11.0, 11.35, 11.7, 12.05];
const GRID = (() => {
  const out: {a: V3; b: V3; d: number}[] = [];
  for (let k = -5; k <= 5; k++) {
    const x = (k + 0.5) * 2 * HX;
    out.push({a: [x, 0, 2.4], b: [x, 0, -6.5], d: Math.abs(x)});
  }
  for (let m = -7; m <= 3; m++) {
    const z = (m + 0.5) * 2 * HZ;
    out.push({a: [-3.3, 0, z], b: [3.3, 0, z], d: Math.abs(z) * 0.7});
  }
  return out;
})();

const Groove: React.FC<{a: V3; b: V3; p: number; glowK?: number}> = ({a, b, p, glowK = 1}) => {
  if (p <= 0.001) return null;
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const len = Math.hypot(dx, dz) * p;
  const ang = Math.atan2(dx, dz);
  return (
    <mesh position={[a[0] + dx * p * 0.5, 0.004, a[2] + dz * p * 0.5]} rotation={[0, ang, 0]}>
      <boxGeometry args={[0.016, 0.01, len]} />
      <meshBasicMaterial color={new THREE.Color('#9fe4ff').multiplyScalar(0.9 * glowK)} toneMapped={false} />
    </mesh>
  );
};

/** منشار ثلج قديم: نصل طويل عمودي ومقبض T فوق */
const Saw: React.FC = () => (
  <group rotation={[0.28, 0, 0]}>
    <mesh position={[0, 0.12, 0]} castShadow>
      <boxGeometry args={[0.004, 0.62, 0.11]} />
      <meshStandardMaterial color="#d3dae0" metalness={1} roughness={0.2} />
    </mesh>
    {Array.from({length: 14}, (_, i) => (
      <mesh key={i} position={[0, -0.16 + i * 0.04, -0.06]}>
        <boxGeometry args={[0.004, 0.022, 0.018]} />
        <meshStandardMaterial color="#aab3bb" metalness={1} roughness={0.3} />
      </mesh>
    ))}
    <mesh position={[0, 0.46, 0]} castShadow>
      <cylinderGeometry args={[0.018, 0.018, 0.12, 8]} />
      <meshStandardMaterial color="#5a3a22" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.53, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.022, 0.022, 0.32, 10]} />
      <meshStandardMaterial color="#6a4528" roughness={0.65} />
    </mesh>
  </group>
);

export const LakeScene: React.FC = () => {
  const t = useEpTime(B[2]);
  const cam = lakeTrack(t);
  const trees = useMemo(() => {
    const q = rng(88);
    const out: {p: V3; h: number}[] = [];
    while (out.length < 46) {
      const x = (q() - 0.5) * 50, z = -6 - q() * 30;
      if (Math.abs(x) < 3 && z > -9) continue;
      out.push({p: [x, 0, z], h: 2.5 + q() * 3.5});
    }
    return out;
  }, []);
  const stars = useMemo(() => {
    const q = rng(5);
    return Array.from({length: 90}, () => [(q() - 0.5) * 120, 8 + q() * 40, -60 - q() * 20] as V3);
  }, []);
  const moonTex = useMemo(() => glow('#ffffff', '#9fc4ff'), []);
  const rise = P(t, 12.05, 13.1, 'power3.out');
  const by = lerp(-BH / 2 + 0.002, 0.72, rise) + 0.03 * Math.sin(t * 1.8) * rise;
  // المنشار: على أي ضلع؟
  let seg = -1, sp = 0;
  for (let i = 0; i < 4; i++) if (t >= RECT_T[i] && t < RECT_T[i + 1]) { seg = i; sp = (t - RECT_T[i]) / (RECT_T[i + 1] - RECT_T[i]); }
  const sawOp = P(t, 10.6, 10.7) * (1 - P(t, 12.0, 12.3));
  const sawSeg = seg >= 0 ? seg : 3;
  const sawP = seg >= 0 ? sp : 1;
  const sA = CUT_RECT[sawSeg][0], sB = CUT_RECT[sawSeg][1];
  const head: V3 = [lerp(sA[0], sB[0], sawP), 0, lerp(sA[2], sB[2], sawP)];
  const sawAng = Math.atan2(sB[0] - sA[0], sB[2] - sA[2]);
  const stroke = 0.07 * Math.sin(t * 16);
  const snowMore = P(t, 14.9, 15.4);
  const sheet = lakeTex();
  return (
    <Canvas3D>
      <BrandBackground fog={[22, 80]} fogColor="#101a2c" cols={['#22324d', '#121c2e', '#080d16']} />
      <CamRig cam={cam} offsetY={200} />
      <StudioEnv warm={0.5} />
      <ambientLight intensity={0.55} color="#6f8fbf" />
      <Key pos={[-6, 9, -12]} target={[0, 0, 0]} i={1.9} color="#c7dcff" ext={6} />
      <directionalLight position={[5, 4, 6]} intensity={0.55} color="#9fc0ff" />
      <pointLight position={[0, -0.15, 0]} intensity={0.15 * rise} distance={1.2} decay={2} color="#5ad1ff" />
      {/* القمر والنجوم والجبال */}
      <sprite position={[-14, 16, -70]} scale={[26, 26, 1]}><spriteMaterial map={moonTex} transparent opacity={0.55} depthWrite={false} fog={false} toneMapped={false} /></sprite>
      <mesh position={[-14, 16, -69.9]}><circleGeometry args={[2.2, 40]} /><meshBasicMaterial color="#f2f7ff" fog={false} toneMapped={false} /></mesh>
      {stars.map((s, i) => (
        <sprite key={i} position={s} scale={[0.25, 0.25, 1]}><spriteMaterial map={moonTex} transparent opacity={0.4 + 0.3 * Math.sin(t * 2 + i)} depthWrite={false} fog={false} /></sprite>
      ))}
      {[[-30, -55, 18, 16], [-8, -62, 24, 20], [18, -58, 20, 15], [40, -60, 22, 18], [-48, -60, 16, 12]].map(([x, z, r, h], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, h / 2, 0]}><coneGeometry args={[r, h, 7]} /><meshStandardMaterial color="#17243a" roughness={0.95} /></mesh>
          <mesh position={[0, h * 0.82, 0]}><coneGeometry args={[r * 0.36, h * 0.36, 7]} /><meshStandardMaterial color="#c4d4ea" roughness={0.9} /></mesh>
        </group>
      ))}
      {trees.map((tr, i) => (
        <group key={i} position={tr.p}><Pine h={tr.h} /></group>
      ))}
      {/* سطح الثلج مع فتحة القالب */}
      {([
        [[-20 - HX / 2, -0.0, -10], [40 - HX, 60]], [[20 + HX / 2, 0, -10], [40 - HX, 60]],
        [[0, 0, (HZ + 20) / 2], [2 * HX, 20 - HZ]], [[0, 0, (-HZ - 40) / 2], [2 * HX, 40 - HZ]],
      ] as [V3, [number, number]][]).map(([p, s], i) => {
        const m = sheet.clone(); m.needsUpdate = true; m.repeat.set(s[0] / 3, s[1] / 3); m.offset.set(p[0] / 3, p[2] / 3);
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={p} receiveShadow>
            <planeGeometry args={s} />
            <meshPhysicalMaterial map={m} color="#b7cbe2" roughness={0.32} clearcoat={0.7} clearcoatRoughness={0.2} envMapIntensity={1.1} />
          </mesh>
        );
      })}
      {/* جدران الفتحة (سماكة الجليد) */}
      {([
        [[0, -BH / 2, HZ], [2 * HX, BH], 0], [[0, -BH / 2, -HZ], [2 * HX, BH], Math.PI], [[HX, -BH / 2, 0], [2 * HZ, BH], Math.PI / 2], [[-HX, -BH / 2, 0], [2 * HZ, BH], -Math.PI / 2],
      ] as [V3, [number, number], number][]).map(([p, s, r], i) => (
        <mesh key={i} position={p} rotation={[0, r + Math.PI, 0]}>
          <planeGeometry args={s} />
          <meshStandardMaterial map={iceTex()} color="#24435c" roughness={0.25} metalness={0.1} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <group position={[0, -0.36, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2 * HX, 2 * HZ]} />
          <meshPhysicalMaterial color="#03101c" roughness={0.08} clearcoat={1} envMapIntensity={0.4} emissive="#0d4c74" emissiveIntensity={0.05} />
        </mesh>
      </group>
      {/* القص */}
      {CUT_RECT.map(([a, b], i) => <Groove key={i} a={a} b={b} p={clamp((t - RECT_T[i]) / (RECT_T[i + 1] - RECT_T[i]))} glowK={1 - 0.6 * P(t, 12.4, 13.4)} />)}
      {GRID.map((g, i) => {
        const p = P(t, 13.35 + g.d * 0.12, 14.1 + g.d * 0.12, 'power2.out');
        return <Groove key={i} a={g.a} b={g.b} p={p} glowK={0.22 + 0.5 * (1 - P(t, 14.1 + g.d * 0.12, 14.9 + g.d * 0.12))} />;
      })}
      {sawOp > 0.01 && (
        <group position={[head[0], 0, head[2]]} rotation={[0, sawAng, 0]}>
          <group position={[0, 0.02 * Math.cos(t * 16), stroke]}><Saw /></group>
        </group>
      )}
      <Sparkles t={t} pts={Array.from({length: 10}, (_, i) => [head[0] + 0.05 * Math.sin(i * 2.1 + t * 8), 0.03 + 0.05 * ((i * 0.37 + t * 3) % 1), head[2] + 0.05 * Math.cos(i * 1.7 + t * 9)] as V3)} op={sawOp} size={0.05} />
      {/* القالب */}
      <group position={[0, by, 0]} rotation={[0.05 * rise * Math.sin(t * 1.1), 0.35 * rise, 0.04 * rise]}>
        <IceBlock size={[2 * HX - 0.02, BH, 2 * HZ - 0.02]} hero glowK={0.12 * rise} />
      </group>
      <Drips t={t} pts={[[0.12, by - BH / 2, 0.2], [-0.15, by - BH / 2, -0.1], [0.05, by - BH / 2, -0.3], [-0.2, by - BH / 2, 0.3]]} fall={0.6} op={rise} rate={1.6} />
      <Sparkles t={t} pts={[[0.27, by + 0.2, 0.35], [-0.25, by + 0.24, -0.3], [0.1, by + 0.25, 0.4], [-0.2, by - 0.1, 0.4], [0.25, by - 0.2, -0.38]]} op={rise} size={0.09} />
      {/* فانوس جنب الفتحة */}
      <group position={[0.85, 0.15, -0.65]}><Lantern k={1} t={t} /></group>
      <Snow t={t} n={240} box={[14, 7, 14]} center={[1, 0, 0]} op={0.75} speed={0.09} size={0.045} />
      <Snow t={t} n={260} box={[12, 6, 12]} center={[1, 0, 1]} op={0.9 * snowMore} speed={0.13} size={0.06} seed={9} />
      <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={2.2} bokeh={2.2} bloom={0.9} bloomThreshold={0.8} />
    </Canvas3D>
  );
};

/* ======================================================================
   D) مخزن الثلج (20.9 → 24.0) و(39.4 → 44.15)
   ====================================================================== */

const DIAL: V3 = [0, 2.05, -0.82];
const CUBE_LAND = 23.18;
const iceTrackD = track({x: -1.35, y: 0.95, z: 5.4, tx: -0.6, ty: 0.85, tz: -1.6, fov: 38, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.55, y: 1.2, z: 5.2, tx: 0.0, ty: 1.08, tz: -0.3, duration: 1.85, ease: 'sine.inOut'}, 20.9)
    .to(o, {x: 0.45, y: 1.15, z: 4.7, tx: 0, ty: 1.05, tz: -0.3, duration: 1.3, ease: 'power2.out'}, 22.75)
    // ===== طن التبريد
    .set(o, {x: 2.9, y: 1.55, z: 3.9, tx: 0, ty: 1.0, tz: 0, fov: 36}, 39.2)
    .to(o, {x: -2.0, y: 1.75, z: 4.2, tx: 0, ty: 1.1, tz: 0, duration: 2.1, ease: 'sine.inOut'}, 39.4)
    // الطن الأمريكي: العدّاد
    .to(o, {x: 0.22, y: 2.02, z: 3.85, tx: 0, ty: 1.97, tz: -0.82, fov: 32, duration: 1.2, ease: 'power2.inOut'}, 41.45)
    .to(o, {x: 0.12, y: 2.0, z: 3.45, duration: 1.9, ease: 'sine.inOut'}, 42.65);
});

const STACKS = (() => {
  const ice: {p: V3; s: V3}[] = [], dust: {p: V3; s: V3}[] = [];
  const q = rng(23);
  [-1, 1].forEach((side) => {
    for (let c = 0; c < 4; c++) for (let d = 0; d < 6; d++) {
      const rows = 4 + (q() < 0.3 ? 1 : 0) - (c === 0 && q() < 0.5 ? 1 : 0);
      for (let r = 0; r < rows; r++) {
        const x = side * (1.35 + c * 0.6) + (q() - 0.5) * 0.06;
        const z = 0.5 - d * 0.84 + (q() - 0.5) * 0.06;
        const y = 0.22 + r * 0.47;
        ice.push({p: [x, y, z], s: [0.54 + (q() - 0.5) * 0.04, 0.4, 0.78 + (q() - 0.5) * 0.04]});
        dust.push({p: [x, y + 0.22, z], s: [0.6, 0.06, 0.84]});
      }
    }
  });
  return {ice, dust};
})();

export const IceHouseScene: React.FC = () => {
  const t = useEpTime(B[4]);
  const cam = iceTrackD(t);
  const sh = shake(t, [[CUBE_LAND, 14]]);
  const drop = P(t, 22.75, CUBE_LAND, 'power2.in');
  const tau = t - CUBE_LAND;
  const lb = tau <= 0 ? 0 : 2000 * (1 - Math.exp(-3.2 * tau) * (Math.cos(9 * tau) + (3.2 / 9) * Math.sin(9 * tau)));
  const swing = tau > 0 ? 0.12 * Math.exp(-tau * 1.6) * Math.sin(tau * 5.5) : 0.015 * Math.sin(t * 1.3);
  const tonGlow = 0.35 * P(t, 39.5, 40.2) * (1 - P(t, 41.3, 42.0));
  const kgGlow = P(t, 42.9, 43.3) * (1 - P(t, 44.0, 44.3));
  const r = 0.4;
  const aKg = (-150 + (clamp(lb, 0, 2400) / 2400) * 300) * (Math.PI / 180);
  const tipTex = useMemo(() => glow('#fff1c9', '#ff8a3d'), []);
  const piles = useMemo(() => {
    const q = rng(41);
    return Array.from({length: 9}, () => ({p: [(q() < 0.5 ? -1 : 1) * (0.95 + q() * 0.25), 0, 1.4 - q() * 4.5] as V3, r: 0.18 + q() * 0.25, h: 0.08 + q() * 0.1}));
  }, []);
  return (
    <Canvas3D>
      <BrandBackground fog={[8, 22]} fogColor="#0f1622" />
      <CamRig cam={cam} sx={sh.x} sy={sh.y} offsetY={200} />
      <StudioEnv warm={0.8} />
      <ambientLight intensity={0.35} color="#8da4c4" />
      <Key pos={[2.5, 6, 4]} target={[0, 0.6, 0]} i={1.6} color="#ffd9b0" ext={4.5} />
      <directionalLight position={[-3, 3, -4]} intensity={0.8} color="#5ad1ff" />
      <spotLight position={[0, 4.2, 1.2]} angle={0.5} penumbra={0.7} intensity={9} distance={8} decay={1.5} color="#fff0dc" />
      {/* المخزن */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]} receiveShadow>
        <planeGeometry args={[10, 12]} />
        <meshStandardMaterial map={sawdustTex()} color="#8a6a4c" roughness={0.95} />
      </mesh>
      <mesh position={[0, 2, -5]} receiveShadow><planeGeometry args={[10, 4]} /><meshStandardMaterial map={barnTex()} roughness={0.9} /></mesh>
      {[-4.2, 4.2].map((x) => (
        <mesh key={x} position={[x, 2, -1]} rotation={[0, -Math.sign(x) * Math.PI / 2, 0]} receiveShadow><planeGeometry args={[12, 4]} /><meshStandardMaterial map={barnTex()} roughness={0.9} /></mesh>
      ))}
      {[-3.5, -1.8, 0, 1.8].map((z) => (
        <mesh key={z} position={[0, 3.55, z]} castShadow><boxGeometry args={[9, 0.18, 0.2]} /><meshStandardMaterial color="#2c1f17" roughness={0.9} /></mesh>
      ))}
      <Beam a={[-2.5, 4.0, -4.9]} b={[-0.6, 0, -0.8]} w={0.7} op={0.55} color="#cfe6ff" />
      <IceStacks items={STACKS.ice} />
      {piles.map((pl, i) => (
        <mesh key={i} position={[pl.p[0], pl.h / 2, pl.p[2]]} receiveShadow castShadow>
          <coneGeometry args={[pl.r, pl.h, 14]} />
          <meshStandardMaterial map={sawdustTex()} color="#b08a5e" roughness={0.95} />
        </mesh>
      ))}
      <BoxesInst items={STACKS.dust}><meshStandardMaterial map={sawdustTex()} color="#b08a5e" roughness={0.95} /></BoxesInst>
      {/* الميزان */}
      <RoundedBox args={[1.5, 0.16, 1.3]} radius={0.02} smoothness={2} position={[0, 0.08, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#3a4048" metalness={0.8} roughness={0.45} />
      </RoundedBox>
      <mesh position={[0, 0.162, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.36, 1.16]} /><meshStandardMaterial color="#59616b" metalness={0.9} roughness={0.35} /></mesh>
      <mesh position={[0, 1.0, -0.82]} castShadow><boxGeometry args={[0.14, 2.0, 0.14]} /><meshStandardMaterial color="#1e3b34" metalness={0.6} roughness={0.45} /></mesh>
      <group position={DIAL}>
        <ScaleDial lb={lb} r={r} glowK={0.25 * kgGlow} />
        <sprite position={[Math.sin(aKg) * r * 0.5, Math.cos(aKg) * r * 0.5, 0.13]} scale={[0.16, 0.16, 1]}>
          <spriteMaterial map={tipTex} transparent opacity={kgGlow * (0.7 + 0.3 * Math.sin(t * 8))} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      </group>
      {/* اللافتة */}
      <group position={[0.95, 3.45, -0.4]}><HangSign text="1 طن" swing={swing} /></group>
      {/* طن الثلج (حوالي متر مكعب) */}
      {t > 22.7 && (
        <group position={[0, lerp(3.6, 0.16 + 0.5, drop), 0]} rotation={[0, 0.12 + (1 - drop) * 0.3, 0]}>
          <IceBlock size={[1.0, 1.0, 1.0]} hero glowK={tonGlow} />
          <pointLight intensity={0.8 + tonGlow * 6} distance={2.2} color="#7fd6ff" />
        </group>
      )}
      <Impact t={t} t0={CUBE_LAND} at={[0, 0.16, 0]} color="#c8a57c" r={1.0} n={16} />
      <Sparkles t={t} pts={Array.from({length: 18}, (_, i) => [0.55 * Math.cos(i * 0.9), 0.3 + (i % 6) * 0.15, 0.55 * Math.sin(i * 0.9)] as V3)} op={tonGlow * 2} size={0.1} />
      <group position={[-1.1, 2.9, 1.0]}><Lantern k={0} t={t} /></group>
      <group position={[1.4, 2.9, -2.4]}><Lantern k={2} t={t} /></group>
      <group position={[-1.6, 2.9, -3.6]}><Lantern k={3} t={t} /></group>
      <group position={[0, 0.05, 0.8]}><ColdMist t={t} op={0.6} n={16} r={1.6} fall={-0.1} size={1.0} /></group>
      <Dust t={t} n={70} box={[5, 3, 5]} center={[0, 1.6, -1]} op={0.45} warm size={0.02} />
      <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={2.2} bokeh={2.0} bloom={0.8} bloomThreshold={0.84} />
    </Canvas3D>
  );
};

/* ======================================================================
   E) جهاز التبريد (24.0 → 39.4)
   ====================================================================== */

const CUBE_M: V3 = [2.55, 0.12, 0.95];
const machineTrack = track({x: 3.4, y: 1.8, z: 7.0, tx: -0.1, ty: 1.35, tz: 0, fov: 36, roll: 0}, (tl, o) => {
  tl.to(o, {x: 2.3, y: 1.65, z: 5.7, tx: -0.25, ty: 1.4, tz: 0, duration: 2.2, ease: 'sine.inOut'}, 24.0)
    // الدولاب بيلف
    .to(o, {x: -0.15, y: 1.35, z: 3.6, tx: -0.95, ty: 1.2, tz: 0.4, duration: 1.4, ease: 'power2.inOut'}, 26.2)
    // الملف بيتجلّد
    .to(o, {x: 2.7, y: 1.55, z: 3.25, tx: 1.3, ty: 0.95, tz: 0, duration: 1.6, ease: 'power2.inOut'}, 27.6)
    // كم قوته؟ العدّاد
    .to(o, {x: -0.62, y: 2.76, z: 3.15, tx: -0.95, ty: 2.62, tz: 0.15, fov: 32, duration: 1.7, ease: 'power2.inOut'}, 29.3)
    .to(o, {x: -0.72, y: 2.74, z: 2.75, duration: 2.7, ease: 'sine.inOut'}, 31.0)
    // يسحب حرارة… زي طن ثلج
    .to(o, {x: 4.3, y: 2.05, z: 6.6, tx: 1.85, ty: 1.0, tz: 0.45, fov: 36, duration: 1.5, ease: 'power2.inOut'}, 33.85)
    .to(o, {x: 3.85, y: 1.85, z: 6.1, tx: 1.95, ty: 0.85, tz: 0.5, duration: 4.0, ease: 'sine.inOut'}, 35.4);
});

const spinAt = (t: number) => {
  // تكامل السرعة (rad/s) — بيبلّش يلف عند "عندي جهاز تبريد"
  let s = 0;
  const t0 = 26.3;
  if (t <= t0) return 0;
  const dt = 1 / 120;
  for (let x = t0; x < t; x += dt) s += 2.8 * P(x, t0, 27.7, 'power2.in') * Math.min(dt, t - x);
  return s;
};

export const MachineScene: React.FC = () => {
  const t = useEpTime(B[5]);
  const cam = machineTrack(t);
  const lamps = P(t, 24.3, 25.6, 'power2.inOut');
  const spin = spinAt(t);
  const frost = P(t, 27.7, 29.6, 'power1.inOut');
  const tremble = t > 31.0 && t < 33.1 ? 0.25 + 0.12 * Math.sin(t * 27) + 0.08 * Math.sin(t * 41) : 0;
  const ans = P(t, 32.95, 33.7, 'back.out(1.6)');
  const gaugeV = lerp(tremble, 1.0, ans) + (ans > 0.99 ? 0.02 * Math.sin(t * 6) : 0);
  const gaugeMix = P(t, 32.9, 33.5);
  const heat = P(t, 34.2, 34.8);
  const cubeIn = P(t, 35.3, 35.64, 'power2.in');
  const melt = P(t, 36.9, 39.35, 'power1.inOut');
  const cs = 1.0 * (1 - melt * 0.82);
  const shk = shake(t, [[35.64, 10]]);
  const coilGlow = heat * (0.5 + 0.5 * Math.sin(t * 4));
  return (
    <Canvas3D>
      <BrandBackground fog={[9, 26]} fogColor="#0e1520" />
      <CamRig cam={cam} sx={shk.x} sy={shk.y} offsetY={200} />
      <StudioEnv warm={0.6 + 0.6 * lamps} />
      <ambientLight intensity={0.22 + 0.2 * lamps} color="#8ea5c6" />
      <Key pos={[3, 6.5, 4]} target={[0.3, 1.0, 0]} i={0.4 + 2.2 * lamps} color="#ffdcb4" ext={4.5} />
      <directionalLight position={[-4, 3, -3]} intensity={0.9} color="#5ad1ff" />
      {[-0.9, 1.4].map((x, i) => (
        <group key={i} position={[x, 3.6, 0.6]}>
          <mesh><coneGeometry args={[0.32, 0.22, 20, 1, true]} /><meshStandardMaterial color="#20262c" metalness={0.7} roughness={0.4} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, -0.06, 0]}><sphereGeometry args={[0.07, 12, 8]} /><meshBasicMaterial color={new THREE.Color('#fff1d6').multiplyScalar(0.2 + 1.8 * lamps)} toneMapped={false} /></mesh>
          <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.01, 0.01, 1.1, 6]} /><meshStandardMaterial color="#222" /></mesh>
          <spotLight position={[0, -0.05, 0]} angle={0.7} penumbra={0.6} intensity={10 * lamps} distance={7} decay={1.4} color="#ffe2bf" />
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]} receiveShadow>
        <planeGeometry args={[16, 14]} />
        <meshStandardMaterial map={concreteTex()} roughness={0.8} envMapIntensity={0.6} />
      </mesh>
      <mesh position={[0, 2.5, -2.6]} receiveShadow><planeGeometry args={[16, 5]} /><meshStandardMaterial map={barnTex()} color="#6d7f99" roughness={0.9} /></mesh>
      {/* شبابيك المصنع */}
      {[-2.6, 0.2, 3.0].map((x) => (
        <group key={x} position={[x, 2.8, -2.58]}>
          <mesh><planeGeometry args={[1.1, 1.6]} /><meshBasicMaterial color="#3a5f8f" toneMapped={false} /></mesh>
          {[-0.28, 0, 0.28].map((xx) => <mesh key={xx} position={[xx, 0, 0.01]}><boxGeometry args={[0.03, 1.6, 0.02]} /><meshStandardMaterial color="#111821" /></mesh>)}
          {[-0.4, 0, 0.4].map((yy) => <mesh key={yy} position={[0, yy, 0.01]}><boxGeometry args={[1.1, 0.03, 0.02]} /><meshStandardMaterial color="#111821" /></mesh>)}
        </group>
      ))}
      <Beam a={[0.2, 2.8, -2.5]} b={[1.2, 0, 1.6]} w={0.9} op={0.45} color="#a8cfff" />
      <Machine spin={spin} frost={frost} gaugeV={gaugeV} gaugeMix={gaugeMix} t={t} coilGlow={coilGlow} />
      <group position={[1.3, 1.5, 0]}><ColdMist t={t} op={frost * 0.9} n={16} r={0.4} fall={1.3} size={0.7} /></group>
      {/* حرارة بتنسحب للملف */}
      <Flow t={t} from={[1.4, 1.4, 2.2]} spread={[5, 2.6, 3.8]} to={[1.3, 0.85, 0]} op={heat} n={80} rate={0.6} size={0.1} swirl={0.35} />
      {/* طن الثلج على لوح خشب */}
      {t > 35.25 && (
        <group position={CUBE_M}>
          {[-0.4, 0, 0.4].map((z) => <mesh key={z} position={[0, -0.06, z]} castShadow receiveShadow><boxGeometry args={[1.25, 0.06, 0.24]} /><meshStandardMaterial color="#6b4a2e" roughness={0.85} /></mesh>)}
          <group position={[0, lerp(3.4, 0.5, cubeIn) - (1 - cs) * 0.5, 0]} rotation={[0, -0.3 + (1 - cubeIn) * 0.4, 0]} scale={[1 - melt * 0.3, cs, 1 - melt * 0.3]}>
            <IceBlock size={[1, 1, 1]} hero />
            <pointLight intensity={0.8} distance={2} color="#7fd6ff" />
          </group>
          <Puddle r={lerp(0.3, 1.05, melt) * (t > 35.64 ? 1 : 0)} y={-0.025} />
          <Drips t={t} pts={[[0.45, 0.1, 0.45], [-0.4, 0.1, 0.45], [0.45, 0.1, -0.3]]} fall={0.12} op={melt > 0 ? 1 : 0} />
        </group>
      )}
      <Impact t={t} t0={35.64} at={[CUBE_M[0], 0.05, CUBE_M[2]]} color="#dfeefc" r={0.9} />
      <Flow t={t} from={[CUBE_M[0], 1.2, CUBE_M[2] + 0.6]} spread={[2.4, 1.6, 2]} to={[CUBE_M[0], 0.45, CUBE_M[2]]} op={P(t, 36.9, 37.4) * (1 - P(t, 39.0, 39.4))} n={40} seed={6} rate={0.6} size={0.08} swirl={0.25} />
      <Dust t={t} n={70} box={[6, 3, 4]} center={[0.3, 1.5, 0.6]} op={0.35 + 0.3 * lamps} warm size={0.02} />
      <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={2.4} bokeh={2.0} bloom={0.85} bloomThreshold={0.84} />
    </Canvas3D>
  );
};

