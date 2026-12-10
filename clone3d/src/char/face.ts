import * as THREE from 'three';
import { canvasTex } from '../shader';

// Face patch spans phi ±0.85 rad, theta 0.72..2.12 on the head sphere.
// Canvas 512x512. Eyes ~ y 215, mouth ~ y 350, eye centers x 256±88.
export type Eyes = 'angry' | 'shock' | 'smug' | 'happy' | 'neutral' | 'flat' | 'stern' | 'wink';
export type Mouth = 'line' | 'o' | 'O' | 'grin' | 'open' | 'smile' | 'frown' | 'talk';
export const PHI = 0.66, TH0 = 1.2, TH1 = 2.5;

const K = '#141212';

function brow(c: CanvasRenderingContext2D, x: number, y: number, ang: number, side: 1 | -1, w = 62, h = 15) {
  c.save();
  c.translate(x, y);
  c.rotate(ang * side);
  c.fillStyle = K;
  c.beginPath();
  // tapered thick brow
  c.moveTo(-w / 2, -h / 2 + 2);
  c.quadraticCurveTo(0, -h / 2 - 3, w / 2, -h / 2);
  c.lineTo(w / 2, h / 2);
  c.quadraticCurveTo(0, h / 2 - 2, -w / 2, h / 2 - 3);
  c.closePath();
  c.fill();
  c.restore();
}

function drawEyes(c: CanvasRenderingContext2D, e: Eyes) {
  const L = 256 - 86, R = 256 + 86, Y = 222;
  c.fillStyle = K; c.strokeStyle = K; c.lineCap = 'round'; c.lineJoin = 'round';
  if (e === 'angry' || e === 'stern') {
    // brows slanting down to the center, eyes as flat lidded shapes
    const a = e === 'angry' ? 0.38 : 0.18;
    brow(c, L, Y - 26, a, 1);
    brow(c, R, Y - 26, a, -1);
    for (const [x, s] of [[L, 1], [R, -1]] as const) {
      c.beginPath();
      c.moveTo(x - 30, Y - 2 - (s > 0 ? 8 : -2) * (e === 'angry' ? 1 : 0.4));
      c.lineTo(x + 30, Y - 2 + (s > 0 ? 6 : -8) * (e === 'angry' ? 1 : 0.4));
      c.quadraticCurveTo(x + 8, Y + 22, x - 26, Y + 10);
      c.closePath();
      c.fill();
    }
  } else if (e === 'shock') {
    for (const x of [L, R]) {
      c.fillStyle = '#fff';
      c.beginPath(); c.ellipse(x, Y, 34, 38, 0, 0, Math.PI * 2); c.fill();
      c.lineWidth = 9; c.stroke();
      c.fillStyle = K;
      c.beginPath(); c.arc(x, Y + 2, 10, 0, Math.PI * 2); c.fill();
    }
    c.lineWidth = 10;
    c.beginPath(); c.arc(L, Y - 40, 40, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
    c.beginPath(); c.arc(R, Y - 40, 40, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
  } else if (e === 'smug') {
    // heavy lids: flat top line, half-closed
    for (const [x, s] of [[L, 1], [R, -1]] as const) {
      c.beginPath();
      c.moveTo(x - 34, Y - 4);
      c.lineTo(x + 34, Y - 4);
      c.quadraticCurveTo(x + 22, Y + 20, x, Y + 18);
      c.quadraticCurveTo(x - 22, Y + 18, x - 34, Y - 4);
      c.fill();
      c.lineWidth = 11;
      c.beginPath();
      c.moveTo(x - 36, Y - 30 + (s > 0 ? 6 : -4));
      c.lineTo(x + 34, Y - 30 + (s > 0 ? -4 : 6));
      c.stroke();
    }
  } else if (e === 'happy') {
    c.lineWidth = 12;
    for (const x of [L, R]) {
      c.beginPath(); c.arc(x, Y + 14, 28, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    }
  } else if (e === 'wink') {
    c.lineWidth = 12;
    c.beginPath(); c.arc(L, Y + 14, 28, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.beginPath(); c.ellipse(R, Y + 2, 12, 16, 0, 0, Math.PI * 2); c.fill();
  } else if (e === 'flat') {
    c.lineWidth = 11;
    for (const x of [L, R]) { c.beginPath(); c.moveTo(x - 26, Y + 4); c.lineTo(x + 26, Y + 4); c.stroke(); }
    brow(c, L, Y - 30, 0.05, 1, 54, 11); brow(c, R, Y - 30, 0.05, -1, 54, 11);
  } else {
    for (const x of [L, R]) { c.beginPath(); c.ellipse(x, Y + 2, 11, 15, 0, 0, Math.PI * 2); c.fill(); }
  }
}

function drawMouth(c: CanvasRenderingContext2D, m: Mouth) {
  const X = 256, Y = 352;
  c.fillStyle = K; c.strokeStyle = K; c.lineCap = 'round';
  if (m === 'line') {
    c.lineWidth = 10; c.beginPath(); c.moveTo(X - 26, Y); c.lineTo(X + 26, Y); c.stroke();
  } else if (m === 'frown') {
    c.lineWidth = 10; c.beginPath(); c.arc(X, Y + 30, 30, Math.PI * 1.25, Math.PI * 1.75); c.stroke();
  } else if (m === 'o' || m === 'O' || m === 'talk') {
    const r = m === 'O' ? 30 : m === 'talk' ? 18 : 22;
    c.beginPath(); c.ellipse(X, Y + 4, r * 0.85, r * 1.15, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c4403f';
    c.beginPath(); c.ellipse(X, Y + 4 + r * 0.55, r * 0.5, r * 0.4, 0, 0, Math.PI * 2); c.fill();
  } else {
    // grin / open / smile: D-shape
    const w = m === 'smile' ? 44 : m === 'grin' ? 58 : 50;
    const h = m === 'smile' ? 22 : m === 'grin' ? 40 : 52;
    c.beginPath();
    c.moveTo(X - w, Y - 8);
    c.quadraticCurveTo(X, Y - 2 - (m === 'grin' ? 4 : 0), X + w, Y - 8);
    c.quadraticCurveTo(X + w * 0.9, Y + h, X, Y + h);
    c.quadraticCurveTo(X - w * 0.9, Y + h, X - w, Y - 8);
    c.closePath();
    c.fill();
    if (m !== 'smile') {
      c.save(); c.clip();
      c.fillStyle = '#fff';
      c.fillRect(X - w, Y - 14, w * 2, 14);
      c.fillStyle = '#d4544f';
      c.beginPath(); c.ellipse(X, Y + h + 4, w * 0.55, h * 0.45, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
}

export function faceTex(e: Eyes, m: Mouth): THREE.Texture {
  return canvasTex(`face_${e}_${m}`, 512, 512, (c) => {
    c.clearRect(0, 0, 512, 512);
    c.save();
    c.translate(256, 150); c.scale(1.55, 1.42); c.translate(-256, -222);
    drawEyes(c, e);
    c.restore();
    c.save();
    c.translate(256, 375); c.scale(1.45, 1.3); c.translate(-256, -352);
    drawMouth(c, m);
    c.restore();
  });
}
