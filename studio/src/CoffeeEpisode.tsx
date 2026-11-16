import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {BRAND, FPS, P, clamp, lerp} from './lib/anim';
import {CoffeeWorld, COFFEE_FRAMES} from './scenes/coffee/world';
import caps from './captions/coffee.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export {COFFEE_FRAMES};

const Chip: React.FC<{y: number; op: number; color?: string; children: React.ReactNode}> = ({y, op, color = BRAND.orange, children}) => (
  <div style={{position: 'absolute', left: 540, top: y, opacity: op, display: 'flex', alignItems: 'center', gap: 18, padding: '12px 32px', borderRadius: 46, whiteSpace: 'nowrap',
    background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 26px ${color}44`, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);

/** دايرة بتتعبى (البرازيل ~ أكتر من ثلث) */
const Pie: React.FC<{k: number}> = ({k}) => {
  const r = 30, c = 2 * Math.PI * r;
  return (
    <svg width={76} height={76} viewBox="0 0 76 76">
      <circle cx={38} cy={38} r={r} fill="none" stroke="#ffffff22" strokeWidth={14} />
      <circle cx={38} cy={38} r={r} fill="none" stroke={BRAND.orange} strokeWidth={14} strokeDasharray={`${c * k} ${c}`} transform="rotate(-90 38 38)" />
    </svg>
  );
};

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  // سنة: 2026 → 1450 (قبل أكتر من 500 سنة)
  const y1 = P(t, 6.6, 7.0, 'back.out(2)') * (1 - P(t, 10.6, 11.0));
  const yr1 = Math.round(lerp(2026, 1450, P(t, 6.7, 8.2, 'power3.out')));
  // سنة 1727
  const y2 = P(t, 31.7, 32.1, 'back.out(2)') * (1 - P(t, 34.5, 34.9));
  const yr2 = Math.round(lerp(2026, 1727, P(t, 31.8, 33.0, 'power3.out')));
  // البرازيل
  const pie = P(t, 36.2, 36.6, 'back.out(2)') * (1 - P(t, 38.1, 38.5));
  const pk = P(t, 36.3, 37.1, 'power2.out') * 0.37;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {y1 > 0.01 && (
        <Chip y={1400} op={clamp(y1)}>
          <span style={{fontSize: 40, fontWeight: 700, color: '#ffffffbb'}}>حوالي</span>
          <span style={{fontSize: 54, fontWeight: 900, color: '#fff', letterSpacing: 2}}>{yr1}</span>
        </Chip>
      )}
      {y2 > 0.01 && (
        <Chip y={1400} op={clamp(y2)}>
          <span style={{fontSize: 54, fontWeight: 900, color: '#fff', letterSpacing: 2}}>{yr2}</span>
        </Chip>
      )}
      {pie > 0.01 && (
        <Chip y={1380} op={clamp(pie)}>
          <Pie k={pk} />
          <span style={{fontSize: 46, fontWeight: 900, color: '#fff'}}>أكثر من <span style={{color: BRAND.orange}}>⅓</span></span>
        </Chip>
      )}
    </>
  );
};

export const CoffeeEpisode: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <CoffeeWorld />
    <Overlay />
    <Html5Audio src={staticFile('ep22/mix.wav')} />
  </AbsoluteFill>
);
