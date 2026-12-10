import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CoverText, Hi} from './components/CoverText';
import {CrumpleEpisode} from './CrumpleEpisode';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/**
 * ep33 cover: the episode's own picture (no captions) right after the crash test: the modern car's front folded
 * against the «حاجز التصادم» wall, the dummy safe in the cabin; the title asks the question over the sky.
 * (user, Dec 11: the fist-crush cover "is not understood")
 */
export const COVER_FRAME = 930;
export const CrumpleCover: React.FC = () => (
  <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
    <AbsoluteFill style={{transform: 'translateY(150px)'}}>
      <CrumpleEpisode noCaps atFrame={COVER_FRAME} />
    </AbsoluteFill>
    <CoverText title={<>ليش السيارات الحديثة<br /><Hi>بتنطعج</Hi> بسهولة؟</>} titleSize={88} />
  </AbsoluteFill>
);
