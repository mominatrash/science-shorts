import React, {useMemo} from 'react';
import * as THREE from 'three';
import {cloudPuff} from '../../three/textures';
import {rng} from '../../lib/anim';

const sm = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mixC = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, Math.max(0, Math.min(1, k)));

/** ضجيج ناعم حتمي (مجموع موجات باتجاهات عشوائية) */
const makeNoise = (seed: number, n = 14, f = 1) => {
  const r = rng(seed);
  const ws = Array.from({length: n}, () => {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(f * (0.6 + r() * 1.2));
    return {v, ph: r() * 6.283, a: 0.5 + r() * 0.5};
  });
  const tot = ws.reduce((s, w) => s + w.a, 0);
  return (x: number, y: number, z: number) => ws.reduce((s, w) => s + w.a * Math.sin(w.v.x * x + w.v.y * y + w.v.z * z + w.ph), 0) / tot;
};

// ================= شكل حبة الفشار (قبل الفرقعة)
// المحور y: فوق = التاج (عريض ومدوّر)، تحت = الرأس المدبب اللي كان معلّق بالكوز
export const KL = 0.5; // نص الطول
const taperAt = (u: number) => 0.3 + 0.7 * Math.pow(Math.sin((Math.min(1, u * 1.15) * Math.PI) / 2), 0.75);
export const kernelPoint = (x: number, y: number, z: number, out = new THREE.Vector3()) => {
  const u = (y + 1) / 2;
  const tp = taperAt(u);
  let Y = y * KL;
  if (y > 0.55) Y -= (y - 0.55) * 0.12; // تاج مفلطح شوي
  Y -= 0.03 * Math.exp(-(x * x + z * z) / 0.08) * (y > 0 ? 1 : 0); // نقرة خفيفة بالتاج
  out.set(x * 0.4 * tp + 0.025 * y * x, Y, z * 0.27 * tp);
  return out;
};
/** حدود المقطع العرضي (z=0) للحبة */
export const kernelOutline = (n = 80) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const p = kernelPoint(Math.sin(a), Math.cos(a), 0);
    pts.push(new THREE.Vector2(p.x, p.y));
  }
  return pts;
};

const C = {
  tipDark: new THREE.Color('#5a3a20'),
  tip: new THREE.Color('#e6d3a8'),
  body: new THREE.Color('#d8962f'),
  crown: new THREE.Color('#efbf4f'),
  crownHi: new THREE.Color('#f6d67e'),
  germ: new THREE.Color('#f3d68e'),
};
const kernelColor = (x: number, y: number, z: number) => {
  const u = (y + 1) / 2;
  let c = mixC(C.body, C.crown, sm(0.35, 0.85, u));
  c = mixC(c, C.crownHi, sm(0.85, 1, u) * 0.7);
  c = mixC(c, C.tip, 1 - sm(0.06, 0.2, u));
  c = mixC(c, C.tipDark, 1 - sm(0.0, 0.05, u));
  // الجنين: بقعة فاتحة على وجه واحد
  const g = Math.exp(-((x * x) / 0.12 + ((u - 0.42) ** 2) / 0.05)) * sm(0.4, 0.9, z);
  c = mixC(c, C.germ, g * 0.85);
  return c;
};

const buildKernelGeo = (phiStart = 0, phiLength = Math.PI * 2, seg: [number, number] = [64, 48]) => {
  const g = new THREE.SphereGeometry(1, Math.max(8, Math.round((seg[0] * phiLength) / (Math.PI * 2))), seg[1], phiStart, phiLength);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    kernelPoint(x, y, z, v);
    p.setXYZ(i, v.x, v.y, v.z);
    const c = kernelColor(x, y, z);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};

const hullMat = (opts: {side?: THREE.Side; heat?: number} = {}) =>
  new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.18, sheen: 0.4, sheenColor: new THREE.Color('#ffd28a'),
    side: opts.side ?? THREE.FrontSide,
  });

/** حبة كاملة مقفولة */
export const Kernel: React.FC<{heat?: number; clip?: THREE.Plane[]}> = ({heat = 0, clip}) => {
  const geo = useMemo(() => buildKernelGeo(), []);
  const mat = useMemo(() => hullMat({side: clip ? THREE.DoubleSide : THREE.FrontSide}), [clip]);
  mat.clippingPlanes = clip ?? null;
  mat.emissive.set('#ff5a1a');
  mat.emissiveIntensity = 0.12 * heat;
  return <mesh geometry={geo} material={mat} castShadow={!clip} receiveShadow />;
};

/**
 * القشرة كـ3 قطع (بتلات) بتنفتح من عند الرأس المدبب.
 * open: 0 = مقفولة، 1 = مفتوحة على الآخر.
 */
const PETALS = [
  {s: 0.15, l: 2.05},
  {s: 2.2, l: 2.0},
  {s: 4.2, l: 2.23},
];
export const HullPetals: React.FC<{open: number; heat?: number}> = ({open, heat = 0}) => {
  const geos = useMemo(() => PETALS.map((pt) => buildKernelGeo(pt.s, pt.l, [72, 40])), []);
  const mat = useMemo(() => hullMat({side: THREE.DoubleSide}), []);
  mat.emissive.set('#ff5a1a');
  mat.emissiveIntensity = 0.12 * heat;
  return (
    <group>
      {PETALS.map((pt, i) => {
        const mid = pt.s + pt.l / 2;
        // اتجاه منتصف البتلة بإحداثيات SphereGeometry
        const d = new THREE.Vector3(-Math.cos(mid), 0, Math.sin(mid));
        const axis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize();
        const q = new THREE.Quaternion().setFromAxisAngle(axis, open * (1.3 + i * 0.12));
        const tip = new THREE.Vector3(0, -KL * 0.92, 0);
        return (
          <group key={i} position={tip} quaternion={q}>
            <mesh geometry={geos[i]} material={mat} position={[-tip.x, -tip.y, -tip.z]} castShadow receiveShadow />
          </group>
        );
      })}
    </group>
  );
};

// ================= الفشارة المنفوشة (رغوة النشا) — عنقود كتل رغوة
/** كتلة رغوة: كرة متعرّجة بنتوءات وحفر صغيرة، وألوان أغمق بالتجاويف */
const puffCache = new Map<string, THREE.BufferGeometry>();
const puffGeo = (seed: number, lod: 'hi' | 'lo') => {
  const key = seed + lod;
  const hit = puffCache.get(key);
  if (hit) return hit;
  const g = lod === 'hi' ? new THREE.SphereGeometry(1, 72, 54) : new THREE.SphereGeometry(1, 36, 26);
  const n1 = makeNoise(seed * 13 + 1, 14, 2.2), n2 = makeNoise(seed * 13 + 2, 18, 6.5), n3 = makeNoise(seed * 13 + 3, 22, 16);
  const r = rng(seed * 5 + 7);
  const dimples = Array.from({length: 7}, () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize());
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const cream = new THREE.Color('#fbf5e8'), shade = new THREE.Color('#d9c49a'), deep = new THREE.Color('#b99a62');
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.set(p.getX(i), p.getY(i), p.getZ(i));
    let k = 0.16 * n1(d.x, d.y, d.z) + 0.07 * n2(d.x, d.y, d.z) + 0.03 * n3(d.x, d.y, d.z);
    dimples.forEach((c) => { k -= 0.11 * Math.exp(-d.distanceToSquared(c) / 0.06); });
    const R = 1 + k;
    p.setXYZ(i, d.x * R, d.y * R * 0.92, d.z * R);
    let c = mixC(cream, shade, sm(0.0, -0.12, k));
    c = mixC(c, deep, sm(-0.1, -0.2, k) * 0.6);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  puffCache.set(key, g);
  return g;
};

type Puff = {p: THREE.Vector3; s: number; rot: [number, number, number]; g: number; delay: number};
const layoutCache = new Map<number, Puff[]>();
/** ترتيب الكتل: قلب بالنص و3–4 "جوانح" طالعة لبرّا (شكل الفراشة المعروف) */
export const flakeLayout = (seed: number) => {
  const hit = layoutCache.get(seed);
  if (hit) return hit;
  const r = rng(seed * 31 + 3);
  const C = new THREE.Vector3(0, 0.42, 0);
  const out: Puff[] = [];
  const rnd = () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
  for (let k = 0; k < 5; k++) out.push({p: C.clone().add(rnd().multiplyScalar(0.16)), s: 0.3 + r() * 0.08, rot: [r() * 6, r() * 6, r() * 6], g: Math.floor(r() * 4), delay: 0});
  const wings = 4 + Math.floor(r() * 2);
  for (let w = 0; w < wings; w++) {
    const a = (w / wings) * Math.PI * 2 + r() * 0.6;
    const el = -0.15 + r() * 0.95;
    const dir = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el) * 0.85).normalize();
    const n = 3 + Math.floor(r() * 2);
    for (let j = 0; j < n; j++) {
      const dist = 0.24 + j * 0.16 + r() * 0.04;
      const p = C.clone().add(dir.clone().multiplyScalar(dist)).add(rnd().multiplyScalar(0.05));
      out.push({p, s: 0.27 - j * 0.045 + r() * 0.04, rot: [r() * 6, r() * 6, r() * 6], g: Math.floor(r() * 4), delay: 0});
    }
  }
  const crack = new THREE.Vector3(0, 0.4, 0);
  const md = Math.max(...out.map((o) => o.p.distanceTo(crack)));
  out.forEach((o) => { o.delay = o.p.distanceTo(crack) / md; });
  layoutCache.set(seed, out);
  return out;
};

const foamMat = (() => {
  let m: THREE.MeshPhysicalMaterial | null = null;
  return () => m ?? (m = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.82, sheen: 0.8, sheenColor: new THREE.Color('#fff4dc'), sheenRoughness: 0.7, emissive: new THREE.Color('#3a2a14'), emissiveIntensity: 0.25}));
})();

/** رغوة النشا: q من 0 (مضغوطة جوا الحبة) لـ1 (فشارة كاملة) */
export const Flake: React.FC<{q: number; seed?: number; warm?: number; lod?: 'hi' | 'lo'}> = ({q, seed = 3, warm = 0, lod = 'hi'}) => {
  const lay = flakeLayout(seed);
  const geos = useMemo(() => [0, 1, 2, 3].map((k) => puffGeo(seed * 4 + k, lod)), [seed, lod]);
  const mat = useMemo(() => {
    const m = foamMat().clone();
    return m;
  }, []);
  mat.emissive.set(warm > 0.01 ? '#ffb070' : '#3a2a14');
  mat.emissiveIntensity = warm > 0.01 ? 0.12 + 0.12 * warm : 0.25;
  const origin = new THREE.Vector3(0, 0.36, 0);
  return (
    <group>
      {lay.map((o, i) => {
        const u = clamp01((q - 0.45 * o.delay) / 0.55);
        const e = 1 - Math.pow(1 - u, 3);
        const pos = origin.clone().lerp(o.p, e);
        const s = o.s * (0.12 + 0.88 * e);
        return <mesh key={i} geometry={geos[o.g]} material={mat} position={pos} rotation={o.rot} scale={s} castShadow receiveShadow />;
      })}
    </group>
  );
};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** فشارة جاهزة (منفوشة + بقايا القشرة تحت) */
export const Popcorn: React.FC<{seed?: number; lod?: 'hi' | 'lo'}> = ({seed = 3, lod = 'lo'}) => (
  <group>
    <Flake q={1} seed={seed} lod={lod} />
    <group position={[0, 0.12, 0]} scale={0.42}>
      <HullPetals open={0.5} />
    </group>
  </group>
);

/**
 * "الرجل": لسان من رغوة النشا طالع من الشق لتحت.
 * len: الطول بوحدات العالم، widen: انضغاط (عرض زيادة) من -0.3 لـ1
 */
export const LEG_UNIT = 0.8;
/** سلسلة كتل رغوة من الشق لتحت (نفس مادة الفشارة) */
export const StarchLeg: React.FC<{len: number; widen: number; seed?: number}> = ({len, widen, seed = 9}) => {
  const geos = useMemo(() => [0, 1, 2, 3].map((k) => puffGeo(seed * 4 + k, 'lo')), [seed]);
  const mat = useMemo(() => foamMat().clone(), []);
  const n = 5;
  const L = Math.max(0.001, len);
  const r = Math.min(0.13, 0.04 + L * 0.3);
  const w = 1 + 0.45 * widen;
  return (
    <group>
      {Array.from({length: n}, (_, i) => {
        const u = (i + 0.5) / n;
        const rr = r * (0.85 + 0.3 * u) * (0.92 + 0.16 * Math.sin(i * 2.3 + seed));
        return (
          <mesh key={i} geometry={geos[i % 4]} material={mat} position={[0.012 * Math.sin(i * 3.1), -u * L, 0.012 * Math.cos(i * 2.7)]}
            rotation={[i * 1.3, i * 0.7, i * 2.1]} scale={[rr * w, rr * Math.min(1.1, (L / n) * 1.9 / rr), rr * w]} castShadow receiveShadow />
        );
      })}
    </group>
  );
};

// ================= المقطع العرضي (وجه القص عند z=0)
const CAP_W = 0.9, CAP_H = 1.125;
export const KernelCap: React.FC<{heat?: number; soft?: number}> = ({heat = 0, soft = 0}) => {
  const tex = useMemo(() => {
    const S = 512, Hh = 640, c = document.createElement('canvas');
    c.width = S; c.height = Hh;
    const g = c.getContext('2d')!;
    const px = (X: number) => ((X + CAP_W / 2) / CAP_W) * S;
    const py = (Y: number) => ((CAP_H / 2 - Y) / CAP_H) * Hh;
    const out = kernelOutline(120);
    const path = (k: number, dy = 0) => {
      g.beginPath();
      out.forEach((p, i) => { const x = px(p.x * k), y = py(p.y * k + dy); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.closePath();
    };
    // القشرة
    path(1); g.fillStyle = '#c4621a'; g.fill();
    path(0.985); g.fillStyle = '#d9822b'; g.fill();
    // النشا (طبقة قاسية شفافة عالأطراف، وطري أبيض بالنص)
    path(0.935, 0.004);
    const gr = g.createRadialGradient(px(0), py(0.08), 10, px(0), py(0.02), S * 0.48);
    gr.addColorStop(0, '#fff8ea'); gr.addColorStop(0.45, '#f8ecd0'); gr.addColorStop(1, '#e9c886');
    g.fillStyle = gr; g.fill();
    g.save(); path(0.935, 0.004); g.clip();
    const r = rng(31);
    for (let i = 0; i < 900; i++) {
      const x = r() * S, y = r() * Hh, rad = 3 + r() * 7;
      g.beginPath();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + r() * 0.3; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
      g.closePath();
      g.strokeStyle = `rgba(170,120,60,${0.08 + r() * 0.1})`; g.lineWidth = 1; g.stroke();
      g.fillStyle = `rgba(255,255,255,${r() * 0.08})`; g.fill();
    }
    // الجنين قريب الرأس
    g.beginPath(); g.ellipse(px(0.07), py(-0.2), S * 0.07, Hh * 0.13, 0.15, 0, Math.PI * 2);
    g.fillStyle = 'rgba(240,200,110,0.75)'; g.fill();
    g.restore();
    // الرأس المدبب
    g.save(); path(1); g.clip();
    const tg = g.createLinearGradient(0, py(-0.36), 0, py(-0.52));
    tg.addColorStop(0, 'rgba(110,70,35,0)'); tg.addColorStop(1, 'rgba(110,70,35,0.9)');
    g.fillStyle = tg; g.fillRect(0, py(-0.36), S, Hh);
    g.restore();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({map: tex, alphaTest: 0.5, transparent: false, roughness: 0.6, clearcoat: 0.2, emissiveMap: tex, emissive: new THREE.Color('#ff7a2a')}), [tex]);
  mat.emissiveIntensity = 0.55 * heat;
  mat.roughness = 0.6 - 0.35 * soft;
  mat.clearcoat = 0.2 + 0.8 * soft;
  return (
    <mesh position={[0, 0, 0.002]} material={mat} receiveShadow>
      <planeGeometry args={[CAP_W, CAP_H]} />
    </mesh>
  );
};

/** نقاط داخل النشا (للموية والبخار) */
export const insidePoints = (n: number, seed = 21, k = 0.7) => {
  const r = rng(seed);
  const pts: [number, number][] = [];
  let guard = 0;
  while (pts.length < n && guard++ < 5000) {
    const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1);
    const y = Math.cos(b) * 0.85;
    const p = kernelPoint(Math.sqrt(1 - y * y) * (r() * 2 - 1), y, 0);
    const X = p.x * k, Y = p.y * k + 0.03;
    void a;
    if (pts.every(([x2, y2]) => Math.hypot(x2 - X, y2 - Y) > 0.075)) pts.push([X, Y]);
  }
  return pts;
};

// ================= القدر
const brushed = (() => {
  let cache: THREE.CanvasTexture | null = null;
  return () => {
    if (cache) return cache;
    const S = 1024, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    g.fillStyle = '#8a8f98'; g.fillRect(0, 0, S, S);
    const r = rng(12);
    // خطوط تلميع دائرية (قاع قدر ستانلس)
    for (let i = 0; i < 1400; i++) {
      const rad = r() * S * 0.72, a0 = r() * Math.PI * 2, al = 0.2 + r() * 1.4;
      const v = Math.round(110 + r() * 80);
      g.strokeStyle = `rgba(${v},${v + 2},${v + 8},${0.05 + r() * 0.12})`;
      g.lineWidth = 0.6 + r() * 1.6;
      g.beginPath(); g.arc(S / 2, S / 2, rad, a0, a0 + al); g.stroke();
    }
    // بقع حرارة خفيفة (لون قزحي باهت بالنص)
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.5);
    gr.addColorStop(0, 'rgba(120,80,60,0.22)'); gr.addColorStop(0.5, 'rgba(70,80,120,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    cache = new THREE.CanvasTexture(c);
    cache.colorSpace = THREE.SRGBColorSpace;
    cache.anisotropy = 8;
    return cache;
  };
})();
export const Pot: React.FC<{radius?: number; height?: number; y?: number}> = ({radius = 7, height = 4, y = 0}) => {
  const map = brushed();
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[radius, 96]} />
        <meshStandardMaterial map={map} color="#d3d8e0" metalness={0.55} roughness={0.42} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[0, height / 2, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius, height, 96, 1, true]} />
        <meshStandardMaterial color="#aab2bd" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} envMapIntensity={1.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
        <circleGeometry args={[60, 64]} />
        <meshStandardMaterial color="#1b2333" roughness={0.75} metalness={0.1} />
      </mesh>
      <mesh position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius + 0.06, 0.09, 16, 96]} />
        <meshStandardMaterial color="#c3c9d2" metalness={0.95} roughness={0.2} />
      </mesh>
    </group>
  );
};

/** حبات متناثرة بقاع القدر (للعمق) */
export const ScatterKernels: React.FC<{n?: number; seed?: number; area?: number; exclude?: number; y?: number; front?: number}> = ({n = 26, seed = 4, area = 5.5, exclude = 1.2, y = 0, front = 99}) => {
  const items = useMemo(() => {
    const r = rng(seed);
    const out: {x: number; z: number; ry: number; rz: number; s: number}[] = [];
    let guard = 0;
    while (out.length < n && guard++ < 999) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * area;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.hypot(x, z) < exclude || z > front) continue;
      out.push({x, z, ry: r() * 6.28, rz: Math.PI / 2 + (r() - 0.5) * 0.4, s: 0.9 + r() * 0.2});
    }
    return out;
  }, [n, seed, area, exclude, front]);
  return (
    <>
      {items.map((k, i) => (
        <group key={i} position={[k.x, y + 0.27 * k.s, k.z]} rotation={[0, k.ry, k.rz]} scale={k.s}>
          <Kernel />
        </group>
      ))}
    </>
  );
};

/** بخار/دخان خفيف طالع (sprites ناعمة) */
export const Steam: React.FC<{t: number; n?: number; seed?: number; area?: [number, number]; rise?: number; op?: number; y0?: number; size?: number}> = ({t, n = 14, seed = 5, area = [6, 4], rise = 0.35, op = 0.18, y0 = 0.2, size = 1.6}) => {
  const texs = useMemo(() => [cloudPuff(2), cloudPuff(5)], []);
  const ps = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}, () => ({x: (r() - 0.5) * area[0], z: (r() - 0.5) * area[1], ph: r() * 10, s: 0.6 + r() * 0.8, sp: 0.6 + r() * 0.8}));
  }, [n, seed, area]);
  return (
    <>
      {ps.map((p, i) => {
        const life = 4;
        const u = (((t * p.sp + p.ph) % life) + life) % life / life;
        const yy = y0 + u * rise * life * 1.5;
        const o = op * Math.sin(u * Math.PI);
        return (
          <sprite key={i} position={[p.x + Math.sin(t * 0.7 + p.ph) * 0.2 * u, yy, p.z]} scale={[size * p.s * (0.6 + u), size * p.s * (0.6 + u), 1]}>
            <spriteMaterial map={texs[i % 2]} color="#f2f6ff" transparent opacity={o} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** ذرات غبار/بخار صغيرة عالقة بالهوا (طبقة قريبة للعمق) */
export const Motes: React.FC<{t: number; n?: number; seed?: number; box?: [number, number, number]; center?: [number, number, number]; speed?: number; color?: string}> = ({t, n = 70, seed = 6, box = [8, 5, 6], center = [0, 1.5, 0], speed = 1, color = '#fff1dc'}) => {
  const ds = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}, () => ({x: (r() - 0.5) * box[0], y: r() * box[1], z: (r() - 0.5) * box[2], s: 0.004 + r() * 0.012, v: 0.05 + r() * 0.2, ph: r() * 6}));
  }, [n, seed, box]);
  return (
    <group position={[center[0], center[1] - box[1] / 2, center[2]]}>
      {ds.map((d, i) => (
        <mesh key={i} position={[d.x + 0.1 * Math.sin(t * 0.5 + d.ph), (d.y + t * d.v * speed) % box[1], d.z]}>
          <sphereGeometry args={[d.s, 10, 8]} />
          <meshBasicMaterial color={color} transparent opacity={0.45} />
        </mesh>
      ))}
    </group>
  );
};

/** كاميرا سريعة على ستاند */
export const HSCamera: React.FC<{rec: boolean; t: number}> = ({rec, t}) => (
  <group>
    <mesh castShadow><boxGeometry args={[0.9, 0.6, 1.2]} /><meshStandardMaterial color="#3a4458" metalness={0.5} roughness={0.38} /></mesh>
    <mesh position={[0, 0.34, 0.1]} castShadow><boxGeometry args={[0.5, 0.1, 0.6]} /><meshStandardMaterial color="#121722" metalness={0.5} roughness={0.4} /></mesh>
    <mesh position={[0, 0, -0.85]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.26, 0.3, 0.6, 32]} /><meshStandardMaterial color="#202634" metalness={0.8} roughness={0.25} /></mesh>
    <mesh position={[0, 0, -1.12]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.26, 0.03, 12, 40]} /><meshStandardMaterial color="#ff8a3d" metalness={0.6} roughness={0.3} /></mesh>
    <mesh position={[0, 0, -1.16]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.23, 32]} /><meshPhysicalMaterial color="#20365a" roughness={0.05} clearcoat={1} /></mesh>
    <mesh position={[0.3, 0.35, 0.45]}><sphereGeometry args={[0.05, 12, 8]} /><meshBasicMaterial color={new THREE.Color(rec ? '#ff4d5e' : '#551a20').multiplyScalar(rec ? 1.6 + 0.4 * Math.sin(t * 3) : 1)} toneMapped={false} /></mesh>
    <mesh position={[0, -0.9, 0]}><cylinderGeometry args={[0.05, 0.05, 1.2, 10]} /><meshStandardMaterial color="#56647b" metalness={0.8} roughness={0.3} /></mesh>
  </group>
);
