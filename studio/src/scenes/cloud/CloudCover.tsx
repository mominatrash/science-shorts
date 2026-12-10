import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CoverText, Hi} from '../../components/CoverText';
import {Cam} from '../../three/common';
import {CloudWorld} from './world';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

// كاميرا خاصة بالكفر: من الشارع متل أول لقطة، والغيمة لورا ولتحت شوي عشان تبين كاملة تحت العنوان
const COVER_CAM: Cam = {x: 0.05, y: -3.6, z: 10.4, tx: 0, ty: -2.4, tz: 0, fov: 74};

/** الكفر: الغيمة لحالها فوق الحارة، قبل ما تطلع الفيلة */
export const CloudCover: React.FC<{f?: number; cam?: Partial<Cam>; cloudDy?: number; cloudDz?: number}> = ({f = 0, cam, cloudDy = -6, cloudDz = -6.5}) => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <CloudWorld t={f / 60} camOverride={{...COVER_CAM, ...cam}} cloudDy={cloudDy} cloudDz={cloudDz} />
    <CoverText title={<>كيف الغيمة<br />واقفة <Hi>بالهوا</Hi>؟</>} />
  </AbsoluteFill>
);
