// ep35 · THE GEOGRAPHY LESSON (England, two weeks before): a 2004 classroom, kids at desks, a CRT on a trolley playing the clip.
// Built once; per frame only the TV's canvas, its glow and the room's visibility change. Room-local metres; the group sits at CLS.
import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {model, ph, tx} from './assets35';

export const CLS: [number, number, number] = [0, 0, -400];
export const ROOM = {x0: -4.2, x1: 4.2, z0: -4.0, z1: 4.0, h: 3.0};
/** the TV screen's centre and size (room-local), facing -z, toward the class */
export const SCREEN = {x: 0.95, y: 1.3, z: 3.18, w: 0.56, h: 0.42};
export const wc = (p: [number, number, number]): [number, number, number] => [p[0] + CLS[0], p[1] + CLS[1], p[2] + CLS[2]];

const sm = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hs = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, shadow = true) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m;
};

// ---------------- painted things on the walls ----------------
function mapPoster() { // a world map: blobby continents on a pale sea, a grid, a frame
  const c = canvas(512, 320), x = c.getContext('2d')!;
  x.fillStyle = '#cfe6ef'; x.fillRect(0, 0, 512, 320);
  x.strokeStyle = '#a9cbd8'; x.lineWidth = 1;
  for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(i * 512 / 12, 0); x.lineTo(i * 512 / 12, 320); x.stroke(); }
  for (let j = 1; j < 7; j++) { x.beginPath(); x.moveTo(0, j * 320 / 7); x.lineTo(512, j * 320 / 7); x.stroke(); }
  const land: [number, number, number, number, string][] = [ // cx, cy, rx, ry, colour
    [110, 95, 62, 48, '#9fc46a'], [150, 210, 30, 62, '#b8cf72'], [258, 92, 34, 30, '#e3c66a'], [270, 175, 38, 66, '#d9b25a'],
    [355, 95, 86, 44, '#a8c86c'], [390, 160, 30, 24, '#9fc46a'], [440, 238, 34, 22, '#e0b65c'], [250, 300, 180, 10, '#f4f6f6'],
  ];
  for (const [cx, cy, rx, ry, col] of land) {
    x.fillStyle = col; x.beginPath();
    for (let a = 0; a <= 40; a++) { const th = (a / 40) * Math.PI * 2, r = 1 + 0.18 * Math.sin(th * 3 + cx) + 0.1 * Math.sin(th * 7 + cy); x.lineTo(cx + Math.cos(th) * rx * r, cy + Math.sin(th) * ry * r); }
    x.closePath(); x.fill(); x.strokeStyle = '#6f8f4a'; x.lineWidth = 1.5; x.stroke();
  }
  x.strokeStyle = '#2d3b52'; x.lineWidth = 10; x.strokeRect(5, 5, 502, 310);
  return ctex(c);
}
function layersPoster() { // the Earth cut open: crust, mantle, core (a geography room staple)
  const c = canvas(256, 340), x = c.getContext('2d')!;
  x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, 256, 340);
  const cx = 128, cy = 150;
  for (const [r, col] of [[100, '#5b8fd0'], [92, '#8a6a46'], [78, '#e8813a'], [46, '#f6c447'], [24, '#fff1a8']] as [number, string][]) { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#fbf6e8'; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, 104, -Math.PI / 2, 0); x.closePath(); x.fill();
  x.fillStyle = '#2d3b52'; for (let i = 0; i < 4; i++) x.fillRect(40, 268 + i * 16, 176 - i * 30, 7);
  x.strokeStyle = '#2d3b52'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 334);
  return ctex(c);
}
function boardTex() { // the whiteboard after a lesson: a few marker diagrams, wiped smears
  const c = canvas(512, 256), x = c.getContext('2d')!;
  x.fillStyle = '#f3f5f4'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(150,160,170,${0.05 + 0.04 * hs(i)})`; x.beginPath(); x.ellipse(60 + hs(i * 3) * 400, 40 + hs(i * 5) * 170, 70, 18, hs(i) * 0.4, 0, Math.PI * 2); x.fill(); }
  x.lineCap = 'round'; x.lineJoin = 'round';
  // a wave drawing and a coast, in blue marker
  x.strokeStyle = '#2459b8'; x.lineWidth = 4; x.beginPath();
  for (let i = 0; i <= 60; i++) { const px = 40 + i * 4, py = 120 - 26 * Math.exp(-Math.pow((i - 30) / 7, 2)) + 3 * Math.sin(i * 0.8); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
  x.beginPath(); x.moveTo(40, 160); x.lineTo(200, 160); x.lineTo(280, 120); x.stroke();
  x.strokeStyle = '#c4362c'; x.lineWidth = 4; x.beginPath(); x.moveTo(150, 170); x.lineTo(170, 150); x.moveTo(160, 172); x.lineTo(182, 150); x.stroke();
  // arrows and squiggles that stand for words
  x.strokeStyle = '#1f2a3a'; x.lineWidth = 3;
  for (let r = 0; r < 4; r++) { x.beginPath(); for (let i = 0; i <= 30; i++) { const px = 330 + i * 5, py = 50 + r * 36 + 4 * Math.sin(i * 1.7 + r); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
  x.strokeStyle = '#b8bfc6'; x.lineWidth = 8; x.strokeRect(4, 4, 504, 248);
  return ctex(c);
}
function displayTex() { // pupils' work pinned up: bright paper sheets on a cork board
  const c = canvas(512, 256), x = c.getContext('2d')!;
  x.fillStyle = '#b78a5a'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(90,60,30,${0.15 * hs(i * 7)})`; x.fillRect(hs(i) * 512, hs(i * 3) * 256, 2, 2); }
  const P = ['#ffe36b', '#7fd0ff', '#ff8fb0', '#9be37a', '#ffffff', '#ffb560', '#c6a7ff'];
  for (let k = 0; k < 9; k++) {
    const px = 18 + (k % 5) * 98 + hs(k) * 10, py = 16 + Math.floor(k / 5) * 120 + hs(k * 3) * 10, w = 80, h = 100;
    x.save(); x.translate(px + w / 2, py + h / 2); x.rotate((hs(k * 9) - 0.5) * 0.12);
    x.fillStyle = P[k % P.length]; x.fillRect(-w / 2, -h / 2, w, h);
    x.strokeStyle = ['#e2483d', '#2459b8', '#2f9a52', '#8a62d0'][k % 4]; x.lineWidth = 3;
    x.beginPath(); x.arc(-8, -18, 16 + hs(k) * 8, 0, Math.PI * 2); x.stroke();
    for (let r = 0; r < 3; r++) { x.beginPath(); x.moveTo(-30, 14 + r * 12); x.lineTo(30 - hs(k + r) * 20, 14 + r * 12); x.stroke(); }
    x.fillStyle = '#d23c3c'; x.beginPath(); x.arc(0, -h / 2 + 6, 4, 0, Math.PI * 2); x.fill();
    x.restore();
  }
  return ctex(c);
}
function clockTex() {
  const c = canvas(256, 256), x = c.getContext('2d')!;
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 120, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#1f2a3a'; x.lineWidth = 12; x.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; x.lineWidth = i % 3 ? 4 : 8; x.beginPath(); x.moveTo(128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); x.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); x.stroke(); }
  const hand = (a: number, l: number, w: number) => { x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); };
  hand(((10 + 40 / 60) / 12) * Math.PI * 2, 58, 9); hand((40 / 60) * Math.PI * 2, 88, 6);
  return ctex(c);
}
function ceilingTex() { // suspended ceiling tiles
  const c = canvas(256, 256), x = c.getContext('2d')!;
  x.fillStyle = '#eeece6'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(120,115,105,${0.18 * hs(i * 5)})`; x.fillRect(hs(i) * 256, hs(i * 3) * 256, 1.5, 1.5); }
  x.strokeStyle = '#c9c6bd'; x.lineWidth = 6; x.strokeRect(0, 0, 256, 256);
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 13); return t;
}

// ---------------- the clip on the TV (a 2D 'documentary': the shore's foam, the sea pulling back, then the cross-section) ----------------
const TVW = 512, TVH = 384;
function drawClip(x: CanvasRenderingContext2D, t: number) {
  const u = t - 11.6; // seconds of the clip
  // A: the beach footage, starting as a close-up of foam (to match the real foam we came from) and zooming out
  const zoom = 1 + 3.2 * (1 - sm(0.25, 1.6, u));
  const wl = 0.6 - 0.1 * sm(1.2, 3.0, u); // the waterline climbs the frame: the sea draws back
  x.save();
  x.translate(TVW / 2, TVH * wl); x.scale(zoom, zoom); x.translate(-TVW / 2, -TVH * wl);
  let g = x.createLinearGradient(0, 0, 0, TVH * 0.35); g.addColorStop(0, '#7ec3ea'); g.addColorStop(1, '#d8eef4'); x.fillStyle = g; x.fillRect(-TVW, -TVH, TVW * 3, TVH * 1.35 + 1);
  g = x.createLinearGradient(0, TVH * 0.35, 0, TVH * wl); g.addColorStop(0, '#1f6fa0'); g.addColorStop(1, '#2fb3b0'); x.fillStyle = g; x.fillRect(-TVW, TVH * 0.35, TVW * 3, TVH * (wl - 0.35) + 1);
  g = x.createLinearGradient(0, TVH * wl, 0, TVH); g.addColorStop(0, '#b9a582'); g.addColorStop(0.25, '#e4d6b8'); g.addColorStop(1, '#efe4cc'); x.fillStyle = g; x.fillRect(-TVW, TVH * wl, TVW * 3, TVH * 2);
  // the foam on the waterline: many bubbles, crawling
  for (let i = 0; i < 520; i++) {
    const px = ((hs(i) * TVW * 1.2 + u * 6 * (hs(i * 3) - 0.5)) % (TVW * 1.2)) - TVW * 0.1;
    const py = TVH * wl + (hs(i * 7) - 0.35) * 22 + 2 * Math.sin(u * 2 + i);
    const r = 1.2 + 3.6 * hs(i * 11) * hs(i * 13);
    x.fillStyle = `rgba(255,255,255,${0.55 + 0.4 * hs(i * 17)})`; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
  }
  // a few people, small and dark, on the sand
  x.fillStyle = '#3a3330';
  for (let i = 0; i < 6; i++) { const px = 60 + i * 74 + 10 * Math.sin(u * 0.6 + i), py = TVH * 0.78 + hs(i) * 30; x.fillRect(px, py - 14, 4, 14); x.beginPath(); x.arc(px + 2, py - 17, 3, 0, Math.PI * 2); x.fill(); }
  x.restore();
  // B: the diagram, crossfading in as the teacher talks
  const b = sm(3.0, 3.7, u);
  if (b > 0) {
    x.globalAlpha = b;
    g = x.createLinearGradient(0, 0, 0, TVH); g.addColorStop(0, '#9fd4ef'); g.addColorStop(0.12, '#9fd4ef'); g.addColorStop(0.13, '#2a8fc7'); g.addColorStop(0.62, '#0d3e72'); g.addColorStop(1, '#08294f');
    x.fillStyle = g; x.fillRect(0, 0, TVW, TVH);
    x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 2; x.beginPath();
    for (let i = 0; i <= 64; i++) { const px = i * 8, py = TVH * 0.125 + 2.5 * Math.sin(i * 0.5 + u * 2.4); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    const jolt = 6 * sm(16.36, 16.6, t) * (1 - sm(16.9, 17.6, t)); // «زلزال»: the edge jerks
    // two plates meeting under the sea: the left one dives under the right one
    const plate = (pts: [number, number][], col: string, dy: number) => {
      x.fillStyle = col; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py + dy) : x.moveTo(px, py + dy))); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,240,210,0.25)'; x.lineWidth = 1.5;
      for (let k = 1; k < 5; k++) { x.beginPath(); pts.slice(0, 2).forEach(([px, py], i) => { const yy = py + dy + k * 14; i ? x.lineTo(px, yy) : x.moveTo(px, yy); }); x.stroke(); }
    };
    plate([[0, 262], [250, 286], [330, 384], [0, 384]], '#5d4a3c', 0);
    plate([[250, 272], [512, 250], [512, 384], [300, 384]], '#6e5847', -jolt);
    x.fillStyle = 'rgba(214,190,140,0.9)'; x.fillRect(0, 258, 250, 6); x.save(); x.translate(0, -jolt); x.beginPath(); x.moveTo(250, 268); x.lineTo(512, 246); x.lineTo(512, 252); x.lineTo(250, 274); x.fill(); x.restore();
    x.fillStyle = '#e04b3c'; x.beginPath(); x.arc(262, 300, 5 + 3 * Math.sin(u * 6) * (t > 16.36 ? 1 : 0), 0, Math.PI * 2); x.fill(); // where the plates lock
    x.globalAlpha = 1;
  }
  // the CRT: scanlines, a soft vignette and a slight glow in the middle
  x.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 0; y < TVH; y += 3) x.fillRect(0, y, TVW, 1);
  const v = x.createRadialGradient(TVW / 2, TVH / 2, TVH * 0.3, TVW / 2, TVH / 2, TVW * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)'); x.fillStyle = v; x.fillRect(0, 0, TVW, TVH);
}

// ---------------- the room ----------------
type Cls = {root: THREE.Group; tv: CanvasRenderingContext2D; tvTex: THREE.CanvasTexture; glow: THREE.PointLight};
function buildClassroom(): Cls {
  const root = new THREE.Group(); root.position.set(...CLS);
  const {x0, x1, z0, z1, h} = ROOM, W = x1 - x0, D = z1 - z0, T = 0.2;
  // floor: old school linoleum; walls: plaster, painted a pale school cream above a blue-grey dado
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({...ph('old_linoleum_flooring_01', [W / 2.2, D / 2.2]), color: '#e6ded0', roughness: 0.7}));
  floor.rotation.x = -Math.PI / 2; floor.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); floor.receiveShadow = true; root.add(floor);
  const wallM = new THREE.MeshStandardMaterial({...ph('plastered_wall', [3, 1.2]), color: '#f6edd8', roughness: 0.95});
  const dadoM = new THREE.MeshStandardMaterial({...ph('plastered_wall', [3, 0.4]), color: '#8fa7b8', roughness: 0.85});
  const trimM = new THREE.MeshStandardMaterial({color: '#f4f2ec', roughness: 0.6});
  const DADO = 0.95;
  // back (-z) and front (+z) and left (-x) walls are solid; the right (+x) wall has three tall windows to the winter sun
  for (const [cx, cz, w, d] of [[(x0 + x1) / 2, z0 - T / 2, W + 2 * T, T], [(x0 + x1) / 2, z1 + T / 2, W + 2 * T, T], [x0 - T / 2, (z0 + z1) / 2, T, D]] as [number, number, number, number][]) {
    root.add(box(w, h - DADO, d, wallM, cx, DADO + (h - DADO) / 2, cz)); root.add(box(w, DADO, d, dadoM, cx, DADO / 2, cz));
  }
  const SILL = 0.9, HEAD = 2.55, WIN = [-2.6, 0, 2.6], WW = 1.7, wx = x1 + T / 2;
  root.add(box(T, SILL, D, dadoM, wx, SILL / 2, (z0 + z1) / 2)); root.add(box(T, h - HEAD, D, wallM, wx, (HEAD + h) / 2, (z0 + z1) / 2));
  const piers = [z0, ...WIN.flatMap((c) => [c - WW / 2, c + WW / 2]), z1];
  for (let i = 0; i < piers.length; i += 2) { const a = piers[i], b = piers[i + 1]; if (b - a > 0.01) root.add(box(T, HEAD - SILL, b - a, wallM, wx, (SILL + HEAD) / 2, (a + b) / 2)); }
  // window frames (white), glazing bars, and faint glass
  const glassM = new THREE.MeshPhysicalMaterial({color: '#dfeff5', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.12, depthWrite: false});
  for (const c of WIN) {
    const fr = new THREE.Group(); fr.position.set(x1 + 0.02, 0, c);
    fr.add(box(0.06, 0.06, WW, trimM, 0, SILL + 0.03, 0)); fr.add(box(0.06, 0.06, WW, trimM, 0, HEAD - 0.03, 0)); fr.add(box(0.06, 0.06, WW, trimM, 0, 1.95, 0));
    for (const dz of [-WW / 2 + 0.03, 0, WW / 2 - 0.03]) fr.add(box(0.06, HEAD - SILL, 0.05, trimM, 0, (SILL + HEAD) / 2, dz));
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(WW, HEAD - SILL), glassM); gl.rotation.y = -Math.PI / 2; gl.position.set(0.02, (SILL + HEAD) / 2, 0); fr.add(gl);
    fr.add(box(0.22, 0.04, WW + 0.1, trimM, -0.1, SILL + 0.02, 0)); // the sill inside, where plants stand
    root.add(fr);
  }
  // the ceiling: suspended tiles with fluorescent panels that glow
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.4, D + 0.4), new THREE.MeshStandardMaterial({map: ceilingTex(), roughness: 0.95}));
  ceil.rotation.x = Math.PI / 2; ceil.position.set((x0 + x1) / 2, h, (z0 + z1) / 2); ceil.receiveShadow = true; root.add(ceil);
  const roof = box(W + 2 * T, 0.12, D + 2 * T, trimM, (x0 + x1) / 2, h + 0.07, (z0 + z1) / 2); root.add(roof);
  const lampM = new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#f4fbff', emissiveIntensity: 1.25});
  for (const lx of [-2.2, 0.2, 2.6]) for (const lz of [-2.4, 0.2, 2.8]) { const l = box(0.6, 0.03, 1.2, lampM, lx, h - 0.016, lz, false); l.castShadow = false; root.add(l); }
  for (const [lx, lz] of [[-1.6, -1.2], [1.4, 1.6]]) { const p = new THREE.PointLight('#f2f6ff', 9, 9, 2); p.position.set(lx, h - 0.3, lz); root.add(p); }
  // the front: a whiteboard, the map, the Earth's layers; the back: pupils' work; a clock over the door side
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshStandardMaterial({map: boardTex(), roughness: 0.25})); board.rotation.y = Math.PI; board.position.set(-1.2, 1.65, z1 - 0.01); root.add(board);
  root.add(box(2.7, 0.06, 0.1, trimM, -1.2, 0.98, z1 - 0.05));
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.9), new THREE.MeshStandardMaterial({map: mapPoster(), roughness: 0.6})); mp.rotation.y = Math.PI; mp.position.set(2.6, 1.85, z1 - 0.01); root.add(mp);
  const ly = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshStandardMaterial({map: layersPoster(), roughness: 0.6})); ly.rotation.y = Math.PI / 2; ly.position.set(x0 + 0.01, 1.75, 2.2); root.add(ly);
  const dp = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.5), new THREE.MeshStandardMaterial({map: displayTex(), roughness: 0.9})); dp.position.set(-0.2, 1.75, z0 + 0.01); root.add(dp);
  const ck = new THREE.Mesh(new THREE.CircleGeometry(0.17, 40), new THREE.MeshStandardMaterial({map: clockTex(), roughness: 0.4})); ck.rotation.y = Math.PI / 2; ck.position.set(x0 + 0.01, 2.45, -0.6); root.add(ck);
  // the door, back-left
  // painted school door (the plank scan read as a brick wall from across the room): a frame, a glass panel, a steel handle and kick plate
  const doorM = new THREE.MeshStandardMaterial({...ph('plastered_wall', [0.6, 1.2]), color: '#5d7f99', roughness: 0.55});
  const frameM = new THREE.MeshStandardMaterial({color: '#e9e4d8', roughness: 0.5});
  const steelD = new THREE.MeshStandardMaterial({color: '#c9ccd0', roughness: 0.3, metalness: 0.9});
  root.add(box(0.06, 2.15, 1.04, frameM, x0 + 0.02, 1.075, -3.0));
  const door = box(0.05, 2.05, 0.92, doorM, x0 + 0.05, 1.025, -3.0); root.add(door);
  root.add(box(0.01, 0.5, 0.32, new THREE.MeshStandardMaterial({color: '#9fb6c4', roughness: 0.08, metalness: 0.2}), x0 + 0.08, 1.5, -3.15));
  root.add(box(0.05, 0.03, 0.14, steelD, x0 + 0.1, 1.0, -2.68));
  root.add(box(0.01, 0.22, 0.88, steelD, x0 + 0.08, 0.13, -3.0));
  // pupils' desks and chairs: 3 rows of 4, facing the front (+z)
  for (const p of DESKS) {
    const ch = model('SchoolChair_01', 0.78); if (ch) { ch.position.set(p[0], 0, p[1]); ch.rotation.y = (hs(p[0] * 3 + p[1]) - 0.5) * 0.08; root.add(ch); }
    const dk = model('SchoolDesk_01', 0.69); if (dk) { dk.position.set(p[0], 0, p[1] + 0.45); root.add(dk); }
  }
  // the teacher's desk, back to the side wall, with a plant and a pile of books
  const tdesk = new THREE.Group(); tdesk.position.set(-3.1, 0, 2.6); tdesk.rotation.y = Math.PI / 2;
  const deskTop = new THREE.MeshStandardMaterial({...ph('wood_floor_deck', [1, 1]), color: '#d7b48c', roughness: 0.55});
  tdesk.add(box(1.4, 0.04, 0.7, deskTop, 0, 0.74, 0)); for (const sx of [-0.66, 0.66]) tdesk.add(box(0.06, 0.72, 0.66, deskTop, sx, 0.36, 0));
  const BK = ['#c4362c', '#2459b8', '#2f9a52', '#e8b23a'];
  for (let i = 0; i < 4; i++) tdesk.add(box(0.28, 0.05, 0.2, new THREE.MeshStandardMaterial({color: BK[i], roughness: 0.7}), -0.35, 0.785 + i * 0.05, 0.05 * Math.sin(i)));
  const pl = model('potted_plant_02', 0.42); if (pl) { pl.position.set(0.45, 0.76, 0); tdesk.add(pl); }
  root.add(tdesk);
  for (const c of [-2.6, 2.6]) { const pw = model('potted_plant_02', 0.34); if (pw) { pw.position.set(x1 - 0.1, SILL + 0.04, c + 0.4); root.add(pw); } }
  // the TV on its trolley: a 2004 CRT, dark grey plastic; a video recorder on the shelf below
  const tv = new THREE.Group(); tv.position.set(SCREEN.x, 0, SCREEN.z + 0.24);
  const plastic = new THREE.MeshStandardMaterial({color: '#2b2e33', roughness: 0.45, metalness: 0.05});
  const steel = new THREE.MeshStandardMaterial({color: '#8b9096', roughness: 0.35, metalness: 0.8});
  for (const [sx, sz] of [[-0.36, -0.26], [0.36, -0.26], [-0.36, 0.26], [0.36, 0.26]]) tv.add(box(0.03, 1.02, 0.03, steel, sx, 0.56, sz));
  for (const y of [0.3, 1.06]) tv.add(box(0.78, 0.03, 0.58, plastic, 0, y, 0));
  for (const [sx, sz] of [[-0.36, -0.26], [0.36, -0.26], [-0.36, 0.26], [0.36, 0.26]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), plastic); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.035, sz); tv.add(w); }
  tv.add(box(0.44, 0.09, 0.3, plastic, 0, 0.36, -0.02)); // the VCR
  const vcrLed = box(0.03, 0.012, 0.005, new THREE.MeshBasicMaterial({color: '#7dff8a'}), 0.15, 0.37, -0.172, false); tv.add(vcrLed);
  const body = box(0.68, 0.54, 0.24, plastic, 0, 1.33, -0.12); tv.add(body);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.3, 4, 1), plastic); back.rotation.set(Math.PI / 2, Math.PI / 4, 0); back.position.set(0, 1.32, 0.14); back.castShadow = true; tv.add(back);
  const cv = canvas(TVW, TVH), ctx = cv.getContext('2d')!, tvTex = ctex(cv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({map: tvTex, toneMapped: false}));
  scr.rotation.y = Math.PI; scr.position.set(0, SCREEN.y, -0.245); tv.add(scr);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w + 0.02, SCREEN.h + 0.02), new THREE.MeshPhysicalMaterial({color: '#000000', roughness: 0.06, transparent: true, opacity: 0.18, depthWrite: false, clearcoat: 1}));
  glass.rotation.y = Math.PI; glass.position.set(0, SCREEN.y, -0.248); void glass;
  root.add(tv);
  const glow = new THREE.PointLight('#9fe0ff', 1.6, 5, 2); glow.position.set(SCREEN.x, SCREEN.y - 0.4, SCREEN.z - 1.2); root.add(glow);
  // outside: a school field, a hedge and bare winter trees under the sky
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({color: '#6f8f4a', roughness: 1})); grass.rotation.x = -Math.PI / 2; grass.position.set(x1 + 60, -0.3, 0); grass.receiveShadow = true; root.add(grass);
  const hedgeM = new THREE.MeshStandardMaterial({color: '#3f5a2c', roughness: 1});
  root.add(box(1.2, 1.4, 60, hedgeM, x1 + 18, 0.4, 0));
  const barkM = new THREE.MeshStandardMaterial({color: '#4a3c32', roughness: 1});
  for (let i = 0; i < 7; i++) {
    const tr = new THREE.Group(); tr.position.set(x1 + 24 + hs(i) * 14, -0.3, -18 + i * 6);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 6, 8), barkM); trunk.position.y = 3; trunk.castShadow = true; tr.add(trunk);
    for (let k = 0; k < 7; k++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 2.8, 6), barkM); const a = (k / 7) * Math.PI * 2 + i; br.position.set(Math.cos(a) * 0.7, 4.6 + hs(k + i) * 1.4, Math.sin(a) * 0.7); br.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); tr.add(br); }
    root.add(tr);
  }
  return {root, tv: ctx, tvTex, glow};
}
/** chair positions (room-local x, z) of the 12 pupils; Tilly sits in the middle row, second from the window */
export const DESKS: [number, number][] = [];
for (const z of [-2.6, -1.1, 0.4]) for (const x of [-2.5, -0.85, 0.85, 2.5]) DESKS.push([x, z]);
export const TILLY_DESK = 6; // middle row, x = 0.85

export const Classroom: React.FC<{t: number; show: boolean}> = ({t, show}) => {
  const {scene} = useThree();
  const C = useMemo(buildClassroom, []);
  useLayoutEffect(() => { scene.add(C.root); return () => { scene.remove(C.root); }; }, [scene, C]);
  useLayoutEffect(() => {
    C.root.visible = show;
    if (!show) return;
    drawClip(C.tv, t); C.tvTex.needsUpdate = true;
    const u = t - 11.6; // the screen's light on the room: sea-blue on the beach, deeper blue on the diagram
    C.glow.color.set(u < 3.2 ? '#a8e6ff' : '#5fa8ff'); C.glow.intensity = 1.6 + 0.2 * Math.sin(t * 9) * 0.3;
  });
  return null;
};
export const TV_SCREEN_WORLD: [number, number, number] = wc([SCREEN.x, SCREEN.y, SCREEN.z - 0.005]);
