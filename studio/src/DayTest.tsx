import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, getInputProps, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {loadFont} from '@remotion/fonts';
import {CamRig, Post} from './three/common';
import {HdriEnv, PBRTable, Prop} from './three/assets';
import {Captions, CapLine} from './components/Captions';
import {FPS, H, P, W, rng, track} from './lib/anim';

/**
 * تجربة "نهار": نفس أصول Poly Haven، بس بإضاءة high-key ناعمة:
 * سما فاتحة + ضو تعبئة قوي + ظلال ناعمة (VSM) + ظل تلامس (N8AO) + تباين واطي.
 */
loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

export const DAY_FRAMES = Math.round(7 * FPS);
export const DAY = {skyTop: '#bfe0f4', horizon: '#eef0ec', floor: '#e2d2bd', warm: '#fff1dc'};

const w = (t: string, at: number, c: '' | 'o' | 'c' | 'r' = '') => ({segs: [{t, c}], at});
const CAPS: CapLine[] = [
  {s: 0.3, e: 3.4, words: [w('نفس', 0.4), w('المشهد…', 0.8), w('بس', 1.5), w('بالنهار', 1.8, 'o')]},
  {s: 3.6, e: 6.8, words: [w('ضو', 3.7), w('ناعم…', 4.0, 'c'), w('وظلال', 4.8), w('خفيفة', 5.2, 'o')]},
];

/** خلفية سما فاتحة: تدرّج عمودي بيذوب بلون الأفق (نفس لون الضباب) */
const SkyBackground: React.FC<{fog: [number, number]}> = ({fog}) => {
  const {scene} = useThree();
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 512;
    const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, DAY.skyTop);
    gr.addColorStop(0.55, DAY.horizon);
    gr.addColorStop(1, DAY.floor);
    g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useLayoutEffect(() => {
    scene.background = tex;
    scene.fog = new THREE.Fog(DAY.horizon, fog[0], fog[1]);
  }, [scene, tex, fog]);
  return null;
};

/** ذرات ضو بالهوا (غبار بشمس الصبح) */
const Motes: React.FC<{t: number}> = ({t}) => {
  const pts = useMemo(() => {
    const r = rng(21);
    return Array.from({length: 45}, () => ({x: r() - 0.5, y: r(), z: r() * 0.9 - 0.7, s: 0.004 + r() * 0.007, ph: r() * 6.28, sp: 0.015 + r() * 0.03}));
  }, []);
  return (
    <group position={[0, 0.1, 0.3]}>
      {pts.map((p, i) => (
        <mesh key={i} position={[p.x * 2.6 + Math.sin(t * 0.5 + p.ph) * 0.04, ((p.y + t * p.sp) % 1) * 1.4, p.z * 2.4]}>
          <sphereGeometry args={[p.s, 8, 8]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

const cam = track({x: 2.0, y: 1.25, z: 3.3, tx: 0, ty: 0.42, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.05, y: 1.05, z: 2.75, ty: 0.44, duration: 3.4, ease: 'power3.out'}, 0)
    .to(o, {x: -0.75, y: 1.1, z: 2.45, tx: 0.05, ty: 0.46, duration: 3.6, ease: 'expo.inOut'}, 3.2);
});

export const DayTest: React.FC = () => {
  const ip = getInputProps() as {hdri?: string; env?: number; bgi?: number; rot?: number};
  const t = useCurrentFrame() / FPS;
  const c = cam(t);
  const focus = P(t, 3.2, 5.5);
  return (
    <AbsoluteFill style={{background: DAY.horizon, fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1} shadows>
        <CamRig cam={c} />
        <HdriEnv file={`assets/${ip.hdri ?? 'art_studio'}_2k.hdr`} intensity={ip.env ?? 0.9} rotation={ip.rot ?? 2.2} background={{blur: 0.35, intensity: ip.bgi ?? 0.8}} />
        {/* سما من فوق وأرض دافية من تحت: ضو تعبئة بيشيل العتمة من كل الجهات */}
        <hemisphereLight args={['#e4f3ff', '#f6e7d4', 0.35]} />
        {/* ضو الشمس: دافي، ظلاله ناعمة الأطراف */}
        <directionalLight position={[2.2, 4.5, 2.6]} intensity={1.9} color={DAY.warm} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={6} shadow-bias={-0.0004}
          shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2} shadow-camera-bottom={-2} />
        {/* ضو شباك من الجنب، بارد وكبير */}
        <directionalLight position={[-3, 2.2, 1]} intensity={0.5} color="#d8eeff" />
        {/* طاولة خشب حقيقية، دايرية عشان ما يبين حرف مربّع ورا */}
        <PBRTable dir="assets/wood_table_001" size={3.2} repeat={1.2} />
        <Prop url="assets/vintage_microscope/vintage_microscope_1k.gltf" size={0.95} rotation={[0, -0.6 + 0.15 * P(t, 0, 7, 'sine.inOut'), 0]} />
        <Prop url="assets/magnifying_glass_01/magnifying_glass_01_1k.gltf" size={0.05} pre={[-Math.PI / 2, 0, 0]} position={[0.36, 0, 0.3]} rotation={[0, 0.5, 0]} />
        <Prop url="assets/food_apple_01/food_apple_01_1k.gltf" size={0.16} position={[-0.24, 0, 0.26]} rotation={[0, 1.4, 0]} />
        <Motes t={t} />
        <Post focus={[0.5 * (1 - focus), 0.35 + 0.25 * focus, 0.4 * (1 - focus)]} bokeh={1.6} bloom={0.3} bloomThreshold={0.92} ao={2.0} aoRadius={0.35} vignette={0.3} />
      </ThreeCanvas>
      <Captions lines={CAPS} t={t} light />
    </AbsoluteFill>
  );
};
