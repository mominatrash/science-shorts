import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {SceneWindow} from './scenes/SceneWindow';
import {SceneComet} from './scenes/SceneComet';
import {SceneBreakup} from './scenes/SceneBreakup';
import {SceneTank} from './scenes/SceneTank';
import {ScenePressure} from './scenes/ScenePressure';
import {SceneStress} from './scenes/SceneStress';
import {SceneFatigue} from './scenes/SceneFatigue';
import {SceneModern} from './scenes/SceneModern';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {FPS, P} from './lib/anim';
import {END_NEW, WithStart, toNew} from './lib/time';
import caps from './captions/ep1.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

// حدود المشاهد بالزمن المرجعي (التسجيل الأول)، ومنحوّلها لزمن التسجيل الحالي بـwarp
const B_REF = [0, 5.45, 14.6, 20.9, 36.3, 48.0, 58.4, 68.8];
const SCENES = [SceneWindow, SceneComet, SceneBreakup, SceneTank, ScenePressure, SceneStress, SceneFatigue, SceneModern];
const AUDIO_CUT = END_NEW + 0.9; // بعد آخر كلمة بشوي (بالتسجيل القديم بيقص التيزر)
const B = [...B_REF.map(toNew), AUDIO_CUT + 0.8];
export const FULL_FRAMES = Math.round(B[B.length - 1] * FPS);
const TR = Math.round(FPS / 3);
const F = B.map((b) => Math.round(b * FPS));
const LINES = (caps as CapLine[]).filter((l) => l.s < AUDIO_CUT).map((l) => ({...l, e: Math.min(l.e, AUDIO_CUT + 0.6)}));
const FLASH = toNew(3.62);

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const fl = t > FLASH && t < FLASH + 0.5 ? 0.35 * (1 - (t - FLASH) / 0.5) : 0;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={LINES} t={t} />
      <AbsoluteFill style={{background: '#ff3b3b', opacity: fl}} />
      <AbsoluteFill style={{background: '#0a0f18', opacity: P(t, B[B.length - 1] - 0.5, B[B.length - 1])}} />
    </>
  );
};

export const Ep1Full: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <TransitionSeries>
      {SCENES.map((S, i) => {
        const last = i === SCENES.length - 1;
        const dur = F[i + 1] - F[i] + (last ? 0 : TR);
        return (
          <React.Fragment key={i}>
            <TransitionSeries.Sequence durationInFrames={dur}>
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
    <Html5Audio src={staticFile('mix.wav')} trimAfter={FULL_FRAMES} volume={(f) => (f < AUDIO_CUT * FPS ? 1 : Math.max(0, 1 - (f - AUDIO_CUT * FPS) / 8))} />
  </AbsoluteFill>
);
