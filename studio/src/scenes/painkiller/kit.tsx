import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Cam, CamRig, Post, project} from '../../three/common';
import {SkyBackdrop} from '../veins/ArmStill';
import {StudioLights} from './PainStill';
import {BRAND, H, W, clamp, lerp} from '../../lib/anim';

/**
 * مناطق محجوزة (1080×1920):
 * - الكابشن: y 230..560 (ما في رسومات أو شارات فيها)
 * - واجهة Shorts: تحت y > 1560، وعمود الأزرار يمين x > 950 بين y 880..1560
 * الكاميرا بتنزّل الصورة SHIFT بكسل لتحت (خفيف) وبتوسّع الزاوية FOV_K شوي، فالرسمة ما بتنقص.
 */
export const SHIFT = 100;
export const FOV_K = 1.06;
export const SAFE = {top: 610, bottom: 1500, right: 950, rightFrom: 860};

/** ألوان الهوية على الخلفية الفاتحة (نفس ألوان الكابشن light) */
export const C = {orange: '#ff7a1f', cyan: '#21b4f2', red: '#ff3b50', navy: '#0a0f18', white: '#ffffff', green: '#37d67a'};

/** مسرح المشهد: خلفية سماوية + إضاءة الاستوديو المعتمدة + بوست، وطبقة HUD فوق */
export const Stage: React.FC<{cam: Cam; children: React.ReactNode; hud?: React.ReactNode; shadow?: number; bloom?: number; ao?: number}> = ({cam, children, hud, shadow = 7, bloom = 0.14, ao = 1.0}) => (
  <AbsoluteFill style={{background: '#79bfe6'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1} shadows>
      <SkyBackdrop shift={[cam.x * 0.03, -cam.y * 0.02]} dim={1} />
      <StudioLights shadow={shadow} />
      <CamRig cam={{...cam, fov: cam.fov * FOV_K}} offsetY={SHIFT} />
      {children}
      <Post dof={false} bloom={bloom} bloomThreshold={0.88} ao={ao} aoRadius={0.3} vignette={0.12} />
    </ThreeCanvas>
    {hud && <AbsoluteFill>{hud}</AbsoluteFill>}
  </AbsoluteFill>
);

export const toScreen = (cam: Cam, p: THREE.Vector3 | [number, number, number]) => project({...cam, fov: cam.fov * FOV_K}, p, SHIFT);

/** شارة كحلية بحد ملوّن (نفس شارات الفشار والذبانة) */
export const Chip: React.FC<{x: number; y: number; color?: string; op: number; size?: number; children: React.ReactNode; anchor?: 'center' | 'left' | 'right'}> = ({x, y, color = C.orange, op, size = 46, children, anchor = 'center'}) => {
  const tx = anchor === 'center' ? '-50%' : anchor === 'right' ? '-100%' : '0%';
  // ما تطلع برا الإطار: نقدّر عرض الشارة من طول النص
  const txt = typeof children === 'string' ? children : 'xxxxxxxx';
  const half = Math.min(470, (txt.length * size * 0.32 + 40) / (anchor === 'center' ? 1 : 0.5));
  // داخل المنطقة الآمنة: مش بمنطقة الكابشن، ومش تحت أزرار Shorts
  const cy = clamp(y, SAFE.top, SAFE.bottom);
  const rightLimit = cy > SAFE.rightFrom ? SAFE.right : W - 30;
  const cx = anchor === 'center' ? clamp(x, half + 30, rightLimit - half) : x;
  return (
    <div dir="rtl" style={{position: 'absolute', left: cx, top: cy, opacity: clamp(op), transform: `translate(${tx}, -50%) scale(${lerp(0.7, 1, clamp(op * 1.4))})`, whiteSpace: 'nowrap'}}>
      <span style={{display: 'inline-block', padding: '8px 26px 12px', borderRadius: 40, background: '#0a0f18d9', border: `3px solid ${color}`, color: '#fff', fontSize: size, fontWeight: 900, boxShadow: `0 0 26px ${color}66`}}>{children}</span>
    </div>
  );
};

/** خط منقّط متحرك بين نقطتين بالشاشة (مسار)، progress = قديش انرسم */
export const DotPath: React.FC<{a: {x: number; y: number}; b: {x: number; y: number}; bend?: number; progress: number; color?: string; op?: number; t?: number}> = ({a, b, bend = -160, progress, color = '#ffffff', op = 1, t = 0}) => {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + bend;
  const pts: string[] = [];
  const N = 26;
  const k = Math.floor(N * clamp(progress));
  for (let i = 0; i <= k; i++) {
    const u = i / N;
    const x = (1 - u) ** 2 * a.x + 2 * (1 - u) * u * mx + u * u * b.x;
    const y = (1 - u) ** 2 * a.y + 2 * (1 - u) * u * my + u * u * b.y;
    pts.push(`${x},${y}`);
  }
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: op}}>
      {pts.map((p, i) => {
        const [x, y] = p.split(',').map(Number);
        const pulse = 0.75 + 0.25 * Math.sin(t * 8 - i * 0.6);
        return <circle key={i} cx={x} cy={y} r={9 * pulse} fill={color} style={{filter: `drop-shadow(0 0 8px ${color})`}} />;
      })}
    </svg>
  );
};

/** عداد أفقي (مستوى الألم / الحماية) */
export const Meter: React.FC<{label: string; v: number; op: number; y?: number; color: string; lowColor?: string}> = ({label, v, op, y = 1330, color, lowColor}) => {
  const c = lowColor ? (v < 0.45 ? lowColor : color) : color;
  return (
    <div dir="rtl" style={{position: 'absolute', left: 140, right: 160, top: y, opacity: clamp(op), transform: `translateY(${(1 - clamp(op)) * 30}px)`}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', color: '#fff', fontWeight: 900, fontSize: 44, textShadow: '0 2px 6px #0a0f18cc', marginBottom: 12}}>
        <span>{label}</span>
        <span dir="ltr" style={{color: '#fff', fontVariantNumeric: 'tabular-nums'}}>{Math.round(v * 100)}%</span>
      </div>
      <div style={{height: 26, borderRadius: 14, background: '#0a0f18b3', border: '2px solid #ffffff55', overflow: 'hidden'}}>
        <div dir="ltr" style={{width: `${clamp(v) * 100}%`, height: '100%', borderRadius: 14, background: `linear-gradient(90deg, ${c}aa, ${c})`, boxShadow: `0 0 20px ${c}`}} />
      </div>
    </div>
  );
};

/** دايرة HUD حوالين نقطة (للإشارة لشي) */
export const Ring: React.FC<{x: number; y: number; r: number; op: number; color?: string; dashed?: boolean; t?: number}> = ({x, y, r, op, color = '#fff', dashed, t = 0}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: clamp(op)}}>
    <circle cx={x} cy={y} r={r * lerp(1.3, 1, clamp(op))} fill="none" stroke={color} strokeWidth={5} strokeDasharray={dashed ? '18 14' : undefined} strokeDashoffset={-t * 40} style={{filter: `drop-shadow(0 0 10px ${color})`}} />
  </svg>
);

/** علامة استفهام كبيرة بتنط */
export const BigMark: React.FC<{x: number; y: number; op: number; text?: string; color?: string; size?: number; rot?: number}> = ({x, y, op, text = '؟', color = BRAND.orange, size = 150, rot = 0}) => (
  <div style={{position: 'absolute', left: clamp(x, 120, SAFE.right - 80), top: clamp(y, SAFE.top + size * 0.4, SAFE.bottom), transform: `translate(-50%, -50%) scale(${lerp(0.3, 1, clamp(op))}) rotate(${rot}deg)`, opacity: clamp(op * 2), fontSize: size, fontWeight: 900, color, textShadow: `0 0 30px ${color}aa, 0 6px 16px #0a0f18aa`}}>{text}</div>
);

/** دبوس عنوان (مكان) مشطوب: "ما لقت العنوان" بدون ما نكرر الكلمة */
export const NoPin: React.FC<{x: number; y: number; op: number; cross: number}> = ({x, y, op, cross}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: clamp(op)}}>
    <g transform={`translate(${clamp(x, 120, SAFE.right - 120)}, ${clamp(y, SAFE.top + 90, SAFE.bottom)}) scale(${lerp(0.6, 1, clamp(op))})`} style={{filter: 'drop-shadow(0 6px 10px #0a0f18aa)'}}>
      <path d="M0,70 C-18,40 -52,8 -52,-30 A52,52 0 1 1 52,-30 C52,8 18,40 0,70 Z" fill="#0a0f18d9" stroke={C.red} strokeWidth={6} />
      <circle cx={0} cy={-30} r={18} fill={C.red} />
      <line x1={-70} y1={50} x2={-70 + 140 * clamp(cross)} y2={50 - 140 * clamp(cross)} stroke={C.red} strokeWidth={12} strokeLinecap="round" />
    </g>
  </svg>
);
