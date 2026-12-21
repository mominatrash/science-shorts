/**
 * ep35 «وهذا كان تسونامي المحيط الهندي سنة 2004 … 14 دولة … 228 ألف»: out of the clouds over Phuket to the whole Indian Ocean.
 * A toon Earth (baked from Natural Earth 50m land by tools/ep35_globe.py), the quake's epicentre off Sumatra,
 * the tsunami's rings running out over the ocean (never over land), a pin on each of the 14 countries as the rings reach it,
 * then a column per country, its height in proportion to dead + missing; and down again to Tilly's beach.
 * Sources: epicentre 3.316°N 95.854°E; 14 countries; per-country dead / missing (Wikipedia, 2004 Indian Ocean earthquake and tsunami).
 */
import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {staticFile} from 'remotion';
import {Cam} from '../../three/common';

export const GLOBE_IN = 56.45;   // the cloud veil is thickest here (beach → globe)
export const GLOBE_OUT = 66.7;   // and here (globe → beach)
export const R = 10;

const TEX: {earth?: THREE.Texture; land?: THREE.Texture} = {};
const load = (f: string) => new Promise<THREE.Texture>((res) => new THREE.TextureLoader().load(staticFile(f), res, undefined, () => res(new THREE.Texture())));
export const readyGlobe: Promise<unknown> = Promise.all([
  load('ep35_tilly/globe/earth.jpg').then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX.earth = t; }),
  load('ep35_tilly/globe/land.png').then((t) => { TEX.land = t; }),
]);

const D2R = Math.PI / 180;
/** a direction on the globe, matching three's SphereGeometry UVs for an equirectangular map */
export const dirOf = (lat: number, lon: number) => {
  const phi = ((lon + 180) / 360) * 2 * Math.PI, la = lat * D2R;
  return new THREE.Vector3(-Math.cos(phi) * Math.cos(la), Math.sin(la), Math.sin(phi) * Math.cos(la));
};
const EPI = dirOf(3.316, 95.854);
export const PHUKET: [number, number] = [8.17, 98.28];   // Mai Khao beach, where Tilly was

/** the 14 countries (coastal places the wave hit) with confirmed dead + missing */
const C14: {n: string; lat: number; lon: number; v: number}[] = [
  {n: 'Indonesia', lat: 5.55, lon: 95.32, v: 130736 + 37063},
  {n: 'Sri Lanka', lat: 6.6, lon: 81.4, v: 35322},
  {n: 'India', lat: 10.77, lon: 79.84, v: 12405 + 3874},
  {n: 'Thailand', lat: 8.65, lon: 98.25, v: 5395 + 2817},
  {n: 'Somalia', lat: 10.42, lon: 51.27, v: 78},
  {n: 'Myanmar', lat: 15.9, lon: 94.4, v: 61 + 200},
  {n: 'Maldives', lat: 4.18, lon: 73.51, v: 82 + 26},
  {n: 'Malaysia', lat: 5.4, lon: 100.2, v: 68 + 6},
  {n: 'Tanzania', lat: -6.8, lon: 39.3, v: 13},
  {n: 'Seychelles', lat: -4.62, lon: 55.45, v: 3},
  {n: 'Bangladesh', lat: 21.4, lon: 92.0, v: 2},
  {n: 'South Africa', lat: -33.96, lon: 25.6, v: 2},
  {n: 'Yemen', lat: 15.3, lon: 51.8, v: 2},
  {n: 'Kenya', lat: -3.2, lon: 40.1, v: 1},
];
const ang = (d: THREE.Vector3) => Math.acos(THREE.MathUtils.clamp(d.dot(EPI), -1, 1));
const RING_T0 = 57.0, RING_T1 = 60.5;
const MAXA = Math.max(...C14.map((c) => ang(dirOf(c.lat, c.lon)))) + 0.02;
/** the front's angular radius: fast out of the epicentre, steady after (the real wave took ~2 h to Thailand and Sri Lanka, ~7 h to Somalia) */
export const ringA = (t: number) => MAXA * Math.pow(THREE.MathUtils.clamp((t - RING_T0) / (RING_T1 - RING_T0), 0, 1), 0.85);
const hitT = (a: number) => RING_T0 + (RING_T1 - RING_T0) * Math.pow(a / MAXA, 1 / 0.85);
const PINS = C14.map((c) => ({...c, d: dirOf(c.lat, c.lon), th: hitT(ang(dirOf(c.lat, c.lon)))}));
/** how many of the 14 the wave has reached */
export const hitCount = (t: number) => PINS.filter((p) => t >= p.th).length;
export const COLS_T = 61.1;
export const TOTAL = 227898;

const sm = (a: number, b: number, x: number) => { const u = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const backOut = (u: number) => { const s = 1.9; u = THREE.MathUtils.clamp(u, 0, 1) - 1; return 1 + (s + 1) * u * u * u + s * u * u; };

// ---------------- camera: keys on (lat, lon, height above the ground, look-at lat, lon, fov), each channel through a monotone cubic ----------------
type GK = [number, number, number, number, number, number, number];
const GKEYS: GK[] = [
  [GLOBE_IN - 0.1, 8.0, 98.1, 2.2, PHUKET[0], PHUKET[1], 52],     // out of the clouds right over Phuket
  [57.0, 6.5, 96.5, 7.0, 4.5, 95.5, 50],                         // «تسونامي»: the epicentre comes into view
  [58.3, 1.5, 85.0, 23.5, 1.5, 83.0, 46],                        // «المحيط الهندي سنة 2004»: the whole ocean
  [60.6, -1.0, 80.0, 25.5, -1.0, 78.5, 46],                      // «14 دولة»: wide enough for Africa's coast
  [61.9, -21.0, 86.0, 15.5, 4.0, 86.0, 46],                      // «228 ألف»: down low from the south, the columns stand up
  [64.4, -15.0, 92.0, 13.0, 6.0, 91.0, 46],
  [65.7, 5.5, 97.0, 6.0, PHUKET[0], PHUKET[1], 50],             // «وعلى هالشاطئ في تايلند»
  [GLOBE_OUT + 0.15, 8.1, 98.25, 2.6, PHUKET[0], PHUKET[1], 54],  // into the clouds over the beach
];
function mono(ts: number[], ys: number[]) {
  const n = ts.length, d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (ts[i + 1] - ts[i]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (t: number) => {
    if (t <= ts[0]) return ys[0]; if (t >= ts[n - 1]) return ys[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}
const GCH = [1, 2, 3, 4, 5, 6].map((c) => mono(GKEYS.map((k) => k[0]), GKEYS.map((k) => k[c])));
export function globeCam(t: number): Cam {
  const [la, lo, alt, tla, tlo, fov] = GCH.map((f) => f(t));
  // height eases on a log scale so the dive and the pull-back feel like one zoom
  const p = dirOf(la, lo).multiplyScalar(R + alt), q = dirOf(tla, tlo).multiplyScalar(R);
  return {x: p.x, y: p.y, z: p.z, tx: q.x, ty: q.y, tz: q.z, fov, roll: 0};
}

// ---------------- the rings: an overlay sphere, drawn only over the sea ----------------
const RING_VS = /* glsl */ `
varying vec2 vUv; varying vec3 vN;
void main() { vUv = uv; vN = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RING_FS = /* glsl */ `
uniform sampler2D uLand; uniform vec3 uEpi; uniform float uA; uniform float uOn; uniform float uPulse; uniform float uT;
varying vec2 vUv; varying vec3 vN;
void main() {
  float land = texture2D(uLand, vUv).r;
  float a = acos(clamp(dot(normalize(vN), uEpi), -1.0, 1.0));
  float sea = 1.0 - smoothstep(0.25, 0.6, land);
  float fade = 1.0 / (1.0 + a * 1.6);
  float rings = 0.0;
  for (int k = 0; k < 3; k++) {
    float r = uA - float(k) * 0.075;
    float d = (a - r) / (0.0065 + 0.012 * a);
    rings += (r > 0.0 ? exp(-d * d) : 0.0) * (1.0 - 0.3 * float(k));
  }
  float swept = (1.0 - smoothstep(uA - 0.01, uA + 0.01, a)) * step(0.001, uA) * 0.18;
  float glow = exp(-pow((a - uA) / 0.06, 2.0)) * 0.35 * step(0.001, uA);
  float al = (rings * 0.95 + swept + glow) * fade * sea * uOn;
  // the epicentre: a soft red pulse, then a steady mark
  float ep = exp(-pow(a / (0.012 + 0.05 * uPulse), 2.0)) * (1.0 - 0.6 * uPulse) + exp(-pow(a / 0.008, 2.0)) * 0.9;
  vec3 c = mix(vec3(0.62, 0.93, 1.0), vec3(1.0), clamp(rings, 0.0, 1.0));
  vec3 col = mix(c, vec3(1.0, 0.3, 0.37), clamp(ep * 1.2, 0.0, 1.0));
  gl_FragColor = vec4(col, clamp(max(al, ep * uOn), 0.0, 1.0));
}`;
const ATMO_FS = /* glsl */ `
varying vec3 vN; varying vec3 vV;
void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6); gl_FragColor = vec4(0.45, 0.8, 1.0, f * 0.9); }`;
const ATMO_VS = /* glsl */ `
varying vec3 vN; varying vec3 vV;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

type GlobeParts = {g: THREE.Group; ringU: Record<string, THREE.IUniform>; pins: {o: THREE.Group; th: number}[]; cols: {o: THREE.Mesh; h: number; i: number}[]; tilly: THREE.Group};
function build(): GlobeParts {
  const g = new THREE.Group();
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 192, 128), new THREE.MeshStandardMaterial({map: TEX.earth, roughness: 0.85, metalness: 0}));
  g.add(earth);
  // the sea glints a little where the land mask says water
  const ringU = {uLand: {value: TEX.land}, uEpi: {value: EPI.clone()}, uA: {value: 0}, uOn: {value: 1}, uPulse: {value: 0}, uT: {value: 0}};
  const rings = new THREE.Mesh(new THREE.SphereGeometry(R * 1.0015, 192, 128), new THREE.ShaderMaterial({uniforms: ringU, vertexShader: RING_VS, fragmentShader: RING_FS, transparent: true, depthWrite: false}));
  rings.renderOrder = 2; g.add(rings);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.045, 96, 64), new THREE.ShaderMaterial({vertexShader: ATMO_VS, fragmentShader: ATMO_FS, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending}));
  g.add(atmo);
  const rim = new THREE.Mesh(new THREE.SphereGeometry(R * 1.008, 96, 64), new THREE.ShaderMaterial({vertexShader: ATMO_VS, fragmentShader: ATMO_FS.replace('2.6); gl_FragColor = vec4(0.45, 0.8, 1.0, f * 0.9)', '3.5); gl_FragColor = vec4(0.6, 0.88, 1.0, f * 0.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  g.add(rim);
  // stars, far away
  const sp: number[] = [], sc: number[] = [];
  for (let i = 0; i < 2600; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = 300, s = Math.sqrt(1 - u * u);
    sp.push(r * s * Math.cos(th), r * u, r * s * Math.sin(th));
    const b = 0.45 + 0.55 * Math.pow(Math.random(), 3); sc.push(b, b, b * (0.95 + 0.1 * Math.random()));
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  g.add(new THREE.Points(sg, new THREE.PointsMaterial({size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false})));
  // pins: a white stick, a red head with the Mizwala ink ring
  const headM = new THREE.MeshStandardMaterial({color: '#ff4d5e', emissive: '#5a0b14', roughness: 0.45});
  const stickM = new THREE.MeshStandardMaterial({color: '#f4f6f8', roughness: 0.6});
  const inkM = new THREE.MeshBasicMaterial({color: '#1c2a3a', side: THREE.BackSide});
  const headG = new THREE.SphereGeometry(0.085, 24, 16), stickG = new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8).translate(0, 0.11, 0);
  const pins = PINS.map((p) => {
    const o = new THREE.Group(), head = new THREE.Mesh(headG, headM), ink = new THREE.Mesh(headG, inkM);
    head.position.y = 0.24; ink.position.y = 0.24; ink.scale.setScalar(1.16);
    o.add(new THREE.Mesh(stickG, stickM), head, ink);
    o.position.copy(p.d).multiplyScalar(R); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.d);
    g.add(o); return {o, th: p.th};
  });
  // columns: height in proportion to dead + missing (Indonesia's ~168k = 0.34 R (clear of the caption))
  const colM = new THREE.MeshStandardMaterial({color: '#ff4d5e', emissive: '#8a1626', emissiveIntensity: 0.55, roughness: 0.4, transparent: true, opacity: 0.92});
  const vmax = Math.max(...PINS.map((p) => p.v));
  const order = [...PINS].sort((a, b) => b.v - a.v);
  const cols = PINS.map((p) => {
    const h = Math.max(0.05, 0.34 * R * (p.v / vmax));
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 24).translate(0, 0.5, 0), colM);
    m.position.copy(p.d).multiplyScalar(R); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.d);
    g.add(m); return {o: m, h, i: order.indexOf(p)};
  });
  // Tilly's beach: a yellow pin that stays
  const tilly = new THREE.Group();
  {
    const d = dirOf(PHUKET[0], PHUKET[1]);
    const hm = new THREE.MeshStandardMaterial({color: '#ffc43d', emissive: '#6a4a00', roughness: 0.4});
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), hm), ink = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), inkM);
    head.position.y = 0.17; ink.position.y = 0.17; ink.scale.setScalar(1.18);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 8).translate(0, 0.08, 0), stickM);
    tilly.add(st, head, ink);
    tilly.position.copy(d).multiplyScalar(R); tilly.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    g.add(tilly);
  }
  return {g, ringU, pins, cols, tilly};
}

export const Globe: React.FC<{t: number; cam: Cam}> = ({t, cam}) => {
  const P = useMemo(build, []);
  const light = useMemo(() => new THREE.DirectionalLight('#fff4e6', 2.6), []);
  useLayoutEffect(() => {
    P.ringU.uA.value = ringA(t);
    P.ringU.uPulse.value = sm(56.9, 57.8, t);
    P.ringU.uOn.value = 1 - 0.55 * sm(61.0, 62.0, t);
    for (const p of P.pins) { const u = (t - p.th) / 0.35; p.o.scale.setScalar(u <= 0 ? 0.0001 : backOut(u) * (1 - 0.75 * sm(61.0, 61.8, t))); p.o.visible = u > 0; }
    for (const c of P.cols) {
      const g = sm(COLS_T + 0.12 * c.i, COLS_T + 1.3 + 0.12 * c.i, t) * (1 - sm(64.6, 65.3, t));
      c.o.scale.set(1, Math.max(1e-4, c.h * g), 1); c.o.visible = g > 0.001;
    }
    const tp = sm(64.9, 65.5, t);
    P.tilly.scale.setScalar(Math.max(1e-4, backOut(tp)));
    // the light follows the camera, a little above and to the left, so the face we look at is always day
    const c = new THREE.Vector3(cam.x, cam.y, cam.z), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(c, up).normalize();
    light.position.copy(c).multiplyScalar(2).addScaledVector(up, c.length() * 0.9).addScaledVector(side, c.length() * 0.7);
  }, [t, cam, P, light]);
  return (
    <>
      <color attach="background" args={['#070d18']} />
      <ambientLight intensity={0.55} color="#cfe0ff" />
      <primitive object={light} />
      <primitive object={P.g} />
    </>
  );
};
