import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {RoundedBox} from '@react-three/drei';
import {BRAND, clamp, ease, lerp, rng} from '../../lib/anim';
import {cloudPuff} from '../../three/textures';
import {useLabel} from '../../three/common';

const sm = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };

/* ================= شجرة القهوة (برية) ================= */
type Leaf = {p: THREE.Vector3; q: THREE.Quaternion; s: number; at: number};
type Cherry = {p: THREE.Vector3; s: number; at: number};
type Branch = {curve: THREE.QuadraticBezierCurve3; at: number; r: number};

const buildTree = () => {
  const r = rng(21);
  const branches: Branch[] = [];
  const leaves: Leaf[] = [];
  const cherries: Cherry[] = [];
  const tiers = 9;
  for (let i = 0; i < tiers; i++) {
    const h = 0.22 + (i / (tiers - 1)) * 0.72;
    const nb = 2 + (i % 2);
    for (let b = 0; b < nb; b++) {
      const a = i * 2.39996 + (b / nb) * Math.PI * 2 + r() * 0.3;
      const len = 0.46 * (1 - (h - 0.2) * 0.62) * (0.85 + r() * 0.3);
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const p0 = new THREE.Vector3(0, h, 0);
      const p1 = p0.clone().addScaledVector(dir, len * 0.5).add(new THREE.Vector3(0, 0.08, 0));
      const p2 = p0.clone().addScaledVector(dir, len).add(new THREE.Vector3(0, -0.05 - len * 0.12, 0));
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
      const at = 0.15 + (i / tiers) * 0.55 + r() * 0.05;
      branches.push({curve, at, r: 0.011 * (1 - h * 0.4)});
      // ورق بأزواج على طول الغصن
      const nl = 7;
      for (let k = 1; k <= nl; k++) {
        const u = k / (nl + 0.6);
        const pt = curve.getPoint(u), tg = curve.getTangent(u).normalize();
        const side = new THREE.Vector3().crossVectors(tg, new THREE.Vector3(0, 1, 0)).normalize();
        [-1, 1].forEach((sgn) => {
          const ld = side.clone().multiplyScalar(sgn).add(tg.clone().multiplyScalar(0.35)).add(new THREE.Vector3(0, -0.25, 0)).normalize();
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), ld);
          q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sgn * 0.4 + (r() - 0.5) * 0.4));
          const s = (0.75 + r() * 0.35) * (1 - u * 0.35);
          leaves.push({p: pt.clone().addScaledVector(ld, 0.05 * s), q, s, at: at + 0.1 + u * 0.18 + r() * 0.05});
        });
        // عناقيد حبات حمرا بعقد الغصن
        if (k % 2 === 0 && k < nl) {
          const nc = 3 + Math.floor(r() * 4);
          for (let c = 0; c < nc; c++) {
            const off = new THREE.Vector3((r() - 0.5) * 0.035, -0.012 - r() * 0.02, (r() - 0.5) * 0.035);
            cherries.push({p: pt.clone().add(off), s: 0.014 + r() * 0.005, at: 0.62 + r() * 0.25});
          }
        }
      }
    }
  }
  return {branches, leaves, cherries};
};

const leafGeo = () => {
  const g = new THREE.SphereGeometry(1, 14, 8);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // ورقة رمح: عريضة بالنص، مدببة بالطرفين، مقوسة شوي
    const w = Math.cos((x * Math.PI) / 2) ** 0.8;
    pos.setXYZ(i, (x + 1) * 0.05, y * 0.004 + (x * x) * 0.006 - z * z * 0.01, z * 0.022 * w);
  }
  g.computeVertexNormals();
  return g;
};

export const CoffeeTree: React.FC<{grow: number; sway: number}> = ({grow, sway}) => {
  const tree = useMemo(buildTree, []);
  const lg = useMemo(leafGeo, []);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const cherRef = useRef<THREE.InstancedMesh>(null);
  const trunk = useMemo(() => {
    const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.01, 0.35, 0.005), new THREE.Vector3(-0.005, 0.7, 0), new THREE.Vector3(0, 1.0, 0)];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.028, 8, false);
  }, []);
  const branchGeos = useMemo(() => tree.branches.map((b) => new THREE.TubeGeometry(b.curve, 10, b.r, 6, false)), [tree]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const ch = useMemo(() => new THREE.Color(), []);
  useLayoutEffect(() => {
    const L = leafRef.current, C = cherRef.current;
    if (!L || !C) return;
    tree.leaves.forEach((l, i) => {
      const k = ease('back.out(1.6)')(clamp((grow - l.at) / 0.18));
      const q = l.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.08 * Math.sin(sway * 2 + i)));
      m.compose(l.p, q, new THREE.Vector3(l.s * k, l.s * k, l.s * k));
      L.setMatrixAt(i, m);
    });
    L.instanceMatrix.needsUpdate = true;
    tree.cherries.forEach((c, i) => {
      const k = ease('back.out(2)')(clamp((grow - c.at) / 0.12));
      m.compose(c.p, new THREE.Quaternion(), new THREE.Vector3(c.s * k, c.s * k * 1.1, c.s * k));
      C.setMatrixAt(i, m);
      // من أخضر لأحمر
      ch.set('#4f8a3a').lerp(new THREE.Color('#c41f2e'), sm((grow - c.at - 0.05) / 0.2));
      C.setColorAt(i, ch);
    });
    C.instanceMatrix.needsUpdate = true;
    if (C.instanceColor) C.instanceColor.needsUpdate = true;
  });
  const th = sm(grow / 0.35);
  return (
    <group>
      <mesh geometry={trunk} scale={[1, Math.max(0.001, th), 1]} castShadow>
        <meshStandardMaterial color="#6b5040" roughness={0.85} />
      </mesh>
      {tree.branches.map((b, i) => {
        const k = sm((grow - b.at) / 0.15);
        if (k < 0.01) return null;
        const o = b.curve.v0;
        return (
          <group key={i} position={o} scale={k}>
            <mesh geometry={branchGeos[i]} position={[-o.x, -o.y, -o.z]}>
              <meshStandardMaterial color="#5d4636" roughness={0.85} />
            </mesh>
          </group>
        );
      })}
      <instancedMesh ref={leafRef} args={[lg, undefined, tree.leaves.length]} castShadow>
        <meshPhysicalMaterial color="#2c6b3c" roughness={0.32} clearcoat={0.8} clearcoatRoughness={0.25} side={THREE.DoubleSide} emissive="#0d2a16" emissiveIntensity={0.4} />
      </instancedMesh>
      <instancedMesh ref={cherRef} args={[undefined, undefined, tree.cherries.length]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshPhysicalMaterial roughness={0.2} clearcoat={1} clearcoatRoughness={0.1} />
      </instancedMesh>
    </group>
  );
};

/* ================= حبة بن محمّصة ================= */
export const beanGeo = () => {
  const g = new THREE.SphereGeometry(1, 20, 14);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    x *= 1.0; z *= 0.72; y *= 0.55;
    if (y < 0) y *= 0.5; // الوجه المسطّح
    // الشق بنص الوجه المسطّح
    if (y < 0.05) { const g2 = Math.exp(-(z * z) / 0.008); y += g2 * 0.12 * (1 - Math.abs(x) ** 2); }
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
};

/** كومة حبات بن بتنزل وبتتكوّم (k: 0→1) */
export const BeanPile: React.FC<{k: number; n?: number; radius?: number; height?: number; size?: number}> = ({k, n = 320, radius = 0.55, height = 0.42, size = 0.032}) => {
  const geo = useMemo(beanGeo, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const beans = useMemo(() => {
    const r = rng(9);
    return Array.from({length: n}, (_, i) => {
      const u = i / n;
      const rr = radius * Math.sqrt(1 - u) * (0.92 + r() * 0.16);
      const a = r() * Math.PI * 2;
      const y = height * u ** 0.9 + size * 0.5;
      const rot = new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3);
      return {x: Math.cos(a) * rr * (1 - u * 0.2), z: Math.sin(a) * rr * (1 - u * 0.2), y, at: u * 0.8, rot, sx: 0.85 + r() * 0.3, drop: 1.2 + r() * 0.8};
    });
  }, [n, radius, height, size]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useLayoutEffect(() => {
    const M = ref.current;
    if (!M) return;
    beans.forEach((b, i) => {
      const f = clamp((k - b.at) / 0.18);
      const fall = 1 - ease('bounce.out')(f);
      const s = f > 0 ? size * b.sx : 0.0001;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b.rot.x + fall * 3, b.rot.y, b.rot.z + fall * 2));
      m.compose(new THREE.Vector3(b.x, b.y + fall * b.drop, b.z), q, new THREE.Vector3(s, s, s));
      M.setMatrixAt(i, m);
    });
    M.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]} castShadow receiveShadow>
      <meshPhysicalMaterial color="#4a2614" roughness={0.38} clearcoat={0.6} clearcoatRoughness={0.3} sheen={0.3} sheenColor="#a0603a" />
    </instancedMesh>
  );
};

/* ================= كيس خيش "10 KG" ================= */
const sackTex = () => {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#b08a5c'; g.fillRect(0, 0, S, S);
  // نسيج الخيش
  for (let y = 0; y < S; y += 6) { g.fillStyle = y % 12 ? 'rgba(80,55,30,0.18)' : 'rgba(230,200,150,0.14)'; g.fillRect(0, y, S, 3); }
  for (let x = 0; x < S; x += 6) { g.fillStyle = x % 12 ? 'rgba(80,55,30,0.16)' : 'rgba(230,200,150,0.12)'; g.fillRect(x, 0, 3, S); }
  const r = rng(4);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(60,40,20,${0.05 + r() * 0.08})`; g.fillRect(r() * S, r() * S, 2 + r() * 6, 1 + r() * 2); }
  // ختم
  g.fillStyle = 'rgba(40,24,14,0.86)';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 210px Cairo, sans-serif';
  g.fillText('10 KG', S / 2, S * 0.56);
  g.font = '800 70px Cairo, sans-serif';
  g.fillText('COFFEE', S / 2, S * 0.36);
  g.strokeStyle = 'rgba(40,24,14,0.8)'; g.lineWidth = 12;
  g.strokeRect(S * 0.16, S * 0.26, S * 0.68, S * 0.46);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export const Sack: React.FC<{squash?: number}> = ({squash = 0}) => {
  const tex = useMemo(sackTex, []);
  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(1, 1.3, 0.7, 16, 20, 12);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const yy = (y + 0.65) / 1.3; // 0 تحت → 1 فوق
      const bulge = 1 + 0.22 * Math.sin(Math.PI * Math.min(1, yy * 1.1));
      const neck = yy > 0.82 ? 1 - (yy - 0.82) * 3.2 : 1;
      x *= bulge * neck; z *= bulge * neck * (1 - 0.15 * yy);
      // زوايا مدورة
      const rr = Math.hypot(x / 0.6, z / 0.45);
      if (rr > 1) { x /= rr ** 0.35; z /= rr ** 0.35; }
      if (yy < 0.05) y = -0.65 + (y + 0.65) * 0.4;
      pos.setXYZ(i, x, y + 0.65, z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group scale={[1 + squash * 0.18, 1 - squash * 0.2, 1 + squash * 0.18]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial map={tex} roughness={0.95} bumpMap={tex} bumpScale={0.8} />
      </mesh>
      {/* الرباط */}
      <mesh position={[0, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.16, 0.035, 8, 24]} />
        <meshStandardMaterial color="#6a4a2a" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.33, 0]}>
        <coneGeometry args={[0.2, 0.28, 12, 1, true]} />
        <meshStandardMaterial map={tex} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/* ================= إشارة ✕ حمرا ================= */
export const XMark: React.FC<{k: number; op?: number}> = ({k, op = 1}) => {
  if (k < 0.01 || op < 0.01) return null;
  const s = ease('back.out(2.2)')(k);
  const col = new THREE.Color(BRAND.red).multiplyScalar(1.6);
  return (
    <group scale={s}>
      {[1, -1].map((d) => (
        <group key={d} rotation={[0, 0, (d * Math.PI) / 4]}>
          <RoundedBox args={[1.25, 0.24, 0.12]} radius={0.1} smoothness={3}>
            <meshBasicMaterial color={col} transparent opacity={op} toneMapped={false} />
          </RoundedBox>
          <RoundedBox args={[1.4, 0.4, 0.06]} radius={0.18} smoothness={3} position={[0, 0, -0.05]}>
            <meshBasicMaterial color="#05080e" transparent opacity={0.55 * op} />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
};

/* ================= كرت كلمة ================= */
export const WordCard: React.FC<{text: string; edge?: string; op?: number; glowK?: number; w?: number; color?: string; size?: number}> = ({text, edge = BRAND.cyan, op = 1, glowK = 0, w = 2.2, color = '#ffffff', size = 104}) => {
  const cw = Math.round(256 * Math.max(2, w));
  const tex = useLabel(text, {size, color, weight: 900, w: cw, h: 240});
  if (op < 0.01) return null;
  const e = new THREE.Color(edge);
  const h = 0.95;
  return (
    <group>
      <RoundedBox args={[w, h, 0.14]} radius={0.16} smoothness={4}>
        <meshPhysicalMaterial color="#121c30" roughness={0.3} metalness={0.15} clearcoat={1} emissive={e} emissiveIntensity={0.1 + glowK * 0.5} transparent opacity={op} />
      </RoundedBox>
      <mesh position={[0, 0, 0.08]}>
        <planeGeometry args={[w * 0.96, (w * 0.96 * 240) / cw]} />
        <meshBasicMaterial map={tex} transparent opacity={op} toneMapped={false} depthWrite={false} />
      </mesh>
      <RoundedBox args={[w + 0.09, h + 0.09, 0.08]} radius={0.2} smoothness={4} position={[0, 0, -0.04]}>
        <meshBasicMaterial color={e.clone().multiplyScalar(1.4 + glowK)} transparent opacity={op * (0.6 + 0.4 * glowK)} toneMapped={false} />
      </RoundedBox>
    </group>
  );
};

/* ================= غبرة نزول الكيس ================= */
export const DustPuff: React.FC<{k: number; n?: number}> = ({k, n = 10}) => {
  const texs = useMemo(() => [cloudPuff(3), cloudPuff(6)], []);
  const ps = useMemo(() => { const r = rng(12); return Array.from({length: n}, (_, i) => ({a: (i / n) * Math.PI * 2 + r() * 0.4, s: 0.6 + r() * 0.6})); }, [n]);
  if (k <= 0 || k >= 1) return null;
  return (
    <>
      {ps.map((p, i) => {
        const d = ease('expo.out')(k) * 0.6;
        const sc = (0.25 + k * 0.5) * p.s;
        return (
          <sprite key={i} position={[Math.cos(p.a) * d, 0.08 + k * 0.12, Math.sin(p.a) * d]} scale={[sc, sc, 1]}>
            <spriteMaterial map={texs[i % 2]} color="#d8c3a2" transparent opacity={0.4 * (1 - k)} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/* ================= شوال قهوة خيش (مفتوح من فوق) ================= */
const burlapTex = () => {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#b48d5e'; g.fillRect(0, 0, S, S);
  const r = rng(31);
  // خيوط منسوجة
  for (let y = 0; y < S; y += 5) { g.fillStyle = `rgba(${y % 10 ? '70,48,26' : '235,205,155'},${0.16 + r() * 0.06})`; g.fillRect(0, y, S, 2.5); }
  for (let x = 0; x < S; x += 5) { g.fillStyle = `rgba(${x % 10 ? '70,48,26' : '235,205,155'},${0.13 + r() * 0.06})`; g.fillRect(x, 0, 2.5, S); }
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(55,36,18,${0.05 + r() * 0.1})`; g.fillRect(r() * S, r() * S, 1 + r() * 7, 1 + r() * 2); }
  // ختم مطبوع (بنص الوجه الأمامي: u≈0.25)
  g.save();
  g.translate(S * 0.25, S * 0.52);
  g.fillStyle = 'rgba(48,28,14,0.82)';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 120px Cairo, sans-serif';
  g.fillText('10 KG', 0, 40);
  g.font = '800 54px Cairo, sans-serif';
  g.fillText('COFFEE', 0, -70);
  g.beginPath(); g.ellipse(0, -10, 210, 150, 0, 0, Math.PI * 2); g.lineWidth = 9; g.strokeStyle = 'rgba(48,28,14,0.75)'; g.stroke();
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  return t;
};

/** شوال طوله ~1.3 وحدة، مفتوح من فوق، فيه بن */
export const CoffeeSack: React.FC<{squash?: number}> = ({squash = 0}) => {
  const tex = useMemo(burlapTex, []);
  const body = useMemo(() => {
    const prof: THREE.Vector2[] = [];
    const N = 34;
    for (let i = 0; i <= N; i++) {
      const y = (i / N) * 1.3;
      // شوال: قاع مدوّر، بطن ممتلي، وبيضيق شوي لفوق
      const belly = 0.4 + 0.07 * Math.sin(Math.PI * Math.min(1, y / 1.15)) - (y > 1.05 ? (y - 1.05) * 0.35 : 0);
      const bottom = y < 0.1 ? Math.sqrt(y / 0.1) : 1;
      prof.push(new THREE.Vector2(Math.max(0.001, belly * bottom), y));
    }
    const g = new THREE.LatheGeometry(prof, 64, -Math.PI / 2);
    // تجعيد طبيعي + تفلطح (الشوال مش اسطوانة)
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const wr = 1 + 0.035 * Math.sin(a * 7 + y * 9) * Math.sin(y * 13 + a * 2) + 0.025 * Math.sin(a * 13 - y * 21);
      pos.setXYZ(i, x * wr * 1.08, y, z * wr * 0.78);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group scale={[1 + squash * 0.12, 1 - squash * 0.14, 1 + squash * 0.12]}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial map={tex} bumpMap={tex} bumpScale={1.2} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      {/* الحافة الملفوفة */}
      <mesh position={[0, 1.29, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.08, 0.78, 1]}>
        <torusGeometry args={[0.385, 0.05, 10, 48]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {/* بن جوا الفتحة */}
      <mesh position={[0, 1.27, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.08, 0.78, 1]}>
        <circleGeometry args={[0.39, 40]} />
        <meshStandardMaterial color="#3a1d0e" roughness={0.55} />
      </mesh>
      <BeanCap />
    </group>
  );
};

/** حبات بن فوق سطح البن بالشوال (تفاصيل) */
const BeanCap: React.FC = () => {
  const geo = useMemo(beanGeo, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 240;
  useLayoutEffect(() => {
    const M = ref.current;
    if (!M) return;
    const r = rng(77), m = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      // توزيع متساوي (دوار عباد الشمس) + قبة خفيفة = سطح ممتلي بدون فراغات
      const u = (i + 0.5) / N, rr = Math.sqrt(u) * 0.37, a = i * 2.39996;
      const y = 1.275 + 0.05 * (1 - u) + r() * 0.012;
      m.compose(new THREE.Vector3(Math.cos(a) * rr * 1.08, y, Math.sin(a) * rr * 0.78), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(0.034, 0.034, 0.034));
      M.setMatrixAt(i, m);
    }
    M.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, N]}>
      <meshPhysicalMaterial color="#4a2614" roughness={0.38} clearcoat={0.6} />
    </instancedMesh>
  );
};

/** كم حبة صغيرة بتنط من فم الشوال لحظة ما يقعد (k: 0→1)، بوحدات الشوال */
export const HopBeans: React.FC<{k: number; top: number; n?: number}> = ({k, top, n = 9}) => {
  const geo = useMemo(beanGeo, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const bs = useMemo(() => { const r = rng(5); return Array.from({length: n}, (_, i) => ({a: (i / n) * Math.PI * 2 + r() * 0.5, d: 0.62 + r() * 0.35, h: 0.35 + r() * 0.25, at: r() * 0.25, rot: new THREE.Euler(r() * 6, r() * 6, r() * 6)})); }, [n]);
  useLayoutEffect(() => {
    const M = ref.current;
    if (!M) return;
    const m = new THREE.Matrix4();
    bs.forEach((b, i) => {
      const u = clamp((k - b.at) / 0.6);
      if (u <= 0) { m.makeScale(0, 0, 0); M.setMatrixAt(i, m); return; }
      const e = ease('power1.out')(u);
      const rr = 0.2 + (b.d - 0.2) * e;
      // قوس: بتطلع من فوق وبتنزل عالأرض جنب الشوال
      const y = lerp(top, 0.03, ease('power2.in')(u)) + Math.sin(Math.PI * u) * b.h;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b.rot.x + u * 5, b.rot.y, b.rot.z + u * 3));
      m.compose(new THREE.Vector3(Math.cos(b.a) * rr * 1.1, y, Math.sin(b.a) * rr * 0.9), q, new THREE.Vector3(0.034, 0.034, 0.034));
      M.setMatrixAt(i, m);
    });
    M.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]} castShadow>
      <meshPhysicalMaterial color="#4a2614" roughness={0.38} clearcoat={0.6} />
    </instancedMesh>
  );
};

/**
 * حبات بتنكب من فم الشوال (mouth) وبتتكوّم قدامه.
 * spill: 0→1 تقدّم الانكباب. كل حبة بتطلع بوقتها وبتمشي بقوس ناعم.
 */
export const SpillBeans: React.FC<{spill: number; mouth: THREE.Vector3; out: THREE.Vector3; n?: number; size?: number}> = ({spill, mouth, out, n = 220, size = 0.05}) => {
  const geo = useMemo(beanGeo, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const beans = useMemo(() => {
    const r = rng(19);
    return Array.from({length: n}, (_, i) => {
      const u = i / n;
      const a = (r() - 0.5) * 2.2, d = 0.1 + Math.sqrt(r()) * 0.36 * (0.5 + u * 0.6);
      const h = Math.max(0, 0.16 * (1 - d / 0.75)) * (1 - u * 0.3) + r() * 0.03;
      return {at: u * 0.75, a, d, h, rot: new THREE.Euler(r() * 6, r() * 6, r() * 6), spin: 4 + r() * 6, s: 0.85 + r() * 0.3, jit: (r() - 0.5) * 0.08};
    });
  }, [n]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useLayoutEffect(() => {
    const M = ref.current;
    if (!M) return;
    const side = new THREE.Vector3(-out.z, 0, out.x);
    beans.forEach((b, i) => {
      const u = ease('power1.inOut')(clamp((spill - b.at) / 0.22));
      if (u <= 0) { m.makeScale(0, 0, 0); M.setMatrixAt(i, m); return; }
      const target = new THREE.Vector3(mouth.x, 0, mouth.z).addScaledVector(out, b.d * Math.cos(b.a * 0.5)).addScaledVector(side, b.d * Math.sin(b.a * 0.5) + b.jit);
      target.y = size * 0.45 + b.h;
      const p = mouth.clone().lerp(target, u);
      p.y += Math.sin(Math.PI * u) * 0.12 - (1 - u) * 0.02;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b.rot.x + (1 - u) * b.spin, b.rot.y, b.rot.z + (1 - u) * b.spin * 0.7));
      const s = size * b.s * Math.min(1, u * 4);
      m.compose(p, q, new THREE.Vector3(s, s, s));
      M.setMatrixAt(i, m);
    });
    M.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]} castShadow>
      <meshPhysicalMaterial color="#4a2614" roughness={0.38} clearcoat={0.6} clearcoatRoughness={0.3} sheen={0.3} sheenColor="#a0603a" />
    </instancedMesh>
  );
};

export {lerp};
