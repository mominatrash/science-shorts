import React, {useEffect, useRef, useState} from 'react';
import {AbsoluteFill, Html5Audio, IFrame, OffthreadVideo, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {FPS} from './lib/anim';

// النسخة القديمة (SVG) جوا iframe، منستدعي render(t) تبعها لكل فريم
const Legacy: React.FC = () => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [hold] = useState(() => delayRender('legacy iframe'));
  const onLoad = () => {
    const w = ref.current?.contentWindow as unknown as {ready: Promise<boolean>};
    w.ready.then(() => { setReady(true); continueRender(hold); });
  };
  useEffect(() => {
    if (!ready) return;
    (ref.current?.contentWindow as unknown as {render: (t: number) => void}).render(frame / FPS);
  }, [frame, ready]);
  return (
    <div style={{width: 1080, height: 1920, transform: 'scale(0.5)', transformOrigin: '0 0', position: 'absolute', left: 0, top: 0}}>
      <IFrame ref={ref} src={staticFile('legacy/index.html')} onLoad={onLoad} style={{width: 1080, height: 1920, border: 0}} />
    </div>
  );
};

const Label: React.FC<{x: number; text: string; color: string}> = ({x, text, color}) => (
  <div style={{position: 'absolute', left: x, top: 24, width: 540, display: 'flex', justifyContent: 'center'}}>
    <div dir="ltr" style={{padding: '6px 18px', borderRadius: 20, background: '#000a', border: `1px solid ${color}`, color, fontFamily: 'Cairo', fontSize: 26, fontWeight: 800}}>{text}</div>
  </div>
);

export const Compare: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18'}}>
    <Legacy />
    <div style={{position: 'absolute', left: 540, top: 0, width: 540, height: 960, overflow: 'hidden'}}>
      <OffthreadVideo src={staticFile('ep1_opener_3d.mp4')} muted style={{width: 540, height: 960}} />
    </div>
    <div style={{position: 'absolute', left: 539, top: 0, width: 2, height: 960, background: '#ffffff40'}} />
    <Label x={0} text="BEFORE · SVG" color="#ffffffaa" />
    <Label x={540} text="AFTER · Remotion 3D" color="#ff8a3d" />
    <Html5Audio src={staticFile('mix.wav')} trimAfter={Math.round(14.6 * FPS)} />
  </AbsoluteFill>
);
