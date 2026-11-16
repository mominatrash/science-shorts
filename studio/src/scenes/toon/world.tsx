import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Cam} from '../../three/common';
import {rng} from '../../lib/anim';
import {Toon, ToonMat, useCanvasTex, useGeo, INK, fill, stroke, drawEye, drawYawnMouth, brow} from './toon';
import {Pose} from './perf';

/* ───────────── كاميرا ناعمة: spline عبر نقاط مفتاحية + زمن monotone ───────────── */

const monotone = (xs: number[], ys: number[]) => {
  const n = xs.length;
  if (n === 1) return () => ys[0];
  const d = xs.slice(0, -1).map((x, k) => (ys[k + 1] - ys[k]) / (xs[k + 1] - x));
  const m = ys.map((_, k) => (k === 0 ? 0 : k === n - 1 ? 0 : d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2));
  for (let k = 0; k < n - 1; k++) {
    if (d[k] === 0) { m[k] = 0; m[k + 1] = 0; continue; }
    const a = m[k] / d[k], b = m[k + 1] / d[k], s = a * a + b * b;
    if (s > 9) { const tau = 3 / Math.sqrt(s); m[k] = tau * a * d[k]; m[k + 1] = tau * b * d[k]; }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let k = 0;
    while (xs[k + 1] < x) k++;
    const h = xs[k + 1] - xs[k], u = (x - xs[k]) / h;
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
    return h00 * ys[k] + h10 * h * m[k] + h01 * ys[k + 1] + h11 * h * m[k + 1];
  };
};

export type CamKey = {t: number; p: [number, number, number]; q: [number, number, number]; fov?: number};
/**
 * مسار كاميرا ناعم: الموقع والهدف على CatmullRom، والزمن monotone cubic
 * (بيبلش وبيخلص بسرعة صفر، وما بيوقف بالنص). t نسبي لبداية المشهد.
 */
export const camSpline = (keys: CamKey[]) => {
  const TS = keys.map((k) => k.t);
  const uOf = monotone(TS, keys.map((_, i) => i / Math.max(1, keys.length - 1)));
  const fovOf = monotone(TS, keys.map((k) => k.fov ?? 34));
  const PC = keys.length > 1 ? new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.p)), false, 'centripetal') : null;
  const QC = keys.length > 1 ? new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.q)), false, 'centripetal') : null;
  return (t: number): Cam => {
    if (!PC || !QC) return {x: keys[0].p[0], y: keys[0].p[1], z: keys[0].p[2], tx: keys[0].q[0], ty: keys[0].q[1], tz: keys[0].q[2], fov: keys[0].fov ?? 34};
    const u = uOf(t);
    const p = PC.getPoint(u), q = QC.getPoint(u);
    return {x: p.x, y: p.y, z: p.z, tx: q.x, ty: q.y, tz: q.z, fov: fovOf(t)};
  };
};
/** تنفّس كاميرا خفيف (handheld ناعم جداً) */
export const drift = (c: Cam, t: number, a = 1): Cam => ({
  ...c, x: c.x + Math.sin(t * 0.7) * 0.02 * a, y: c.y + Math.sin(t * 0.9 + 1) * 0.012 * a, tx: c.tx + Math.sin(t * 0.5 + 2) * 0.01 * a,
});

/* ───────────── إضاءة ───────────── */

export const ToonLights: React.FC<{box?: number; key1?: number; warm?: boolean; target?: [number, number, number]}> = ({box = 4, key1 = 2.5, warm = false, target = [0, 0, 0]}) => {
  const tgt = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...target);
    return o;
  }, [target]);
  return (
    <>
      <primitive object={tgt} />
      <ambientLight intensity={warm ? 0.85 : 1.05} color={warm ? '#c9c2d8' : '#b9c9e6'} />
      <directionalLight target={tgt} position={[target[0] + 2.5, 5.5, target[2] + 4]} intensity={key1} color={warm ? '#ffe2bd' : '#fff0dc'} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-box} shadow-camera-right={box} shadow-camera-top={box} shadow-camera-bottom={-box}
        shadow-camera-far={30} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <directionalLight position={[target[0] - 4, 2.5, target[2] - 3]} intensity={1.1} color="#5ad1ff" />
    </>
  );
};

/** أرضية المسرح الكحلية */
export const Stage: React.FC<{r?: number; color?: string}> = ({r = 14, color = '#1d2b43'}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <circleGeometry args={[r, 72]} />
    <meshStandardMaterial color={color} roughness={0.85} />
  </mesh>
);

/* ───────────── أغراض مدوّرة ───────────── */

const rbCache = new Map<string, RoundedBoxGeometry>();
export const rbox = (w: number, h: number, d: number, r = 0.06) => {
  const k = [w, h, d, r].join(',');
  let g = rbCache.get(k);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, 4, r); rbCache.set(k, g); }
  return g;
};

/* ───────────── الصالون (الهوك والنهاية) ───────────── */

const usePlanks = () => useCanvasTex(512, (g, s) => {
  const r = rng(7);
  g.fillStyle = '#8a5a3a';
  g.fillRect(0, 0, s, s);
  const rows = 8, h = s / rows;
  for (let i = 0; i < rows; i++) {
    const off = r() * s;
    for (let j = -1; j < 3; j++) {
      const x = off + j * s * 0.62;
      g.fillStyle = ['#8f5e3c', '#835535', '#97653f', '#7d5032'][Math.floor(r() * 4)];
      g.fillRect(x, i * h, s * 0.62 - 3, h - 3);
      g.strokeStyle = 'rgba(40,20,10,0.25)';
      g.lineWidth = 1.5;
      for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(x + 8, i * h + 8 + q * (h - 16) / 2); g.bezierCurveTo(x + 120, i * h + 4 + q * 10, x + 220, i * h + 20, x + s * 0.6, i * h + 10 + q * 9); g.stroke(); }
    }
    g.fillStyle = '#3d2618';
    g.fillRect(0, i * h + h - 3, s, 3);
  }
}, 'planks');

const useNight = () => useCanvasTex(512, (g, s) => {
  const gr = g.createLinearGradient(0, 0, 0, s);
  gr.addColorStop(0, '#0b1730');
  gr.addColorStop(1, '#22406b');
  g.fillStyle = gr;
  g.fillRect(0, 0, s, s);
  const r = rng(3);
  for (let i = 0; i < 70; i++) {
    g.globalAlpha = 0.4 + r() * 0.6;
    fill(g, '#ffffff', () => g.arc(r() * s, r() * s * 0.75, 0.8 + r() * 1.8, 0, 7));
  }
  g.globalAlpha = 1;
  // قمر
  fill(g, '#fff4cf', () => g.arc(s * 0.68, s * 0.3, s * 0.11, 0, 7));
  fill(g, '#0f1d3a', () => g.arc(s * 0.73, s * 0.27, s * 0.1, 0, 7));
  // أسطح بيوت بعيدة
  g.fillStyle = '#0a1224';
  for (let i = 0; i < 7; i++) { const x = i * s / 6 - 20; const h = s * (0.12 + r() * 0.14); g.fillRect(x, s - h, s / 6 - 6, h); }
  g.fillStyle = '#ffd27a';
  for (let i = 0; i < 9; i++) g.fillRect(r() * s, s - r() * s * 0.12 - 8, 7, 9);
}, 'night');

const useWall = () => useCanvasTex(512, (g, s) => {
  g.fillStyle = '#2c4366';
  g.fillRect(0, 0, s, s);
  g.fillStyle = '#304a70';
  for (let i = 0; i < 16; i += 2) g.fillRect((i * s) / 16, 0, s / 16, s);
}, 'wall');

/** الكنباية: المقعد على ارتفاع SEAT (0.46) */
export const Couch: React.FC<{color?: string; w?: number}> = ({color = '#c8643b', w = 2.1}) => (
  <group>
    <Toon color={color} geometry={rbox(w, 0.24, 0.78, 0.08)} position={[0, 0.34, -0.12]} line={1} />
    <Toon color={color} geometry={rbox(w, 0.62, 0.24, 0.1)} position={[0, 0.62, -0.47]} rotation={[-0.12, 0, 0]} line={1} />
    {[-1, 1].map((s) => (
      <Toon key={s} color={color} geometry={rbox(0.22, 0.46, 0.86, 0.1)} position={[(w / 2 + 0.06) * s, 0.43, -0.12]} line={1} />
    ))}
    {/* مخدّات */}
    {[-0.5, 0.5].map((x) => (
      <Toon key={x} color="#e8b04a" geometry={rbox(0.62, 0.42, 0.14, 0.07)} position={[x, 0.68, -0.32]} rotation={[-0.25, 0, x * 0.1]} line={0.9} />
    ))}
    {/* رجلين خشب */}
    {[-1, 1].map((s) => [-0.4, 0.2].map((z) => (
      <Toon key={`${s}${z}`} color="#4a2f1f" position={[(w / 2) * s, 0.11, z]} line={0.7}>
        <cylinderGeometry args={[0.035, 0.025, 0.22, 10]} />
      </Toon>
    )))}
  </group>
);

/** الصالون بالليل: أرض خشب، حيط، شباك عالقمر، لمبة أرضية، سجادة، كنباية */
export const LivingRoom: React.FC<{t: number; lamp?: number}> = ({t, lamp = 1}) => {
  const planks = usePlanks(), night = useNight(), wall = useWall();
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping;
  planks.repeat.set(3.4, 3.4);
  wall.wrapS = THREE.RepeatWrapping;
  wall.repeat.set(4.2, 1);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 5.75]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <ToonMat color="#ffffff" map={planks} />
      </mesh>
      <mesh position={[0, 2.4, -1.25]} receiveShadow>
        <planeGeometry args={[14, 4.8]} />
        <ToonMat color="#ffffff" map={wall} />
      </mesh>
      <Toon color="#1c2b45" geometry={rbox(10, 0.14, 0.05, 0.02)} position={[0, 0.07, -1.22]} line={0.8} />
      {/* شباك */}
      <group position={[-1.75, 2.0, -1.22]}>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[1.1, 1.3]} />
          <meshBasicMaterial map={night} toneMapped={false} />
        </mesh>
        {[[0, 0.68, 1.26, 0.09], [0, -0.68, 1.26, 0.09], [-0.6, 0, 0.09, 1.45], [0.6, 0, 0.09, 1.45], [0, 0, 0.05, 1.3], [0, 0.05, 1.1, 0.05]].map(([x, y, w, h], i) => (
          <Toon key={i} color="#e8dcc4" geometry={rbox(w, h, 0.07, 0.02)} position={[x, y, 0.04]} line={0.8} />
        ))}
        {/* ستارة */}
        <Toon color="#7b3f5e" geometry={rbox(0.32, 1.7, 0.06, 0.03)} position={[-0.78, -0.05, 0.1]} rotation={[0, 0, 0.03]} line={0.9} />
      </group>
      {/* لوحة عالحيط */}
      <group position={[0.45, 2.15, -1.22]}>
        <Toon color="#e8dcc4" geometry={rbox(0.7, 0.52, 0.05, 0.02)} line={0.8} />
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.58, 0.4]} />
          <meshBasicMaterial color="#ff8a3d" />
        </mesh>
        <mesh position={[0.08, -0.04, 0.035]}>
          <circleGeometry args={[0.11, 32]} />
          <meshBasicMaterial color="#5ad1ff" />
        </mesh>
      </group>
      {/* سجادة */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0.75]} scale={[1.7, 1, 1]} receiveShadow>
        <circleGeometry args={[0.95, 64]} />
        <ToonMat color="#3b6f7c" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0.75]} scale={[1.7, 1, 1]}>
        <ringGeometry args={[0.78, 0.84, 64]} />
        <meshBasicMaterial color="#e8b04a" />
      </mesh>
      {/* لمبة أرضية */}
      <group position={[1.75, 0, -0.75]}>
        <Toon color="#2a2a2a" position={[0, 0.02, 0]} line={0.8}><cylinderGeometry args={[0.18, 0.2, 0.04, 24]} /></Toon>
        <Toon color="#2a2a2a" position={[0, 0.8, 0]} line={0.7}><cylinderGeometry args={[0.018, 0.018, 1.6, 8]} /></Toon>
        <Toon color="#fff1d0" position={[0, 1.62, 0]} line={1} emissive="#ffcf86" ei={0.9 * lamp}>
          <cylinderGeometry args={[0.16, 0.27, 0.32, 28, 1, true]} />
        </Toon>
        <pointLight position={[0, 1.5, 0.15]} intensity={2.2 * lamp} distance={4.5} decay={1.6} color="#ffc47a" />
      </group>
      <Couch />
      {/* طاولة صغيرة وكاسة شاي بخارها بيطلع */}
      <group position={[-1.35, 0, 0.1]}>
        <Toon color="#6b4430" geometry={rbox(0.45, 0.05, 0.45, 0.02)} position={[0, 0.5, 0]} line={0.8} />
        <Toon color="#6b4430" position={[0, 0.25, 0]} line={0.7}><cylinderGeometry args={[0.03, 0.04, 0.5, 10]} /></Toon>
        <Toon color="#f2efe8" position={[0, 0.58, 0]} line={0.8}><cylinderGeometry args={[0.06, 0.05, 0.12, 20]} /></Toon>
        <Steam t={t} y={0.66} />
      </group>
    </group>
  );
};

/** بخار ناعم دوري */
export const Steam: React.FC<{t: number; y: number}> = ({t, y}) => (
  <group position={[0, y, 0]}>
    {[0, 1, 2, 3].map((i) => {
      const ph = ((t * 0.5 + i / 4) % 1);
      return (
        <mesh key={i} position={[Math.sin(ph * 6 + i) * 0.03, ph * 0.45, 0]} scale={0.03 + ph * 0.06}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.28 * Math.sin(ph * Math.PI)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/* ───────────── الأكسجين ───────────── */

/** أسطوانة أكسجين ستيل + عدّاد (needle 0..1) */
export const OxygenTank: React.FC<{needle: number; label: THREE.Texture}> = ({needle, label}) => {
  const gauge = useCanvasTex(256, (g, s) => {
    fill(g, '#f7f4ec', () => g.arc(s / 2, s / 2, s * 0.46, 0, 7));
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (0.8 + 1.4 * (i / 10));
      stroke(g, i > 7 ? 7 : 4, () => { g.moveTo(s / 2 + Math.cos(a) * s * 0.34, s / 2 + Math.sin(a) * s * 0.34); g.lineTo(s / 2 + Math.cos(a) * s * 0.42, s / 2 + Math.sin(a) * s * 0.42); }, i > 7 ? '#ff4d5e' : INK);
    }
    const a = Math.PI * (0.8 + 1.4 * needle);
    stroke(g, 9, () => { g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.cos(a) * s * 0.36, s / 2 + Math.sin(a) * s * 0.36); }, '#ff4d5e');
    fill(g, INK, () => g.arc(s / 2, s / 2, 14, 0, 7));
    stroke(g, 10, () => g.arc(s / 2, s / 2, s * 0.46, 0, 7));
  }, needle.toFixed(3));
  return (
    <group>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.17, 1.1, 40]} />
        <meshStandardMaterial color="#d7dde4" metalness={0.85} roughness={0.28} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[0, 1.1, 0]} castShadow>
        <sphereGeometry args={[0.17, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d7dde4" metalness={0.85} roughness={0.28} />
      </mesh>
      {/* حلقة سماوية عليها O₂ */}
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.172, 0.172, 0.2, 40, 1, true]} />
        <meshStandardMaterial color="#5ad1ff" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.78, 0.176]}>
        <planeGeometry args={[0.3, 0.12]} />
        <meshBasicMaterial map={label} transparent toneMapped={false} />
      </mesh>
      {/* صمام وعدّاد */}
      <mesh position={[0, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 0.16, 16]} />
        <meshStandardMaterial color="#9aa3ad" metalness={0.9} roughness={0.25} />
      </mesh>
      <group position={[0, 1.33, 0.07]} rotation={[0.15, 0, 0]}>
        <Toon color="#2a2f36" position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} line={0.8}><cylinderGeometry args={[0.1, 0.1, 0.05, 32]} /></Toon>
        <mesh position={[0, 0, 0.027]}>
          <circleGeometry args={[0.088, 40]} />
          <meshBasicMaterial map={gauge} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

/** خرطوم من نقطة لنقطة (منحني لتحت) */
export const Hose: React.FC<{pts: [number, number, number][]}> = ({pts}) => {
  const key = pts.flat().map((v) => v.toFixed(3)).join(',');
  const geo = useGeo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 48, 0.02, 10, false), key);
  return <Toon color="#9be3f5" geometry={geo} line={0.7} />;
};

/** كمامة أكسجين شفافة صغيرة (بتنحط جوا مجموعة الراس، على التم) */
export const Mask: React.FC<{on: number}> = ({on}) => (
  <group position={[0, -0.125, 0.385 + 0.3 * (1 - on)]} visible={on > 0.01}>
    <mesh rotation={[Math.PI / 2, 0, 0]} renderOrder={5}>
      <cylinderGeometry args={[0.05, 0.105, 0.09, 32, 1, true]} />
      <meshPhysicalMaterial color="#e6f8ff" transparent opacity={0.4 * on} roughness={0.08} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0, 0.045]}>
      <torusGeometry args={[0.05, 0.008, 8, 24]} />
      <meshBasicMaterial color={INK} transparent opacity={on} />
    </mesh>
    <mesh position={[0, 0, -0.044]}>
      <torusGeometry args={[0.105, 0.007, 8, 32]} />
      <meshBasicMaterial color={INK} transparent opacity={on} />
    </mesh>
    <mesh position={[0, 0.06, -0.38]} rotation={[Math.PI / 2 + 0.2, 0, 0]}>
      <torusGeometry args={[0.37, 0.007, 6, 48]} />
      <meshBasicMaterial color={INK} transparent opacity={on} />
    </mesh>
  </group>
);

/* ───────────── الشاشة اللي عليها حدا عم يتثاوب ───────────── */

export const YawnScreen: React.FC<{p: Pose; glow?: number}> = ({p, glow = 1}) => {
  const TW = 1024, TH = 607; // نفس نسبة الشاشة 2.16 × 1.28 (بدون مط)
  const key = [p.mouth, p.eyes, p.arms, p.head, p.brows, p.smack].map((v) => v.toFixed(3)).join('_');
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = TW; c.height = TH;
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    return tx;
  }, []);
  useMemo(() => {
    const c = tex.image as HTMLCanvasElement;
    const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 0, TH);
    gr.addColorStop(0, '#3a6fa0');
    gr.addColorStop(1, '#1b3a5e');
    g.fillStyle = gr;
    g.fillRect(0, 0, TW, TH);
    // خلفية غرفة بسيطة: رف وإطار
    g.fillStyle = '#2e5b85';
    g.fillRect(TW * 0.06, TH * 0.18, TW * 0.2, TH * 0.28);
    g.fillStyle = '#ff8a3d';
    g.fillRect(TW * 0.08, TH * 0.21, TW * 0.16, TH * 0.22);
    const cx = TW / 2, r = TH * 0.25;
    const hy = TH * 0.47 - 6 * p.mouth;
    const a = Math.max(0, Math.min(1.1, p.arms));
    // إيدين بيتمطّطوا (خطوط سودا متل الشخصيات)
    [-1, 1].forEach((sd) => {
      const sx = cx + sd * r * 0.42, sy = TH * 0.9;
      const hx = cx + sd * (r * 0.62 + r * 0.55 * a), hyy = TH * (0.98 - 0.86 * a);
      const ex = cx + sd * (r * 0.75 + r * 0.6 * Math.sin(Math.PI * Math.min(1, a))), ey = (sy + hyy) / 2;
      if (a > 0.02) {
        stroke(g, 9, () => { g.moveTo(sx, sy); g.quadraticCurveTo(ex, ey, hx, hyy); });
        fill(g, INK, () => g.arc(hx, hyy, 12, 0, 7));
      }
    });
    // جسم (كنزة)
    fill(g, '#2f9aa8', () => g.ellipse(cx, TH * 1.08, r * 0.95, TH * 0.32, 0, 0, 7));
    stroke(g, 9, () => g.ellipse(cx, TH * 1.08, r * 0.95, TH * 0.32, 0, 0, 7));
    // الراس (بيرجع لورا شوي مع التثاؤب)
    g.save();
    g.translate(cx, hy);
    g.rotate(0.6 * p.head);
    g.scale(1, 1 + 0.04 * p.mouth);
    fill(g, '#fbfaf6', () => g.arc(0, 0, r, 0, 7));
    stroke(g, 10, () => g.arc(0, 0, r, 0, 7));
    for (let i = 0; i < 9; i++) {
      const an = Math.PI * (1.1 + i * 0.1);
      const hx = Math.cos(an) * r * 0.93, hh = Math.sin(an) * r * 0.93;
      fill(g, '#8a5a3a', () => g.arc(hx, hh, r * 0.2, 0, 7));
      stroke(g, 7, () => g.arc(hx, hh, r * 0.2, 0, 7));
    }
    fill(g, '#8a5a3a', () => g.ellipse(0, -r * 0.82, r * 0.7, r * 0.22, 0, 0, 7));
    // الوجه بنفس رسمة الشخصيات (مقاسات نسبة لنص القطر)
    const k = r * 0.0034;
    const b = p.brows, close = Math.min(1, p.eyes);
    g.globalAlpha = 0.18 + 0.2 * p.mouth;
    fill(g, '#ff8f9a', () => g.ellipse(-r * 0.4, r * 0.22, r * 0.12, r * 0.07, 0, 0, 7));
    fill(g, '#ff8f9a', () => g.ellipse(r * 0.4, r * 0.22, r * 0.12, r * 0.07, 0, 0, 7));
    g.globalAlpha = 1;
    brow(g, -r * 0.4, -r * (0.16 + 0.1 * b), -r * 0.12, -r * (0.19 + 0.14 * b), 10 * k, 13 * k, 22 * k);
    brow(g, r * 0.4, -r * (0.16 + 0.1 * b), r * 0.12, -r * (0.19 + 0.14 * b), 10 * k, 13 * k, 22 * k);
    drawEye(g, -r * 0.245, r * 0.04, close, k * 1.3, -1);
    drawEye(g, r * 0.245, r * 0.04, close, k * 1.3, 1);
    drawYawnMouth(g, 0, r * 0.36, p.mouth, k * 1.25);
    g.restore();
    // خطوط شاشة خفيفة
    g.globalAlpha = 0.05;
    g.fillStyle = '#000';
    for (let i = 0; i < TH; i += 5) g.fillRect(0, i, TW, 2);
    g.globalAlpha = 1;
    tex.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <group>
      <Toon color="#1b1f26" geometry={rbox(2.3, 1.42, 0.1, 0.04)} line={1} />
      <mesh position={[0, 0, 0.056]}>
        <planeGeometry args={[2.16, 1.28]} />
        <meshBasicMaterial map={tex} toneMapped={false} color={new THREE.Color(glow, glow, glow)} />
      </mesh>
      <pointLight position={[0, 0, 1.2]} intensity={1.6 * glow} distance={6} color="#8fc8ff" />
    </group>
  );
};

/**
 * شاشة "حقيقية": إطار + غرفة صغيرة ورا الزجاج (عمقها 0.9)، وأي شي بالـchildren
 * بيتحط جوا (شخصية 3D من نفس العالم). الفتحة 2.16 × 1.28 ومركزها (0,0,0)، وجهها لـ+z.
 */
export const ScreenBox: React.FC<{children?: React.ReactNode; glow?: number}> = ({children, glow = 1}) => {
  const lines = useCanvasTex(256, (g, s) => {
    g.clearRect(0, 0, s, s);
    g.fillStyle = 'rgba(0,0,0,0.5)';
    for (let i = 0; i < s; i += 4) g.fillRect(0, i, s, 1.5);
  }, 'scan');
  lines.wrapS = lines.wrapT = THREE.RepeatWrapping;
  lines.repeat.set(1, 6);
  const W = 2.16, Hh = 1.28, D = 0.9;
  const wall = '#2f5f8f';
  return (
    <group>
      {/* إطار الشاشة */}
      {[[0, Hh / 2 + 0.06, W + 0.24, 0.12], [0, -Hh / 2 - 0.06, W + 0.24, 0.12], [-W / 2 - 0.06, 0, 0.12, Hh], [W / 2 + 0.06, 0, 0.12, Hh]].map(([x, y, w, h], i) => (
        <Toon key={i} color="#1b1f26" geometry={rbox(w, h, 0.14, 0.03)} position={[x, y, 0]} line={1} />
      ))}
      {/* خزانة التلفزيون تحت (بتغطّي باقي جسم الشخص) */}
      <Toon color="#3a2a22" geometry={rbox(W + 0.4, 0.62, 1.1, 0.05)} position={[0, -Hh / 2 - 0.4, -0.45]} line={1} />
      <Toon color="#4a362b" geometry={rbox(W + 0.2, 0.06, 0.04, 0.02)} position={[0, -Hh / 2 - 0.35, 0.11]} line={0.7} />
      {/* الغرفة جوا */}
      <mesh position={[0, 0, -D]} receiveShadow><planeGeometry args={[W, Hh]} /><meshToonMaterial color={wall} /></mesh>
      <mesh position={[0, -Hh / 2, -D / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[W, D]} /><meshToonMaterial color="#244a70" /></mesh>
      <mesh position={[0, Hh / 2, -D / 2]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[W, D]} /><meshToonMaterial color="#22456a" /></mesh>
      <mesh position={[-W / 2, 0, -D / 2]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[D, Hh]} /><meshToonMaterial color="#29547f" /></mesh>
      <mesh position={[W / 2, 0, -D / 2]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[D, Hh]} /><meshToonMaterial color="#29547f" /></mesh>
      {/* لوحة صغيرة عالحيط الورا */}
      <Toon color="#e8dcc4" geometry={rbox(0.42, 0.32, 0.03, 0.01)} position={[-0.68, 0.22, -D + 0.02]} line={0.8} />
      <mesh position={[-0.68, 0.22, -D + 0.04]}><planeGeometry args={[0.34, 0.24]} /><meshBasicMaterial color="#ff8a3d" /></mesh>
      <pointLight position={[0.3, 0.45, -0.15]} intensity={1.4} distance={2.5} color="#fff1dc" />
      {children}
      {/* زجاج + خطوط شاشة خفيفة */}
      <mesh position={[0, 0, 0.005]} renderOrder={10}>
        <planeGeometry args={[W, Hh]} />
        <meshBasicMaterial map={lines} transparent opacity={0.12} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.008]} renderOrder={11}>
        <planeGeometry args={[W, Hh]} />
        <meshPhysicalMaterial color="#bfe6ff" transparent opacity={0.07} roughness={0.05} depthWrite={false} />
      </mesh>
      <pointLight position={[0, 0, 1.2]} intensity={1.6 * glow} distance={6} color="#8fc8ff" />
    </group>
  );
};

/** كرسي سينما */
export const CinemaSeat: React.FC = () => (
  <group>
    <Toon color="#b8323f" geometry={rbox(0.62, 0.16, 0.56, 0.05)} position={[0, 0.38, 0.05]} line={0.9} />
    <Toon color="#b8323f" geometry={rbox(0.62, 0.72, 0.14, 0.06)} position={[0, 0.72, -0.24]} rotation={[-0.1, 0, 0]} line={0.9} />
    {[-1, 1].map((s) => (
      <Toon key={s} color="#3a2a2a" geometry={rbox(0.06, 0.3, 0.5, 0.02)} position={[0.33 * s, 0.52, 0.02]} line={0.7} />
    ))}
    <Toon color="#2a2a2a" position={[0, 0.15, 0.0]} line={0.7}><cylinderGeometry args={[0.04, 0.06, 0.3, 10]} /></Toon>
  </group>
);

/* ───────────── المخ ───────────── */

let brainGeo: THREE.BufferGeometry | null = null;
/** نص كرة مخ (هيميسفير) بتلافيف: كرة مشوّهة بموجات */
const getBrainHalf = () => {
  if (brainGeo) return brainGeo;
  const g = new THREE.SphereGeometry(1, 96, 64);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 9 + Math.sin(v.y * 6) * 2) * Math.sin(v.y * 8 + v.z * 5) * 0.5 + Math.sin(v.z * 11 + v.x * 3) * 0.5;
    const s = 1 + 0.045 * n;
    v.multiplyScalar(s);
    v.x *= 0.5; v.y *= 0.82; v.z *= 1.15;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  brainGeo = g;
  return g;
};

/** مخ كرتوني وردي بنصّين + شريط منطقة الحركة (motor) بيضوي برتقالي */
export const Brain: React.FC<{motor: number; scale?: number; pulse?: number}> = ({motor, scale = 1, pulse = 0}) => {
  const strip = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = -1.25 + (i / 40) * 2.5;
      pts.push(new THREE.Vector3(Math.sin(a) * 0.82, Math.cos(a) * 0.95 + 0.02, 0.12));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.1, 12, false);
  }, []);
  return (
    <group scale={scale}>
      {[-1, 1].map((s) => (
        <Toon key={s} color="#f2a3b3" geometry={getBrainHalf()} position={[0.26 * s, 0, 0]} line={1} />
      ))}
      {/* المخيخ */}
      <Toon color="#e48ea0" position={[0, -0.62, -0.62]} scale={[0.55, 0.3, 0.32]} line={0.9}>
        <sphereGeometry args={[1, 32, 20]} />
      </Toon>
      <Toon color="#d97f93" position={[0, -0.8, -0.2]} line={0.8}><cylinderGeometry args={[0.12, 0.09, 0.5, 16]} /></Toon>
      {/* منطقة الحركة */}
      <mesh geometry={strip} scale={[1 + 0.04 * pulse, 1 + 0.04 * pulse, 1]} visible={motor > 0.01} renderOrder={20}>
        <meshToonMaterial color="#ff8a3d" emissive="#ff8a3d" emissiveIntensity={0.5 + 1.6 * motor} transparent opacity={Math.min(1, motor * 1.5)} depthTest={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** ملف TMS (شكل 8) — اللي استعملوه بنوتنغهام لقياس نشاط منطقة الحركة */
export const TmsCoil: React.FC<{glow: number}> = ({glow}) => (
  <group>
    {[-1, 1].map((s) => (
      <group key={s} position={[0.17 * s, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <Toon color="#2f6fd6" line={0.9} emissive="#5ad1ff" ei={0.6 * glow}><torusGeometry args={[0.16, 0.05, 16, 40]} /></Toon>
      </group>
    ))}
    <Toon color="#2a2f36" position={[0, 0.03, -0.32]} rotation={[0.3, 0, 0]} line={0.9}><cylinderGeometry args={[0.04, 0.05, 0.5, 14]} /></Toon>
  </group>
);

/* ───────────── حلقات القرابة ───────────── */

export const RingFloor: React.FC<{r0: number; r1: number; color: string; on: number}> = ({r0, r1, color, on}) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} receiveShadow>
      <ringGeometry args={[r0, r1, 96]} />
      <meshToonMaterial color={color} emissive={color} emissiveIntensity={0.15 + 0.5 * on} transparent opacity={0.25 + 0.5 * on} depthWrite={false} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.009, 0]}>
      <ringGeometry args={[r1 - 0.025, r1, 96]} />
      <meshBasicMaterial color={color} transparent opacity={0.5 + 0.5 * on} />
    </mesh>
  </group>
);

/* ───────────── أعمدة المقارنة ───────────── */

export const Bar: React.FC<{h: number; color: string; w?: number}> = ({h, color, w = 0.5}) => (
  <group>
    {h > 0.01 && <Toon color={color} geometry={rbox(w, Math.max(0.02, h), w, 0.06)} position={[0, h / 2, 0]} line={1} emissive={color} ei={0.25} />}
    <Toon color="#22314a" geometry={rbox(w + 0.14, 0.06, w + 0.14, 0.02)} position={[0, 0.03, 0]} line={0.8} />
  </group>
);
