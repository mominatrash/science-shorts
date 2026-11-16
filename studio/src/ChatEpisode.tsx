import React from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';
import {BRAND, FPS, P, lerp} from './lib/anim';
import {ChatWorld, CHAT_FRAMES} from './scenes/chatgpt/world';
import caps from './captions/ep14_chatgpt.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export {CHAT_FRAMES};

const Chip: React.FC<{y: number; op: number; color?: string; children: React.ReactNode}> = ({y, op, color = BRAND.orange, children}) => (
  <div style={{position: 'absolute', left: 540, top: y, opacity: op, display: 'flex', alignItems: 'center', gap: 16, padding: '12px 30px', borderRadius: 44, whiteSpace: 'nowrap',
    background: '#0a0f18cc', border: `2px solid ${color}`, boxShadow: `0 0 26px ${color}44`, transform: `translate(-50%,0) scale(${lerp(0.85, 1, op)})`}}>
    {children}
  </div>
);

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const gpt = P(t, 44.7, 45.1, 'back.out(2)') * (1 - P(t, 49.2, 49.7));
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={caps as CapLine[]} t={t} />
      {gpt > 0.01 && (
        <Chip y={1430} op={gpt}>
          <span style={{fontSize: 48, fontWeight: 900, color: '#fff', letterSpacing: 1}}>GPT-3</span>
          <span style={{width: 2, height: 40, background: '#ffffff44'}} />
          <span style={{fontSize: 46, fontWeight: 800, color: BRAND.orange}}>2020</span>
        </Chip>
      )}
    </>
  );
};

export const ChatEpisode: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <ChatWorld />
    <Overlay />
    <Html5Audio src={staticFile('ep14_chatgpt/mix.wav')} />
  </AbsoluteFill>
);
