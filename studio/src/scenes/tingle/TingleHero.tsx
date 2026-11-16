import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Post} from '../../three/common';
import {FPS, H, W, rng} from '../../lib/anim';
import {Toon, useCanvasTex} from '../toon/toon';
import {Couch, rbox} from '../toon/world';
import {glowTex} from './nerve';
import {Gauge, Oscilloscope} from './worlds';
import {Hero, SCIENTIST_LOOK, scientist, sitOnLeg, standWince} from './hero';

export const TINGLE_HERO_FRAMES = 300;

/** صالون بالليل بلونين: كحلي وأسود، والضو من شاشة الجوال والشباك بس */
export const NightRoom: React.FC<{t: number}> = ({t}) => {
  const city = useCanvasTex(512, (g, s) => {
    const gr = g.createLinearGradient(0, 0, 0, s);
    gr.addColorStop(0, '#060b16');
    gr.addColorStop(1, '#13233f');
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
    const r = rng(4);
    g.fillStyle = '#070c18';
    for (let i = 0; i < 9; i++) { const x = (i * s) / 8 - 30; const h = s * (0.3 + r() * 0.4); g.fillRect(x, s - h, s / 8 - 4, h); }
    for (let i = 0; i < 60; i++) {
      g.fillStyle = r() < 0.75 ? 'rgba(255,170,90,0.8)' : 'rgba(150,215,255,0.8)';
      g.fillRect(r() * s, s - r() * s * 0.6, 5, 7);
    }
  }, 'city');
  const bokeh = useMemo(() => {
    const r = rng(12);
    return Array.from({length: 22}, () => ({x: -2.6 + r() * 1.8, y: 1.3 + r() * 1.3, s: 0.08 + r() * 0.16, c: r() < 0.7 ? '#ff9a4a' : '#7fd3ff', ph: r() * 6}));
  }, []);
  const tex = glowTex();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[12, 10]} />
        <meshToonMaterial color="#141c2b" />
      </mesh>
      <mesh position={[0, 2.2, -1.3]} receiveShadow>
        <planeGeometry args={[12, 4.4]} />
        <meshToonMaterial color="#111827" />
      </mesh>
      {/* شباك عالمدينة */}
      <group position={[-1.7, 1.9, -1.27]}>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[1.3, 1.5]} />
          <meshBasicMaterial map={city} toneMapped={false} />
        </mesh>
        {[[0, 0.78, 1.46, 0.08], [0, -0.78, 1.46, 0.08], [-0.69, 0, 0.08, 1.64], [0.69, 0, 0.08, 1.64], [0, 0, 0.05, 1.5]].map(([x, y, w, h], i) => (
          <Toon key={i} color="#1d2638" geometry={rbox(w, h, 0.07, 0.02)} position={[x, y, 0.04]} line={0.8} />
        ))}
      </group>
      {bokeh.map((b, i) => (
        <sprite key={i} position={[b.x, b.y, -1.2]} scale={[b.s, b.s, 1]}>
          <spriteMaterial map={tex} color={b.c} transparent opacity={0.25 + 0.15 * Math.sin(t * 0.8 + b.ph)} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      ))}
      <Couch color="#26324a" />
      {/* شريط LED برتقالي ورا الكنباية: بيرسم حواف الراس والكتاف */}
      <mesh position={[0, 1.02, -1.26]}>
        <boxGeometry args={[3.2, 0.025, 0.02]} />
        <meshBasicMaterial color={new THREE.Color('#ff8a3d').multiplyScalar(2)} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.35, -1.29]}>
        <planeGeometry args={[4.2, 1.1]} />
        <meshBasicMaterial map={tex} color="#ff7a2e" transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {[-1.1, 0, 1.1].map((x) => <pointLight key={x} position={[x, 1.1, -1.05]} intensity={0.9} distance={2.2} decay={1.5} color="#ff8a3d" />)}
    </group>
  );
};

const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.5} color="#51648c" />
    <directionalLight position={[-3, 3, -2]} intensity={1.4} color="#7fc8ff" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-bias={-0.0004} />
    <directionalLight position={[2.5, 2.5, 3]} intensity={0.7} color="#ffb27a" />
    <directionalLight position={[1.2, 2.2, 3.5]} intensity={1.1} color="#a9c2ee" />
  </>
);

/** تجربة البطل: 0 قاعد عالجوال، 60 وجه قريب، 120 أشعة، 180 واقف ومتوجّع، 240 العالم بالمختبر */
export const TingleHero: React.FC = () => {
  const f = useCurrentFrame();
  const shot = Math.floor(f / 60);
  const t = (f % 60) / FPS + 1;
  const cams = [
    {x: 1.0, y: 1.25, z: 2.5, tx: -0.05, ty: 0.82, tz: 0, fov: 36},
    {x: 0.38, y: 1.3, z: 0.95, tx: 0.0, ty: 1.2, tz: -0.06, fov: 34},
    {x: 1.0, y: 1.25, z: 2.5, tx: -0.05, ty: 0.82, tz: 0, fov: 36},
    {x: 0.9, y: 1.25, z: 3.4, tx: 0.0, ty: 1.0, tz: 0.4, fov: 36},
    {x: -0.35, y: 1.55, z: 3.4, tx: 0.3, ty: 1.1, tz: 0.4, fov: 38},
  ];
  const cam = cams[Math.min(shot, 4)];
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[4, 12]} fogColor="#0c1220" />
        <CamRig cam={cam} offsetY={160} />
        <Lights />
        {shot < 4 ? <NightRoom t={t} /> : null}
        {shot === 0 && <Hero p={sitOnLeg(t)} phone={1} />}
        {shot === 1 && <Hero p={sitOnLeg(t)} phone={1} />}
        {shot === 2 && <Hero p={sitOnLeg(t)} phone={1} xray={1} />}
        {shot === 3 && <Hero p={standWince(t)} />}
        {shot === 4 && (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[10, 10]} /><meshToonMaterial color="#1a2234" /></mesh>
            <Toon color="#5b4230" geometry={rbox(1.8, 0.06, 0.8, 0.02)} position={[0.3, 0.9, 0.75]} line={1} />
            <group position={[0.75, 0.93, 0.6]} rotation={[0, -0.9, 0]} scale={0.45}>
              <Oscilloscope t={t} burst={1} />
            </group>
            <group position={[0.45, 1.12, 1.0]} rotation={[-0.2, -0.4, 0]} scale={0.3}>
              <Gauge mmHg={40} />
            </group>
            <Hero p={scientist(t)} look={SCIENTIST_LOOK} />
            <pointLight position={[0.4, 1.3, 1.0]} intensity={1.2} distance={2} color="#7dffb0" />
          </>
        )}
        <Post focus={[0, 0.9, 0]} focusRange={3} bokeh={2} bloom={0.9} bloomThreshold={0.8} vignette={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
