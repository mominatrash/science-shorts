import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, getInputProps, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {loadFont} from '@remotion/fonts';
import {CamRig, Post} from './three/common';
import {HdriEnv, PBRTable, Prop} from './three/assets';
import {Captions, CapLine} from './components/Captions';
import {Blinds, Desk, SceneBg} from './LookTest';
import {FPS, H, P, W, lerp, rng, shake, track} from './lib/anim';

/**
 * تجربة العمق: 3 طبقات (أمامية قريبة مضبّشة / الموضوع / خلفية بعيدة)،
 * rack focus (التركيز بينتقل من التفاحة للمجهر)، وmotion blur حقيقي (CameraMotionBlur:
 * كل فريم بيترسم كذا مرة بلحظات متقاربة وبيتجمّعوا، متل غالق الكاميرا).
 */
loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});
export const DEPTH_FRAMES = Math.round(7 * FPS);

const w = (t: string, at: number, c: '' | 'o' | 'c' | 'r' = '') => ({segs: [{t, c}], at});
const CAPS: CapLine[] = [
  {s: 0.3, e: 3.1, words: [w('ليش', 0.4), w('المجهر', 0.75, 'o'), w('بيكبّر؟', 1.4, 'c')]},
  {s: 5.4, e: 6.9, words: [w('الجواب…', 5.5), w('بالعدسة', 6.0, 'o')]},
];

const APPLE0: [number, number, number] = [0.12, 0, 0.75];
const MIC: [number, number, number] = [0, 0.55, 0];
const EYEPIECE: [number, number, number] = [0.02, 0.88, 0.02];

// الكاميرا: قريبة وواطية عالتفاحة ← لفّة سريعة (whip) ← تقريب بطيء عالعدسة
const camT = track({x: 0.9, y: 0.95, z: 2.95, tx: -0.02, ty: 0.42, tz: 0.3, fov: 30, roll: 0.0}, (tl, o) => {
  tl.to(o, {x: 0.75, y: 0.9, z: 2.75, duration: 3.1, ease: 'sine.inOut'}, 0)
    .to(o, {x: -1.35, y: 0.72, z: 1.75, tx: 0.0, ty: 0.5, tz: 0, roll: -0.04, duration: 1.15, ease: 'expo.inOut'}, 3.2)
    .to(o, {x: -0.8, y: 1.0, z: 1.5, ty: 0.7, roll: 0, duration: 2.6, ease: 'power3.out'}, 4.35);
});

/** غبار قريب كتير من العدسة: بيطلع دواير ضو كبيرة مضبّشة (طبقة أمامية) */
const NearMotes: React.FC<{t: number}> = ({t}) => {
  const pts = useMemo(() => {
    const r = rng(77);
    return Array.from({length: 26}, () => ({x: (r() - 0.5) * 1.6, y: r() * 1.1, z: 0.4 + r() * 0.7, s: 0.004 + r() * 0.006, ph: r() * 6.28, sp: 0.01 + r() * 0.02}));
  }, []);
  return (
    <>
      {pts.map((p, i) => (
        <mesh key={i} position={[p.x + Math.sin(t * 0.6 + p.ph) * 0.02, (p.y + t * p.sp) % 1.1, p.z]}>
          <sphereGeometry args={[p.s, 8, 8]} />
          <meshBasicMaterial color="#ffe3c2" transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
};

const Scene: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const cam = camT(t);
  const sh = shake(t, [[4.2, 3]]);
  // rack focus: التفاحة (قريبة) ← المجهر ← العدسة العلوية
  const k1 = P(t, 2.0, 2.9, 'power2.inOut');
  const k2 = P(t, 5.0, 6.0, 'power2.inOut');
  const f1 = APPLE0.map((a, i) => lerp(a + (i === 1 ? 0.08 : 0), MIC[i], k1));
  const focus = f1.map((a, i) => lerp(a, EYEPIECE[i], k2)) as [number, number, number];
  // التفاحة بتتدحرج بسرعة قدّام الكاميرا (حركة الموضوع نفسه → motion blur)
  const roll = P(t, 4.45, 5.25, 'power2.in');
  const apple: [number, number, number] = [lerp(APPLE0[0], -1.0, roll), 0, lerp(APPLE0[2], 1.0, roll)];
  return (
    <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1} shadows>
      <SceneBg color="#5e4a3e" />
      <HdriEnv file="assets/brown_photostudio_02_1k.hdr" intensity={0.55} rotation={1.2} />
      <CamRig cam={cam} sx={sh.x} sy={sh.y} />
      <hemisphereLight args={['#d9e6f2', '#5a4436', 0.35]} />
      <ambientLight intensity={0.3} color="#ffe9d6" />
      <directionalLight position={[-3, 1.6, -1.5]} intensity={0.6} color="#cfe4ff" />
      {/* خلفية: حيط بضو الستارة + طاولة عالِم */}
      <Blinds wallZ={-3.2} />
      <Desk wall={false} />
      <PBRTable dir="assets/wood_table_001" size={9} repeat={3.5} />
      {/* الموضوع */}
      <Prop url="assets/vintage_microscope/vintage_microscope_1k.gltf" size={0.95} rotation={[0, -0.6, 0]} />
      <Prop url="assets/magnifying_glass_01/magnifying_glass_01_1k.gltf" size={0.05} pre={[-Math.PI / 2, 0, 0]} position={[0.42, 0, 0.25]} rotation={[0, 0.5, 0]} />
      <Prop url="assets/food_apple_01/food_apple_01_1k.gltf" size={0.16} position={apple} rotation={[0, 1.4, roll * 9]} />
      {/* أمامية: نبتة قريبة عالجنب + غبار قريب */}
      <Prop url="assets/potted_plant_02/potted_plant_02_1k.gltf" size={0.75} position={[0.95, 0, 1.55]} />
      <Prop url="assets/book_encyclopedia_set_01/book_encyclopedia_set_01_1k.gltf" size={0.6} axis="x" position={[-1.45, 0, 1.25]} rotation={[0, 1.1, 0]} />
      <NearMotes t={t} />
      <Post focus={focus} focusRange={0.2} bokeh={7} bloom={0.5} bloomThreshold={0.8} ao={1.6} aoRadius={0.3} vignette={0.38} />
    </ThreeCanvas>
  );
};

export const DepthTest: React.FC = () => {
  const ip = getInputProps() as {mb?: number};
  const t = useCurrentFrame() / FPS;
  // motion blur بس بلحظات الحركة السريعة (اللفّة + دحرجة التفاحة): نفس الشكل، وريندر أسرع بكتير
  const fast = t > 3.15 && t < 5.35;
  const samples = fast ? ip.mb ?? 5 : 1;
  return (
    <AbsoluteFill style={{background: '#2e241e', fontFamily: 'Cairo'}}>
      {samples > 1 ? (
        <CameraMotionBlur shutterAngle={180} samples={samples}>
          <Scene />
        </CameraMotionBlur>
      ) : (
        <Scene />
      )}
      <Captions lines={CAPS} t={t} />
    </AbsoluteFill>
  );
};
