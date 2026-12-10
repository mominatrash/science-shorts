import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, getInputProps, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BRAND, H, W} from '../../lib/anim';
import {BrandBackground, CamRig, EnableClipping, StudioEnv} from '../../three/common';
import {LockPost} from '../lock/post';
import {CoverText, Hi} from '../../components/CoverText';
import {Molar} from './parts';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** الكفر: ضرس مقصوص بالنص، اللب ملتهب والأعصاب ضاوية، بالنص السفلي تحت العنوان */
export const ToothCover: React.FC = () => {
  const dpr = (getInputProps() as {dpr?: number}).dpr ?? 1;
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, stencil: true}} dpr={dpr} shadows>
        <EnableClipping />
        <BrandBackground />
        <CamRig cam={{x: 8.4, y: 1.4, z: 2.4, tx: 0, ty: 0.1, tz: 0, fov: 30}} offsetY={430} />
        <StudioEnv />
        <ambientLight intensity={0.45} color="#9db4d6" />
        <directionalLight position={[5, 8, 6]} intensity={2.4} color="#fff1dc" castShadow />
        <directionalLight position={[-7, 2, -5]} intensity={1.3} color="#5ad1ff" />
        <pointLight position={[2.5, 1.5, 3]} intensity={6} distance={9} color="#ff8a3d" />
        <group rotation={[0, -0.12, 0]}>
          <Molar t={1.3} cut={0} pulp={1} pulpHeat={0.85} swell={0.8} decay={0} pulse={0.6} nerveGlow={1.4} />
        </group>
        <LockPost focus={[0, 0.4, 0]} focusRange={3} bokeh={1.2} bloom={1.1} stencil />
      </ThreeCanvas>
      <CoverText title={<>كيف يسحبون<br /><Hi c={BRAND.orange}>العصب</Hi>؟</>} />
    </AbsoluteFill>
  );
};
