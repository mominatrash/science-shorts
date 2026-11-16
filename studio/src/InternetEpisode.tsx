import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {IB, INTERNET_SCENES} from './scenes/internet/scenes';
import {Captions, CapLine} from './components/Captions';
import {Handle} from './components/CoverText';
import {zoomBlur} from './components/ZoomBlur';
import {FPS, P} from './lib/anim';
import {WithStart} from './lib/time';
import caps from './captions/internet.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

const SCENES = INTERNET_SCENES;
export const INTERNET_FRAMES = Math.round(IB[IB.length - 1] * FPS);
const TR = Math.round(FPS / 3);
const F = IB.map((b) => Math.round(b * FPS));
const END = IB[IB.length - 1];

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Handle top={240} size={30} op={0.7} />
      <Captions lines={caps as CapLine[]} t={t} />
      <AbsoluteFill style={{background: '#0a0f18', opacity: P(t, END - 0.6, END)}} />
    </>
  );
};

export const InternetEpisode: React.FC<{audio?: string}> = ({audio = 'ep8/mix.wav'}) => (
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
