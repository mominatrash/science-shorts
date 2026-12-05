import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { TEX, pbr } from './tex';

// ---------- the 3D wooden ring he is fitting ----------
const p0x = 2.47, p0z = 1.38;
export const RING = { pos: new THREE.Vector3(p0x, 0.8, p0z), yaw: 0.25, R: 0.3, r: 0.205, w: 0.19 };
export function ringPoint(ang: number, front = 1) {
  // a point on the outer rim (front face) in world space
  const { pos, yaw, R, w } = RING;
  const lx = Math.cos(ang) * R, ly = Math.sin(ang) * R, lz = (w / 2) * front;
  return new THREE.Vector3(lx * Math.cos(yaw) + lz * Math.sin(yaw), ly, -lx * Math.sin(yaw) + lz * Math.cos(yaw)).add(pos);
}
export function Ring({ t }: { t: number }) {
  const { geo, mat } = useMemo(() => {
    const { R, r, w } = RING;
    const b = 0.025;
    // rectangular section with rounded corners, revolved
    const pts: [number, number][] = [
      [r + b, -w / 2], [R - b, -w / 2], [R - b * 0.3, -w / 2 + b * 0.3], [R, -w / 2 + b], [R, w / 2 - b], [R - b * 0.3, w / 2 - b * 0.3], [R - b, w / 2],
      [r + b, w / 2], [r + b * 0.3, w / 2 - b * 0.3], [r, w / 2 - b], [r, -w / 2 + b], [r + b * 0.3, -w / 2 + b * 0.3], [r + b, -w / 2],
    ];
    const g = new THREE.LatheGeometry(pts.map(([a, c]) => new THREE.Vector2(a, c)), 96);
    g.rotateX(Math.PI / 2);
    const mat = pbr('rough_wood', [9, 1.2], { color: '#ff7a2a', roughness: 0.4, normalScale: 1.2 });
    mat.envMapIntensity = 0.8; mat.emissive = new THREE.Color('#5a1e00'); mat.emissiveMap = mat.map; mat.emissiveIntensity = 0.5;
    return { geo: g, mat };
  }, []);
  return <mesh geometry={geo} material={mat} position={RING.pos} rotation={[0, RING.yaw, 0]} castShadow receiveShadow />;
}

// ---------- the 2D worker, drawn on a camera-facing card ----------
const PPM = 640, CW = 1.6, CH = 1.75;
const OUT = '#17130f';
type C = CanvasRenderingContext2D;
const X = (x: number) => CW / 2 * PPM + x * PPM;
const Y = (y: number) => CH * PPM - y * PPM;
const S = (v: number) => v * PPM;
const LW = 0.0135;

function sf(c: C, fill: string | CanvasGradient, lw = LW) {
  c.fillStyle = fill; c.fill();
  c.lineWidth = S(lw); c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
}
function limb(c: C, pts: [number, number][], w: number, col = '#1b1d2a') {
  c.beginPath(); c.moveTo(X(pts[0][0]), Y(pts[0][1]));
  if (pts.length === 3) c.quadraticCurveTo(X(pts[1][0]), Y(pts[1][1]), X(pts[2][0]), Y(pts[2][1]));
  else pts.slice(1).forEach(([a, b]) => c.lineTo(X(a), Y(b)));
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = OUT; c.lineWidth = S(w + LW * 1.6); c.stroke();
  c.strokeStyle = col; c.lineWidth = S(w); c.stroke();
}
function ball(c: C, x: number, y: number, r: number) {
  c.beginPath(); c.arc(X(x), Y(y), S(r), 0, Math.PI * 2);
  const g = c.createRadialGradient(X(x - r * 0.35), Y(y + r * 0.35), 1, X(x), Y(y), S(r));
  g.addColorStop(0, '#4a4650'); g.addColorStop(1, '#141218');
  sf(c, g, LW * 0.8);
}
function shoe(c: C, x: number, y: number, dir: number) {
  c.beginPath();
  c.moveTo(X(x - 0.05 * dir), Y(y + 0.055));
  c.quadraticCurveTo(X(x + 0.02 * dir), Y(y + 0.07), X(x + 0.09 * dir), Y(y + 0.03));
  c.quadraticCurveTo(X(x + 0.1 * dir), Y(y), X(x + 0.06 * dir), Y(y));
  c.lineTo(X(x - 0.06 * dir), Y(y));
  c.closePath();
  sf(c, '#2a2220');
}

export function drawWorker(c: C, hands: [number, number][], t: number) {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  // legs: back knee down on the ground with the shin trailing behind, front foot planted
  const hipB: [number, number] = [-0.27, 0.42], hipF: [number, number] = [-0.12, 0.4];
  limb(c, [hipB, [-0.33, 0.2], [-0.3, 0.035], [-0.78, 0.03]], 0.026);
  shoe(c, -0.8, 0.0, -1);
  limb(c, [hipF, [0.1, 0.42], [0.15, 0.06]], 0.026);
  shoe(c, 0.17, 0.0, 1);

  // far arm (behind the body) first
  const shF: [number, number] = [0.13, 0.77], shN: [number, number] = [0.02, 0.73];
  const elbow = (a: [number, number], b: [number, number], k: number): [number, number] => [(a[0] + b[0]) / 2 + k * 0.4 * (b[1] - a[1]) * 0, (a[1] + b[1]) / 2 - k];
  limb(c, [shF, elbow(shF, hands[1], 0.08), hands[1]], 0.02, '#1b1a22');

  // torso: rounded vest, leaning forward
  c.save();
  c.translate(X(-0.1), Y(0.6)); c.rotate(0.36);
  const w = S(0.44), h = S(0.62);
  const body = () => {
    c.beginPath();
    c.moveTo(-w * 0.32, -h / 2);
    c.bezierCurveTo(w * 0.18, -h * 0.56, w * 0.5, -h * 0.4, w * 0.5, -h * 0.05);
    c.bezierCurveTo(w * 0.52, h * 0.3, w * 0.46, h * 0.5, w * 0.2, h * 0.52);
    c.lineTo(-w * 0.32, h * 0.52);
    c.bezierCurveTo(-w * 0.55, h * 0.48, -w * 0.56, h * 0.2, -w * 0.52, -h * 0.05);
    c.bezierCurveTo(-w * 0.5, -h * 0.35, -w * 0.45, -h * 0.47, -w * 0.32, -h / 2);
    c.closePath();
  };
  body();
  const vg = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  vg.addColorStop(0, '#b84402'); vg.addColorStop(0.45, '#ee6600'); vg.addColorStop(0.8, '#fb7e08'); vg.addColorStop(1, '#e06000');
  c.fillStyle = vg; c.fill();
  c.save(); c.clip();
  // trousers band
  c.fillStyle = '#23263a'; c.fillRect(-w, h * 0.36, w * 2, h);
  c.strokeStyle = OUT; c.lineWidth = S(0.008); c.beginPath(); c.moveTo(-w, h * 0.36); c.lineTo(w, h * 0.36); c.stroke();
  // soft shading on the back edge, light on the front
  const sh = c.createRadialGradient(w * 0.25, -h * 0.15, w * 0.1, w * 0.1, 0, w * 0.75);
  sh.addColorStop(0, 'rgba(255,230,170,0.25)'); sh.addColorStop(1, 'rgba(120,50,0,0.18)');
  c.fillStyle = sh; c.fillRect(-w, -h, w * 2, h * 2);
  // fabric folds
  c.strokeStyle = 'rgba(110,45,5,0.55)'; c.lineWidth = S(0.006);
  [[-0.2, -0.1, -0.05, 0.12], [0.05, 0.05, 0.25, 0.22]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a * w, b * h); c.quadraticCurveTo((a + d) / 2 * w - 4, (b + e) / 2 * h, d * w, e * h); c.stroke(); });
  // pocket with flap
  c.strokeStyle = 'rgba(70,30,0,0.8)'; c.lineWidth = S(0.006);
  c.beginPath(); c.roundRect(w * 0.02, h * 0.08, w * 0.34, h * 0.2, 6); c.stroke();
  c.beginPath(); c.moveTo(w * 0.02, h * 0.13); c.lineTo(w * 0.36, h * 0.13); c.stroke();
  c.restore();
  body(); c.lineWidth = S(LW); c.strokeStyle = OUT; c.stroke();
  // red neckerchief at the collar
  c.beginPath();
  c.moveTo(w * 0.0, -h * 0.5); c.quadraticCurveTo(w * 0.22, -h * 0.4, w * 0.36, -h * 0.47);
  c.lineTo(w * 0.3, -h * 0.3); c.quadraticCurveTo(w * 0.24, -h * 0.36, w * 0.18, -h * 0.28); c.closePath();
  sf(c, '#d6241e', LW * 0.8);
  c.restore();

  // head
  const hx = 0.12, hy = 1.03, hr = 0.27;
  c.save();
  c.beginPath(); c.arc(X(hx), Y(hy), S(hr), 0, Math.PI * 2);
  const fg = c.createRadialGradient(X(hx + 0.06), Y(hy + 0.04), S(0.02), X(hx), Y(hy), S(hr));
  fg.addColorStop(0, '#fffaf7'); fg.addColorStop(0.7, '#f6e9e6'); fg.addColorStop(1, '#e6cfcc');
  c.fillStyle = fg; c.fill();
  c.clip();
  // ginger hair on the back of the head
  c.beginPath();
  c.moveTo(X(hx - 0.3), Y(hy + 0.3)); c.lineTo(X(hx + 0.05), Y(hy + 0.3));
  c.quadraticCurveTo(X(hx - 0.02), Y(hy + 0.12), X(hx - 0.1), Y(hy + 0.1));
  c.quadraticCurveTo(X(hx - 0.14), Y(hy - 0.02), X(hx - 0.13), Y(hy - 0.1));
  c.lineTo(X(hx - 0.3), Y(hy - 0.1)); c.closePath();
  const hg = c.createLinearGradient(X(hx - 0.3), 0, X(hx), 0);
  hg.addColorStop(0, '#b0500e'); hg.addColorStop(1, '#e27420');
  c.fillStyle = hg; c.fill();
  c.strokeStyle = OUT; c.lineWidth = S(LW * 0.8); c.stroke();
  c.strokeStyle = 'rgba(120,50,10,0.7)'; c.lineWidth = S(0.005);
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(X(hx - 0.25 + i * 0.04), Y(hy + 0.2)); c.quadraticCurveTo(X(hx - 0.22 + i * 0.035), Y(hy + 0.08), X(hx - 0.24 + i * 0.03), Y(hy - 0.02)); c.stroke(); }
  // cheek blush
  const bl = c.createRadialGradient(X(hx + 0.2), Y(hy - 0.08), 1, X(hx + 0.2), Y(hy - 0.08), S(0.07));
  bl.addColorStop(0, 'rgba(240,140,140,0.35)'); bl.addColorStop(1, 'rgba(240,140,140,0)');
  c.fillStyle = bl; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
  c.beginPath(); c.arc(X(hx), Y(hy), S(hr), 0, Math.PI * 2);
  c.lineWidth = S(LW * 1.15); c.strokeStyle = OUT; c.stroke();

  // flat cap
  c.beginPath();
  c.moveTo(X(hx - 0.25), Y(hy + 0.12));
  c.bezierCurveTo(X(hx - 0.26), Y(hy + 0.33), X(hx + 0.2), Y(hy + 0.36), X(hx + 0.27), Y(hy + 0.15));
  c.quadraticCurveTo(X(hx + 0.35), Y(hy + 0.125), X(hx + 0.37), Y(hy + 0.11));
  c.quadraticCurveTo(X(hx + 0.2), Y(hy + 0.085), X(hx + 0.02), Y(hy + 0.12));
  c.quadraticCurveTo(X(hx - 0.12), Y(hy + 0.14), X(hx - 0.25), Y(hy + 0.12));
  c.closePath();
  const cg = c.createLinearGradient(0, Y(hy + 0.34), 0, Y(hy + 0.1));
  cg.addColorStop(0, '#a3a4aa'); cg.addColorStop(1, '#6f7077');
  sf(c, cg);
  c.strokeStyle = 'rgba(40,40,45,0.6)'; c.lineWidth = S(0.005);
  [[-0.05, 0.31, -0.12, 0.14], [0.08, 0.31, 0.1, 0.13]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(X(hx + a), Y(hy + b)); c.quadraticCurveTo(X(hx + (a + d) / 2 + 0.02), Y(hy + (b + e) / 2), X(hx + d), Y(hy + e)); c.stroke(); });
  c.fillStyle = '#5c5d63'; c.beginPath(); c.arc(X(hx + 0.02), Y(hy + 0.31), S(0.012), 0, Math.PI * 2); c.fill();

  // eyes: half-lidded and pleased, looking right
  const blink = (t % 3.1) > 2.95;
  for (const [ex, ey, s] of [[hx + 0.055, hy - 0.005, 0.95], [hx + 0.185, hy, 1.0]] as const) {
    const rx = 0.046 * s, ry = 0.056 * s;
    c.beginPath(); c.ellipse(X(ex), Y(ey), S(rx), S(ry), 0, 0, Math.PI * 2);
    sf(c, '#ffffff', LW * 0.75);
    if (!blink) {
      c.save(); c.beginPath(); c.ellipse(X(ex), Y(ey), S(rx), S(ry), 0, 0, Math.PI * 2); c.clip();
      c.fillStyle = '#1a120e'; c.beginPath(); c.arc(X(ex + 0.015), Y(ey - 0.012), S(0.026), 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(X(ex + 0.022), Y(ey - 0.002), S(0.007), 0, Math.PI * 2); c.fill();
      // heavy upper lid
      c.fillStyle = '#f2e3e0'; c.fillRect(X(ex - 0.06), Y(ey + 0.07), S(0.12), S(0.07));
      c.restore();
      c.beginPath(); c.moveTo(X(ex - rx * 1.05), Y(ey + 0.002)); c.quadraticCurveTo(X(ex), Y(ey + 0.012), X(ex + rx * 1.05), Y(ey + 0.004));
      c.lineWidth = S(LW * 0.9); c.strokeStyle = OUT; c.stroke();
    } else {
      c.fillStyle = '#f2e3e0'; c.beginPath(); c.ellipse(X(ex), Y(ey), S(rx), S(ry), 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(X(ex - rx), Y(ey - 0.01)); c.quadraticCurveTo(X(ex), Y(ey - 0.03), X(ex + rx), Y(ey - 0.01)); c.lineWidth = S(LW * 0.9); c.stroke();
    }
    // brows
    c.beginPath(); c.moveTo(X(ex - 0.04), Y(ey + 0.085 + (s < 1 ? 0.004 : -0.004))); c.quadraticCurveTo(X(ex), Y(ey + 0.1), X(ex + 0.045), Y(ey + 0.088));
    c.lineWidth = S(0.016); c.strokeStyle = '#2a1a12'; c.stroke();
  }
  // moustache + small smile
  const mx = hx + 0.165, my = hy - 0.105;
  c.beginPath();
  c.moveTo(X(mx), Y(my + 0.02));
  c.bezierCurveTo(X(mx - 0.03), Y(my + 0.045), X(mx - 0.085), Y(my + 0.03), X(mx - 0.085), Y(my - 0.01));
  c.quadraticCurveTo(X(mx - 0.05), Y(my + 0.0), X(mx), Y(my - 0.005));
  c.quadraticCurveTo(X(mx + 0.05), Y(my + 0.0), X(mx + 0.085), Y(my - 0.01));
  c.bezierCurveTo(X(mx + 0.085), Y(my + 0.03), X(mx + 0.03), Y(my + 0.045), X(mx), Y(my + 0.02));
  const mg = c.createLinearGradient(0, Y(my + 0.04), 0, Y(my - 0.01));
  mg.addColorStop(0, '#f09a3a'); mg.addColorStop(1, '#c86a1e');
  sf(c, mg, LW * 0.8);
  c.beginPath(); c.moveTo(X(mx - 0.035), Y(my - 0.045)); c.quadraticCurveTo(X(mx - 0.005), Y(my - 0.065), X(mx + 0.03), Y(my - 0.048));
  c.lineWidth = S(LW * 0.7); c.strokeStyle = OUT; c.stroke();

  // near arm over the body, to the near hand
  limb(c, [shN, elbow(shN, hands[0], 0.1), hands[0]], 0.02, '#1b1a22');
  ball(c, hands[0][0], hands[0][1], 0.036);
  ball(c, hands[1][0], hands[1][1], 0.034);
}

const SHADOW = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 });
export const WORKER_POS = new THREE.Vector3(1.9, 0.0, 1.95);
export function WorkerCard({ t }: { t: number }) {
  const camera = useThree((s) => s.camera);
  const { cv, tex, mat, depth, geo } = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = Math.round(CW * PPM); cv.height = Math.round(CH * PPM);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, color: new THREE.Color(0.86, 0.84, 0.82) });
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    const geo = new THREE.PlaneGeometry(CW, CH); geo.translate(0, CH / 2, 0);
    return { cv, tex, mat, depth, geo };
  }, []);
  const yaw = Math.atan2(camera.position.x - WORKER_POS.x, camera.position.z - WORKER_POS.z);
  // put the hands exactly on the 3D ring: project rim points onto the card plane along camera rays
  const n = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const onCard = (P: THREE.Vector3): [number, number] => {
    const C = camera.position, d = P.clone().sub(C);
    const s = WORKER_POS.clone().sub(C).dot(n) / d.dot(n);
    const Q = C.clone().add(d.multiplyScalar(s)).sub(WORKER_POS);
    return [Q.dot(r), Q.y];
  };
  const hands: [number, number][] = [onCard(ringPoint(Math.PI * 1.02, 1)), onCard(ringPoint(Math.PI * 0.2, 1))];
  drawWorker(cv.getContext('2d')!, hands, t);
  tex.needsUpdate = true;
  return (
    <>
      <mesh geometry={geo} material={mat} position={WORKER_POS} rotation={[0, yaw, 0]} renderOrder={2} />
      <mesh geometry={geo} material={SHADOW} customDepthMaterial={depth} position={WORKER_POS} rotation={[0, Math.atan2(5.6 - WORKER_POS.x, 2.4 - WORKER_POS.z), 0]} castShadow />
    </>
  );
}
