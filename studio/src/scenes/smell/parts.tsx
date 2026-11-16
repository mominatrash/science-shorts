import React, {useMemo} from 'react';
import * as THREE from 'three';
import {cloudPuff, glow} from '../../three/textures';
import {rng} from '../../lib/anim';

const sm = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const noise3 = (seed: number, n = 14, f = 1) => {
  const r = rng(seed);
  const ws = Array.from({length: n}, () => ({v: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(f * (0.6 + r())), ph: r() * 6.283}));
  return (x: number, y: number, z: number) => ws.reduce((s, w) => s + Math.sin(w.v.x * x + w.v.y * y + w.v.z * z + w.ph), 0) / n;
};

// ================= قنينة عطر (زجاج حقيقي + سائل + بخّاخ ذهبي)
export const PerfumeBottle: React.FC<{tint?: string; liquid?: string; vintage?: boolean; fill?: number}> = ({tint = '#ffe3ef', liquid = '#ff9fb8', vintage = false, fill = 0.7}) => {
  const body = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const prof: [number, number][] = vintage
      ? [[0, 0], [0.42, 0], [0.5, 0.06], [0.55, 0.3], [0.52, 0.6], [0.36, 0.82], [0.14, 0.92], [0.12, 1.02], [0, 1.02]]
      : [[0, 0], [0.46, 0], [0.5, 0.04], [0.5, 0.86], [0.44, 0.95], [0.14, 1.0], [0.13, 1.08], [0, 1.08]];
    prof.forEach(([x, y]) => pts.push(new THREE.Vector2(x, y)));
    const g = new THREE.LatheGeometry(pts, vintage ? 12 : 64);
    g.computeVertexNormals();
    return g;
  }, [vintage]);
  const liq = useMemo(() => {
    const top = 0.05 + 0.75 * fill;
    const pts = [[0, 0.04], [0.44, 0.04], [vintage ? 0.5 : 0.46, 0.3], [vintage ? 0.48 : 0.46, top], [0, top]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, vintage ? 12 : 48);
  }, [vintage, fill]);
  return (
    <group>
      <mesh geometry={body} castShadow>
        <meshPhysicalMaterial color={tint} roughness={0.03} metalness={0.1} clearcoat={1} clearcoatRoughness={0.05} transparent opacity={0.32} depthWrite={false} envMapIntensity={2.2} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={liq} scale={[0.9, 1, 0.9]}>
        <meshPhysicalMaterial color={liquid} roughness={0.1} clearcoat={0.6} transparent opacity={0.78} emissive={liquid} emissiveIntensity={0.18} />
      </mesh>
      {/* الرقبة الذهبية والبخّاخ */}
      <mesh position={[0, vintage ? 1.06 : 1.13, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.12, 40]} />
        <meshStandardMaterial color="#d8b25a" metalness={1} roughness={0.22} />
      </mesh>
      {vintage ? (
        <>
          <mesh position={[0.22, 1.12, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.4, 12]} /><meshStandardMaterial color="#d8b25a" metalness={1} roughness={0.25} /></mesh>
          <mesh position={[0.5, 1.12, 0]} castShadow><sphereGeometry args={[0.16, 32, 24]} /><meshPhysicalMaterial color="#7a2a3a" roughness={0.45} sheen={1} sheenColor="#ff9fb0" /></mesh>
        </>
      ) : (
        <mesh position={[0, 1.33, 0]} castShadow>
          <boxGeometry args={[0.34, 0.28, 0.34]} />
          <meshPhysicalMaterial color="#20242c" roughness={0.18} clearcoat={1} metalness={0.3} />
        </mesh>
      )}
    </group>
  );
};

/** ضباب العطر: نفخات ناعمة ملونة + ذرات لامعة طايرة على مسار */
export const ScentTrail: React.FC<{t: number; path: THREE.Curve<THREE.Vector3>; n?: number; seed?: number; color?: string; op?: number; speed?: number; spread?: number; reveal?: number}> = ({t, path, n = 60, seed = 3, color = '#ffb3c8', op = 1, speed = 0.12, spread = 0.18, reveal = 1}) => {
  const puff = useMemo(() => cloudPuff(4), []);
  const spark = useMemo(() => glow('#fff2f6', color), [color]);
  const ps = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}, () => ({u: r(), o: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(2), s: 0.5 + r(), k: r() < 0.55}));
  }, [n, seed]);
  return (
    <>
      {ps.map((p, i) => {
        const u = (p.u + t * speed) % 1;
        if (u > reveal) return null;
        const pos = path.getPointAt(u);
        const wob = spread * (0.5 + u);
        const fade = Math.sin(Math.PI * u) * op;
        return (
          <sprite key={i} position={[pos.x + p.o.x * wob + 0.05 * Math.sin(t * 2 + i), pos.y + p.o.y * wob, pos.z + p.o.z * wob]} scale={p.k ? [0.07 * p.s, 0.07 * p.s, 1] : [0.3 * p.s * (0.6 + u), 0.3 * p.s * (0.6 + u), 1]}>
            <spriteMaterial map={p.k ? spark : puff} color={p.k ? '#ffffff' : color} transparent opacity={(p.k ? 0.95 : 0.07) * fade} depthWrite={false} blending={p.k ? THREE.AdditiveBlending : THREE.NormalBlending} />
          </sprite>
        );
      })}
    </>
  );
};

// ================= فقاعة ذكرى (فقاعة صابون قزحية فيها مجسّم صغير)
const House: React.FC<{lit: number}> = ({lit}) => (
  <group>
    <mesh position={[0, 0.3, 0]} castShadow receiveShadow><boxGeometry args={[1, 0.6, 0.8]} /><meshStandardMaterial color="#f1e2c6" roughness={0.8} /></mesh>
    <mesh position={[0, 0.78, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.82, 0.4, 4]} /><meshStandardMaterial color="#9b3b2c" roughness={0.7} /></mesh>
    {[-0.25, 0.25].map((x) => (
      <mesh key={x} position={[x, 0.35, 0.405]}><planeGeometry args={[0.18, 0.18]} /><meshStandardMaterial color="#3a2a1a" emissive="#ffb55a" emissiveIntensity={0.4 + 2.2 * lit} /></mesh>
    ))}
    <mesh position={[0, 0.17, 0.405]}><planeGeometry args={[0.16, 0.32]} /><meshStandardMaterial color="#6b4630" roughness={0.7} /></mesh>
    <mesh position={[0.25, 0.95, -0.15]}><boxGeometry args={[0.1, 0.25, 0.1]} /><meshStandardMaterial color="#7a5a4a" /></mesh>
    {/* شجرة */}
    <mesh position={[-0.85, 0.2, 0.15]}><cylinderGeometry args={[0.04, 0.05, 0.4, 8]} /><meshStandardMaterial color="#6b4a32" /></mesh>
    <mesh position={[-0.85, 0.55, 0.15]} castShadow><sphereGeometry args={[0.28, 16, 12]} /><meshStandardMaterial color="#5f8f4a" roughness={0.9} /></mesh>
  </group>
);
const School: React.FC<{lit: number}> = ({lit}) => (
  <group>
    <mesh position={[0, 0.35, 0]} castShadow receiveShadow><boxGeometry args={[1.5, 0.7, 0.6]} /><meshStandardMaterial color="#e7c48c" roughness={0.8} /></mesh>
    <mesh position={[0, 0.8, 0]} castShadow><boxGeometry args={[0.5, 0.25, 0.5]} /><meshStandardMaterial color="#e7c48c" roughness={0.8} /></mesh>
    <mesh position={[0, 0.82, 0.26]}><circleGeometry args={[0.08, 24]} /><meshStandardMaterial color="#fffaf0" emissive="#fff3d6" emissiveIntensity={0.3 + lit} /></mesh>
    {Array.from({length: 8}, (_, i) => (
      <mesh key={i} position={[-0.55 + (i % 4) * 0.37, 0.22 + Math.floor(i / 4) * 0.27, 0.305]}><planeGeometry args={[0.16, 0.14]} /><meshStandardMaterial color="#2a3a52" emissive="#ffd08a" emissiveIntensity={0.3 + 1.6 * lit} /></mesh>
    ))}
    <mesh position={[0.95, 0.5, 0.2]}><cylinderGeometry args={[0.015, 0.015, 1, 8]} /><meshStandardMaterial color="#c9ced6" metalness={0.8} /></mesh>
    <mesh position={[1.08, 0.88, 0.2]}><planeGeometry args={[0.26, 0.16]} /><meshStandardMaterial color="#5ad1ff" side={THREE.DoubleSide} /></mesh>
  </group>
);
export const MemoryBubble: React.FC<{kind: 'house' | 'school'; t: number; lit?: number; sat?: number}> = ({kind, t, lit = 1, sat = 1}) => (
  <group>
    <group position={[0, -0.32, 0]} scale={0.32} rotation={[0, 0.5 + 0.15 * Math.sin(t * 0.6), 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[1.35, 40]} /><meshStandardMaterial color={sat > 0.5 ? '#6f9a55' : '#7d8a76'} roughness={0.95} /></mesh>
      {kind === 'house' ? <House lit={lit} /> : <School lit={lit} />}
      <pointLight position={[0, 1.2, 1]} intensity={1.2 * lit} distance={3} color="#ffd29a" />
    </group>
    <mesh>
      <sphereGeometry args={[0.62, 64, 48]} />
      <meshPhysicalMaterial color="#eaf6ff" roughness={0} metalness={0.1} iridescence={1} iridescenceIOR={1.3} iridescenceThicknessRange={[200, 600]} clearcoat={1} envMapIntensity={2.4} transparent opacity={0.22} depthWrite={false} />
    </mesh>
  </group>
);

// ================= المخ (نصفين بتلافيف + مخيخ + جذع)، مع مناطق الشم والذاكرة والمشاعر
const brainGeo = (side: 1 | -1) => {
  const g = new THREE.SphereGeometry(1, 160, 120);
  const n1 = noise3(11, 12, 2.2), n2 = noise3(12, 12, 3.1), n3 = noise3(13, 14, 9);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const base = new THREE.Color('#e9aaa2'), deep = new THREE.Color('#a85a5a');
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // تلافيف: خطوط ملتوية (بنستعمل ضجيج لتلويها)
    const f = Math.sin(9 * (z + 0.35 * n1(x, y, z) + 0.25 * y) + 4 * n2(x, y, z));
    const f2 = Math.sin(7 * (y + 0.4 * n2(z, x, y)) + 3 * n1(y, z, x));
    const groove = Math.min(1 - sm(0, 0.22, Math.abs(f)), 1) * 0.6 + (1 - sm(0, 0.2, Math.abs(f2))) * 0.4;
    const k = -0.05 * groove + 0.012 * n3(x, y, z);
    x *= 1 + k; y *= 1 + k; z *= 1 + k;
    // الوجه الداخلي مسطّح
    const inner = side * x < 0 ? side * x : 0;
    if (inner < -0.35) x = side * (-0.35 + (inner + 0.35) * 0.18);
    // تحت مسطّح شوي، والفص الصدغي نازل لقدّام
    if (y < -0.35) y = -0.35 + (y + 0.35) * 0.55;
    const temporal = sm(-0.1, -0.8, y) * sm(-0.2, 0.5, z) * sm(0.2, 0.9, side * x);
    y -= 0.12 * temporal;
    p.setXYZ(i, x * 0.58 + side * 0.31, y * 0.72, z * 1.0);
    const c = base.clone().lerp(deep, groove * 0.7);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
const cerebGeo = () => {
  const g = new THREE.SphereGeometry(1, 96, 64);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const base = new THREE.Color('#e3a09a'), deep = new THREE.Color('#9e5452');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = Math.abs(Math.sin(y * 22 + 0.6 * Math.sin(x * 4)));
    const k = -0.04 * (1 - sm(0, 0.3, f));
    p.setXYZ(i, x * 0.62 * (1 + k), y * 0.3 * (1 + k), z * 0.38 * (1 + k));
    const c = base.clone().lerp(deep, 1 - sm(0, 0.3, f));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};

/** مسارات الإشارة (بإحداثيات المخ) */
export const SMELL_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.12, -0.42, 1.05), new THREE.Vector3(0.12, -0.36, 0.75), new THREE.Vector3(0.28, -0.33, 0.4), new THREE.Vector3(0.38, -0.3, 0.18),
]);
export const MEM_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.38, -0.3, 0.18), new THREE.Vector3(0.42, -0.28, 0.0), new THREE.Vector3(0.4, -0.2, -0.22), new THREE.Vector3(0.32, -0.08, -0.42),
]);
export const HIPPO_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.4, -0.31, 0.12), new THREE.Vector3(0.43, -0.28, -0.05), new THREE.Vector3(0.4, -0.2, -0.25), new THREE.Vector3(0.3, -0.06, -0.4),
]);
export const AMYG_POS = new THREE.Vector3(0.38, -0.3, 0.2);
export const BULB_POS = new THREE.Vector3(0.12, -0.4, 0.85);

/**
 * op: شفافية القشرة (1 = معتم)، bulb/amyg/hippo: قوة توهج كل منطقة (0..1)
 */
export const Brain: React.FC<{op?: number; bulb?: number; amyg?: number; hippo?: number; links?: number; t?: number}> = ({op = 1, bulb = 0, amyg = 0, hippo = 0, links = 0, t = 0}) => {
  const L = useMemo(() => brainGeo(-1), []);
  const R = useMemo(() => brainGeo(1), []);
  const C = useMemo(() => cerebGeo(), []);
  const hippoGeo = useMemo(() => [1, -1].map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(HIPPO_PATH.points.map((v) => new THREE.Vector3(v.x * s, v.y, v.z))), 40, 0.045, 12, false)), []);
  const linkGeo = useMemo(() => [SMELL_PATH, MEM_PATH].map((c) => new THREE.TubeGeometry(c, 60, 0.012, 8, false)), []);
  const tr = op < 0.999;
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffd0c8'), clearcoat: 0.25}), []);
  mat.transparent = tr; mat.opacity = op; mat.depthWrite = !tr;
  const glowMat = (c: string, k: number) => <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.15 + 2.6 * k} roughness={0.4} toneMapped={false} />;
  return (
    <group>
      <mesh geometry={L} material={mat} castShadow={!tr} />
      <mesh geometry={R} material={mat} castShadow={!tr} />
      <mesh geometry={C} material={mat} position={[0, -0.36, -0.72]} rotation={[0.25, 0, 0]} />
      <mesh position={[0, -0.62, -0.42]} rotation={[0.5, 0, 0]}>
        <cylinderGeometry args={[0.12, 0.1, 0.55, 24]} />
        <meshPhysicalMaterial color="#d99890" roughness={0.6} transparent={tr} opacity={op} depthWrite={!tr} />
      </mesh>
      {/* البصلة الشمية (تحت الفص الأمامي) */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[BULB_POS.x * s, BULB_POS.y, BULB_POS.z]} rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.04, 0.22, 8, 16]} />
          {glowMat('#ff8a3d', bulb)}
        </mesh>
      ))}
      {/* اللوزة (مشاعر) والحُصين (ذاكرة) */}
      {[1, -1].map((s) => (
        <mesh key={'a' + s} position={[AMYG_POS.x * s, AMYG_POS.y, AMYG_POS.z]} scale={[0.07, 0.06, 0.09]}>
          <sphereGeometry args={[1, 24, 16]} />
          {glowMat('#ff4d5e', amyg)}
        </mesh>
      ))}
      {hippoGeo.map((g, i) => (
        <mesh key={'h' + i} geometry={g}>{glowMat('#5ad1ff', hippo)}</mesh>
      ))}
      {/* روابط الشم ← الذاكرة والمشاعر */}
      {links > 0 && [1, -1].map((s) => (
        <group key={'l' + s} scale={[s, 1, 1]}>
          {linkGeo.map((g, i) => (
            <mesh key={i} geometry={g}><meshBasicMaterial color={i ? '#5ad1ff' : '#ff8a3d'} transparent opacity={0.85 * links} toneMapped={false} /></mesh>
          ))}
          {[0, 1, 2].map((k) => {
            const u = ((t * 0.5 + k / 3) % 1);
            const c = (u < 0.5 ? SMELL_PATH : MEM_PATH).getPointAt((u % 0.5) * 2);
            return (
              <mesh key={'p' + k} position={c}><sphereGeometry args={[0.03, 12, 8]} /><meshBasicMaterial color="#fff4e0" transparent opacity={links} toneMapped={false} /></mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

// ================= راس زجاجي شفاف (منظر جانبي/ثلاثة أرباع)
export const GlassHead: React.FC<{op?: number}> = ({op = 1}) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 128, 96);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i);
      let x = dx * 0.82, y = dy * 1.0, z = dz * 1.05;
      if (dy < 0) {
        // الوجه والفك لتحت
        y = dy * (1.25 + 0.25 * sm(0, 1, dz));
        x *= 1 - 0.32 * sm(0, -1, dy);
        if (dz < 0) z *= 1 - 0.35 * sm(0, -1, dy);
      }
      // الأنف
      const nose = Math.exp(-((dx / 0.13) ** 2) - ((dy + 0.3) / 0.2) ** 2) * Math.max(0, dz);
      z += 0.32 * nose * (1 - sm(-0.15, -0.45, dy) * 0.4);
      // تجويف العيون
      const eye = Math.exp(-(((Math.abs(dx) - 0.32) / 0.12) ** 2) - ((dy + 0.02) / 0.1) ** 2) * Math.max(0, dz);
      z -= 0.06 * eye;
      // الشفايف والذقن
      z += 0.05 * Math.exp(-((dx / 0.2) ** 2) - ((dy + 0.62) / 0.08) ** 2) * Math.max(0, dz);
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geo} renderOrder={2}>
        <meshPhysicalMaterial color="#cfeaff" roughness={0.08} metalness={0} clearcoat={1} transparent opacity={0.22 * op} depthWrite={false} envMapIntensity={2.4} side={THREE.FrontSide} />
      </mesh>
      {/* الرقبة */}
      <mesh position={[0, -1.45, -0.25]} renderOrder={2}>
        <cylinderGeometry args={[0.42, 0.5, 0.9, 48, 1, true]} />
        <meshPhysicalMaterial color="#cfeaff" roughness={0.08} transparent opacity={0.12 * op} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};
/** نقطة رأس الأنف وفتحته (بإحداثيات الراس) */
export const NOSE_TIP = new THREE.Vector3(0, -0.3, 1.35);

// ================= جهاز الرنين المغناطيسي
export const Scanner: React.FC<{bed?: number; glowK?: number}> = ({bed = 0, glowK = 0}) => {
  const ring = useMemo(() => {
    const pts = [[0.85, -0.75], [1.75, -0.75], [1.85, -0.65], [1.85, 0.65], [1.75, 0.75], [0.85, 0.75], [0.8, 0.7], [0.8, -0.7]].map(([x, y]) => new THREE.Vector2(x, y));
    pts.push(pts[0].clone());
    const g = new THREE.LatheGeometry(pts, 96);
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={ring} castShadow receiveShadow>
        <meshPhysicalMaterial color="#eef2f7" roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.2} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.76]}>
        <torusGeometry args={[0.92, 0.02, 12, 96]} />
        <meshBasicMaterial color={new THREE.Color('#5ad1ff').multiplyScalar(0.6 + 1.6 * glowK)} toneMapped={false} />
      </mesh>
      {/* القاعدة */}
      <mesh position={[0, -1.7, 0]} castShadow receiveShadow><boxGeometry args={[2.6, 0.3, 1.6]} /><meshStandardMaterial color="#c9d1dd" roughness={0.5} /></mesh>
      {/* السرير */}
      <group position={[0, -0.55, 2.6 - 2.4 * bed]}>
        <mesh castShadow receiveShadow><boxGeometry args={[0.8, 0.12, 3.2]} /><meshPhysicalMaterial color="#f5f7fa" roughness={0.35} clearcoat={0.5} /></mesh>
        <mesh position={[0, 0.1, 1.2]}><boxGeometry args={[0.5, 0.08, 0.4]} /><meshStandardMaterial color="#5ad1ff" roughness={0.6} /></mesh>
      </group>
      <mesh position={[0, -1.15, 2.6]}><boxGeometry args={[0.6, 1.1, 0.6]} /><meshStandardMaterial color="#c9d1dd" roughness={0.5} /></mesh>
    </group>
  );
};

/** برواز صورة فيه رسمة بيت الجدة */
export const PhotoFrame: React.FC = () => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 400;
    const g = c.getContext('2d')!;
    const sky = g.createLinearGradient(0, 0, 0, 400);
    sky.addColorStop(0, '#f6d7a8'); sky.addColorStop(1, '#e9b77d');
    g.fillStyle = sky; g.fillRect(0, 0, 512, 400);
    g.fillStyle = '#7e9a5a'; g.fillRect(0, 300, 512, 100);
    g.fillStyle = '#f1e2c6'; g.fillRect(150, 170, 220, 140);
    g.fillStyle = '#9b3b2c'; g.beginPath(); g.moveTo(130, 175); g.lineTo(260, 90); g.lineTo(390, 175); g.fill();
    g.fillStyle = '#ffcf7a'; g.fillRect(185, 205, 45, 40); g.fillRect(290, 205, 45, 40);
    g.fillStyle = '#6b4630'; g.fillRect(242, 240, 38, 70);
    g.fillStyle = '#5f8f4a'; g.beginPath(); g.arc(90, 230, 50, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(80,50,30,0.18)'; g.fillRect(0, 0, 512, 400);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <group>
      <mesh castShadow><boxGeometry args={[1.5, 1.22, 0.08]} /><meshStandardMaterial color="#8a5a34" roughness={0.5} metalness={0.2} /></mesh>
      <mesh position={[0, 0, 0.045]}><planeGeometry args={[1.28, 1.0]} /><meshStandardMaterial map={tex} roughness={0.35} /></mesh>
    </group>
  );
};

/** أرضية ناعمة لامعة (للمشاهد اللي مش بالمخ) */
export const Floor: React.FC<{y?: number; color?: string}> = ({y = -1.2, color = '#1a2334'}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
    <circleGeometry args={[40, 64]} />
    <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.3} />
  </mesh>
);
