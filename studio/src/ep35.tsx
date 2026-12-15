import React from 'react';
import {Composition, registerRoot, useCurrentFrame} from 'remotion';
import {TillyEpisode, TILLY_FRAMES, TL_FPS} from './TillyEpisode';

/** ep35 on its own: a small, fast bundle (public: out/ep35_public, see scripts/ep35-public.mjs) */
const Pick: React.FC<{frames: number[]; caps?: boolean; kid?: boolean}> = ({frames, caps = false, kid = false}) => {
  const i = useCurrentFrame(), n = frames[Math.min(i, frames.length - 1)];
  return <TillyEpisode noCaps={!caps} atFrame={n} kid={kid} />;
};
registerRoot(() => (
  <>
    <Composition id="TillyEpisode" component={TillyEpisode} durationInFrames={TILLY_FRAMES} fps={TL_FPS} width={1080} height={1920} />
    <Composition id="TillyPick" component={Pick} durationInFrames={TILLY_FRAMES} fps={TL_FPS} width={1080} height={1920} defaultProps={{frames: [0]}}
      calculateMetadata={({props}) => ({durationInFrames: Math.max(1, (props.frames as number[]).length)})} />
  </>
));
