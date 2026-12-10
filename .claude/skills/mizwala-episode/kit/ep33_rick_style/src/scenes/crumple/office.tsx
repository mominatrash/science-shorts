import React, {useMemo} from 'react';
import * as THREE from 'three';
import {staticFile} from 'remotion';
import {normalFromTex, roughTex} from './pbr';

/*
 * 1950s car-company design office. Floor y = 0, back wall z = -4, windows on the left wall (x = -5),
 * warm low sun streaming in. Engineer's drafting table near (0.6, 0, 0.6).
 */
const texCache = new Map<string, THREE.Texture>();
// Images load at import; the episode holds its first frame until they are in (texReady), so every
// texture is created from a finished image. (A texture that finishes loading after the canvas has drawn
// stays black in a still: Remotion only redraws the canvas when the frame changes.)
const FILES = ['weathered_planks_diff.jpg', 'weathered_planks_nor_gl.jpg', 'white_plaster_02_diff.jpg', 'white_plaster_02_nor_gl.jpg', 'rough_wood_diff.jpg',
  // real CC0 scans (Poly Haven) for every surface: wood, laminate boards, concrete, gravel, bark, rust, fabric, plaster
  'rough_wood_nor_gl.jpg', 'rough_wood_rough.jpg', 'wood_table_diff.jpg', 'wood_table_nor_gl.jpg', 'wood_table_rough.jpg',
  'laminate_floor_02_Diffuse.jpg', 'laminate_floor_02_nor_gl.jpg', 'laminate_floor_02_Rough.jpg',
  'concrete_floor_worn_001_diff.jpg', 'concrete_floor_worn_001_nor_gl.jpg', 'concrete_floor_worn_001_rough.jpg', 'gravel_floor_02_nor_gl.jpg',
  'asphalt_02_diff.jpg', 'asphalt_02_nor_gl.jpg', 'asphalt_02_rough.jpg', 'concrete_pavement_diff.jpg', 'concrete_pavement_nor_gl.jpg', 'concrete_pavement_rough.jpg',
  'red_brick_diff.jpg', 'red_brick_nor_gl.jpg', 'red_brick_rough.jpg',
  'bark_brown_02_diff.jpg', 'bark_brown_02_nor_gl.jpg', 'rust_coarse_01_diff.jpg', 'rust_coarse_01_nor_gl.jpg',
  'fabric_pattern_05_nor_gl.jpg', 'fabric_pattern_05_Rough.jpg', 'painted_plaster_wall_nor_gl.jpg',
  // car interiors and the crash dummy (Poly Haven CC0): leather, jacquard door cloth, carpet, rubber mats, pressed steel
  'leather_red_02_nor_gl.jpg', 'leather_red_02_rough.jpg', 'leather_white_diff.jpg', 'leather_white_nor_gl.jpg', 'leather_white_rough.jpg',
  'fabric_leather_02_diff.jpg', 'fabric_leather_02_nor_gl.jpg', 'fabric_leather_02_rough.jpg',
  'quatrefoil_jacquard_fabric_diff.jpg', 'quatrefoil_jacquard_fabric_nor_gl.jpg', 'quatrefoil_jacquard_fabric_rough.jpg',
  'dirty_carpet_diff.jpg', 'dirty_carpet_nor_gl.jpg', 'dirty_carpet_rough.jpg',
  'rubber_tiles_diff.jpg', 'rubber_tiles_nor_gl.jpg', 'rubber_tiles_rough.jpg',
  'metal_plate_diff.jpg', 'metal_plate_nor_gl.jpg', 'metal_plate_rough.jpg'];
export const img = (f: string) => IMGS.get(f);
const IMGS = new Map<string, HTMLImageElement>();
const loadImg = (f: string) => new Promise((res) => {
  const im = new Image(); im.onload = res; im.onerror = res; im.src = staticFile(`ep33_crumple/pbr/${f}`); IMGS.set(f, im);
});
// scene lettering (signs, posters, sheets) is drawn in Cairo, so the face must be in before any canvas draws
const loadCairo = () => {
  const f = new FontFace('Cairo', `url(${staticFile('fonts/Cairo.ttf')})`, {weight: '200 1000'});
  document.fonts.add(f);
  return f.load().catch(() => null);
};
export const texReady: Promise<unknown> = typeof document === 'undefined' ? Promise.resolve() : Promise.all([...FILES.map(loadImg), loadCairo()]);
export function tex(file: string, rep: [number, number], srgb = true): THREE.Texture {
  const k = `${file}|${rep}|${srgb}`;
  let t = texCache.get(k);
  if (!t) {
    t = new THREE.Texture(IMGS.get(file));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    texCache.set(k, t);
  }
  return t;
}

export function canvasTex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  let t = texCache.get(key);
  if (!t) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d')!);
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    texCache.set(key, t);
  }
  return t;
}

function drawBlinds(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = '#fff4dc'; c.fillRect(0, 0, W, H);
  for (let y = 0; y < H * 0.62; y += 14) {
    const g = c.createLinearGradient(0, y, 0, y + 12); g.addColorStop(0, '#f6ead0'); g.addColorStop(1, '#cdb894');
    c.fillStyle = g; c.fillRect(0, y, W, 10);
  }
  c.strokeStyle = 'rgba(120,100,70,0.7)'; c.lineWidth = 2;
  for (const x of [W * 0.2, W * 0.8]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H * 0.66); c.stroke(); }
}

function drawPlanks(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, H = c.canvas.height;
  let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const tones = ['#9a6236', '#8a5530', '#a86c3c', '#93592f', '#a3683a'];
  const bh = H / 8;
  for (let i = 0; i < 8; i++) {
    const y = i * bh, off = r() * W;
    for (let k = -1; k < 3; k++) {
      const x = off + k * W * 0.55, w = W * 0.55;
      const g = c.createLinearGradient(0, y, 0, y + bh); const base = tones[Math.floor(r() * tones.length)];
      g.addColorStop(0, base); g.addColorStop(1, base); c.fillStyle = g; c.fillRect(x, y, w, bh);
      c.globalAlpha = 0.16; c.strokeStyle = '#6a3a1a'; c.lineWidth = 2;
      for (let q = 0; q < 4; q++) { c.beginPath(); const yy = y + bh * (0.2 + 0.2 * q + (r() - 0.5) * 0.08); c.moveTo(x, yy); c.bezierCurveTo(x + w * 0.3, yy + (r() - 0.5) * 10, x + w * 0.6, yy + (r() - 0.5) * 10, x + w, yy); c.stroke(); }
      if (r() > 0.6) { c.globalAlpha = 0.25; c.fillStyle = '#6a3a1a'; c.beginPath(); c.ellipse(x + w * r(), y + bh * 0.5, 9, 5, 0, 0, 7); c.fill(); }
      c.globalAlpha = 1; c.fillStyle = '#4a2810'; c.fillRect(x - 2, y, 3, bh);
      c.fillStyle = 'rgba(255,230,190,0.25)'; c.fillRect(x + 1, y + 2, w - 3, 2);
    }
    c.fillStyle = '#4a2810'; c.fillRect(0, y, W, 3);
  }
}
function drawWallpaper(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = '#ead7b4'; c.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 64) { c.fillStyle = 'rgba(190,150,100,0.22)'; c.fillRect(x, 0, 22, H); c.fillStyle = 'rgba(255,245,225,0.25)'; c.fillRect(x + 30, 0, 4, H); }
  c.fillStyle = 'rgba(170,120,80,0.28)';
  for (let x = 43; x < W; x += 64) for (let y = 20; y < H; y += 48) { c.beginPath(); c.arc(x + 4, y + ((x / 64) % 2) * 24, 5, 0, 7); c.fill(); }
}
/** blueprint-style drawing of a car side view on a drafting sheet */
function drawSheet(c: CanvasRenderingContext2D, variant: number) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = variant === 2 ? '#2f5f8f' : '#f3ecd9'; c.fillRect(0, 0, W, H);
  const ink = variant === 2 ? 'rgba(230,240,255,0.85)' : 'rgba(40,50,70,0.8)';
  c.strokeStyle = variant === 2 ? 'rgba(230,240,255,0.18)' : 'rgba(60,90,130,0.12)'; c.lineWidth = 1;
  for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y < H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.strokeStyle = ink; c.lineWidth = 4; c.lineJoin = 'round';
  const ox = W * 0.1, oy = H * 0.62, s = W * 0.8;
  c.beginPath();
  c.moveTo(ox, oy); c.lineTo(ox + s * 0.02, oy - s * 0.16); c.lineTo(ox + s * 0.25, oy - s * 0.17);
  c.quadraticCurveTo(ox + s * 0.32, oy - s * 0.31, ox + s * 0.42, oy - s * 0.3); c.lineTo(ox + s * 0.6, oy - s * 0.3);
  c.quadraticCurveTo(ox + s * 0.66, oy - s * 0.22, ox + s * 0.72, oy - s * 0.18); c.lineTo(ox + s * 0.98, oy - s * 0.15);
  c.lineTo(ox + s, oy); c.closePath(); c.stroke();
  for (const wx of [0.2, 0.8]) { c.beginPath(); c.arc(ox + s * wx, oy, s * 0.075, 0, 7); c.stroke(); c.beginPath(); c.arc(ox + s * wx, oy, s * 0.03, 0, 7); c.stroke(); }
  if (variant === 1) {
    // the crumple zones hatched front and back, a strong cage in the middle
    c.strokeStyle = 'rgba(220,70,50,0.9)'; c.lineWidth = 3;
    for (let i = 0; i < 9; i++) { const x = ox + s * (0.78 + i * 0.024); c.beginPath(); c.moveTo(x, oy - s * 0.15); c.lineTo(x + 10, oy - s * 0.02); c.stroke(); }
    for (let i = 0; i < 7; i++) { const x = ox + s * (0.02 + i * 0.024); c.beginPath(); c.moveTo(x, oy - s * 0.15); c.lineTo(x + 10, oy - s * 0.02); c.stroke(); }
    c.strokeStyle = 'rgba(40,110,200,0.9)'; c.lineWidth = 6; c.strokeRect(ox + s * 0.27, oy - s * 0.28, s * 0.42, s * 0.25);
  }
  c.direction = 'rtl'; c.fillStyle = ink; c.font = `bold ${Math.round(W * 0.04)}px Cairo, sans-serif`; c.textAlign = 'right';
  c.fillText(variant === 1 ? 'منطقة تنطعج' : 'نموذج 52', W * 0.95, H * 0.12);
  c.font = `${Math.round(W * 0.028)}px Cairo, sans-serif`;
  c.fillText('مقياس 1:10', W * 0.95, H * 0.93);
}

const DraftTable: React.FC<{position: [number, number, number]; rotY?: number; sheet?: number; lamp?: boolean}> = ({position, rotY = 0, sheet = 0, lamp = true}) => {
  const wood = useMemo(() => new THREE.MeshStandardMaterial({map: tex('rough_wood_diff.jpg', [1, 1]), color: '#c89b6a', roughness: 0.6}), []);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({color: '#5d6672', roughness: 0.35, metalness: 0.8}), []);
  const paper = useMemo(() => new THREE.MeshStandardMaterial({map: canvasTex(`sheet${sheet}`, 768, 512, (c) => drawSheet(c, sheet)), roughness: 0.85}), [sheet]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* tilted board */}
      <group position={[0, 1.02, 0]} rotation={[-0.42, 0, 0]}>
        <mesh material={wood} castShadow receiveShadow><boxGeometry args={[1.5, 0.05, 1.0]} /></mesh>
        <mesh material={paper} position={[0, 0.03, 0.02]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[1.2, 0.8]} /></mesh>
        {/* parallel rule */}
        <mesh material={metal} position={[0, 0.045, 0.32]}><boxGeometry args={[1.45, 0.02, 0.05]} /></mesh>
        {/* pencils + set square */}
        <mesh position={[0.3, 0.05, 0.25]} rotation={[0, 0.3, Math.PI / 2]}><cylinderGeometry args={[0.009, 0.009, 0.2, 6]} /><meshStandardMaterial color="#e8b93a" /></mesh>
        <mesh position={[-0.45, 0.04, -0.1]} rotation={[-Math.PI / 2, 0, 0.4]}><circleGeometry args={[0.14, 3]} /><meshPhysicalMaterial color="#9fd8c8" transparent opacity={0.6} roughness={0.1} /></mesh>
      </group>
      {/* legs */}
      {[-0.65, 0.65].map((x) => (
        <group key={x}>
          <mesh material={metal} position={[x, 0.45, 0.1]} castShadow><boxGeometry args={[0.05, 0.9, 0.05]} /></mesh>
          <mesh material={metal} position={[x, 0.03, 0.1]}><boxGeometry args={[0.08, 0.05, 0.7]} /></mesh>
        </group>
      ))}
      <mesh material={metal} position={[0, 0.35, 0.1]}><boxGeometry args={[1.3, 0.04, 0.04]} /></mesh>
      {lamp && <DeskLamp position={[0.72, 1.25, -0.3]} />}
    </group>
  );
};

const DeskLamp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.3, 0]} rotation={[0, 0, 0.5]}><cylinderGeometry args={[0.012, 0.012, 0.6, 8]} /><meshStandardMaterial color="#2c3138" metalness={0.8} roughness={0.3} /></mesh>
    <group position={[-0.16, 0.56, 0.05]} rotation={[0.3, 0, -0.9]}>
      <mesh><coneGeometry args={[0.14, 0.2, 24, 1, true]} /><meshStandardMaterial color="#2f7a5a" side={THREE.DoubleSide} metalness={0.4} roughness={0.35} /></mesh>
      <mesh position={[0, -0.06, 0]}><sphereGeometry args={[0.05, 12, 8]} /><meshStandardMaterial color="#fff4d8" emissive="#ffd98a" emissiveIntensity={3} /></mesh>
    </group>
    <pointLight position={[-0.2, 0.4, 0.1]} intensity={1.2} distance={2.5} decay={2} color="#ffcf8a" />
  </group>
);

const Shelf: React.FC<{position: [number, number, number]}> = ({position}) => {
  const cols = ['#7a2f2f', '#2f4f7a', '#c99a3a', '#3f6a4a', '#6a4a7a', '#b8562f', '#2f2f3f', '#8a7a5a'];
  const wood = useMemo(() => new THREE.MeshStandardMaterial({map: tex('rough_wood_diff.jpg', [2, 1]), color: '#8a5a36', roughness: 0.6}), []);
  return (
    <group position={position}>
      <mesh material={wood} position={[0, 1.0, 0]} castShadow receiveShadow><boxGeometry args={[1.8, 2.0, 0.05]} /></mesh>
      {[0.3, 0.95, 1.6].map((y, r) => (
        <group key={y}>
          <mesh material={wood} position={[0, y - 0.04, 0.17]} receiveShadow><boxGeometry args={[1.8, 0.04, 0.34]} /></mesh>
          {Array.from({length: 13}, (_, i) => {
            const h = 0.28 + ((i * 7 + r * 3) % 5) * 0.035;
            return <mesh key={i} position={[-0.8 + i * 0.12, y + h / 2 - 0.02, 0.17]} rotation={[0, 0, i === 9 ? 0.25 : 0]} castShadow>
              <boxGeometry args={[0.09, h, 0.26]} /><meshStandardMaterial color={cols[(i + r * 3) % cols.length]} roughness={0.7} />
            </mesh>;
          })}
        </group>
      ))}
    </group>
  );
};

function drawPoster(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#b8322a'; c.fillRect(0, 0, W, H * 0.3);
  c.direction = 'rtl'; c.fillStyle = '#fff4e0'; c.font = `900 ${W * 0.13}px Cairo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('قسم التصميم', W / 2, H * 0.15);
  c.fillStyle = '#2a2a33'; c.font = `800 ${W * 0.09}px Cairo, sans-serif`;
  c.fillText('ممنوع التدخين', W / 2, H * 0.48);
  c.fillText('قرب المخططات', W / 2, H * 0.62);
  c.strokeStyle = '#2a2a33'; c.lineWidth = W * 0.02; c.strokeRect(W * 0.04, H * 0.03, W * 0.92, H * 0.94);
}

export const Office: React.FC<{t: number}> = ({t}) => {
  // real scanned oak boards (laminate_floor_02), warmed to the 1950s honey tone, under a satin varnish
  const floor = useMemo(() => new THREE.MeshPhysicalMaterial({map: tex('laminate_floor_02_Diffuse.jpg', [4, 4]), color: '#e8a468',
    normalMap: tex('laminate_floor_02_nor_gl.jpg', [4, 4], false), normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: tex('laminate_floor_02_Rough.jpg', [4, 4], false), roughness: 0.9, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 1.1}), []);
  const wall = useMemo(() => { const m = new THREE.MeshStandardMaterial({map: canvasTex('wallpaper', 512, 512, drawWallpaper), normalMap: tex('painted_plaster_wall_nor_gl.jpg', [6, 2], false), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.85}); m.map!.wrapS = m.map!.wrapT = THREE.RepeatWrapping; m.map!.repeat.set(9, 2.5); return m; }, []);
  const dado = useMemo(() => new THREE.MeshStandardMaterial({map: tex('rough_wood_diff.jpg', [6, 1]), color: '#7a4e2e', roughness: 0.55}), []);
  const frame = useMemo(() => new THREE.MeshStandardMaterial({color: '#f2efe6', roughness: 0.5}), []);
  const poster = useMemo(() => new THREE.MeshStandardMaterial({map: canvasTex('poster', 512, 700, drawPoster), roughness: 0.8}), []);
  return (
    <group>
      <mesh material={floor} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[16, 14]} /></mesh>
      {/* plank ceiling with beams (wide lens sees it) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 4.4, 0]}><planeGeometry args={[16, 14]} /><meshStandardMaterial color="#efe4cf" roughness={0.9} side={THREE.DoubleSide} /></mesh>
      {[-3, -1, 1, 3].map((x) => <mesh key={x} material={dado} position={[x * 1.3, 4.3, 0]} castShadow><boxGeometry args={[0.22, 0.22, 14]} /></mesh>)}
      {/* back wall with wood dado + poster + clock */}
      <mesh material={wall} position={[0, 2.2, -4]} receiveShadow><planeGeometry args={[16, 4.4]} /></mesh>
      <mesh material={dado} position={[0, 0.5, -3.97]} receiveShadow><boxGeometry args={[16, 1.0, 0.05]} /></mesh>
      <mesh material={frame} position={[0, 1.02, -3.94]}><boxGeometry args={[16, 0.05, 0.08]} /></mesh>
      <mesh material={poster} position={[2.6, 2.1, -3.95]}><planeGeometry args={[0.9, 1.23]} /></mesh>
      <Clock position={[-3.9, 2.2, -3.95]} t={t} />
      <Shelf position={[-2.6, 0, -3.8]} />
      {/* left wall with tall windows (light comes through as shafts) */}
      <group position={[-5, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        {[-2.6, 0, 2.6].map((z) => (
          <group key={z} position={[z, 0, 0]}>
            <mesh material={frame} position={[0, 1.95, 0.04]}><boxGeometry args={[1.7, 0.08, 0.1]} /></mesh>
            <mesh material={frame} position={[0, 3.45, 0.04]}><boxGeometry args={[1.7, 0.08, 0.1]} /></mesh>
            <mesh material={frame} position={[0, 2.7, 0.04]}><boxGeometry args={[0.06, 1.5, 0.1]} /></mesh>
            <mesh material={frame} position={[0, 2.7, 0.04]}><boxGeometry args={[1.7, 0.05, 0.1]} /></mesh>
            <mesh position={[0, 2.7, -0.05]}><planeGeometry args={[1.6, 1.4]} /><meshBasicMaterial map={canvasTex('blinds', 256, 256, drawBlinds)} toneMapped={false} /></mesh>
          </group>
        ))}
        {/* wall pieces around the windows */}
        <mesh material={wall} position={[0, 0.98, 0]} receiveShadow><planeGeometry args={[14, 1.95]} /></mesh>
        <mesh material={wall} position={[0, 3.95, 0]}><planeGeometry args={[14, 0.95]} /></mesh>
        {[-3.9, -1.3, 1.3, 3.9].map((z) => <mesh key={z} material={wall} position={[z, 2.7, 0]}><planeGeometry args={[z === -3.9 || z === 3.9 ? 2.2 : 0.9, 1.5]} /></mesh>)}
      </group>
      {/* pendant lamps */}
      {[[-1.5, -1.2], [1.8, -1.5], [0.2, 1.2]].map(([x, z], i) => (
        <group key={i} position={[x, 3.4, z]}>
          <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.008, 0.008, 1.0, 6]} /><meshStandardMaterial color="#222" /></mesh>
          <mesh><sphereGeometry args={[0.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#e8e2cf" side={THREE.DoubleSide} roughness={0.4} /></mesh>
          <mesh position={[0, 0.02, 0]}><sphereGeometry args={[0.08, 12, 8]} /><meshStandardMaterial color="#fff" emissive="#ffe2a8" emissiveIntensity={4} /></mesh>
        </group>
      ))}
      {/* drafting tables */}
      <DraftTable position={[0.55, 0, 0.35]} sheet={1} lamp={false} />
      <DraftTable position={[-2.1, 0, -1.4]} rotY={0.2} sheet={0} lamp={false} />
      <DraftTable position={[2.6, 0, -1.9]} rotY={-0.25} sheet={2} />
      <DraftTable position={[-0.4, 0, -2.7]} sheet={2} lamp={false} />
      {/* filing cabinet + coat rack + bin of crumpled paper */}
      <mesh position={[4.2, 0.7, -3.5]} castShadow receiveShadow><boxGeometry args={[0.6, 1.4, 0.6]} /><meshStandardMaterial color="#6f7f78" metalness={0.5} roughness={0.4} /></mesh>
      {[0.25, 0.65, 1.05].map((y) => <mesh key={y} position={[4.2, y, -3.19]}><boxGeometry args={[0.2, 0.04, 0.03]} /><meshStandardMaterial color="#d8d8d8" metalness={1} roughness={0.2} /></mesh>)}
      <group position={[-4.2, 0, -3.2]}>
        <mesh position={[0, 0.95, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 1.9, 8]} /><meshStandardMaterial color="#4a2e1e" /></mesh>
        <mesh position={[0.12, 1.65, 0]} rotation={[0, 0, -0.3]} castShadow><capsuleGeometry args={[0.13, 0.45, 4, 12]} /><meshStandardMaterial color="#5a6a4a" roughness={0.9} /></mesh>
        <mesh position={[0, 1.95, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.07, 24]} /><meshStandardMaterial color="#3a3028" /></mesh>
      </group>
      <group position={[3.0, 0, 0.1]}>
        <mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.16, 0.13, 0.34, 20, 1, true]} /><meshStandardMaterial color="#8a6a4a" side={THREE.DoubleSide} /></mesh>
        {[[0, 0.36, 0], [0.07, 0.33, 0.05], [-0.06, 0.34, -0.04], [0.25, 0.06, 0.12]].map((p, i) => (
          <mesh key={i} position={p as [number, number, number]} castShadow><icosahedronGeometry args={[0.07, 0]} /><meshStandardMaterial color="#f3ecd9" roughness={0.9} flatShading /></mesh>
        ))}
      </group>
    </group>
  );
};

const Clock: React.FC<{position: [number, number, number]; t: number}> = ({position, t}) => (
  <group position={position}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.25, 0.25, 0.05, 32]} /><meshStandardMaterial color="#f6f2e6" /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.005]}><torusGeometry args={[0.25, 0.025, 8, 32]} /><meshStandardMaterial color="#3a2a22" metalness={0.4} /></mesh>
    <mesh position={[0, 0, 0.03]} rotation={[0, 0, -0.6]}><boxGeometry args={[0.02, 0.15, 0.01]} /><meshStandardMaterial color="#222" /></mesh>
    <mesh position={[0, 0, 0.035]} rotation={[0, 0, -t * 6]}><boxGeometry args={[0.012, 0.21, 0.01]} /><meshStandardMaterial color="#b8322a" /></mesh>
  </group>
);

/** soft volumetric-looking light shafts from the windows + slow dust motes */
export const Shafts: React.FC<{t: number}> = ({t}) => {
  const mat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({map: canvasTex('shaft', 64, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,228,170,0.55)'); g.addColorStop(1, 'rgba(255,228,170,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 256);
      const h = c.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.2, 'rgba(0,0,0,0)'); h.addColorStop(0.8, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = h; c.fillRect(0, 0, 64, 256);
    }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.35});
    return m;
  }, []);
  const motes = useMemo(() => Array.from({length: 70}, (_, i) => {
    const r = (k: number) => { const s = Math.sin(i * 91.7 + k * 13.1) * 4375.5; return s - Math.floor(s); };
    return {x: -4.5 + r(1) * 4, y: 0.6 + r(2) * 2.6, z: -2.5 + r(3) * 5, ph: r(4) * 6, sp: 0.03 + r(5) * 0.05};
  }), []);
  return (
    <group>
      {[-2.6, 0, 2.6].map((z) => (
        <mesh key={z} material={mat} position={[-2.9, 1.5, z + 0.9]} rotation={[0, -0.6, 0.95]} scale={[1.6, 5.2, 1]}><planeGeometry /></mesh>
      ))}
      {motes.map((m, i) => (
        <mesh key={i} position={[m.x + Math.sin(t * 0.4 + m.ph) * 0.15, m.y + ((t * m.sp + m.ph) % 1) * 0.3, m.z]}>
          <sphereGeometry args={[0.008, 6, 4]} /><meshBasicMaterial color="#fff1cf" transparent opacity={0.7} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};
