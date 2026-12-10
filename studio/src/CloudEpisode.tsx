import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {BRAND, FPS, P, lerp} from './lib/anim';
import {CloudWorld, CLOUD_FRAMES, T_IN, T_OUT, eleShow} from './scenes/cloud/world';
import {ELE} from './scenes/cloud/elephants';
import caps from './captions/ep25_cloud.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export {CLOUD_FRAMES};

const Chip: React.FC<{x: number; y: number; op: number; color?: string; children: React.ReactNode}> = ({x, y, op, color = BRAND.orange, children}) => (
  <div style={{position: 'absolute', left: x, top: y, opacity: op, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 28px', borderRadius: 44, whiteSpace: 'nowrap',
    background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 26px ${color}44`, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);
const Txt: React.FC<{c?: string; s?: number; children: React.ReactNode}> = ({c = '#fff', s = 46, children}) => (
  <span dir="rtl" style={{fontSize: s, fontWeight: 800, color: c}}>{children}</span>
);
const Num: React.FC<{c: string; s?: number; children: React.ReactNode}> = ({c, s = 54, children}) => (
  <span dir="ltr" style={{fontSize: s, fontWeight: 900, color: c, fontVariantNumeric: 'tabular-nums'}}>{children}</span>
);
const win = (t: number, a: number, b: number) => P(t, a, a + 0.4, 'back.out(2)') * (1 - P(t, b, b + 0.35));

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const sh = eleShow(t);
  const nEle = ELE.filter((e) => (sh - e.at * 0.82) / 0.18 > 0.25).length;
  const cnt = P(t, 3.9, 4.2, 'back.out(2)') * (1 - P(t, 8.4, 8.8));
  const km = win(t, 10.2, 15.0);
  const m3 = win(t, 16.4, 21.3);
  const half = win(t, 18.6, 21.3);
  const drop = win(t, 26.2, 29.4);
  const hair = win(t, 26.6, 29.4);
  // ضباب ناعم وقت الدخول والطلوع من الغيمة (بدون وميض)
  const haze = Math.max(
    P(t, T_IN - 0.7, T_IN, 'sine.in') * (1 - P(t, T_IN, T_IN + 0.8, 'sine.out')),
    P(t, T_OUT - 0.7, T_OUT, 'sine.in') * (1 - P(t, T_OUT, T_OUT + 0.8, 'sine.out')),
  );
  return (
    <>
      {haze > 0.003 && <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 70% at 50% 58%, #e9f1fb 0%, #c9d6e8 55%, #7f8ea8 100%)', opacity: haze * 0.96}} />}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {cnt > 0.01 && <Chip x={540} y={1440} op={cnt} color={BRAND.orange}><Num c={BRAND.orange}>{nEle}</Num><Txt>فيل</Txt><Num c="#ffffffaa" s={40}>≈ {nEle * 5} t</Num></Chip>}
      {km > 0.01 && <Chip x={540} y={1430} op={km} color={BRAND.cyan}><Num c={BRAND.cyan}>1 km × 1 km × 1 km</Num></Chip>}
      {m3 > 0.01 && <Chip x={half > 0.01 ? 360 : 540} y={1430} op={m3} color="#ffffff"><Num c="#fff">1 m³</Num></Chip>}
      {half > 0.01 && <Chip x={720} y={1430} op={half} color={BRAND.cyan}><Num c={BRAND.cyan}>≈ ½ g</Num><Txt>موية</Txt></Chip>}
      {drop > 0.01 && <Chip x={540} y={1410} op={drop} color={BRAND.cyan}><Txt>قطرة</Txt><Num c={BRAND.cyan}>≈ 0.02 mm</Num></Chip>}
      {hair > 0.01 && <Chip x={540} y={1495} op={hair} color={BRAND.orange}><Txt>شعرة</Txt><Num c={BRAND.orange}>≈ 0.07 mm</Num></Chip>}
    </>
  );
};

export const CloudEpisode: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <CloudWorld t={t} />
      <Overlay />
      <Html5Audio src={staticFile('ep25_cloud/mix.wav')} />
    </AbsoluteFill>
  );
};
