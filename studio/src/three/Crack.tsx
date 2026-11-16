import React, {useMemo} from 'react';
import * as THREE from 'three';
import {clamp} from '../lib/anim';

// مسار الشق (من الملف الأصلي، بالبكسل) -> وحدات العالم
const CRACKS_PX = [
  [[34, -26], [10, 14], [42, -44], [18, 10], [38, -58], [26, 4], [40, -50]],
  [[44, -12], [-6, -46], [24, -30], [-4, -40]],
  [[86, -56], [40, 22], [38, -6], [30, 26]],
  [[0, 0], [-26, -40], [8, -30]],
];
const PX = 1 / 200;

/** شق متوهج بيكبر على طول مسار متعرّج. scale بيكبّر/بيصغّر المسار، rot بيدوّره */
export const Crack: React.FC<{origin: [number, number, number]; progress: number; scale?: number; rotation?: [number, number, number]}> = ({origin, progress, scale = 1, rotation = [0, 0, 0]}) => {
  const geos = useMemo(
    () =>
      CRACKS_PX.map((segs, k) => {
        // الفرعين 2 و3 بيبدوا من نقاط على الشق الأساسي
        let x = 0, y = 0;
        const pts: THREE.Vector3[] = [];
        segs.forEach(([dx, dy], i) => {
          if (i === 0 && k > 0) { x = dx * PX; y = -dy * PX; pts.push(new THREE.Vector3(x, y, 0)); return; }
          if (i === 0) pts.push(new THREE.Vector3(0, 0, 0));
          x += dx * PX; y += -dy * PX;
          pts.push(new THREE.Vector3(x, y, 0));
        });
        const path = new THREE.CurvePath<THREE.Vector3>();
        for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
        const core = new THREE.TubeGeometry(path, 120, 0.012 - k * 0.002, 6, false);
        const halo = new THREE.TubeGeometry(path, 120, 0.04, 6, false);
        return {core, halo};
      }),
    [],
  );
  return (
    <group position={origin} scale={scale} rotation={rotation}>
      {geos.map((g, k) => {
        const q = clamp(progress * 1.4 - k * 0.15);
        const n = Math.floor((g.core.index!.count / 1) * q);
        g.core.setDrawRange(0, n - (n % 3));
        const nh = Math.floor(g.halo.index!.count * q);
        g.halo.setDrawRange(0, nh - (nh % 3));
        return (
          <group key={k}>
            <mesh geometry={g.halo}>
              <meshBasicMaterial color={new THREE.Color('#ff3b3b').multiplyScalar(2.5)} transparent opacity={0.55} toneMapped={false} depthWrite={false} />
            </mesh>
            <mesh geometry={g.core}>
              <meshBasicMaterial color={new THREE.Color('#fff0ec').multiplyScalar(4)} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

