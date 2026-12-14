import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Html5Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CamRig, Cam, Post, CloudField} from './three/common';
import {Real} from './scenes/crumple/real';
import {Captions, CapLine} from './components/Captions';
import {clamp, lerp} from './lib/anim';
import {CamPos, Fig} from './scenes/crumple/card';
import {Face, LOOKS, Look, Pose, REST, handAt} from './scenes/crumple/fig';
import {texReady} from './scenes/crumple/office';
import {ready34} from './scenes/bridge/real34';
import {
  BED, BOLT, BankSlopes, Barrier, City, HALF, Land, MDECK, MHALF, MX, NewBridge, NewDeck, OldBridge, OldDeck, SWING_PIVOT, Sky34, Splash, Swing,
  Meadow, Town1831, V3, groundY, newDeckX, newDeckY, oldDeckY, swingSeat, useGround,
} from './scenes/bridge/world';
import caps from './captions/ep34_bridge.words.json';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/*
 * حلقة 34 — ليش الجنود بيكسروا خطوتهم عالجسور (ستايل Rick's Clips)
 * نفس تصميم حلقة 33: شخصيات 2D مسطّحة بخط حبر جوّا عالم 3D بخامات حقيقية.
 * الفرق: لقطة وحدة من أول الحلقة لآخرها. الكاميرا بتنزل من فوق، بتقرّب عالمشهد، بترجع لورا وبتطير للمشهد اللي بعده بدون ولا قطع.
 *
 * التوقيت كله مربوط بسطور الكابشن (captions/ep34_bridge.words.json): bs(i) = بداية السطر i، be(i) = نهايته.
 * هلأ التوقيت تقديري (tools/ep34_estimate_caps.py). لما يجي الصوت الحقيقي:
 *   1. حط الصوت بـ public/ep34_bridge/vo.wav وخلّي HAS_VO = true
 *   2. python -I tools/transcribe.py ... ثم python -I tools/align.py studio/src/captions/ep34_bridge.lines.json whisper.json studio/src/captions/ep34_bridge.words.json --free
 * وكل المشاهد والكاميرا بتمشي مع الصوت لحالها.
 */
export const BR_FPS = 30;
export const HAS_VO = false;
const LINES = caps as unknown as CapLine[];
export const BRIDGE_DUR = LINES[LINES.length - 1].e + 0.9;
export const BRIDGE_FRAMES = Math.ceil(BRIDGE_DUR * BR_FPS);
const bs = (i: number) => LINES[i].s;
const be = (i: number) => LINES[i].e;

const ez = (x: number) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** smooth value through [time, value] keys (eased between each pair) */
const env = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], ez((t - k[i][0]) / (k[i + 1][0] - k[i][0])));
  return k[k.length - 1][1];
};

// ---------------- beats ----------------
const BREAK = bs(14) + 0.6; // «برغي»: the bolt goes
const SPLASH = BREAK + 0.62;
const LONDON = bs(18) + 0.9; // the camera is over the clouds: the old world hands over to today
const STEP = 0.6; // one footfall every 0.6 s, the bridge's own bounce (same rhythm: that is the whole story)

// ---------------- the old bridge over time ----------------
const AMP: [number, number][] = [
  [bs(2) + 0.2, 0], [bs(3) + 0.5, 0.05], [bs(4), 0.07], [bs(7), 0.1], [be(7), 0.2], [bs(10) + 0.3, 0.22], // in step: every footfall adds
  [be(10), 0.08], [be(11), 0.05], // out of step: one step adds, the next takes away
  [bs(12) + 0.4, 0.14], [bs(13), 0.2], [be(13), 0.4], [BREAK, 0.48],
];
/** how far out of step the soldiers are (only while the narrator imagines it) */
const outOfStep = (t: number) => seg(t, bs(10) - 0.1, bs(10) + 0.6) * (1 - seg(t, bs(12) - 0.2, bs(12) + 0.4));
function oldDeck(t: number): OldDeck {
  const A = env(AMP, t);
  // out of step: the footfalls stop adding up, so the bounce loses its steady beat as well as its size
  const osc = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / STEP);
  const drop = ez(seg(t, BREAK + 0.08, SPLASH)) + 0.06 * Math.sin(seg(t, SPLASH, SPLASH + 0.6) * Math.PI) * -1;
  return {A: t > BREAK + 0.08 ? A * (1 - seg(t, BREAK, SPLASH)) : A, osc, drop: clamp(drop, 0, 1.04)};
}

// ---------------- the soldiers (1831) ----------------
const COLS = [-1, 0, 1], ROWS = 6, ROW_GAP = 1.3, COL_GAP = 1.15;
/** the head of the column walks the road at about 1 m/s and keeps that pace over the bridge */
const FRONT: [number, number][] = [[0, 21], [bs(2), 16.8], [BREAK, -10.6]];
const frontZ = (t: number) => {
  if (t <= FRONT[0][0]) return FRONT[0][1];
  for (let i = 0; i < FRONT.length - 1; i++) if (t < FRONT[i + 1][0]) return lerp(FRONT[i][1], FRONT[i + 1][1], (t - FRONT[i][0]) / (FRONT[i + 1][0] - FRONT[i][0]));
  return FRONT[FRONT.length - 1][1];
};
const SOLDIER: Look = {
  shirt: '#2f4f3a', shirtDk: '#22392b', legs: '#2b2e38', shoe: '#17141a', hair: 'side', hairCol: '#3a2a1e',
  hat: 'shako', hatCol: '#1e1d24', band: '#c9a24a', suspenders: '#f1ece0', sleeves: 'long',
};
const STACHES: Look['stache'][] = [undefined, 'walrus', undefined, 'handlebar', 'chevron', undefined, 'toothbrush', 'bushy'];
const MARKS: Look['marks'][] = [[], ['sideburns'], ['freckles'], ['bags'], ['stubble'], ['bigbrows'], ['nose'], ['mole'], ['wrinkles']];
const soldierLook = (i: number): Look => ({...SOLDIER, stache: STACHES[i % STACHES.length], mustache: ['#2a1f1c', '#6b4a2a', '#3a2a1e'][i % 3],
  marks: MARKS[(i * 5) % MARKS.length], hairCol: ['#3a2a1e', '#2a1f1c', '#1d1718', '#4a3424'][(i * 3) % 4]});

/** blinks: 2-frame closures every few seconds, only over open eyes */
const blink = (f: Face, t: number, seed: number): Face => {
  const per = 2.3 + ((seed * 0.618) % 1) * 1.9;
  return (t + seed * 1.37) % per < 0.07 && ['open', 'lid', 'smug', 'down', 'angry'].includes(f.eyes) ? {...f, eyes: 'blink'} : f;
};
/** which way a walking card shows: front, profile or back, from where the camera is */
function facing(cp: V3, p: V3, dir: [number, number] | null): {side: number; back: boolean} {
  if (!dir) return {side: 0, back: false};
  const vx = cp[0] - p[0], vz = cp[2] - p[2], l = Math.hypot(vx, vz) || 1;
  const v = [vx / l, vz / l];
  const toward = dir[0] * v[0] + dir[1] * v[1]; // 1 = walking at the camera
  // screen-right on the ground is (v.z, -v.x); + side = facing screen-right
  const r2 = dir[0] * v[1] - dir[1] * v[0];
  return {side: clamp(r2 * 1.1, -1, 1), back: toward < -0.45};
}
const walkPose = (ph: number, stride: number, base: Pose, swingL = true, swingR = true): Pose => ({
  ...base, walk: ph, stride,
  bob: (base.bob ?? 0) + 0.024 * Math.abs(Math.sin(ph)) * stride,
  tilt: base.tilt + 0.03 * Math.sin(ph) * stride,
  L: swingL ? {a1: base.L.a1 + 0.24 * Math.sin(ph) * stride, a2: base.L.a2} : base.L,
  R: swingR ? {a1: base.R.a1 - 0.24 * Math.sin(ph) * stride, a2: base.R.a2} : base.R,
});
/** the musket on the right shoulder, drawn in the figure style on the card after the figure */
const PPM = 480, CW = 1.5, CH = 2.5;
const cx = (x: number) => (x + CW / 2) * PPM, cy = (y: number) => (CH - 0.05 - y) * PPM;
const musket = (p: Pose) => (c: CanvasRenderingContext2D) => {
  const h = handAt(1, p.R, p);
  const sq = p.side ?? 0;
  const x0 = h.hx - 0.02 - 0.05 * sq, y0 = h.hy - 0.16, x1 = h.hx + 0.1 + 0.04 * sq, y1 = h.hy + 0.92;
  c.save(); c.lineCap = 'round';
  c.strokeStyle = '#221a20'; c.lineWidth = 0.05 * PPM; c.beginPath(); c.moveTo(cx(x0), cy(y0)); c.lineTo(cx(x1), cy(y1)); c.stroke();
  c.strokeStyle = '#7a4a26'; c.lineWidth = 0.028 * PPM; c.beginPath(); c.moveTo(cx(x0), cy(y0)); c.lineTo(cx(lerp(x0, x1, 0.55)), cy(lerp(y0, y1, 0.55))); c.stroke();
  c.strokeStyle = '#9aa3ad'; c.lineWidth = 0.016 * PPM; c.beginPath(); c.moveTo(cx(lerp(x0, x1, 0.55)), cy(lerp(y0, y1, 0.55))); c.lineTo(cx(x1), cy(y1)); c.stroke();
  c.strokeStyle = '#d8dee4'; c.lineWidth = 0.008 * PPM; c.beginPath(); c.moveTo(cx(x1), cy(y1)); c.lineTo(cx(x1 + 0.03), cy(y1 + 0.18)); c.stroke();
  c.restore();
};
const CARRY: Pose = {...REST, R: {a1: 0.15, a2: 2.5}, L: {a1: 0.2, a2: 0.1}};

/** nudge: metres to slide the card toward the camera (a flat card on a seat must sit in front of the board, not through it) */
type Who = {pos: V3; pose: Pose; face: Face; look: Look; dir: [number, number] | null; scale?: number; gun?: boolean; nudge?: number};
function soldiers(t: number, d: OldDeck): Who[] {
  const out: Who[] = [];
  const out0 = outOfStep(t);
  ROWS && COLS.forEach((c, ci) => {
    for (let r = 0; r < ROWS; r++) {
      const i = r * 3 + ci, seed = i + 1;
      const look = soldierLook(i);
      const off = (hsh(seed) - 0.5) * 2 * Math.PI * 0.9 * out0; // each on his own beat
      const ph = (2 * Math.PI * t) / (STEP * 2) + off;
      const x0 = c * COL_GAP + (hsh(seed * 3) - 0.5) * 0.12;
      let pos: V3, pose: Pose, face: Face, dir: [number, number] | null = [0, -1];
      const zb = frontZ(BREAK) + r * ROW_GAP;
      if (t < BREAK) {
        const z = frontZ(t) + r * ROW_GAP;
        const onDeck = z < HALF && z > -HALF;
        const y = onDeck ? oldDeckY(z, d) : 0;
        const stomp = seg(t, bs(13), bs(13) + 0.5);
        const fun = seg(t, bs(13) - 0.2, bs(13) + 0.3);
        const base: Pose = {...CARRY, lean: -0.02, bob: -0.03 * stomp * Math.max(0, Math.sin(ph * 2)), squash: 1 - 0.04 * stomp * Math.max(0, Math.sin(ph * 2)), tilt: 0};
        pose = walkPose(ph, 1, base, true, false);
        face = blink(fun > 0.5 ? {eyes: (i % 3 === 0 ? 'closed' : 'lid'), mouth: i % 2 ? 'grin' : 'laugh', brow: 0.4} : out0 > 0.5 ? {eyes: 'lid', mouth: 'line', brow: 0.2, look: (hsh(seed * 7) - 0.5)} : {eyes: 'lid', mouth: 'line', brow: 0.1}, t, seed);
        // a step-shaped shudder in the deck goes through the figures as a small drop on each footfall
        pos = [x0, y, z];
      } else {
        const kF = ez(seg(t, BREAK + 0.05, SPLASH + 0.25));
        const land = Math.max(-13.4 + ci * 0.35, zb - 3.6 - r * 0.15);
        let z = lerp(zb, land, kF);
        let x = x0 * (1 + 0.25 * kF);
        // climbing out: walk to the south bank once the narrator says they lived
        const w0 = bs(16) + 0.4 + hsh(seed * 5) * 0.6, w1 = be(17) + 1.2 + hsh(seed * 9) * 1.2;
        const kW = seg(t, w0, w1);
        const zEnd = -17.4 - r * 0.7 - hsh(seed * 2);
        if (kW > 0) { z = lerp(land, zEnd, kW); x = lerp(x, x0 * 1.6, kW); }
        const yDeck = z > -HALF ? oldDeckY(z, d) : -9;
        // sliding down the broken deck, then standing on the river bed with the water at their knees
        const y = lerp(Math.max(groundY(z), yDeck, BED), groundY(z), seg(t, SPLASH - 0.1, SPLASH + 0.35));
        const falling = t < SPLASH + 0.5;
        const walking = kW > 0 && kW < 1;
        const wph = ((t - w0) / 0.95) * 2 * Math.PI;
        if (falling) {
          dir = null;
          const wob = Math.sin(t * 13 + seed) * 0.12;
          pose = {...REST, L: {a1: 2.4 + wob, a2: 0.3}, R: {a1: 2.5 - wob, a2: 0.4}, lean: (hsh(seed) - 0.5) * 0.5 * kF, tilt: (hsh(seed * 4) - 0.5) * 0.6 * kF + wob * 0.3, bob: 0.04 * Math.sin(t * 20 + seed), stance: 0.4};
          face = {eyes: 'ring', mouth: 'o', brow: 1, sweat: 1};
        } else {
          const relief = seg(t, be(16), be(16) + 0.5);
          const shake = t < be(16) ? 0.03 * Math.sin(t * 30 + seed) : 0;
          pose = walking ? walkPose(wph, 0.8, {...REST, L: {a1: 0.3, a2: 0.2}, R: {a1: 0.3, a2: 0.2}, tilt: 0, lean: 0.04}) : {...REST, stance: 0.3, tilt: shake, L: {a1: 0.25 + 0.4 * (1 - relief), a2: 0.4}, R: {a1: 0.25 + 0.4 * (1 - relief), a2: 0.4}};
          face = blink(relief > 0.5 ? {eyes: i % 4 === 0 ? 'closed' : 'lid', mouth: i % 3 === 0 ? 'grin' : 'smile', brow: 0.4} : {eyes: 'open', mouth: 'frown', brow: 0.7, sweat: 0.6}, t, seed);
          dir = walking ? [0, -1] : null;
        }
        pos = [x, y, z];
      }
      out.push({pos, pose, face, look, dir, gun: t < BREAK});
    }
  });
  return out;
}

// ---------------- the swing ----------------
const SW0 = bs(8) - 0.6, SW_T = 1.55;
/** a push every swing, at the back of the arc: the swing goes higher each time (the same trick as the soldiers' steps) */
const swingAmp = (t: number) => {
  const n = (t - SW0) / SW_T;
  if (n < 0) return 0.32;
  const k = Math.floor(n), f = n - k;
  return Math.min(1.0, 0.32 + 0.2 * k + 0.2 * ez(seg(f, 0, 0.25)));
};
const swingTheta = (t: number) => -swingAmp(t) * Math.cos(((t - SW0) / SW_T) * 2 * Math.PI);
const KID: Look = {shirt: '#d8442e', shirtDk: '#a82f20', legs: '#4a3a2c', hair: 'pomp', hairCol: '#8a5228', marks: ['freckles'], shoe: '#2b1f1a'};
const DAD: Look = {shirt: '#e3d8bf', shirtDk: '#bfb398', legs: '#5a4636', hair: 'side', hairCol: '#6b4a2a', vest: '#6a3e26', vestDk: '#4a2a18', sleeves: 'long', hat: 'cap', hatCol: '#4a4038', stache: 'walrus', mustache: '#5a3a22', shoe: '#2b1f1a'};
function swingCast(t: number): Who[] {
  const th = swingTheta(t), seat = swingSeat(th);
  const hi = Math.abs(th) > 0.7;
  // sitting on the board (hip seated at 0.48 card m, x0.72), both hands up on the ropes, legs swinging with the arc
  // he faces the way the swing goes (+x, away from his dad), so the camera sees him side-on: thighs along the seat,
  // knees bent, shins down; legs straighten out on the forward swing and tuck under on the way back, like a real kid pumping
  const kick = clamp(th / (0.7 * Math.max(swingAmp(t), 0.35)), -1, 1) * 0.9;
  const kid: Who = {pos: [seat[0] - 0.02, seat[1] + 0.025 - 0.48 * 0.72, seat[2]], scale: 0.72, look: KID, dir: [1, 0], nudge: 0.5,
    pose: {...REST, sit: 1, kick, L: {a1: 2.45, a2: 0.35}, R: {a1: 2.45, a2: 0.35}, stance: 0.1, lean: -th * 0.25, tilt: -th * 0.3},
    face: blink({eyes: hi ? 'closed' : 'open', mouth: hi ? 'laugh' : 'grin', brow: 0.5}, t, 61)};
  // the push lands as the board comes back to him
  const ph = (((t - SW0) / SW_T) % 1 + 1) % 1;
  const push = Math.exp(-Math.pow((ph - 0.02) / 0.09, 2)) + Math.exp(-Math.pow((ph - 1.02) / 0.09, 2));
  const dad: Who = {pos: [SWING_PIVOT[0] - 3.0, 0, SWING_PIVOT[2] + 0.6], look: DAD, dir: null,
    pose: {...REST, stance: 0.4, lean: 0.1 * push, L: {a1: 1.15 + 0.35 * push, a2: -0.15}, R: {a1: 1.15 + 0.35 * push, a2: -0.15}, tilt: 0.05 * push},
    face: blink({eyes: 'lid', mouth: 'smile', brow: 0.3, look: 0.5}, t, 62)};
  return [dad, kid];
}

// ---------------- today: the footbridge, the crowd, the platoon ----------------
const SWAY: [number, number][] = [[bs(18), 0], [bs(22), 0.03], [be(23), 0.07], [bs(24), 0.09], [be(25), 0.24], [be(26), 0.4], [bs(27) + 0.3, 0.4], [bs(27) + 1.2, 0]];
const syncK = (t: number) => ez(seg(t, bs(24) + 0.2, be(25) - 0.3));
const SWAY_T = 1.0; // the bridge sways about once a second, each footfall pushes it sideways
export function newDeck(t: number): NewDeck {
  return {S: env(SWAY, t), ph: (2 * Math.PI * t) / SWAY_T, closed: seg(t, bs(27) + 0.4, bs(27) + 0.9) * (1 - seg(t, bs(30) - 0.6, bs(30) - 0.2)), dampers: seg(t, bs(28) + 0.5, be(29) - 0.2)};
}
const SHIRTS = [['#e8b04a', '#c48a2e'], ['#56b7a0', '#3a8a78'], ['#3a6fb0', '#2a5288'], ['#c9423a', '#93281f'], ['#8a6fc0', '#6a4f9a'], ['#f2f3f4', '#c9d2de'], ['#5e8a3c', '#466a2c'], ['#e07a9a', '#b85a78'], ['#3a3f4a', '#262a33']];
const HAIRS: Look['hair'][] = ['side', 'pomp', 'bald', 'side', 'none'];
const crowdLook = (i: number): Look => {
  const [a, b] = SHIRTS[(i * 7) % SHIRTS.length];
  return {shirt: a, shirtDk: b, legs: ['#3b4252', '#5b4636', '#2c2f3a', '#7a6a58'][i % 4], hair: HAIRS[i % HAIRS.length], hairCol: ['#2a1f1c', '#a8622c', '#6b4a2a', '#d9b46a', '#1d1718'][(i * 3) % 5],
    glasses: i % 5 === 2, jacket: i % 4 === 1 ? '#3a4256' : undefined, jacketDk: i % 4 === 1 ? '#262c3b' : undefined, sleeves: i % 3 ? 'long' : 'short',
    hat: i % 6 === 3 ? 'cap' : 'none', hatCol: '#c9423a', marks: MARKS[(i * 4) % MARKS.length], stache: i % 7 === 3 ? 'pencil' : undefined, mustache: '#2a1f1c',
    pattern: (['plaid', undefined, 'pin', undefined, 'denim'] as Look['pattern'][])[i % 5], shoe: '#2b1f1a'};
};
// eight lanes (four each way), one walking speed per lane and 3.75 m between walkers in a lane: nobody ever walks through anybody
const CROWD = Array.from({length: 128}, (_, i) => {
  const dir = i % 2 ? 1 : -1, ln = Math.floor(i / 2) % 4, k = Math.floor(i / 8);
  return {i, dir, lane: dir * (0.25 + ln * 0.46), z0: -30 + k * 3.75 + ln * 0.95 + (dir > 0 ? 0 : 1.85) + (hsh(i * 11) - 0.5) * 0.6, v: 0.98 + ((ln * 7 + (dir > 0 ? 3 : 0)) % 5) * 0.06, own: hsh(i * 13) * 2 * Math.PI};
});
export function crowd(t: number, d: NewDeck): Who[] {
  if (t < LONDON - 0.5 || t > bs(27) + 0.75) return [];
  const sk = syncK(t);
  return CROWD.map((c) => {
    const z = c.z0 + c.dir * c.v * (t - LONDON);
    // as the deck swings each walker widens the stance and times the steps to it: everyone ends up on the bridge's beat
    const ph = (2 * Math.PI * t) / SWAY_T + lerp(c.own, c.dir > 0 ? 0 : Math.PI, sk);
    const S = d.S;
    const x = MX + c.lane + newDeckX(z, d) + 0.05 * Math.sin(ph) * (0.3 + sk);
    const worried = S > 0.2;
    const lean = -Math.sin(d.ph) * clamp(S * 4, 0, 0.5);
    const base: Pose = {...REST, stance: 0.15 + S * 1.4, tilt: lean, L: {a1: 0.3 + S * 1.4, a2: 0.2}, R: {a1: 0.3 + S * 1.4, a2: 0.2}};
    const pose = walkPose(ph, 0.85, base);
    const face = blink(worried ? {eyes: 'ring', mouth: c.i % 2 ? 'o' : 'teeth', brow: 0.9, sweat: 0.8} : S > 0.05 ? {eyes: 'open', mouth: 'line', brow: 0.5, look: lean * 2} : {eyes: 'lid', mouth: c.i % 3 ? 'smile' : 'line', brow: 0.2}, t, 80 + c.i);
    return {pos: [x, newDeckY(z), z] as V3, pose, face, look: crowdLook(c.i), dir: [0, c.dir] as [number, number]};
  });
}
const ARMY: Look = {shirt: '#6b7350', shirtDk: '#4f5638', legs: '#5d6446', shoe: '#2a2620', hair: 'none', hat: 'helmet', hatCol: '#5d6446', sleeves: 'long', pocket: true};
const OFFICER: Look = {...ARMY, hat: 'cap', hatCol: '#4f5638', band: '#7a2a2a', stache: 'pencil', mustache: '#2a1f1c', tie: '#3a3f2a'};
function platoon(t: number): Who[] {
  if (t < bs(29)) return [];
  const out: Who[] = [];
  const go = bs(31) + 0.15;
  for (let r = 0; r < 3; r++) for (const c of [-1, 0, 1]) {
    const i = r * 3 + c + 1, seed = 200 + i;
    const v = 0.92 + hsh(seed) * 0.2, own = hsh(seed * 3) * 2 * Math.PI; // each on his own beat, on purpose
    const z0 = -23.2 - r * 1.3;
    const k = Math.max(0, t - go - hsh(seed * 7) * 0.35);
    const z = z0 + v * k;
    const walking = k > 0;
    const ph = ((k / 1.1) * 2 * Math.PI) + own;
    const base: Pose = {...REST, L: {a1: 0.2, a2: 0.1}, R: {a1: 0.2, a2: 0.1}, stance: walking ? 0 : 0.2};
    out.push({pos: [MX + c * 1.05 + (hsh(seed * 5) - 0.5) * 0.12, newDeckY(z), z], look: {...ARMY, stache: STACHES[i % STACHES.length], marks: MARKS[i % MARKS.length]},
      pose: walking ? walkPose(ph, 1, base) : base, face: blink({eyes: 'lid', mouth: walking && i % 3 === 0 ? 'smirk' : 'line', brow: 0.2}, t, seed), dir: walking ? [0, 1] : null});
  }
  // the officer: a raised hand, then a wave that sends them over loose
  const up = seg(t, bs(30) + 0.4, bs(30) + 0.8) * (1 - seg(t, be(31), be(31) + 0.4));
  const wave = Math.sin(Math.max(0, t - go) * 5) * seg(t, go, go + 0.3);
  out.push({pos: [MX + 2.4, 0, -21.5], look: OFFICER, dir: null,
    pose: {...REST, stance: 0.4, R: {a1: 0.2 + 2.3 * up + 0.2 * wave, a2: 0.1 + 0.3 * wave}, L: {a1: 0.35, a2: -1.6}, tilt: -0.04},
    face: blink({eyes: 'lid', mouth: t > go ? 'talkA' : 'line', brow: 0.5, look: -0.5}, t, 300)});
  return out;
}

// ---------------- the one shot ----------------
type Key = [number, Cam];
/** a key from a target and where the camera sits around it (yaw 0 = camera on the +z side; pitch up from level) */
const K = (time: number, target: V3, yawDeg: number, pitchDeg: number, dist: number, fov: number, roll = 0): Key => {
  const y = (yawDeg * Math.PI) / 180, p = (pitchDeg * Math.PI) / 180;
  return [time, {x: target[0] + dist * Math.sin(y) * Math.cos(p), y: target[1] + dist * Math.sin(p), z: target[2] + dist * Math.cos(y) * Math.cos(p), tx: target[0], ty: target[1], tz: target[2], fov, roll}];
};
const fz = frontZ;
const KEYS: Key[] = [
  K(0, [0, 0.9, fz(0) + 3.5], 192, 68, 19, 46), // from above: the column on the road
  K(0.75, [0, 1.1, fz(0.75) + 1.5], 192, 50, 5.4, 44), // drop in front of the column, under the tower's beam
  K(bs(1) - 0.1, [0, 1.45, fz(bs(1) - 0.1) - 0.4], 180, 7, 3.6, 40), // dive down and in to the first soldier, walking at the lens
  K(bs(1) + 1.1, [0.6, 1.3, fz(bs(1) + 1.1) + 1], 212, 6, 3.4, 40, -0.03), // slide along the column, still closing in
  K(bs(2) + 0.4, [0, 1, 10], 200, 24, 24, 46), // rise: the iron bridge over the river, the column coming on to it
  K(bs(3) + 0.5, [0, 0.9, fz(bs(3) + 0.5)], 165, 4, 5.5, 42), // down onto the deck: it starts to bounce under their feet
  K(bs(4) + 0.2, [0, 0, 8], 150, 32, 26, 50), // quick up behind the column: the whole span ahead of them
  K(bs(4) + 1.9, [0, 0.2, 4], 138, 27, 17, 48), // push in on the span, bouncing on its own beat
  K(bs(5) + 0.6, [0, 0.6, fz(bs(5) + 0.6) + 3], 120, 30, 9, 46), // round the side of the column, over their heads
  K(bs(6) + 0.3, [0.2, 0.75, fz(bs(6) + 0.3) - 0.3], 200, 10, 5.4, 42, 0.04), // down in front of them, low on the boots and the planks: same beat
  K(bs(7) + 0.3, [0, 1.1, fz(bs(7) + 0.3) + 2], 120, 24, 8.5, 44), // up and out a little: each step lands as the deck goes down
  K(bs(7) + 1.7, [0, 1.1, fz(bs(7) + 1.7) + 1.6], 112, 21, 6.4, 42), // and in on it
  K(bs(8) + 0.9, [SWING_PIVOT[0] + 0.4, 1.7, SWING_PIVOT[2]], 34, 7, 10.5, 44), // whip over to the swing on the bank
  K(be(9) + 0.1, [SWING_PIVOT[0] + 0.3, 2.1, SWING_PIVOT[2]], 64, 10, 9.6, 44), // higher every push
  K(bs(10) + 1.0, [0, 0.8, fz(bs(10) + 1.0) + 2.5], 100, 16, 11, 42), // back to the bridge: out of step, the bounce dies
  K(bs(12) + 0.3, [0.6, 0.8, fz(bs(12) + 0.3) + 1.8], 75, 6, 6.5, 40), // in step again
  K(bs(13) + 0.4, [0, 1.1, fz(bs(13) + 0.4) + 2], 150, -3, 5.2, 44, -0.05), // low: they stomp for fun
  K(bs(14) + 0.3, BOLT, 235, 8, 3.6, 38), // swoop up onto the bolt, glowing
  K(BREAK + 0.45, [-1.5, 1.5, -13], 238, 22, 16, 46), // it snaps: fast pull back and up
  K(be(15) - 0.2, [0, -1, -11], 225, 18, 17, 45), // the end in the river, the splash settling
  K(bs(16) + 1.2, [0, -0.7, -11.5], 250, 12, 7.5, 42), // down to them, knee deep (from upstream, clear of the tower)
  K(be(17) + 0.2, [0, 0.3, -16], 195, 10, 7, 42), // climbing out alive
  K(bs(18) + 1.0, [70, 34, 0], 262, 14, 55, 50), // up and away over the clouds, down the river
  K(be(18) - 0.2, [215, 30, 0], 268, 18, 55, 50),
  K(bs(19) + 0.5, [MX, 1, 0], 300, 32, 42, 48), // dive onto today's city and the new footbridge, full of people
  K(bs(21) - 0.2, [MX, 1.4, 3], 322, 14, 9, 42), // track along: everyone on his own step
  K(bs(22) + 0.4, [MX, 1.2, 3], 6, 6, 10, 44), // swing round to look down the deck: it sways sideways
  K(be(23), [MX, 1.2, 1], 22, 24, 6.5, 43), // in on them leaning with it
  K(bs(25) - 0.2, [MX, 0.95, 0.5], 12, 30, 5.8, 42), // down on their feet: all on the bridge's beat now
  K(be(25) - 0.1, [MX, 0.9, 0.2], 20, 32, 5.0, 40, 0.03), // closer, the steps in time
  K(bs(26) + 0.9, [MX, 0.5, 0], 32, 30, 22, 46), // fast up and out: it sways more and more
  K(bs(27) + 0.2, [MX, 0.5, 4], 40, 38, 28, 46), // high: emptied and shut
  K(be(27) + 0.15, [MX, 1, 17.4], 25, 12, 8.5, 42), // down on the barrier
  K(bs(28) + 0.9, [MX + 2.3, 0.2, 1], 90, -3, 5.2, 46), // out beside the deck edge, just under it: the dampers going in
  K(be(29), [MX + 2.3, 0.2, -7], 110, -1, 5.6, 46),
  K(bs(30) + 0.6, [MX + 0.6, 1.3, -23.5], 120, 10, 7.5, 42), // up onto the south bank: a platoon at the bridge
  K(bs(31) + 0.4, [MX, 1.2, -19], 158, 13, 9.5, 44), // the order: break step, and over they go
  K(BRIDGE_DUR, [MX, 1.1, -16.5], 165, 15, 11.5, 45), // ease to a still frame, the bridge ahead of them
];

// smooth camera: every channel (position, target, lens, roll) goes through the keys on a monotone cubic in time
// (no overshoot), then the whole path is low-passed with a gaussian, so speed and turning change gently everywhere:
// no jumps, no jerks, no sudden stops. Sampled once per frame and read back with a cubic between samples.
const CAM_SIGMA = 0.45; // seconds
function monoSlopes(xs: number[], ys: number[]) {
  const n = xs.length, d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (xs[i + 1] - xs[i - 1])) / ((2 * xs[i + 1] - xs[i] - xs[i - 1]) / d[i - 1] + (xs[i + 1] + xs[i] - 2 * xs[i - 1]) / d[i]);
  return m;
}
function hermite(xs: number[], ys: number[], m: number[], t: number) {
  const n = xs.length;
  if (t <= xs[0]) return ys[0];
  if (t >= xs[n - 1]) return ys[n - 1];
  let i = 0; while (t > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i], u = (t - xs[i]) / h;
  return (2 * u ** 3 - 3 * u * u + 1) * ys[i] + (u ** 3 - 2 * u * u + u) * h * m[i] + (-2 * u ** 3 + 3 * u * u) * ys[i + 1] + (u ** 3 - u * u) * h * m[i + 1];
}
const CAM_HZ = 30;
const CAM_SAMPLES = (() => {
  const xs = KEYS.map((k) => k[0]);
  const ch = (f: (k: Cam) => number) => {const ys = KEYS.map(([, k]) => f(k)); return {ys, m: monoSlopes(xs, ys)};};
  const chans = [ch((k) => k.x), ch((k) => k.y), ch((k) => k.z), ch((k) => k.tx), ch((k) => k.ty), ch((k) => k.tz), ch((k) => k.fov), ch((k) => k.roll ?? 0)];
  const pad = Math.ceil(CAM_SIGMA * 3 * CAM_HZ), N = Math.ceil(BRIDGE_DUR * CAM_HZ) + 1;
  const raw = chans.map((c) => Array.from({length: N + 2 * pad}, (_, i) => hermite(xs, c.ys, c.m, (i - pad) / CAM_HZ)));
  // keep the raw path out of the ground before smoothing too
  for (let i = 0; i < N + 2 * pad; i++) raw[1][i] = Math.max(raw[1][i], groundY(raw[2][i]) + 0.25, -0.75);
  const w: number[] = []; let ws = 0;
  for (let k = -pad; k <= pad; k++) {const v = Math.exp(-0.5 * (k / (CAM_SIGMA * CAM_HZ)) ** 2); w.push(v); ws += v;}
  return raw.map((r) => Array.from({length: N}, (_, i) => {let a = 0; for (let k = 0; k < w.length; k++) a += w[k] * r[i + k]; return a / ws;}));
})();
export function camAt(t: number): Cam {
  const N = CAM_SAMPLES[0].length;
  const u = clamp(t * CAM_HZ, 0, N - 1), i = Math.min(Math.floor(u), N - 2), f = u - i;
  const g = (c: number[]) => {
    const p0 = c[Math.max(0, i - 1)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(N - 1, i + 2)];
    return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
  };
  const [x, y, z, tx, ty, tz, fov, roll] = CAM_SAMPLES.map(g);
  const floor = Math.max(groundY(z) + 0.25, -0.75);
  return {x, y: Math.max(y, floor), z, tx, ty, tz, fov, roll};
}

// ---------------- effects ----------------
const sparkGeo = new THREE.BoxGeometry(1, 1, 1);
const sparkMat = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 2.6, 1.1), toneMapped: false, transparent: true});
const Sparks: React.FC<{t: number; t0: number; pos: V3; n?: number; dur?: number}> = ({t, t0, pos, n = 30, dur = 0.8}) => {
  if (t < t0 || t > t0 + dur * 1.2) return null;
  const dt = t - t0, out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const r1 = hsh(31 + i), r2 = hsh(17 + i * 3.1), r3 = hsh(7 + i * 5.3);
    const life = dur * (0.45 + 0.55 * r3);
    if (dt > life) continue;
    const th = r1 * Math.PI * 2, el = (r2 - 0.25) * 1.6;
    const v = new THREE.Vector3(Math.cos(th) * Math.cos(el), Math.sin(el) + 0.35, Math.sin(th) * Math.cos(el)).multiplyScalar(3.2 * (0.5 + r3));
    const p = new THREE.Vector3(pos[0] + v.x * dt, pos[1] + v.y * dt - 4.9 * dt * dt, pos[2] + v.z * dt);
    const vel = new THREE.Vector3(v.x, v.y - 9.8 * dt, v.z);
    const len = Math.max(0.01, vel.length() * 0.03) * (1 - dt / life);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), vel.normalize());
    out.push(<mesh key={i} geometry={sparkGeo} material={sparkMat} position={p} quaternion={q} scale={[0.018, 0.018, len]} renderOrder={7} />);
  }
  return <>{out}</>;
};
/** the two halves of the bolt flying off */
const BoltBits: React.FC<{t: number}> = ({t}) => {
  const k = t - BREAK;
  if (k < 0 || k > 2) return null;
  return (
    <>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[BOLT[0] + s * (0.4 + 2.2 * k), BOLT[1] + 2.5 * k - 4.9 * k * k, BOLT[2] - 1.2 * k]} rotation={[k * 9 * s, k * 6, Math.PI / 2 + k * 12]}>
          <cylinderGeometry args={[0.07, 0.07, 0.6, 10]} /><meshStandardMaterial color="#4a403c" metalness={0.8} roughness={0.35} emissive="#ff4a1a" emissiveIntensity={Math.max(0, 2 - k * 3)} />
        </mesh>
      ))}
    </>
  );
};

// ---------------- the scene ----------------
const SUN_OFF: V3 = [-40, 31, 36]; // a warm, lower afternoon sun: long, crisp shadows
const World: React.FC<{t: number; cam: Cam}> = ({t, cam}) => {
  const m = useGround();
  const cp: V3 = [cam.x, cam.y, cam.z];
  const old = t < LONDON;
  const d = oldDeck(t), nd = newDeck(t);
  // the sun follows the action, so shadows stay sharp wherever the camera flies
  const focus = useMemo(() => new THREE.Object3D(), []);
  const fx = clamp(cam.tx, -40, MX + 40), fzc = clamp(cam.tz, -40, 40);
  focus.position.set(fx, 0, fzc); focus.updateMatrixWorld();
  const sunP: V3 = [fx + SUN_OFF[0], SUN_OFF[1], fzc + SUN_OFF[2]];
  const sunYaw = (p: V3) => Math.atan2(sunP[0] - p[0], sunP[2] - p[2]);
  const boltGlow = seg(t, bs(13) + 0.6, BREAK) * (0.75 + 0.25 * Math.sin(t * 30));
  const cast: Who[] = old ? [...soldiers(t, d), ...swingCast(t)] : [...crowd(t, nd), ...platoon(t)];
  return (
    <>
      <Sky34 env={1.0} />
      <hemisphereLight args={['#c4e2ff', '#8a8f5e', 0.5]} />
      <primitive object={focus} />
      <directionalLight position={sunP} target={focus} intensity={5.6} color="#ffd7a3" castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0002} shadow-normalBias={0.03}
        shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={1} shadow-camera-far={160} />
      <Real>
        <Land t={t} m={m} />
        <BankSlopes m={m} />
        {old && <Town1831 m={m} />}
        {old && <Meadow t={t} />}
        {old && <Swing theta={swingTheta(t)} m={m} />}
        {old && <OldBridge d={d} m={m} boltGlow={boltGlow} boltGone={t >= BREAK} />}
        {!old && <City m={m} />}
        {!old && <NewBridge d={nd} m={m} t={t} />}
      </Real>
      {!old && <Barrier z={MHALF + 0.6} show={nd.closed} />}
      {!old && <Barrier z={-MHALF - 0.6} show={nd.closed} />}
      {t > bs(17) && t < be(18) + 1 && <CloudField count={46} seed={34} area={[260, 10, 100]} center={[130, 36, 0]} size={[14, 34]} opacity={0.95} drift={t * 2} />}
      {old && <Sparks t={t} t0={BREAK} pos={BOLT} n={36} />}
      {old && <BoltBits t={t} />}
      {old && <Splash t={t} t0={SPLASH} pos={[0, -1, -12.5]} size={1.3} />}
      {cast.map((w, i) => {
        if (w.nudge) {
          const dx = cp[0] - w.pos[0], dz = cp[2] - w.pos[2], L = Math.hypot(dx, dz) || 1;
          w = {...w, pos: [w.pos[0] + (dx / L) * w.nudge, w.pos[1], w.pos[2] + (dz / L) * w.nudge]};
        }
        const f = facing(cp, w.pos, w.dir);
        const pose: Pose = w.dir ? {...w.pose, side: f.side, back: f.back} : w.pose;
        return <Fig key={i} look={w.look} pose={pose} face={w.face} position={w.pos} scale={w.scale ?? 1} castShadow sunYaw={sunYaw(w.pos)} pool={0.1}
          extra={w.gun ? musket(pose) : undefined} />;
      })}
    </>
  );
};

export const SFX34: [number, string, number][] = [
  [BREAK - 0.05, 'iron_thud', 0.4], // the bolt gives
  [BREAK + 0.08, 'crash_hard', 0.22], // the deck comes down
  [LONDON + 0.4, 'street_amb', 0.06], // today's city
  [bs(31) + 0.2, 'boss_steps', 0.2], // the platoon walks over, loose
];
export const BridgeEpisode: React.FC<{noCaps?: boolean; atFrame?: number}> = ({noCaps = false, atFrame}) => {
  const now = useCurrentFrame();
  const frame = atFrame ?? now;
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const cam = camAt(t);
  const [ready, setReady] = useState(false);
  const [hold] = useState(() => delayRender('ep34 textures'));
  useEffect(() => { Promise.all([texReady, ready34]).then(() => { setReady(true); continueRender(hold); }); }, [hold]);
  return (
    <AbsoluteFill style={{background: '#000', direction: 'ltr', fontFamily: 'Cairo, sans-serif'}}>
      {ready && (
        <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false, preserveDrawingBuffer: true}} dpr={1}>
          <CamRig cam={cam} offsetY={170} />
          <CamPos.Provider value={[cam.x, cam.y, cam.z]}>
            <World t={t} cam={cam} />
          </CamPos.Provider>
          {/* deep focus, everything sharp (Rick keeps the whole frame readable) */}
          <Post dof={false} ao={1.25} aoRadius={0.8} bloom={0.38} bloomThreshold={1.25} vignette={0.16} sat={0.1} />
        </ThreeCanvas>
      )}
      {!noCaps && <Captions lines={LINES} t={t} top={300} light colors={{o: '#ff8a2a', c: '#2ec0ff', r: '#ff5468'}}
        accentEdge="0 0 2px #0a0f18, 0 0 5px #0a0f18ee, 0 2px 6px #0a0f18dd, 0 6px 22px #0a0f1899"
        edge="0 0 2px #0a0f18, 0 0 5px #0a0f18dd, 0 2px 6px #0a0f18cc, 0 6px 22px #0a0f1899" />}
      {HAS_VO && <Html5Audio src={staticFile('ep34_bridge/vo.wav')} />}
      {/* real recorded SFX (Freesound CC0, the ep33 set; see public/ep33_crumple/sfx/SOURCES.md), low under the voice */}
      {SFX34.map(([sec, file, vol]) => (
        <Sequence key={file + sec} from={Math.round(sec * BR_FPS)} layout="none">
          <Html5Audio src={staticFile(`ep33_crumple/sfx/${file}.mp3`)} volume={vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
