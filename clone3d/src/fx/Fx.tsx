import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { T, seg, clamp, easeOut3, easeIn3, lerp } from '../timeline';
import { canvasTex, rng } from '../shader';

const ringTex = () =>
  canvasTex('ringglow', 256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 90, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.55, 'rgba(255,255,255,1)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  });

const SNAP_RING = new THREE.RingGeometry(1, 1.15, 48);
const FLOOR_RING = new THREE.RingGeometry(1, 1.035, 96);
// Ring billboard around the raised hand (finger snap)
export function SnapRing({ t, t0, pos }: { t: number; t0: number; pos: THREE.Vector3 }) {
  const camera = useThree((s) => s.camera);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, toneMapped: false }), []);
  const k = (t - t0) / 0.3;
  if (k < 0 || k > 1) return null;
  mat.opacity = 0.95 * (1 - easeIn3(k));
  const r = lerp(0.11, 0.2, easeOut3(k));
  return (
    <mesh position={pos} quaternion={camera.quaternion} material={mat} renderOrder={20} geometry={SNAP_RING} scale={r} dispose={null} />
  );
}

// Glowing floor ring
export function FloorRing({ t, t0, dur, r0, r1, color, pos = [0, 0.03, 0], width = 0.09 }: {
  t: number; t0: number; dur: number; r0: number; r1: number; color: string; pos?: [number, number, number]; width?: number;
}) {
  const mats = useMemo(
    () => [
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ color, map: ringTex(), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    ],
    [color]
  );
  const k = (t - t0) / dur;
  if (k < 0 || k > 1) return null;
  const r = lerp(r0, r1, easeOut3(k));
  const a = k < 0.12 ? k / 0.12 : 1 - easeIn3((k - 0.12) / 0.88);
  mats[0].opacity = a * 0.8;
  mats[1].opacity = a * 0.45;
  return (
    <group position={pos} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh material={mats[0]} renderOrder={3} geometry={FLOOR_RING} scale={r} dispose={null} />
      <mesh material={mats[1]} renderOrder={3} scale={r / 0.5 + 0.35}>
        <planeGeometry args={[1.42, 1.42]} />
      </mesh>
    </group>
  );
}

// Cream tiles that pop off the ground (dissolve) and fly back in (rebuild)
// grid-aligned floor tiles that flash on and blink out where the ground breaks / rebuilds
// (flat on the floor, a dozen at most — the reference never throws pieces into the air)
export function Tiles({ t }: { t: number }) {
  const { mesh, data, mat } = useMemo(() => {
    const N = 10, C = 1.3;
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: '#efe5c8', transparent: true, toneMapped: false, depthWrite: false });
    const m = new THREE.InstancedMesh(g, mat, N);
    m.frustumCulled = false;
    const r = rng(77);
    const data = Array.from({ length: N }, (_, i) => {
      const ev = i < 5 ? 0 : 1;
      const cx = Math.floor((r() - 0.5) * 5), cz = Math.floor(r() * 3.5) - (ev ? 1 : 0);
      const w = r() < 0.35 ? 2 : 1, h = w === 1 && r() < 0.4 ? 2 : 1;
      return { ev, x: (cx + w / 2) * C, z: (cz + h / 2) * C, w: w * C - 0.04, h: h * C - 0.04, del: r() * 0.16, hold: 0.05 + r() * 0.08 };
    });
    return { mesh: m, data, mat };
  }, []);
  const d = new THREE.Object3D();
  let any = false;
  data.forEach((p, i) => {
    const t0 = (p.ev === 0 ? 2.97 : T.buildA) + p.del;
    const k = t - t0;
    let s = 0;
    if (k > 0 && k < p.hold + 0.06) { s = 1; any = true; }
    d.position.set(p.x, 0.012, p.z);
    d.scale.set(s ? p.w : 1e-4, 1, s ? p.h : 1e-4);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mat.opacity = 0.92;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.visible = any;
  return <primitive object={mesh} />;
}

const blobTex = () =>
  canvasTex('blob', 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.5, 'rgba(0,0,0,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
export function Blob({ opacity, pos, s = 1 }: { opacity: number; pos: [number, number, number]; s?: number }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }), []);
  mat.opacity = opacity;
  if (opacity <= 0.001) return null;
  return (
    <mesh material={mat} position={pos} rotation={[-Math.PI / 2, 0, 0]} scale={[1.1 * s, 0.75 * s, 1]} renderOrder={1}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

// Dust puffs: soft billboards kicked up by footsteps and by the skid-stop
// realistic dust: fractal value-noise cloud with a soft falloff (several variants)
function vnoise(seed: number, N: number) {
  const r = rng(seed); const g = Array.from({ length: (N + 1) * (N + 1) }, () => r());
  return (x: number, y: number) => {
    const xi = Math.floor(x) % N, yi = Math.floor(y) % N, xf = x - Math.floor(x), yf = y - Math.floor(y);
    const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    const a = g[yi * (N + 1) + xi], b = g[yi * (N + 1) + xi + 1], c = g[(yi + 1) * (N + 1) + xi], d = g[(yi + 1) * (N + 1) + xi + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
const dustTex = (v: number) =>
  canvasTex('dustfbm' + v, 128, 128, (c) => {
    const n = vnoise(50 + v, 16);
    const img = c.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      let f = 0, amp = 0.5, fr = 1;
      for (let o = 0; o < 5; o++) { f += amp * n((x / 128) * 4 * fr + v * 3.1, (y / 128) * 4 * fr + v * 1.7); amp *= 0.5; fr *= 2; }
      const dx = (x - 64) / 64, dy = (y - 70) / 58;
      const fall = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
      const a = Math.pow(fall, 1.4) * Math.max(0, f * 1.6 - 0.35);
      const i = (y * 128 + x) * 4;
      img.data[i] = 255; img.data[i + 1] = 255; img.data[i + 2] = 255; img.data[i + 3] = Math.min(255, a * 255);
    }
    c.putImageData(img, 0, 0);
  });
type Puff = { t0: number; x: number; z: number; dx: number; dz: number; s: number; life: number; a: number };
export function Dust({ t, heroZ }: { t: number; heroZ: (t: number) => number }) {
  const camera = useThree((st) => st.camera);
  const { puffs, mats } = useMemo(() => {
    const r = rng(311);
    const puffs: Puff[] = [];
    // footsteps (walk cycle ~1.9 Hz, two feet)
    for (let i = 0; i < 4; i++) {
      const ts = 0.08 + i * 0.263;
      for (let k = 0; k < 3; k++) puffs.push({ t0: ts + r() * 0.04, x: (i % 2 ? 0.08 : -0.08) + (r() - 0.5) * 0.15, z: 0, dx: (r() - 0.5) * 0.6, dz: 0.3 + r() * 0.4, s: 0.25 + r() * 0.12, life: 0.6, a: 0.9 });
    }
    // skid stop cloud
    for (let k = 0; k < 18; k++) {
      const a = r() * Math.PI * 2;
      puffs.push({ t0: 1.0 + r() * 0.25, x: Math.cos(a) * 0.12, z: Math.sin(a) * 0.08 + 0.08, dx: Math.cos(a) * (0.25 + r() * 0.3), dz: 0.08 + Math.abs(Math.sin(a)) * 0.2, s: 0.2 + r() * 0.16, life: 0.8 + r() * 0.5, a: 1.0 });
    }
    const mats = puffs.map((_, i) => new THREE.MeshBasicMaterial({ map: dustTex(i % 4), color: '#cdb895', transparent: true, depthWrite: false, toneMapped: false }));
    return { puffs, mats };
  }, []);
  const items = puffs
    .map((p, i) => {
      const k = (t - p.t0) / p.life;
      if (k < 0 || k > 1) return null;
      const hz = heroZ(p.t0);
      const e = easeOut3(k);
      const op = p.a * Math.sin(Math.PI * Math.min(1, k * 1.4 + 0.05)) * (1 - k);
      const m = mats[i]; m.opacity = op;
      return (
        <mesh key={i} material={m} position={[p.x + p.dx * e, 0.1 + 0.6 * e * p.s, hz + p.z + p.dz * e]} quaternion={camera.quaternion} scale={[p.s * (1 + 1.3 * e), p.s * (1 + 1.5 * e) * 1.1, 1]} renderOrder={4}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      );
    })
    .filter(Boolean);
  return <group>{items}</group>;
}
