import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import {normalFromTex, roughTex, rnd, speckle} from './pbr';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {img, canvasTex, tex} from './office';
import {Ink} from './ink';
import {StreetDressing, showroomTex} from './props';
import {Prop} from '../../three/assets';
import {useGLB} from '../../three/glb';
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';

/*
 * Sunny 1950s street in front of a car showroom. Road along x, kerb at z = 1.6, pavement z < 1.6,
 * showroom facade at z = -4.5. Sun low from the front-left so figures and cars throw long shadows.
 */
function noiseFill(c: CanvasRenderingContext2D, base: [number, number, number], amp: number, n: number, seed = 1) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = `rgb(${base.join(',')})`; c.fillRect(0, 0, W, H);
  let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const v = (r() - 0.5) * amp;
    c.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`;
    const sz = 1 + r() * 3; c.fillRect(r() * W, r() * H, sz, sz);
  }
}

const hdrCache = new Map<string, Promise<THREE.DataTexture>>();
/**
 * A real 360 photo of an old sunny square (Poly Haven palermo_square, CC0) as the far background only, softly blurred:
 * real buildings and sky over the rooftops of the built street. Lighting still comes from the scene's own lights and env.
 */
/** env: the same photo also lights the scene (real sky fill and real reflections); background=false keeps the scene's own sky */
export const HdriSky: React.FC<{file?: string; blur?: number; intensity?: number; rotation?: number; env?: number; envRot?: number; background?: boolean}> = ({file = 'assets/palermo_square_2k.hdr', blur = 0.06, intensity = 0.75, rotation = 0, env = 0, envRot = 0, background = true}) => {
  const {scene, advance} = useThree();
  const [hold] = useState(() => delayRender('sky ' + file));
  useLayoutEffect(() => {
    const url = staticFile(file);
    let p = hdrCache.get(url);
    if (!p) { p = new HDRLoader().loadAsync(url); hdrCache.set(url, p); }
    p.then((tx) => { tx.mapping = THREE.EquirectangularReflectionMapping; if (background) scene.background = tx; if (env > 0) scene.environment = tx; requestAnimationFrame(() => { advance(performance.now()); continueRender(hold); }); }).catch((e) => cancelRender(e));
    if (background) scene.fog = new THREE.Fog('#c9d9e6', 30, 90);
    return () => { if (background) scene.fog = null; };
  }, [file, scene, hold, background, env, advance]);
  useLayoutEffect(() => {
    if (background) { scene.backgroundBlurriness = blur; scene.backgroundIntensity = intensity; scene.backgroundRotation.set(0, rotation, 0); }
    if (env > 0) { scene.environmentIntensity = env; scene.environmentRotation.set(0, envRot, 0); }
  });
  return null;
};

export const SkyBackground: React.FC = () => {
  const {scene} = useThree();
  const bg = useMemo(() => canvasTex('skybg', 8, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#1f6fd6'); g.addColorStop(0.5, '#4f9ee8'); g.addColorStop(1, '#bfe0f6');
    c.fillStyle = g; c.fillRect(0, 0, 8, 512);
  }), []);
  useLayoutEffect(() => { scene.background = bg; scene.fog = new THREE.Fog('#bcd8ee', 25, 70); return () => { scene.fog = null; }; }, [scene, bg]);
  return null;
};

function lumpy(seed: number) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 4));
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 2.7 + seed * 2) * Math.sin(v.z * 3.3 + seed * 3);
    v.multiplyScalar(1 + 0.12 * n);
    if (v.y < -0.2) v.y = -0.2 + (v.y + 0.2) * 0.25;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export const Clouds: React.FC<{t: number}> = ({t}) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#e6eefc', emissiveIntensity: 0.8, roughness: 1, fog: false}), []);
  const geos = useMemo(() => [lumpy(1), lumpy(2.3), lumpy(4.1)], []);
  const clouds: [number, number, number, number][] = [[-16, 19, -60, 2.6], [4, 23, -70, 3.2], [22, 18, -62, 2.4], [-34, 22, -72, 3], [40, 25, -80, 3.4], [-4, 15, -55, 1.6], [14, 27, -85, 2.2]];
  return (
    <group position={[t * 0.15, 0, 0]}>
      {clouds.map(([x, y, z, s], i) => (
        <group key={i} position={[x, y, z]} scale={s}>
          <mesh geometry={geos[i % 3]} material={mat} scale={[1.6, 0.9, 1]} />
          <mesh geometry={geos[(i + 1) % 3]} material={mat} position={[1.3, -0.2, 0.2]} scale={[1.1, 0.75, 0.9]} />
          <mesh geometry={geos[(i + 2) % 3]} material={mat} position={[-1.4, -0.25, 0.1]} scale={[1.0, 0.65, 0.8]} />
          <mesh geometry={geos[i % 3]} material={mat} position={[0.4, 0.55, -0.2]} scale={[0.9, 0.7, 0.8]} />
        </group>
      ))}
    </group>
  );
};

function drawSiding(c: CanvasRenderingContext2D, col: string) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = col; c.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 32) {
    const g = c.createLinearGradient(0, y, 0, y + 32); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.85, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    c.fillStyle = g; c.fillRect(0, y, W, 32);
  }
  c.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < W; x += 128) c.fillRect(x, 0, 2, H);
}
function drawShopfront(c: CanvasRenderingContext2D, col: string, seed: number) {
  const W = c.canvas.width, H = c.canvas.height;
  drawSiding(c, col);
  // two floors of windows with white frames and shutters, a door and a sign board
  const win = (x: number, y: number, w: number, h: number) => {
    c.fillStyle = '#f4ecd8'; c.fillRect(x - 8, y - 8, w + 16, h + 16);
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#9fc4dc'); g.addColorStop(0.5, '#4f7690'); g.addColorStop(1, '#2e4a5e');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = '#f4ecd8'; c.fillRect(x + w / 2 - 3, y, 6, h); c.fillRect(x, y + h / 2 - 3, w, 6);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(x + 6, y + h * 0.4); c.lineTo(x + w * 0.35, y + 6); c.lineTo(x + w * 0.5, y + 6); c.lineTo(x + 6, y + h * 0.6); c.fill();
  };
  for (const x of [0.12, 0.42, 0.72]) win(W * x, H * 0.12, W * 0.16, H * 0.2);
  win(W * 0.08, H * 0.58, W * 0.3, H * 0.26);
  c.fillStyle = '#5a3a26'; c.fillRect(W * 0.55, H * 0.55, W * 0.17, H * 0.45);
  c.fillStyle = '#d9b45a'; c.beginPath(); c.arc(W * 0.69, H * 0.78, 6, 0, 7); c.fill();
  c.fillStyle = '#f4ecd8'; c.fillRect(0, H * 0.43, W, H * 0.08);
  c.fillStyle = ['#2a2a33', '#7a2a2a', '#2f4a3a'][seed % 3]; c.fillRect(W * 0.05, H * 0.445, W * 0.9, H * 0.05);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, H * 0.985, W, H * 0.015);
}
const Shopfront: React.FC<{position: [number, number, number]; rotY: number; col: string; h: number; seed: number}> = ({position, rotY, col, h, seed}) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({map: canvasTex(`shop${seed}`, 512, 512, (c) => drawShopfront(c, col, seed)), roughness: 0.75}), [col, seed]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, h / 2, -1.5]} castShadow receiveShadow><boxGeometry args={[6, h, 3]} /><meshStandardMaterial color={col} roughness={0.8} /></mesh>
      <mesh material={m} position={[0, h / 2, 0.01]}><planeGeometry args={[6, h]} /></mesh>
      <mesh position={[0, h + 0.15, 0.05]} castShadow><boxGeometry args={[6.3, 0.3, 0.35]} /><meshStandardMaterial color="#f4ecd8" roughness={0.6} /></mesh>
      <mesh position={[0, h * 0.5, 0.5]} rotation={[0.35, 0, 0]} castShadow><boxGeometry args={[6, 0.05, 1.0]} /><meshStandardMaterial color={['#c8392c', '#2f6fb0', '#e0b040'][seed % 3]} roughness={0.8} /></mesh>
    </group>
  );
};
const Pole: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 3, 0]} castShadow><cylinderGeometry args={[0.09, 0.12, 6, 10]} /><meshStandardMaterial map={tex('rough_wood_diff.jpg', [1, 3])} normalMap={tex('rough_wood_nor_gl.jpg', [1, 3], false)} roughnessMap={tex('rough_wood_rough.jpg', [1, 3], false)} normalScale={[1.4, 1.4]} color="#7a5638" /></mesh>
    <mesh position={[0, 5.75, 0]} castShadow><boxGeometry args={[1.5, 0.1, 0.1]} /><meshStandardMaterial color="#5a3e2a" /></mesh>
    {[-0.6, 0, 0.6].map((x) => <mesh key={x} position={[x, 5.85, 0]}><cylinderGeometry args={[0.03, 0.03, 0.1, 8]} /><meshStandardMaterial color="#cfe6e0" roughness={0.2} /></mesh>)}
  </group>
);
const Wires: React.FC<{a: [number, number, number]; b: [number, number, number]}> = ({a, b}) => {
  const curves = useMemo(() => [-0.6, 0, 0.6].map((dx) => {
    const A = new THREE.Vector3(a[0] + dx, a[1], a[2]), B = new THREE.Vector3(b[0] + dx, b[1], b[2]);
    const M = A.clone().lerp(B, 0.5).add(new THREE.Vector3(0, -0.5, 0));
    return new THREE.QuadraticBezierCurve3(A, M, B);
  }), [a[0], a[1], a[2], b[0], b[1], b[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{curves.map((c, i) => <mesh key={i}><tubeGeometry args={[c, 30, 0.012, 4, false]} /><meshStandardMaterial color="#1e1a1c" /></mesh>)}</>;
};

function drawSign(c: CanvasRenderingContext2D, text: string, bg: string, fg: string) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.strokeStyle = fg; c.lineWidth = H * 0.06; c.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84);
  c.direction = 'rtl'; c.fillStyle = fg; c.font = `900 ${H * 0.58}px Cairo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, W / 2, H * 0.56);
}

const LampPost: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 2.0, 0]} castShadow><cylinderGeometry args={[0.06, 0.09, 4, 12]} /><meshStandardMaterial color="#2f4a3a" metalness={0.6} roughness={0.4} /></mesh>
    <mesh position={[0, 4.15, 0]} castShadow><sphereGeometry args={[0.22, 20, 14]} /><meshStandardMaterial color="#fff6dd" emissive="#ffe8b0" emissiveIntensity={0.4} roughness={0.2} /></mesh>
    <mesh position={[0, 3.95, 0]}><cylinderGeometry args={[0.18, 0.12, 0.12, 16]} /><meshStandardMaterial color="#2f4a3a" metalness={0.6} roughness={0.4} /></mesh>
  </group>
);

export const Tree: React.FC<{position: [number, number, number]; s?: number; seed?: number}> = ({position, s = 1, seed = 1}) => {
  const g = useMemo(() => lumpy(seed), [seed]);
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.1, 0.16, 2.2, 10]} /><meshStandardMaterial map={tex('bark_brown_02_diff.jpg', [1, 2])} normalMap={tex('bark_brown_02_nor_gl.jpg', [1, 2], false)} normalScale={[1.5, 1.5]} color="#a08060" roughness={0.95} /></mesh>
      {[[0, 2.9, 0, 1.15], [0.7, 2.5, 0.2, 0.8], [-0.7, 2.55, -0.1, 0.85], [0.1, 3.5, -0.2, 0.75]].map(([x, y, z, r], i) => (
        <mesh key={i} geometry={g} position={[x, y, z]} scale={r} castShadow receiveShadow>
          <meshStandardMaterial color={['#4f8a3c', '#5e9a45', '#467d36', '#6aa84d'][i]} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
};

const KIT = 'assets/modular_urban_apartments_facade/modular_urban_apartments_facade_1k.gltf';
type Part = [name: string, x: number, y: number, z: number];
/** pieces of Poly Haven's modular brick facade kit (CC0), placed by name; each wall module spans x-3..x, faces +z */
const KitPieces: React.FC<{parts: Part[]}> = ({parts}) => {
  const {gltf, hold} = useGLB(staticFile(KIT));
  const {advance} = useThree();
  const released = useRef(false);
  const objs = useMemo(() => {
    if (!gltf) return null;
    return parts.map(([name, x, y, z]) => {
      const src = gltf.scene.getObjectByName(name);
      if (!src) throw new Error('kit piece missing: ' + name);
      const o = src.clone(true);
      o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
      o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      return o;
    });
  }, [gltf, parts]);
  useLayoutEffect(() => {
    if (!objs || released.current) return;
    released.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { advance(performance.now()); continueRender(hold); }));
  });
  return <group>{objs?.map((o, i) => <primitive key={i} object={o} />)}</group>;
};
/** the brick storey over the showroom: a cornice band, five window bays (double / tall sash alternating) and a crown */
const UPPER: Part[] = (() => {
  const xs = [-4.5, -1.5, 1.5, 4.5, 7.5], y0 = 3.69, yw = y0 + 0.2, p: Part[] = [];
  xs.forEach((x, i) => {
    const kind = i % 2 === 0 ? 'centered_double_01' : 'centered_large_01';
    p.push(['cornice_standard_standard_01', x, y0, 0], [`wall_window_${kind}`, x, yw, 0], [`window_${kind}`, x, yw, 0], ['crown_standard_standard_01', x, yw + 3, 0]);
  });
  p.push(['cornice_end_01', -7.5, y0, 0], ['cornice_end_02', 7.5, y0, 0], ['crown_end_01', -7.5, yw + 3, 0], ['crown_end_02', 7.5, yw + 3, 0]);
  return p;
})();

/**
 * Close-up detail for the ground (user, Dec 10: when the camera gets down to the ground it must look real):
 * a second, finer layer of real scanned grit is folded into the slab photo, so a low lens sees pores, grit
 * and worn patches instead of a soft blown-up texture. rep = how many detail tiles per slab tile.
 */
export function withGroundDetail(m: THREE.MeshStandardMaterial, rep: number) {
  const dCol = tex('concrete_floor_worn_001_diff.jpg', [1, 1]), dNor = tex('gravel_floor_02_nor_gl.jpg', [1, 1], false), dRough = tex('concrete_floor_worn_001_rough.jpg', [1, 1], false);
  for (const t of [dCol, dNor, dRough, m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 16;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.dCol = {value: dCol}; sh.uniforms.dNor = {value: dNor}; sh.uniforms.dRough = {value: dRough}; sh.uniforms.dRep = {value: rep};
    sh.fragmentShader = 'uniform sampler2D dCol, dNor, dRough; uniform float dRep;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 dc = texture2D(dCol, vMapUv * dRep).rgb, dc2 = texture2D(dCol, vMapUv * dRep * 0.23 + 0.37).rgb;
        diffuseColor.rgb *= mix(vec3(1.0), dc * 1.9, 0.55) * mix(vec3(1.0), dc2 * 1.8, 0.35);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * (0.75 + 0.5 * texture2D(dRough, vMapUv * dRep).g), 0.0, 1.0);`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;',
        'mapN.xy *= normalScale; mapN.xy += (texture2D(dNor, vNormalMapUv * dRep * 1.7).xy * 2.0 - 1.0) * 0.85;'));
  };
  m.customProgramCacheKey = () => `grounddetail${rep}`;
  return m;
}

export const Street: React.FC<{t: number; real?: boolean}> = ({t, real = true}) => {
  // real scanned worn concrete (concrete_floor_worn_001) for the forecourt slabs, darkened for the road,
  // with gravel relief in the asphalt; joints and cracks are drawn over the photo so the slabs line up
  // real scanned road and pavement (Poly Haven CC0): cracked asphalt_02 on the road, big concrete_pavement slabs on the forecourt
  const asphalt = useMemo(() => new THREE.MeshStandardMaterial({map: tex('asphalt_02_diff.jpg', [20, 2.4]), normalMap: tex('asphalt_02_nor_gl.jpg', [20, 2.4], false),
    roughnessMap: tex('asphalt_02_rough.jpg', [20, 2.4], false), roughness: 1, color: '#d8d8d8'}), []);
  const pave = useMemo(() => withGroundDetail(new THREE.MeshStandardMaterial({map: tex('concrete_pavement_diff.jpg', [15, 2.8]), normalMap: tex('concrete_pavement_nor_gl.jpg', [15, 2.8], false),
    roughnessMap: tex('concrete_pavement_rough.jpg', [15, 2.8], false), roughness: 1, color: '#f2ece2'}), 9), []);
  const brick = useMemo(() => new THREE.MeshStandardMaterial({map: tex('red_brick_diff.jpg', [8, 2.4]), normalMap: tex('red_brick_nor_gl.jpg', [8, 2.4], false),
    roughnessMap: tex('red_brick_rough.jpg', [8, 2.4], false), roughness: 1}), []);
  const plaster = useMemo(() => { const m = new THREE.MeshStandardMaterial({map: canvasTex('siding', 256, 256, (c) => drawSiding(c, '#ecd3a0')), normalMap: tex('rough_wood_nor_gl.jpg', [10, 4], false), normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.7}); m.map!.wrapS = m.map!.wrapT = THREE.RepeatWrapping; m.map!.repeat.set(10, 4); return m; }, []);
  const trim = useMemo(() => new THREE.MeshStandardMaterial({color: '#b8452f', roughness: 0.5}), []);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#bcd6e6', roughness: 0.05, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.5, transparent: true, opacity: 0.28, depthWrite: false}), []);
  const inside = useMemo(() => new THREE.MeshBasicMaterial({map: showroomTex(), toneMapped: false, color: new THREE.Color(0.85, 0.85, 0.85)}), []);
  const sign = useMemo(() => new THREE.MeshStandardMaterial({map: canvasTex('sign1', 1024, 200, (c) => drawSign(c, 'معرض السيارات', '#f6ead0', '#b8322a')), roughness: 0.6}), []);
  const banner = useMemo(() => new THREE.MeshStandardMaterial({map: canvasTex('banner', 1024, 220, (c) => drawSign(c, 'حديد صلب 100%', '#d63a2c', '#fff6e0')), roughness: 0.7, side: THREE.DoubleSide}), []);
  const stripe = useMemo(() => new THREE.MeshStandardMaterial({color: '#f1ead2', roughness: 0.8}), []);
  return (
    <group>
      <mesh material={asphalt} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 5]} receiveShadow><planeGeometry args={[60, 7]} /></mesh>
      {Array.from({length: 10}, (_, i) => <mesh key={i} material={stripe} rotation={[-Math.PI / 2, 0, 0]} position={[-22 + i * 5, 0.005, 5.2]} receiveShadow><planeGeometry args={[2.2, 0.15]} /></mesh>)}
      {/* kerb + pavement + forecourt */}
      <mesh material={pave} position={[0, 0.06, 1.6]} receiveShadow castShadow><boxGeometry args={[60, 0.12, 0.25]} /></mesh>
      <mesh material={pave} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, -4]} receiveShadow><planeGeometry args={[60, 11.2]} /></mesh>
      {/* showroom facade */}
      <group position={[0, 0.12, -9]} scale={[0.8, 0.68, 0.8]}>
        <mesh material={brick} position={[0, 2.6, -0.1]} receiveShadow castShadow><boxGeometry args={[18, 5.2, 0.2]} /></mesh>
        {[-4.6, 0, 4.6].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh material={inside} position={[0, 1.55, -0.03]}><planeGeometry args={[3.6, 2.6]} /></mesh>
            <mesh material={glass} position={[0, 1.55, 0.02]}><planeGeometry args={[3.6, 2.6]} /></mesh>
            <mesh material={trim} position={[0, 2.9, 0.05]} castShadow><boxGeometry args={[3.8, 0.12, 0.12]} /></mesh>
            <mesh material={trim} position={[0, 0.22, 0.05]}><boxGeometry args={[3.8, 0.12, 0.12]} /></mesh>
            {[-1.85, 1.85, 0].map((dx) => <mesh key={dx} material={trim} position={[dx, 1.55, 0.05]}><boxGeometry args={[0.1, 2.7, 0.1]} /></mesh>)}
          </group>
        ))}
        {/* awnings */}
        {[-4.6, 4.6].map((x) => (
          <mesh key={x} position={[x, 3.15, 0.55]} rotation={[0.45, 0, 0]} castShadow>
            <boxGeometry args={[3.8, 0.04, 1.2]} />
            <meshStandardMaterial map={canvasTex('awn', 256, 32, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f4ead2' : '#c8392c'; c.fillRect(i * 16, 0, 16, 32); } })} roughness={0.8} />
          </mesh>
        ))}
        <mesh material={sign} position={[0, 4.0, 0.05]}><planeGeometry args={[5.4, 1.05]} /></mesh>
        <mesh material={banner} position={[0, 3.2, 0.12]}><planeGeometry args={[3.2, 0.69]} /></mesh>
        <mesh material={trim} position={[0, 5.25, 0.05]}><boxGeometry args={[18, 0.2, 0.3]} /></mesh>
      </group>
      <Ink width={0.012}><group position={[0, 0, -9.0]}><KitPieces parts={UPPER} /></group></Ink>
      {/* painted wooden shopfronts on both sides of the showroom, stepping back down the street */}
      {([[-10.2, -9.6, 0.25, '#b8453a', 5.2], [10.4, -9.4, -0.25, '#3f6fa8', 5.8], [-16.5, -8.2, 0.5, '#4f8a6a', 6.4], [16.8, -8.0, -0.5, '#d9a441', 5.0], [-23, -6.5, 0.6, '#8a5aa0', 5.6], [23, -6.5, -0.6, '#c8603a', 6.2]] as [number, number, number, string, number][]).map(([x, z, ry, col, h], i) => (
        <Shopfront key={i} position={[x, 0.12, z]} rotY={ry} col={col} h={h} seed={i} />
      ))}
      <Pole position={[-4.6, 0.12, -7.6]} />
      <Pole position={[5.0, 0.12, -7.4]} />
      <Wires a={[-4.6, 5.85, -7.6]} b={[5.0, 5.85, -7.4]} />
      <Wires a={[-4.6, 5.85, -7.6]} b={[-14, 5.6, -6.5]} />
      <Wires a={[5.0, 5.85, -7.4]} b={[14, 5.6, -6.2]} />
      <Ink width={0.015}>
        <group>
          {/* cast-iron street lamps on the kerb, brass lanterns either side of the showroom sign, a bench on the pavement */}
          <Prop url="assets/street_lamp_01/street_lamp_01_1k.gltf" size={3.87} position={[-5.2, 0.12, 1.2]} />
          <Prop url="assets/street_lamp_01/street_lamp_01_1k.gltf" size={3.87} position={[6.3, 0.12, 1.2]} rotation={[0, 0.4, 0]} />
          {[-1.84, 1.84].map((x) => <Prop key={x} url="assets/street_lamp_02/street_lamp_02_1k.gltf" size={1.67} position={[x, 1.75, -9.0]} />)}
          <Prop url="assets/modular_street_seating/modular_street_seating_1k.gltf" skip="connector|seat_bench|suspended_support_02" size={2.41} axis="x" position={[-7.4, 0.12, 0.7]} />
        </group>
      </Ink>
      <Ink width={0.02}><StreetDressing /></Ink>
      {real ? null : <Clouds t={t} />}
    </group>
  );
};
