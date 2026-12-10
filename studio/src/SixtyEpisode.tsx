import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {BRAND, FPS, P, clamp, lerp} from './lib/anim';
import {WithStart} from './lib/time';
import {toNew27, toRef27} from './scenes/sixty/warp';
import {NB, SIXTY_SCENES, TOUCH, FOLDS} from './scenes/sixty/scenes';
import caps from './captions/ep27_sixty.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const SIXTY_FRAMES = Math.round(toNew27(NB[NB.length - 1]) * FPS);
const TR = Math.round(FPS / 3);
const F = NB.map((b) => Math.round(toNew27(b) * FPS));

const pill = (op: number, color: string = BRAND.orange, top = 1390): React.CSSProperties => ({
  position: 'absolute', left: 540, top, opacity: op, transform: `translate(-50%,0) scale(${lerp(0.88, 1, op)})`,
  display: 'flex', alignItems: 'center', gap: 22, padding: '14px 34px', borderRadius: 40, background: '#0a0f18cc',
  border: `2px solid ${color}`, boxShadow: `0 0 26px ${color}44`, whiteSpace: 'nowrap', direction: 'ltr',
});
const num = (c: string): React.CSSProperties => ({color: c, fontWeight: 900});

/** قسمة: "60 ÷ 3 = 20" */
const DIVS: [number, number, number][] = [[13.15, 10, 2], [13.55, 10, 5], [16.0, 60, 2], [16.78, 60, 3], [17.64, 60, 4], [18.32, 60, 5], [19.0, 60, 6], [20.1, 60, 12]];
const Div: React.FC<{t: number}> = ({t}) => {
  let cur = -1;
  DIVS.forEach(([t0], i) => { if (t >= t0 + 0.2) cur = i; });
  if (cur < 0) return null;
  const [t0, n, k] = DIVS[cur];
  const end = cur === 1 ? 14.25 : cur === DIVS.length - 1 ? NB[3] - 0.1 : DIVS[cur + 1][0] + 0.2;
  const op = P(t, t0 + 0.2, t0 + 0.45, 'back.out(2)') * (cur === 1 || cur === DIVS.length - 1 ? 1 - P(t, end - 0.3, end) : 1);
  return (
    <div style={pill(op)}>
      <span style={{fontSize: 64, color: '#fff', fontWeight: 800}}>
        <span style={num(n === 60 ? BRAND.red : '#fff')}>{n}</span>
        <span style={{opacity: 0.7, margin: '0 14px'}}>÷</span>
        <span style={num(BRAND.orange)}>{k}</span>
        <span style={{opacity: 0.7, margin: '0 14px'}}>=</span>
        <span style={num(BRAND.cyan)}>{n / k}</span>
      </span>
    </div>
  );
};

/** عدّاد الإيدين: 1..12 وبعدين 12، 24، 36، 48، 60 */
const Counter: React.FC<{t: number}> = ({t}) => {
  const op = P(t, TOUCH[0] - 0.1, TOUCH[0] + 0.2, 'back.out(2)') * (1 - P(t, NB[4] - 0.4, NB[4] - 0.1));
  if (op < 0.01) return null;
  const counted = TOUCH.filter((x) => t >= x).length;
  const folded = FOLDS.filter((f) => t >= f + 0.25).length;
  const shown = folded === 0 ? counted : folded * 12;
  const last = folded > 0 ? FOLDS[folded - 1] + 0.25 : TOUCH[Math.max(0, counted - 1)];
  const pop = P(t, last, last + 0.25, 'power2.out');
  const s = 1 + 0.12 * Math.sin(Math.PI * pop) * (folded > 0 ? 1.6 : 0.6);
  const done = folded === 5;
  return (
    <div style={{...pill(op, done ? BRAND.red : BRAND.orange, 600), left: 300}}>
      <div style={{display: 'flex', gap: 10}}>
        {FOLDS.map((f, i) => (
          <div key={i} style={{width: 22, height: 22, borderRadius: 11, background: t >= f + 0.25 ? BRAND.orange : '#ffffff26',
            boxShadow: t >= f + 0.25 ? `0 0 12px ${BRAND.orange}` : undefined}} />
        ))}
      </div>
      <span style={{fontSize: 70, minWidth: 110, textAlign: 'center', display: 'inline-block', transform: `scale(${s})`, ...num(done ? BRAND.red : '#fff')}}>{shown}</span>
    </div>
  );
};

/** ÷60 عند كل قسمة، وأصل الكلمة اللاتيني */
const Sixtieth: React.FC<{t: number}> = ({t}) => {
  const a = P(t, 46.0, 46.4, 'back.out(2)') * (1 - P(t, 50.9, 51.3));
  const b = P(t, 53.0, 53.4, 'back.out(2)') * (1 - P(t, 56.2, 56.6));
  const lat = P(t, 57.6, 58.0, 'back.out(2)') * (1 - P(t, NB[6] - 0.4, NB[6] - 0.1));
  return (
    <>
      {a > 0.01 && <div style={pill(a)}><span dir="rtl" style={{fontSize: 58, color: '#fff', fontWeight: 800}}>الساعة <span style={{opacity: 0.7}}>÷</span> <span style={num(BRAND.orange)}>60</span></span></div>}
      {b > 0.01 && <div style={pill(b, BRAND.red)}><span dir="rtl" style={{fontSize: 58, color: '#fff', fontWeight: 800}}>الدقيقة <span style={{opacity: 0.7}}>÷</span> <span style={num(BRAND.red)}>60</span></span></div>}
      {lat > 0.01 && (
        <div style={{...pill(lat, BRAND.cyan), flexDirection: 'column', gap: 2, padding: '14px 40px'}}>
          <span style={{fontSize: 52, color: '#fff', fontWeight: 700, fontStyle: 'italic', fontFamily: 'Georgia, serif'}}>pars minuta <span style={{color: BRAND.cyan}}>secunda</span></span>
          <span dir="rtl" style={{fontSize: 36, color: '#ffffffb0', fontWeight: 700}}>الجزء الصغير <span style={{color: BRAND.cyan}}>الثاني</span></span>
        </div>
      )}
    </>
  );
};

/** 1793 → 1795 */
const Years: React.FC<{t: number}> = ({t}) => {
  const op = P(t, 71.4, 71.8, 'back.out(2)') * (1 - P(t, 73.4, 73.8));
  if (op < 0.01) return null;
  const y = Math.round(lerp(1793, 1795, P(t, 71.7, 72.4)));
  return (
    <div style={pill(op, BRAND.cyan)}>
      <span style={{fontSize: 62, color: '#fff', fontWeight: 800}}>1793 <span style={{opacity: 0.6}}>→</span> <span style={num(BRAND.cyan)}>{y}</span></span>
    </div>
  );
};

/** تاريخ تقريبي للسومريين */
const Era: React.FC<{t: number}> = ({t}) => {
  const op = P(t, 8.3, 8.6, 'back.out(2)') * (1 - P(t, NB[2] - 0.3, NB[2]));
  if (op < 0.01) return null;
  return (
    <div style={pill(op)}>
      <span dir="rtl" style={{fontSize: 56, color: '#fff', fontWeight: 800}}>حوالي <span style={num(BRAND.orange)}>2000</span> قبل الميلاد</span>
    </div>
  );
};

const Overlay: React.FC = () => {
  const tNew = useCurrentFrame() / FPS;
  const t = toRef27(tNew);
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={tNew} />
      <Era t={t} />
      <Div t={t} />
      <Counter t={t} />
      <Sixtieth t={t} />
      <Years t={t} />
    </>
  );
};

export const SixtyEpisode: React.FC<{audio?: string}> = ({audio = 'ep27_sixty/mix2.wav'}) => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <TransitionSeries>
      {SIXTY_SCENES.map((S, i) => {
        const last = i === SIXTY_SCENES.length - 1;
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

export const _clamp = clamp;
