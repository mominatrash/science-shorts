import React, {useEffect, useLayoutEffect, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender} from 'remotion';
import {tex, texReady} from './office';
import {HdriSky} from './street';
import {Ink} from './ink';
import {ClassicWheel, ModernWheel} from './wheels';
import {Car, PAINTS} from './car';
import {ModernCar} from './modern';
import {Post} from '../../three/common';

/** preview sheet of the two detailed wheels (top: 1950s whitewall, bottom: modern alloy), each in the real street light */
const Look: React.FC<{pos: [number, number, number]; at: [number, number, number]; fov: number}> = ({pos, at, fov}) => {
  const {camera} = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(...pos); c.fov = fov; c.lookAt(...at); c.updateProjectionMatrix();
  }, [camera, pos, at, fov]);
  return null;
};

const Ground: React.FC = () => {
  const mat = React.useMemo(() => new THREE.MeshStandardMaterial({
    map: tex('asphalt_02_diff.jpg', [3, 3]), normalMap: tex('asphalt_02_nor_gl.jpg', [3, 3], false), roughnessMap: tex('asphalt_02_rough.jpg', [3, 3], false), color: '#d8d8d8',
  }), []);
  return <mesh material={mat} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[8, 8]} /></mesh>;
};

const Scene: React.FC<{kind: 'classic' | 'modern'}> = ({kind}) => {
  const R = kind === 'classic' ? 0.4 : 0.36;
  const W = kind === 'classic' ? ClassicWheel : ModernWheel;
  return (
    <ThreeCanvas width={1080} height={960} shadows gl={{antialias: true}} dpr={1}>
      <Look pos={[0.55, 0.62, 1.55]} at={[-0.12, 0.33, 0]} fov={34} />
      <HdriSky env={0.9} envRot={0.4} blur={0.25} intensity={0.8} />
      <hemisphereLight args={['#d6e8ff', '#8a8070', 0.25]} />
      <directionalLight position={[3, 4, 3]} intensity={4} color="#fff0da" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-normalBias={0.02}
        shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2} shadow-camera-bottom={-2} />
      <Ground />
      {/* hero wheel at three-quarters, and a twin behind turned edge-on to show the tread */}
      <Ink width={0.012}>
        <group position={[0, R, 0]} rotation={[0, 0.42, 0]}><W paint="#3fb3a8" /></group>
        <group position={[-0.78, R, -0.75]} rotation={[0, 1.35, 0]}><W paint="#3fb3a8" /></group>
      </Ink>
    </ThreeCanvas>
  );
};

export const WheelPreview: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [hold] = useState(() => delayRender('wheel textures'));
  useEffect(() => { texReady.then(() => { setReady(true); continueRender(hold); }); }, [hold]);
  const label: React.CSSProperties = {position: 'absolute', right: 40, fontFamily: 'Cairo', fontWeight: 800, fontSize: 46, color: '#fff', textShadow: '0 3px 10px rgba(0,0,0,0.6)', direction: 'rtl'};
  return (
    <AbsoluteFill style={{background: '#111'}}>
      {ready && (
        <>
          <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: 960}}><Scene kind="classic" /></div>
          <div style={{position: 'absolute', top: 960, left: 0, width: 1080, height: 960}}><Scene kind="modern" /></div>
          <div style={{...label, top: 30}}>عجل السيارة القديمة</div>
          <div style={{...label, top: 990}}>عجل السيارة الحديثة</div>
        </>
      )}
    </AbsoluteFill>
  );
};

/** close look at both full cars in the street light: view 0 = front three-quarters, 1 = rear three-quarters, 2 = side */
const VIEWS: {pos: [number, number, number]; at: [number, number, number]; fov: number}[] = [
  {pos: [4.6, 1.35, 3.9], at: [0.15, 0.62, 0], fov: 33},
  {pos: [-4.4, 1.5, 3.9], at: [-0.1, 0.62, 0], fov: 33},
  {pos: [0.2, 0.9, 6.4], at: [0.0, 0.62, 0], fov: 34},
  {pos: [6.5, 2.4, 5.6], at: [0.3, 0.6, 0], fov: 36},
];
const CarScene: React.FC<{kind: 'old' | 'new'; view: number; crush?: number}> = ({kind, view, crush = 0}) => {
  const v = VIEWS[view];
  return (
    <ThreeCanvas width={1080} height={960} shadows gl={{antialias: true}} dpr={1}>
      <Look pos={v.pos} at={v.at} fov={v.fov} />
      <HdriSky env={0.75} envRot={0.4} blur={0.25} intensity={0.8} />
      <hemisphereLight args={['#d6e8ff', '#8a8070', 0.25]} />
      <directionalLight position={[5, 6, 4]} intensity={4.5} color="#fff0da" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-normalBias={0.02}
        shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} />
      <Ground />
      {kind === 'old' ? <Car paint={PAINTS.cherry} crush={crush} /> : <ModernCar crush={crush} />}
    </ThreeCanvas>
  );
};
export const CarPreview: React.FC<{view: number; crush?: number}> = ({view, crush = 0}) => {
  const [ready, setReady] = useState(false);
  const [hold] = useState(() => delayRender('car textures'));
  useEffect(() => { texReady.then(() => { setReady(true); continueRender(hold); }); }, [hold]);
  return (
    <AbsoluteFill style={{background: '#111'}}>
      {ready && (
        <>
          <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: 960}}><CarScene kind="old" view={view} crush={crush * 0.4} /></div>
          <div style={{position: 'absolute', top: 960, left: 0, width: 1080, height: 960}}><CarScene kind="new" view={view} crush={crush} /></div>
        </>
      )}
    </AbsoluteFill>
  );
};

/**
 * The teal showroom car's front wheel framed exactly like the wheel preview, but in the street shot's own light
 * (same sun and sky turned with the car, same post look): shows the wheel at preview size as the episode renders it.
 */
export const WheelStreet: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [hold] = useState(() => delayRender('wheel street textures'));
  useEffect(() => { texReady.then(() => { setReady(true); continueRender(hold); }); }, [hold]);
  const turn = 0.42 - -1.12; // this car's yaw minus the showroom car's yaw: light turned by the same amount
  const rot = (x: number, z: number): [number, number] => [x * Math.cos(turn) + z * Math.sin(turn), -x * Math.sin(turn) + z * Math.cos(turn)];
  const [sx, sz] = rot(-8, 9);
  const skyRot = 2 * Math.PI * 0.074 - Math.atan2(9, -8) + turn;
  return (
    <AbsoluteFill style={{background: '#111'}}>
      {ready && (
        <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false}} dpr={1}>
          <Look pos={[2.33, 0.62, 1.61]} at={[1.66, 0.33, 0.06]} fov={52} />
          <HdriSky env={0.55} envRot={skyRot} blur={0.06} intensity={0.75} />
          <hemisphereLight args={['#d6e8ff', '#8a8070', 0.3]} />
          <directionalLight position={[sx, 7.5, sz]} intensity={5.2} color="#fff0da" castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0002} shadow-normalBias={0.025}
            shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-far={60} />
          <Ground />
          <Car rotY={0.42} paint={PAINTS.turquoise} />
          <Post dof={false} ao={0.8} aoRadius={0.8} bloom={0.35} bloomThreshold={1.05} vignette={0.06} sat={-0.08} />
        </ThreeCanvas>
      )}
    </AbsoluteFill>
  );
};
