import React, {useEffect, useMemo, useState} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Html5Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CamRig, Cam, Post} from './three/common';
import {OfficeEnv, StreetEnv} from './scenes/crumple/envs';
import {Real} from './scenes/crumple/real';
import {Desk, Near, NearLayer} from './scenes/crumple/near';
import {Captions, CapLine} from './components/Captions';
import {clamp, lerp} from './lib/anim';
import {CamPos, Fig, handWorld} from './scenes/crumple/card';
import {Arm, Face, LOOKS, Look, Pose, REST, handAt} from './scenes/crumple/fig';
import {Car, CarPaint, PAINTS, carScans, greyMap} from './scenes/crumple/car';
import {Office, Shafts, canvasTex, tex, texReady} from './scenes/crumple/office';
import {Ink} from './scenes/crumple/ink';
import {OfficeDressing} from './scenes/crumple/props';
import {HdriSky, SkyBackground, Street} from './scenes/crumple/street';
import {CAGE, FRONT, LiveSheet, REAR, SHEET_N, SheetState, carPt, sheetWorld} from './scenes/crumple/sheet';
import {ModernCar} from './scenes/crumple/modern';
import {ChalkBoard, Dummy, Gauge, LANE, START_X, STAND_Z, TestGround, WALL, tier} from './scenes/crumple/testground';
import caps from './captions/ep33_crumple.words.json';
import VO_ENV from './captions/ep33_crumple.env.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/*
 * حلقة 33 — ليش مقدمة السيارات الحديثة بتنطعج بسهولة؟ (ستايل Rick's Clips)
 * شخصيات 2D مسطّحة بخط غامق، جوّا عوالم 3D مضوية. لقطات 2–5 ثواني مع dissolve قصير (6 فريمات)،
 * والكاميرا ما بتوقف أبداً. 30 فريم بالثانية.
 */
export const CR_FPS = 30;
export const CRUMPLE_FRAMES = Math.ceil(58.8 * CR_FPS);
const DISSOLVE = 6 / CR_FPS;

const ez = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

type Key = [number, Cam];
/**
 * Every shot: a smooth, steady move along a clean line (two keys = a straight line at constant speed, like
 * Rick's Clips' slow drifts). No hand-held wobble, no shakes. Shots marked with flow() ease in and out once.
 */
function camAt(keys: Key[], t: number): Cam {
  return camFlow(keys, t, 0, true, !!(keys as {flow?: boolean}).flow);
}
/**
 * One-shot camera: a single smooth move through every key. Position and target ride centripetal
 * Catmull-Rom splines; time maps onto them through a monotone cubic with zero slope at both ends,
 * so the move eases in once, flows through the middle keys without stopping, and eases out once.
 */
/** mark a key list as one continuous move (camAt then hands it to camFlow) */
const flow = (k: Key[]): Key[] => Object.assign(k, {flow: true});
type Path = {c: THREE.CatmullRomCurve3; s: number[]; len: number};
/** spline through points plus the arc-length fraction at which it passes each point (so speed stays even) */
function path(pts: THREE.Vector3[]): Path {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  const n = pts.length, div = 60 * (n - 1);
  const L = c.getLengths(div), len = L[div];
  return {c, len, s: pts.map((_, i) => (len > 1e-4 ? L[i * 60] / len : i / (n - 1)))};
}
const flowCache = new WeakMap<Key[], {p: Path; q: Path; f: THREE.CatmullRomCurve3; ease: boolean}>();
/** slopes for a monotone cubic through (xs, ys): zero at both ends (ease) or the end secants (steady drift) */
function monoSlopes(xs: number[], ys: number[], ease: boolean) {
  const n = xs.length, d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (xs[i + 1] - xs[i - 1])) / ((2 * xs[i + 1] - xs[i] - xs[i - 1]) / d[i - 1] + (xs[i + 1] + xs[i] - 2 * xs[i - 1]) / d[i]);
  if (!ease) { m[0] = d[0]; m[n - 1] = d[n - 2]; }
  return m;
}
function hermite(xs: number[], ys: number[], m: number[], t: number) {
  const n = xs.length;
  if (t <= xs[0]) return ys[0] + m[0] * (t - xs[0]) * 0; // hold before the first key
  if (t >= xs[n - 1]) return ys[n - 1];
  let i = 0; while (t > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i], u = (t - xs[i]) / h;
  return (2 * u ** 3 - 3 * u * u + 1) * ys[i] + (u ** 3 - 2 * u * u + u) * h * m[i] + (-2 * u ** 3 + 3 * u * u) * ys[i + 1] + (u ** 3 - u * u) * h * m[i + 1];
}
const along = (P: Path, xs: number[], ease: boolean, t: number) => {
  const m = monoSlopes(xs, P.s, ease);
  const u = clamp(hermite(xs, P.s, m, t));
  return P.len > 1e-4 ? P.c.getPointAt(u) : P.c.getPoint(0);
};
function camFlow(keys: Key[], t: number, _drift = 0, lens = true, ease = true): Cam {
  let c = flowCache.get(keys);
  if (!c) {
    const V = (f: (k: Cam) => [number, number, number]) => keys.map(([, k]) => new THREE.Vector3(...f(k)));
    c = {p: path(V((k) => [k.x, k.y, k.z])), q: path(V((k) => [k.tx, k.ty, k.tz])), f: new THREE.CatmullRomCurve3(V((k) => [k.fov, k.roll ?? 0, 0])), ease};
    flowCache.set(keys, c);
  }
  const xs = keys.map((k) => k[0]);
  const P = along(c.p, xs, ease, t), Q = along(c.q, xs, ease, t);
  const fi = keys.map((_, i) => i / (keys.length - 1));
  const F = c.f.getPoint(clamp(hermite(xs, fi, monoSlopes(xs, fi, ease), t)));
  const c2: Cam = {x: P.x, y: P.y, z: P.z, tx: Q.x, ty: Q.y, tz: Q.z, fov: F.x, roll: F.y};
  return lens ? wide(c2) : c2;
}
/**
 * Rick's lens is wide and close (strong perspective, sets converge, foreground grows fast).
 * Keep each key's framing of its target but trade focal length for distance; LIFT_Y follows the taller figures.
 */
const LIFT_Y = 0.27;
function wide(c: Cam): Cam {
  const nf = Math.min(62, c.fov * 1.55);
  const k = Math.tan((c.fov * Math.PI) / 360) / Math.tan((nf * Math.PI) / 360);
  const ty = c.ty + LIFT_Y;
  return {...c, fov: nf, ty, x: c.tx + (c.x - c.tx) * k, y: ty + (c.y + LIFT_Y - ty) * k, z: c.tz + (c.z - c.tz) * k};
}

/** lip sync for quoted character lines: the mouth follows the voice's loudness frame by frame (one frame ahead, as
 * mouths open just before the sound); closed in the gaps, small on soft sounds, wide on the loud vowels */
const talk = (t: number): Face['mouth'] => {
  const i = Math.round(t * CR_FPS) + 1;
  const d = Math.max(VO_ENV[i] ?? -90, 0.6 * (VO_ENV[i - 1] ?? -90) + 0.4 * (VO_ENV[i + 1] ?? -90));
  return d < -38 ? 'line' : d < -27 ? 'talkA' : d < -18.5 ? 'talkB' : 'teeth';
};

// ---------------- flat accents (camera-facing sprites) ----------------
const burstTex = () => canvasTex('burst', 256, 256, (c) => {
  c.translate(128, 128); c.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const r0 = 52 + (i % 2) * 10, r1 = 112 - (i % 2) * 18;
    c.strokeStyle = '#221a20'; c.lineWidth = 15;
    c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke();
    c.strokeStyle = '#fff8e6'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke();
  }
});
const starTex = () => canvasTex('star', 256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 60); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#ffffff';
  c.beginPath(); c.moveTo(128, 6); c.quadraticCurveTo(136, 120, 250, 128); c.quadraticCurveTo(136, 136, 128, 250); c.quadraticCurveTo(120, 136, 6, 128); c.quadraticCurveTo(120, 120, 128, 6); c.fill();
});
const Burst: React.FC<{t: number; t0: number; pos: THREE.Vector3; size?: number}> = ({t, t0, pos, size = 0.35}) => {
  const k = seg(t, t0, t0 + 0.4);
  if (t < t0 || k >= 1) return null;
  const s = size * lerp(0.6, 1.2, eOut(k * 1.5));
  return <sprite position={pos} scale={[s, s, 1]} renderOrder={5}><spriteMaterial map={burstTex()} transparent opacity={1 - k * k} depthTest={false} toneMapped={false} /></sprite>;
};
const Glint: React.FC<{t: number; t0: number; pos: THREE.Vector3; size?: number; dur?: number}> = ({t, t0, pos, size = 0.25, dur = 0.8}) => {
  const k = seg(t, t0, t0 + dur);
  if (t < t0 || k >= 1) return null;
  const s = size * Math.sin(Math.PI * k) * (0.85 + 0.15 * Math.sin(t * 40));
  return <sprite position={pos} scale={[s, s, 1]} renderOrder={6}><spriteMaterial map={starTex()} transparent depthTest={false} toneMapped={false} blending={THREE.AdditiveBlending} /></sprite>;
};

/** metal sparks: hot streaks thrown out from a point, falling under gravity (the reference saw scene) */
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sparkGeo = new THREE.BoxGeometry(1, 1, 1);
const sparkMat = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 2.6, 1.1), toneMapped: false, transparent: true});
const Sparks: React.FC<{t: number; t0: number; pos: THREE.Vector3; n?: number; speed?: number; dur?: number; seed?: number; scale?: number; up?: number}> = ({t, t0, pos, n = 22, speed = 2.6, dur = 0.6, seed = 1, scale = 1, up = 0.6}) => {
  if (t < t0 || t > t0 + dur * 1.2) return null;
  const dt = t - t0;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const r1 = hsh(seed * 31 + i), r2 = hsh(seed * 17 + i * 3.1), r3 = hsh(seed * 7 + i * 5.3);
    const life = dur * (0.45 + 0.55 * r3);
    if (dt > life) continue;
    const th = r1 * Math.PI * 2, el = (r2 - 0.25) * up * 2;
    const v = new THREE.Vector3(Math.cos(th) * Math.cos(el), Math.sin(el) + 0.35, Math.sin(th) * Math.cos(el)).multiplyScalar(speed * (0.5 + r3) * scale);
    const vy = v.y - 7 * scale * dt;
    const p = pos.clone().add(new THREE.Vector3(v.x * dt, v.y * dt - 3.5 * scale * dt * dt, v.z * dt));
    const vel = new THREE.Vector3(v.x, vy, v.z);
    const len = Math.max(0.01, vel.length() * 0.028) * (1 - dt / life);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), vel.clone().normalize());
    const w = 0.012 * scale;
    out.push(<mesh key={i} geometry={sparkGeo} material={sparkMat} position={p} quaternion={q} scale={[w, w, len]} renderOrder={7} />);
  }
  return <>{out}</>;
};
/** press-camera flash: a quick soft local glow (never a full-screen flash) */
let flashT: THREE.Texture | null = null;
const flashTex = () => {
  if (flashT) return flashT;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,252,235,0.95)'); r.addColorStop(0.4, 'rgba(255,240,200,0.35)'); r.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 20, 128 + Math.sin(a) * 20); g.lineTo(128 + Math.cos(a) * (i % 2 ? 70 : 120), 128 + Math.sin(a) * (i % 2 ? 70 : 120)); g.stroke(); }
  flashT = new THREE.CanvasTexture(c); flashT.colorSpace = THREE.SRGBColorSpace; return flashT;
};
const Flash: React.FC<{t: number; t0: number; pos: THREE.Vector3; size?: number}> = ({t, t0, pos, size = 1.2}) => {
  const k = t - t0;
  if (k < 0 || k > 0.4) return null;
  const a = k < 0.04 ? k / 0.04 : Math.exp(-(k - 0.04) * 11);
  const s = size * (0.7 + 0.5 * Math.min(1, k / 0.06));
  return <sprite position={pos} scale={[s, s, 1]} renderOrder={8}><spriteMaterial map={flashTex()} transparent opacity={a} depthTest={false} toneMapped={false} blending={THREE.AdditiveBlending} color={new THREE.Color(2.2, 2.1, 1.9)} /></sprite>;
};
/** a car whooshing past: the real car plus see-through copies along its path (motion blur) */
const WhooshCar: React.FC<{t: number; t0: number; t1: number; from: [number, number, number]; to: [number, number, number]; paint: CarPaint}> = ({t, t0, t1, from, to, paint}) => {
  if (t < t0 - 0.05 || t > t1 + 0.05) return null;
  const at = (tt: number) => { const k = (tt - t0) / (t1 - t0); return new THREE.Vector3(lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k)); };
  const dir = at(t1).sub(at(t0));
  const rot = Math.atan2(-dir.z, dir.x);
  const p = at(t);
  return (
    <>
      <Car position={[p.x, p.y, p.z]} rotY={rot} paint={paint} />
    </>
  );
};

// ---------------- acting helpers ----------------
/** blinks: 2-frame closures every few seconds, only over open-type eyes (P080) */
const blinkAt = (t: number, seed: number) => { const per = 2.3 + ((seed * 0.618) % 1) * 1.9; return (t + seed * 1.37) % per < 0.07; };
const B = (f: Face, t: number, seed: number): Face => (blinkAt(t, seed) && ['open', 'lid', 'smug', 'down', 'angry'].includes(f.eyes) ? {...f, eyes: 'blink'} : f);
type Walk = {x: number; z: number; ph: number; st: number};
/** walk a→b between t0 and t1: scissor gait, stride fades in and out over 0.15 s (P083) */
function walkAt(t: number, t0: number, t1: number, a: [number, number], b: [number, number], period = 0.5): Walk {
  const k = clamp((t - t0) / (t1 - t0));
  const st = t <= t0 || t >= t1 ? 0 : clamp(Math.min((t - t0) / 0.15, (t1 - t) / 0.15));
  return {x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), ph: ((clamp(t, t0, t1) - t0) / period) * Math.PI * 2, st};
}
const walkPose = (w: Walk, base: Pose, swingArms = true): Pose => ({
  ...base, walk: w.ph, stride: w.st,
  bob: (base.bob ?? 0) + 0.022 * Math.abs(Math.sin(w.ph)) * w.st,
  tilt: base.tilt + 0.035 * Math.sin(w.ph) * w.st,
  ...(swingArms ? {L: {a1: base.L.a1 + 0.22 * Math.sin(w.ph) * w.st, a2: base.L.a2}, R: {a1: base.R.a1 - 0.22 * Math.sin(w.ph) * w.st, a2: base.R.a2}} : {}),
});
/** idle: slight sway and breathing between actions (P081) */
const idle = (t: number, ph: number): Partial<Pose> => ({bob: 0.006 * Math.sin(t * 2.1 + ph), tilt: 0.025 * Math.sin(t * 0.9 + ph)});
/** whole-figure tremble for shock or strain (P093) */
const jit = (t: number, on: boolean, amp = 0.012) => (on ? amp * Math.sin(t * 61) : 0);

// ---------------- focus pulls ----------------
/**
 * Every shot opens soft and pulls into focus on its subject, and racks between subjects inside the shot
 * (like a camera operator pulling focus). [time, point, sharp range in metres]; eased between keys.
 */
type V3 = [number, number, number];
type FKey = [number, V3, number];
type Focus = {keys: FKey[]; bokeh: number};
const focusAt = (f: Focus | undefined, t: number): {p: V3; r: number} | null => {
  if (!f) return null;
  const k = f.keys;
  if (t <= k[0][0]) return {p: k[0][1], r: k[0][2]};
  for (let i = 0; i < k.length - 1; i++) {
    const [t0, p0, r0] = k[i], [t1, p1, r1] = k[i + 1];
    if (t < t1) {
      const u = (t - t0) / (t1 - t0), e = u * u * (3 - 2 * u);
      return {p: [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e, p0[2] + (p1[2] - p0[2]) * e], r: r0 + (r1 - r0) * e};
    }
  }
  const l = k[k.length - 1];
  return {p: l[1], r: l[2]};
};
const PostFocus: React.FC<{t: number; focus?: Focus; ao: number; aoRadius: number; bloom: number; bloomThreshold: number; vignette: number; sat: number}> = ({t, focus, ...rest}) => {
  const f = focusAt(focus, t);
  // light depth of field only: every object keeps its detail near or far (user, ep33); the focus range is
  // doubled and the blur cut to a fifth of what it was, enough to separate planes without smearing props
  return f ? <Post {...rest} dof focus={f.p} focusRange={f.r * 2} bokeh={focus!.bokeh * 0.5} /> : <Post {...rest} dof={false} />;
};

// ---------------- shot 1: the engineer walks in and squeezes his model car ----------------
const ENG: [number, number, number] = [1.95, 0, 0.8];
const ENG_FROM: [number, number] = [1.0, -0.75]; // the back of the office, so he walks straight toward the lens
const DRF1: [number, number, number] = [0.05, 0, -2.15];
const S1_KEYS: Key[] = [
  [0.0, {x: 4.9, y: 2.4, z: 8.0, tx: 1.0, ty: 1.15, tz: 0.0, fov: 38}],
  [1.7, {x: 4.1, y: 1.95, z: 6.6, tx: 1.4, ty: 1.05, tz: 0.4, fov: 37}],
  [3.0, {x: 3.5, y: 1.65, z: 5.6, tx: 1.75, ty: 1.0, tz: 0.6, fov: 36}],
  [4.3, {x: 3.1, y: 1.5, z: 5.0, tx: 1.9, ty: 0.98, tz: 0.7, fov: 35}],
];
const HIT1 = 2.9;
/**
 * Rick's interiors: one warm key (the window sun) + warm lamp pools on a low, cool ambient,
 * so walls fall off from bright pools into darker corners and shadows lean blue (P073, P074, P122).
 */
const LampPool: React.FC<{p: [number, number, number]; to: [number, number, number]; i?: number; a?: number; col?: string}> = ({p, to, i = 14, a = 0.75, col = '#ffc982'}) => {
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(...to); return o; }, [to[0], to[1], to[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <><primitive object={target} /><spotLight position={p} target={target} intensity={i} angle={a} penumbra={1} decay={1.4} distance={12} color={col} /></>;
};
const OfficeLights: React.FC = () => (
  <>
    <OfficeEnv />
    <hemisphereLight args={['#fff0dc', '#7f94c0', 0.85]} />
    <ambientLight intensity={0.22} color="#a9bce0" />
    <directionalLight position={[-9, 6.5, 2.5]} intensity={4.2} color="#ffcf98" castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0002} shadow-normalBias={0.025}
      shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={6} shadow-camera-bottom={-6} />
    <directionalLight position={[5, 3, 7]} intensity={0.3} color="#a9c2ee" />
    <LampPool p={[-1.5, 3.3, -1.2]} to={[-1.5, 0, -1.4]} />
    <LampPool p={[1.8, 3.3, -1.5]} to={[1.8, 0, -1.8]} />
    <LampPool p={[0.2, 3.3, 1.2]} to={[0.6, 0, 1.0]} i={12} />
    <LampPool p={[0.6, 3.6, -1.6]} to={[0.6, 2.3, -4]} i={16} a={0.6} col="#ffd9a0" />
  </>
);
const CLERK: Look = {...LOOKS.drafter, marks: ['nose', 'blush'], pattern: 'denim', shirt: '#6f9ccf', shirtDk: '#4a74a6', hair: 'side', hairCol: '#2a1f1c', tie: '#8a2a2a', glasses: false};

const Shot1: React.FC<{t: number; keys?: Key[]; focus?: Focus; near?: Near[]}> = ({t, focus, near, keys = S1_KEYS}) => {
  const cam = camAt(keys, t);
  const cp: [number, number, number] = [cam.x, cam.y, cam.z];
  // walks in carrying the car, stops, lifts it to look at it, squeezes, then shows it off
  const w = walkAt(t, 0, 1.3, ENG_FROM, [ENG[0], ENG[2]], 0.44);
  const pos: [number, number, number] = [w.x, 0, w.z];
  const stop = t > 1.3 && t < 1.55 ? Math.sin(((t - 1.3) / 0.25) * Math.PI) : 0;
  const raise = ez(seg(t, 1.45, 1.9));
  const hit = eOut(seg(t, HIT1 - 0.03, HIT1 + 0.07));
  const strain = t > HIT1 - 0.4 && t < HIT1;
  const show = ez(seg(t, 3.2, 3.55));
  const base: Arm = {a1: lerp(0.9, 1.15, raise) + 0.3 * show, a2: lerp(-1.0, -2.5, raise) + 0.25 * show};
  const L: Arm = base;
  const R: Arm = {a1: base.a1 - 0.12 * hit, a2: base.a2 - 0.45 * hit};
  const pose: Pose = walkPose(w, {
    ...REST, L, R, stance: 0.3,
    bob: 0.006 * Math.sin(t * 2.2) - 0.015 * stop + 0.01 * show,
    tilt: lerp(0, -0.08, raise) * (1 - show) + hit * 0.05 * (1 - show) + jit(t, strain, 0.01),
    lean: -0.02 * hit, squash: 1 - 0.04 * (t > HIT1 && t < HIT1 + 0.1 ? 1 : 0) + 0.02 * show,
  }, false);
  const face: Face = t < 1.3 ? {eyes: 'lid', mouth: 'smile', brow: 0.2, look: 0.6}
    : t < 2.2 ? {eyes: 'down', mouth: 'smirk', brow: 0.3, look: 0.3}
      : t < 2.55 ? {eyes: 'smug', mouth: 'smirk', brow: 0.7, look: -0.4}
        : t < HIT1 ? {eyes: 'down', mouth: 'line', brow: -0.3, look: 0.4}
          : t < 3.55 ? {eyes: 'smug', mouth: 'grin', brow: 0.6, look: 0.3} : {eyes: 'lid', mouth: 'grin', brow: 0.7, look: -0.3};
  const hl = handWorld(cp, pos, -1, L, pose), hr = handWorld(cp, pos, 1, R, pose);
  const mid = hl.clone().lerp(hr, 0.5);
  const toCam = new THREE.Vector3(cp[0] - mid.x, 0, cp[2] - mid.z).normalize();
  const carPos = mid.clone().addScaledVector(toCam, 0.12 + 0.08 * raise + 0.15 * show).add(new THREE.Vector3(0, -0.07 + 0.04 * Math.sin(w.ph * 2) * w.st, 0));
  const yaw = Math.atan2(cp[0] - pos[0], cp[2] - pos[2]);
  const sc = 0.135;
  const carYaw = yaw - 0.5 + 0.25 * show;
  const noseLocal = new THREE.Vector3(2.4 * (1 - 0.45 * hit) * sc, 0.7 * sc, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), carYaw);
  const nose = carPos.clone().add(noseLocal);
  // the drafter in the back: sketches, then jumps at the crunch (startle bundle P090)
  const startle = t > HIT1 + 0.03 && t < HIT1 + 0.45;
  const after = t >= HIT1 + 0.45;
  const drfPose: Pose = {
    ...REST, ...idle(t, 1), stance: 0.2,
    R: startle ? {a1: 1.3, a2: 0.6} : after ? {a1: 0.6, a2: -0.9} : {a1: 0.6, a2: -0.9 + 0.18 * Math.sin(t * 6)},
    L: startle ? {a1: 1.1, a2: 0.5} : {a1: 0.3, a2: -0.4},
    tilt: (startle ? 0.06 : after ? 0.1 : -0.1) + jit(t, startle), bob: startle ? 0.03 : 0,
    propR: 'pencil',
  };
  const drfFace: Face = startle ? {eyes: 'ring', mouth: 'o', brow: 1, sweat: 1, look: 1} : after ? {eyes: 'lid', mouth: 'frown', brow: -0.2, look: 1, sweat: 0.6} : {eyes: 'down', mouth: 'line', look: -0.5};
  // a colleague with his coffee crosses the back of the room; stops dead at the crunch
  const cw = walkAt(t, 0.0, 2.2, [-2.0, -3.22], [-0.7, -3.22], 0.55);
  const clerkStartle = t > HIT1 + 0.05 && t < HIT1 + 0.5;
  const clerkPose: Pose = walkPose(cw, {...REST, ...idle(t, 2), L: {a1: 0.2, a2: 0.1}, R: {a1: 0.55, a2: -1.6}, propR: 'mug', stance: 0.2, bob: clerkStartle ? 0.025 : 0}, false);
  clerkPose.L = {a1: 0.2 + 0.22 * Math.sin(cw.ph) * cw.st + (clerkStartle ? 0.9 : 0), a2: 0.1};
  clerkPose.tilt += jit(t, clerkStartle);
  const clerkFace: Face = t < HIT1 ? {eyes: 'lid', mouth: 'line', look: 0.8, brow: 0.1} : clerkStartle ? {eyes: 'ring', mouth: 'o', look: 1, brow: 1} : {eyes: 'lid', mouth: 'smirk', look: 1, brow: 0.5};
  return (
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false}} dpr={1}>
      <CamRig cam={cam} offsetY={170} />
      <CamPos.Provider value={cp}>
        <color attach="background" args={['#d9e4e0']} />
        <OfficeLights />
        <Real><Office t={t} /><Ink width={0.012}><OfficeDressing /></Ink></Real>
        <Shafts t={t} />
        <Fig look={LOOKS.engineer} pose={pose} face={B(face, t, 1)} position={pos} />
        <Car position={[carPos.x, carPos.y, carPos.z]} rotY={carYaw} scale={sc} crush={hit} paint={PAINTS.mint} />
        <Burst t={t} t0={HIT1} pos={nose} size={0.3} />
        <Sparks t={t} t0={HIT1} pos={nose} n={18} speed={1.4} scale={0.5} seed={3} />
        <Glint t={t} t0={0.5} pos={carPos.clone().add(new THREE.Vector3(0, 0.12, 0.05))} size={0.18} dur={0.7} />
        <Glint t={t} t0={3.5} pos={carPos.clone().add(new THREE.Vector3(-0.05, 0.1, 0.05))} size={0.22} dur={0.6} />
        <Fig look={LOOKS.drafter} pose={drfPose} face={B(drfFace, t, 2)} position={DRF1} />
        <Fig look={CLERK} pose={clerkPose} face={B(clerkFace, t, 3)} position={[cw.x, 0, cw.z]} />
      </CamPos.Provider>
      <NearLayer cam0={camAt(keys, keys[0][0])} items={near} />
      <PostFocus t={t} focus={focus} ao={1.6} aoRadius={0.7} bloom={0.45} bloomThreshold={1.0} vignette={0.12} sat={-0.12} />
    </ThreeCanvas>
  );
};

// ---------------- shot 2: the coworkers laugh — "a car made of cardboard?" ----------------
const COW: [number, number, number] = [-1.25, 0, -0.55];
const DRF: [number, number, number] = [-2.35, 0, -2.0];
const S2_KEYS: Key[] = [
  [3.9, {x: 1.1, y: 1.7, z: 4.2, tx: -1.3, ty: 1.15, tz: -1.0, fov: 36}],
  [5.0, {x: 0.4, y: 1.6, z: 3.9, tx: -1.5, ty: 1.12, tz: -1.0, fov: 35}],
  [6.6, {x: -0.4, y: 1.5, z: 3.6, tx: -1.6, ty: 1.08, tz: -0.9, fov: 33}],
];
const LINE2: [number, number] = [5.08, 6.4];
const KARTON = 5.88; // «كرتون» (narrator's mocking re-take, Dec 10)
const Shot2: React.FC<{t: number; keys?: Key[]; focus?: Focus; near?: Near[]}> = ({t, focus, near, keys = S2_KEYS}) => {
  const cam = camAt(keys, t);
  const cp: [number, number, number] = [cam.x, cam.y, cam.z];
  const laughing = t < LINE2[0] - 0.05;
  const speaking = t >= LINE2[0] && t < LINE2[1];
  // belly laugh: bouncing body, head thrown back, one hand slapping the thigh, the other pointing at the engineer
  const b = Math.abs(Math.sin(t * 16));
  const point = eOut(seg(t, 4.0, 4.15));
  const shrug = speaking ? eOut(seg(t, KARTON - 0.12, KARTON)) * (1 - seg(t, 6.15, 6.3)) : 0;
  const gest = speaking ? 0.18 * Math.sin(t * 9) : 0;
  const cowPose: Pose = laughing ? {
    ...REST, stance: 0.4,
    L: {a1: lerp(0.6, 0.2, b), a2: lerp(-1.4, 0.0, b)},
    R: {a1: lerp(0.2, 1.5, point), a2: 0.05 + 0.12 * Math.sin(t * 16)},
    bob: 0.03 * b, squash: 1 - 0.035 * b, tilt: -0.2 + 0.05 * Math.sin(t * 16), lean: -0.11,
    // Rick's belly laugh stomps: one knee kicks up and slams down (V01 36.6 s)
    stepR: 0.17 * Math.max(0, Math.sin(t * 7.5 - 0.6)) ** 2,
  } : {
    ...REST, stance: 0.4,
    L: {a1: lerp(0.3, 0.85, shrug), a2: lerp(-0.2, 1.05, shrug)},
    R: {a1: lerp(1.35 + gest, 0.85, shrug), a2: lerp(-0.4 + gest, 1.05, shrug)},
    bob: 0.008 * Math.sin(t * 9) + 0.02 * shrug, tilt: -0.05 + 0.05 * Math.sin(t * 7) + 0.08 * shrug, lean: -0.02,
  };
  const cowFace: Face = laughing ? {eyes: 'closed', mouth: 'laugh', brow: 0.6, tears: t}
    : speaking ? {eyes: shrug > 0.5 ? 'ring' : 'smug', mouth: talk(t), brow: 0.6 + 0.4 * shrug, look: 0.6} : {eyes: 'smug', mouth: 'smirk', brow: 0.6, look: 0.6};
  // the drafter rocks with laughter, then wipes a tear
  const d = Math.abs(Math.sin(t * 14 + 1));
  const wipe = ez(seg(t, 5.25, 5.5)) * (1 - ez(seg(t, 6.0, 6.25)));
  const drfPose: Pose = {
    ...REST, stance: 0.25,
    L: {a1: 0.35, a2: -1.75},
    R: {a1: lerp(0.4, 1.6, wipe), a2: lerp(-1.6, -3.35, wipe)},
    bob: 0.022 * d * (1 - wipe * 0.6), squash: 1 - 0.025 * d, tilt: 0.14 + 0.04 * Math.sin(t * 14), lean: 0.05,
  };
  return (
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false}} dpr={1}>
      <CamRig cam={cam} offsetY={170} />
      <CamPos.Provider value={cp}>
        <color attach="background" args={['#d9e4e0']} />
        <OfficeLights />
        <Real><Office t={t} /><Ink width={0.012}><OfficeDressing /></Ink></Real>
        <Shafts t={t} />
        <Fig look={LOOKS.coworker} pose={cowPose} face={B(cowFace, t, 4)} position={COW} />
        <Fig look={LOOKS.drafter} pose={drfPose} face={{eyes: 'closed', mouth: wipe > 0.5 ? 'grin' : 'laugh', brow: 0.4, tears: wipe > 0.5 ? undefined : t + 0.3}} position={DRF} />
      </CamPos.Provider>
      <NearLayer cam0={camAt(keys, keys[0][0])} items={near} />
      <PostFocus t={t} focus={focus} ao={1.6} aoRadius={0.7} bloom={0.45} bloomThreshold={1.0} vignette={0.12} sat={-0.12} />
    </ThreeCanvas>
  );
};

// ---------------- shot 3: everyone is sure — "the harder the car, the safer" ----------------
const CAR3: [number, number, number] = [0, 0.12, -2.0];
const CAR3_ROT = -1.12;
const SAL: [number, number, number] = [-0.05, 0.12, 1.3];
const SAL_FROM: [number, number] = [-1.9, 1.45];
const SAL_START: [number, number] = [-1.96, -2.61]; // carW(-1.4, 0, 1.5): beside the rear of the car's near flank
/** a point in the street car's own frame (x to the nose, z out of the camera-side flank) in world space */
const carW = (lx: number, ly: number, lz: number): [number, number, number] => {
  const c = Math.cos(CAR3_ROT), sn = Math.sin(CAR3_ROT);
  return [CAR3[0] + lx * c + lz * sn, CAR3[1] + ly, CAR3[2] - lx * sn + lz * c];
};
/** where the salesman half-kneels: right in front of the front wheel, out from the flank (Rick's crouch by a wheel) */
const KN3 = carW(1.5, 0, 1.45);
/** sets the sky reflection strength after HdriSky (a later sibling, so its value wins) */
const EnvLevel: React.FC<{value: number}> = ({value}) => {
  const {scene} = useThree();
  React.useLayoutEffect(() => { scene.environmentIntensity = value; });
  return null;
};
const low3 = (t: number) => ez(seg(t, 8.3, 8.7)) * (1 - 0.5 * ez(seg(t, 9.8, 10.6)));
const camK = (p: [number, number, number], q: [number, number, number], fov: number): Cam => ({x: p[0], y: p[1], z: p[2], tx: q[0], ty: q[1], tz: q[2], fov});
/** the street as one shot (user, Dec 10): wide on the crowd, then down to the ground with him as he kneels by the wheel
 *  and knocks the fender, a slow push-in while he gloats, then up and back to the cheering crowd as he stands */
const S3_ONE: Key[] = flow([
  // right in front of him as he walks along the flank toward the front wheel; the camera backs away ahead of him
  [6.3, {x: -0.8, y: 1.5, z: 0.0, tx: -1.95, ty: 1.08, tz: -2.6, fov: 42}],
  [7.6, {x: -1.25, y: 1.15, z: 1.75, tx: -1.25, ty: 0.95, tz: -1.25, fov: 43}],
  // front-left three-quarters, low and close (user's police-by-the-wheel reference): the wheel face at an angle
  // behind him, the flank running away into the background
  // (Rick's "Spike Effect" taxi shot: the lens almost on the ground, a slow push-in until he and the wheel fill the frame)
  [8.75, camK(carW(4.3, 0.36, 3.75), carW(1.66, 0.36, 1.3), 44)],
  [9.62, camK(carW(3.6, 0.28, 3.12), carW(1.7, 0.36, 1.3), 44)],
  // he stays down on one knee; the lens rises a little so the cheering crowd shows behind him
  [10.85, camK(carW(4.7, 0.95, 4.1), carW(1.2, 0.85, 1.0), 43)],
]);
const CROWD: [number, number, number][] = [[-0.6, 0.12, -5.6], [0.35, 0.12, -6.0], [1.3, 0.12, -5.5]];
const SUN: [number, number, number] = [-8, 7.5, 9];
/** turns the sky photo so its bright sun side sits where our sun is (photo sun at u 0.574, 37 deg up) */
const skyRot = (s: [number, number, number]) => 2 * Math.PI * 0.074 - Math.atan2(s[2], s[0]);
const SKY_ROT = skyRot(SUN);
const S3_KEYS: Key[] = [
  [6.3, {x: -0.9, y: 2.3, z: 8.6, tx: 0.2, ty: 1.45, tz: -1.6, fov: 40}],
  [8.3, {x: 0.3, y: 1.8, z: 7.0, tx: 0.35, ty: 1.15, tz: -0.6, fov: 37}],
  [11.2, {x: 0.0, y: 1.5, z: 6.5, tx: -0.05, ty: 1.0, tz: 0.3, fov: 34}],
];
const KNOCK = 9.3, SAFE = 10.46, NOD = 7.26;
// [start sec, file, volume]
const SFX: [number, string, number][] = [
  [0, 'office_room', 0.06],
  [HIT1 - 0.04, 'can_crunch', 0.22],
  [6.3, 'street_amb', 0.05],
  [6.3, 'car_passby', 0.12],
  [KNOCK - 0.02, 'knock', 0.3],
  [SAFE + 0.06, 'flashbulb', 0.12],
  [SAFE + 0.51, 'flashbulb', 0.1],
  // shot 4 (the boss): office room tone back, his footsteps, the iron model hitting the desk (SLAM 12.56; the thud peaks 0.15 s in)
  [10.8, 'office_room', 0.06],
  [10.85, 'boss_steps', 0.25],
  [12.41, 'iron_thud', 0.35],
  // scene 6: he taps the drawing twice
  [21.86, 'pencil_tap', 0.35],
  // test day (HIT_A 26.46, HIT_B 30.02, CLAP 27.95, DOORS 34.04, REPLAY 35.84): outdoor air, the hard car's bang,
  // (no applause or rewind sounds: the user, Dec 10) the long metal crunch of his car folding, two doors, the replay rewind and the dummy's knock on the wheel
  // (no street ambience on test day: its recording has a car horn; user, Dec 10)
  [26.39, 'crash_hard', 0.3],
  [30.0, 'metal_fold', 0.2], // pure metal crunch (the old car-crash recording had engine and horn tones: user, Dec 10)
  [33.74, 'door_open', 0.3],
  [33.86, 'door_open', 0.22],
  [35.69, 'iron_thud', 0.2],
  // scene 10: the replays and the board
  [38.3, 'boss_steps', 0.1],
  [43.7, 'iron_thud', 0.22],
  [46.5, 'iron_thud', 0.26], // the dummy meets the wheel (the thud peaks 0.15 s in)
  [47.24, 'rewind', 0.09],
  [47.75, 'metal_fold', 0.13],
  [51.84, 'chalk', 0.22],
  // scene 11: old car vs new car
  [55.3, 'car_passby', 0.08],
  [56.7, 'crash_hard', 0.34],
  [56.78, 'can_crunch', 0.18],
];
const Shot3: React.FC<{t: number; keys?: Key[]; focus?: Focus; near?: Near[]}> = ({t, focus, near, keys = S3_ONE}) => {
  const cam = camAt(keys, t);
  const cp: [number, number, number] = [cam.x, cam.y, cam.z];
  // the salesman struts in, then walks to the front wheel, half-kneels side-on, raises his fist and knocks the fender
  // (his hat hops), gloats with the hand still on the metal, stands up proud and presents the car
  const w = walkAt(t, 6.36, 8.55, SAL_START, [KN3[0], KN3[2]], 0.48);
  const salPos: [number, number, number] = [w.x, 0.12, w.z];
  // a touch smaller while the low lens is close (so all of him fits, user Dec 10); eased while the camera moves
  const salScale = 1 - 0.16 * ez(seg(t, 8.0, 8.6));
  const kneel = ez(seg(t, 8.5, 8.85)); // stays down to the end of the scene (user, Dec 10)
  const turn = 0.35 * ez(seg(t, 8.3, 8.6));
  const raise = eOut(seg(t, 8.9, 9.15));
  const hit = seg(t, KNOCK - 0.06, KNOCK + 0.02);
  const up = raise * (1 - hit);
  const proud = eOut(seg(t, SAFE - 0.1, SAFE + 0.15));
  const off = ez(seg(t, 9.62, 9.85)); // hand leaves the fender as he gets up
  const knockArm: Arm = {a1: lerp(lerp(lerp(0.25, 2.5, up), 1.62, hit), 0.3, off), a2: lerp(lerp(0.1, 0.3, hit), 0.1, off)};
  const hk = seg(t, KNOCK, KNOCK + 0.5);
  const pat = t > KNOCK + 0.25 && t < 9.62 ? 0.04 * Math.sin((t - KNOCK) * 18) * Math.exp(-(t - KNOCK - 0.25) * 4) : 0;
  const hip = Math.max(ez(seg(t, KNOCK + 0.1, KNOCK + 0.4)), proud);
  const salPose: Pose = walkPose(w, {
    ...REST, ...idle(t, 0.5), stance: 0.35, side: turn, kneel,
    R: proud > 0 ? {a1: lerp(knockArm.a1, 1.45, proud), a2: lerp(knockArm.a2, 0.15, proud)} : {a1: knockArm.a1 + pat, a2: knockArm.a2},
    L: {a1: lerp(0.25, 0.6, hip), a2: lerp(0.1, -2.2, hip)},
    lean: 0.05 * up * kneel + 0.06 * hit * (1 - proud), tilt: 0.13 * kneel - 0.08 * hip * (1 - kneel) + 0.04 * hit * (1 - proud) + 0.02 * Math.sin(t * 2.4),
    squash: 1 + 0.03 * proud, bob: 0.01 * proud * Math.abs(Math.sin(t * 6)),
    hatLift: t > KNOCK && t < KNOCK + 0.5 ? 0.22 * Math.sin(Math.PI * hk) : 0, hatRot: t > KNOCK && t < KNOCK + 0.5 ? 0.5 * Math.sin(Math.PI * hk) : 0,
  }, t < 8.55);
  const salFace: Face = t < 7.9 ? {eyes: 'lid', mouth: 'smile', brow: 0.3, look: 0.8}
    : t < 8.55 ? {eyes: 'lid', mouth: 'smirk', brow: 0.4, look: 0.9}
      : t < KNOCK ? {eyes: 'smug', mouth: 'smirk', brow: 0.6, look: 1, down: 0.85 * kneel}
        : t < 9.55 ? {eyes: 'closed', mouth: 'grin', brow: 0.7, look: 0.8, down: 0.6 * kneel}
          : t < SAFE ? {eyes: 'smug', mouth: 'grin', brow: 0.8, look: 0.1} : {eyes: 'closed', mouth: 'grin', brow: 0.5};
  // onlookers: nod along, flinch at the knock, cheer at "safer"
  const nod = (t0: number, ph = 0) => (t > t0 && t < t0 + 0.9 ? 0.09 * Math.sin((t - t0) * 14 + ph) * (1 - seg(t, t0, t0 + 0.9)) : 0);
  const flinch = t > KNOCK + 0.02 && t < KNOCK + 0.35;
  const cheer = eOut(seg(t, SAFE + 0.05 * 1, SAFE + 0.25));
  const shoot = eOut(seg(t, SAFE - 0.55, SAFE - 0.3));
  const byPose = (i: number): Pose => {
    if (i === 2 && shoot > 0) {
      // the capped man raises a press camera to his face and snaps the car
      const kick = (t > SAFE + 0.1 && t < SAFE + 0.25) || (t > SAFE + 0.55 && t < SAFE + 0.7) ? 1 : 0;
      return {...REST, ...idle(t, 2.6), stance: 0.25, propR: 'camera',
        L: {a1: lerp(0.2, 0.75, shoot), a2: lerp(0.1, -2.1, shoot)}, R: {a1: lerp(0.2, 0.65, shoot), a2: lerp(0.1, -2.35, shoot)},
        tilt: 0.03 + 0.03 * kick, bob: -0.01 * kick, lean: 0.03};
    }
    const c = cheer * (i === 1 ? 1 : seg(t, SAFE + 0.08 * i, SAFE + 0.25 + 0.08 * i));
    const bb = c * Math.abs(Math.sin(t * 9 + i));
    return {
      ...REST, ...idle(t, i * 1.3), stance: 0.25,
      tilt: nod(NOD, i * 1.3) + 0.02 * Math.sin(t * 0.9 + i) + jit(t, flinch, 0.015),
      bob: 0.03 * bb + (flinch ? 0.02 : 0),
      L: {a1: lerp(0.2, 2.75, c), a2: lerp(0.1, 0.25, c)}, R: {a1: lerp(0.2, 2.75, c), a2: lerp(0.1, 0.25, c)},
      hatLift: flinch && i === 2 ? 0.06 : 0,
    };
  };
  const byFace = (i: number): Face => (flinch ? {eyes: 'ring', mouth: 'o', brow: 1} : i === 2 && shoot > 0.5 ? {eyes: 'lid', mouth: 'smirk', brow: 0.4, look: 0.5} : t > SAFE ? {eyes: 'closed', mouth: 'laugh', brow: 0.5, tears: i === 1 ? t : undefined} : {eyes: 'lid', mouth: t > NOD ? 'smile' : 'line', brow: 0.2, look: 0.7 - i * 0.3});
  // a passer-by with a briefcase crosses behind the car
  const pw = walkAt(t, 6.36, 11.3, [3.4, -3.7], [-2.8, -3.7], 0.56);
  const passer: Look = {...LOOKS.boss, jacket: '#6a5a48', jacketDk: '#4a3e32', hair: 'none', hat: 'fedora', hatCol: '#3a3a44', mustache: '#8a8580', stache: 'walrus', marks: ['bags', 'mole'], tie: '#2f6fb0'};
  const passPose = walkPose(pw, {...REST, L: {a1: 0.25, a2: 0.1}, R: {a1: 0.15, a2: 0.05}, propR: 'case', stance: 0.2});
  passPose.R = {a1: 0.15 + 0.08 * Math.sin(pw.ph) * pw.st, a2: 0.05};
  const bounce = t > KNOCK ? -0.035 * Math.exp(-(t - KNOCK) * 9) * Math.cos((t - KNOCK) * 40) : 0;
  const sunYaw = (p: [number, number, number]) => Math.atan2(SUN[0] - p[0], SUN[2] - p[2]);
  const hand = handWorld(cp, salPos, 1, knockArm, salPose, salScale);
  const local = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), CAR3_ROT).add(new THREE.Vector3(...CAR3));
  const look1: Look = {...LOOKS.drafter, shirt: '#7fb0e0', shirtDk: '#5a88b8', hair: 'none', hat: 'fedora', hatCol: '#6a5a48', tie: '#a3242e', marks: ['freckles', 'blush']};
  const look2: Look = {...LOOKS.coworker, shirt: '#e98a7a', shirtDk: '#c46858', suspenders: undefined, tie: '#2f4a7a', hairCol: '#c98a3a', stache: 'toothbrush', mustache: '#6a4a2a', marks: ['bigbrows', 'stubble', 'mole']};
  const look3: Look = {...look1, marks: ['scar', 'bigbrows'], mustache: '#3a2a22', stache: 'handlebar', pattern: 'denim', shirt: '#5f86b8', shirtDk: '#3f6290', hat: 'cap', hatCol: '#3a4a6a'};
  return (
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false}} dpr={1}>
      <CamRig cam={cam} offsetY={170} />
      <CamPos.Provider value={cp}>
        {/* real daylight: the sky photo is the fill and the reflections, one hard sun makes crisp shadows under everything */}
        <HdriSky env={0.55} envRot={SKY_ROT} />
        <hemisphereLight args={['#d6e8ff', '#8a8070', 0.3]} />
        <directionalLight position={SUN} intensity={5.2} color="#fff0da" castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0002} shadow-normalBias={0.025}
          shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-far={60} />
        <Real><Street t={t} /></Real>
        <Car position={[CAR3[0], CAR3[1] + bounce, CAR3[2]]} rotY={CAR3_ROT} paint={PAINTS.turquoise} />
        {/* while the lens is down by the wheel: a soft fill from the lens side so the chrome and whitewall read as
            crisply as the wheel's own preview (user, Dec 10) */}
        <pointLight position={carW(3.3, 0.6, 2.9)} intensity={7 * low3(t)} distance={5} decay={2} color="#fff3e2" />
        {/* and the wheel preview's richer sky reflections (env 0.9 there, 0.55 in the street) */}
        <EnvLevel value={0.55 + 0.35 * low3(t)} />
        <Car position={[-6.2, 0.12, -3.6]} rotY={0.35} paint={PAINTS.sky} />
        <Fig look={LOOKS.salesman} pose={salPose} face={B(salFace, t, 5)} position={salPos} scale={salScale} castShadow sunYaw={sunYaw(salPos)} pool={0.2} />
        <Fig look={passer} pose={passPose} face={B({eyes: 'lid', mouth: 'line', look: -0.8, brow: 0.1}, t, 6)} position={[pw.x, 0.12, pw.z]} castShadow sunYaw={sunYaw([pw.x, 0.12, pw.z])} pool={0.15} />
        {CROWD.map((p, i) => <Fig key={i} look={[look1, look2, look3][i]} pose={byPose(i)} face={B(byFace(i), t, 7 + i)} position={p} castShadow sunYaw={sunYaw(p)} pool={0.15} />)}
        <Burst t={t} t0={KNOCK} pos={hand.clone().add(new THREE.Vector3(0, 0.02, 0.05))} size={0.32} />
        <Sparks t={t} t0={KNOCK} pos={hand.clone().add(new THREE.Vector3(0, -0.05, 0.05))} n={16} speed={2.2} seed={7} />
        {(() => { const cam2 = handWorld(cp, CROWD[2], 1, byPose(2).R, byPose(2)).add(new THREE.Vector3(0.02, 0.2, 0.08)); return <><Flash t={t} t0={SAFE + 0.1} pos={cam2} /><Flash t={t} t0={SAFE + 0.55} pos={cam2} size={1.0} /></>; })()}
        <WhooshCar t={t} t0={6.42} t1={7.12} from={[9, 0, 3.05]} to={[-9, 0, 3.05]} paint={PAINTS.butter} />
        <Glint t={t} t0={KNOCK + 0.03} pos={local(2.72, 0.45, 0.6)} size={0.4} />
        <Glint t={t} t0={KNOCK + 0.1} pos={local(2.1, 1.08, 0)} size={0.3} />
        <Glint t={t} t0={SAFE} pos={local(2.55, 0.8, 0.66)} size={0.45} dur={0.9} />
        <Glint t={t} t0={6.9} pos={local(-0.3, 0.72, 0.96)} size={0.3} />
      </CamPos.Provider>
      <NearLayer cam0={camAt(keys, keys[0][0])} items={near} ground={0.12} />
      <PostFocus t={t} focus={focus} ao={0.8} aoRadius={0.8} bloom={0.35} bloomThreshold={1.05} vignette={0.06} sat={-0.02} />
    </ThreeCanvas>
  );
};

// ---------------- shot 4: the boss — «الناس تحب الحديد!» ----------------
// the engineer stands behind his drafting board; the boss walks in, lifts his heavy iron model car and slams it on the desk
const ENG4: [number, number, number] = [0.5, 0, -0.5];
const BOSS4: [number, number, number] = [1.8, 0, -0.15];
const BOSS_FROM: [number, number] = [3.7, 0.6];
const DESK4: [number, number, number] = [1.95, 0.78, 0.42];
const LINE4: [number, number] = [11.8, 13.06];
const SLAM = 12.56; // «الحديد!»
const S4_KEYS: Key[] = [
  [10.8, {x: -0.55, y: 1.35, z: 5.9, tx: 1.15, ty: 1.2, tz: -0.3, fov: 41}],
  [12.0, {x: -0.3, y: 1.32, z: 5.4, tx: 1.18, ty: 1.2, tz: -0.3, fov: 40}],
];
const Shot4: React.FC<{t: number; keys?: Key[]; focus?: Focus; near?: Near[]}> = ({t, focus, near, keys = S4_KEYS}) => {
  const cam = camAt(keys, t);
  const cp: [number, number, number] = [cam.x, cam.y, cam.z];
  // boss: strides in carrying the model low, stops, hoists it up while he talks, slams it down on «الحديد»
  const w = walkAt(t, 10.75, 11.55, BOSS_FROM, [BOSS4[0], BOSS4[2]], 0.48);
  const bossPos: [number, number, number] = [w.x, 0, w.z];
  const hoist = ez(seg(t, 11.8, 12.3));
  const slam = ez(seg(t, SLAM - 0.13, SLAM));
  const speaking = t >= LINE4[0] && t < LINE4[1];
  const gest = speaking ? 0.15 * Math.sin(t * 9) : 0;
  const R: Arm = {a1: lerp(lerp(0.35, 1.95, hoist), 0.95, slam), a2: lerp(lerp(-0.6, -0.05, hoist), -0.35, slam)};
  const L: Arm = speaking ? {a1: 0.9 + gest, a2: -1.2 + gest} : {a1: 0.22, a2: 0.1};
  const bossPose: Pose = walkPose(w, {
    ...REST, ...idle(t, 0.7), R, L, stance: 0.4,
    lean: 0.08 * slam * (1 - seg(t, SLAM + 0.2, SLAM + 0.6)), tilt: -0.06 * hoist * (1 - slam) + 0.05 * slam + jit(t, t > SLAM - 0.4 && t < SLAM - 0.13, 0.01),
    squash: 1 - 0.04 * (t > SLAM && t < SLAM + 0.1 ? 1 : 0), bob: speaking ? 0.008 * Math.sin(t * 9) : 0,
  }, false);
  bossPose.L = t < 11.55 ? {a1: 0.22 + 0.2 * Math.sin(w.ph) * w.st, a2: 0.1} : L;
  // he goes violet from the chin up as he talks, steam bursts from his head at «الحديد» (Rick's railroad boss)
  const rage = ez(seg(t, 11.9, 12.5)), steamT = t > 12.3 ? t - 12.3 : undefined;
  const mad = (m: Face['mouth']): Face['mouth'] => (m === 'line' ? 'teeth' : m);
  const bossFace: Face = t < 11.6 ? {eyes: 'lid', mouth: 'frown', brow: -0.4, look: -0.8}
    : speaking ? {eyes: t > SLAM - 0.2 ? 'angry' : 'lid', mouth: rage > 0.3 ? mad(talk(t)) : talk(t), brow: -0.8, look: -0.6, rage, steam: steamT} : {eyes: 'angry', mouth: 'teeth', brow: -0.9, look: -0.6, rage, steam: steamT};
  // the iron model rides in his right hand, then lands on the desk and stays (it does not dent)
  const hand = handWorld(cp, bossPos, 1, R, bossPose);
  const held = hand.clone().add(new THREE.Vector3(0, -0.04, 0.06));
  const land = new THREE.Vector3(DESK4[0] + 0.05, DESK4[1] + 0.005, DESK4[2] + 0.05);
  const ironPos = t >= SLAM ? land.clone().add(new THREE.Vector3(0, 0.03 * Math.max(0, Math.sin((t - SLAM) * 30)) * Math.exp(-(t - SLAM) * 12), 0)) : held.lerp(land, Math.pow(slam, 3));
  const ironYaw = lerp(0.6, 0.35, hoist) + lerp(0, -0.25, slam);
  // the engineer's crumpled model on the same desk hops off the wood at the slam
  const hop = t > SLAM ? Math.max(0, Math.sin(Math.min(1, (t - SLAM) / 0.32) * Math.PI)) * 0.12 : 0;
  const tip = t > SLAM ? 0.35 * Math.sin(Math.min(1, (t - SLAM) / 0.32) * Math.PI) : 0;
  // engineer: sketching, looks up at «ومديره», flinches at the slam
  const flinch = t > SLAM + 0.02 && t < SLAM + 0.5;
  const looked = t > 11.0;
  const engPose: Pose = {
    ...REST, ...idle(t, 1.7), stance: 0.25, propR: 'pencil',
    R: flinch ? {a1: 1.4, a2: 0.7} : looked ? {a1: 0.65, a2: -1.1} : {a1: 0.65, a2: -1.0 + 0.2 * Math.sin(t * 7)},
    L: flinch ? {a1: 1.2, a2: 0.6} : {a1: 0.35, a2: -0.5},
    tilt: (flinch ? -0.08 : looked ? -0.04 : 0.1) + jit(t, flinch), bob: flinch ? 0.035 : 0, lean: flinch ? -0.05 : 0,
  };
  const engFace: Face = flinch ? {eyes: 'ring', mouth: 'o', brow: 1, sweat: 1, look: 0.8}
    : t > SLAM ? {eyes: 'lid', mouth: 'frown', brow: -0.1, sweat: 0.6, look: 0.8}
      : looked ? {eyes: 'open', mouth: 'line', brow: 0.4, look: 0.9} : {eyes: 'down', mouth: 'smirk', brow: 0.2, look: -0.3};
  return (
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false}} dpr={1}>
      <CamRig cam={cam} offsetY={170} />
      <CamPos.Provider value={cp}>
        <color attach="background" args={['#d9e4e0']} />
        <OfficeLights />
        <LampPool p={[1.9, 3.2, 1.0]} to={[1.9, 0.78, 0.45]} i={10} a={0.55} />
        <Real><Office t={t} /><Ink width={0.012}><OfficeDressing /></Ink></Real>
        <Shafts t={t} />
        <group position={[DESK4[0], DESK4[1], DESK4[2]]}><Desk top={DESK4[1]} ground={0} /></group>
        <Fig look={LOOKS.engineer} pose={engPose} face={B(engFace, t, 11)} position={ENG4} />
        <Fig look={LOOKS.chief} pose={bossPose} face={B(bossFace, t, 12)} position={bossPos} />
        <Car position={[ironPos.x, ironPos.y, ironPos.z]} rotY={ironYaw} scale={0.15} paint={PAINTS.sky} />
        <group position={[DESK4[0] - 0.42, DESK4[1] + hop, DESK4[2] + 0.16]} rotation={[0, 0, tip]}>
          <Car position={[0, 0, 0]} rotY={-0.4} scale={0.13} crush={1} paint={PAINTS.mint} />
        </group>
        <Burst t={t} t0={SLAM} pos={land.clone().add(new THREE.Vector3(0.1, 0.12, 0.1))} size={0.5} />
        <Glint t={t} t0={12.05} pos={held.clone().add(new THREE.Vector3(0.05, 0.1, 0.06))} size={0.3} dur={0.5} />
        <Glint t={t} t0={SLAM + 0.08} pos={land.clone().add(new THREE.Vector3(0.0, 0.16, 0.1))} size={0.35} dur={0.6} />
      </CamPos.Provider>
      <NearLayer cam0={camAt(keys, keys[0][0])} items={near} />
      <PostFocus t={t} focus={focus} ao={1.6} aoRadius={0.7} bloom={0.45} bloomThreshold={1.0} vignette={0.12} sat={-0.12} />
    </ThreeCanvas>
  );
};

// ---------------- shot 5: he keeps drawing — crumple zones front and back, a cage in the middle ----------------
/** a camera key that frames world point p from direction dir at distance d (y and ty pre-compensated for wide()'s lift) */
const aim = (p: THREE.Vector3, dir: THREE.Vector3, d: number, fov: number, roll = 0): Cam => {
  const c = p.clone().addScaledVector(dir.clone().normalize(), d);
  return {x: c.x, y: c.y - LIFT_Y, z: c.z, tx: p.x, ty: p.y - LIFT_Y, tz: p.z, fov, roll};
};
const sheetAt = (f: number, h: number, up = 0) => { const [x, y] = carPt(f, h); return sheetWorld(x, y, up); };
// sideways along the paper (toward the car's front) and up the paper, in world space
const SHEET_R = sheetAt(1, 0).sub(sheetAt(0, 0)).normalize();
const SHEET_U = SHEET_N.clone().cross(SHEET_R).normalize(); // toward the top edge of the paper
const S5_KEYS: Key[] = [
  [13.0, {x: -0.25, y: 1.0, z: 2.9, tx: 0.45, ty: 1.28, tz: -0.5, fov: 30}],
  [14.4, {x: 0.1, y: 1.02, z: 2.5, tx: 0.48, ty: 1.3, tz: -0.5, fov: 29}],
];
const sheetState = (t: number): SheetState => {
  const fold = t < 16.9 ? ez(seg(t, 15.62, 16.35)) : t < 19.0 ? 1 - ez(seg(t, 16.9, 17.35)) : ez(seg(t, 19.02, 19.45));
  return {front: seg(t, 14.4, 15.0), rear: seg(t, 15.28, 15.62), fold, cage: seg(t, 16.88, 17.42), heads: seg(t, 18.15, 18.5)};
};
/** where the pencil tip is: on the hatch being drawn, on the cage edge, else hovering */
const pencilAt = (t: number, st: SheetState) => {
  const hov = (f: number, h: number, lift: number) => { const [x, y] = carPt(f, h); return {x, y, lift}; };
  if (t > 14.35 && t < 15.02) { const k = st.front; const f = FRONT[1] - (FRONT[1] - FRONT[0]) * k; return hov(f + 0.01, 0.06 + 0.05 * Math.abs(Math.sin(k * 9 * Math.PI)), 0); }
  if (t > 15.2 && t < 15.65) { const k = st.rear; const f = REAR[0] + (REAR[1] - REAR[0]) * k; return hov(f + 0.01, 0.06 + 0.05 * Math.abs(Math.sin(k * 9 * Math.PI)), 0); }
  if (t > 16.85 && t < 17.45) {
    const p = st.cage * 4, i = Math.min(3, Math.floor(p)), k = p - i;
    const pts: [number, number][] = [[CAGE[0], 0.03], [CAGE[0], 0.29], [CAGE[1], 0.29], [CAGE[1], 0.03], [CAGE[0], 0.03]];
    return hov(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, 0);
  }
  if (t > 18.1 && t < 18.55) return hov(0.48, 0.2, 0.004 * (1 - st.heads));
  // between strokes: lifted a little, drifting to the next spot
  const f = t < 15.1 ? 0.9 : t < 16.9 ? lerp(0.15, 0.32, seg(t, 15.7, 16.8)) : 0.75;
  return hov(f, 0.1, 0.03 + 0.01 * Math.sin(t * 3));
};
const Shot5: React.FC<{t: number; keys?: Key[]; focus?: Focus; near?: Near[]}> = ({t, focus, near, keys = S5_KEYS}) => {
  const cam = camAt(keys, t);
  const cp: [number, number, number] = [cam.x, cam.y, cam.z];
  const st = sheetState(t);
  const rise = ez(seg(t, 17.48, 17.95));
  const glow = t > 17.9 ? Math.exp(-(t - 17.94) * 4) * (t > 17.94 ? 1 : 0) : 0;
  // engineer at the board: determined, drawing fast
  const draw = 0.22 * Math.sin(t * 11);
  const engPose: Pose = {...REST, ...idle(t, 1.7), stance: 0.25, propR: 'pencil', R: {a1: 0.7 + 0.08 * Math.sin(t * 7), a2: -1.05 + draw}, L: {a1: 0.45, a2: -0.7}, tilt: 0.12, lean: 0.03};
  const up6 = eOut(seg(t, 21.5, 21.8)); // «تنطعج بسهولة؟»: he looks up from the board, taps it twice with the pencil
  const tap = t > 21.9 && t < 22.5 ? Math.max(0, Math.sin((t - 21.9) * 21)) : 0;
  if (up6 > 0) Object.assign(engPose, {R: {a1: lerp(engPose.R.a1, 0.85, up6), a2: lerp(engPose.R.a2, -0.75, up6) - 0.25 * tap}, tilt: lerp(0.12, -0.04, up6), lean: lerp(0.03, -0.02, up6)});
  const engFace: Face = up6 > 0.5 ? {eyes: 'smug', mouth: 'smirk', brow: 0.6, look: 0.1} : t < 13.6 ? {eyes: 'down', mouth: 'line', brow: -0.3, look: -0.3} : {eyes: 'down', mouth: 'smirk', brow: 0.4, look: -0.2};
  // two colleagues wander up behind him to stare at the drawing: one scratches his head, one cranes in
  const cw = walkAt(t, 19.9, 21.3, [-1.9, -2.3], [0.0, -1.45], 0.48);
  const dw = walkAt(t, 20.1, 21.5, [2.9, -2.6], [1.02, -1.5], 0.52);
  const stare = seg(t, 21.3, 21.6);
  const cowPose = walkPose(cw, {...REST, ...idle(t, 0.4), stance: 0.25, lean: 0.05 * stare, tilt: 0.12 * stare,
    R: {a1: lerp(0.2, 2.5, stare), a2: lerp(0.1, 2.2 + 0.25 * Math.sin(t * 18) * stare, stare)}, L: {a1: 0.25, a2: 0.1}}, stare === 0);
  const drfPose = walkPose(dw, {...REST, ...idle(t, 2.1), stance: 0.2, lean: 0.08 * stare, tilt: -0.1 * stare,
    L: {a1: lerp(0.2, 0.5, stare), a2: lerp(0.1, -2.0, stare)}, R: {a1: lerp(0.2, 0.55, stare), a2: lerp(0.1, -2.15, stare)}}, stare === 0);
  const puzzled = (sd: number): Face => B(stare > 0.5 ? {eyes: 'ring', mouth: t > 22.1 ? 'o' : 'line', brow: 0.9, look: 0.4} : {eyes: 'lid', mouth: 'line', brow: 0.2, look: 0.6}, t, sd);
  // the boss walks off to the back of the room, shaking his head
  const bw = walkAt(t, 13.0, 14.5, [1.8, -0.15], [-1.0, -3.0], 0.5);
  const bossPose = walkPose(bw, {...REST, tilt: 0.05 * Math.sin(t * 6), L: {a1: 0.2, a2: 0.1}, R: {a1: 0.2, a2: 0.1}});
  const pc = pencilAt(t, st);
  return (
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false}} dpr={1}>
      <CamRig cam={cam} offsetY={170} />
      <CamPos.Provider value={cp}>
        <color attach="background" args={['#d9e4e0']} />
        <OfficeLights />
        <LampPool p={[0.2, 2.6, -0.6]} to={[0.55, 1.05, 0.35]} i={9} a={0.5} col="#ffd9a8" />
        <Real><Office t={t} /><Ink width={0.012}><OfficeDressing /></Ink></Real>
        <Shafts t={t} />
        <LiveSheet st={st} pencil={pc} rise={rise} cageGlow={glow} />
        <group position={[DESK4[0], DESK4[1], DESK4[2]]}><Desk top={DESK4[1]} ground={0} /></group>
        <Car position={[DESK4[0] + 0.05, DESK4[1] + 0.005, DESK4[2] + 0.05]} rotY={0.1} scale={0.15} paint={PAINTS.sky} />
        <Car position={[DESK4[0] - 0.42, DESK4[1], DESK4[2] + 0.16]} rotY={-0.4} scale={0.13} crush={1} paint={PAINTS.mint} />
        {(t < 14.6 || t > 19.7) && <Fig look={LOOKS.engineer} pose={engPose} face={B(engFace, t, 11)} position={ENG4} />}
        {t > 19.7 && <Fig look={LOOKS.coworker} pose={cowPose} face={puzzled(12)} position={[cw.x, 0, cw.z]} />}
        {t > 19.7 && <Fig look={CLERK} pose={drfPose} face={puzzled(13)} position={[dw.x, 0, dw.z]} />}
        {t < 14.6 && <Fig look={LOOKS.chief} pose={bossPose} face={{eyes: 'lid', mouth: 'frown', brow: -0.5, rage: 1 - ez(seg(t, 13.4, 14.2)), steam: t < 13.8 ? t - 12.3 : undefined}} position={[bw.x, 0, bw.z]} />}
      </CamPos.Provider>
      <NearLayer cam0={camAt(keys, keys[0][0])} items={near} />
      <PostFocus t={t} focus={focus} ao={1.6} aoRadius={0.7} bloom={0.45} bloomThreshold={1.0} vignette={0.12} sat={-0.12} />
    </ThreeCanvas>
  );
};
const C5 = sheetAt(0.5, 0.12);

// ---------------- shots 7-8: test day — two cars towed into a concrete barrier ----------------
const TG_SUN: V3 = [-7, 10, 9];
const SKY_ROT_TG = skyRot(TG_SUN as [number, number, number]);
const PULL_A = 25.02, HIT_A = 26.46; // «القاسية تضرب»
const PULL_B = 29.04, HIT_B = 30.02, FOLD_B = 30.5; // «قدّامها ينطوي كله»
const CLAP = 27.95, LAUGH = 31.5;
const DOORS = 34.04, REPLAY = 35.84; // «يفتحون الأبواب» / «ضربت بالدركسون»
const doorAng = (t: number, d = 0) => 1.15 * eOut(seg(t, DOORS - 0.2 + d, DOORS + 0.35 + d)) + 0.06 * Math.exp(-Math.max(0, t - DOORS - 0.35 - d) * 6) * Math.sin(Math.max(0, t - DOORS - 0.35 - d) * 20);
/** inside the hard car: the slumped dummy rewinds upright, then slams into the wheel again at «ضربت» */
const replayLean = (t: number, base: number) => {
  if (t < 35.35 || t > 37) return base;
  if (t < 35.7) return lerp(base, 0, ez(seg(t, 35.35, 35.7)));
  if (t < REPLAY) return 0.04 * Math.sin((t - 35.7) * 30);
  const d = t - REPLAY;
  return d < 0.07 ? 0.68 * eOut(d / 0.07) : 0.62 + 0.06 * Math.exp(-(d - 0.07) * 7) * Math.cos((d - 0.07) * 25);
};
const X0C = 1.05, NOSE0 = 2.82;
/** how far the bumper reaches ahead of the car centre for a given crush */
const ext = (c: number) => X0C + (NOSE0 - X0C) * (1 - 0.6 * c);
type CarSt = {x: number; crush: number; pitch: number; lean: number; v: number};
const carA = (t: number): CarSt => {
  const x1 = WALL - ext(0);
  if (t < HIT_A) {
    const s = clamp((t - PULL_A) / (HIT_A - PULL_A));
    return {x: START_X + (x1 - START_X) * s * s, crush: 0, pitch: 0, lean: -0.08 * s, v: s};
  }
  const d = t - HIT_A, crush = 0.07 * eOut(d / 0.05);
  return {x: WALL - ext(crush) - 0.9 * (1 - Math.exp(-d * 4.5)) + 0.04 * Math.exp(-d * 6) * Math.sin(d * 30), crush,
    pitch: -0.09 * Math.exp(-d * 5) * Math.cos(d * 22), lean: d < 0.09 ? 0.75 * eOut(d / 0.09) : 0.62 + 0.13 * Math.exp(-(d - 0.09) * 6), v: 0};
};
const carB = (t: number): CarSt => {
  const x1 = WALL - ext(0);
  if (t < HIT_B) {
    const s = clamp((t - PULL_B) / (HIT_B - PULL_B));
    return {x: START_X + (x1 - START_X) * s * s, crush: 0, pitch: 0, lean: -0.08 * s, v: s};
  }
  const k = ez(seg(t, HIT_B, FOLD_B)), d = t - HIT_B;
  return {x: WALL - ext(k) + 0.02 * Math.exp(-Math.max(0, t - FOLD_B) * 5) * Math.sin(Math.max(0, t - FOLD_B) * 18), crush: k,
    pitch: -0.03 * Math.sin(Math.PI * k), lean: 0.3 * Math.sin(Math.PI * Math.min(1, d / 0.7)), v: 0};
};
// ---- scene 10: the physics, replayed slowly in the same place ----
type PhysMode = 'walk' | 'gauge' | 'replayA' | 'replayB' | 'board' | 'final' | 'door';
/** after the crash the two wrecks stand further apart (the user, Dec 10): each moves SPREAD out of its lane */
const SPREAD = 0.55;
const IMP = WALL - ext(0);
const STOP_A = 43.7, WHEEL_A = 46.65; // «توقف بلحظة» / «لين يوقفك الدركسون»
const FOLD0 = 47.75, FOLD1 = 50.93; // «ينطوي… توقف على مهلها»
const replayA = (t: number): CarSt & {vc: number; vd: number} => {
  if (t < STOP_A) return {x: IMP - (STOP_A - t), crush: 0, pitch: 0, lean: 0, v: 1, vc: 1, vd: 1};
  const c = 0.07 * eOut((t - STOP_A) / 0.05);
  const lean = t < WHEEL_A ? 0.62 * seg(t, STOP_A + 0.05, WHEEL_A) : 0.62 + 0.05 * Math.exp(-(t - WHEEL_A) * 6) * Math.cos((t - WHEEL_A) * 22);
  return {x: WALL - ext(c), crush: c, pitch: -0.02 * Math.exp(-(t - STOP_A) * 5), lean, v: 0, vc: 0, vd: t < WHEEL_A ? 1 : 0};
};
const replayB = (t: number): CarSt & {vc: number; vd: number} => {
  if (t < FOLD0) return {x: IMP - (FOLD0 - t), crush: 0, pitch: 0, lean: 0, v: 1, vc: 1, vd: 1};
  const u = seg(t, FOLD0, FOLD1), k = 1 - Math.pow(1 - u, 3), v = Math.pow(1 - u, 2);
  return {x: WALL - ext(k), crush: k, pitch: -0.02 * Math.sin(Math.PI * u), lean: 0.12 * Math.sin(Math.PI * u), v, vc: v, vd: v};
};
const gaugeA = (t: number) => (t < WHEEL_A ? 0.04 : 0.92 * eOut((t - WHEEL_A) / 0.07) + 0.08 * Math.exp(-(t - WHEEL_A) * 5) * Math.sin((t - WHEEL_A) * 30));
const gaugeB = (t: number) => 0.04 + 0.28 * Math.pow(Math.sin(Math.PI * seg(t, FOLD0, FOLD1)), 0.8);
const arrowMats = new Map<string, THREE.Material>();
/** a glowing speed arrow along +x; length follows speed and it fades out as speed reaches zero */
const Arrow3: React.FC<{p: V3; len: number; col: string}> = ({p, len, col}) => {
  if (len < 0.02) return null;
  let m = arrowMats.get(col);
  if (!m) { m = new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: 0.9, roughness: 0.4}); arrowMats.set(col, m); }
  return (
    <group position={p}>
      <mesh material={m} position={[len * 0.42, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[0.028, 0.028, len * 0.84, 14]} /></mesh>
      <mesh material={m} position={[len * 0.84 + 0.07, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.07, 0.15, 18]} /></mesh>
    </group>
  );
};
// ---- scene 11: today, an old car meets a new one head on (offset), in slow motion after the hit ----
const X_C = -3.0, GO_C = 55.3, HIT_C = 56.72, SLOW = 2.4;
const OLD_Z = -0.35, NEW_Z = 0.35;
const finalSt = (t: number) => {
  const go = Math.pow(seg(t, GO_C, HIT_C), 1.6);
  const p = Math.max(0, t - HIT_C) / SLOW; // physical seconds after the hit
  const hit = t >= HIT_C;
  const oldX = hit ? X_C - NOSE0 + 0.25 * eOut(p / 0.12) - 0.3 * eOut((p - 0.12) / 0.5) : X_C - NOSE0 - 3.78 * (1 - go);
  const newX = hit ? X_C + 2.32 - 0.62 * eOut(p / 0.12) + 0.3 * eOut((p - 0.12) / 0.5) : X_C + 2.32 + 3.75 * (1 - go);
  return {
    oldX, newX,
    oldCrush: hit ? 0.4 * eOut(p / 0.12) : 0,
    cabin: hit ? eOut((p - 0.02) / 0.22) : 0,
    oldLean: hit ? 0.62 * eOut(p / 0.14) + 0.04 * Math.exp(-p * 8) * Math.sin(p * 40) : 0,
    oldPitch: hit ? -0.035 * Math.sin(Math.PI * Math.min(1, p / 0.35)) : 0,
    newCrush: hit ? eOut(p / 0.12) : 0,
    airbag: hit ? eOut((p - 0.008) / 0.035) * (1 - 0.25 * seg(p, 0.5, 0.9)) : 0,
    newLean: hit ? 0.3 * eOut(p / 0.09) - 0.2 * ez(seg(p, 0.09, 0.4)) : 0,
    newPitch: hit ? 0.025 * Math.sin(Math.PI * Math.min(1, p / 0.3)) : 0,
    door: 0.95 * eOut(seg(t, 58.06, 58.42)) + 0.06 * Math.sin(Math.max(0, t - 58.42) * 9) * Math.exp(-Math.max(0, t - 58.42) * 4) * (t > 58.42 ? 1 : 0),
  };
};
const WALK0 = 39.0;
const physEngX = (t: number) => walkAt(t, WALK0, 40.55, [3.55, 0], [0.4, 0], 0.46).x;
/** scene 9b: he steps out of his car straight through the closed door, then turns and heads up the gap */
const DOOR0 = 37.95, OUT1 = 38.62;
// he steps out through his car's open door (the doorway, not the closed side: user, Dec 10)
const doorEng = (t: number, lz: number, bx: number): {x: number; z: number; pose: Pose; face: Face} => {
  const dx = bx - 0.04; // the middle of the door opening
  const out = walkAt(t, DOOR0, OUT1, [dx, lz - 0.62], [dx - 0.1, 0.05], 0.46);
  const go = walkAt(t, OUT1 + 0.08, WALK0 + 0.1, [dx - 0.1, 0.05], [3.55, 0.05], 0.46);
  const side = t < OUT1 ? 0 : eOut(seg(t, OUT1, OUT1 + 0.15));
  const w = t < OUT1 + 0.08 ? out : go;
  const pose = walkPose(w, {...REST, ...idle(t, 0.9), stance: 0.3, side, L: {a1: 0.2, a2: 0.1}, R: {a1: 0.25, a2: 0.1}});
  return {x: w.x, z: w.z, pose, face: {eyes: 'lid', mouth: 'smirk', brow: 0.3, look: side * 0.9}};
};
const physEngPose = (t: number): Pose => {
  const w = walkAt(t, WALK0, 40.55, [3.55, 0], [0.4, 0], 0.46);
  const wag = seg(t, 40.5, 40.7);
  return walkPose(w, {...REST, ...idle(t, 0.9), stance: 0.3, L: {a1: lerp(0.2, 0.55, wag), a2: lerp(0.1, 2.5 + 0.3 * Math.sin(t * 16) * wag, wag)}, R: {a1: 0.25, a2: 0.1}, tilt: -0.05 * wag}, wag === 0);
};
const GAUGE_A: V3 = [3.75, 0, -0.45], GAUGE_B: V3 = [4.72, 0, 2.45];
const BOARD: V3 = [-1.3, 0, 0];

/** a towed test car with its dummy at the wheel; pitch dips the nose (rear lifts) at impact */
const doorMats = new Map<string, {out: THREE.Material; inn: THREE.Material; chrome: THREE.Material}>();
const getDoorMats = (p: CarPaint) => {
  let m = doorMats.get(p.lower);
  if (!m) {
    const S = carScans();
    m = {out: new THREE.MeshPhysicalMaterial({color: p.lower, roughness: 0.34, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.3, clearcoatNormalMap: S.peel, clearcoatNormalScale: new THREE.Vector2(0.12, 0.12), clearcoatRoughnessMap: S.smudge, envMapIntensity: 1.35}),
      // the door card inside: the same jacquard cloth as the cabin
      inn: new THREE.MeshStandardMaterial({map: greyMap('quatrefoil_jacquard_fabric_diff.jpg', [2, 1], 0.8, 0.13), color: new THREE.Color(p.lower).lerp(new THREE.Color('#ffffff'), 0.35), roughness: 1, roughnessMap: tex('quatrefoil_jacquard_fabric_rough.jpg', [2, 1], false), normalMap: tex('quatrefoil_jacquard_fabric_nor_gl.jpg', [2, 1], false)}),
      chrome: new THREE.MeshStandardMaterial({color: '#dfe4e8', metalness: 1, roughness: 1, roughnessMap: S.chromeRough, normalMap: S.pits, normalScale: new THREE.Vector2(0.05, 0.05)})};
    doorMats.set(p.lower, m);
  }
  return m;
};
/** a front door hinged at its front edge; side = +1 (driver, +z) or -1; ang opens it outward */
const Door: React.FC<{paint: CarPaint; side: number; ang: number}> = ({paint, side, ang}) => {
  const m = getDoorMats(paint);
  if (ang <= 0.001) return null;
  return (
    // hinged on the front door seam (x 0.64) and as long as the panel the body cuts out (to the seam at x -0.42)
    <group position={[0.64, 0.66, side * 0.935]} rotation={[0, side * ang, 0]}>
      <group position={[-0.53, 0, side * 0.03]}>
        <mesh material={m.out} castShadow><boxGeometry args={[1.06, 0.6, 0.05]} /></mesh>
        <mesh material={m.inn} position={[0, 0, -side * 0.03]}><boxGeometry args={[1.0, 0.54, 0.02]} /></mesh>
        <mesh material={m.chrome} position={[-0.33, 0.12, side * 0.03]}><boxGeometry args={[0.12, 0.025, 0.02]} /></mesh>
        {/* window frame */}
        <mesh material={m.chrome} position={[0, 0.66, 0]}><boxGeometry args={[1.0, 0.02, 0.02]} /></mesh>
        <mesh material={m.chrome} position={[-0.5, 0.48, 0]}><boxGeometry args={[0.02, 0.38, 0.02]} /></mesh>
        <mesh material={m.chrome} position={[0.45, 0.48, 0]} rotation={[0, 0, 0.6]}><boxGeometry args={[0.02, 0.44, 0.02]} /></mesh>
      </group>
    </group>
  );
};
const TestCar: React.FC<{st: CarSt; z: number; paint: CarPaint; door?: [number, number]}> = ({st, z, paint, door}) => (
  <group position={[st.x, 0, z]}>
    <group position={[-1.4, 0, 0]} rotation={[0, 0, st.pitch]}>
      <group position={[1.4, 0, 0]}>
        <Car position={[0, 0, 0]} crush={st.crush} paint={paint} doorCut={door && door[1] > 0.005 ? door[0] : 0} />
        <Dummy position={[-0.22, 0.58, 0.36]} lean={st.lean} head={st.lean * 0.4} />
        {door && <Door paint={paint} side={door[0]} ang={door[1]} />}
      </group>
    </group>
  </group>
);
const TG_CROWD: {look: Look; i: number; x: number; ph: number}[] = (() => {
  const L1: Look = {...LOOKS.drafter, shirt: '#7fb0e0', shirtDk: '#5a88b8', hair: 'none', hat: 'fedora', hatCol: '#6a5a48', tie: '#a3242e', marks: ['freckles', 'blush']};
  const L2: Look = {...LOOKS.coworker, shirt: '#e98a7a', shirtDk: '#c46858', suspenders: undefined, tie: '#2f4a7a', hairCol: '#c98a3a', stache: 'toothbrush', mustache: '#6a4a2a', marks: ['bigbrows', 'stubble', 'mole']};
  const L3: Look = {...L1, marks: ['scar', 'bigbrows'], mustache: '#3a2a22', stache: 'handlebar', pattern: 'denim', shirt: '#5f86b8', shirtDk: '#3f6290', hat: 'cap', hatCol: '#3a4a6a'};
  const L4: Look = {...LOOKS.salesman, hat: 'boater'};
  const L5: Look = {...LOOKS.boss, jacket: '#6a5a48', jacketDk: '#4a3e32', hair: 'none', hat: 'fedora', hatCol: '#3a3a44', mustache: '#8a8580', stache: 'walrus', marks: ['bags', 'mole'], tie: '#2f6fb0'};
  const L6: Look = {...L2, shirt: '#f2d77a', shirtDk: '#c9ac52', hair: 'pomp', hairCol: '#2a1f1c', stache: undefined, marks: ['freckles']};
  const L7: Look = {...L1, shirt: '#9ac48a', shirtDk: '#73a064', hat: 'none', hair: 'side', hairCol: '#5a3a22', glasses: true, marks: ['nose']};
  return [
    {look: L1, i: 0, x: -2.6, ph: 0.2}, {look: L4, i: 0, x: -0.6, ph: 1.1}, {look: L6, i: 0, x: 1.6, ph: 2.3},
    {look: L3, i: 1, x: -3.4, ph: 0.7}, {look: L2, i: 1, x: -1.5, ph: 1.9}, {look: L7, i: 1, x: 0.6, ph: 2.9}, {look: L5, i: 1, x: 2.8, ph: 3.7},
    {look: L6, i: 2, x: -2.4, ph: 4.4}, {look: L1, i: 2, x: -0.2, ph: 5.2}, {look: L3, i: 2, x: 2.0, ph: 6.1},
  ];
})();
const BOSS_T: V3 = [2.95, 0, -5.8];
const TECH: Look = {...LOOKS.drafter, marks: ['stubble'], shirt: '#e8e2d2', shirtDk: '#bdb6a4', pattern: 'coat', hat: 'cap', hatCol: '#2f4a6a', hair: 'none', tie: '#2f4a6a'};
const ENG_T: V3 = [1.55, 0, -5.45];
const STARTER: V3 = [START_X + 0.3, 0, LANE + 1.65];
const SNAP: V3 = [WALL - 1.8, 0, -3.95];
const clapArms = (t: number, k: number): Pick<Pose, 'L' | 'R'> => {
  const o = 0.28 * Math.max(0, Math.sin(t * 21));
  return {L: {a1: lerp(0.2, 0.52, k), a2: lerp(0.1, -1.75 + o, k)}, R: {a1: lerp(0.2, 0.52, k), a2: lerp(0.1, -1.75 + o, k)}};
};
const TestScene: React.FC<{t: number; cam: Cam; focus?: Focus; near?: Near[]; mode?: PhysMode}> = ({t, cam, focus, near, mode}) => {
  const cp: V3 = [cam.x, cam.y, cam.z];
  const a0 = carA(t), a = {...a0, lean: replayLean(t, a0.lean)}, b = carB(t);
  const late = t > 32.7; // scene 9: later, the doors are opened by two technicians while the boss and the engineer look on
  const rA = mode === 'replayA' ? replayA(t) : null, rB = mode === 'replayB' ? replayB(t) : null;
  const cast9 = late && !mode; // technicians, boss and engineer by the doors (scene 9 only)
  const lz = late && mode !== 'replayA' && mode !== 'replayB' && mode !== 'final' ? LANE + SPREAD : LANE;
  const sunYaw = (p: V3) => Math.atan2(TG_SUN[0] - p[0], TG_SUN[2] - p[2]);
  const clap = seg(t, CLAP, CLAP + 0.3) * (1 - seg(t, 29.4, 29.8));
  const laugh = seg(t, LAUGH, LAUGH + 0.25) * (1 - seg(t, 33.4, 33.9));
  const flinchA = t > HIT_A && t < HIT_A + 0.3, flinchB = t > HIT_B && t < HIT_B + 0.3;
  const watch = (x: number) => clamp(0.2 + (a.x - x) * 0.08, -0.9, 0.9);
  const crowdPose = (c: typeof TG_CROWD[number]): Pose => {
    const bb = laugh * Math.abs(Math.sin(t * 10 + c.ph));
    const base: Pose = {...REST, ...idle(t, c.ph), stance: 0.25, tilt: 0.02 * Math.sin(t + c.ph) - 0.12 * laugh + jit(t, flinchA || flinchB, 0.014), bob: 0.03 * bb + (flinchA || flinchB ? 0.02 : 0)};
    if (laugh > 0) return {...base, L: {a1: 0.35, a2: -1.6}, R: {a1: 0.45 + 0.15 * Math.sin(t * 12 + c.ph), a2: 0.25 + 0.4 * Math.sin(t * 12 + c.ph)}, lean: -0.05};
    if (clap > 0) return {...base, ...clapArms(t + c.ph, clap)};
    return base;
  };
  const crowdFace = (c: typeof TG_CROWD[number], k: number): Face => B(
    laugh > 0 ? {eyes: 'closed', mouth: 'laugh', brow: 0.5, tears: k % 3 === 0 ? t : undefined}
      : flinchA || flinchB ? {eyes: 'ring', mouth: 'o', brow: 1}
        : clap > 0 ? {eyes: 'closed', mouth: 'grin', brow: 0.4}
          : {eyes: 'lid', mouth: k % 2 ? 'line' : 'smile', brow: 0.2, look: watch(c.x)}, t, 20 + k);
  // the boss: proud clap, then laughs pointing at the folded car
  const bossPose: Pose = laugh > 0
    ? {...REST, stance: 0.35, tilt: -0.14, lean: -0.06, bob: 0.03 * Math.abs(Math.sin(t * 9)), L: {a1: 0.35, a2: -1.5}, R: {a1: 1.5, a2: 0.05 + 0.08 * Math.sin(t * 9)}}
    : {...REST, ...idle(t, 3.3), stance: 0.35, ...(clap > 0 ? clapArms(t, clap) : {L: {a1: 0.45, a2: -1.9}, R: {a1: 0.45, a2: -2.0}}), tilt: clap > 0 ? -0.06 : 0.03, squash: 1 + 0.02 * clap};
  const bossFace: Face = B(laugh > 0 ? {eyes: 'closed', mouth: 'laugh', brow: 0.4} : clap > 0 ? {eyes: 'smug', mouth: 'grin', brow: 0.5} : {eyes: 'lid', mouth: 'smirk', brow: 0.2, look: watch(BOSS_T[0])}, t, 30);
  // the engineer: arms folded, calm; a small knowing smile when everyone laughs
  const engPose: Pose = {...REST, ...idle(t, 4.1), stance: 0.3, L: {a1: 0.42, a2: -2.15}, R: {a1: 0.42, a2: -2.25}, tilt: 0.04 + jit(t, flinchA, 0.01), propR: undefined};
  const engFace: Face = B(laugh > 0 ? {eyes: 'lid', mouth: 'smirk', brow: 0.3, look: 0.6} : {eyes: 'lid', mouth: 'line', brow: 0.0, look: watch(ENG_T[0])}, t, 31);
  // the starter raises his arm and drops it to send each car
  // the technicians really open the doors (user, Dec 10): each walks up to his door, takes the handle, and his hand
  // stays on it as the door swings out (he steps back with it), then lets go
  const handleAt = (st: CarSt, zc: number, sd: 1 | -1, ang: number) => {
    const dx = -0.86, dz = sd * 0.06, ph = sd * ang; // the handle's offset from the front hinge, swung by the door angle
    return new THREE.Vector3(st.x + 0.64 + dx * Math.cos(ph) + dz * Math.sin(ph), 0.78, zc + sd * 0.935 - dx * Math.sin(ph) + dz * Math.cos(ph));
  };
  const reach = (h: THREE.Vector3, hand: 1 | -1, base: Pose, near: V3) => {
    let arm: Arm = {a1: 1, a2: -0.25}, best = 1e9;
    for (let a1 = 0.3; a1 <= 1.75; a1 += 0.025) { const d = Math.abs(handAt(hand, {a1, a2: -0.25}, base).hy - h.y); if (d < best) { best = d; arm = {a1, a2: -0.25}; } }
    const hw = handWorld(cp, near, hand, arm, base);
    const out = Math.sign(h.z - (h.z > 0 ? LANE + SPREAD : -LANE - SPREAD)) || 1; // away from that car's centre line
    return {arm, pos: [h.x - (hw.x - near[0]), 0, h.z - (hw.z - near[2]) + 0.06 * out] as V3};
  };
  const tech = (t0: number, t1w: number, from: [number, number], st: CarSt, zc: number, sd: 1 | -1, hand: 1 | -1, ang: (tt: number) => number, ph: number) => {
    const grab = DOORS - 0.3 + (sd < 0 ? 0.12 : 0), letGo = DOORS + 0.75 + (sd < 0 ? 0.12 : 0);
    const base: Pose = {...REST, ...idle(t, ph), stance: 0.3};
    const start = reach(handleAt(st, zc, sd, 0), hand, base, [st.x - 0.3, 0, zc + sd * 1.4]);
    const w = walkAt(t, t0, t1w, from, [start.pos[0], start.pos[2]], 0.46);
    const on = t >= grab && t < letGo;
    const r = reach(handleAt(st, zc, sd, ang(Math.min(t, letGo))), hand, base, start.pos);
    const k = ez(seg(t, t1w, grab)); // arm rises to the handle as he arrives
    const back = t < 34.5;
    const armUp: Arm = {a1: lerp(0.25, r.arm.a1, k), a2: lerp(0.1, r.arm.a2, k)};
    const drop = ez(seg(t, letGo, letGo + 0.3));
    const arm: Arm = {a1: lerp(armUp.a1, 0.25, drop), a2: lerp(armUp.a2, 0.1, drop)};
    const pose = walkPose(w, {...base, back, lean: on ? -0.05 : 0, ...(hand > 0 ? {R: arm, L: {a1: 0.25, a2: 0.1}} : {L: arm, R: {a1: 0.25, a2: 0.1}})}, t < t1w);
    const pos: V3 = t < grab ? [w.x, 0, w.z] : r.pos;
    return {pos, pose};
  };
  const T1 = tech(32.74, 33.7, [-0.6, 0.15], a, -lz, 1, -1, (tt) => doorAng(tt), 7.1); // left hand: his body stays outside the car
  const T2 = tech(32.9, 33.85, [0.6, 0.4], b, lz, -1, 1, (tt) => doorAng(tt, 0.12) * 0.65, 7.9);
  const t1 = {x: T1.pos[0], z: T1.pos[2]}, t2 = {x: T2.pos[0], z: T2.pos[2]};
  const t1Pose = T1.pose, t2Pose = T2.pose;
  const t1Face: Face = t > REPLAY ? {eyes: 'ring', mouth: 'o', brow: 1} : {eyes: 'lid', mouth: 'line', brow: 0.1, look: 0.4};
  const t2Face: Face = t > 37.7 ? {eyes: 'closed', mouth: 'grin', brow: 0.4} : {eyes: 'lid', mouth: 'line', brow: 0.1, look: -0.4};
  const sig = (t0: number) => eOut(seg(t, t0 - 0.6, t0 - 0.35)) * (1 - eOut(seg(t, t0 - 0.05, t0 + 0.12)));
  const raiseS = Math.max(sig(PULL_A), sig(PULL_B));
  const starterPose: Pose = {...REST, ...idle(t, 5.5), stance: 0.35, R: {a1: lerp(0.3, 2.85, raiseS), a2: 0.1}, L: {a1: 0.25, a2: -0.6}, lean: 0.03 * raiseS};
  // a press photographer by the barrier snaps both crashes
  const shoot = seg(t, HIT_A - 0.5, HIT_A - 0.3) * (1 - seg(t, 27.6, 27.9)) + seg(t, HIT_B - 0.5, HIT_B - 0.3);
  const snapPose: Pose = {...REST, ...idle(t, 6.1), stance: 0.3, propR: 'camera', L: {a1: lerp(0.2, 0.75, shoot), a2: lerp(0.1, -2.1, shoot)}, R: {a1: lerp(0.2, 0.65, shoot), a2: lerp(0.1, -2.35, shoot)}};
  const snapLook: Look = {...LOOKS.drafter, marks: ['scar', 'bigbrows'], mustache: '#3a2a22', stache: 'handlebar', pattern: 'denim', shirt: '#c9a24a', shirtDk: '#a07c2e', hat: 'cap', hatCol: '#3a4a6a'};
  const bossP: V3 = late ? [3.3, 0, 0.25] : BOSS_T;
  const engP: V3 = late ? [5.75, 0, 0.3 + SPREAD] : ENG_T;
  if (late) {
    const shock = seg(t, REPLAY + 0.05, REPLAY + 0.25);
    Object.assign(bossPose, {...REST, ...idle(t, 3.3), stance: 0.35, L: {a1: lerp(0.3, 0.6, shock), a2: lerp(0.1, -2.3, shock)}, R: {a1: 0.25, a2: 0.1}, lean: 0.06, tilt: jit(t, shock > 0 && t < REPLAY + 0.5, 0.012), hatLift: t > REPLAY && t < REPLAY + 0.45 ? 0.15 * Math.sin(Math.PI * (t - REPLAY) / 0.45) : 0});
    Object.assign(bossFace, B(shock > 0 ? {eyes: 'ring', mouth: 'o', brow: 1, sweat: t} : {eyes: 'lid', mouth: 'smirk', brow: 0.2, look: -0.6}, t, 30));
    const ok = seg(t, 37.7, 37.95);
    Object.assign(engPose, {...REST, ...idle(t, 4.1), stance: 0.3, L: {a1: 0.42, a2: -2.15}, R: {a1: lerp(0.42, 1.0, ok), a2: lerp(-2.25, -1.9, ok)}, lean: 0.05, tilt: 0.06 * Math.sin(Math.max(0, t - 37.8) * 9) * Math.exp(-Math.max(0, t - 37.8) * 2)});
    Object.assign(engFace, B({eyes: ok > 0 ? 'closed' : 'lid', mouth: 'smile', brow: 0.4, look: 0.6}, t, 31));
  }
  const hitA = new THREE.Vector3(WALL - 0.05, 0.6, -LANE), hitB = new THREE.Vector3(WALL - 0.05, 0.62, LANE);
  const snapCam = new THREE.Vector3(SNAP[0] + 0.05, 1.62, SNAP[2] + 0.08);
  return (
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false}} dpr={1}>
      <CamRig cam={cam} offsetY={170} />
      <CamPos.Provider value={cp}>
        <SkyBackground />
        <HdriSky env={0.55} envRot={SKY_ROT_TG} background={false} />
        <hemisphereLight args={['#d6e8ff', '#8a9a7a', 0.3]} />
        <directionalLight position={TG_SUN} intensity={5.2} color="#fff0da" castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0002} shadow-normalBias={0.025}
          shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-far={70} />
        <Real><TestGround t={t} cables={mode !== 'final'} /></Real>
        {mode === 'final' && (() => {
          const f = finalSt(t);
          return (
            <>
              <group position={[f.oldX, 0, OLD_Z]}>
                <group position={[-1.4, 0, 0]} rotation={[0, 0, f.oldPitch]}><group position={[1.4, 0, 0]}>
                  <Car crush={f.oldCrush} cabin={f.cabin} paint={PAINTS.cherry} />
                  <Dummy position={[-0.22, 0.58, 0.36]} lean={f.oldLean} head={f.oldLean * 0.5} />
                </group></group>
              </group>
              <group position={[f.newX, 0, NEW_Z]} rotation={[0, 0, -f.newPitch]}>
                <ModernCar rotY={Math.PI} crush={f.newCrush} airbag={f.airbag} />
                <group rotation={[0, Math.PI, 0]}><Dummy position={[-0.3, 0.52, 0.38]} lean={f.newLean} head={f.newLean * 0.3} grip={[0.42, 0.51]} /></group>
              </group>
              <Burst t={t} t0={HIT_C} pos={new THREE.Vector3(X_C, 0.75, 0)} size={0.9} />
              <Sparks t={t} t0={HIT_C} pos={new THREE.Vector3(X_C, 0.75, 0)} n={30} speed={1.4} seed={11} />
              <Fig look={LOOKS.engineer} pose={{...REST, ...idle(t, 3.3), stance: 0.3, L: {a1: 0.42, a2: -2.15}, R: {a1: 0.42, a2: -2.25}, tilt: -0.04}} face={B(t > 57.9 ? {eyes: 'lid', mouth: 'smirk', brow: 0.5, look: -0.4} : {eyes: 'open', mouth: 'line', brow: 0.2, look: -0.7}, t, 60)} position={[-4.4, 0, 2.6]} castShadow sunYaw={sunYaw([-4.4, 0, 2.6])} pool={0.15} />
              <Fig look={LOOKS.chief} pose={{...REST, ...idle(t, 1.3), stance: 0.35, L: {a1: 0.3 + 0.9 * seg(t, 56.8, 57.1), a2: -1.6 * seg(t, 56.8, 57.1)}, R: {a1: 0.3 + 0.9 * seg(t, 56.85, 57.15), a2: -1.6 * seg(t, 56.85, 57.15)}, tilt: 0.05}} face={B(t > 56.8 ? {eyes: 'ring', mouth: 'o', brow: 0.9, look: -0.6} : {eyes: 'open', mouth: 'line', brow: 0.1, look: -0.7}, t, 61)} position={[-5.5, 0, 2.9]} castShadow sunYaw={sunYaw([-5.5, 0, 2.9])} pool={0.15} />
            </>
          );
        })()}
        {mode !== 'final' && mode !== 'replayB' && <TestCar st={rA ?? a} z={-lz} paint={PAINTS.sky} door={late && !rA && mode !== 'door' ? [1, doorAng(t)] : undefined} />}
        {mode !== 'final' && mode !== 'replayA' && <TestCar st={rB ?? b} z={lz} paint={PAINTS.mint} door={late && !rB ? [-1, doorAng(t, 0.12) * 0.65] : undefined} />}
        {rA && <Arrow3 p={[rA.x - 0.6, 1.78, -LANE]} len={1.1 * rA.vc} col="#ff8a3d" />}
        {rA && <Arrow3 p={[rA.x - 0.36, 1.2, -LANE + 0.36]} len={0.7 * rA.vd} col="#5ad1ff" />}
        {rB && <Arrow3 p={[rB.x - 0.6, 1.78, LANE]} len={1.1 * rB.vc} col="#ff8a3d" />}
        {rB && <Arrow3 p={[rB.x - 0.36, 1.2, LANE + 0.36]} len={0.7 * rB.vd} col="#5ad1ff" />}
        {(mode === 'gauge' || mode === 'replayA') && <Gauge position={GAUGE_A} rotY={0} value={mode === 'gauge' ? (t > 41.8 && t < 42.2 ? 0.04 + 0.5 * Math.sin(Math.PI * seg(t, 41.8, 42.2)) : 0.04) : gaugeA(t)} peak={mode === 'replayA' && t > WHEEL_A ? 1 : 0.04} />}
        {mode === 'replayB' && <Gauge position={GAUGE_B} rotY={0} value={gaugeB(t)} peak={t < FOLD0 ? 0.04 : Math.max(0.04, gaugeB(Math.min(t, (FOLD0 + FOLD1) / 2)))} />}
        {rA && <Burst t={t} t0={WHEEL_A} pos={new THREE.Vector3(rA.x + 0.2, 1.17, -LANE + 0.36)} size={0.32} />}
        {mode === 'board' && <ChalkBoard position={BOARD} rotY={-Math.PI / 2} spike={seg(t, 51.85, 52.3)} hump={seg(t, 52.35, 53.35)} />}
        {mode === 'walk' && <Fig look={LOOKS.engineer} pose={physEngPose(t)} face={B({eyes: 'lid', mouth: 'smirk', brow: 0.3, look: -0.2}, t, 50)} position={[physEngX(t), 0, 0]} castShadow sunYaw={sunYaw([physEngX(t), 0, 0])} pool={0.15} />}
        {mode === 'board' && <Fig look={LOOKS.engineer} pose={{...REST, ...idle(t, 1.1), stance: 0.3, propL: 'pencil', L: {a1: 1.3 + 0.05 * Math.sin(t * 3), a2: 0.25}, R: {a1: 0.25, a2: 0.1}, tilt: -0.04}} face={B({eyes: 'lid', mouth: 'smile', brow: 0.4, look: 0.6}, t, 51)} position={[BOARD[0] - 0.45, 0, -0.8]} castShadow sunYaw={sunYaw([BOARD[0] - 0.45, 0, -0.8])} pool={0.15} />}
        {mode === 'board' && <Fig look={LOOKS.chief} pose={{...REST, ...idle(t, 2.2), stance: 0.35, L: {a1: 0.45, a2: -1.9}, R: {a1: 0.45, a2: -2.0}, tilt: 0.06 * Math.sin(Math.max(0, t - 53.1) * 8) * seg(t, 53.1, 53.3)}} face={B(t > 53.0 ? {eyes: 'lid', mouth: 'line', brow: -0.2, look: -0.6} : {eyes: 'open', mouth: 'line', brow: 0.6, look: -0.7}, t, 52)} position={[BOARD[0] - 0.45, 0, 0.82]} castShadow sunYaw={sunYaw([BOARD[0] - 0.45, 0, 0.82])} pool={0.15} />}
        {cast9 && <Burst t={t} t0={REPLAY + 0.03} pos={new THREE.Vector3(a.x + 0.2, 1.17, -lz + 0.36)} size={0.32} />}
        {cast9 && <Glint t={t} t0={37.78} pos={new THREE.Vector3(b.x - 0.45, 1.5, lz + 0.36)} size={0.07} dur={0.9} />}
        {mode === 'door' && (() => { const d = doorEng(t, lz, b.x); return <Fig look={LOOKS.engineer} pose={d.pose} face={B(d.face, t, 50)} position={[d.x, 0, d.z]} castShadow sunYaw={sunYaw([d.x, 0, d.z])} pool={0.15} />; })()}
        {cast9 && <Fig look={TECH} pose={t1Pose} face={B(t1Face, t, 40)} position={[t1.x, 0, t1.z]} castShadow sunYaw={sunYaw([t1.x, 0, t1.z])} pool={0.15} />}
        {cast9 && <Fig look={{...TECH, hatCol: '#8a3a2a', shirt: '#d9d2c2', shirtDk: '#b0a894'}} pose={t2Pose} face={B(t2Face, t, 41)} position={[t2.x, 0, t2.z]} castShadow sunYaw={sunYaw([t2.x, 0, t2.z])} pool={0.15} />}
        {TG_CROWD.map((c, k) => { const [y, z] = tier(c.i); const p: V3 = [c.x, y, z - 0.3]; return <Fig key={k} look={c.look} pose={crowdPose(c)} face={crowdFace(c, k)} position={p} castShadow sunYaw={sunYaw(p)} pool={0.12} />; })}
        {!mode && <Fig look={LOOKS.chief} pose={bossPose} face={bossFace} position={bossP} castShadow sunYaw={sunYaw(bossP)} pool={0.15} />}
        {!mode && <Fig look={LOOKS.engineer} pose={engPose} face={engFace} position={engP} castShadow sunYaw={sunYaw(engP)} pool={0.15} />}
        {!late && <Fig look={CLERK} pose={starterPose} face={B({eyes: 'lid', mouth: raiseS > 0.5 ? 'o' : 'line', brow: 0.3}, t, 32)} position={STARTER} castShadow sunYaw={sunYaw(STARTER)} pool={0.15} />}
        {!mode && <Fig look={snapLook} pose={snapPose} face={B({eyes: 'lid', mouth: 'smirk', brow: 0.4}, t, 33)} position={SNAP} castShadow sunYaw={sunYaw(SNAP)} pool={0.15} />}
        <Burst t={t} t0={HIT_A} pos={hitA} size={0.75} />
        <Sparks t={t} t0={HIT_A} pos={hitA} n={26} speed={3.2} seed={3} />
        <Glint t={t} t0={HIT_A + 0.6} pos={new THREE.Vector3(a.x + 0.6, 1.1, -LANE + 0.9)} size={0.45} dur={0.9} />
        <Burst t={t} t0={HIT_B + 0.05} pos={hitB} size={0.9} />
        <Sparks t={t} t0={HIT_B + 0.05} pos={hitB} n={30} speed={3.4} seed={9} />
        <Flash t={t} t0={HIT_A + 0.08} pos={snapCam} />
        <Flash t={t} t0={HIT_B + 0.15} pos={snapCam} />
      </CamPos.Provider>
      <NearLayer cam0={cam} items={near} ground={0} />
      <PostFocus t={t} focus={focus} ao={0.8} aoRadius={0.8} bloom={0.35} bloomThreshold={1.05} vignette={0.06} sat={-0.06} />
    </ThreeCanvas>
  );
};
/** test ground with a one-shot flowing camera, shaken at each impact */
const ShotT: React.FC<{t: number; keys?: Key[]; focus?: Focus; near?: Near[]}> = ({t, keys, focus, near}) => {
  const cam = camFlow(keys!, t, 0, false);
  return <TestScene t={t} cam={cam} focus={focus} near={near} />;
};
const shotM = (mode: PhysMode): React.FC<{t: number; keys?: Key[]; focus?: Focus; near?: Near[]}> => ({t, keys, focus, near}) => (
  <TestScene t={t} cam={camFlow(keys!, t, 0, false)} focus={focus} near={near} mode={mode} />
);
const ShotDoor = shotM('door'), ShotFinal = shotM('final'), ShotWalk = shotM('walk'), ShotGauge = shotM('gauge'), ShotReA = shotM('replayA'), ShotReB = shotM('replayB'), ShotBoard = shotM('board');

// ---------------- edit ----------------
/**
 * The reference cuts about every 1.5 s (38 shots in 50 s; 9 in its first 11 s): slow drifts at
 * 1-4 % of the width per second, a short fast punch-in now and then, angles change every cut
 * (wide, medium low angle, insert, close face, low hero). Each shot here reuses a scene with its own camera.
 */
type Shot = {at: number; C: React.FC<{t: number; keys?: Key[]; focus?: Focus; near?: Near[]}>; keys?: Key[]; focus?: Focus; near?: Near[]};
const SHOTS: Shot[] = [
  // wide: the engineer walks into the office
  // opens right in front of him as he walks toward the lens; the camera backs away gradually to the wide view
  // and arrives as he stops at his spot (user, Dec 10)
  {at: 0, C: Shot1, focus: {bokeh: 2.2, keys: [[0, [1.0, 1.3, -0.75], 1.3], [1.3, [1.95, 1.3, 0.8], 2.6]]}, keys: flow([
    [0.0, {x: 2.45, y: 1.5, z: 1.75, tx: 1.0, ty: 1.15, tz: -0.75, fov: 40}],
    [0.7, {x: 3.0, y: 1.75, z: 3.7, tx: 1.35, ty: 1.15, tz: -0.1, fov: 39}],
    [1.42, {x: 4.6, y: 2.3, z: 7.6, tx: 1.1, ty: 1.1, tz: 0.1, fov: 38}],
  ])},
  // medium, low angle: he lifts the model to his face (قرّر يصمّم سيارة قدّامها)
  {at: 1.42, C: Shot1, near: [{kind: 'lamp', sx: -0.95, sy: -0.75, d: 1.0, rot: -0.9, desk: true}], focus: {bokeh: 3, keys: [[1.42, [1.9, 1.4, -2.6], 0.6], [1.75, [1.95, 1.3, 0.8], 1.3]]}, keys: [
    [1.42, {x: 0.9, y: 0.85, z: 4.3, tx: 1.9, ty: 1.22, tz: 0.8, fov: 30}],
    [2.9, {x: 1.05, y: 0.9, z: 3.9, tx: 1.92, ty: 1.25, tz: 0.8, fov: 29}],
  ]},
  // fast punch-in insert on the squeezed nose (ينطعج بالقصد), then a slow settle
  {at: 2.86, C: Shot1, near: [{kind: 'books', sx: -0.85, sy: -0.88, d: 0.9, rot: 0.5, desk: true}], focus: {bokeh: 3.6, keys: [[2.86, [2.0, 1.25, -1.5], 0.4], [3.02, [2.0, 1.22, 1.0], 0.7]]}, keys: [
    [2.86, {x: 3.6, y: 1.55, z: 4.4, tx: 2.0, ty: 1.3, tz: 1.0, fov: 32}],
    [3.05, {x: 3.2, y: 1.45, z: 3.6, tx: 2.0, ty: 1.3, tz: 1.0, fov: 30}],
    [3.95, {x: 3.05, y: 1.43, z: 3.35, tx: 2.0, ty: 1.32, tz: 1.0, fov: 30}],
  ]},
  // two-shot: the colleagues laugh (واللي حوله يضحكون)
  {at: 3.92, C: Shot2, near: [{kind: 'plant', sx: 0.75, sy: -0.95, d: 1.8, s: 1.3}], focus: {bokeh: 2.6, keys: [[3.92, [-2.35, 1.4, -2.0], 0.8], [4.2, [-1.25, 1.35, -0.55], 1.1], [4.65, [-1.25, 1.35, -0.55], 1.1], [4.95, [-2.35, 1.4, -2.0], 1.0]]}},
  // close face, slightly low: «سيارة من كرتون؟»
  {at: 5.08, C: Shot2, near: [{kind: 'apple', sx: -0.55, sy: -0.93, d: 0.8, s: 1.3, desk: true}, {kind: 'books', sx: -1.0, sy: -0.95, d: 0.85, rot: 0.8, desk: true}], focus: {bokeh: 3.4, keys: [[5.08, [-1.8, 1.45, -2.8], 0.5], [5.3, [-1.25, 1.45, -0.55], 0.7]]}, keys: [
    [5.08, {x: -0.25, y: 1.05, z: 2.5, tx: -1.25, ty: 1.45, tz: -0.55, fov: 28}],
    [6.4, {x: -0.35, y: 1.08, z: 2.2, tx: -1.25, ty: 1.47, tz: -0.55, fov: 27}],
  ]},
  // wide street: the salesman struts in past the crowd (لأن وقتها، الكل مقتنع)
  // the street, one shot: crowd, then low by the front wheel for the knock, then up to the cheering crowd
  {at: 6.36, C: Shot3,
    focus: {bokeh: 2.4, keys: [[6.36, [-1.96, 1.3, -2.61], 1.6], [8.1, [-0.8, 1.2, -0.3], 2.2],
      [8.7, carW(1.62, 0.55, 1.2), 2.4], [9.7, carW(1.62, 0.55, 1.2), 2.4], [10.5, carW(1.4, 0.7, 1.2), 3.2]]}, keys: S3_ONE},
  // the boss as one shot (user, Dec 10): two-shot as he walks up, a push-in onto his face as he starts to fume,
  // then the camera snaps back to the two-shot in time with the iron model slamming the desk (…تحب الحديد!)
  {at: 10.8, C: Shot4, focus: {bokeh: 2.8, keys: [[10.8, [1.15, 1.4, -3.5], 0.8], [11.0, [0.5, 1.6, -0.5], 1.0], [11.45, [1.8, 1.55, -0.15], 1.6],
    [12.0, [1.8, 1.62, -0.15], 0.8], [12.42, [1.8, 1.62, -0.15], 0.8], [12.66, [1.7, 1.2, 0.05], 2.2]]}, keys: flow([
    [10.8, {x: -0.55, y: 1.35, z: 5.9, tx: 1.15, ty: 1.2, tz: -0.3, fov: 41}],
    [11.7, {x: -0.3, y: 1.34, z: 5.3, tx: 1.3, ty: 1.25, tz: -0.25, fov: 40}],
    [12.25, {x: 0.95, y: 1.48, z: 2.25, tx: 1.8, ty: 1.5, tz: -0.15, fov: 36}],
    [12.42, {x: 1.0, y: 1.48, z: 2.1, tx: 1.8, ty: 1.5, tz: -0.15, fov: 35}],
    [12.66, {x: -0.35, y: 1.34, z: 5.5, tx: 1.25, ty: 1.15, tz: -0.25, fov: 40}],
    [13.06, {x: -0.25, y: 1.33, z: 5.3, tx: 1.25, ty: 1.15, tz: -0.25, fov: 40}],
  ])},
  // he goes back to his board and keeps drawing (بس هو يكمّل يرسم)
  {at: 13.06, C: Shot5, near: [{kind: 'books', sx: 0.9, sy: -0.95, d: 0.9, rot: -0.5, desk: true}], focus: {bokeh: 3, keys: [[13.06, [-0.6, 1.5, -2.6], 0.8], [13.5, [0.5, 1.5, -0.5], 1.0]]}},
  // over the sheet: the front zone hatched in, then the back, then both fold like paper (قدّام السيارة وورا… ينطوون زي الورق)
  {at: 14.32, C: Shot5, focus: {bokeh: 4, keys: [[14.32, sheetAt(0.88, 0.08).toArray() as V3, 0.25], [15.2, sheetAt(0.88, 0.08).toArray() as V3, 0.3], [15.45, sheetAt(0.12, 0.08).toArray() as V3, 0.3], [15.75, C5.toArray() as V3, 0.5]]}, keys: [
    [14.32, aim(sheetAt(0.88, 0.1), SHEET_N.clone().addScaledVector(SHEET_U, -0.3), 0.95, 34, -0.12)],
    [15.05, aim(sheetAt(0.84, 0.1), SHEET_N.clone().addScaledVector(SHEET_U, -0.3), 0.88, 34, -0.1)],
    [15.4, aim(sheetAt(0.14, 0.1), SHEET_N.clone().addScaledVector(SHEET_U, -0.3), 0.92, 34, 0.08)],
    [15.8, aim(C5, SHEET_N.clone().addScaledVector(SHEET_U, -0.35), 1.85, 36, 0.5)],
    [16.9, aim(C5, SHEET_N.clone().addScaledVector(SHEET_U, -0.35), 1.7, 36, 0.55)],
  ]},
  // low across the paper: the cage rises out of the drawing round the passengers and will not move (والنص؟ قفص قوي…)
  {at: 16.78, C: Shot5, focus: {bokeh: 4, keys: [[16.78, sheetAt(0.48, 0.16, 0.05).toArray() as V3, 0.45]]}, keys: [
    [16.78, aim(sheetAt(0.48, 0.16, 0.04), SHEET_N.clone().addScaledVector(SHEET_U, -0.45).addScaledVector(SHEET_R, 0.4), 1.35, 34)],
    [17.95, aim(sheetAt(0.48, 0.16, 0.05), SHEET_N.clone().addScaledVector(SHEET_U, -0.42).addScaledVector(SHEET_R, 0.55), 1.2, 34)],
    [19.0, aim(sheetAt(0.48, 0.16, 0.05), SHEET_N.clone().addScaledVector(SHEET_U, -0.4).addScaledVector(SHEET_R, -0.5), 1.25, 34)],
    [19.9, aim(sheetAt(0.5, 0.14, 0.04), SHEET_N.clone().addScaledVector(SHEET_U, -0.3).addScaledVector(SHEET_R, -0.3), 1.6, 35)],
  ]},
  // one move round the engineer: high over his shoulder, down his right side, round to a low front close-up as he looks up
  // while two colleagues wander in behind and stare (طيب ليش واحد يبني سيارة… تنطعج بسهولة؟)
  {at: 19.84, C: Shot5, focus: {bokeh: 2.6, keys: [[19.84, [0.55, 1.05, 0.3], 0.6], [20.9, [0.5, 1.5, -0.4], 1.0], [21.6, [0.5, 1.6, -0.5], 0.9]]}, keys: flow([
    [19.84, {x: 1.7, y: 2.4, z: -1.8, tx: 0.55, ty: 0.95, tz: 0.3, fov: 38}],
    [20.8, {x: 2.75, y: 1.6, z: -0.1, tx: 0.5, ty: 1.15, tz: -0.4, fov: 36}],
    [21.75, {x: 1.9, y: 1.45, z: 2.4, tx: 0.45, ty: 1.28, tz: -0.6, fov: 33}],
    [22.8, {x: 0.85, y: 1.22, z: 2.05, tx: 0.5, ty: 1.42, tz: -0.5, fov: 29}],
  ])},
  // ONE SHOT, test day: crane down from high over the start, fly low between the two cars to the barrier, swing round,
  // the hard car slams in, rebounds, and the camera rises and turns to the cheering grandstand
  // (ويوم الاختبار، يجيبون سيارتين ويصدمونهم بجدار… القاسية تضرب وتطلع شبه سليمة، والكل يصفّق)
  {at: 22.72, C: ShotT, focus: {bokeh: 1.6, keys: [[22.72, [-3, 0.8, -1], 8], [23.8, [-5, 0.8, 0], 3], [24.65, [WALL, 0.9, 0], 4], [25.5, [WALL, 0.8, -LANE], 3], [26.2, [2.5, 0.7, -LANE], 4], [27.4, [WALL - 2.2, 0.7, -LANE], 3.5], [28.4, [2.2, 1.6, -6.0], 3]]}, keys: flow([
    [22.72, {x: -12.5, y: 6.2, z: 6.8, tx: -1, ty: 0.5, tz: -2, fov: 50}],
    [23.8, {x: -9.0, y: 1.05, z: 0.0, tx: -4.0, ty: 0.8, tz: 0, fov: 56}],
    [24.65, {x: -3.4, y: 0.8, z: 0.0, tx: WALL, ty: 0.95, tz: 0, fov: 56}],
    [25.5, {x: 0.4, y: 1.8, z: -3.0, tx: WALL, ty: 0.8, tz: -LANE, fov: 52}],
    [26.3, {x: 1.4, y: 2.2, z: -4.6, tx: 5.3, ty: 0.6, tz: -LANE, fov: 52}],
    [27.4, {x: 2.2, y: 2.0, z: -4.3, tx: 4.6, ty: 0.7, tz: -LANE, fov: 47}],
    [28.45, {x: 3.0, y: 1.75, z: -2.5, tx: 2.1, ty: 1.45, tz: -6.8, fov: 50}],
    [29.1, {x: 3.2, y: 1.8, z: -2.2, tx: 1.9, ty: 1.45, tz: -6.9, fov: 48}],
  ])},
  // chase: low beside the mint car as it is towed in, it pulls ahead into the barrier and folds; slow orbit on the nose
  // (وسيارته؟ قدّامها ينطوي كله)
  {at: 29.02, C: ShotT, focus: {bokeh: 2.4, keys: [[29.02, [START_X + 2, 0.8, LANE], 2.5], [29.7, [WALL - 2, 0.8, LANE], 2.2], [30.4, [WALL - 1.4, 0.8, LANE], 1.8]]}, keys: flow([
    [29.02, {x: -6.0, y: 0.6, z: LANE + 5.4, tx: -3.4, ty: 0.8, tz: LANE, fov: 56}],
    [29.75, {x: -1.2, y: 0.75, z: LANE + 5.4, tx: 2.5, ty: 0.8, tz: LANE, fov: 56}],
    [30.3, {x: 2.6, y: 0.95, z: LANE + 4.8, tx: WALL - 1.0, ty: 0.75, tz: LANE, fov: 50}],
    [31.1, {x: 4.4, y: 1.35, z: LANE + 4.2, tx: WALL - 0.8, ty: 0.7, tz: LANE, fov: 46}],
  ])},
  // over the folded car to the grandstand: everyone laughing, the boss pointing; dolly right to the engineer, calm
  // (زي الكرتون… والكل يضحك)
  {at: 31.04, C: ShotT, focus: {bokeh: 2.4, keys: [[31.04, [WALL - 1.6, 0.8, LANE], 1.4], [31.45, [2.5, 1.5, -5.8], 2.4], [32.4, [1.2, 1.5, -5.5], 2.2]]}, keys: flow([
    [31.04, {x: 6.4, y: 2.05, z: 5.0, tx: 2.4, ty: 1.6, tz: -6.0, fov: 46}],
    [32.8, {x: 5.2, y: 2.1, z: 5.3, tx: 1.6, ty: 1.6, tz: -5.8, fov: 44}],
  ])},
  // ONE SHOT, later: the camera skims the concrete behind a technician's heels between the two wrecks, rises over
  // his shoulder and cranes up between the cars as both doors swing open (بس بعدين… يفتحون الأبواب)
  {at: 32.74, C: ShotT, focus: {bokeh: 2.2, keys: [[32.74, [-0.6, 0.5, 0.1], 1.5], [33.6, [2.4, 1.0, -0.3], 2.2], [34.2, [3.4, 0.9, 0], 3]]}, keys: flow([
    [32.74, {x: -4.8, y: 0.9, z: 1.5, tx: 2.5, ty: 1.0, tz: -0.3, fov: 50}],
    [33.6, {x: -2.4, y: 2.0, z: 1.5, tx: 3.0, ty: 0.9, tz: -0.3, fov: 52}],
    [34.6, {x: -0.7, y: 3.4, z: 1.5, tx: 3.2, ty: 0.75, tz: -0.3, fov: 52}],
  ])},
  // into the hard car through the open door: the dummy is slumped on the wheel; it rewinds upright and slams
  // into the wheel again, the boss's hat jumps (بالقاسية، الدمية ضربت بالدركسون)
  {at: 34.54, C: ShotT, focus: {bokeh: 3.2, keys: [[34.54, [2.5, 1.25, -1.1 - SPREAD], 0.5]]}, keys: flow([
    [34.54, {x: 2.0, y: 1.62, z: 0.85 - SPREAD, tx: 2.48, ty: 1.2, tz: -1.1 - SPREAD, fov: 42}],
    [36.8, {x: 2.28, y: 1.42, z: 0.45 - SPREAD, tx: 2.5, ty: 1.22, tz: -1.1 - SPREAD, fov: 38}],
  ])},
  // across the empty passenger seat of his car: the dummy sits upright, untouched; the engineer leans in and smiles
  // (وبسيارته؟ سليمة)
  {at: 36.72, C: ShotT, focus: {bokeh: 2.6, keys: [[36.72, [3.8, 1.25, 1.81 + SPREAD], 0.9]]}, keys: flow([
    [36.72, {x: 4.22, y: 1.36, z: 1.0 + SPREAD, tx: 3.8, ty: 1.22, tz: 1.81 + SPREAD, fov: 56}],
    [38.0, {x: 4.27, y: 1.34, z: 1.06 + SPREAD, tx: 3.82, ty: 1.24, tz: 1.81 + SPREAD, fov: 51}],
  ])},
  // low in the gap between the wrecks: he walks out of his car straight through the closed door, turns and heads off
  {at: DOOR0, C: ShotDoor, focus: {bokeh: 2.4, keys: [[DOOR0, [4.3, 1.3, 0.9], 2.2], [OUT1, [4.2, 1.3, 0.1], 2.2], [WALK0, [3.6, 1.3, 0.05], 2.2]]}, keys: flow([
    // from down the lane: he steps out through car B's closed door and walks away up the lane between the wrecks
    [DOOR0, {x: 7.4, y: 1.15, z: -0.5, tx: 4.3, ty: 1.05, tz: 0.7, fov: 44}],
    [WALK0 + 0.1, {x: 6.9, y: 1.1, z: -0.35, tx: 3.6, ty: 1.0, tz: 0.2, fov: 42}],
  ])},
  // the engineer walks between the two wrecks toward a camera gliding backwards low in front of him; he wags a finger
  // (الفكرة إنه… اللي يأذيك بالحادث مو الضربة)
  {at: WALK0, C: ShotWalk, focus: {bokeh: 2.4, keys: [[WALK0, [3.5, 1.5, 0], 1.5], [39.9, [2.0, 1.5, 0], 1.5], [40.6, [0.5, 1.5, 0], 1.3]]}, keys: flow([
    [WALK0, {x: 0.6, y: 0.62, z: 0.1, tx: 3.5, ty: 1.35, tz: 0, fov: 50}],
    [39.9, {x: -0.8, y: 0.75, z: 0.15, tx: 2.0, ty: 1.4, tz: 0, fov: 50}],
    [40.98, {x: -2.0, y: 1.0, z: 0.6, tx: 0.4, ty: 1.45, tz: 0, fov: 46}],
  ])},
  // close on the force gauge by the barrier: at «فجأة» its needle jumps (هو إنك توقف فجأة)
  {at: 40.94, C: ShotGauge, focus: {bokeh: 3.4, keys: [[40.94, [3.75, 1.22, -0.4], 0.25]]}, keys: flow([
    [40.94, {x: 3.35, y: 1.34, z: 0.25, tx: 3.75, ty: 1.22, tz: -0.45, fov: 40}],
    [42.45, {x: 3.6, y: 1.27, z: 0.09, tx: 3.75, ty: 1.22, tz: -0.45, fov: 38}],
  ])},
  // slow replay, hard car, side on: the car (orange arrow) stops dead, the dummy (blue arrow) carries on at the same
  // speed until the wheel stops it; the gauge slams into the red (السيارة القاسية توقف بلحظة… لين يوقفك الدركسون)
  {at: 42.4, C: ShotReA, focus: {bokeh: 2.6, keys: [[42.4, [2.4, 1.2, -1.2], 1.0], [43.7, [3.2, 1.2, -1.1], 1.0], [46.6, [3.4, 1.2, -1.0], 1.2]]}, keys: flow([
    [42.4, {x: 2.0, y: 1.3, z: 1.9, tx: 2.6, ty: 1.15, tz: -1.2, fov: 46}],
    [43.7, {x: 2.9, y: 1.3, z: 1.8, tx: 3.3, ty: 1.15, tz: -1.1, fov: 46}],
    [46.7, {x: 3.25, y: 1.35, z: 1.55, tx: 3.6, ty: 1.2, tz: -0.8, fov: 42}],
    [47.3, {x: 3.3, y: 1.36, z: 1.5, tx: 3.62, ty: 1.2, tz: -0.78, fov: 42}],
  ])},
  // the same, his car, from the other side: the front folds slowly, car and dummy slow down together, the gauge barely
  // moves (بس لما قدّامها ينطوي… توقف على مهلها، وانت توقف معها)
  {at: 47.24, C: ShotReB, focus: {bokeh: 2.6, keys: [[47.24, [2.7, 1.2, 1.8], 1.0], [49.0, [3.8, 1.2, 1.8], 1.0], [51.0, [4.22, 1.2, 1.8], 1.2]]}, keys: flow([
    [47.24, {x: 2.3, y: 1.3, z: 4.8, tx: 2.9, ty: 1.15, tz: 1.6, fov: 46}],
    [49.0, {x: 3.3, y: 1.32, z: 4.7, tx: 3.8, ty: 1.15, tz: 1.7, fov: 46}],
    [51.85, {x: 4.2, y: 1.36, z: 4.45, tx: 4.6, ty: 1.2, tz: 2.1, fov: 42}],
  ])},
  // the engineer at a chalkboard between the two wrecks: a tall thin spike, then a low wide hump; the boss, convinced
  // (وكل ما طالت الوقفة… قلّت القوة اللي توصل لجسمك)
  {at: 51.78, C: ShotBoard, focus: {bokeh: 2.2, keys: [[51.78, [-1.3, 1.45, 0], 1.6]]}, keys: flow([
    [51.78, {x: -6.4, y: 1.55, z: -0.4, tx: -1.3, ty: 1.4, tz: -0.1, fov: 48}],
    [54.05, {x: -5.7, y: 1.5, z: -0.15, tx: -1.3, ty: 1.42, tz: 0, fov: 48}],
  ])},
  // today: an old car and a new one, head on and offset. The camera rides behind the old car, rises over its roof to
  // the new one, swings to the side for the hit and keeps orbiting in slow motion: the new car's front folds and its
  // cabin holds; the old car's roof caves in (وللحين، لو تصدم سيارة قديمة بسيارة جديدة… القديمة هي اللي تخسر)
  {at: 53.98, C: ShotFinal, focus: {bokeh: 2.0, keys: [[53.98, [-9.6, 1.0, -0.35], 4.0], [56.0, [-6.5, 1.0, 0], 4.2], [56.75, [-5.8, 1.0, 0], 6.0], [58.8, [-5.8, 1.0, 0], 6.0]]}, keys: flow([
    [53.98, {x: -12.4, y: 1.9, z: -3.4, tx: -9.2, ty: 1.0, tz: -0.3, fov: 42}],
    [55.3, {x: -12.0, y: 2.3, z: -3.1, tx: -5.0, ty: 1.0, tz: 0, fov: 42}],
    [56.2, {x: -11.4, y: 3.0, z: -3.3, tx: -3.4, ty: 0.9, tz: 0, fov: 42}],
    [56.75, {x: -10.7, y: 3.5, z: -3.3, tx: -4.0, ty: 0.9, tz: 0.1, fov: 40}],
    [58.8, {x: -9.8, y: 3.0, z: -4.4, tx: -4.0, ty: 1.0, tz: 0.1, fov: 38}],
  ])},
];

/** noCaps: the picture alone (for the cover) */
export const CrumpleEpisode: React.FC<{noCaps?: boolean; atFrame?: number}> = ({noCaps = false, atFrame}) => {
  const now = useCurrentFrame();
  const frame = atFrame ?? now;
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const lines = useMemo(() => caps as unknown as CapLine[], []);
  const [ready, setReady] = useState(false);
  const [hold] = useState(() => delayRender('ep33 textures'));
  useEffect(() => { texReady.then(() => { setReady(true); continueRender(hold); }); }, [hold]);
  return (
    <AbsoluteFill style={{background: '#000', direction: 'ltr', fontFamily: 'Cairo, sans-serif'}}>
      {ready && SHOTS.map((s, i) => {
        const end = (SHOTS[i + 1]?.at ?? 999) + DISSOLVE;
        if (t < s.at || t >= end) return null;
        const op = i === 0 ? 1 : clamp((t - s.at) / DISSOLVE);
        return <AbsoluteFill key={i} style={{opacity: op}}><s.C t={t} keys={s.keys} focus={s.focus} near={s.near} /></AbsoluteFill>;
      })}
      {/* coloured words get a brighter red and a dark rim so they read over brick and warm walls (user, Dec 10) */}
      {!noCaps && <Captions lines={lines} t={t} top={300} light colors={{o: '#ff8a2a', c: '#2ec0ff', r: '#ff5468'}}
        accentEdge="0 0 2px #0a0f18, 0 0 5px #0a0f18ee, 0 2px 6px #0a0f18dd, 0 6px 22px #0a0f1899" />}
      <Html5Audio src={staticFile('ep33_crumple/vo.wav')} />
      {/* real recorded SFX (Freesound CC0, see public/ep33_crumple/sfx/SOURCES.md), low under the voice */}
      {SFX.map(([sec, file, vol]) => (
        <Sequence key={file + sec} from={Math.round(sec * CR_FPS)} layout="none">
          <Html5Audio src={staticFile(`ep33_crumple/sfx/${file}.mp3`)} volume={vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
