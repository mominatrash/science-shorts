import React from 'react';
import {AbsoluteFill, Html5Audio, getStaticFiles, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {TB, TOON_SCENES} from './scenes/toon/scenes';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {FPS} from './lib/anim';
import {WithStart} from './lib/time';
import caps from './captions/ep13_yawn1.words.json';

// حلقة 19: ليش التثاؤب معدي — نسخة الشخصيات الكرتونية (راس كرة + وجه مرسوم) بعالم 3D
loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const TOON_YAWN_FRAMES = Math.round(TB[TB.length - 1] * FPS);
const TR = Math.round(FPS * 0.4);
const F = TB.map((b) => Math.round(b * FPS));
const VO = 'ep13_yawn1/vo.wav';

const pickAudio = (want: string) => {
  try {
    return getStaticFiles().map((f) => f.name).includes(want) ? want : VO;
  } catch {
    return want;
  }
};

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#0008 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} top={330} size={78} weight={800} blur colors={{o: '#ff8a3d', c: '#5ad1ff', r: '#ff4d5e'}} />
    </>
  );
};

export const ToonYawnEpisode: React.FC<{audio?: string}> = ({audio = 'ep19_yawn_toon/mix.wav'}) => {
  const pres = zoomBlur();
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <TransitionSeries>
        {TOON_SCENES.map((S, i) => {
          const last = i === TOON_SCENES.length - 1;
          return (
            <React.Fragment key={i}>
              <TransitionSeries.Sequence durationInFrames={F[i + 1] - F[i] + (last ? 0 : TR)}>
                <WithStart start={F[i] / FPS}>
                  <S />
                </WithStart>
              </TransitionSeries.Sequence>
              {!last && <TransitionSeries.Transition presentation={pres} timing={linearTiming({durationInFrames: TR})} />}
            </React.Fragment>
          );
        })}
      </TransitionSeries>
      <Overlay />
      <Html5Audio src={staticFile(pickAudio(audio))} />
    </AbsoluteFill>
  );
};
