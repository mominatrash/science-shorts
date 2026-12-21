import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Sea, type Wave} from '../../kit35/sea';
import {SKY_HDR, ph, tx, model} from './assets35';

/*
 * ep35 · THE BEACH (Mai Khao, Phuket, the morning of 26 Dec 2004), in metres.
 * The shore runs along x; the sea is z < 0, the land z > 0. Calm sea level is y = 0 and meets the sand at z = 0.
 * Sand rises gently (5.5 %) to a berm at z ≈ 24, then the hotel grounds: a low wall, the pool, palms and the hotel (4 floors).
 * The swash (the sheet of water that runs up the sand after each wave, with its lace of foam) is painted in the sand shader,
 * so it follows the sand exactly; its reach grows through the story (REACH), which is what Tilly sees.
 */
export const SLOPE = 0.055;
export const BERM_Z = 24, GROUND_Y = 1.55;
const hs = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** the sand's height at (x, z) */
export function sandY(x: number, z: number) {
  const face = SLOPE * z;
  const top = GROUND_Y;
  let y = z < BERM_Z - 4 ? face : face + (top - face) * sm(BERM_Z - 6, BERM_Z + 4, z);
  if (z > BERM_Z + 4) y = top;
  if (z < 0) y -= 0.45 * sm(0, -5, z);                    // the shelf drops away under the water (the waterline stays clean)
  if (z > 30.4) y = GROUND_Y - 1.2;                       // under the deck and the pool: out of the way
  // soft dunes on the dry sand, none where the water runs
  const dn = sm(9, 16, z) * (1 - sm(BERM_Z + 2, BERM_Z + 6, z));
  y += dn * 0.07 * (Math.sin(x * 0.21 + z * 0.13) + 0.6 * Math.sin(x * 0.53 - z * 0.37 + 1.3));
  return Math.max(y, -3.2);
}

/** the swash over time: P = one run-up, Rmax = how far up the sand it reaches (m, along z), sea = sea level (m) */
export type Swash = {t: number; P: number; Rmax: number; sea: number; wet: number; froth: number};

const NOISE = /* glsl */ `
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm2(vec2 p){ return 0.55 * vn(p) + 0.3 * vn(p * 2.13 + 7.1) + 0.15 * vn(p * 4.7 + 3.3); }
// foam cells: bright rims around round bubbles (the lace)
float cells2(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 1.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = vec2(h1(i + g), h1(i + g + 17.3));
    d = min(d, length(g + o - f)); } return d; }
`;

function sandMaterial() {
  const m = new THREE.MeshStandardMaterial({...ph(SAND_SCAN, [1, 1], '2k'), color: '#ffffff', roughness: 1, metalness: 0});
  m.normalScale.set(1.35, 1.35); 
  const U = {uT: {value: 0}, uP: {value: 7}, uR: {value: 2}, uSea: {value: 0}, uWet: {value: 3}, uFroth: {value: 0}, uSlope: {value: SLOPE},
    uWetMap: {value: ph(WET_SCAN, [1, 1], '2k').map}, uPrints: {value: Array.from({length: MAX_PRINTS}, () => new THREE.Vector4())}, uNP: {value: 0}};
  m.userData.U = U;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT, uP, uR, uSea, uWet, uFroth, uSlope; varying vec3 vWp;
uniform vec4 uPrints[${MAX_PRINTS}]; uniform int uNP; uniform sampler2D uWetMap;
${NOISE}
float gWater, gFoam, gWet, gPrint, gRel;
/** the sand's small relief (m): footprints left by the family, wind ripples on the dry sand, fine rills where the backwash ran */
float relief(vec2 p, float wet, float water) {
  float h = 0.0; gPrint = 0.0;
  for (int i = 0; i < ${MAX_PRINTS}; i++) {
    if (i >= uNP) break;
    vec4 q = uPrints[i]; vec2 r = p - q.xy;
    if (dot(r, r) > 0.12) continue;
    vec2 f = vec2(sin(q.z), cos(q.z)), l = vec2(f.y, -f.x);
    vec2 a = vec2(dot(r, l), dot(r, f)) / q.w;               // in foot lengths: x across, y along
    float heel = length((a - vec2(0.0, -0.3)) / vec2(0.17, 0.2));
    float ball = length((a - vec2(0.03, 0.14)) / vec2(0.22, 0.24));
    float toes = length((a - vec2(0.04, 0.36)) / vec2(0.2, 0.09));
    float k = min(min(heel, ball), toes);
    float dent = 1.0 - smoothstep(0.55, 1.0, k), rim = smoothstep(0.85, 1.05, k) * (1.0 - smoothstep(1.05, 1.5, k));
    float fresh = 1.0 - 0.85 * water;                          // the swash softens a print it runs over
    h += (-0.014 * dent + 0.0035 * rim) * fresh;
    gPrint = max(gPrint, dent * fresh);
  }
  float dir = dot(p, vec2(0.93, 0.37)) + 0.35 * fbm2(p * 0.6);
  float wind = sin(dir * 6.2831 / 0.085) * 0.5 + 0.5; wind = wind * wind;
  h += 0.004 * wind * (1.0 - wet) * smoothstep(0.35, 0.75, fbm2(p * 0.25 + 7.0));
  float rill = sin((p.y + 0.4 * fbm2(p * vec2(0.8, 0.3))) * 6.2831 / 0.11 + p.x * 3.0);
  h += 0.0016 * rill * wet * (1.0 - water) * smoothstep(0.3, 0.7, fbm2(p * 0.4 + 3.0));
  return h;
}
vec3 bumped(vec3 N, float h) { // Mikkelsen's surface gradient from screen derivatives (view space)
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
  float dhx = dFdx(h), dhy = dFdy(h);
  vec3 r1 = cross(dpy, N), r2 = cross(N, dpx); float det = dot(dpx, r1);
  vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
  return normalize(abs(det) * N - grad);
}
void swash(){
  vec2 p = vWp.xz;
  float d = vWp.z - uSea / uSlope;                          // metres up the beach from today's waterline
  float c = floor(uT / uP), u = fract(uT / uP);
  float jag = 0.78 + 0.44 * fbm2(vec2(p.x * 0.09, c * 3.7)) + 0.12 * sin(p.x * 0.6 + c);
  float R = uR * jag * smoothstep(0.0, 0.32, u) * (1.0 - 0.82 * smoothstep(0.32, 1.0, u));   // run up fast, slide back slowly
  float top = uR * jag;                                        // the highest reach of this run (the wet line)
  float film = 1.0 - smoothstep(R - 0.25, R + 0.02, d);
  gWater = film * (0.35 + 0.65 * smoothstep(0.0, 1.6, R - d)) * step(-50.0, d);
  float rush = 1.0 - smoothstep(0.25, 0.5, u);
  // the lace: a band of bubbles on the front edge, and loose patches left behind on the sheet
  float lace = (1.0 - smoothstep(0.1, 0.75, abs(d - R + 0.3 + 0.25 * fbm2(vec2(p.x * 0.5, c))) / 0.6)) * (0.5 + 0.5 * rush) * smoothstep(0.25, 0.6, fbm2(vec2(p.x * 0.35, c * 2.0 + 1.0)) + 0.2);
  vec2 wq = p + 0.6 * vec2(fbm2(p * 0.9 + 3.0), fbm2(p * 0.9 - 2.0));
  float cl = cells2(wq * vec2(2.1, 2.8) + vec2(0.0, uT * 0.35)), cl2 = cells2(wq * 5.7 - vec2(uT * 0.2, 0.0));
  float bub = smoothstep(0.08, 0.42, cl + 0.25 * fbm2(wq * 3.0)) * (0.55 + 0.45 * smoothstep(0.05, 0.35, cl2)) * (0.6 + 0.4 * fbm2(wq * 1.3));
  float patches = film * smoothstep(0.58 - 0.26 * uFroth, 0.85 - 0.1 * uFroth, fbm2(p * 0.7 + vec2(0.0, -uT * 0.25 * (1.0 - u)))) * (0.6 + 0.35 * uFroth);
  gFoam = clamp((lace + patches) * bub * (0.55 + 0.45 * uFroth), 0.0, 0.92) * step(-0.3, d);
  gFoam *= 1.0 + uFroth * smoothstep(0.4, 0.9, fbm2(p * 1.7 + uT * 0.3));
  gWet = 1.0 - smoothstep(max(top, uWet) - 0.2, max(top, uWet) + 0.6 + 0.4 * fbm2(p * 0.8), d);
}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
swash();
gRel = relief(vWp.xz, gWet, gWater);
{ vec2 p = vWp.xz;
  vec2 uvB = mat2(0.8, -0.6, 0.6, 0.8) * p / ${(SAND_TILE * 2.3).toFixed(2)} + vec2(0.37, 0.11);
  vec4 tB = texture2D(map, uvB);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * tB.rgb, smoothstep(0.35, 0.65, fbm2(p * 0.13 + 11.0)) * 0.7);
  float mac = fbm2(p * 0.045) ;
  // Mai Khao's sand is pale cream: the real scan is lifted a little and its stray green bits muted, its grain kept
  diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 0.7) * vec3(1.75, 1.82, 1.95);
  // the damp band: a second real scan (smooth, packed, darker), blended in where the swash wets it
  vec3 wetC = texture2D(uWetMap, vMapUv * 0.8 + vec2(0.13, 0.41)).rgb;
  wetC = mix(vec3(dot(wetC, vec3(0.3, 0.59, 0.11))), wetC, 0.75) * vec3(2.2, 2.3, 2.4);
  diffuseColor.rgb = mix(diffuseColor.rgb, wetC, smoothstep(0.15, 0.85, gWet));
  diffuseColor.rgb *= 0.9 + 0.2 * mac;                                         // big soft patches so the scan does not tile
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.93, 0.95, 1.0), smoothstep(0.6, 0.9, fbm2(p * 0.11 + 4.0)) * 0.6);
  float d = vWp.z - uSea / uSlope;
  float tide = smoothstep(0.8, 0.0, abs(d - max(uWet, 0.0) - 1.6 - 0.8 * fbm2(vec2(p.x * 0.07, 2.0)))) * smoothstep(0.35, 0.7, fbm2(p * vec2(0.6, 2.0)));
  diffuseColor.rgb *= 1.0 - 0.18 * tide;                                       // the old high-water line: a scatter of darker bits
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.9, 0.89, 0.88), gWet);                                    // wet sand: darker
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.92, 0.9) + vec3(0.03, 0.12, 0.13), gWater * 0.8); // the sheet of water: sand seen through turquoise
  diffuseColor.rgb *= 1.0 - 0.07 * gPrint * (1.0 - gWet) - 0.12 * gPrint * gWet;           // the inside of a print: a touch darker, wetter
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.93, 0.93), gFoam); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.32, gWet * 0.8);
roughnessFactor = mix(roughnessFactor, 0.06, gWater * (1.0 - gFoam));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = normalize(mix(normal, normalize(vNormal), clamp(gWater * 1.2, 0.0, 0.9)));
{ float near = 1.0 - smoothstep(6.0, 16.0, length(vViewPosition));
  if (near > 0.0) normal = bumped(normal, gRel * near); }`);
  };
  return m;
}

/** metres covered by one tile of the sand scan (the scan is about a 1.5 m patch of real beach) */
export const SAND_TILE = 1.4;
/** the Poly Haven sand scan in use */
export const SAND_SCAN = 'sand_01';     // Dec 15: Poly Haven's palest real sand scan (trodden dry sand)
export const WET_SCAN = 'damp_beach_sand'; // the damp band the swash leaves
export const MAX_PRINTS = 96;
function sandGeo() {
  const W = 700, Z0 = -60, Z1 = 140, nx = 280, nz = 200;
  const g = new THREE.PlaneGeometry(W, Z1 - Z0, nx, nz);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) + (Z0 + Z1) / 2;
    // dense near the action: squeeze the rows toward the shore
    p.setZ(i, z); p.setY(i, sandY(x, z));
    uv.setXY(i, x / SAND_TILE, z / SAND_TILE);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------- palms ----------------
/** a frond: dark midrib, many leaflets in two rows, a few dry yellow tips; drawn once, shared by every palm */
let FROND_TEX: THREE.CanvasTexture | null = null;
function frondTex() {
  if (FROND_TEX) return FROND_TEX;
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024;
  const x = c.getContext('2d')!;
  x.clearRect(0, 0, 256, 1024);
  for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 70; i++) {
    const v = 30 + i * 13.5, t = v / 1024, len = 118 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.55) * (0.85 + 0.3 * hs(i * 3 + side));
    const ang = 0.95 + 0.25 * hs(i * 7 + side * 3);
    const g = 70 + 60 * hs(i * 11 + side), col = `rgb(${40 + g * 0.35},${95 + g},${38 + g * 0.2})`;
    x.strokeStyle = col; x.lineCap = 'round';
    const ex = 128 + side * Math.sin(ang) * len, ey = v + Math.cos(ang) * len * 0.75;
    x.lineWidth = 9 * (1 - t * 0.5);
    x.beginPath(); x.moveTo(128, v); x.quadraticCurveTo(128 + side * len * 0.45, v + len * 0.08, ex, ey); x.stroke();
    if (hs(i * 13 + side) < 0.18) { x.strokeStyle = '#c9b45a'; x.lineWidth = 6; x.beginPath(); x.moveTo(ex - side * 18, ey - 10); x.lineTo(ex, ey); x.stroke(); }
  }
  x.strokeStyle = '#6b6a2e'; x.lineWidth = 10; x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 1024); x.stroke();
  FROND_TEX = new THREE.CanvasTexture(c); FROND_TEX.colorSpace = THREE.SRGBColorSpace; FROND_TEX.anisotropy = 8;
  return FROND_TEX;
}
let FROND_MAT: THREE.MeshStandardMaterial | null = null;
const frondMat = () => FROND_MAT ??= new THREE.MeshStandardMaterial({map: frondTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.62, metalness: 0, color: '#e8f5d4'});
let TRUNK_MAT: THREE.MeshStandardMaterial | null = null;
const trunkMat = () => TRUNK_MAT ??= new THREE.MeshStandardMaterial({map: tx('ep33_crumple/pbr/bark_brown_02_diff.jpg', [2, 6]), normalMap: tx('ep33_crumple/pbr/bark_brown_02_nor_gl.jpg', [2, 6], false),
  color: '#d6c2a4', roughness: 0.95, vertexColors: true});

/** a tube swept along a curve with a radius per step (the trunk: thick at the foot, ringed) */
function sweep(curve: THREE.Curve<THREE.Vector3>, r: (u: number) => number, n = 40, m = 12) {
  const fr = curve.computeFrenetFrames(n, false), pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, c = curve.getPointAt(u), N = fr.normals[i], B = fr.binormals[i], rad = r(u);
    const ring = 0.82 + 0.18 * Math.pow(Math.abs(Math.sin(u * 60)), 0.3);
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
      pos.push(c.x + rad * (cs * N.x + sn * B.x), c.y + rad * (cs * N.y + sn * B.y), c.z + rad * (cs * N.z + sn * B.z));
      uv.push(j / m, u * 6); col.push(ring, ring * 0.97, ring * 0.93);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** one frond as a folded strip that arches out and droops (length L, start elevation e) */
function frondGeo(L: number, e: number, droop: number) {
  const n = 18, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let px = 0, py = 0, ang = e;
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.02 + 0.03)), 0.5) * L / 3.2;
    for (const [k, s] of [[0, -1], [0.5, 0], [1, 1]] as const) {
      const fold = s === 0 ? 0.07 : -0.03;
      pos.push(px, py + fold * (1 - u), s * w); uv.push(k, 1 - u);
    }
    const ds = L / n; px += Math.cos(ang) * ds; py += Math.sin(ang) * ds; ang -= droop * ds / L * 2.2;
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export type Palm = {g: THREE.Group; crown: THREE.Group; seed: number};
export function makePalm(h: number, lean: number, dir: number, seed: number): Palm {
  const g = new THREE.Group();
  const bend = new THREE.Vector3(Math.cos(dir), 0, Math.sin(dir));
  const pts = [0, 0.33, 0.66, 1].map((u) => new THREE.Vector3(0, u * h, 0).addScaledVector(bend, lean * h * Math.pow(u, 1.6)));
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunk = new THREE.Mesh(sweep(curve, (u) => 0.2 * (1.25 - 0.45 * u) + 0.12 * Math.max(0, 0.12 - u)), trunkMat());
  trunk.castShadow = true; trunk.receiveShadow = true; g.add(trunk);
  const crown = new THREE.Group(); crown.position.copy(pts[3]); g.add(crown);
  const nF = 15;
  for (let i = 0; i < nF; i++) {
    const a = (i / nF) * Math.PI * 2 + hs(seed + i) * 0.4, young = i % 3 === 0;
    const L = (young ? 2.4 : 3.3) * (0.85 + 0.3 * hs(seed * 3 + i)) * h / 9;
    const f = new THREE.Mesh(frondGeo(L, young ? 0.9 : 0.35 - 0.3 * hs(seed + i * 7), young ? 0.6 : 1.5), frondMat());
    f.rotation.y = a; f.rotation.x = (hs(seed * 5 + i) - 0.5) * 0.5; f.castShadow = true; f.receiveShadow = true;
    f.userData.a = a; crown.add(f);
  }
  const nut = new THREE.MeshStandardMaterial({color: '#6c7a2c', roughness: 0.55});
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), nut);
    const a = i * 1.3 + seed; b.position.set(Math.cos(a) * 0.2, -0.22 - 0.06 * (i % 2), Math.sin(a) * 0.2); b.castShadow = true; crown.add(b);
  }
  return {g, crown, seed};
}

// ---------------- hotel ----------------
export const HOTEL = {z: 60, x0: -46, x1: 46, floors: 4, fh: 3.2, depth: 14, bay: 4};
function hotel() {
  const g = new THREE.Group(), H = HOTEL, W = H.x1 - H.x0, Ht = H.floors * H.fh + 0.6;
  const wall = new THREE.MeshStandardMaterial({...ph('white_stucco', [W / 3, Ht / 3]), color: '#eee4d3', roughness: 0.92}); wall.normalScale?.set(1.6, 1.6);
  const roofM = new THREE.MeshStandardMaterial({...ph('clay_roof_tiles', [W / 3, 4]), color: '#ffffff', roughness: 0.8});
  const glass = new THREE.MeshStandardMaterial({color: '#2b4a5c', roughness: 0.05, metalness: 0.6, envMapIntensity: 1.6});
  const frame = new THREE.MeshStandardMaterial({color: '#7a5a3c', roughness: 0.6});
  const slabM = new THREE.MeshStandardMaterial({color: '#f4eee4', roughness: 0.8});
  // glass balustrades (the family on the balcony stays in view behind them)
  const railM = new THREE.MeshStandardMaterial({color: '#d4ecf2', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 1.6});
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, Ht, H.depth), wall);
  body.position.set((H.x0 + H.x1) / 2, GROUND_Y + Ht / 2, H.z + H.depth / 2); body.castShadow = body.receiveShadow = true; g.add(body);
  // hip roof
  // the 45° turn goes into the geometry, so the scale stretches a square into the hotel's rectangle (not into a skewed diamond with a spike)
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4, 1).rotateY(Math.PI / 4), roofM);
  roof.scale.set((W + 3) / Math.SQRT2, 4.2, (H.depth + 3) / Math.SQRT2);
  roof.position.set(body.position.x, GROUND_Y + Ht + 2.1, body.position.z); roof.castShadow = true; g.add(roof);
  const nB = Math.floor(W / H.bay);
  const slab = new THREE.InstancedMesh(new THREE.BoxGeometry(H.bay - 0.3, 0.18, 1.7), slabM, nB * H.floors);
  const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(H.bay - 0.3, 0.85, 0.08), railM, nB * H.floors);
  const door = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 2.3, 0.05), glass, nB * H.floors);
  const jamb = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 2.5, 0.04), frame, nB * H.floors);
  const wallB = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, H.fh, 1.7), wall, (nB + 1) * H.floors);
  const M = new THREE.Matrix4();
  let k = 0, kw = 0;
  for (let f = 0; f < H.floors; f++) {
    const y = GROUND_Y + f * H.fh;
    for (let b = 0; b < nB; b++) {
      const x = H.x0 + (b + 0.5) * (W / nB);
      if (f > 0) { slab.setMatrixAt(k, M.makeTranslation(x, y, H.z - 0.85)); rail.setMatrixAt(k, M.makeTranslation(x, y + 0.52, H.z - 1.66)); }
      else { slab.setMatrixAt(k, M.makeTranslation(x, y - 0.05, H.z - 1.2)); rail.setMatrixAt(k, M.makeScale(0, 0, 0)); }
      door.setMatrixAt(k, M.makeTranslation(x, y + 1.25, H.z - 0.02)); jamb.setMatrixAt(k, M.makeTranslation(x, y + 1.25, H.z - 0.005));
      k++;
    }
    for (let b = 0; b <= nB; b++) { wallB.setMatrixAt(kw++, f > 0 ? M.makeTranslation(H.x0 + b * (W / nB), y + H.fh / 2 - 0.1, H.z - 0.85) : M.makeScale(0, 0, 0)); }
  }
  for (const im of [slab, rail, door, jamb, wallB]) { im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; g.add(im); }
  // Dec 15 «حسن المكان»: a cornice under each floor, a shaded arcade on the ground floor, wooden rail caps and plants on the balconies
  const trim = new THREE.MeshStandardMaterial({color: '#efe4d0', roughness: 0.75});
  for (let f = 1; f <= H.floors; f++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.22, 0.35), trim); c.position.set((H.x0 + H.x1) / 2, GROUND_Y + f * H.fh - 0.2, H.z - 0.1); c.castShadow = c.receiveShadow = true; g.add(c);
  }
  const colM = new THREE.MeshStandardMaterial({color: '#f7f0e4', roughness: 0.8});
  const col = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.2, H.fh - 0.3, 14), colM, nB + 1);
  for (let b = 0; b <= nB; b++) col.setMatrixAt(b, M.makeTranslation(H.x0 + b * (W / nB), GROUND_Y + (H.fh - 0.3) / 2, H.z - 2.2));
  const beam = new THREE.Mesh(new THREE.BoxGeometry(W, 0.35, 0.45), trim); beam.position.set((H.x0 + H.x1) / 2, GROUND_Y + H.fh - 0.3, H.z - 2.2);
  const shade = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, 2.3), trim); shade.position.set((H.x0 + H.x1) / 2, GROUND_Y + H.fh - 0.16, H.z - 1.1);
  for (const o of [col, beam, shade]) { o.castShadow = o.receiveShadow = true; g.add(o); }
  col.instanceMatrix.needsUpdate = true;
  const teak = new THREE.MeshStandardMaterial({...ph('wood_floor_deck', [6, 0.2]), color: '#c9a27c', roughness: 0.6});
  const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(H.bay - 0.3, 0.07, 0.16), teak, nB * (H.floors - 1));
  let kc = 0;
  for (let f = 1; f < H.floors; f++) for (let b = 0; b < nB; b++) {
    const x = H.x0 + (b + 0.5) * (W / nB), y = GROUND_Y + f * H.fh;
    cap.setMatrixAt(kc++, M.makeTranslation(x, y + 0.98, H.z - 1.66));
    if (hs(b * 7 + f * 3) < 0.45 && Math.abs(x) > 2.5) { const pl = model('potted_plant_02', 0.75 + 0.3 * hs(b + f)); if (pl) { pl.position.set(x + (hs(b * f) < 0.5 ? -1.4 : 1.4), y + 0.09, H.z - 0.5); g.add(pl); } }
  }
  cap.instanceMatrix.needsUpdate = true; cap.castShadow = true; g.add(cap);
  return g;
}

/** a soft stone mottle (grey, so the colour sets the tone): big cloudy patches and fine speckle, 1 repeat ≈ 9 m */
let MOTTLE: THREE.Texture | null = null;
function stoneMottle() {
  if (MOTTLE) return MOTTLE;
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!;
  x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, N, N);
  let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let i = 0; i < 160; i++) {                       // cloudy patches, drawn 9 times so the edges wrap
    const cx = r() * N, cy = r() * N, rad = 25 + 70 * r(), v = 200 + Math.floor(55 * r()), a = 0.08 + 0.1 * r();
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      const gr = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, rad);
      gr.addColorStop(0, `rgba(${v},${v},${v},${a})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = gr; x.fillRect(cx + dx - rad, cy + dy - rad, rad * 2, rad * 2);
    }
  }
  for (let i = 0; i < 9000; i++) { const v = 150 + Math.floor(100 * r()); x.fillStyle = `rgba(${v},${v},${v},0.35)`; x.fillRect(r() * N, r() * N, 1 + r() * 1.5, 1 + r() * 1.5); }
  MOTTLE = new THREE.CanvasTexture(c); MOTTLE.wrapS = MOTTLE.wrapT = THREE.RepeatWrapping; MOTTLE.repeat.set(0.31, 0.31); MOTTLE.colorSpace = THREE.SRGBColorSpace;
  return MOTTLE;
}

// ---------------- pool, wall, umbrellas, loungers ----------------
export const POOL = {x: 2, z: 44, w: 26, d: 9};
function grounds() {
  const g = new THREE.Group();
  // the deck: tiles all round the pool (four pieces, so the pool is a real hole)
  const P = POOL, pt = ph('patio_tiles', [1, 1]);
  // Dec 15 «حسن المكان»: pale travertine (the patio set's own colour read orange): its tile relief only, on a warm stone white
  // Dec 15 «المنطقة قدام الفندق فاقعة»: a darker, warmer stone (it blew out to white), a mottle that breaks the big flat area, deeper tile relief
  const dm = new THREE.MeshStandardMaterial({map: stoneMottle(), normalMap: pt.normalMap, normalScale: new THREE.Vector2(1.25, 1.25), roughnessMap: pt.roughnessMap, color: '#c2b49d', roughness: 0.9});
  const px0 = P.x - P.w / 2, px1 = P.x + P.w / 2, pz0 = P.z - P.d / 2, pz1 = P.z + P.d / 2;
  for (const [x0, x1, z0, z1] of [[-140, 140, 30, pz0], [-140, 140, pz1, 90], [-140, px0, pz0, pz1], [px1, 140, pz0, pz1]]) {
    const w = x1 - x0, d = z1 - z0, geo = new THREE.BoxGeometry(w, 0.3, d);
    const uv = geo.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2.8, uv.getY(i) * d / 2.8);
    const deck = new THREE.Mesh(geo, dm); deck.position.set((x0 + x1) / 2, GROUND_Y - 0.12, (z0 + z1) / 2); deck.receiveShadow = true; g.add(deck);
  }
  // the pool: tiled walls and water
  const tile = new THREE.MeshStandardMaterial({...ph('square_tiles', [P.w / 1.2, 2]), color: '#9fc4c9', roughness: 0.3});
  const basin = new THREE.Mesh(new THREE.BoxGeometry(P.w, 1.6, P.d), [tile, tile, tile, tile, tile, tile].map((m) => { const c = m.clone(); c.side = THREE.BackSide; return c; }));
  basin.position.set(P.x, GROUND_Y - 0.8 + 0.04, P.z); basin.receiveShadow = true; g.add(basin);
  const coping = new THREE.MeshStandardMaterial({...ph('plastered_wall', [8, 0.3]), color: '#d6cab5', roughness: 0.8});
  for (const [sx, sz, w, d] of [[0, -1, P.w + 1.2, 0.6], [0, 1, P.w + 1.2, 0.6], [-1, 0, 0.6, P.d], [1, 0, 0.6, P.d]] as const) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), coping); c.position.set(P.x + sx * (P.w / 2 + 0.3), GROUND_Y + 0.08, P.z + sz * (P.d / 2 + 0.3)); c.receiveShadow = c.castShadow = true; g.add(c);
  }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.d), new THREE.MeshPhysicalMaterial({color: '#2a8796', roughness: 0.04, metalness: 0, transmission: 0, transparent: true, opacity: 0.86,
    clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.9}));
  water.rotation.x = -Math.PI / 2; water.position.set(P.x, GROUND_Y - 0.12, P.z); water.name = 'poolWater'; g.add(water);
  // the beach wall with an opening of steps
  const wm = new THREE.MeshStandardMaterial({...ph('plastered_wall', [30, 0.5]), color: '#e2d6c1', roughness: 0.9}); wm.normalScale?.set(1.5, 1.5);
  for (const [x0, x1] of [[-140, -2.2], [2.2, 140]]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.9, 0.5), wm); w.position.set((x0 + x1) / 2, GROUND_Y + 0.15, 30.2); w.castShadow = w.receiveShadow = true; g.add(w);
  }
  // Dec 15 «حسن المكان»: a planted bed inside the wall, and a hedge bed along the hotel (gaps for the paths)
  const soil = new THREE.MeshStandardMaterial({color: '#5a4632', roughness: 1});
  for (const [x0, x1, z, d] of [[-60, -3.2, 31.6, 1.6], [3.2, 60, 31.6, 1.6], [-46, -2.4, 55.6, 2.0], [2.4, 46, 55.6, 2.0]]) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.3, d), soil); bed.position.set((x0 + x1) / 2, GROUND_Y + 0.0, z); bed.receiveShadow = true; g.add(bed);
    let i = 0;
    for (let x = x0 + 0.7; x < x1 - 0.5; x += 1.3 + 0.9 * hs(x * 3.1 + z)) {
      i++; const sh = model('shrub_04', 1.1 + 0.7 * hs(x + z * 7)); if (!sh) break;
      sh.position.set(x, GROUND_Y + 0.12, z + (hs(x * 5) - 0.5) * d * 0.4); sh.rotation.y = hs(x * 11) * 6.3; g.add(sh);
    }
  }
  // potted plants at the pool corners
  for (const [x, z] of [[P.x - P.w / 2 - 1.3, P.z - P.d / 2 - 1.3], [P.x + P.w / 2 + 1.3, P.z - P.d / 2 - 1.3], [P.x - P.w / 2 - 1.3, P.z + P.d / 2 + 1.3], [P.x + P.w / 2 + 1.3, P.z + P.d / 2 + 1.3]]) {
    const pl = model('potted_plant_02', 1.1); if (pl) { pl.position.set(x, GROUND_Y + 0.03, z); g.add(pl); }
  }
  return g;
}
let STRIPES: THREE.CanvasTexture | null = null;
function stripes() {
  if (STRIPES) return STRIPES;
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d')!;
  const cols = ['#ff5a3c', '#fff3dc', '#1fa3b8', '#fff3dc', '#ffb72e', '#fff3dc'];
  for (let i = 0; i < 12; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(i * 512 / 12, 0, 512 / 12 + 1, 64); }
  STRIPES = new THREE.CanvasTexture(c); STRIPES.colorSpace = THREE.SRGBColorSpace; return STRIPES;
}
function umbrella(seed: number) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), new THREE.MeshStandardMaterial({color: '#e9e2d6', roughness: 0.5}));
  pole.position.y = 1.2; pole.castShadow = true; g.add(pole);
  const can = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.5, 12, 1, true), new THREE.MeshStandardMaterial({map: stripes(), side: THREE.DoubleSide, roughness: 0.85}));
  can.position.y = 2.35; can.rotation.y = seed; can.castShadow = true; g.add(can);
  const val = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.16, 24, 1, true), can.material); val.position.y = 2.03; val.rotation.y = seed * 2; g.add(val);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), pole.material); fin.position.y = 2.64; g.add(fin);
  g.rotation.z = (hs(seed) - 0.5) * 0.12;
  return g;
}
let TEAK: THREE.MeshStandardMaterial | null = null;
function lounger(col: string) {
  // Dec 15 «حسن المكان»: a teak frame with a thick cushion, a towel on some
  TEAK ??= new THREE.MeshStandardMaterial({...ph('wood_floor_deck', [0.6, 1]), color: '#d9b08a', roughness: 0.55});
  const g = new THREE.Group(), m = TEAK, cm = new THREE.MeshStandardMaterial({color: col, roughness: 0.95});
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 1.42), m); bed.position.set(0, 0.29, 0.2); g.add(bed);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.72), m); back.position.set(0, 0.53, -0.72); back.rotation.x = -0.75; g.add(back);
  const cu = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 1.36), cm); cu.position.set(0, 0.36, 0.2); g.add(cu);
  const cb = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.68), cm); cb.position.set(0, 0.59, -0.68); cb.rotation.x = -0.75; g.add(cb);
  for (const [x, z] of [[-0.3, 0.8], [0.3, 0.8], [-0.3, -0.5], [0.3, -0.5]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), m); l.position.set(x, 0.14, z); g.add(l); }
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return g;
}

// ---------------- a Thai longtail boat pulled up on the sand ----------------
function longtail(seed: number) {
  const g = new THREE.Group(), L = 9, Wd = 1.5;
  // hull: a lofted shape, flat-ish bottom, bow rising high
  const geo = new THREE.BufferGeometry(), N = 24, M = 9, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, z = (u - 0.5) * L;
    const w = Wd / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08 + 0.04)), 0.6) * (u < 0.92 ? 1 : 0.3);
    const top = 0.75 + 1.2 * Math.pow(Math.max(0, u - 0.7) / 0.3, 2.2), bot = 0.05 + 0.5 * Math.pow(Math.max(0, u - 0.75) / 0.25, 1.6);
    for (let j = 0; j <= M; j++) { const a = Math.PI * (j / M); const x = -Math.cos(a) * w, y = top - (top - bot) * Math.sin(a) * (0.7 + 0.3 * Math.sin(a)); pos.push(x, y, z); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const uvs: number[] = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) uvs.push(i / N * 3, j / M); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const hull = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({...ph('wood_floor_deck', [1, 1]), color: '#b98a62', roughness: 0.7, side: THREE.DoubleSide}));
  hull.castShadow = hull.receiveShadow = true; g.add(hull);
  // painted band, ribbons on the bow, a canopy and the long-tail engine
  const band = new THREE.Mesh(new THREE.BoxGeometry(Wd * 0.98, 0.1, L * 0.62), new THREE.MeshStandardMaterial({color: seed % 2 ? '#1f8fb0' : '#d8463a', roughness: 0.6})); band.position.set(0, 0.72, -0.2); g.add(band);
  const RC = ['#ff4d5e', '#ffd23c', '#3cc9ff', '#ff8a3d', '#ffffff', '#7ad36a'];
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.7, 0.02), new THREE.MeshStandardMaterial({color: RC[(i + seed) % 6], roughness: 0.8, side: THREE.DoubleSide}));
    r.position.set((i - 2.5) * 0.06, 1.55, L * 0.47 - i * 0.03); r.rotation.x = 0.35 + 0.08 * i; g.add(r); }
  const can = new THREE.Mesh(new THREE.BoxGeometry(Wd * 1.05, 0.05, 2.6), new THREE.MeshStandardMaterial({color: '#2f6f8f', roughness: 0.8})); can.position.set(0, 2.0, -0.6); g.add(can);
  for (const [x, z] of [[-0.6, -1.8], [0.6, -1.8], [-0.6, 0.6], [0.6, 0.6]]) { const pst = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), new THREE.MeshStandardMaterial({color: '#cfc6b8'})); pst.position.set(x, 1.35, z); g.add(pst); }
  const eng = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.7), new THREE.MeshStandardMaterial({color: '#5b6066', roughness: 0.4, metalness: 0.5})); eng.position.set(0, 1.0, -L / 2 - 0.1); g.add(eng);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 8), eng.material); shaft.rotation.x = Math.PI / 2 - 0.25; shaft.position.set(0, 0.62, -L / 2 - 1.7); g.add(shaft);
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return g;
}

// ---------------- far land: headlands with forest ----------------
function headlands() {
  // Dec 15 «حسن المكان»: jungle-covered headlands: lumpy canopy in mixed greens, grey rock at the waterline
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1});
  const geo = new THREE.SphereGeometry(1, 128, 64);
  const p = geo.attributes.position as THREE.BufferAttribute, cols = new Float32Array(p.count * 3);
  const A = new THREE.Color('#2f5a2c'), B = new THREE.Color('#5f8a45'), R = new THREE.Color('#7d776c'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const lump = 0.05 * Math.sin(x * 9 + z * 7) + 0.035 * Math.sin(x * 23 - y * 17 + z * 11) + 0.02 * Math.sin(x * 61 + y * 43 - z * 37) + 0.012 * Math.sin(x * 131 - z * 97 + y * 71);
    const n = 1 + lump * (y > 0.4 ? 1 : 0.4); p.setXYZ(i, x * n, y * n, z * n);
    const k = 0.5 + 0.5 * Math.sin(x * 41 + z * 29 + y * 13) * Math.sin(x * 17 - z * 53);
    c.copy(A).lerp(B, k * 0.8 + lump * 4);
    const rock = THREE.MathUtils.smoothstep(0.5, 0.36, y) * (0.7 + 0.3 * Math.sin(x * 70 + z * 50));
    c.lerp(R, Math.max(0, Math.min(1, rock)));
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  for (const [x, z, sx, sy, sz] of [[-330, 40, 120, 48, 90], [-520, 120, 160, 70, 140], [360, 30, 140, 55, 100], [600, 110, 180, 80, 150], [0, 260, 600, 60, 90]]) {
    const h = new THREE.Mesh(geo, m); h.position.set(x, -sy * 0.35, z); h.scale.set(sx, sy, sz); g.add(h);
  }
  return g;
}

// ---------------- surf: foam bands rolling in on the sea ----------------
function surfMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {uT: {value: 0}, uSea: {value: 0}, uFroth: {value: 0}},
    vertexShader: `varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uSea, uFroth; varying vec3 vWp; ${NOISE}
void main(){
  vec2 p = vWp.xz; float d = -(vWp.z - uSea / 0.055);            // metres out to sea from the waterline
  if (d < 0.0) discard;
  float sp = 7.5, v = 1.6;
  float ph = (d + uT * v + 3.0 * fbm2(vec2(p.x * 0.04, 1.0))) / sp;
  float f = fract(ph);
  float band = smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(0.05, 0.28, f));   // a sharp front and a tail of thinning foam
  vec2 wq = p + 0.8 * vec2(fbm2(p * 0.6 + 3.0), fbm2(p * 0.6 - 2.0));
  float cl = cells2(wq * vec2(1.0, 2.0) + vec2(0.0, uT * v * 0.3));
  float lace = smoothstep(0.05, 0.45, cl + 0.3 * fbm2(wq * 2.5)) * (0.5 + 0.5 * fbm2(wq * 0.7));
  float near = 1.0 - smoothstep(4.0, 26.0, d), edge = smoothstep(0.0, 1.2, d);
  float broken = smoothstep(0.35, 0.75, fbm2(vec2(p.x * 0.08 + floor(ph) * 5.1, floor(ph))));
  float a = band * lace * near * edge * (0.45 + 0.55 * broken) * (0.75 + 0.6 * uFroth);
  a += (1.0 - smoothstep(0.0, 2.5, d)) * 0.45 * lace * (0.6 + 0.4 * uFroth);  // the churn where the wave meets the sand
  gl_FragColor = vec4(vec3(0.97, 0.99, 1.0), clamp(a, 0.0, 0.95));
}`,
  });
}

const WAVES35: Wave[] = [
  {ang: 1.45, len: 26, amp: 0.12, phase: 0}, {ang: 1.2, len: 14, amp: 0.07, phase: 1.7}, {ang: 1.9, len: 7.4, amp: 0.04, phase: 4.1}, {ang: 0.6, len: 4.6, amp: 0.025, phase: 2.4},
];

const SKY_ROT = 1.55, HAZE = '#cbd8e5';
/** the same turn three gives PMREM reflections (negated Euler), so the sea mirrors exactly the sky that is shown */
const ENV_ROT = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, -SKY_ROT, 0)));
export type BeachLight = {sun: THREE.Vector3; sunCol: string};
/** the whole beach. Everything heavy is built once; per frame only uniforms, the sea and the palms' sway change. */
/** the tsunami's water, for the things it picks up: surface height (null = dry) and when the front got there */
export type BeachWater = {surface: (x: number, z: number) => number | null; reached: (x: number, z: number) => number};
type Thing = {o: THREE.Object3D; x: number; y: number; z: number; ry: number; kind: 'u' | 'l'; seed: number};
export const Beach: React.FC<{t: number; sw: Swash; light: BeachLight; show?: boolean; prints?: [number, number, number, number][]; water?: BeachWater}> = ({t, sw, light, show = true, prints = [], water}) => {
  const {scene, camera, gl} = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const sm = sandMaterial();
    const sand = new THREE.Mesh(sandGeo(), sm); sand.receiveShadow = true; root.add(sand);
    const sea = new Sea(root, WAVES35, {rings: 220, sides: 256});
    const surf = new THREE.Mesh(new THREE.PlaneGeometry(700, 40), surfMat()); surf.rotation.x = -Math.PI / 2; surf.position.set(0, 0.04, -20); surf.renderOrder = 2; root.add(surf);
    root.add(hotel()); root.add(grounds()); root.add(headlands());
    const palms: Palm[] = [];
    let s = 1;
    // a row behind the wall, a loose second row on the berm, some leaning out over the sand
    for (let x = -70; x <= 70; x += 7 + 4 * hs(s)) {
      s++;
      const z = 26 + 7 * hs(s * 3), h = 8 + 4 * hs(s * 5);
      if (Math.abs(x) < 3.4) continue;                      // the steps from the beach stay clear (the guard stands there)
      const p = makePalm(h, 0.12 + 0.18 * hs(s * 7), -Math.PI / 2 + (hs(s * 11) - 0.5) * 1.2, s);
      p.g.position.set(x, sandY(x, z), z); p.g.rotation.y = hs(s * 13) * 6; root.add(p.g); palms.push(p);
    }
    for (const [x, z] of [[-14, 19], [9, 21.5], [23, 18.5], [-31, 20]]) {
      s++;
      const p = makePalm(9 + 2 * hs(s), 0.35, -Math.PI / 2, s);
      p.g.position.set(x, sandY(x, z), z); root.add(p.g); palms.push(p);
    }
    // umbrellas and loungers on the dry sand, Thai-style colours
    const LC = ['#e6dfd2', '#2a7b8d', '#e6dfd2', '#cf6e48'];
    const things: Thing[] = [];
    const put = (o: THREE.Object3D, x: number, z: number, y: number, ry: number, kind: 'u' | 'l') => { o.position.set(x, y, z); o.rotation.y = ry; root.add(o); things.push({o, x, y, z, ry, kind, seed: things.length * 1.7}); };
    // the pool deck: loungers in a row on the sea side and the hotel side of the pool, two umbrellas
    for (let i = 0; i < 8; i++) {
      const x = POOL.x - 10.5 + i * 3;
      put(lounger(LC[(i + 1) % 4]), x, POOL.z - POOL.d / 2 - 1.8, GROUND_Y + 0.03, (i % 2 ? 0.08 : -0.05), 'l');
      put(lounger(LC[i % 4]), x, POOL.z + POOL.d / 2 + 1.6, GROUND_Y + 0.03, Math.PI + (i % 2 ? 0.06 : -0.07), 'l');
    }
    let k = 0;
    for (let x = -44; x <= 44; x += 9) {
      k++;
      if (Math.abs(x - 2) < 6) continue; // the steps from the hotel stay clear
      const z = 15.5 + 1.5 * hs(k);
      put(umbrella(k), x, z, sandY(x, z), 0, 'u');
      for (const dx of [-0.6, 0.6]) put(lounger(LC[k % 4]), x + dx, z + 0.3, sandY(x + dx, z + 0.3), Math.PI + (hs(k * 3 + dx) - 0.5) * 0.3, 'l');
    }
    // two longtail boats pulled up above the waterline, bows to the sea
    for (const [x, z, r, sd] of [[-29, 7.5, Math.PI + 0.25, 1], [33, 6.5, Math.PI - 0.3, 2]] as const) {
      const b = longtail(sd); b.position.set(x, sandY(x, z) - 0.08, z); b.rotation.set(0.0, r, 0.06 * (sd === 1 ? 1 : -1)); root.add(b);
    }
    return {root, sm, sea, surf, palms, things};
  }, []);
  useLayoutEffect(() => { scene.add(W.root); return () => { scene.remove(W.root); }; }, [scene, W]);
  useLayoutEffect(() => {
    if (SKY_HDR) { scene.background = SKY_HDR; scene.environment = SKY_HDR; }
    // ep34's sky (kloofendal, partly cloudy): turned so its sun stands where ours shines from, over the sea to the right
    scene.backgroundRotation.set(0, SKY_ROT, 0); scene.environmentRotation.set(0, SKY_ROT, 0);
    scene.environmentIntensity = 0.6; scene.backgroundIntensity = 1.0;
    scene.fog = new THREE.Fog(HAZE, 140, 900);
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.9;
    return () => { scene.fog = null; };
  }, [scene, gl]);
  useLayoutEffect(() => { if (scene.fog) (scene.fog as THREE.Fog).far = show ? 900 : 1e6; });
  useLayoutEffect(() => {
    W.root.visible = show;
    const U = W.sm.userData.U;
    const n = Math.min(prints.length, MAX_PRINTS); U.uNP.value = n;
    for (let i = 0; i < n; i++) (U.uPrints.value[i] as THREE.Vector4).set(...prints[i]);
    U.uT.value = t; U.uP.value = sw.P; U.uR.value = sw.Rmax; U.uSea.value = sw.sea; U.uWet.value = sw.wet; U.uFroth.value = sw.froth;
    W.sea.mesh.position.y = sw.sea;
    W.sea.mat.transparent = true;
    (W.sea.mat.uniforms.uShore.value as THREE.Vector3).set(sw.sea / SLOPE, 7, 1);
    const su0 = W.sea.mat.uniforms; if (SKY_HDR) { su0.uEnv.value = SKY_HDR; su0.uEnvOn.value = 1; (su0.uEnvRot.value as THREE.Matrix3).copy(ENV_ROT); }
    // Dec 15: «حسن البحر»: deeper, truer water (turquoise only in the shallows), the real sky mirrored in it, painted strokes only a hint
    W.sea.update(t, camera, {sun: light.sun, sunCol: light.sunCol, near: '#0e7f90', far: '#0b4c74', crest: '#4fc9c6', sky: '#6f9fd6', horizon: '#cbd8e5', foam: '#ffffff',
      stroke: 0.18, sunGlint: 0.9, fog: HAZE, fogD: [260, 1600], warm: 0.05});
    const su = (W.surf.material as THREE.ShaderMaterial).uniforms; su.uT.value = t; su.uSea.value = sw.sea; su.uFroth.value = sw.froth; W.surf.position.y = sw.sea + 0.035;
    // the tsunami picks up loungers and umbrellas, carries them inland, tips the umbrellas over
    for (const th of W.things) {
      const s0 = water?.surface(th.x, th.z) ?? null;
      if (s0 === null || s0 < th.y + 0.28) { th.o.position.set(th.x, th.y, th.z); th.o.rotation.set(0, th.ry, th.kind === 'u' ? (hs(th.seed) - 0.5) * 0.12 : 0); continue; }
      const dt = t - water!.reached(th.x, th.z), dz = Math.min(16, dt * (th.kind === 'u' ? 1.6 : 2.4)), dx = 0.6 * Math.sin(dt * 0.7 + th.seed);
      const s = water!.surface(th.x + dx, th.z + dz) ?? s0;
      if (th.kind === 'l') { th.o.position.set(th.x + dx, Math.max(th.y, s - 0.3), th.z + dz); th.o.rotation.set(0.18 * Math.sin(dt * 1.3 + th.seed), th.ry + 0.4 * dt * (hs(th.seed) - 0.5), 0.3 * Math.sin(dt * 1.7 + th.seed)); }
      else { const tip = sm(0, 1.1, dt); th.o.position.set(th.x + dx, Math.max(th.y, s - 1.4 * (1 - tip) - 0.2 * tip), th.z + dz); th.o.rotation.set(-1.35 * tip, th.ry + 0.3 * dt, 0.2 * Math.sin(dt * 1.4 + th.seed)); }
    }
    // palms breathe in the sea breeze
    for (const p of W.palms) p.crown.children.forEach((f, i) => { if (f.userData.a === undefined) return; f.rotation.z = 0.05 * Math.sin(t * 1.3 + p.seed + i * 0.7); f.rotation.y = f.userData.a + 0.03 * Math.sin(t * 0.9 + i); });
  });
  return null;
};
