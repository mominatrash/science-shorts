import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CoverText, Hi} from '../../components/CoverText';
import {BRAND} from '../../lib/anim';
import {OilWorld} from './world';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** الكفر: الطنجرة بلحظة كرة النار */
export const OilCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <OilWorld t={41.6} camOverride={{x: 2.4, y: 2.0, z: 6.6, tx: 0, ty: 1.15, tz: 0, fov: 44}} offsetY={260} />
    <CoverText title={<>ليش <Hi c={BRAND.cyan}>الموية</Hi><br />تفجّر <Hi>الزيت</Hi>؟</>} />
  </AbsoluteFill>
);
