import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {BrandBackground} from '../../three/common';
import {LockPost} from '../lock/post';
import {ThermosEnv} from '../thermos/world';
import {Cup, Steam} from '../thermos/parts';
import {BRAND, H, W} from '../../lib/anim';
import {CoverText, Hi} from '../../components/CoverText';
import {CITY, CityK, R, YEMEN, frameAt, ll, llv} from './geo';
import {Arc, CityDot, Globe, GlobeCam, Highlight, OnGlobe, upFor} from './globe';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

const ROUTE: [CityK, CityK][] = [['mokha', 'mecca'], ['mecca', 'cairo'], ['cairo', 'istanbul'], ['istanbul', 'venice'], ['istanbul', 'vienna'], ['venice', 'paris'], ['paris', 'london']];

/** الكفر: فنجان على اليمن، وخط القهوة طالع منه للشمال على الكرة */
export const CoffeeCover: React.FC = () => {
  const [la, lo] = ll('cup');
  const C = llv(la, lo, R);
  const {n} = frameAt(la, lo);
  const p = llv(3.2, 45.6, R + 3.4);
  const q = llv(18.5, 42.6, R);
  const up = upFor(p, q);
  const dist = p.distanceTo(q);
  const dir = q.clone().sub(p).normalize();
  const left = new THREE.Vector3().crossVectors(up, dir).normalize();
  const sun = p.clone().addScaledVector(left, 4).addScaledVector(up, 4).addScaledVector(dir, -1);
  return (
    <AbsoluteFill style={{background: '#0a0f18', fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: true}} shadows>
        <BrandBackground />
        <ThermosEnv />
        <GlobeCam p={p} q={q} fov={36} up={up} offsetY={120} />
        <ambientLight intensity={0.22} />
        <directionalLight position={sun} intensity={2.8} color="#ffe6cc" />
        <directionalLight position={p.clone().addScaledVector(left, -6)} intensity={0.6} color="#9fd8ff" />
        <Globe atmo={0.35} rim={0.4} />
        <Highlight camDist={dist} id="yemen" polys={YEMEN} color={BRAND.orange} op={0.9} lift={0.6} />
        {ROUTE.map(([a, b], i) => <Arc key={i} a={ll(a)} b={ll(b)} k={1} width={0.018} />)}
        {(['mecca', 'cairo', 'istanbul', 'venice', 'paris'] as const).map((k) => (
          <React.Fragment key={k}>
            <CityDot lat={CITY[k][0]} lon={CITY[k][1]} op={1} size={0.3} />
            <OnGlobe lat={CITY[k][0]} lon={CITY[k][1]} scale={0.03}><Cup /></OnGlobe>
          </React.Fragment>
        ))}
        <OnGlobe lat={la} lon={lo} scale={0.08}>
          <Cup />
          <group position={[0, 3.1, 0]}><Steam t={3.2} period={49.5} cycles={16} n={16} r={1.2} rise={7} op={0.24} size={2.6} /></group>
        </OnGlobe>
        <LockPost focus={[C.x + n.x * 0.15, C.y + n.y * 0.15, C.z + n.z * 0.15]} focusRange={2.4} bokeh={2.2} bloom={0.8} vignette={0.5} />
      </ThreeCanvas>
      <CoverText title={<>مين أكثر شعب<br />يشرب <Hi>قهوة</Hi>؟</>} />
    </AbsoluteFill>
  );
};
