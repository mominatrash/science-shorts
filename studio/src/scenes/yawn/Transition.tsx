import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {TransitionPresentation,TransitionPresentationComponentProps} from '@remotion/transitions';
const Clear:React.FC<TransitionPresentationComponentProps<Record<string,never>>>=({children,presentationDirection,presentationProgress:p})=>{
 const entering=presentationDirection==='entering';
 return <AbsoluteFill style={{transform:`scale(${entering?.86+.14*p:1+.22*p})`,opacity:entering?Math.min(1,p*1.6):1-p}}>{children}</AbsoluteFill>;
};
// Preserve the established zoom/crossfade, while keeping subject edges sharp.
export const clearZoom=():TransitionPresentation<Record<string,never>>=>({component:Clear,props:{}});
