import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {Ink} from './ink';
import {carScans, greyMap, tireMaps} from './car';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {tex} from './office';
import {ModernWheel} from './wheels';

/**
 * A present-day car for the last scene: low wedge body extruded from a side profile, a dark glasshouse you can just
 * see into, a floating black roof, LED light strips, two-tone alloy wheels with red calipers.
 * x forward (nose +2.32), same scale as the 1950s Car. crush folds the front (hood tents up, nose shortens); the cabin
 * never moves, which is the point of the scene. airbag 0..1 inflates the steering-wheel bag.
 */
const W = 1.84, BEV = 0.07;
const extrude = (sh: THREE.Shape, depth: number, bev = BEV) => {
  const g = new THREE.ExtrudeGeometry(sh, {depth: depth - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 28});
  g.translate(0, 0, -(depth - 2 * bev) / 2);
  return g;
};
let G: Record<string, THREE.BufferGeometry> | null = null;
const geos = () => {
  if (G) return G;
  // front clip: nose, hood and front fender from the door gap at x = 1.0
  const f = new THREE.Shape();
  f.moveTo(1.0, 0.3); f.lineTo(1.01, 0.3); f.absarc(1.45, 0.3, 0.44, Math.PI, 0, true); f.lineTo(2.18, 0.3);
  f.quadraticCurveTo(2.34, 0.34, 2.33, 0.52); f.quadraticCurveTo(2.33, 0.7, 2.24, 0.76); f.quadraticCurveTo(1.7, 0.86, 1.0, 0.95); f.lineTo(1.0, 0.3);
  // rear body: doors, rear fender, trunk, bumper
  const r = new THREE.Shape();
  r.moveTo(1.0, 0.95); r.lineTo(0.62, 0.99); r.lineTo(-1.6, 1.04); r.quadraticCurveTo(-2.12, 1.04, -2.24, 0.86); r.quadraticCurveTo(-2.3, 0.6, -2.22, 0.32);
  r.lineTo(-1.84, 0.3); r.absarc(-1.4, 0.3, 0.44, Math.PI, 0, true); r.lineTo(1.0, 0.3); r.lineTo(1.0, 0.95);
  // glasshouse: raked screen, short roof, fastback
  const gl = new THREE.Shape();
  gl.moveTo(0.78, 0.97); gl.quadraticCurveTo(0.3, 1.28, -0.12, 1.42); gl.quadraticCurveTo(-0.7, 1.5, -1.15, 1.43); gl.quadraticCurveTo(-1.7, 1.28, -2.0, 1.03); gl.lineTo(0.78, 0.97);
  // floating roof panel
  const rf = new THREE.Shape();
  rf.moveTo(-0.08, 1.42); rf.quadraticCurveTo(-0.7, 1.5, -1.18, 1.43); rf.lineTo(-1.14, 1.4); rf.quadraticCurveTo(-0.7, 1.46, -0.06, 1.39); rf.lineTo(-0.08, 1.42);
  const hood = new THREE.BoxGeometry(0.68, 0.025, 1.5);
  // the front clip keeps its designed side profile, resampled densely (160 points round the outline, 26 steps across)
  // so it can bend like sheet metal; welded so the normals stay smooth as it folds
  const fd = new THREE.Shape(f.getSpacedPoints(160));
  const fx = new THREE.ExtrudeGeometry(fd, {depth: W - 2 * BEV, steps: 26, bevelEnabled: true, bevelSize: BEV, bevelThickness: BEV, bevelSegments: 4});
  fx.translate(0, 0, -(W - 2 * BEV) / 2);
  fx.deleteAttribute('uv'); fx.deleteAttribute('normal');
  const fine = mergeVertices(fx, 1e-4); fx.dispose();
  // simple side-projected UVs so the paint's clear-coat maps have coordinates to sample
  const fp = fine.attributes.position as THREE.BufferAttribute, uv = new Float32Array(fp.count * 2);
  for (let i = 0; i < fp.count; i++) { uv[2 * i] = fp.getX(i) * 0.5 + fp.getZ(i) * 0.25; uv[2 * i + 1] = fp.getY(i) * 0.5; }
  fine.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  fine.computeVertexNormals();
  G = {front: fine, rear: extrude(r, W), glass: extrude(gl, 1.56, 0.1), roof: extrude(rf, 1.5, 0.03), hood,
    tire: new THREE.CylinderGeometry(0.36, 0.36, 0.25, 40, 1, false).rotateX(Math.PI / 2), rim: new THREE.CylinderGeometry(0.255, 0.255, 0.02, 40).rotateX(Math.PI / 2),
    disc: new THREE.CylinderGeometry(0.2, 0.2, 0.02, 32).rotateX(Math.PI / 2)};
  return G;
};

/**
 * Crumple zone, bent like real sheet metal: the clip shortens most at the nose, the hood buckles up into a sharp
 * crease about a third of the way back (and a smaller one near the nose), the fender sides ripple in and out,
 * the nose drops and splays a little, and fine dents break up the panels. Rest shape at k = 0.
 */
function crushPoint(x: number, y: number, z: number, k: number): [number, number, number] {
  if (k <= 0 || x <= 1.0) return [x, y, z];
  const u = Math.min(1, (x - 1.0) / 1.34);
  const nx = 1.0 + 1.34 * (u * (1 - 0.25 * k) - 0.23 * k * u * u);
  const top = Math.max(0, Math.min(1, (y - 0.62) / 0.25)); // hood and upper fender move most
  const across = Math.cos((z / 0.92) * Math.PI * 0.5);
  const tri = (c: number, w: number) => Math.max(0, 1 - Math.abs(u - c) / w);
  const buckle = 0.2 * tri(0.42, 0.26) ** 1.4 + 0.07 * tri(0.8, 0.14);
  const side = Math.min(1, Math.max(0, (Math.abs(z) - 0.6) / 0.32));
  const ripple = Math.sin(u * Math.PI * 4.5 + y * 6) * u;
  const dent = 0.014 * u * Math.sin(x * 19 + z * 7) * Math.sin(y * 23 + z * 13); // smooth dents (a stepped hash made the panels speckle)
  const ny = y + k * (buckle * top * (0.55 + 0.45 * across) - 0.07 * u ** 3 + 0.025 * side * Math.sin(u * 9.5 + y * 11) * u + dent);
  const nz = z + Math.sign(z) * k * (0.05 * side * ripple + 0.05 * u * u) + k * dent * 0.6;
  return [nx, ny, nz];
}
function useCrushedFront(base: THREE.BufferGeometry, k: number) {
  const geo = useMemo(() => base.clone(), [base]);
  useEffect(() => () => geo.dispose(), [geo]);
  useMemo(() => {
    const src = base.attributes.position as THREE.BufferAttribute, dst = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < src.count; i++) {
      const [x, y, z] = crushPoint(src.getX(i), src.getY(i), src.getZ(i), k);
      dst.setXYZ(i, x, y, z);
    }
    dst.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, base, k]);
  return geo;
}

export const ModernCar: React.FC<{position?: [number, number, number]; rotY?: number; crush?: number; airbag?: number; paint?: string}> = ({position = [0, 0, 0], rotY = 0, crush = 0, airbag = 0, paint = '#c9d1d8'}) => {
  const g = geos();
  const m = useMemo(() => {
    const S = carScans();
    return {
      paint: new THREE.MeshPhysicalMaterial({color: paint, metalness: 0.75, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, clearcoatNormalMap: S.peel, clearcoatNormalScale: new THREE.Vector2(0.1, 0.1), envMapIntensity: 1.5}),
      glass: new THREE.MeshPhysicalMaterial({color: '#0f1820', roughness: 0.04, metalness: 0.2, clearcoat: 1, clearcoatRoughnessMap: S.smudge, envMapIntensity: 2.2, transparent: true, opacity: 0.5, depthWrite: false}),
      black: new THREE.MeshPhysicalMaterial({color: '#141619', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, clearcoatNormalMap: S.peel, clearcoatNormalScale: new THREE.Vector2(0.1, 0.1), clearcoatRoughnessMap: S.smudge}),
      plastic: new THREE.MeshStandardMaterial({color: '#1d1f22', roughness: 1, roughnessMap: S.chromeRough, normalMap: tex('leather_white_nor_gl.jpg', [2, 2], false), normalScale: new THREE.Vector2(0.4, 0.4)}),
      led: new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#e8f4ff', emissiveIntensity: 2.2, toneMapped: false}),
      tail: new THREE.MeshStandardMaterial({color: '#b0121a', emissive: '#ff1a22', emissiveIntensity: 1.1}),
      tire: new THREE.MeshStandardMaterial({...tireMaps(), color: '#2a2a2c', roughness: 1, roughnessMap: S.rubber}),
      alloy: new THREE.MeshStandardMaterial({color: '#3a4048', metalness: 0.9, roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [1, 1], false), normalMap: tex('metal_plate_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.15, 0.15)}),
      spoke: new THREE.MeshStandardMaterial({color: '#d9dee3', metalness: 1, roughness: 1, roughnessMap: S.chromeRough, normalMap: S.pits, normalScale: new THREE.Vector2(0.04, 0.04)}),
      caliper: new THREE.MeshStandardMaterial({color: '#c81e24', roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [1, 1], false), normalMap: S.pits, normalScale: new THREE.Vector2(0.3, 0.3)}),
      disc: new THREE.MeshStandardMaterial({color: '#8a8d90', metalness: 0.9, roughness: 0.5, normalMap: S.pits, normalScale: new THREE.Vector2(0.4, 0.4)}),
      seat: new THREE.MeshStandardMaterial({map: greyMap('fabric_leather_02_diff.jpg', [2, 2], 0.6, 0.12), color: '#5a5c64', roughness: 1, roughnessMap: tex('fabric_leather_02_rough.jpg', [2, 2], false), normalMap: tex('fabric_leather_02_nor_gl.jpg', [2, 2], false)}),
      dashSoft: new THREE.MeshStandardMaterial({color: '#26272b', roughness: 1, roughnessMap: tex('leather_white_rough.jpg', [3, 1], false), normalMap: tex('leather_white_nor_gl.jpg', [3, 1], false), normalScale: new THREE.Vector2(0.5, 0.5)}),
      bag: new THREE.MeshStandardMaterial({color: '#f2f0ea', roughness: 1, roughnessMap: tex('fabric_pattern_05_Rough.jpg', [2, 2], false), normalMap: tex('fabric_pattern_05_nor_gl.jpg', [2, 2], false), normalScale: new THREE.Vector2(0.6, 0.6)}),
      hood: new THREE.MeshPhysicalMaterial({color: '#6f7880', metalness: 0.75, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, clearcoatNormalMap: S.peel, clearcoatNormalScale: new THREE.Vector2(0.12, 0.12), clearcoatRoughnessMap: S.smudge, envMapIntensity: 0.7, normalMap: tex('metal_plate_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.25, 0.25)}),
    };
  }, [paint]);
  const k = crush;
  const sx = 1 - 0.48 * k; // the front clip shortens toward the door gap at x = 1.0
  const front = useCrushedFront(g.front, k);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <Ink width={0.03 * 0.45} below={0.62}>
        <mesh geometry={g.rear} material={m.paint} castShadow receiveShadow />
        {/* front clip, shortened and squashed; the bumper sags */}
        <mesh geometry={front} material={m.paint} castShadow receiveShadow />
        <group position={[1.0, 0.3, 0]} scale={[sx, 1 - 0.1 * k, 1 + 0.03 * k]}>
          <mesh material={m.plastic} position={[1.32, 0.18, 0]} rotation={[0, 0, -0.25 * k]}><boxGeometry args={[0.06, 0.15, 1.5]} /></mesh>
          {/* LED headlight blades and the dark grille */}
          {[-1, 1].map((s) => <mesh key={s} material={m.led} position={[1.22, 0.45 - 0.05 * k, s * 0.6]} rotation={[0, -s * 0.25, 0]} scale={[1, 1, 1 - 0.6 * k]} userData={{ink: false}}><boxGeometry args={[0.05, 0.035, 0.42]} /></mesh>)}
          <mesh material={m.black} position={[1.31, 0.02, 0]} userData={{ink: false}}><boxGeometry args={[0.04, 0.14, 0.8]} /></mesh>
        </group>
        <mesh geometry={g.roof} material={m.black} castShadow />
        {/* mirrors, flush handles, door seams */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh material={m.paint} position={[0.62, 1.06, s * 0.98]} scale={[0.6, 0.45, 1]} castShadow><sphereGeometry args={[0.12, 16, 12]} /></mesh>
            {[0.15, -0.85].map((x) => <mesh key={x} material={m.spoke} position={[x, 0.88, s * 0.925]} userData={{ink: false}}><boxGeometry args={[0.16, 0.022, 0.01]} /></mesh>)}
            {[0.98, -0.3, -1.3].map((x) => <mesh key={x} material={m.black} position={[x, 0.66, s * 0.922]} userData={{ink: false}}><boxGeometry args={[0.012, 0.6, 0.006]} /></mesh>)}
            <mesh material={m.plastic} position={[0.0, 0.33, s * 0.9]} userData={{ink: false}}><boxGeometry args={[2.0, 0.06, 0.05]} /></mesh>
          </group>
        ))}
        <mesh material={m.tail} position={[-2.27, 0.88, 0]} userData={{ink: false}}><boxGeometry args={[0.03, 0.04, 1.6]} /></mesh>
        {/* wheels */}
        {[[1.45, true], [-1.4, false]].flatMap(([wx, front]) => [-1, 1].map((s) => {
          const x = front ? 1.0 + ((wx as number) - 1.0) * (1 - 0.15 * k) : (wx as number);
          return (
            <group key={`${wx}${s}`} position={[x, 0.36, s * 0.8]}>
              {/* detailed low-profile tyre, twin-spoke alloy, drilled disc, red caliper (wheels.tsx) */}
              <ModernWheel side={s as 1 | -1} />
            </group>
          );
        }))}
      </Ink>
      {/* glasshouse without ink so the dummy inside reads through it */}
      <mesh geometry={g.glass} material={m.glass} renderOrder={2} userData={{ink: false}} />
      {/* interior: leather-look bucket seat with headrest, soft-touch dash, the wheel and its airbag */}
      <mesh material={m.seat} position={[-0.3, 0.46, 0.38]}><boxGeometry args={[0.52, 0.1, 0.5]} /></mesh>
      <group position={[-0.56 - Math.sin(0.3) * 0.33, 0.5 + Math.cos(0.3) * 0.33, 0.38]} rotation={[0, 0, 0.3]}>
        <mesh material={m.seat}><boxGeometry args={[0.12, 0.66, 0.5]} /></mesh>
        <mesh material={m.seat} position={[0, 0.44, 0]}><boxGeometry args={[0.1, 0.18, 0.28]} /></mesh>
      </group>
      <mesh material={m.dashSoft} position={[0.55, 0.9, 0]}><boxGeometry args={[0.36, 0.16, 1.6]} /></mesh>
      <mesh material={m.plastic} position={[0.31, 0.885, 0.38]} rotation={[0, 0, 1.3]}><cylinderGeometry args={[0.035, 0.04, 0.49, 12]} /></mesh>
      <group position={[0.08, 0.95, 0.38]} rotation={[0, 0, -0.45]}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <mesh material={m.dashSoft}><torusGeometry args={[0.18, 0.02, 12, 40]} /></mesh>
          <mesh material={m.dashSoft} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.075, 0.05, 24]} /></mesh>
          {[Math.PI / 2 + 2.1, Math.PI / 2 - 2.1, -Math.PI / 2].map((a) => <mesh key={a} material={m.dashSoft} rotation={[0, 0, a]} position={[Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0]}><boxGeometry args={[0.12, 0.03, 0.015]} /></mesh>)}
          {airbag > 0.01 && <mesh material={m.bag} position={[0, 0, -0.17 * airbag]} scale={[airbag, airbag, airbag * 0.72]}><sphereGeometry args={[0.26, 28, 18]} /></mesh>}
        </group>
      </group>
    </group>
  );
};
