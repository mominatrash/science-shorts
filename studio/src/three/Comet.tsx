import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {COMET, cometSkin, glow} from './textures';

/** نصف قطر الجسم عند نسبة s على الطول (0 ذيل، 1 مقدمة) */
export const radiusAt = (s: number) => {
  const R = COMET.R;
  if (s < 0.24) {
    const q = s / 0.24;
    return R * (0.12 + 0.88 * Math.pow(Math.sin((q * Math.PI) / 2), 1.3));
  }
  if (s > 0.84) {
    const q = (s - 0.84) / 0.16;
    return R * Math.pow(Math.max(0, 1 - q * q), 0.58);
  }
  return R;
};

const wingShape = (side: 1 | -1) => {
  // مسقط أفقي: x على طول الطيارة (المقدمة -X)، y = الامتداد للخارج
  const s = new THREE.Shape();
  const span = 4.3, sweep = Math.tan((22 * Math.PI) / 180);
  const rootLE = -1.25, rootTE = 1.35, tipChord = 0.75;
  const tipLE = rootLE + span * sweep;
  s.moveTo(rootLE, 0);
  s.lineTo(tipLE, side * span);
  s.quadraticCurveTo(tipLE + tipChord * 0.5, side * (span + 0.08), tipLE + tipChord, side * span);
  s.lineTo(rootTE, side * 0.2);
  s.lineTo(rootTE, 0);
  s.closePath();
  return s;
};

const finShape = () => {
  const s = new THREE.Shape();
  s.moveTo(2.55, 0);
  s.lineTo(3.55, 1.45);
  s.quadraticCurveTo(3.85, 1.52, 4.05, 1.42);
  s.lineTo(4.12, 0.1);
  s.lineTo(4.1, 0);
  s.closePath();
  return s;
};

const stabShape = (side: 1 | -1) => {
  const s = new THREE.Shape();
  s.moveTo(3.35, 0);
  s.lineTo(3.85, side * 1.45);
  s.lineTo(4.18, side * 1.45);
  s.lineTo(4.12, 0);
  s.closePath();
  return s;
};

export type CometProps = {
  /** تمييز الشبابيك المربعة (0..1 لكل شباك) */
  winHighlight?: (i: number) => number;
  /** شدة توهج العوادم */
  exhaust?: number;
  /** قص الطيارة: بنحتفظ بس بالجزء بين xmin وxmax (إحداثيات الطيارة) — للتفكك */
  clipX?: [number, number];
  /** شق عند زاوية شباك رقم i، ونسبة نموه p (0..1) */
  crack?: {i: number; p: number};
  /** انتفاخ الجسم مع الضغط (0..1) */
  inflate?: number;
};

// شق متعرّج صغير (u على طول الطيارة، v لفوق على السطح)
const CRACK_UV: [number, number][] = [[0, 0], [0.018, 0.012], [0.024, 0.006], [0.045, 0.03], [0.052, 0.026], [0.075, 0.055], [0.085, 0.05], [0.11, 0.08]];

const wingMat = () =>
  new THREE.MeshStandardMaterial({color: '#c9d1dd', metalness: 0.45, roughness: 0.38, envMapIntensity: 0.7});

export const Comet: React.FC<CometProps> = ({winHighlight, exhaust = 0, clipX, crack, inflate = 0}) => {
  const root = useRef<THREE.Group>(null);
  // مستويات القص لازم تكون بإحداثيات العالم، فمنحسبها كل فريم من مصفوفة المجموعة
  useLayoutEffect(() => {
    const g = root.current;
    if (!g) return;
    let planes: THREE.Plane[] = [];
    if (clipX) {
      g.updateWorldMatrix(true, false);
      planes = [
        new THREE.Plane(new THREE.Vector3(1, 0, 0), -clipX[0]).applyMatrix4(g.matrixWorld),
        new THREE.Plane(new THREE.Vector3(-1, 0, 0), clipX[1]).applyMatrix4(g.matrixWorld),
      ];
    }
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m && 'clippingPlanes' in m) {
        m.clippingPlanes = planes.length ? planes : null;
        if (planes.length) m.side = THREE.DoubleSide;
      }
    });
  });
  const skin = useMemo(() => cometSkin(), []);
  const glowTex = useMemo(() => glow('#fff1c9', '#ff7a2e'), []);

  const fuselage = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const N = 220;
    for (let j = 0; j <= N; j++) {
      const s = j / N;
      pts.push(new THREE.Vector2(Math.max(0.0005, radiusAt(s)), -COMET.L / 2 + s * COMET.L));
    }
    const g = new THREE.LatheGeometry(pts, 96);
    g.computeVertexNormals();
    return g;
  }, []);

  const wings = useMemo(() => {
    const opts = {depth: 0.07, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 3, steps: 1};
    return ([1, -1] as const).map((sd) => {
      const g = new THREE.ExtrudeGeometry(wingShape(sd), opts);
      g.rotateX(-Math.PI / 2); // y (الامتداد) -> -z
      return g;
    });
  }, []);
  const stabs = useMemo(() => {
    const opts = {depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 2, steps: 1};
    return ([1, -1] as const).map((sd) => {
      const g = new THREE.ExtrudeGeometry(stabShape(sd), opts);
      g.rotateX(-Math.PI / 2);
      return g;
    });
  }, []);
  const fin = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(finShape(), {depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2});
    g.translate(0, 0, -0.03);
    return g;
  }, []);
  const mWing = useMemo(wingMat, []);
  const mSkin = useMemo(
    () => new THREE.MeshStandardMaterial({map: skin, metalness: 0.3, roughness: 0.32, envMapIntensity: 0.6}),
    [skin],
  );

  // مكان الشبابيك على السطح (للإطارات البرتقالية المتوهجة)
  const wins = useMemo(() => {
    const out: {pos: THREE.Vector3; rot: THREE.Euler}[] = [];
    for (let i = 0; i < COMET.winCount; i++) {
      const x = COMET.winX0 + i * COMET.winPitch;
      const phi = COMET.winPhi;
      const r = COMET.R + 0.006;
      out.push({
        pos: new THREE.Vector3(x, Math.sin(phi) * r, Math.cos(phi) * r),
        rot: new THREE.Euler(-phi, 0, 0),
      });
    }
    return out;
  }, []);
  const frameGeo = useMemo(() => {
    const s = COMET.winSize + 0.05, h = COMET.winSize - 0.01;
    const sh = new THREE.Shape();
    sh.moveTo(-s / 2, -s / 2); sh.lineTo(s / 2, -s / 2); sh.lineTo(s / 2, s / 2); sh.lineTo(-s / 2, s / 2); sh.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-h / 2, -h / 2); hole.lineTo(-h / 2, h / 2); hole.lineTo(h / 2, h / 2); hole.lineTo(h / 2, -h / 2); hole.closePath();
    sh.holes.push(hole);
    return new THREE.ShapeGeometry(sh);
  }, []);

  // العوادم: محركات الكوميت مدفونة بجذر الجناح
  const engines = [
    {x: 1.3, z: 0.68}, {x: 1.3, z: 0.94},
    {x: 1.3, z: -0.68}, {x: 1.3, z: -0.94},
  ];

  const crackGeo = useMemo(() => {
    if (!crack) return null;
    const w = COMET.winX0 + crack.i * COMET.winPitch, phi = COMET.winPhi, r = COMET.R + 0.004;
    const C = new THREE.Vector3(w, Math.sin(phi) * r, Math.cos(phi) * r);
    const up = new THREE.Vector3(0, Math.cos(phi), -Math.sin(phi));
    const X = new THREE.Vector3(1, 0, 0);
    const h = COMET.winSize / 2;
    const pts = CRACK_UV.map(([u, v]) => C.clone().addScaledVector(X, h + u).addScaledVector(up, h + v));
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let k = 0; k < pts.length - 1; k++) path.add(new THREE.LineCurve3(pts[k], pts[k + 1]));
    return {core: new THREE.TubeGeometry(path, 80, 0.0035, 5, false), halo: new THREE.TubeGeometry(path, 80, 0.011, 5, false)};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crack?.i]);
  if (crackGeo && crack) {
    [crackGeo.core, crackGeo.halo].forEach((g) => {
      const n = Math.floor(g.index!.count * Math.min(1, Math.max(0, crack.p)));
      g.setDrawRange(0, n - (n % 3));
    });
  }
  const inf = 1 + 0.035 * inflate;

  return (
    <group ref={root}>
      <mesh geometry={fuselage} material={mSkin} rotation={[0, 0, Math.PI / 2]} scale={[inf, 1, inf]} castShadow receiveShadow />
      {crackGeo && crack && crack.p > 0 && (
        <group scale={[1, inf, inf]}>
          <mesh geometry={crackGeo.halo}>
            <meshBasicMaterial color={new THREE.Color('#ff3b3b').multiplyScalar(3)} transparent opacity={0.6} toneMapped={false} depthWrite={false} />
          </mesh>
          <mesh geometry={crackGeo.core}>
            <meshBasicMaterial color={new THREE.Color('#fff0ec').multiplyScalar(5)} toneMapped={false} />
          </mesh>
        </group>
      )}
      {/* أجنحة منخفضة */}
      <mesh geometry={wings[0]} material={mWing} position={[0.1, -0.26, 0]} castShadow receiveShadow />
      <mesh geometry={wings[1]} material={mWing} position={[0.1, -0.26, 0]} castShadow receiveShadow />
      {/* جذر الجناح السميك (المحركات مدفونة فيه) — فيرنغ ناعم */}
      {[1, -1].map((sd) => (
        <group key={sd}>
          <mesh position={[0.12, -0.2, sd * 0.8]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.55]} material={mWing} castShadow>
            <capsuleGeometry args={[0.2, 2.1, 8, 24]} />
          </mesh>
          {/* فتحات الهوا الأمامية */}
          {[0.68, 0.94].map((z) => (
            <mesh key={z} position={[-1.105, -0.2, sd * z]} rotation={[0, -Math.PI / 2, 0]} scale={[0.75, 1, 1]}>
              <circleGeometry args={[0.1, 28]} />
              <meshStandardMaterial color="#0d1119" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
      {engines.map((e, i) => (
        <group key={i} position={[e.x, -0.2, e.z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.075, 0.09, 0.16, 28]} />
            <meshStandardMaterial color="#3a4150" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0.065, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.066, 28]} />
            <meshBasicMaterial color={new THREE.Color('#ffb06a').multiplyScalar(0.3 + exhaust * 3)} toneMapped={false} />
          </mesh>
          <sprite position={[0.22 + exhaust * 0.1, 0, 0]} scale={[0.55 + exhaust * 0.45, 0.3 + exhaust * 0.15, 1]}>
            <spriteMaterial map={glowTex} transparent opacity={0.7 * exhaust} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        </group>
      ))}
      {/* الذيل */}
      <mesh geometry={fin} material={mWing} position={[0, 0.2, 0]} castShadow />
      <mesh geometry={stabs[0]} material={mWing} position={[0, 0.12, 0]} castShadow />
      <mesh geometry={stabs[1]} material={mWing} position={[0, 0.12, 0]} castShadow />
      {/* إطارات الشبابيك المتوهجة */}
      {winHighlight &&
        wins.map((w, i) => {
          const h = winHighlight(i);
          if (h <= 0.001) return null;
          return (
            <mesh key={i} geometry={frameGeo} position={w.pos} rotation={w.rot} scale={1 + (1 - h) * 0.9}>
              <meshBasicMaterial color={new THREE.Color('#ff8a3d').multiplyScalar(2.2)} transparent opacity={h} toneMapped={false} depthWrite={false} />
            </mesh>
          );
        })}
    </group>
  );
};
