/* Boston, 1919: a man dips his bread in a leaking molasses tank; the tank bursts; the wave outruns a horse. Five seconds, one take, a pure function of the frame. */
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import React, {useLayoutEffect, useMemo, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {CamP, Card, Clouds, Lens, LookPost, Sky} from './scenes/molasses/look';
import {Bunting, COLS, Ground, HOUSES, plateTheta, R, roofY, ROWS, STREET, StreetProps, Tank, tankMat, TH, PlateAt} from './scenes/molasses/set';
import {BOOM, Core, Drops, frontZ, LEAK0, Leaks, sm, Wave, waveAt} from './scenes/molasses/wave';
import {C2, drawArmOver, drawToon, Face, Held, line, INK, Pose, shape, Who} from './scenes/molasses/toon';
import {BANKER, bread, bucket, COP, DOCKER, HERO, HERO_BARE, HERO_CAP, jar, LADY} from './scenes/molasses/cast';
import {drawHorse} from './scenes/molasses/horse';

export const MOL_FPS = 30, MOL_FRAMES = 152;
type V3 = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t, cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const back = (u: number) => { const x = cl(u) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
const S = 0.5; // metres to a head's width

// ---------- the camera: keyed, joined by monotone cubics so it neither stops dead nor overshoots ----------
type Key = [t: number, x: number, y: number, z: number, tx: number, ty: number, tz: number, fov: number, roll?: number];
const F = frontZ;
const KEYS: Key[] = [
  [-0.4, 4.45, 1.5, 11.5, 0.2, 1.1, 10.2, 36], [0.0, 4.2, 1.5, 11.6, 0.2, 1.12, 10.2, 36], [0.55, 3.65, 1.52, 11.75, 0.18, 1.18, 10.2, 36], [0.92, 3.4, 1.5, 11.95, 0.16, 1.2, 10.2, 36],
  [1.1, 3.5, 1.42, 15.2, 0.14, 2.3, 8.6, 40], [1.3, 3.4, 1.4, 20.5, 0.1, 4.6, 4, 50], [1.7, 2.4, 1.4, 30.0, 0.1, 7.1, 0, 62], [1.98, 2.0, 1.45, 30.9, 0.1, 7.0, 0, 62],
  [2.24, 2.35, 1.55, 13.35, 0.1, 1.2, 10.3, 36], [2.58, 2.1, 1.55, 13.0, 0.08, 1.22, 10.3, 36],
  [2.95, 0.6, 2.4, 28.5, 0, 6.4, 6, 60, 0.03], [3.35, -0.8, 2.3, 38.5, 0, 6.0, F(3.35), 60, -0.02], [3.8, 0.8, 2.4, F(3.8) + 12.5, -0.1, 5.0, F(3.8), 58, 0],
  [4.2, 4.0, 2.4, F(4.2) + 7.6, -0.7, 2.9, F(4.2) + 0.6, 56, 0.02], [4.6, 4.7, 2.3, F(4.6) + 6.4, -0.95, 2.75, F(4.6) + 1.35, 55, 0.02], [5.0, 4.75, 2.25, F(5.0) + 6.0, -1.0, 2.75, F(5.0) + 1.4, 54, 0.02], [5.4, 4.75, 2.25, F(5.4) + 5.95, -1.0, 2.75, F(5.4) + 1.4, 54, 0.02],
];
const track = (t: number, k: number) => {
  const n = KEYS.length, v = (i: number) => KEYS[i][k] ?? 0, T = (i: number) => KEYS[i][0]; let i = 0; while (i < n - 2 && t > T(i + 1)) i++;
  const d = (j: number) => (v(j + 1) - v(j)) / (T(j + 1) - T(j)), m = (j: number) => { if (j <= 0) return d(0); if (j >= n - 1) return d(n - 2); const a = d(j - 1), b = d(j); if (a * b <= 0) return 0; const h0 = T(j) - T(j - 1), h1 = T(j + 1) - T(j), w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); };
  const h = T(i + 1) - T(i), u = cl((t - T(i)) / h), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * v(i) + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * v(i + 1) + (u3 - u2) * h * m(i + 1);
};
export const camAt = (t: number) => { // the blast gives the lens one short shove, no more
  const k = t > BOOM ? 0.1 * Math.exp(-(t - BOOM) * 7) * Math.sin((t - BOOM) * 60) : 0; return {x: track(t, 1), y: track(t, 2) + k, z: track(t, 3), tx: track(t, 4), ty: track(t, 5) + k * 0.6, tz: track(t, 6), fov: track(t, 7), roll: track(t, 8)};
};
const Rig: React.FC<{t: number}> = ({t}) => { const {camera, size} = useThree(); useLayoutEffect(() => { const c = camera as THREE.PerspectiveCamera, k = camAt(t); c.fov = k.fov; c.near = 0.15; c.far = 420; c.aspect = size.width / size.height; c.position.set(k.x, k.y, k.z); c.up.set(0, 1, 0); c.lookAt(k.tx, k.ty, k.tz); c.rotateZ(k.roll); c.updateProjectionMatrix(); }); return null; };

// ---------- the tank gives way ----------
const h1 = (n: number) => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };
const bulge = (t: number) => (th: number, y: number) => { const w = sm(2.02, BOOM, t), a = Math.exp(-Math.pow(th / 0.62, 2)) * Math.sin(Math.PI * cl(y / TH, 0.03, 1)); return a * (0.62 * w + 0.07 * sm(1.74, 1.9, t) * Math.sin(t * 74 + y) * (0.4 + w)); };
const plateAt = (t: number): PlateAt => (i, j, th, y) => {
  const Y = new THREE.Vector3(0, 1, 0), b = bulge(t)(th, y), q = new THREE.Quaternion().setFromAxisAngle(Y, th), τ = t - BOOM, hit = Math.abs(th) < 1.25; const p = new THREE.Vector3(Math.sin(th) * (R + b), y, Math.cos(th) * (R + b));
  if (τ <= 0 || !hit) return {p, q}; if (i === COLS / 2 && j === 0) return null; // that one is the hero's ride
  const s = i * 17 + j * 5.3, v = 13 + 11 * h1(s), up = 4 + 9 * h1(s + 1) + j * 0.9, side = Math.sin(th) * (13 + 9 * h1(s + 5)) + (h1(s + 2) - 0.5) * 5; p.x += side * τ; p.z += Math.cos(th) * v * 0.62 * τ; p.y += up * τ - 8 * τ * τ; if (p.y < -2 || τ > 1.5) return null;
  q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((h1(s + 3) - 0.3) * 9 * τ, (h1(s + 4) - 0.5) * 7 * τ, (h1(s + 6) - 0.5) * 6 * τ))); return {p, q};
};

// ---------- the hero ----------
const STAND: Pose = {hip: [0, 1.28], lean: 0.05, handR: [-0.52, 1.08], handL: [0.74, 1.66], bendR: 0.8, footR: [-0.13, 0], footL: [0.34, 0], kneeR: -0.25, kneeL: -0.7};
const lp = (a: [number, number], b: [number, number], u: number): [number, number] => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
const BITE = 0.8, KNOCK = 2.27, BITE2 = 4.66;
type Act = {who: Who; pose: Pose; face: Face; held: Held[]; over?: 'L'};
function hero(t: number): Act {
  if (t < KNOCK) {
    const up = sm(0.42, 0.72, t) - sm(1.35, 1.6, t), bitten = t > BITE, chew = bitten && t < 2.0, k = Math.sin(t * 24), nod = chew ? 0.022 * k : 0, bend = Math.sin(t * 5) * 0.012, react = back((t - 2.02) / 0.12) * (t > 2.02 ? 1 : 0);
    const pose: Pose = {...STAND, hip: [0, 1.28 - 0.03 * up + bend], lean: mix(0.1, -0.03, up) - 0.08 * react, handL: lp(lp([0.76, 1.72 + bend], [0.86, 2.24 + nod], up), [0.9, 1.5], react), bendL: -1, handR: lp([-0.5, 1.06 + bend * 2], [-0.72, 1.75], react), head: {tilt: -0.06 * up + nod, dy: -nod * 0.6 + 0.06 * react, dx: 0.03 * up}, hat: {up: 0.1 * react}};
    const face: Face = react ? {eyes: 'ring', mouth: 'o', brow: 1, browUp: 1.2, dx: 0.02, look: [0.2, -0.6]} : t < 0.5 ? {eyes: 'lid', mouth: 'smirk', browUp: 0.5, dx: 0.08, look: [0.6, 0], blink: t > 0.24 && t < 0.31} : t < BITE ? {eyes: 'open', mouth: 'yum', browUp: 0.9, dx: 0.075, blush: true, look: [0.7, 0.5]} : {eyes: 'happy', mouth: chew ? 'chew' : 'smile', browUp: 0.8 + 0.2 * k, dx: 0.06, blush: true, cheek: 0.85 + 0.2 * k};
    const ang = mix(-0.06, Math.PI - 0.32, up); return {who: HERO, pose, face, held: [{side: 'L', ang: mix(ang, -0.5, react), draw: bread(t < 0.3 ? 0.5 + t : 0.85, bitten)}], over: up > 0.35 ? 'L' : undefined};
  }
  if (t < BOOM + 0.02) { const k = Math.sin(t * 70) * 0.018, w = sm(2.36, BOOM, t); // the cap is gone, the wall behind him swells
    return {who: HERO_BARE, pose: {...STAND, hip: [k, 1.26], lean: -0.07, handL: [0.88, 1.52], handR: [-0.72, 1.7 + k], head: {dy: 0.02, tilt: 0.02 + k}}, face: {eyes: 'ring', mouth: w > 0.4 ? 'O' : 'wobble', brow: 1, browUp: 1.2, dx: 0.0, look: [w > 0.4 ? 0.5 : 0, w > 0.4 ? -0.7 : -0.15], sweat: 0.3 + w}, held: [{side: 'L', ang: -0.5, draw: bread(0.85, true)}]}; }
  const land = 3.55; if (t < land) { const a = t * 22, s = Math.sin(a), c = Math.cos(a); return {who: HERO_BARE, pose: {hip: [0, 1.0], lean: 0.1 + 0.08 * s, handL: [0.92, 2.5 + 0.22 * s], handR: [-0.92, 2.45 - 0.22 * c], bendR: -1, bendL: 1, footR: [-0.62, 0.02 + 0.1 * s], footL: [0.62, 0.02 - 0.1 * s], kneeR: 1, kneeL: -1, toeR: 0.2, toeL: 0.2}, face: {eyes: 'ring', mouth: 'O', brow: 1, browUp: 1.3, dx: 0.02, look: [0, 0.5]}, held: [{side: 'L', ang: 1.2, draw: bread(0.85, true)}]}; }
  // the ride: low, sideways on the plate; the bread takes a dip from the wall of the wave, then goes home
  const sq = Math.exp(-(t - land) * 7) * Math.cos((t - land) * 22), sway = Math.sin(t * 7.5), dip = sm(3.95, 4.12, t) - sm(4.32, 4.52, t), up = sm(4.4, 4.62, t), bit = t > BITE2, chew = bit ? Math.sin(t * 24) : 0, cool = t > 3.86;
  const pose: Pose = {hip: [-0.06, 0.98 - 0.22 * sq + 0.02 * sway], lean: 0.14 + 0.04 * sway - 0.06 * up, handR: [-0.98, 1.72 + 0.08 * sway], bendR: -0.7, handL: lp(lp([0.98, 1.75], [1.18, 1.42], dip), [0.86, 1.92 + 0.02 * chew], up), bendL: -1, footR: [-0.52, 0], footL: [0.5, 0], kneeR: -1, kneeL: -1, head: {tilt: -0.1 + 0.015 * chew}, hat: {}};
  return {who: t > CAPON ? HERO : HERO_BARE, pose: {...pose, hat: {up: t > CAPON ? 0.09 * Math.exp(-(t - CAPON) * 12) * Math.cos((t - CAPON) * 30) : 0}}, face: !cool ? {eyes: 'ring', mouth: 'teeth', brow: 1, browUp: 1, dx: 0.05} : bit ? {eyes: 'happy', mouth: 'chew', cheek: 0.85 + 0.2 * chew, blush: true, browUp: 0.8, dx: 0.06} : t > 4.44 ? {eyes: 'open', mouth: 'yum', browUp: 0.9, dx: 0.075, blush: true, look: [0.7, 0.4]} : {eyes: 'lid', mouth: 'smirk', browUp: 0.5, dx: 0.08, look: [0.6, 0]},
    held: [{side: 'L', ang: mix(mix(0.2, -0.45, dip), Math.PI - 0.32, up), draw: bread(0.95, true)}], over: up > 0.35 ? 'L' : undefined};
}
const CAPON = 4.42;
/** the hero's plate: under his feet, up in an arc, then on the wall of the wave, sliding past the horse */
const RIDE_U = (t: number) => mix(-0.02, -0.13, sm(3.6, 4.6, t)), RIDE_F = 13.75 / 17;
const slope = (t: number) => { const u = RIDE_U(t), a = waveAt(u, RIDE_F - 0.02, t), b = waveAt(u, RIDE_F + 0.02, t); return Math.atan2(a[1] - b[1], b[2] - a[2]); };
const ridePos = (t: number): V3 => { const p = waveAt(RIDE_U(t), RIDE_F, t); return [p[0], p[1] + 0.35 + 0.1 * Math.sin(t * 7.5), p[2] + 0.95 + 0.75 * sm(4.05, 4.95, t)]; };
function platePos(t: number): {p: V3; e: V3} | null {
  if (t < BOOM) return null; const land = 3.55, u = cl((t - BOOM) / (land - BOOM)), A: V3 = [HP[0], 0.06, HP[2]], B = ridePos(Math.max(t, land));
  if (t < land) { const w = u * u * (3 - 2 * u) * 0.6 + u * 0.4, hB = ridePos(land); return {p: [mix(A[0], hB[0], w), mix(A[1], hB[1], u) + 4 * 6.4 * u * (1 - u), mix(A[2], hB[2], w)], e: [mix(0, 0.35, u) + 0.35 * Math.sin(u * 9), 0, 0.3 * Math.sin(u * 7)]}; }
  return {p: B, e: [0.42 * Math.min(1, slope(t)) + 0.05 * Math.sin(t * 7.5), 0, 0.1 * Math.sin(t * 6)]};
}
const Plate: React.FC<{t: number}> = ({t}) => {
  const g = useMemo(() => { const a = (Math.PI * 2) / COLS, w = 2 * R * Math.sin(a / 2) * 0.86, h = (TH / ROWS) * 0.86, g = new THREE.BoxGeometry(w, 0.1, h, 10, 1, 1), p = g.attributes.position, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, z = p.getZ(i) / h; p.setY(i, p.getY(i) + 0.55 * x * x - 0.02); uv.setXY(i, (COLS / 2 + 0.5 + x) / COLS, (0.5 - z) / ROWS); } g.computeVertexNormals(); return g; }, []);
  const k = platePos(t); if (!k) return null; return <mesh geometry={g} material={tankMat()} position={k.p} rotation={[k.e[0], 0.0, k.e[2]]} castShadow receiveShadow />;
};
const HP: V3 = [0.1, 0.035, 10.35];
const BOX = {x0: -1.75, x1: 1.75, y0: -0.35, y1: 4.1};
const Hero: React.FC<{t: number}> = ({t}) => {
  const a = hero(t), k = platePos(t), p: V3 = k ? [k.p[0], k.p[1] + 0.1, k.p[2]] : HP; const ride = t > 3.6; // he turns to the left with the wave
  return <Card pos={p} s={S * mix(1, 1.5, sm(3.0, 3.9, t))} box={BOX} flip={ride} roll={ride ? 0.05 * Math.sin(t * 7.5) : t > BOOM ? 0.25 * Math.sin((t - BOOM) * 6) : 0} draw={(c) => { drawToon(c, a.who, a.pose, a.face, a.held); if (a.over) drawArmOver(c, a.who, a.pose, a.over, a.held); }} order={5} />;
};
/** the cap: knocked off by a rivet, a long flight, back on his head when it is all over */
const Cap: React.FC<{t: number}> = ({t}) => {
  if (t < KNOCK || t > CAPON) return null; const u = (t - KNOCK) / (CAPON - KNOCK), τ = t - KNOCK; let p: V3;
  if (t < BOOM + 0.1) p = [HP[0] - 0.9 * τ, 1.62 + 3.2 * τ - 3.6 * τ * τ, HP[2] + 0.12]; else { const h = platePos(Math.max(t, BOOM + 0.01))!.p, w = sm(BOOM, BOOM + 0.5, t); p = [mix(-0.3, h[0] + 0.15, w) - 1.6 * Math.sin(Math.PI * u), mix(2.2, h[1] + 1.95, w) + 5.2 * Math.sin(Math.PI * cl((t - BOOM) / (CAPON - BOOM))), mix(10.5, h[2] + 0.2, w)]; }
  return <Card pos={p} s={S * mix(1.05, 1.5, sm(3.0, 3.9, t))} box={{x0: -0.8, x1: 0.8, y0: -0.7, y1: 0.7}} roll={-τ * 7 * (1 - sm(0.75, 1, u)) } flip={t > 3.6} order={6} draw={(c) => { c.translate(0, 0.38); HERO_CAP(c); }} />;
};
/** glint, speed lines: the drawn accents */
const star = (c: C2, r: number, col = '#fff') => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, q = i % 2 ? r * 0.26 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 0.04; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); };
const Accents: React.FC<{t: number}> = ({t}) => {
  const k = t - KNOCK, L: React.ReactNode[] = []; const B = {x0: -1.6, x1: 1.6, y0: -1.6, y1: 1.6};
  if (k > -0.14 && k < 0) L.push(<Card key="r" pos={[mix(1.3, 0.25, (k + 0.14) / 0.14), mix(2.5, 1.75, (k + 0.14) / 0.14), 10.45]} s={0.5} box={{x0: -0.4, x1: 0.4, y0: -0.4, y1: 0.4}} shadow={false} order={8} draw={(c) => { shape(c, () => c.arc(0, 0, 0.12, 0, 7), '#5cc4ba', 0.045); c.beginPath(); c.arc(-0.04, -0.04, 0.035, 0, 7); c.fillStyle = '#fff'; c.fill(); }} />);
  if (k >= 0 && k < 0.165) L.push(<Card key="s" pos={[0.22, 1.8, 10.5]} s={0.5} box={B} shadow={false} order={9} roll={k * 3} draw={(c) => { star(c, 0.56 * Math.sin(Math.PI * cl(0.25 + k * 3.7)), '#fff6c8'); for (let i = 0; i < 6; i++) { const a = -Math.PI + i * 0.63, q = 0.75 + k * 3.4; line(c, [[Math.cos(a) * q, Math.sin(a) * q], [Math.cos(a) * (q + 0.2), Math.sin(a) * (q + 0.2)]], 0.05); } }} />);
  if (t >= BITE && t < BITE + 0.16) L.push(<Card key="c" pos={[0.32, 1.08, 10.2]} s={0.5} box={B} shadow={false} order={9} draw={(c) => { const q = t - BITE; for (let i = 0; i < 7; i++) { const a = -2.7 + i * 0.75, r = 0.2 + q * 2.6; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r * 0.8 + 22 * q * q); shape(c, () => c.arc(0, 0, 0.03 + 0.016 * h1(i), 0, 7), '#f0b45c', 0.02); c.restore(); } }} />);
  return <>{L}</>;
};

// ---------- the neighbours ----------
const People: React.FC<{t: number}> = ({t}) => {
  const B = {x0: -1.6, x1: 1.6, y0: -0.3, y1: 4.2}, ring = t > 1.95, scare: Face = {eyes: 'ring', mouth: 'O', brow: 1, browUp: 1.2, dx: 0.02, sweat: t};
  if (t < BOOM + 0.05) { const j = (k: number) => (ring ? Math.max(0, Math.sin((t - 1.95) * 16 + k)) * 0.12 : 0), idle = Math.sin(t * 6) * 0.015; const P: {w: Who; p: V3; f?: boolean; pose: Pose; face: Face; held?: Held[]}[] = [
    {w: DOCKER, p: [-4.55, 0, 10.45], pose: {...STAND, hip: [0, 1.28 + idle], lean: -0.09, handL: [0.72, 1.36], handR: [0.5, 1.5], bendR: 1, footR: [-0.3, 0], footL: [0.26, 0]}, face: {eyes: 'open', mouth: 'smile', dx: 0.06, browUp: 0.6}, held: [{side: 'L', ang: 0, draw: bucket(1)}]},
    {w: LADY, p: [3.7, 0, 10.0], f: true, pose: {...STAND, lean: 0.1, handL: [0.88, 1.92 + idle], handR: [-0.42, 1.1]}, face: {eyes: 'happy', mouth: 'smile', dx: 0.06, browUp: 0.8, blush: true}, held: [{side: 'L', ang: 0, draw: jar}]},
    {w: COP, p: [3.9, 0, 17.8], f: true, pose: {...STAND, hip: [0, 1.28 - idle], lean: -0.04, handL: [0.12, 1.56], handR: [-0.1, 1.62], bendR: 0.9, bendL: -0.9, footR: [-0.26, 0], footL: [0.26, 0], kneeR: -0.2, kneeL: 0.2}, face: {eyes: 'lid', mouth: 'line', brow: -0.6, dx: 0.06}},
    {w: BANKER, p: [-2.1, 0, 15.6], pose: {...STAND, lean: -0.1, handL: [0.95, 2.5 + idle * 2], bendL: -0.6, handR: [-0.46, 1.1], head: {tilt: -0.12}}, face: {eyes: 'side', mouth: 'smirk', brow: -0.3, dx: 0.07}}];
    return <>{P.map((q, i) => <Card key={i} pos={[q.p[0], j(i), q.p[2]]} s={S} box={B} flip={q.f} draw={(c) => drawToon(c, q.w, ring ? {...q.pose, handL: [0.85, 1.9], handR: [-0.85, 1.9]} : q.pose, ring ? scare : q.face, ring ? [] : q.held ?? [])} />)}</>; }
  // safe on the roofs, hands on their heads
  const Q: [Who, number, number][] = [[LADY, 0, 1.6], [DOCKER, 0, -1.4], [COP, 6, 0.6], [BANKER, 2, 1.2], [LADY, 8, -0.8], [DOCKER, 8, 1.4]];
  return <>{Q.map(([w, hi, dz], i) => { const h = HOUSES[hi], a = t * 11 + i * 1.7; return <Card key={i} pos={[h.side * (STREET + 0.75), roofY(h) + 0.5 + 0.12 * Math.abs(Math.sin(a)), h.z + dz]} s={S * 1.15} box={B} flip={h.side === 1} draw={(c) => drawToon(c, w, {...STAND, handL: [0.62, 2.62 + 0.1 * Math.sin(a)], handR: [-0.62, 2.62 - 0.1 * Math.sin(a)], bendL: 1, bendR: -1}, {...scare, look: [0.4, 0.8], sweat: undefined})} />; })}</>;
};
const horseZ = (t: number) => { const u = Math.max(0, t - 3.0); return t < 4.0 ? mix(25.0, F(4) + 2.1, Math.pow(cl(u), 1.35)) : F(t) + 2.1 - 0.35 * sm(4.0, 4.95, t); };
const Horse: React.FC<{t: number}> = ({t}) => { if (t < 2.9) return null; const z = horseZ(t); return <Card pos={[mix(0.15, -0.75, sm(3.75, 4.5, t)), 0, z]} s={0.6} box={{x0: -2.9, x1: 3.3, y0: -0.35, y1: 4.9}} flip roll={0} draw={(c) => drawHorse(c, t * 2.7, {scare: 1, sweat: t * 2.2, look: t > 4.35 ? 0.0 : -0.06})} order={4} />; };

/** dust off the hooves: a low drawn trail behind the tail, each puff shrinks as it is left behind */
const Dust: React.FC<{t: number}> = ({t}) => { if (t < 3.1) return null; const L: React.ReactNode[] = [], st = 0.09, n0 = Math.floor(t / st), side = sm(3.75, 4.5, t);
  for (let n = n0; n > n0 - 5; n--) { const e = t - n * st; if (n * st < 3.05 || e > 0.4) continue; const u = e / 0.4, r = (0.3 + 0.14 * h1(n)) * Math.sin(Math.PI * Math.min(1, 0.32 + 0.68 * u)), off = 1.35 + 2.3 * u; L.push(<Card key={n} pos={[mix(0.15, -0.75, side) + off * (1 - side), 0.02 + 0.22 * u, horseZ(t) - off * side - 0.05 * (n % 3)]} s={0.62} box={{x0: -1.0, x1: 1.0, y0: -0.2, y1: 1.3}} shadow={false} order={3} draw={(c) => { const P: [number, number, number][] = [[-0.34, -r * 0.6, r * 0.7], [0.02, -r * 0.9, r], [0.38, -r * 0.55, r * 0.62]]; for (const g of [0.05, 0]) for (const [x, y, q] of P) { c.beginPath(); c.arc(x, y, q + g, 0, 7); c.fillStyle = g ? INK : '#fff6ea'; c.fill(); } }} />); }
  return <>{L}</>; };

// ---------- light ----------
const SUN = new THREE.Vector3(0.3, 0.76, 0.58).normalize();
/** `box` overrides the shadow box (half size, centre) and may turn the sun for a shot with its own camera */
export const Lights: React.FC<{t: number; box?: {half: number; c: V3; sun?: V3}}> = ({t, box}) => {
  const {scene, gl} = useThree(), k = camAt(t), sun = useMemo(() => { const l = new THREE.DirectionalLight('#fff0d2', 3.5); l.castShadow = true; l.shadow.mapSize.set(3072, 3072); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.radius = 2.2; l.shadow.camera.near = 1; l.shadow.camera.far = 160; return l; }, []);
  useLayoutEffect(() => { // a small painted studio for the gloss: blue sky, bright cloud panels, warm street
    const s = new THREE.Scene(), add = (m: THREE.Mesh) => s.add(m), M = (c: string, i: number) => new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide});
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d; void main(){float h=normalize(d).y; vec3 c=mix(vec3(.95,.86,.72),vec3(.30,.55,.95),smoothstep(-.02,.5,h)); c=mix(c,vec3(.42,.32,.36),smoothstep(.02,-.25,h)); gl_FragColor=vec4(c,1.);}'})); add(dome);
    for (const [x, y, z, w, h, i] of [[10, 22, 22, 26, 7, 5], [-22, 18, 14, 14, 6, 3], [22, 12, -8, 7, 14, 3], [-8, 30, -4, 20, 8, 3]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M('#ffffff', i)); m.position.set(x, y, z); m.lookAt(0, 0, 0); add(m); }
    const pm = new THREE.PMREMGenerator(gl), rt = pm.fromScene(s, 0.015); scene.environment = rt.texture; scene.environmentIntensity = 0.42; scene.fog = new THREE.Fog('#b9dcee', 46, 230); return () => { rt.dispose(); pm.dispose(); };
  }, [scene, gl]);
  // the shadow box follows what the lens looks at; its size follows the distance; snapped so the edges do not swim
  const near = Math.hypot(k.x - k.tx, k.z - k.tz) < 6, half = box ? box.half : near ? 7 : 31, cz = near ? 10.2 : cl((k.z + k.tz) / 2 + 1, 12, 46), c = box ? new THREE.Vector3(...box.c) : new THREE.Vector3(0, near ? 2 : 4, Math.round(cz * 2) / 2);
  useLayoutEffect(() => { sun.position.copy(c).addScaledVector(box?.sun ? new THREE.Vector3(...box.sun).normalize() : SUN, 70); sun.target.position.copy(c); sun.target.updateMatrixWorld(); const q = sun.shadow.camera; q.left = q.bottom = -half; q.right = q.top = half; q.updateProjectionMatrix(); });
  return <><primitive object={sun} /><primitive object={sun.target} /><hemisphereLight args={['#a9c4ff', '#d59a86', 1.8]} /><ambientLight color="#8f86ff" intensity={0.32} /></>;
};

const World: React.FC<{t: number; px: number}> = ({t, px}) => {
  const k = camAt(t), lens = useMemo(() => ({pxPerRad: 960 / Math.tan((k.fov * Math.PI) / 360), px: px * 1.25}), [k.fov, px]), B = bulge(t), inHand = t < 0.47;
  return (
    <CamP.Provider value={[k.x, k.y, k.z]}><Lens.Provider value={lens}>
      <Rig t={t} /><Lights t={t} /><Sky /><Clouds t={t} /><Ground /><Bunting t={t} />
      <Tank at={plateAt(t)} open={t > BOOM} /><Core t={t} /><StreetProps t={t} front={t > BOOM ? frontZ(t) : -99} ride={(x, h) => waveAt((x / STREET) * 0.86, (13.5 + h * 1.5) / 17, t)} />
      <Leaks t={t} bulge={B} catchY={inHand ? 0.93 : null} /><Wave t={t} /><Drops t={t} tail={t > 3.55 ? platePos(t)!.p : null} /><Dust t={t} />
      <People t={t} /><Horse t={t} /><Plate t={t} /><Hero t={t} /><Cap t={t} /><Accents t={t} />
      <LookPost px={1.25 * px} />
    </Lens.Provider></CamP.Provider>
  );
};

// ---------- captions: heavy white, thick ink, one or two words, no movement ----------
const CAPS: [number, string][] = [[0, 'هذا كان'], [0.41, 'يغمّس خبزه'], [1.04, 'من خزّان'], [1.52, 'دبس'], [1.76, 'يسرّب'], [2.1, 'وفجأة'], [2.64, 'انفجر!'], [3.18, 'وطلع'], [3.54, 'طوفان'], [4.06, 'أسرع'], [4.47, 'من الحصان!']];
const Caption: React.FC<{t: number}> = ({t}) => { const w = [...CAPS].reverse().find((k) => t >= k[0] - 0.001); if (!w) return null; const st: React.CSSProperties = {position: 'absolute', left: 0, right: 0, top: 1350, transform: 'translateY(-50%)', textAlign: 'center', direction: 'rtl', fontFamily: 'Cairo', fontWeight: 900, fontSize: 68, lineHeight: 1.3};
  return <><div style={{...st, color: '#000', WebkitTextStroke: '16px #000', paintOrder: 'stroke fill', filter: 'drop-shadow(0 6px 6px rgba(0,0,0,0.45))'}}>{w[1]}</div><div style={{...st, color: '#fff'}}>{w[1]}</div></>; };

export const MolassesScene: React.FC<{atFrame?: number; noCaps?: boolean; ss?: number; sound?: boolean}> = ({atFrame, noCaps = false, ss = 1, sound = true}) => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig(), t = (atFrame ?? f) / MOL_FPS, [ok, setOk] = useState(false), [hold] = useState(() => delayRender('Cairo'));
  useLayoutEffect(() => { const face = new FontFace('Cairo', `url(${staticFile('fonts/Cairo-Google.ttf')})`, {weight: '200 1000'}); face.load().then(() => { document.fonts.add(face); setOk(true); continueRender(hold); }); }, [hold]);
  if (!ok) return null; const px = typeof window === 'undefined' ? 1 : window.devicePixelRatio * ss;
  return (
    <AbsoluteFill style={{backgroundColor: '#8cc8ee'}}>
      <ThreeCanvas width={width} height={height} dpr={px} shadows="soft" gl={{antialias: false, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 2, 12]}}><World t={t} px={px} /></ThreeCanvas>
      {!noCaps && <Caption t={t} />}
      {sound && <Audio src={staticFile('ep_molasses/mix.wav')} />}
    </AbsoluteFill>
  );
};
