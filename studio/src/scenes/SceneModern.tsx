import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useRefTime} from '../lib/time';
import {BrandBackground, CamRig, CloudField, Post, StudioEnv, project} from '../three/common';
import {BRAND, FPS, H, P, W, clamp, lerp, track} from '../lib/anim';

// المشهد H: طيارة حديثة، كل شباك وكل باب زواياه مدورة (68.8 → 74.2)
const T0 = 68.8;
const RF = 1.6; // نص قطر الجسم
const N = 20;
const WX = (i: number) => -8.6 + i * 0.95; // i=0 قدّام (يسار)
const WIN_W = 0.46, WIN_H = 0.62;
const DOOR_X = -10.9;
const PHI = 0.1; // ارتفاع الشبابيك فوق خط المنتصف

const rrShape = (w: number, h: number, r: number, inner?: [number, number, number]) => {
  const mk = <T extends THREE.Path>(p: T, w: number, h: number, r: number) => {
    r = Math.max(0.004, Math.min(r, w / 2 - 0.001, h / 2 - 0.001));
    const x = -w / 2, y = -h / 2;
    p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
    p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y);
    return p;
  };
  const s = mk(new THREE.Shape(), w, h, r);
  if (inner) s.holes.push(mk(new THREE.Path(), inner[0], inner[1], inner[2]));
  return new THREE.ShapeGeometry(s, 16);
};

const camAt = track(
  {x: 8.5, y: 0.6, z: 7.2, tx: 7.8, ty: 0.1, tz: 0, fov: 34, roll: 0},
  (tl) => {
    // الكاميرا بتمشي على طول الجسم من الذيل للباب
    tl.to({}, {duration: 0});
  },
);

export const SceneModern: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useRefTime(T0);
  const base = camAt(t - T0);
  const pan = P(t, 68.8, 72.6, 'power2.inOut');
  const cx = lerp(9.5, DOOR_X + 2.6, pan);
  const push = P(t, 72.0, 74.2, 'sine.inOut');
  const cam = {...base, x: cx + lerp(4.6, 4.0, push), y: 1.1, z: lerp(8.2, 7.2, push), tx: cx - 1.6, ty: 0.15, tz: 1.2, fov: 36};

  // الجلد: التدرج حوالين الجسم (u)، u=0 الجنب المواجه للكاميرا، 0.25 فوق، 0.75 تحت
  const skin = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 4;
    const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 1024, 0);
    gr.addColorStop(0, '#eef2f7'); gr.addColorStop(0.25, '#fbfcfe'); gr.addColorStop(0.5, '#eef2f7');
    gr.addColorStop(0.75, '#aeb9c9'); gr.addColorStop(1, '#eef2f7');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 4);
    g.fillStyle = '#2f7fd0';
    g.fillRect(0.955 * 1024, 0, 0.018 * 1024, 4);
    g.fillRect(0.527 * 1024, 0, 0.018 * 1024, 4);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  }, []);

  // كل شباك بيتدوّر بوقته (من الذيل للقدّام، مع حركة الكاميرا)
  const tw = (i: number) => 69.2 + ((N - 1 - i) / (N - 1)) * 2.6;
  const winQ = (i: number) => clamp(P(t, tw(i), tw(i) + 0.35, 'back.out(1.8)'), 0, 1.1);
  const winGeos = Array.from({length: N}, (_, i) => {
    const q = winQ(i);
    return Math.round(q * 20) / 20;
  });
  const geoCache = useMemo(() => new Map<string, THREE.ShapeGeometry>(), []);
  const getGeo = (key: string, make: () => THREE.ShapeGeometry) => {
    let g = geoCache.get(key);
    if (!g) { g = make(); geoCache.set(key, g); }
    return g;
  };
  const dq = clamp(P(t, 72.0, 72.4, 'back.out(1.8)'), 0, 1.1);
  const chk = P(t, 72.4, 72.8, 'back.out(2)');
  const chkPos = project(cam, [DOOR_X, 1.55, RF]);
  const y0 = Math.sin(PHI) * RF, z0 = Math.cos(PHI) * RF + 0.005;

  return (
    <AbsoluteFill style={{fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[14, 60]} />
        <CamRig cam={cam} />
        <StudioEnv />
        <ambientLight intensity={0.3} color="#8fb0d8" />
        <directionalLight position={[4, 9, 7]} intensity={3} color="#ffe6cc" castShadow />
        <directionalLight position={[-6, -2, 4]} intensity={0.25} color="#5ad1ff" />

        <CloudField count={60} seed={33} drift={-(t - T0) * 12} area={[70, 8, 20]} center={[0, -6, -14]} size={[4, 9]} tint="#9fb2cc" opacity={0.6} />

        {/* جسم الطيارة */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[RF, RF, 40, 96, 1, true]} />
          <meshStandardMaterial map={skin} metalness={0.35} roughness={0.3} envMapIntensity={0.7} />
        </mesh>
        {/* الشبابيك */}
        {winGeos.map((q, i) => {
          const r = lerp(0.03, WIN_W / 2, q);
          const glass = getGeo(`w${q}`, () => rrShape(WIN_W, WIN_H, r));
          const glowOp = Math.max(0, Math.sin(Math.PI * clamp((t - tw(i)) / 0.8)));
          return (
            <group key={i} position={[WX(i), y0, z0]} rotation={[-PHI, 0, 0]}>
              <mesh geometry={glass}>
                <meshStandardMaterial color="#1c2a44" metalness={0.6} roughness={0.15} envMapIntensity={1.4} />
              </mesh>
              {glowOp > 0.01 && (
                <mesh geometry={getGeo(`g${q}`, () => rrShape(WIN_W + 0.16, WIN_H + 0.16, r + 0.08, [WIN_W + 0.06, WIN_H + 0.06, r + 0.03]))} position={[0, 0, 0.003]}>
                  <meshBasicMaterial color={new THREE.Color(BRAND.cyan).multiplyScalar(2.2)} toneMapped={false} transparent opacity={glowOp} />
                </mesh>
              )}
            </group>
          );
        })}
        {/* الباب */}
        <group position={[DOOR_X, 0.05, Math.cos(0.02) * RF + 0.006]}>
          <mesh geometry={getGeo(`d${Math.round(dq * 20)}`, () => rrShape(1.2, 2.0, lerp(0.04, 0.36, dq), [1.12, 1.92, lerp(0.03, 0.32, dq)]))}>
            <meshStandardMaterial color="#7d889c" metalness={0.4} roughness={0.4} />
          </mesh>
          {t > 72.0 && (
            <mesh geometry={getGeo(`dg${Math.round(dq * 20)}`, () => rrShape(1.42, 2.22, lerp(0.06, 0.44, dq), [1.3, 2.1, lerp(0.05, 0.4, dq)]))} position={[0, 0, 0.004]}>
              <meshBasicMaterial color={new THREE.Color(BRAND.cyan).multiplyScalar(2.2)} toneMapped={false} transparent opacity={P(t, 72.0, 72.3) * (0.6 + 0.4 * Math.sin(t * 6))} />
            </mesh>
          )}
        </group>

        <Post focus={[cam.tx, 0.2, RF]} bokeh={2.5} bloom={1.0} />
      </ThreeCanvas>
      {/* علامة صح */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: clamp(chk * 1.5)}}>
        <g transform={`translate(${chkPos.x},${chkPos.y - 150}) scale(${clamp(chk, 0, 1.3)})`}>
          <circle r={56} fill="#2fd27a" style={{filter: 'drop-shadow(0 0 20px #2fd27a88)'}} />
          <path d="M-26,0 L-8,18 L28,-18" fill="none" stroke="#fff" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
