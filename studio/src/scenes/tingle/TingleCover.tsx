import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CoverText, Hi} from '../../components/CoverText';
import {Cam} from '../../three/common';
import {TingleCoverArt} from './scenes';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** كفر حلقة 20: جوا العصب (نفس الهوك)، والعنوان بنفس قالب كل الكفرات. tl/cam قابلين للتجريب من inputProps */
export const TingleCover: React.FC<{tl?: number; cam?: Cam}> = ({tl, cam}) => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <TingleCoverArt tl={tl} cam={cam} />
    <CoverText title={<>ليش رجلك<br /><Hi>تنمّل</Hi>؟</>} />
  </AbsoluteFill>
);
