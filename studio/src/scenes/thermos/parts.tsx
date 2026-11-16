import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {clamp, rng} from '../../lib/anim';
import {cloudPuff, glow} from '../../three/textures';

/*
 * حلقة الترمس — كل الأحجام بوحدات المشهد (الترمس طوله ~21 وحدة).
 * المقطع: جدار برا (ستيل) ← فراغ ← جدار جوا (ستيل) ← قهوة.
 * المسافات مكبّرة للتوضيح (الفراغ الحقيقي بس كم ملّيمتر).
 */
const ss = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const TOP = 18.5; // حافة الرقبة
export const LIQ = 13.0; // مستوى القهوة
export const RO = (y: number) => 4.2 - 1.6 * ss(14.5, 17.2, y); // سطح برا
export const ROI = (y: number) => RO(y) - 0.22; // وجه الجدار البرّاني من جوا (مفضّض)
export const RI = (y: number) => Math.min(3.3 - 0.92 * ss(14.0, 17.0, y), ROI(y)); // وجه الجدار الجوّاني من برا (مفضّض)
export const RII = (y: number) => RI(y) - 0.18; // وجه الجدار الجوّاني من جوا (لامس القهوة)

const V = (x: number, y: number) => new THREE.Vector2(x, y);
const range = (a: number, b: number, n: number) => Array.from({length: n + 1}, (_, i) => a + ((b - a) * i) / n);

/** profiles للـLathe */
const PROF = (() => {
  const body: THREE.Vector2[] = [V(0, 0), V(3.9, 0), V(4.12, 0.06), V(4.2, 0.25)];
  range(0.4, TOP, 60).forEach((y) => body.push(V(RO(y), y)));
  body.push(V(2.56, 18.64), V(2.4, 18.7), V(2.26, 18.63), V(RII(TOP), TOP));
  range(TOP - 0.1, 1.18, 60).forEach((y) => body.push(V(RII(y), y)));
  body.push(V(0, 1.18));
  const mirrorOut: THREE.Vector2[] = [V(0, 0.22)];
  range(0.22, 17.2, 50).forEach((y) => mirrorOut.push(V(ROI(y), y)));
  const mirrorIn: THREE.Vector2[] = [V(0, 1.0)];
  range(1.0, 17.2, 50).forEach((y) => mirrorIn.push(V(RI(y), y)));
  const coffee: THREE.Vector2[] = [V(0, LIQ), V(RII(LIQ) - 0.01, LIQ)];
  range(LIQ - 0.05, 1.2, 30).forEach((y) => coffee.push(V(RII(y) - 0.01, y)));
  coffee.push(V(0, 1.2));
  const band: THREE.Vector2[] = [V(4.23, 0.05), V(4.26, 0.3), V(4.26, 1.4), V(4.23, 1.6)];
  return {body, mirrorOut, mirrorIn, coffee, band};
})();

/** أشكال المقطع (r = x, y = y) */
const poly = (pts: [number, number][]) => {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};
const SHAPES = (() => {
  const up = (f: (y: number) => number, a: number, b: number, n = 50) => range(a, b, n).map((y) => [f(y), y] as [number, number]);
  const outer = poly([[0, 0], [3.9, 0], [4.12, 0.06], ...up(RO, 0.25, TOP), [ROI(TOP), TOP], ...up(ROI, TOP, 0.22), [0, 0.22]]);
  const gap = poly([[0, 0.22], ...up(ROI, 0.22, 17.0), ...up(RI, 17.0, 1.0), [0, 1.0]]);
  const inner = poly([[0, 1.0], ...up(RI, 1.0, TOP), [RII(TOP), TOP], ...up(RII, TOP, 1.18), [0, 1.18]]);
  const coffee = poly([[0, 1.18], ...up(RII, 1.18, LIQ, 30), [0, LIQ]]);
  return {outer, gap, inner, coffee};
})();

export const steelMat = {color: '#dfe5ec', metalness: 1, roughness: 0.26, envMapIntensity: 1.5};
const mirrorMat = {color: '#eef2f7', metalness: 1, roughness: 0.05, envMapIntensity: 1.6};

const Lathe: React.FC<{pts: THREE.Vector2[]; a0: number; len: number; seg?: number; children: React.ReactNode; cast?: boolean}> = ({pts, a0, len, seg = 96, children, cast}) => {
  const k0 = Math.round(a0 * 500) / 500, k1 = Math.round(len * 500) / 500;
  const geo = useMemo(() => new THREE.LatheGeometry(pts, seg, k0, Math.max(0.001, k1)), [pts, seg, k0, k1]);
  return (
    <mesh geometry={geo} castShadow={cast} receiveShadow>
      {children}
    </mesh>
  );
};

/** وجه مقطع عند زاوية phi (بالـLathe: x = r·sin φ، z = r·cos φ) */
const Face: React.FC<{phi: number; shape: THREE.Shape; children: React.ReactNode; z?: number}> = ({phi, shape, children, z = 0}) => {
  const geo = useMemo(() => new THREE.ShapeGeometry(shape, 24), [shape]);
  return (
    <group rotation={[0, phi - Math.PI / 2, 0]}>
      <mesh geometry={geo} position={[0, 0, z]}>
        {children}
      </mesh>
    </group>
  );
};

export type ThermosState = {
  /** 0 مسكّر، 1 مقطوع (إسفين قدام الكاميرا) */
  open: number;
  /** زاوية منتصف الإسفين المقطوع */
  phiC?: number;
  /** الغطا: 0 مركّب، 1 طاير لفوق ولورا */
  lid: number;
  /** توهج الفراغ (سماوي) */
  gapGlow?: number;
  /** حرارة القهوة بالمقطع */
  hot?: number;
  /** إبراز القارورة الجوانية */
  innerHi?: number;
};

export const WEDGE = 2.0; // عرض الإسفين المقطوع (راديان)
export const facePhi = (phiC = 0) => phiC + WEDGE / 2;

export const Thermos: React.FC<ThermosState> = ({open, phiC = 0, lid, gapGlow = 0, hot = 1, innerHi = 0}) => {
  const w = WEDGE * open;
  const a0 = phiC + w / 2, len = Math.PI * 2 - w;
  const cut = open > 0.002;
  const lidT = lid;
  return (
    <group>
      {/* الجسم: سطح برا + الحافة + الوجه الجوّاني */}
      <Lathe pts={PROF.body} a0={a0} len={len} cast>
        <meshStandardMaterial {...steelMat} side={THREE.DoubleSide} />
      </Lathe>
      {/* حزام مطاط تحت */}
      <Lathe pts={PROF.band} a0={a0} len={len} seg={80}>
        <meshStandardMaterial color="#1b2129" roughness={0.75} metalness={0.1} side={THREE.DoubleSide} />
      </Lathe>
      {cut && (
        <>
          {/* السطحين المفضّضين اللي بيطلّوا على الفراغ */}
          <Lathe pts={PROF.mirrorOut} a0={a0} len={len}>
            <meshStandardMaterial {...mirrorMat} side={THREE.DoubleSide} />
          </Lathe>
          <Lathe pts={PROF.mirrorIn} a0={a0} len={len}>
            <meshStandardMaterial {...mirrorMat} side={THREE.DoubleSide} emissive="#5ad1ff" emissiveIntensity={innerHi * 0.35} />
          </Lathe>
          <Lathe pts={PROF.coffee} a0={a0} len={len} seg={64}>
            <meshPhysicalMaterial color="#2a1408" roughness={0.18} clearcoat={1} clearcoatRoughness={0.1} side={THREE.DoubleSide} emissive="#ff5a1a" emissiveIntensity={0.06 * hot} />
          </Lathe>
          {[a0, a0 + len].map((phi, i) => (
            <React.Fragment key={i}>
              <Face phi={phi} shape={SHAPES.outer}><meshStandardMaterial color="#aab3be" metalness={0.75} roughness={0.32} side={THREE.DoubleSide} /></Face>
              <Face phi={phi} shape={SHAPES.gap}><meshStandardMaterial color="#0a1424" roughness={0.9} emissive="#5ad1ff" emissiveIntensity={0.05 + gapGlow * 0.55} side={THREE.DoubleSide} /></Face>
              <Face phi={phi} shape={SHAPES.inner}><meshStandardMaterial color="#aab3be" metalness={0.75} roughness={0.32} emissive="#5ad1ff" emissiveIntensity={innerHi * 0.4} side={THREE.DoubleSide} /></Face>
              <Face phi={phi} shape={SHAPES.coffee}><meshStandardMaterial color="#2c1308" roughness={0.6} emissive="#b8481a" emissiveIntensity={0.05 + 0.1 * hot} side={THREE.DoubleSide} /></Face>
            </React.Fragment>
          ))}
        </>
      )}
      {/* الغطا (كاسة) */}
      <group position={[0, 18.05 + lidT * 9, -lidT * 7]} rotation={[-lidT * 0.9, 0, lidT * 0.35]}>
        <Cap />
      </group>
    </group>
  );
};

const CAP_PROF = (() => {
  const p: THREE.Vector2[] = [V(2.7, -0.2), V(2.98, -0.05), V(3.02, 0.3)];
  range(0.4, 2.7, 12).forEach((y) => p.push(V(3.02 - 0.06 * (y / 2.7), y)));
  p.push(V(2.9, 3.05), V(2.6, 3.28), V(1.6, 3.4), V(0, 3.42));
  return p;
})();
const Cap: React.FC = () => {
  const geo = useMemo(() => new THREE.LatheGeometry(CAP_PROF, 96), []);
  return (
    <group>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#1e252e" roughness={0.42} metalness={0.35} envMapIntensity={1.1} side={THREE.DoubleSide} />
      </mesh>
      {/* حلقات مسكة */}
      {[0.55, 0.85, 1.15].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.0, 0.045, 8, 96]} />
          <meshStandardMaterial color="#323b47" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
};

/** فنجان قهوة سيراميك على صحن */
export const Cup: React.FC = () => {
  const outer = useMemo(() => {
    const p = [V(0, 0.35), V(1.5, 0.35), V(1.75, 0.5), V(2.0, 0.9)];
    range(1.0, 3.4, 10).forEach((y) => p.push(V(2.0 + 0.45 * ((y - 1) / 2.4) ** 1.4, y)));
    p.push(V(2.5, 3.5), V(2.32, 3.5));
    range(3.4, 0.7, 10).forEach((y) => p.push(V(2.3 - 0.45 * (1 - (y - 0.7) / 2.7) ** 0.8 * 0.9 - 0.02, y)));
    p.push(V(0, 0.7));
    return new THREE.LatheGeometry(p, 72);
  }, []);
  const saucer = useMemo(() => new THREE.LatheGeometry([V(0, 0), V(2.6, 0), V(3.6, 0.2), V(3.75, 0.36), V(3.5, 0.34), V(2.4, 0.2), V(0, 0.2)], 72), []);
  return (
    <group>
      <mesh geometry={saucer} castShadow receiveShadow><meshPhysicalMaterial color="#f3efe8" roughness={0.25} clearcoat={0.8} /></mesh>
      <mesh geometry={outer} castShadow receiveShadow><meshPhysicalMaterial color="#f6f2ea" roughness={0.22} clearcoat={0.9} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 3.0, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.32, 48]} /><meshStandardMaterial color="#3a1a0a" roughness={0.35} metalness={0} envMapIntensity={0.35} /></mesh>
      <mesh position={[0, 3.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.85, 2.3, 48]} /><meshStandardMaterial color="#8a5532" roughness={0.4} transparent opacity={0.65} /></mesh>
      <mesh position={[-2.45, 2.15, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.8, 0.2, 12, 32, Math.PI]} /><meshPhysicalMaterial color="#f6f2ea" roughness={0.22} clearcoat={0.9} /></mesh>
    </group>
  );
};

/** كاسة موية باردة عليها قطرات */
export const Glass: React.FC = () => {
  const geo = useMemo(() => {
    const p = [V(0, 0), V(1.7, 0), V(1.82, 0.1), V(2.05, 5.4), V(1.95, 5.42), V(1.72, 0.4), V(0, 0.4)];
    return new THREE.LatheGeometry(p, 72);
  }, []);
  const water = useMemo(() => new THREE.LatheGeometry([V(0, 0.42), V(1.7, 0.42), V(1.9, 4.4), V(0, 4.4)], 64), []);
  const drops = useMemo(() => {
    const r = rng(77);
    return Array.from({length: 90}, () => {
      const y = 0.6 + r() * 3.7, a = r() * Math.PI * 2, rad = 1.84 + (0.21 * y) / 5.4 + 0.02;
      return {p: [rad * Math.sin(a), y, rad * Math.cos(a)] as [number, number, number], s: 0.035 + r() * 0.06};
    });
  }, []);
  return (
    <group>
      <mesh geometry={water}><meshPhysicalMaterial color="#9fdcff" roughness={0.05} transmission={0.9} thickness={2} ior={1.33} transparent opacity={0.9} /></mesh>
      <mesh geometry={geo} castShadow><meshPhysicalMaterial color="#eef8ff" roughness={0.06} transmission={1} thickness={0.3} ior={1.5} transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {drops.map((d, i) => (
        <mesh key={i} position={d.p}><sphereGeometry args={[d.s, 8, 6]} /><meshPhysicalMaterial color="#ffffff" roughness={0} transmission={0.6} transparent opacity={0.8} /></mesh>
      ))}
    </group>
  );
};

/** بخار طالع — دوري بطول الحلقة (period) عشان اللوب يركب */
export const Steam: React.FC<{t: number; period: number; n?: number; seed?: number; r?: number; rise?: number; op?: number; size?: number; cycles?: number; color?: string; down?: boolean}> = ({t, period, n = 16, seed = 5, r = 1.6, rise = 9, op = 0.22, size = 3.2, cycles = 14, color = '#f4f7ff', down}) => {
  const texs = useMemo(() => [cloudPuff(2), cloudPuff(5)], []);
  const ps = useMemo(() => {
    const q = rng(seed);
    return Array.from({length: n}, () => ({a: q() * 6.28, d: q() * r, ph: q(), s: 0.6 + q() * 0.8, k: 1 + Math.floor(q() * 3)}));
  }, [n, seed, r]);
  return (
    <>
      {ps.map((p, i) => {
        const u = (((t / period) * cycles + p.ph) % 1 + 1) % 1;
        const sway = Math.sin((t / period) * Math.PI * 2 * p.k * 3 + p.a) * 0.6 * u;
        const yy = (down ? -1 : 1) * u * rise;
        const o = op * Math.sin(u * Math.PI) ** 1.2;
        const sc = size * p.s * (0.5 + u * 1.1);
        return (
          <sprite key={i} position={[Math.cos(p.a) * p.d * (1 + u) + sway, yy, Math.sin(p.a) * p.d * (1 + u)]} scale={[sc, sc, 1]}>
            <spriteMaterial map={texs[i % 2]} color={color} transparent opacity={o} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** غبار عالق (دوري) للعمق */
export const Motes: React.FC<{t: number; period: number; n?: number; seed?: number; box?: [number, number, number]; center?: [number, number, number]; size?: number; op?: number}> = ({t, period, n = 80, seed = 6, box = [70, 30, 50], center = [0, 0, 0], size = 0.1, op = 0.5}) => {
  const tex = useMemo(() => glow('#fff6e6', '#ffd7a8'), []);
  const ds = useMemo(() => {
    const q = rng(seed);
    return Array.from({length: n}, () => ({x: (q() - 0.5) * box[0], y: q(), z: (q() - 0.5) * box[2], s: size * (0.5 + q()), ph: q() * 6.28, k: 1 + Math.floor(q() * 2)}));
  }, [n, seed, box, size]);
  return (
    <group position={center}>
      {ds.map((d, i) => {
        const u = ((d.y + (t / period) * d.k) % 1 + 1) % 1;
        const o = op * Math.sin(u * Math.PI);
        return (
          <sprite key={i} position={[d.x + Math.sin((t / period) * Math.PI * 4 + d.ph) * 1.2, u * box[1], d.z]} scale={[d.s * 4, d.s * 4, 1]}>
            <spriteMaterial map={tex} transparent opacity={o} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/** طاولة الحلقة: خشب داكن كبير */
export const WoodTable: React.FC<{size?: number}> = ({size = 320}) => {
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const g = c.getContext('2d')!;
    g.fillStyle = '#5d4130'; g.fillRect(0, 0, 1024, 1024);
    const r = rng(8);
    for (let i = 0; i < 300; i++) {
      const y0 = r() * 1024, a = 0.05 + r() * 0.12;
      g.strokeStyle = `rgba(${r() < 0.5 ? '36,22,13' : '140,100,66'},${a})`;
      g.lineWidth = 1 + r() * 4;
      g.beginPath(); g.moveTo(0, y0);
      for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y0 + Math.sin(x * 0.01 + i) * 6 + (r() - 0.5) * 3);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(size / 60, size / 60);
    t.anisotropy = 8;
    return t;
  }, [size]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial map={map} roughness={0.5} metalness={0.05} />
    </mesh>
  );
};

/* ===================== مختبر ديوار 1892 ===================== */

const DEWAR_OUT = (() => {
  const p = [V(0, 1.6), V(1.2, 1.66), V(2.3, 2.1), V(2.9, 3.0), V(3.0, 4.0)];
  range(4.4, 12.6, 8).forEach((y) => p.push(V(3.0, y)));
  p.push(V(2.85, 13.3), V(2.4, 13.8), V(2.2, 14.2), V(2.2, 14.9), V(2.42, 15.05), V(2.46, 15.2));
  return p;
})();
const DEWAR_IN = (() => {
  const p = [V(0, 2.2), V(1.0, 2.25), V(1.95, 2.6), V(2.5, 3.4), V(2.6, 4.2)];
  range(4.6, 12.4, 8).forEach((y) => p.push(V(2.6, y)));
  p.push(V(2.45, 13.0), V(2.05, 13.6), V(1.9, 14.0), V(1.9, 15.0));
  return p;
})();

/** قارورة ديوار: زجاج مزدوج مفضّض، مع شق شفاف عشان يبين السائل */
export const DewarFlask: React.FC<{t: number; period: number; boil: number; vapor: number}> = ({t, period, boil, vapor}) => {
  const outer = useMemo(() => new THREE.LatheGeometry(DEWAR_OUT, 80), []);
  const SLIT = 0.5;
  const inner = useMemo(() => new THREE.LatheGeometry(DEWAR_IN, 80, SLIT / 2, Math.PI * 2 - SLIT), []);
  const liquid = useMemo(() => new THREE.LatheGeometry([V(0, 2.3), V(1.9, 2.65), V(2.45, 3.4), V(2.5, 4.2), V(2.5, 9.6), V(0, 9.6)], 64), []);
  const bub = useMemo(() => {
    const q = rng(31);
    return Array.from({length: 40}, () => ({a: q() * 6.28, d: q() * 2.1, ph: q(), s: 0.08 + q() * 0.14}));
  }, []);
  return (
    <group>
      <mesh geometry={liquid}>
        <meshStandardMaterial color="#bfe9ff" emissive="#7fd6ff" emissiveIntensity={0.55} roughness={0.1} transparent opacity={0.85} />
      </mesh>
      {bub.map((b, i) => {
        const u = (((t / period) * 40 + b.ph) % 1 + 1) % 1;
        return (
          <mesh key={i} position={[Math.cos(b.a) * b.d, 2.8 + u * 6.7, Math.sin(b.a) * b.d]} scale={boil * (0.4 + u)}>
            <sphereGeometry args={[b.s, 8, 6]} />
            <meshStandardMaterial color="#ffffff" emissive="#dff6ff" emissiveIntensity={0.6} transparent opacity={0.7} />
          </mesh>
        );
      })}
      <mesh geometry={inner}>
        <meshStandardMaterial {...mirrorMat} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={outer} castShadow>
        <meshPhysicalMaterial color="#e8f4ff" roughness={0.04} transmission={1} thickness={0.4} ior={1.5} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} envMapIntensity={1.4} />
      </mesh>
      {/* بخار بارد بينزل من التم */}
      <group position={[0, 15.0, 0]}>
        <Steam t={t} period={period} n={22} seed={12} r={1.8} rise={10} op={0.32 * vapor} size={3.4} cycles={12} color="#eaf8ff" down />
      </group>
      <group position={[0, 14.6, 0]}>
        <Steam t={t} period={period} n={12} seed={13} r={1.2} rise={3} op={0.25 * vapor} size={2.6} cycles={18} color="#f4fbff" />
      </group>
    </group>
  );
};

/** طاولة المختبر: سطح حجر، حامل نحاس، ومضخة فراغ قديمة */
export const LabSet: React.FC<{t: number; period: number; boil: number; vapor: number}> = ({t, period, boil, vapor}) => {
  const tube = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(2.3, 14.4, 0), new THREE.Vector3(5, 16.5, -1), new THREE.Vector3(9, 15, -2), new THREE.Vector3(10.5, 8.6, -2.5)]);
    return new THREE.TubeGeometry(c, 60, 0.22, 10, false);
  }, []);
  const brass = {color: '#b8925a', metalness: 1, roughness: 0.32, envMapIntensity: 1.2};
  return (
    <group>
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[36, 1.2, 20]} />
        <meshStandardMaterial color="#2a2f37" roughness={0.78} metalness={0.05} />
      </mesh>
      <group position={[0, 1.2, 0]}>
        {/* قاعدة الحامل */}
        <mesh position={[-1.5, 0.25, 0]} castShadow receiveShadow><boxGeometry args={[9, 0.5, 7]} /><meshStandardMaterial color="#3a2a1d" roughness={0.6} /></mesh>
        <mesh position={[-5.2, 9, 0]} castShadow><cylinderGeometry args={[0.28, 0.28, 18, 16]} /><meshStandardMaterial {...brass} /></mesh>
        <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.6, 0.35, 10, 40]} /><meshStandardMaterial color="#8a6a48" roughness={0.9} /></mesh>
        {/* حلقة المسكة */}
        <mesh position={[0, 10.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[3.25, 0.2, 10, 64]} /><meshStandardMaterial {...brass} /></mesh>
        <mesh position={[-4.2, 10.2, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.16, 0.16, 2.1, 10]} /><meshStandardMaterial {...brass} /></mesh>
        <group position={[0, -1.1, 0]}>
          <DewarFlask t={t} period={period} boil={boil} vapor={vapor} />
        </group>
        {/* مضخة */}
        <mesh position={[10.5, 3.6, -2.5]} castShadow><cylinderGeometry args={[1.7, 1.9, 7.2, 32]} /><meshStandardMaterial {...brass} /></mesh>
        <mesh position={[10.5, 7.5, -2.5]} castShadow><cylinderGeometry args={[1.0, 1.7, 0.8, 32]} /><meshStandardMaterial {...brass} /></mesh>
        <mesh position={[10.5, 9.2, -2.5]}><cylinderGeometry args={[0.2, 0.2, 2.8, 10]} /><meshStandardMaterial color="#555c66" metalness={0.9} roughness={0.3} /></mesh>
        <mesh geometry={tube}><meshPhysicalMaterial color="#e8f4ff" roughness={0.05} transmission={1} thickness={0.2} transparent opacity={0.5} depthWrite={false} /></mesh>
        {/* كتب قديمة */}
        <mesh position={[-11, 1.2, -4]} rotation={[0, 0.25, 0]} castShadow><boxGeometry args={[6, 2.4, 4.5]} /><meshStandardMaterial color="#5a2a22" roughness={0.8} /></mesh>
        <mesh position={[-11.2, 3.1, -4.1]} rotation={[0, 0.1, 0]} castShadow><boxGeometry args={[5.4, 1.4, 4.0]} /><meshStandardMaterial color="#2f3d52" roughness={0.8} /></mesh>
      </group>
    </group>
  );
};

/* ===================== الجزيئات بالمقطع (ماكرو) ===================== */

type Inst = {p: [number, number, number]; s: number; c: THREE.Color};
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
/** InstancedMesh محكوم بالفريم (بدون useFrame) */
export const Dots: React.FC<{items: Inst[]; radius?: number; opacity?: number; metal?: number; emissive?: string; emissiveIntensity?: number}> = ({items, radius = 0.035, opacity = 1, metal = 0.2, emissive = '#000000', emissiveIntensity = 0}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = items.length;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    items.forEach((it, i) => {
      tmpP.set(...it.p);
      tmpS.setScalar(Math.max(0.0001, it.s));
      tmpM.compose(tmpP, tmpQ, tmpS);
      m.setMatrixAt(i, tmpM);
      m.setColorAt(i, it.c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} visible={opacity > 0.01} frustumCulled={false}>
      <sphereGeometry args={[radius, 14, 10]} />
      <meshStandardMaterial roughness={0.35} metalness={metal} transparent opacity={opacity} emissive={emissive} emissiveIntensity={emissiveIntensity} />
    </instancedMesh>
  );
};

export const WAVE_TEX = () => glow('#fff1c9', '#ff8a3d');
