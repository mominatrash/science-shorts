import React from 'react';
import {AbsoluteFill, Freeze, Html5Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import caps from './captions/ep30_carrot.words.json';
import soundCues from './CarrotSoundCues.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

// ep30 "الجزر وعيون القط": Blender scene videos (public/ep30_carrot/s*.mp4, 60 fps) + voice + Mizwala captions.
// Scene starts come from the whisper word times (seconds). s5.mp4 covers scenes 5+6.
const SCENES: [string, number][] = [['s1', 0], ['s2', 8.28], ['s3', 19.62], ['s4', 23.8], ['s5', 31.3], ['s7', 50.44], ['s8', 64.44]];
export const CARROT_FRAMES = Math.round(72.2 * 60);

export const CarrotEpisode: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      {SCENES.map(([s, start], i) => {
        const from = Math.round(start * fps);
        const next = i + 1 < SCENES.length ? Math.round(SCENES[i + 1][1] * fps) : CARROT_FRAMES;
        return (
          <Sequence key={s} from={from} durationInFrames={next - from}>
            {/* The rounded cue boundaries give the 250-frame s3 a 251-frame slot. */}
            <Freeze frame={249} active={s === 's3' && f === from + 250}>
              <OffthreadVideo src={staticFile(`ep30_carrot/${s}.mp4`)} muted style={{width: '100%', height: '100%'}} />
            </Freeze>
          </Sequence>
        );
      })}
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      <Html5Audio src={staticFile('ep30_carrot/vo_phrase_v2.wav')} />
      {soundCues.map(({file, extension = 'mp3', at, offset, duration, volume, fadeIn, fadeOut}) => {
        const length = Math.round(duration * fps);
        return (
          <Sequence key={`${file}-${at}`} from={Math.round(at * fps)} durationInFrames={length} layout="none">
            <Html5Audio
              src={staticFile(`ep30_carrot/sfx/${file}.${extension}`)}
              trimBefore={Math.round(offset * fps)}
              volume={(frame) => volume * Math.max(0, Math.min(1, frame / (fadeIn * fps), (length - frame) / (fadeOut * fps)))}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
