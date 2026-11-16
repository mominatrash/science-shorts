import React from 'react';
import {AbsoluteFill, Html5Audio, getStaticFiles, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {SET, YAWN1_SCENES, YB} from './scenes/yawn1/scenes';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {FPS} from './lib/anim';
import {WithStart} from './lib/time';
import caps from './captions/ep13_yawn1.words.json';

// حلقة 13: ليش التثاؤب معدي (الوضع الأساسي، مبنية على FlyEpisode)
loadFont({family: 'Cairo', url: staticFile(`fonts/${SET.brand.font}`), weight: '200 1000'});

const SCENES = YAWN1_SCENES;
export const YAWN1_FRAMES = Math.round(YB[YB.length - 1] * FPS);
const TR = Math.round(FPS / 3);
const F = YB.map((b) => Math.round(b * FPS));
const VO = 'ep13_yawn1/vo.wav';

/** المكس إذا جاهز، وإلا الصوت الأصلي */
const pickAudio = (want: string) => {
  try {
    const files = getStaticFiles().map((f) => f.name);
    return files.includes(want) ? want : VO;
  } catch {
    return want;
  }
};

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const cap = SET.captions;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: `linear-gradient(${SET.brand.bg2}d9 0%,${SET.brand.bg2}99 18%,${SET.brand.bg2}00 40%)`}} />
      <Captions lines={caps as CapLine[]} t={t} top={cap.top} size={cap.size} weight={cap.weight} blur={cap.blur} colors={{o: SET.brand.orange, c: SET.brand.cyan, r: SET.brand.red}} />
    </>
  );
};

export const Yawn1Episode: React.FC<{audio?: string}> = ({audio = 'ep13_yawn1/mix.wav'}) => {
  // zoomBlur بس هلأ (هو انتقال الهوية)؛ إذا الإعداد تغيّر منضل عليه
  const pres = zoomBlur();
  return (
    <AbsoluteFill style={{background: SET.brand.bg2, fontFamily: 'Cairo'}}>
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
