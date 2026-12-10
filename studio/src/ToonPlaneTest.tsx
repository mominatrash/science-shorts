import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Captions, CapLine} from './components/Captions';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

// Test: stylized 3D shot rendered in Blender (blender_toon/toon_cockpit.py, 30 fps) + Mizwala caption on top.
export const TOON_TEST_FRAMES = 480; // 8 s at 60 fps
const BF = 240; // Blender frames (30 fps)

const w = (t: string, at: number, c: '' | 'o' | 'c' | 'r' = '') => ({segs: [{t, c}], at});
const CAPS: CapLine[] = [
  {s: 0.15, e: 2.6, words: [w('طيّار', 0.2), w('بنص', 0.55), w('الليل', 0.85, 'c'), w('فوق', 1.3), w('الغيوم', 1.6)]},
  {s: 2.7, e: 5.3, words: [w('مطر', 2.8), w('وظلام', 3.15, 'o'), w('ولا', 3.7), w('ضو', 4.0), w('واحد', 4.3), w('تحته', 4.65)]},
  {s: 5.45, e: 7.9, words: [w('بس', 5.5), w('هو', 5.75), w('شايف', 6.05), w('كل', 6.5, 'o'), w('شي', 6.75, 'o')]},
];

export const ToonPlaneTest: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const bf = Math.min(BF, Math.floor((f * 30) / fps) + 1);
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <Img src={staticFile(`toon_test/frames/k_${String(bf).padStart(4, '0')}.jpg`)} style={{width: '100%', height: '100%'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#0a0f18d9 0%,#0a0f1899 18%,#0a0f1800 40%)'}} />
      <Captions lines={CAPS} t={t} />
    </AbsoluteFill>
  );
};
