import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {BRAND, FPS, P, clamp, lerp} from './lib/anim';
import {SeaWorld, SEA_FRAMES, BANDS, bandLevel, camAt} from './scenes/sea/world';
import caps from './captions/sea.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export {SEA_FRAMES};
export const SEA_FRAMES_30 = Math.round((SEA_FRAMES / FPS) * 30);

/** شارة: عمق (أو طول المسافة) + 5 أعمدة بتبين قديش باقي من كل لون */
const Meter: React.FC<{op: number; label: string; levels: number[]}> = ({op, label, levels}) => (
  <div style={{position: 'absolute', left: 540, top: 1395, opacity: op, transform: `translate(-50%,0) scale(${lerp(0.88, 1, op)})`,
    display: 'flex', alignItems: 'center', gap: 26, padding: '16px 30px', borderRadius: 40, background: '#0a0f18cc',
    border: `2px solid ${BRAND.cyan}`, boxShadow: `0 0 26px ${BRAND.cyan}44`}}>
    <div style={{display: 'flex', alignItems: 'flex-end', gap: 12, height: 96, direction: 'ltr'}}>
      {levels.map((v, k) => (
        <div key={k} style={{width: 26, height: 96, borderRadius: 8, background: '#ffffff14', display: 'flex', alignItems: 'flex-end', overflow: 'hidden'}}>
          <div style={{width: '100%', height: `${clamp(v) * 100}%`, background: BANDS[k].c, boxShadow: `0 0 14px ${BANDS[k].c}`, borderRadius: 8}} />
        </div>
      ))}
    </div>
    <span dir="rtl" style={{fontSize: 52, fontWeight: 800, color: '#fff', minWidth: 190, textAlign: 'center', whiteSpace: 'nowrap'}}>{label}</span>
  </div>
);

const Overlay: React.FC = () => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const cam = camAt(t);
  // الكاسة: 10 سم بس، الفرق ما بيبين
  const gOp = P(t, 25.4, 25.9, 'back.out(2)') * (1 - P(t, 28.4, 28.9));
  const gLv = [0.97, 0.985, 0.995, 0.997, 1];
  // البحر: العمق بيزيد والألوان بتخلص
  const sOp = P(t, 30.6, 31.1, 'back.out(2)') * (1 - P(t, 47.4, 48.0));
  const d = Math.max(0, Math.round(-cam.y));
  const sLv = BANDS.map((_, k) => bandLevel(k, -d, 40));
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {gOp > 0.01 && <Meter op={gOp} label="10 سم" levels={gLv} />}
      {sOp > 0.01 && <Meter op={sOp} label={`${d} م`} levels={sLv} />}
    </>
  );
};

export const SeaEpisode: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <SeaWorld />
    <Overlay />
    <Html5Audio src={staticFile('ep24/mix.wav')} />
  </AbsoluteFill>
);
