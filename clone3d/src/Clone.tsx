import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig, useDelayRender, getInputProps } from 'remotion';
import { Audio } from '@remotion/media';
import { ThreeCanvas } from '@remotion/three';
import { Scene } from './Scene';
import { useToyCarPreload } from './world/ToyCar';
import { pbrPending } from './world/pbr';
import { Captions, Hud, Haze } from './Overlay';

// asset(): works both in the Remotion CLI (staticFile) and on the hosted iPhone render page (__assetBase)
export const asset = (p: string) => {
  const base = typeof window !== 'undefined' ? (window as any).__assetBase : undefined;
  return base ? base + p : staticFile(p);
};
const fontsReady = (() => {
  if (typeof document === 'undefined') return Promise.resolve();
  const list = [
    new FontFace('Mont', `url(${asset('mont800.woff2')})`, { weight: '800' }),
    new FontFace('Mont', `url(${asset('mont900.woff2')})`, { weight: '900' }),
    new FontFace('JBM', `url(${asset('jbm500.woff2')})`, { weight: '500' }),
    new FontFace('JBM', `url(${asset('jbm700.woff2')})`, { weight: '700' }),
  ];
  return Promise.all(list.map((f) => f.load().then((ff) => (document as any).fonts.add(ff))));
})();

export const Clone: React.FC<{ car?: boolean; cast?: boolean; audio?: boolean }> = (props) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { delayRender, continueRender } = useDelayRender();
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { fontsReady.then(() => setReady(true)); }, []);
  useEffect(() => {
    if (!ready) return;
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => continueRender(h), 50)));
  }, [ready]);
  // hold every frame until the GL canvas has drawn it (delayRender does not reach inside <ThreeCanvas/>)
  const frameHold = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    if (!ready) return;
    const hh = delayRender('gl-frame-' + frame);
    frameHold.current = hh;
    let done = false;
    const finish = () => { if (!done) { done = true; continueRender(hh); } };
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(finish)));
    const to = setTimeout(finish, 4000);
    return () => { clearTimeout(to); finish(); };
  }, [frame, ready]);
  let audio = true;
  let cast = false; let car = false;
  let ip: any = {}; try { ip = getInputProps() as any; } catch {}
  ip = { ...ip, ...props };
  audio = ip.audio !== false; cast = !!ip.cast; car = ip.car !== false; // the toy car replaces the tank by default
  const carReady = useToyCarPreload(car);
  const [pbrReady, setPbrReady] = useState(false);
  useState(() => {
    const hp = delayRender('pbr');
    pbrPending().then(() => { setPbrReady(true); setTimeout(() => continueRender(hp), 300); });
    return 0;
  });
  const t = frame / fps;
  const s = width / 720;
  if (!ready || !carReady || !pbrReady) return null;
  return (
    <AbsoluteFill style={{ background: '#000', direction: 'ltr' }}>
      <ThreeCanvas width={width} height={height} dpr={1} shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
        camera={{ fov: 35, position: [0, 1.5, 6], near: 0.1, far: 900 }}>
        <Scene frame={frame} fps={fps} cast={cast} car={car} />
      </ThreeCanvas>
      <Haze t={t} />
      <Hud t={t} s={s} />
      <Captions t={t} s={s} />
      {audio && <Audio src={asset('ref10_aac.mp4')} />}
    </AbsoluteFill>
  );
};
