import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, getInputProps, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {loadFont} from '@remotion/fonts';
import {CamRig, Post} from './three/common';
import {HdriEnv, PBRTable, Prop} from './three/assets';
import {glow} from './three/textures';
import {Captions, CapLine} from './components/Captions';
import {FPS, H, P, W, rng, track} from './lib/anim';

/**
 * تجربة "عوالم" للخلفية بدل التدرّج: نفس الموضوع (مجهر) بأربع بيئات ناعمة.
 * look = sweep | blinds | bokeh | desk
 */
loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});
export const LOOK_FRAMES = Math.round(7 * FPS);

const w = (t: string, at: number, c: '' | 'o' | 'c' | 'r' = '') => ({segs: [{t, c}], at});
const CAPS: CapLine[] = [{s: 0.3, e: 6.8, words: [w('ليش', 0.4), w('المجهر', 0.8, 'o'), w('بيكبّر؟', 1.5, 'c')]}];

const cam = track({x: 1.8, y: 1.15, z: 3.0, tx: 0, ty: 0.44, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: 1.0, y: 1.0, z: 2.6, duration: 3.4, ease: 'power3.out'}, 0)
    .to(o, {x: -0.7, y: 1.05, z: 2.4, tx: 0.05, ty: 0.46, duration: 3.6, ease: 'expo.inOut'}, 3.2);
});

export const SceneBg: React.FC<{color: string; fog?: [number, number]}> = ({color, fog}) => {
  const {scene} = useThree();
  useLayoutEffect(() => {
    scene.background = new THREE.Color(color);
    scene.fog = fog ? new THREE.Fog(color, fog[0], fog[1]) : null;
  }, [scene, color, fog]);
  return null;
};

/** خلفية ورق منحنية (cyclorama) متل استوديو تصوير المنتجات: أرض بتطلع حيط بلا زاوية */
const sweepGeo = (width: number, depth: number, height: number, r: number) => {
  const prof: [number, number][] = []; // [z, y]
  const N = 40;
  for (let i = 0; i <= 10; i++) prof.push([depth - (i / 10) * depth, 0]);
  for (let i = 1; i <= N; i++) { const a = (i / N) * (Math.PI / 2); prof.push([-Math.sin(a) * r, r - Math.cos(a) * r]); }
  for (let i = 1; i <= 6; i++) prof.push([-r, r + (i / 6) * (height - r)]);
  const g = new THREE.PlaneGeometry(width, 1, 24, prof.length - 1);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let j = 0; j < prof.length; j++) for (let i = 0; i <= 24; i++) {
    const k = j * 25 + i;
    pos.setXYZ(k, (i / 24 - 0.5) * width, prof[j][1], prof[j][0]);
  }
  g.computeVertexNormals();
  return g;
};
export const Sweep: React.FC<{color: string}> = ({color}) => {
  const geo = useMemo(() => sweepGeo(14, 4, 6, 1.6), []);
  return (
    <mesh geometry={geo} position={[0, 0, -0.9]} receiveShadow>
      <meshStandardMaterial color={color} roughness={0.95} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** ضو شمس داخل من ورا ستارة (blinds): خطوط ضو ناعمة على الحيط والطاولة */
const blindsTex = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  g.filter = 'blur(6px)';
  g.fillStyle = '#fff';
  for (let i = 0; i < 9; i++) g.fillRect(40, 40 + i * 50, 432, 30);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export const Blinds: React.FC<{wallZ?: number}> = ({wallZ = -1.5}) => {
  const tex = useMemo(blindsTex, []);
  const light = useMemo(() => {
    const l = new THREE.SpotLight('#ffd7a8', 60, 12, 0.5, 0.6, 1.2);
    l.position.set(2.6, 2.6, 1.8);
    l.map = tex;
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0004;
    l.shadow.radius = 4;
    return l;
  }, [tex]);
  useLayoutEffect(() => { light.target.position.set(-0.3, 0.6, wallZ + 0.5); light.target.updateMatrixWorld(); });
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
      <mesh position={[0, 3, wallZ]} receiveShadow>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial color="#8a6e5c" roughness={0.95} />
      </mesh>
    </>
  );
};

/** أضواء بعيدة كتير مضبّشة (bokeh): متل أضواء غرفة بالليل ورا الموضوع */
export const Bokeh: React.FC<{t: number}> = ({t}) => {
  const tex = useMemo(() => glow('#ffffff', '#ffffff'), []);
  const pts = useMemo(() => {
    const r = rng(9);
    const cols = ['#ffb36b', '#ffd59a', '#ff9466', '#ffe2b8', '#8fd3c8'];
    return Array.from({length: 50}, () => ({x: (r() - 0.5) * 7, y: 0.1 + r() * 2.0, z: -3.5 - r() * 4, s: 0.15 + r() * 0.4, c: cols[Math.floor(r() * cols.length)], o: 0.25 + r() * 0.4, ph: r() * 6.28}));
  }, []);
  return (
    <>
      {pts.map((p, i) => (
        <sprite key={i} position={[p.x + Math.sin(t * 0.3 + p.ph) * 0.05, p.y, p.z]} scale={[p.s, p.s, 1]}>
          <spriteMaterial map={tex} color={p.c} transparent opacity={p.o} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      ))}
    </>
  );
};

/** طاولة عالِم: كتب ونبتة ولمبة مكتب ورا الموضوع، والعمق بيضبّشهم */
export const Desk: React.FC<{wall?: boolean}> = ({wall = true}) => (
  <>
    {wall && (
      <mesh position={[0, 3, -3.4]} receiveShadow>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial color="#4a3a30" roughness={0.95} />
      </mesh>
    )}
    <Prop url="assets/book_encyclopedia_set_01/book_encyclopedia_set_01_1k.gltf" size={0.8} axis="x" position={[-1.1, 0, -2.0]} rotation={[0, 0.35, 0]} />
    <Prop url="assets/potted_plant_02/potted_plant_02_1k.gltf" size={0.8} position={[0.75, 0, -1.9]} />
    <Prop url="assets/desk_lamp_arm_01/desk_lamp_arm_01_1k.gltf" size={0.75} position={[-0.2, 0, -2.6]} rotation={[0, 0.9, 0]} />
    <pointLight position={[0.05, 0.75, -2.3]} intensity={1.2} distance={3} color="#ffc27a" />
  </>
);

const LOOKS = {
  sweep: {bg: '#93a593', fog: [5, 14] as [number, number]},
  blinds: {bg: '#5e4a3e', fog: undefined},
  bokeh: {bg: '#16110e', fog: undefined},
  desk: {bg: '#2e241e', fog: undefined},
};

export const LookTest: React.FC = () => {
  const look = ((getInputProps() as {look?: keyof typeof LOOKS}).look ?? 'desk') as keyof typeof LOOKS;
  const L = LOOKS[look];
  const t = useCurrentFrame() / FPS;
  const c = cam(t);
  const focus = P(t, 3.2, 5.5);
  return (
    <AbsoluteFill style={{background: L.bg, fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1} shadows>
        <SceneBg color={L.bg} fog={L.fog} />
        <HdriEnv file="assets/brown_photostudio_02_1k.hdr" intensity={0.55} rotation={1.2} />
        <CamRig cam={c} />
        <hemisphereLight args={[look === 'sweep' ? '#eef6ee' : '#d9e6f2', '#5a4436', look === 'sweep' ? 0.9 : 0.35]} />
        {look !== 'blinds' && (
          <directionalLight position={[2.2, 4.0, 2.4]} intensity={look === 'sweep' ? 2.0 : 2.4} color="#ffe6c8" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={6} shadow-bias={-0.0004}
            shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} />
        )}
        <directionalLight position={[-3, 1.6, -1.5]} intensity={0.7} color="#cfe4ff" />
        <ambientLight intensity={look === 'blinds' ? 0.35 : 0.1} color="#ffe9d6" />
        {look === 'sweep' ? <Sweep color={L.bg} /> : <PBRTable dir="assets/wood_table_001" size={9} repeat={3.5} />}
        {look === 'blinds' && <Blinds />}
        {look === 'bokeh' && <Bokeh t={t} />}
        {look === 'desk' && <Desk />}
        <Prop url="assets/vintage_microscope/vintage_microscope_1k.gltf" size={0.95} rotation={[0, -0.6 + 0.15 * P(t, 0, 7, 'sine.inOut'), 0]} />
        <Prop url="assets/magnifying_glass_01/magnifying_glass_01_1k.gltf" size={0.05} pre={[-Math.PI / 2, 0, 0]} position={[0.36, 0, 0.3]} rotation={[0, 0.5, 0]} />
        <Prop url="assets/food_apple_01/food_apple_01_1k.gltf" size={0.16} position={[-0.24, 0, 0.26]} rotation={[0, 1.4, 0]} />
        <Post focus={[0.5 * (1 - focus), 0.35 + 0.25 * focus, 0.4 * (1 - focus)]} bokeh={look === 'bokeh' || look === 'desk' ? 4.5 : 2.6} bloom={look === 'bokeh' ? 0.8 : 0.35} bloomThreshold={0.8} ao={1.8} aoRadius={0.35} vignette={0.35} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'linear-gradient(#0000000d 0%,#00000000 30%)'}} />
      <Captions lines={CAPS} t={t} light={look === 'sweep'} />
    </AbsoluteFill>
  );
};
