import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Cam, Post} from '../../three/common';
import {Environment, Lightformer} from '@react-three/drei';
import {FPS, H, P, W, clamp, lerp, rng, shake, track} from '../../lib/anim';
import {Cup, Dots, Glass, LabSet, Motes, Steam, Thermos, WAVE_TEX, WoodTable, facePhi} from './parts';

/** طول الحلقة (ثواني) — آخر فريم = أول فريم (لوب) */
export const T_END = 56.6;
export const THERMOS_FRAMES = Math.round(T_END * FPS);

export const LAB: [number, number, number] = [-62, 0, -52];
const CUP: [number, number, number] = [-8.5, 0, 6];
const GLASS: [number, number, number] = [8.5, 0, 3];

/* ---------- الكاميرا: لقطة وحدة من الأول للآخر ---------- */

const PHI1 = facePhi(0); // وجه المقطع اللي منغطس فيه
const TH = PHI1 - Math.PI / 2;
/** من إحداثيات وجه المقطع (r، y، بُعد قدام الوجه) للعالم */
const fw = (r: number, y: number, d: number) => ({
  x: r * Math.cos(TH) + d * Math.sin(TH),
  y,
  z: -r * Math.sin(TH) + d * Math.cos(TH),
});
const faceCam = (r: number, y: number, d: number, tr = r, ty = y, fov = 30, roll = 0) => {
  const p = fw(r, y, d), q = fw(tr, ty, 0);
  return {x: p.x, y: p.y, z: p.z, tx: q.x, ty: q.y, tz: q.z, fov, roll};
};
const labCam = (dx: number, dy: number, dz: number, tx: number, ty: number, tz: number, fov = 30, roll = 0) => ({
  x: LAB[0] + dx, y: LAB[1] + dy, z: LAB[2] + dz, tx: LAB[0] + tx, ty: LAB[1] + ty, tz: LAB[2] + tz, fov, roll,
});

/** دوران بطيء حوالين الترمس — نفسه بالبداية والنهاية (نفس المكان ونفس السرعة) */
const orbit = (tau: number): Cam & {roll: number} => {
  const a = -0.32 + 0.045 * tau, R = 80;
  return {x: R * Math.sin(a), y: 13.5 + 0.6 * Math.sin(tau * 0.5), z: R * Math.cos(a), tx: 0, ty: 9.2, tz: 0, fov: 30, roll: 0};
};

const camTrack = track({...orbit(2.6)}, (tl, o) => {
  // الموية باردة
  tl.to(o, {x: 16, y: 8.5, z: 50, tx: 6.5, ty: 5.2, tz: 2.5, fov: 28, duration: 1.6, ease: 'power2.inOut'}, 2.7)
    // لا كهربا ولا ثلج: نرجع ونطلع شوي
    .to(o, {x: -8, y: 17, z: 76, tx: 0, ty: 10.5, tz: 0, fov: 30, duration: 2.6, ease: 'sine.inOut'}, 4.8)
    // جواه قارورة داخل قارورة: دخول
    .to(o, {x: 15, y: 13, z: 40, tx: 1, ty: 9.5, tz: 0, fov: 30, duration: 1.9, ease: 'power3.inOut'}, 7.9)
    .to(o, {...faceCam(3.6, 10.8, 17, 3.3, 9.2), duration: 1.7, ease: 'power2.inOut'}, 9.8)
    // وبين الجدارين فراغ
    .to(o, {...faceCam(3.65, 9.6, 8.5, 3.62, 9.1), duration: 1.8, ease: 'power2.inOut'}, 11.5)
    // مسحوب منه أغلب الهوا: غطسة
    .to(o, {...faceCam(3.66, 9.4, 4.2, 3.66, 9.4, 30, 0.05), duration: 1.8, ease: 'power3.inOut'}, 13.3)
    // ثلاث طرق: نبعد نشوف الطبقات كلها
    .to(o, {...faceCam(3.8, 9.0, 6.6, 3.8, 9.0, 30, -0.03), duration: 1.9, ease: 'power2.inOut'}, 15.3)
    // باللمس: الجدار الجوّاني
    .to(o, {...faceCam(3.18, 8.7, 3.2, 3.2, 8.7, 30, 0.04), duration: 1.6, ease: 'power3.inOut'}, 18.4)
    // مع الهوا: الهوا اللي برّا
    .to(o, {...faceCam(4.75, 9.4, 4.4, 4.75, 9.2, 30, -0.02), duration: 1.6, ease: 'power2.inOut'}, 20.4)
    // وبالإشعاع
    .to(o, {...faceCam(3.7, 9.2, 5.6, 3.7, 9.2), duration: 1.2, ease: 'power2.inOut'}, 22.3)
    // الفراغ يسكّر أول طريقين
    .to(o, {...faceCam(3.62, 9.6, 3.6, 3.62, 9.4, 30, -0.04), duration: 2.2, ease: 'power2.inOut'}, 23.7)
    // نمشي لفوق على طول الفراغ الفاضي
    .to(o, {...faceCam(3.64, 11.8, 3.3, 3.64, 11.6, 30, 0.02), duration: 3.6, ease: 'sine.inOut'}, 26.9)
    // بس باقي طريق ثالث
    .to(o, {...faceCam(3.5, 10.6, 6.9, 3.62, 10.3, 30, 0.06), duration: 1.8, ease: 'power3.out'}, 30.8)
    .to(o, {...faceCam(3.7, 10.1, 4.7, 3.7, 10.0, 30, 0), duration: 2.6, ease: 'sine.inOut'}, 32.8)
    // جدرانه لامعة زي المراية
    .to(o, {...faceCam(4.05, 8.6, 3.5, 3.92, 9.7, 30, -0.05), duration: 2.6, ease: 'power2.inOut'}, 36.1)
    // ترجع الحرارة من وين ما جات
    .to(o, {...faceCam(3.3, 9.8, 4.4, 3.3, 9.7, 30, 0.03), duration: 2.4, ease: 'power2.inOut'}, 38.9)
    // والمفاجأة: طلعة سريعة
    .to(o, {...faceCam(3.6, 11.5, 30, 1, 9), duration: 0.95, ease: 'power3.in'}, 41.5)
    // طيران لمختبر ديوار
    .to(o, {...labCam(20, 12, 40, 0, 8.2, 0), duration: 1.6, ease: 'expo.out'}, 42.45)
    .to(o, {...labCam(-11, 14, 35, 0, 8.8, 0, 29), duration: 3.0, ease: 'sine.inOut'}, 44.1)
    .to(o, {...labCam(-5, 25, 24, 0, 12.8, 0, 30, 0.03), duration: 3.0, ease: 'power2.inOut'}, 47.2)
    // ونفس الحيلة… قهوتك
    .to(o, {x: -22, y: 9.5, z: 40, tx: -7.5, ty: 4.2, tz: 5, fov: 28, roll: 0, duration: 1.7, ease: 'expo.inOut'}, 50.9);
});

export const camAt = (t: number) => {
  const a = orbit(t), b = camTrack(t), c = orbit(t - T_END);
  const wA = P(t, 1.8, 3.1, 'sine.inOut'), wB = P(t, 52.6, 54.4, 'sine.inOut');
  const mix = (k: keyof typeof a) => lerp(lerp(a[k] as number, b[k] as number, wA), c[k] as number, wB);
  return {x: mix('x'), y: mix('y'), z: mix('z'), tx: mix('tx'), ty: mix('ty'), tz: mix('tz'), fov: mix('fov'), roll: mix('roll')};
};

/* ---------- طبقة الجزيئات على وجه المقطع ---------- */

const C = (h: string) => new THREE.Color(h);
const STEEL = C('#9aa4b0'), HOT = C('#ff8a3d'), COFFEE = C('#ff9a52'), AIR = C('#cfe3ff'), WARM = C('#ffb27a');
const rows = (y0: number, y1: number, step: number) => Array.from({length: Math.floor((y1 - y0) / step) + 1}, (_, i) => y0 + i * step);

const Macro: React.FC<{t: number}> = ({t}) => {
  const base = useMemo(() => {
    const q = rng(101);
    const coffee = Array.from({length: 120}, () => ({r: 2.5 + q() * 0.58, y: 5 + q() * 7.8, z: 0.05 + q() * 0.2, ph: q() * 6.28, f: 9 + q() * 8}));
    const ys = rows(5, 13.4, 0.065);
    const inner = [3.155, 3.215, 3.275].flatMap((r, col) => ys.map((y, i) => ({r, y: y + (col % 2) * 0.032, z: 0.05, col, ph: i * 0.7 + col})));
    const outer = [4.035, 4.095, 4.155].flatMap((r, col) => ys.map((y, i) => ({r, y: y + (col % 2) * 0.032, z: 0.05, col, ph: i * 0.9 + col})));
    const gap = Array.from({length: 80}, (_, i) => ({r: 3.37 + q() * 0.55, y: 5 + q() * 8.4, z: 0.06 + q() * 0.22, ph: q() * 6.28, k: i}));
    const out = Array.from({length: 80}, () => ({r: 4.32 + q() * 1.3, y: 5 + q() * 8.4, z: 0.06 + q() * 0.25, ph: q() * 6.28, rr: 0.55 + q() * 0.45, a0: q() * 6.28}));
    return {coffee, inner, outer, gap, out};
  }, []);
  const wave = useMemo(() => WAVE_TEX(), []);

  const vis = P(t, 14.2, 15.4) * (1 - P(t, 41.5, 42.2));
  const gapVis = P(t, 11.4, 12.4) * (1 - P(t, 41.5, 42.2));
  if (gapVis < 0.01 && vis < 0.01) return null;

  const coffee = base.coffee.map((m) => {
    const a = 0.028;
    return {p: [m.r + a * Math.sin(t * m.f + m.ph), m.y + a * Math.cos(t * m.f * 1.3 + m.ph), m.z] as [number, number, number], s: 1.15, c: COFFEE};
  });
  const pulse = P(t, 28.7, 29.1) * (1 - P(t, 29.4, 30.2));
  const inner = base.inner.map((a) => {
    const h = P(t, 18.85 + a.col * 0.45, 19.35 + a.col * 0.45, 'power2.out');
    const amp = 0.003 + 0.011 * h;
    return {p: [a.r + amp * Math.sin(t * 31 + a.ph), a.y + amp * Math.cos(t * 27 + a.ph), a.z] as [number, number, number], s: 0.85,
      c: STEEL.clone().lerp(HOT, clamp(h * (0.8 + 0.2 * pulse) + 0.2 * pulse))};
  });
  const outer = base.outer.map((a) => ({p: [a.r + 0.003 * Math.sin(t * 29 + a.ph), a.y, a.z] as [number, number, number], s: 0.85, c: STEEL}));
  const gap = base.gap.map((m) => {
    const keep = m.k < 3;
    const e = keep ? 0 : P(t, 13.5 + (m.k % 10) * 0.08, 14.9 + (m.k % 10) * 0.08, 'power2.in');
    const dr = keep ? 0.12 * Math.sin(t * 0.7 + m.ph) : 0.05 * Math.sin(t * 3 + m.ph);
    const dy = keep ? 0.5 * Math.sin(t * 0.33 + m.ph) : 0.08 * Math.cos(t * 2.4 + m.ph);
    return {p: [m.r + dr, m.y + dy + e * 6, m.z] as [number, number, number], s: (1 - e) * 1.0, c: AIR};
  });
  const conv = P(t, 20.6, 21.5) * (1 - P(t, 23.3, 24.4));
  const out = base.out.map((m) => {
    const th = m.a0 + (t - 20.6) * 1.5;
    const lx = 4.98 + 0.55 * m.rr * Math.cos(th), ly = 9.2 + 3.0 * m.rr * Math.sin(th);
    const hx = m.r + 0.06 * Math.sin(t * 2.2 + m.ph), hy = m.y + 0.08 * Math.cos(t * 1.9 + m.ph);
    const warm = conv * (0.5 + 0.5 * Math.cos(th));
    return {p: [lerp(hx, lx, conv), lerp(hy, ly, conv), m.z] as [number, number, number], s: 1.0, c: AIR.clone().lerp(WARM, warm)};
  });

  // موجات الإشعاع: رزم صغيرة بتمشي بالعرض (r) وبتتموّج
  const packets: {y0: number; head: number; dir: number; op: number}[] = [];
  const pv = P(t, 22.6, 23.0) * (1 - P(t, 23.6, 24.0));
  if (pv > 0) packets.push({y0: 9.2, head: lerp(3.3, 3.9, P(t, 22.6, 23.7, 'power1.inOut')), dir: 1, op: pv * 0.8});
  [7.4, 8.5, 9.6, 10.7, 11.8].forEach((y0, k) => {
    const s = 31.7 + k * 0.32;
    const back0 = 39.2 + k * 0.12;
    const op = P(t, s, s + 0.3) * (1 - P(t, 41.2, 41.8));
    if (op <= 0) return;
    const out = P(t, s, s + 2.6, 'power1.inOut');
    const back = P(t, back0, back0 + 1.7, 'power2.inOut');
    const hover = 0.015 * Math.sin(t * 5 + k);
    const head = back > 0 ? lerp(3.95, 2.85, back) : lerp(3.3, 3.95, out) + hover * out;
    packets.push({y0, head, dir: back > 0 ? -1 : 1, op});
  });

  const sheen = P(t, 37.6, 38.3) * (1 - P(t, 41.4, 42.0));
  const sweep = P(t, 37.9, 39.1, 'power1.inOut');

  return (
    <group rotation={[0, PHI1 - Math.PI / 2, 0]}>
      <Dots items={coffee} opacity={vis} radius={0.034} emissive="#ff6a2a" emissiveIntensity={0.55} />
      <Dots items={inner} opacity={vis} radius={0.03} metal={0.6} />
      <Dots items={outer} opacity={vis} radius={0.03} metal={0.6} />
      <Dots items={gap} opacity={gapVis} radius={0.03} />
      <Dots items={out} opacity={vis} radius={0.032} />
      {packets.map((pk, i) => (
        <group key={i}>
          {Array.from({length: 64}, (_, j) => {
            const r = pk.head - pk.dir * j * 0.0075;
            if (pk.dir > 0 && r < 3.3) return null;
            const y = pk.y0 + 0.06 * Math.sin((r / 0.12) * Math.PI * 2);
            const f = 1 - j / 64;
            const sz = j === 0 ? 0.11 : 0.03 * (0.6 + 0.4 * f);
            return (
              <sprite key={j} position={[r, y, 0.12]} scale={[sz, sz, 1]}>
                <spriteMaterial map={wave} transparent opacity={pk.op * f} depthWrite={false} toneMapped={false} color="#ffffff" />
              </sprite>
            );
          })}
        </group>
      ))}
      {sheen > 0.01 && [3.3, 3.985].map((r) => (
        <group key={r}>
          <mesh position={[r, 9.2, 0.03]}>
            <planeGeometry args={[0.028, 9.2]} />
            <meshBasicMaterial color="#f4fbff" transparent opacity={0.75 * sheen} toneMapped={false} />
          </mesh>
          <sprite position={[r, lerp(4.8, 13.6, sweep), 0.06]} scale={[0.22, 1.5, 1]}>
            <spriteMaterial map={wave} color="#dff6ff" transparent opacity={sheen * Math.sin(sweep * Math.PI)} depthWrite={false} toneMapped={false} />
          </sprite>
        </group>
      ))}
    </group>
  );
};

/* ---------- العالم ---------- */

export const ThermosWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cam = camAt(t);
  const sh = shake(t, [[12.6, 6], [24.8, 8], [34.6, 7], [41.75, 14]]);
  const open = P(t, 9.4, 10.9, 'expo.out') * (1 - P(t, 44.6, 46.0));
  const lid = P(t, 8.5, 9.7, 'power3.inOut') * (1 - P(t, 45.4, 47.2));
  const gapGlow = 0.3 * P(t, 12.3, 13.0) + 0.55 * P(t, 24.6, 25.1) * (1 - P(t, 26.2, 27.4));
  const innerHi = P(t, 10.2, 10.7) * (1 - P(t, 11.4, 12.0));
  const macro = P(t, 13.5, 15.0) * (1 - P(t, 41.5, 42.4));
  const lab = P(t, 42.0, 43.5) * (1 - P(t, 50.8, 52.0));
  const ca = (() => {
    const q = t - 41.75;
    return q > 0 && q < 0.6 ? 0.006 * Math.exp(-q * 6) : 0;
  })();
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[70, 260]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} offsetY={200} />
        <ThermosEnv />
        <ambientLight intensity={0.32} color="#9db4d6" />
        <directionalLight position={[32, 70, 46]} intensity={3.0} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
          shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={10} shadow-camera-far={200} />
        <directionalLight position={[-60, 22, -30]} intensity={0.9} color="#5ad1ff" />
        {/* ضو دافي جوا المقطع (القهوة) */}
        <pointLight position={[fw(2.2, 9.5, 3).x, 9.5, fw(2.2, 9.5, 3).z]} intensity={18 * macro} distance={12} decay={2} color="#ff8a3d" />
        {/* المختبر */}
        <LabSpot intensity={2.6 * Math.max(0.35, lab)} />
        <pointLight position={[LAB[0], 15, LAB[2]]} intensity={40 * Math.max(0.2, lab)} distance={18} decay={2} color="#7fd6ff" />

        <WoodTable />
        <Thermos open={open} lid={lid} gapGlow={gapGlow} innerHi={innerHi} hot={1} />
        <group position={CUP}>
          <Cup />
          <group position={[0, 3.3, 0]}>
            <Steam t={t} period={T_END} n={18} seed={5} r={1.3} rise={8} op={0.24} size={3.0} cycles={14} />
          </group>
        </group>
        <group position={GLASS}>
          <Glass />
        </group>
        <Macro t={t} />
        <group position={LAB}>
          <LabSet t={t} period={T_END} boil={1} vapor={1} />
        </group>
        <Motes t={t} period={T_END} n={90} box={[80, 30, 60]} center={[0, 0, 10]} size={0.09} op={0.45} />

        <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={7} bokeh={lerp(2.2, 0.8, macro)} bloom={0.75} bloomThreshold={0.85} aberration={ca} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** ضو المختبر: الـtarget لازم يكون بالمشهد عشان يتحدّث */
const LabSpot: React.FC<{intensity: number}> = ({intensity}) => {
  const ref = useRef<THREE.SpotLight>(null);
  const {scene} = useThree();
  useLayoutEffect(() => {
    const l = ref.current;
    if (!l) return;
    l.target.position.set(LAB[0], 6, LAB[2]);
    scene.add(l.target);
    l.target.updateMatrixWorld();
    return () => { scene.remove(l.target); };
  }, [scene]);
  return (
    <spotLight ref={ref} position={[LAB[0] + 14, 42, LAB[2] + 26]} angle={0.5} penumbra={0.7} intensity={intensity} decay={0} color="#ffe2c0" castShadow
      shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
  );
};

/** بيئة إضاءة أفتح شوي عشان الستيل يلمع (softboxes) */
export const ThermosEnv: React.FC = () => (
  <Environment resolution={256} frames={1}>
    <color attach="background" args={['#18233a']} />
    <Lightformer form="rect" intensity={3.2} color="#ffe2c4" position={[7, 5, 6]} scale={[6, 10, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={1.6} color="#d6ecff" position={[-8, 3, 2]} scale={[4, 12, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={1.4} color="#ffffff" position={[0, 9, 0]} scale={[10, 10, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={0.9} color="#5ad1ff" position={[0, 2, -9]} scale={[14, 3, 1]} target={[0, 0, 0]} />
  </Environment>
);
