import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { T, seg, clamp, backOut, easeIn3, easeOut3, lerp } from '../timeline';
import { rng } from '../shader';

type Win = { name: string; lines: string[]; pos: [number, number, number]; size: [number, number]; tIn: number; from: [number, number, number]; tType: number; yaw: number; cps: number };

export const WINDOWS: Win[] = [
  {
    name: 'world.js', pos: [-0.49, 2.02, -0.57], size: [1.0, 0.56], tIn: T.winInA + 0.06, from: [-4, 3.5, -3], tType: 3.92, yaw: 0.28, cps: 215,
    lines: ['// layer 01: the world', 'const land = await land76.build(ctx);', 'const border = await border76.build(ctx);', 'rows.set({ grow: 1 });', 'hog.set({ arm3: 1 });'],
  },
  {
    name: 'light.js', pos: [0.66, 2.09, -0.57], size: [0.97, 0.6], tIn: T.winInA + 0.2, from: [5, 4, -5], tType: 4.0, yaw: -0.22, cps: 100,
    lines: ['// layer 04: the light', "ctx.setState('border');", 'sun.dir = D(-.55, .50, .67);', "land.light('border');"],
  },
  {
    name: 'camera.js', pos: [-0.69, 1.12, -0.57], size: [0.88, 0.62], tIn: T.winInA, from: [-5, -0.5, 2], tType: 3.95, yaw: 0.25, cps: 55,
    lines: ['// layer 05: the camera', 'cam = spline([', '  [9.3, 3.6, 1.4, 0.2, 50],', '  [10.2, 5.6, 2.4, 0.8, 50],', ']);'],
  },
  {
    name: 'paint.js', pos: [0.71, 1.28, -0.57], size: [0.98, 0.62], tIn: T.winInA + 0.12, from: [5, -1.5, 3], tType: 3.95, yaw: -0.2, cps: 180,
    lines: ['// layer 02: the paint', "birch = M.paint('#e0982a', { rough: .9 });", "steel = M.metal('#3c3a38');", "tank.paint('#4a4f55', { wear: .4 });"],
  },
];

const W = 640, H = 352;
const KW = new Set(['const', 'await', 'let']);
function drawWin(c: CanvasRenderingContext2D, w: Win, chars: number, hi: number) {
  c.clearRect(0, 0, W, H);
  c.fillStyle = '#131d36';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#0e1730';
  c.fillRect(0, 0, W, 46);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
    c.fillStyle = col; c.beginPath(); c.arc(24 + i * 24, 23, 8, 0, 7); c.fill();
  });
  c.fillStyle = '#9aa6c4'; c.font = '500 20px JBM'; c.fillText(w.name, 96, 30);
  c.strokeStyle = '#25345a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 46); c.lineTo(W, 46); c.stroke();
  let left = chars;
  const LH = 46, Y0 = 92;
  c.font = '500 30px JBM';
  for (let i = 0; i < 5; i++) { c.fillStyle = '#4b5a80'; c.fillText(String(i + 1), 14, Y0 + i * LH); }
  for (let i = 0; i < w.lines.length; i++) {
    const y = Y0 + i * LH;
    if (left <= 0) break;
    const vis = w.lines[i].slice(0, left);
    left -= w.lines[i].length;
    // tokenise
    let x = 52;
    const isComment = vis.startsWith('//');
    const toks = isComment ? [vis] : vis.split(/('[^']*'?|\b[A-Za-z_]\w*\b)/).filter((s) => s.length);
    for (const tk of toks) {
      let col = '#e6ebf5';
      if (isComment) col = '#c3cbe0';
      else if (tk.startsWith("'")) col = '#8fd694';
      else if (KW.has(tk)) col = '#f5c542';
      c.fillStyle = col;
      c.fillText(tk, x, y);
      x += c.measureText(tk).width;
    }
    if (left <= 0 || i === w.lines.length - 1) {
      c.fillStyle = '#f5c542';
      c.fillRect(x + 2, y - 25, 15, 31);
    }
  }
  if (hi > 0) {
    c.strokeStyle = `rgba(245,214,90,${hi})`; c.lineWidth = 7; c.strokeRect(3, 3, W - 6, H - 6);
  } else {
    c.strokeStyle = '#2a3a63'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, W - 3, H - 3);
  }
}

// shatter into a few big shards that fly up and away (not a swarm of chips)
const NX = 1, NY = 2;
function WindowMesh({ w, t, idx }: { w: Win; t: number; idx: number }) {
  const camera = useThree((s) => s.camera);
  const { cv, tex, mat, tiles } = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const r = rng(40 + idx);
    const tiles = [];
    for (let y = 0; y < NY; y++)
      for (let x = 0; x < NX; x++) {
        const g = new THREE.PlaneGeometry(w.size[0] / NX, w.size[1] / NY);
        const uv = g.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i)) / NX, (y + uv.getY(i)) / NY);
        tiles.push({
          g, cx: (x + 0.5) / NX - 0.5, cy: (y + 0.5) / NY - 0.5,
          v: new THREE.Vector3((r() - 0.5) * 1.2, 4 + r() * 1.5, -8 - r() * 3),
          spin: new THREE.Vector3((r() - 0.5) * 1.2, (r() - 0.5) * 1.2, (r() - 0.5) * 0.8),
          delay: r() * 0.03, gx: (r() - 0.5) * 0.12,
        });
      }
    return { cv, tex, mat, tiles };
  }, []);
  useEffect(() => () => { tiles.forEach((tl) => tl.g.dispose()); tex.dispose(); mat.dispose(); }, []);

  if (t < w.tIn || t > T.scatter + 0.3) return null;
  // typing
  const total = w.lines.join('').length;
  const chars = Math.floor(clamp((t - w.tType) * w.cps, 0, total));
  const hi = idx === 3 ? seg(t, T.point + 0.03, T.point + 0.12) * (1 - seg(t, 5.9, 6.15)) : 0;
  const key = chars * 10 + Math.round(hi * 9);
  if ((cv as any)._k !== key) {
    drawWin(cv.getContext('2d')!, w, chars, hi);
    (cv as any)._k = key;
    tex.needsUpdate = true;
  }
  // fly in
  const k = seg(t, w.tIn, w.tIn + 0.42);
  const e = backOut(k);
  const p = new THREE.Vector3(...w.from).lerp(new THREE.Vector3(...w.pos), e);
  p.y += Math.sin(t * 1.6 + idx) * 0.02;
  const sc = lerp(0.25, 1, easeOut3(k));
  // face camera (yaw only, slight)
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, w.yaw, 0));
  const spinIn = (1 - easeOut3(k)) * (idx % 2 ? 1.2 : -1.2);
  const ts = Math.max(0, t - T.scatter);
  mat.opacity = 0.97 * (1 - seg(t, T.scatter + 0.1, T.scatter + 0.26));
  return (
    <group position={p} quaternion={q} scale={sc}>
      <group rotation={[spinIn * 0.4, spinIn, 0]}>
        {tiles.map((tl, i) => {
          const tt = Math.max(0, ts - tl.delay);
          const pos: [number, number, number] = [
            tl.cx * w.size[0] + tl.v.x * tt * 1.3 + (ts > 0 ? (tl as any).gx * Math.min(1, ts * 12) : 0),
            tl.cy * w.size[1] + tl.v.y * tt - 1.5 * tt * tt,
            tl.v.z * tt * 1.4,
          ];
          const rot: [number, number, number] = [tl.spin.x * tt, tl.spin.y * tt, tl.spin.z * tt];
          const s = 1 - 0.5 * easeIn3(clamp(tt / 0.25));
          return <mesh key={i} geometry={tl.g} material={mat} position={pos} rotation={rot} scale={ts > 0 ? s : 1} renderOrder={5} />;
        })}
      </group>
    </group>
  );
}

export const CodeWindows: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {WINDOWS.map((w, i) => (
      <WindowMesh key={w.name} w={w} t={t} idx={i} />
    ))}
  </group>
);
