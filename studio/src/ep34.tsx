import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {BridgeEpisode, BRIDGE_FRAMES, BR_FPS} from './BridgeEpisode';

/** ep34 on its own: a small, fast bundle (render it with --public-dir=out/ep34_public, see scripts/ep34-public.mjs) */
const Clean: React.FC = () => <BridgeEpisode noCaps />;
registerRoot(() => (
  <>
    <Composition id="BridgeEpisode" component={BridgeEpisode} durationInFrames={BRIDGE_FRAMES} fps={BR_FPS} width={1080} height={1920} />
    <Composition id="BridgeClean" component={Clean} durationInFrames={BRIDGE_FRAMES} fps={BR_FPS} width={1080} height={1920} />
  </>
));
