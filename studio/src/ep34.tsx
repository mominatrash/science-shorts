import React from 'react';
import {WORLD} from './scenes/bridge/horizon34';
import {FACE_OPT} from './kit34/character/paint';
import {Composition, registerRoot, useCurrentFrame} from 'remotion';
import {BridgeEpisode, BRIDGE_FRAMES, BR_FPS, DBG} from './BridgeEpisode';
import {PROPS, KIT_PROPS} from './scenes/bridge/world';

/** ep34 on its own: a small, fast bundle (render it with --public-dir=out/ep34_public, see scripts/ep34-public.mjs) */
const Clean: React.FC = () => <BridgeEpisode noCaps />;
/** chosen frames only, for stills: --props='{"frames":[120,840]}' renders frame i of the list as its i-th frame */
const Pick: React.FC<{frames: number[]; caps?: boolean}> = ({frames, caps = false}) => {
  const i = useCurrentFrame(), n = frames[Math.min(i, frames.length - 1)];
  DBG.v = Math.floor(n / 10000); // a test variant (see DBG); 0 for ordinary frame numbers
  PROPS.kit = KIT_PROPS && DBG.v !== 7; // 7: the props as they were before the kit's (swing ropes, bus)
  FACE_OPT.pitch = DBG.v !== 8;
  WORLD.kit = DBG.v !== 9; // 9: the world as it was before the kit pass (far layers, grass, soil, stone)
  return <BridgeEpisode noCaps={!caps} atFrame={n % 10000} />;
};
registerRoot(() => (
  <>
    <Composition id="BridgeEpisode" component={BridgeEpisode} durationInFrames={BRIDGE_FRAMES} fps={BR_FPS} width={1080} height={1920} />
    <Composition id="BridgeClean" component={Clean} durationInFrames={BRIDGE_FRAMES} fps={BR_FPS} width={1080} height={1920} />
    <Composition id="BridgePick" component={Pick} durationInFrames={BRIDGE_FRAMES} fps={BR_FPS} width={1080} height={1920} defaultProps={{frames: [0]}}
      calculateMetadata={({props}) => ({durationInFrames: Math.max(1, (props.frames as number[]).length)})} />
  </>
));
