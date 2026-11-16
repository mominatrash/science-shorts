import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, Img, getInputProps, staticFile, useCurrentFrame} from 'remotion';
import {PALETTES} from './lib/palettes';

const pal = () => PALETTES[(getInputProps() as {pal?: string}).pal ?? 'brand'] ?? PALETTES.brand;
import {ThreeCanvas} from '@remotion/three';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {loadFont} from '@remotion/fonts';
import {BrandBackground, CamRig, Post} from './three/common';
import {HdriEnv, PBRTable, Prop} from './three/assets';
import {glow} from './three/textures';
import {Captions, CapLine} from './components/Captions';
import {zoomBlur} from './components/ZoomBlur';
import {BRAND, FPS, H, P, W, rng, shake, track} from './lib/anim';
import {WithStart, useEpTime} from './lib/time';

/**
 * تجربة النظام الهجين:
 *  A) مشهد three.js بأصول حقيقية من Poly Haven (HDRI + خشب PBR + مجهر/عدسة/تفاحة glTF)
 *  B) لقطة بطل من Blender (EEVEE، PNG شفاف 30fps) فوق خلفية الهوية، مع طبقات 2D
 */
loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

const A_LEN = 5.8, B_LEN = 5.0, TR = 20;
const FA = Math.round(A_LEN * FPS), FB_ = Math.round(B_LEN * FPS);
export const HYBRID_FRAMES = FA + FB_ - TR;
const B_START = (FA - TR) / FPS;
const HEAD_FRAMES = 150; // من tools/blender/hero_head.py

const w = (t: string, at: number, c: '' | 'o' | 'c' | 'r' = '') => ({segs: [{t, c}], at});
const CAPS: CapLine[] = [
  {s: 0.35, e: 5.2, words: [w('مشهد', 0.45), w('three.js…', 0.95, 'c'), w('بموديلات', 1.9), w('حقيقية', 2.45, 'o')]},
  {s: B_START + 0.25, e: B_START + 4.8, words: [w('ولقطة', B_START + 0.35), w('Blender…', B_START + 0.9, 'c'), w('بجلد', B_START + 1.9), w('ناعم', B_START + 2.4, 'o')]},
];

// ============ A: طاولة المختبر (three.js)
const camA = track({x: 2.1, y: 1.25, z: 3.4, tx: 0, ty: 0.42, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.15, y: 0.95, z: 2.25, ty: 0.56, duration: 3.2, ease: 'power3.out'}, 0)
    .to(o, {x: -0.4, y: 0.95, z: 1.85, tx: 0.05, ty: 0.6, duration: 2.6, ease: 'expo.inOut'}, 3.0)
    .to(o, {roll: -0.03, duration: 2.6, ease: 'sine.inOut'}, 3.0);
});

const Dust: React.FC<{t: number; n?: number; area?: [number, number, number]; center?: [number, number, number]}> = ({t, n = 70, area = [3, 1.6, 3], center = [0, 0.8, 0.3]}) => {
  const tex = useMemo(() => glow('#fff3e0', '#ffb070'), []);
  const pts = useMemo(() => {
    const r = rng(11);
    return Array.from({length: n}, () => ({x: r() - 0.5, y: r() - 0.5, z: r() - 0.5, s: 0.008 + r() * 0.018, ph: r() * 6.28, sp: 0.02 + r() * 0.05}));
  }, [n]);
  return (
    <group position={center}>
      {pts.map((p, i) => (
        <sprite key={i} position={[p.x * area[0] + Math.sin(t * 0.4 + p.ph) * 0.05, ((p.y + t * p.sp + 0.5) % 1 - 0.5) * area[1], p.z * area[2]]} scale={[p.s, p.s, 1]}>
          <spriteMaterial map={tex} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      ))}
    </group>
  );
};

const LabDesk: React.FC = () => {
  const t = useEpTime(0);
  const cam = camA(t);
  const sh = shake(t, [[3.05, 6]]);
  const focus = P(t, 2.8, 4.6);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1} shadows>
        <BrandBackground fog={[4, 11]} cols={pal().bg} fogColor={pal().fog} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} />
        <HdriEnv file="assets/brown_photostudio_02_1k.hdr" intensity={0.75} rotation={1.2} />
        <ambientLight intensity={0.08} color="#9db4d6" />
        <directionalLight position={[2.5, 4, 2]} intensity={2.4} color="#ffe2c4" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
          shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2} shadow-camera-bottom={-2} />
        <directionalLight position={[-3, 1.5, -2.5]} intensity={1.4} color={pal().rim} />
        <PBRTable dir="assets/wood_table_001" size={10} repeat={3} />
        <Prop url="assets/vintage_microscope/vintage_microscope_1k.gltf" size={0.95} rotation={[0, -0.6, 0]} />
        <Prop url="assets/magnifying_glass_01/magnifying_glass_01_1k.gltf" size={0.05} pre={[-Math.PI / 2, 0, 0]} position={[0.5, 0, 0.42]} rotation={[0, 0.5, 0]} />
        <Prop url="assets/food_apple_01/food_apple_01_1k.gltf" size={0.16} position={[-0.3, 0, 0.36]} rotation={[0, 1.4, 0]} />
        <Dust t={t} />
        <Post focus={[0.6 * (1 - focus), 0.35 + 0.2 * focus, 0.45 * (1 - focus)]} bokeh={2.2} bloom={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// ============ B: لقطة Blender (PNG شفاف) + طبقات الهوية
const HeroHead: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const idx = Math.min(HEAD_FRAMES, Math.floor((f * 30) / FPS) + 1);
  const dust = useMemo(() => {
    const r = rng(5);
    return Array.from({length: 40}, () => ({x: r() * W, y: 500 + r() * 1400, s: 3 + r() * 7, sp: 10 + r() * 30, ph: r() * 6.28, o: 0.25 + r() * 0.45}));
  }, []);
  const glowIn = P(t, 0, 1.2, 'power2.out');
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${BRAND.bg0} 0%, ${BRAND.bg1} 55%, ${BRAND.bg2} 100%)`}}>
      <AbsoluteFill style={{background: `radial-gradient(circle 560px at 55% 70%, ${BRAND.cyan}2e 0%, #0000 70%)`, opacity: glowIn}} />
      <AbsoluteFill style={{transform: `translateY(300px) scale(${1.02 + 0.03 * P(t, 0, B_LEN, 'sine.inOut')})`}}>
        <Img src={staticFile(`hybrid/head/${String(idx).padStart(4, '0')}.png`)} style={{width: W, height: H}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: `linear-gradient(180deg, #0000 72%, ${BRAND.bg2}e6 100%)`}} />
      {dust.map((d, i) => (
        <div key={i} style={{position: 'absolute', left: d.x + Math.sin(t * 0.8 + d.ph) * 14, top: d.y - t * d.sp, width: d.s, height: d.s, borderRadius: '50%',
          background: '#ffe9d0', opacity: d.o, filter: `blur(${d.s > 7 ? 2.5 : 0.6}px)`}} />
      ))}
    </AbsoluteFill>
  );
};

const Overlay: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 55%,#0000 55%,#000a 100%)'}} />
      <AbsoluteFill style={{background: `linear-gradient(${pal().bg[2]}d9 0%,${pal().bg[2]}99 18%,${pal().bg[2]}00 40%)`}} />
      <Captions lines={CAPS} t={t} colors={pal().acc} />
    </>
  );
};

export const HybridTest: React.FC = () => (
  <AbsoluteFill style={{background: BRAND.bg2, fontFamily: 'Cairo'}}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={FA}>
        <WithStart start={0}><LabDesk /></WithStart>
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={zoomBlur()} timing={linearTiming({durationInFrames: TR})} />
      <TransitionSeries.Sequence durationInFrames={FB_}>
        <HeroHead />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Overlay />
  </AbsoluteFill>
);
