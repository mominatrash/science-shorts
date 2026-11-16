import React, {useMemo} from 'react';
import * as THREE from 'three';
import {staticFile} from 'remotion';
import {aimBone, RiggedModel, type BonePose} from '../../three/glb';
import {glow} from '../../three/textures';
import {rng} from '../../lib/anim';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wp = (o?: THREE.Object3D) => { const v = new THREE.Vector3(); o?.updateWorldMatrix(true, false); o?.getWorldPosition(v); return v; };

// =====================================================================
// وضعيات العصفور (موديل dove.glb)
// =====================================================================
/**
 * "قاعد على السلك": بيطوي جناحاته على جنبه، وبينزّل رجليه لتحت.
 * k: 0 = وضع الطيران الأصلي، 1 = قاعد. look: لفّة الراس، bob: نزلة الراس.
 */
export const perchPose = (k: number, look = 0, bob = 0): BonePose => (b) => {
  if (k <= 0) return;
  const head = wp(b['Head_M']), tail = wp(b['Tail1_M']), chest = wp(b['Chest_M']);
  const fwd = head.clone().sub(tail).setY(0).normalize();
  const up = V(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(up, fwd).normalize();
  const back = fwd.clone().negate();
  (['L', 'R'] as const).forEach((s) => {
    const sh = b['bd_Shoulder_' + s];
    const sg = Math.sign(wp(sh).sub(chest).dot(side)) || (s === 'L' ? 1 : -1);
    const d = (bk: number, dn: number, sd: number) => back.clone().multiplyScalar(bk).add(up.clone().multiplyScalar(-dn)).add(side.clone().multiplyScalar(sd * sg));
    aimBone(sh, b['Elbow_' + s], d(0.9, 0.35, 0.12), k);
    aimBone(b['Elbow_' + s], b['Wrist_' + s], d(1, 0.3, 0.02), k);
    aimBone(b['Wrist_' + s], b['IndexFinger1_' + s], d(1, 0.45, -0.06), k);
    aimBone(b['IndexFinger1_' + s], b['IndexFinger2_' + s], d(1, 0.5, -0.06), k);
    // رجلين قصار ومثنيين، والأصابع ملفوفة على السلك
    aimBone(b['Hip_' + s], b['Knee_' + s], fwd.clone().multiplyScalar(0.9).add(up.clone().multiplyScalar(-0.55)).add(side.clone().multiplyScalar(0.1 * sg)), k);
    aimBone(b['Knee_' + s], b['Ankle_' + s], back.clone().multiplyScalar(0.45).add(up.clone().multiplyScalar(-1)), k);
    aimBone(b['Ankle_' + s], b['Toes_' + s], fwd.clone().add(up.clone().multiplyScalar(-0.7)), k);
  });
  aimBone(b['Tail1_M'], b['Tail2_M'], back.clone().add(up.clone().multiplyScalar(-0.35)), k * 0.8);
  b['Neck_M']?.rotateY(look * k);
  b['Head_M']?.rotateZ(-bob * k);
};

/** العصفور: fly = حركة الطيران (0..1 مزج)، t للزمن. الحجم الطبيعي ~0.25 وحدة. رجليه عند y=0 لما يكون قاعد */
export const Sparrow: React.FC<{t: number; perch: number; look?: number; bob?: number; size?: number}> = ({t, perch, look = 0, bob = 0, size = 0.25}) => (
  <RiggedModel url={staticFile('birds/dove.glb')} clipT={perch >= 0.999 ? null : t * 1.0} pose={perchPose(perch, look, bob)} t={t} size={size} axis="z" />
);

/**
 * عصفور قاعد على سلك: الأصل (0,0,0) = نقطة السلك، والسلك ماشي على محور x.
 * العصفور بيقعد بعرض السلك (وجهه لـ+z أو حسب yaw)، وجسمه مايل لفوق.
 */
export const PerchedSparrow: React.FC<{t: number; yaw?: number; look?: number; size?: number; perch?: number}> = ({t, yaw = 0, look = 0, size = 0.32, perch = 1}) => (
  <group rotation={[0, yaw, 0]}>
    <group position={[0, -size * 0.1 * perch, -size * 0.05 * perch]} rotation={[-0.5 * perch, 0, 0]}>
      <group position={[0, 0, 0]}>
        <Sparrow t={t} perch={perch} look={look} size={size} />
      </group>
    </group>
  </group>
);

export const Eagle: React.FC<{t: number; size?: number}> = ({t, size = 1.8}) => (
  <RiggedModel url={staticFile('birds/eagle.glb')} clipT={t} size={size} axis="x" />
);

// =====================================================================
// أعمدة وأسلاك
// =====================================================================
/** نقطة على سلك متدلّي بين a وb */
export const wireAt = (a: THREE.Vector3, b: THREE.Vector3, sag: number, u: number) => a.clone().lerp(b, u).add(V(0, -sag * 4 * u * (1 - u), 0));

export const Wire: React.FC<{a: THREE.Vector3; b: THREE.Vector3; sag?: number; r?: number; color?: string; glass?: boolean; glowK?: number}> = ({a, b, sag = 0.4, r = 0.018, color = '#2b2f36', glass = false, glowK = 0}) => {
  const geo = useMemo(() => {
    const pts = Array.from({length: 48}, (_, i) => wireAt(a, b, sag, i / 47));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, r, 12, false);
  }, [a, b, sag, r]);
  return glass ? (
    <mesh geometry={geo}>
      <meshPhysicalMaterial color="#bfe8ff" roughness={0.05} clearcoat={1} transparent opacity={0.38} depthWrite={false} envMapIntensity={2.5} emissive="#5ad1ff" emissiveIntensity={0.08} />
    </mesh>
  ) : (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color={color} metalness={0.85} roughness={0.35} emissive={glowK > 0 ? '#ff4d5e' : '#000000'} emissiveIntensity={1.6 * glowK} />
    </mesh>
  );
};

/** نبضات تيار (كرات مضيئة ماشية بالسلك، بدون وميض) */
export const Current: React.FC<{a: THREE.Vector3; b: THREE.Vector3; sag?: number; t: number; n?: number; color?: string; speed?: number; size?: number; op?: number; from?: number; to?: number}> = ({a, b, sag = 0.4, t, n = 18, color = '#5ad1ff', speed = 0.25, size = 0.05, op = 1, from = 0, to = 1}) => {
  const tex = useMemo(() => glow('#ffffff', color), [color]);
  return (
    <>
      {Array.from({length: n}, (_, i) => {
        const u = from + (to - from) * ((((i / n + t * speed) % 1) + 1) % 1);
        const p = wireAt(a, b, sag, u);
        return (
          <sprite key={i} position={p} scale={[size * 2.2, size * 2.2, 1]}>
            <spriteMaterial map={tex} transparent opacity={0.85 * op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** ذرات مي جوا "أنبوب" السلك (تشبيه) */
export const WaterFlow: React.FC<{a: THREE.Vector3; b: THREE.Vector3; sag?: number; t: number; n?: number; r?: number; op?: number}> = ({a, b, sag = 0.4, t, n = 160, r = 0.05, op = 1}) => {
  const ps = useMemo(() => { const g = rng(5); return Array.from({length: n}, () => ({u: g(), a: g() * 6.28, d: Math.sqrt(g()) * 0.8, s: 0.5 + g() * 0.6})); }, [n]);
  return (
    <>
      {ps.map((p, i) => {
        const u = ((p.u + t * 0.06 * p.s) % 1 + 1) % 1;
        const c = wireAt(a, b, sag, u);
        return (
          <mesh key={i} position={[c.x, c.y + Math.sin(p.a) * p.d * r, c.z + Math.cos(p.a) * p.d * r]}>
            <sphereGeometry args={[r * 0.22, 8, 6]} />
            <meshStandardMaterial color="#4fb8ff" emissive="#2a8fd6" emissiveIntensity={0.5} transparent opacity={op} />
          </mesh>
        );
      })}
    </>
  );
};

/** عمود خشب بذراع وعوازل. ترجع مواقع رؤوس العوازل (لربط الأسلاك) */
export const poleTops = (x: number, z: number, spread: number, h = 6) => [-1, 0, 1].map((k) => V(x, h + 0.22, z + k * spread));
export const Pole: React.FC<{x: number; z: number; spread: number; h?: number}> = ({x, z, spread, h = 6}) => {
  const wood = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 512;
    const g = c.getContext('2d')!; g.fillStyle = '#5e4632'; g.fillRect(0, 0, 64, 512);
    const r = rng(3);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '35,24,15' : '120,95,70'},${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; const xx = r() * 64; g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx + (r() - 0.5) * 6, 512); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow><cylinderGeometry args={[0.1, 0.14, h, 20]} /><meshStandardMaterial map={wood} roughness={0.85} /></mesh>
      <mesh position={[0, h - 0.05, 0]} castShadow><boxGeometry args={[0.12, 0.12, spread * 2 + 0.5]} /><meshStandardMaterial map={wood} roughness={0.85} /></mesh>
      {[-1, 0, 1].map((k) => (
        <group key={k} position={[0, h + 0.02, k * spread]}>
          {[0, 1, 2].map((d) => (
            <mesh key={d} position={[0, d * 0.06, 0]} castShadow><cylinderGeometry args={[0.07 - d * 0.008, 0.07 - d * 0.008, 0.035, 20]} /><meshPhysicalMaterial color="#e8e2d4" roughness={0.15} clearcoat={1} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/** برج ضغط عالي (هيكل حديد) */
export const Tower: React.FC<{h?: number}> = ({h = 14}) => {
  const steel = <meshStandardMaterial color="#9aa3ad" metalness={0.8} roughness={0.4} />;
  const beams = useMemo(() => {
    const out: [THREE.Vector3, THREE.Vector3][] = [];
    const w = (y: number) => 1.6 - (y / h) * 1.2;
    const lv = 8;
    for (let i = 0; i < lv; i++) {
      const y0 = (i / lv) * h, y1 = ((i + 1) / lv) * h;
      const c0 = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => V(a * w(y0), y0, b * w(y0)));
      const c1 = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => V(a * w(y1), y1, b * w(y1)));
      for (let k = 0; k < 4; k++) { out.push([c0[k], c1[k]]); out.push([c0[k], c1[(k + 1) % 4]]); out.push([c1[k], c1[(k + 1) % 4]]); }
    }
    out.push([V(0, h * 0.82, -4), V(0, h * 0.82, 4)]);
    out.push([V(0, h * 0.95, -3), V(0, h * 0.95, 3)]);
    return out;
  }, [h]);
  return (
    <group>
      {beams.map(([a, b], i) => {
        const d = b.clone().sub(a); const L = d.length();
        const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
        return <mesh key={i} position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q} castShadow><boxGeometry args={[0.07, L, 0.07]} />{steel}</mesh>;
      })}
      {[-3.6, 0, 3.6].map((z) => (
        <group key={z} position={[0, h * 0.82 - 0.05, z]}>
          {Array.from({length: 10}, (_, d) => (
            <mesh key={d} position={[0, -d * 0.12, 0]}><cylinderGeometry args={[0.14, 0.14, 0.04, 18]} /><meshPhysicalMaterial color="#cfe6e6" roughness={0.1} clearcoat={1} transparent opacity={0.85} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/** هليكوبتر بسيطة (من بعيد) */
export const Helicopter: React.FC<{t: number}> = ({t}) => {
  const body = <meshPhysicalMaterial color="#e8edf2" roughness={0.3} clearcoat={0.8} />;
  const red = <meshPhysicalMaterial color="#d94a3a" roughness={0.35} clearcoat={0.6} />;
  const dark = <meshStandardMaterial color="#2a3242" metalness={0.6} roughness={0.35} />;
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.55, 1.1, 12, 24]} />{body}</mesh>
      <mesh position={[0.75, 0.05, 0]} scale={[0.6, 0.5, 0.52]}><sphereGeometry args={[1, 32, 24]} /><meshPhysicalMaterial color="#1d3550" roughness={0.05} clearcoat={1} metalness={0.3} /></mesh>
      <mesh position={[-1.8, 0.25, 0]} rotation={[0, 0, Math.PI / 2 - 0.08]} castShadow><cylinderGeometry args={[0.1, 0.22, 2.2, 16]} />{red}</mesh>
      <mesh position={[-2.85, 0.45, 0.08]} rotation={[Math.PI / 2, 0, t * 40]}><boxGeometry args={[0.05, 0.6, 0.02]} />{dark}</mesh>
      <mesh position={[0, 0.65, 0]}><cylinderGeometry args={[0.1, 0.12, 0.25, 12]} />{dark}</mesh>
      <group position={[0, 0.8, 0]} rotation={[0, t * 24, 0]}>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} rotation={[0, (k * Math.PI) / 2, 0]} position={[0, 0, 0]}><boxGeometry args={[4.2, 0.03, 0.16]} />{dark}</mesh>
        ))}
      </group>
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh position={[0, -0.85, 0.5 * s]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 2.2, 10]} />{dark}</mesh>
          <mesh position={[0.4, -0.65, 0.5 * s]}><cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />{dark}</mesh>
          <mesh position={[-0.4, -0.65, 0.5 * s]}><cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />{dark}</mesh>
        </group>
      ))}
    </group>
  );
};

/** عامل ببدلة موصّلة لامعة وخوذة */
export const Worker: React.FC<{arm?: number; glow?: number}> = ({arm = 0, glow = 0}) => {
  const suit = <meshStandardMaterial color="#c7ccd4" metalness={0.75} roughness={0.32} emissive="#5ad1ff" emissiveIntensity={0.9 * glow} />;
  const helmet = <meshPhysicalMaterial color="#ffb02e" roughness={0.3} clearcoat={1} />;
  return (
    <group>
      <mesh position={[0, 1.62, 0]} castShadow><sphereGeometry args={[0.13, 24, 16]} />{helmet}</mesh>
      <mesh position={[0, 1.6, 0.1]}><sphereGeometry args={[0.1, 20, 14]} /><meshStandardMaterial color="#d6a184" roughness={0.6} /></mesh>
      <mesh position={[0, 1.18, 0]} castShadow><capsuleGeometry args={[0.18, 0.42, 8, 16]} />{suit}</mesh>
      <mesh position={[0.24, 1.15 + 0.25 * arm, 0]} rotation={[0, 0, 0.15 + 2.4 * arm]} castShadow><capsuleGeometry args={[0.055, 0.5, 6, 12]} />{suit}</mesh>
      <mesh position={[-0.24, 1.15, 0]} rotation={[0, 0, -0.15]} castShadow><capsuleGeometry args={[0.055, 0.5, 6, 12]} />{suit}</mesh>
      {[1, -1].map((s) => <mesh key={s} position={[0.09 * s, 0.45, 0]} castShadow><capsuleGeometry args={[0.075, 0.72, 6, 12]} />{suit}</mesh>)}
    </group>
  );
};

/** أرض بعيدة (حقل) */
export const Ground: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <circleGeometry args={[120, 64]} />
    <meshStandardMaterial color="#2b3a2e" roughness={0.95} />
  </mesh>
);
