import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BRAND} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {NoseCoverScene} from './scenes';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** الكفر: راس زجاجي من الجنب، والهوا داخل الأنف لعند سقفه الضاوي */
export const NoseCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <NoseCoverScene />
    <CoverText title={<>كيف <Hi c={BRAND.orange}>أنفك</Hi><br />يشم؟</>} />
  </AbsoluteFill>
);
