import React from 'react';
import {AbsoluteFill, Html5Audio, getStaticFiles, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {PK_SCENES, PKB} from './scenes/painkiller/scenes';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {FPS} from './lib/anim';
import {WithStart} from './lib/time';
import caps from './captions/ep12_painkiller.words.json';

// حلقة 12: كيف المسكّن يعرف مكان الوجع؟ (أسلوب الجسم الواقعي، خلفية سماوية متل المراجع)
loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const PAINKILLER_FRAMES = Math.round(PKB[PKB.length - 1] * FPS);
const TR = Math.round(FPS / 3);
const F = PKB.map((b) => Math.round(b * FPS));
const VO = 'ep12_painkiller/vo.wav';

const pickAudio = (want: string) => {
  try {
    return getStaticFiles().map((f) => f.name).includes(want) ? want : VO;
  } catch {
    return want;
  }
};

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  // بدون أزرق بالنص (الخلفية سماوية): الكلمات <c> صارت ذهبي
  return <Captions lines={caps as CapLine[]} t={t} top={250} light blur={false} colors={{o: '#ff7a1f', c: '#ffd23f', r: '#ff3b50'}} />;
};

export const PainkillerEpisode: React.FC<{audio?: string}> = ({audio = 'ep12_painkiller/mix.wav'}) => (
  <AbsoluteFill style={{background: '#8fd0f3', fontFamily: 'Cairo'}}>
    <TransitionSeries>
      {PK_SCENES.map((S, i) => {
        const last = i === PK_SCENES.length - 1;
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
    <Html5Audio src={staticFile(pickAudio(audio))} />
  </AbsoluteFill>
);
