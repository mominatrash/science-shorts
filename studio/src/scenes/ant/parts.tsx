import React, {useMemo} from 'react';
import * as THREE from 'three';
import {rng} from '../../lib/anim';

const sm = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** جزء أسطواني مستدق بين نقطتين */
const UP = V(0, 1, 0);
const Seg: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r0: number; r1: number; mat: THREE.Material}> = ({a, b, r0, r1, mat}) => {
  const d = b.clone().sub(a);
  const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <group position={mid} quaternion={q}>
      <mesh material={mat} castShadow>
        <cylinderGeometry args={[r1, r0, L, 14, 1]} />
      </mesh>
      <mesh material={mat} position={[0, L / 2, 0]} castShadow><sphereGeometry args={[r1 * 0.98, 12, 8]} /></mesh>
    </group>
  );
};

/** كرة مشوّهة بلون متدرّج وتعرّجات خفيفة (للأجزاء الصلبة) */
const shellGeo = (rx: number, ry: number, rz: number, opts: {bands?: number; seed?: number; shape?: (x: number, y: number, z: number) => [number, number, number]} = {}) => {
  const g = new THREE.SphereGeometry(1, 72, 48);
  const p = g.attributes.position;
  const r = rng(opts.seed ?? 1);
  const ph = Array.from({length: 6}, () => r() * 6.28);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (opts.shape) [x, y, z] = opts.shape(x, y, z);
    let k = 1 + 0.012 * Math.sin(x * 23 + ph[0]) * Math.sin(y * 19 + ph[1]) * Math.sin(z * 21 + ph[2]);
    if (opts.bands) k -= 0.025 * Math.pow(Math.max(0, Math.cos(x * Math.PI * opts.bands)), 18);
    p.setXYZ(i, x * rx * k, y * ry * k, z * rz * k);
  }
  g.computeVertexNormals();
  return g;
};

export type AntPose = {
  t: number; // زمن المشي (للخطوات)
  walk?: number; // 0 واقفة، 1 ماشية
  jaw?: number; // فتحة الفكوك 0..1
  sag?: number; // تعب تحت الوزن (للنملة الكبيرة) 0..1
  xray?: number; // 0 عادي، 1 شفاف ومبيّن العضلات
  hiJaw?: number; hiChest?: number; hiLegs?: number; hiNeck?: number; // توهج الأجزاء
  load?: React.ReactNode; // الحمل (بإحداثيات الفكوك)
};

export const ANT_NECK = V(0.47, 0.44, 0);
export const ANT_JAW = V(1.0, 0.37, 0);
export const STRIDE = 0.13;
export const STEP_HZ = 1.6;

const LEGS: {hip: THREE.Vector3; foot: THREE.Vector3; grp: 0 | 1}[] = [];
[1, -1].forEach((s) => {
  LEGS.push({hip: V(0.33, 0.3, 0.07 * s), foot: V(0.62, 0, 0.44 * s), grp: s > 0 ? 0 : 1});
  LEGS.push({hip: V(0.18, 0.29, 0.08 * s), foot: V(0.14, 0, 0.52 * s), grp: s > 0 ? 1 : 0});
  LEGS.push({hip: V(0.03, 0.3, 0.08 * s), foot: V(-0.4, 0, 0.5 * s), grp: s > 0 ? 0 : 1});
});

/** نملة حقل واقعية: راس وصدر أحمر بني، وبطن غامق لامع. الطول ~1.75 وحدة، والأرض y=0 */
export const Ant: React.FC<AntPose> = ({t, walk = 0, jaw = 0.3, sag = 0, xray = 0, hiJaw = 0, hiChest = 0, hiLegs = 0, hiNeck = 0, load}) => {
  const geos = useMemo(() => ({
    gaster: shellGeo(0.38, 0.25, 0.26, {bands: 2.2, seed: 3, shape: (x, y, z) => [x, y - 0.12 * x * x, z]}),
    thorax: shellGeo(0.3, 0.115, 0.095, {seed: 5, shape: (x, y, z) => [x, y * (1 + 0.35 * sm(0.2, 1, x)) + 0.25 * sm(0.3, 1, x) * Math.max(0, y), z * (1 + 0.15 * sm(0.4, 1, x))]}),
    head: shellGeo(0.19, 0.16, 0.18, {seed: 7, shape: (x, y, z) => [x - 0.12 * Math.exp(-((z / 0.25) ** 2)) * sm(0, -1, x) * Math.max(0, y + 0.3), y, z]}),
    petiole: shellGeo(0.05, 0.11, 0.07, {seed: 9}),
  }), []);
  const mats = useMemo(() => {
    const red = new THREE.MeshPhysicalMaterial({color: '#8a3a1c', roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color('#ff9a6a')});
    const dark = new THREE.MeshPhysicalMaterial({color: '#1e130e', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15});
    const leg = new THREE.MeshPhysicalMaterial({color: '#5a2614', roughness: 0.45, clearcoat: 0.6});
    const eye = new THREE.MeshPhysicalMaterial({color: '#0a0a0c', roughness: 0.1, clearcoat: 1});
    const jawM = new THREE.MeshPhysicalMaterial({color: '#4a1e0e', roughness: 0.35, clearcoat: 0.8});
    const muscle = new THREE.MeshStandardMaterial({color: '#5ad1ff', emissive: '#5ad1ff', toneMapped: false});
    return {red, dark, leg, eye, jawM, muscle};
  }, []);
  // شفافية الأشعة
  const op = 1 - 0.72 * xray;
  [mats.red, mats.dark, mats.leg].forEach((m) => { m.transparent = xray > 0.01; m.opacity = op; m.depthWrite = xray < 0.01; });
  const hi = (m: THREE.MeshPhysicalMaterial, c: string, k: number) => { m.emissive.set(c); m.emissiveIntensity = 1.6 * k; };
  hi(mats.jawM, '#ff8a3d', hiJaw);
  hi(mats.leg, '#ff4d5e', hiLegs * 0.6);
  mats.muscle.emissiveIntensity = 0.4 + 2.2 * hiChest;
  mats.muscle.opacity = xray; mats.muscle.transparent = true;

  const bodyY = 0.04 * walk * Math.sin(t * STEP_HZ * Math.PI * 4) * 0.25 - 0.18 * sag;
  const ant = (a: number) => 0.07 * Math.sin(t * 2.3 + a * 2);

  // الرجلين: مشية ثلاثية (3 رجول بالأرض و3 بالهوا)
  const legs = LEGS.map((L, i) => {
    const ph = ((t * STEP_HZ + (L.grp ? 0.5 : 0)) % 1 + 1) % 1;
    let dx = 0, lift = 0;
    if (ph < 0.5) dx = STRIDE - (2 * STRIDE * ph) / 0.5;
    else { const u = (ph - 0.5) / 0.5; dx = -STRIDE + 2 * STRIDE * u; lift = 0.07 * Math.sin(Math.PI * u); }
    const s = Math.sign(L.foot.z);
    const spread = 1 + 0.35 * sag;
    const F = V(L.foot.x + dx * walk, lift * walk, L.foot.z * spread);
    const H = L.hip.clone().add(V(0, bodyY, 0));
    const K = H.clone().lerp(F, 0.42).add(V(0, 0.2 - 0.12 * sag, 0)).add(V(0, 0, 0.1 * s));
    const A = F.clone().lerp(K, 0.32).add(V(0, 0.02, 0));
    return {H, K, A, F, i};
  });

  const mandible = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.quadraticCurveTo(0.12, 0.05, 0.2, -0.04);
    sh.lineTo(0.17, -0.06);
    sh.quadraticCurveTo(0.1, -0.01, 0.0, -0.05);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: 0.025, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 16});
    g.translate(0, 0.02, -0.0125);
    return g;
  }, []);
  const ANT_BASE = V(0.77, 0.55, 0);
  const antGeo = useMemo(() => [1, -1].map((s) => {
    // نقاط بالنسبة لقاعدة القرن (بتطلع من الراس، كوع لفوق، وبعدين لقدّام)
    const pts = [V(0, 0, 0.05 * s), V(-0.06, 0.14, 0.12 * s), V(-0.09, 0.24, 0.17 * s), V(0.02, 0.32, 0.24 * s), V(0.18, 0.35, 0.3 * s), V(0.3, 0.31, 0.33 * s)];
    const c = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(c, 60, 0.014, 8, false);
  }), []);

  return (
    <group position={[0, bodyY, 0]}>
      {/* البطن */}
      <mesh geometry={geos.gaster} material={mats.dark} position={[-0.64, 0.36, 0]} rotation={[0, 0, 0.22]} castShadow />
      {/* الخصر */}
      <mesh geometry={geos.petiole} material={mats.red} position={[-0.17, 0.33, 0]} rotation={[0, 0, -0.15]} castShadow />
      <Seg a={V(-0.26, 0.33, 0)} b={V(-0.08, 0.33, 0)} r0={0.035} r1={0.035} mat={mats.red} />
      {/* الصدر */}
      <mesh geometry={geos.thorax} material={mats.red} position={[0.16, 0.37, 0]} rotation={[0, 0, 0.1]} castShadow />
      {/* عضلات الصدر (بتبين بالأشعة) */}
      {xray > 0.01 && (
        <group>
          {[[V(0.05, 0.36, 0.05), V(0.42, 0.44, 0.02)], [V(0.05, 0.36, -0.05), V(0.42, 0.44, -0.02)], [V(0.1, 0.42, 0), V(0.38, 0.48, 0)],
            [V(0.3, 0.38, 0.04), V(0.33, 0.3, 0.07)], [V(0.3, 0.38, -0.04), V(0.33, 0.3, -0.07)], [V(0.18, 0.38, 0.05), V(0.18, 0.29, 0.08)], [V(0.18, 0.38, -0.05), V(0.18, 0.29, -0.08)], [V(0.05, 0.38, 0.05), V(0.03, 0.3, 0.08)], [V(0.05, 0.38, -0.05), V(0.03, 0.3, -0.08)]].map(([a, b], i) => (
            <Seg key={i} a={a} b={b} r0={0.028} r1={0.02} mat={mats.muscle} />
          ))}
        </group>
      )}
      {/* الرقبة */}
      <Seg a={V(0.42, 0.42, 0)} b={V(0.54, 0.45, 0)} r0={0.045} r1={0.04} mat={mats.red} />
      {hiNeck > 0.01 && (
        <mesh position={ANT_NECK} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.075, 0.012, 12, 40]} />
          <meshBasicMaterial color={new THREE.Color('#ff4d5e').multiplyScalar(1 + 1.5 * hiNeck)} transparent opacity={hiNeck} toneMapped={false} />
        </mesh>
      )}
      {/* الراس */}
      <group position={[0.69, 0.46, 0]} rotation={[0, 0, -0.12]}>
        <mesh geometry={geos.head} material={mats.red} castShadow />
        {[1, -1].map((s) => (
          <mesh key={s} material={mats.eye} position={[0.03, 0.07, 0.15 * s]} scale={[0.055, 0.04, 0.03]}><sphereGeometry args={[1, 20, 14]} /></mesh>
        ))}
        {/* الحمل: عنقه بين طرفين الفكين */}
        {load && <group position={[0.325, -0.07, 0]}>{load}</group>}
        {/* الفكوك */}
        {[1, -1].map((s) => (
          <group key={'m' + s} position={[0.15, -0.08, 0.07 * s]} rotation={[0, s * (0.25 - 0.55 * (load ? -0.12 : jaw)), 0]}>
            <mesh geometry={mandible} material={mats.jawM} rotation={[Math.PI / 2, 0, 0]} scale={[1, s, 1]} castShadow />
          </group>
        ))}
      </group>
      {/* قرون الاستشعار */}
      {antGeo.map((g, i) => (
        <group key={'a' + i} position={ANT_BASE} rotation={[0.08 * Math.sin(t * 1.7 + i * 2), 0, ant(i)]}>
          <mesh geometry={g} material={mats.leg} castShadow />
          <mesh material={mats.leg} position={[0, 0, 0.05 * (i ? -1 : 1)]}><sphereGeometry args={[0.022, 12, 8]} /></mesh>
        </group>
      ))}
      {/* الرجول */}
      {legs.map((L) => (
        <group key={L.i}>
          <Seg a={L.H} b={L.K} r0={0.022} r1={0.017} mat={mats.leg} />
          <Seg a={L.K} b={L.A} r0={0.014} r1={0.011} mat={mats.leg} />
          <Seg a={L.A} b={L.F} r0={0.009} r1={0.006} mat={mats.leg} />
        </group>
      ))}
      {/* الحمل بين الفكوك */}
    </group>
  );
};

/** قطعة ورقة شجر (أكبر من النملة) */
export const LeafPiece: React.FC<{scale?: number}> = ({scale = 1}) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 512, 512);
    gr.addColorStop(0, '#6fae4a'); gr.addColorStop(1, '#3f7a2c');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(256, 20);
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = 220 + 18 * Math.sin(a * 7) + (i % 2 ? 6 : 0);
      g.lineTo(256 + Math.sin(a) * r * 0.8, 256 - Math.cos(a) * r);
    }
    g.closePath(); g.fill();
    g.save(); g.clip(); // العروق جوا الورقة بس
    g.strokeStyle = 'rgba(220,240,180,0.55)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(256, 470); g.lineTo(256, 50); g.stroke();
    g.lineWidth = 3;
    for (let k = 0; k < 7; k++) { const y = 420 - k * 55; g.beginPath(); g.moveTo(256, y); g.quadraticCurveTo(320, y - 30, 400, y - 70); g.moveTo(256, y); g.quadraticCurveTo(192, y - 30, 112, y - 70); g.stroke(); }
    g.restore();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 24, 24);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.12 * Math.sin(x * 2.5) * Math.cos(y * 1.8) + 0.08 * x * x); }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} scale={scale} castShadow receiveShadow>
      <meshPhysicalMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.55} sheen={0.5} sheenColor="#c8ff9a" />
    </mesh>
  );
};

/** أرض تراب ناعمة مع حصى صغيرة */
export const Soil: React.FC<{size?: number; seed?: number}> = ({size = 40, seed = 5}) => {
  const tex = useMemo(() => {
    const S = 1024, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    g.fillStyle = '#6b5440'; g.fillRect(0, 0, S, S);
    const r = rng(seed);
    for (let i = 0; i < 9000; i++) {
      const v = 70 + r() * 90;
      g.fillStyle = `rgba(${v + 30},${v + 10},${v - 15},${0.15 + r() * 0.3})`;
      g.beginPath(); g.arc(r() * S, r() * S, 0.6 + r() * 2.6, 0, Math.PI * 2); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(size / 6, size / 6);
    t.anisotropy = 8;
    return t;
  }, [size, seed]);
  const pebbles = useMemo(() => {
    const r = rng(seed + 1);
    return Array.from({length: 70}, () => ({x: (r() - 0.5) * 16, z: (r() - 0.5) * 16, s: 0.04 + r() * 0.16, c: ['#8a7a68', '#a39380', '#6e5f50'][Math.floor(r() * 3)], ry: r() * 6}));
  }, [seed]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {pebbles.filter((p) => Math.hypot(p.x, p.z) > 1.3).map((p, i) => (
        <mesh key={i} position={[p.x, p.s * 0.45, p.z]} rotation={[0, p.ry, 0]} scale={[p.s, p.s * 0.65, p.s * 0.85]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={p.c} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
};

/** شخص بسيط (مجسّم رمادي) للمقارنة بالحجم */
export const Mannequin: React.FC = () => {
  const m = <meshStandardMaterial color="#8592a8" roughness={0.6} metalness={0.1} />;
  return (
    <group>
      <mesh position={[0, 1.62, 0]} castShadow><sphereGeometry args={[0.12, 24, 16]} />{m}</mesh>
      <mesh position={[0, 1.18, 0]} castShadow><capsuleGeometry args={[0.17, 0.42, 8, 16]} />{m}</mesh>
      {[1, -1].map((s) => (
        <React.Fragment key={s}>
          <mesh position={[0.24 * s, 1.15, 0]} rotation={[0, 0, 0.12 * s]} castShadow><capsuleGeometry args={[0.055, 0.5, 6, 12]} />{m}</mesh>
          <mesh position={[0.09 * s, 0.45, 0]} castShadow><capsuleGeometry args={[0.075, 0.72, 6, 12]} />{m}</mesh>
        </React.Fragment>
      ))}
    </group>
  );
};

/** ذراع روبوت بملقط متل فكوك النملة */
export const RobotArm: React.FC<{t: number; grip?: number}> = ({t, grip = 0}) => {
  const metal = <meshStandardMaterial color="#c9d1dd" metalness={0.9} roughness={0.25} />;
  const dark = <meshStandardMaterial color="#2a3242" metalness={0.6} roughness={0.35} />;
  const a1 = -0.5 + 0.12 * Math.sin(t * 0.8), a2 = 1.2 + 0.1 * Math.sin(t * 0.8 + 1);
  return (
    <group>
      <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.45, 0.55, 0.24, 40]} />{dark}</mesh>
      <mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[0.18, 0.22, 0.4, 32]} />{metal}</mesh>
      <group position={[0, 0.62, 0]} rotation={[0, 0, a1]}>
        <mesh position={[0, 0.65, 0]} castShadow><boxGeometry args={[0.18, 1.3, 0.18]} />{metal}</mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.16, 0.16, 0.3, 24]} />{dark}</mesh>
        <group position={[0, 1.3, 0]} rotation={[0, 0, a2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.13, 0.13, 0.26, 24]} />{dark}</mesh>
          <mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[0.14, 1.0, 0.14]} />{metal}</mesh>
          {/* الملقط */}
          <group position={[0, 1.02, 0]}>
            <mesh castShadow><boxGeometry args={[0.32, 0.08, 0.14]} />{dark}</mesh>
            {[1, -1].map((s) => (
              <mesh key={s} position={[s * (0.13 - 0.07 * grip), 0.15, 0]} rotation={[0, 0, -s * (0.25 - 0.2 * grip)]} castShadow><boxGeometry args={[0.04, 0.3, 0.1]} /><meshStandardMaterial color="#ff8a3d" metalness={0.5} roughness={0.35} /></mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
};

/** ورقة ماسكتها النملة من طرفها بين الفكوك، ومرفوعة فوق الراس (مايلة لورا شوي) */
export const HeldLeaf: React.FC<{scale?: number}> = ({scale = 1.3}) => (
  <group rotation={[0, 0.25, 0.05]}>
    {/* عنق الورقة: ماسكينه الفكين من النص */}
    <mesh position={[0, 0.11, 0]} castShadow>
      <cylinderGeometry args={[0.014, 0.02, 0.3, 12]} />
      <meshStandardMaterial color="#6f8f3a" roughness={0.6} />
    </mesh>
    {/* الورقة نازلة لحد راس العنق */}
    <group position={[0, 0.24 + 0.43 * scale, 0]}>
      <LeafPiece scale={scale} />
    </group>
  </group>
);
