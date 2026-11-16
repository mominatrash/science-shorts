import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {Lottie} from '@remotion/lottie';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {useRefTime} from '../lib/time';
import {BrandBackground, Cam, CamRig, CloudField, Post, StudioEnv} from '../three/common';
import {Comet} from '../three/Comet';
import {BRAND, FPS, H, P, W, clamp, lerp, track} from '../lib/anim';
import rewind from '../lottie/rewind.json';

const T0 = 5.45; // بداية المشهد بالزمن العالمي

// كوريغرافيا الكاميرا بـGSAP — الأزمنة عالمية ناقص T0
const camAt = track(
  {x: -6.6, y: 4.2, z: 11.5, tx: 2.0, ty: -0.9, tz: 0, fov: 38, roll: 0.03},
  (tl, o) => {
    const at = (g: number) => g - T0;
    tl.to(o, {x: -7.2, y: 4.6, z: 10.6, duration: 1.9, ease: 'sine.inOut'}, 0)
      // دخول الطيارة: لقطة بطولية من قدّام وفوق
      .to(o, {x: -9.0, y: 5.6, z: 10.6, tx: -0.5, ty: -0.3, fov: 40, roll: 0, duration: 1.5, ease: 'power3.out'}, at(7.35))
      .to(o, {x: -7.4, y: 4.6, z: 11.6, duration: 1.4, ease: 'sine.inOut'}, at(8.7))
      // للمحركات بجذر الجناح (من ورا وفوق)
      .to(o, {x: 5.0, y: 1.7, z: 4.6, tx: 1.25, ty: -0.25, tz: 0.7, fov: 30, duration: 0.95, ease: 'expo.inOut'}, at(10.05))
      .to(o, {x: 4.3, y: 1.35, z: 3.9, duration: 1.75, ease: 'sine.inOut'}, at(10.95))
      // للشبابيك المربعة
      .to(o, {x: -4.6, y: 0.75, z: 2.8, tx: -0.9, ty: 0.12, tz: 0.35, fov: 30, duration: 0.75, ease: 'expo.inOut'}, at(12.74))
      .to(o, {x: -4.15, y: 0.6, z: 2.35, tx: -0.4, duration: 1.6, ease: 'sine.inOut'}, at(13.5));
  },
);

const project = (cam: Cam, p: THREE.Vector3, offsetY = 220) => {
  const c = new THREE.PerspectiveCamera(cam.fov, W / H, 0.05, 400);
  c.position.set(cam.x, cam.y, cam.z);
  c.lookAt(cam.tx, cam.ty, cam.tz);
  if (cam.roll) c.rotateZ(cam.roll);
  c.setViewOffset(W, H, 0, -offsetY, W, H);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = p.clone().project(c);
  return {x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H};
};

/** عدّاد سنين بأرقام بتلف (عدّاد مسافات) */
const Odometer: React.FC<{value: number; size: number; color: string}> = ({value, size, color}) => {
  const digits = 4;
  const h = size * 1.12;
  return (
    <div dir="ltr" style={{display: 'flex', height: h, overflow: 'hidden', lineHeight: `${h}px`, fontSize: size, fontWeight: 900, color, fontVariantNumeric: 'tabular-nums'}}>
      {Array.from({length: digits}, (_, k) => {
        const p = 10 ** (digits - 1 - k);
        const base = Math.floor(value / p);
        const rem = value - base * p; // باقي مستمر
        const roll = p === 1 ? value : base + clamp(rem - (p - 1), 0, 1);
        const pos = ((roll % 10) + 10) % 10;
        const speed = p === 1 ? 1 : 0;
        return (
          <div key={k} style={{position: 'relative', width: size * 0.6, height: h}}>
            <div style={{position: 'absolute', top: 0, left: 0, transform: `translateY(${-pos * h}px)`, filter: speed ? 'blur(0px)' : undefined}}>
              {Array.from({length: 11}, (_, d) => (
                <div key={d} style={{height: h, textAlign: 'center'}}>{d % 10}</div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const SceneComet: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useRefTime(T0);
  const lt = t - T0;
  const cam = camAt(lt);

  // الطيارة: تدخل من اليمين وتتمايل
  const fly = P(t, 7.35, 8.7, 'power3.out');
  const px = lerp(17, 0, fly);
  const bob = 0.06 * Math.sin(t * 1.6);
  const bank = lerp(0.42, 0, P(t, 7.35, 9.0, 'power2.out')) + 0.012 * Math.sin(t * 1.2);
  const pitch = lerp(-0.06, 0, fly) + 0.008 * Math.sin(t * 0.9);
  const exhaust = P(t, 10.0, 10.6);
  const winH = (i: number) => clamp(P(t, 12.85 + i * 0.045, 13.1 + i * 0.045, 'back.out(2)'), 0, 1.2);

  const speed = P(t, 7.3, 8.0);
  const drift = lt * (6 + 10 * speed);

  // نقطة الكول-آوت عالمقدمة
  const anchor = useMemo(() => new THREE.Vector3(), []);
  anchor.set(-1.6 + px, 0.43 + bob, 0.05);
  const scr = project(cam, anchor);

  // عدّاد السنة
  const yp = P(t, 5.85, 7.3, 'power3.out');
  const year = lerp(2026, 1954, yp);
  const ym = P(t, 7.35, 8.1, 'power3.inOut');
  const yearOp = P(t, 5.5, 5.9) * (1 - P(t, 8.35, 8.75));

  const callOp = P(t, 8.6, 9.0) * (1 - P(t, 9.85, 10.1));
  const lineP = P(t, 8.6, 9.1, 'power2.out');

  // خطوط سرعة
  const streaks = useMemo(() => Array.from({length: 26}, (_, i) => ({y: ((i * 37) % 26) / 26, z: -2 - (i % 7) * 2.5, len: 1.5 + (i % 5) * 0.8, sp: 18 + (i % 6) * 5, ph: i * 3.7})), []);

  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[14, 70]} />
        <CamRig cam={cam} />
        <StudioEnv />
        <ambientLight intensity={0.25} color="#8fb0d8" />
        <directionalLight position={[6, 9, 6]} intensity={3.4} color="#ffe2c2" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
        <directionalLight position={[-8, 2, -6]} intensity={0.7} color="#5ad1ff" />
        <pointLight position={[2.0, -0.15, 0.8]} intensity={exhaust * 2} distance={2.2} color="#ff8a3d" />

        {/* سحاب تحت وسحاب عابر */}
        <CloudField count={90} seed={21} drift={drift * 0.5} area={[90, 6, 40]} center={[0, -7.5, -12]} size={[6, 14]} tint="#9fb2cc" opacity={0.75} />
        <CloudField count={40} seed={7} drift={drift} area={[70, 10, 18]} center={[0, -1, -10]} size={[3, 7]} tint="#c9d8ea" opacity={0.45} />
        <CloudField count={14} seed={13} drift={drift * 1.6} area={[50, 6, 4]} center={[0, -2.5, 5]} size={[2, 4]} tint="#dbe7f5" opacity={0.35 * speed} />

        {streaks.map((s, i) => {
          const span = 40;
          const x = ((((s.ph * 7 + lt * s.sp) % span) + span) % span) - span / 2;
          return (
            <mesh key={i} position={[x, -3 + s.y * 7, s.z]}>
              <planeGeometry args={[s.len, 0.012]} />
              <meshBasicMaterial color="#bfe3ff" transparent opacity={0.28 * speed} depthWrite={false} />
            </mesh>
          );
        })}

        <group position={[px, bob, 0]} rotation={[bank, 0, pitch]}>
          <Comet exhaust={exhaust} winHighlight={t > 12.8 ? winH : undefined} />
        </group>

        <Post
          focus={t < 10.05 ? [px * 0.5, 0, 0] : t < 12.74 ? [1.36, -0.2, 0.8] : [-0.9 + (t - 12.74) * 0.3, 0.14, 0.44]}
          bokeh={t < 10.05 ? 2 : 5}
          bloom={1.0}
        />
      </ThreeCanvas>

      {/* السنة */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1180 - 190, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: yearOp,
        transform: `translateY(${lerp(0, -350, ym)}px) scale(${lerp(1, 0.42, ym)})`, transformOrigin: '50% 50%'}}>
        <div style={{filter: `drop-shadow(0 10px 40px ${ym > 0.5 ? BRAND.orange + '88' : '#0008'})`}}>
          <Odometer value={year} size={300} color={ym > 0.5 ? BRAND.orange : '#fff'} />
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: -10, opacity: P(t, 6.6, 7.0) * (1 - P(t, 7.3, 7.6)), fontSize: 54, fontWeight: 600, color: '#ffffffaa'}}>
          <span dir="rtl">قبل 70 سنة</span>
          <div style={{width: 72, height: 72}}>
            <Sequence from={Math.round((6.55 - T0) * FPS)} layout="none">
              <Lottie animationData={rewind} />
            </Sequence>
          </div>
        </div>
      </div>

      {/* كول-آوت */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: callOp}}>
        {(() => {
          const x0 = scr.x, y0 = scr.y;
          const right = x0 < 560 && x0 + 186 + 480 < W - 30; // النص بيطلع لجهة المساحة الفاضية
          const x1 = x0 + (right ? 50 : -50), y1 = y0 - 190, x2 = right ? x1 + 120 : Math.max(x1 - 120, 30 + 480);
          const L = Math.hypot(x1 - x0, y1 - y0) + Math.abs(x2 - x1);
          const tx = x2 + (right ? 16 : -16), anchor = right ? 'start' : 'end';
          return (
            <>
              <circle cx={x0} cy={y0} r={9} fill={BRAND.cyan} />
              <circle cx={x0} cy={y0} r={9 + 30 * ((t * 1.2) % 1)} fill="none" stroke={BRAND.cyan} strokeWidth={3} opacity={1 - ((t * 1.2) % 1)} />
              <path d={`M${x0},${y0} L${x1},${y1} L${x2},${y1}`} fill="none" stroke={BRAND.cyan} strokeWidth={3} strokeDasharray={L} strokeDashoffset={L * (1 - lineP)} />
              <g opacity={P(t, 8.85, 9.15)}>
                <text x={tx} y={y1 - 14} fontSize={50} fontWeight={800} fill="#fff" direction="ltr" textAnchor={anchor} style={{fontFamily: 'Cairo'}}>de Havilland Comet</text>
                <text x={tx} y={y1 + 36} fontSize={34} fontWeight={600} fill={BRAND.cyan} direction="ltr" textAnchor={anchor} style={{fontFamily: 'Cairo'}}>DH.106 · 1949</text>
              </g>
            </>
          );
        })()}
      </svg>
    </AbsoluteFill>
  );
};
