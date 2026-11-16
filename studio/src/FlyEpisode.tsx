import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {FB, FlyBrain, FlyFacets, FlyFlicker, FlyHook, FlyPlan, FlySlowMo} from './scenes/fly/scenes';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {FPS, P} from './lib/anim';
import {WithStart} from './lib/time';
import caps from './captions/fly.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

const SCENES = [FlyHook, FlyFlicker, FlySlowMo, FlyFacets, FlyPlan, FlyBrain];
export const FLY_FRAMES = Math.round(FB[FB.length - 1] * FPS);
const TR = Math.round(FPS / 3);
const F = FB.map((b) => Math.round(b * FPS));

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      <AbsoluteFill style={{background: '#0a0f18', opacity: P(t, FB[FB.length - 1] - 0.6, FB[FB.length - 1])}} />
    </>
  );
};

export const FlyEpisode: React.FC = () => (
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
    <Html5Audio src={staticFile('fly/mix.wav')} />
  </AbsoluteFill>
);
