import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {BRAND, FPS, P, lerp} from './lib/anim';
import {ThermosWorld, THERMOS_FRAMES} from './scenes/thermos/world';
import caps from './captions/ep13_thermos.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export {THERMOS_FRAMES};

/** شارة صغيرة (2D) فوق المشهد */
const Chip: React.FC<{x: number; y: number; op: number; color?: string; children: React.ReactNode; w?: number}> = ({x, y, op, color = BRAND.orange, children, w}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, opacity: op, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '12px 26px', borderRadius: 44,
    background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 26px ${color}44`, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`, transformOrigin: 'center'}}>
    {children}
  </div>
);

const Slash: React.FC<{p: number}> = ({p}) => (
  <line x1="8" y1="56" x2={8 + 48 * p} y2={56 - 48 * p} stroke={BRAND.red} strokeWidth="6" strokeLinecap="round" />
);
const PlugIcon: React.FC<{p: number}> = ({p}) => (
  <svg width="92" height="92" viewBox="0 0 64 64">
    <rect x="18" y="20" width="28" height="22" rx="6" fill="none" stroke="#fff" strokeWidth="4" />
    <line x1="25" y1="8" x2="25" y2="20" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    <line x1="39" y1="8" x2="39" y2="20" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    <path d="M32 42 V50 Q32 58 24 58" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    <Slash p={p} />
  </svg>
);
const IceIcon: React.FC<{p: number}> = ({p}) => (
  <svg width="92" height="92" viewBox="0 0 64 64">
    <path d="M14 22 L32 12 L50 22 L50 42 L32 52 L14 42 Z" fill="none" stroke={BRAND.cyan} strokeWidth="4" strokeLinejoin="round" />
    <path d="M14 22 L32 32 L50 22 M32 32 V52" fill="none" stroke={BRAND.cyan} strokeWidth="3" strokeLinejoin="round" opacity="0.7" />
    <Slash p={p} />
  </svg>
);
/** أيقونات الطرق الثلاث: لمس (ذرات ورا بعض)، هوا (دوامة)، إشعاع (موجة) */
const WayIcon: React.FC<{k: number; on: number; x: number}> = ({k, on, x}) => {
  const c = k === 2 ? BRAND.orange : '#ffffff';
  return (
    <svg width="104" height="92" viewBox="0 0 72 64" style={{opacity: 0.3 + 0.7 * on, transform: `scale(${0.9 + 0.12 * on})`}}>
      {k === 0 && [14, 30, 46, 62].map((cx, i) => <circle key={i} cx={cx - 2} cy="32" r="7" fill={i === 0 ? BRAND.orange : 'none'} stroke={c} strokeWidth="3.5" />)}
      {k === 1 && <path d="M10 22 Q36 6 50 22 Q60 34 44 38 Q34 40 38 30 M8 44 Q30 52 62 42" fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" />}
      {k === 2 && <path d="M6 32 Q13 16 20 32 T34 32 T48 32 T62 32" fill="none" stroke={c} strokeWidth="4.5" strokeLinecap="round" />}
      {x > 0 && <line x1="12" y1="54" x2={12 + 48 * x} y2={54 - 44 * x} stroke={BRAND.red} strokeWidth="6" strokeLinecap="round" />}
    </svg>
  );
};

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  // لا كهربا، ولا ثلج
  const noOp = P(t, 5.9, 6.3, 'back.out(2)') * (1 - P(t, 7.8, 8.2));
  // ثلاث طرق
  const waysOp = P(t, 16.7, 17.2, 'back.out(2)') * (1 - P(t, 35.6, 36.2));
  const on = [P(t, 18.8, 19.1), P(t, 20.8, 21.1), P(t, 22.7, 23.0)];
  const xs = [P(t, 24.8, 25.3, 'power2.out'), P(t, 25.4, 25.9, 'power2.out'), 0];
  const third = 0.5 + 0.5 * P(t, 31.0, 31.4) * (1 - P(t, 34.8, 35.4));
  // المختبر
  const labOp = P(t, 45.6, 46.0, 'back.out(2)') * (1 - P(t, 50.3, 50.8));
  // حرارة القهوة: ساعات، بس مو للأبد
  const mOp = P(t, 53.7, 54.1, 'back.out(2)') * (1 - P(t, 55.9, 56.3));
  const level = lerp(0.92, 0.7, P(t, 54.0, 55.9, 'sine.inOut'));
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {noOp > 0.01 && (
        <>
          <Chip x={410} y={1420} op={noOp} color={BRAND.red}><PlugIcon p={P(t, 6.1, 6.5, 'power2.out')} /></Chip>
          <Chip x={670} y={1420} op={P(t, 6.9, 7.2, 'back.out(2)') * (1 - P(t, 7.8, 8.2))} color={BRAND.cyan}><IceIcon p={P(t, 7.1, 7.5, 'power2.out')} /></Chip>
        </>
      )}
      {waysOp > 0.01 && (
        <Chip x={540} y={1430} op={waysOp} color={BRAND.cyan}>
          <WayIcon k={0} on={on[0]} x={xs[0]} />
          <WayIcon k={1} on={on[1]} x={xs[1]} />
          <WayIcon k={2} on={on[2] * third} x={0} />
        </Chip>
      )}
      {labOp > 0.01 && (
        <Chip x={540} y={1430} op={labOp} color={BRAND.orange}>
          <span dir="rtl" style={{fontSize: 48, fontWeight: 800, color: '#fff'}}>المعهد الملكي، لندن</span>
        </Chip>
      )}
      {mOp > 0.01 && (
        <Chip x={540} y={1430} op={mOp} color={BRAND.orange} w={560}>
          <span dir="rtl" style={{fontSize: 42, fontWeight: 800, color: '#fff', whiteSpace: 'nowrap'}}>حرارة القهوة</span>
          <div style={{width: 170, height: 22, borderRadius: 11, background: '#ffffff22', overflow: 'hidden', direction: 'ltr'}}>
            <div style={{width: `${level * 100}%`, height: '100%', borderRadius: 11, background: `linear-gradient(90deg, ${BRAND.orange}, ${BRAND.red})`, boxShadow: `0 0 14px ${BRAND.orange}`}} />
          </div>
        </Chip>
      )}
    </>
  );
};

export const ThermosEpisode: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ThermosWorld />
    <Overlay />
    <Html5Audio src={staticFile('ep13_thermos/mix.wav')} />
  </AbsoluteFill>
);
