/* The set: Commercial Street, Boston, 1919, as a clean painted model: the riveted tank, brick warehouses, cobbles, lamps, barrels. Metres; the tank stands at the origin, the street runs along +z. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Builder} from '../../kit34/builder';
import {mat, rnd, shade, tex} from './look';

type C = CanvasRenderingContext2D;
export const R = 9, TH = 17.5, ROWS = 6, COLS = 22; // the tank
export const STREET = 6.3; // half width between the façades
const INKL = 'rgba(43,26,36,';
const rr = (c: C, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

// ---------- textures ----------
const cobble = () => tex(1024, 1024, (c, W, H) => {
  const r = rnd(7); c.fillStyle = '#93808a'; c.fillRect(0, 0, W, H); const rows = 14, rh = H / rows;
  for (let j = 0; j < rows; j++) { const n = 9, off = (j % 2) * 0.5; for (let i = -1; i <= n; i++) {
    const w = W / n, x = (i + off) * w + 4 + (r() - 0.5) * 5, y = j * rh + 4, cw = w - 9, ch = rh - 9, v = r(), base = ['#dccbb8', '#d3c1b6', '#e6d6c0', '#cbbcbc', '#dfcdbf'][Math.floor(v * 5)];
    const g = c.createLinearGradient(x, y, x, y + ch); g.addColorStop(0, shade(base, 0.05)); g.addColorStop(0.6, base); g.addColorStop(1, shade(base, -0.08)); c.fillStyle = g; rr(c, x, y, cw, ch, 17 + r() * 6); c.fill(); c.lineWidth = 3; c.strokeStyle = INKL + '0.42)'; c.stroke();
    c.strokeStyle = 'rgba(255,250,240,0.55)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 18, y + 10); c.lineTo(x + cw * (0.35 + 0.3 * r()), y + 9); c.stroke();
    if (r() < 0.25) { c.fillStyle = INKL + '0.22)'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + 20 + r() * (cw - 40), y + 18 + r() * (ch - 34), 2 + r() * 2.5, 0, 7); c.fill(); } }
  } }
});
const slabs = () => tex(512, 1024, (c, W, H) => { const r = rnd(4); c.fillStyle = '#8d8496'; c.fillRect(0, 0, W, H); for (let j = 0; j < 4; j++) { const b = ['#e2d7cb', '#d9cdc6', '#e8ddcf', '#d6ccca'][j], y = j * 256 + 4; const g = c.createLinearGradient(0, y, W, y + 248); g.addColorStop(0, shade(b, 0.03)); g.addColorStop(1, shade(b, -0.04)); c.fillStyle = g; rr(c, 5, y, W - 10, 248, 10); c.fill(); c.lineWidth = 3; c.strokeStyle = INKL + '0.4)'; c.stroke(); for (let k = 0; k < 7; k++) { c.fillStyle = INKL + '0.14)'; c.beginPath(); c.arc(20 + r() * (W - 40), y + 20 + r() * 210, 2 + r() * 4, 0, 7); c.fill(); } } });
const brick = (base: string, mortar: string, seed: number) => tex(1024, 1024, (c, W, H) => {
  const r = rnd(seed); c.fillStyle = mortar; c.fillRect(0, 0, W, H); const rows = 24, rh = H / rows, n = 8, w = W / n;
  for (let j = 0; j < rows; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2) * 0.5) * w + 3, y = j * rh + 3, col = shade(base, (r() - 0.5) * 0.07, (r() - 0.5) * 0.012); c.fillStyle = col; rr(c, x, y, w - 6, rh - 6, 5); c.fill(); if (r() < 0.16) { c.fillStyle = shade(base, -0.09); rr(c, x, y, w - 6, rh - 6, 5); c.fill(); } c.fillStyle = 'rgba(255,240,225,0.2)'; c.fillRect(x + 6, y + 3, w - 20, 4); c.fillStyle = INKL + '0.16)'; c.fillRect(x + 4, y + rh - 11, w - 14, 4); }
});
const clap = (base: string) => tex(256, 512, (c, W, H) => { for (let j = 0; j < 8; j++) { const y = j * 64, g = c.createLinearGradient(0, y, 0, y + 64); g.addColorStop(0, shade(base, 0.05)); g.addColorStop(0.8, base); g.addColorStop(0.9, shade(base, -0.13)); g.addColorStop(1, shade(base, -0.16)); c.fillStyle = g; c.fillRect(0, y, W, 64); c.fillStyle = INKL + '0.5)'; c.fillRect(0, y + 61, W, 3); } });
const wood = (base: string, seed: number, n = 5) => tex(512, 512, (c, W, H) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const x = (i * W) / n, w = W / n, b = shade(base, (r() - 0.5) * 0.06); const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, shade(b, 0.05)); g.addColorStop(1, shade(b, -0.05)); c.fillStyle = g; c.fillRect(x, 0, w, H); c.strokeStyle = shade(base, -0.13); c.lineWidth = 2.4; for (let k = 0; k < 4; k++) { const xx = x + 10 + r() * (w - 20), a = (r() - 0.5) * 14; c.beginPath(); c.moveTo(xx, -10); c.bezierCurveTo(xx + a, H * 0.3, xx - a, H * 0.6, xx, H + 10); c.stroke(); } c.fillStyle = INKL + '0.75)'; c.fillRect(x - 2, 0, 5, H); } });
const glass = () => tex(256, 384, (c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2f6fae'); g.addColorStop(0.5, '#6db7e6'); g.addColorStop(1, '#bfe8f6'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.save(); c.globalAlpha = 0.45; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(20, H); c.lineTo(150, 0); c.lineTo(200, 0); c.lineTo(70, H); c.fill(); c.beginPath(); c.moveTo(110, H); c.lineTo(236, 0); c.lineTo(250, 0); c.lineTo(124, H); c.fill(); c.restore(); });
const shopGlass = (kind: number) => tex(768, 512, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d4c79'); g.addColorStop(1, '#4d93bd'); c.fillStyle = g; c.fillRect(0, 0, W, H); const r = rnd(kind * 17 + 3); // goods on shelves
  for (let s = 0; s < 2; s++) { const y = 250 + s * 200; for (let x = 24; x < W - 60;) { const w = 40 + r() * 50, h = 60 + r() * 90, col = ['#f2b838', '#e4573c', '#f3e6cf', '#3fa58f', '#8b57b8', '#f08a3c'][Math.floor(r() * 6)]; c.fillStyle = col; rr(c, x, y - h, w, h, kind % 2 ? 22 : 8); c.fill(); c.lineWidth = 5; c.strokeStyle = '#2b1a24'; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(x + 8, y - h + 10, 7, h - 24); x += w + 14; } c.fillStyle = '#8a5a34'; c.fillRect(0, y, W, 16); c.fillStyle = '#2b1a24'; c.fillRect(0, y + 14, W, 5); }
  c.globalAlpha = 0.28; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(80, H); c.lineTo(330, 0); c.lineTo(450, 0); c.lineTo(200, H); c.fill(); });
const stripes = (a: string, b: string) => tex(512, 256, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? a : b; c.fillRect((i * W) / 8, 0, W / 8 + 1, H); } const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(40,16,60,0.18)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
export const sign = (text: string, bg: string, fg: string, w = 1024, h = 224, sub?: string) => tex(w, h, (c) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(40,16,60,0.25)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.lineWidth = 8; c.strokeStyle = fg; rr(c, 18, 18, w - 36, h - 36, 16); c.stroke(); c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${Math.round(h * (sub ? 0.5 : 0.62))}px Cairo`;
  const y = h * (sub ? 0.42 : 0.5); c.lineJoin = 'round'; c.lineWidth = h * 0.07; c.strokeStyle = '#2b1a24'; c.strokeText(text, w / 2, y); c.fillStyle = fg; c.fillText(text, w / 2, y); if (sub) { c.font = `800 ${Math.round(h * 0.2)}px Cairo`; c.fillText(sub, w / 2, h * 0.8); }
});
/** the tank's paint, unrolled: u = 0..1 round the whole tank (0.5 = the street side), sea-green panels, bolted seams, rust that ran from the leaks, the big letters */
const tankTex = () => tex(8192, 2560, (c, W, H) => {
  const r = rnd(21), pw = W / COLS, ph = H / ROWS;
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const b = shade('#1f9c93', (r() - 0.5) * 0.035, (r() - 0.5) * 0.012), x = i * pw, y = j * ph, g = c.createLinearGradient(x, y, x + pw * 0.3, y + ph); g.addColorStop(0, shade(b, 0.045)); g.addColorStop(1, shade(b, -0.035)); c.fillStyle = g; c.fillRect(x, y, pw + 1, ph + 1); }
  // a cream band with the letters, on the street side
  const cx = W / 2; c.save(); c.fillStyle = '#fff1d6'; c.beginPath(); c.roundRect(cx - 1150, H * 0.17, 2300, H * 0.42, 90); c.fill(); c.lineWidth = 26; c.strokeStyle = '#d8412f'; c.beginPath(); c.roundRect(cx - 1110, H * 0.17 + 40, 2220, H * 0.42 - 80, 60); c.stroke();
  c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = '900 800px Cairo'; c.lineWidth = 62; c.strokeStyle = '#2b1a24'; c.strokeText('دبس', cx, H * 0.325); c.fillStyle = '#d8412f'; c.fillText('دبس', cx, H * 0.325);
  c.font = '900 205px Cairo'; c.fillStyle = '#2b1a24'; c.fillText('بوسطن · ١٩١٩', cx, H * 0.518); c.restore();
  // seams: a dark joint, a light lip and a double row of rivets
  const riv = (x: number, y: number) => { c.beginPath(); c.arc(x, y + 3, 13, 0, 7); c.fillStyle = 'rgba(20,40,60,0.45)'; c.fill(); const g = c.createRadialGradient(x - 4, y - 4, 1, x, y, 12); g.addColorStop(0, '#e8fff8'); g.addColorStop(0.4, '#5cc4ba'); g.addColorStop(1, '#156a68'); c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = '#17434a'; c.stroke(); };
  for (let i = 0; i < COLS; i++) { const x = i * pw; c.fillStyle = '#153f49'; c.fillRect(x - 4, 0, 8, H); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x + 5, 0, 5, H); for (let y = 24; y < H; y += 46) { riv(x - 30, y); riv(x + 32, y); } }
  for (let j = 0; j <= ROWS; j++) { const y = j * ph; c.fillStyle = '#153f49'; c.fillRect(0, y - 5, W, 10); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(0, y + 6, W, 5); for (let x = 24; x < W; x += 46) { riv(x, y - 30); riv(x, y + 32); } }
  // rust and dried molasses under the seams
  for (let k = 0; k < 120; k++) { const i = Math.floor(r() * COLS), v = r() < 0.5, x = v ? i * pw + (r() - 0.5) * 30 : r() * W, y = v ? r() * H : Math.floor(r() * ROWS) * ph, L = 90 + r() * 420, w = 8 + r() * 20, g = c.createLinearGradient(0, y, 0, y + L), am = r() < 0.6; g.addColorStop(0, am ? 'rgba(150,70,12,0.85)' : 'rgba(176,84,44,0.75)'); g.addColorStop(1, 'rgba(150,70,12,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.3, y + L * 0.5, x, y + L); c.quadraticCurveTo(x + w * 0.3, y + L * 0.5, x + w, y); c.fill(); }
});

// ---------- the tank: plates that can bulge and fly ----------
export type PlateAt = (i: number, j: number, th: number, y: number) => {p: THREE.Vector3; q: THREE.Quaternion} | null;
export const plateTheta = (i: number) => ((i + 0.5) / COLS) * Math.PI * 2 - Math.PI; // 0 = the street side
const plateGeo = (i: number, j: number) => { const a = Math.PI * 2 / COLS, n = 7, th = 0.12, pos: number[] = [], uv: number[] = [], idx: number[] = [], h = TH / ROWS; // local: centred on the plate, +z outwards
  for (const [rad, s] of [[R, 1], [R - th, 0]] as const) for (let y = 0; y <= 1; y++) for (let k = 0; k <= n; k++) { const f = (k / n - 0.5) * a; pos.push(Math.sin(f) * rad, (y - 0.5) * h, Math.cos(f) * rad - R); uv.push((i + k / n) / COLS, 1 - (ROWS - 1 - j + (1 - y)) / ROWS); void s; }
  const W = n + 1; for (const o of [0, 2 * W]) for (let k = 0; k < n; k++) { const A = o + k, B = A + 1, D = A + W, E = B + W; o ? idx.push(A, D, B, B, D, E) : idx.push(A, B, D, B, E, D); }
  const rim = (a0: number, b0: number) => { idx.push(a0, a0 + 2 * W, b0, b0, a0 + 2 * W, b0 + 2 * W, a0, b0, a0 + 2 * W, b0, b0 + 2 * W, a0 + 2 * W); }; for (let k = 0; k < n; k++) { rim(k, k + 1); rim(W + k, W + k + 1); } rim(0, W); rim(n, W + n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
let TANKM: THREE.MeshStandardMaterial | null = null;
export const tankMat = () => (TANKM ??= mat({map: tankTex(), roughness: 0.42, metalness: 0.12, side: THREE.DoubleSide, envMapIntensity: 0.7}));
export const Tank: React.FC<{at: PlateAt; open: boolean}> = ({at, open}) => {
  const P = useMemo(() => { const m = tankMat(), l: {i: number; j: number; g: THREE.BufferGeometry}[] = []; for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) l.push({i, j, g: plateGeo(i, j)}); return {m, l}; }, []);
  const extra = useMemo(() => { const A = new Builder(), rim = mat({color: '#157a78', roughness: 0.45}), red = mat({color: '#e2503a', roughness: 0.5, side: THREE.DoubleSide}), steel = mat({color: '#dfe7ef', roughness: 0.4, metalness: 0.2});
    A.put(new THREE.TorusGeometry(R + 0.05, 0.2, 10, 96), rim, [0, TH, 0], [Math.PI / 2, 0, 0]); A.put(new THREE.ConeGeometry(R + 0.3, 2.3, 48, 1, true), red, [0, TH + 1.15, 0]);
    for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; A.cyl(0.035, 1.0, steel, Math.sin(a) * (R + 0.35), TH + 0.55, Math.cos(a) * (R + 0.35), [0, 0, 0], 6); } A.put(new THREE.TorusGeometry(R + 0.35, 0.045, 6, 96), steel, [0, TH + 1.05, 0], [Math.PI / 2, 0, 0]); A.put(new THREE.TorusGeometry(R + 0.35, 0.03, 6, 96), steel, [0, TH + 0.6, 0], [Math.PI / 2, 0, 0]);
    // the stair that winds up its side
    for (let k = 0; k < 46; k++) { const a = 0.95 + k * 0.03, y = 0.4 + k * 0.37; A.box(1.0, 0.09, 0.34, steel, Math.sin(a) * (R + 0.6), y, Math.cos(a) * (R + 0.6), 0.02, [0, a, 0]); A.cyl(0.03, 1.0, steel, Math.sin(a) * (R + 1.08), y + 0.5, Math.cos(a) * (R + 1.08), [0, 0, 0], 6); }
    return A.done(); }, []);
  void open;
  return (<group><primitive object={extra} />{P.l.map(({i, j, g}) => { const th = plateTheta(i), y = ((j + 0.5) * TH) / ROWS, a = at(i, j, th, y); if (!a) return null; return <mesh key={`${i}_${j}`} geometry={g} material={P.m} position={a.p} quaternion={a.q} castShadow receiveShadow />; })}</group>);
};

// ---------- the street ----------
export type House = {z: number; w: number; floors: number; wall: string; kind: 'brick' | 'clap'; trim: string; door: string; aw: [string, string]; sign: string; sc: [string, string]; side: 1 | -1; out?: number};
export const HOUSES: House[] = [
  {side: -1, z: 19.5, w: 8, floors: 3, wall: '#c9513d', kind: 'brick', trim: '#fff0d8', door: '#1f7f86', aw: ['#fff3df', '#1f8f8a'], sign: 'مخبز الحارة', sc: ['#fff1d6', '#d8412f']},
  {side: -1, z: 28, w: 8.6, floors: 4, wall: '#2f9d92', kind: 'clap', trim: '#fff6e6', door: '#d8412f', aw: ['#fff3df', '#e5533b'], sign: 'سمك طازج', sc: ['#1d4c79', '#ffe9b8']},
  {side: -1, z: 36.8, w: 8.6, floors: 3, wall: '#e8b23c', kind: 'clap', trim: '#ffffff', door: '#2f5fa8', aw: ['#fff3df', '#2f6fbf'], sign: 'خيّاط', sc: ['#8b3f8f', '#fff1d6']},
  {side: -1, z: 45.4, w: 8.2, floors: 4, wall: '#b9654d', kind: 'brick', trim: '#ffe9cc', door: '#205d50', aw: ['#fff3df', '#d8412f'], sign: 'حبال وأشرعة', sc: ['#fff1d6', '#1d4c79']},
  {side: -1, z: 54, w: 8.6, floors: 3, wall: '#5b93d6', kind: 'clap', trim: '#ffffff', door: '#d8412f', aw: ['#fff3df', '#efb02c'], sign: 'بريد', sc: ['#d8412f', '#fff1d6']},
  {side: 1, z: 19.8, w: 8.6, floors: 4, wall: '#6d8fd0', kind: 'clap', trim: '#ffffff', door: '#d8412f', aw: ['#fff3df', '#d8412f'], sign: 'بقالة', sc: ['#fff1d6', '#205d50']},
  {side: 1, z: 28.6, w: 8.4, floors: 3, wall: '#c65a42', kind: 'brick', trim: '#fff0d8', door: '#2f5fa8', aw: ['#fff3df', '#2f9d92'], sign: 'حلّاق', sc: ['#1d4c79', '#ffffff']},
  {side: 1, z: 37.2, w: 8.4, floors: 4, wall: '#f0dcc0', kind: 'clap', trim: '#c65a42', door: '#1f7f86', aw: ['#fff3df', '#8b57b8'], sign: 'ساعات', sc: ['#2b1a24', '#ffcf52']},
  {side: 1, z: 45.8, w: 8.4, floors: 3, wall: '#37a08d', kind: 'brick', trim: '#fff6e6', door: '#d8412f', aw: ['#fff3df', '#e5533b'], sign: 'أحذية', sc: ['#fff1d6', '#8b3f2a']},
  {side: 1, z: 54.4, w: 8.4, floors: 4, wall: '#e08a4a', kind: 'clap', trim: '#ffffff', door: '#2f5fa8', aw: ['#fff3df', '#2f6fbf'], sign: 'فندق', sc: ['#8b3f8f', '#fff1d6']},
];
export const FLOOR = 3.7, GROUNDF = 4.1; export const roofY = (h: {floors: number}) => GROUNDF + (h.floors - 1) * FLOOR + 0.9;
const uvBox = (w: number, h: number, d: number, k: number) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, (nx > 0.5 ? p.getZ(i) : p.getX(i)) * k, (ny > 0.5 ? p.getZ(i) : p.getY(i) + h / 2) * k); } return g; };
/** `only`: nothing but these houses; the names say what each material is, for a renderer that brings its own (car_render/street.js) */
export function buildStreet(only?: House[]) {
  const A = new Builder(), GL = mat({name: 'pane', map: glass(), roughness: 0.12, metalness: 0.1}), dark = mat({color: '#3a2a38'}), M = new Map<string, THREE.MeshStandardMaterial>(), col = (c: string, r = 0.7) => { const k = c + r; let m = M.get(k); if (!m) M.set(k, m = mat({color: c, roughness: r})); return m; };
  (only ?? HOUSES).forEach((h, idx) => {
    const wall = h.kind === 'brick' ? mat({name: `brick ${h.wall}`, map: brick(h.wall, shade(h.wall, 0.2, 0, -0.25), idx + 3)}) : mat({name: `clap ${h.wall}`, map: clap(h.wall)}), H = roofY(h), D = 8, trim = col(h.trim), sh = col(shade(h.door, -0.02)), W = h.w - 0.12;
    A.at([h.side * (STREET + 0.4 + (h.out ?? 0)), 0, h.z], [0, h.side === 1 ? -Math.PI / 2 : Math.PI / 2, 0], 1, () => { // local: x along the street, +z towards it
      A.put(uvBox(W, H - GROUNDF, D, h.kind === 'brick' ? 0.36 : 0.42), wall, [0, GROUNDF + (H - GROUNDF) / 2, -D / 2]);
      // ground floor: a painted shop front
      const sf = col(h.door); A.box(W, GROUNDF, D - 0.2, col(shade(h.door, -0.05)), 0, GROUNDF / 2, -D / 2 - 0.1, 0); for (const x of [-W / 2 + 0.2, -W * 0.02 - 0.7, W * 0.22, W / 2 - 0.2]) A.box(0.34, GROUNDF, 0.3, sf, x, GROUNDF / 2, 0.05, 0.04); A.box(W, 0.6, 0.24, sf, 0, 0.3, 0.05, 0.04);
      const sg = mat({name: 'shop', map: shopGlass(idx), roughness: 0.15}); A.box(W * 0.42, 2.1, 0.06, sg, -W * 0.27, 1.75, -0.02, 0); A.box(W * 0.2, 2.1, 0.06, sg, W * 0.355, 1.75, -0.02, 0); A.box(W * 0.42, 0.1, 0.16, trim, -W * 0.27, 0.68, 0.08, 0.02); A.box(0.07, 2.1, 0.1, trim, -W * 0.27, 1.75, 0.03, 0.01);
      A.box(1.25, 2.9, 0.12, col(shade(h.door, 0.06)), W * 0.09, 1.45, 0.0, 0.04); A.box(0.8, 1.2, 0.08, GL, W * 0.09, 2.0, 0.06, 0.02); A.ball(0.07, col('#f2c02e', 0.3), W * 0.09 + 0.44, 1.25, 0.12); A.box(1.6, 0.16, 0.5, col('#cdbfb6'), W * 0.09, 0.08, 0.25, 0.03);
      // the sign board and the awning
      const s = mat({map: sign(h.sign, h.sc[0], h.sc[1]), roughness: 0.6}); A.box(W * 0.84, 1.0, 0.1, col('#2b1a24'), 0, GROUNDF - 0.02, 0.16, 0.03); A.put(new THREE.PlaneGeometry(W * 0.82, 0.92), s, [0, GROUNDF - 0.02, 0.22]);
      const aw = mat({map: stripes(h.aw[0], h.aw[1]), side: THREE.DoubleSide}); { const aw1 = new THREE.PlaneGeometry(W * 0.94, 1.5); A.put(aw1, aw, [0, GROUNDF - 1.02, 0.78], [-1.05, 0, 0]); const n = 16, sh2 = new THREE.Shape(); sh2.moveTo(-W * 0.47, 0); for (let k = 0; k < n; k++) { const x0 = -W * 0.47 + (k * W * 0.94) / n, x1 = x0 + (W * 0.94) / n; sh2.quadraticCurveTo((x0 + x1) / 2 - 0.02, -0.52, x1, -0.2); } sh2.lineTo(W * 0.47, 0); const g2 = new THREE.ShapeGeometry(sh2, 6); const uv = g2.attributes.uv as THREE.BufferAttribute, p = g2.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (W * 0.94) + 0.5, 0.3); A.put(g2, aw, [0, GROUNDF - 1.4, 1.43]); }
      // upper floors: windows with shutters, sills, flower boxes, a warm band under each floor
      const nw = 3; for (let f = 1; f < h.floors; f++) { const y0 = GROUNDF + (f - 1) * FLOOR; A.box(W, 0.2, 0.22, trim, 0, y0 + 0.55, 0.08, 0.03);
        for (let k = 0; k < nw; k++) { const x = (k - (nw - 1) / 2) * (W / nw), y = y0 + 2.2; A.box(1.3, 2.1, 0.16, trim, x, y, 0.05, 0.03); A.box(1.05, 1.85, 0.06, GL, x, y, 0.13, 0); A.box(1.05, 0.07, 0.1, trim, x, y + 0.05, 0.15, 0); A.box(0.07, 1.85, 0.1, trim, x, y, 0.15, 0); A.box(1.6, 0.14, 0.42, trim, x, y - 1.12, 0.16, 0.03); A.box(1.5, 0.22, 0.26, trim, x, y + 1.15, 0.1, 0.03);
          for (const q of [-1, 1]) { A.box(0.42, 1.95, 0.1, sh, x + q * 0.88, y, 0.07, 0.02); for (let l = 0; l < 6; l++) A.box(0.3, 0.05, 0.03, col(shade(h.door, 0.12)), x + q * 0.88, y - 0.75 + l * 0.3, 0.13, 0); }
          if ((k + f + idx) % 2 === 0) { A.box(1.3, 0.3, 0.34, col('#8a4b2c'), x, y - 0.9, 0.36, 0.04); for (let l = 0; l < 6; l++) { A.ball(0.16, col('#3f9b46'), x - 0.52 + l * 0.21, y - 0.7, 0.38, [1, 0.8, 1]); A.ball(0.085, col(['#ff5a6e', '#ffd34d', '#ffffff'][(l + idx) % 3]), x - 0.52 + l * 0.21, y - 0.57, 0.46); } } } }
      // cornice with brackets, a parapet
      A.box(W + 0.25, 0.35, 0.75, trim, 0, H - 0.1, 0.18, 0.05); A.box(W + 0.05, 0.3, 0.45, sh, 0, H - 0.42, 0.1, 0.04); for (let k = 0; k < 9; k++) A.box(0.18, 0.42, 0.42, trim, -W / 2 + 0.3 + (k * (W - 0.6)) / 8, H - 0.48, 0.2, 0.03); A.box(W, 0.5, 0.3, wall, 0, H + 0.3, -0.1, 0.02); A.box(1.1, 1.8, 1.0, mat({name: 'brick #b9573f', map: brick('#b9573f', '#e9c8b0', 40 + idx)}), W * 0.28, H + 0.9, -2.6, 0.03); A.box(1.3, 0.22, 1.2, dark, W * 0.28, H + 1.9, -2.6, 0.04);
    });
  });
  if (only) return A.done();
  // the kerbs and the pavements
  const slab = mat({map: slabs()}); for (const s of [-1, 1]) { const g = uvBox(1.55, 0.2, 60, 0.36); A.put(g, slab, [s * (STREET - 0.62), 0.1, 44]); A.box(0.2, 0.24, 60, col('#cfc3c0'), s * (STREET - 1.45), 0.12, 44, 0.04); }
  // low harbour sheds and a fence behind and beside the tank, so its sides are never empty
  for (const [x, z, w, h, c] of [[-19, -2, 11, 7, '#c9513d'], [19.5, -3, 12, 8, '#e8b23c'], [-20, 11, 10, 6, '#5b93d6'], [20, 11, 10, 7, '#37a08d'], [-31, -8, 12, 11, '#b9654d'], [32, -8, 12, 10, '#6d8fd0']] as [number, number, number, number, string][]) { A.put(uvBox(w, h, 9, 0.42), mat({map: clap(c)}), [x, h / 2, z]); A.put(new THREE.CylinderGeometry(0.01, w * 0.78, 3, 4, 1), col('#4b5f86'), [x, h + 1.4, z], [0, Math.PI / 4, 0], [1, 1, 0.75]); for (let k = -1; k <= 1; k++) { A.box(1.5, 2, 0.14, col('#fff6e6'), x + k * 3, h * 0.55, z + 4.55, 0.03); A.box(1.2, 1.7, 0.1, GL, x + k * 3, h * 0.55, z + 4.62, 0); } }
  A.box(9.4, 1.7, 0.12, col('#2b1a24'), -19, 6.0, 2.66, 0.04); A.put(new THREE.PlaneGeometry(9.1, 1.45), mat({map: sign('ميناء بوسطن', '#fff1d6', '#1d4c79', 1400, 224)}), [-19, 6.0, 2.74]);
  // the far town and the harbour's masts, drowned in haze
  { const r = rnd(77), cs = ['#d8765c', '#e6b45a', '#5fa79c', '#7f9bd6', '#d9c2a4']; for (let i = 0; i < 46; i++) { const a = -2.75 + (i / 45) * 5.5 + Math.PI, d = 52 + r() * 34, x = Math.sin(a) * d, z = Math.cos(a) * d + 6, w = 7 + r() * 7, h = 6 + r() * 10; if (z > 8 && Math.abs(x) < 24) continue; A.box(w, h, w, col(cs[i % 5]), x, h / 2, z, 0, [0, a, 0]); if (i % 2) A.put(new THREE.CylinderGeometry(0.01, w * 0.72, 3.4, 4, 1), col('#55688f'), [x, h + 1.7, z], [0, a + Math.PI / 4, 0]); for (let k = -1; k <= 1; k++) for (let f = 0; f < Math.floor(h / 3.4); f++) A.box(1.1, 1.5, 0.2, GL, x - Math.sin(a) * (w / 2 + 0.05) + Math.cos(a) * k * w * 0.28, 2 + f * 3.2, z - Math.cos(a) * (w / 2 + 0.05) - Math.sin(a) * k * w * 0.28, 0, [0, a, 0]); }
    const spar = col('#8a5a34'), sail = mat({color: '#fff4de', side: THREE.DoubleSide}); for (const [x, z, k] of [[-34, 14, 1], [-40, 19, 1.2], [-37, 6, 0.9]]) { A.cyl(0.22 * k, 19 * k, spar, x, 9.5 * k, z, [0, 0, 0], 8, 0.1); for (const [y, w] of [[7, 8], [11.5, 6.4], [15.4, 4.6]]) { A.cyl(0.1, w * k, spar, x, y * k + 1.7, z, [Math.PI / 2, 0, 0.0], 6); A.put(new THREE.CylinderGeometry(3.4, 3.4, w * 0.86 * k, 10, 1, true, -0.55, 1.1), sail, [x - 2.7, y * k, z], [Math.PI / 2, 0, -Math.PI / 2]); } } }
  return A.done();
}
const lampAt: [number, number][] = [[-4.6, 17], [4.6, 23.5], [-4.6, 31], [-4.6, 43], [-4.6, 53]];
export const makeLamp = () => { const A = new Builder(), g = mat({color: '#1f4f4a', roughness: 0.4}), y = new THREE.MeshStandardMaterial({color: '#fff2c4', emissive: '#ffd56a', emissiveIntensity: 0.5, roughness: 0.3}); A.cyl(0.24, 0.5, g, 0, 0.25, 0, [0, 0, 0], 12, 0.16); A.cyl(0.075, 4.2, g, 0, 2.3, 0, [0, 0, 0], 10); A.ball(0.14, g, 0, 0.62, 0); A.ball(0.12, g, 0, 3.4, 0); A.box(1.0, 0.06, 0.06, g, 0, 3.75, 0, 0.02); A.cyl(0.17, 0.62, y, 0, 4.72, 0, [0, 0, 0], 6, 0.27); A.cyl(0.36, 0.26, g, 0, 5.15, 0, [0, 0, 0], 6, 0.05); A.cyl(0.2, 0.08, g, 0, 4.38, 0, [0, 0, 0], 6); A.ball(0.07, g, 0, 5.34, 0); return A.done(); };
export const makeBarrel = (() => { let B: {w: THREE.Material; h: THREE.Material} | null = null; return () => { B ??= {w: mat({map: wood('#b9753c', 5, 10)}), h: mat({color: '#3c4a63', roughness: 0.4, metalness: 0.2})}; const A = new Builder(), p: THREE.Vector2[] = []; for (let i = 0; i <= 10; i++) { const v = i / 10; p.push(new THREE.Vector2(0.44 + 0.13 * Math.sin(Math.PI * v), v * 1.35)); } A.put(new THREE.LatheGeometry(p, 24), B.w, [0, 0, 0]); A.cyl(0.42, 0.04, B.w, 0, 1.29, 0, [0, 0, 0], 24); for (const [y, r] of [[0.14, 0.502], [0.42, 0.57], [0.93, 0.57], [1.21, 0.502]]) A.cyl(r, 0.11, B.h, 0, y, 0, [0, 0, 0], 24); return A.done(); }; })();
export const makeCrate = (() => { let W: THREE.Material | null = null, D: THREE.Material; return (s = 1) => { W ??= mat({map: wood('#dba55c', 9, 4)}); D ??= mat({color: '#b77a38'}); const A = new Builder(); A.box(1 * s, 0.9 * s, 1 * s, W, 0, 0.45 * s, 0, 0.02); for (const z of [-0.5, 0.5]) for (const y of [0.08, 0.82]) A.box(1.08 * s, 0.16 * s, 0.07 * s, D, 0, y * s, z * s, 0.02); for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) A.box(0.14 * s, 0.94 * s, 0.14 * s, D, x * s, 0.45 * s, z * s, 0.02); return A.done(); }; })();

/** what stands in the street and is swept off when the front (z) reaches it */
export const StreetProps: React.FC<{t: number; front: number; ride: (x: number, h: number) => [number, number, number]}> = ({t, front, ride}) => {
  const O = useMemo(() => { const r = rnd(12), l: {g: THREE.Group; p: [number, number, number]; r: number; k: 'lamp' | 'roll'; sd: number}[] = []; lampAt.forEach(([x, z], i) => l.push({g: makeLamp(), p: [x, 0.2, z], r: 0, k: 'lamp', sd: i}));
    const B: [number, number, number][] = [[-5.5, 0.2, 14.4], [-5.6, 0.2, 15.6], [-5.5, 1.56, 15.0], [5.4, 0.2, 13.9], [5.6, 0.2, 15.2], [4.3, 0.2, 21], [-4.1, 0.2, 24.5], [-9.6, 0, 7.4], [-10.7, 0, 7.9], [-10.1, 1.36, 7.6], [-12.4, 0, 9.4], [5.6, 0.2, 30.5], [-4.3, 0.2, 38], [5.7, 0.2, 46]]; B.forEach((p, i) => l.push({g: makeBarrel(), p, r: r() * 6, k: 'roll', sd: i + 10}));
    ([[-5.2, 0, 11.4, 1.2], [5.9, 0, 11.6, 1.3], [5.8, 1.17, 11.6, 0.9], [-4.4, 0.2, 21.4, 1], [5.6, 0.2, 35, 1.1]] as const).forEach(([x, y, z, s], i) => l.push({g: makeCrate(s), p: [x, y, z], r: r() * 0.6 - 0.3, k: 'roll', sd: i + 30})); return l; }, []);
  return <>{O.map((o, i) => { const past = front - 0.4 - o.p[2]; if (past <= 0 || Math.abs(o.p[0]) > 8) return <primitive key={i} object={o.g} position={o.p} rotation={[0, o.r, 0]} />;
    const h = (n: number) => { const x = Math.sin(o.sd * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    if (o.k === 'lamp') { const a = Math.min(1.25, past * 0.42); return past > 7 ? null : <primitive key={i} object={o.g} position={o.p} rotation={[a, 0, (h(1) - 0.5) * a * 0.5]} />; }
    const w = Math.min(1, past / 2.6), q = ride(o.p[0], h(2)), e = w * w * (3 - 2 * w), k = [0, 1, 2].map((n) => o.p[n] + (q[n] - o.p[n]) * e); if (o.sd % 3 === 0 && past > 7) return null; // some go under
    return <primitive key={i} object={o.g} position={[k[0], k[1] - 0.12 * e + 0.12 * Math.sin(t * 7 + o.sd), k[2]]} rotation={[past * (0.12 + h(3) * 0.2), o.r + past * 0.12, past * (h(4) - 0.5) * 0.35]} />; })}</>;
};

/** strings of little flags across the street */
export const Bunting: React.FC<{t: number}> = ({t}) => {
  const G = useMemo(() => { const c = ['#e5533b', '#ffd04a', '#2f9d92', '#fff6e6', '#3f7fd6'].map((k) => mat({color: k, side: THREE.DoubleSide})), s = new THREE.Shape(); s.moveTo(-0.24, 0); s.lineTo(0.24, 0); s.lineTo(0, -0.62); const g = new THREE.ShapeGeometry(s), L: {p: [number, number, number]; m: THREE.Material; k: number}[] = [], cords: THREE.BufferGeometry[] = []; [24, 41].forEach((z, q) => { const P: THREE.Vector3[] = []; for (let i = 0; i <= 22; i++) { const u = i / 22, x = -STREET + u * STREET * 2, y = 12.6 - q * 0.4 - 1.8 * 4 * u * (1 - u) * 0.8; P.push(new THREE.Vector3(x, y, z + u * 1.6)); if (i > 0 && i < 22) L.push({p: [x, y, z + u * 1.6], m: c[i % 5], k: i + q * 9}); } cords.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, 0.03, 5)); }); return {g, L, cords, cm: mat({color: '#4a2f36'})}; }, []);
  return <>{G.cords.map((g, i) => <mesh key={i} geometry={g} material={G.cm} />)}{G.L.map((f, i) => <mesh key={`f${i}`} geometry={G.g} material={f.m} position={f.p} rotation={[0.3 * Math.sin(t * 5 + f.k), 0.15 * Math.sin(t * 3 + f.k), 0]} castShadow />)}</>;
};
export const Ground: React.FC = () => {
  const o = useMemo(() => { const m = mat({map: cobble(), roughness: 0.85}); const g = new THREE.PlaneGeometry(140, 140); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4.2, p.getZ(i) / 4.2); return {m, g, st: buildStreet()}; }, []);
  return <><mesh geometry={o.g} material={o.m} position={[0, 0, 35]} receiveShadow /><primitive object={o.st} /></>;
};
