import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ph} from './assets35';

/*
 * ep35, 16.95–21.6 s: «زلزال تحت البحر ممكن يرفع جزء من القاع فجأة، ويدفع الموية اللي فوقه، ويسبب تسونامي»
 * We go through the classroom TV into the same diagram, now a real place: under the sea, the sea floor cut open in front of us
 * so the two plates show (the ocean plate diving under the other, locked at a red point). The upper plate's edge, dragged down,
 * springs up (17.82); the sea floor lifts, the whole column of water above it lifts (19.4, marine snow rises with it), the hump on
 * the surface splits into two waves running apart (21.1). The camera rises through the surface to watch them go.
 * Exaggerated heights (a diagram), real rock and mud scans. Local frame: x across (trench at x = -2.5, Thailand is +x),
 * y up (sea surface at y = SURF), the cut face of the crust at z = +8.
 */
export const SEA0: [number, number, number] = [0, 0, -900];
export const SURF = 14;
export const CUT_Z = 8;
export const QUAKE = 17.82, PUSH = 19.4, SPLIT = 20.3;
const XC = 3;      // the centre of the uplift (and of the hump)
const TIP = -2.5;  // the trench: where the ocean plate goes under

// ---- the profile (shared by CPU geometry and the shader) ----
const g = (x: number, c: number, s: number) => Math.exp(-0.5 * ((x - c) / s) ** 2);
const sm = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** top of the ocean plate: flat sea floor, then diving under at the trench */
export const slabTop = (x: number) => x < -8 ? 1.7 + 0.004 * (x + 8) : x < TIP ? 1.7 + (0.4 - 1.7) * ((x + 8) / (TIP + 8)) : 0.4 - 0.345 * (x - TIP) - 0.004 * Math.max(0, x - 12) ** 2;
/** the other plate's sea floor: a steep slope up from the trench to a shelf */
export const shelf = (x: number) => x <= TIP ? 0.4 : 0.4 + 3.6 * (1 - Math.exp(-(x - TIP) / 4.5)) + 0.02 * Math.max(0, x - 20);
const FLOOR = -16;

// ---- time: the strain, the release (a damped spring), the hump on the surface ----
export function quakeState(t: number) {
  const strain = 0.65 + 0.35 * sm(16.95, QUAKE, t);
  const u = t - QUAKE, rel = u <= 0 ? 0 : 1 - Math.exp(-u * 7) * Math.cos(u * 19);
  const A = 1.5 * sm(QUAKE + 0.05, QUAKE + 0.6, t) + 0.7 * sm(PUSH - 0.15, PUSH + 0.5, t);
  const d = t < SPLIT ? 0 : 7.5 * (t - SPLIT) + 2.2 * (t - SPLIT) ** 2;
  return {strain, rel, A, d};
}
export function surfH(x: number, t: number) {
  const {A, d} = quakeState(t);
  if (d <= 0) return A * g(x, XC, 4.4);
  const k = Math.min(1, d / 5);
  return A * ((1 - k) * g(x, XC, 4.4) + (0.5 + 0.08 * k) * (g(x, XC + d, 4.4 - 0.8 * k) + g(x, XC - d, 4.4 - 0.8 * k)) * k);
}

const GL_COMMON = /* glsl */ `
uniform float uT, uStrain, uRel, uA, uD;
float gs(float x, float c, float s){ float q = (x - c) / s; return exp(-0.5 * q * q); }
/** the upper plate's movement (m): dragged down while locked, springing up when it slips */
float plateDy(float x){
  float strain = -0.9 * gs(x, 4.0, 4.5) + 0.25 * gs(x, 15.0, 6.0);
  float rel = 1.3 * gs(x, ${XC.toFixed(1)}, 4.0) - 0.35 * gs(x, 15.0, 5.0);
  return mix(uStrain * strain, rel, uRel) * step(${TIP.toFixed(1)} - 0.01, x);
}
float surfH(float x){
  if (uD <= 0.0) return uA * gs(x, ${XC.toFixed(1)}, 4.4);
  float k = min(1.0, uD / 5.0), s = 4.4 - 0.8 * k;
  return uA * ((1.0 - k) * gs(x, ${XC.toFixed(1)}, 4.4) + (0.5 + 0.08 * k) * (gs(x, ${XC.toFixed(1)} + uD, s) + gs(x, ${XC.toFixed(1)} - uD, s)) * k);
}
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
/** caustics: the sun's net of light on the sea floor, crawling */
float caustic(vec2 p, float t){
  vec2 q = p * 0.55 + vec2(t * 0.11, t * 0.07);
  float a = abs(sin(q.x * 2.3 + 1.7 * vn(q * 1.3 + t * 0.2)) * sin(q.y * 2.1 + 1.9 * vn(q * 1.1 - t * 0.17)));
  return pow(1.0 - a, 6.0);
}
`;

type U = Record<string, {value: unknown}>;
/** a rock material that moves with the upper plate (move = true), with caustics on faces that look up */
function rockMat(base: THREE.MeshStandardMaterialParameters, U: U, move: boolean, caust: number) {
  const m = new THREE.MeshStandardMaterial(base);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GL_COMMON}\nvarying vec3 vWp2;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${move ? 'transformed.y += plateDy(transformed.x) * smoothstep(-14.0, 2.0, transformed.y);' : ''}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvWp2 = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GL_COMMON}\nvarying vec3 vWp2;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float up = clamp(dot(normalize(vNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)), 0.0, 1.0);
  totalEmissiveRadiance += vec3(0.55, 0.85, 1.0) * caustic(vWp2.xz, uT) * up * ${caust.toFixed(2)} * diffuseColor.rgb; }`);
  };
  return m;
}

/** a band of rock between two curves, seen on the cut face (z = CUT_Z): a grid so it can bend */
function band(x0: number, x1: number, top: (x: number) => number, bot: (x: number) => number, tile: number, nx = 220, ny = 26) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx, yt = top(x), yb = Math.max(FLOOR, Math.min(yt, bot(x)));
    for (let j = 0; j <= ny; j++) { const y = yb + ((yt - yb) * j) / ny; pos.push(x, y, CUT_Z); uv.push(x / tile, y / tile); }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  ge.setIndex(idx); ge.computeVertexNormals(); return ge;
}
/** the sea floor itself, from the cut face back into the distance */
function floorSurf(x0: number, x1: number, y: (x: number) => number, tile: number, z0 = -140, nx = 260, nz = 60) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx;
    for (let j = 0; j <= nz; j++) {
      const z = CUT_Z - (CUT_Z - z0) * Math.pow(j / nz, 1.6);
      const bump = j === 0 ? 0 : 0.25 * Math.sin(x * 0.37 + z * 0.21) * Math.sin(z * 0.13 - x * 0.09);
      pos.push(x, y(x) + bump, z); uv.push(x / tile, z / tile);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  ge.setIndex(idx); ge.computeVertexNormals(); return ge;
}

type Sea = {root: THREE.Group; U: U; lock: THREE.Mesh; lockL: THREE.PointLight; crack: THREE.Mesh; rays: THREE.Mesh[]; snow: THREE.Points; puff: THREE.Points; surf: THREE.Mesh; sky: THREE.Mesh};

function buildSea(): Sea {
  const root = new THREE.Group(); root.position.set(...SEA0);
  const U: U = {uT: {value: 0}, uStrain: {value: 0.65}, uRel: {value: 0}, uA: {value: 0}, uD: {value: 0}, uUnder: {value: 1}, uCamY: {value: 0}};
  const T6 = 6;
  // rock: the upper (continental) plate in layers, the ocean plate dark basalt, the mantle below hot and red-brown
  const upper = rockMat({...ph('cliff_side', [1, 1]), color: '#d8c4a6', roughness: 0.95}, U, true, 0.0);
  const slab = rockMat({...ph('dark_rock', [1, 1]), color: '#7e8794', roughness: 0.9}, U, false, 0.0);
  const mantle = rockMat({...ph('rock_face_03', [1, 1]), color: '#b0583a', roughness: 0.95, emissive: '#3a0d02', emissiveIntensity: 0.6}, U, false, 0.0);
  const sedF = rockMat({...ph('brown_mud_02', [1, 1]), color: '#c9b08a', roughness: 1}, U, true, 0.0);
  const sedFs = rockMat({...ph('brown_mud_02', [1, 1]), color: '#c9b08a', roughness: 1}, U, false, 0.0);
  const floorU = rockMat({...ph('gravelly_sand', [1, 1]), color: '#d6c8a8', roughness: 1}, U, true, 0.9);
  const floorO = rockMat({...ph('gravelly_sand', [1, 1]), color: '#cbbd9d', roughness: 1}, U, false, 0.9);
  const add = (ge: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(ge, m); me.receiveShadow = true; me.castShadow = true; me.frustumCulled = false; root.add(me); return me; };
  // the cut face: the ocean plate (with its mud on top), the mantle under it, the upper plate (with its own mud) over it
  add(band(-110, 60, (x) => slabTop(x) - (x < TIP ? 0.55 : 0), (x) => slabTop(x) - 5.5, T6), slab);
  add(band(-110, TIP, slabTop, (x) => slabTop(x) - 0.55, 3), sedFs);
  add(band(-110, 60, (x) => slabTop(x) - 5.5, () => FLOOR, T6), mantle);
  add(band(TIP, 110, (x) => shelf(x) - 0.45, slabTop, T6, 260, 30), upper);
  add(band(TIP, 110, shelf, (x) => shelf(x) - 0.45, 3, 260, 3), sedF);
  // the sea floor going back into the blue
  add(floorSurf(-110, TIP, slabTop, 5), floorO);
  add(floorSurf(TIP, 110, shelf, 5), floorU);
  // where the plates are stuck: a red point on the boundary, a soft red light; the crack that glows once when it slips
  const lockP = new THREE.Vector3(3, 0.4 - 0.345 * (3 - TIP), CUT_Z + 0.05);
  const lock = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), new THREE.MeshBasicMaterial({color: '#ff4d3a', toneMapped: false}));
  lock.position.copy(lockP); root.add(lock);
  const lockL = new THREE.PointLight('#ff5a3c', 0, 9, 1.6); lockL.position.copy(lockP).add(new THREE.Vector3(0, 0, 0.8)); root.add(lockL);
  const crackPts = Array.from({length: 40}, (_, i) => { const x = TIP + (i / 39) * 15; return new THREE.Vector3(x, slabTop(x) + 0.05 * Math.sin(i * 1.7), CUT_Z + 0.04); });
  const crack = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crackPts), 80, 0.07, 6), new THREE.MeshBasicMaterial({color: '#ffb35a', transparent: true, opacity: 0, toneMapped: false}));
  root.add(crack);

  // the sea surface: one big sheet, the hump and the two waves in its shader; bright from below (the light coming in)
  const sg = new THREE.PlaneGeometry(240, 150, 360, 70).rotateX(-Math.PI / 2); sg.translate(0, SURF, CUT_Z - 75);
  const surfM = new THREE.MeshStandardMaterial({color: '#1d7299', roughness: 0.12, metalness: 0.05, side: THREE.DoubleSide, transparent: true, opacity: 0.93, envMapIntensity: 1.2});
  surfM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GL_COMMON}\nvarying vec3 vWp2;
float ripple(vec2 p){ return 0.07 * sin(p.x * 0.9 + uT * 1.6) * sin(p.y * 0.7 - uT * 1.2) + 0.04 * sin(p.x * 2.1 - p.y * 1.3 + uT * 2.3); }`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal;
{ float e = 0.08; vec2 p = position.xz;
  float hx = surfH(p.x + e) + ripple(p + vec2(e, 0.0)) - surfH(p.x - e) - ripple(p - vec2(e, 0.0));
  float hz = ripple(p + vec2(0.0, e)) - ripple(p - vec2(0.0, e));
  objectNormal = normalize(vec3(-hx / (2.0 * e), 1.0, -hz / (2.0 * e))); }
#ifdef USE_TANGENT
vec3 objectTangent = vec3(tangent.xyz);
#endif`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position); transformed.y += surfH(position.x) + ripple(position.xz);`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvWp2 = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GL_COMMON}\nuniform float uUnder; varying vec3 vWp2;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (!gl_FrontFacing) { // seen from below: the bright, moving ceiling of the sea
  float c = caustic(vWp2.xz * 0.7, uT * 1.3);
  totalEmissiveRadiance += vec3(0.42, 0.78, 0.9) * (0.75 + 0.6 * c);
  diffuseColor.a = 0.97;
} else { // from above: deep blue, lighter on the crests
  float crest = smoothstep(0.4, 1.6, surfH(vWp2.x));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.28, 0.62, 0.72), crest * 0.6);
  totalEmissiveRadiance += vec3(0.02, 0.06, 0.08);
}`);
  };
  const surf = new THREE.Mesh(sg, surfM); surf.frustumCulled = false; root.add(surf);

  // the sea itself, cut open like the rock: a face of water from the sea floor up to the moving surface (its top edge IS the wave)
  {
    const nx = 440, ny = 40, x0 = -110, x1 = 110, pos: number[] = [], yb: number[] = [], vv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, b = x < TIP ? slabTop(x) : shelf(x);
      for (let j = 0; j <= ny; j++) { pos.push(x, 0, CUT_Z + 0.02); yb.push(b); vv.push(j / ny); } }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ge.setAttribute('yb', new THREE.Float32BufferAttribute(yb, 1)); ge.setAttribute('vv', new THREE.Float32BufferAttribute(vv, 1)); ge.setIndex(idx);
    const wm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: U,
      vertexShader: `${GL_COMMON}
        attribute float yb, vv; varying float vDepth, vTop; varying vec2 vP;
        void main(){
          vec3 p = position; float bot = yb + plateDy(p.x) * smoothstep(-14.0, 2.0, yb), top = ${SURF.toFixed(1)} + surfH(p.x);
          p.y = mix(bot, top, vv); vDepth = top - p.y; vTop = top; vP = p.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `${GL_COMMON}
        varying float vDepth, vTop; varying vec2 vP;
        void main(){
          float k = smoothstep(0.0, 13.0, vDepth);
          vec3 c = mix(vec3(0.36, 0.82, 0.9), vec3(0.03, 0.2, 0.4), k);
          // light coming down through it: soft slanted shafts, and the shimmer of the surface just under it
          float shaft = vn(vec2(vP.x * 0.35 + vP.y * 0.18, uT * 0.15)) * vn(vec2(vP.x * 0.9 + vP.y * 0.45, uT * 0.1 + 3.0));
          c += vec3(0.25, 0.5, 0.55) * shaft * (1.0 - k) * 0.6;
          c += vec3(0.5, 0.8, 0.85) * caustic(vec2(vP.x, vP.y * 2.5), uT) * smoothstep(2.5, 0.0, vDepth) * 0.35;
          float a = mix(0.42, 0.82, smoothstep(0.0, 12.0, vDepth));
          // the bright line of the surface on the cut (where the wave is drawn), a thin foam lip on the crests
          float lip = smoothstep(0.12, 0.0, vDepth);
          float crest = smoothstep(0.5, 1.4, vTop - ${SURF.toFixed(1)});
          c = mix(c, vec3(0.92, 0.98, 1.0), lip * (0.7 + 0.3 * crest)); a = max(a, lip * 0.95);
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
    });
    const wf = new THREE.Mesh(ge, wm); wf.frustumCulled = false; wf.renderOrder = 5; root.add(wf);
  }

  // light shafts from the surface, slanting down into the blue
  const rayM = (o: number) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: {uO: {value: o}, uT: U.uT as {value: number}},
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uO, uT; varying vec2 vUv;
      void main(){ float a = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x) * pow(vUv.y, 1.6);
        a *= 0.7 + 0.3 * sin(uT * 0.9 + vUv.x * 6.0 + uO * 9.0);
        gl_FragColor = vec4(vec3(0.55, 0.85, 1.0) * a * uO, 1.0); }`,
  });
  const rays: THREE.Mesh[] = [];
  for (let i = 0; i < 11; i++) {
    const w = 1.6 + 3.2 * ((i * 0.618) % 1), r = new THREE.Mesh(new THREE.PlaneGeometry(w, SURF + 2), rayM(0.07 + 0.06 * ((i * 0.37) % 1)));
    r.position.set(-18 + i * 4.3 + 1.5 * Math.sin(i * 3), SURF / 2 + 0.5, -16 + ((i * 7.3) % 21));
    r.rotation.set(0, 0.25 * Math.sin(i * 1.3), 0.16 + 0.05 * Math.sin(i)); rays.push(r); root.add(r);
  }

  // marine snow: drifting specks in the water (they rise with the water column at «يدفع الموية»)
  const N = 1400, sp = new Float32Array(N * 3), sd = new Float32Array(N);
  for (let i = 0; i < N; i++) { const h = (k: number) => { const v = Math.sin((i + 1) * 12.9898 * k + 78.233) * 43758.5453; return v - Math.floor(v); };
    sp.set([-26 + 58 * h(1), 0.5 + (SURF - 1) * h(2), -18 + 25.5 * h(3)], i * 3); sd[i] = h(4); }
  const snowG = new THREE.BufferGeometry(); snowG.setAttribute('position', new THREE.BufferAttribute(sp, 3)); snowG.setAttribute('seed', new THREE.BufferAttribute(sd, 1));
  const ptsM = (col: string, size: number, kind: 0 | 1) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: {...U, uCol: {value: new THREE.Color(col)}, uSize: {value: size}},
    vertexShader: `${GL_COMMON}
      attribute float seed; uniform float uSize; varying float vA;
      void main(){
        vec3 p = position; float t = uT;
        ${kind === 0 ? `
        p.x += 0.6 * sin(t * 0.3 + seed * 30.0); p.z += 0.5 * cos(t * 0.25 + seed * 17.0); p.y += -0.12 * t + 0.3 * sin(t * 0.4 + seed * 9.0);
        float lift = surfH(p.x) * 1.4 * smoothstep(${(QUAKE).toFixed(2)}, ${(PUSH + 0.6).toFixed(2)}, t);
        p.y = mod(p.y - 0.5, ${(SURF - 1).toFixed(1)}) + 0.5 + lift * smoothstep(0.0, ${SURF.toFixed(1)}, p.y);
        vA = 0.55 + 0.45 * seed;` : `
        float u = max(0.0, t - ${QUAKE.toFixed(2)}), born = step(0.0001, u);
        float r = (1.0 - exp(-u * 1.6)) * (1.0 + 2.0 * seed);
        p.x += r * cos(seed * 40.0) * 1.2; p.z += r * sin(seed * 40.0) * 0.8; p.y += plateDy(position.x) + r * (0.6 + seed) * 0.9;
        vA = born * exp(-u * 0.55) * (0.5 + 0.5 * seed);`}
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (0.5 + seed) * 300.0 / -mv.z;
      }`,
    fragmentShader: `uniform vec3 uCol; varying float vA;
      void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); if (d > 0.5) discard;
        gl_FragColor = vec4(uCol, vA * smoothstep(0.5, 0.1, d)); }`,
  });
  const snow = new THREE.Points(snowG, ptsM('#d8f2ff', 0.09, 0)); snow.frustumCulled = false; root.add(snow);
  // the cloud of mud shaken off the sea floor when it jumps
  const M = 900, pp = new Float32Array(M * 3), pd = new Float32Array(M);
  for (let i = 0; i < M; i++) { const h = (k: number) => { const v = Math.sin((i + 3) * 78.233 * k + 12.9898) * 43758.5453; return v - Math.floor(v); };
    const x = TIP + 13 * h(1); pp.set([x, shelf(x) + 0.1, CUT_Z - 10 * h(2) - 0.2], i * 3); pd[i] = h(3); }
  const puffG = new THREE.BufferGeometry(); puffG.setAttribute('position', new THREE.BufferAttribute(pp, 3)); puffG.setAttribute('seed', new THREE.BufferAttribute(pd, 1));
  const puff = new THREE.Points(puffG, ptsM('#cdb28c', 0.32, 1)); puff.frustumCulled = false; root.add(puff);

  // around it all: deep blue below the surface, the morning sky above
  const sky = new THREE.Mesh(new THREE.SphereGeometry(340, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {uUnder: U.uUnder as {value: number}},
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uUnder; varying vec3 vD;
      void main(){ vec3 deep = vec3(0.03, 0.12, 0.2), mid = vec3(0.16, 0.42, 0.56), air = vec3(0.62, 0.8, 0.92), top = vec3(0.36, 0.6, 0.85);
        vec3 c = mix(deep, mid, smoothstep(-0.5, 0.0, vD.y)); c = mix(c, air, smoothstep(-0.02, 0.06, vD.y)); c = mix(c, top, smoothstep(0.1, 0.6, vD.y));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10; root.add(sky);
  return {root, U, lock, lockL, crack, rays, snow, puff, surf, sky};
}

export const Undersea: React.FC<{t: number; show: boolean; camX: number; camY: number}> = ({t, show, camX, camY}) => {
  const {scene} = useThree();
  const S = useMemo(buildSea, []);
  useLayoutEffect(() => { scene.add(S.root); return () => { scene.remove(S.root); }; }, [scene, S]);
  useLayoutEffect(() => {
    S.root.visible = show;
    const fog = scene.fog as THREE.Fog | null;
    if (!show) { if (fog) { fog.color.set('#d3e8ef'); fog.near = 140; } return; }
    const q = quakeState(t), under = 0; void camX; void camY;
    Object.assign(S.U.uT, {value: t}); S.U.uStrain.value = q.strain; S.U.uRel.value = q.rel; S.U.uA.value = q.A; S.U.uD.value = q.d; S.U.uUnder.value = under;
    if (fog) { fog.color.set('#1d4c66'); fog.near = 50; fog.far = 240; }
    // the lock: a slow red pulse while it holds (no flashing), gone when it slips; the crack glows once and fades
    const hold = 1 - sm(QUAKE - 0.05, QUAKE + 0.25, t), pulse = 0.75 + 0.25 * Math.sin((t - 16.95) * 2 * Math.PI * 1.1);
    S.lock.scale.setScalar(Math.max(0.001, hold * (0.85 + 0.25 * pulse * sm(16.95, 17.4, t))));
    S.lockL.intensity = 6 * hold * pulse;
    (S.crack.material as THREE.MeshBasicMaterial).opacity = sm(QUAKE - 0.02, QUAKE + 0.15, t) * (1 - sm(QUAKE + 0.4, QUAKE + 1.6, t));
  });
  return null;
};
