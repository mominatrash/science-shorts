import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, getInputProps, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Post, StudioEnv} from '../../three/common';
import {FPS, H, P, W, lerp, rng} from '../../lib/anim';
import {AxonBundle, Capillary, Collagen, Motes, Pulse, Y0, Y1, fiberPoint, saltatory, useFibers} from './nerve';

export const TINGLE_TEST_FRAMES = 480;

/** شدة الضغط والزمن المتراكم للحركة (تكامل السرعة عشان ما في قفزات) */
const sqAt = (t: number) => P(t, 2.4, 3.6, 'power2.inOut') * (1 - P(t, 5.0, 5.6, 'power2.out'));
const travel = (t: number) => {
  let s = 0;
  const dt = 1 / 60;
  for (let x = 0; x < t; x += dt) s += dt * (1 - 0.92 * sqAt(x));
  return s;
};

/** تجربة عالم العصب: جريان عادي ← انعصار ونوم ← فك الضغط ودفعات برتقالية من النص */
export const TingleTest: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const fibers = useFibers();
  const ink = (getInputProps() as {ink?: number}).ink ?? 1;
  const sq = sqAt(t);
  const starve = P(t, 2.8, 4.2) * (1 - P(t, 6.6, 7.8));
  const tr = travel(t);

  // إشارات عادية (سماوي) من تحت لفوق؛ بتنطفي لما توصل منطقة الانعصار
  const normal = useMemo(() => {
    const r = rng(11);
    return fibers.flatMap((_, fi) => [0, 1, 2].map(() => ({fi, ph: r(), sp: 3.6 + r() * 1.2})));
  }, [fibers]);
  // دفعات برتقالية بتنولد لحالها من الجزء الجوعان بعد فك الضغط
  const bursts = useMemo(() => {
    const r = rng(23);
    const out: {fi: number; tb: number; y0: number; n: number; gap: number; sp: number}[] = [];
    for (let k = 0; k < 26; k++) {
      out.push({fi: Math.floor(r() * fibers.length), tb: 5.7 + k * 0.085 + r() * 0.25, y0: (r() - 0.5) * 1.4, n: 4 + Math.floor(r() * 5), gap: 0.035 + r() * 0.02, sp: 6 + r() * 3});
    }
    return out;
  }, [fibers]);

  const block = P(t, 2.9, 3.5) * (1 - P(t, 5.0, 5.4));
  const pulses: React.ReactNode[] = [];
  normal.forEach((n, i) => {
    const L = Y1 - Y0;
    const y = Y0 + ((((n.ph * L + tr * n.sp) % L) + L) % L);
    const pass = y > -0.5 ? 1 - block : 1;
    const dim = 1 - 0.6 * starve;
    const edge = Math.min(1, (y - Y0) / 1.5, (Y1 - y) / 1.5);
    pulses.push(<Pulse key={'n' + i} p={fiberPoint(fibers[n.fi], saltatory(fibers[n.fi], y), sq)} color="#5ad1ff" a={pass * dim * Math.max(0, edge)} size={1.25} />);
  });
  bursts.forEach((b, k) => {
    for (let j = 0; j < b.n; j++) {
      const age = t - (b.tb + j * b.gap);
      if (age < 0 || age > 2.2) continue;
      const y = b.y0 + age * b.sp;
      if (y > Y1 - 0.5) continue;
      const born = Math.min(1, age / 0.08);
      pulses.push(<Pulse key={`b${k}_${j}`} p={fiberPoint(fibers[b.fi], y, sq)} color="#ff8a3d" a={born * Math.min(1, (Y1 - y) / 2)} size={1.35} />);
    }
  });

  const orbit = lerp(-0.5, 0.35, P(t, 0, 8, 'sine.inOut'));
  const dist = lerp(8.5, 4.8, P(t, 0, 8, 'sine.inOut'));
  const cam = {x: Math.sin(orbit) * dist, y: -2.6 + 0.5 * Math.sin(t * 0.3), z: Math.cos(orbit) * dist, tx: 0, ty: 0.6, tz: 0, fov: 38};

  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1}>
        <BrandBackground fog={[5, 16]} fogColor="#101826" />
        <CamRig cam={cam} offsetY={120} />
        <StudioEnv warm={0.8} />
        <ambientLight intensity={0.35} color="#9fb6d8" />
        <directionalLight position={[3, 6, 5]} intensity={2.2} color="#ffe2c4" />
        <directionalLight position={[-5, -2, -4]} intensity={1.6} color="#5ad1ff" />
        <pointLight position={[0, 0, 0]} intensity={4 * P(t, 5.7, 6.2) * (1 - P(t, 7.2, 8))} color="#ff8a3d" distance={4} />
        <AxonBundle fibers={fibers} sq={sq} starve={starve} ink={ink} />
        <Collagen sq={sq} />
        <Capillary k={0} sq={sq} flow={tr} ink={ink} />
        <Capillary k={1} sq={sq} flow={tr} ink={ink} />
        <Motes t={t} />
        {pulses}
        <Post focus={[0, 0.4, 0]} focusRange={2.2} bokeh={4} bloom={1.1} bloomThreshold={0.7} vignette={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
