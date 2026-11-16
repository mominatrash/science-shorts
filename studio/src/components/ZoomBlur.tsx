import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {TransitionPresentation, TransitionPresentationComponentProps} from '@remotion/transitions';

// نفس انتقال الحلقة الأصلية: الداخل يكبر من 0.86 مع blur، والطالع يكبر لـ1.22 ويضبّش
const Comp: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({children, presentationDirection, presentationProgress: p}) => {
  const entering = presentationDirection === 'entering';
  const scale = entering ? 0.86 + 0.14 * p : 1 + 0.22 * p;
  const blur = entering ? (1 - p) * 10 : p * 14;
  const opacity = entering ? Math.min(1, p * 1.6) : 1 - p;
  return (
    <AbsoluteFill style={{transform: `scale(${scale})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity}}>
      {children}
    </AbsoluteFill>
  );
};

export const zoomBlur = (): TransitionPresentation<Record<string, never>> => ({component: Comp, props: {}});
