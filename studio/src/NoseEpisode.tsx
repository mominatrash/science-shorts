import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {BRAND, FPS, P, clamp, lerp} from './lib/anim';
import {WithStart} from './lib/time';
import {NB, NOSE_SCENES, flow5, swell6} from './scenes/nose/scenes';
import caps from './captions/ep26_smell.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const NOSE_FRAMES = Math.round(NB[NB.length - 1] * FPS);
export const NOSE_FRAMES_30 = Math.round(NB[NB.length - 1] * 30);
const TR = Math.round(FPS / 3);
const F = NB.map((b) => Math.round(b * FPS));

const pill = (op: number): React.CSSProperties => ({
  position: 'absolute', left: 540, top: 1360, opacity: op, transform: `translate(-50%,0) scale(${lerp(0.88, 1, op)})`,
  display: 'flex', alignItems: 'center', gap: 24, padding: '16px 34px', borderRadius: 40, background: '#0a0f18cc',
  border: `2px solid ${BRAND.cyan}`, boxShadow: `0 0 26px ${BRAND.cyan}44`, whiteSpace: 'nowrap',
});

/** شارة "400 نوع": نقط ملونة كتير */
const Types: React.FC<{op: number; t: number}> = ({op, t}) => (
  <div style={pill(op)}>
    <div style={{display: 'grid', gridTemplateColumns: 'repeat(10, 14px)', gap: 5}}>
      {Array.from({length: 30}, (_, i) => (
        <div key={i} style={{width: 14, height: 14, borderRadius: 7, background: `hsl(${(i * 0.61803 * 360) % 360},85%,60%)`,
          opacity: clamp((t - 12.3) * 6 - i * 0.12)}} />
      ))}
    </div>
    <span dir="rtl" style={{fontSize: 56, fontWeight: 800, color: '#fff'}}><span style={{color: BRAND.orange}}>400</span> نوع</span>
  </div>
);

/** قوة الهوا بكل فتحة (يسار/يمين الشاشة = فتحة المشاهد) */
const Flow: React.FC<{op: number; t: number}> = ({op, t}) => {
  const f = flow5(t);
  const bar = (v: number, hi: boolean) => (
    <div style={{width: 34, height: 110, borderRadius: 10, background: '#ffffff14', display: 'flex', alignItems: 'flex-end', overflow: 'hidden'}}>
      <div style={{width: '100%', height: `${v * 100}%`, background: hi ? BRAND.cyan : '#8fb7cf', boxShadow: hi ? `0 0 16px ${BRAND.cyan}` : undefined, borderRadius: 10}} />
    </div>
  );
  return (
    <div style={pill(op)}>
      <div style={{display: 'flex', gap: 46, alignItems: 'flex-end', direction: 'ltr'}}>
        {bar(f.R, f.R > f.L)}
        <svg width="90" height="90" viewBox="0 0 90 90"><path d="M45 8 C40 30 26 46 22 62 C20 72 30 80 38 76 C42 74 44 70 45 68 C46 70 48 74 52 76 C60 80 70 72 68 62 C64 46 50 30 45 8Z" fill="none" stroke="#fff" strokeWidth="4" /></svg>
        {bar(f.L, f.L >= f.R)}
      </div>
    </div>
  );
};

/** ساعة صغيرة بتدور (كل كم ساعة) */
const Clock: React.FC<{op: number; t: number}> = ({op, t}) => {
  const a = (t - 40.8) * 260;
  return (
    <div style={pill(op)}>
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r="42" fill="none" stroke="#fff" strokeWidth="5" />
        {Array.from({length: 12}, (_, i) => <line key={i} x1="48" y1="10" x2="48" y2="16" stroke="#fff" strokeWidth="3" transform={`rotate(${i * 30} 48 48)`} />)}
        <line x1="48" y1="48" x2="48" y2="24" stroke={BRAND.orange} strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 48 48)`} />
        <line x1="48" y1="48" x2="48" y2="30" stroke="#fff" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a / 12} 48 48)`} />
      </svg>
      <div style={{display: 'flex', gap: 14, direction: 'ltr', alignItems: 'center'}}>
        {[0, 1].map((k) => {
          const s = swell6(t);
          const v = k === 0 ? s.R : s.L;
          return <div key={k} style={{width: 60, height: 60, borderRadius: 30, background: v > 0.5 ? BRAND.red : BRAND.cyan, opacity: 0.35 + 0.65 * Math.abs(v - 0.5) * 2, transform: `scale(${lerp(0.75, 1.1, v)})`}} />;
        })}
      </div>
    </div>
  );
};

/** 32 شخص → 21 لحقوا الخيط */
const People: React.FC<{op: number; t: number}> = ({op, t}) => {
  const ok = P(t, 53.1, 54.4);
  const n = Math.round(21 * ok);
  return (
    <div style={pill(op)}>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(8, 18px)', gap: 7}}>
        {Array.from({length: 32}, (_, i) => (
          <div key={i} style={{width: 18, height: 18, borderRadius: 9, background: i < n ? BRAND.cyan : '#ffffff55', boxShadow: i < n ? `0 0 10px ${BRAND.cyan}` : undefined,
            opacity: clamp((t - 48.0) * 8 - i * 0.18)}} />
        ))}
      </div>
      <span dir="rtl" style={{fontSize: 58, fontWeight: 800, color: '#fff', minWidth: 150, textAlign: 'center'}}>
        {ok > 0.02 ? <><span style={{color: BRAND.cyan}}>{n}</span> / 32</> : '32'}
      </span>
    </div>
  );
};

/** "10 م" تحت المسطرة */
const Meters: React.FC<{op: number}> = ({op}) => (
  <div style={{...pill(op), top: 1240, border: `2px solid ${BRAND.orange}`, boxShadow: `0 0 26px ${BRAND.orange}44`}}>
    <span dir="rtl" style={{fontSize: 58, fontWeight: 800, color: '#fff'}}><span style={{color: BRAND.orange}}>10</span> متر</span>
  </div>
);

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const flOp = P(t, 31.6, 32.0, 'back.out(2)') * (1 - P(t, 36.7, 37.1));
  const clOp = P(t, 40.9, 41.3, 'back.out(2)') * (1 - P(t, 43.0, 43.4));
  const peOp = P(t, 47.9, 48.3, 'back.out(2)') * (1 - P(t, 58.3, 58.8));
  const meOp = P(t, 51.8, 52.2, 'back.out(2)') * (1 - P(t, 53.0, 53.4));
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {flOp > 0.01 && <Flow op={flOp} t={t} />}
      {clOp > 0.01 && <Clock op={clOp} t={t} />}
      {peOp > 0.01 && <People op={peOp} t={t} />}
      {meOp > 0.01 && <Meters op={meOp} />}
    </>
  );
};

export const NoseEpisode: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <TransitionSeries>
      {NOSE_SCENES.map((S, i) => {
        const last = i === NOSE_SCENES.length - 1;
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
    <Html5Audio src={staticFile('ep26_smell/mix.wav')} />
  </AbsoluteFill>
);
