import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {BRAND, clamp, lerp, rng} from '../../lib/anim';
import {glow} from '../../three/textures';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* =====================================================================
 * قطع حلقة ريحة المطر. الوحدات: ملّيمتر (إلا المسبح: متر، والإيد: سم)
 * ===================================================================== */

const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/* ---------------- ضجيج قيمي ناعم (حتمي) ---------------- */
const hash3 = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise3 = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const c = (a: number, b: number, cc: number) => hash3(xi + a, yi + b, zi + cc);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
};
export const fbm = (x: number, y: number, z: number, oct = 4) => {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f); a *= 0.5; f *= 2.03; }
  return s;
};

/* ---------------- خامة التراب الناشف المتشقق ---------------- */
let soilCache: {map: THREE.CanvasTexture; bump: THREE.CanvasTexture} | null = null;
export const crackedSoilTex = () => {
  if (soilCache) return soilCache;
  const S = 1024;
  const r = rng(18);
  // نقاط فورونوي (مع تكرار على الأطراف عشان الخامة تتكرر بدون خط)
  const pts: [number, number][] = Array.from({length: 46}, () => [r() * S, r() * S]);
  const all: [number, number][] = [];
  for (const [x, y] of pts) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) all.push([x + ox * S, y + oy * S]);
  const col = document.createElement('canvas'); col.width = col.height = S;
  const bmp = document.createElement('canvas'); bmp.width = bmp.height = S;
  const gc = col.getContext('2d')!, gb = bmp.getContext('2d')!;
  const ic = gc.createImageData(S, S), ib = gb.createImageData(S, S);
  // شبكة تسريع: كل خلية 128px فيها النقاط القريبة منها
  const CS = 128, GN = S / CS;
  const grid: [number, number][][] = Array.from({length: GN * GN}, () => []);
  for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
    const cx = (gx + 0.5) * CS, cy = (gy + 0.5) * CS;
    grid[gy * GN + gx] = all.filter(([px, py]) => Math.abs(px - cx) < 300 && Math.abs(py - cy) < 300);
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d1 = 1e9, d2 = 1e9;
    const cell = grid[Math.floor(y / CS) * GN + Math.floor(x / CS)];
    for (let k = 0; k < cell.length; k++) {
      const dx = cell[k][0] - x, dy = cell[k][1] - y;
      const d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    const e = Math.sqrt(d2) - Math.sqrt(d1); // بُعد عن حدّ الخلية
    const n = fbm((x / S) * 18, (y / S) * 18, 0.3, 4);
    const wob = 4.5 + 8 * fbm((x / S) * 9, (y / S) * 9, 5, 3);
    const crack = 1 - smooth(0, wob, e); // 1 = جوا الشق
    const rim = smooth(wob, wob * 3.5, e) * (1 - smooth(wob * 3.5, wob * 9, e)); // حافة مرفوعة شوي
    const tile = smooth(0, 60, e); // وسط القطعة أفتح شوي
    const grit = hash3(x, y, 1) * 0.12;
    const base = 0.72 + 0.18 * n + 0.06 * tile - grit;
    const i = (y * S + x) * 4;
    // لون طيني فاتح محروق بالشمس، والشق غامق دافي
    const R = lerp(150 * base + 22, 30, crack), G = lerp(124 * base + 16, 21, crack), B = lerp(98 * base + 12, 16, crack);
    ic.data[i] = R; ic.data[i + 1] = G; ic.data[i + 2] = B; ic.data[i + 3] = 255;
    const h = clamp(0.62 + 0.25 * n + 0.1 * rim + 0.12 * tile - 0.75 * crack - grit * 0.6);
    ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = h * 255; ib.data[i + 3] = 255;
  }
  gc.putImageData(ic, 0, 0); gb.putImageData(ib, 0, 0);
  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(bmp);
  [map, bump].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; });
  soilCache = {map, bump};
  return soilCache;
};

/** أرض ناشفة متشققة + حصى صغيرة فوقها. wet = بقعة رطبة (لون أغمق) حوالين نقطة */
export const CrackedGround: React.FC<{size?: number; repeat?: number; pebbles?: number; seed?: number; wet?: {x: number; z: number; r: number; k: number}[]; darken?: number; clear?: number; fine?: number; fineR?: number}> = ({size = 260, repeat = 6, pebbles = 420, seed = 4, wet = [], darken = 0, clear = 0, fine = 0, fineR = 8}) => {
  const {map, bump} = crackedSoilTex();
  const m = useMemo(() => {
    const a = map.clone(); a.needsUpdate = true; a.repeat.set(repeat, repeat);
    const b = bump.clone(); b.needsUpdate = true; b.repeat.set(repeat, repeat);
    return {a, b};
  }, [map, bump, repeat]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({map: m.a, bumpMap: m.b, bumpScale: 3, displacementMap: m.b, displacementScale: size / repeat / 40, displacementBias: -size / repeat / 60, roughness: 0.97, metalness: 0, color: '#ffffff'}), [m, size, repeat]);
  mat.color.setScalar(1 - darken);
  const peb = usePebbles(pebbles, size * 0.42, seed, clear, fine, fineR);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mat}>
        <planeGeometry args={[size, size, 384, 384]} />
      </mesh>
      {wet.map((w, i) => w.k > 0.001 && (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[w.x, 0.02 + i * 0.002, w.z]}>
          <circleGeometry args={[w.r, 48]} />
          <meshStandardMaterial color="#2a1a10" transparent opacity={0.55 * w.k} roughness={0.35} depthWrite={false} />
        </mesh>
      ))}
      {peb}
    </group>
  );
};

/* ---------------- حبات/حصى: شكل صخري غير منتظم ---------------- */
export const rockGeo = (seed: number, detail = 3, rough = 0.32) => {
  // لازم ندمج الرؤوس المكررة، وإلا الحجر بيطلع مضلّع (normals مسطحة)
  const g0 = new THREE.IcosahedronGeometry(1, detail);
  g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
  const g = mergeVertices(g0);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const s = seed * 1.37;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + rough * (fbm(v.x * 1.6 + s, v.y * 1.6, v.z * 1.6 - s, 3) - 0.5) * 2 + 0.06 * (noise3(v.x * 6 + s, v.y * 6, v.z * 6) - 0.5);
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};

const usePebbles = (n: number, R: number, seed: number, clear = 0, fine = 0, fineR = 8) => {
  const geos = useMemo(() => [rockGeo(1, 3), rockGeo(2, 3), rockGeo(3, 3)], []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({roughness: 0.9, metalness: 0, vertexColors: false}), []);
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  const total = n + fine;
  useLayoutEffect(() => {
    const r = rng(seed * 31 + 7);
    const o = new THREE.Object3D(), c = new THREE.Color();
    const per = Math.ceil(total / 3);
    refs.forEach((ref, gi) => {
      const im = ref.current; if (!im) return;
      for (let i = 0; i < per; i++) {
        const isFine = i * 3 + gi >= n;
        const a = r() * Math.PI * 2;
        // حبات ناعمة قريبة من المركز (حول القطرة)، والحصى منتشر أبعد
        const rr = isFine ? clear + Math.sqrt(r()) * fineR : clear + Math.sqrt(r()) * (R - clear);
        const s = isFine ? 0.05 + Math.pow(r(), 2) * 0.22 : 0.12 + Math.pow(r(), 3) * 1.4;
        o.position.set(Math.cos(a) * rr, s * 0.35, Math.sin(a) * rr);
        o.rotation.set(r() * 6, r() * 6, r() * 6);
        o.scale.set(s * (0.8 + r() * 0.5), s * (0.5 + r() * 0.4), s * (0.8 + r() * 0.5));
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        c.setHSL(0.07 + r() * 0.012, 0.22 + r() * 0.08, 0.36 + r() * 0.1);
        im.setColorAt(i, c);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    });
  }, [n, R, seed, clear, fine, fineR]);
  const per = Math.ceil(total / 3);
  return (
    <>
      {geos.map((g, i) => <instancedMesh key={i} ref={refs[i]} args={[g, mat, per]} castShadow receiveShadow />)}
    </>
  );
};

/* ---------------- مواد المي ---------------- */
/** حافة فرينل مضيئة (additive) — بتعطي القطرة حدود واضحة */
export const useRimMat = (color = '#bfe8ff', power = 2.6, k = 1) => useMemo(() => new THREE.ShaderMaterial({
  uniforms: {uCol: {value: new THREE.Color(color)}, uPow: {value: power}, uK: {value: k}},
  vertexShader: `varying vec3 vN; varying vec3 vV;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uCol; uniform float uPow; uniform float uK; varying vec3 vN; varying vec3 vV;
    void main(){ float f = pow(1.-abs(dot(normalize(vN),normalize(vV))), uPow); gl_FragColor = vec4(uCol*f*uK, f*uK); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
}), [color, power, k]);

export const useWaterMat = (_opacity = 0.32) => useMemo(() => new THREE.MeshPhysicalMaterial({
  // نفس خامة قطرة الكفر: مي حقيقية بتكسر الضو، لمعة قوية، وتفريق ألوان خفيف
  color: '#ffffff', roughness: 0.01, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
  transmission: 1, thickness: 2.6, ior: 1.33, attenuationColor: new THREE.Color('#cfeaff'), attenuationDistance: 6,
  envMapIntensity: 2.2, specularIntensity: 1, dispersion: 0.4, depthWrite: false,
}), []);

/** قطرة المي بالشكل المعروف (متل الكفر): راس مدبب فوق وقاعدة مدورة. القاعدة على y=0 والطول 2 */
let tearCache: THREE.BufferGeometry | null = null;
export const teardropGeo = () => {
  if (tearCache) return tearCache;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 160; i++) {
    const t = (i / 160) * Math.PI;
    pts.push(new THREE.Vector2(Math.max(0.0001, Math.sin(t) * Math.pow(Math.sin(t / 2), 1.15)), Math.cos(t) + 1));
  }
  tearCache = new THREE.LatheGeometry(pts, 160);
  tearCache.computeVertexNormals();
  return tearCache;
};

/**
 * قطرة مطر. squash = 0: نازلة (شكل القطرة المعروف، القاعدة على y=0)، 1: منبطحة عالتراب (عدسة).
 */
export const RainDrop: React.FC<{r?: number; squash?: number; wobble?: number; t?: number; opacity?: number; rim?: number}> = ({r = 1.5, squash = 0, wobble = 0, t = 0, rim = 1}) => {
  const water = useWaterMat();
  const rimM = useRimMat('#e4f4ff', 3.0, 1);
  rimM.uniforms.uK.value = rim * 0.7;
  const sphere = useMemo(() => new THREE.SphereGeometry(1, 96, 64), []);
  // العدسة المنبطحة: نفس المي بس انعكاس أهدى (بدون شريط ضو عريض)
  const lens = useMemo(() => {
    const m = water.clone();
    m.envMapIntensity = 0.6; m.clearcoat = 0.25; m.dispersion = 0.2;
    return m;
  }, [water]);
  if (squash <= 0.001) {
    const s = r * 1.05;
    return (
      <group scale={[s * 0.82, s, s * 0.82]}>
        <mesh geometry={teardropGeo()} material={water} renderOrder={2} />
        <mesh geometry={teardropGeo()} material={rimM} renderOrder={3} scale={1.003} />
        <mesh position={[-0.28, 1.05, 0.42]} scale={[0.07, 0.12, 0.04]} renderOrder={4}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      </group>
    );
  }
  const wob = wobble * Math.sin(t * 38) * 0.05;
  const sx = lerp(1.0 + wob, 2.15, squash), sy = lerp(1.0 - wob, 0.42, squash);
  return (
    <group scale={[r * sx, r * sy, r * sx]} position={[0, r * sy, 0]}>
      <mesh geometry={sphere} material={lens} renderOrder={2} />
      <mesh geometry={sphere} material={rimM} renderOrder={3} scale={1.004} />
    </group>
  );
};

/** فقاعة هوا جوا المي: كرة شفافة بحافة لامعة */
export const Bubble: React.FC<{r: number; op?: number}> = ({r, op = 1}) => {
  const rimM = useRimMat('#ffffff', 1.8, 1);
  rimM.uniforms.uK.value = 1.2 * op;
  return (
    <group scale={r}>
      <mesh renderOrder={4}><sphereGeometry args={[1, 24, 16]} /><meshPhysicalMaterial color="#ffffff" transparent opacity={0.12 * op} roughness={0} clearcoat={1} envMapIntensity={3} depthWrite={false} /></mesh>
      <mesh renderOrder={5} material={rimM}><sphereGeometry args={[1.02, 24, 16]} /></mesh>
      <mesh renderOrder={6} position={[-0.35, 0.4, 0.55]}><sphereGeometry args={[0.18, 10, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.9 * op} toneMapped={false} depthWrite={false} /></mesh>
    </group>
  );
};

/* ---------------- رذاذ/ريحة (sprites متوهجة) ---------------- */
let scentTexCache: THREE.Texture | null = null;
export const scentTex = () => (scentTexCache ??= glow('#fff1d6', '#ff8a3d'));
let softTexCache: THREE.Texture | null = null;
export const softTex = () => (softTexCache ??= glow('#ffffff', '#ffffff'));

export type Puff = {x: number; y: number; z: number; s: number; op: number; col?: string};
/** كومة sprites ناعمة (رذاذ/ريحة برتقالي) */
export const Puffs: React.FC<{items: Puff[]; tex?: THREE.Texture; color?: string}> = ({items, tex, color = '#ffb070'}) => {
  const tx = tex ?? scentTex();
  return (
    <>
      {items.map((p, i) => p.op > 0.003 && (
        <sprite key={i} position={[p.x, p.y, p.z]} scale={[p.s, p.s, 1]} renderOrder={8}>
          <spriteMaterial map={tx} color={p.col ?? color} transparent opacity={p.op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </>
  );
};

/**
 * ريحة طالعة من الأرض: خيوط دخان برتقالي خفيف بتتلوى لفوق.
 * دوري بفترة period (عشان اللوب).
 */
export const ScentWisps: React.FC<{t: number; n?: number; seed?: number; area?: number; rise?: number; op: number; size?: number; period?: number; center?: [number, number, number]; toward?: [number, number, number]}> = ({t, n = 40, seed = 3, area = 20, rise = 20, op, size = 4, period = 6, center = [0, 0, 0], toward}) => {
  const ds = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}, () => ({x: (r() - 0.5) * area, z: (r() - 0.5) * area, ph: r(), sw: r() * 6.28, s: 0.6 + r() * 0.8}));
  }, [n, seed, area]);
  if (op <= 0.002) return null;
  const items: Puff[] = ds.map((d) => {
    const u = (((t / period) + d.ph) % 1 + 1) % 1;
    let x = d.x + Math.sin(u * 5 + d.sw) * area * 0.06, y = u * rise, z = d.z + Math.cos(u * 4 + d.sw) * area * 0.05;
    if (toward) { x = lerp(x, toward[0], u * u * 0.6); y = lerp(y, toward[1], u * u * 0.4); z = lerp(z, toward[2], u * u * 0.6); }
    return {x: center[0] + x, y: center[1] + y, z: center[2] + z, s: size * d.s * (0.4 + u * 1.1), op: op * Math.sin(u * Math.PI) * 0.22, col: '#ffc28a'};
  });
  return <Puffs items={items} />;
};

/* ---------------- مطر بالخلفية (خطوط رفيعة) ---------------- */
export const RainStreaks: React.FC<{t: number; n?: number; seed?: number; box?: [number, number, number]; center?: [number, number, number]; speed?: number; len?: number; op?: number; freeze?: number; width?: number}> = ({t, n = 160, seed = 9, box = [400, 260, 300], center = [0, 120, -120], speed = 220, len = 26, op = 0.5, freeze = 0, width = 0.35}) => {
  const ds = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}, () => ({x: (r() - 0.5) * box[0], y: r(), z: (r() - 0.5) * box[2], k: 0.7 + r() * 0.6}));
  }, [n, seed, box]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({color: '#cfe6ff', transparent: true, opacity: op, depthWrite: false, toneMapped: false}), [op]);
  mat.opacity = op;
  const geo = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), []);
  if (op <= 0.002) return null;
  return (
    <group position={center}>
      {ds.map((d, i) => {
        const yy = ((((d.y - (t * speed * d.k) / box[1]) % 1) + 1) % 1 - 0.5) * box[1];
        const L = lerp(len, width * 3, freeze);
        return <mesh key={i} geometry={geo} material={mat} position={[d.x, yy, d.z]} scale={[width * (1 + freeze * 0.8), L, width * (1 + freeze * 0.8)]} />;
      })}
    </group>
  );
};

/* ---------------- جزيء الجيوسمين (C12H22O) ---------------- */
/**
 * ديكالين (حلقتين سداسيتين ملتحمتين) + ميثيل على C1 وعلى C10 + OH على C9 (trans).
 * إحداثيات تقريبية (كرسي) — للعرض، مش بلورة دقيقة.
 */
const GEOSMIN = (() => {
  const a = 1.0; // طول الرابطة (وحدة رسم)
  const hx = a * Math.cos(Math.PI / 6);
  // حلقتين مسطحتين تقريباً بزيغ صعود/نزول (كرسي)
  const ring = (cx: number) => [0, 1, 2, 3, 4, 5].map((k) => {
    const ang = Math.PI / 6 + k * (Math.PI / 3);
    return new THREE.Vector3(cx + Math.cos(ang) * a, Math.sin(ang) * a, (k % 2 ? 0.28 : -0.28));
  });
  const L = ring(-hx), R = ring(hx);
  // الذرتين المشتركتين (C9, C10): L[0]≈R[2] و L[5]≈R[3]
  const C9 = L[0].clone().add(R[2]).multiplyScalar(0.5), C10 = L[5].clone().add(R[3]).multiplyScalar(0.5);
  const C: THREE.Vector3[] = [C9, C10, L[1], L[2], L[3], L[4], R[0], R[1], R[4], R[5]];
  const bonds: [number, number][] = [[0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [5, 1], [0, 7], [7, 6], [6, 9], [9, 8], [8, 1]];
  // C1 = L[1]؟ منحط الميثيل على L[2] (جنب C9) والميثيل التاني على C10، والـOH على C9
  const out = (i: number, dir: THREE.Vector3, len = a) => C[i].clone().add(dir.clone().normalize().multiplyScalar(len));
  const Me1 = out(2, new THREE.Vector3(-0.4, 0.9, 0.6));
  const Me2 = out(1, new THREE.Vector3(0, -0.3, -1));
  const O = out(0, new THREE.Vector3(0, 0.3, 1), a * 0.95);
  const atoms: {p: THREE.Vector3; e: 'C' | 'O' | 'H'}[] = [...C.map((p) => ({p, e: 'C' as const})), {p: Me1, e: 'C'}, {p: Me2, e: 'C'}, {p: O, e: 'O'}];
  bonds.push([2, 10], [1, 11], [0, 12]);
  // هيدروجينات: على كل كربون لحد ما يصير عنده 4 روابط
  const deg = atoms.map(() => 0);
  bonds.forEach(([i, j]) => { deg[i]++; deg[j]++; });
  const center = C.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / C.length);
  const r = rng(12);
  const nAtoms = atoms.length;
  for (let i = 0; i < nAtoms; i++) {
    const want = atoms[i].e === 'C' ? 4 : 2;
    const nb = bonds.filter(([x, y]) => x === i || y === i).map(([x, y]) => atoms[x === i ? y : x].p.clone().sub(atoms[i].p).normalize());
    for (let k = deg[i]; k < want; k++) {
      // اتجاه بعيد عن الجيران + عن المركز
      const away = atoms[i].p.clone().sub(center).normalize().multiplyScalar(0.8);
      nb.forEach((n) => away.sub(n));
      away.add(new THREE.Vector3(r() - 0.5, r() - 0.5, (k % 2 ? 1 : -1) * 0.9)).normalize();
      atoms.push({p: atoms[i].p.clone().add(away.multiplyScalar(0.72)), e: 'H'});
      bonds.push([i, atoms.length - 1]);
      nb.push(away.clone().normalize());
    }
  }
  const mid = atoms.reduce((s, x) => s.add(x.p), new THREE.Vector3()).multiplyScalar(1 / atoms.length);
  atoms.forEach((x) => x.p.sub(mid));
  return {atoms, bonds};
})();

export const Geosmin: React.FC<{op?: number; glowK?: number}> = ({op = 1, glowK = 0}) => {
  const mats = useMemo(() => ({
    C: new THREE.MeshPhysicalMaterial({color: '#3b3f48', roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2, envMapIntensity: 1.6}),
    O: new THREE.MeshPhysicalMaterial({color: '#ff4d5e', roughness: 0.25, clearcoat: 0.8, envMapIntensity: 1.5, emissive: '#ff4d5e', emissiveIntensity: 0.25}),
    H: new THREE.MeshPhysicalMaterial({color: '#f4f6fa', roughness: 0.3, clearcoat: 0.6, envMapIntensity: 1.4}),
    B: new THREE.MeshPhysicalMaterial({color: '#c9d2df', roughness: 0.35, metalness: 0.1, envMapIntensity: 1.2}),
  }), []);
  Object.values(mats).forEach((m) => { m.transparent = op < 1; m.opacity = op; m.depthWrite = op >= 1; });
  const bondGeo = useMemo(() => new THREE.CylinderGeometry(0.09, 0.09, 1, 14), []);
  const sph = useMemo(() => new THREE.SphereGeometry(1, 32, 22), []);
  const up = new THREE.Vector3(0, 1, 0);
  return (
    <group>
      {GEOSMIN.bonds.map(([i, j], k) => {
        const a = GEOSMIN.atoms[i].p, b = GEOSMIN.atoms[j].p;
        const mid = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a);
        const q = new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize());
        return <mesh key={'b' + k} geometry={bondGeo} material={mats.B} position={mid} quaternion={q} scale={[1, d.length(), 1]} />;
      })}
      {GEOSMIN.atoms.map((x, k) => (
        <mesh key={'a' + k} geometry={sph} material={mats[x.e]} position={x.p} scale={x.e === 'H' ? 0.2 : x.e === 'O' ? 0.36 : 0.32} castShadow />
      ))}
      {glowK > 0.01 && (
        <sprite scale={[9, 9, 1]} renderOrder={-1}>
          <spriteMaterial map={scentTex()} color="#ff9a52" transparent opacity={0.35 * glowK * op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      )}
    </group>
  );
};

/* ---------------- تحت التراب: حبات متراصة ---------------- */
export type Grain = {p: THREE.Vector3; s: THREE.Vector3; rot: THREE.Euler; c: THREE.Color; g: number; R: number};

/** حبات تراب بمكعب، مع "نفق" فاضي على طول المسار عشان الكاميرا تمر */
export const makeGrains = (n: number, box: [number, number, number], center: [number, number, number], seed: number, tunnel?: (p: THREE.Vector3) => number, rScale = 1) => {
  const r = rng(seed);
  const out: Grain[] = [];
  let tries = 0;
  while (out.length < n && tries < n * 30) {
    tries++;
    const p = new THREE.Vector3(center[0] + (r() - 0.5) * box[0], center[1] + (r() - 0.5) * box[1], center[2] + (r() - 0.5) * box[2]);
    const R = (0.35 + Math.pow(r(), 2.2) * 1.5) * rScale;
    if (tunnel && tunnel(p) < R + 0.15) continue;
    if (out.some((g) => g.p.distanceTo(p) < (g.R + R) * 0.82)) continue;
    const c = new THREE.Color().setHSL(0.068 + r() * 0.012, 0.28 + r() * 0.08, 0.3 + r() * 0.1);
    if (r() < 0.05) c.setHSL(0.09, 0.1, 0.55 + r() * 0.08); // حبة كوارتز فاتحة
    out.push({p, R, s: new THREE.Vector3(R * (0.85 + r() * 0.35), R * (0.7 + r() * 0.35), R * (0.85 + r() * 0.35)), rot: new THREE.Euler(r() * 6, r() * 6, r() * 6), c, g: Math.floor(r() * 4)});
  }
  return out;
};

export const Grains: React.FC<{grains: Grain[]; wet?: number}> = ({grains, wet = 0}) => {
  const geos = useMemo(() => [rockGeo(11, 4, 0.22), rockGeo(12, 4, 0.18), rockGeo(13, 4, 0.24), rockGeo(14, 4, 0.2)], []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({roughness: 0.92, metalness: 0}), []);
  mat.roughness = lerp(0.92, 0.45, wet);
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  const groups = useMemo(() => [0, 1, 2, 3].map((g) => grains.filter((x) => x.g === g)), [grains]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    refs.forEach((ref, gi) => {
      const im = ref.current; if (!im) return;
      groups[gi].forEach((x, i) => {
        o.position.copy(x.p); o.rotation.copy(x.rot); o.scale.copy(x.s); o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        im.setColorAt(i, x.c);
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    });
  }, [groups]);
  return <>{geos.map((g, i) => groups[i].length > 0 && <instancedMesh key={i} ref={refs[i]} args={[g, mat, groups[i].length]} castShadow receiveShadow />)}</>;
};

/** نقط ريحة صغيرة لازقة على سطوح الحبات (الجيوسمين المحبوس) */
export const makeTrapped = (grains: Grain[], n: number, seed: number, near?: THREE.Vector3, radius = 1e9) => {
  const r = rng(seed);
  const pool = near ? grains.filter((g) => g.p.distanceTo(near) < radius) : grains;
  return Array.from({length: n}, () => {
    const g = pool[Math.floor(r() * pool.length)];
    const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    return {p: g.p.clone().add(d.multiplyScalar(g.R * 0.95)), ph: r() * 6.28, s: 0.18 + r() * 0.22};
  });
};

/* ---------------- بكتيريا الستربتومايسس: خيوط بيضا متفرعة ---------------- */
export type Fil = {curve: THREE.CatmullRomCurve3; r: number; t0: number; tip: THREE.Vector3; dir: THREE.Vector3; depth: number};

/** مستعمرة: خيوط بتطلع من نقطة على سطح حبة وبتتفرع (حتمي) */
export const makeColony = (origin: THREE.Vector3, normal: THREE.Vector3, seed: number, n = 9, len = 2.4) => {
  const r = rng(seed);
  const fils: Fil[] = [];
  const grow = (start: THREE.Vector3, dir: THREE.Vector3, L: number, depth: number, t0: number) => {
    const pts = [start.clone()];
    const d = dir.clone().normalize();
    const p = start.clone();
    const steps = 7;
    for (let k = 0; k < steps; k++) {
      d.add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.55)).normalize();
      p.add(d.clone().multiplyScalar(L / steps));
      pts.push(p.clone());
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    fils.push({curve, r: 0.013 - depth * 0.003, t0, tip: p.clone(), dir: d.clone(), depth});
    if (depth < 2) {
      const nb = depth === 0 ? 3 : 2;
      for (let b = 0; b < nb; b++) {
        const u = 0.3 + r() * 0.6;
        const s = curve.getPointAt(u);
        const nd = curve.getTangentAt(u).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.6)).normalize();
        grow(s, nd, L * (0.5 + r() * 0.25), depth + 1, t0 + u * 0.5 + 0.15);
      }
    }
  };
  for (let i = 0; i < n; i++) {
    const d = normal.clone().normalize().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.4)).normalize();
    grow(origin.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.3)), d, len * (0.7 + r() * 0.5), 0, r() * 0.3);
  }
  return fils;
};

/**
 * المستعمرة: grow 0→1 بيكبّر الخيوط من أصلها، eaten بيقصّها.
 * spores = سلاسل حبات بأطراف الخيوط (الخلايا "مثل البذور")، hi = تمييز سماوي
 */
export const Colony: React.FC<{fils: Fil[]; grow: number; eaten?: number; spores?: number; hi?: number; glowK?: number}> = ({fils, grow, eaten = 0, spores = 1, hi = 0, glowK = 0}) => {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#f3eee4', roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.4, emissive: '#fff4e2', emissiveIntensity: 0.12}), []);
  mat.emissiveIntensity = 0.12 + glowK * 0.5;
  const spm = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#efe6d4', roughness: 0.4, clearcoat: 0.6, emissive: BRAND.cyan, emissiveIntensity: 0}), []);
  spm.emissiveIntensity = hi * 1.4;
  spm.color.set(hi > 0.05 ? '#dff6ff' : '#efe6d4');
  const geos = useMemo(() => fils.map((f) => new THREE.TubeGeometry(f.curve, 28, f.r, 6, false)), [fils]);
  const spGeo = useMemo(() => new THREE.SphereGeometry(1, 12, 8), []);
  return (
    <group>
      {fils.map((f, i) => {
        const g = clamp((grow - f.t0) / 0.6) * (1 - eaten);
        if (g <= 0.001) return null;
        const geo = geos[i];
        const full = geo.index ? geo.index.count : 0;
        geo.setDrawRange(0, Math.floor((full * g) / 6) * 6);
        return <mesh key={i} geometry={geo} material={mat} />;
      })}
      {spores > 0.01 && fils.filter((f) => f.depth === 2).map((f, i) => {
        const g = clamp((grow - f.t0 - 0.5) / 0.4) * (1 - eaten) * spores;
        if (g <= 0.01) return null;
        return (
          <group key={'s' + i}>
            {[0, 1, 2, 3, 4, 5].map((k) => {
              // سلسلة ملفوفة شوي بآخر الخيط
              const u = 1 - k * 0.035;
              const p = f.curve.getPointAt(clamp(u)).add(new THREE.Vector3(Math.sin(k * 1.9) * 0.03, Math.cos(k * 1.9) * 0.03, 0));
              return <mesh key={k} geometry={spGeo} material={spm} position={p} scale={0.042 * g} />;
            })}
          </group>
        );
      })}
    </group>
  );
};

/** أماكن الحبات ("الخلايا مثل البذور") بأطراف الخيوط — لنلزقها بقافز الذيل */
export const sporePoints = (fils: Fil[]) => fils.filter((f) => f.depth === 2).flatMap((f) => [0, 1, 2, 3, 4, 5].map((k) => f.curve.getPointAt(clamp(1 - k * 0.035)).add(new THREE.Vector3(Math.sin(k * 1.9) * 0.03, Math.cos(k * 1.9) * 0.03, 0))));

/* ---------------- قافز الذيل (Collembola) ---------------- */
/**
 * قافز الذيل (Folsomia candida): طوله ~2 ملم (محوره X، الراس لـ+X)، أبيض ولامع، بدون عيون.
 * جسم أملس مستطيل (lathe) بحلقات خفيفة، قرون استشعار طويلة، 6 أرجل قصيرة، والشوكة (furcula) مطوية تحت البطن.
 * walk = طور المشي، ant = حركة قرون الاستشعار، furca = 0 مطوية / 1 منطلقة (القفزة)
 */
export const Springtail: React.FC<{walk?: number; ant?: number; furca?: number; op?: number; bob?: number}> = ({walk = 0, ant = 0, furca = 0, op = 1, bob = 0}) => {
  const body = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#eef1f6', roughness: 0.36, sheen: 1, sheenColor: new THREE.Color('#bfe3ff'), sheenRoughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25, iridescence: 0.35, iridescenceIOR: 1.4, envMapIntensity: 1.3}), []);
  const leg = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#e3e9f2', roughness: 0.45, sheen: 0.8, sheenColor: new THREE.Color('#d6ecff')}), []);
  [body, leg].forEach((m) => { m.transparent = op < 1; m.opacity = op; m.depthWrite = op >= 1; });
  // جسم: بروفايل نصف قطر على طول X، مع تضييق خفيف عند حدود الحلقات
  const bodyGeo = useMemo(() => {
    const prof: [number, number][] = [[-1.02, 0.0], [-0.98, 0.06], [-0.9, 0.11], [-0.75, 0.16], [-0.55, 0.195], [-0.3, 0.21], [-0.05, 0.21], [0.2, 0.2], [0.42, 0.18], [0.6, 0.16], [0.72, 0.14], [0.76, 0.0]];
    const xs = prof.map((p) => p[0]), rs = prof.map((p) => p[1]);
    const rAt = (x: number) => { let k = 0; while (k < xs.length - 2 && xs[k + 1] < x) k++; const u = (x - xs[k]) / (xs[k + 1] - xs[k]); return lerp(rs[k], rs[k + 1], u * u * (3 - 2 * u)); };
    const ring = [-0.86, -0.7, -0.52, -0.32, -0.1, 0.12, 0.34, 0.55];
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 120; i++) {
      const x = lerp(-1.02, 0.76, i / 120);
      let r = rAt(x);
      ring.forEach((g) => { r *= 1 - 0.025 * Math.exp(-(((x - g) / 0.02) ** 2)); });
      pts.push(new THREE.Vector2(Math.max(0.0005, r), x));
    }
    const g = new THREE.LatheGeometry(pts, 48);
    g.rotateZ(-Math.PI / 2); // محور الدوران Y → X
    g.scale(1, 0.92, 1);
    return g;
  }, []);
  const sph = useMemo(() => new THREE.SphereGeometry(1, 40, 28), []);
  const cyl = useMemo(() => new THREE.CylinderGeometry(1, 0.85, 1, 10), []);
  const seg = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, key: string) => {
    const mid = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return <mesh key={key} geometry={cyl} material={m} position={mid} quaternion={q} scale={[r, d.length(), r]} castShadow />;
  };
  const legs = [0.55, 0.38, 0.2];
  // الشوكة: من تحت البطن (x≈-0.7) مطوية لقدام تحت الجسم، وبتنطلق لورا وتحت
  const ang = lerp(0.12, -2.2, furca); // زاوية عن اتجاه +X
  const fBase = new THREE.Vector3(-0.72, -0.17, 0);
  const fDir = new THREE.Vector3(Math.cos(ang), Math.sin(ang) * 0.5 - 0.15, 0).normalize();
  return (
    <group position={[0, 0.27 + bob, 0]}>
      <mesh geometry={bodyGeo} material={body} castShadow receiveShadow />
      {/* راس منحني لتحت شوي */}
      <mesh geometry={sph} material={body} position={[0.84, -0.04, 0]} rotation={[0, 0, -0.45]} scale={[0.17, 0.12, 0.15]} castShadow />
      {/* قرون استشعار: 4 قطع لكل وحدة (طويلة ~ نص الجسم) */}
      {[-1, 1].map((sd) => {
        const pts = [new THREE.Vector3(1.0, 0.04, 0.07 * sd)];
        let a = 0.42 + 0.1 * Math.sin(ant * 5 + sd), b = 0.35 * sd;
        for (let k = 0; k < 4; k++) {
          a -= 0.1 + 0.05 * Math.sin(ant * 7.3 + k * 1.3 + sd);
          b += 0.07 * sd + 0.04 * Math.sin(ant * 4 + k) * sd;
          const L = 0.26 - k * 0.015;
          pts.push(pts[k].clone().add(new THREE.Vector3(Math.cos(a) * Math.cos(b) * L, Math.sin(a) * L, Math.sin(b) * L)));
        }
        return <group key={'a' + sd}>{pts.slice(1).map((p, k) => seg(pts[k], p, 0.017 - k * 0.002, leg, `a${sd}${k}`))}</group>;
      })}
      {/* 6 أرجل قصيرة */}
      {legs.map((lx, li) => [-1, 1].map((sd) => {
        const ph = walk * Math.PI * 2 + li * 2.1 + (sd > 0 ? Math.PI : 0);
        const sw = Math.sin(ph) * 0.08, lift = Math.max(0, Math.cos(ph)) * 0.05;
        const a = new THREE.Vector3(lx, -0.14, 0.13 * sd);
        const kn = new THREE.Vector3(lx + sw * 0.5 + 0.02, -0.1 + lift, 0.3 * sd);
        const ft = new THREE.Vector3(lx + sw + (li - 1) * 0.06, -0.27 + lift, 0.36 * sd);
        return <group key={`l${li}${sd}`}>{seg(a, kn, 0.022, leg, 'u')}{seg(kn, ft, 0.016, leg, 'd')}</group>;
      }))}
      {/* أنبوب البطن (collophore) */}
      <mesh geometry={sph} material={leg} position={[0.0, -0.24, 0]} scale={[0.045, 0.05, 0.045]} />
      {/* الشوكة: ساق + شعبتين */}
      {seg(fBase, fBase.clone().add(fDir.clone().multiplyScalar(0.26)), 0.03, leg, 'f1')}
      {[-1, 1].map((sd) => {
        const m = fBase.clone().add(fDir.clone().multiplyScalar(0.26));
        const e = m.clone().add(fDir.clone().multiplyScalar(0.34)).add(new THREE.Vector3(0, 0, 0.035 * sd));
        return <group key={'ft' + sd}>{seg(m, e, 0.014, leg, 'f2' + sd)}</group>;
      })}
      {/* شعيرات ناعمة (setae) على الضهر */}
      {Array.from({length: 26}, (_, i) => {
        const x = lerp(-0.9, 0.62, i / 25);
        const a = ((i * 2.399) % (Math.PI * 1.1)) - 0.55;
        const r = 0.24 - Math.abs(x + 0.1) * 0.12;
        const b0 = new THREE.Vector3(x, Math.cos(a) * r * 0.92, Math.sin(a) * r);
        const b1 = b0.clone().add(new THREE.Vector3(-0.08, 0.07 * Math.cos(a), 0.07 * Math.sin(a)));
        return seg(b0, b1, 0.004, leg, `h${i}`);
      })}
    </group>
  );
};

/** حبة رز (للمقارنة): ~6 ملم، بيضا نص شفافة */
export const RiceGrain: React.FC<{op?: number}> = ({op = 1}) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 64, 40);
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // طرف مدبب شوي ورأس فيه تجويف الجنين
      const tip = v.x > 0 ? 1 - 0.18 * Math.pow(v.x, 4) : 1;
      p.setXYZ(i, v.x * 3.0, v.y * 1.05 * tip, v.z * 0.82 * tip);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshPhysicalMaterial color="#f4efe4" roughness={0.38} clearcoat={0.5} sheen={0.6} sheenColor="#ffffff" emissive="#3a3226" emissiveIntensity={0.25} transparent={op < 1} opacity={op} />
    </mesh>
  );
};

/* ---------------- المسبح الأولمبي (متر) ---------------- */
export const PoolTiles = () => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = '#5fb7e6'; g.fillRect(0, 0, 1024, 512);
    // بلاط صغير
    g.strokeStyle = '#7fcbf0'; g.lineWidth = 1;
    for (let x = 0; x < 1024; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    for (let y = 0; y < 512; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
    // خطوط الحارات الغامقة (8 حارات بالعرض 25 م)
    g.fillStyle = '#1d4f86';
    for (let k = 0; k < 8; k++) {
      const y = ((k + 0.5) / 8) * 512;
      g.fillRect(40, y - 5, 944, 10);
      g.fillRect(24, y - 18, 10, 36); g.fillRect(990, y - 18, 10, 36);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]} receiveShadow>
      <planeGeometry args={[50, 25]} />
      <meshStandardMaterial map={tex} roughness={0.6} />
    </mesh>
  );
};

/** حبال الحارات: عوامات ملونة */
export const LaneRopes: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = 9 * 70;
  useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const o = new THREE.Object3D(), c = new THREE.Color();
    let i = 0;
    for (let k = 0; k < 9; k++) {
      const z = -12.5 + (k * 25) / 8;
      for (let j = 0; j < 70; j++) {
        const x = -25 + (j + 0.5) * (50 / 70);
        o.position.set(x, 0.02, z); o.rotation.set(0, 0, Math.PI / 2); o.scale.set(0.1, 0.32, 0.1); o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        const edge = j < 7 || j > 62;
        c.set(k === 0 || k === 8 ? '#ffffff' : edge ? BRAND.red : j % 2 ? '#ffffff' : '#2b6fd6');
        im.setColorAt(i, c);
        i++;
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]}>
      <cylinderGeometry args={[1, 1, 1, 12]} />
      <meshStandardMaterial roughness={0.4} />
    </instancedMesh>
  );
};

/** حافة المسبح (بلاط أبيض) والأرض حوله */
export const PoolDeck: React.FC = () => (
  <group>
    {[[0, 13.6, 52.4, 2.2], [0, -13.6, 52.4, 2.2], [26.1, 0, 2.2, 25], [-26.1, 0, 2.2, 25]].map(([x, z, w, d], i) => (
      <mesh key={i} position={[x, 0.15, z]} receiveShadow castShadow>
        <boxGeometry args={[w, 0.3, d]} />
        <meshStandardMaterial color="#e9edf2" roughness={0.55} />
      </mesh>
    ))}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[140, 110]} />
      <meshStandardMaterial color="#b9c2cc" roughness={0.85} />
    </mesh>
    {/* جوانب المسبح من جوا */}
    {[[0, -1, 12.5, 50, 0], [0, -1, -12.5, 50, Math.PI], [25, -1, 0, 25, -Math.PI / 2], [-25, -1, 0, 25, Math.PI / 2]].map(([x, y, z, w, ry], i) => (
      <mesh key={'w' + i} position={[x, y, z]} rotation={[0, ry, 0]}>
        <planeGeometry args={[w, 2]} />
        <meshStandardMaterial color="#4aa6d8" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

/** موجة دائرية على سطح المي (حلقات بيضا خفيفة بتكبر) */
export const Ripples: React.FC<{age: number; at?: [number, number, number]; n?: number; speed?: number; op?: number}> = ({age, at = [0, 0.03, 0], n = 4, speed = 2.2, op = 1}) => {
  if (age <= 0) return null;
  return (
    <group position={at} rotation={[-Math.PI / 2, 0, 0]}>
      {Array.from({length: n}, (_, k) => {
        const a = age - k * 0.28;
        if (a <= 0) return null;
        const R = 0.1 + a * speed;
        const o = op * Math.exp(-a * 0.9) * (1 - k / (n + 1));
        return (
          <mesh key={k}>
            <ringGeometry args={[R, R + 0.05 + a * 0.04, 96]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={o} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

export {smooth};
