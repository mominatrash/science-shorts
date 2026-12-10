import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TEX, pbr } from './tex';

// Track runs along X. Near rail at z=+RG, far rail at z=-RG. Platform on +z side.
export const RG = 0.72;
const RAIL_TOP = 0.3;
export const WHEEL_R = 0.47;
const BODY_Y0 = 1.02; // carriage underside
const BODY_Z = 1.42; // half width of carriage
const CAR_X0 = -16, CAR_X1 = 5.4;

const rnd = (s: number) => { let x = s; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };

function railGeo(len: number) {
  // classic flat-bottom rail profile, extruded along X
  const s = new THREE.Shape();
  const p: [number, number][] = [[-0.075, 0], [0.075, 0], [0.075, 0.012], [0.016, 0.03], [0.011, 0.11], [0.034, 0.122], [0.036, 0.16], [0.03, 0.17], [-0.03, 0.17], [-0.036, 0.16], [-0.034, 0.122], [-0.011, 0.11], [-0.016, 0.03], [-0.075, 0.012]];
  s.moveTo(p[0][0], p[0][1]); p.slice(1).forEach(([a, b]) => s.lineTo(a, b));
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, steps: 1 });
  g.rotateY(Math.PI / 2); // extrude along +X
  g.translate(-len / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}

function wheelParts() {
  // lathe profiles around the axle (local Y), then turned so the axle points along Z
  const lathe = (pts: [number, number][], seg = 64) => {
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    g.rotateX(Math.PI / 2);
    return g;
  };
  const R = WHEEL_R;
  // dark tread/disc with soft rounded shoulders (the visible face points to +Z)
  const tyre = lathe([[0.2, 0.06], [R - 0.07, 0.07], [R - 0.025, 0.06], [R - 0.004, 0.035], [R, 0.0], [R, -0.06], [R - 0.01, -0.08], [0.2, -0.08]]);
  // shiny flange ring behind the tread (bigger radius, sits on the inner side of the rail)
  const flange = lathe([[R - 0.02, -0.075], [R + 0.05, -0.08], [R + 0.062, -0.095], [R + 0.05, -0.11], [R - 0.02, -0.112]]);
  // silver rim ring and red hub disc
  const rim = lathe([[0.2, 0.078], [0.235, 0.085], [0.255, 0.082], [0.262, 0.07], [0.262, 0.05], [0.2, 0.05]]);
  const hub = lathe([[0.0, 0.074], [0.2, 0.072], [0.2, 0.05], [0.0, 0.05]], 48);
  const cap = lathe([[0.0, 0.135], [0.06, 0.13], [0.085, 0.118], [0.09, 0.09], [0.09, 0.07], [0.0, 0.07]], 40);
  const bolts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const b = new THREE.CylinderGeometry(0.018, 0.02, 0.03, 10);
    b.rotateX(Math.PI / 2);
    b.translate(Math.cos(a) * 0.145, Math.sin(a) * 0.145, 0.085);
    bolts.push(b);
  }
  return { tyre, flange, rim, hub, cap, bolts: mergeGeometries(bolts) };
}

function Wheel({ x, z, side, mats, parts, spin }: { x: number; z: number; side: 1 | -1; mats: any; parts: ReturnType<typeof wheelParts>; spin: number }) {
  return (
    <group position={[x, RAIL_TOP + WHEEL_R - 0.005, z]} rotation={[0, side > 0 ? 0 : Math.PI, spin]}>
      <mesh geometry={parts.tyre} material={mats.tyre} castShadow receiveShadow />
      <mesh geometry={parts.flange} material={mats.chrome} castShadow />
      <mesh geometry={parts.rim} material={mats.chrome} castShadow receiveShadow />
      <mesh geometry={parts.hub} material={mats.hubRed} receiveShadow />
      <mesh geometry={parts.cap} material={mats.chrome} castShadow />
      <mesh geometry={parts.bolts} material={mats.chrome} castShadow />
    </group>
  );
}

function windowGlowTex() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#6b4a2a'); g.addColorStop(0.55, '#a8743c'); g.addColorStop(1, '#4a3020');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  // round ceiling lamp
  const rg = c.createRadialGradient(150, 70, 4, 150, 70, 70);
  rg.addColorStop(0, '#fff6d8'); rg.addColorStop(0.35, '#ffe2a0'); rg.addColorStop(1, 'rgba(255,200,120,0)');
  c.fillStyle = rg; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(150, 70, 22, 0, Math.PI * 2); c.fill();
  // seat backs
  c.fillStyle = '#3a4a2a'; c.fillRect(0, 190, 256, 66);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, 186, 256, 6);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function TrainWorld({ t }: { t: number }) {
  const m = useMemo(() => {
    const env = TEX.env;
    const paint = new THREE.MeshPhysicalMaterial({ color: '#6e0a1c', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, envMap: env, envMapIntensity: 0.7 });
    const cream = new THREE.MeshPhysicalMaterial({ color: '#e8dcc0', roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, envMap: env, envMapIntensity: 0.5 });
    const gold = new THREE.MeshStandardMaterial({ color: '#f2b233', roughness: 0.3, metalness: 0.75, envMap: env, envMapIntensity: 1.2 });
    const trim = new THREE.MeshStandardMaterial({ color: '#f0b028', roughness: 0.35, metalness: 0.2, envMap: env, envMapIntensity: 0.6 });
    const frame = new THREE.MeshStandardMaterial({ color: '#4a2c1a', roughness: 0.5, envMap: env, envMapIntensity: 0.4 });
    const seam = new THREE.MeshStandardMaterial({ color: '#1a0c0c', roughness: 0.6 });
    const under = new THREE.MeshStandardMaterial({ color: '#1c1c22', roughness: 0.7, envMap: env, envMapIntensity: 0.3 });
    const chrome = new THREE.MeshStandardMaterial({ color: '#e6e8ec', roughness: 0.16, metalness: 1, envMap: env, envMapIntensity: 1.5 });
    const tyre = new THREE.MeshStandardMaterial({ color: '#26272b', roughness: 0.55, metalness: 0.2, envMap: env, envMapIntensity: 0.5 });
    const hubRed = new THREE.MeshPhysicalMaterial({ color: '#b3141e', roughness: 0.35, clearcoat: 0.5, envMap: env, envMapIntensity: 0.6 });
    const railSteel = new THREE.MeshStandardMaterial({ color: '#b8b4ae', roughness: 0.3, metalness: 0.55, envMap: env, envMapIntensity: 1.6, side: THREE.DoubleSide });
    const glow = new THREE.MeshBasicMaterial({ map: windowGlowTex(), toneMapped: false, color: new THREE.Color(1.25, 1.2, 1.1) });
    const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.18, envMap: env, envMapIntensity: 1.2 });
    const sleeper = pbr('rough_wood', [1, 0.35], { color: '#8a6a52', roughness: 0.9, normalScale: 1.4, rot: Math.PI / 2 });
    const ballast = pbr('gravel_floor_02', [7, 2.2], { color: '#9a958c', roughness: 1, normalScale: 2.2 });
    const platform = pbr('gravel_floor', [44, 8.8], { color: '#ece6dc', roughness: 0.95, normalScale: 1.4 });
    const curb = pbr('concrete_floor_worn_001', [6, 0.3], { color: '#d9cbb2', roughness: 0.9, normalScale: 1.2 });
    return { paint, cream, gold, trim, frame, seam, under, chrome, tyre, hubRed, railSteel, glow, glass, sleeper, ballast, platform, curb };
  }, []);

  const geo = useMemo(() => {
    const len = CAR_X1 - CAR_X0;
    const lower = new RoundedBoxGeometry(len, 1.36, BODY_Z * 2, 6, 0.09);
    const upper = new RoundedBoxGeometry(len, 1.25, BODY_Z * 2 - 0.08, 6, 0.06);
    const roof = new RoundedBoxGeometry(len + 0.1, 0.22, BODY_Z * 2 + 0.06, 6, 0.1);
    const rail = railGeo(60);
    const sleeperG = new RoundedBoxGeometry(0.26, 0.15, 2.05, 3, 0.025);
    // rivets: tiny domes in rows on the red panels
    const r = rnd(7);
    const rv: THREE.BufferGeometry[] = [];
    for (let x = CAR_X0 + 0.3; x < CAR_X1 - 0.2; x += 0.42) {
      for (const y of [BODY_Y0 + 1.18, BODY_Y0 + 0.92]) {
        if (y < BODY_Y0 + 1 && r() < 0.55) continue;
        const s = new THREE.SphereGeometry(0.022, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
        s.rotateX(Math.PI / 2);
        s.translate(x + (r() - 0.5) * 0.05, y, BODY_Z + 0.002);
        rv.push(s);
      }
    }
    return { lower, upper, roof, rail, sleeperG, rivets: mergeGeometries(rv) };
  }, []);
  const parts = useMemo(() => wheelParts(), []);

  const sleepers = useMemo(() => {
    const out: { x: number; rz: number; dz: number; dy: number }[] = [];
    const r = rnd(3);
    for (let x = -22; x < 9; x += 0.62) out.push({ x: x + (r() - 0.5) * 0.05, rz: (r() - 0.5) * 0.03, dz: (r() - 0.5) * 0.06, dy: (r() - 0.5) * 0.012 });
    return out;
  }, []);

  const cx = (CAR_X0 + CAR_X1) / 2;
  const spin = 0;
  return (
    <group>
      {/* --- ground: ballast bed, sleepers, rails, platform --- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-6, 0.03, -0.2]} material={m.ballast} receiveShadow>
        <planeGeometry args={[40, 2.7]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-6, -0.01, 0]} receiveShadow>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial color="#6a6258" roughness={1} />
      </mesh>
      {sleepers.map((s, i) => (
        <mesh key={i} geometry={geo.sleeperG} material={m.sleeper} position={[s.x, 0.07 + s.dy, s.dz]} rotation={[0, s.rz, 0]} castShadow receiveShadow />
      ))}
      {[RG, -RG].map((z) => (
        <mesh key={z} geometry={geo.rail} material={m.railSteel} position={[-6, 0.14, z]} castShadow receiveShadow />
      ))}
      {/* sandy ground beside the track, almost level with the sleepers (their ends sink into it) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-6, 0.005, 1.15 + 4]} material={m.platform} receiveShadow>
        <planeGeometry args={[40, 8]} />
      </mesh>

      {/* --- carriage body --- */}
      <group position={[cx, 0, 0]}>
        <mesh geometry={geo.lower} material={m.paint} position={[0, BODY_Y0 + 0.68, 0]} castShadow receiveShadow />
        <mesh geometry={geo.upper} material={m.cream} position={[0, BODY_Y0 + 1.36 + 0.62, 0]} castShadow receiveShadow />
        <mesh geometry={geo.roof} material={m.under} position={[0, BODY_Y0 + 2.62, 0]} castShadow />
        {/* yellow belt line at the colour split, and a lower stripe */}
        <mesh position={[0, BODY_Y0 + 1.36, BODY_Z + 0.012]} material={m.trim} castShadow>
          <boxGeometry args={[CAR_X1 - CAR_X0, 0.07, 0.05]} />
        </mesh>
        <mesh position={[0, BODY_Y0 + 0.2, BODY_Z + 0.01]} material={m.trim}>
          <boxGeometry args={[CAR_X1 - CAR_X0, 0.06, 0.03]} />
        </mesh>
        <mesh position={[0, 0.62, 0]} material={m.under}>
          <boxGeometry args={[CAR_X1 - CAR_X0 - 0.3, 0.7, 1.0]} />
        </mesh>
        {/* dark skirt under the body */}
        <mesh position={[0, BODY_Y0 - 0.06, 0]} material={m.under}>
          <boxGeometry args={[CAR_X1 - CAR_X0 - 0.2, 0.14, BODY_Z * 2 - 0.12]} />
        </mesh>
      </group>
      <mesh geometry={geo.rivets} material={m.gold} castShadow />
      {/* vertical panel seams + door grab handles */}
      {[-13.6, -10.9, -8.2, -5.5, -2.9, -0.4, 2.3, 4.6].map((x, i) => (
        <group key={i}>
          <mesh position={[x, BODY_Y0 + 0.68, BODY_Z + 0.004]} material={m.seam}>
            <boxGeometry args={[0.025, 1.3, 0.01]} />
          </mesh>
          {i % 2 === 1 && (
            <mesh position={[x + 0.22, BODY_Y0 + 1.7, BODY_Z + 0.06]} material={m.gold} castShadow>
              <capsuleGeometry args={[0.022, 0.42, 4, 10]} />
            </mesh>
          )}
        </group>
      ))}
      {/* windows: dark wood frames with warm-lit interiors */}
      {[-12.2, -9.6, -7.0, -4.4, -1.8, 0.8, 3.4].map((x, i) => (
        <group key={i} position={[x, BODY_Y0 + 1.95, BODY_Z - 0.0]}>
          <mesh material={m.frame} position={[0, 0, 0.012]} castShadow>
            <boxGeometry args={[1.5, 0.92, 0.04]} />
          </mesh>
          <mesh material={m.glow} position={[0, 0, 0.034]}>
            <planeGeometry args={[1.32, 0.76]} />
          </mesh>
          <mesh material={m.glass} position={[0, 0, 0.04]}>
            <planeGeometry args={[1.32, 0.76]} />
          </mesh>
          <mesh material={m.frame} position={[0, 0.06, 0.05]}>
            <boxGeometry args={[1.36, 0.035, 0.02]} />
          </mesh>
        </group>
      ))}
      {/* bogies: wheels on the near side */}
      {[-11.5, -9.4, 0.25, 2.35].map((x, i) => (
        <Wheel key={i} x={x} z={RG + 0.075} side={1} mats={m} parts={parts} spin={spin} />
      ))}
      {[0.25, 2.35].map((x, i) => (
        <mesh key={'f' + i} position={[x, RAIL_TOP + WHEEL_R, 0]} material={m.under}>
          <cylinderGeometry args={[0.07, 0.07, RG * 2, 12]} />
        </mesh>
      ))}
      <mesh position={[1.3, RAIL_TOP + WHEEL_R + 0.12, RG - 0.12]} material={m.under} castShadow>
        <boxGeometry args={[3.4, 0.24, 0.16]} />
      </mesh>
    </group>
  );
}
