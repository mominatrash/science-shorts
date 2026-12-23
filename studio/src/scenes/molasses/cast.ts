/* The people (and the horse) of the scene: one garment colour + one headwear each, so they read at a glance. */
import {brush, C2, drop, INK, lg, line, P2, rg, shape, Who} from './toon';

const curved = (c: C2, y: number, h: number, col: string, W = 0.9, sag = 0.06) => { c.beginPath(); c.moveTo(-W, y); c.quadraticCurveTo(0, y + sag * 2, W, y); c.lineTo(W, y + h); c.quadraticCurveTo(0, y + h + sag * 2, -W, y + h); c.closePath(); c.fillStyle = col; c.fill(); };
const button = (c: C2, x: number, y: number, r: number, col: string) => { shape(c, () => c.arc(x, y, r, 0, 7), rg(c, x - r * 0.3, y - r * 0.4, 0, r * 1.2, [[0, '#fff6d0'], [0.45, col], [1, col]]), 0.018); };
const stitch = (c: C2, pts: P2[], col: string) => { c.save(); c.setLineDash([0.035, 0.028]); line(c, pts, 0.012, col); c.restore(); };
const sideHair = (col: string, dark: string, low = 0.12) => (c: C2) => { // the hair that shows under a hat, at the back of the head
  c.beginPath(); c.moveTo(-0.56, -0.6); c.lineTo(-0.2, -0.6); c.bezierCurveTo(-0.24, -0.3, -0.27, -0.16, -0.3, -0.06); c.bezierCurveTo(-0.33, 0.03, -0.4, low + 0.02, -0.46, low); c.lineTo(-0.6, low); c.closePath();
  c.fillStyle = lg(c, -0.5, -0.4, -0.2, 0.1, [[0, dark], [0.6, col], [1, col]]); c.fill(); c.lineWidth = 0.028; c.strokeStyle = INK; c.stroke();
  brush(c, [-0.44, -0.3], [-0.42, -0.1], [-0.45, 0.02], 0.016, dark, 0.2); brush(c, [-0.35, -0.3], [-0.35, -0.16], [-0.38, -0.06], 0.014, dark, 0.2);
};
const walrus = (col: string, dark: string, k = 1) => (c: C2) => {
  c.save(); c.scale(k, k);
  shape(c, () => { c.moveTo(0, -0.035); c.bezierCurveTo(0.05, -0.075, 0.13, -0.06, 0.17, 0.0); c.bezierCurveTo(0.2, 0.035, 0.225, 0.03, 0.24, 0.018); c.bezierCurveTo(0.225, 0.085, 0.13, 0.1, 0.075, 0.065); c.bezierCurveTo(0.045, 0.05, 0.02, 0.035, 0, 0.035);
    c.bezierCurveTo(-0.02, 0.035, -0.045, 0.05, -0.075, 0.065); c.bezierCurveTo(-0.13, 0.1, -0.225, 0.085, -0.24, 0.018); c.bezierCurveTo(-0.225, 0.03, -0.2, 0.035, -0.17, 0.0); c.bezierCurveTo(-0.13, -0.06, -0.05, -0.075, 0, -0.035); },
    lg(c, 0, -0.07, 0, 0.09, [[0, col], [1, dark]]), 0.026);
  for (const s of [-1, 1]) for (const i of [0, 1, 2]) brush(c, [s * (0.045 + i * 0.045), -0.03], [s * (0.07 + i * 0.045), 0.01], [s * (0.08 + i * 0.05), 0.045], 0.01, dark, 0.2);
  c.restore();
};

/** a newsboy cap: puffy crown in panels, a button, a visor towards the way he faces */
const newsboy = (a: string, b: string, d: string) => (c: C2) => {
  shape(c, () => { c.moveTo(-0.57, -0.16); c.bezierCurveTo(-0.7, -0.36, -0.62, -0.62, -0.32, -0.71); c.bezierCurveTo(-0.08, -0.79, 0.3, -0.76, 0.48, -0.56); c.bezierCurveTo(0.6, -0.42, 0.6, -0.26, 0.53, -0.16); c.quadraticCurveTo(0, -0.31, -0.57, -0.16); },
    rg(c, -0.16, -0.62, 0.03, 0.85, [[0, a], [0.45, b], [1, d]]), 0.052);
  c.save(); c.beginPath(); c.moveTo(-0.57, -0.16); c.bezierCurveTo(-0.7, -0.36, -0.62, -0.62, -0.32, -0.71); c.bezierCurveTo(-0.08, -0.79, 0.3, -0.76, 0.48, -0.56); c.bezierCurveTo(0.6, -0.42, 0.6, -0.26, 0.53, -0.16); c.quadraticCurveTo(0, -0.31, -0.57, -0.16); c.clip();
  for (const [x, m] of [[-0.44, -0.5], [-0.18, -0.2], [0.14, 0.14], [0.42, 0.46]]) brush(c, [0.02, -0.75], [m, -0.55], [x, -0.18], 0.02, d, 0.4);
  brush(c, [-0.52, -0.4], [-0.44, -0.6], [-0.24, -0.66], 0.05, 'rgba(255,255,255,0.55)', 0.2); c.restore();
  shape(c, () => c.ellipse(0.02, -0.755, 0.06, 0.036, 0, 0, 7), b, 0.03);
  shape(c, () => { c.moveTo(-0.02, -0.245); c.bezierCurveTo(0.2, -0.3, 0.46, -0.27, 0.55, -0.2); c.bezierCurveTo(0.7, -0.17, 0.8, -0.1, 0.77, -0.06); c.bezierCurveTo(0.6, -0.1, 0.2, -0.13, 0.03, -0.17); c.quadraticCurveTo(-0.05, -0.2, -0.02, -0.245); },
    lg(c, 0, -0.28, 0, -0.06, [[0, b], [1, d]]), 0.046);
  brush(c, [0.12, -0.235], [0.4, -0.235], [0.62, -0.155], 0.022, 'rgba(255,255,255,0.45)', 0.2);
};
/** denim overalls over a coloured shirt */
const overalls = (shirt: string, shirtD: string, den: string, denL: string, W = 0.84, H = 1.12) => (c: C2) => {
  c.fillStyle = shirt; c.fillRect(-1, -2, 2, 3); for (let i = 0; i < 6; i++) curved(c, -H - 0.02 + i * 0.19, 0.09, shirtD);
  shape(c, () => { c.moveTo(-1, -0.46); c.quadraticCurveTo(-0.3, -0.42, -0.27, -0.5); c.lineTo(-0.25, -0.78); c.quadraticCurveTo(0, -0.74, 0.25, -0.78); c.lineTo(0.27, -0.5); c.quadraticCurveTo(0.3, -0.42, 1, -0.46); c.lineTo(1, 0.3); c.lineTo(-1, 0.3); }, lg(c, -W / 2, 0, W / 2, 0, [[0, denL], [0.55, den], [1, den]]), 0.034);
  for (const s of [-1, 1]) { shape(c, () => { c.moveTo(s * 0.25, -0.75); c.lineTo(s * 0.17, -0.76); c.quadraticCurveTo(s * 0.17, -1.0, s * 0.24, -1.2); c.lineTo(s * 0.34, -1.2); c.quadraticCurveTo(s * 0.26, -1.0, s * 0.25, -0.75); }, denL, 0.03); button(c, s * 0.2, -0.735, 0.034, '#f2b92e'); }
  shape(c, () => { c.moveTo(-0.13, -0.66); c.lineTo(0.13, -0.66); c.lineTo(0.12, -0.44); c.quadraticCurveTo(0, -0.39, -0.12, -0.44); }, denL, 0.022); stitch(c, [[-0.1, -0.625], [0.1, -0.625]], '#ffe2a0'); stitch(c, [[-0.4, -0.36], [0, -0.32], [0.4, -0.36]], '#ffe2a0');
  brush(c, [0.0, -0.3], [0.01, -0.15], [0.0, 0.0], 0.016, 'rgba(20,20,60,0.6)', 0.4);
};
export const HERO: Who = {
  look2: {seed: 1.2, tilt: 0.05, cap: 'dome', capCol: ['#f2584a', '#d2312c', '#8f1d22'], hair: {col: '#c8562a', hi: '#f08a4c', dark: '#7a2c14'}},
  body: overalls('#e8412f', '#fbeadb', '#2f5fa8', '#4b84d0'), hair: sideHair('#d9632a', '#a83f16'),
  hat: newsboy('#ff7a5c', '#dd3a2b', '#8e1a22'), stache: walrus('#ea7a33', '#b24a18', 0.86),
};
/** the hero's cap on its own (it flies off) */
export const HERO_CAP = HERO.hat!;
/** what is under the cap */
export const HERO_BARE: Who = {...HERO, hat: (c) => {
  shape(c, () => { c.moveTo(-0.53, -0.02); c.bezierCurveTo(-0.62, -0.3, -0.46, -0.58, -0.16, -0.6); c.bezierCurveTo(-0.12, -0.72, 0.0, -0.78, 0.06, -0.76); c.bezierCurveTo(0.02, -0.7, 0.03, -0.66, 0.05, -0.62); c.bezierCurveTo(0.13, -0.7, 0.22, -0.7, 0.27, -0.66); c.bezierCurveTo(0.2, -0.62, 0.2, -0.58, 0.2, -0.555); c.bezierCurveTo(0.42, -0.5, 0.52, -0.32, 0.5, -0.16);
    c.bezierCurveTo(0.4, -0.3, 0.1, -0.36, -0.2, -0.29); c.bezierCurveTo(-0.32, -0.25, -0.37, -0.12, -0.42, -0.02); }, rg(c, -0.12, -0.55, 0.03, 0.7, [[0, '#f59a55'], [0.5, '#e06a2c'], [1, '#a83f16']]), 0.05);
  brush(c, [-0.4, -0.36], [-0.28, -0.5], [-0.06, -0.52], 0.03, 'rgba(255,235,200,0.6)', 0.2); brush(c, [-0.46, -0.2], [-0.4, -0.34], [-0.3, -0.4], 0.018, '#a83f16', 0.2); brush(c, [0.1, -0.5], [0.3, -0.45], [0.4, -0.3], 0.018, '#a83f16', 0.2);
}};
/** a policeman: navy tunic, silver star, a tall helmet */
export const COP: Who = {look2: {seed: 4.1, tilt: -0.08, cap: 'police', capCol: ['#3f6be0', '#2347b4', '#142a78'], hair: {col: '#5a3a28', hi: '#8c6246', dark: '#3a241a'}}, bodyW: 0.94, body: (c) => {
  c.fillStyle = '#27408f'; c.fillRect(-1, -2, 2, 3); brush(c, [0.02, -1.1], [0.04, -0.6], [0.02, 0], 0.022, '#152457', 0.7);
  for (const y of [-0.86, -0.67, -0.27, -0.1]) button(c, 0.1, y, 0.036, '#f2c02e'); curved(c, -0.52, 0.11, '#1a1720', 0.9, 0.05); shape(c, () => c.rect(-0.075, -0.485, 0.17, 0.145), '#f2c02e', 0.026); c.fillStyle = '#1a1720'; c.fillRect(-0.035, -0.45, 0.09, 0.075);
  star(c, -0.22, -0.72, 0.095, '#e9edf4');
}, hair: sideHair('#54382a', '#33201a', 0.05), stache: walrus('#54382a', '#33201a', 0.95), hat: (c) => {
  shape(c, () => { c.moveTo(-0.46, -0.24); c.bezierCurveTo(-0.5, -0.62, -0.32, -1.0, 0.0, -1.02); c.bezierCurveTo(0.32, -1.0, 0.5, -0.62, 0.46, -0.24); c.quadraticCurveTo(0, -0.36, -0.46, -0.24); }, lg(c, -0.45, 0, 0.45, 0, [[0, '#2f4a9e'], [0.25, '#4668cc'], [0.6, '#27408f'], [1, '#16265c']]), 0.052);
  shape(c, () => { c.moveTo(-0.6, -0.17); c.quadraticCurveTo(0, -0.42, 0.62, -0.17); c.quadraticCurveTo(0.66, -0.1, 0.58, -0.1); c.quadraticCurveTo(0, -0.27, -0.56, -0.1); c.quadraticCurveTo(-0.64, -0.1, -0.6, -0.17); }, '#1f3277', 0.044);
  brush(c, [-0.33, -0.4], [-0.3, -0.72], [-0.12, -0.92], 0.045, 'rgba(255,255,255,0.45)', 0.2); star(c, 0.08, -0.56, 0.13, '#f2c02e'); button(c, 0, -1.03, 0.05, '#f2c02e');
}};
function star(c: C2, x: number, y: number, r: number, col: string) { shape(c, () => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } }, lg(c, x - r, y - r, x + r, y + r, [[0, '#ffffff'], [0.4, col], [1, col]]), 0.024); }
/** a dock hand: mustard sweater, blue knitted cap */
export const DOCKER: Who = {look2: {seed: 2.6, tilt: 0.10, cap: 'crop', hair: {col: '#5b3a26', hi: '#8a5d3c', dark: '#38231a'}}, bodyW: 0.9, body: (c) => { c.fillStyle = '#efb02c'; c.fillRect(-1, -2, 2, 3); for (let i = -5; i <= 5; i++) brush(c, [i * 0.09, -1.15], [i * 0.1, -0.6], [i * 0.09, 0.02], 0.012, '#c98312', 0.8); curved(c, -0.14, 0.2, '#c98312'); curved(c, -0.5, 0.09, '#fff2d2'); },
  hair: sideHair('#2b2028', '#171018', 0.02), marks: (c) => { for (const [x, y] of [[-0.2, 0.25], [-0.13, 0.31], [-0.04, 0.34], [0.06, 0.34], [0.15, 0.3], [0.2, 0.24], [-0.09, 0.36], [0.1, 0.36]]) { c.beginPath(); c.arc(x, y, 0.009, 0, 7); c.fillStyle = '#7b6470'; c.fill(); } },
  hat: (c) => { shape(c, () => { c.moveTo(-0.5, -0.24); c.bezierCurveTo(-0.52, -0.62, -0.26, -0.8, 0.02, -0.79); c.bezierCurveTo(0.3, -0.78, 0.52, -0.6, 0.5, -0.24); c.quadraticCurveTo(0, -0.36, -0.5, -0.24); }, rg(c, -0.15, -0.6, 0.02, 0.7, [[0, '#59b7e6'], [0.5, '#2b86c6'], [1, '#175488']]), 0.05);
    for (const x of [-0.32, -0.16, 0, 0.16, 0.32]) brush(c, [x * 0.5, -0.76], [x * 1.1, -0.6], [x * 1.25, -0.34], 0.014, '#175488', 0.4);
    shape(c, () => { c.moveTo(-0.55, -0.27); c.quadraticCurveTo(0, -0.42, 0.55, -0.27); c.lineTo(0.545, -0.12); c.quadraticCurveTo(0, -0.27, -0.545, -0.12); }, '#3b9ad6', 0.044); for (let i = -5; i <= 5; i++) line(c, [[i * 0.095, -0.34 + 0.0027 * i * i], [i * 0.095, -0.215 + 0.0035 * i * i]], 0.012, '#175488'); }};
/** a lady with a bun and a violet dress */
export const LADY: Who = {look2: {seed: 5.4, tilt: -0.05, cap: 'bun', lash: true, hair: {col: '#8a4a24', hi: '#bf7636', dark: '#552a14'}}, bodyW: 0.8, body: (c) => { c.fillStyle = '#8b4fc4'; c.fillRect(-1, -2, 2, 3); curved(c, -1.16, 0.16, '#fbf3ff', 0.9, 0.1); for (const y of [-0.8, -0.62, -0.44]) button(c, 0.0, y, 0.03, '#f7e7ff'); curved(c, -0.24, 0.1, '#5d2f8e'); },
  skirt: (c) => { shape(c, () => { c.moveTo(-0.34, -0.2); c.lineTo(0.34, -0.2); c.bezierCurveTo(0.46, 0.3, 0.56, 0.8, 0.62, 1.16); c.quadraticCurveTo(0, 1.3, -0.62, 1.16); c.bezierCurveTo(-0.56, 0.8, -0.46, 0.3, -0.34, -0.2); }, lg(c, -0.6, 0, 0.6, 0, [[0, '#7a40b4'], [0.3, '#9a5fd2'], [1, '#54267f']]), 0.055); for (const x of [-0.3, 0, 0.3]) brush(c, [x * 0.6, 0.02], [x * 1.1, 0.6], [x * 1.4, 1.15], 0.022, '#4b2175', 0.3); },
  hat: (c) => { shape(c, () => c.arc(-0.12, -0.7, 0.2, 0, 7), rg(c, -0.18, -0.78, 0.02, 0.3, [[0, '#b0703c'], [1, '#6b3818']]), 0.046);
    shape(c, () => { c.moveTo(-0.54, 0.1); c.bezierCurveTo(-0.66, -0.3, -0.42, -0.62, 0.0, -0.6); c.bezierCurveTo(0.4, -0.6, 0.62, -0.3, 0.53, 0.04); c.bezierCurveTo(0.46, -0.2, 0.28, -0.34, 0.06, -0.36); c.bezierCurveTo(-0.22, -0.34, -0.42, -0.16, -0.44, 0.1); c.quadraticCurveTo(-0.5, 0.15, -0.54, 0.1); }, rg(c, -0.12, -0.5, 0.02, 0.7, [[0, '#b0703c'], [0.5, '#8a4c22'], [1, '#5c2f14']]), 0.048);
    brush(c, [-0.4, -0.3], [-0.26, -0.48], [-0.02, -0.51], 0.03, 'rgba(255,230,190,0.5)', 0.2); }};
/** a banker with a bowler */
export const BANKER: Who = {look2: {seed: 3.3, tilt: 0.04, cap: 'bowler', capCol: ['#77737f', '#3a363f', '#211d26'], hair: {col: '#5a4a48', hi: '#8f7a74', dark: '#33282a'}, stache: 'curl'}, bodyW: 0.94, body: (c) => { c.fillStyle = '#1f8a78'; c.fillRect(-1, -2, 2, 3); shape(c, () => { c.moveTo(-0.17, -1.2); c.lineTo(0.17, -1.2); c.lineTo(0.0, -0.74); }, '#fff', 0.026); shape(c, () => { c.moveTo(0, -1.0); c.lineTo(0.13, -1.06); c.lineTo(0.13, -0.93); c.lineTo(-0.13, -1.06); c.lineTo(-0.13, -0.93); }, '#d8322e', 0.024); for (const y of [-0.62, -0.42, -0.22]) button(c, 0, y, 0.034, '#f2c02e'); brush(c, [0.0, -0.42], [0.16, -0.26], [0.3, -0.46], 0.022, '#f2c02e', 0.7); },
  hair: sideHair('#6d6a78', '#48454f', 0.06), stache: walrus('#6d6a78', '#48454f', 0.8), hat: (c) => {
    shape(c, () => { c.moveTo(-0.42, -0.26); c.bezierCurveTo(-0.48, -0.66, -0.26, -0.84, 0, -0.84); c.bezierCurveTo(0.26, -0.84, 0.48, -0.66, 0.42, -0.26); }, rg(c, -0.16, -0.7, 0.02, 0.7, [[0, '#6a5a6c'], [0.4, '#3b303f'], [1, '#231a28']]), 0.05); curved2(c);
    shape(c, () => { c.moveTo(-0.66, -0.3); c.bezierCurveTo(-0.5, -0.2, -0.3, -0.31, 0, -0.31); c.bezierCurveTo(0.3, -0.31, 0.5, -0.2, 0.66, -0.3); c.bezierCurveTo(0.7, -0.18, 0.4, -0.16, 0, -0.18); c.bezierCurveTo(-0.4, -0.16, -0.7, -0.18, -0.66, -0.3); }, '#3b303f', 0.044); brush(c, [-0.3, -0.5], [-0.26, -0.68], [-0.08, -0.76], 0.04, 'rgba(255,255,255,0.4)', 0.2); }};
const curved2 = (c: C2) => { c.beginPath(); c.moveTo(-0.42, -0.41); c.quadraticCurveTo(0, -0.47, 0.42, -0.41); c.lineTo(0.42, -0.28); c.quadraticCurveTo(0, -0.34, -0.42, -0.28); c.closePath(); c.fillStyle = '#d8322e'; c.fill(); };

// ---------- props ----------
/** the loaf: a thick heel of rustic bread held at its crusty end; `dip` 0..1 = how much of it wears molasses, `bite` = a bite is gone */
export const bread = (dip: number, bite = false, drip = 0) => (c: C2) => {
  const P = () => { c.moveTo(-0.16, -0.15); c.bezierCurveTo(0.05, -0.25, 0.4, -0.25, 0.62, -0.18); if (bite) { c.quadraticCurveTo(0.6, -0.09, 0.52, -0.08); c.quadraticCurveTo(0.55, 0.0, 0.47, 0.03); c.quadraticCurveTo(0.52, 0.12, 0.46, 0.17); } else c.bezierCurveTo(0.76, -0.12, 0.76, 0.1, 0.62, 0.16); c.bezierCurveTo(0.4, 0.23, 0.05, 0.23, -0.16, 0.15); c.bezierCurveTo(-0.24, 0.08, -0.24, -0.08, -0.16, -0.15); };
  shape(c, P, lg(c, 0, -0.24, 0, 0.22, [[0, '#f6c472'], [0.35, '#e39a3f'], [1, '#a65a1c']]), 0.046);
  c.save(); c.beginPath(); P(); c.closePath(); c.clip();
  for (const x of [0.03, 0.2, 0.37]) { shape(c, () => { c.moveTo(x - 0.03, -0.16); c.quadraticCurveTo(x + 0.09, -0.04, x + 0.09, 0.13); c.quadraticCurveTo(x - 0.0, -0.02, x - 0.03, -0.16); }, '#ffe3a6', 0.014, '#a65a1c'); }
  brush(c, [-0.1, -0.13], [0.2, -0.2], [0.5, -0.16], 0.024, 'rgba(255,248,220,0.7)', 0.2);
  if (bite) shape(c, () => { c.moveTo(0.63, -0.3); c.quadraticCurveTo(0.6, -0.09, 0.52, -0.08); c.quadraticCurveTo(0.55, 0.0, 0.47, 0.03); c.quadraticCurveTo(0.52, 0.12, 0.46, 0.17); c.lineTo(0.42, 0.2); c.quadraticCurveTo(0.42, 0.0, 0.5, -0.24); }, '#fff0c8', 0.0);
  if (dip > 0) { const x = 0.72 - 0.42 * dip; shape(c, () => { c.moveTo(0.9, -0.4); c.lineTo(x + 0.05, -0.4); c.bezierCurveTo(x - 0.03, -0.18, x + 0.09, -0.1, x + 0.01, -0.02); c.bezierCurveTo(x - 0.05, 0.06, x + 0.08, 0.1, x + 0.02, 0.4); c.lineTo(0.9, 0.4); }, lg(c, 0, -0.22, 0, 0.2, [[0, '#ffb63d'], [0.4, '#d2720f'], [1, '#7a3206']]), 0.022, '#4a1c06'); if (!bite) brush(c, [x + 0.08, -0.13], [x + 0.18, -0.18], [x + 0.3, -0.12], 0.034, 'rgba(255,250,225,0.9)', 0.2); }
  c.restore(); c.beginPath(); P(); c.closePath(); c.lineWidth = 0.046; c.strokeStyle = INK; c.stroke();
};
export const bucket = (full: number) => (c: C2) => { // hangs from the hand
  c.beginPath(); c.moveTo(-0.27, 0.34); c.quadraticCurveTo(-0.24, 0.02, 0, 0); c.quadraticCurveTo(0.24, 0.02, 0.27, 0.34); c.lineWidth = 0.034; c.strokeStyle = INK; c.stroke();
  shape(c, () => { c.moveTo(-0.29, 0.33); c.lineTo(0.29, 0.33); c.lineTo(0.22, 0.84); c.quadraticCurveTo(0, 0.9, -0.22, 0.84); }, lg(c, -0.29, 0, 0.29, 0, [[0, '#7f93a8'], [0.3, '#dfe8f1'], [0.6, '#9fb1c4'], [1, '#5f7186']]), 0.046);
  line(c, [[-0.265, 0.5], [0, 0.535], [0.265, 0.5]], 0.018, '#51627a'); shape(c, () => c.ellipse(0, 0.33, 0.29, 0.075, 0, 0, 7), full ? '#b85a0c' : '#51627a', 0.036); if (full) { c.beginPath(); c.ellipse(-0.05, 0.315, 0.13, 0.024, 0, 0, 7); c.fillStyle = '#ffc55c'; c.fill(); }
};
export const jar = (c: C2) => { shape(c, () => { c.moveTo(-0.17, -0.12); c.lineTo(0.17, -0.12); c.quadraticCurveTo(0.24, -0.06, 0.23, 0.06); c.lineTo(0.22, 0.36); c.quadraticCurveTo(0, 0.42, -0.22, 0.36); c.lineTo(-0.23, 0.06); c.quadraticCurveTo(-0.24, -0.06, -0.17, -0.12); }, lg(c, 0, 0, 0, 0.4, [[0, '#d9f0f7'], [0.32, '#d9f0f7'], [0.33, '#e28a17'], [1, '#8a3d08']]), 0.042); brush(c, [-0.13, 0.0], [-0.15, 0.15], [-0.13, 0.3], 0.036, 'rgba(255,255,255,0.8)', 0.3); };
export {drop};
