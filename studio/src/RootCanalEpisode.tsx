import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {BRAND, FPS, P, clamp, lerp} from './lib/anim';
import {WithStart} from './lib/time';
import {TB, TOOTH_SCENES} from './scenes/tooth/scenes';
import caps from './captions/ep29_root_canal.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const ROOT_FRAMES = Math.round(TB[TB.length - 1] * FPS);
const TR = Math.round(FPS / 3);
const F = TB.map((b) => Math.round(b * FPS));

/** شارة "3 أو 4 قنوات": قنوات بتضوي وحدة وحدة */
const Canals: React.FC<{op: number; t: number}> = ({op, t}) => (
  <div style={{position: 'absolute', left: 540, top: 1360, opacity: op, transform: `translate(-50%,0) scale(${lerp(0.88, 1, op)})`,
    display: 'flex', alignItems: 'center', gap: 26, padding: '16px 34px', borderRadius: 40, background: '#0a0f18cc',
    border: `2px solid ${BRAND.orange}`, boxShadow: `0 0 26px ${BRAND.orange}44`, whiteSpace: 'nowrap'}}>
    <div style={{display: 'flex', gap: 12, direction: 'ltr'}}>
      {[0, 1, 2, 3].map((i) => {
        const on = clamp((t - 34.15) * 4 - i * 0.6);
        const dashed = i === 3;
        return <div key={i} style={{width: 18, height: 70, borderRadius: 9, border: dashed ? `3px dashed ${BRAND.orange}` : undefined,
          background: dashed ? 'transparent' : BRAND.orange, opacity: 0.25 + 0.75 * on, boxShadow: on > 0.5 && !dashed ? `0 0 14px ${BRAND.orange}` : undefined}} />;
      })}
    </div>
    <span dir="rtl" style={{fontSize: 58, fontWeight: 800, color: '#fff'}}><span style={{color: BRAND.orange}}>3</span> أو <span style={{color: BRAND.orange}}>4</span> قنوات</span>
  </div>
);

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const caOp = P(t, 33.9, 34.3, 'back.out(2)') * (1 - P(t, 35.4, 35.8));
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {caOp > 0.01 && <Canals op={caOp} t={t} />}
    </>
  );
};

export const RootCanalEpisode: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <TransitionSeries>
      {TOOTH_SCENES.map((S, i) => {
        const last = i === TOOTH_SCENES.length - 1;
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
    <Html5Audio src={staticFile('ep29_root_canal/mix.wav')} />
  </AbsoluteFill>
);
