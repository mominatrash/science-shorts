import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Ink} from '../crumple/ink';
import {canvasTex} from '../crumple/office';
import {PROPS, MX, V3, WY} from './world';
import {Builder} from '../../kit34/builder';

/*
 * The living world of ep34: something always moves behind the story, and every place has its own colours.
 * Birds over both rivers, a tour boat and a red bus in today's London, an army truck beside the platoon.
 * Everything is a pure function of the time t (seconds).
 */
const hsh = (n: number) => { const x = Math.sin(n * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };
const useMats = () => useMemo(() => {
  const m = (color: string, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  return {red: m('#c8202c', 0.35, 0.1), cream: m('#f3ead6'), white: m('#f6f5f0'), navy: m('#23395b'), glass: m('#27425a', 0.15, 0.3), black: m('#1b1b1f', 0.8),
    army: m('#5c6b3c'), canvas: m('#76804f', 0.95), hub: m('#a9a48e'), light: m('#ffe9b0', 0.3), wood: m('#b9783f', 0.8)};
}, []);
type M = ReturnType<typeof useMats>;
const Box: React.FC<{m: THREE.Material; p: V3; s: V3; r?: V3}> = ({m, p, s, r}) => <mesh material={m} position={p} rotation={r} castShadow receiveShadow><boxGeometry args={s} /></mesh>;
const Wheel: React.FC<{m: M; p: V3; r: number}> = ({m, p, r}) => (
  <group position={p} rotation={[Math.PI / 2, 0, 0]}>
    <mesh material={m.black} castShadow><cylinderGeometry args={[r, r, 0.32, 22]} /></mesh>
    <mesh material={m.hub}><cylinderGeometry args={[r * 0.45, r * 0.45, 0.35, 16]} /></mesh>
  </group>
);

/** gulls: two wings that beat, gliding in loose groups along the river */
const wingGeo = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.16, 0, 0, 0.16, 0.5, 0.06, 0.02, 0.5, 0.06, 0.02, 0, 0, 0.16, 1.05, 0, 0.16], 3));
  g.computeVertexNormals(); return g;
})();
export const Birds: React.FC<{t: number; center: V3; n?: number; seed?: number; speed?: number}> = ({t, center, n = 9, seed = 1, speed = 4}) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({color: '#2a2c36', side: THREE.DoubleSide}), []);
  return (
    <>
      {Array.from({length: n}, (_, i) => {
        const a = hsh(seed * 31 + i), b = hsh(seed * 17 + i * 3), c = hsh(seed * 7 + i * 5);
        const x = center[0] + ((a * 70 + t * speed * (0.85 + 0.3 * b)) % 70) - 35, y = center[1] + b * 7 + 0.5 * Math.sin(t * 0.9 + i), z = center[2] + (c - 0.5) * 22;
        const flap = Math.sin(t * (7 + 2 * a) + i * 2) * 0.55 * (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.8 + i * 1.9)));
        return (
          <group key={i} position={[x, y, z]} rotation={[0, -Math.PI / 2 + 0.2 * Math.sin(i), 0]} scale={0.75}>
            <group rotation={[0, 0, flap]}><mesh geometry={wingGeo} material={mat} /></group>
            <group rotation={[0, 0, -flap]} scale={[-1, 1, 1]}><mesh geometry={wingGeo} material={mat} /></group>
          </group>
        );
      })}
    </>
  );
};

/** a tour boat going slowly up the river, with its wake */
const Boat: React.FC<{t: number; m: M}> = ({t, m}) => {
  const hull = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-5.2, -1.25); s.lineTo(3.4, -1.25); s.quadraticCurveTo(5.4, -0.9, 6.4, 0); s.quadraticCurveTo(5.4, 0.9, 3.4, 1.25); s.lineTo(-5.2, 1.25); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 1.0, bevelEnabled: false}); g.rotateX(-Math.PI / 2); return g;
  }, []);
  const wake = useMemo(() => new THREE.MeshBasicMaterial({map: canvasTex('wake34', 256, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.75)'); c.fillStyle = g;
    c.beginPath(); c.moveTo(256, 54); c.lineTo(0, 4); c.lineTo(0, 22); c.lineTo(256, 64); c.lineTo(0, 106); c.lineTo(0, 124); c.lineTo(256, 74); c.fill();
  }), transparent: true, depthWrite: false}), []);
  return (
    <group position={[MX + 34 - (t - 40) * 0.9, WY + 0.04 * Math.sin(t * 1.7), -5.5]} rotation={[0.015 * Math.sin(t * 1.3), Math.PI, 0]}>
      <Ink width={0.04}>
        <mesh geometry={hull} material={m.navy} position={[0, -0.15, 0]} castShadow />
        <Box m={m.red} p={[0.3, 0.92, 0]} s={[11.1, 0.14, 2.56]} />
        <Box m={m.white} p={[-0.6, 1.6, 0]} s={[7.4, 1.3, 2.0]} />
        <Box m={m.cream} p={[-0.6, 2.32, 0]} s={[8.0, 0.14, 2.4]} />
      </Ink>
      {[-3.4, -2.2, -1.0, 0.2, 1.4, 2.4].map((x) => [1, -1].map((s) => <Box key={`${x}${s}`} m={m.glass} p={[x, 1.72, s * 1.01]} s={[0.85, 0.62, 0.03]} />))}
      <mesh material={wake} rotation={[-Math.PI / 2, 0, 0]} position={[-10.2, 0.07, 0]}><planeGeometry args={[11, 4.6]} /></mesh>
    </group>
  );
};

/** the double-decker built with the cartoon kit's Builder (kit34/builder.ts): rounded body and roof, both decks of windows on
 *  both sides, a split windscreen, destination blind, lamps, grille, wheel arches, a door; one mesh per material, inked */
const kitBus = (m: M) => {
  const B = new Builder(), L = 9, H = 3.95, W = 2.42, y0 = 0.5;
  B.box(L, H, W, m.red, 0, y0 + H / 2, 0, 0.42);                              // body, round edged
  B.box(L - 0.1, 0.2, W + 0.04, m.cream, 0, y0 + 2.05, 0, 0.08);              // the cream band between the decks
  B.box(L - 0.5, 0.12, W - 0.3, m.red, 0, y0 + H + 0.04, 0, 0.06);            // roof dome
  for (const sd of [1, -1]) {
    for (let i = 0; i < 6; i++) B.box(1.18, 0.78, 0.06, m.glass, -3.3 + i * 1.36, y0 + 2.92, sd * (W / 2 + 0.005), 0.12);   // upper deck
    for (let i = 0; i < 5; i++) B.box(1.18, 0.82, 0.06, m.glass, -3.3 + i * 1.36, y0 + 1.35, sd * (W / 2 + 0.005), 0.12);   // lower deck
    B.box(L - 0.6, 0.08, 0.05, m.cream, 0, y0 + 0.55, sd * (W / 2 + 0.01), 0.03);                                       // skirt line
    for (const x of [-2.8, 2.9]) { B.cyl(0.62, 0.08, m.black, x, 0.52, sd * (W / 2 + 0.005), [Math.PI / 2, 0, 0], 22);      // wheel arch
      B.cyl(0.52, 0.34, m.black, x, 0.52, sd * (W / 2 - 0.12), [Math.PI / 2, 0, 0], 22);                                    // tyre
      B.cyl(0.24, 0.05, m.hub, x, 0.52, sd * (W / 2 + 0.06), [Math.PI / 2, 0, 0], 16); }                                    // hub
  }
  B.box(0.06, 0.95, 0.95, m.glass, L / 2 + 0.005, y0 + 2.92, -0.55, 0.1); B.box(0.06, 0.95, 0.95, m.glass, L / 2 + 0.005, y0 + 2.92, 0.55, 0.1); // upper front
  B.box(0.06, 1.05, 1.95, m.glass, L / 2 + 0.005, y0 + 1.45, 0, 0.12);       // windscreen
  B.box(0.06, 0.32, 1.3, m.black, L / 2 + 0.01, y0 + 3.7, 0, 0.05);           // destination blind
  B.box(0.04, 0.16, 1.0, m.light, L / 2 + 0.04, y0 + 3.7, 0, 0.03);
  B.box(0.06, 0.32, 0.9, m.black, L / 2 + 0.01, y0 + 0.5, 0, 0.05);           // grille
  for (const z of [-0.85, 0.85]) B.ball(0.14, m.light, L / 2 + 0.02, y0 + 0.62, z, [0.5, 1, 1]);   // lamps
  B.box(1.0, 1.9, 0.05, m.glass, 3.55, y0 + 1.05, W / 2 + 0.01, 0.1);         // door (open platform side)
  return B.done();
};
/** the double-decker on the far bank road */
const Bus: React.FC<{t: number; m: M}> = ({t, m}) => {
  const kb = useMemo(() => kitBus(m), [m]);
  if (PROPS.kit) return <group position={[MX - 46 + (t - 40) * 2.2, 0, -27.5]}><Ink width={0.05}><primitive object={kb} /></Ink></group>;
  return <OldBus t={t} m={m} />;
};
const OldBus: React.FC<{t: number; m: M}> = ({t, m}) => (
  <group position={[MX - 46 + (t - 40) * 2.2, 0, -27.5]}>
    <Ink width={0.05}><Box m={m.red} p={[0, 2.45, 0]} s={[9, 3.9, 2.4]} /></Ink>
    <Box m={m.cream} p={[0, 2.5, 0]} s={[9.04, 0.16, 2.44]} />
    {[3.35, 1.75].map((y) => Array.from({length: 6}, (_, i) => <Box key={`${y}${i}`} m={m.glass} p={[-3.55 + i * 1.42, y, 1.21]} s={[1.2, 0.8, 0.04]} />))}
    {[-2.8, 2.9].map((x) => [1.05, -1.05].map((z) => <Wheel key={`${x}${z}`} m={m} p={[x, 0.52, z]} r={0.52} />))}
  </group>
);

/** the platoon came in this: a canvas-backed army truck parked behind them */
/** the army truck built with the kit's Builder: a rounded cab and bonnet, slatted grille, mudguards with lamps, split windscreen,
 *  a canvas tilt over hoops, bed with planks, bumper and plate, six wheels with hubs; one mesh per material, inked */
const tiltShape = () => { const s = new THREE.Shape(); s.moveTo(-1.15, 0); s.lineTo(-1.15, 1.15); s.quadraticCurveTo(-1.1, 1.75, 0, 1.8); s.quadraticCurveTo(1.1, 1.75, 1.15, 1.15); s.lineTo(1.15, 0); s.closePath(); return s; };
const kitTruck = (m: M) => {
  const B = new Builder(), dark = new THREE.MeshStandardMaterial({color: '#46532c', roughness: 0.7});
  const tilt = new THREE.ExtrudeGeometry(tiltShape(), {depth: 3.9, bevelEnabled: false, curveSegments: 16}); tilt.translate(0, 0, -1.95);
  B.put(tilt, m.canvas, [0, 1.36, -1.3]);                                             // canvas tilt
  const rib = new THREE.ExtrudeGeometry(tiltShape(), {depth: 0.09, bevelEnabled: false, curveSegments: 16}); rib.translate(0, 0, -0.045);
  for (const z of [-3.2, -1.95, -0.65, 0.6]) B.put(rib, dark, [0, 1.34, z], [0, 0, 0], [1.035, 1.03, 1]);   // hoops showing through
  B.box(2.4, 0.6, 4.0, m.army, 0, 1.08, -1.3, 0.08);                                  // bed
  for (const y of [0.92, 1.12, 1.3]) for (const sd of [1, -1]) B.box(0.02, 0.03, 3.9, dark, sd * 1.205, y, -1.3, 0);   // planks
  B.box(2.3, 0.28, 6.9, m.black, 0, 0.72, 0.3, 0.04);                                 // chassis
  B.box(2.3, 1.55, 1.6, m.army, 0, 1.86, 1.65, 0.18);                                 // cab
  B.box(2.38, 0.1, 1.72, dark, 0, 2.66, 1.65, 0.05);                                  // cab roof lip
  for (const sd of [1, -1]) {
    B.box(0.86, 0.6, 0.05, m.glass, sd * 0.47, 2.15, 2.46, 0.06);                     // split windscreen
    B.box(0.05, 0.52, 0.8, m.glass, sd * 1.16, 2.15, 1.75, 0.05);                     // side window
    B.box(0.06, 0.05, 0.2, m.black, sd * 1.17, 1.62, 1.25, 0.02);                     // door handle
    B.box(0.32, 0.06, 0.62, m.black, sd * 1.26, 0.92, 1.6, 0.02);                     // step
    B.box(0.58, 0.12, 1.35, dark, sd * 1.0, 1.12, 2.95, 0.06);                        // mudguard
    B.cyl(0.17, 0.16, dark, sd * 0.97, 1.38, 3.6, [Math.PI / 2, 0, 0], 18);           // lamp
    B.ball(0.13, m.light, sd * 0.97, 1.38, 3.68, [1, 1, 0.45]);
    for (const z of [2.7, -0.6, -2.3]) {
      B.cyl(0.52, 0.36, m.black, sd * 1.05, 0.52, z, [0, 0, Math.PI / 2], 22);        // tyre
      B.cyl(0.25, 0.38, m.hub, sd * 1.05, 0.52, z, [0, 0, Math.PI / 2], 16);          // hub
      B.cyl(0.1, 0.4, dark, sd * 1.05, 0.52, z, [0, 0, Math.PI / 2], 10);
    }
  }
  B.box(1.7, 0.85, 1.35, m.army, 0, 1.36, 3.05, 0.2);                                 // bonnet
  B.box(0.05, 0.04, 1.3, dark, 0, 1.8, 3.05, 0);                                      // bonnet seam
  B.box(1.4, 0.74, 0.06, m.black, 0, 1.3, 3.74, 0.05);                                // grille
  for (let i = 0; i < 7; i++) B.box(0.07, 0.64, 0.04, dark, -0.54 + i * 0.18, 1.3, 3.78, 0);
  B.box(2.5, 0.2, 0.18, m.black, 0, 0.74, 3.86, 0.05);                                // bumper
  B.box(0.56, 0.16, 0.03, m.white, 0, 0.74, 3.96, 0.02);                              // plate
  B.box(2.36, 0.62, 0.06, dark, 0, 1.08, -3.32, 0.04);                                // tailboard
  return B.done();
};
const Truck: React.FC<{p: V3; r: number; m: M}> = ({p, r, m}) => {
  const kt = useMemo(() => kitTruck(m), [m]);
  if (PROPS.kit) return <group position={p} rotation={[0, r, 0]}><Ink width={0.045}><primitive object={kt} /></Ink></group>;
  return <OldTruck p={p} r={r} m={m} />;
};
const OldTruck: React.FC<{p: V3; r: number; m: M}> = ({p, r, m}) => {
  const tilt = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-1.15, 0); s.lineTo(-1.15, 1.15); s.quadraticCurveTo(-1.1, 1.75, 0, 1.8); s.quadraticCurveTo(1.1, 1.75, 1.15, 1.15); s.lineTo(1.15, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 3.9, bevelEnabled: false}); g.translate(0, 0, -1.95); return g;
  }, []);
  return (
    <group position={p} rotation={[0, r, 0]}>
      <Ink width={0.045}>
        <mesh geometry={tilt} material={m.canvas} position={[0, 1.25, -1.3]} castShadow receiveShadow />
        <Box m={m.army} p={[0, 1.05, -1.3]} s={[2.4, 0.5, 4.0]} />
        <Box m={m.army} p={[0, 1.75, 1.65]} s={[2.3, 1.75, 1.6]} />
        <Box m={m.army} p={[0, 1.15, 3.0]} s={[1.9, 0.95, 1.3]} />
        <Box m={m.black} p={[0, 0.72, 3.75]} s={[2.3, 0.26, 0.2]} />
      </Ink>
      <Box m={m.glass} p={[0, 2.1, 2.46]} s={[1.9, 0.72, 0.04]} />
      {Array.from({length: 5}, (_, i) => <Box key={i} m={m.black} p={[-0.48 + i * 0.24, 1.18, 3.66]} s={[0.1, 0.6, 0.03]} />)}
      {[-0.78, 0.78].map((x) => <mesh key={x} material={m.light} position={[x, 1.2, 3.68]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.17, 0.17, 0.08, 18]} /></mesh>)}
      {[2.7, -0.6, -2.3].map((z) => [1.05, -1.05].map((x) => <group key={`${z}${x}`} rotation={[0, Math.PI / 2, 0]}><Wheel m={m} p={[-z, 0.52, x]} r={0.52} /></group>))}
    </group>
  );
};
export const Life: React.FC<{t: number; old: boolean}> = ({t, old}) => {
  const m = useMats();
  if (old) return <><Birds t={t} center={[-4, 11, 34]} seed={3} /><Birds t={t} center={[-14, 9, 0]} seed={8} n={5} /></>;
  return (
    <>
      <Birds t={t} center={[MX, 12, -14]} seed={5} n={10} />
      <Boat t={t} m={m} />
      <Bus t={t} m={m} />
      <Truck p={[MX - 4.6, 0, -27.2]} r={0.42} m={m} />
    </>
  );
};
