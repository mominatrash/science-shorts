import React, {useMemo} from 'react';
import * as THREE from 'three';
import {img, canvasTex, tex} from './office';
import {rnd} from './pbr';
import {Ink} from './ink';
import {Clouds, Tree} from './street';
import {greyMap} from './car';
import {Prop} from '../../three/assets';

const A = (id: string) => `assets/${id}/${id}_1k.gltf`;
/** scanned yard clutter (Poly Haven CC0 models): tyre stacks and oil drums by the barrier, the technicians' tool cart, a chalk A-board at the start */
const Yard: React.FC = () => (
  <Ink width={0.012}>
    <group>
      {([[WALL - 0.35, 4.45, 4], [WALL - 0.35, -4.45, 3], [WALL + 1.0, 4.5, 2]] as [number, number, number][]).map(([x, z, n]) => (
        <group key={`ty${z}${x}`} position={[x, 0, z]}>
          {Array.from({length: n}, (_, i) => <Prop key={i} url={A('old_tyre')} pre={[Math.PI / 2, 0, 0]} size={0.6} axis="x" position={[Math.sin(i * 2.3) * 0.03, i * 0.158, Math.cos(i * 1.7) * 0.03]} rotation={[0, i * 1.3, 0]} />)}
        </group>
      ))}
      {([[WALL - 0.7, -5.25, 0.3], [WALL - 1.42, -5.4, 1.9], [WALL + 1.6, 4.7, 0.8]] as [number, number, number][]).map(([x, z, r]) => <Prop key={`b${x}`} url={A('barrel_03')} size={0.93} position={[x, 0, z]} rotation={[0, r, 0]} />)}
      <group position={[START_X - 1.6, 0, -4.9]} rotation={[0, 0.35, 0]}>
        <Prop url={A('tool_cart')} size={1.28} axis="x" />
        <Prop url={A('metal_toolbox')} size={0.4} axis="x" position={[0.15, 0.96, 0]} rotation={[0, -0.3, 0]} />
      </group>
      <Prop url={A('metal_toolbox')} size={0.4} axis="x" position={[START_X + 0.6, 0, 3.5]} rotation={[0, 0.8, 0]} />
      <Prop url={A('standing_chalkboard_01')} size={1.51} position={[START_X - 1.3, 0, 3.7]} rotation={[0, -0.7, 0]} />
    </group>
  </Ink>
);

/*
 * 1950s crash-test ground. Cars are towed along +x on two lanes (z = ±LANE) into a concrete barrier whose
 * face is at x = WALL. A wooden grandstand runs along z = -7.4 facing the track; a hangar closes the
 * far end behind the start line, open fields and a water tower behind the barrier. Real scans throughout.
 */
export const WALL = 6.0;
export const LANE = 1.45;
export const START_X = -5.2;
export const STAND_Z = -7.4;
/** tier i of the grandstand: [y of the step top, z of its front edge] */
export const tier = (i: number): [number, number] => [0.42 + i * 0.42, STAND_Z - i * 0.75];

function stripes(c: CanvasRenderingContext2D, a: string, b: string, n: number) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = a; c.fillRect(0, 0, W, H);
  c.fillStyle = b;
  for (let i = -n; i < n * 2; i++) { c.beginPath(); c.moveTo(i * (W / n), H); c.lineTo(i * (W / n) + H, 0); c.lineTo(i * (W / n) + H + W / n / 2, 0); c.lineTo(i * (W / n) + W / n / 2, H); c.fill(); }
}
function sign(c: CanvasRenderingContext2D, text: string, bg: string, fg: string, size = 0.5) {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.strokeStyle = fg; c.lineWidth = H * 0.05; c.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H * 0.86);
  c.direction = 'rtl'; c.fillStyle = fg; c.font = `900 ${H * size}px Cairo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, W / 2, H * 0.55);
  // weathering: the real plaster scan multiplied over the paint
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.35; c.drawImage(img('white_plaster_02_diff.jpg')!, 0, 0, W, H);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}

const useMats = () => useMemo(() => {
  const apron = new THREE.MeshStandardMaterial({
    map: canvasTex('tgApron', 1024, 1024, (c) => {
      c.filter = 'sepia(0.25) brightness(1.25) contrast(0.95)';
      c.drawImage(img('concrete_floor_worn_001_diff.jpg')!, 0, 0, 1024, 1024); c.filter = 'none';
      c.strokeStyle = 'rgba(60,52,44,0.55)'; c.lineWidth = 4;
      for (let x = 0; x <= 1024; x += 512) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1024); c.stroke(); }
      for (let y = 0; y <= 1024; y += 512) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); }
      const r = rnd(5);
      for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(40,34,30,${0.08 + r() * 0.12})`; c.beginPath(); c.ellipse(r() * 1024, r() * 1024, 40 + r() * 140, 20 + r() * 50, r() * 3, 0, 7); c.fill(); }
    }),
    normalMap: tex('concrete_floor_worn_001_nor_gl.jpg', [14, 8], false), normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: tex('concrete_floor_worn_001_rough.jpg', [14, 8], false), roughness: 1,
  });
  apron.map!.wrapS = apron.map!.wrapT = THREE.RepeatWrapping; apron.map!.repeat.set(10, 6);
  const grass = new THREE.MeshStandardMaterial({
    map: canvasTex('tgGrass', 512, 512, (c) => {
      c.fillStyle = '#7d9a4e'; c.fillRect(0, 0, 512, 512);
      const r = rnd(3);
      for (let i = 0; i < 5000; i++) { c.fillStyle = r() > 0.5 ? 'rgba(60,90,40,0.5)' : 'rgba(170,180,90,0.35)'; c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 3 + r() * 5); }
    }),
    normalMap: tex('gravel_floor_02_nor_gl.jpg', [30, 30], false), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 1,
  });
  grass.map!.wrapS = grass.map!.wrapT = THREE.RepeatWrapping; grass.map!.repeat.set(30, 30);
  const concrete = new THREE.MeshStandardMaterial({
    map: canvasTex('tgWall', 1024, 512, (c) => {
      c.filter = 'grayscale(0.4) brightness(1.15)';
      c.drawImage(img('concrete_floor_worn_001_diff.jpg')!, 0, 0, 1024, 512); c.filter = 'none';
      // form-work board lines and tie holes of a poured wall
      c.strokeStyle = 'rgba(50,48,46,0.35)'; c.lineWidth = 3;
      for (let y = 64; y < 512; y += 96) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); }
      c.fillStyle = 'rgba(40,38,36,0.6)';
      for (let x = 80; x < 1024; x += 170) for (let y = 110; y < 512; y += 192) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
      // old impact scuffs and rust streaks
      const r = rnd(11);
      for (let i = 0; i < 6; i++) { const g = c.createRadialGradient(0, 0, 2, 0, 0, 50); g.addColorStop(0, 'rgba(30,26,24,0.45)'); g.addColorStop(1, 'rgba(30,26,24,0)'); c.save(); c.translate(150 + r() * 700, 300 + r() * 150); c.scale(1.6, 0.7); c.fillStyle = g; c.fillRect(-60, -60, 120, 120); c.restore(); }
      c.globalAlpha = 0.25; for (let i = 0; i < 8; i++) { const x = r() * 1024; c.drawImage(img('rust_coarse_01_diff.jpg')!, x, 120, 12 + r() * 10, 300); } c.globalAlpha = 1;
    }),
    normalMap: tex('concrete_floor_worn_001_nor_gl.jpg', [3, 1.5], false), normalScale: new THREE.Vector2(1.6, 1.6),
    roughnessMap: tex('concrete_floor_worn_001_rough.jpg', [3, 1.5], false), roughness: 1,
  });
  const hazard = new THREE.MeshStandardMaterial({
    map: canvasTex('tgHaz', 1024, 128, (c) => { stripes(c, '#f2c230', '#1c1a1c', 14); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.5; c.drawImage(img('concrete_floor_worn_001_diff.jpg')!, 0, 0, 1024, 128); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }),
    normalMap: tex('concrete_floor_worn_001_nor_gl.jpg', [3, 0.4], false), roughness: 0.85,
  });
  const planks = new THREE.MeshStandardMaterial({map: tex('weathered_planks_diff.jpg', [3, 0.5]), normalMap: tex('weathered_planks_nor_gl.jpg', [3, 0.5], false), normalScale: new THREE.Vector2(1.3, 1.3), roughness: 0.9, color: '#d8c4a8'});
  const wood = new THREE.MeshStandardMaterial({map: tex('rough_wood_diff.jpg', [1, 2]), normalMap: tex('rough_wood_nor_gl.jpg', [1, 2], false), roughnessMap: tex('rough_wood_rough.jpg', [1, 2], false), color: '#9a7452'});
  const steel = new THREE.MeshStandardMaterial({color: '#4a5560', metalness: 0.75, roughness: 0.45, normalMap: tex('rust_coarse_01_nor_gl.jpg', [1, 3], false), normalScale: new THREE.Vector2(0.4, 0.4)});
  const rust = new THREE.MeshStandardMaterial({map: tex('rust_coarse_01_diff.jpg', [1, 2]), normalMap: tex('rust_coarse_01_nor_gl.jpg', [1, 2], false), roughness: 0.85, metalness: 0.3});
  // road paint laid on the concrete: the scan's grain and stains show through, worn rough
  const paint = new THREE.MeshStandardMaterial({map: greyMap('concrete_floor_worn_001_diff.jpg', [2, 2], 0.88, 0.09), color: '#fffaf0', roughness: 1, roughnessMap: tex('concrete_floor_worn_001_rough.jpg', [2, 2], false), normalMap: tex('concrete_floor_worn_001_nor_gl.jpg', [2, 2], false), polygonOffset: true, polygonOffsetFactor: -2});
  const yellow = new THREE.MeshStandardMaterial({map: greyMap('concrete_floor_worn_001_diff.jpg', [2, 2], 0.88, 0.09), color: '#ffd34a', roughness: 1, roughnessMap: tex('concrete_floor_worn_001_rough.jpg', [2, 2], false), normalMap: tex('concrete_floor_worn_001_nor_gl.jpg', [2, 2], false), polygonOffset: true, polygonOffsetFactor: -2});
  const siding = new THREE.MeshStandardMaterial({
    map: canvasTex('tgHangar', 512, 512, (c) => {
      c.fillStyle = '#c9b38a'; c.fillRect(0, 0, 512, 512);
      for (let x = 0; x < 512; x += 32) { const g = c.createLinearGradient(x, 0, x + 32, 0); g.addColorStop(0, 'rgba(0,0,0,0.18)'); g.addColorStop(0.5, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.18)'); c.fillStyle = g; c.fillRect(x, 0, 32, 512); }
      c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.4; c.drawImage(img('rust_coarse_01_diff.jpg')!, 0, 380, 512, 132); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }),
    normalMap: tex('rust_coarse_01_nor_gl.jpg', [6, 3], false), normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.6, metalness: 0.35,
  });
  siding.map!.wrapS = siding.map!.wrapT = THREE.RepeatWrapping; siding.map!.repeat.set(6, 1);
  const canopy = new THREE.MeshStandardMaterial({map: canvasTex('tgCanopy', 512, 64, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f3ead4' : '#2f6c8f'; c.fillRect(i * 32, 0, 32, 64); } }), normalMap: tex('fabric_pattern_05_nor_gl.jpg', [8, 1], false), roughness: 0.9, side: THREE.DoubleSide});
  // moulded rubber cones with real surface grain and scuffs
  const cone = new THREE.MeshStandardMaterial({color: '#e8612c', roughness: 1, roughnessMap: tex('rubber_tiles_rough.jpg', [1, 1], false), normalMap: tex('leather_white_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.3, 0.3)});
  const white = new THREE.MeshStandardMaterial({map: tex('white_plaster_02_diff.jpg', [1, 1]), color: '#ffffff', roughness: 1, roughnessMap: tex('leather_white_rough.jpg', [1, 1], false), normalMap: tex('leather_white_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.3, 0.3)});
  const cable = new THREE.MeshStandardMaterial({color: '#2a2a2e', metalness: 0.8, roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [4, 1], false), normalMap: tex('rust_coarse_01_nor_gl.jpg', [4, 1], false)});
  const black = new THREE.MeshStandardMaterial({color: '#1c1b1e', metalness: 0.5, roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [1, 1], false), normalMap: tex('metal_plate_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.3, 0.3)});
  const chrome = new THREE.MeshStandardMaterial({color: '#d8dde2', metalness: 1, roughness: 0.6, roughnessMap: tex('metal_plate_rough.jpg', [2, 2], false), normalMap: tex('rust_coarse_01_nor_gl.jpg', [2, 2], false), normalScale: new THREE.Vector2(0.04, 0.04)});
  const lens = new THREE.MeshPhysicalMaterial({color: '#20303a', roughness: 0.05, metalness: 0.2, clearcoat: 1});
  const wallSign = new THREE.MeshStandardMaterial({map: canvasTex('tgSign', 1024, 200, (c) => sign(c, 'ميدان اختبار السلامة', '#f4ead2', '#b03a2c')), roughness: 0.7});
  const barrierSign = new THREE.MeshStandardMaterial({map: canvasTex('tgBarrier', 512, 160, (c) => sign(c, 'حاجز التصادم', '#1c1a1c', '#f2c230', 0.48)), roughness: 0.7});
  const clock = new THREE.MeshStandardMaterial({map: canvasTex('tgClock', 256, 256, (c) => {
    c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill();
    c.strokeStyle = '#1c1a1c'; c.lineWidth = 8; c.stroke();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; c.lineWidth = i % 5 ? 2 : 6; c.beginPath(); c.moveTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); c.lineTo(128 + Math.sin(a) * (i % 5 ? 100 : 90), 128 - Math.cos(a) * (i % 5 ? 100 : 90)); c.stroke(); }
    c.fillStyle = '#b03a2c'; c.font = '900 30px Cairo'; c.textAlign = 'center'; c.fillText('ث', 128, 90);
  }), roughness: 0.5});
  return {apron, grass, concrete, hazard, planks, wood, steel, rust, paint, yellow, siding, canopy, cone, white, cable, black, chrome, lens, wallSign, barrierSign, clock};
}, []);

/** lane paint: side lines, dashed centre, start line, chevrons before the barrier, old skid marks */
const LanePaint: React.FC<{m: ReturnType<typeof useMats>}> = ({m}) => {
  const len = WALL - START_X + 2;
  const cx = (WALL + START_X) / 2 - 1;
  const skid = useMemo(() => new THREE.MeshBasicMaterial({map: canvasTex('tgSkid', 512, 64, (c) => {
    const r = rnd(8);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 512; i += 2) { c.fillStyle = `rgba(20,18,18,${(0.25 + r() * 0.3) * Math.min(1, i / 120)})`; c.fillRect(i, 10 + k * 34 + r() * 3, 3, 12); }
  }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3}), []);
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          {[-0.95, 0.95].map((dz) => <mesh key={dz} material={m.paint} rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.003, s * LANE + dz]} receiveShadow><planeGeometry args={[len, 0.08]} /></mesh>)}
          {Array.from({length: 9}, (_, i) => <mesh key={i} material={m.yellow} rotation={[-Math.PI / 2, 0, 0]} position={[START_X + 0.6 + i * 1.3, 0.003, s * LANE]} receiveShadow><planeGeometry args={[0.6, 0.06]} /></mesh>)}
          {[0, 1, 2].map((i) => (
            <group key={`ch${i}`} position={[WALL - 1.0 - i * 0.55, 0.004, s * LANE]} rotation={[-Math.PI / 2, 0, 0]}>
              <mesh material={m.yellow} position={[0, 0.3, 0]} rotation={[0, 0, -0.75]} receiveShadow><planeGeometry args={[0.5, 0.1]} /></mesh>
              <mesh material={m.yellow} position={[0, -0.3, 0]} rotation={[0, 0, 0.75]} receiveShadow><planeGeometry args={[0.5, 0.1]} /></mesh>
            </group>
          ))}
          <mesh material={skid} rotation={[-Math.PI / 2, 0, 0]} position={[WALL - 2.6, 0.005, s * LANE + 0.05]}><planeGeometry args={[4.5, 1.5]} /></mesh>
        </group>
      ))}
      <mesh material={m.paint} rotation={[-Math.PI / 2, 0, 0]} position={[START_X - 1.9, 0.003, 0]} receiveShadow><planeGeometry args={[0.18, 6.6]} /></mesh>
    </group>
  );
};

/** the poured concrete barrier with a hazard band, steel bumper plate, tow pulleys and its sign */
const Barrier: React.FC<{m: ReturnType<typeof useMats>}> = ({m}) => (
  <group position={[WALL, 0, 0]}>
    <mesh material={m.concrete} position={[0.9, 1.15, 0]} castShadow receiveShadow><boxGeometry args={[1.8, 2.3, 7.8]} /></mesh>
    {/* sloped buttresses behind */}
    {[-3.2, 0, 3.2].map((z) => <mesh key={z} material={m.concrete} position={[2.1, 0.7, z]} rotation={[0, 0, -0.6]} castShadow receiveShadow><boxGeometry args={[1.6, 1.0, 0.5]} /></mesh>)}
    <mesh material={m.hazard} position={[-0.004, 0.62, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow><planeGeometry args={[7.8, 0.55]} /></mesh>
    <mesh material={m.hazard} position={[-0.004, 2.12, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[7.8, 0.26]} /></mesh>
    <mesh material={m.barrierSign} position={[-0.006, 1.42, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.9, 0.6]} /></mesh>
    {/* rusty steel face plates where the cars strike, bolted on */}
    {[-1, 1].map((s) => (
      <group key={s} position={[-0.03, 0.62, s * LANE]}>
        <mesh material={m.rust} castShadow receiveShadow><boxGeometry args={[0.05, 0.75, 1.9]} /></mesh>
        {[-0.3, 0.3].map((y) => [-0.85, -0.3, 0.3, 0.85].map((z) => <mesh key={`${y}${z}`} material={m.steel} position={[-0.03, y, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.03, 8]} /></mesh>))}
        <mesh material={m.steel} position={[-0.06, -0.52, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.08, 16]} /></mesh>
      </group>
    ))}
    {/* steel coping on top */}
    <mesh material={m.steel} position={[0.9, 2.32, 0]} castShadow><boxGeometry args={[1.9, 0.06, 7.9]} /></mesh>
  </group>
);

/** a tow cable along each lane, from a winch at the start to the pulley at the barrier */
const Cables: React.FC<{m: ReturnType<typeof useMats>}> = ({m}) => (
  <group>
    {[-1, 1].map((s) => (
      <group key={s}>
        <mesh material={m.cable} position={[(START_X + WALL) / 2 - 1, 0.02, s * LANE]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.011, 0.011, WALL - START_X + 2, 6]} /></mesh>
        <group position={[START_X - 3.3, 0, s * LANE]}>
          <mesh material={m.steel} position={[0, 0.25, 0]} castShadow><boxGeometry args={[0.6, 0.5, 0.7]} /></mesh>
          <mesh material={m.rust} position={[0.1, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.55, 20]} /></mesh>
          <mesh material={m.black} position={[0.1, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.5, 20]} /></mesh>
        </group>
      </group>
    ))}
  </group>
);

/** wooden grandstand on a steel frame with a striped canopy */
const Grandstand: React.FC<{m: ReturnType<typeof useMats>}> = ({m}) => {
  const X0 = -4.6, X1 = 5.0, W = X1 - X0, cx = (X0 + X1) / 2;
  return (
    <group>
      {[0, 1, 2, 3].map((i) => {
        const [y, z] = tier(i);
        return (
          <group key={i}>
            <mesh material={m.planks} position={[cx, y - 0.04, z - 0.37]} castShadow receiveShadow><boxGeometry args={[W, 0.08, 0.74]} /></mesh>
            <mesh material={m.wood} position={[cx, y - 0.25, z - 0.02]} castShadow receiveShadow><boxGeometry args={[W, 0.42, 0.04]} /></mesh>
          </group>
        );
      })}
      {Array.from({length: 7}, (_, i) => X0 + 0.2 + i * ((W - 0.4) / 6)).map((x) => (
        <group key={x}>
          {[0, 1, 2, 3].map((i) => { const [y, z] = tier(i); return <mesh key={i} material={m.steel} position={[x, y / 2, z - 0.37]} castShadow><boxGeometry args={[0.07, y, 0.07]} /></mesh>; })}
          <mesh material={m.steel} position={[x, 2.5, tier(3)[1] - 0.6]} castShadow><boxGeometry args={[0.08, 3.6, 0.08]} /></mesh>
        </group>
      ))}
      {/* railing along the front */}
      <mesh material={m.white} position={[cx, 0.95, STAND_Z + 0.35]} castShadow><boxGeometry args={[W, 0.05, 0.05]} /></mesh>
      {Array.from({length: 13}, (_, i) => <mesh key={i} material={m.white} position={[X0 + i * (W / 12), 0.48, STAND_Z + 0.35]} castShadow><boxGeometry args={[0.04, 0.95, 0.04]} /></mesh>)}
      {/* canopy */}
      <mesh material={m.canopy} position={[cx, 4.15, tier(2)[1]]} rotation={[0.18, 0, 0]} castShadow><boxGeometry args={[W + 0.6, 0.05, 3.6]} /></mesh>
      {/* back wall boards */}
      <mesh material={m.planks} position={[cx, 1.7, tier(3)[1] - 0.8]} castShadow receiveShadow><boxGeometry args={[W, 3.4, 0.06]} /></mesh>
    </group>
  );
};

/** bunting of little triangular flags on a sagging line */
const Bunting: React.FC<{a: [number, number, number]; b: [number, number, number]; n: number; seed?: number}> = ({a, b, n, seed = 1}) => {
  const cols = ['#c8392c', '#f2c230', '#2f6c8f', '#f4ead2', '#4f8a6a'];
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const r = rnd(seed);
  return (
    <group>
      {Array.from({length: n}, (_, i) => {
        const u = (i + 0.5) / n;
        const p = A.clone().lerp(B, u); p.y -= Math.sin(Math.PI * u) * 0.45;
        return (
          <mesh key={i} position={[p.x, p.y - 0.1, p.z]} rotation={[0, Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2, (r() - 0.5) * 0.2]} castShadow>
            <coneGeometry args={[0.09, 0.22, 3]} />
            <meshStandardMaterial color={cols[i % cols.length]} roughness={0.85} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

/** a 1950s high-speed film camera on a wooden tripod, aimed at the impact point */
export const FilmCamera: React.FC<{position: [number, number, number]; rotY: number; m?: ReturnType<typeof useMats>}> = ({position, rotY}) => {
  const m = useMats();
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {[0, 2.1, 4.2].map((a) => <mesh key={a} material={m.wood} position={[Math.sin(a) * 0.22, 0.6, Math.cos(a) * 0.22]} rotation={[Math.cos(a) * 0.32, 0, -Math.sin(a) * 0.32]} castShadow><cylinderGeometry args={[0.02, 0.025, 1.25, 8]} /></mesh>)}
      <mesh material={m.black} position={[0, 1.27, 0]} castShadow><boxGeometry args={[0.36, 0.26, 0.22]} /></mesh>
      {[-0.1, 0.1].map((x) => <mesh key={x} material={m.black} position={[x, 1.5, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.12, 0.12, 0.06, 24]} /></mesh>)}
      <mesh material={m.chrome} position={[0, 1.27, 0.17]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.06, 0.07, 0.14, 20]} /></mesh>
      <mesh material={m.lens} position={[0, 1.27, 0.245]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.01, 20]} /></mesh>
    </group>
  );
};

/** crash-test dummy, real-ish: moulded body, jointed limbs, yellow/black target decals. Local car coordinates. */
const targetTex = () => canvasTex('dummyTarget', 256, 128, (c) => {
  c.fillStyle = '#f2c230'; c.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 4; k++) { c.fillStyle = '#1c1a1c'; c.beginPath(); c.moveTo(32 + k * 64, 64); c.arc(32 + k * 64, 64, 26, k % 2 ? 0 : Math.PI / 2, (k % 2 ? 0 : Math.PI / 2) + Math.PI / 2); c.fill(); c.beginPath(); c.moveTo(32 + k * 64, 64); c.arc(32 + k * 64, 64, 26, (k % 2 ? Math.PI : Math.PI * 1.5), (k % 2 ? Math.PI : Math.PI * 1.5) + Math.PI / 2); c.fill(); c.strokeStyle = '#1c1a1c'; c.lineWidth = 3; c.beginPath(); c.arc(32 + k * 64, 64, 26, 0, 7); c.stroke(); }
});
/** two-bone IK in a plane: angle of the first bone from +x, and the second bone's angle relative to it */
const ik2 = (tx: number, ty: number, l1: number, l2: number, bend: number): [number, number] => {
  const d = Math.max(1e-3, Math.min(Math.hypot(tx, ty), l1 + l2 - 1e-3));
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const B = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
  return [Math.atan2(ty, tx) + bend * A, -bend * (Math.PI - B)];
};
/**
 * A Hybrid III-style crash dummy at real size (metres), seated. Origin = hip point. Yellow moulded vinyl over steel,
 * black joints, segmented rubber neck, targets on head, chest and knees.
 * lean pitches the upper body forward from its seated recline; hands keep hold of grip (wheel rim, hip frame),
 * feet rest at foot (pedals), solved with two-bone IK so elbows and knees bend the right way.
 */
export const Dummy: React.FC<{position: [number, number, number]; lean?: number; head?: number; s?: number; grip?: [number, number]; foot?: [number, number]; recline?: number}> = ({position, lean = 0, head = 0, s = 1, grip = [0.38, 0.5], foot = [0.68, -0.18], recline = 0.3}) => {
  const mats = useMemo(() => ({
    skin: new THREE.MeshPhysicalMaterial({map: greyMap('leather_white_diff.jpg', [2, 2], 0.92, 0.05), color: '#f6c443', roughness: 1, roughnessMap: tex('leather_white_rough.jpg', [2, 2], false), normalMap: tex('leather_white_nor_gl.jpg', [2, 2], false), normalScale: new THREE.Vector2(0.35, 0.35), clearcoat: 0.45, clearcoatRoughness: 0.4}),
    joint: new THREE.MeshStandardMaterial({color: '#222125', metalness: 0.6, roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [1, 1], false), normalMap: tex('rust_coarse_01_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.25, 0.25)}),
    rubber: new THREE.MeshStandardMaterial({color: '#1b1a1d', roughness: 1, roughnessMap: tex('rubber_tiles_rough.jpg', [1, 1], false), normalMap: tex('leather_white_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.4, 0.4)}),
    bolt: new THREE.MeshStandardMaterial({color: '#c9ced3', metalness: 1, roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [2, 2], false)}),
    target: new THREE.MeshStandardMaterial({map: targetTex(), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2}),
    stripe: new THREE.MeshStandardMaterial({color: '#1c1b1e', roughness: 1, roughnessMap: tex('leather_white_rough.jpg', [1, 1], false), normalMap: tex('leather_white_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.3, 0.3), polygonOffset: true, polygonOffsetFactor: -2}),
  }), []);
  const th = recline - 1.5 * lean; // torso angle (+ = leaning back)
  // hands: wheel rim in the hip frame, seen from the torso
  const SH = 0.5, ARM1 = 0.31, ARM2 = 0.32;
  const lx = grip[0] * Math.cos(th) + grip[1] * Math.sin(th), ly = -grip[0] * Math.sin(th) + grip[1] * Math.cos(th);
  const [a1, a2] = ik2(lx, ly - SH, ARM1, ARM2, -1);
  const [k1, k2] = ik2(foot[0], foot[1], 0.42, 0.44, 1);
  return (
    <group position={position} scale={s}>
      <Ink width={0.008} keep>
        {/* pelvis on the cushion */}
        <mesh material={mats.skin} position={[-0.03, 0.03, 0]} scale={[1.05, 0.72, 1.35]}><sphereGeometry args={[0.13, 24, 16]} /></mesh>
        {/* legs: thighs along the seat, knees up, shins down to the pedals, shoes */}
        {[-1, 1].map((k) => (
          <group key={k} position={[0, 0, k * 0.09]} rotation={[0, 0, k1]}>
            <mesh material={mats.skin} position={[0.21, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[0.062, 0.08, 0.42, 16]} /></mesh>
            <group position={[0.42, 0, 0]} rotation={[0, 0, k2]}>
              <mesh material={mats.joint}><sphereGeometry args={[0.058, 16, 12]} /></mesh>
              <mesh material={mats.target} position={[0, 0.059, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.03, 20]} /></mesh>
              <mesh material={mats.skin} position={[0.22, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[0.042, 0.056, 0.44, 14]} /></mesh>
              <group position={[0.44, 0, 0]} rotation={[0, 0, -(k1 + k2) + 0.35]}>
                <mesh material={mats.rubber} position={[0.08, -0.03, 0]} scale={[1, 0.55, 0.6]}><capsuleGeometry args={[0.06, 0.14, 6, 12]} /></mesh>
              </group>
            </group>
          </group>
        ))}
        {/* the upper body pitches about the hips */}
        <group rotation={[0, 0, th]}>
          <mesh material={mats.joint} position={[0, 0.12, 0]}><cylinderGeometry args={[0.06, 0.07, 0.1, 16]} /></mesh>
          {/* rib cage (wider than deep), chest targets and rib bands */}
          <mesh material={mats.skin} position={[0, 0.34, 0]} scale={[0.85, 1, 1.35]}><capsuleGeometry args={[0.14, 0.17, 10, 24]} /></mesh>
          <mesh material={mats.target} position={[0.12, 0.36, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.035, 24]} /></mesh>
          {[0.25, 0.31, 0.43].map((y) => <mesh key={y} material={mats.stripe} position={[0.119, y, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.26, 0.006]} /></mesh>)}
          {/* segmented rubber neck on a steel cable */}
          {[0.57, 0.6, 0.63].map((y) => <mesh key={y} material={mats.rubber} position={[0, y, 0]}><cylinderGeometry args={[0.045, 0.045, 0.022, 16]} /></mesh>)}
          <group position={[0, 0.64, 0]} rotation={[0, 0, -head]}>
            <mesh material={mats.skin} position={[0.01, 0.12, 0]} scale={[1.05, 1.18, 0.88]}><sphereGeometry args={[0.1, 32, 24]} /></mesh>
            <mesh material={mats.skin} position={[0.045, 0.05, 0]} scale={[1, 0.7, 0.85]}><sphereGeometry args={[0.07, 20, 14]} /></mesh>
            {[-1, 1].map((k) => (
              <group key={k}>
                <mesh material={mats.target} position={[0, 0.13, k * 0.0885]} rotation={[0, k > 0 ? 0 : Math.PI, 0]}><circleGeometry args={[0.035, 24]} /></mesh>
                <mesh material={mats.bolt} position={[-0.02, 0.09, k * 0.087]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.009, 0.009, 0.008, 10]} /></mesh>
              </group>
            ))}
            <mesh material={mats.stripe} position={[0.104, 0.12, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.015, 0.16]} /></mesh>
          </group>
          {/* shoulders, upper arms, elbows, forearms reaching for the wheel, mitten hands */}
          {[-1, 1].map((k) => (
            <group key={k} position={[0, SH, k * 0.2]}>
              <mesh material={mats.joint}><sphereGeometry args={[0.052, 16, 12]} /></mesh>
              <group rotation={[0, 0, a1]}>
                <mesh material={mats.skin} position={[ARM1 / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[0.038, 0.046, ARM1, 14]} /></mesh>
                <group position={[ARM1, 0, 0]} rotation={[0, 0, a2]}>
                  <mesh material={mats.joint}><sphereGeometry args={[0.04, 12, 10]} /></mesh>
                  <mesh material={mats.skin} position={[ARM2 / 2 - 0.02, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[0.03, 0.038, ARM2 - 0.04, 12]} /></mesh>
                  <mesh material={mats.skin} position={[ARM2, 0, -k * 0.01]} scale={[1.3, 0.75, 0.6]}><sphereGeometry args={[0.045, 14, 10]} /></mesh>
                </group>
              </group>
            </group>
          ))}
        </group>
      </Ink>
    </group>
  );
};

/** the whole ground: apron, fields, barrier, lanes, cables, grandstand, hangar, water tower, poles, props */
export const TestGround: React.FC<{t: number; cables?: boolean}> = ({t, cables = true}) => {
  const m = useMats();
  return (
    <group>
      <mesh material={m.apron} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]} receiveShadow><planeGeometry args={[40, 24]} /></mesh>
      <mesh material={m.grass} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><planeGeometry args={[200, 200]} /></mesh>
      <LanePaint m={m} />
      <Barrier m={m} />
      {cables && <Cables m={m} />}
      <Grandstand m={m} />
      <Yard />
      <Bunting a={[-4.6, 4.0, STAND_Z + 0.9]} b={[5.0, 4.0, STAND_Z + 0.9]} n={26} />
      <Bunting a={[WALL + 0.2, 2.6, -3.9]} b={[WALL + 0.2, 2.6, 3.9]} n={18} seed={4} />
      {/* hangar behind the start line, with the ground's name painted on */}
      <group position={[-14, 0, -1]}>
        <mesh material={m.siding} position={[0, 3, 0]} castShadow receiveShadow><boxGeometry args={[1, 6, 18]} /></mesh>
        <mesh material={m.siding} position={[-3, 6.6, 0]} rotation={[0, 0, 0.35]} castShadow><boxGeometry args={[7, 0.2, 18.4]} /></mesh>
        <mesh material={m.wallSign} position={[0.52, 4.6, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[9, 1.75]} /></mesh>
        <mesh material={m.black} position={[0.52, 1.7, -3]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[4.4, 3.4]} /></mesh>
      </group>
      {/* water tower and telegraph poles beyond the barrier */}
      <group position={[22, 0, -9]}>
        {[0, 1, 2, 3].map((i) => <mesh key={i} material={m.steel} position={[Math.cos(i * 1.57 + 0.78) * 1.2, 4, Math.sin(i * 1.57 + 0.78) * 1.2]}><cylinderGeometry args={[0.1, 0.1, 8, 6]} /></mesh>)}
        <mesh material={m.siding} position={[0, 9.3, 0]} castShadow><cylinderGeometry args={[2, 2, 2.8, 24]} /></mesh>
        <mesh material={m.steel} position={[0, 11.2, 0]}><coneGeometry args={[2.2, 1.1, 24]} /></mesh>
      </group>
      {[[12, 6], [12, -6], [20, 10], [-9, 8]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh material={m.wood} position={[0, 3, 0]} castShadow><cylinderGeometry args={[0.1, 0.13, 6, 8]} /></mesh>
          <mesh material={m.wood} position={[0, 5.7, 0]} castShadow><boxGeometry args={[0.1, 0.1, 1.5]} /></mesh>
        </group>
      ))}
      {/* timing clock on a post by the barrier */}
      <group position={[WALL - 1.2, 0, -4.4]}>
        <mesh material={m.wood} position={[0, 1.4, 0]} castShadow><boxGeometry args={[0.14, 2.8, 0.14]} /></mesh>
        <mesh material={m.wood} position={[0, 2.95, 0.02]} castShadow><boxGeometry args={[0.95, 0.95, 0.08]} /></mesh>
        <mesh material={m.clock} position={[0, 2.95, 0.07]}><circleGeometry args={[0.4, 40]} /></mesh>
        <mesh material={m.black} position={[0, 2.95, 0.08]} rotation={[0, 0, -t * 6]}><boxGeometry args={[0.02, 0.34, 0.01]} /></mesh>
      </group>
      {/* traffic cones lining the run-up */}
      <Ink width={0.015}>
        <group>
          {Array.from({length: 7}, (_, i) => [START_X + i * 1.6, 0] as [number, number]).flatMap(([x], i) => [-1, 1].map((s) => (
            <group key={`${i}${s}`} position={[x, 0, s * (LANE + 1.35)]}>
              <mesh material={m.cone} position={[0, 0.2, 0]} castShadow><coneGeometry args={[0.13, 0.4, 16]} /></mesh>
              <mesh material={m.white} position={[0, 0.2, 0]}><cylinderGeometry args={[0.072, 0.093, 0.06, 16, 1, true]} /></mesh>
              <mesh material={m.cone} position={[0, 0.015, 0]} castShadow><boxGeometry args={[0.3, 0.03, 0.3]} /></mesh>
            </group>
          )))}
        </group>
      </Ink>
      <FilmCamera position={[WALL - 1.6, 0, -3.5]} rotY={-0.75} />
      <Clouds t={t} />
      <Backdrop t={t} />
    </group>
  );
};

/* ---------------- the world around the ground: no empty horizon from any side ---------------- */
function brick(c: CanvasRenderingContext2D, base: string, seed: number) {
  const W = c.canvas.width, H = c.canvas.height, r = rnd(seed);
  c.fillStyle = '#9a8e80'; c.fillRect(0, 0, W, H);
  const bw = 32, bh = 12;
  for (let y = 0; y < H; y += bh) for (let x = -((y / bh) % 2) * bw / 2; x < W; x += bw) {
    const k = 0.82 + r() * 0.3; const col = new THREE.Color(base).multiplyScalar(k);
    c.fillStyle = `#${col.getHexString()}`; c.fillRect(x + 1, y + 1, bw - 2, bh - 2);
  }
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.55; c.drawImage(img('concrete_floor_worn_001_diff.jpg')!, 0, 0, W, H);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
const useWorldMats = () => useMemo(() => {
  const mk = (key: string, draw: (c: CanvasRenderingContext2D) => void, rep: [number, number], nor = 'painted_plaster_wall_nor_gl.jpg') => {
    const m = new THREE.MeshStandardMaterial({map: canvasTex(key, 512, 512, draw), normalMap: tex(nor, rep, false), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.9});
    m.map!.wrapS = m.map!.wrapT = THREE.RepeatWrapping; m.map!.repeat.set(rep[0], rep[1]); return m;
  };
  return {
    brickRed: mk('wBrickR', (c) => brick(c, '#a2503a', 3), [4, 2]),
    brickTan: mk('wBrickT', (c) => brick(c, '#c49a6a', 7), [4, 2]),
    plaster: mk('wPlaster', (c) => { c.drawImage(img('white_plaster_02_diff.jpg')!, 0, 0, 512, 512); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, 512, 512); }, [3, 2], 'white_plaster_02_nor_gl.jpg'),
    roof: mk('wRoof', (c) => { c.fillStyle = '#5d6168'; c.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 24) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x, 0, 6, 512); } c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.6; c.drawImage(img('rust_coarse_01_diff.jpg')!, 0, 0, 512, 512); }, [4, 2], 'rust_coarse_01_nor_gl.jpg'),
    window: mk('wWin', (c) => { c.fillStyle = '#3a4650'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#d9d2c2'; c.lineWidth = 10; for (let x = 0; x <= 512; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 512); c.stroke(); } for (let y = 0; y <= 512; y += 85) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); } const r = rnd(4); for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(200,220,235,${0.15 + r() * 0.3})`; c.fillRect(Math.floor(r() * 8) * 64 + 5, Math.floor(r() * 6) * 85 + 5, 54, 75); } }, [1, 1]),
    hill: new THREE.MeshStandardMaterial({color: '#7e9a58', roughness: 1, normalMap: tex('gravel_floor_02_nor_gl.jpg', [8, 8], false), normalScale: new THREE.Vector2(1.5, 1.5)}),
    hillFar: new THREE.MeshStandardMaterial({color: '#8fa578', roughness: 1, normalMap: tex('gravel_floor_02_nor_gl.jpg', [6, 6], false)}),
    steel: new THREE.MeshStandardMaterial({color: '#59626b', metalness: 0.7, roughness: 0.45, normalMap: tex('rust_coarse_01_nor_gl.jpg', [1, 4], false), normalScale: new THREE.Vector2(0.4, 0.4)}),
    lamp: new THREE.MeshStandardMaterial({color: '#f6f0dc', emissive: '#fff1c4', emissiveIntensity: 0.6, roughness: 0.3}),
    smoke: new THREE.MeshStandardMaterial({color: '#e8e4dc', roughness: 1, transparent: true, opacity: 0.85, depthWrite: false}),
    fence: new THREE.MeshStandardMaterial({map: canvasTex('wFence', 256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.strokeStyle = 'rgba(70,74,78,0.95)'; c.lineWidth = 3; for (let i = -256; i < 512; i += 22) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 256, 256); c.stroke(); c.beginPath(); c.moveTo(i + 256, 0); c.lineTo(i, 256); c.stroke(); } }), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.5}),
    board: new THREE.MeshStandardMaterial({map: canvasTex('wBoard', 1024, 400, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#2f6c8f'); g.addColorStop(1, '#1d4a66'); c.fillStyle = g; c.fillRect(0, 0, 1024, 400);
      c.fillStyle = '#f2c230'; c.beginPath(); c.arc(860, 200, 130, 0, 7); c.fill();
      c.direction = 'rtl'; c.textAlign = 'center'; c.fillStyle = '#f4ead2'; c.font = '900 120px Cairo'; c.fillText('سيارات ١٩٥٥', 420, 190); c.font = '700 60px Cairo'; c.fillStyle = '#f2c230'; c.fillText('أقوى… وأثقل!', 420, 300);
      c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.4; c.drawImage(img('white_plaster_02_diff.jpg')!, 0, 0, 1024, 400);
    }), roughness: 0.8}),
  };
}, []);

const Factory: React.FC<{position: [number, number, number]; rotY?: number; w: number; d: number; h: number; m: ReturnType<typeof useWorldMats>; mat: THREE.Material; teeth?: number; chimney?: boolean; t: number}> = ({position, rotY = 0, w, d, h, m, mat, teeth = 0, chimney, t}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh material={mat} position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
    {/* rows of steel-framed windows */}
    {[-1, 1].map((s) => <mesh key={s} material={m.window} position={[0, h * 0.55, s * (d / 2 + 0.01)]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><planeGeometry args={[w * 0.82, h * 0.32]} /></mesh>)}
    {/* sawtooth north-light roof, or a flat parapet */}
    {teeth > 0 ? Array.from({length: teeth}, (_, i) => (
      <group key={i} position={[-w / 2 + (i + 0.5) * (w / teeth), h, 0]}>
        <mesh material={m.roof} position={[-w / teeth * 0.15, 0.7, 0]} rotation={[0, 0, -0.75]} castShadow><boxGeometry args={[w / teeth * 1.15, 0.1, d]} /></mesh>
        <mesh material={m.window} position={[w / teeth * 0.33, 0.7, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[d * 0.96, 1.3]} /></mesh>
      </group>
    )) : <mesh material={m.roof} position={[0, h + 0.15, 0]} castShadow><boxGeometry args={[w + 0.3, 0.3, d + 0.3]} /></mesh>}
    {chimney && (
      <group position={[w * 0.32, 0, -d * 0.2]}>
        <mesh material={m.brickRed} position={[0, h + 6, 0]} castShadow><cylinderGeometry args={[0.7, 1.0, 12 + h, 20]} /></mesh>
        {[0.3, 0.7].map((k) => <mesh key={k} material={m.steel} position={[0, h + 6 + (k - 0.5) * (12 + h), 0]}><torusGeometry args={[0.9 - k * 0.2, 0.06, 6, 24]} /></mesh>)}
        {/* slow plume drifting off with the wind */}
        {[0, 1, 2, 3, 4].map((i) => { const u = ((t * 0.12 + i / 5) % 1); return <mesh key={i} material={m.smoke} position={[u * 6, h + 12.5 + u * 5, u * 1.5]} scale={0.8 + u * 2.4}><sphereGeometry args={[1, 14, 10]} /></mesh>; })}
      </group>
    )}
  </group>
);

const FloodTower: React.FC<{position: [number, number, number]; rotY: number; m: ReturnType<typeof useWorldMats>}> = ({position, rotY, m}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {[[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].map(([x, z], i) => <mesh key={i} material={m.steel} position={[x * 0.6, 5, z * 0.6]} rotation={[z * 0.04, 0, -x * 0.04]} castShadow><cylinderGeometry args={[0.05, 0.08, 10, 6]} /></mesh>)}
    {Array.from({length: 6}, (_, i) => <mesh key={i} material={m.steel} position={[0, 1.2 + i * 1.6, 0]} rotation={[0, i * 0.8, 0]}><boxGeometry args={[0.6, 0.04, 0.04]} /></mesh>)}
    <mesh material={m.steel} position={[0, 10.2, 0]} castShadow><boxGeometry args={[2.2, 1.2, 0.2]} /></mesh>
    {[-0.7, 0, 0.7].map((x) => [10.5, 9.9].map((y) => <mesh key={`${x}${y}`} material={m.lamp} position={[x, y, 0.12]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.24, 0.24, 0.06, 16]} /></mesh>))}
  </group>
);

export const Backdrop: React.FC<{t: number}> = ({t}) => {
  const m = useWorldMats();
  const hillGeo = useMemo(() => new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), []);
  const r = rnd(42);
  // trees in belts around the ground, kept off the track and the stands
  const trees: [number, number, number, number][] = [];
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + r() * 0.1, R = 21 + r() * 9;
    trees.push([Math.cos(a) * R * 1.25, Math.sin(a) * R, 0.9 + r() * 0.7, r() * 9]);
  }
  return (
    <group>
      {/* rolling hills fading into the haze on every side */}
      {[[70, -40, 34, 9], [20, -75, 46, 11], [-50, -60, 40, 8], [85, 30, 40, 10], [-80, 10, 44, 9], [10, 80, 50, 10], [-45, 65, 36, 8], [55, 70, 30, 7]].map(([x, z, s, h], i) => (
        <mesh key={i} geometry={hillGeo} material={i % 2 ? m.hillFar : m.hill} position={[x, -0.5, z]} scale={[s, h, s * 0.7]} receiveShadow />
      ))}
      {trees.map(([x, z, s, sd], i) => <Tree key={i} position={[x, 0, z]} s={s * 1.6} seed={sd} />)}
      {/* the works beyond the barrier: sawtooth assembly hall with a chimney, brick warehouses, an office block */}
      <Factory position={[34, 0, -6]} rotY={-Math.PI / 2} w={22} d={12} h={7} m={m} mat={m.brickRed} teeth={6} chimney t={t} />
      <Factory position={[30, 0, 14]} rotY={-Math.PI / 2 - 0.2} w={14} d={9} h={6} m={m} mat={m.brickTan} t={t} />
      <Factory position={[26, 0, -22]} rotY={-Math.PI / 2 + 0.3} w={12} d={8} h={9} m={m} mat={m.plaster} t={t} />
      {/* behind the grandstand and behind the start: more sheds and a second chimney */}
      <Factory position={[2, 0, -26]} w={26} d={10} h={6.5} m={m} mat={m.brickTan} teeth={7} chimney t={t + 3} />
      <Factory position={[-26, 0, -16]} rotY={0.4} w={12} d={9} h={5.5} m={m} mat={m.brickRed} t={t} />
      <Factory position={[-24, 0, 16]} rotY={-0.5} w={14} d={10} h={6} m={m} mat={m.plaster} teeth={4} t={t} />
      <Factory position={[0, 0, 26]} w={20} d={9} h={6} m={m} mat={m.brickRed} t={t} />
      {/* chain-link perimeter fence with steel posts */}
      {[[12, 0, Math.PI / 2, 26], [0, 9, 0, 24], [-12, -2, Math.PI / 2, 22]].map(([x, z, ry, len], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}>
          <mesh material={m.fence} position={[0, 1.0, 0]}><planeGeometry args={[len, 2.0]} /></mesh>
          {Array.from({length: Math.floor(len / 2.5) + 1}, (_, k) => <mesh key={k} material={m.steel} position={[-len / 2 + k * 2.5, 1.05, 0]} castShadow><cylinderGeometry args={[0.04, 0.04, 2.1, 6]} /></mesh>)}
          <mesh material={m.steel} position={[0, 2.05, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, len, 6]} /></mesh>
        </group>
      ))}
      {/* floodlight towers at the corners */}
      <FloodTower position={[10.5, 0, -6.5]} rotY={-0.9} m={m} />
      <FloodTower position={[10.5, 0, 7]} rotY={-2.3} m={m} />
      <FloodTower position={[-10.5, 0, 7.5]} rotY={2.4} m={m} />
      <FloodTower position={[-9, 0, -9.5]} rotY={0.7} m={m} />
      {/* a billboard over the fence */}
      <group position={[14.5, 0, -2]} rotation={[0, -Math.PI / 2, 0]}>
        {[-2.2, 2.2].map((x) => <mesh key={x} material={m.steel} position={[x, 2.4, -0.1]} castShadow><boxGeometry args={[0.15, 4.8, 0.15]} /></mesh>)}
        <mesh material={m.board} position={[0, 4.2, 0]} castShadow><boxGeometry args={[6.6, 2.6, 0.12]} /></mesh>
      </group>
      {/* clouds on every side of the sky, not only the north */}
      <group rotation={[0, -Math.PI / 2, 0]}><Clouds t={t} /></group>
      <group rotation={[0, Math.PI / 2, 0]}><Clouds t={t * 0.8} /></group>
      <group rotation={[0, Math.PI, 0]}><Clouds t={t * 0.9} /></group>
    </group>
  );
};

/* ---------------- lab instruments for the physics replay ---------------- */
function drawDial(c: CanvasRenderingContext2D) {
  const W = c.canvas.width, cx = W / 2, cy = W / 2, R = W * 0.46;
  c.fillStyle = '#f1ead8'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.25; c.drawImage(img('white_plaster_02_diff.jpg')!, 0, 0, W, W); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  const zone = (f0: number, f1: number, col: string) => { c.strokeStyle = col; c.lineWidth = W * 0.07; c.beginPath(); c.arc(cx, cy, R * 0.78, a0 + (a1 - a0) * f0, a0 + (a1 - a0) * f1); c.stroke(); };
  zone(0, 0.45, '#4f9a5a'); zone(0.45, 0.72, '#e8b93a'); zone(0.72, 1, '#c8392c');
  c.strokeStyle = '#1c1a1c';
  for (let i = 0; i <= 50; i++) {
    const a = a0 + (a1 - a0) * (i / 50), big = i % 5 === 0;
    c.lineWidth = big ? W * 0.012 : W * 0.005;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9); c.lineTo(cx + Math.cos(a) * R * (big ? 0.68 : 0.72), cy + Math.sin(a) * R * (big ? 0.68 : 0.72)); c.stroke();
  }
  c.direction = 'rtl'; c.fillStyle = '#1c1a1c'; c.textAlign = 'center'; c.font = `900 ${W * 0.11}px Cairo`; c.fillText('القوة', cx, cy + R * 0.5);
  c.strokeStyle = '#1c1a1c'; c.lineWidth = W * 0.02; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
}
/** an analog force gauge on a post: chrome bezel, glass, needle, and a red tell-tale needle that keeps the peak */
export const Gauge: React.FC<{position: [number, number, number]; rotY: number; value: number; peak: number; s?: number}> = ({position, rotY, value, peak, s = 1}) => {
  const m = useMemo(() => ({
    dial: new THREE.MeshStandardMaterial({map: canvasTex('gaugeDial', 512, 512, drawDial), roughness: 0.6}),
    chrome: new THREE.MeshStandardMaterial({color: '#e2e6ea', metalness: 1, roughness: 0.6, roughnessMap: tex('metal_plate_rough.jpg', [2, 2], false), normalMap: tex('rust_coarse_01_nor_gl.jpg', [2, 2], false), normalScale: new THREE.Vector2(0.04, 0.04)}),
    body: new THREE.MeshStandardMaterial({color: '#2b3036', metalness: 0.6, roughness: 0.45, normalMap: tex('rust_coarse_01_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.3, 0.3)}),
    glass: new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.02, transmission: 0, transparent: true, opacity: 0.12, clearcoat: 1, clearcoatRoughness: 0.15, clearcoatRoughnessMap: tex('white_plaster_02_diff.jpg', [1, 1], false), depthWrite: false}),
    needle: new THREE.MeshStandardMaterial({color: '#1c1a1c', roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [1, 1], false)}),
    tell: new THREE.MeshStandardMaterial({color: '#d63a2c', roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [1, 1], false)}),
    wood: new THREE.MeshStandardMaterial({map: tex('rough_wood_diff.jpg', [1, 2]), normalMap: tex('rough_wood_nor_gl.jpg', [1, 2], false), roughnessMap: tex('rough_wood_rough.jpg', [1, 2], false), color: '#9a7452'}),
  }), []);
  const ang = (v: number) => -(Math.PI * 0.75 + Math.PI * 1.5 * clamp01(v)) ;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      <mesh material={m.wood} position={[0, 0.55, -0.06]} castShadow><boxGeometry args={[0.1, 1.1, 0.1]} /></mesh>
      <group position={[0, 1.22, 0]}>
        <mesh material={m.body} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.04]} castShadow><cylinderGeometry args={[0.27, 0.27, 0.1, 40]} /></mesh>
        <mesh material={m.dial} position={[0, 0, 0.012]}><circleGeometry args={[0.24, 48]} /></mesh>
        <mesh material={m.chrome} position={[0, 0, 0.015]}><torusGeometry args={[0.25, 0.022, 12, 48]} /></mesh>
        {/* needles pivot at the centre; dial angle 0 = right, counter-clockwise; canvas y is flipped */}
        <group position={[0, 0, 0.03]} rotation={[0, 0, ang(peak)]}><mesh material={m.tell} position={[0.09, 0, 0]}><boxGeometry args={[0.18, 0.008, 0.004]} /></mesh></group>
        <group position={[0, 0, 0.036]} rotation={[0, 0, ang(value)]}><mesh material={m.needle} position={[0.085, 0, 0]}><boxGeometry args={[0.2, 0.014, 0.005]} /></mesh></group>
        <mesh material={m.chrome} position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.02, 0.02, 0.012, 16]} /></mesh>
        <mesh material={m.glass} position={[0, 0, 0.05]} renderOrder={3}><circleGeometry args={[0.245, 48]} /></mesh>
      </group>
    </group>
  );
};
const clamp01 = (v: number) => Math.max(0, Math.min(1.05, v));

/** a chalkboard on an easel: a force-against-time graph drawn as the line is spoken (spike: hard car; hump: his) */
export const ChalkBoard: React.FC<{position: [number, number, number]; rotY: number; spike: number; hump: number}> = ({position, rotY, spike, hump}) => {
  const W = 1024, H = 640;
  const {cv, tex: t2, mat} = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace; t2.anisotropy = 8;
    return {cv, tex: t2, mat: new THREE.MeshStandardMaterial({map: t2, roughness: 0.92, normalMap: tex('painted_plaster_wall_nor_gl.jpg', [2, 1.2], false), normalScale: new THREE.Vector2(0.35, 0.35)})};
  }, []);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({map: tex('rough_wood_diff.jpg', [1, 2]), normalMap: tex('rough_wood_nor_gl.jpg', [1, 2], false), roughnessMap: tex('rough_wood_rough.jpg', [1, 2], false), color: '#a07a56'}), []);
  const key = `${spike.toFixed(3)}|${hump.toFixed(3)}`;
  if ((cv as unknown as {_k?: string})._k !== key) {
    (cv as unknown as {_k?: string})._k = key;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#2c4438'; c.fillRect(0, 0, W, H);
    // chalk dust and old wiped strokes from the real plaster scan
    c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.16; c.drawImage(img('white_plaster_02_diff.jpg')!, 0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    const chalk = (col: string, w: number, pts: [number, number][], upto = 1) => {
      const n = Math.max(2, Math.floor(pts.length * upto));
      for (let pass = 0; pass < 3; pass++) {
        c.strokeStyle = col; c.globalAlpha = pass === 0 ? 0.9 : 0.35; c.lineWidth = w * (pass === 0 ? 1 : 1.6); c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); pts.slice(0, n).forEach(([x, y], i) => { const j = pass ? Math.sin(i * 12.9 + pass) * 1.5 : 0; if (i) c.lineTo(x + j, y + j); else c.moveTo(x + j, y + j); }); c.stroke();
      }
      c.globalAlpha = 1;
    };
    const X0 = 120, Y0 = 540, X1 = 960, Y1 = 90;
    chalk('#f2efe6', 6, [[X0, Y1], [X0, Y0], [X1, Y0]]);
    chalk('#f2efe6', 6, [[X1 - 26, Y0 - 16], [X1, Y0], [X1 - 26, Y0 + 16]]);
    chalk('#f2efe6', 6, [[X0 - 16, Y1 + 26], [X0, Y1], [X0 + 16, Y1 + 26]]);
    c.direction = 'rtl'; c.fillStyle = '#f2efe6'; c.font = '800 52px Cairo'; c.textAlign = 'right';
    c.fillText('القوة', X0 + 190, Y1 + 20);
    c.textAlign = 'center'; c.fillText('الوقت', X1 - 80, Y0 + 70);
    // the hard car: a tall, narrow spike; the crumple car: a low, wide hump (same area under both)
    const sp: [number, number][] = []; for (let i = 0; i <= 60; i++) { const u = i / 60, x = 170 + u * 90; sp.push([x, Y0 - 410 * Math.exp(-Math.pow((u - 0.5) / 0.16, 2))]); }
    const hp: [number, number][] = []; for (let i = 0; i <= 90; i++) { const u = i / 90, x = 320 + u * 560; hp.push([x, Y0 - 120 * Math.pow(Math.sin(Math.PI * u), 1.4)]); }
    if (spike > 0) chalk('#ff6a5a', 9, sp, spike);
    if (hump > 0) chalk('#7fd8ff', 9, hp, hump);
    t2.needsUpdate = true;
  }
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* easel legs and tray */}
      {[-0.7, 0.7].map((x) => <mesh key={x} material={wood} position={[x, 1.0, -0.12]} rotation={[0.12, 0, 0]} castShadow><boxGeometry args={[0.07, 2.05, 0.06]} /></mesh>)}
      <mesh material={wood} position={[0, 1.0, -0.55]} rotation={[-0.32, 0, 0]} castShadow><boxGeometry args={[0.07, 2.1, 0.06]} /></mesh>
      <mesh material={wood} position={[0, 0.88, 0.02]} castShadow><boxGeometry args={[1.75, 0.05, 0.12]} /></mesh>
      <group position={[0, 1.42, 0]} rotation={[-0.1, 0, 0]}>
        <mesh material={mat} position={[0, 0, 0.012]} receiveShadow><planeGeometry args={[1.6, 1.0]} /></mesh>
        <mesh material={wood} position={[0, 0, -0.01]} castShadow><boxGeometry args={[1.72, 1.12, 0.04]} /></mesh>
      </group>
    </group>
  );
};
