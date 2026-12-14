import React from 'react';
import {Composition, getInputProps, registerRoot, useCurrentFrame} from 'remotion';
import {BridgeEpisode, BRIDGE_FRAMES, BR_FPS} from './BridgeEpisode';

/** ep34 on its own: a small, fast bundle (render it with --public-dir=out/ep34_public, see scripts/ep34-public.mjs) */
const Clean: React.FC = () => <BridgeEpisode noCaps />;
/** chosen frames only, for stills: --props='{"picks":[120,840,...]}' renders frame i as picks[i], without captions */
const PICKS: number[] = ((getInputProps() as {picks?: number[]}).picks) ?? [0];
const Picks: React.FC = () => { const i = useCurrentFrame(); return <BridgeEpisode noCaps atFrame={PICKS[Math.min(i, PICKS.length - 1)]} />; };
registerRoot(() => (
  <>
    <Composition id="BridgeEpisode" component={BridgeEpisode} durationInFrames={BRIDGE_FRAMES} fps={BR_FPS} width={1080} height={1920} />
    <Composition id="BridgePicks" component={Picks} durationInFrames={PICKS.length} fps={BR_FPS} width={1080} height={1920} />
    <Composition id="BridgeClean" component={Clean} durationInFrames={BRIDGE_FRAMES} fps={BR_FPS} width={1080} height={1920} />
  </>
));
