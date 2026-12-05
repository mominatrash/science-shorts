import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, getInputProps, Html5Audio, useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import {asset} from './lib/asset';
import {Audio} from '@remotion/media';
import {Captions, CapLine} from './components/Captions';
import {BRAND, FPS, P, lerp} from './lib/anim';
import {PaperWorld, T_END} from './scenes/paper/world';
import {foldAngles} from './scenes/paper/fold';
import caps from './captions/ep27_paper.words.json';

// الخط بيتحمّل مرة وحدة، والحلقة ما بترسم قبل ما يجهز (الكانفسات بتستعمله)
let fontP: Promise<unknown> | null = null;
const loadCairo = () => {
  if (!fontP) {
    const f = new FontFace('Cairo', `url(${asset('fonts/Cairo.ttf')})`, {weight: '200 1000'});
    fontP = f.load().then((ff) => { (document as unknown as {fonts: FontFaceSet}).fonts.add(ff); return document.fonts.load('800 60px Cairo', 'مرة 12'); });
  }
  return fontP;
};

export const PAPER_FRAMES = Math.round(T_END * FPS);

const Chip: React.FC<{x: number; y: number; op: number; color?: string; children: React.ReactNode}> = ({x, y, op, color = BRAND.orange, children}) => (
  <div style={{position: 'absolute', left: x, top: y, opacity: op, display: 'flex', alignItems: 'center', gap: 18, padding: '12px 30px', borderRadius: 44, whiteSpace: 'nowrap',
    background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 26px ${color}44`, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

const Overlay: React.FC = () => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  // عدّاد الطيّات
  const {K} = foldAngles(Math.min(t, 6));
  const foldOp = P(t, 1.0, 1.3, 'back.out(2)') * (1 - P(t, 6.2, 6.6));
  const failed = P(t, 4.0, 4.15);
  // مسافة الشريط
  const runOp = P(t, 30.3, 30.6, 'back.out(2)') * (1 - P(t, 33.0, 33.4));
  const km = 1.2 * P(t, 30.3, 32.5, 'power2.inOut');
  // سماكة الورقة (42 طيّة)
  const colOp = P(t, 42.5, 42.8, 'back.out(2)') * (1 - P(t, 47.6, 48.0));
  const thick = 440000 * P(t, 42.6, 46.3, 'expo.in');
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {foldOp > 0.01 && (
        <Chip x={540} y={1430} op={foldOp} color={failed > 0.5 ? BRAND.red : BRAND.orange}>
          <span dir="rtl" style={{fontSize: 44, fontWeight: 800, color: '#fff'}}>طيّة</span>
          <span style={{fontSize: 64, fontWeight: 900, color: failed > 0.5 ? BRAND.red : BRAND.orange, minWidth: 50, textAlign: 'center'}}>
            {failed > 0.5 ? '7' : Math.max(1, K)}
          </span>
          {failed > 0.5 && <span style={{fontSize: 52, fontWeight: 900, color: BRAND.red}}>✗</span>}
        </Chip>
      )}
      {runOp > 0.01 && (
        <Chip x={540} y={1430} op={runOp} color={BRAND.cyan}>
          <span style={{fontSize: 62, fontWeight: 900, color: BRAND.cyan, direction: 'ltr'}}>{km.toFixed(1)}</span>
          <span dir="rtl" style={{fontSize: 44, fontWeight: 800, color: '#fff'}}>كيلو</span>
        </Chip>
      )}
      {colOp > 0.01 && (
        <Chip x={540} y={1430} op={colOp} color={BRAND.orange}>
          <span style={{fontSize: 60, fontWeight: 900, color: BRAND.orange, direction: 'ltr', minWidth: 280, textAlign: 'center'}}>{fmt(thick)}</span>
          <span dir="rtl" style={{fontSize: 44, fontWeight: 800, color: '#fff'}}>كيلو</span>
        </Chip>
      )}
    </>
  );
};

export const PaperEpisode: React.FC<{audio?: boolean; web?: boolean}> = (props) => {
  const frame = useCurrentFrame();
  const {delayRender, continueRender} = useDelayRender();
  const [ready, setReady] = useState(false);
  const [h0] = useState(() => delayRender('cairo'));
  useEffect(() => {
    loadCairo().then(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!ready) return;
    // أول فريم: نستنى الكانفس والمؤثرات يجهزوا
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => continueRender(h0), 400)));
  }, [ready]);
  // كل فريم: نمسكه لحد ما الـGL يرسمه (delayRender ما بيوصل جوا ThreeCanvas)
  const first = useRef(true);
  useLayoutEffect(() => {
    if (!ready) return;
    const hh = delayRender('gl-frame-' + frame);
    let done = false;
    const finish = () => { if (!done) { done = true; try { (window as unknown as {__paperRedraw?: () => void}).__paperRedraw?.(); } catch { /* */ } continueRender(hh); } };
    const wait = first.current ? 250 : 0;
    first.current = false;
    const w = window as unknown as {__paperPost?: boolean; __nopost?: boolean};
    const t0 = performance.now();
    const poll = () => {
      const ok = (w as {__drawn?: number}).__drawn === frame && (w.__paperPost || (globalThis as unknown as {__nopost?: boolean}).__nopost);
      if (ok || performance.now() - t0 > 3500) requestAnimationFrame(() => setTimeout(finish, wait));
      else setTimeout(poll, 16);
    };
    poll();
    const to = setTimeout(finish, 4000);
    return () => { clearTimeout(to); finish(); };
  }, [frame, ready]);
  let ip: {audio?: boolean; web?: boolean} = {};
  try { ip = getInputProps() as {audio?: boolean; web?: boolean}; } catch { /* المتصفح */ }
  const all = {...ip, ...props};
  const audio = all.audio !== false;
  const web = !!all.web;
  (globalThis as unknown as {__nopost?: boolean}).__nopost = !!(ip as {nopost?: boolean}).nopost;
  if (!ready) return null;
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo', direction: 'ltr'}}>
      <PaperWorld />
      <Overlay />
      {audio && (web ? <Audio src={asset('ep27_paper/vo_aac.mp4')} /> : <Html5Audio src={asset('ep27_paper/vo.wav')} />)}
    </AbsoluteFill>
  );
};
