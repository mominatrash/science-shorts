import React from 'react';
import {Composition, registerRoot, useCurrentFrame} from 'remotion';
import {MOL_FPS, MOL_FRAMES, MolassesScene} from './MolassesScene';

/** the molasses scene on its own: a small, fast bundle (public: out/mol_public, see scripts/molasses-public.mjs) */
const Pick: React.FC<{frames: number[]; caps?: boolean; ss?: number}> = ({frames, caps = false, ss = 1}) => <MolassesScene atFrame={frames[Math.min(useCurrentFrame(), frames.length - 1)]} noCaps={!caps} ss={ss} sound={false} />;
registerRoot(() => (
  <>
    <Composition id="Molasses" component={MolassesScene} durationInFrames={MOL_FRAMES} fps={MOL_FPS} width={1080} height={1920} defaultProps={{ss: 1, sound: true}} />
    <Composition id="MolassesPick" component={Pick} durationInFrames={MOL_FRAMES} fps={MOL_FPS} width={1080} height={1920} defaultProps={{frames: [0]}} calculateMetadata={({props}) => ({durationInFrames: Math.max(1, (props.frames as number[]).length)})} />
  </>
));
