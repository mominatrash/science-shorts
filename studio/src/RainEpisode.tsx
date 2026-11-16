import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import type {TransitionPresentation, TransitionPresentationComponentProps} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {FPS, ease} from './lib/anim';
import {WithStart} from './lib/time';
import {RB} from './scenes/rain/cam';
import {SCENES} from './scenes/rain/scenes';
import caps from './captions/ep18_rain.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const RAIN_FRAMES = Math.round(RB[RB.length - 1] * FPS);
const TR = Math.round(FPS * 0.5);
const F = RB.map((b) => Math.round(b * FPS));

/** انتقال ناعم: الداخل بيطلع بتلاشي مع تكبير خفيف جداً، بدون blur قوي */
const Soft: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({children, presentationDirection, presentationProgress}) => {
  const p = ease('sine.inOut')(presentationProgress);
  const entering = presentationDirection === 'entering';
  const scale = entering ? 1.05 - 0.05 * p : 1 + 0.03 * p;
  const blur = entering ? (1 - p) * 4 : p * 4;
  return (
    <AbsoluteFill style={{opacity: entering ? p : 1, transform: `scale(${scale})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>
      {children}
    </AbsoluteFill>
  );
};
const soft = (): TransitionPresentation<Record<string, never>> => ({component: Soft, props: {}});

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
    </>
  );
};

export const RainEpisode: React.FC<{audio?: string}> = ({audio = 'ep18_rain/mix.wav'}) => (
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
            {!last && <TransitionSeries.Transition presentation={soft()} timing={linearTiming({durationInFrames: TR})} />}
          </React.Fragment>
        );
      })}
    </TransitionSeries>
    <Overlay />
    <Html5Audio src={staticFile(audio)} />
  </AbsoluteFill>
);
