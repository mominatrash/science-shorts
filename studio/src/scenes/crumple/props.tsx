import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {canvasTex, tex} from './office';
import {Car, PAINTS} from './car';
import {Prop} from '../../three/assets';

/*
 * Set dressing for ep33: the small readable things that make a Rick's Clips set dense
 * (pinned sketches, blinds, radiators, paper balls, mugs; grass tufts, pebbles, hydrant, bunting, a joke sign).
 */
const rnd = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

// ---------------- office ----------------
function drawCork(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, H = c.canvas.height, r = rnd(11);
  c.fillStyle = '#b98a55'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { c.fillStyle = r() > 0.5 ? 'rgba(90,55,25,0.35)' : 'rgba(240,200,140,0.3)'; c.fillRect(r() * W, r() * H, 2, 2); }
  c.strokeStyle = '#6b4424'; c.lineWidth = 18; c.strokeRect(9, 9, W - 18, H - 18);
  const sketch = (x: number, y: number, w: number, h: number, rot: number, paper: string, kind: number) => {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-w / 2 + 6, -h / 2 + 8, w, h);
    c.fillStyle = paper; c.fillRect(-w / 2, -h / 2, w, h);
    c.strokeStyle = 'rgba(40,50,80,0.85)'; c.lineWidth = 4; c.lineJoin = 'round';
    if (kind === 0) { // car side
      c.beginPath(); c.moveTo(-w * 0.4, h * 0.15); c.lineTo(-w * 0.38, -h * 0.02); c.lineTo(-w * 0.15, -h * 0.04);
      c.quadraticCurveTo(-w * 0.05, -h * 0.25, w * 0.12, -h * 0.24); c.lineTo(w * 0.2, -h * 0.04); c.lineTo(w * 0.4, 0); c.lineTo(w * 0.4, h * 0.15); c.closePath(); c.stroke();
      for (const wx of [-0.24, 0.26]) { c.beginPath(); c.arc(w * wx, h * 0.15, w * 0.07, 0, 7); c.stroke(); }
    } else if (kind === 1) { // front view
      c.strokeRect(-w * 0.32, -h * 0.05, w * 0.64, h * 0.25); c.beginPath(); c.moveTo(-w * 0.22, -h * 0.05); c.lineTo(-w * 0.14, -h * 0.28); c.lineTo(w * 0.14, -h * 0.28); c.lineTo(w * 0.22, -h * 0.05); c.stroke();
      for (const s of [-1, 1]) { c.beginPath(); c.arc(s * w * 0.22, h * 0.07, w * 0.06, 0, 7); c.stroke(); }
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * w * 0.03, h * 0.0); c.lineTo(i * w * 0.03, h * 0.14); c.stroke(); }
    } else { // bar chart
      c.beginPath(); c.moveTo(-w * 0.38, -h * 0.35); c.lineTo(-w * 0.38, h * 0.32); c.lineTo(w * 0.4, h * 0.32); c.stroke();
      [0.35, 0.55, 0.4, 0.75].forEach((v, i) => { c.fillStyle = ['#c8392c', '#2f6fb0', '#d9a23a', '#4a8a5a'][i]; c.fillRect(-w * 0.3 + i * w * 0.17, h * 0.32 - v * h * 0.6, w * 0.12, v * h * 0.6); });
    }
    c.fillStyle = '#d8322a'; c.beginPath(); c.arc(0, -h / 2 + 10, 9, 0, 7); c.fill();
    c.restore();
  };
  sketch(W * 0.25, H * 0.32, 300, 210, -0.05, '#f4eedc', 0);
  sketch(W * 0.68, H * 0.28, 240, 200, 0.06, '#e8f0f6', 1);
  sketch(W * 0.3, H * 0.74, 250, 190, 0.04, '#f6f2e4', 2);
  sketch(W * 0.72, H * 0.72, 290, 200, -0.07, '#f4eedc', 0);
  for (const [x, y, col] of [[0.5, 0.52, '#f5d84a'], [0.9, 0.48, '#f29bb0'], [0.1, 0.55, '#9fd6f2']] as const) {
    c.save(); c.translate(W * x, H * y); c.rotate((x - 0.5) * 0.4);
    c.fillStyle = col; c.fillRect(-45, -45, 90, 90); c.strokeStyle = 'rgba(40,40,40,0.6)'; c.lineWidth = 3;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-30, -18 + k * 18); c.lineTo(28, -18 + k * 18); c.stroke(); }
    c.restore();
  }
  c.strokeStyle = '#c8392c'; c.lineWidth = 3; c.beginPath(); c.moveTo(W * 0.25, H * 0.2); c.lineTo(W * 0.68, H * 0.18); c.lineTo(W * 0.72, H * 0.6); c.stroke();
}

function drawCarPainting(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, H = c.canvas.height;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f2b45a'); g.addColorStop(0.6, '#f6d9a0'); g.addColorStop(0.6, '#8a6a4a'); g.addColorStop(1, '#5a4232');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff1c8'; c.beginPath(); c.arc(W * 0.75, H * 0.35, H * 0.12, 0, 7); c.fill();
  c.fillStyle = '#c43a3a'; c.strokeStyle = '#2a1a1a'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(W * 0.15, H * 0.7); c.lineTo(W * 0.17, H * 0.55); c.lineTo(W * 0.35, H * 0.53); c.quadraticCurveTo(W * 0.42, H * 0.38, W * 0.58, H * 0.39);
  c.lineTo(W * 0.66, H * 0.53); c.lineTo(W * 0.86, H * 0.56); c.lineTo(W * 0.86, H * 0.7); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#1d2a36'; for (const wx of [0.3, 0.72]) { c.beginPath(); c.arc(W * wx, H * 0.7, H * 0.07, 0, 7); c.fill(); }
}

function drawRug(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = '#7e3a32'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#e6c27a'; c.lineWidth = 14; c.strokeRect(30, 30, W - 60, H - 60);
  c.strokeStyle = '#2f3f5a'; c.lineWidth = 8; c.strokeRect(60, 60, W - 120, H - 120);
  c.fillStyle = '#e6c27a';
  for (let i = 0; i < 5; i++) { c.save(); c.translate(W * (0.2 + i * 0.15), H / 2); c.rotate(Math.PI / 4); c.fillRect(-26, -26, 52, 52); c.fillStyle = '#2f3f5a'; c.fillRect(-12, -12, 24, 24); c.fillStyle = '#e6c27a'; c.restore(); }
  const r = rnd(5); for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.12})`; c.fillRect(r() * W, r() * H, 2, 2); }
}

const Mug: React.FC<{position: [number, number, number]; col?: string; rot?: number}> = ({position, col = '#f4efe4', rot = 0}) => (
  <group position={position} rotation={[0, rot, 0]}>
    <mesh castShadow position={[0, 0.05, 0]}><cylinderGeometry args={[0.045, 0.04, 0.1, 18]} /><meshStandardMaterial color={col} roughness={0.25} /></mesh>
    <mesh position={[0.05, 0.05, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.025, 0.008, 6, 12]} /><meshStandardMaterial color={col} roughness={0.25} /></mesh>
    <mesh position={[0, 0.095, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.04, 16]} /><meshStandardMaterial color="#4a2a16" roughness={0.1} /></mesh>
  </group>
);

const PaperBall: React.FC<{position: [number, number, number]; s?: number}> = ({position, s = 1}) => (
  <mesh position={position} scale={s} castShadow rotation={[position[0], position[2], 0]}>
    <icosahedronGeometry args={[0.065, 0]} /><meshStandardMaterial color="#f3ecd9" roughness={0.95} flatShading />
  </mesh>
);

export const OfficeDressing: React.FC = () => {
  const cork = useMemo(() => new THREE.MeshStandardMaterial({map: canvasTex('cork', 1024, 680, drawCork), roughness: 0.9}), []);
  const painting = useMemo(() => new THREE.MeshStandardMaterial({map: canvasTex('carpaint', 512, 360, drawCarPainting), roughness: 0.6}), []);
  const rug = useMemo(() => new THREE.MeshStandardMaterial({map: canvasTex('rug', 768, 512, drawRug), roughness: 1}), []);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({map: tex('rough_wood_diff.jpg', [2, 1]), color: '#8a5a36', roughness: 0.55}), []);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({color: '#e8e2d2', roughness: 0.4, metalness: 0.3}), []);
  const balls: [number, number, number, number][] = [[-0.9, 0.06, 1.6, 1], [-0.6, 0.05, 1.9, 0.8], [1.2, 0.06, 1.9, 1.1], [3.3, 0.05, 0.6, 0.9], [-1.6, 0.06, 0.4, 1], [0.1, 0.05, -1.2, 0.9], [2.2, 0.06, -0.6, 1], [-3.2, 0.05, -1.8, 1.1]];
  return (
    <group>
      {/* rug under the engineer's corner */}
      <mesh material={rug} rotation={[-Math.PI / 2, 0, 0.08]} position={[1.4, 0.006, 0.9]} receiveShadow><planeGeometry args={[3.0, 2.0]} /></mesh>
      {/* corkboard of pinned sketches + framed car painting on the back wall */}
      <mesh material={cork} position={[0.75, 2.2, -3.95]}><planeGeometry args={[1.5, 1.0]} /></mesh>
      <group position={[-0.95, 2.55, -3.95]}>
        <mesh material={painting} position={[0, 0, 0.03]}><planeGeometry args={[0.62, 0.44]} /></mesh>
        <mesh position={[0, 0, 0]}><boxGeometry args={[0.72, 0.54, 0.04]} /><meshStandardMaterial color="#b88a3a" metalness={0.6} roughness={0.35} /></mesh>
      </group>
      {/* crown moulding */}
      <mesh material={wood} position={[0, 4.3, -3.94]}><boxGeometry args={[16, 0.12, 0.1]} /></mesh>
      {/* sideboard with typewriter, phone and mugs */}
      <group position={[1.75, 0, -3.55]}>
        <mesh material={wood} position={[0, 0.42, 0]} castShadow receiveShadow><boxGeometry args={[1.5, 0.84, 0.55]} /></mesh>
        {[-0.37, 0.37].map((x) => <mesh key={x} position={[x, 0.45, 0.28]}><boxGeometry args={[0.66, 0.7, 0.02]} /><meshStandardMaterial color="#6a4228" roughness={0.6} /></mesh>)}
        {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, 0.55, 0.3]}><sphereGeometry args={[0.025, 10, 8]} /><meshStandardMaterial color="#d9b45a" metalness={1} roughness={0.25} /></mesh>)}
        {/* typewriter */}
        <group position={[-0.25, 0.84, 0.02]}>
          <mesh castShadow position={[0, 0.08, 0]}><boxGeometry args={[0.46, 0.16, 0.36]} /><meshStandardMaterial color="#2c3a36" roughness={0.3} metalness={0.4} /></mesh>
          <mesh position={[0, 0.2, -0.06]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.52, 14]} /><meshStandardMaterial color="#1a1a1a" /></mesh>
          <mesh position={[0, 0.3, -0.08]} rotation={[-0.2, 0, 0]}><planeGeometry args={[0.3, 0.22]} /><meshStandardMaterial color="#f7f3e8" side={THREE.DoubleSide} /></mesh>
          {Array.from({length: 12}, (_, i) => <mesh key={i} position={[-0.17 + (i % 6) * 0.068, 0.17, 0.08 + Math.floor(i / 6) * 0.05]}><cylinderGeometry args={[0.016, 0.016, 0.02, 10]} /><meshStandardMaterial color="#efe8d6" /></mesh>)}
        </group>
        {/* phone */}
        <group position={[0.3, 0.84, 0.0]}>
          <mesh castShadow position={[0, 0.05, 0]}><boxGeometry args={[0.2, 0.1, 0.22]} /><meshStandardMaterial color="#1c1c20" roughness={0.2} /></mesh>
          <mesh position={[0, 0.13, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.025, 0.17, 4, 10]} /><meshStandardMaterial color="#1c1c20" roughness={0.2} /></mesh>
        </group>
        <Mug position={[0.6, 0.84, 0.08]} col="#c8392c" />
        <Mug position={[0.52, 0.84, -0.12]} rot={1.2} />
      </group>
      {/* paper rolls in a stand, and a potted plant */}
      <group position={[-1.35, 0, -3.55]}>
        <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.16, 0.14, 0.6, 18, 1, true]} /><meshStandardMaterial color="#4a5a6a" metalness={0.5} roughness={0.4} side={THREE.DoubleSide} /></mesh>
        {[[0.05, 0.02, 0.1], [-0.06, 0.04, -0.05], [0.02, -0.07, 0.12], [-0.03, 0.06, 0.2]].map(([x, z, r], i) => (
          <mesh key={i} position={[x, 0.55 + i * 0.03, z]} rotation={[r, 0, r * 0.5]} castShadow><cylinderGeometry args={[0.035, 0.035, 0.75, 12]} /><meshStandardMaterial color={['#dfe8f2', '#f3ecd9', '#a9c4e0', '#f3ecd9'][i]} roughness={0.8} /></mesh>
        ))}
      </group>
      <group position={[3.85, 0, -2.6]}>
        <mesh position={[0, 0.22, 0]} castShadow><cylinderGeometry args={[0.22, 0.17, 0.44, 20]} /><meshStandardMaterial color="#b8562f" roughness={0.7} /></mesh>
        {[[0, 0.75, 0, 0.32], [0.18, 0.62, 0.05, 0.22], [-0.17, 0.6, -0.04, 0.24], [0.05, 0.98, -0.05, 0.2]].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} scale={[r, r * 1.2, r]} castShadow><icosahedronGeometry args={[1, 2]} /><meshStandardMaterial color={['#4f8a3c', '#5e9a45', '#467d36', '#6aa84d'][i]} roughness={0.85} /></mesh>
        ))}
      </group>
      {/* model cars on top of the bookshelf */}
      <Car position={[-3.05, 2.0, -3.72]} rotY={0.5} scale={0.09} paint={PAINTS.butter} shadow={false} />
      <Car position={[-2.2, 2.0, -3.72]} rotY={-0.3} scale={0.09} paint={PAINTS.sky} shadow={false} />
      {/* radiators under the windows */}
      {[-2.6, 0, 2.6].map((z) => (
        <group key={z} position={[-4.88, 0, z]}>
          {Array.from({length: 11}, (_, i) => <mesh key={i} material={metal} position={[0, 0.55, -0.5 + i * 0.1]} castShadow><boxGeometry args={[0.1, 0.7, 0.06]} /></mesh>)}
          <mesh material={metal} position={[0, 0.22, 0]}><boxGeometry args={[0.06, 0.05, 1.1]} /></mesh>
        </group>
      ))}
      {balls.map(([x, y, z, s], i) => <PaperBall key={i} position={[x, y, z]} s={s} />)}
    </group>
  );
};

// ---------------- street ----------------
function tuftGeo() {
  const parts: THREE.BufferGeometry[] = [];
  const r = rnd(3);
  for (let i = 0; i < 7; i++) {
    const g = new THREE.ConeGeometry(0.018, 0.16 + r() * 0.1, 4);
    g.translate(0, 0.08, 0);
    g.rotateZ((r() - 0.5) * 0.9); g.rotateX((r() - 0.5) * 0.9);
    g.translate((r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08);
    parts.push(g.toNonIndexed());
  }
  return mergeGeometries(parts);
}

const Scatter: React.FC<{geo: THREE.BufferGeometry; mat: THREE.Material; items: [number, number, number, number, number][]; shadow?: boolean}> = ({geo, mat, items, shadow}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    items.forEach(([x, y, z, s, rot], i) => { e.set(rot * 0.3, rot, rot * 0.2); q.setFromEuler(e); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * (0.7 + 0.3 * Math.abs(Math.sin(rot * 3))), s)); ref.current!.setMatrixAt(i, m); });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [items]);
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} castShadow={shadow} receiveShadow />;
};

function drawJokeSign(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = '#2b3a33'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#d9b45a'; c.lineWidth = 16; c.strokeRect(14, 14, W - 28, H - 28);
  c.direction = 'rtl'; c.fillStyle = '#fff6e0'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `900 ${W * 0.17}px Cairo, sans-serif`; c.fillText('اضربها', W / 2, H * 0.3);
  c.font = `900 ${W * 0.15}px Cairo, sans-serif`; c.fillStyle = '#f2c84a'; c.fillText('وشوف!', W / 2, H * 0.55);
  c.strokeStyle = '#fff6e0'; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(W * 0.3, H * 0.8); c.lineTo(W * 0.7, H * 0.8); c.stroke();
  c.beginPath(); c.moveTo(W * 0.62, H * 0.74); c.lineTo(W * 0.7, H * 0.8); c.lineTo(W * 0.62, H * 0.86); c.stroke();
}

function drawShowroomInside(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, H = c.canvas.height;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a4a5a'); g.addColorStop(0.65, '#6a7a86'); g.addColorStop(0.66, '#8a8478'); g.addColorStop(1, '#5a554c');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const x of [0.25, 0.75]) { const s = c.createRadialGradient(W * x, 0, 4, W * x, H * 0.4, H * 0.6); s.addColorStop(0, 'rgba(255,236,190,0.7)'); s.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = s; c.fillRect(0, 0, W, H); }
  const car = (x: number, col: string) => {
    c.fillStyle = col; c.strokeStyle = 'rgba(20,20,26,0.8)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x - W * 0.2, H * 0.78); c.lineTo(x - W * 0.19, H * 0.66); c.lineTo(x - W * 0.08, H * 0.64); c.quadraticCurveTo(x - W * 0.03, H * 0.52, x + W * 0.06, H * 0.53);
    c.lineTo(x + W * 0.1, H * 0.64); c.lineTo(x + W * 0.2, H * 0.67); c.lineTo(x + W * 0.2, H * 0.78); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#1a1c22'; for (const d of [-0.12, 0.12]) { c.beginPath(); c.arc(x + W * d, H * 0.78, H * 0.06, 0, 7); c.fill(); }
  };
  car(W * 0.3, '#e8c25c'); car(W * 0.74, '#6fa7d8');
  const r = c.createLinearGradient(0, 0, W, H); r.addColorStop(0, 'rgba(255,255,255,0.35)'); r.addColorStop(0.35, 'rgba(255,255,255,0)'); r.addColorStop(0.55, 'rgba(255,255,255,0.18)'); r.addColorStop(0.6, 'rgba(255,255,255,0)');
  c.fillStyle = r; c.fillRect(0, 0, W, H);
}
export const showroomTex = () => canvasTex('showin', 512, 384, drawShowroomInside);

export const Hydrant: React.FC<{position: [number, number, number]}> = ({position}) => (
  // scanned cast-iron hydrant (Poly Haven CC0, the clean one of the pair), real 0.8 m tall
  <Prop url="assets/fire_hydrant/fire_hydrant_1k.gltf" skip="_aged$" size={0.8} position={position} />
);
/** galvanised street bins (Poly Haven CC0): the clean can without its loose lid */
export const TrashCan: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <Prop url="assets/metal_trash_can/metal_trash_can_1k.gltf" skip="rust|lid" size={0.91} position={position} rotation={[0, rotY, 0]} />
);

export const Mailbox: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.28, 0]} castShadow><boxGeometry args={[0.06, 0.56, 0.06]} /><meshStandardMaterial color="#2f3a4a" /></mesh>
    <mesh position={[0, 0.78, 0]} castShadow><boxGeometry args={[0.42, 0.45, 0.36]} /><meshPhysicalMaterial color="#2f5fa8" roughness={0.35} clearcoat={0.6} /></mesh>
    <mesh position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.18, 0.18, 0.42, 20, 1, false, 0, Math.PI]} /><meshPhysicalMaterial color="#2f5fa8" roughness={0.35} clearcoat={0.6} /></mesh>
    <mesh position={[0, 0.88, 0.185]}><boxGeometry args={[0.24, 0.04, 0.01]} /><meshStandardMaterial color="#1a1a1a" /></mesh>
  </group>
);

export const Planter: React.FC<{position: [number, number, number]}> = ({position}) => {
  const r = rnd(Math.round(position[0] * 100) + 777);
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow><boxGeometry args={[1.3, 0.5, 0.45]} /><meshStandardMaterial map={tex('rough_wood_diff.jpg', [2, 1])} color="#8a5a36" /></mesh>
      {Array.from({length: 14}, (_, i) => (
        <mesh key={i} position={[-0.55 + i * 0.085, 0.58 + r() * 0.12, (r() - 0.5) * 0.25]} castShadow>
          <icosahedronGeometry args={[0.06 + r() * 0.03, 1]} /><meshStandardMaterial color={i % 3 === 0 ? '#e8463a' : i % 3 === 1 ? '#f2c84a' : '#4f8a3c'} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
};

const Bunting: React.FC<{from: [number, number, number]; to: [number, number, number]; n: number; sag?: number}> = ({from, to, n, sag = 0.35}) => {
  const cols = ['#d8352a', '#f6ead0', '#2f6fb0', '#f2c84a'];
  const flag = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, 0, -0.3, 0], 3)); g.computeVertexNormals(); return g; }, []);
  const pts = Array.from({length: n + 1}, (_, i) => { const k = i / n; return new THREE.Vector3(...from).lerp(new THREE.Vector3(...to), k).add(new THREE.Vector3(0, -sag * 4 * k * (1 - k), 0)); });
  const line = useMemo(() => new THREE.CatmullRomCurve3(pts), [pts.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      <mesh><tubeGeometry args={[line, 40, 0.008, 4, false]} /><meshStandardMaterial color="#3a3030" /></mesh>
      {pts.slice(0, -1).map((p, i) => <mesh key={i} geometry={flag} position={[p.x + 0.12, p.y - 0.005, p.z]} castShadow><meshStandardMaterial color={cols[i % 4]} side={THREE.DoubleSide} roughness={0.8} /></mesh>)}
    </group>
  );
};

export const StreetDressing: React.FC = () => {
  const grass = useMemo(() => new THREE.MeshStandardMaterial({color: '#5d9a3e', roughness: 0.9}), []);
  const stone = useMemo(() => new THREE.MeshStandardMaterial({map: tex('concrete_floor_worn_001_diff.jpg', [0.5, 0.5]), color: '#c8baa6', roughness: 1, roughnessMap: tex('concrete_floor_worn_001_rough.jpg', [0.5, 0.5], false), normalMap: tex('concrete_floor_worn_001_nor_gl.jpg', [0.5, 0.5], false), flatShading: true}), []);
  const tg = useMemo(() => tuftGeo(), []);
  const pg = useMemo(() => new THREE.IcosahedronGeometry(0.035, 0), []);
  const gritMat = useMemo(() => new THREE.MeshStandardMaterial({map: tex('concrete_floor_worn_001_diff.jpg', [0.3, 0.3]), color: '#a89c8c', roughness: 1, flatShading: true}), []);
  // a dry plane-tree leaf: lobed outline, lying flat, curled at the tips
  const leafGeo = useMemo(() => {
    const sh = new THREE.Shape(); sh.moveTo(0, -0.045);
    for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + (i / 24) * Math.PI * 2, r = 0.032 * (1 + 0.22 * Math.cos(a * 5)); sh.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.1); }
    const g = new THREE.ShapeGeometry(sh, 4); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, 0.012 * ((p.getX(i) / 0.035) ** 2 + (p.getZ(i) / 0.04) ** 2));
    g.computeVertexNormals(); return g;
  }, []);
  const leafMat = useMemo(() => new THREE.MeshStandardMaterial({color: '#8a5a2e', roughness: 0.85, side: THREE.DoubleSide, map: tex('bark_brown_02_diff.jpg', [2, 2])}), []);
  const {tufts, pebbles, grit, leaves} = useMemo(() => {
    const r = rnd(42);
    const tufts: [number, number, number, number, number][] = [];
    const pebbles: [number, number, number, number, number][] = [];
    // tree pits, the kerb line and along the facade
    for (const [cx, cz] of [[-6.5, -6.5], [7.5, -6.8], [-18, -3.2]]) for (let i = 0; i < 9; i++) tufts.push([cx + (r() - 0.5) * 1.1, 0.12, cz + (r() - 0.5) * 1.1, 0.8 + r() * 0.7, r() * 6]);
    for (let i = 0; i < 26; i++) tufts.push([-9 + r() * 18, 0.12, 1.43 + r() * 0.06, 0.5 + r() * 0.5, r() * 6]);
    for (let i = 0; i < 18; i++) tufts.push([-7 + r() * 14, 0.12, -8.35 + r() * 0.1, 0.6 + r() * 0.5, r() * 6]);
    for (let i = 0; i < 90; i++) pebbles.push([-9 + r() * 18, 0.01, 1.76 + r() * 0.25, 0.5 + r() * 1.2, r() * 6]);
    for (const [cx, cz] of [[-6.5, -6.5], [7.5, -6.8]]) for (let i = 0; i < 20; i++) pebbles.push([cx + (r() - 0.5) * 1.2, 0.125, cz + (r() - 0.5) * 1.2, 0.6 + r(), r() * 6]);
    // grit, chips and a few dry leaves where the lens goes down to the ground by the showroom car's front wheel
    // (user, Dec 10: up close the ground must look real), thicker toward the kerb and the car's tyre line
    const grit: [number, number, number, number, number][] = [], leaves: [number, number, number, number, number][] = [];
    for (let i = 0; i < 420; i++) {
      const x = -2.4 + r() * 3.2, z = -0.9 + r() * 2.4, big = r() < 0.12;
      grit.push([x, 0.121, z, big ? 0.3 + r() * 0.3 : 0.08 + r() * 0.16, r() * 6]);
    }
    for (let i = 0; i < 14; i++) leaves.push([-2.3 + r() * 3.0, 0.122 + i * 0.0004, -0.7 + r() * 2.1, 0.7 + r() * 0.6, r() * 6]);
    return {tufts, pebbles, grit, leaves};
  }, []);
  const joke = useMemo(() => new THREE.MeshStandardMaterial({map: canvasTex('jokesign', 384, 420, drawJokeSign), roughness: 0.7}), []);
  return (
    <group>
      {/* soil pits under the trees */}
      {[[-6.5, -6.5], [7.5, -6.8], [-18, -3.2]].map(([x, z], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.123, z]} receiveShadow><planeGeometry args={[1.4, 1.4]} /><meshStandardMaterial color="#5a4230" roughness={1} /></mesh>
      ))}
      <Scatter geo={tg} mat={grass} items={tufts} />
      <Scatter geo={pg} mat={stone} items={pebbles} shadow />
      <Scatter geo={pg} mat={gritMat} items={grit} shadow />
      <Scatter geo={leafGeo} mat={leafMat} items={leaves} shadow />
      <TrashCan position={[-4.25, 0.12, -0.2]} rotY={0.4} />
      <TrashCan position={[4.6, 0.12, -0.3]} rotY={-0.9} />
      <Mailbox position={[-3.6, 0.12, 0.85]} />
      <Planter position={[-2.9, 0.12, -8.2]} />
      <Planter position={[2.9, 0.12, -8.2]} />
      {/* A-frame joke board beside the car */}
      <group position={[-2.75, 0.12, -1.75]} rotation={[0, 0.6, 0]}>
        {[-1, 1].map((s) => (
          <group key={s} rotation={[s * 0.22, s < 0 ? Math.PI : 0, 0]}>
            <mesh position={[0, 0.5, 0.0]} castShadow><boxGeometry args={[0.62, 1.0, 0.04]} /><meshStandardMaterial map={tex('rough_wood_diff.jpg', [1, 1])} color="#9a6a3e" /></mesh>
            <mesh material={joke} position={[0, 0.55, 0.022]}><planeGeometry args={[0.52, 0.6]} /></mesh>
          </group>
        ))}
      </group>
      <Bunting from={[-6.8, 3.5, -8.8]} to={[6.8, 3.5, -8.8]} n={30} sag={0.4} />
    </group>
  );
};
