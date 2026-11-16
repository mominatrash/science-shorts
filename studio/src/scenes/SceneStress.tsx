import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {Line} from '@react-three/drei';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useRefTime} from '../lib/time';
import {BrandBackground, CamRig, Post, StudioEnv, project} from '../three/common';
import {glow} from '../three/textures';
import {BRAND, FPS, H, P, W, lerp, rng, track} from '../lib/anim';

// المشهد F: الضغط بيمشي بالمعدن زي المي، بيتكدس عند الزاوية، وبيتوزع حوالين الدائرة (48.0 → 58.4)
const T0 = 48.0;
const U = 0.01; // بكسل الملف الأصلي -> وحدة عالم
const PW = 10.2, PH = 8.6; // اللوح

/** خطوط التدفق حوالين ثقب superellipse (نفس معادلة الملف الأصلي) */
const streamline = (y0: number, A: number, pp: number) => {
  const rp = (x: number, y: number) => Math.pow(Math.pow(Math.abs(x), pp) + Math.pow(Math.abs(y), pp), 1 / pp);
  const yb = (x: number) => (Math.abs(x) >= A ? 0 : A * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / A, pp)), 1 / pp));
  const sg = Math.sign(y0), ya = Math.abs(y0);
  const pts: [number, number, number][] = [];
  for (let x = -500; x <= 500; x += 8) {
    let y = ya;
    if (A > 1) {
      let lo = yb(x) + 0.01, hi = ya + A * 2.2;
      for (let i = 0; i < 26; i++) {
        const m = (lo + hi) / 2, r = rp(x, m);
        const f = m * (1 - (A * A) / (r * r)) - ya;
        if (f > 0) hi = m; else lo = m;
      }
      y = (lo + hi) / 2;
    }
    pts.push([x * U, sg * y * U, 0.03]);
  }
  return pts;
};

const holeShape = (A: number, pp: number) => {
  const p = new THREE.Path();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const x = A * Math.sign(c) * Math.pow(Math.abs(c), 2 / pp), y = A * Math.sign(s) * Math.pow(Math.abs(s), 2 / pp);
    if (i === 0) p.moveTo(x * U, y * U); else p.lineTo(x * U, y * U);
  }
  return p;
};

const camAt = track(
  {x: -1.6, y: -4.4, z: 11.2, tx: 0, ty: 0, tz: 0, fov: 38, roll: 0},
  (tl, o) => {
    const at = (g: number) => g - T0;
    tl.to(o, {x: -0.8, y: -3.8, z: 10.4, duration: 3, ease: 'sine.inOut'}, 0)
      // زوم على الزاوية فوق يمين
      .to(o, {x: 2.0, y: -1.8, z: 6.2, tx: 0.9, ty: 0.8, duration: 0.9, ease: 'power3.inOut'}, at(51.1))
      .to(o, {x: 2.2, y: -1.6, z: 5.8, duration: 2.2, ease: 'sine.inOut'}, at(52.0))
      // نرجع لورا نشوف الدائرة
      .to(o, {x: -0.4, y: -3.8, z: 10, tx: 0, ty: 0, duration: 0.9, ease: 'power3.inOut'}, at(54.3))
      .to(o, {x: 0.6, y: -3.4, z: 9.4, duration: 3, ease: 'sine.inOut'}, at(55.2));
  },
);

const YS = [22, 55, 92, 135, 185, 240, 300, 365];

export const SceneStress: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useRefTime(T0);
  const cam = camAt(t - T0);

  const k = P(t, 51.0, 51.6, 'back.out(1.7)');
  const pp = lerp(14, 2, P(t, 54.32, 55.3, 'power2.inOut'));
  const A = k * 125;

  const plateGeo = useMemo(() => {
    const s = new THREE.Shape();
    const w = PW / 2, h = PH / 2, r = 0.3;
    s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    if (A > 1) s.holes.push(holeShape(A, pp));
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.25, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 12});
    g.translate(0, 0, -0.25);
    return g;
  }, [A.toFixed(1), pp.toFixed(2)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => plateGeo.dispose(), [plateGeo]);

  const lines = useMemo(() => YS.flatMap((y) => [y, -y]).map((y0) => ({y0, pts: streamline(y0, A, pp)})), [A.toFixed(1), pp.toFixed(2)]); // eslint-disable-line react-hooks/exhaustive-deps

  const brushed = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = '#5d6b82'; g.fillRect(0, 0, 1024, 256);
    const r = rng(3);
    for (let i = 0; i < 1400; i++) {
      const v = 80 + r() * 60;
      g.strokeStyle = `rgba(${v},${v + 10},${v + 25},0.25)`;
      g.beginPath(); const y = r() * 256; g.moveTo(0, y); g.lineTo(1024, y + (r() - 0.5) * 2); g.stroke();
    }
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(1, 3);
    return tx;
  }, []);
  const hotTex = useMemo(() => glow('#ffd27a', '#ff3b3b'), []);
  const cyanTex = useMemo(() => glow('#c9f3ff', '#5ad1ff'), []);

  const hot = P(t, 51.4, 52.0) * (1 - P(t, 54.32, 55.0));
  const round = P(t, 54.8, 55.6);
  // الخطوط القريبة من الزاوية بتسخن (لون أحمر) وقت ما يكون الثقب مربع
  const lineColor = (y0: number) => {
    const near = Math.max(0, 1 - Math.abs(Math.abs(y0) - 150) / 160);
    const c = new THREE.Color('#e9f4ff').lerp(new THREE.Color('#ff6a4d'), hot * near);
    return c.lerp(new THREE.Color('#9fe6ff'), round * 0.6).multiplyScalar(1.6);
  };
  const lab = project(cam, [1.55, 1.5, 0.05]);

  return (
    <AbsoluteFill style={{fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[14, 50]} />
        <CamRig cam={cam} />
        <StudioEnv />
        <ambientLight intensity={0.3} color="#8fb0d8" />
        <directionalLight position={[-4, -3, 9]} intensity={2.2} color="#ffe2c2" castShadow />
        <directionalLight position={[6, 6, 4]} intensity={0.8} color="#5ad1ff" />

        <mesh geometry={plateGeo} receiveShadow castShadow>
          <meshStandardMaterial map={brushed} metalness={0.75} roughness={0.38} envMapIntensity={0.9} />
        </mesh>
        {/* براغي */}
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => (
          <mesh key={i} position={[sx * (PW / 2 - 0.4), sy * (PH / 2 - 0.4), 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.06, 20]} />
            <meshStandardMaterial color="#8592a8" metalness={0.9} roughness={0.25} />
          </mesh>
        ))}

        {lines.map((l, i) => (
          <Line key={i} points={l.pts} color={lineColor(l.y0)} lineWidth={4.5} dashed dashSize={0.32} gapSize={0.2} dashOffset={-t * 1.6} toneMapped={false} transparent opacity={0.85} />
        ))}

        {/* بقع الإجهاد عند الزوايا */}
        {hot > 0.01 && [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => (
          <sprite key={i} position={[sx * A * U * 0.98, sy * A * U * 0.98, 0.1]} scale={[1.3 + 0.15 * Math.sin(t * 9), 1.3 + 0.15 * Math.sin(t * 9), 1]}>
            <spriteMaterial map={hotTex} transparent opacity={hot * (0.75 + 0.25 * Math.sin(t * 9 + sx))} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        ))}
        {/* توهج سماوي حوالين الدائرة */}
        {round > 0.01 && (
          <mesh position={[0, 0, 0.04]}>
            <torusGeometry args={[A * U + 0.04, 0.05, 12, 96]} />
            <meshBasicMaterial color={new THREE.Color(BRAND.cyan).multiplyScalar(2.2)} toneMapped={false} transparent opacity={round * (0.7 + 0.15 * Math.sin(t * 4))} />
          </mesh>
        )}
        {round > 0.01 && (
          <sprite position={[0, 0, 0.05]} scale={[A * U * 3.4, A * U * 3.4, 1]}>
            <spriteMaterial map={cyanTex} transparent opacity={0.35 * round} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        )}

        <Post focus={t > 51.1 && t < 54.3 ? [1.05, 1.0, 0] : [0, 0, 0]} bokeh={3} bloom={1.1} />
      </ThreeCanvas>
      <div dir="rtl" style={{position: 'absolute', left: lab.x - 20, top: lab.y - 40, opacity: P(t, 52.0, 52.3) * (1 - P(t, 54.2, 54.5)),
        background: BRAND.red, color: '#fff', fontSize: 40, fontWeight: 900, padding: '6px 26px', borderRadius: 40, boxShadow: `0 0 30px ${BRAND.red}88`}}>ضغط عالي</div>
    </AbsoluteFill>
  );
};
