import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useCurrentFrame, useVideoConfig, useDelayRender, getInputProps } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, ToneMapping, N8AO, DepthOfField } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { loadTrainTex, TEX } from './tex';
import { TrainWorld } from './World';
import { WorkerCard, Ring } from './Worker';
import { Grade } from '../fx/Grade';

// camera rig: low lens on the platform, looking back along the carriage
function Cam({ t, p }: { t: number; p: any }) {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const k = t * 0.06; // slow push-in
  const pos = new THREE.Vector3((p.cx ?? 4.91) - k * 0.5, p.cy ?? 1.257, (p.cz ?? 3.1) - k * 0.3);
  const tgt = new THREE.Vector3(p.tx ?? 1.72, p.ty ?? 0.98, p.tz ?? 1.37);
  cam.position.copy(pos);
  cam.fov = p.fov ?? 48;
  cam.lookAt(tgt);
  cam.updateProjectionMatrix();
  return null;
}

function Scene({ t, p }: { t: number; p: any }) {
  const scene = useThree((s) => s.scene);
  useMemo(() => {
    const sky = document.createElement('canvas');
    sky.width = 4; sky.height = 256;
    const c = sky.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#0d1638'); g.addColorStop(0.55, '#1f2f66'); g.addColorStop(1, '#3d4f86');
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
    const tx = new THREE.CanvasTexture(sky); tx.colorSpace = THREE.SRGBColorSpace;
    scene.background = tx;
    scene.environment = null;
  }, [scene]);
  return (
    <>
      <Cam t={t} p={p} />
      {/* cool night fill from the sky, warm key from a platform lamp behind the camera on the right */}
      <hemisphereLight args={['#6a82c8', '#30304a', p.hemi ?? 0.7]} />
      <spotLight position={[p.kx ?? 5.6, p.ky ?? 3.3, p.kz ?? 2.4]} angle={0.75} penumbra={0.8} intensity={p.key ?? 140} decay={1.6} distance={40}
        color="#ffd8b0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        target-position={[1.2, 0.3, 2.2]} />
      <spotLight position={[6.0, 1.0, 4.2]} angle={0.5} penumbra={1} intensity={p.low ?? 70} decay={1.6} distance={30} color="#ffb870" target-position={[1.8, 0.3, 0.75]} />
      <directionalLight position={[-6, 8, 6]} intensity={p.moon ?? 0.6} color="#8fa6e8" />
      <pointLight position={[0.8, 2.9, 2.1]} intensity={2.5} distance={4} color="#ffb060" />
      <TrainWorld t={t} />
      <Ring t={t} />
      <WorkerCard t={t} />
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <N8AO aoRadius={0.5} intensity={1.6} distanceFalloff={0.8} halfRes color="#120c10" />
        <DepthOfField focusDistance={0} focalLength={0.02} bokehScale={2.2} target={[2.1, 0.8, 1.7]} focusRange={2.2} />
        <Bloom intensity={0.5} luminanceThreshold={0.9} luminanceSmoothing={0.3} mipmapBlur />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Grade />
        <Vignette darkness={0.38} offset={0.3} />
      </EffectComposer>
    </>
  );
}

export const TrainShot: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { delayRender, continueRender } = useDelayRender();
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender('train-tex'));
  useEffect(() => { loadTrainTex().then(() => { setReady(true); setTimeout(() => continueRender(h), 300); }); }, []);
  React.useLayoutEffect(() => {
    if (!ready) return;
    const hh = delayRender('gl-' + frame);
    let done = false;
    const fin = () => { if (!done) { done = true; continueRender(hh); } };
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(fin)));
    const to = setTimeout(fin, 4000);
    return () => { clearTimeout(to); fin(); };
  }, [frame, ready]);
  let p: any = {};
  try { p = getInputProps() as any; } catch {}
  if (!ready || !TEX.env) return null;
  return (
    <ThreeCanvas width={width} height={height} dpr={1} shadows={{ type: THREE.PCFSoftShadowMap }}
      gl={{ antialias: false, preserveDrawingBuffer: true }} camera={{ fov: 58, near: 0.05, far: 200 }}>
      <Scene t={frame / fps} p={p} />
    </ThreeCanvas>
  );
};
