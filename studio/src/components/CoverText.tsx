import React from 'react';
import {AbsoluteFill} from 'remotion';
import {BRAND} from '../lib/anim';

/**
 * نص الكفر (ثابت لكل الحلقات): العنوان فوق بس، بدون شارة.
 * نازل شوي عن الحافة (من 290px)، عشان شبكة الصفحة بتقص الكفر لـ3:4 (بتشيل 240px من فوق ومن تحت).
 * بطل اللقطة بيكون بالنص السفلي (CamRig offsetY ~300).
 */
export const CoverText: React.FC<{title: React.ReactNode; badgeBig?: string; badgeSmall?: string; badgeColor?: string; titleSize?: number}> = ({title, titleSize = 122}) => (
  <>
    <AbsoluteFill style={{background: 'linear-gradient(#0a0f18 0%, #0a0f18e6 28%, #0a0f1880 42%, #0a0f1800 56%)'}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 95% 70% at 50% 62%,#0000 55%,#000a 100%)'}} />
    <Handle top={290} />
    <div dir="rtl" style={{position: 'absolute', left: 50, right: 50, top: 350, textAlign: 'center', fontSize: titleSize, fontWeight: 900, lineHeight: 1.15, color: '#fff', textShadow: '0 8px 40px #000c'}}>
      {title}
    </div>
  </>
);

export const Hi: React.FC<{children: React.ReactNode; c?: string}> = ({children, c = BRAND.orange}) => (
  <span style={{color: c, textShadow: `0 0 40px ${c}88`}}>{children}</span>
);

/** اسم الصفحة بخط صغير فوق */
export const Handle: React.FC<{top?: number; size?: number; op?: number}> = ({top = 120, size = 34, op = 0.85}) => (
  <div dir="ltr" style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontSize: size, fontWeight: 700, letterSpacing: 1, color: '#ffffff', opacity: op, textShadow: '0 2px 12px #000c'}}>@mizwala.ar</div>
);
