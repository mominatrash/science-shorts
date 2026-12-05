import { getInputProps } from 'remotion';
import React, { useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { EffectComposer, DepthOfField, Bloom, Vignette, ToneMapping, N8AO, HueSaturation, BrightnessContrast } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { U } from './shader';
import { T, seg, clamp, lerp, heroZ, heroX, easeInOut, easeIn3 } from './timeline';
import { camAt } from './camera';
import { World, SKY } from './world/World';
import { Card, drawWorker, WORKER_PALS, drawHero, drawSoldier, drawProf, drawExplorer, REST2, armPts, smearCanvas } from './char/Char2D';
import { heroPose, heroFace, heroWind, heroFlip, heroBack } from './char/heroAnim';
import { CodeWindows } from './fx/CodeWindows';
import { SnapRing, FloorRing, Tiles, Blob, Dust } from './fx/Fx';
import { CameraMotionBlur } from './fx/MotionBlur';
import { Grade } from './fx/Grade';
import { skyEnv } from './world/pbr';

// background cast (replaces the reference's soldiers): the Professor by the flag, the Explorer up in the tank hatch
const SOLDIERS: { p: [number, number, number]; tc: number }[] = [
  { p: [-3.9, 0, -10.6], tc: 0.0 },
];

const MECH_P: [number, number, number] = [0.98, 0, -8.75];
const smoothstepJS = (x: number) => x * x * (3 - 2 * x);
function phase(t: number) {
  const sun = t < T.light ? 1 - seg(t, T.sunOffA, T.sunOffB) : easeInOut(seg(t, T.light, T.light + 0.14));
  const voidK = seg(t, 2.85, 3.4) * (1 - seg(t, T.buildA, T.buildA + 0.35));
  return { sun, voidK };
}

export const Scene: React.FC<{ frame: number; fps: number; cast?: boolean; car?: boolean }> = ({ frame, fps, cast, car }) => {
  const t = frame / fps;
  const { camera, scene, gl } = useThree();
  if (typeof window !== 'undefined') (window as any).__glInfo = gl.info;
  const hz = heroZ(t);
  const hxw = heroX(t);

  // ---- uniforms ----
  U.uTime.value = t;
  U.uCenter.value.set(0, hz);
  U.uHero.value.set(hxw, 0, hz);
  U.uDrainR.value = t < T.drainA ? -10 : 4.5 * seg(t, T.drainA, T.drainA + 0.12) + 40 * Math.pow(seg(t, 1.98, 2.2), 1.4) + 220 * Math.pow(seg(t, 2.15, T.drainB), 2);
  U.uHeroY.value = t < T.heroDrainA ? 100 : t < T.charsA ? lerp(2.0, -0.3, seg(t, T.heroDrainA, T.heroDrainB)) : t < T.charsA + 0.3 ? lerp(-0.3, 2.1, seg(t, T.charsA + 0.05, T.charsA + 0.27)) : 100;
  U.uSoldClay.value = 1 - seg(t, T.charsA, T.charsA + 0.3);
  if (t < T.holeA) { U.uHoleR.value = -10; U.uBuildR.value = 1e5; }
  else if (t < T.buildA) {
    const k = seg(t, T.holeA, T.holeB);
    // near ground breaks first; the far horizon band (forest/village ~60-100 m) lingers until ~3.75 s
    U.uHoleR.value = t > T.holeB ? 1e4 : 9 * Math.min(1, k * 3.2) + 52 * smoothstepJS(seg(t, 3.05, 3.35)) + 300 * Math.pow(seg(t, 3.55, T.holeB), 2);
    U.uBuildR.value = 1e5;
  } else {
    const k = seg(t, T.buildA, T.buildB);
    U.uHoleR.value = -10;
    U.uBuildR.value = t > T.buildB ? 1e5 : 15 * Math.pow(seg(t, T.buildA, 6.62), 0.8) + 320 * Math.pow(seg(t, 6.6, T.buildB), 2.4);
  }
  U.uPaintR.value = t < T.paintA ? -10 : 10.5 * Math.min(1, seg(t, T.paintA, T.paintA + 0.18) ** 0.85) + 30 * seg(t, 7.25, 7.42) + 230 * Math.pow(seg(t, 7.3, 7.65), 2);

  const { sun, voidK } = phase(t);
  const gray = t < T.light ? seg(t, T.skyGrayA, T.skyGrayB) : 1 - seg(t, T.light, T.light + 0.12);
  SKY.uGray.value = gray;
  SKY.uVoid.value = voidK;

  // ---- camera ----
  const c = camAt(t);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.copy(c.cam);
  cam.fov = c.fov;
  cam.near = 0.1; cam.far = 900;
  cam.lookAt(c.tgt);
  cam.updateProjectionMatrix();

  // ---- image-based light from the sky photo (gives the scanned/PBR materials real depth) ----
  let p_env: number | undefined; try { p_env = (getInputProps() as any).env; } catch {}
  const envK = (p_env ?? 0.42) * (1 - voidK);
  if (skyEnv() && scene.environment !== skyEnv()) scene.environment = skyEnv();
  (scene as any).environmentIntensity = envK;
  // ---- fog ----
  const fogSun = new THREE.Color('#aac6e2'), fogGray = new THREE.Color('#9a9a9c'), fogVoid = new THREE.Color('#8e8d90');
  // void fog only once the far horizon band is gone, so the lingering strip stays crisp
  const fogK = seg(t, 3.7, 3.95) * (1 - seg(t, T.buildA, T.buildA + 0.35));
  const fc = fogSun.clone().lerp(fogGray, gray).lerp(fogVoid, fogK);
  if (!scene.fog) scene.fog = new THREE.Fog(fc, 40, 260);
  const fog = scene.fog as THREE.Fog;
  fog.color.copy(fc);
  fog.near = lerp(lerp(26, 24, gray), 16, fogK);
  fog.far = lerp(lerp(195, 180, gray), 75, fogK);

  // ---- hero ----
  const pose = heroPose(t);
  const face = heroFace(t);
  const wind = heroWind(t);
  const heroHead = useMemo(() => new THREE.Vector3(), []);
  heroHead.set(0, 1.25, hz);

  // ---- dof ----
  const dofRef = useRef<any>(null);

  // previous-frame camera for motion blur (shutter = 0.5 frame)
  const mbRef = useRef<any>(null);
  const prevCam = useMemo(() => new THREE.PerspectiveCamera(40, 720 / 1280, 0.1, 900), []);
  const pc = camAt(t - 1 / fps);
  prevCam.position.copy(pc.cam); prevCam.fov = pc.fov; prevCam.aspect = (camera as THREE.PerspectiveCamera).aspect;
  prevCam.lookAt(pc.tgt); prevCam.updateProjectionMatrix(); prevCam.updateMatrixWorld();
  const sunDir = new THREE.Vector3(-0.82, 0.38, 0.3).normalize(); // low late sun from the left: long shadows to the right
  const sunRef = useRef<THREE.DirectionalLight>(null);
  useLayoutEffect(() => {
    if (sunRef.current) { scene.add(sunRef.current.target); }
  }, []);
  useLayoutEffect(() => {
    if (dofRef.current) {
      dofRef.current.target = heroHead;
      dofRef.current.cocMaterial.focusRange = c.cam.distanceTo(heroHead) * (t > 6.3 && t < 8.3 ? 8 : 5.5);
    }
    if (mbRef.current) {
      cam.updateMatrixWorld();
      const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      const pvp = new THREE.Matrix4().multiplyMatrices(prevCam.projectionMatrix, prevCam.matrixWorldInverse);
      mbRef.current.uniforms.get('uInvVP').value.copy(vp).invert();
      mbRef.current.uniforms.get('uPrevVP').value.copy(pvp);
    }
    if (sunRef.current) {
      sunRef.current.position.set(sunDir.x * 40, sunDir.y * 40, hz + sunDir.z * 40);
      sunRef.current.target.position.set(0, 0, hz - 4);
      sunRef.current.target.updateMatrixWorld();
    }
  });

  // idle life for the cast: blinks, small gestures, talk-ish mouths (redrawn every frame)
  const blinkP = (t % 3.1) < 0.1;
  const profPose = { ...REST2, L: { a1: 0.95 + Math.sin(t * 1.3) * 0.15, a2: 1.6 + Math.sin(t * 1.7) * 0.2 }, R: { a1: 0.5, a2: 1.35 }, tilt: Math.sin(t * 0.9) * 0.04 };
  // background cast: there with the world at the start, gone with it, and only pop back in on the word "characters"
  const castK = (tc: number) => {
    if (t < T.holeA + 0.4) return 1;
    const k = seg(t, T.charsA + tc, T.charsA + tc + 0.28);
    if (k <= 0) return 0;
    const b = 1.70158; const x = k - 1;
    return 1 + (b + 1) * x * x * x + b * x * x; // back-out overshoot
  };
  const kProf = castK(0), kMech = castK(0.12), kExp = castK(0.08);
  const soldierNodes = [
    kProf > 0 && <Card key="prof" grp={2} position={SOLDIERS[0].p} scale={0.95 * kProf} drawKey={'pf' + frame}
      draw={(cx) => drawProf(cx, profPose, (t % 4.2) < 1.2 ? 'explain' : 'happy', ((Math.floor(t * 7) % 4) < 2 ? 'wideS' : 'smile') as any, t)} />,
    // the Mechanic (Mizwala colours) leaning on the car he is fixing
    ...(car && kMech > 0 ? [<Card key="mech" grp={2} position={MECH_P} scale={0.95 * kMech} drawKey={'mc' + frame}
      draw={(cx) => drawWorker(cx, { ...REST2, L: { a1: 0.35 + Math.sin(t * 1.1) * 0.05, a2: -0.5 }, R: { a1: 2.3 + Math.sin(t * 5.5) * 0.22, a2: 2.9 }, tilt: Math.sin(t * 0.8) * 0.035 }, ((t + 1.3) % 3.4) < 0.1 ? 'closed' : 'smug', 'smile', t, WORKER_PALS.mizwala)} />] : []),
  ];
  const tankSoldier = kExp <= 0 ? null : <Card grp={2} position={[0, -0.62, 0]} scale={0.9 * kExp} drawKey={'ex' + frame} shadow={false}
    draw={(cx) => drawExplorer(cx, { ...REST2, L: { a1: 2.35 + Math.sin(t * 6) * 0.25, a2: 2.85 }, R: { a1: 0.5, a2: 1.6 } }, blinkP ? 'closed' : 'happy', 'grin', t, new THREE.Vector3(0.3, 0, 0))} />;
  const boothSoldier = null;
  const heroKey = `${frame}`;
  // whip-move smear on the cut-out (the 'like' jump + the spins)
  const smK = Math.sin(Math.PI * seg(t, 0.965, 1.075));
  const dFlip = Math.abs(heroFlip(t + 0.5 / fps) - heroFlip(t - 0.5 / fps));
  const smX = 0.065 * smK + Math.min(0.12, dFlip * 0.35) + Math.min(0.1, Math.abs(heroX(t + 0.5 / fps) - heroX(t - 0.5 / fps)) * 1.2), smY = 0.025 * smK;
  // world position of the hero's screen-left hand (for the snap ring): card-space -> world
  const lp = armPts(-1, pose.L, -0.175, 1.07);
  const hyaw = Math.atan2(c.cam.x - 0, c.cam.z - hz);
  const handW = new THREE.Vector3(Math.cos(hyaw) * lp.hx * heroFlip(t), lp.hy - 0.07 + 0.03, hz - Math.sin(hyaw) * lp.hx * heroFlip(t) + 0.05);
  return (
    <>
      <hemisphereLight args={[sun > 0.5 ? '#c9d8ff' : '#eef1f8', '#8a8f6a', 1]} intensity={lerp(lerp(1.7, 1.85, gray), 2.2, voidK) * (1 - sun * 0.5) * (1 - envK * 0.7)} />
      <directionalLight ref={sunRef} color="#ffe4bd" intensity={6.3 * sun} castShadow
        shadow-mapSize={[4096, 4096]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={90} />
      <directionalLight position={[3, 6, 10]} intensity={0.32 + 0.5 * (1 - sun)} color="#ffffff" />
      <World t={t} cloudsOn={t < T.cloudsOff || t > T.light} soldiers={soldierNodes} tankSoldier={tankSoldier} boothSoldier={boothSoldier} carMode={car} />
      <Card grp={1} position={[hxw, 0, hz]} drawKey={heroKey} flip={Math.sign(heroFlip(t) || 1) * Math.max(0.08, Math.abs(heroFlip(t)))} draw={(cx) => { drawHero(cx, pose, face.eyes, face.mouth, t, wind, heroBack(t)); smearCanvas(cx, smX, smY); }} />
      {cast && (
        <Card grp={1} position={[hxw + 0.95, 0, hz - 0.5]} drawKey={'prof' + frame}
          draw={(cx) => drawProf(cx, { ...REST2, L: { a1: 2.2, a2: 2.75 }, R: { a1: 0.5, a2: 1.35 }, tilt: 0.04 }, Math.sin(t * 3) > 0.6 ? 'happy' : 'explain', (Math.floor(t * 9) % 3 === 0 ? 'wide' : 'wideS') as any, t)} />
      )}
      <Blob opacity={0.35 * (1 - voidK) + 0.25 * (1 - sun) * (1 - voidK)} pos={[hxw, 0.025, hz]} s={0.9} />
      <Dust t={t} heroZ={heroZ} />
      <CodeWindows t={t} />
      <Tiles t={t} />
      <SnapRing t={t} t0={T.snap1} pos={handW} />
      <SnapRing t={t} t0={T.snap2} pos={handW} />
      <FloorRing t={t} t0={T.ringA} dur={0.75} r0={0.4} r1={7.5} color="#ffe7a3" />
      <FloorRing t={t} t0={T.charsA} dur={0.3} r0={0.2} r1={0.6} color="#ffffff" width={0.02} />
      {SOLDIERS.map((s, i) => (
        <FloorRing key={i} t={t} t0={T.charsA + 0.06 + s.tc} dur={0.5} r0={0.35} r1={0.65} color="#ffffff" pos={[s.p[0], 0.04, s.p[2]]} width={0.04} />
      ))}
      {car && <FloorRing t={t} t0={T.charsA + 0.12} dur={0.5} r0={0.35} r1={0.65} color="#ffffff" pos={[MECH_P[0], 0.04, MECH_P[2]]} width={0.04} />}
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <N8AO aoRadius={0.7} intensity={1.0} distanceFalloff={1.0} halfRes color="#2a2620" />
        <CameraMotionBlur ref={mbRef} />
        <DepthOfField ref={dofRef} target={heroHead} focusRange={6} bokehScale={0.9} />
        <Bloom intensity={0.35} luminanceThreshold={1.6} luminanceSmoothing={0.2} mipmapBlur />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Grade />
        <Vignette darkness={0.32} offset={0.32} />
      </EffectComposer>
    </>
  );
};
