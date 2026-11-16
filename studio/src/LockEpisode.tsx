import React from 'react';
import {AbsoluteFill, Html5Audio, getInputProps, staticFile, useCurrentFrame} from 'remotion';
import {project} from './three/common';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {BRAND, FPS, P, lerp} from './lib/anim';
import {LockWorld, LOCK_FRAMES, camAt, lockPoseOf} from './scenes/lock/world';
import caps from './captions/ep17_lock.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export {LOCK_FRAMES};

const Chip: React.FC<{y?: number; op: number; color?: string; children: React.ReactNode}> = ({y = 1420, op, color = BRAND.orange, children}) => (
  <div style={{position: 'absolute', left: 540, top: y, opacity: op, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, padding: '14px 36px', borderRadius: 48, whiteSpace: 'nowrap',
    background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 28px ${color}44`, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  // "حوالي 6000 شكل"
  const op = P(t, 42.55, 42.9, 'back.out(2)') * (1 - P(t, 44.5, 44.9));
  const n = Math.round(6000 * P(t, 42.7, 43.75, 'power2.out') / 10) * 10;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {(getInputProps() as {debug?: boolean}).debug && (() => {
        const c = camAt(t);
        const lp = lockPoseOf(t).pos;
        const pr = project(c, [lp.x, lp.y, lp.z], 200);
        const gap = project(c, [75, 0, 0], 200);
        return <div style={{position: 'absolute', left: 20, top: 1500, color: '#0f0', fontSize: 30, fontFamily: 'monospace', whiteSpace: 'pre'}}>
          {`cam ${c.x.toFixed(0)},${c.y.toFixed(0)},${c.z.toFixed(0)}
tgt ${c.tx.toFixed(0)},${c.ty.toFixed(0)},${c.tz.toFixed(0)}
lock ${lp.x.toFixed(0)},${lp.y.toFixed(0)},${lp.z.toFixed(0)} -> ${pr.x.toFixed(0)},${pr.y.toFixed(0)}
gap -> ${gap.x.toFixed(0)},${gap.y.toFixed(0)}`}
        </div>;
      })()}
      {op > 0.01 && (
        <Chip op={op} y={1400}>
          <span dir="rtl" style={{fontSize: 66, fontWeight: 900, color: '#fff'}}>
            <span style={{color: BRAND.orange, fontVariantNumeric: 'tabular-nums'}}>~{n.toLocaleString('en-US')}</span> شكل مفتاح
          </span>
        </Chip>
      )}
    </>
  );
};

export const LockEpisode: React.FC<{audio?: string}> = ({audio = 'ep17_lock/mix.wav'}) => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <LockWorld />
    <Overlay />
    <Html5Audio src={staticFile(audio)} />
  </AbsoluteFill>
);
