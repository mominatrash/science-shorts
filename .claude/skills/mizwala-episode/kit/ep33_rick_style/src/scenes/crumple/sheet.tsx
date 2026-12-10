import React, {useMemo} from 'react';
import * as THREE from 'three';
import {img, tex} from './office';

/*
 * Scene 5 (13-19.8 s): the engineer keeps drawing. A live drafting sheet laid over the board of his
 * drafting table: the crumple zones are hatched in as the voice names them, then fold like paper, then a
 * real steel cage rises out of the drawing round the passengers and does not move.
 */

// the engineer's drafting table in the office (Office places it at [0.55, 0, 0.35], board tilted -0.42 rad)
export const BOARD_POS: [number, number, number] = [0.55, 1.02, 0.35];
export const BOARD_TILT = -0.42;
const PAPER_OFF: [number, number, number] = [0, 0.034, 0.02];
const SW = 1.2, SH = 0.8; // sheet size in metres
const CW = 1536, CH = 1024; // canvas
// car drawing in canvas pixels
const OX = CW * 0.1, OY = CH * 0.64, S = CW * 0.8;
/** front zone and rear zone of the drawn car, as fractions of its length (front is at the right) */
export const FRONT: [number, number] = [0.78, 1.0];
export const REAR: [number, number] = [0.0, 0.2];
export const CAGE: [number, number] = [0.27, 0.69];

/** canvas px → sheet plane metres (x right, y up, as seen by someone standing at the board) */
export const px2m = (u: number, v: number): [number, number] => [(u / CW - 0.5) * SW, (0.5 - v / CH) * SH];
/** a point of the car drawing (fraction along the car, height in car-lengths above its sill line) in sheet metres */
export const carPt = (f: number, h: number) => px2m(OX + S * f, OY - S * h);

const boardM = new THREE.Matrix4().compose(new THREE.Vector3(...BOARD_POS), new THREE.Quaternion().setFromEuler(new THREE.Euler(BOARD_TILT, 0, 0)), new THREE.Vector3(1, 1, 1));
const paperM = new THREE.Matrix4().compose(new THREE.Vector3(...PAPER_OFF), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI)), new THREE.Vector3(1, 1, 1));
const SHEET_M = boardM.clone().multiply(paperM);
/** sheet metres (+ height out of the paper) → world */
export const sheetWorld = (x: number, y: number, h = 0) => new THREE.Vector3(x, y, h).applyMatrix4(SHEET_M);
/** the paper's outward normal in world space */
export const SHEET_N = new THREE.Vector3(0, 0, 1).transformDirection(SHEET_M);

export type SheetState = {
  /** 0..1 progress of the front hatching, rear hatching, cage box, passengers */
  front: number; rear: number; cage: number; heads: number;
  /** 0..1 how far the front and rear zones are folded (accordion) */
  fold: number;
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** horizontal compression: inside a folded zone the drawing is squeezed toward the cage */
function squeeze(f: number, fold: number) {
  const k = 1 - 0.55 * fold;
  if (f > FRONT[0]) return FRONT[0] + (f - FRONT[0]) * k;
  if (f < REAR[1]) return REAR[1] - (REAR[1] - f) * k;
  return f;
}
/** the body outline as fractions (f along, h up), the 1950s side view used in the office sheets */
const OUTLINE: [number, number][] = [
  [0, 0], [0.02, 0.16], [0.25, 0.17], [0.3, 0.24], [0.36, 0.3], [0.42, 0.3], [0.6, 0.3], [0.64, 0.25], [0.68, 0.2], [0.72, 0.18], [0.98, 0.15], [1.0, 0],
];

function drawLive(c: CanvasRenderingContext2D, st: SheetState) {
  // paper: warm drafting stock with the real plaster scan as fibre and a faint grid
  c.fillStyle = '#f2ead6'; c.fillRect(0, 0, CW, CH);
  const scan = img('white_plaster_02_diff.jpg');
  if (scan && scan.width) { c.save(); c.globalAlpha = 0.22; c.globalCompositeOperation = 'multiply'; c.drawImage(scan, 0, 0, CW, CH); c.restore(); }
  const stain = img('rust_coarse_01_diff.jpg');
  if (stain && stain.width) { c.save(); c.globalAlpha = 0.07; c.globalCompositeOperation = 'multiply'; c.drawImage(stain, -200, -100, CW * 1.4, CH * 1.4); c.restore(); }
  c.strokeStyle = 'rgba(60,90,130,0.13)'; c.lineWidth = 1.5;
  for (let x = 0; x < CW; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, CH); c.stroke(); }
  for (let y = 0; y < CH; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(CW, y); c.stroke(); }
  c.strokeStyle = 'rgba(40,50,70,0.55)'; c.lineWidth = 3; c.strokeRect(24, 24, CW - 48, CH - 48);
  // title block, bottom right
  c.strokeRect(CW - 380, CH - 150, 356, 126);
  c.beginPath(); c.moveTo(CW - 380, CH - 100); c.lineTo(CW - 24, CH - 100); c.stroke();
  c.direction = 'rtl'; c.fillStyle = 'rgba(40,50,70,0.8)'; c.textAlign = 'right';
  c.font = 'bold 34px Cairo, sans-serif'; c.fillText('سيارة السلامة', CW - 40, CH - 112);
  c.font = '26px Cairo, sans-serif'; c.fillText('مقياس 1:10   لوحة 3', CW - 40, CH - 52);

  const X = (f: number) => OX + S * squeeze(f, st.fold);
  const Y = (h: number) => OY - S * h;
  // ghost of the unfolded car (dashed) once folding starts: before vs after
  if (st.fold > 0.02) {
    c.save(); c.setLineDash([14, 12]); c.strokeStyle = `rgba(40,50,70,${0.35 * Math.min(1, st.fold * 3)})`; c.lineWidth = 3;
    c.beginPath(); OUTLINE.forEach(([f, h], i) => (i ? c.lineTo(OX + S * f, Y(h)) : c.moveTo(OX + S * f, Y(h)))); c.closePath(); c.stroke();
    c.restore();
  }
  // body: graphite line with a slight wobble so it reads hand-drawn
  c.strokeStyle = 'rgba(38,44,58,0.92)'; c.lineWidth = 6; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath();
  OUTLINE.forEach(([f, h], i) => {
    // inside a folded zone the line zig-zags: the pleats of the accordion
    const x = X(f), y = Y(h);
    if (i) {
      const [pf, ph] = OUTLINE[i - 1];
      const n = 10;
      for (let j = 1; j <= n; j++) {
        const ff = pf + ((f - pf) * j) / n, hh = ph + ((h - ph) * j) / n;
        const inZone = ff > FRONT[0] || ff < REAR[1];
        const zz = inZone ? st.fold * 14 * (j % 2 ? 1 : -1) : 0;
        c.lineTo(X(ff), Y(hh) + zz);
      }
    } else c.moveTo(x, y);
  });
  c.closePath(); c.stroke();
  // windows + door line
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(X(0.33), Y(0.23)); c.lineTo(X(0.38), Y(0.285)); c.lineTo(X(0.47), Y(0.285)); c.lineTo(X(0.47), Y(0.2)); c.closePath(); c.stroke();
  c.beginPath(); c.moveTo(X(0.5), Y(0.2)); c.lineTo(X(0.5), Y(0.285)); c.lineTo(X(0.59), Y(0.285)); c.lineTo(X(0.63), Y(0.22)); c.closePath(); c.stroke();
  c.beginPath(); c.moveTo(X(0.485), Y(0.29)); c.lineTo(X(0.485), Y(0.03)); c.stroke();
  // wheels
  for (const wx of [0.2, 0.8]) {
    const x = X(wx);
    c.beginPath(); c.arc(x, OY, S * 0.072, 0, 7); c.stroke();
    c.beginPath(); c.arc(x, OY, S * 0.03, 0, 7); c.stroke();
  }
  // hatching of a zone, drawn progressively from the outer end inward (as the pencil goes)
  const hatch = (z: [number, number], p: number, fromRight: boolean) => {
    if (p <= 0) return;
    c.save(); c.strokeStyle = 'rgba(214,62,44,0.92)'; c.lineWidth = 5;
    const n = 9;
    const shown = Math.floor(n * p + 0.999);
    for (let i = 0; i < shown; i++) {
      const k = (i + 0.5) / n;
      const f = fromRight ? z[1] - (z[1] - z[0]) * k : z[0] + (z[1] - z[0]) * k;
      const part = i === shown - 1 ? clamp(n * p - i) : 1;
      const x0 = X(f), y0 = Y(0.155), x1 = X(f) + 26, y1 = Y(0.02);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * part, y0 + (y1 - y0) * part); c.stroke();
    }
    // thick zone frame
    c.globalAlpha = clamp(p * 2 - 1); c.lineWidth = 3; c.setLineDash([10, 8]);
    c.strokeRect(X(z[0]), Y(0.17), X(z[1]) - X(z[0]), S * 0.17);
    c.restore();
  };
  hatch(FRONT, st.front, true);
  hatch(REAR, st.rear, false);
  // zone labels
  c.save(); c.direction = 'rtl'; c.textAlign = 'center'; c.fillStyle = 'rgba(214,62,44,0.95)'; c.font = 'bold 40px Cairo, sans-serif';
  if (st.front > 0.6) { c.globalAlpha = clamp((st.front - 0.6) * 2.5); c.fillText('ينطعج', X(0.89), Y(0.2)); }
  if (st.rear > 0.6) { c.globalAlpha = clamp((st.rear - 0.6) * 2.5); c.fillText('ينطعج', X(0.1), Y(0.2)); }
  c.restore();
  // the strong cage round the passengers: a heavy blue box drawn edge by edge
  if (st.cage > 0) {
    c.save(); c.strokeStyle = 'rgba(30,96,200,0.95)'; c.lineWidth = 10; c.lineCap = 'round';
    const x0 = X(CAGE[0]), x1 = X(CAGE[1]), y0 = Y(0.29), y1 = Y(0.03);
    const pts: [number, number][] = [[x0, y1], [x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const segs = 4, p = st.cage * segs;
    c.beginPath(); c.moveTo(...pts[0]);
    for (let i = 0; i < segs; i++) {
      const k = clamp(p - i);
      if (k <= 0) break;
      c.lineTo(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k);
    }
    c.stroke();
    if (st.cage > 0.8) { c.globalAlpha = clamp((st.cage - 0.8) * 5); c.direction = 'rtl'; c.textAlign = 'center'; c.fillStyle = 'rgba(30,96,200,0.95)'; c.font = 'bold 40px Cairo, sans-serif'; c.fillText('قفص', (x0 + x1) / 2, y0 - 18); }
    c.restore();
  }
  // two passengers sketched inside the cage
  if (st.heads > 0) {
    c.save(); c.globalAlpha = st.heads; c.strokeStyle = 'rgba(38,44,58,0.9)'; c.lineWidth = 4;
    for (const f of [0.4, 0.56]) {
      const x = X(f), y = Y(0.2);
      c.beginPath(); c.arc(x, y, S * 0.026, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(x, y + S * 0.028); c.lineTo(x, y + S * 0.1); c.lineTo(x + S * 0.045, y + S * 0.1); c.stroke();
    }
    c.restore();
  }
}

/** the live sheet + the pencil + the 3D cage, all inside the paper's own frame (x right, y up, z out of the paper) */
export const LiveSheet: React.FC<{st: SheetState; pencil?: {x: number; y: number; lift: number; tilt?: number} | null; rise: number; cageGlow?: number}> = ({st, pencil, rise, cageGlow = 0}) => {
  const {cv, t} = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
    return {cv, t};
  }, []);
  drawLive(cv.getContext('2d')!, st);
  t.needsUpdate = true;
  const paperNor = useMemo(() => tex('white_plaster_02_nor_gl.jpg', [2, 1.4], false), []);
  return (
    <group position={BOARD_POS} rotation={[BOARD_TILT, 0, 0]}>
      <group position={PAPER_OFF} rotation={[-Math.PI / 2, 0, Math.PI]}>
        <mesh receiveShadow position={[0, 0, 0.0015]}>
          <planeGeometry args={[SW, SH]} />
          <meshStandardMaterial map={t} roughness={0.88} normalMap={paperNor} normalScale={new THREE.Vector2(0.25, 0.25)} />
        </mesh>
        {pencil && <Pencil {...pencil} />}
        {rise > 0 && <Cage rise={rise} glow={cageGlow} fold={st.fold} />}
      </group>
    </group>
  );
};

/** a real yellow drafting pencil: painted hexagonal body, scanned wood cone, graphite tip, brass ferrule and rubber */
const Pencil: React.FC<{x: number; y: number; lift: number; tilt?: number}> = ({x, y, lift, tilt = 0.5}) => {
  const m = useMemo(() => ({
    body: new THREE.MeshPhysicalMaterial({color: '#f0b62a', roughness: 0.5, roughnessMap: tex('leather_white_rough.jpg', [0.5, 0.5], false), normalMap: tex('rough_wood_nor_gl.jpg', [0.3, 0.3], false), normalScale: new THREE.Vector2(0.15, 0.15), clearcoat: 0.8, clearcoatRoughness: 0.2}),
    wood: new THREE.MeshStandardMaterial({map: tex('rough_wood_diff.jpg', [0.3, 0.3]), normalMap: tex('rough_wood_nor_gl.jpg', [0.3, 0.3], false), color: '#e8c79a', roughness: 0.8}),
    lead: new THREE.MeshStandardMaterial({color: '#2a2a2e', roughness: 0.6, roughnessMap: tex('metal_plate_rough.jpg', [0.3, 0.3], false), metalness: 0.6}),
    brass: new THREE.MeshStandardMaterial({color: '#c9a24a', roughness: 0.3, metalness: 1, normalMap: tex('rust_coarse_01_nor_gl.jpg', [0.5, 0.5], false), normalScale: new THREE.Vector2(0.1, 0.1)}),
    rub: new THREE.MeshStandardMaterial({color: '#e27a7a', roughness: 1, roughnessMap: tex('rubber_tiles_rough.jpg', [0.3, 0.3], false), normalMap: tex('leather_white_nor_gl.jpg', [0.3, 0.3], false), normalScale: new THREE.Vector2(0.4, 0.4)}),
  }), []);
  // the pencil leans back toward the drawer; its tip touches (x, y) unless lifted
  return (
    <group position={[x, y, 0.002 + lift]} rotation={[0, 0, 0.6]}>
      <group rotation={[0, -(Math.PI / 2 - tilt), 0]}>
        {/* along +z from the tip */}
        <mesh material={m.lead} position={[0, 0, 0.004]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.0018, 0.008, 8]} /></mesh>
        <mesh material={m.wood} position={[0, 0, 0.016]} rotation={[-Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0042, 0.0012, 0.018, 6]} /></mesh>
        <mesh material={m.body} position={[0, 0, 0.105]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.0045, 0.0045, 0.16, 6]} /></mesh>
        <mesh material={m.brass} position={[0, 0, 0.192]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0047, 0.0047, 0.014, 16]} /></mesh>
        <mesh material={m.rub} position={[0, 0, 0.205]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0044, 0.0044, 0.012, 16]} /></mesh>
      </group>
    </group>
  );
};

/** welded steel tube cage over the cabin of the drawing: rises out of the paper (rise 0..1) and stays rigid */
const Cage: React.FC<{rise: number; glow: number; fold: number}> = ({rise, glow}) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#9aa6b4', metalness: 1, roughness: 0.38,
    roughnessMap: tex('concrete_floor_worn_001_rough.jpg', [1, 1], false),
    normalMap: tex('rust_coarse_01_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.25, 0.25),
    envMapIntensity: 1.6, emissive: '#2a6bff', emissiveIntensity: 0,
  }), []);
  mat.emissiveIntensity = 0.6 * glow;
  const geo = useMemo(() => {
    // box frame: 4 posts, top and bottom rings, diagonals in the doors; depth goes out of the paper
    const [a0, a1] = carPt(CAGE[0], 0.03), [b0, b1] = carPt(CAGE[1], 0.29);
    const D = 0.12, r = 0.0048;
    const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const corners = [P(a0, a1, 0), P(b0, a1, 0), P(b0, b1, 0), P(a0, b1, 0)];
    const back = corners.map((p) => p.clone().setZ(D));
    const edges: [THREE.Vector3, THREE.Vector3][] = [];
    for (let i = 0; i < 4; i++) { edges.push([corners[i], corners[(i + 1) % 4]]); edges.push([back[i], back[(i + 1) % 4]]); edges.push([corners[i], back[i]]); }
    const mid = (a0 + b0) / 2;
    edges.push([P(mid, a1, 0), P(mid, b1, 0)], [P(mid, a1, D), P(mid, b1, D)]);
    edges.push([corners[0], P(mid, b1, 0)], [back[0], P(mid, b1, D)]);
    const gs: THREE.BufferGeometry[] = edges.map(([p, q]) => {
      const g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), 10, 1);
      const o = new THREE.Object3D(); o.position.copy(p).lerp(q, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()); o.updateMatrix();
      g.applyMatrix4(o.matrix); return g;
    });
    // weld blobs at the joints
    for (const p of [...corners, ...back]) { const s = new THREE.SphereGeometry(r * 1.6, 10, 8); s.translate(p.x, p.y, p.z); gs.push(s); }
    return gs;
  }, []);
  const e = 1 - Math.pow(1 - Math.min(1, rise), 3);
  return (
    <group scale={[1, 1, Math.max(0.001, e)]}>
      {geo.map((g, i) => <mesh key={i} geometry={g} material={mat} castShadow />)}
    </group>
  );
};
