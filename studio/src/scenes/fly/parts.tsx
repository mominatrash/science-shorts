import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBox} from '@react-three/drei';
import {rng} from '../../lib/anim';

/** طاولة خشب */
export const Table: React.FC<{y?: number; size?: number}> = ({y = -0.42, size = 40}) => {
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const g = c.getContext('2d')!;
    g.fillStyle = '#6b4a32'; g.fillRect(0, 0, 1024, 1024);
    const r = rng(8);
    for (let i = 0; i < 260; i++) {
      const y0 = r() * 1024, a = 0.05 + r() * 0.12;
      g.strokeStyle = `rgba(${r() < 0.5 ? '40,24,14' : '150,110,70'},${a})`;
      g.lineWidth = 1 + r() * 4;
      g.beginPath(); g.moveTo(0, y0);
      for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y0 + Math.sin(x * 0.01 + i) * 6 + (r() - 0.5) * 3);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(size / 8, size / 8);
    t.anisotropy = 8;
    return t;
  }, [size]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial map={map} roughness={0.55} metalness={0.05} />
    </mesh>
  );
};

/** قطعة إصبع: كبسولة مستدقّة طولها L على -x، من نص قطر r0 لـ r1 */
const segGeo = (L: number, r0: number, r1: number) => {
  const pts: THREE.Vector2[] = [];
  const N = 10;
  for (let i = 0; i <= N; i++) { const a = (i / N) * (Math.PI / 2); pts.push(new THREE.Vector2(r0 * Math.sin(a), -r0 * Math.cos(a))); }
  for (let i = 1; i < N; i++) { const u = i / N; pts.push(new THREE.Vector2(lerpN(r0, r1, u), u * L)); }
  for (let i = 0; i <= N; i++) { const a = (i / N) * (Math.PI / 2); pts.push(new THREE.Vector2(r1 * Math.cos(a), L + r1 * Math.sin(a))); }
  const g = new THREE.LatheGeometry(pts, 24);
  g.rotateZ(Math.PI / 2); // المحور y -> -x
  g.computeVertexNormals();
  return g;
};
const lerpN = (a: number, b: number, u: number) => a + (b - a) * u;

type FingerSpec = {z: number; x: number; L: [number, number, number]; r: number; spread: number};
const FINGERS: FingerSpec[] = [
  {z: -0.34, x: -0.46, L: [0.36, 0.22, 0.19], r: 0.078, spread: 0.08}, // خنصر
  {z: -0.12, x: -0.52, L: [0.44, 0.27, 0.22], r: 0.088, spread: 0.03}, // بنصر
  {z: 0.11, x: -0.54, L: [0.47, 0.29, 0.23], r: 0.092, spread: -0.01}, // وسطى
  {z: 0.33, x: -0.5, L: [0.43, 0.26, 0.21], r: 0.088, spread: -0.06}, // سبابة
];

/** إيد أقرب للحقيقية: كف، أصابع بثلاث عقل وأظافر، إبهام، ومعصم داخل كم قميص */
export const Hand: React.FC<{opacity?: number; scale?: number}> = ({opacity = 1, scale = 1}) => {
  const tr = opacity < 1;
  const skin = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#dca385', roughness: 0.52, sheen: 0.6, sheenColor: new THREE.Color('#ffb59a'), sheenRoughness: 0.5, clearcoat: 0.08,
  }), []);
  const nailM = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#f1c9bb', roughness: 0.25, clearcoat: 0.8}), []);
  const cloth = useMemo(() => new THREE.MeshStandardMaterial({color: '#2b3a52', roughness: 0.85}), []);
  [skin, nailM, cloth].forEach((m) => { m.transparent = tr; m.opacity = opacity; m.depthWrite = !tr; });

  const palm = useMemo(() => {
    // كف ناعم: كرة محوّلة لـ"صندوق مدوّر" (superellipsoid)، أرفع عند المعصم وضهره محدّب
    const g = new THREE.SphereGeometry(1, 64, 40);
    const p = g.attributes.position;
    const se = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
    for (let i = 0; i < p.count; i++) {
      const x0 = p.getX(i), y0 = p.getY(i), z0 = p.getZ(i);
      let x = se(x0, 0.35) * 0.5, z = se(z0, 0.4) * 0.46, y = se(y0, 0.75) * 0.12;
      const u = x + 0.5; // 0 عند الأصابع، 1 عند المعصم
      z *= 1 - 0.2 * u;
      if (y > 0) y += 0.05 * (1 - Math.min(1, (z / 0.46) ** 2));
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const segs = useMemo(() => FINGERS.map((f) => [
    segGeo(f.L[0], f.r, f.r * 0.92), segGeo(f.L[1], f.r * 0.92, f.r * 0.84), segGeo(f.L[2], f.r * 0.84, f.r * 0.72),
  ]), []);
  const thumb = useMemo(() => [segGeo(0.34, 0.11, 0.1), segGeo(0.27, 0.1, 0.085)], []);
  const nailGeo = useMemo(() => new THREE.SphereGeometry(1, 16, 10), []);

  return (
    <group scale={scale * 1.25}>
      <mesh geometry={palm} material={skin} castShadow />
      {FINGERS.map((f, i) => (
        <group key={i} position={[f.x, 0.0, f.z]} rotation={[0, f.spread, 0.12]}>
          <mesh geometry={segs[i][0]} material={skin} castShadow />
          <group position={[-f.L[0], 0, 0]} rotation={[0, 0, 0.22]}>
            <mesh geometry={segs[i][1]} material={skin} castShadow />
            <group position={[-f.L[1], 0, 0]} rotation={[0, 0, 0.16]}>
              <mesh geometry={segs[i][2]} material={skin} castShadow />
              <mesh geometry={nailGeo} material={nailM} position={[-f.L[2] * 0.62, f.r * 0.62, 0]} scale={[f.L[2] * 0.42, f.r * 0.22, f.r * 0.72]} />
            </group>
          </group>
        </group>
      ))}
      {/* الإبهام: لقدّام ولتحت */}
      <group position={[0.12, -0.03, 0.38]} rotation={[0.5, 0.85, 0.15]}>
        <mesh geometry={thumb[0]} material={skin} castShadow />
        <group position={[-0.34, 0, 0]} rotation={[0, 0, 0.25]}>
          <mesh geometry={thumb[1]} material={skin} castShadow />
          <mesh geometry={nailGeo} material={nailM} position={[-0.17, 0.075, 0]} scale={[0.11, 0.025, 0.07]} />
        </group>
      </group>
      {/* المعصم والكم */}
      <mesh position={[0.72, 0.0, 0]} rotation={[0, 0, Math.PI / 2]} material={skin} castShadow>
        <cylinderGeometry args={[0.3, 0.27, 0.5, 32]} />
      </mesh>
      <mesh position={[1.55, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={cloth} castShadow>
        <cylinderGeometry args={[0.42, 0.38, 1.3, 40]} />
      </mesh>
      <mesh position={[0.92, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={cloth}>
        <torusGeometry args={[0.39, 0.04, 12, 40]} />
      </mesh>
    </group>
  );
};

/** عين بشرية */
export const HumanEye: React.FC = () => {
  const iris = useMemo(() => {
    const S = 512, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    g.fillStyle = '#f4f1ec'; g.fillRect(0, 0, S, S);
    // القزحية عند منتصف الصورة (u=0.5 بيكون باتجاه +z بعد الدوران)
    const cx = S * 0.5, cy = S * 0.5;
    const gr = g.createRadialGradient(cx, cy, 10, cx, cy, 70);
    gr.addColorStop(0, '#0b0b0b'); gr.addColorStop(0.32, '#0b0b0b'); gr.addColorStop(0.36, '#3b6e8f');
    gr.addColorStop(0.8, '#244a63'); gr.addColorStop(1, '#13283a');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(cx, cy, 70, 140, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(200,60,60,0.25)'; g.lineWidth = 2;
    const r = rng(2);
    for (let i = 0; i < 18; i++) { g.beginPath(); const y = r() * S; g.moveTo(r() < 0.5 ? 0 : S, y); g.quadraticCurveTo(S * (0.2 + r() * 0.6), y + (r() - 0.5) * 80, S * (r() < 0.5 ? 0.35 : 0.65), cy + (r() - 0.5) * 120); g.stroke(); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <mesh rotation={[0, -Math.PI / 2, 0]} castShadow>
      <sphereGeometry args={[1, 64, 48]} />
      <meshPhysicalMaterial map={iris} roughness={0.25} clearcoat={1} clearcoatRoughness={0.05} />
    </mesh>
  );
};

/** عين مركّبة كبيرة: آلاف العدسات السداسية الحقيقية (instanced) */
export const CompoundEye: React.FC<{count?: number; radius?: number; color?: string}> = ({count = 3200, radius = 2, color = '#8a2a1f'}) => {
  const mesh = useMemo(() => {
    const geo = new THREE.CylinderGeometry(1, 1, 0.5, 6, 1);
    geo.translate(0, 0.25, 0);
    // سطح العدسة منفوخ شوي
    const cap = new THREE.SphereGeometry(1, 6, 4, 0, Math.PI * 2, 0, Math.PI / 5);
    void cap;
    const mat = new THREE.MeshPhysicalMaterial({color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, metalness: 0.1});
    const m = new THREE.InstancedMesh(geo, mat, count);
    const r = rng(77);
    const golden = Math.PI * (3 - Math.sqrt(5));
    const dummy = new THREE.Object3D();
    const cell = radius * Math.sqrt((2 * Math.PI) / count) * 0.55;
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // نص كرة (نصف الكرة اللي مواجه +z)
      const z = 1 - (i / (count - 1));
      const rr = Math.sqrt(1 - z * z);
      const th = golden * i;
      const n = new THREE.Vector3(Math.cos(th) * rr, Math.sin(th) * rr, z);
      dummy.position.copy(n).multiplyScalar(radius);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      dummy.scale.set(cell, cell * 0.6, cell);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      col.set(color).offsetHSL(0, 0, (r() - 0.5) * 0.08);
      m.setColorAt(i, col);
    }
    m.castShadow = true;
    return m;
  }, [count, radius, color]);
  return (
    <group>
      <primitive object={mesh} />
      <mesh>
        <sphereGeometry args={[radius * 0.995, 64, 48]} />
        <meshStandardMaterial color="#2a0d08" roughness={0.8} />
      </mesh>
    </group>
  );
};

/** حبة سمسم */
export const Sesame: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 48, 32);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // دمعة مفلطحة
      const taper = 1 - 0.45 * Math.max(0, x);
      p.setXYZ(i, x * 1.0, y * 0.28 * taper, z * 0.62 * taper);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial color="#efe0bf" roughness={0.6} />
    </mesh>
  );
};
