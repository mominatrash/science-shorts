import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground} from '../../three/common';
import {LockPost} from '../lock/post';
import {ThermosEnv} from '../thermos/world';
import {Cup, Steam} from '../thermos/parts';
import {H, W} from '../../lib/anim';
import {ARAB, CITY, ETHIOPIA, ITALY, R, TURKEY, YEMEN, frameAt, ll, llv} from './geo';
import {Arc, CityDot, Globe, GlobeCam, Highlight, OnGlobe} from './globe';

type Shot = {p: THREE.Vector3; q: THREE.Vector3; fov: number};

const cupShot = (): Shot => {
  const [la, lo] = ll('cup');
  const C = llv(la, lo, R);
  const {n, east, north} = frameAt(la, lo);
  const p = C.clone().addScaledVector(n, 0.5).addScaledVector(north, -1.9).addScaledVector(east, -0.7);
  const q = C.clone().addScaledVector(n, 0.2).addScaledVector(north, 0.25);
  return {p, q, fov: 30};
};
const llShot = (la: number, lo: number, alt: number, tla: number, tlo: number, trad = R, fov = 32): Shot => ({p: llv(la, lo, R + alt), q: llv(tla, tlo, trad), fov});

const SHOTS: Shot[] = [
  cupShot(),
  llShot(2.5, 42.5, 5.2, 13.5, 42.5),
  llShot(8, 30, 21, 31, 26, R * 0.7, 30),
];

export const CoffeeTest: React.FC = () => {
  const f = useCurrentFrame();
  const s = SHOTS[Math.min(f, SHOTS.length - 1)];
  const dist = s.p.distanceTo(s.q);
  // ضو رئيسي جاي من فوق-يسار الكاميرا
  const dir = s.q.clone().sub(s.p).normalize();
  const left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
  const sun = s.p.clone().addScaledVector(left, dist * 0.9).addScaledVector(new THREE.Vector3(0, 1, 0), dist * 0.8).addScaledVector(dir, -dist * 0.3);
  const [cla, clo] = ll('cup');
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: true}} shadows>
        <BrandBackground />
        <ThermosEnv />
        <GlobeCam p={s.p} q={s.q} fov={s.fov} />
        <ambientLight intensity={0.25} />
        <directionalLight position={sun} intensity={2.6} color="#ffe6cc" />
        <directionalLight position={s.p.clone().addScaledVector(left, -dist)} intensity={0.6} color="#9fd8ff" />
        <Globe atmo={[0, 0.45, 1][f] ?? 1} rim={[0.2, 0.7, 1][f] ?? 1} />
        <Highlight camDist={dist} id="yemen" polys={YEMEN} color="#ff8a3d" op={f === 0 ? 0.55 : 1} lift={f === 0 ? 0 : 0.7} />
        {f === 1 && <Highlight camDist={dist} id="ethiopia" polys={ETHIOPIA} color="#5ad1ff" op={0.9} lift={0.3} />}
        {f === 2 && (
          <>
            <Highlight camDist={dist} id="italy" polys={ITALY} color="#ff4d5e" op={1} lift={0.5} />
            <Highlight camDist={dist} id="turkey" polys={TURKEY} color="#5ad1ff" op={1} draw={0.65} />
            <Arc a={ll('mokha')} b={ll('mecca')} k={1} />
            <Arc a={ll('mecca')} b={ll('cairo')} k={1} />
            <Arc a={ll('cairo')} b={ll('istanbul')} k={1} />
            <Arc a={ll('istanbul')} b={ll('venice')} k={0.7} />
            {(['mokha', 'mecca', 'cairo', 'istanbul'] as const).map((k) => <CityDot key={k} lat={CITY[k][0]} lon={CITY[k][1]} op={1} pulse={0.4} />)}
          </>
        )}
        <OnGlobe lat={cla} lon={clo} scale={0.08}>
          <Cup />
          <group position={[0, 3.1, 0]}><Steam t={2} period={10} n={14} r={1.2} rise={7} op={0.2} size={2.6} /></group>
        </OnGlobe>
        <LockPost focus={[s.q.x, s.q.y, s.q.z]} focusRange={dist * 0.35} bokeh={f === 0 ? 3.5 : 2} bloom={0.8} vignette={0.5} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
