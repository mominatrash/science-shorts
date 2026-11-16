import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {H, W} from '../../lib/anim';
import {Anchor, CableSection, Chain, Earth, GardenHose, GlassFiber, FiberPulse, Hair, Island, LightShafts, MarineSnow, Phone, Satellite, SeaBackground, SeaTop, Seabed, Shark, StraightCable, Stars, Volcano} from './parts';
import * as THREE from 'three';

/** فحص القطع: كل فريم قطعة */
export const InternetTest: React.FC = () => {
  const f = useCurrentFrame();
  const t = f * 0.1;
  const L = (
    <>
      <StudioEnv />
      <ambientLight intensity={0.35} color="#9db4d6" />
      <directionalLight position={[-4, 8, 5]} intensity={2.6} color="#ffd9b0" castShadow />
      <directionalLight position={[5, 2, -4]} intensity={1.2} color="#5ad1ff" />
    </>
  );
  let body: React.ReactNode = null;
  if (f === 0) body = (<><BrandBackground /><CamRig cam={{x: 0.5, y: 0.2, z: 2.6, tx: 0, ty: 0, tz: 0, fov: 34}} offsetY={0} />{L}<Phone mode="video" prog={0.4} /><Post focus={[0, 0, 0]} bokeh={1} /></>);
  if (f === 1) body = (<><BrandBackground /><CamRig cam={{x: 4, y: 2, z: 8, tx: 0, ty: 0, tz: 0, fov: 34}} offsetY={0} />{L}<Satellite /><Post focus={[0, 0, 0]} bokeh={1} /></>);
  if (f === 2) body = (<><SeaBackground /><CamRig cam={{x: 0.6, y: 0.35, z: 1.4, tx: 0, ty: 0.02, tz: 0, fov: 34}} offsetY={0} />{L}<Seabed /><StraightCable x0={-20} x1={20} r={0.01} y={0.03} /><group position={[0, 0.03, 0.12]}><GardenHose /></group><LightShafts t={t} /><MarineSnow t={t} center={[0, 0.5, 0]} box={[3, 1.5, 3]} /><Post focus={[0, 0.02, 0]} bokeh={2} /></>);
  if (f === 3) body = (<><BrandBackground /><CamRig cam={{x: 5.5, y: 2.2, z: 5.5, tx: 0.8, ty: 0, tz: 0, fov: 34}} offsetY={0} />{L}<CableSection fiberGlow={0.8} /><Post focus={[1, 0, 0]} bokeh={1} /></>);
  if (f === 4) body = (<><BrandBackground /><CamRig cam={{x: 0, y: 1.5, z: 7, tx: 0, ty: 0, tz: 0, fov: 34}} offsetY={0} />{L}<group position={[0, 0.7, 0]}><GlassFiber /><FiberPulse u={0.5} /></group><group position={[0, -0.8, 0]}><Hair r={0.4} /></group><Post focus={[0, 0, 0]} bokeh={1} /></>);
  if (f === 5) body = (<><BrandBackground /><CamRig cam={{x: 0, y: 0.6, z: 5.2, tx: 0, ty: 0, tz: 0, fov: 34}} offsetY={0} />{L}<Stars /><group rotation={[0.3, 2.2, 0]}><Earth routes={1} /></group><Post focus={[0, 0, 1]} bokeh={0.5} /></>);
  if (f === 6) body = (<><SeaBackground /><CamRig cam={{x: 1.2, y: 1.6, z: 5.5, tx: 0, ty: 0.8, tz: 0, fov: 34}} offsetY={0} />{L}<Seabed /><group position={[0, 0.8, 0]} rotation={[0, -0.25, 0]}><Shark t={t} /></group><Post focus={[0, 0.8, 0]} bokeh={1.5} /></>);
  if (f === 7) body = (<><SeaBackground /><CamRig cam={{x: 2, y: 1.4, z: 4, tx: 0, ty: 0.8, tz: 0, fov: 34}} offsetY={0} />{L}<Seabed /><group position={[0, 0.05, 0]} rotation={[0, 0.4, 0.3]}><Anchor /></group><Chain a={new THREE.Vector3(0.05, 1.8, 0)} b={new THREE.Vector3(-0.5, 6, -1)} /><Post focus={[0, 0.8, 0]} bokeh={1.5} /></>);
  if (f === 8) body = (<><SeaBackground fog={[6, 60]} /><CamRig cam={{x: 4, y: 3, z: 18, tx: 0, ty: 2.5, tz: 0, fov: 38}} offsetY={0} />{L}<Seabed /><Volcano glowK={0.7} /><Post focus={[0, 3, 0]} bokeh={1} /></>);
  if (f === 9) body = (<><BrandBackground fog={[30, 120]} /><CamRig cam={{x: 9, y: 6, z: 12, tx: 0, ty: 0, tz: 0, fov: 38}} offsetY={0} />{L}<SeaTop t={t} /><Island /><Post focus={[0, 0, 0]} bokeh={1} /></>);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>{body}</ThreeCanvas>
    </AbsoluteFill>
  );
};
