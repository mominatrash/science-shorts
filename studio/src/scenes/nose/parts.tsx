import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {clamp, lerp, rng} from '../../lib/anim';
import {glow} from '../../three/textures';

/*
 * حلقة 26 — كيف أنفك يشم؟  القطع المشتركة بين المشاهد.
 */

export const sm = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/* ---------- InstancedMesh بيتحدّث كل فريم (بدون useFrame) ---------- */

type Fill = (i: number, m: THREE.Matrix4, c: THREE.Color) => boolean | void;
export const Inst: React.FC<{
  count: number; geo: THREE.BufferGeometry; fill: Fill; children: React.ReactNode; castShadow?: boolean; colors?: boolean; renderOrder?: number;
}> = ({count, geo, fill, children, castShadow, colors, renderOrder}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const c = useMemo(() => new THREE.Color(), []);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    for (let i = 0; i < count; i++) {
      c.set('#ffffff');
      const hide = fill(i, m, c) === false;
      if (hide) m.makeScale(0, 0, 0);
      im.setMatrixAt(i, m);
      if (colors) im.setColorAt(i, c);
    }
    im.instanceMatrix.needsUpdate = true;
    if (colors && im.instanceColor) im.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} castShadow={castShadow} frustumCulled={false} renderOrder={renderOrder}>
      {children}
    </instancedMesh>
  );
};

/* ---------- جزيء (كرات وعصي) ---------- */

const ATOM = {C: '#3b3f47', O: '#e2453c', N: '#3d7bff', H: '#f2f2f2', S: '#f5c542'};
type Atom = {p: THREE.Vector3; e: keyof typeof ATOM};
/** جزيء عشوائي بس حتمي: سلسلة/حلقة صغيرة من كربون مع أكسجين/نيتروجين وهيدروجين */
export const moleculeSpec = (seed: number) => {
  const q = rng(seed * 97 + 13);
  const atoms: Atom[] = [];
  const bonds: [number, number][] = [];
  const ring = q() < 0.5;
  const n = ring ? 5 + Math.floor(q() * 2) : 3 + Math.floor(q() * 3);
  for (let i = 0; i < n; i++) {
    const p = ring
      ? new THREE.Vector3(Math.cos((i / n) * Math.PI * 2) * 0.55, Math.sin((i / n) * Math.PI * 2) * 0.55, 0)
      : new THREE.Vector3((i - (n - 1) / 2) * 0.6, (i % 2 ? 0.3 : -0.3), 0);
    atoms.push({p, e: i === 0 && ring ? 'N' : 'C'});
    if (i > 0) bonds.push([i - 1, i]);
  }
  if (ring) bonds.push([n - 1, 0]);
  // مجموعات جانبية
  const heavy = atoms.length;
  for (let i = 0; i < heavy; i++) {
    const out = atoms[i].p.clone().setZ(0).normalize();
    if (!ring) out.set(0, atoms[i].p.y > 0 ? 1 : -1, 0);
    const r = q();
    if (r < 0.3 && i % 2 === 0) {
      atoms.push({p: atoms[i].p.clone().addScaledVector(out, 0.62), e: 'O'});
      bonds.push([i, atoms.length - 1]);
    } else {
      const tilt = new THREE.Vector3(0, 0, r < 0.6 ? 0.5 : -0.5);
      atoms.push({p: atoms[i].p.clone().addScaledVector(out, 0.45).add(tilt.multiplyScalar(0.6)), e: 'H'});
      bonds.push([i, atoms.length - 1]);
    }
  }
  return {atoms, bonds};
};

export const Molecule: React.FC<{seed: number; glowK?: number; tint?: string}> = ({seed, glowK = 0, tint}) => {
  const {atoms, bonds} = useMemo(() => moleculeSpec(seed), [seed]);
  return (
    <group>
      {atoms.map((a, i) => (
        <mesh key={i} position={a.p}>
          <sphereGeometry args={[a.e === 'H' ? 0.16 : 0.26, 20, 14]} />
          <meshPhysicalMaterial color={tint && a.e === 'C' ? tint : ATOM[a.e]} roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.2}
            emissive={tint ?? '#ff8a3d'} emissiveIntensity={glowK * 0.9} />
        </mesh>
      ))}
      {bonds.map(([i, j], k) => {
        const a = atoms[i].p, b = atoms[j].p;
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const dir = b.clone().sub(a);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        return (
          <mesh key={'b' + k} position={mid} quaternion={q}>
            <cylinderGeometry args={[0.07, 0.07, dir.length(), 10]} />
            <meshStandardMaterial color="#c9ced6" roughness={0.35} metalness={0.2} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------- رغيف خبز ---------- */

const noise = (seed: number, n = 10) => {
  const q = rng(seed);
  const ws = Array.from({length: n}, () => ({k: new THREE.Vector3(q() - 0.5, q() - 0.5, q() - 0.5).normalize().multiplyScalar(2 + q() * 9), ph: q() * 6.28, a: 0.4 + q()}));
  return (x: number, y: number, z: number) => ws.reduce((s, w) => s + w.a * Math.sin(w.k.x * x + w.k.y * y + w.k.z * z + w.ph), 0) / n;
};

/** رغيف بقشرة محمّصة وشقوق (scoring) — وحدة = 10 سم تقريباً */
export const Bread: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 160, 100);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const n1 = noise(3, 14), n2 = noise(9, 18);
    const crust = new THREE.Color('#7e4520'), dark = new THREE.Color('#3f1f0e'), light = new THREE.Color('#c08a52'), inner = new THREE.Color('#efd6a8'), flour = new THREE.Color('#efe6d6');
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // شكل باتارد: طويل ومسطح من تحت
      x *= 1.9; z *= 0.95;
      y = y < 0 ? y * 0.28 : y * 0.78;
      // شقوق مايلة على الظهر
      const u = x * 0.95 + z * 0.55;
      const cut = Math.max(0, 1 - Math.abs(((u + 10) % 1.05) - 0.52) / 0.13) * sm(0.35, 0.7, p.getY(i)) * sm(1.75, 1.2, Math.abs(x));
      y -= cut * 0.11;
      const bump = 0.03 * n1(x, y, z) + 0.012 * n2(x * 3, y * 3, z * 3);
      const nrm = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      x += nrm.x * bump; y += nrm.y * bump; z += nrm.z * bump;
      p.setXYZ(i, x, y, z);
      const top = sm(-0.05, 0.6, p.getY(i));
      const c = crust.clone().lerp(dark, clamp(0.25 * top + 0.5 * n2(x * 2, y * 2, z * 2) + 0.1)).lerp(light, clamp(0.35 * (1 - top)));
      c.lerp(inner, cut * 0.75);
      const fl = clamp((n2(x * 16, y * 16, z * 16) - 0.2) * 5) * top * sm(0.2, 0.6, n1(x * 2, y * 2, z * 2) + 0.5);
      c.lerp(flour, fl * 0.0);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} castShadow receiveShadow position={[0, 0.28, 0]}>
      <meshStandardMaterial vertexColors roughness={0.9} envMapIntensity={0.45} />
    </mesh>
  );
};

/* ---------- تيار هوا (ذرات ماشية على مسار) ---------- */

export const AirStream: React.FC<{
  t: number; path: THREE.Curve<THREE.Vector3>; n?: number; seed?: number; speed?: number; spread?: number; size?: number;
  color?: [string, string]; op?: number; reveal?: number; density?: number;
}> = ({t, path, n = 60, seed = 1, speed = 0.35, spread = 0.06, size = 0.05, color = ['#eaf8ff', '#5ad1ff'], op = 1, reveal = 1, density = 1}) => {
  const tex = useMemo(() => glow(color[0], color[1]), [color]);
  const ds = useMemo(() => {
    const q = rng(seed);
    return Array.from({length: n}, () => ({u: q(), ox: (q() - 0.5) * 2, oy: (q() - 0.5) * 2, oz: (q() - 0.5) * 2, s: 0.6 + q() * 0.8, k: q()}));
  }, [n, seed]);
  if (op < 0.01) return null;
  return (
    <group>
      {ds.map((d, i) => {
        if (d.k > density) return null;
        const u = (d.u + t * speed) % 1;
        if (u > reveal) return null;
        const p = path.getPointAt(u);
        const fade = Math.sin(Math.PI * clamp(u * 1.0)) * op;
        return (
          <sprite key={i} position={[p.x + d.ox * spread, p.y + d.oy * spread, p.z + d.oz * spread]} scale={[size * d.s, size * d.s, 1]}>
            <spriteMaterial map={tex} transparent opacity={fade} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ---------- خلايا الشم (منظر قريب جوا سقف الأنف) ---------- */

/** ألوان الحساسات: لكل خلية نوع (درجة لون)، "400 نوع" */
export const receptorColor = (k: number) => new THREE.Color().setHSL((k * 0.61803) % 1, 0.85, 0.6);

export type Cell = {x: number; z: number; h: number; type: number; ph: number; tilt: number};
export const makeCells = (n: number, w: number, d: number, seed = 4): Cell[] => {
  const q = rng(seed);
  return Array.from({length: n}, () => ({x: (q() - 0.5) * w, z: (q() - 0.5) * d, h: 0.85 + q() * 0.3, type: Math.floor(q() * 400), ph: q() * 6.28, tilt: (q() - 0.5) * 0.25}));
};

/**
 * طبقة خلايا الشم: العظم المثقّب فوق (y=1.6)، جسم الخلية بالنص، والتغصّن نازل لطبقة المخاط (y=0)
 * والأهداب متدلية بالهوا تحت. axon: محور طالع لفوق عبر العظم.
 * typeK: قديش الألوان (أنواع الحساسات) ظاهرة. pulse(i): نبضة على الخلية i (0..1).
 */
export const OlfactoryLayer: React.FC<{
  t: number; cells: Cell[]; typeK?: number; pulse?: (i: number) => number; ciliaK?: number; boneOp?: number; mucusOp?: number;
}> = ({t, cells, typeK = 0, pulse = () => 0, ciliaK = 1, boneOp = 1, mucusOp = 1}) => {
  const N = cells.length;
  const soma = useMemo(() => {
    // جسم خلية بيضاوي مش كرة مثالية
    const g = new THREE.SphereGeometry(0.11, 28, 20);
    const p = g.attributes.position, nz = noise(55, 8);
    for (let i = 0; i < p.count; i++) {
      const f = 1 + 0.12 * nz(p.getX(i) * 18, p.getY(i) * 18, p.getZ(i) * 18);
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 1.45, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const rod = useMemo(() => new THREE.CylinderGeometry(0.022, 0.03, 1, 8, 1), []);
  const axon = useMemo(() => new THREE.CylinderGeometry(0.012, 0.012, 1, 6, 1), []);
  const knob = useMemo(() => new THREE.SphereGeometry(0.05, 14, 10), []);
  const CIL = 8;
  const cil = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.006, 0.004, 1, 5, 6);
    g.translate(0, -0.5, 0);
    return g;
  }, []);
  const tipG = useMemo(() => new THREE.SphereGeometry(0.014, 8, 6), []);
  const e = new THREE.Euler(), qq = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3();
  const base = new THREE.Color('#f0b2a5');
  const boneGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(14, 0.22, 9, 140, 1, 90);
    const p = g.attributes.position, nz = noise(21, 12);
    const col = new Float32Array(p.count * 3), a = new THREE.Color('#bfae92'), b = new THREE.Color('#5d4a3a');
    for (let i = 0; i < p.count; i++) {
      p.setY(i, p.getY(i) + 0.04 * nz(p.getX(i), 0, p.getZ(i)));
      const pore = clamp((Math.sin(p.getX(i) * 5.1) * Math.sin(p.getZ(i) * 4.3) + 0.35 * nz(p.getX(i) * 3, 1, p.getZ(i) * 3) - 0.55) * 3);
      const c = a.clone().lerp(b, pore);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      {/* العظم المثقّب (الصفيحة الغربالية) */}
      {boneOp > 0.01 && (
        <mesh geometry={boneGeo} position={[0, 1.75, 0]} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.9} transparent={boneOp < 1} opacity={boneOp} depthWrite={boneOp > 0.99} />
        </mesh>
      )}
      {/* جسم الخلية */}
      <Inst count={N} geo={soma} colors fill={(i, m, c) => {
        const k = cells[i], pl = pulse(i);
        const br = 1 + 0.06 * Math.sin(t * 2.2 + k.ph);
        m.compose(pv.set(k.x + 0.03 * Math.sin(t * 0.9 + k.ph), 0.95 * k.h, k.z), qq.setFromEuler(e.set(k.tilt, k.ph, -k.tilt)), s.setScalar((1 + 0.35 * pl) * br));
        c.copy(base).lerp(new THREE.Color('#d9867c'), (k.ph / 6.28) * 0.6).lerp(new THREE.Color('#ffd7a8'), pl);
      }}>
        <meshPhysicalMaterial roughness={0.3} sheen={0.9} sheenColor="#ffe0d6" clearcoat={0.6} clearcoatRoughness={0.25} transmission={0.25} thickness={0.2} />
      </Inst>
      {/* التغصّن نازل للمخاط */}
      <Inst count={N} geo={rod} fill={(i, m) => {
        const k = cells[i], h = 0.95 * k.h;
        m.compose(pv.set(k.x + 0.015 * Math.sin(t * 0.9 + k.ph), h / 2, k.z), qq.setFromEuler(e.set(k.tilt * 0.2, 0, k.tilt * 0.2 + 0.03 * Math.sin(t * 1.1 + k.ph))), s.set(0.8 + 0.4 * (k.ph / 6.28), h, 0.8 + 0.4 * (k.ph / 6.28)));
      }}>
        <meshPhysicalMaterial color="#e79c90" roughness={0.35} sheen={0.7} sheenColor="#ffd6cc" clearcoat={0.4} />
      </Inst>
      {/* المحور طالع لفوق عبر العظم */}
      <Inst count={N} geo={axon} colors fill={(i, m, c) => {
        const k = cells[i], y0 = 0.95 * k.h, y1 = 2.6;
        m.compose(pv.set(k.x + 0.03 * Math.sin(t * 0.9 + k.ph), (y0 + y1) / 2, k.z), qq.setFromEuler(e.set(0.04 * Math.sin(t * 0.7 + k.ph), 0, 0.05 * Math.sin(t * 0.8 + k.ph * 2))), s.set(1, y1 - y0, 1));
        c.set('#d98e86').lerp(new THREE.Color('#ffb067'), pulse(i));
      }}>
        <meshStandardMaterial roughness={0.6} emissive="#ff8a3d" emissiveIntensity={0.25} toneMapped={false} />
      </Inst>
      {/* الزرّ اللي بيطلع منه الأهداب */}
      <Inst count={N} geo={knob} fill={(i, m) => {
        const k = cells[i];
        m.compose(pv.set(k.x, 0.02, k.z), qq.identity(), s.setScalar(1));
      }}>
        <meshPhysicalMaterial color="#f2a99c" roughness={0.4} />
      </Inst>
      {/* الأهداب: متدلية بالهوا تحت، وبتتمايل */}
      <Inst count={N * CIL} geo={cil} fill={(j, m) => {
        const i = Math.floor(j / CIL), a = (j % CIL) / CIL, k = cells[i];
        const sway = 0.35 * Math.sin(t * 1.6 + k.ph + a * 4);
        m.compose(pv.set(k.x, 0.0, k.z), qq.setFromEuler(e.set(0.55 * Math.cos(a * 6.28) + sway * 0.3, a * 6.28, 0.55 * Math.sin(a * 6.28) + sway)), s.set(1, 0.55 * ciliaK, 1));
      }}>
        <meshPhysicalMaterial color="#f7c3b8" roughness={0.35} transparent opacity={0.9} />
      </Inst>
      {/* راس الأهداب: الحساس (لونه حسب نوع الخلية) */}
      <Inst count={N * CIL} geo={tipG} colors fill={(j, m, c) => {
        const i = Math.floor(j / CIL), a = (j % CIL) / CIL, k = cells[i];
        const sway = 0.35 * Math.sin(t * 1.6 + k.ph + a * 4);
        qq.setFromEuler(e.set(0.55 * Math.cos(a * 6.28) + sway * 0.3, a * 6.28, 0.55 * Math.sin(a * 6.28) + sway));
        pv.set(0, -0.55 * ciliaK, 0).applyQuaternion(qq).add(new THREE.Vector3(k.x, 0, k.z));
        const pl = pulse(i);
        m.compose(pv, qq.identity(), s.setScalar((0.6 + 1.6 * typeK + 1.2 * pl) * ciliaK));
        c.set('#ffe9e2').lerp(receptorColor(k.type), typeK).lerp(new THREE.Color('#ffffff'), pl * 0.4);
      }}>
        <meshStandardMaterial toneMapped={false} emissive="#ffffff" emissiveIntensity={0.05} />
      </Inst>
      {/* طبقة المخاط اللامعة */}
      {mucusOp > 0.01 && (
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[14, 9]} />
          <meshPhysicalMaterial color="#ffd9cc" roughness={0.05} transmission={0.6} thickness={0.2} transparent opacity={0.18 * mucusOp} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};

/* ---------- البصلة الشمية (فوق العظم) ---------- */

export const Bulb: React.FC<{k?: number; pattern?: number[]; patK?: number}> = ({k = 0, pattern = [], patK = 0}) => {
  const geo = useMemo(() => {
    const g = new THREE.CapsuleGeometry(0.38, 3.0, 16, 40);
    g.rotateZ(Math.PI / 2);
    const p = g.attributes.position, nz = noise(31, 10);
    for (let i = 0; i < p.count; i++) {
      const f = 1 + 0.06 * nz(p.getX(i), p.getY(i), p.getZ(i));
      p.setXYZ(i, p.getX(i), p.getY(i) * f * 0.75, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group position={[0, 3.1, -1.0]}>
      <mesh geometry={geo}>
        <meshPhysicalMaterial color="#e8a59b" roughness={0.5} sheen={0.6} sheenColor="#ffd0c8" emissive="#ff8a3d" emissiveIntensity={0.08 + 1.4 * k} />
      </mesh>
      {/* كبيبات (glomeruli): نقط بتضوي حسب النمط */}
      {pattern.map((on, i) => {
        const x = -1.7 + (i / (pattern.length - 1)) * 3.4;
        return (
          <mesh key={i} position={[x, -0.18, 0.3]}>
            <sphereGeometry args={[0.085, 14, 10]} />
            <meshStandardMaterial color={on ? receptorColor(i * 37) : '#b77a72'} emissive={on ? receptorColor(i * 37) : '#000000'} emissiveIntensity={on ? 2.2 * patK : 0} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------- مقطع عرضي بالأنف (من قدّام) ---------- */

const holePts = (sx: number) => {
  const pts: [number, number][] = [[0.18, -2.1], [1.5, -2.05], [1.95, -1.0], [1.85, 0.4], [1.3, 1.6], [0.7, 2.4], [0.18, 2.5]];
  return pts.map(([x, y]) => new THREE.Vector2(sx * x, y));
};

/** شكل التجويف: فتحتين بينهم حاجز، والقرينات (الأنسجة) طالعة من الجدار البرّاني — نسيج رطب وحي */
export const NasalSection: React.FC<{swellL: number; swellR: number; flowL?: number; flowR?: number; t: number}> = ({swellL, swellR, t}) => {
  const wall = useMemo(() => {
    // برا: شكل ناعم بيلف حوالين الفتحتين (مش مستطيل)
    const out = [[0, 3.35], [1.4, 3.0], [2.45, 1.9], [2.75, 0.2], [2.7, -1.6], [2.2, -2.75], [0.9, -3.0], [0, -2.95]];
    const o = [...out, ...out.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y));
    const s = new THREE.Shape(new THREE.SplineCurve([...o, o[0]]).getPoints(120));
    [1, -1].forEach((sx) => {
      const v = holePts(sx);
      s.holes.push(new THREE.Path(new THREE.SplineCurve([...v, v[0]]).getPoints(90)));
    });
    const g = new THREE.ExtrudeGeometry(s, {depth: 1.4, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 6, curveSegments: 60});
    g.translate(0, 0, -0.7);
    // سطح رطب متعرّج + ألوان (أحمر خفيف قرب الحواف، غضروف فاتح بالحاجز)
    const p = g.attributes.position, nz = noise(41, 16), nz2 = noise(43, 18);
    const col = new Float32Array(p.count * 3);
    const muc = new THREE.Color('#e9a597'), deep = new THREE.Color('#b9555a'), cart = new THREE.Color('#f1d3c4');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const d = 0.05 * nz(x * 1.6, y * 1.6, z) + 0.015 * nz2(x * 5, y * 5, z * 3);
      p.setXYZ(i, x + d, y + d * 0.6, z + d);
      const septum = sm(0.35, 0.05, Math.abs(x)) * sm(2.6, 1.8, Math.abs(y));
      const vein = clamp((nz2(x * 3.2, y * 3.2, z * 2) - 0.25) * 3);
      const c = muc.clone().lerp(deep, 0.45 * vein).lerp(cart, 0.6 * septum);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const turb = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 64, 40);
    const p = g.attributes.position, nz = noise(47, 14);
    for (let i = 0; i < p.count; i++) {
      const f = 1 + 0.07 * nz(p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2);
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const tissue = (sw: number) => new THREE.Color('#ee9d8e').lerp(new THREE.Color('#cf3f47'), sw);
  const T = [
    {y: 1.3, w: 0.55, h: 0.3},
    {y: 0.2, w: 0.85, h: 0.44},
    {y: -1.15, w: 0.95, h: 0.47},
  ];
  return (
    <group>
      {/* عمق الممر: جوا الأنف غامق ودافي */}
      <mesh position={[0, 0, -2.4]}>
        <planeGeometry args={[9, 9]} />
        <meshBasicMaterial color="#2a0f14" />
      </mesh>
      <mesh geometry={wall} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.32} sheen={0.7} sheenColor="#ffd6c8" clearcoat={0.7} clearcoatRoughness={0.25} />
      </mesh>
      {/* القرينات: لاصقة بالجدار البرّاني، وبتنتفخ لجوا الممر */}
      {[1, -1].map((side) => {
        const sw = side > 0 ? swellL : swellR;
        return T.map((k, i) => {
          const breathe = 1 + 0.025 * Math.sin(t * 2 + i + side);
          return (
            <mesh key={side + '' + i} geometry={turb} position={[side * (1.95 - k.w * lerp(0.45, 0.9, sw) * 0.85), k.y, 0.05]}
              scale={[k.w * lerp(0.55, 1.05, sw) * breathe, k.h * lerp(0.85, 1.15, sw), 0.78]} castShadow receiveShadow>
              <meshPhysicalMaterial color={tissue(sw)} roughness={0.28} sheen={0.8} sheenColor="#ffc9bd" clearcoat={0.8} clearcoatRoughness={0.2} />
            </mesh>
          );
        });
      })}
    </group>
  );
};

/* ---------- حقل عشب ليلي ---------- */

export const Grass: React.FC<{t: number; n?: number; w?: number; d?: number; seed?: number}> = ({t, n = 9000, w = 26, d = 20, seed = 5}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.035, 0.32, 1, 4);
    g.translate(0, 0.16, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 0.32;
      p.setX(i, p.getX(i) * (1 - y * 0.9));
      p.setZ(i, 0.05 * y * y);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const ds = useMemo(() => {
    const q = rng(seed);
    return Array.from({length: n}, () => ({x: (q() - 0.5) * w, z: (q() - 0.5) * d, r: q() * 6.28, h: 0.6 + q() * 0.9, ph: q() * 6.28, c: q()}));
  }, [n, w, d, seed]);
  const e = new THREE.Euler(), qq = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3();
  const c0 = new THREE.Color('#2f6a3c'), c1 = new THREE.Color('#6fae5c');
  return (
    <Inst count={n} geo={geo} colors fill={(i, m, c) => {
      const k = ds[i];
      m.compose(pv.set(k.x, 0, k.z), qq.setFromEuler(e.set(0.12 * Math.sin(t * 1.3 + k.ph + k.x * 0.3), k.r, 0.1 * Math.sin(t * 1.1 + k.ph))), s.set(1, k.h, 1));
      c.copy(c0).lerp(c1, k.c);
    }}>
      <meshStandardMaterial vertexColors={false} roughness={0.8} side={THREE.DoubleSide} />
    </Inst>
  );
};

/** خط على الأرض بيتكشّف (للخيط ولمسار المشي) */
export const GroundLine: React.FC<{curve: THREE.Curve<THREE.Vector3>; reveal: number; r?: number; color: string; emissive?: number; op?: number; seg?: number}> = ({curve, reveal, r = 0.03, color, emissive = 1.5, op = 1, seg = 400}) => {
  const geo = useMemo(() => new THREE.TubeGeometry(curve, seg, r, 8, false), [curve, r, seg]);
  useLayoutEffect(() => {
    const idx = geo.index!;
    geo.setDrawRange(0, Math.floor((idx.count / 6) * clamp(reveal)) * 6);
  });
  if (reveal <= 0.001 || op < 0.01) return null;
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissive} toneMapped={false} transparent={op < 1} opacity={op} />
    </mesh>
  );
};
