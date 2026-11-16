import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {BRAND, FPS, P, lerp} from './lib/anim';
import {WithStart} from './lib/time';
import {B, IceHouseScene, LakeScene, MachineScene, ModernScene, OldScene, PILE_LAND, T_END} from './scenes/ac/scenes';
import {IconAC, IconFridge, IconIce} from './scenes/ac/parts';
import caps from './captions/ep15_ac.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const AC_FRAMES = Math.round(T_END * FPS);
const SCENES = [ModernScene, OldScene, LakeScene, OldScene, IceHouseScene, MachineScene, IceHouseScene, ModernScene];
const TR = 20;
const F = B.map((b) => Math.round(b * FPS));

const Chip: React.FC<{y?: number; op: number; color?: string; children: React.ReactNode}> = ({y = 1420, op, color = BRAND.orange, children}) => (
  <div style={{position: 'absolute', left: 540, top: y, opacity: op, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, padding: '14px 34px', borderRadius: 48,
    background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 28px ${color}44`, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`, whiteSpace: 'nowrap'}}>
    {children}
  </div>
);
const Slashed: React.FC<{p: number; children: React.ReactNode}> = ({p, children}) => (
  <div style={{position: 'relative', width: 96, height: 96}}>
    {children}
    <svg width="96" height="96" viewBox="0 0 64 64" style={{position: 'absolute', inset: 0}}>
      <line x1="8" y1="56" x2={8 + 48 * p} y2={56 - 48 * p} stroke={BRAND.red} strokeWidth="6" strokeLinecap="round" />
    </svg>
  </div>
);

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  // سنة
  const yOp = P(t, 4.6, 4.95, 'back.out(2)') * (1 - P(t, 6.9, 7.3));
  const year = Math.round(lerp(2026, 1900, P(t, 4.8, 6.6, 'power2.inOut')));
  // ما فيه مكيف ولا ثلاجة
  const acOp = P(t, 8.9, 9.2, 'back.out(2)') * (1 - P(t, 10.2, 10.55));
  const frOp = P(t, 9.7, 10.0, 'back.out(2)') * (1 - P(t, 10.2, 10.55));
  // بدون ثلج
  const iceOp = P(t, 28.15, 28.45, 'back.out(2)') * (1 - P(t, 29.5, 29.9));
  // 24 ساعة
  const clkOp = P(t, 36.8, 37.1, 'back.out(2)') * (1 - P(t, 39.05, 39.4));
  const clk = P(t, 37.0, 39.15, 'none');
  // طن أمريكي
  const lbOp = P(t, 41.8, 42.1, 'back.out(2)') * (1 - P(t, 43.95, 44.3));
  // عدّاد الكيلوات
  const kgOp = P(t, 48.1, 48.4, 'back.out(2)') * (1 - P(t, 51.9, 52.3));
  const kg = Math.round((1800 * PILE_LAND(t)) / 32);
  const R = 34, C = 2 * Math.PI * R;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {yOp > 0.01 && (
        <Chip op={yOp} color={BRAND.cyan}>
          <span style={{fontSize: 74, fontWeight: 900, color: '#fff', fontVariantNumeric: 'tabular-nums', letterSpacing: 2}}>{year}</span>
        </Chip>
      )}
      {(acOp > 0.01 || frOp > 0.01) && (
        <>
          <div style={{position: 'absolute', left: -130, top: 0, width: 1080, height: 1920}}>
            <Chip op={acOp} color={BRAND.red}><Slashed p={P(t, 9.1, 9.45, 'power2.out')}><IconAC /></Slashed></Chip>
          </div>
          <div style={{position: 'absolute', left: 130, top: 0, width: 1080, height: 1920}}>
            <Chip op={frOp} color={BRAND.red}><Slashed p={P(t, 9.9, 10.2, 'power2.out')}><IconFridge /></Slashed></Chip>
          </div>
        </>
      )}
      {iceOp > 0.01 && (
        <Chip op={iceOp} color={BRAND.red}><Slashed p={P(t, 28.4, 28.8, 'power2.out')}><IconIce /></Slashed></Chip>
      )}
      {clkOp > 0.01 && (
        <Chip op={clkOp} color={BRAND.cyan}>
          <svg width="92" height="92" viewBox="0 0 92 92">
            <circle cx="46" cy="46" r={R} fill="none" stroke="#ffffff22" strokeWidth="9" />
            <circle cx="46" cy="46" r={R} fill="none" stroke={BRAND.cyan} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${C * clk} ${C}`} transform="rotate(-90 46 46)" />
            <line x1="46" y1="46" x2={46 + 22 * Math.sin(clk * Math.PI * 4)} y2={46 - 22 * Math.cos(clk * Math.PI * 4)} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          </svg>
          <span dir="rtl" style={{fontSize: 62, fontWeight: 900, color: '#fff'}}>
            <span style={{fontVariantNumeric: 'tabular-nums'}}>{Math.round(24 * clk)}</span> ساعة
          </span>
        </Chip>
      )}
      {lbOp > 0.01 && (
        <Chip op={lbOp} color={BRAND.orange}>
          <span dir="rtl" style={{fontSize: 54, fontWeight: 800, color: '#fff'}}>طن أمريكي = <span style={{color: BRAND.orange}}>2000</span> رطل</span>
        </Chip>
      )}
      {kgOp > 0.01 && (
        <Chip op={kgOp} color={BRAND.cyan}>
          <span dir="rtl" style={{fontSize: 70, fontWeight: 900, color: '#fff'}}>
            <span style={{color: BRAND.cyan, fontVariantNumeric: 'tabular-nums'}}>{kg.toLocaleString('en-US')}</span> كيلو ثلج
          </span>
        </Chip>
      )}
    </>
  );
};

export const AcEpisode: React.FC<{audio?: string}> = ({audio = 'ep15_ac/mix.wav'}) => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <TransitionSeries>
      {SCENES.map((S, i) => {
        const last = i === SCENES.length - 1;
        return (
          <React.Fragment key={i}>
            <TransitionSeries.Sequence durationInFrames={F[i + 1] - F[i] + (last ? 0 : TR)}>
              <WithStart start={F[i] / FPS}>
                <S />
              </WithStart>
            </TransitionSeries.Sequence>
            {!last && <TransitionSeries.Transition presentation={zoomBlur()} timing={linearTiming({durationInFrames: TR})} />}
          </React.Fragment>
        );
      })}
    </TransitionSeries>
    <Overlay />
    <Html5Audio src={staticFile(audio)} />
  </AbsoluteFill>
);
