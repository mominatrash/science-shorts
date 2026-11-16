import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, CamRig, Cam, EnableClipping, Post, StudioEnv, project} from '../../three/common';
import {glow} from '../../three/textures';
import {BRAND, H, P, W, clamp, lerp, rng, shake, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {Flake, HullPetals, Kernel, KernelCap, Motes, Pot, Popcorn, ScatterKernels, StarchLeg, Steam, insidePoints, kernelOutline} from './parts';

// حدود المشاهد (ثواني) — على توقيت الكلمات بالتسجيل (whisper)
export const PB = [0, 7.15, 14.3, 24.85, 32.15, 47.3, 54.3];

/** الحبة مستلقية: محورها الطويل على x (الرأس -x، التاج +x)، وسماكتها لفوق */
const LIE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
const REST_Y = 0.26;

const Canvas3D: React.FC<{children: React.ReactNode}> = ({children}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {children}
  </ThreeCanvas>
);

const Lights: React.FC<{key1?: number; heat?: number}> = ({key1 = 3, heat = 0}) => (
  <>
    <StudioEnv />
    <ambientLight intensity={0.3} color="#9db4d6" />
    <directionalLight position={[3, 7, 4]} intensity={key1} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-bias={-0.0004} />
    <directionalLight position={[-5, 2.5, -3]} intensity={0.9} color="#5ad1ff" />
    {heat > 0 && <pointLight position={[0.8, 1.3, -1.4]} intensity={4 * heat} distance={5} color="#ff8a3d" />}
  </>
);

// ---------- حبة بتفرقع وبتطير (حركة مقذوف بسيطة)
type Pop = {x: number; z: number; head: number; tPop: number; v: [number, number, number]; spin: [number, number, number]; seed: number; g?: number};
const flight = (k: Pop, t: number) => {
  const g = k.g ?? 6;
  const dt = Math.max(0, t - k.tPop - 0.03);
  const yr = 0.62;
  const disc = k.v[1] ** 2 + 2 * g * (REST_Y - yr);
  const tl = (k.v[1] + Math.sqrt(Math.max(0, disc))) / g;
  const d = Math.min(dt, tl);
  return {
    pos: [k.x + k.v[0] * d, REST_Y + k.v[1] * d - 0.5 * g * d * d, k.z + k.v[2] * d] as [number, number, number],
    rot: [k.spin[0] * d, k.head + k.spin[1] * d, k.spin[2] * d] as [number, number, number],
  };
};
const PopKernel: React.FC<{k: Pop; t: number; heat?: number; jitter?: number}> = ({k, t, heat = 0, jitter = 0}) => {
  const popped = t >= k.tPop;
  const f = flight(k, t);
  const open = P(t, k.tPop, k.tPop + 0.12, 'power3.out');
  const q = P(t, k.tPop - 0.01, k.tPop + 0.22, 'expo.out');
  const j = popped ? 0 : jitter;
  return (
    <group position={[f.pos[0] + 0.012 * j * Math.sin(t * 71 + k.seed), f.pos[1] + 0.008 * j * Math.sin(t * 53), f.pos[2]]} rotation={[f.rot[0], f.rot[1], f.rot[2] + 0.03 * j * Math.sin(t * 47 + k.seed)]}>
      <group quaternion={LIE}>
        {popped ? (
          <group position={[0, -0.1 * open, 0]} scale={1 - 0.55 * open}><HullPetals open={open * 0.6} /></group>
        ) : <Kernel heat={heat} />}
        <group scale={0.78}>
          <Flake q={q} seed={k.seed} warm={popped ? 1 - P(t, k.tPop + 0.3, k.tPop + 2) : 0} />
        </group>
      </group>
    </group>
  );
};

/** شارة صغيرة فوق المشهد */
const Chip: React.FC<{x?: number; y: number; right?: boolean; children: React.ReactNode; color?: string; op: number}> = ({x = 64, y, right, children, color = BRAND.orange, op}) => (
  <div dir="ltr" style={{position: 'absolute', [right ? 'right' : 'left']: x, top: y, opacity: op, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', borderRadius: 40, background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 24px ${color}44`, transform: `scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);

/** زوايا كادر الكاميرا السريعة */
const Corners: React.FC<{op: number; top?: number; bottom?: number}> = ({op, top = 790, bottom = 190}) => (
  <div style={{position: 'absolute', inset: 0, opacity: op}}>
    {[0, 1, 2, 3].map((i) => {
      const st: React.CSSProperties = {position: 'absolute', width: 70, height: 70, borderColor: '#ffffffaa', borderStyle: 'solid', borderWidth: 0};
      if (i < 2) st.top = top; else st.bottom = bottom;
      if (i % 2 === 0) st.left = 40; else st.right = 40;
      if (i === 0) { st.borderTopWidth = 4; st.borderLeftWidth = 4; }
      if (i === 1) { st.borderTopWidth = 4; st.borderRightWidth = 4; }
      if (i === 2) { st.borderBottomWidth = 4; st.borderLeftWidth = 4; }
      if (i === 3) { st.borderBottomWidth = 4; st.borderRightWidth = 4; }
      return <div key={i} style={st} />;
    })}
  </div>
);

const RecDot: React.FC<{t: number}> = ({t}) => (
  <span style={{width: 20, height: 20, borderRadius: 10, background: BRAND.red, opacity: 0.55 + 0.45 * Math.sin(t * 3), boxShadow: `0 0 12px ${BRAND.red}`}} />
);

/** عداد حرارة (بدون وميض) */
const Thermo: React.FC<{v: number; op: number; hot: boolean}> = ({v, op, hot}) => (
  <div dir="ltr" style={{position: 'absolute', left: 0, right: 0, top: 1650, textAlign: 'center', opacity: op}}>
    <span style={{fontSize: 120, fontWeight: 900, color: hot ? BRAND.orange : '#fff', fontVariantNumeric: 'tabular-nums', textShadow: hot ? `0 0 40px ${BRAND.orange}88` : '0 6px 30px #000a'}}>{Math.round(v)}</span>
    <span style={{fontSize: 64, fontWeight: 800, color: hot ? BRAND.orange : '#ffffffbb', marginLeft: 8}}>°C</span>
  </div>
);

// =====================================================================
// A: الهوك — حبات بقاع القدر، وحدة بتفرقع وبتطير (0 → 7.15)
// =====================================================================
const camA = track({x: -2.7, y: 2.2, z: 5.8, tx: 0, ty: 0.3, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: -2.1, y: 1.7, z: 4.7, ty: 0.3, duration: 1.9, ease: 'sine.inOut'}, 0)
    .to(o, {x: -2.4, y: 3.0, z: 5.8, ty: 2.25, tx: -0.45, duration: 1.0, ease: 'power3.out'}, 2.0)
    .to(o, {x: -0.6, y: 4.8, z: 7.6, tx: 0.2, ty: 0.4, tz: 0, fov: 36, duration: 1.4, ease: 'expo.inOut'}, 3.1)
    .to(o, {x: 0.7, y: 4.3, z: 6.8, duration: 2.6, ease: 'sine.inOut'}, 4.6);
});
const POPS_A: Pop[] = [
  {x: 0, z: 0, head: 0.3, tPop: 1.95, v: [-0.5, 5.0, -1.0], spin: [2.2, 0.6, 4.4], seed: 3},
  {x: 1.5, z: 0.7, head: -0.6, tPop: 4.28, v: [0.5, 4.6, 0.4], spin: [-3, 0.4, 3.2], seed: 5},
  {x: -1.2, z: 1.3, head: 1.2, tPop: 4.85, v: [-0.4, 4.2, 0.6], spin: [3.4, -0.5, -2.6], seed: 7},
  {x: 0.7, z: -1.3, head: 2.0, tPop: 5.55, v: [0.3, 4.4, -0.4], spin: [-2.4, 0.8, 3.6], seed: 11},
  {x: 2.3, z: -0.6, head: -1.3, tPop: 6.25, v: [0.6, 4.0, 0.2], spin: [2.8, 0.2, -3.0], seed: 13},
];
export const PopHook: React.FC = () => {
  const t = useEpTime(0);
  const cam = camA(t);
  const sh = shake(t, [[1.95, 18], [4.28, 9], [5.55, 9]]);
  const h = flight(POPS_A[0], t).pos;
  const q = t - 1.95;
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[9, 30]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <Lights heat={0.5} />
        <Pot />
        <ScatterKernels n={30} seed={4} exclude={3.0} area={5.4} />
        {POPS_A.map((k, i) => <PopKernel key={i} k={k} t={t} jitter={P(t, 0, 1.9)} />)}
        <Steam t={t} n={12} area={[6, 4]} op={0.12} />
        <Motes t={t} center={[0, 1.6, 0.5]} />
        <Post focus={t < 2.0 ? [0, 0.25, 0] : h} bokeh={3} bloom={0.7} aberration={q > 0 && q < 0.5 ? 0.006 * Math.exp(-q * 7) : 0} />
      </Canvas3D>
    </AbsoluteFill>
  );
};

// =====================================================================
// B: تجربة 2015 — الكاميرا السريعة (7.15 → 14.3)
// =====================================================================
const camB = track({x: -2.2, y: 3.6, z: 5.4, tx: 0.3, ty: 0.3, tz: 0.2, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: -1.8, y: 3.1, z: 5.0, duration: 2.4, ease: 'sine.inOut'}, 7.15)
    // "بكاميرات سريعة": نصير ورا عدسة الكاميرا (كادر التصوير)
    .to(o, {x: -1.4, y: 1.7, z: 4.0, tx: 0, ty: 0.3, tz: 0, fov: 32, duration: 1.4, ease: 'power3.inOut'}, 9.55)
    .to(o, {x: -1.1, y: 1.45, z: 3.4, duration: 3.0, ease: 'sine.inOut'}, 10.95)
    // "لحظة الفرقعة": زوم على الحبة
    .to(o, {x: -0.85, y: 1.0, z: 2.5, fov: 30, duration: 1.05, ease: 'expo.inOut'}, 13.15);
});
export const PopCamera: React.FC = () => {
  const t = useEpTime(7.15);
  const cam = camB(t);
  const vf = P(t, 9.65, 10.1);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[9, 32]} />
        <CamRig cam={cam} />
        <Lights heat={0.4} />
        <Pot />
        <ScatterKernels n={26} seed={8} exclude={1.6} area={6} front={2.2} />
        <group position={[0, REST_Y, 0]} rotation={[0, 0.5, 0]}>
          <group quaternion={LIE}><Kernel heat={0.2} /></group>
        </group>
        <Steam t={t} n={10} op={0.1} />
        <Motes t={t} seed={9} center={[0, 1.6, 1.2]} />
        <Post focus={[0, REST_Y, 0]} bokeh={1.5 + 2.5 * vf} bloom={0.8} />
      </Canvas3D>
      {/* كادر الكاميرا السريعة: إطار وتعتيم عالأطراف */}
      <AbsoluteFill style={{opacity: vf, background: 'radial-gradient(ellipse 62% 44% at 50% 61%, #0000 70%, #000c 100%)'}} />
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: vf}}>
        <circle cx={W / 2} cy={1180} r={lerp(150, 70, P(t, 9.8, 10.6, 'back.out(2)'))} fill="none" stroke="#ffffffaa" strokeWidth={3} />
        <line x1={W / 2 - 40} y1={1180} x2={W / 2 + 40} y2={1180} stroke="#ffffff88" strokeWidth={2} />
        <line x1={W / 2} y1={1140} x2={W / 2} y2={1220} stroke="#ffffff88" strokeWidth={2} />
      </svg>
      <Corners op={vf} />
      <Chip y={800} op={P(t, 7.5, 7.9)}><span style={{fontSize: 44, fontWeight: 900, color: BRAND.orange}}>2015</span></Chip>
      <Chip y={800} right op={vf} color={BRAND.cyan}>
        <RecDot t={t} />
        <span style={{fontSize: 40, fontWeight: 900, color: '#fff', fontVariantNumeric: 'tabular-nums'}}>2900 fps</span>
      </Chip>
    </AbsoluteFill>
  );
};

// =====================================================================
// C: جوا الحبة — موية ونشا وقشرة، والحرارة والضغط (14.3 → 24.85)
// =====================================================================
const KC: [number, number, number] = [0, 1.25, 0]; // مكان الحبة الواقفة
const camC = track({x: 2.2, y: 1.9, z: 3.4, tx: 0, ty: 1.25, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.5, y: 1.45, z: 3.9, duration: 1.6, ease: 'power3.inOut'}, 14.3)
    .to(o, {x: 0.25, y: 1.35, z: 3.6, duration: 2.4, ease: 'sine.inOut'}, 15.9)
    // القشرة: زوم عالطرف
    .to(o, {x: 0.2, y: 1.45, z: 3.2, tx: -0.2, ty: 1.3, duration: 1.0, ease: 'power3.inOut'}, 17.6)
    // الحرارة: نبعد وننزل نشوف الضو تحت
    .to(o, {x: -0.2, y: 1.0, z: 4.2, tx: 0, ty: 1.05, duration: 1.3, ease: 'expo.inOut'}, 18.9)
    .to(o, {x: -0.45, y: 1.1, z: 3.9, duration: 3.6, ease: 'sine.inOut'}, 20.2)
    // الضغط: نقرّب
    .to(o, {x: 0, y: 1.3, z: 3.85, tx: 0, ty: 1.25, duration: 1.0, ease: 'power3.out'}, 23.2);
});
export const PopInside: React.FC = () => {
  const t = useEpTime(14.3);
  const cam = camC(t);
  const pr = P(t, 23.26, 23.9, 'power2.out');
  const sh = shake(t, [[23.3, 3], [24.0, 4]]);
  const open = P(t, 14.85, 15.8, 'power3.inOut'); // الوجه القدامي بيبعد
  const heat = P(t, 19.2, 21.0);
  const steam = P(t, 21.7, 22.8);
  const soft = P(t, 20.06, 21.0);
  const tremble = pr * 0.006 * Math.sin(t * 60);
  const swell = 1 + 0.025 * pr + 0.006 * pr * Math.sin(t * 22);
  const fz = open * 1.6, fy = open * 0.35, fx = open * 0.9;
  const backClip = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)], []);
  const frontClip = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)], []);
  frontClip[0].constant = -fz;
  const drops = useMemo(() => insidePoints(13, 21, 0.72), []);
  const bubbles = useMemo(() => {
    const r = rng(41);
    return drops.map(() => ({ph: r() * 6.28, s: 0.7 + r() * 0.6}));
  }, [drops]);
  const halo = useMemo(() => glow('#ffd09a', '#ff6a1f'), []);
  const lab = (p: [number, number, number]) => project(cam, [KC[0] + p[0], KC[1] + p[1], KC[2] + p[2]]);
  const pWater = lab([-0.12, 0.12, 0.05]);
  const pStarch = lab([0.14, 0.28, 0.02]);
  const pHull = lab([-0.385, -0.08, 0]);
  const arrows = useMemo(() => kernelOutline(16).slice(0, 16), []);
  const temp = lerp(25, 150, P(t, 19.3, 24.7, 'sine.inOut'));
  const labelOp = (a: number) => P(t, a, a + 0.3) * (1 - P(t, 18.8, 19.2));
  return (
    <AbsoluteFill>
      <Canvas3D>
        <EnableClipping />
        <BrandBackground fog={[8, 30]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <Lights key1={2.6} />
        <pointLight position={[KC[0], KC[1] - 0.75, 0.25]} intensity={4 * heat} distance={2.2} color="#ff7a2a" />
        <pointLight position={[1.2, 1.6, 2.2]} intensity={2.2} distance={5} color="#ffffff" />
        <Pot />
        <ScatterKernels n={22} seed={15} exclude={1.4} area={6} />
        <group position={[KC[0] + tremble, KC[1], KC[2]]} rotation={[0, 0, 0]} scale={swell}>
          {/* النص الورّاني + وجه القص */}
          <Kernel clip={backClip} heat={heat * 0.6} />
          <KernelCap heat={heat} soft={soft} />
          {/* الموية → بخار */}
          {drops.map(([x, y], i) => {
            const b = bubbles[i];
            const ds = 0.028 * (1 - steam * 0.6);
            const bs = 0.045 * steam * b.s * (1 + 0.12 * Math.sin(t * 5 + b.ph) + 0.2 * pr);
            return (
              <group key={i} position={[x + 0.01 * steam * Math.sin(t * 3 + b.ph), y + 0.01 * steam * Math.cos(t * 2.5 + b.ph), 0.012]}>
                <mesh scale={[ds, ds, ds * 0.6]}>
                  <sphereGeometry args={[1, 20, 14]} />
                  <meshPhysicalMaterial color="#8fdcff" roughness={0.04} clearcoat={1} metalness={0} emissive="#2a9fd6" emissiveIntensity={0.25 + 0.35 * P(t, 16.18, 16.6) * (1 - P(t, 18.8, 19.4))} />
                </mesh>
                {steam > 0 && (
                  <mesh scale={[bs, bs, bs * 0.55]}>
                    <sphereGeometry args={[1, 20, 14]} />
                    <meshStandardMaterial color="#ffffff" transparent opacity={0.45} roughness={0.15} depthWrite={false} emissive="#ffffff" emissiveIntensity={0.15} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
        {/* النص القدّامي: بيتشال لبرّا */}
        {open < 1 && (
          <group position={[KC[0] + fx, KC[1] + fy, KC[2] + fz]}>
            <Kernel clip={frontClip} />
          </group>
        )}
        {/* توهج حرارة تحت */}
        <sprite position={[KC[0], KC[1] - 0.75, 0.2]} scale={[2.4 * heat + 0.01, 1.2 * heat + 0.01, 1]}>
          <spriteMaterial map={halo} transparent opacity={0.55 * heat} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <Motes t={t} seed={17} center={[0, 1.4, 0.8]} box={[5, 3.5, 3]} />
        <Post focus={[KC[0], KC[1], 0]} bokeh={3} bloom={0.75} />
      </Canvas3D>
      {/* لافتات */}
      {[
        {p: pWater, txt: 'موية', c: BRAND.cyan, a: 16.18, dx: -230, dy: -40},
        {p: pStarch, txt: 'نشا', c: BRAND.orange, a: 16.56, dx: 200, dy: -110},
        {p: pHull, txt: 'قشرة', c: BRAND.red, a: 17.76, dx: -95, dy: 150},
      ].map((L) => {
        const op = labelOp(L.a);
        const lx = L.p.x + L.dx, ly = L.p.y + L.dy;
        return (
          <React.Fragment key={L.txt}>
            <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: op}}>
              <line x1={L.p.x} y1={L.p.y} x2={lerp(L.p.x, lx, P(t, L.a, L.a + 0.35, 'power3.out'))} y2={lerp(L.p.y, ly, P(t, L.a, L.a + 0.35, 'power3.out'))} stroke={L.c} strokeWidth={4} />
              <circle cx={L.p.x} cy={L.p.y} r={9} fill={L.c} />
            </svg>
            <div dir="rtl" style={{position: 'absolute', left: lx - 110, top: ly - 46, width: 220, textAlign: 'center', fontSize: 58, fontWeight: 900, color: L.c, opacity: op, textShadow: '0 4px 24px #000d'}}>{L.txt}</div>
          </React.Fragment>
        );
      })}
      {/* أسهم الضغط لبرّا */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: pr}}>
        <defs><marker id="pa" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill={BRAND.red} /></marker></defs>
        {arrows.map((a, i) => {
          const s0 = project(cam, [KC[0] + a.x * 0.55, KC[1] + a.y * 0.55, 0.05]);
          const k = 0.95 + 0.12 * (0.5 + 0.5 * Math.sin(t * 7 + i));
          const s1 = project(cam, [KC[0] + a.x * k * swell, KC[1] + a.y * k * swell, 0.05]);
          return <line key={i} x1={s0.x} y1={s0.y} x2={s1.x} y2={s1.y} stroke={BRAND.red} strokeWidth={6} markerEnd="url(#pa)" opacity={0.85} />;
        })}
      </svg>
      <Thermo v={temp} op={P(t, 19.3, 19.7)} hot={false} />
    </AbsoluteFill>
  );
};

// =====================================================================
// D: 180 درجة — القشرة بتنفجر والفشارة بتطير (24.85 → 32.15)
// =====================================================================
const POP_D: Pop = {x: 0, z: 0, head: 0, tPop: 28.72, v: [-0.3, 5.4, -0.5], spin: [1.6, 0.5, 2.6], seed: 3, g: 2.6};
const camD = track({x: -3.0, y: 1.5, z: 4.6, tx: 0, ty: 0.3, tz: 0, fov: 34, roll: 0}, (tl, o) => {
  tl.to(o, {x: -2.3, y: 1.15, z: 3.7, ty: 0.28, duration: 3.5, ease: 'sine.inOut'}, 24.85)
    .to(o, {x: -2.1, y: 1.05, z: 3.4, duration: 0.4, ease: 'power2.in'}, 28.3)
    .to(o, {x: -3.4, y: 2.0, z: 6.2, fov: 38, duration: 2.6, ease: 'power3.out'}, 28.75);
});
export const PopBurst: React.FC = () => {
  const t = useEpTime(24.85);
  const c0 = camD(t);
  const f = flight(POP_D, t);
  const follow = P(t, 28.9, 29.8);
  const cam: Cam = {...c0, ty: lerp(c0.ty, f.pos[1], follow), y: c0.y + Math.max(0, f.pos[1] - 0.6) * 0.55 * follow, tx: lerp(c0.tx, f.pos[0], follow)};
  const sh = shake(t, [[28.72, 26]]);
  const q = t - 28.72;
  const temp = t < 25.4 ? 150 : lerp(150, 180, P(t, 25.4, 26.25, 'power2.out'));
  const jit = P(t, 26.6, 28.7, 'power2.in');
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[9, 30]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <Lights heat={0.9} />
        <Pot />
        <ScatterKernels n={28} seed={19} exclude={1.5} area={6} />
        <PopKernel k={POP_D} t={t} heat={P(t, 25.4, 28.6)} jitter={0.4 + 2.2 * jit} />
        <Steam t={t} n={14} op={0.12 + 0.12 * P(t, 28.7, 29.2) * (1 - P(t, 29.6, 31))} area={[3, 3]} />
        <Motes t={t} seed={23} center={[0, 1.8, 0.4]} />
        <Post focus={f.pos} bokeh={3} bloom={0.8} aberration={q > 0 && q < 0.6 ? 0.009 * Math.exp(-q * 6) : 0} />
      </Canvas3D>
      <Thermo v={temp} op={P(t, 24.85, 25.2) * (1 - P(t, 28.9, 29.3))} hot={temp >= 179.5} />
    </AbsoluteFill>
  );
};

// =====================================================================
// E: التصوير البطيء — "الرجل" (32.15 → 47.3)
// =====================================================================
const PIV = -0.55; // نقطة ارتكاز الرأس عالأرض (x)
const CREL = new THREE.Vector2(0.47, REST_Y); // مركز الحبة بالنسبة للارتكاز
const ANCH = new THREE.Vector2(0.36, -0.16); // مكان طلعة الرجل (عند التاج، من تحت)
const ALPHA = 0.3; // ميلان الرجل لقدّام (راديان)
const LAUNCH = 44.37;
// الحبة مسنودة على حبة تانية (مايلة شوي)، فالرجل بتنزل من التاج لسطح القدر
const TH0 = 0.3;
const thetaAt = (t: number) => {
  if (t < 39.9) return TH0;
  if (t < 41.97) return TH0 + 0.06 * P(t, 39.9, 41.9, 'sine.inOut');
  if (t < 43.63) return lerp(TH0 + 0.06, TH0 + 0.01, P(t, 41.97, 42.5, 'power2.out'));
  return lerp(TH0 + 0.01, 0.75, P(t, 43.63, LAUNCH, 'power3.in'));
};
const rotV = (v: THREE.Vector2, a: number) => new THREE.Vector2(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a));
/** وضع الحبة (مركز + دوران) قبل وبعد الإطلاق */
const kernelPose = (t: number) => {
  const tl = Math.min(t, LAUNCH);
  const th = thetaAt(tl);
  const c = rotV(CREL, th).add(new THREE.Vector2(PIV, 0));
  if (t <= LAUNCH) return {cx: c.x, cy: c.y, th};
  const d = t - LAUNCH;
  const g = 0.9;
  return {cx: c.x - 0.28 * d, cy: c.y + 1.15 * d - 0.5 * g * d * d * 0.35, th: th + 1.75 * d};
};
const camE = track({x: -0.2, y: 1.2, z: 5.6, tx: 0, ty: 0.4, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: 0.1, y: 1.0, z: 5.0, duration: 2.8, ease: 'sine.inOut'}, 32.15)
    // التمدد والرجل: نركّز عالتاج
    .to(o, {x: 0.4, y: 0.75, z: 4.4, tx: 0.05, ty: 0.35, duration: 1.4, ease: 'power3.inOut'}, 35.6)
    // تلمس سطح القدر: زوم
    .to(o, {x: 0.6, y: 0.5, z: 3.7, tx: 0.15, ty: 0.24, duration: 1.2, ease: 'expo.inOut'}, 39.3)
    // ينضغط
    .to(o, {x: 0.8, y: 0.45, z: 3.15, duration: 0.6, ease: 'power2.out'}, 41.9)
    // يرتد: نبعد
    .to(o, {x: 0.4, y: 1.1, z: 5.6, tx: 0.1, ty: 0.55, fov: 32, duration: 0.9, ease: 'power3.inOut'}, 43.5);
});
const msAt = (t: number) => {
  if (t < 35.01) return 0;
  if (t < 35.81) return lerp(0, 6.9, (t - 35.01) / 0.8);
  if (t < 42.47) return lerp(6.9, 13.8, (t - 35.81) / (42.47 - 35.81));
  if (t < LAUNCH) return lerp(13.8, 20.7, (t - 42.47) / (LAUNCH - 42.47));
  return 20.7 + (t - LAUNCH) * 2.2;
};
export const PopLeg: React.FC = () => {
  const t = useEpTime(32.15);
  const c0 = camE(t);
  const pose = kernelPose(t);
  const air = P(t, LAUNCH, LAUNCH + 1.2, 'power2.inOut');
  const cam: Cam = {...c0, ty: lerp(c0.ty, pose.cy + 0.15, air), tx: lerp(c0.tx, pose.cx + 0.3, air), y: c0.y + Math.max(0, pose.cy - 0.3) * 0.8 * air};
  const sh = shake(t, [[LAUNCH, 10], [39.87, 3]]);
  // التشقق والرغوة
  const open = 0.12 * P(t, 35.01, 35.8, 'power3.out') + 0.5 * P(t, LAUNCH, 46.6, 'power2.out');
  const q = 0.16 * P(t, 35.81, 37.1, 'power2.out') + 0.7 * P(t, LAUNCH + 0.05, 47.3, 'power2.out');
  // الرجل: طولها لحد الأرض (وهي على الأرض) بالزاوية العالمية ALPHA
  const thL = thetaAt(Math.min(t, LAUNCH));
  const poseG = kernelPose(Math.min(t, LAUNCH));
  const anchorW = rotV(ANCH, thL).add(new THREE.Vector2(poseG.cx, poseG.cy));
  const contactLen = Math.max(0.02, anchorW.y / Math.cos(ALPHA));
  const grow = P(t, 37.13, 39.87, 'power2.inOut');
  const widen = t < 41.97 ? 0 : t < 43.63 ? P(t, 41.97, 42.5, 'power2.out') : lerp(1, -0.25, P(t, 43.63, 44.2, 'power3.out'));
  const legLen = t < LAUNCH ? contactLen * grow : contactLen * 1.04;
  const legRot = ALPHA - thL; // بإحداثيات الحبة
  const contactW = new THREE.Vector2(anchorW.x + Math.sin(ALPHA) * contactLen, 0);
  const ring = clamp((t - 39.87) / 0.9);
  const pc = project(cam, [contactW.x, 0.01, 0]);
  const rec = true;
  const ms = msAt(t);
  const legOp = P(t, 46.49, 46.8) * (1 - P(t, 47.1, 47.3));
  const pLeg = project(cam, [anchorW.x + Math.sin(ALPHA - (pose.th - thL)) * 0.2, pose.cy - 0.25, 0]);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[8, 28]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <Lights heat={0.8} />
        <Pot />
        <ScatterKernels n={16} seed={27} exclude={2.2} area={6} front={-0.8} />
        {/* الحبة اللي مسنودة عليها */}
        <group position={[-0.12, REST_Y, -0.32]} rotation={[0, Math.PI / 2 + 0.2, 0]}>
          <group quaternion={LIE}><Kernel heat={0.4} /></group>
        </group>
        <group position={[pose.cx, pose.cy, 0]} rotation={[0, 0, pose.th]}>
          <group quaternion={LIE}>
            {t < 35.01 ? <Kernel heat={0.5} /> : <group scale={1 - 0.5 * P(t, LAUNCH, 46.6)}><HullPetals open={open} heat={0.3} /></group>}
            <group scale={0.78}><Flake q={q} seed={3} warm={0.8} /></group>
          </group>
          {t > 37.13 && (
            <group position={[ANCH.x, ANCH.y, 0]} rotation={[0, 0, legRot]}>
              <StarchLeg len={legLen} widen={widen} />
            </group>
          )}
        </group>
        <Steam t={t * 0.25} n={10} op={0.1} area={[3, 2]} />
        <Motes t={t} seed={29} speed={0.15} center={[0.2, 1.2, 0.6]} box={[5, 3, 3]} />
        <Post focus={[pose.cx + 0.3, Math.max(0.15, pose.cy - 0.05), 0]} bokeh={3.5} bloom={0.7} />
      </Canvas3D>
      {/* لمسة السطح: حلقة سماوية على القدر */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: t > 39.87 && t < LAUNCH ? 1 - ring * 0.9 : 0}}>
        <ellipse cx={pc.x} cy={pc.y} rx={40 + 160 * ring} ry={(40 + 160 * ring) * 0.22} fill="none" stroke={BRAND.cyan} strokeWidth={5} />
      </svg>
      {/* الواجهة: تصوير بطيء */}
      <div style={{opacity: rec ? P(t, 32.4, 32.9) : 0}}>
        <Corners op={1} />
        <Chip y={800} op={1} color={BRAND.cyan}><RecDot t={t} /><span style={{fontSize: 38, fontWeight: 900, color: '#fff', letterSpacing: 1}}>SLOW-MO</span></Chip>
        <Chip y={800} right op={1}><span style={{fontSize: 38, fontWeight: 900, color: BRAND.orange}}>2900 fps</span></Chip>
      </div>
      <div dir="ltr" style={{position: 'absolute', left: 0, right: 0, top: 1580, textAlign: 'center', opacity: P(t, 34.8, 35.1)}}>
        <span style={{fontSize: 104, fontWeight: 900, color: t > 41.9 && t < 42.9 ? BRAND.cyan : t >= LAUNCH && t < LAUNCH + 1 ? BRAND.orange : '#fff', fontVariantNumeric: 'tabular-nums', textShadow: '0 6px 30px #000a'}}>{ms.toFixed(1)}</span>
        <span style={{fontSize: 48, fontWeight: 800, color: '#ffffffaa', marginLeft: 12}}>ms</span>
      </div>
      <div dir="rtl" style={{position: 'absolute', left: pLeg.x - 150, top: pLeg.y + 40, width: 300, textAlign: 'center', fontSize: 60, fontWeight: 900, color: BRAND.cyan, opacity: legOp, textShadow: '0 4px 24px #000d'}}>رجل</div>
    </AbsoluteFill>
  );
};

// =====================================================================
// F: يبرد ويتماسك — الشكل الأبيض المنفوش (47.3 → 54.3)
// =====================================================================
const camF = track({x: 1.8, y: 2.9, z: 6.0, tx: 0, ty: 2.0, tz: 0, fov: 32, roll: 0}, (tl, o) => {
  tl.to(o, {x: -1.8, y: 3.0, z: 5.6, duration: 3.0, ease: 'sine.inOut'}, 47.3)
    .to(o, {x: -2.4, y: 2.8, z: 5.0, duration: 1.4, ease: 'power2.inOut'}, 50.2)
    // نطلع ونبعد: نشوف القدر مليان فشار
    .to(o, {x: -1.2, y: 9.5, z: 11.0, tx: 0, ty: 0.5, fov: 36, duration: 2.4, ease: 'expo.inOut'}, 51.6);
});
const PILE = (() => {
  const r = rng(51);
  const out: {x: number; z: number; y: number; rx: number; ry: number; rz: number; s: number; g: number}[] = [];
  let guard = 0;
  while (out.length < 26 && guard++ < 2000) {
    const a = r() * Math.PI * 2, d = 0.9 + Math.sqrt(r()) * 4.6;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 1.25)) continue;
    out.push({x, z, y: 0.5 + r() * 0.15, rx: r() * 6.28, ry: r() * 6.28, rz: r() * 6.28, s: 0.82 + r() * 0.25, g: Math.floor(r() * 3)});
  }
  return out;
})();
export const PopFluffy: React.FC = () => {
  const t = useEpTime(47.3);
  const cam = camF(t);
  const warm = 1 - P(t, 48.65, 50.0);
  const q = lerp(0.86, 1, P(t, 47.3, 50.6, 'power2.out'));
  const fall = P(t, 51.8, 53.8, 'power2.in');
  const pile = P(t, 51.4, 52.4);
  const hy = lerp(2.1, 0.75, fall) + 0.05 * Math.sin(t * 1.3);
  const halo = useMemo(() => glow('#fff2dc', '#ffb36b'), []);
  return (
    <AbsoluteFill>
      <Canvas3D>
        <BrandBackground fog={[9, 34]} />
        <CamRig cam={cam} />
        <Lights heat={0.3 * warm} />
        <pointLight position={[-1.5, 3.2, 2.2]} intensity={6} distance={6} color="#ffffff" />
        <Pot />
        {PILE.map((p, i) => (
          <group key={i} position={[p.x, p.y - 1.2 * (1 - pile), p.z]} rotation={[p.rx, p.ry, p.rz]} scale={p.s * 0.82}>
            <group quaternion={LIE} position={[0, -0.35, 0]}>
              <Popcorn seed={[5, 7, 11][p.g]} />
            </group>
          </group>
        ))}
        {/* بطل اللقطة */}
        <group position={[0, hy, 0]} rotation={[0.6 + t * 0.35, 0.4 + t * 0.5, 0.2 + t * 0.15]}>
          <group quaternion={LIE} position={[-0.3, -0.2, 0]}>
            <group position={[0, 0.12, 0]} scale={0.45}><HullPetals open={0.5} /></group>
            <group scale={0.85}><Flake q={q} seed={3} warm={warm} /></group>
          </group>
        </group>
        <sprite position={[0, hy, -0.4]} scale={[3.2, 3.2, 1]}>
          <spriteMaterial map={halo} transparent opacity={0.12 + 0.12 * (1 - warm)} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <Steam t={t} n={10} op={0.16 * warm} area={[2.5, 2]} y0={hy - 0.4} size={1.3} />
        <Motes t={t} seed={33} center={[0, 2.2, 0.8]} />
        <Post focus={[0, hy, 0]} bokeh={t < 51.6 ? 3.5 : 2} bloom={0.65} />
      </Canvas3D>
    </AbsoluteFill>
  );
};
