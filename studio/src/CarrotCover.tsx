import React from 'react';
import {AbsoluteFill, Freeze, OffthreadVideo, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CoverText, Hi} from './components/CoverText';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const CarrotCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <Freeze frame={71}>
      <OffthreadVideo
        src={staticFile('ep30_carrot/s3.mp4')}
        muted
        style={{width: '100%', height: '100%', transform: 'translateY(85px)'}}
      />
    </Freeze>
    <CoverText title={<>ليش قالوا <Hi>الجزر</Hi><br />يقوّي النظر؟</>} titleSize={106} />
  </AbsoluteFill>
);
