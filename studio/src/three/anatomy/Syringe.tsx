import React, {useMemo} from 'react';
import * as THREE from 'three';

const lathe = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** تدريج الحقنة (خطوط سودا على خلفية شفافة) */
const ticksTexture = () => {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 512, 1024);
  g.fillStyle = '#1b2530';
  for (let i = 0; i <= 50; i++) {
    const y = 60 + i * 18;
    const big = i % 5 === 0;
    g.fillRect(40, y, big ? 150 : 90, big ? 5 : 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/**
 * حقنة طبية. راس الإبرة بالأصل (0,0,0) والحقنة ممتدة على +Y. الوحدة = 10 سم (مكبّرة شوي عن الحقيقة للوضوح).
 * plunger: 0 = المكبس مسحوب (ملانة) .. 1 = مضغوط للآخر.
 */
export const Syringe: React.FC<{plunger?: number; scale?: number}> = ({plunger = 0.25, scale = 1}) => {
  const g = useMemo(() => ({
    needle: new THREE.CylinderGeometry(0.0065, 0.0065, 0.62, 16).translate(0, 0.33, 0),
    tip: new THREE.ConeGeometry(0.0065, 0.035, 16).rotateX(Math.PI).translate(0, 0.0175, 0),
    hub: lathe([[0.012, 0.6], [0.022, 0.6], [0.026, 0.66], [0.04, 0.7], [0.046, 0.8], [0.062, 0.81], [0.062, 0.84], [0.03, 0.845], [0.0, 0.845]]),
    luer: lathe([[0.0, 0.84], [0.032, 0.84], [0.036, 0.93], [0.0, 0.93]]),
    barrel: lathe([[0.03, 0.92], [0.088, 0.95], [0.092, 0.98], [0.092, 1.98], [0.1, 1.99], [0.1, 2.01], [0.082, 2.01], [0.082, 0.99], [0.03, 0.96]], 64),
    flange: new THREE.CylinderGeometry(0.19, 0.19, 0.022, 48).scale(1, 1, 0.62).translate(0, 2.0, 0),
    stopper: lathe([[0.0, 0], [0.05, 0.0], [0.08, 0.03], [0.081, 0.05], [0.074, 0.06], [0.081, 0.075], [0.081, 0.1], [0.074, 0.11], [0.081, 0.125], [0.078, 0.15], [0.0, 0.15]]),
    rod: new THREE.CylinderGeometry(0.052, 0.052, 1, 4, 1).rotateY(Math.PI / 4),
    pad: lathe([[0.0, 0], [0.13, 0], [0.135, 0.012], [0.13, 0.03], [0.0, 0.03]]),
    ticks: new THREE.CylinderGeometry(0.0935, 0.0935, 0.95, 48, 1, true, -0.5, 1.2).translate(0, 1.47, 0),
    liquid: new THREE.CylinderGeometry(0.08, 0.08, 1, 32),
  }), []);
  const ticks = useMemo(ticksTexture, []);
  const stopY = 1.72 - plunger * 0.72; // أسفل السدادة
  const rodLen = 1.05;
  return (
    <group scale={scale}>
      <mesh geometry={g.needle} castShadow><meshStandardMaterial color="#c9ced3" metalness={1} roughness={0.22} /></mesh>
      <mesh geometry={g.tip} castShadow><meshStandardMaterial color="#c9ced3" metalness={1} roughness={0.22} /></mesh>
      <mesh geometry={g.hub} castShadow>
        <meshPhysicalMaterial color="#0f9f84" roughness={0.18} transparent opacity={0.9} clearcoat={1} clearcoatRoughness={0.1} emissive="#05493c" emissiveIntensity={0.35} />
      </mesh>
      <mesh geometry={g.luer}><meshPhysicalMaterial color="#f2f6f8" roughness={0.25} transparent opacity={0.75} /></mesh>
      {/* السائل */}
      <mesh geometry={g.liquid} position={[0, (0.99 + stopY) / 2, 0]} scale={[1, Math.max(0.01, stopY - 0.99), 1]}>
        <meshPhysicalMaterial color="#eaf6ff" roughness={0.05} transparent opacity={0.22} depthWrite={false} />
      </mesh>
      {/* المكبس */}
      <mesh geometry={g.stopper} position={[0, stopY, 0]} castShadow><meshStandardMaterial color="#3a4046" roughness={0.6} /></mesh>
      <mesh geometry={g.rod} position={[0, stopY + 0.15 + rodLen / 2, 0]} scale={[1, rodLen, 1]} castShadow><meshStandardMaterial color="#f4f6f7" roughness={0.35} /></mesh>
      <mesh geometry={g.pad} position={[0, stopY + 0.15 + rodLen, 0]} castShadow><meshStandardMaterial color="#f4f6f7" roughness={0.35} /></mesh>
      {/* الأسطوانة الشفافة */}
      <mesh geometry={g.flange} castShadow><meshPhysicalMaterial color="#f4f8fa" roughness={0.15} transparent opacity={0.6} clearcoat={1} /></mesh>
      <mesh geometry={g.ticks} renderOrder={2}><meshBasicMaterial map={ticks} transparent opacity={0.75} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={g.barrel} renderOrder={3} castShadow>
        <meshPhysicalMaterial color="#f6fbff" roughness={0.12} transparent opacity={0.42} clearcoat={1} clearcoatRoughness={0.05} side={THREE.DoubleSide} depthWrite={false} envMapIntensity={1.6} />
      </mesh>
    </group>
  );
};
