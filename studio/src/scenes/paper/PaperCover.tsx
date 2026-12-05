import React, {useEffect, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile, useDelayRender} from 'remotion';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {WoodTable} from '../thermos/parts';
import {FoldStack, MiniChar} from './parts';
import {drawStudent, Eyes2, Mouth2, STUDENT_PALS} from '../../char/Char2D';
import {POSES} from './charAnim';

/** الكفر: رزمة ورق بتحاول تنطوي السابعة (الطيّة واقفة بالنص)، وجنبها بريتني عم تفكر */
type V = 'think' | 'shock' | 'smug' | 'determined';
const VARIANTS: Record<V, {pose: keyof typeof POSES; eyes: Eyes2; mouth: Mouth2; chin?: boolean}> = {
  think: {pose: 'think', eyes: 'lidded', mouth: 'line', chin: true},
  shock: {pose: 'whoa', eyes: 'shock', mouth: 'O'},
  smug: {pose: 'point', eyes: 'smug', mouth: 'grin'},
  determined: {pose: 'hips', eyes: 'stern', mouth: 'wideS'},
};

export const PaperCover: React.FC<{v?: V; big?: boolean}> = ({v = 'think', big = true}) => {
  const {delayRender, continueRender} = useDelayRender();
  const [h] = useState(() => delayRender('cover font'));
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const f = new FontFace('Cairo', `url(${staticFile('fonts/Cairo.ttf')})`, {weight: '200 1000'});
    f.load().then((ff) => { document.fonts.add(ff); setOk(true); setTimeout(() => continueRender(h), 1500); });
  }, []);
  if (!ok) return null;
  const vv = VARIANTS[v];
  const P0 = POSES[vv.pose];
  const pose = {...P0, L: {...P0.L}, R: {...P0.R}};
  const cam = big ? {x: 6.4, y: 6.0, z: 18.5, tx: 0.5, ty: 2.1, tz: -1.0, fov: 30} : {x: 8.0, y: 7.6, z: 23.5, tx: 1.0, ty: 1.9, tz: -1.0, fov: 30};
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, preserveDrawingBuffer: true}} dpr={1} shadows>
        <BrandBackground fog={[60, 240]} />
        <CamRig cam={cam} offsetY={300} />
        <StudioEnv warm={1.1} />
        <ambientLight intensity={0.34} color="#9db4d6" />
        <directionalLight position={[36, 70, 50]} intensity={3.0} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
          shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={10} shadow-camera-far={200} />
        <directionalLight position={[-60, 24, -30]} intensity={0.9} color="#5ad1ff" />
        <pointLight position={[2, 6, 5]} intensity={26} distance={16} decay={2} color="#ff8a3d" />
        <pointLight position={[1.5, 1.2, 4.5]} intensity={5} distance={7} decay={2} color="#ffe6cc" />
        <WoodTable size={320} />
        {/* t=3.85: الطيّة السابعة بأعلى محاولتها */}
        <group position={[0, 0.03, 0]}><FoldStack t={3.85} /></group>
        <MiniChar draw={(c) => drawStudent(c, pose, vv.eyes, vv.mouth, 0.9, STUDENT_PALS.mizwala, vv.chin ? 'chin' : 'none')} drawKey={'cover' + v} position={big ? [2.1, 0, -1.9] : [3.0, 0, -2.2]} size={big ? 5.2 : 4.6} cam={cam} appear={1} ring={0} />
        <Post focus={[0, 1.5, 0]} focusRange={8} bokeh={2.2} bloom={0.8} />
      </ThreeCanvas>
      <CoverText title={<>ليش ما تقدر تطوي<br />الورقة <Hi>7</Hi> مرات؟</>} titleSize={94} />
    </AbsoluteFill>
  );
};
