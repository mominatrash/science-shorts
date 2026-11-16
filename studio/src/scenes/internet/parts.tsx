import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {cloudPuff, glow} from '../../three/textures';
import {clamp, lerp, rng} from '../../lib/anim';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const sstep = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

const cv = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
};
const toTex = (c: HTMLCanvasElement, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};
const once = <T,>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };

// =====================================================================
// خلفية تحت المي: نفس ألوان الهوية بس مايلة للأزرق المخضر فوق
// =====================================================================
const seaBgTex = once(() => {
  const [c, g] = cv(64, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#2a5670');
  gr.addColorStop(0.35, '#163049');
  gr.addColorStop(0.7, '#0e1b2c');
  gr.addColorStop(1, '#0a0f18');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  return toTex(c);
});
export const SeaBackground: React.FC<{fog?: [number, number]; color?: string}> = ({fog = [4, 28], color = '#10263a'}) => {
  const {scene} = useThree();
  useLayoutEffect(() => {
    scene.background = seaBgTex();
    scene.fog = new THREE.Fog(color, fog[0], fog[1]);
  }, [scene, fog, color]);
  return null;
};

/** أشعة ضو نازلة من السطح (sprites طويلة، بتتمايل بهدوء — بدون وميض) */
const shaftTex = once(() => {
  const [c, g] = cv(64, 512);
  const gx = g.createLinearGradient(0, 0, 64, 0);
  gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gx; g.fillRect(0, 0, 64, 512);
  g.globalCompositeOperation = 'destination-in';
  const gy = g.createLinearGradient(0, 0, 0, 512);
  gy.addColorStop(0, 'rgba(0,0,0,0.9)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gy; g.fillRect(0, 0, 64, 512);
  return toTex(c);
});
export const LightShafts: React.FC<{t: number; n?: number; seed?: number; area?: [number, number]; top?: number; len?: number; op?: number; center?: [number, number]}> = ({t, n = 9, seed = 4, area = [16, 10], top = 8, len = 14, op = 0.16, center = [0, 0]}) => {
  const ds = useMemo(() => { const r = rng(seed); return Array.from({length: n}, () => ({x: (r() - 0.5) * area[0], z: (r() - 0.5) * area[1], w: 0.6 + r() * 1.6, ph: r() * 6, k: 0.6 + r() * 0.6})); }, [n, seed, area]);
  return (
    <>
      {ds.map((d, i) => (
        <sprite key={i} position={[center[0] + d.x + 0.3 * Math.sin(t * 0.3 + d.ph), top - len / 2, center[1] + d.z]} scale={[d.w, len, 1]}>
          <spriteMaterial map={shaftTex()} color="#bfe6ff" transparent opacity={op * (0.7 + 0.3 * Math.sin(t * 0.4 * d.k + d.ph))} depthWrite={false} blending={THREE.AdditiveBlending} rotation={0.12 * Math.sin(d.ph)} fog={false} />
        </sprite>
      ))}
    </>
  );
};

/** ثلج بحري (ذرات صغيرة عالقة، بتنزل ببطء) — طبقة قريبة للعمق */
export const MarineSnow: React.FC<{t: number; n?: number; seed?: number; box?: [number, number, number]; center?: [number, number, number]; size?: number}> = ({t, n = 140, seed = 9, box = [10, 6, 10], center = [0, 2, 0], size = 1}) => {
  const ds = useMemo(() => { const r = rng(seed); return Array.from({length: n}, () => ({x: (r() - 0.5) * box[0], y: r() * box[1], z: (r() - 0.5) * box[2], s: (0.004 + r() * 0.012) * size, v: 0.02 + r() * 0.06, ph: r() * 6})); }, [n, seed, box, size]);
  return (
    <group position={[center[0], center[1] - box[1] / 2, center[2]]}>
      {ds.map((d, i) => (
        <mesh key={i} position={[d.x + 0.08 * Math.sin(t * 0.4 + d.ph), (((d.y - t * d.v) % box[1]) + box[1]) % box[1], d.z + 0.06 * Math.cos(t * 0.3 + d.ph)]}>
          <sphereGeometry args={[d.s, 8, 6]} />
          <meshBasicMaterial color="#d8ecff" transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
};

// =====================================================================
// قاع البحر: رمل بتموجات ونتوءات، وصخور
// =====================================================================
const seabedGeo = once(() => {
  const g = new THREE.PlaneGeometry(90, 90, 260, 260);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const r = rng(17);
  const bumps = Array.from({length: 26}, () => ({x: (r() - 0.5) * 70, z: (r() - 0.5) * 70, s: 2 + r() * 7, h: (r() - 0.4) * 0.9}));
  const a = new THREE.Color('#566a6c'), b = new THREE.Color('#34474f'), d = new THREE.Color('#6f7d74');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const y = seabedY(x, z);
    p.setY(i, y);
    const n = 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.43) * Math.cos(z * 0.31 - x * 0.2);
    c.copy(a).lerp(b, n * 0.7).lerp(d, clamp(y * 1.2 + 0.1) * 0.5);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
});
/** ارتفاع القاع. حوالين خط الكيبل (z≈0) القاع شبه مسطّح، عشان الكيبل (2 سم) يقعد عليه */
function seabedY(x: number, z: number) {
  const k = 0.03 + 0.97 * sstep(0.15, 1.8, Math.abs(z));
  let y = 0.035 * Math.sin(x * 2.1 + Math.sin(z * 0.6) * 1.6) + 0.02 * Math.sin(x * 4.7 + z * 1.3);
  SB_BUMPS.forEach((b) => { const q = ((x - b.x) ** 2 + (z - b.z) ** 2) / (b.s * b.s); y += b.h * Math.exp(-q); });
  return y * k;
}
const SB_BUMPS = (() => { const r = rng(17); return Array.from({length: 26}, () => ({x: (r() - 0.5) * 70, z: (r() - 0.5) * 70, s: 2 + r() * 7, h: (r() - 0.4) * 0.9})); })();
export {seabedY};
/** حبيبات رمل (للقطات القريبة) */
const sandTex = once(() => {
  const S = 512; const [c, g] = cv(S, S); const r = rng(23);
  g.fillStyle = '#c9c9c0'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const v = 150 + r() * 105; g.fillStyle = `rgba(${v},${v},${v - 10},${0.35 + r() * 0.4})`; g.beginPath(); g.arc(r() * S, r() * S, 0.6 + r() * 1.8, 0, 6.3); g.fill(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,95,85,${0.15 + r() * 0.2})`; g.beginPath(); g.arc(r() * S, r() * S, 2 + r() * 5, 0, 6.3); g.fill(); }
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(120, 120);
  return t;
});

/** خيوط ضو متموجة على القاع (caustics) — بتمشي بهدوء مع الوقت */
const causticTex = once(() => {
  const S = 256; const [c, g] = cv(S, S); const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = (x / S) * Math.PI * 2, Y = (y / S) * Math.PI * 2;
    const a = Math.sin(2 * X + 1.6 * Math.sin(3 * Y) + 0.7 * Math.sin(X + 2 * Y));
    const b = Math.sin(3 * Y + 1.4 * Math.sin(2 * X - Y) + 0.8 * Math.sin(4 * X));
    const v = Math.pow(clamp(1 - Math.abs(a + b) * 0.55), 5) + 0.5 * Math.pow(clamp(1 - Math.abs(a - b) * 0.7), 6);
    const k = clamp(v) * 255; const i = (y * S + x) * 4;
    img.data[i] = k; img.data[i + 1] = k; img.data[i + 2] = k; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(22, 22);
  return t;
});
export const Seabed: React.FC<{rocks?: number; seed?: number; t?: number; caustics?: number}> = ({rocks = 26, seed = 3, t = 0, caustics = 0.09}) => {
  const ct = causticTex();
  ct.offset.set(t * 0.012, t * 0.008);
  const rs = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: rocks}, () => {
      const x = (r() - 0.5) * 30, z = -2 - r() * 22 * (r() > 0.3 ? 1 : -0.2);
      return {x, z, s: 0.15 + r() ** 2 * 1.1, ry: r() * 6, sq: 0.45 + r() * 0.4, tone: r()};
    }).filter((k) => Math.abs(k.z) > 0.9);
  }, [rocks, seed]);
  const rockGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const p = g.attributes.position; const r = rng(5);
    for (let i = 0; i < p.count; i++) { const k = 0.8 + r() * 0.35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      <mesh geometry={seabedGeo()} receiveShadow>
        <meshStandardMaterial vertexColors map={sandTex()} roughness={1} metalness={0} emissiveMap={ct} emissive="#bfe8ff" emissiveIntensity={caustics} />
      </mesh>
      {rs.map((k, i) => (
        <mesh key={i} geometry={rockGeo} position={[k.x, seabedY(k.x, k.z) + k.s * k.sq * 0.35, k.z]} rotation={[0.2, k.ry, 0.1]} scale={[k.s, k.s * k.sq, k.s * 0.9]} castShadow receiveShadow>
          <meshStandardMaterial color={k.tone > 0.5 ? '#3a4547' : '#4b5450'} roughness={0.95} />
        </mesh>
      ))}
    </>
  );
};

/** سطح البحر من تحت (بيلمع) */
export const SurfaceFromBelow: React.FC<{t: number; y?: number; size?: number}> = ({t, y = 9, size = 120}) => {
  const tex = useMemo(() => {
    const [c, g] = cv(256, 256);
    const img = g.createImageData(256, 256); const r = rng(8);
    const ws = Array.from({length: 26}, () => ({kx: Math.round((r() - 0.5) * 18) || 1, ky: Math.round((r() - 0.5) * 18) || 1, ph: r() * 6.28}));
    for (let yy = 0; yy < 256; yy++) for (let xx = 0; xx < 256; xx++) {
      let v = 0; ws.forEach((w) => { v += Math.cos(((w.kx * xx + w.ky * yy) / 256) * 6.283 + w.ph); });
      const k = clamp(0.5 + v * 0.09); const i = (yy * 256 + xx) * 4;
      img.data[i] = 150 + 105 * k; img.data[i + 1] = 200 + 55 * k; img.data[i + 2] = 230 + 25 * k; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const tx = toTex(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(10, 10);
    return tx;
  }, []);
  tex.offset.set(t * 0.01, t * 0.006);
  return (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={tex} color="#7fb8d6" transparent opacity={0.55} side={THREE.DoubleSide} fog />
    </mesh>
  );
};

// =====================================================================
// الكيبل البحري (مستقيم على القاع، محوره X). r بالمتر: الحقيقي ~0.01
// =====================================================================
const pePlastic = once(() => new THREE.MeshPhysicalMaterial({color: '#15171b', roughness: 0.38, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.35}));
export const StraightCable: React.FC<{x0: number; x1: number; r: number; y?: number; z?: number; bend?: (x: number) => number}> = ({x0, x1, r, y = 0, z = 0, bend}) => {
  const geo = useMemo(() => {
    if (!bend) {
      const g = new THREE.CylinderGeometry(1, 1, 1, 48, 1, false);
      g.rotateZ(Math.PI / 2);
      return g;
    }
    const pts = Array.from({length: 120}, (_, i) => { const x = lerp(x0, x1, i / 119); return V(x, 0, bend(x)); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 360, 1, 24, false);
  }, [x0, x1, bend]);
  if (!bend) {
    return <mesh geometry={geo} material={pePlastic()} position={[(x0 + x1) / 2, y, z]} scale={[x1 - x0, r, r]} castShadow receiveShadow />;
  }
  return <mesh geometry={geo} material={pePlastic()} position={[0, y, z]} scale={[1, r, r]} castShadow receiveShadow />;
};

/** نبضات ضو ماشية جوا الكيبل (sprites فوق كل شي، additive) */
export const CablePulses: React.FC<{t: number; x0: number; x1: number; y: number; z?: number; n?: number; speed?: number; size?: number; op?: number; color?: string; bend?: (x: number) => number; through?: boolean}> = ({t, x0, x1, y, z = 0, n = 14, speed = 0.08, size = 0.05, op = 1, color = '#ff8a3d', bend, through = true}) => {
  const tex = useMemo(() => glow('#ffffff', color), [color]);
  return (
    <>
      {Array.from({length: n}, (_, i) => {
        const u = (((i / n + t * speed) % 1) + 1) % 1;
        const x = lerp(x0, x1, u);
        const fade = sstep(0, 0.08, u) * (1 - sstep(0.92, 1, u));
        return (
          <sprite key={i} position={[x, y, z + (bend ? bend(x) : 0)]} scale={[size * 3.2, size * 1.6, 1]} renderOrder={5}>
            <spriteMaterial map={tex} transparent opacity={0.9 * op * fade} depthWrite={false} depthTest={!through} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** خرطوم موية حديقة: أخضر، بحلقات خفيفة، ووصلة نحاس */
export const GardenHose: React.FC<{len?: number; r?: number}> = ({len = 1.2, r = 0.0095}) => {
  const tex = useMemo(() => {
    const [c, g] = cv(512, 64);
    g.fillStyle = '#2f8f47'; g.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 512; i += 8) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(i, 0, 2, 64); }
    g.fillStyle = '#e8d24a'; g.fillRect(0, 28, 512, 6);
    const tx = toTex(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(len * 12, 1);
    return tx;
  }, [len]);
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r, len, 40, 1]} />
        <meshPhysicalMaterial map={tex} roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.3} />
      </mesh>
      <mesh position={[len / 2 + r * 1.4, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[r * 1.25, r * 1.25, r * 2.8, 6]} />
        <meshStandardMaterial color="#c99a3a" metalness={1} roughness={0.28} />
      </mesh>
    </group>
  );
};

// =====================================================================
// مقطع الكيبل (cutaway): طبقات متدرجة على محور X. نص القطر الخارجي = 1
// =====================================================================
export const FIBER_COLORS = ['#3b7bff', '#ff8a3d', '#3ccf6e', '#a0522d', '#9aa4b1', '#ffffff', '#ff4d5e', '#222222', '#ffd23f', '#a259ff', '#ff6fb1', '#5ad1ff'];
export const fiberEnd = (i: number, L = 2.4) => {
  const a = (i / 12) * Math.PI * 2;
  const rr = i % 2 ? 0.1 : 0.16;
  return V(L, Math.sin(a) * rr * 1.3, Math.cos(a) * rr * 1.3);
};
export const CableSection: React.FC<{fiberGlow?: number; splay?: number; L?: number}> = ({fiberGlow = 0, splay = 1, L = 2.4}) => {
  const wires = useMemo(() => Array.from({length: 22}, (_, i) => (i / 22) * Math.PI * 2), []);
  const rod = (len: number, r: number, x0: number) => ({len, pos: [x0 + len / 2, 0, 0] as [number, number, number], r});
  const pe = rod(6, 1, -6);
  const cu = rod(0.55, 0.66, 0);
  const st = rod(1.05, 0.06, 0);
  const tube = rod(1.55, 0.3, 0);
  return (
    <group>
      {/* البولي إيثيلين (العازل الخارجي) */}
      <mesh position={pe.pos} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow><cylinderGeometry args={[pe.r, pe.r, pe.len, 64]} /><meshPhysicalMaterial color="#16181c" roughness={0.35} clearcoat={0.6} /></mesh>
      {/* أنبوب النحاس (بيوصّل كهربا للمكبّرات) */}
      <mesh position={cu.pos} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[cu.r, cu.r, cu.len, 64]} /><meshStandardMaterial color="#c8743c" metalness={1} roughness={0.25} /></mesh>
      {/* أسلاك الفولاذ */}
      {wires.map((a, i) => (
        <mesh key={i} position={[st.pos[0], Math.sin(a) * 0.53, Math.cos(a) * 0.53]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, st.len, 16]} /><meshStandardMaterial color="#aeb6c0" metalness={1} roughness={0.22} />
        </mesh>
      ))}
      {/* الأنبوب الفولاذي اللي جواته الشعيرات */}
      <mesh position={tube.pos} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[tube.r, tube.r, tube.len, 48, 1, true]} /><meshStandardMaterial color="#d4dae2" metalness={1} roughness={0.18} side={THREE.DoubleSide} /></mesh>
      {/* الشعيرات */}
      {Array.from({length: 12}, (_, i) => {
        const e = fiberEnd(i, L);
        const s = V(1.2, e.y * 0.55, e.z * 0.55);
        const end = V(L, lerp(s.y, e.y, splay), lerp(s.z, e.z, splay));
        const mid = s.clone().lerp(end, 0.5);
        const len = end.distanceTo(s) + 1.3;
        const dir = end.clone().sub(s).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
        return (
          <group key={i}>
            <mesh position={[mid.x - 0.65 * dir.x, mid.y - 0.65 * dir.y, mid.z - 0.65 * dir.z]} quaternion={q} castShadow>
              <cylinderGeometry args={[0.032, 0.032, len, 12]} />
              <meshPhysicalMaterial color={FIBER_COLORS[i]} roughness={0.3} clearcoat={0.8} emissive={FIBER_COLORS[i]} emissiveIntensity={0.05} />
            </mesh>
            {fiberGlow > 0 && <GlowDot p={end} s={0.12} color="#ff8a3d" op={fiberGlow * 0.8} />}
          </group>
        );
      })}
    </group>
  );
};

/** شعرة إنسان (مكبّرة): أسطوانة بنية بحراشف خفيفة */
export const Hair: React.FC<{len?: number; r?: number}> = ({len = 6, r = 0.4}) => {
  const tex = useMemo(() => {
    const [c, g] = cv(256, 512);
    g.fillStyle = '#3a2618'; g.fillRect(0, 0, 256, 512);
    const rr = rng(3);
    for (let y = 0; y < 512; y += 10) {
      g.strokeStyle = `rgba(255,220,180,${0.08 + rr() * 0.08})`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, y + rr() * 4);
      for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3 + rr() * 3);
      g.stroke();
    }
    const tx = toTex(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, len * 0.8);
    return tx;
  }, [len]);
  return (
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[r, r * 0.97, len, 48]} />
      <meshPhysicalMaterial map={tex} roughness={0.45} clearcoat={0.3} sheen={0.5} sheenColor="#a56a3c" />
    </mesh>
  );
};

/** شعيرة زجاج مكبّرة: قلب (core) وغلاف (cladding) شفاف */
export const GlassFiber: React.FC<{len?: number; r?: number}> = ({len = 8, r = 0.5}) => (
  <group rotation={[0, 0, Math.PI / 2]}>
    <mesh renderOrder={2}>
      <cylinderGeometry args={[r, r, len, 64, 1, true]} />
      <meshPhysicalMaterial color="#dff4ff" roughness={0.04} transmission={0.9} thickness={0.6} ior={1.47} transparent opacity={0.55} depthWrite={false} side={THREE.DoubleSide} envMapIntensity={2} />
    </mesh>
    <mesh renderOrder={1}>
      <cylinderGeometry args={[r * 0.22, r * 0.22, len, 32, 1, true]} />
      <meshBasicMaterial color="#9ad8ff" transparent opacity={0.18} depthWrite={false} />
    </mesh>
  </group>
);

/** نبضة ضو بتنعكس جوا الشعيرة (انعكاس كلي داخلي)، مع ذيل */
export const zigzag = (u: number, len: number, r: number, bounces = 7) => {
  const x = -len / 2 + u * len;
  const ph = u * bounces;
  const tri = 2 * Math.abs(ph - Math.floor(ph + 0.5));
  return V(x, (tri * 2 - 1) * r * 0.78, 0);
};
export const FiberPulse: React.FC<{u: number; len?: number; r?: number; op?: number; trail?: number; color?: string; bounces?: number; gap?: number}> = ({u, len = 8, r = 0.5, op = 1, trail = 18, color = '#ff8a3d', bounces = 7, gap = 0.006}) => {
  const tex = useMemo(() => glow('#ffffff', color), [color]);
  return (
    <>
      {Array.from({length: trail}, (_, i) => {
        const uu = u - i * gap;
        if (uu < 0 || uu > 1) return null;
        const p = zigzag(uu, len, r, bounces);
        const k = 1 - i / trail;
        return (
          <sprite key={i} position={p} scale={[r * 0.9 * (0.4 + 0.6 * k), r * 0.9 * (0.4 + 0.6 * k), 1]} renderOrder={6}>
            <spriteMaterial map={tex} transparent opacity={op * k * 0.9} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
    </>
  );
};

// =====================================================================
// الجوال
// =====================================================================
const drawScreen = (g: CanvasRenderingContext2D, mode: 'home' | 'video' | 'nonet', prog: number) => {
  const W = 360, H = 760;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1b2a44'); bg.addColorStop(1, '#0b111c');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // شريط الحالة
  g.fillStyle = '#ffffffcc'; g.font = '700 22px Cairo, sans-serif'; g.textAlign = 'left'; g.fillText('9:41', 28, 44);
  // أيقونة الشبكة (أعمدة)
  for (let i = 0; i < 4; i++) { g.fillStyle = mode === 'nonet' ? '#ffffff33' : '#ffffffcc'; g.fillRect(W - 100 + i * 9, 40 - i * 5, 6, 6 + i * 5); }
  g.fillStyle = '#ffffffcc'; g.fillRect(W - 50, 26, 30, 15);
  if (mode === 'nonet') { g.fillStyle = '#ff4d5e'; g.font = '900 24px sans-serif'; g.fillText('✕', W - 128, 46); }
  // الفيديو
  const vy = 200, vh = 360;
  const vg = g.createLinearGradient(0, vy, W, vy + vh);
  vg.addColorStop(0, '#2a5670'); vg.addColorStop(1, '#10233a');
  g.fillStyle = vg; g.fillRect(0, vy, W, vh);
  // "جبال" بالفيديو
  g.fillStyle = '#1a3a52';
  g.beginPath(); g.moveTo(0, vy + vh); g.lineTo(90, vy + 210); g.lineTo(170, vy + 270); g.lineTo(260, vy + 170); g.lineTo(W, vy + 260); g.lineTo(W, vy + vh); g.fill();
  g.fillStyle = '#ff8a3d'; g.beginPath(); g.arc(270, vy + 90, 34, 0, Math.PI * 2); g.fill();
  if (mode !== 'video' || prog <= 0) {
    g.fillStyle = '#0a0f1899'; g.beginPath(); g.arc(W / 2, vy + vh / 2, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(W / 2 - 14, vy + vh / 2 - 22); g.lineTo(W / 2 + 24, vy + vh / 2); g.lineTo(W / 2 - 14, vy + vh / 2 + 22); g.fill();
  }
  // شريط التقدم
  g.fillStyle = '#ffffff33'; g.fillRect(24, vy + vh + 26, W - 48, 6);
  g.fillStyle = '#ff8a3d'; g.fillRect(24, vy + vh + 26, (W - 48) * prog, 6);
  // سطور (عنوان)
  g.fillStyle = '#ffffffaa'; g.fillRect(24, vy + vh + 60, 230, 14); g.fillStyle = '#ffffff55'; g.fillRect(24, vy + vh + 88, 160, 12);
  for (let i = 0; i < 3; i++) { g.fillStyle = '#ffffff14'; g.fillRect(24, vy + vh + 130 + i * 52, W - 48, 38); }
};
export const Phone: React.FC<{mode?: 'home' | 'video' | 'nonet'; prog?: number; glowK?: number}> = ({mode = 'home', prog = 0, glowK = 1}) => {
  const key = Math.round(prog * 60);
  const tex = useMemo(() => {
    const [c, g] = cv(360, 760);
    drawScreen(g, mode, key / 60);
    return toTex(c);
  }, [mode, key]);
  return (
    <group>
      <RoundedBox args={[0.74, 1.54, 0.08]} radius={0.09} smoothness={6} castShadow>
        <meshStandardMaterial color="#2c3138" metalness={0.9} roughness={0.28} />
      </RoundedBox>
      <mesh position={[0, 0, 0.0405]}>
        <planeGeometry args={[0.68, 1.48]} />
        <meshPhysicalMaterial color="#05070a" roughness={0.06} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0, 0.042]}>
        <planeGeometry args={[0.66, 1.4]} />
        <meshBasicMaterial map={tex} toneMapped={false} color={new THREE.Color(glowK, glowK, glowK)} />
      </mesh>
      {/* الكاميرا الأمامية */}
      <mesh position={[0, 0.66, 0.043]}><circleGeometry args={[0.016, 16]} /><meshBasicMaterial color="#000" /></mesh>
    </group>
  );
};

// =====================================================================
// القمر الصناعي
// =====================================================================
const foilTex = once(() => {
  const [c, g] = cv(256, 256); const r = rng(11);
  g.fillStyle = '#e0ad4a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() > 0.4 ? '255,236,170' : '150,100,30'},${0.12 + r() * 0.2})`; g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 80, y + (r() - 0.5) * 80); g.lineTo(x + (r() - 0.5) * 80, y + (r() - 0.5) * 80); g.fill(); }
  return toTex(c);
});
const panelTex = once(() => {
  const [c, g] = cv(256, 512);
  g.fillStyle = '#0d1a35'; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 32) for (let x = 0; x < 256; x += 32) { g.fillStyle = '#1b3266'; g.fillRect(x + 2, y + 2, 28, 28); }
  g.strokeStyle = '#8fa6c8'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 510);
  return toTex(c);
});
export const Satellite: React.FC = () => (
  <group>
    <mesh castShadow><boxGeometry args={[1, 1.2, 1]} /><meshStandardMaterial map={foilTex()} metalness={0.75} roughness={0.3} envMapIntensity={2.2} emissive="#3a2508" emissiveIntensity={0.4} /></mesh>
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 2.1, 0, 0]}>
        <mesh rotation={[0, 0, 0]}><boxGeometry args={[3, 0.04, 1.1]} /><meshStandardMaterial map={panelTex()} metalness={0.5} roughness={0.2} envMapIntensity={2} emissive="#16306a" emissiveIntensity={0.35} /></mesh>
        <mesh position={[-s * 1.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 0.4, 8]} /><meshStandardMaterial color="#c9ced6" metalness={1} roughness={0.3} /></mesh>
      </group>
    ))}
    <group position={[0, -0.75, 0]} rotation={[Math.PI, 0, 0]}>
      <mesh position={[0, -0.25, 0]}><latheGeometry args={[Array.from({length: 12}, (_, i) => new THREE.Vector2((i / 11) * 0.55, ((i / 11) ** 2) * 0.22)), 40]} /><meshStandardMaterial color="#e6e9ee" metalness={0.3} roughness={0.4} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, -0.05, 0]}><cylinderGeometry args={[0.02, 0.02, 0.5, 8]} /><meshStandardMaterial color="#c9ced6" metalness={1} /></mesh>
    </group>
  </group>
);

/** شعاع (من الجوال للقمر): أسطوانة رفيعة مضيئة بين نقطتين */
export const Beam: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r?: number; color?: string; op?: number; len?: number}> = ({a, b, r = 0.02, color = '#5ad1ff', op = 1, len = 1}) => {
  const dir = b.clone().sub(a);
  const L = dir.length() * len;
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  const mid = a.clone().add(dir.clone().normalize().multiplyScalar(L / 2));
  return (
    <mesh position={mid} quaternion={q}>
      <cylinderGeometry args={[r, r, Math.max(L, 0.001), 12, 1, true]} />
      <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </mesh>
  );
};

/** نقطة مضيئة (sprite) */
export const GlowDot: React.FC<{p: THREE.Vector3 | [number, number, number]; s?: number; color?: string; op?: number; through?: boolean}> = ({p, s = 0.2, color = '#ff8a3d', op = 1, through = false}) => {
  const tex = useMemo(() => glow('#ffffff', color), [color]);
  return (
    <sprite position={p as never} scale={[s, s, 1]} renderOrder={7}>
      <spriteMaterial map={tex} transparent opacity={op} depthWrite={false} depthTest={!through} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
  );
};

// =====================================================================
// البحر من فوق (للمشهد الأول والجزيرة)
// =====================================================================
export const SeaTop: React.FC<{t: number; size?: number; color?: string}> = ({t, size = 300, color = '#0f2c45'}) => {
  const tex = useMemo(() => {
    const S = 256; const [c, g] = cv(S, S); const img = g.createImageData(S, S); const r = rng(42);
    const waves = Array.from({length: 40}, () => { const kx = Math.round((r() - 0.5) * 30) || 1, ky = Math.round((r() - 0.5) * 30) || 1; return {kx, ky, ph: r() * 6.28, a: (0.4 + r()) / Math.hypot(kx, ky)}; });
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let dx = 0, dy = 0;
      waves.forEach((wv) => { const d = Math.cos(((wv.kx * x + wv.ky * y) / S) * Math.PI * 2 + wv.ph) * wv.a; dx += d * wv.kx; dy += d * wv.ky; });
      const nx = dx * 0.35, ny = dy * 0.35, l = Math.hypot(nx, ny, 1), i = (y * S + x) * 4;
      img.data[i] = ((nx / l) * 0.5 + 0.5) * 255; img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255; img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(size / 6, size / 6);
    return tx;
  }, [size]);
  tex.offset.set(t * 0.015, t * 0.009);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshPhysicalMaterial color={color} roughness={0.14} metalness={0.1} normalMap={tex} normalScale={new THREE.Vector2(0.5, 0.5)} clearcoat={1} clearcoatRoughness={0.12} envMapIntensity={1.3} />
    </mesh>
  );
};

/** نجوم ثابتة (بدون وميض) */
export const Stars: React.FC<{n?: number; r?: number; seed?: number; op?: number}> = ({n = 500, r = 60, seed = 2, op = 0.8}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(); const rr = rng(seed); const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = rr() * 2 - 1, a = rr() * Math.PI * 2, s = Math.sqrt(1 - u * u); p[i * 3] = Math.cos(a) * s * r; p[i * 3 + 1] = u * r; p[i * 3 + 2] = Math.sin(a) * s * r; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, [n, r, seed]);
  return <points geometry={geo}><pointsMaterial size={0.09} color="#cfe3ff" transparent opacity={op} sizeAttenuation fog={false} /></points>;
};

// =====================================================================
// الكرة الأرضية: قارات تقريبية من إحداثيات حقيقية + خطوط الكيبلات
// =====================================================================
type LL = [number, number]; // [lon, lat]
const LAND: LL[][] = [
  // أمريكا الشمالية
  [[-165, 68], [-140, 70], [-120, 72], [-95, 72], [-82, 70], [-75, 64], [-62, 60], [-56, 52], [-66, 45], [-70, 42], [-76, 35], [-81, 31], [-80, 25], [-82, 27], [-85, 30], [-90, 29], [-97, 27], [-97, 22], [-92, 18], [-88, 21], [-87, 16], [-83, 10], [-79, 8], [-78, 9], [-83, 8], [-86, 12], [-92, 15], [-105, 20], [-110, 24], [-112, 31], [-114, 30], [-110, 23], [-115, 29], [-117, 32], [-122, 37], [-124, 42], [-124, 48], [-130, 55], [-140, 60], [-150, 60], [-158, 57], [-165, 60]],
  // غرينلاند
  [[-55, 60], [-44, 60], [-22, 70], [-18, 80], [-40, 83], [-62, 81], [-72, 77], [-55, 70]],
  // أمريكا الجنوبية
  [[-80, 8], [-75, 11], [-62, 10], [-52, 5], [-50, 0], [-35, -5], [-35, -10], [-40, -22], [-48, -28], [-58, -38], [-65, -42], [-68, -55], [-73, -50], [-74, -40], [-71, -30], [-71, -18], [-76, -14], [-81, -5], [-80, 0], [-78, 7]],
  // أوروبا
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [8, 57], [5, 61], [10, 64], [20, 70], [30, 71], [40, 68], [45, 68], [60, 70], [60, 55], [50, 47], [40, 45], [30, 45], [28, 41], [26, 40], [23, 37], [20, 40], [15, 38], [12, 44], [8, 44], [3, 42], [0, 38], [-5, 36]],
  // آسيا
  [[60, 70], [80, 73], [100, 78], [140, 73], [170, 70], [180, 66], [170, 60], [160, 58], [155, 50], [140, 45], [130, 42], [127, 35], [122, 30], [120, 22], [110, 20], [108, 12], [103, 10], [100, 13], [98, 8], [103, 1], [98, 4], [98, 16], [92, 22], [88, 22], [80, 15], [77, 8], [73, 17], [68, 24], [60, 25], [57, 25], [52, 28], [48, 30], [36, 35], [36, 41], [42, 41], [50, 47], [60, 55]],
  // شبه الجزيرة العربية
  [[34, 30], [36, 27], [39, 22], [43, 13], [45, 12], [52, 16], [55, 17], [59, 22], [56, 26], [52, 24], [51, 26], [48, 30], [36, 33]],
  // أفريقيا
  [[-17, 21], [-17, 14], [-12, 8], [-8, 5], [5, 6], [9, 4], [9, -2], [13, -12], [12, -18], [15, -27], [18, -34], [25, -34], [32, -28], [35, -23], [40, -15], [40, -5], [43, 0], [51, 11], [43, 12], [38, 18], [33, 28], [32, 31], [20, 32], [10, 37], [0, 36], [-6, 35], [-10, 30], [-13, 27]],
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
  // أستراليا ونيوزيلندا
  [[114, -22], [114, -34], [118, -35], [131, -31], [138, -35], [146, -39], [150, -37], [153, -28], [153, -25], [146, -19], [142, -11], [136, -12], [131, -11], [126, -14], [122, -18]],
  [[172, -35], [178, -38], [174, -41], [167, -46], [170, -44]],
  // إندونيسيا واليابان وبريطانيا
  [[95, 5], [106, -6], [102, -4], [98, 2]],
  [[109, 2], [117, 7], [119, 1], [116, -4], [110, -3]],
  [[105, -6], [114, -8], [106, -7.5]],
  [[131, -1], [141, -3], [150, -10], [141, -9], [137, -5]],
  [[130, 31], [135, 34], [140, 36], [142, 40], [141, 45], [140, 42], [136, 36], [131, 34]],
  [[-5, 50], [1, 51], [2, 53], [-2, 56], [-3, 58], [-6, 58], [-5, 54], [-3, 53], [-5, 52]],
];
const earthTex = once(() => {
  const W = 2048, H = 1024; const [c, g] = cv(W, H);
  const oc = g.createLinearGradient(0, 0, 0, H);
  oc.addColorStop(0, '#0d2036'); oc.addColorStop(0.5, '#123052'); oc.addColorStop(1, '#0d2036');
  g.fillStyle = oc; g.fillRect(0, 0, W, H);
  const P = ([lon, lat]: LL) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H] as const;
  const path = (poly: LL[]) => { g.beginPath(); poly.forEach((p, i) => { const [x, y] = P(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
  // توهج الشط
  g.save(); g.filter = 'blur(10px)'; g.fillStyle = '#2f6d8f'; LAND.forEach((p) => { path(p); g.fill(); }); g.restore();
  g.save(); g.filter = 'blur(1.5px)';
  LAND.forEach((p) => { path(p); const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, '#5b6f7c'); lg.addColorStop(0.5, '#4f6a5c'); lg.addColorStop(1, '#5b6f7c'); g.fillStyle = lg; g.fill(); });
  g.restore();
  // ملمس خفيف للأرض
  const r = rng(77);
  g.save(); LAND.forEach((p) => { path(p); g.save(); g.clip(); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '120,140,110' : '40,55,60'},0.12)`; g.beginPath(); g.arc(r() * W, r() * H, 6 + r() * 30, 0, 6.3); g.fill(); } g.restore(); }); g.restore();
  // القارة القطبية الجنوبية (حافة ناعمة)
  const ant = g.createLinearGradient(0, H * 0.88, 0, H);
  ant.addColorStop(0, 'rgba(110,130,150,0)'); ant.addColorStop(0.35, 'rgba(110,130,150,0.9)'); ant.addColorStop(1, 'rgba(120,140,160,1)');
  g.fillStyle = ant; g.fillRect(0, H * 0.88, W, H * 0.12);
  return toTex(c);
});
export const llv = (lat: number, lon: number, R = 1) => {
  const phi = ((lon + 180) / 360) * Math.PI * 2, la = (lat * Math.PI) / 180;
  return V(-Math.cos(phi) * Math.cos(la) * R, Math.sin(la) * R, Math.sin(phi) * Math.cos(la) * R);
};
export const camRotFor = (lat: number, lon: number) => ({ry: Math.PI / 2 - ((lon + 180) / 360) * Math.PI * 2, rx: (lat * Math.PI) / 180});
/** نقاط قوس دائرة عظمى بين نقطتين (فوق السطح بشوي) */
export const arcPts = (a: [number, number], b: [number, number], R = 1.006, n = 64, lift = 0.02) => {
  const A = llv(a[0], a[1]), B = llv(b[0], b[1]);
  const ang = A.angleTo(B);
  return Array.from({length: n}, (_, i) => {
    const u = i / (n - 1);
    const p = A.clone().multiplyScalar(Math.sin((1 - u) * ang)).add(B.clone().multiplyScalar(Math.sin(u * ang))).divideScalar(Math.sin(ang) || 1);
    return p.normalize().multiplyScalar(R + lift * Math.sin(Math.PI * u));
  });
};
// مدن ساحلية (lat, lon) — مسارات تقريبية للشبكة (رسم توضيحي، مش خريطة دقيقة)
export const HUB = {
  ny: [40.7, -74], uk: [50.8, -4.5], va: [36.8, -76], es: [43.3, -3], fl: [26, -80], br: [-3.7, -38.5], pt: [38, -8.9],
  mar: [43.3, 5.4], egy: [31.2, 29.9], suez: [29.5, 32.6], jed: [21.5, 39.2], dji: [11.6, 43.1], mum: [19, 72.8], sl: [6.9, 79.8],
  sg: [1.3, 103.8], hk: [22.3, 114.2], tk: [35, 139.8], or: [45, -124], ca: [34, -118.5], hi: [21.3, -157.8], syd: [-33.9, 151.2],
  akl: [-36.8, 174.7], mom: [-4, 39.7], cpt: [-33.9, 18.4], lag: [6.4, 3.4], per: [-31.9, 115.8], chl: [-33, -71.6], pan: [9, -79.5],
  fiji: [-18, 178], tonga: [-21.1, -175.2],
} as const satisfies Record<string, readonly [number, number]>;
type HubK = keyof typeof HUB;
export const ROUTES: [HubK, HubK][] = [
  ['ny', 'uk'], ['va', 'es'], ['fl', 'br'], ['br', 'pt'], ['mar', 'egy'], ['suez', 'jed'], ['jed', 'dji'], ['dji', 'mum'], ['dji', 'mom'], ['mom', 'cpt'],
  ['cpt', 'lag'], ['lag', 'pt'], ['mum', 'sl'], ['sl', 'sg'], ['sg', 'hk'], ['hk', 'tk'], ['tk', 'or'], ['tk', 'ca'], ['ca', 'hi'], ['hi', 'syd'],
  ['syd', 'akl'], ['sg', 'per'], ['chl', 'pan'], ['pan', 'fl'], ['fiji', 'tonga'], ['syd', 'fiji'], ['pt', 'mar'],
];
export const hub = (k: HubK) => HUB[k] as unknown as [number, number];

export const Earth: React.FC<{routes?: number; atm?: number}> = ({routes = 0, atm = 1}) => {
  const glowT = useMemo(() => glow('#9fe0ff', '#2a7fb8'), []);
  const tubes = useMemo(() => ROUTES.map(([a, b]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts(hub(a), hub(b), 1.004, 48, 0.012)), 64, 0.0028, 6, false)), []);
  return (
    <group>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[1, 128, 96]} />
        <meshStandardMaterial map={earthTex()} roughness={0.75} metalness={0.05} />
      </mesh>
      <sprite scale={[2.9 * atm, 2.9 * atm, 1]} renderOrder={-1}>
        <spriteMaterial map={glowT} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </sprite>
      {routes > 0 && tubes.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial color="#5ad1ff" transparent opacity={routes * 0.75} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

// =====================================================================
// القرش (هندسة إجرائية بتنثني وهو يسبح)
// =====================================================================
const SHARK_L = 3;
const sharkBase = once(() => {
  const nu = 70, nv = 36;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const grey = new THREE.Color('#5c6b78'), white = new THREE.Color('#dde2e6'), dark = new THREE.Color('#2a323a');
  const prof = (u: number) => (u < 0.32 ? Math.pow(Math.sin((u / 0.32) * Math.PI / 2), 0.75) : 1 - 0.9 * Math.pow((u - 0.32) / 0.68, 1.5)) * 0.36;
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, x = 1.5 - u * 2.62, r = prof(u) + 0.004;
    for (let j = 0; j <= nv; j++) {
      const a = (j / nv) * Math.PI * 2;
      const ny = Math.sin(a), nz = Math.cos(a);
      let y = ny * r * 0.86; const z = nz * r;
      if (y < 0) y *= 0.8;
      y += -0.04 * Math.pow(1 - u, 3); // البوز لتحت شوي
      pos.push(x, y, z);
      const c = white.clone().lerp(grey, sstep(-0.3, 0.2, ny));
      // خياشيم
      [0.2, 0.225, 0.25, 0.275, 0.3].forEach((g) => { if (Math.abs(u - g) < 0.0045 && Math.abs(nz) > 0.55 && ny > -0.45 && ny < 0.35) c.lerp(dark, 0.85); });
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  let body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  body.setIndex(idx);
  body.computeVertexNormals();
  body = body.toNonIndexed();
  /**
   * زعنفة: شكل مسطح بسماكة بتخفّ للأطراف (عدسة)، مش لوح. البنية: سطحين (فوق/تحت) من
   * تقسيم الشكل لمثلثات، وكل نقطة بتنزاح بالسماكة حسب بعدها عن الحافة.
   */
  const fin = (pts: [number, number][], thick: number, m: THREE.Matrix4, color = grey, c0?: [number, number]) => {
    // حلقات من نقطة الجذر للحافة: السماكة كاملة بالنص وصفر عالحافة
    const curve = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)).concat([new THREE.Vector2(pts[0][0], pts[0][1])]));
    const N = 72, R = 8;
    const edge = curve.getSpacedPoints(N);
    const c = c0 ? new THREE.Vector2(...c0) : edge.reduce((a, e) => a.add(e), new THREE.Vector2()).divideScalar(edge.length);
    const pos: number[] = [];
    const at = (k: number, i: number, side: number) => {
      const u = k / R; const e = edge[i % N];
      const x = c.x + (e.x - c.x) * u, y = c.y + (e.y - c.y) * u;
      return [x, y, side * thick * Math.sqrt(Math.max(0, 1 - u * u))];
    };
    for (const side of [1, -1]) {
      for (let k = 0; k < R; k++) for (let i = 0; i < N; i++) {
        const a = at(k, i, side), b = at(k + 1, i, side), cc = at(k + 1, i + 1, side), d = at(k, i + 1, side);
        const quad = side > 0 ? [a, b, cc, a, cc, d] : [a, cc, b, a, d, cc];
        quad.forEach((q) => pos.push(...q));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.applyMatrix4(m);
    g.computeVertexNormals();
    const n = g.attributes.position.count; const cc = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { cc[i * 3] = color.r; cc[i * 3 + 1] = color.g; cc[i * 3 + 2] = color.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    return g;
  };
  const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));
  const finGrey = grey.clone().multiplyScalar(0.92);
  // زعنفة الضهر: حافة أمامية مقوّسة لورا، وخلفية مقعّرة
  const dorsal = fin([[0.3, -0.06], [0.16, 0.14], [-0.06, 0.34], [-0.16, 0.4], [-0.17, 0.33], [-0.14, 0.18], [-0.26, -0.04]], 0.03, M(0.28, 0.24, 0), finGrey, [0.0, 0.02]);
  const dorsal2 = fin([[0.05, -0.02], [-0.03, 0.08], [-0.09, 0.09], [-0.08, -0.02]], 0.012, M(-0.74, 0.1, 0), finGrey);
  const anal = fin([[0.05, 0.02], [-0.04, -0.08], [-0.09, -0.08], [-0.08, 0.02]], 0.012, M(-0.8, -0.06, 0), finGrey);
  // زعانف الصدر: لجنب ولتحت (droop)
  const pect = (s: number) => fin([[0.14, -0.04], [0.02, 0.3], [-0.16, 0.52], [-0.24, 0.5], [-0.18, 0.2], [-0.16, -0.04]], 0.022, M(0.6, -0.15, s * 0.16, s * (Math.PI / 2 + 0.5), 0, 0), finGrey, [0.0, 0.02]);
  const pelvic = (s: number) => fin([[0.06, -0.02], [-0.06, 0.12], [-0.13, 0.11], [-0.1, -0.02]], 0.012, M(-0.42, -0.16, s * 0.08, s * (Math.PI / 2 + 0.7), 0, 0), finGrey);
  // الذيل: الفص العلوي أكبر (هلالي تقريباً)
  const tail = fin([[0.08, 0.03], [-0.1, 0.3], [-0.32, 0.6], [-0.4, 0.62], [-0.32, 0.36], [-0.24, 0.04], [-0.3, -0.3], [-0.24, -0.38], [-0.08, -0.16], [0.08, -0.03]], 0.025, M(-1.06, 0.0, 0), finGrey, [0.0, 0.0]);
  const all = mergeGeometries([body, dorsal, dorsal2, anal, pect(1), pect(-1), pelvic(1), pelvic(-1), tail].map((g) => { if (g.attributes.uv) g.deleteAttribute('uv'); if (g.index) return g.toNonIndexed(); return g; }))!;
  return all;
});
const bendAt = (x: number, t: number) => {
  const s = (1.5 - x) / 3.1;
  const amp = 0.02 + 0.2 * s * s;
  const ph = 2.3 * (1.5 - x) - 5.2 * t;
  return {dz: amp * Math.sin(ph), slope: -2.3 * amp * Math.cos(ph)};
};
export const Shark: React.FC<{t: number}> = ({t}) => {
  const base = sharkBase();
  const geo = useMemo(() => base.clone(), [base]);
  const bp = base.attributes.position, bn = base.attributes.normal;
  const p = geo.attributes.position as THREE.BufferAttribute, n = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i);
    const {dz, slope} = bendAt(x, t);
    p.setXYZ(i, x, bp.getY(i), bp.getZ(i) + dz);
    const th = Math.atan(slope), c = Math.cos(th), s = Math.sin(th);
    const nx = bn.getX(i), nz = bn.getZ(i);
    n.setXYZ(i, nx * c - nz * s, bn.getY(i), nx * s + nz * c);
  }
  p.needsUpdate = true; n.needsUpdate = true;
  geo.computeBoundingSphere();
  const eye = bendAt(1.2, t).dz;
  return (
    <group scale={SHARK_L / 3}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.5} clearcoat={0.35} clearcoatRoughness={0.4} sheen={0.2} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[1.22, 0.05, s * 0.135 + eye]}><sphereGeometry args={[0.022, 12, 8]} /><meshPhysicalMaterial color="#050505" roughness={0.1} clearcoat={1} /></mesh>
      ))}
    </group>
  );
};

// =====================================================================
// المرساة والجنزير
// =====================================================================
const iron = once(() => new THREE.MeshStandardMaterial({color: '#4a4542', metalness: 0.85, roughness: 0.62}));
export const Anchor: React.FC = () => {
  const fluke = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(0.18, 0.05); sh.lineTo(0.42, 0.55); sh.lineTo(0.3, 0.62); sh.lineTo(0.05, 0.25); sh.lineTo(-0.02, 0.1);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2});
    g.translate(0, 0, -0.045);
    return g;
  }, []);
  return (
    <group>
      <mesh position={[0, 0.85, 0]} material={iron()} castShadow><boxGeometry args={[0.16, 1.7, 0.12]} /></mesh>
      <mesh position={[0, 1.78, 0]} material={iron()} castShadow><torusGeometry args={[0.14, 0.035, 12, 28]} /></mesh>
      <mesh position={[0, 0.02, 0]} material={iron()} castShadow><boxGeometry args={[0.5, 0.18, 0.26]} /></mesh>
      <mesh geometry={fluke} material={iron()} position={[0.12, 0, 0]} castShadow />
      <mesh geometry={fluke} material={iron()} position={[-0.12, 0, 0]} rotation={[0, Math.PI, 0]} castShadow />
    </group>
  );
};
export const Chain: React.FC<{a: THREE.Vector3; b: THREE.Vector3; sag?: number; link?: number}> = ({a, b, sag = 0.4, link = 0.16}) => {
  const L = a.distanceTo(b); const n = Math.max(2, Math.floor(L / (link * 0.78)));
  const pts = Array.from({length: n}, (_, i) => { const u = i / (n - 1); return a.clone().lerp(b, u).add(V(sag * 4 * u * (1 - u), 0, 0)); });
  return (
    <>
      {pts.slice(0, -1).map((p, i) => {
        const d = pts[i + 1].clone().sub(p).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), d);
        const q2 = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? Math.PI / 2 : 0);
        return (
          <mesh key={i} position={p} quaternion={q.multiply(q2)} scale={[1.45, 1, 1]} material={iron()} castShadow>
            <torusGeometry args={[link * 0.33, link * 0.1, 8, 18]} />
          </mesh>
        );
      })}
    </>
  );
};

// =====================================================================
// غيوم دخان/رمل (sprites) — للبركان والرمل اللي بيطير
// =====================================================================
export const Puffs: React.FC<{t: number; t0: number; n?: number; seed?: number; origin: [number, number, number]; vel: [number, number, number]; spread?: number; size?: [number, number]; grow?: number; life?: number; color?: string; op?: number; rate?: number; fadeIn?: number}> = ({t, t0, n = 40, seed = 1, origin, vel, spread = 0.6, size = [0.5, 1.4], grow = 1.2, life = 4, color = '#4a4d52', op = 0.7, rate = 12, fadeIn = 0.12}) => {
  const texs = useMemo(() => [cloudPuff(seed), cloudPuff(seed + 1), cloudPuff(seed + 2)], [seed]);
  const ds = useMemo(() => { const r = rng(seed * 13); return Array.from({length: n}, (_, i) => ({birth: i / rate + r() * 0.05, dx: (r() - 0.5) * spread, dy: (r() - 0.5) * spread * 0.5, dz: (r() - 0.5) * spread, s: size[0] + r() * (size[1] - size[0]), k: 0.7 + r() * 0.6, tex: Math.floor(r() * 3), rot: r() * 6})); }, [n, seed, spread, size, rate]);
  const age0 = t - t0;
  return (
    <>
      {ds.map((d, i) => {
        const age = age0 - d.birth;
        if (age <= 0 || age > life) return null;
        const u = age / life;
        const sl = 1 - Math.exp(-age * 0.9);
        const x = origin[0] + d.dx * (1 + age) + vel[0] * sl * d.k * 1.6;
        const y = origin[1] + d.dy + vel[1] * sl * d.k * 1.6;
        const z = origin[2] + d.dz * (1 + age) + vel[2] * sl * d.k * 1.6;
        const s = d.s * (1 + grow * age);
        return (
          <sprite key={i} position={[x, y, z]} scale={[s, s, 1]}>
            <spriteMaterial map={texs[d.tex]} color={color} transparent opacity={op * sstep(0, fadeIn, u) * (1 - sstep(0.6, 1, u))} depthWrite={false} rotation={d.rot + age * 0.2} />
          </sprite>
        );
      })}
    </>
  );
};

// =====================================================================
// البركان تحت البحر
// =====================================================================
export const Volcano: React.FC<{glowK?: number; h?: number; r?: number}> = ({glowK = 0, h = 6, r = 9}) => {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(r * 0.16, r, h, 128, 40, true);
    const p = g.attributes.position; const rr = rng(21);
    const lumps = Array.from({length: 40}, () => ({a: rr() * 6.28, y: (rr() - 0.5) * h, s: 0.3 + rr() * 0.6, k: (rr() - 0.3) * 0.5}));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x), rad = Math.hypot(x, z);
      let d = 0.35 * Math.sin(a * 7 + y * 0.8) * Math.sin(y * 1.3 + a * 3) + 0.15 * Math.sin(a * 23 + y * 3);
      lumps.forEach((l) => { const da = Math.atan2(Math.sin(a - l.a), Math.cos(a - l.a)); d += l.k * Math.exp(-(da * da) / (l.s * l.s * 0.2) - ((y - l.y) ** 2) / 2); });
      const k = (rad + d * (rad / r + 0.2)) / rad;
      p.setXYZ(i, x * k, y, z * k);
    }
    g.computeVertexNormals();
    return g;
  }, [h, r]);
  return (
    <group>
      <mesh geometry={geo} position={[0, h / 2 - 0.4, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#2c2b2e" roughness={0.95} />
      </mesh>
      <mesh position={[0, h - 0.55, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[r * 0.15, 32, 16]} />
        <meshBasicMaterial color={new THREE.Color('#ff7a2a').multiplyScalar(0.2 + 2.4 * glowK)} toneMapped={false} />
      </mesh>
      {glowK > 0 && <GlowDot p={[0, h + 0.2, 0]} s={r * 0.55 * glowK} color="#ff6a2a" op={0.6 * glowK} />}
      <pointLight position={[0, h + 0.5, 0]} color="#ff7a2a" intensity={glowK * 60} distance={18} decay={2} />
    </group>
  );
};

// =====================================================================
// الجزيرة (تونغا) — بيوت بشبابيك مضوية ونخل
// =====================================================================
export const Island: React.FC<{lights?: number}> = ({lights = 1}) => {
  const ground = useMemo(() => {
    const g = new THREE.CircleGeometry(7, 96, 0, Math.PI * 2);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; const col = new Float32Array(p.count * 3);
    const sand = new THREE.Color('#b9a57c'), grass = new THREE.Color('#2f5a37'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); const a = Math.atan2(z, x);
      const R = 6.2 + 0.6 * Math.sin(a * 3) + 0.35 * Math.sin(a * 7 + 1);
      const rr = Math.hypot(x, z) / R;
      const y = 0.9 * Math.pow(Math.max(0, 1 - rr * rr), 0.7) - 0.25;
      p.setXYZ(i, x * (R / 7), y, z * (R / 7));
      c.copy(sand).lerp(grass, sstep(0.72, 0.85, 1 - rr));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const houses = useMemo(() => { const r = rng(31); return Array.from({length: 16}, () => { const a = r() * 6.28, d = 1 + r() * 3.4; return {x: Math.cos(a) * d, z: Math.sin(a) * d, ry: r() * 3, s: 0.6 + r() * 0.5}; }); }, []);
  const palms = useMemo(() => { const r = rng(41); return Array.from({length: 14}, () => { const a = r() * 6.28, d = 3.6 + r() * 1.6; return {x: Math.cos(a) * d, z: Math.sin(a) * d, ry: r() * 6, lean: 0.15 + r() * 0.25, h: 1.4 + r() * 0.8}; }); }, []);
  const winM = useMemo(() => new THREE.MeshBasicMaterial({color: '#ffcf86', toneMapped: false}), []);
  winM.color.set('#ffcf86').multiplyScalar(0.15 + 1.6 * lights);
  return (
    <group>
      <mesh geometry={ground} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={0.95} /></mesh>
      {houses.map((h, i) => (
        <group key={i} position={[h.x, 0.62 - 0.05 * Math.hypot(h.x, h.z), h.z]} rotation={[0, h.ry, 0]} scale={h.s}>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow><boxGeometry args={[0.6, 0.44, 0.45]} /><meshStandardMaterial color={i % 3 ? '#d9d2c3' : '#c9b79a'} roughness={0.85} /></mesh>
          <mesh position={[0, 0.56, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.5, 0.3, 4]} /><meshStandardMaterial color={i % 2 ? '#8a3b2c' : '#4f5a66'} roughness={0.8} /></mesh>
          <mesh position={[0.12, 0.22, 0.226]} material={winM}><planeGeometry args={[0.13, 0.13]} /></mesh>
          <mesh position={[-0.14, 0.22, 0.226]} material={winM}><planeGeometry args={[0.13, 0.13]} /></mesh>
        </group>
      ))}
      {palms.map((p, i) => (
        <group key={i} position={[p.x, 0.3, p.z]} rotation={[0, p.ry, 0]}>
          <group rotation={[0, 0, p.lean]}>
            <mesh position={[0, p.h / 2, 0]} castShadow><cylinderGeometry args={[0.04, 0.07, p.h, 8]} /><meshStandardMaterial color="#6b5135" roughness={0.9} /></mesh>
            {Array.from({length: 7}, (_, k) => (
              <group key={k} position={[0, p.h, 0]} rotation={[0, (k / 7) * Math.PI * 2, 0]}>
                <mesh position={[0.32, -0.08, 0]} rotation={[0, 0, -0.45]} castShadow><boxGeometry args={[0.7, 0.012, 0.16]} /><meshStandardMaterial color="#3d6b35" roughness={0.8} side={THREE.DoubleSide} /></mesh>
              </group>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
};
