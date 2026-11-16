import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {BRAND, FPS, P, fmt, lerp} from './lib/anim';
import {OilWorld, OIL_FRAMES} from './scenes/oil/world';
import caps from './captions/ep23_oil.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export {OIL_FRAMES};

const Chip: React.FC<{x: number; y: number; op: number; color?: string; children: React.ReactNode}> = ({x, y, op, color = BRAND.orange, children}) => (
  <div style={{position: 'absolute', left: x, top: y, opacity: op, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 28px', borderRadius: 44, whiteSpace: 'nowrap',
    background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 26px ${color}44`, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);
const Txt: React.FC<{c?: string; s?: number; children: React.ReactNode}> = ({c = '#fff', s = 50, children}) => (
  <span dir="rtl" style={{fontSize: s, fontWeight: 800, color: c}}>{children}</span>
);
const Num: React.FC<{c: string; s?: number; children: React.ReactNode}> = ({c, s = 58, children}) => (
  <span dir="ltr" style={{fontSize: s, fontWeight: 900, color: c, fontVariantNumeric: 'tabular-nums'}}>{children}</span>
);

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const oil = P(t, 9.7, 10.1, 'back.out(2)') * (1 - P(t, 14.4, 14.8));
  const wat = P(t, 12.0, 12.4, 'back.out(2)') * (1 - P(t, 14.4, 14.8));
  const mult = P(t, 16.9, 17.3, 'back.out(2)') * (1 - P(t, 20.4, 20.8));
  const n = Math.round(lerp(1, 1700, P(t, 17.2, 18.8, 'power3.in')));
  const q = P(t, 21.3, 21.7, 'back.out(2)') * (1 - P(t, 26.6, 27.0));
  const big = P(t, 25.0, 25.4, 'back.out(2)') * (1 - P(t, 26.6, 27.0));
  const o2 = P(t, 36.4, 36.8, 'back.out(2)') * (1 - P(t, 38.9, 39.3));
  const o2x = P(t, 47.3, 47.7, 'back.out(2)') * (1 - P(t, 49.1, 49.6));
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {oil > 0.01 && <Chip x={wat > 0.01 ? 330 : 540} y={1430} op={oil} color={BRAND.red}><Txt>الزيت</Txt><Num c={BRAND.red}>+200°C</Num></Chip>}
      {wat > 0.01 && <Chip x={740} y={1430} op={wat} color={BRAND.cyan}><Txt>الموية</Txt><Num c={BRAND.cyan}>100°C</Num></Chip>}
      {mult > 0.01 && <Chip x={540} y={1430} op={mult} color={BRAND.orange}><Txt>حجم البخار</Txt><Num c={BRAND.orange}>×{fmt(n)}</Num></Chip>}
      {q > 0.01 && <Chip x={big > 0.01 ? 330 : 540} y={1430} op={q} color={BRAND.cyan}><Txt>موية</Txt><Num c={BRAND.cyan}>¼ L</Num></Chip>}
      {big > 0.01 && <Chip x={750} y={1430} op={big} color={BRAND.red}><Txt>بخار</Txt><Num c={BRAND.red}>400 L</Num></Chip>}
      {o2 > 0.01 && <Chip x={540} y={1430} op={o2} color={BRAND.cyan}><Num c={BRAND.cyan}>O₂</Num><Txt s={44}>أكسجين من كل جهة</Txt></Chip>}
      {o2x > 0.01 && <Chip x={540} y={1430} op={o2x} color={BRAND.red}><Num c={BRAND.cyan}>O₂</Num><Num c={BRAND.red}>✕</Num><Txt s={44}>النار انطفت</Txt></Chip>}
    </>
  );
};

export const OilEpisode: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <OilWorld t={t} />
      <Overlay />
      <Html5Audio src={staticFile('ep23/mix.wav')} />
    </AbsoluteFill>
  );
};
