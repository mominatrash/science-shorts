import React, {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {RoundedBox} from '@react-three/drei';
import {rng} from '../../lib/anim';
import {glowTex, makeNoise} from './nerve';
import {outlineMat} from '../toon/toon';

/** بيضيف حد أسود (inverted hull) لكل مجسّم ثابت جوا المجموعة */
export const InkGroup: React.FC<React.PropsWithChildren<{line?: number; skip?: (m: THREE.Mesh) => boolean}>> = ({line = 1, skip, children}) => {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g || line <= 0) return;
    const added: THREE.Mesh[] = [];
    const meshes: THREE.Mesh[] = [];
    g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.ink && !(skip && skip(m))) meshes.push(m); });
    meshes.forEach((m) => {
      const mat = m.material as THREE.Material;
      if (mat && (mat as THREE.Material).transparent) return;
      const o = new THREE.Mesh(m.geometry, outlineMat(line));
      o.userData.ink = true;
      m.add(o);
      added.push(o);
    });
    return () => added.forEach((o) => o.parent?.remove(o));
  });
  return <group ref={ref}>{children}</group>;
};

/* ───────────────────────── الجلد من قريب (ماكرو) ───────────────────────── */

/**
 * خرائط الجلد (لون + نتوء) كـtexture قابلة للتكرار: شبكة خطوط دقيقة بمقياسين
 * (معيّنات ممطوطة متل جلد الإيد والرجل)، وسادات ناعمة بين الخطوط، ومسامات متفرقة.
 * الدقة العالية بالـtexture مش بالـgeometry، فالخطوط بتطلع رفيعة ونظيفة.
 */
let skinCache: {map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture} | null = null;
const skinMaps = () => {
  if (skinCache) return skinCache;
  const S = 1536;
  const hgt = new Float32Array(S * S), shade = new Float32Array(S * S);
  const hash = (a: number, b: number, s: number) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  // فورونوي قابل للتكرار: N خلايا عالعرض، والمسافة ممطوطة (sx, sy) عشان تطلع معيّنات
  const vor = (x: number, y: number, N: number, seed: number, sx: number, sy: number) => {
    const cx = Math.floor(x * N), cy = Math.floor(y * N);
    let f1 = 9, f2 = 9, id = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const gx = cx + i, gy = cy + j;
      const wx = ((gx % N) + N) % N, wy = ((gy % N) + N) % N;
      const px = (gx + 0.1 + 0.8 * hash(wx, wy, seed)) / N, py = (gy + 0.1 + 0.8 * hash(wy, wx, seed + 9)) / N;
      const d = Math.hypot((x - px) * sx, (y - py) * sy);
      if (d < f1) { f2 = f1; f1 = d; id = hash(wx + 3, wy + 7, seed); } else if (d < f2) f2 = d;
    }
    return {edge: (f2 - f1) * N, f1: f1 * N, id};
  };
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const x = px / S, y = py / S;
    // تشويه خفيف قابل للتكرار
    const ox = 0.006 * Math.sin(2 * Math.PI * (y * 3 + x * 2)) + 0.004 * Math.sin(2 * Math.PI * (x * 5 - y * 4));
    const oy = 0.006 * Math.cos(2 * Math.PI * (x * 3 - y * 2)) + 0.004 * Math.cos(2 * Math.PI * (y * 5 + x * 3));
    const a = vor(x + ox, y + oy, 12, 1, 1, 1.7);
    const b = vor(x + ox * 0.5, y + oy * 0.5, 34, 2, 1.25, 1);
    const g1 = Math.exp(-((a.edge / 0.06) ** 2));
    const g2 = Math.exp(-((b.edge / 0.08) ** 2));
    const pillow = Math.sqrt(Math.min(1, a.edge / 0.35)) * 0.6 + Math.sqrt(Math.min(1, b.edge / 0.4)) * 0.25;
    const pore = a.id < 0.16 ? Math.exp(-((a.f1 / 0.07) ** 2)) : 0;
    const k = py * S + px;
    hgt[k] = pillow - 1.0 * g1 - 0.25 * g2 - 1.2 * pore;
    shade[k] = Math.min(1, g1 * 0.4 + g2 * 0.08 + pore * 0.9);
  }
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const cn = mk(), cc = mk();
  const gn = cn.getContext('2d')!, gc = cc.getContext('2d')!;
  const In = gn.createImageData(S, S), Ic = gc.createImageData(S, S);
  const base = new THREE.Color('#f0c9b6'), groove = new THREE.Color('#d39c8a'), pore = new THREE.Color('#a8705f'), c = new THREE.Color();
  const st = 2.2;
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const k = py * S + px;
    const l = hgt[py * S + ((px - 1 + S) % S)], r = hgt[py * S + ((px + 1) % S)];
    const u = hgt[((py - 1 + S) % S) * S + px], d = hgt[((py + 1) % S) * S + px];
    const nx = (l - r) * st, ny = (u - d) * st, len = Math.hypot(nx, ny, 1);
    const i = k * 4;
    In.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
    In.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
    In.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
    In.data[i + 3] = 255;
    c.copy(base).lerp(groove, shade[k]);
    if (shade[k] > 0.85) c.lerp(pore, 0.5);
    Ic.data[i] = c.r * 255; Ic.data[i + 1] = c.g * 255; Ic.data[i + 2] = c.b * 255; Ic.data[i + 3] = 255;
  }
  gn.putImageData(In, 0, 0);
  gc.putImageData(Ic, 0, 0);
  const tn = new THREE.CanvasTexture(cn), tc = new THREE.CanvasTexture(cc);
  [tn, tc].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; });
  tc.colorSpace = THREE.SRGBColorSpace;
  skinCache = {map: tc, normalMap: tn};
  return skinCache;
};

/** سطح جلد: تموّج كبير بالـgeometry، والتفاصيل الدقيقة بالـtexture، وتبقّع لوني خفيف بالـvertex colors */
export const SkinSurface: React.FC<{w?: number; d?: number; tile?: number}> = ({w = 6, d = 9, tile = 0.55}) => {
  const geo = useMemo(() => {
    const nz = makeNoise(91);
    const g = new THREE.PlaneGeometry(w, d, 240, 360);
    g.rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    const col = new Float32Array(p.count * 3);
    const a = new THREE.Color('#ffffff'), red = new THREE.Color('#f1c4bb'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, 0.06 * nz(x * 0.35, z * 0.35, 4) + 0.012 * nz(x * 1.6, z * 1.6, 8));
      c.copy(a).lerp(red, Math.max(0, nz(x * 0.9, z * 0.9, 7)) * 0.9);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [w, d]);
  useEffect(() => () => geo.dispose(), [geo]);
  const m = skinMaps();
  const tex = useMemo(() => {
    const map = m.map.clone(), nor = m.normalMap.clone();
    [map, nor].forEach((t) => { t.repeat.set(w / tile, d / tile); t.needsUpdate = true; });
    return {map, nor};
  }, [m, w, d, tile]);
  const ns = useMemo(() => new THREE.Vector2(0.45, 0.45), []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshPhysicalMaterial vertexColors map={tex.map} normalMap={tex.nor} normalScale={ns} roughness={0.48} sheen={0.9} sheenColor="#ffd6c6" sheenRoughness={0.4}
        clearcoat={0.35} clearcoatRoughness={0.35} emissive="#5c1f14" emissiveIntensity={0.12} />
    </mesh>
  );
};

/** شعر ناعم طالع من المسامات بزاوية */
export const SkinHairs: React.FC<{n?: number; t: number}> = ({n = 70, t}) => {
  const hairs = useMemo(() => {
    const r = rng(19);
    return Array.from({length: n}, () => ({x: (r() - 0.5) * 6, z: (r() - 0.5) * 9, len: 0.5 + r() * 0.7, yaw: -0.4 + r() * 0.8, tilt: 1.0 + r() * 0.3, ph: r() * 6}));
  }, [n]);
  const geo = useMemo(() => {
    // شعرة مستدقة ومنحنية شوي
    const pts = Array.from({length: 12}, (_, i) => new THREE.Vector3(0, i / 11, 0.08 * (i / 11) ** 2));
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, 24, 1, 6, false);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const k = 0.006 * (1 - 0.85 * y);
      const cx = 0, cz = 0.08 * y * y;
      p.setX(i, cx + (p.getX(i) - cx) * k);
      p.setZ(i, cz + (p.getZ(i) - cz) * k);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      {hairs.map((h, i) => (
        <mesh key={i} geometry={geo} position={[h.x, -0.01, h.z]} rotation={[h.tilt + 0.03 * Math.sin(t * 0.8 + h.ph), h.yaw, 0]} scale={[1, h.len, 1]}>
          <meshPhysicalMaterial color="#6b4a36" roughness={0.35} sheen={1} sheenColor="#e0b89c" />
        </mesh>
      ))}
    </>
  );
};

/** وخزات ضو برتقالية تحت الجلد (بتبين من خلاله) — كل وحدة بتضوي وبتنطفي بإيقاع مختلف */
export const SkinPins: React.FC<{t: number; on: number; n?: number; area?: [number, number]; size?: number}> = ({t, on, n = 90, area = [6, 9], size = 1}) => {
  const tex = glowTex();
  const pins = useMemo(() => {
    const r = rng(55);
    return Array.from({length: n}, () => ({x: (r() - 0.5) * area[0], z: (r() - 0.5) * area[1], f: 1.3 + r() * 2.4, ph: r() * 6.28, s: (0.12 + r() * 0.22) * size}));
  }, [n, area, size]);
  if (on < 0.01) return null;
  return (
    <>
      {pins.map((p, i) => {
        const pulse = Math.max(0, Math.sin(t * p.f * Math.PI + p.ph)) ** 3;
        const a = on * pulse;
        if (a < 0.02) return null;
        return (
          <group key={i} position={[p.x, -0.02, p.z]}>
            <sprite scale={[p.s * 2.4, p.s * 2.4, 1]} renderOrder={5}>
              <spriteMaterial map={tex} color="#ff7a2e" transparent opacity={0.5 * a} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
            </sprite>
            <sprite scale={[p.s * 0.5, p.s * 0.5, 1]} renderOrder={6}>
              <spriteMaterial map={tex} color="#ffe2b8" transparent opacity={0.9 * a} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
            </sprite>
          </group>
        );
      })}
    </>
  );
};

/* ───────────────────────── المختبر (1980) ───────────────────────── */

const useCanvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, key: string) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [w, h]);
  useMemo(() => {
    const g = (tex.image as HTMLCanvasElement).getContext('2d')!;
    draw(g);
    tex.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex, key]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
};

/** شاشة راسم الإشارات: شبكة خضرا وخط بيمشي. burst (0..1) = دفعات */
const ScopeScreen: React.FC<{t: number; burst: number}> = ({t, burst}) => {
  const tex = useCanvas(512, 512, (g) => {
    g.fillStyle = '#04140c';
    g.fillRect(0, 0, 512, 512);
    const gr = g.createRadialGradient(256, 256, 40, 256, 256, 300);
    gr.addColorStop(0, 'rgba(40,120,70,0.25)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(90,220,140,0.18)';
    g.lineWidth = 1.5;
    for (let i = 1; i < 10; i++) {
      g.beginPath(); g.moveTo(i * 51.2, 0); g.lineTo(i * 51.2, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 51.2); g.lineTo(512, i * 51.2); g.stroke();
    }
    const r = rng(Math.floor(t * 30) + 1);
    const pts: [number, number][] = [];
    for (let x = 0; x <= 512; x += 2) {
      const u = x / 512 + t * 0.6;
      const inBurst = burst * Math.max(0, Math.sin(u * 9) ) ** 2;
      const spike = inBurst > 0.15 && r() < 0.5 ? (r() - 0.5) * 300 * inBurst : 0;
      pts.push([x, 256 + spike + (r() - 0.5) * 6]);
    }
    // شعاع الجهاز بيمسح الشاشة: الخط كله باهت، وآخر جزء ورا راس الشعاع ساطع (الشاشة حية حتى لو الخط هادي)
    const sx = ((t * 0.9) % 1) * 512;
    g.shadowColor = '#7dffb0';
    g.lineWidth = 3;
    g.shadowBlur = 8;
    g.strokeStyle = 'rgba(184,255,210,0.38)';
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.shadowBlur = 16;
    g.strokeStyle = '#d4ffe4';
    g.beginPath();
    let started = false;
    for (const [x, y] of pts) {
      if (x < sx - 170 || x > sx) continue;
      if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
    }
    g.stroke();
    const head = pts[Math.min(pts.length - 1, Math.round(sx / 2))];
    g.shadowBlur = 24;
    g.fillStyle = '#f2fff6';
    g.beginPath(); g.arc(head[0], head[1], 7, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let yy = 0; yy < 512; yy += 4) g.fillRect(0, yy, 512, 2);
    const vg = g.createRadialGradient(256, 256, 150, 256, 256, 260);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.75)');
    g.fillStyle = vg;
    g.fillRect(0, 0, 512, 512);
  }, `${Math.round(t * 30)}|${burst.toFixed(2)}`);
  return (
    <mesh position={[0, 0, 0.002]}>
      <circleGeometry args={[0.36, 64]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};

const Knob: React.FC<{p: [number, number, number]; r?: number; rot?: number}> = ({p, r = 0.055, rot = 0}) => (
  <group position={p} rotation={[Math.PI / 2, rot, 0]}>
    <mesh>
      <cylinderGeometry args={[r, r * 1.08, r * 0.9, 40]} />
      <meshPhysicalMaterial color="#1b1b1d" roughness={0.35} clearcoat={0.6} />
    </mesh>
    <mesh position={[0, r * 0.46, 0]}>
      <cylinderGeometry args={[r * 0.7, r * 0.7, 0.01, 40]} />
      <meshStandardMaterial color="#b9b5ac" metalness={1} roughness={0.25} />
    </mesh>
    <mesh position={[r * 0.45, r * 0.47, 0]}>
      <boxGeometry args={[r * 0.5, 0.012, 0.012]} />
      <meshBasicMaterial color="#e8e2d0" />
    </mesh>
  </group>
);

/** راسم إشارات قديم (أوسيلوسكوب) */
export const Oscilloscope: React.FC<{t: number; burst: number}> = ({t, burst}) => (
  <group>
    <RoundedBox args={[1.5, 1.05, 1.1]} radius={0.06} smoothness={6} position={[0, 0.525, 0]} castShadow receiveShadow>
      <meshPhysicalMaterial color="#6f7d6b" roughness={0.55} metalness={0.25} clearcoat={0.35} clearcoatRoughness={0.4} />
    </RoundedBox>
    <RoundedBox args={[1.42, 0.97, 0.04]} radius={0.02} smoothness={4} position={[0, 0.525, 0.55]}>
      <meshPhysicalMaterial color="#d8d2c2" roughness={0.6} metalness={0.1} />
    </RoundedBox>
    <group position={[-0.28, 0.56, 0.575]}>
      <mesh>
        <torusGeometry args={[0.38, 0.035, 24, 80]} />
        <meshPhysicalMaterial color="#141414" roughness={0.3} clearcoat={0.8} />
      </mesh>
      <ScopeScreen t={t} burst={burst} />
      <mesh position={[0, 0, 0.012]}>
        <circleGeometry args={[0.37, 64]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.08} roughness={0.05} clearcoat={1} depthWrite={false} />
      </mesh>
    </group>
    {[[0.38, 0.82], [0.58, 0.82], [0.38, 0.58], [0.58, 0.58], [0.38, 0.34], [0.58, 0.34]].map(([x, y], i) => (
      <Knob key={i} p={[x, y, 0.58]} r={i < 2 ? 0.065 : 0.05} rot={i * 0.9} />
    ))}
    <mesh position={[0.48, 0.16, 0.575]}>
      <circleGeometry args={[0.025, 24]} />
      <meshBasicMaterial color="#ff5a3a" toneMapped={false} />
    </mesh>
  </group>
);

/** عدّاد جهاز الضغط (مانومتر) — needle بالـmmHg */
export const Gauge: React.FC<{mmHg: number}> = ({mmHg}) => {
  const face = useCanvas(512, 512, (g) => {
    g.fillStyle = '#f2ece0';
    g.beginPath(); g.arc(256, 256, 256, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#222'; g.fillStyle = '#222';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 34px Arial';
    for (let v = 0; v <= 300; v += 10) {
      const a = (-225 + (v / 300) * 270) * (Math.PI / 180);
      const big = v % 50 === 0;
      g.lineWidth = big ? 5 : 2;
      g.beginPath();
      g.moveTo(256 + Math.cos(a) * 225, 256 + Math.sin(a) * 225);
      g.lineTo(256 + Math.cos(a) * (big ? 190 : 205), 256 + Math.sin(a) * (big ? 190 : 205));
      g.stroke();
      if (big) g.fillText(String(v), 256 + Math.cos(a) * 155, 256 + Math.sin(a) * 155);
    }
    g.font = '600 26px Arial';
    g.fillText('mmHg', 256, 340);
  }, 'gauge');
  const a = (-225 + (Math.max(0, Math.min(300, mmHg)) / 300) * 270) * (Math.PI / 180);
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.36, 0.38, 0.12, 64]} />
        <meshStandardMaterial color="#c9c6be" metalness={1} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0, 0.061]}>
        <circleGeometry args={[0.33, 64]} />
        <meshStandardMaterial map={face} roughness={0.6} />
      </mesh>
      <group position={[0, 0, 0.07]} rotation={[0, 0, -a]}>
        <mesh position={[0.12, 0, 0]}>
          <boxGeometry args={[0.28, 0.012, 0.006]} />
          <meshStandardMaterial color="#b3261e" roughness={0.4} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.075]}>
        <cylinderGeometry args={[0.022, 0.022, 0.01, 24]} />
        <meshStandardMaterial color="#222" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.08]}>
        <circleGeometry args={[0.335, 64]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.1} roughness={0.02} clearcoat={1} depthWrite={false} />
      </mesh>
    </group>
  );
};
