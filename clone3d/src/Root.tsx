import React from 'react';
import { Composition } from 'remotion';
import { Clone } from './Clone';
import { TrainShot } from './train/TrainShot';

export const Root: React.FC = () => (
  <>
    <Composition id="Clone" component={Clone} durationInFrames={300} fps={30} width={720} height={1280} />
    <Composition id="CloneHD" component={Clone} durationInFrames={600} fps={60} width={1080} height={1920} />
    <Composition id="TrainShot" component={TrainShot} durationInFrames={150} fps={30} width={1080} height={1920} />
  </>
);
