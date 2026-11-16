import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {SceneWindow} from './scenes/SceneWindow';
import {SceneComet} from './scenes/SceneComet';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {FPS} from './lib/anim';
import caps from './captions/ep1.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const OPENER_FRAMES = Math.round(14.6 * FPS);
const CUT = Math.round(5.45 * FPS);
const TR = Math.round(FPS / 3);

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  // فلاش أحمر عند الشق (زي الأصل)
  const fl = t > 3.62 && t < 4.12 ? 0.35 * (1 - (t - 3.62) / 0.5) : 0;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      <AbsoluteFill style={{background: '#ff3b3b', opacity: fl}} />
    </>
  );
};

export const Ep1Opener: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={CUT + TR}>
        <SceneWindow />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={zoomBlur()} timing={linearTiming({durationInFrames: TR})} />
      <TransitionSeries.Sequence durationInFrames={OPENER_FRAMES - CUT}>
        <SceneComet />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Overlay />
    <Html5Audio src={staticFile('mix.wav')} trimAfter={OPENER_FRAMES} />
  </AbsoluteFill>
);
