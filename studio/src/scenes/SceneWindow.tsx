import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame} from 'remotion';
import {useRefTime} from '../lib/time';
import {CamRig, CloudField, Post, StudioEnv} from '../three/common';
import {Crack} from '../three/Crack';
import {daySky, glow} from '../three/textures';
import {FPS, H, P, W, clamp, lerp, shake, track} from '../lib/anim';

/** مستطيل بزوايا مدورة كـ Shape/Path */
const rrect = <T extends THREE.Path>(p: T, w: number, h: number, r: number, cw = false): T => {
  r = Math.max(0.005, Math.min(r, w / 2 - 0.001, h / 2 - 0.001));
  const x = -w / 2, y = -h / 2;
  if (!cw) {
    p.moveTo(x + r, y);
    p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
    p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y);
  } else {
    p.moveTo(x + r, y);
    p.quadraticCurveTo(x, y, x, y + r); p.lineTo(x, y + h - r);
    p.quadraticCurveTo(x, y + h, x + r, y + h); p.lineTo(x + w - r, y + h);
    p.quadraticCurveTo(x + w, y + h, x + w, y + h - r); p.lineTo(x + w, y + r);
    p.quadraticCurveTo(x + w, y, x + w - r, y); p.closePath();
  }
  return p;
};

/** حلقة مبثوقة (إطار) بين مستطيلين مدورين */
const useRing = (ow: number, oh: number, orr: number, iw: number, ih: number, ir: number, depth: number, bevel: number) => {
  const key = [ow, oh, orr, iw, ih, ir].map((v) => v.toFixed(3)).join('|');
  const geo = useMemo(() => {
    const s = rrect(new THREE.Shape(), ow, oh, orr);
    s.holes.push(rrect(new THREE.Path(), iw, ih, ir, true));
    const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 24});
    g.translate(0, 0, -depth);
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, depth, bevel]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
};

// حركة الكاميرا بـGSAP (الزمن بالثواني، عالمي)
const camTrack = track(
  {x: 1.4, y: 0.6, z: 11.5, tx: 0, ty: 0.15, tz: 0, fov: 30, roll: -0.035},
  (tl, o) => {
    tl.to(o, {x: -0.9, y: 0.25, z: 15.5, ty: 0, roll: 0, duration: 2.2, ease: 'power3.out'}, 0)
      .to(o, {x: -0.6, z: 14.6, duration: 1.35, ease: 'sine.inOut'}, 2.2)
      // صدمة الشق: اندفاع للزاوية فوق يمين
      .to(o, {x: 1.6, y: 1.4, z: 7.4, tx: 0.95, ty: 1.15, duration: 0.55, ease: 'expo.out'}, 3.6)
      .to(o, {x: 1.9, y: 1.6, z: 6.3, tx: 1.0, ty: 1.25, duration: 1.4, ease: 'sine.inOut'}, 4.15)
      .to(o, {z: 3.2, x: 1.3, y: 1.55, duration: 0.5, ease: 'power3.in'}, 5.15);
  },
);

export const SceneWindow: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useRefTime(0); // هاد المشهد بيبدأ عند 0 عالمياً

  const sq = clamp(P(t, 2.3, 2.85, 'back.out(1.6)'), 0, 1.08);
  const frameR = Math.max(0.05, lerp(1.15, 0.22, sq));
  const innerR = Math.max(0.03, lerp(0.92, 0.09, sq));
  const paneR = Math.max(0.02, lerp(0.85, 0.06, sq));

  const bezel = useRing(2.3, 3.3, frameR, 1.84, 2.82, innerR, 0.18, 0.05);
  const reveal = useRing(2.0, 2.98, Math.max(0.04, lerp(1.0, 0.13, sq)), 1.7, 2.64, paneR, 0.55, 0);
  const wall = useMemo(() => {
    const s = rrect(new THREE.Shape(), 40, 40, 0.1);
    return s;
  }, []);
  const wallGeo = useMemo(() => {
    const s = wall.clone();
    s.holes = [rrect(new THREE.Path(), 2.26, 3.26, frameR, true)];
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.3, bevelEnabled: false, curveSegments: 24});
    g.translate(0, 0, -0.3);
    return g;
  }, [wall, frameR]);
  useEffect(() => () => wallGeo.dispose(), [wallGeo]);
  const paneGeo = useMemo(() => new THREE.ShapeGeometry(rrect(new THREE.Shape(), 1.72, 2.66, paneR), 24), [paneR]);
  useEffect(() => () => paneGeo.dispose(), [paneGeo]);

  const sky = useMemo(() => daySky(), []);
  const sun = useMemo(() => glow('#fffbe8', '#ffe2a0'), []);
  const hot = useMemo(() => glow('#ffd27a', '#ff3b3b'), []);
  const outerWing = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-6, 0); s.lineTo(9, 16); s.lineTo(11, 16.4); s.lineTo(3, -2.2); s.lineTo(-6, -3.4); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.25, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.1, bevelSegments: 3});
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  const crackP = P(t, 3.62, 4.3, 'power3.out');
  const c = camTrack(t);
  const sh = shake(t, [[3.62, 16]]);
  // زاوية الإطار فوق يمين (بالعالم)، مع حساب نص القطر
  const k = 1 - Math.SQRT1_2;
  const corner: [number, number, number] = [1.15 - frameR * k + 0.05, 1.65 - frameR * k + 0.05, 0.005];

  return (
    <ThreeCanvas width={W} height={H} gl={{antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true}} dpr={1} shadows>
      <color attach="background" args={['#0a0f18']} />
      <CamRig cam={c} sx={sh.x} sy={sh.y} />
      <StudioEnv warm={0.8} />
      <ambientLight intensity={0.35} color="#9db4d6" />
      {/* إضاءة الكابينة من فوق */}
      <spotLight position={[-3, 6, 6]} angle={0.7} penumbra={0.9} intensity={220} color="#dfe8ff" castShadow shadow-mapSize={[1024, 1024]} />
      {/* شمس داخلة من الشباك */}
      <directionalLight position={[4, 5, -12]} intensity={3.2} color="#fff1d6" />
      <pointLight position={[0.6, 0.8, -1.2]} intensity={6} distance={6} color="#ffe7c4" />
      {/* الشق الساخن يضوّي المكان بالأحمر */}
      <pointLight position={[corner[0], corner[1], 0.8]} intensity={crackP > 0 ? 4 * (0.7 + 0.3 * Math.sin(t * 12)) * P(t, 3.62, 3.8) : 0} distance={5} color="#ff4d5e" />

      {/* الجدار + الإطار */}
      <mesh geometry={wallGeo} receiveShadow position={[0, 0, -0.02]}>
        <meshStandardMaterial color="#3d4c63" roughness={0.6} metalness={0.05} />
      </mesh>
      <mesh geometry={bezel} castShadow receiveShadow position={[0, 0, 0.16]}>
        <meshPhysicalMaterial color="#eef2f7" roughness={0.38} clearcoat={0.6} clearcoatRoughness={0.25} />
      </mesh>
      <mesh geometry={reveal} receiveShadow position={[0, 0, 0.0]}>
        <meshStandardMaterial color="#aeb9c9" roughness={0.55} />
      </mesh>
      {/* الزجاج */}
      <mesh geometry={paneGeo} position={[0, 0, -0.5]}>
        <meshPhysicalMaterial color="#cfe6ff" transparent opacity={0.16} roughness={0.04} metalness={0.2} envMapIntensity={1.4} depthWrite={false} />
      </mesh>
      {/* لمعة زجاج متحركة */}
      <mesh geometry={paneGeo} position={[0, 0, -0.49]}>
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={{u: {value: ((t * 0.18) % 1.6) - 0.3}}}
          vertexShader="varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }"
          fragmentShader="uniform float u; varying vec2 vP; void main(){ float d=abs((vP.x+vP.y*0.45)/1.8-(u*2.-1.)); float a=smoothstep(0.12,0.,d)*0.16; gl_FragColor=vec4(1.,1.,1.,a); }"
        />
      </mesh>

      {/* برا الشباك: سما، شمس، غيوم، جناح */}
      <mesh position={[0, 2, -60]}>
        <planeGeometry args={[160, 120]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      <sprite position={[-2.5, 4.5, -55]} scale={[22, 22, 1]}>
        <spriteMaterial map={sun} transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      {/* بحر غيوم تحت + غيوم عالية بعيدة */}
      <CloudField count={80} seed={9} drift={t * 5} area={[44, 2.5, 26]} center={[0, -3.4, -32]} size={[5, 11]} tint="#ffffff" />
      <CloudField count={12} seed={4} drift={t * 9} area={[34, 3, 8]} center={[0, -0.6, -18]} size={[2, 4]} tint="#ffffff" opacity={0.7} />
      <CloudField count={16} seed={17} drift={t * 2.5} area={[50, 2, 8]} center={[0, 2.8, -46]} size={[7, 13]} tint="#f4f8ff" opacity={0.5} />
      <mesh geometry={outerWing} position={[-5, -2.35 + 0.05 * Math.sin(t * 2), -5]} rotation={[0.02 * Math.sin(t * 1.3), 0, 0.03]}>
        <meshStandardMaterial color="#dde3ec" metalness={0.35} roughness={0.35} envMapIntensity={1.0} />
      </mesh>

      {/* الشق */}
      {t > 3.6 && <Crack origin={corner} progress={crackP} />}
      {t > 3.6 && (
        <sprite position={[corner[0], corner[1], 0.25]} scale={[1.8, 1.8, 1]}>
          <spriteMaterial map={hot} transparent opacity={(0.7 + 0.3 * Math.sin(t * 12)) * P(t, 3.62, 3.8)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      )}

      <Post focus={t < 3.6 ? [0, 0, -0.4] : [corner[0], corner[1], corner[2]]} bokeh={t < 3.6 ? 2.5 : 4} bloom={1.1} aberration={t > 3.62 && t < 4.4 ? 0.006 * Math.exp(-(t - 3.62) * 5) : 0} />
    </ThreeCanvas>
  );
};
