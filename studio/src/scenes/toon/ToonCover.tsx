import React, {useLayoutEffect, useState} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender, staticFile} from 'remotion';
import {useThree} from '@react-three/fiber';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, Cam, CamRig, Post, StudioEnv} from '../../three/common';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {Person, PersonLook} from './characters';
import {personYawn} from './perf';
import {LivingRoom, ToonLights} from './world';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

const MAIN: PersonLook = {shirt: '#5f7d3c', hair: '#2a2420', style: 'short', glasses: true};
const CAM: Cam = {x: 0, y: 1.6, z: 6.0, tx: 0, ty: 1.5, tz: 2.2, fov: 34};
const OFF = 360;

/** بيستنى كم فريم لحتى تجهز حدود الأشكال (بتنبني بعد أول رسمة) قبل اللقطة */
const Settle: React.FC = () => {
  const {advance} = useThree();
  const [h] = useState(() => delayRender('settle outlines'));
  useLayoutEffect(() => {
    let n = 0;
    const tick = () => {
      advance(performance.now());
      if (++n < 4) requestAnimationFrame(tick); else continueRender(h);
    };
    requestAnimationFrame(tick);
  }, [advance, h]);
  return null;
};

/** نفس الإضاءة بالطبقتين */
const Lights: React.FC = () => (
  <>
    <StudioEnv />
    <ToonLights warm box={3.5} key1={2.4} target={[0, 0, 2.2]} />
    {/* ضو رئيسي على البطل + حافة سماوية من ورا */}
    <spotLight position={[1.2, 3.6, 4.6]} angle={0.35} penumbra={0.6} intensity={7} distance={8} color="#fff1dc" target-position={[0, 1.6, 2.2]} />
    <directionalLight position={[-1.5, 2.5, -1]} intensity={1.6} color="#5ad1ff" />
  </>
);

/**
 * الكفر بطبقتين: الصالون لحاله بأوت فوكس قوي وضباب غامق،
 * وفوقه أبو النظارات بطبقة شفافة بدون أي فلتر (حاد 100%، ما في سيلان حواف من الـDOF).
 */
export const ToonCover: React.FC = () => {
  const main = personYawn(1.7, 0, 1.7, 1, 1);
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <AbsoluteFill>
        <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
          <BrandBackground fog={[4.4, 8.5]} fogColor="#070b14" />
          <CamRig cam={CAM} offsetY={OFF} />
          <Lights />
          <LivingRoom t={0.4} lamp={0.6} />
          <Post focus={[0, 1.75, 2.35]} bokeh={24} focusRange={0.8} bloom={0.55} bloomThreshold={0.9} vignette={0.62} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill>
        <ThreeCanvas width={W} height={H} gl={{antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping}} dpr={2} shadows>
          <CamRig cam={CAM} offsetY={OFF} />
          <Lights />
          <group position={[0, 0, 2.2]}><Person p={main} look={MAIN} /></group>
          <Settle />
        </ThreeCanvas>
      </AbsoluteFill>
      <CoverText title={<>ليش التثاؤب<br /><Hi>مُعدي؟</Hi></>} />
    </AbsoluteFill>
  );
};
