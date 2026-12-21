/* The molasses: one swept sheet (back, crest, curling lip, hollow face, toe), its drops, the leaks. A pure function of time. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {R, STREET, TH} from './set';
import {rnd, tex} from './look';

export const BOOM = 2.62;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** the toe of the wave on the street (m along +z) */
export const frontZ = (t: number) => { const τ = Math.max(0, t - BOOM); return R - 1.5 + 17.2 * (τ - 0.1 * (1 - Math.exp(-τ / 0.1))) + 1.6 * sm(0, 0.12, τ); };
export const height = (t: number) => mix(7.2, 10.4, sm(0, 0.6, t - BOOM));

// the profile for a 10 m wave: (z from the toe, y)
const PR: [number, number][] = [[-44, 2.9], [-26, 3.3], [-15, 4.3], [-9.6, 6.0], [-6.4, 8.0], [-4.2, 9.45], [-2.2, 10.0], [-0.4, 9.7], [0.95, 8.75], [1.35, 7.6], [0.55, 7.15], [-0.85, 6.7], [-1.9, 5.3], [-2.05, 3.5], [-1.4, 1.95], [-0.3, 1.12], [1.1, 0.95], [1.8, -0.15]];
const cr = (a: number, b: number, c: number, d: number, u: number) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
/** a point of the sheet: u −1..1 across the street, v 0..1 from the back to the toe */
export function waveAt(u: number, v: number, t: number): [number, number, number] {
  const f = cl(v, 0, 1) * (PR.length - 1), i = Math.min(PR.length - 2, Math.floor(f)), k = f - i, g = (j: number) => PR[Math.min(PR.length - 1, Math.max(0, j))];
  let z = cr(g(i - 1)[0], g(i)[0], g(i + 1)[0], g(i + 2)[0], k), y = cr(g(i - 1)[1], g(i)[1], g(i + 1)[1], g(i + 2)[1], k);
  const τ = t - BOOM, h = height(t) / 10, W = mix(4.6, STREET + 0.35, sm(0, 0.34, τ)), lip = Math.exp(-Math.pow((f - 8.6) / 1.7, 2)), toe = sm(13.5, 17, f);
  const hump = 1 + 0.07 * Math.sin(u * 3.1 + t * 2.3) + 0.045 * Math.sin(u * 7.3 - t * 3.1) - 0.11 * u * u;
  z += lip * (0.75 * Math.sin(u * 4.3 + t * 3.4) + 0.45 * Math.sin(u * 9.1 - t * 4.7 + 1) - 1.3 * u * u); y -= lip * (0.5 * Math.sin(u * 5.7 + t * 4.1) * 0.6 + 0.3 * Math.sin(u * 11 + t * 5));
  z += toe * (0.8 * Math.sin(u * 5.2 - t * 2.2) + 0.45 * Math.sin(u * 12.7 + t * 3.6) + 0.25 * Math.sin(u * 21 - t * 5)); z -= 1.1 * u * u;
  const end = sm(3.8, 4.5, t); z += 1.75 * end * Math.exp(-Math.pow((u + 0.12) / 0.24, 2)) * Math.exp(-Math.pow((f - 14.2) / 1.7, 2)); z -= 4.2 * end * Math.pow(Math.max(0, u), 2) + 1.7 * end * sm(14.6, 16.6, f) * Math.exp(-Math.pow((u + 0.1) / 0.4, 2)); // a tongue under the rider; the near side hangs back so the lens sees past it
  y += 0.12 * Math.sin(z * 0.9 + u * 4 + t * 6) * (1 - toe) * (1 - lip);
  return [u * W, y * h * hump, frontZ(t) + z * (0.35 + 0.65 * h) - 1.2];
}
/** height of the sheet's back at a street point (for what floats on it) */
export const riseAt = (x: number, z: number, t: number) => { const u = cl(x / STREET, -1, 1); let best = 0; for (let k = 0; k <= 24; k++) { const p = waveAt(u, 0.1 + (k / 24) * 0.9, t); if (Math.abs(p[2] - z) < 1.4 && p[1] > best && p[1] < height(t) * 0.55) best = p[1]; } return best; };

// ---------- paint: amber with long drawn flow lines that run over the crest and down the face ----------
const flow = () => tex(2048, 2048, (c, W, H) => {
  const r = rnd(33); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
  const stroke = (x: number, y: number, L: number, w: number, col: string) => { for (const oy of [0, -H]) for (const ox of [0, W, -W]) { const A = 26 * Math.sin(x * 7.7); c.beginPath(); c.moveTo(x + ox - w * 0.1, y + oy); c.bezierCurveTo(x + ox + A - w, y + oy + L * 0.33, x + ox - A - w, y + oy + L * 0.66, x + ox, y + oy + L); c.bezierCurveTo(x + ox - A + w, y + oy + L * 0.66, x + ox + A + w, y + oy + L * 0.33, x + ox + w * 0.1, y + oy); c.fillStyle = col; c.fill(); } };
  for (let i = 0; i < 90; i++) stroke(r() * W, r() * H, 420 + r() * 900, 10 + r() * 34, `rgba(120,52,16,${0.16 + r() * 0.2})`);
  for (let i = 0; i < 80; i++) stroke(r() * W, r() * H, 300 + r() * 800, 6 + r() * 18, `rgba(255,236,170,${0.5 + r() * 0.4})`);
});
let MM: THREE.MeshPhysicalMaterial | null = null;
/** the amber itself: drops, streams, puddles */
export const amber = () => (MM ??= new THREE.MeshPhysicalMaterial({color: '#d8740f', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#a04400', emissiveIntensity: 0.32, envMapIntensity: 1.1}));
const NU = 110, NV = 210;
export const Wave: React.FC<{t: number}> = ({t}) => {
  const o = useMemo(() => {
    const g = new THREE.BufferGeometry(), n = (NU + 1) * (NV + 1), idx: number[] = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n), 1));
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); } g.setIndex(idx);
    const map = flow(); const m = new THREE.MeshPhysicalMaterial({map, vertexColors: true, roughness: 0.32, clearcoat: 0.38, clearcoatRoughness: 0.2, specularIntensity: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.95});
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=glow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*vG;').replace('#include <opaque_fragment>', 'outgoingLight=min(outgoingLight, vec3(1.10,0.74,0.30));\n#include <opaque_fragment>'); /* the gloss stays honey, never white */ };
    return {g, m, map};
  }, []);
  if (t < BOOM) return null;
  const P = o.g.attributes.position as THREE.BufferAttribute, U = o.g.attributes.uv as THREE.BufferAttribute, C = o.g.attributes.color as THREE.BufferAttribute, G = o.g.attributes.glow as THREE.BufferAttribute;
  const deep = new THREE.Color('#94400a'), mid = new THREE.Color('#cf6d10'), hi = new THREE.Color('#ffae35'), back = new THREE.Color('#a84d0a'), k = new THREE.Color();
  for (let j = 0; j <= NV; j++) { const v0 = j / NV, v = v0 < 0.25 ? v0 * 0.9 : 0.225 + (v0 - 0.25) * (0.775 / 0.75), f = v * (PR.length - 1);
    const lip = Math.exp(-Math.pow((f - 8.7) / 1.25, 2)), hollow = Math.exp(-Math.pow((f - 12.3) / 1.7, 2)), toe = sm(13.6, 16.4, f), crest = Math.exp(-Math.pow((f - 6) / 1.6, 2));
    k.copy(f < 7 ? back : mid).lerp(hi, 0.9 * lip + 0.35 * crest).lerp(deep, 0.72 * hollow).lerp(hi, 0.42 * toe); const gl = 0.12 + 0.62 * lip + 0.2 * toe + 0.1 * hollow;
    for (let i = 0; i <= NU; i++) { const a = j * (NU + 1) + i, u = (i / NU) * 2 - 1, p = waveAt(u, v, t); P.setXYZ(a, p[0], p[1], p[2]); U.setXY(a, u * 0.8 + 0.5, v * 2.4 - (t - BOOM) * 0.95); C.setXYZ(a, k.r, k.g, k.b); G.setX(a, gl); } }
  P.needsUpdate = U.needsUpdate = C.needsUpdate = G.needsUpdate = true; o.g.computeVertexNormals();
  return <mesh geometry={o.g} material={o.m} frustumCulled={false} castShadow receiveShadow />;
};

// ---------- drops ----------
const h1 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const Drops: React.FC<{t: number; tail: [number, number, number] | null}> = ({t, tail}) => {
  const N = 420, m = useMemo(() => { const g = new THREE.SphereGeometry(1, 14, 10), im = new THREE.InstancedMesh(g, amber(), N); im.frustumCulled = false; im.castShadow = true; return im; }, []);
  if (t < BOOM) return null;
  const o = new THREE.Object3D(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(); let n = 0; const τ = t - BOOM, z0 = frontZ(t);
  const put = (x: number, y: number, z: number, r: number, vx: number, vy: number, vz: number) => { if (n >= N || y < -r) return; V.set(vx, vy, vz); const s = V.length(); o.position.set(x, y, z); o.quaternion.setFromUnitVectors(Y, s > 1e-3 ? V.normalize() : Y); const e = 1 + Math.min(0.9, s * 0.06); o.scale.set(r / Math.sqrt(e), r * e, r / Math.sqrt(e)); o.updateMatrix(); m.setMatrixAt(n++, o.matrix); };
  // the burst: a crown of drops thrown out of the tank
  if (τ < 1.5) for (let i = 0; i < 90; i++) { const a = (h1(i) - 0.5) * 2.0, v = 8 + 17 * h1(i * 3.1), up = 2 + 13 * h1(i * 5.3), y = 1.5 + h1(i * 7.7) * 11, d = 0.1 * h1(i * 2.2), q = τ - d; if (q <= 0) continue; const vx = Math.sin(a) * v, vz = Math.cos(a) * v; put(Math.sin(a) * R + vx * q, y + up * q - 9 * q * q, Math.cos(a) * R + vz * q, (0.07 + 0.3 * Math.pow(h1(i * 9.1), 2.6)) * sm(0, 0.06, q), vx, up - 18 * q, vz); }
  // what the lip throws forward, for as long as it runs
  if (τ > 0.2) for (let i = 0; i < 62; i++) { const T = 0.75 + 0.5 * h1(i * 1.7), e = ((τ + h1(i * 4.4) * T) % T), u = h1(i * 6.1) * 1.8 - 0.9, L = waveAt(u, 8.75 / (PR.length - 1), t - e); if (t - e > 3.55 && u > -0.4) continue; const vz = 17 + 3.5 * h1(i * 8.3), vy = 0.5 + 4 * h1(i * 3.9), y = L[1] + vy * e - 8 * e * e; put(L[0] + (h1(i * 2.9) - 0.5) * 3 * e, y, L[2] + vz * e, 0.035 + 0.15 * Math.pow(h1(i * 5.9), 2.4), (h1(i * 2.9) - 0.5) * 3, vy - 16 * e, vz - 13); }
  // the bubbling toe
  if (τ > 0.1) for (let i = 0; i < 46; i++) { const u = h1(i * 3.3) * 1.96 - 0.98, p = waveAt(u, 0.9 + 0.09 * h1(i * 7.1), t), b = 0.5 + 0.5 * Math.sin(t * (9 + 6 * h1(i)) + i); put(p[0], p[1] - 0.04 + 0.22 * b * h1(i * 2.7), p[2] + 0.05, 0.05 + 0.12 * Math.pow(h1(i * 9.7), 2), 0, 0, 0); }
  // the spray behind the plate
  if (tail && τ > 0.95) for (let i = 0; i < 46; i++) { const T = 0.42, e = (τ + h1(i * 5.1) * T) % T, a = h1(i * 2.3) - 0.5, vy = 2.2 + 3.2 * h1(i * 7.9), vb = 2.5 + 4 * h1(i * 3.7); put(tail[0] + a * 1.9 + a * 3 * e, tail[1] + 0.02 + vy * e - 8 * e * e, tail[2] - 0.7 - vb * e, (0.03 + 0.075 * h1(i * 8.8)) * (1 - e / T * 0.6), a * 3, vy - 16 * e, -vb); }
  void z0; m.count = n; m.instanceMatrix.needsUpdate = true; return <primitive object={m} />;
};

// ---------- the leaks: thin glossy strings that arc out of the seams ----------
type Leak = {th: number; y: number; v: number; r: number; t0: number; t1: number; end?: number};
export const LEAK0: Leak = {th: 0.028, y: 3.15, v: 1.15, r: 0.036, t0: -1, t1: BOOM + 0.03};
const LEAKS: Leak[] = [LEAK0, {th: 0.3, y: 5.1, v: 2.4, r: 0.04, t0: -1, t1: BOOM + 0.03}, {th: -0.42, y: 5.5, v: 2.0, r: 0.045, t0: -1, t1: BOOM + 0.03},
  {th: -0.143, y: 8.8, v: 6.2, r: 0.085, t0: 1.76, t1: 2.7}, {th: 0.43, y: 11.7, v: 7.2, r: 0.095, t0: 1.82, t1: 2.7}, {th: -0.57, y: 11.7, v: 6.8, r: 0.09, t0: 1.88, t1: 2.7}, {th: 0.14, y: 14.6, v: 6.0, r: 0.08, t0: 1.93, t1: 2.7}, {th: 0.57, y: 5.8, v: 6.0, r: 0.08, t0: 1.98, t1: 2.7}, {th: -0.28, y: 2.9, v: 6.6, r: 0.07, t0: 2.05, t1: 2.7}, {th: 0.2, y: 5.9, v: 7.5, r: 0.08, t0: 2.2, t1: 2.7}];
export const Leaks: React.FC<{t: number; bulge: (th: number, y: number) => number; catchY: number | null}> = ({t, bulge, catchY}) => (<>{LEAKS.map((l, i) => {
  if (t < l.t0 || t > l.t1) return null; const G = 9.81, y0 = l.y, end = i === 0 && catchY !== null ? catchY : 0.0, T = Math.sqrt((2 * (y0 - end)) / G), grow = l.t0 < 0 ? 1 : cl((t - l.t0) / T), P: THREE.Vector3[] = [], n = 26, rad = R + bulge(l.th, l.y);
  for (let k = 0; k <= n; k++) { const s = (k / n) * T * grow, d = rad + l.v * s, w = 0.02 * Math.sin(k * 0.9 - t * 26 + i) * (k / n); P.push(new THREE.Vector3(Math.sin(l.th) * d + w, y0 - 0.5 * G * s * s, Math.cos(l.th) * d)); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, l.r, 8), p = g.attributes.position as THREE.BufferAttribute; for (let k = 0; k < p.count; k++) { /* beads travel down the string */ const row = Math.floor(k / 9), q = P[Math.min(n, Math.round((row / 40) * n))], e = 1 + 0.38 * Math.max(0, Math.sin(row * 0.62 - t * 34 + i * 2)) + (row > 36 ? 0.5 : 0); p.setXYZ(k, q.x + (p.getX(k) - q.x) * e, p.getY(k), q.z + (p.getZ(k) - q.z) * e); } g.computeVertexNormals();
  const last = P[n]; return <group key={i}><mesh geometry={g} material={amber()} castShadow />{grow >= 1 && end === 0 && <mesh material={amber()} position={[last.x, 0.004, last.z]} scale={[(0.55 + l.r * 5) * (1 + 0.04 * Math.sin(t * 9 + i)), 0.022, 0.42 + l.r * 4]} receiveShadow><sphereGeometry args={[1, 32, 12]} /></mesh>}</group>; })}</>);
/** what is still in the tank after the plates are gone */
export const Core: React.FC<{t: number}> = ({t}) => { const o = useMemo(() => { const map = flow(); map.repeat.set(3, 1); return {map, m: new THREE.MeshPhysicalMaterial({map, color: '#cf6d10', roughness: 0.27, clearcoat: 0.9, clearcoatRoughness: 0.13, emissive: '#7a3000', emissiveIntensity: 0.35})}; }, []); const τ = t - BOOM; if (τ < 0) return null; o.map.offset.y = τ * 0.9; const h = TH * 0.92 * mix(1, 0.2, sm(0.0, 0.7, τ)), r = mix(0.97, 0.7, sm(0, 0.12, τ)); return <mesh material={o.m} position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[R * r * 0.94, R * r, h, 48, 1]} /></mesh>; };
