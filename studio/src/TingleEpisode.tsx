import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {BRAND, FPS, P, lerp} from './lib/anim';
import {WithStart} from './lib/time';
import {END, SB, TINGLE_SCENES} from './scenes/tingle/scenes';
import caps from './captions/ep20_tingling.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const TINGLE_FRAMES = Math.round(END * FPS);
const TR = Math.round(FPS / 3);
const F = SB.map((b) => Math.round(b * FPS));

/** شارة صغيرة بالنص (أرقام وتواريخ) */
const Chip: React.FC<{y: number; op: number; color?: string; children: React.ReactNode}> = ({y, op, color = BRAND.orange, children}) => (
  <div style={{position: 'absolute', left: 540, top: y, opacity: op, display: 'flex', alignItems: 'center', gap: 16, padding: '12px 32px', borderRadius: 44, whiteSpace: 'nowrap', direction: 'rtl',
    background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 26px ${color}44`, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);

/** ليبل صغير بيأشّر على شي بالمشهد */
const Tag: React.FC<{x: number; y: number; op: number; color?: string; children: React.ReactNode}> = ({x, y, op, color = BRAND.cyan, children}) => (
  <div style={{position: 'absolute', left: x, top: y, opacity: op, transform: `translate(-50%,-50%) scale(${lerp(0.9, 1, op)})`, padding: '8px 24px', borderRadius: 30, direction: 'rtl',
    background: '#0a0f18b8', border: `2px solid ${color}`, color: '#fff', fontSize: 44, fontWeight: 800, whiteSpace: 'nowrap'}}>
    {children}
  </div>
);

const win = (t: number, a: number, b: number, fi = 0.3, fo = 0.3) => P(t, a, a + fi, 'back.out(1.6)') * (1 - P(t, b - fo, b));

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const secs = Math.round(lerp(0, 30, P(t, 31.75, 33.2, 'power1.inOut')));
  const rate = Math.round(lerp(0, 300, P(t, 39.2, 40.2, 'power2.out')));
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {/* ليبلات بالمشاهد (ما أكتر من وحدة بنفس الوقت) */}
      <Tag x={560} y={1180} op={win(t, 8.7, 10.6)}>عصب</Tag>
      <Tag x={540} y={1460} op={win(t, 43.5, 45.2)} color={BRAND.cyan}>الجلد</Tag>
      <Tag x={560} y={1040} op={win(t, 45.3, 47.1)} color={BRAND.orange}>نص العصب</Tag>
      {/* شارات */}
      <Chip y={1400} op={win(t, 24.6, 27.2)}>
        <span style={{fontSize: 52, fontWeight: 900, color: BRAND.orange}}>1980</span>
      </Chip>
      <Chip y={1400} op={win(t, 31.7, 33.5)} color={BRAND.cyan}>
        <span style={{fontSize: 52, fontWeight: 900, color: '#fff', direction: 'ltr'}}>0:{String(secs).padStart(2, '0')}</span>
      </Chip>
      <Chip y={1400} op={win(t, 39.1, 41.7)}>
        <span style={{fontSize: 56, fontWeight: 900, color: BRAND.orange}}>{rate}</span>
        <span style={{fontSize: 38, fontWeight: 800, color: '#fff'}}>إشارة بالثانية</span>
      </Chip>
    </>
  );
};

export const TingleEpisode: React.FC<{audio?: string}> = ({audio = 'ep20_tingling/mix.wav'}) => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <TransitionSeries>
      {TINGLE_SCENES.map((S, i) => {
        const last = i === TINGLE_SCENES.length - 1;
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
