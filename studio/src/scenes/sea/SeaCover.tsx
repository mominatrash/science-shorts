import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BRAND} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {SeaWorld} from './world';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** الكفر: ضو الشمس متفكك لألوان فوق سطح البحر، لحظة قبل ما يغطس */
export const SeaCover: React.FC<{f?: number}> = ({f = 790}) => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <SeaWorld at={f / 60} />
    <CoverText title={<>ليش البحر<br /><Hi c={BRAND.cyan}>أزرق</Hi>؟</>} />
  </AbsoluteFill>
);
