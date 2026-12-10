import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { std, canvasTex, rng, outlineMat } from '../shader';
import { GLYPH, MZ_BG, MZ_CREAM } from './mizwalaGlyph';
import { pbrMat, ptex, need } from './pbr';
need(['weathered_planks_diff.jpg', 'weathered_planks_nor_gl.jpg']);

const OLp = outlineMat(0.02, '#1f1d1c');

// ---------- Tank (LT vz.35-style, cartoon proportions) ----------
const steelTex = () =>
  canvasTex('steelpanel', 512, 512, (c) => {
    c.fillStyle = '#727674'; c.fillRect(0, 0, 512, 512);
    const r = rng(3);
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + r() * 0.05})`; c.fillRect(r() * 512, r() * 512, 4 + r() * 30, 2 + r() * 10); }
    c.strokeStyle = 'rgba(20,20,20,0.35)'; c.lineWidth = 2;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, 512); c.stroke(); c.beginPath(); c.moveTo(0, i * 128); c.lineTo(512, i * 128); c.stroke(); }
    c.fillStyle = 'rgba(25,25,25,0.35)';
    for (let i = 0; i <= 4; i++) for (let j = 0; j < 16; j++) { c.beginPath(); c.arc(i * 128 + (i === 4 ? -6 : 6), j * 32 + 16, 2, 0, 7); c.fill(); }
    // chipped paint (bare metal flecks) and grime streaks under the plate seams
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(170,165,155,${0.25 + r() * 0.35})`; c.beginPath(); c.ellipse(r() * 512, r() * 512, 1 + r() * 4, 1 + r() * 2.5, r() * 3, 0, 7); c.fill(); }
    for (let i = 1; i < 4; i++) for (let j = 0; j < 10; j++) { const x = r() * 512; const g = c.createLinearGradient(0, i * 128, 0, i * 128 + 60); g.addColorStop(0, 'rgba(30,26,20,0.35)'); g.addColorStop(1, 'rgba(30,26,20,0)'); c.fillStyle = g; c.fillRect(x, i * 128, 3 + r() * 6, 60); }
    // rust/wear streaks
    for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(110,80,55,${0.05 + r() * 0.1})`; c.fillRect(r() * 512, r() * 512, 2 + r() * 4, 20 + r() * 60); }
  }, [1, 1]);
// road dust caked on the lower hull/tracks + speckled dirt: machines that have been driven
function dirtify(m: THREE.MeshStandardMaterial, key: string) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        float nz = fract(sin(dot(floor(vWPos * 24.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float lowK = smoothstep(1.05, 0.15, vWPos.y);
        float dust = clamp(lowK * (0.55 + 0.45 * nz), 0.0, 1.0) * 0.6;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.36, 0.28), dust);
        diffuseColor.rgb *= 0.92 + 0.16 * nz;
      }`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const steel = dirtify(std('#ffffff', 0, { map: steelTex(), roughness: 0.6, metalness: 0.3 }), 'dirtA');
const steelDark = dirtify(std('#3d3f3d', 0, { roughness: 0.7, metalness: 0.2 }), 'dirtB');
const trackTex = () =>
  canvasTex('tracklinks', 64, 512, (c) => {
    c.fillStyle = '#2a2a29'; c.fillRect(0, 0, 64, 512);
    for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? '#3a3937' : '#232322'; c.fillRect(0, i * 16, 64, 12); c.fillStyle = '#4a4744'; c.fillRect(6, i * 16 + 3, 52, 3); }
  }, [1, 1]);
const trackMat = dirtify(std('#ffffff', 0, { map: trackTex(), roughness: 0.9 }), 'dirtC');


// rows of rivets/bolts as one instanced mesh (cheap, catches the light like the reference's riveted plates)
function Bolts({ rows, r = 0.022 }: { rows: { a: [number, number, number]; b: [number, number, number]; n: number }[]; r?: number }) {
  const mesh = useMemo(() => {
    const total = rows.reduce((k, w) => k + w.n, 0);
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), steelDark, total);
    const o = new THREE.Object3D(); let i = 0;
    for (const w of rows) for (let j = 0; j < w.n; j++) {
      const k = w.n === 1 ? 0 : j / (w.n - 1);
      o.position.set(w.a[0] + (w.b[0] - w.a[0]) * k, w.a[1] + (w.b[1] - w.a[1]) * k, w.a[2] + (w.b[2] - w.a[2]) * k);
      o.updateMatrix(); m.setMatrixAt(i++, o.matrix);
    }
    m.castShadow = false;
    return m;
  }, []);
  useEffect(() => () => { mesh.geometry.dispose(); mesh.dispose(); }, []);
  return <primitive object={mesh} />;
}
const woodTone = std('#7a5a3a', 0, { roughness: 0.9 });
const slitMat = std('#121313', 0, { roughness: 0.4 });

export function Tank({ position, rotY = 0, s = 1, children }: { position: [number, number, number]; rotY?: number; s?: number; children?: React.ReactNode }) {
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      {/* running gear: track loop (top/bottom runs + wrapped ends), road wheels in bogies, sprocket, idler, return rollers */}
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.98, 0, 0]}>
          <mesh material={trackMat} position={[0, 0.05, 0]} castShadow receiveShadow><boxGeometry args={[0.44, 0.07, 3.0]} /></mesh>
          <mesh material={trackMat} position={[0, 0.76, 0]} castShadow><boxGeometry args={[0.44, 0.06, 3.5]} /></mesh>
          <mesh material={trackMat} position={[0, 0.44, 1.75]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.34, 0.34, 0.44, 22, 1, true]} /></mesh>
          <mesh material={trackMat} position={[0, 0.4, -1.62]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.44, 22, 1, true]} /></mesh>
          <mesh material={steelDark} position={[0, 0.44, 1.75]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.28, 0.28, 0.3, 14]} /></mesh>
          <mesh material={steelDark} position={[0, 0.4, -1.62]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.24, 0.24, 0.3, 14]} /></mesh>
          {[-1.05, -0.65, -0.15, 0.25, 0.75, 1.15].map((z, i) => (
            <group key={i} position={[0, 0.24, z]}>
              <mesh material={steelDark} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.19, 0.19, 0.34, 16]} /></mesh>
              <mesh material={steel} position={[sd * 0.175, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.09, 0.03, 10]} /></mesh>
            </group>
          ))}
          {[-0.9, 0.1, 1.0].map((z, i) => (
            <mesh key={'b' + i} material={steel} position={[sd * 0.18, 0.3, z]} castShadow><boxGeometry args={[0.06, 0.18, 0.55]} /></mesh>
          ))}
          {[-0.8, 0.2, 1.1].map((z, i) => (
            <mesh key={'r' + i} material={steelDark} position={[0, 0.66, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.3, 10]} /></mesh>
          ))}
          <mesh material={steel} position={[0, 0.82, 0]} castShadow>
            <boxGeometry args={[0.52, 0.04, 4.0]} />
          </mesh>
        </group>
      ))}
      {/* hull */}
      <mesh material={steel} position={[0, 0.98, -0.1]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.62, 3.5]} />
      </mesh>
      {/* sloped front glacis */}
      <mesh material={steel} position={[0, 0.9, 1.75]} rotation={[0.9, 0, 0]} castShadow>
        <boxGeometry args={[1.55, 0.55, 0.12]} />
      </mesh>
      {/* driver plate + visor */}
      <mesh material={steel} position={[-0.35, 1.34, 1.05]} castShadow>
        <boxGeometry args={[0.6, 0.3, 0.5]} />
      </mesh>
      <mesh material={steelDark} position={[-0.35, 1.38, 1.31]}>
        <boxGeometry args={[0.3, 0.06, 0.02]} />
      </mesh>
      {/* hull MG */}
      <mesh material={steelDark} position={[0.35, 1.25, 1.55]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.6, 10]} />
      </mesh>
      {/* turret */}
      <group position={[0, 1.29, -0.25]}>
        <mesh material={steel} position={[0, 0.33, 0]} castShadow>
          <boxGeometry args={[1.25, 0.62, 1.55]} />
        </mesh>
        <mesh material={steel} position={[0, 0.3, 0.86]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[1.15, 0.56, 0.3]} />
        </mesh>
        {/* main gun + mantlet (offset left like the reference) */}
        <mesh material={steel} position={[-0.22, 0.3, 1.02]} castShadow>
          <boxGeometry args={[0.5, 0.36, 0.2]} />
        </mesh>
        <mesh material={steelDark} position={[-0.25, 0.3, 1.45]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.095, 0.75, 16]} />
        </mesh>
        <mesh material={steelDark} position={[-0.25, 0.3, 1.84]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.08, 16]} />
        </mesh>
        <mesh material={trackMat} position={[-0.25, 0.3, 1.885]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.06, 16]} />
        </mesh>
        <mesh material={steelDark} position={[0.3, 0.32, 1.02]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />
        </mesh>
        {/* hatch flaps open */}
        {[-1, 1].map((s2) => (
          <mesh key={s2} material={steelDark} position={[-0.1 + s2 * 0.33, 1.05, -0.15]} rotation={[0, 0, -s2 * 0.35]} castShadow>
            <boxGeometry args={[0.05, 0.42, 0.34]} />
          </mesh>
        ))}
        {/* cupola */}
        <mesh material={steel} position={[-0.1, 0.78, -0.15]} castShadow>
          <cylinderGeometry args={[0.36, 0.38, 0.3, 24]} />
        </mesh>
        <mesh material={steelDark} position={[-0.1, 0.88, -0.15]}>
          <torusGeometry args={[0.32, 0.03, 8, 24]} />
        </mesh>
        <group position={[-0.1, 0.86, -0.15]}>{children}</group>
      </group>
      {/* fender stowage */}
      {[-1, 1].map((s2) => (
        <group key={'st' + s2}>
          <mesh material={steelDark} position={[s2 * 0.98, 0.9, -0.6]} castShadow><boxGeometry args={[0.36, 0.22, 0.9]} /></mesh>
          <mesh material={steelDark} position={[s2 * 0.98, 0.86, 0.6]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 1.2, 8]} /></mesh>
          <mesh material={steelDark} position={[s2 * 0.55, 1.2, 1.62]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.08, 0.1, 12]} /></mesh>
          <mesh position={[s2 * 0.55, 1.2, 1.68]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.055, 12]} /><meshBasicMaterial color="#d8d2b8" /></mesh>
          <mesh material={steelDark} position={[s2 * 0.8, 1.12, 1.35]}><boxGeometry args={[0.03, 0.08, 0.25]} /></mesh>
        </group>
      ))}
      <mesh material={steelDark} position={[-0.45, 1.05, -1.95]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, 0.5, 10]} /></mesh>
      {/* rivets, vision slits, antenna, spare track links */}
      <Bolts rows={[
        { a: [-0.74, 1.3, -1.8], b: [-0.74, 1.3, 1.6], n: 18 }, { a: [0.74, 1.3, -1.8], b: [0.74, 1.3, 1.6], n: 18 },
        { a: [-0.72, 1.24, 1.665], b: [0.72, 1.24, 1.665], n: 10 }, { a: [-0.72, 0.74, 1.665], b: [0.72, 0.74, 1.665], n: 10 },
        { a: [-0.6, 1.94, -1.0], b: [-0.6, 1.94, 0.5], n: 9 }, { a: [0.6, 1.94, -1.0], b: [0.6, 1.94, 0.5], n: 9 },
        { a: [-0.635, 1.62, -0.95], b: [-0.635, 1.62, 0.45], n: 8 }, { a: [0.635, 1.62, -0.95], b: [0.635, 1.62, 0.45], n: 8 },
        { a: [-0.55, 1.88, 0.6], b: [0.55, 1.88, 0.6], n: 8 }, { a: [-0.55, 1.4, 0.72], b: [0.55, 1.4, 0.72], n: 8 },
        { a: [-0.05, 1.47, 1.31], b: [-0.62, 1.47, 1.31], n: 5 },
      ]} />
      {[[-0.64, 1.74, -0.05, 0], [0.64, 1.74, -0.05, 0], [0.32, 1.72, 0.66, 1], [-0.62, 1.42, 1.05, 0]].map(([x, y, z, f], i) => (
        <mesh key={'sl' + i} material={slitMat} position={[x, y, z]}><boxGeometry args={f ? [0.22, 0.035, 0.03] : [0.03, 0.035, 0.22]} /></mesh>
      ))}
      <mesh material={steelDark} position={[0.52, 2.75, -1.05]} rotation={[-0.12, 0, 0.05]}><cylinderGeometry args={[0.008, 0.014, 1.7, 5]} /></mesh>
      <mesh material={steelDark} position={[0.52, 1.95, -1.0]}><cylinderGeometry args={[0.04, 0.05, 0.08, 8]} /></mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={'tl' + i} material={trackMat} position={[0.3, 1.05 - i * 0.09, 1.72 + i * 0.07]} rotation={[0.9, 0, 0]} castShadow><boxGeometry args={[0.42, 0.075, 0.05]} /></mesh>
      ))}
      <mesh material={steelDark} position={[-0.62, 0.86, 1.86]} rotation={[0, 0, 0]}><boxGeometry args={[0.06, 0.06, 0.18]} /></mesh>
      <mesh material={steelDark} position={[0.62, 0.86, 1.86]}><boxGeometry args={[0.06, 0.06, 0.18]} /></mesh>
      {/* jerry can + shovel on the right fender */}
      <mesh material={steelDark} position={[0.98, 0.98, 1.2]} castShadow><boxGeometry args={[0.28, 0.34, 0.12]} /></mesh>
      <mesh material={woodTone} position={[-0.98, 0.84, 1.0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.018, 0.018, 0.9, 6]} /></mesh>
      <mesh material={steelDark} position={[-0.98, 0.84, 1.5]}><boxGeometry args={[0.16, 0.02, 0.2]} /></mesh>
      {/* tools / boxes */}
      <mesh material={steelDark} position={[0.55, 1.33, -1.4]}>
        <boxGeometry args={[0.35, 0.12, 0.8]} />
      </mesh>
    </group>
  );
}

// ---------- Guard booth ----------
const plankTex = () =>
  canvasTex('planks', 256, 512, (c) => {
    c.fillStyle = '#8a7c69'; c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#7f725f' : '#948672';
      c.fillRect(i * 32, 0, 32, 512);
      c.fillStyle = 'rgba(60,40,20,0.45)'; c.fillRect(i * 32, 0, 3, 512);
    }
  });
const chevronTex = () =>
  canvasTex('chevron', 256, 512, (c) => {
    c.fillStyle = '#f2eee6'; c.fillRect(0, 0, 256, 512);
    const cols = ['#2b4f9a', '#f2eee6', '#c9333b', '#f2eee6'];
    c.lineWidth = 34;
    for (let i = -2; i < 14; i++) {
      c.strokeStyle = cols[(i + 8) % 4];
      c.beginPath(); c.moveTo(0, i * 48 - 70); c.lineTo(128, i * 48); c.lineTo(256, i * 48 - 70); c.stroke();
    }
    c.strokeStyle = '#3a2c20'; c.lineWidth = 16; c.strokeRect(0, 0, 256, 512);
  });
const shingleTex = () =>
  canvasTex('shingle', 256, 256, (c) => {
    c.fillStyle = '#4b3833'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      c.fillStyle = (x + y) % 3 ? '#56403a' : '#3e2e2a';
      c.fillRect(x * 32 + (y % 2) * 16, y * 32, 30, 30);
    }
  });

const barberTex = () =>
  canvasTex('barber', 64, 512, (c) => {
    c.fillStyle = '#f2eee6'; c.fillRect(0, 0, 64, 512);
    const cols = ['#c9333b', '#f2eee6', '#2b4f9a', '#f2eee6'];
    c.lineWidth = 22;
    for (let i = -20; i < 40; i++) { c.strokeStyle = cols[((i % 4) + 4) % 4]; c.beginPath(); c.moveTo(-10, i * 22); c.lineTo(74, i * 22 - 50); c.stroke(); }
  });
export function Booth({ position, rotY = 0, s = 1, children }: { position: [number, number, number]; rotY?: number; s?: number; children?: React.ReactNode }) {
  const wood = useMemo(() => pbrMat('weathered_planks', [1, 2.2], { color: '#cdbba6', nScale: 1.4 }), []);
  // painted stripes keep their colours but get the planks' relief + worn roughness underneath
  const chev = useMemo(() => std('#ffffff', 0, { map: chevronTex(), normalMap: ptex('weathered_planks_nor_gl.jpg', false, [1, 2.2]), roughness: 0.9, normalScale: new THREE.Vector2(1.2, 1.2) }), []);
  const barber = useMemo(() => std('#ffffff', 0, { map: barberTex(), normalMap: ptex('weathered_planks_nor_gl.jpg', false, [0.2, 2.2]), roughness: 0.75, normalScale: new THREE.Vector2(1.0, 1.0) }), []);
  const roof = useMemo(() => pbrMat('weathered_planks', [2, 1], { color: '#a89480', nScale: 1.5 }), []);
  const dark = useMemo(() => std('#141110', 0), []);
  const trim = useMemo(() => std('#4a3c30', 0), []);
  const W = 0.95, H = 2.25, D = 0.95;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      <mesh material={wood} position={[0, H / 2 + 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
      </mesh>
      {/* plinth */}
      <mesh material={trim} position={[0, 0.05, 0]} castShadow><boxGeometry args={[W + 0.12, 0.1, D + 0.12]} /></mesh>
      {/* front: dark doorway framed by barber stripes */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} material={barber} position={[sd * (W / 2 - 0.1), H / 2 + 0.08, D / 2 + 0.003]}>
          <planeGeometry args={[0.18, H - 0.02]} />
        </mesh>
      ))}
      <mesh material={barber} position={[0, H - 0.02, D / 2 + 0.003]} rotation={[0, 0, Math.PI / 2]}>
        <planeGeometry args={[0.16, W - 0.02]} />
      </mesh>
      <mesh material={dark} position={[0, H / 2 - 0.02, D / 2 + 0.004]}>
        <planeGeometry args={[W - 0.38, H - 0.3]} />
      </mesh>
      <group position={[0, 0.1, D / 2 + 0.06]}>{children}</group>
      {/* side chevrons */}
      {[-1, 1].map((sd) => (
        <mesh key={'c' + sd} material={chev} position={[sd * (W / 2 + 0.003), H / 2 + 0.08, 0]} rotation={[0, sd * Math.PI / 2, 0]}>
          <planeGeometry args={[D - 0.02, H - 0.04]} />
        </mesh>
      ))}
      {/* hip roof with overhang */}
      <mesh material={roof} position={[0, H + 0.34, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.92, 0.5, 4, 1]} />
      </mesh>
      <mesh material={trim} position={[0, H + 0.1, 0]}><boxGeometry args={[W + 0.28, 0.06, D + 0.28]} /></mesh>
    </group>
  );
}

// ---------- Flag ----------
// page flag: Mizwala logo (cream glyph on slate) with a faint woven texture
const czTex = () =>
  canvasTex('mzflag', 768, 512, (c) => {
    c.fillStyle = MZ_BG; c.fillRect(0, 0, 768, 512);
    const r = rng(12);
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},0.035)`; c.fillRect(r() * 768, r() * 512, 1 + r() * 2, 1); }
    // glyph: alpha mask -> cream layer -> centred on the cloth
    const g = document.createElement('canvas'); g.width = GLYPH.w; g.height = GLYPH.h;
    const gc = g.getContext('2d')!; const id = gc.createImageData(GLYPH.w, GLYPH.h);
    const bin = atob(GLYPH.b64); const cr = new THREE.Color(MZ_CREAM);
    for (let i = 0; i < GLYPH.w * GLYPH.h; i++) {
      id.data[i * 4] = Math.round(cr.r * 255); id.data[i * 4 + 1] = Math.round(cr.g * 255); id.data[i * 4 + 2] = Math.round(cr.b * 255);
      id.data[i * 4 + 3] = bin.charCodeAt(i);
    }
    gc.putImageData(id, 0, 0);
    const gw = 768 * 0.66, gh = gw * GLYPH.h / GLYPH.w;
    c.imageSmoothingQuality = 'high';
    c.drawImage(g, (768 - gw) / 2, (512 - gh) / 2, gw, gh);
  });

export function Flag({ position, t, height = 5.6, striped = false }: { position: [number, number, number]; t: number; height?: number; striped?: boolean }) {
  const W = 1.45, H = 0.97;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, H, 28, 14);
    g.translate(W / 2, 0, 0);
    return g;
  }, []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3], y = base[i * 3 + 1];
    const k = x / W;
    const z = Math.sin(x * 3.1 - t * 8.5) * 0.16 * k + Math.sin(y * 2.2 + x * 1.3 - t * 5.3) * 0.06 * k;
    pos.setXYZ(i, x - k * k * 0.12, y - k * 0.12 + Math.sin(x * 2.5 - t * 6) * 0.03 * k, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const mat = useMemo(() => std('#ffffff', 0, { map: czTex(), side: THREE.DoubleSide, roughness: 0.8 }), []);
  const pole = useMemo(() => (striped ? std('#ffffff', 0, { map: stripeTex(), roughness: 0.5 }) : std('#e9e5dc', 0, { roughness: 0.5 })), [striped]);
  return (
    <group position={position}>
      <mesh material={pole} position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.06, height, 12]} />
      </mesh>
      <mesh material={pole} position={[0, height + 0.05, 0]}>
        <sphereGeometry args={[0.09, 12, 10]} />
      </mesh>
      <mesh geometry={geo} material={mat} position={[0.05, height - H / 2 - 0.1, 0]} rotation={[0, 0.55, 0]} castShadow />
    </group>
  );
}

// ---------- Barrier (raised boom) ----------
const stripeTex = () =>
  canvasTex('boomstripe', 32, 256, (c) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f3efe8' : '#c9343a'; c.fillRect(0, i * 32, 32, 32); }
  }, [1, 3]);
export function Barrier({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const m = useMemo(() => std('#ffffff', 0, { map: stripeTex(), roughness: 0.5 }), []);
  const post = useMemo(() => std('#55463a', 0), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh material={post} position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[0.28, 1.1, 0.28]} />
      </mesh>

      <mesh material={post} position={[0.0, 0.85, 0.0]}>
        <boxGeometry args={[0.4, 0.25, 0.45]} />
      </mesh>
    </group>
  );
}

// ---------- Czech hedgehog ----------
const rust = std('#4a3d34', 0, { roughness: 0.75, metalness: 0.3 });
// weathered steel: dark grey-brown base, orange rust streaks running down, pitting, bright worn edges
const rustTex = () =>
  canvasTex('ruststeel', 256, 512, (c) => {
    const r = rng(23);
    c.fillStyle = '#76563f'; c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 2500; i++) { const v = r(); c.fillStyle = v < 0.5 ? `rgba(30,22,18,${0.15 + r() * 0.25})` : `rgba(150,80,40,${0.12 + r() * 0.25})`; c.fillRect(r() * 256, r() * 512, 1 + r() * 4, 1 + r() * 4); }
    for (let i = 0; i < 70; i++) { const x = r() * 256, y = r() * 512, w = 2 + r() * 8, h = 30 + r() * 140; const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(176,92,40,0.55)'); g.addColorStop(1, 'rgba(176,92,40,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); }
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(95,95,92,${0.2 + r() * 0.3})`; c.beginPath(); c.ellipse(r() * 256, r() * 512, 4 + r() * 16, 3 + r() * 10, r() * 3, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(170,150,130,0.35)'; c.fillRect(0, 0, 6, 512); c.fillRect(250, 0, 6, 512);
  }, [1, 1]);
const hogSteel = pbrMat('rust_coarse_01', [0.25, 1.8], { metalness: 0.35, nScale: 1.6, color: '#e6d6c8' });
// angle-iron beam (L profile) — the real Czech hedgehog is three riveted angle irons, not square sticks
const angleGeo = (() => {
  const L = 1.6, W = 0.13, T = 0.014;
  const a = new THREE.BoxGeometry(W, L, T); a.translate(0, 0, -W / 2 + T / 2);
  const b = new THREE.BoxGeometry(T, L, W); b.translate(-W / 2 + T / 2, 0, 0);
  return mergeGeometries([a, b])!;
})();
const plateGeo = new THREE.BoxGeometry(0.22, 0.22, 0.012);
const hogBolt = new THREE.SphereGeometry(0.014, 6, 4);
export function Hedgehog({ position, rotY = 0, s = 1 }: { position: [number, number, number]; rotY?: number; s?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      <group position={[0, 0.58, 0]}>
        {[
          [0.62, 0, 0.78],
          [-0.62, 0, -0.78],
          [0, Math.PI / 2, 0.78],
        ].map((r, i) => (
          <mesh key={i} geometry={angleGeo} material={hogSteel} rotation={[r[0], r[1], r[2]]} castShadow receiveShadow />
        ))}
        {/* gusset plates + rivets where the beams cross */}
        {[0, 1].map((i) => (
          <group key={'g' + i} rotation={[0, i * Math.PI / 2, 0.3 * (i ? 1 : -1)]}>
            <mesh geometry={plateGeo} material={hogSteel} castShadow />
            {[[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]].map(([x, y], j) => (
              <mesh key={j} geometry={hogBolt} material={hogSteel} position={[x, y, 0.01]} />
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}

// ---------- Trees ----------
const birchTex = () =>
  canvasTex('birch', 128, 512, (c) => {
    c.fillStyle = '#efece6'; c.fillRect(0, 0, 128, 512);
    const r = rng(7);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(30,28,26,' + (0.5 + r() * 0.5) + ')';
      c.fillRect(r() * 128, r() * 512, 12 + r() * 30, 3 + r() * 5);
    }
  });

export function clumps(seed: number, h: number, w: number, n: number, shape: 'birch' | 'round' | 'cone') {
  const r = rng(seed);
  const out: { x: number; y: number; z: number; rad: number; col: number }[] = [];
  if (shape === 'birch') {
    // stacked, slightly offset tiers of soft blobs (like the reference birches)
    // a few big stacked lumpy masses (fewer, larger lumps read as a real crown, many small ones read as bubbles)
    const tiers = 5 + Math.floor(r() * 2);
    for (let j = 0; j < tiers; j++) {
      const k = j / (tiers - 1);
      const y = h * 0.5 + k * h * 0.45;
      const wid = w * (0.6 + 0.4 * Math.sin(Math.PI * (0.25 + k * 0.7)));
      const cnt = 2 + Math.floor(r() * 2);
      const ox = (r() - 0.5) * w * 0.3;
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + r() * 1.5;
        if (r() < 0.18) continue; // gaps: sky and branches show through
        out.push({ x: ox + Math.cos(a) * wid * (0.15 + r() * 0.3), y: y + (r() - 0.5) * 0.6, z: Math.sin(a) * wid * 0.25, rad: wid * (0.22 + r() * 0.16), col: r() });
      }
    }
    return out;
  }
  for (let i = 0; i < Math.min(n, 14); i++) {
    const y = h * 0.35 + r() * h * 0.6;
    const span = Math.sin(((y - h * 0.4) / (h * 0.6)) * Math.PI) * 0.5 + 0.5;
    const x = (r() - 0.5) * w * span, z = (r() - 0.5) * w * span * 0.8;
    out.push({ x, y, z, rad: (0.32 + r() * 0.34) * (w / 1.8), col: r() });
  }
  return out;
}
// smooth 3D value noise (deterministic) for lumpy, painterly foliage masses
function hash3(x: number, y: number, z: number) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a: number, b: number, k: number) => a + (b - a) * k;
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
// one foliage mass: displaced sphere (irregular lumps, flatter shaded underside) — never a clean ball
export function lumpyGeo(rad: number, seed: number, sy = 0.82, detail = 3) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
  // weld the faces so the lumps shade smoothly (icosahedra come unindexed = faceted low-poly look)
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position as THREE.BufferAttribute;
  const o = seed * 17.3;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = noise3(x * 1.6 + o, y * 1.6, z * 1.6) * 0.4 + noise3(x * 4.2 + o, y * 4.2 + 3, z * 4.2) * 0.18 + noise3(x * 9 + o, y * 9, z * 9) * 0.06;
    let r = rad * (1 + n);
    let yy = y * sy;
    if (yy < 0) yy *= 0.55; // flatter underside like real crowns
    p.setXYZ(i, x * r, yy * r, z * r);
  }
  g.computeVertexNormals();
  return g;
}
function foliage(seed: number, h: number, w: number, palette: string[], n: number, shape: 'birch' | 'round' | 'cone', detail = 3) {
  const r = rng(seed + 7);
  const geos: THREE.BufferGeometry[] = [];
  const dark = new THREE.Color('#4a2a14');
  for (const cl of clumps(seed, h, w, n, shape)) {
    const g = lumpyGeo(cl.rad * 0.95, seed * 31 + geos.length, shape === 'birch' ? 0.88 : 0.85 + r() * 0.15, detail);
    g.translate(cl.x, cl.y, cl.z);
    const col = new THREE.Color(palette[Math.floor(cl.col * palette.length)]);
    const nrm = g.attributes.normal as THREE.BufferAttribute;
    const cols = new Float32Array(g.attributes.position.count * 3);
    const tmp = new THREE.Color();
    for (let j = 0; j < g.attributes.position.count; j++) {
      const ny = nrm.getY(j);
      // painted crown: warm lit top, deep brown underside, inner lumps darker (AO)
      const pY = g.attributes.position.getY(j);
      const inner = Math.min(1, Math.max(0, (pY - h * 0.35) / (h * 0.6)));
      const top = Math.min(1, Math.max(0, ny * 0.6 + 0.45));
      tmp.copy(dark).lerp(col, 0.35 + 0.65 * top).multiplyScalar(0.8 + 0.3 * inner);
      cols[j * 3] = tmp.r; cols[j * 3 + 1] = tmp.g; cols[j * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geos.push(g);
  }
  return mergeGeometries(geos)!;
}

// painted leaf detail for crowns: thousands of small leaf marks (light tops, dark gaps), sampled triplanar
const leafDetailTex = () => {
  const t = canvasTex('leafdetail', 512, 512, (c) => {
    const r = rng(321);
    c.fillStyle = '#2c2c2c'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const x = r() * 512, y = r() * 512, a = r() * Math.PI, L = 7 + r() * 9, W = L * (0.38 + r() * 0.2);
      const v = Math.floor(120 + r() * 135);
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
        if (x + ox < -20 || x + ox > 532 || y + oy < -20 || y + oy > 532) continue;
        c.save(); c.translate(x + ox, y + oy); c.rotate(a);
        c.fillStyle = 'rgba(20,20,20,0.35)'; c.beginPath(); c.ellipse(1.5, 1.5, L / 2, W / 2, 0, 0, 7); c.fill();
        c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.moveTo(-L / 2, 0); c.quadraticCurveTo(0, -W, L / 2, 0); c.quadraticCurveTo(0, W, -L / 2, 0); c.fill();
        c.restore();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return t;
};
export function leafify(m: THREE.MeshStandardMaterial, key: string) {
  const prev = m.onBeforeCompile;
  const uLeaf = { value: leafDetailTex() };
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.uLeaf = uLeaf;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uLeaf; varying vec3 vWN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 bw = pow(abs(vWN), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
          vec3 q = vWPos * 0.38;
          float lf = texture2D(uLeaf, q.yz).r * bw.x + texture2D(uLeaf, q.xz).r * bw.y + texture2D(uLeaf, q.xy).r * bw.z;
          diffuseColor.rgb *= mix(0.5, 1.3, lf);
          // ragged leafy silhouette: near the rim (surface turning away from the eye) cut out the gaps between leaves
          vec3 Vd = normalize(cameraPosition - vWPos);
          float rim = 1.0 - abs(dot(normalize(vWN), Vd));
          if (rim > 0.5 && lf < mix(0.3, 0.8, (rim - 0.5) / 0.5)) discard;
        }`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const leafMat = leafify(std('#ffffff', 0, { vertexColors: true, roughness: 0.9 }, 0), 'leafA');
const leafSway = leafify(std('#ffffff', 0, { vertexColors: true, roughness: 0.9 }, 0.012), 'leafB');
export const ORANGE = ['#eec26e', '#f4cd7c', '#e5b462', '#f6d488', '#dfaa5c'];
export const RED = ['#d6845a', '#c97650', '#e09468', '#bf6c48'];
export const MIXED = ['#d98a22', '#c9572a', '#e8b03a', '#8a9a3a', '#b8452a'];
export const CONIF = ['#36523a', '#3e5d42', '#2f4934'];
const coneMat = std('#2f4d31', 0, { roughness: 1 });

export function Tree({ position, h = 5, w = 1.8, kind = 'birch', palette = ORANGE, seed = 1, n = 26, sway = true }: {
  position: [number, number, number]; h?: number; w?: number; kind?: 'birch' | 'round' | 'cone'; palette?: string[]; seed?: number; n?: number; sway?: boolean;
}) {
  const geo = useMemo(() => foliage(seed, h, w, palette, n, kind, position[2] > -26 ? 3 : 1), [seed, h, w, kind, n]);
  useEffect(() => () => geo.dispose(), [geo]);
  const trunk = useMemo(
    () => (kind === 'birch' ? std('#ffffff', 0, { map: birchTex(), roughness: 0.7 }) : pbrMat('bark_brown_02', [1, 3], { color: kind === 'cone' ? '#c8b8a8' : '#e8dccc', nScale: 1.5 })),
    [kind]
  );
  return (
    <group position={position}>
      {kind === 'cone' ? (
        <mesh material={coneMat} position={[0, h * 0.55, 0]} castShadow>
          <coneGeometry args={[w * 0.45, h * 0.9, 9]} />
        </mesh>
      ) : (
        <>
          <mesh material={trunk} position={[0, h * 0.5, 0]} castShadow>
            <cylinderGeometry args={[kind === 'birch' ? 0.075 : 0.12, kind === 'birch' ? 0.11 : 0.16, h, 10]} />
          </mesh>
          <mesh geometry={geo} material={sway ? leafSway : leafMat} castShadow receiveShadow />
        </>
      )}
    </group>
  );
}

// ---------- Telegraph poles + wires ----------
const woodPole = pbrMat('rough_wood', [0.5, 3.5], { color: '#9a8470', nScale: 1.3 });
const wireMat = std('#1d1c1b', 0, { roughness: 0.6 });
export function Poles({ pts }: { pts: [number, number][] }) {
  // NOTE: pts is a fresh array literal every render — memo on its contents, or the wires leak every frame
  const H = 7.2;
  const wires = useMemo(() => {
    const out: THREE.TubeGeometry[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      for (const dx of [-0.55, 0.55]) {
        const a = new THREE.Vector3(pts[i][0] + dx, H - 0.35, pts[i][1]);
        const b = new THREE.Vector3(pts[i + 1][0] + dx, H - 0.35, pts[i + 1][1]);
        const mid = a.clone().lerp(b, 0.5); mid.y -= 0.6;
        out.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, 0.014, 4));
      }
    }
    return out;
  }, [JSON.stringify(pts)]);
  return (
    <group>
      {pts.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh material={woodPole} position={[0, H / 2, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.11, H, 10]} />
          </mesh>
          <mesh material={woodPole} position={[0, H - 0.35, 0]} castShadow>
            <boxGeometry args={[1.3, 0.1, 0.1]} />
          </mesh>
        </group>
      ))}
      {wires.map((g, i) => (
        <mesh key={i} geometry={g} material={wireMat} />
      ))}
    </group>
  );
}

// ---------- Simple village house ----------
const wall = std('#ece3d3', 0);
const roofRed = std('#b8442f', 0);
// village house: plaster walls with windows/door/chimney, clay-tile gable roof
const plasterTex = () => canvasTex('plaster', 256, 256, (c) => {
  const r = rng(31); c.fillStyle = '#ece4d4'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '120,105,90' : '255,250,240'},${0.04 + r() * 0.06})`; c.fillRect(r() * 256, r() * 256, 2 + r() * 10, 2 + r() * 6); }
  c.fillStyle = 'rgba(110,95,80,0.18)'; c.fillRect(0, 230, 256, 26);
}, [1, 1]);
const tileTex = () => canvasTex('rooftiles', 256, 256, (c) => {
  const r = rng(41); c.fillStyle = '#9c3f2a'; c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < 256; x += 16) {
    const v = 0.85 + r() * 0.3; c.fillStyle = `rgb(${Math.round(176 * v)},${Math.round(74 * v)},${Math.round(48 * v)})`;
    c.beginPath(); c.ellipse(x + 8, y + 10, 7.5, 9, 0, 0, Math.PI); c.fill();
    c.fillStyle = 'rgba(40,15,10,0.35)'; c.fillRect(x, y + 14, 16, 2);
  }
}, [3, 2]);
const plaster = pbrMat('white_plaster_02', [2.5, 1.4], { color: '#f4ecdc', nScale: 1.2 });
const tiles = pbrMat('clay_roof_tiles', [3, 2], { color: '#e8d0c0', nScale: 1.4 });
const winMat = std('#1d2430', 0, { roughness: 0.25, metalness: 0.3 });
const frameMat = std('#f3efe6', 0);
const doorMat = std('#5a3b26', 0);
const roofGeo = (() => {
  // triangular prism: ridge along x
  const W = 5.6, D = 4.6, H = 2.1;
  const sh = new THREE.Shape(); sh.moveTo(-D / 2, 0); sh.lineTo(D / 2, 0); sh.lineTo(0, H); sh.lineTo(-D / 2, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false });
  g.rotateY(Math.PI / 2); g.translate(-W / 2, 0, 0);
  return g;
})();
export function House({ position, rotY = 0, s = 1 }: { position: [number, number, number]; rotY?: number; s?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      <mesh material={plaster} position={[0, 1.4, 0]}><boxGeometry args={[5, 2.8, 4]} /></mesh>
      <mesh material={tiles} geometry={roofGeo} position={[0, 2.8, 0]} />
      <mesh material={plaster} position={[1.3, 3.9, 0.6]}><boxGeometry args={[0.45, 1.2, 0.45]} /></mesh>
      {[-1.6, -0.5, 1.6].map((x, i) => (
        <group key={i} position={[x, 1.6, 2.005]}>
          <mesh material={frameMat}><planeGeometry args={[0.8, 0.95]} /></mesh>
          <mesh material={winMat} position={[0, 0, 0.005]}><planeGeometry args={[0.62, 0.78]} /></mesh>
        </group>
      ))}
      <mesh material={doorMat} position={[0.55, 0.95, 2.005]}><planeGeometry args={[0.8, 1.9]} /></mesh>
      {[-1.2, 1.2].map((x, i) => (
        <group key={'s' + i} position={[2.505, 1.6, x]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={frameMat}><planeGeometry args={[0.8, 0.95]} /></mesh>
          <mesh material={winMat} position={[0, 0, 0.005]}><planeGeometry args={[0.62, 0.78]} /></mesh>
        </group>
      ))}
    </group>
  );
}

// haystack: rounded straw stack (lathe profile) with straw streak texture
const strawTex = () => canvasTex('straw', 256, 256, (c) => {
  const r = rng(51); c.fillStyle = '#c9a24e'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = r(); c.strokeStyle = v < 0.5 ? `rgba(120,85,30,${0.2 + r() * 0.3})` : `rgba(240,214,140,${0.25 + r() * 0.35})`; c.lineWidth = 1 + r() * 1.5; const x = r() * 256, y = r() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 10, y + 8 + r() * 18); c.stroke(); }
}, [3, 2]);
const strawMat = std('#ffffff', 0, { map: strawTex(), roughness: 1 });
const stackGeo = (() => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) { const k = i / 16; const y = k * 2.3; const r = 1.05 * Math.sin(Math.acos(Math.max(-1, Math.min(1, (k - 0.35) / 0.65)))) * (k < 0.35 ? 0.92 + k * 0.23 : 1); pts.push(new THREE.Vector2(Math.max(0.02, r), y)); }
  return new THREE.LatheGeometry(pts, 20);
})();
export function Haystack({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return <mesh material={strawMat} geometry={stackGeo} position={position} scale={s} castShadow />;
}
