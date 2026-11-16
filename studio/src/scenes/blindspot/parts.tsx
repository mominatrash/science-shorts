import React, {useMemo} from 'react';
import * as THREE from 'three';
import {clamp, lerp, rng} from '../../lib/anim';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const toTex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const once = <T,>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };

// =====================================================================
// هندسة العين (نص القطر = 1 ≈ 12 ملم). العين بتطلّع على +z، والأنف على جهة -x
// القرص البصري (مكان النقطة العمياء) ~15° لجهة الأنف عن مركز الشبكية
// =====================================================================
const DISC_A = (15 * Math.PI) / 180;
export const DISC_DIR = V(-Math.sin(DISC_A), 0, -Math.cos(DISC_A));
export const FOVEA_DIR = V(0, 0, -1);
export const RET_R = 0.965;
export const NODAL = V(0, 0, 0.55); // نقطة تقاطع الأشعة تقريباً (ورا العدسة)
export const DISC_R = 0.075; // نص قطر القرص (~0.9 ملم)

/** الشبكية: أحمر برتقالي، أوعية دموية طالعة من القرص البصري ودايرة حوالين الحفرة المركزية */
const retinaTex = once(() => {
  const W = 2048, H = 1024; const [c, g] = cv(W, H);
  const bg = g.createRadialGradient(W * 0.75, H * 0.5, 10, W * 0.75, H * 0.5, W * 0.4);
  bg.addColorStop(0, '#b4442c'); bg.addColorStop(1, '#8e2f22');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const dx = W * 0.7917, dy = H * 0.5; // القرص
  const r = rng(5);
  const vessel = (ang: number, len: number, w: number, depth: number, x: number, y: number) => {
    let a = ang, px = x, py = y;
    g.lineCap = 'round';
    for (let i = 0; i < len; i++) {
      const nx = px + Math.cos(a) * 6, ny = py + Math.sin(a) * 6;
      g.strokeStyle = `rgba(110,18,18,${0.75 - i / len * 0.4})`; g.lineWidth = Math.max(0.6, w * (1 - i / len));
      g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
      // تلتف حوالين الحفرة المركزية (يسار القرص بالصورة)
      a += (r() - 0.5) * 0.18 + (ny < dy ? -1 : 1) * 0.004 * (px < dx ? 1 : -1) * 3;
      px = nx; py = ny;
      if (depth > 0 && r() < 0.03) vessel(a + (r() - 0.5) * 1.4, Math.floor(len * 0.5), w * 0.6, depth - 1, px, py);
    }
  };
  [-2.4, -2.0, -1.0, -0.6, 2.4, 2.0, 1.0, 0.6, Math.PI, 0].forEach((a, i) => vessel(a, 70 + (i % 3) * 20, 5, 2, dx, dy));
  // الحفرة المركزية (أغمق)
  const fv = g.createRadialGradient(W * 0.75, dy, 0, W * 0.75, dy, 40);
  fv.addColorStop(0, 'rgba(60,10,8,0.8)'); fv.addColorStop(1, 'rgba(60,10,8,0)');
  g.fillStyle = fv; g.beginPath(); g.arc(W * 0.75, dy, 40, 0, 7); g.fill();
  // القرص البصري (فاتح)
  const dg = g.createRadialGradient(dx, dy, 0, dx, dy, 34);
  dg.addColorStop(0, '#fff2c8'); dg.addColorStop(0.7, '#f1c47e'); dg.addColorStop(1, 'rgba(230,150,90,0)');
  g.fillStyle = dg; g.beginPath(); g.ellipse(dx, dy, 30, 38, 0, 0, 7); g.fill();
  return toTex(c);
});
/** بياض العين بعروق خفيفة، والقزحية */
const scleraTex = once(() => {
  const W = 1024, H = 512; const [c, g] = cv(W, H);
  g.fillStyle = '#f2ece4'; g.fillRect(0, 0, W, H);
  const r = rng(9);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(190,60,60,${0.12 + r() * 0.15})`; g.lineWidth = 0.6 + r();
    g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 30; g.lineTo(x, y); }
    g.stroke();
  }
  return toTex(c);
});
const irisTex = once(() => {
  const S = 512; const [c, g] = cv(S, S); const cx = S / 2; const r = rng(4);
  const gr = g.createRadialGradient(cx, cx, 40, cx, cx, cx);
  gr.addColorStop(0, '#2a1708'); gr.addColorStop(0.35, '#6b3d18'); gr.addColorStop(0.8, '#4a2a10'); gr.addColorStop(1, '#1d1006');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2; const r0 = 60 + r() * 30, r1 = 180 + r() * 70;
    g.strokeStyle = `rgba(${r() > 0.5 ? '200,140,70' : '30,15,5'},${0.15 + r() * 0.25})`; g.lineWidth = 1 + r() * 2;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cx + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a + (r() - 0.5) * 0.1) * r1, cx + Math.sin(a + (r() - 0.5) * 0.1) * r1); g.stroke();
  }
  return toTex(c);
});

/**
 * العين: بياض، قرنية شفافة، قزحية، عدسة، شبكية من جوا، والعصب البصري طالع من ورا.
 * cut: 0 = كاملة، 1 = مقطوعة بالنص (القسم الفوقاني مشال) — قص بمستوى أفقي (y < h).
 * القص بإحداثيات العالم، فالعين لازم تكون بالأصل وبدون دوران لما نستعمل cut.
 */
export const Eyeball: React.FC<{cut?: number; disc?: number; nerveK?: number; scale?: number; nerve?: boolean}> = ({cut = 0, disc = 0, nerveK = 0, scale = 1, nerve = true}) => {
  const h = lerp(1.25, 0.0, cut) * scale;
  const planes = useMemo(() => [new THREE.Plane(V(0, -1, 0), 0)], []);
  planes[0].constant = h;
  const clip = cut > 0.001 ? planes : [];
  const corneaGeo = useMemo(() => { const g = new THREE.SphereGeometry(0.5, 48, 24, 0, Math.PI * 2, 0, 1.05); g.rotateX(Math.PI / 2); return g; }, []);
  // بياض العين مع فتحة قدّام (مكان القرنية والقزحية)
  const scleraGeo = useMemo(() => { const g = new THREE.SphereGeometry(1, 96, 64, 0, Math.PI * 2, 0.47, Math.PI - 0.47); g.rotateX(Math.PI / 2); return g; }, []);
  const nerveQ = useMemo(() => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), DISC_DIR), []);
  const nervePos = DISC_DIR.clone().multiplyScalar(0.97 + 0.4);
  return (
    <group scale={scale}>
      {/* بياض العين (من برا) */}
      <mesh geometry={scleraGeo} castShadow receiveShadow>
        <meshPhysicalMaterial map={scleraTex()} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.2} clippingPlanes={clip} clipShadows side={THREE.FrontSide} />
      </mesh>
      {/* المشيمية (طبقة غامقة) والشبكية من جوا */}
      <mesh>
        <sphereGeometry args={[0.985, 96, 64]} />
        <meshStandardMaterial color="#2a0f0c" roughness={0.9} clippingPlanes={clip} side={THREE.BackSide} />
      </mesh>
      <mesh rotation={[0, 0, 0]}>
        <sphereGeometry args={[RET_R, 128, 96]} />
        <meshStandardMaterial map={retinaTex()} roughness={0.6} clippingPlanes={clip} side={THREE.BackSide} emissive="#ff4d5e" emissiveIntensity={0} />
      </mesh>
      {/* القرص البصري: بيضوي فاتح، وبيضوي أحمر لما نشاورله */}
      <mesh position={DISC_DIR.clone().multiplyScalar(RET_R - 0.004)} quaternion={new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), DISC_DIR.clone().negate())}>
        <circleGeometry args={[DISC_R * 1.25, 40]} />
        <meshBasicMaterial color="#ff4d5e" transparent opacity={0.85 * disc} toneMapped={false} clippingPlanes={clip} depthWrite={false} />
      </mesh>
      {/* القرنية */}
      <mesh geometry={corneaGeo} position={[0, 0, 0.6]} renderOrder={3}>
        <meshPhysicalMaterial color="#ffffff" roughness={0.02} transmission={1} thickness={0.1} ior={1.38} transparent opacity={0.3} clearcoat={1} depthWrite={false} clippingPlanes={clip} />
      </mesh>
      {/* القزحية والبؤبؤ */}
      <mesh position={[0, 0, 0.9]}>
        <ringGeometry args={[0.17, 0.5, 96]} />
        <meshStandardMaterial map={irisTex()} roughness={0.5} side={THREE.DoubleSide} clippingPlanes={clip} />
      </mesh>
      <mesh position={[0, 0, 0.885]}>
        <circleGeometry args={[0.18, 48]} />
        <meshStandardMaterial color="#050505" roughness={0.3} side={THREE.DoubleSide} clippingPlanes={clip} />
      </mesh>
      {/* العدسة */}
      <mesh position={[0, 0, 0.74]} scale={[0.42, 0.42, 0.2]} renderOrder={2}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshPhysicalMaterial color="#fff6e0" roughness={0.05} transmission={0.95} thickness={0.3} ior={1.42} transparent opacity={0.35} depthWrite={false} clippingPlanes={clip} />
      </mesh>
      {/* حافة القص (بتبيّن سماكة جدار العين) */}
      {cut > 0.98 && (
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[RET_R, 1.0, 160]} />
          <meshStandardMaterial color="#e9d6c8" roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
      {/* العصب البصري */}
      {nerve && <mesh position={nervePos} quaternion={nerveQ} castShadow>
        <cylinderGeometry args={[0.15, 0.17, 0.8, 48]} />
        <meshPhysicalMaterial color={new THREE.Color('#e9d9bd').lerp(new THREE.Color('#ffb070'), nerveK)} emissive="#ff8a3d" emissiveIntensity={0.6 * nerveK} roughness={0.55} sheen={0.4} />
      </mesh>}
    </group>
  );
};

/** نقطة على الشبكية من اتجاه (وحدة) */
export const onRetina = (dir: THREE.Vector3) => dir.clone().normalize().multiplyScalar(RET_R - 0.01);

/**
 * خلايا الضو (عصيات صغيرة) على الشبكية حوالين القرص البصري، وفي القرص نفسه ما في ولا خلية.
 * وألياف العصب ماشية على سطح الشبكية ومتجمعة عالقرص.
 */
export const RetinaCells: React.FC<{radius?: number; n?: number; fibers?: number; glow?: number}> = ({radius = 0.3, n = 6000, fibers = 1, glow = 0}) => {
  const mesh = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.0022, 0.0028, 0.012, 6);
    geo.translate(0, 0.006, 0);
    const mat = new THREE.MeshStandardMaterial({color: '#d77a5c', roughness: 0.5, emissive: '#ff8a3d', emissiveIntensity: 0.0});
    const im = new THREE.InstancedMesh(geo, mat, n);
    const r = rng(12); const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); let k = 0;
    // محاور محلية حوالين القرص
    const up = DISC_DIR.clone().negate();
    const t1 = V(0, 1, 0), t2 = up.clone().cross(t1).normalize();
    for (let i = 0; i < n * 3 && k < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius;
      if (d < DISC_R * 1.05) continue;
      const p = DISC_DIR.clone().add(t1.clone().multiplyScalar(Math.sin(a) * d)).add(t2.clone().multiplyScalar(Math.cos(a) * d)).normalize().multiplyScalar(RET_R - 0.002);
      q.setFromUnitVectors(V(0, 1, 0), p.clone().normalize().negate());
      m.compose(p, q, V(1, 0.8 + r() * 0.5, 1));
      im.setMatrixAt(k++, m);
    }
    im.count = k;
    return im;
  }, [radius, n]);
  (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = glow;
  const fiberGeos = useMemo(() => {
    const r = rng(33); const up = DISC_DIR.clone().negate();
    const t1 = V(0, 1, 0), t2 = up.clone().cross(t1).normalize();
    return Array.from({length: 36}, (_, i) => {
      const a = (i / 36) * Math.PI * 2 + r() * 0.1;
      const pts = Array.from({length: 24}, (_, j) => {
        const u = 1 - j / 23; const d = DISC_R * 0.6 + u * (radius * 1.05);
        const aa = a + (1 - u) * 0.0 + u * 0.25 * Math.sin(a * 2);
        return DISC_DIR.clone().add(t1.clone().multiplyScalar(Math.sin(aa) * d)).add(t2.clone().multiplyScalar(Math.cos(aa) * d)).normalize().multiplyScalar(RET_R - 0.016 - 0.004 * (1 - u));
      });
      // بتغطس جوا القرص لورا
      pts.push(DISC_DIR.clone().multiplyScalar(RET_R + 0.05));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0024, 6, false);
    });
  }, [radius]);
  return (
    <>
      <primitive object={mesh} />
      {fibers > 0 && fiberGeos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#f3e6c8" roughness={0.4} transparent opacity={fibers} emissive="#ffd9a0" emissiveIntensity={0.15} />
        </mesh>
      ))}
    </>
  );
};

// =====================================================================
// الحيط (اللي "بتشوفه"): نقشة بلاطات ملونة هادية، وبقعة سودا بتتعبّى
// =====================================================================
export const wallTex = once(() => {
  const W = 2048, H = 1024; const [c, g] = cv(W, H); const r = rng(14);
  g.fillStyle = '#1d2a40'; g.fillRect(0, 0, W, H);
  const cols = ['#26364f', '#2d4466', '#34507a', '#1f2f48', '#3b5c88', '#ff8a3d', '#5ad1ff', '#2a3b57'];
  const S = 64;
  for (let y = 0; y < H; y += S) for (let x = 0; x < W; x += S) {
    const k = r(); const col = k < 0.035 ? cols[5] : k < 0.07 ? cols[6] : cols[Math.floor(r() * 5) % 5 === 4 ? 7 : Math.floor(r() * 5)];
    g.fillStyle = col; g.fillRect(x + 3, y + 3, S - 6, S - 6);
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x + 3, y + 3, S - 6, 6);
  }
  return toTex(c);
});
/** شكل بيضوي بحافة متعرّجة (alpha) — للبقعة السودا وللتعبئة */
export const blotTex = once(() => {
  const S = 512; const [c, g] = cv(S, S); const r = rng(6);
  g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2; const k = 0.92 + 0.05 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 13) + (r() - 0.5) * 0.015;
    const x = S / 2 + Math.cos(a) * S * 0.46 * k, y = S / 2 + Math.sin(a) * S * 0.46 * k;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.fill();
  const t = new THREE.CanvasTexture(c); return t;
});
/** دايرة متقطعة (outline) لمكان النقطة العمياء */
export const dashTex = once(() => {
  const S = 512; const [c, g] = cv(S, S);
  g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.setLineDash([28, 20]);
  g.beginPath(); g.ellipse(S / 2, S / 2, S * 0.45, S * 0.45, 0, 0, Math.PI * 2); g.stroke();
  const t = new THREE.CanvasTexture(c); return t;
});
export const WALL_Z = -6;
export const Wall: React.FC = () => (
  <mesh position={[0, 0, WALL_Z]} receiveShadow>
    <planeGeometry args={[16, 8]} />
    <meshStandardMaterial map={wallTex()} roughness={0.8} />
  </mesh>
);
/** مكان النقطة العمياء لعين على الحيط (العين اليمين لجهة +x، اليسار لجهة -x) */
export const blotOnWall = (eyeX: number, side: 1 | -1) => {
  const D = -WALL_Z;
  return {x: eyeX + side * D * Math.tan((15 * Math.PI) / 180), y: -D * Math.tan((1.5 * Math.PI) / 180), w: 2 * D * Math.tan((2.75 * Math.PI) / 180), h: 2 * D * Math.tan((3.75 * Math.PI) / 180)};
};
export const Blot: React.FC<{x: number; y: number; w: number; h: number; op?: number; fill?: number; color?: string}> = ({x, y, w, h, op = 1, fill = 0, color = '#000000'}) => {
  const k = clamp(1 - fill);
  return (
    <mesh position={[x, y, WALL_Z + 0.01]} scale={[w * k, h * k, 1]} renderOrder={4}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color={color} alphaMap={blotTex()} transparent opacity={op} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};
export const DashRing: React.FC<{x: number; y: number; w: number; h: number; op?: number; color?: string}> = ({x, y, w, h, op = 1, color = '#ff8a3d'}) => (
  <mesh position={[x, y, WALL_Z + 0.02]} scale={[w, h, 1]} renderOrder={5}>
    <planeGeometry args={[1, 1]} />
    <meshBasicMaterial color={color} alphaMap={dashTex()} transparent opacity={op} depthWrite={false} toneMapped={false} />
  </mesh>
);
/** مخروط رؤية نصف شفاف من عين لنقطة */
export const SightLine: React.FC<{a: THREE.Vector3; b: THREE.Vector3; color?: string; op?: number; r?: number}> = ({a, b, color = '#5ad1ff', op = 0.6, r = 0.012}) => {
  const d = b.clone().sub(a); const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={a.clone().add(d.clone().multiplyScalar(0.5))} quaternion={q}>
      <cylinderGeometry args={[r, r, L, 8, 1, true]} />
      <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
};
