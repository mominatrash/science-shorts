import {FarPlane, Horizon, WORLD} from './scenes/bridge/horizon34';
import {Butterflies, Ducks, KitBanks} from './scenes/bridge/kitworld34';
import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Html5Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CamRig, Cam, Post, CloudField} from './three/common';
import {Real} from './scenes/crumple/real';
import {CapLine} from './components/Captions';
import {ChunkCaptions} from './components/ChunkCaptions';
import {clamp, lerp} from './lib/anim';
import {CamPos, Fig} from './scenes/bridge/card34';
import {Face, LOOKS, Look, Pose, REST, SEAT_HIP, handAt} from './scenes/bridge/fig34';
import {texReady} from './scenes/crumple/office';
import {ready34} from './scenes/bridge/real34';
import {
  BED, BOLT, BankSlopes, WY, Barrier, City, HALF, Land, MDECK, MHALF, MX, NewBridge, NewDeck, OldBridge, OldDeck, SWING_PIVOT, Sky34, Splash, Swing,
  CHAIN_TOP, MEADOW, Meadow, TOWER_H, TOWER_X, TOWER_Z, Town1831, V3, groundY, newDeckX, newDeckY, oldDeckY, swingSeat, useGround,
} from './scenes/bridge/world';
import {Life} from './scenes/bridge/life';
import caps from './captions/ep34_bridge.words.json';
// the caption words on the current voice (v5): each word's time from the voice's own word alignment, carried through the speed-up and
// the pause trims, then put on the real start of the sound after each pause. The scenes keep their timing from ep34_bridge.words.json.
import capsV5 from './captions/ep34_bridge.caps_v5.json';
import {Actor, KitActors, S_ADULT, stepFeet, type K3, type LooseHat, type XZ} from './scenes/bridge/actors34';
import {ARMY_HAT, DAD_STYLE, F, KID_STYLE, OFFICER_HAT, OFFICER_STYLE, SOLDIER_HAT, armyStyle, blinking, crowdStyle, soldierStyle} from './scenes/bridge/cast34';
import {local, type Face as Face3} from './kit34/character/skeleton';
import {MOUTHS, mix, mix3} from './kit34/character/motion';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/*
 * حلقة 34 — ليش الجنود بيكسروا خطوتهم عالجسور (ستايل Rick's Clips)
 * نفس تصميم حلقة 33: شخصيات 2D مسطّحة بخط حبر جوّا عالم 3D بخامات حقيقية.
 * الفرق: لقطة وحدة من أول الحلقة لآخرها. الكاميرا بتنزل من فوق، بتقرّب عالمشهد، بترجع لورا وبتطير للمشهد اللي بعده بدون ولا قطع.
 *
 * التوقيت كله مربوط بسطور الكابشن (captions/ep34_bridge.words.json): bs(i) = بداية السطر i، be(i) = نهايته.
 * الصوت الحقيقي مركّب (vo.wav). الكاميرا والإضاءة مربوطين بسطور الصوت نفسه عن طريق A(سطر، نسبة). لتغيير الصوت:
 *   1. حط الصوت بـ public/ep34_bridge/vo.wav وخلّي HAS_VO = true
 *   2. python -I tools/transcribe.py ... ثم python -I tools/align.py studio/src/captions/ep34_bridge.lines.json whisper.json studio/src/captions/ep34_bridge.words.json --free
 * وكل المشاهد والكاميرا بتمشي مع الصوت لحالها.
 */
export const BR_FPS = 30;
export const HAS_VO = true;
const LINES = caps as unknown as CapLine[];
export const BRIDGE_DUR = LINES[LINES.length - 1].e + 0.35; // end on the last picture and cut (Rick's: no outro)
export const BRIDGE_FRAMES = Math.ceil(BRIDGE_DUR * BR_FPS);
const bs = (i: number) => LINES[i].s;
const be = (i: number) => LINES[i].e;

/** a moment inside line i of the voice: f = 0 at its first word, 1 at its end (below 0 / above 1 = just before / after) */
const A = (i: number, f = 0) => LINES[i].s + f * (LINES[i].e - LINES[i].s);
/** the start of word w in line i */
const word = (i: number, w: number) => LINES[i].words[w].at;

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
const BREAK = word(14, 2) + 0.1; // «برغي»: the bolt goes on its own word
const FALL = word(15, 0); // «ويطيح»: the end starts to go, the camera is already wide
const SPLASH = word(15, 2) + 0.12; // «بالنهر»: it hits the water
const LONDON = A(18, 0.38); // the camera is over the clouds: the old world hands over to today
const STEP = 0.6; // one footfall every 0.6 s, the bridge's own bounce (same rhythm: that is the whole story)

// ---------------- the old bridge over time ----------------
const AMP: [number, number][] = [
  [bs(2) + 0.2, 0], [bs(3) + 0.5, 0.07], [bs(4) + 0.3, 0.15], [bs(7), 0.17], [be(7), 0.3], [bs(10) + 0.3, 0.3], // in step: every footfall adds
  [be(10), 0.1], [be(11), 0.06], // out of step: one step adds, the next takes away
  [bs(12) + 0.4, 0.2], [bs(13), 0.28], [be(13), 0.5], [BREAK, 0.58],
];
/** how far out of step the soldiers are (only while the narrator imagines it) */
const outOfStep = (t: number) => seg(t, bs(10) - 0.1, bs(10) + 0.6) * (1 - seg(t, bs(12) - 0.2, bs(12) + 0.4));
function oldDeck(t: number): OldDeck {
  const A = env(AMP, t);
  // out of step: the footfalls stop adding up, so the bounce loses its steady beat as well as its size
  const osc = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / STEP);
  const drop = 0.05 * seg(t, BREAK, BREAK + 0.12) + 0.95 * Math.pow(seg(t, FALL, SPLASH), 2) + 0.06 * Math.sin(seg(t, SPLASH, SPLASH + 0.6) * Math.PI) * -1;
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
  // the shako in deep navy, not black: black hats alone were 10-15 % of the frame under L* 5 (the kit allows 3 %)
  shirt: '#2f5a40', shirtDk: '#244531', legs: '#3d4256', shoe: '#2a2430', hair: 'side', hairCol: '#3a2a1e',
  hat: 'shako', hatCol: '#4d64a0', band: '#d6ae52', suspenders: '#f1ece0', sleeves: 'long',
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
  // the kit's rule: the face is always to camera. Walking away, the card turns to profile instead of showing its back
  if (toward < -0.3) return {side: (r2 >= 0 ? 1 : -1) * lerp(0.75, 1, clamp((-toward - 0.3) / 0.7)), back: false};
  return {side: clamp(r2 * 1.1, -1, 1), back: false};
}
const walkPose = (ph: number, stride: number, base: Pose, swingL = true, swingR = true): Pose => ({
  ...base, walk: ph, stride,
  bob: (base.bob ?? 0) + 0.024 * Math.abs(Math.sin(ph)) * stride,
  tilt: base.tilt + 0.03 * Math.sin(ph) * stride,
  L: swingL ? {a1: base.L.a1 + 0.24 * Math.sin(ph) * stride, a2: base.L.a2} : base.L,
  R: swingR ? {a1: base.R.a1 - 0.24 * Math.sin(ph) * stride, a2: base.R.a2} : base.R,
});
/*
 * the walk, from the cartoon kit (sheet §11 and stepWalk in kit/character/motion.ts): on each step one foot stays planted
 * where it landed while the body passes over it, and the other swings forward on an eased curve with the lift peaking just
 * before half way; the body is lowest as a foot lands and highest as the free foot passes the planted one; the arms swing
 * against the legs. The step length comes from how fast the walker crosses the screen, so the planted foot never slides.
 * The rhythm stays each walker's own (the soldiers' 0.6 s beat and the crowd's sway are the story). Walking toward or away
 * from the camera the step is all depth, so the feet step up and down in place.
 */
const GAIT_DT = 1 / 30;
const smooth01 = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
function gait(p: Pose, w: Who, n: Who | undefined, cp: V3): Pose {
  if (!w.dir || !n || p.walk === undefined || !p.stride) return p;
  const ph = p.walk, om = ((n.pose.walk ?? ph) - ph) / GAIT_DT;
  if (Math.abs(om) < 0.5 || Math.abs(om) > 40) return p;
  const vx = cp[0] - w.pos[0], vz = cp[2] - w.pos[2], l = Math.hypot(vx, vz) || 1;
  const along = ((n.pos[0] - w.pos[0]) * w.dir[0] + (n.pos[2] - w.pos[2]) * w.dir[1]) / GAIT_DT;
  const vs = along * (w.dir[0] * (vz / l) - w.dir[1] * (vx / l)); // m/s across the screen, + = right
  const sc = w.scale ?? 1, sNom = p.stride, sb = Math.abs(p.side ?? 0);
  const Ts = Math.PI / Math.abs(om); // seconds per step
  const dir = vs >= 0 ? 1 : -1;
  const h = Math.min(0.3, (Math.abs(vs) * Ts) / 2 / sc); // half a step, card metres
  const u = (om >= 0 ? ph : -ph) / Math.PI + 2000, k = Math.floor(u), q = u - k; // + an even count keeps the legs' order
  const lift = 0.075 + 0.1 * Math.min(1, h / 0.3);
  const swing = (): [number, number, number] => {
    const e = smooth01(q);
    const toe = 0.5 * Math.sin(Math.PI * q) * (1 - q) - 0.3 * Math.sin(Math.PI * clamp((q - 0.62) / 0.38, 0, 1));
    return [dir * (-h + 2 * h * e), lift * Math.sin(Math.PI * Math.pow(q, 0.8)), toe];
  };
  const planted = (): [number, number, number] => [dir * (h - 2 * h * q), 0, 0];
  const Lsw = k % 2 === 0;
  const gL = Lsw ? swing() : planted(), gR = Lsw ? planted() : swing();
  // arms against the legs: each hand goes the opposite way to the foot on its own side (a1 + = outward)
  const armL = clamp(gL[0] / 0.3, -1, 1), armR = clamp(gR[0] / 0.3, -1, 1);
  const amp = 0.18 + 0.22 * sb;
  const oldL = 0.24 * Math.sin(ph) * sNom, oldR = -0.24 * Math.sin(ph) * sNom;
  const drop = 0.045 * Math.pow(Math.cos(Math.PI * q), 2);
  return {
    ...p, walk: 0, stride: 0, gait: {L: gL, R: gR, dir},
    bob: (p.bob ?? 0) - 0.024 * Math.abs(Math.sin(ph)) * sNom + 0.02 - drop,
    tilt: p.tilt - 0.03 * Math.sin(ph) * sNom,
    lean: p.lean + dir * sb * 0.16, // the kit's walk leans the torso forward (sheet §2: ~15°; a little less here, they carry muskets)
    L: {...p.L, a1: p.L.a1 - oldL + amp * armL},
    R: w.gun ? p.R : {...p.R, a1: p.R.a1 - oldR - amp * armR},
  };
}
/** the musket on the right shoulder, drawn in the figure style on the card after the figure */
const PPM = 480, CW = 1.5, CH = 2.5;
const cx = (x: number) => (x + CW / 2) * PPM, cy = (y: number) => (CH - 0.05 - y) * PPM;
const musket = (p: Pose) => (c: CanvasRenderingContext2D) => {
  const h = handAt(1, p.R, p);
  const sq = p.side ?? 0;
  const x0 = h.hx - 0.02 - 0.05 * sq, y0 = h.hy - 0.16, x1 = h.hx + 0.1 + 0.04 * sq, y1 = h.hy + 0.92;
  c.save(); c.lineCap = 'round';
  c.strokeStyle = '#3a2c30'; c.lineWidth = 0.05 * PPM; c.beginPath(); c.moveTo(cx(x0), cy(y0)); c.lineTo(cx(x1), cy(y1)); c.stroke();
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
        const kF = Math.pow(seg(t, FALL + 0.1, SPLASH + 0.2), 1.6);
        const land = Math.max(-13.4 + ci * 0.35, zb - 3.6 - r * 0.15);
        let z = lerp(zb, land, kF);
        let x = x0 * (1 + 0.25 * kF);
        // climbing out: walk to the south bank once the narrator says they lived
        const w0 = A(16, 0.75) + hsh(seed * 5) * 0.4, w1 = be(17) + 0.1 + hsh(seed * 9) * 0.7;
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
  // sitting on the board (hip seated at SEAT_HIP card m, x0.72), both hands up on the ropes, legs swinging with the arc
  // he faces the way the swing goes (+x, away from his dad), so the camera sees him side-on: thighs along the seat,
  // knees bent, shins down; legs straighten out on the forward swing and tuck under on the way back, like a real kid pumping
  const kick = clamp(th / (0.7 * Math.max(swingAmp(t), 0.35)), -1, 1) * 0.9;
  const kid: Who = {pos: [seat[0] - 0.02, seat[1] + 0.025 - SEAT_HIP * 0.72, seat[2]], scale: 0.72, look: KID, dir: [1, 0], nudge: 0.5,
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
const SWAY: [number, number][] = [[bs(18), 0], [bs(22), 0.03], [be(23), 0.1], [bs(24), 0.14], [be(25), 0.36], [be(26), 0.7], [bs(27), 0.7], [bs(27) + 0.1, 0]];
const SHUT = A(27, 0.08);
const syncK = (t: number) => ez(seg(t, bs(24) + 0.2, be(25) - 0.3));
const SWAY_T = 1.0; // the bridge sways about once a second, each footfall pushes it sideways
export function newDeck(t: number): NewDeck {
  return {S: env(SWAY, t), ph: (2 * Math.PI * t) / SWAY_T, closed: t >= SHUT && t < A(28, 0.5) ? 1 : 0, dampers: seg(t, A(28, 0.25), A(29, 0.6))};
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
  if (t < LONDON - 0.5 || t >= SHUT) return [];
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
  out.push({pos: [MX + 2.15, 0, -21.9], look: OFFICER, dir: null,
    pose: {...REST, stance: 0.4, R: {a1: 0.2 + 2.3 * up + 0.2 * wave, a2: 0.1 + 0.3 * wave}, L: {a1: 0.35, a2: -1.6}, tilt: -0.04},
    face: blink({eyes: 'lid', mouth: t > go ? 'talkA' : 'line', brow: 0.5, look: -0.5}, t, 300)});
  return out;
}


// ---------------- the cast drawn with the cartoon kit's own characters (KIT_CAST) ----------------
/*
 * KIT_CAST = true: every person is the kit's character (kit34/character), built from scratch per frame: its body, face, hands,
 * hook feet and walk with planted feet (actors34.tsx). The timing, the places and the story are the ones above.
 * KIT_CAST = false: back to the flat cards of the first version (the video rendered on Dec 14), nothing else changes.
 */
export const KIT_CAST = true;
/** the faces (Momin, Dec 14): half the people wear our old ep34 face features on the kit's head, half the kit's own face.
 *  0 = everyone the skill's face, 1 = everyone our face, 0.5 = a mix */
export const OLD_FACE_SHARE = 0.5;
/** stills only (frame numbers ≥ 10000 in stills.txt: variant = n / 10000): 1 old cards, 2 no people, 3 no hats or muskets,
 *  4 people cast no shadows, 5 no splash, 6 the kit's faces only, 7 the props before the kit's (ep34.tsx). 0 = the episode as it is. */
export const DBG = {v: 0};
const dl = (turn: number, r: number, u: number, f: number): K3 => local([0, 0, 0], turn, r, u, f);
const fwdLean = (turn: number, a: number): [number, number] => [Math.sin(turn) * a, Math.cos(turn) * a];
/** hands that swing against the legs, each walker with his own swing, and a little sideways sway of his own */
const swingHands = (hips: K3, turn: number, fwdR: number, amp: number, out = 0.5, up = 0.3): [K3, K3] =>
  [local(hips, turn, out, up, 0.12 - amp * fwdR), local(hips, turn, -out, up, 0.12 + amp * fwdR)];

/**
 * where each soldier comes up in the river, and where he ends on the south bank (index ci * ROWS + r).
 * Momin (Dec 15): after the fall the faces ran into each other: the rows of a file all landed on the same spot (the landing was
 * clamped to one z) and the walk out crossed paths. Now the spots are pushed apart until every two bodies are at least 0.95 m apart,
 * everyone walks the same way up the bank at the same speed, and the ones nearest the bank start first, so the gaps only grow.
 */
let RIVER: {land: XZ; end: XZ; w0: number; w1: number}[] | null = null;
let HAT_OWNER = -1;
function riverSpots() {
  if (RIVER) return RIVER;
  const P: XZ[] = [];
  COLS.forEach((c, ci) => {
    for (let r = 0; r < ROWS; r++) {
      const i = r * 3 + ci, seed = i + 1, zb = frontZ(BREAK) + r * ROW_GAP;
      P.push([(c * COL_GAP + (hsh(seed * 3) - 0.5) * 0.12) * 1.3 + (hsh(seed * 21) - 0.5) * 0.3, Math.max(-13.4 + ci * 0.35, zb - 3.6 - r * 0.15)]);
    }
  });
  const GAP = 0.95;
  for (let it = 0; it < 400; it++) {
    let moved = false;
    for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
      let dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], dd = Math.hypot(dx, dz);
      if (dd >= GAP) continue;
      if (dd < 1e-4) { dx = (hsh(a * 7 + b) - 0.5) || 0.3; dz = 0.5; dd = Math.hypot(dx, dz); }
      const push = (GAP - dd) / 2 + 0.005;
      P[a][0] -= (dx / dd) * push; P[a][1] -= (dz / dd) * push; P[b][0] += (dx / dd) * push; P[b][1] += (dz / dd) * push;
      moved = true;
    }
    for (const q of P) { q[0] = Math.max(-2.6, Math.min(2.6, q[0])); q[1] = Math.max(-13.7, Math.min(-8.2, q[1])); }
    if (!moved) break;
  }
  const zs = P.map((q) => q[1]), zMin = Math.min(...zs), zMax = Math.max(...zs);
  const go = A(16, 0.75), walk = be(17) + 0.45 - go;
  // the soldier whose shako flies off: the one nearest the bank among the middle file (where the camera looks)
  HAT_OWNER = P.reduce((b, q, n) => (Math.abs(q[0]) < 1 && (b < 0 || q[1] < P[b][1]) ? n : b), -1);
  RIVER = P.map((q, n) => {
    const w0 = go + 0.9 * (q[1] - zMin) / Math.max(0.1, zMax - zMin) + hsh(n * 13 + 5) * 0.05;
    return {land: q, end: [q[0] * 1.25, q[1] - 6.6] as XZ, w0, w1: w0 + walk};
  });
  return RIVER;
}
/** the shako the river took: off his head as the deck goes, a high tumble, then it floats away downstream with a little bob */
function looseHat(t: number): LooseHat | null {
  const R = riverSpots(), n = HAT_OWNER;
  if (n < 0) return null;
  const t0 = FALL + 0.1, t1 = SPLASH + 0.3;
  if (t < t0 || t > bs(18) + 0.5) return null;
  const ci = Math.floor(n / ROWS), r = n % ROWS, c = COLS[ci], seed = r * 3 + ci + 1;
  const start: V3 = [c * COL_GAP + (hsh(seed * 3) - 0.5) * 0.12, 2.9 * S_ADULT, frontZ(BREAK) + r * ROW_GAP];
  const land: V3 = [R[n].land[0] + 2.0, WY + 0.03, R[n].land[1] + 1.3]; // clear of everybody (checked: 0.77 m at the closest) // out in the river, where it is deep enough to float
  if (t < t1) {
    const k = (t - t0) / (t1 - t0);
    return {s: S_ADULT, hat: SOLDIER_HAT, pos: [lerp(start[0], land[0], k), lerp(start[1], land[1], k) + 1.8 * 4 * k * (1 - k), lerp(start[2], land[2], k)],
      rot: [5.5 * (t - t0), 1.5 * (t - t0), 2.2 * (t - t0)]};
  }
  const u = t - t1;
  return {s: S_ADULT, hat: SOLDIER_HAT, pos: [land[0] + 0.45 * u, land[1] + 0.025 * Math.sin(u * 2.4), land[2]],
    rot: [0.12 * Math.sin(u * 2.1) + 0.35, 0.5 * u, 0.1 * Math.sin(u * 1.7)]};
}
function soldiers3(t: number, d: OldDeck): Actor[] {
  const out: Actor[] = [], f = t * BR_FPS, s = S_ADULT;
  COLS.forEach((c, ci) => {
    for (let r = 0; r < ROWS; r++) {
      const i = r * 3 + ci, seed = i + 1, style = soldierStyle(i);
      const x0 = c * COL_GAP + (hsh(seed * 3) - 0.5) * 0.12;
      const zb = frontZ(BREAK) + r * ROW_GAP;
      const own = (hsh(seed * 17) - 0.5) * 0.08; // nobody is a copy: a hair of his own in each sway and swing
      if (t < BREAK) {
        const ph = (tau: number) => (2 * Math.PI * tau) / (STEP * 2) + (hsh(seed) - 0.5) * 2 * Math.PI * 0.9 * outOfStep(tau);
        const z = frontZ(t) + r * ROW_GAP;
        const y = z < HALF && z > -HALF ? oldDeckY(z, d) : 0;
        const pos: V3 = [x0, y, z], turn = Math.PI + own;
        const stomp = seg(t, bs(13), bs(13) + 0.5);
        const w = stepFeet({t, hip: (tau) => [x0, frontZ(tau) + r * ROW_GAP], ph, pos, s, turn, lift: 0.4 + 0.12 * stomp + own, drop: 0.12 + 0.06 * stomp, width: 0.16});
        const fun = seg(t, bs(13) - 0.2, bs(13) + 0.3), o0 = outOfStep(t);
        const face = fun > 0.5 ? (i % 3 === 0 ? F.grin : {...F.happy, mouth: i % 2 ? 'laugh' : 'smile', mouthOpen: 0.5} as Face3)
          : o0 > 0.5 ? {...F.calm, mouth: i % 2 ? 'line' : 'smirk' } as Face3 : i % 4 === 1 ? F.stern : F.calm;
        const [, handL] = swingHands(w.hips, turn, w.fwdR, 0.26 + 0.08 * hsh(seed * 5));
        out.push({pos, s, style, hat: SOLDIER_HAT, musket: dl(turn, 0.1, 0.9, -0.42),
          pose: {hips: w.hips, turn, lean: fwdLean(turn, 0.12 + 0.05 * hsh(seed * 7)), head: {tilt: own * 1.5 + 0.03 * Math.sin(f * 0.21 + seed)},
            footR: w.footR, footL: w.footL, handR: local(w.hips, turn, 0.4, 0.4, 0.2), handL, face: blinking(face, f, seed)}});
      } else {
        const kF = Math.pow(seg(t, FALL + 0.1, SPLASH + 0.2), 1.6);
        const sp = riverSpots()[ci * ROWS + r], [landX, land] = sp.land;
        const {w0, w1} = sp;
        const at = (tau: number): XZ => {
          const kf = Math.pow(seg(tau, FALL + 0.1, SPLASH + 0.2), 1.6), k = seg(tau, w0, w1);
          const xx = lerp(x0, landX, kf), zz = lerp(zb, land, kf);
          // out of the river: everyone takes the same way up the bank, the ones nearest the bank first, so nobody walks into anybody
          return k > 0 ? [lerp(xx, sp.end[0], k), lerp(zz, sp.end[1], k)] : [xx, zz];
        };
        const [x, z] = at(t);
        const yDeck = z > -HALF ? oldDeckY(z, d) : -9;
        // in the river they stand on the bed with the water up to the knees (the bed is deeper than that: they stand on the rubble)
        // (at the water's edge the slope is just under the surface: they sink into the mud to the knee, and come up as they walk out)
        const gz = groundY(z), out1 = seg(t, w0, lerp(w0, w1, 0.5));
        const wade = Math.max(Math.min(gz, WY - 0.34), gz - 0.4 * (1 - out1));
        const y = lerp(Math.max(groundY(z), yDeck, BED), wade, seg(t, SPLASH - 0.1, SPLASH + 0.35));
        const pos: V3 = [x, y, z];
        if (t < SPLASH + 0.5) {
          // falling: arms thrown up, legs kicking, each body turning his own way
          const wob = Math.sin(t * 13 + seed), turn = Math.PI + (hsh(seed * 4) - 0.5) * 2.2 * kF;
          const hips: K3 = [0, 1.25, 0];
          out.push({pos, s, style, hat: ci * ROWS + r === HAT_OWNER && t > FALL + 0.1 ? undefined : SOLDIER_HAT, air: kF > 0.05,
            pose: {hips, turn, lean: [(hsh(seed) - 0.5) * 0.7 * kF, (hsh(seed * 6) - 0.5) * 0.7 * kF],
              footR: {p: local(hips, turn, 0.22, -1.05 + 0.2 * wob, 0.25 * wob), heading: turn, toe: 0.3}, footL: {p: local(hips, turn, -0.24, -1.0 - 0.2 * wob, -0.2 * wob), heading: turn, toe: 0.2},
              handR: local(hips, turn, 0.62 + 0.1 * wob, 1.55 - 0.15 * wob, 0.1), handL: local(hips, turn, -0.6 - 0.1 * wob, 1.5 + 0.15 * wob, 0.05),
              kneePoleR: dl(turn, 0.3, 0.2, 1), kneePoleL: dl(turn, -0.3, 0.2, 1), face: {...F.scared, mouthOpen: 0.8 + 0.2 * Math.sin(t * 25 + seed)}}});
        } else {
          // in the river to the knees, then out up the south bank
          const relief = seg(t, be(16), be(16) + 0.5);
          const walking = seg(t, w0, w1) > 0 && seg(t, w0, w1) < 1;
          // Momin (Dec 15): out of the water each one shakes the river off his head like a dog, then spits out a mouthful
          // (each on his own clock); the one whose shako flew off reaches after it as it floats away. No laughing.
          const n = ci * ROWS + r, owner = n === HAT_OWNER;
          const sh0 = SPLASH + 0.55 + 0.7 * hsh(seed * 19), shK = seg(t, sh0, sh0 + 0.45), shaking = shK > 0 && shK < 1;
          const shakeTurn = shaking ? 0.6 * Math.sin(2 * Math.PI * 5 * (t - sh0)) * Math.sin(Math.PI * shK) : 0;
          const sp0 = sh0 + 0.55, spit = t >= sp0 && t < sp0 + 0.75 ? t - sp0 : undefined;
          const hat = looseHat(t);
          const reach = owner && hat ? seg(t, sp0 + 0.5, sp0 + 0.8) * (1 - seg(t, w0 - 0.2, w0 + 0.2)) : 0;
          const toHat = hat ? Math.atan2(hat.pos[0] - x, hat.pos[2] - z) : 0;
          const turn0 = walking ? Math.PI + own * 3 : Math.PI + (hsh(seed * 8) - 0.5) * 1.4;
          const turn = reach > 0 ? turn0 + Math.atan2(Math.sin(toHat - turn0), Math.cos(toHat - turn0)) * reach : turn0;
          const ph = (tau: number) => ((tau - w0) / (0.9 + 0.12 * hsh(seed * 2))) * 2 * Math.PI;
          const w = stepFeet({t, hip: at, ph, pos, s, turn, lift: 0.3, drop: 0.1, width: 0.2});
          const [hR0, hL] = swingHands(w.hips, turn, w.fwdR, 0.24, 0.5 + 0.12 * (1 - relief), 0.3 + 0.35 * (1 - relief));
          const hR: K3 = reach > 0 ? [lerp(hR0[0], local(w.hips, turn, 0.3, 0.95, 1.0)[0], reach), lerp(hR0[1], local(w.hips, turn, 0.3, 0.95, 1.0)[1], reach), lerp(hR0[2], local(w.hips, turn, 0.3, 0.95, 1.0)[2], reach)] : hR0;
          const face: Face3 = shaking ? {eyes: 'chevron', mouth: 'wavy', brows: {ang: 0.2, height: 0.03}} as Face3
            : spit !== undefined && spit < 0.3 ? {eyes: 'chevron', mouth: 'o', mouthOpen: 0.7, brows: {ang: 0.1, height: 0.04}} as Face3
            : owner && reach > 0.3 ? F.worried
            : relief > 0.5 ? (i % 3 === 0 ? F.happy : i % 2 ? F.smile : F.calm) : (i % 2 ? F.worried : F.frown);
          out.push({pos, s, style, hat: owner || i % 5 === 2 ? undefined : SOLDIER_HAT, spit, // the river took a few shakos
            pose: {hips: w.hips, turn, lean: walking ? fwdLean(turn, 0.2) : reach > 0 ? fwdLean(turn, 0.18 * reach) : [0, 0],
              head: {tilt: own + (shaking ? 0.12 * Math.sin(2 * Math.PI * 10 * (t - sh0)) * Math.sin(Math.PI * shK) : 0), turn: turn + shakeTurn}, // the kit's head turn is a heading, not an offset: a bare shakeTurn pointed every head away from us
              footR: w.footR, footL: w.footL, handR: hR, handL: hL, face: blinking(face, f, seed)}});
        }
      }
    }
  });
  return out;
}

function swing3(t: number): Actor[] {
  const f = t * BR_FPS, th = swingTheta(t), seat = swingSeat(th);
  const hi = Math.abs(th) > 0.7, ks = 0.36;
  const kick = clamp(th / (0.7 * Math.max(swingAmp(t), 0.35)), -1, 1) * 0.9;
  // the kid rides the board: the whole body turns with the ropes; he faces the way the swing goes (+x), hands up on the ropes
  const turn = Math.PI / 2, hips: K3 = [0, 0.06, 0], rope = 0.3 / ks;
  const kid: Actor = {pos: [seat[0], seat[1] + 0.025, seat[2]], s: ks, rotZ: th, style: KID_STYLE,
    pose: {hips, turn, lean: [-0.12 * kick, 0], head: {tilt: 0.1 * kick},
      footR: {p: local(hips, turn, 0.17, -0.62 + 0.42 * Math.max(0, kick), 0.62 + 0.4 * kick), heading: turn, toe: -0.2 * kick},
      footL: {p: local(hips, turn, -0.17, -0.62 + 0.42 * Math.max(0, kick), 0.6 + 0.4 * kick), heading: turn, toe: -0.2 * kick},
      kneePoleR: dl(turn, 0.1, 0.6, 1), kneePoleL: dl(turn, -0.1, 0.6, 1),
      handR: [0.02, 1.15, rope - 0.04], handL: [0.02, 1.15, -rope + 0.04], elbowPoleR: dl(turn, 1, -0.4, -0.3), elbowPoleL: dl(turn, -1, -0.4, -0.3),
      face: blinking(hi ? F.grin : F.happy, f, 61)}};
  const ph = (((t - SW0) / SW_T) % 1 + 1) % 1;
  const push = Math.exp(-Math.pow((ph - 0.02) / 0.09, 2)) + Math.exp(-Math.pow((ph - 1.02) / 0.09, 2));
  const dt = Math.PI / 2, dh: K3 = local([0, 1.18, 0], dt, 0, 0, 0.06 * push);
  const dad: Actor = {pos: [SWING_PIVOT[0] - 3.0, 0, SWING_PIVOT[2] + 0.6], s: S_ADULT, style: DAD_STYLE,
    pose: {hips: dh, turn: dt, lean: fwdLean(dt, 0.08 + 0.16 * push),
      footR: {p: dl(dt, 0.2, 0.034, 0.32), heading: dt - 0.15}, footL: {p: dl(dt, -0.2, 0.034, -0.34), heading: dt + 0.3, toe: 0.2},
      handR: local(dh, dt, 0.26, 0.78 + 0.08 * push, 0.5 + 0.42 * push), handL: local(dh, dt, -0.26, 0.78 + 0.08 * push, 0.5 + 0.42 * push),
      face: blinking(push > 0.4 ? F.grin : F.smile, f, 62)}};
  return [dad, kid];
}

function crowd3(t: number, d: NewDeck): Actor[] {
  if (t < LONDON - 0.5 || t >= SHUT) return [];
  const f = t * BR_FPS, S = d.S;
  return CROWD.map((c) => {
    const seed = 80 + c.i, {style, hat} = crowdStyle(c.i), s = S_ADULT * (0.9 + hsh(c.i * 19) * 0.16);
    const zAt = (tau: number) => c.z0 + c.dir * c.v * (tau - LONDON);
    const z = zAt(t), xd = MX + c.lane;
    const turn = (c.dir > 0 ? 0 : Math.PI) + (hsh(c.i * 23) - 0.5) * 0.12;
    // as the deck swings each walker widens the stance and times the steps to it: everyone ends up on the bridge's beat
    const tempo = 1 + (hsh(c.i * 29) - 0.5) * 0.12;
    const ph = (tau: number) => (2 * Math.PI * tau * lerp(tempo, 1, syncK(tau))) / SWAY_T + lerp(c.own, c.dir > 0 ? 0 : Math.PI, syncK(tau));
    const w = stepFeet({t, hip: (tau) => [xd, zAt(tau)], ph, pos: [xd, 0, z], s, turn, width: 0.16 + S * 0.3, lift: 0.26 + 0.12 * hsh(c.i * 31), drop: 0.1 + 0.05 * hsh(c.i * 37)});
    const sway = -Math.sin(d.ph) * clamp(S * 4, 0, 0.5);
    const bal = clamp(S * 2.5);
    const amp = 0.2 + 0.14 * hsh(c.i * 41);
    const [sR, sL] = swingHands(w.hips, turn, w.fwdR, amp * (1 - bal));
    const handR = mix3(sR, local(w.hips, turn, 0.8, 0.85, 0.1), bal), handL = mix3(sL, local(w.hips, turn, -0.8, 0.85, 0.1), bal);
    const calm = [F.smile, F.calm, F.smirk, F.happy, {...F.calm, mouth: 'talk', talk: {w: 0.16, h: 0.1 * Math.abs(Math.sin(f * 0.7 + c.i))}} as Face3][c.i % 5];
    const face = S > 0.2 ? (c.i % 3 === 0 ? F.scared : c.i % 3 === 1 ? F.worried : F.frown) : S > 0.05 ? (c.i % 2 ? F.calm : F.stern) : calm;
    return {pos: [xd + newDeckX(z, d) + 0.05 * Math.sin(d.ph) * (0.3 + syncK(t)), newDeckY(z), z], s, style, hat,
      pose: {hips: w.hips, turn, lean: [Math.sin(turn) * 0.2 + sway * 0.5, Math.cos(turn) * (0.14 + 0.1 * hsh(c.i * 43))],
        head: {tilt: sway * 0.4 + (hsh(c.i * 47) - 0.5) * 0.16, turn: turn + (hsh(c.i * 53) - 0.5) * 0.6},
        footR: w.footR, footL: w.footL, handR, handL, face: blinking(face, f, seed)}} as Actor;
  });
}

function platoon3(t: number): Actor[] {
  if (t < bs(29)) return [];
  const out: Actor[] = [], f = t * BR_FPS, s = S_ADULT;
  const go = bs(31) + 0.15;
  for (let r = 0; r < 3; r++) for (const c of [-1, 0, 1]) {
    const i = r * 3 + c + 1, seed = 200 + i;
    const v = 0.92 + hsh(seed) * 0.2, own = hsh(seed * 3) * 2 * Math.PI, g0 = go + hsh(seed * 7) * 0.35; // each on his own beat, on purpose
    const x = MX + c * 1.05 + (hsh(seed * 5) - 0.5) * 0.12, z0 = -23.2 - r * 1.3;
    const zAt = (tau: number) => z0 + v * Math.max(0, tau - g0);
    const z = zAt(t), pos: V3 = [x, newDeckY(z), z], turn = (hsh(seed * 11) - 0.5) * 0.1;
    const ph = (tau: number) => (Math.max(0, tau - g0) / (1.0 + 0.2 * hsh(seed * 13))) * 2 * Math.PI + own;
    const w = stepFeet({t, hip: (tau) => [x, zAt(tau)], ph, pos, s, turn, lift: 0.32 + 0.1 * hsh(seed * 17)});
    const [hR, hL] = swingHands(w.hips, turn, w.fwdR, 0.24 + 0.1 * hsh(seed * 19));
    const face = t > g0 ? (i % 3 === 0 ? F.smirk : i % 3 === 1 ? F.smile : F.calm) : i % 2 ? F.stern : F.calm;
    out.push({pos, s, style: armyStyle(i), hat: ARMY_HAT,
      pose: {hips: w.hips, turn, lean: fwdLean(turn, 0.06 + 0.12 * w.e), head: {tilt: (hsh(seed * 23) - 0.5) * 0.12}, footR: w.footR, footL: w.footL, handR: hR, handL: hL, face: blinking(face, f, seed)}});
  }
  // the officer: a raised hand, then a wave that sends them over loose, talking as he waves
  const up = seg(t, bs(30) + 0.4, bs(30) + 0.8) * (1 - seg(t, be(31), be(31) + 0.4));
  const wave = Math.sin(Math.max(0, t - go) * 7) * seg(t, go, go + 0.3);
  const turn = -0.75, hips: K3 = [0, 1.21, 0];
  const SHAPES = ['A', 'E', 'closed', 'O', 'I', 'M', 'A', 'closed'];
  const talking = t > go && t < go + 1.6;
  out.push({pos: [MX + 2.15, 0, -21.9], s: S_ADULT * 1.04, style: OFFICER_STYLE, hat: OFFICER_HAT,
    pose: {hips, turn, lean: fwdLean(turn, 0.04), head: {tilt: -0.05},
      footR: {p: dl(turn, 0.24, 0.034, 0.02), heading: turn - 0.4}, footL: {p: dl(turn, -0.24, 0.034, -0.04), heading: turn + 0.35},
      handR: local(hips, turn, 0.45 + 0.22 * wave * up - 0.15 * up, mix(0.35, 2.25, up), 0.12 + 0.1 * up), handL: local(hips, turn, -0.42, 0.42, -0.02),
      elbowPoleL: dl(turn, -1, 0, -0.4), elbowPoleR: dl(turn, 1, -0.3, -0.2),
      face: blinking(talking ? {...F.stern, mouth: 'talk', talk: MOUTHS[SHAPES[Math.floor(f / 3) % SHAPES.length]]} : up > 0.5 ? F.stern : F.calm, f, 300)}});
  return out;
}

// ---------------- the one shot ----------------
type Key = [number, Cam];
/** a key from a target and where the camera sits around it (yaw 0 = camera on the +z side; pitch up from level) */
/*
 * the kit's lens (camera_and_cuts.md §1): wide and close, base 87.7°, tight 74°, never under 70°.
 * The keys below were framed with long lenses (42-58°); each one is turned into a wide lens and the camera moved in along
 * its own line of sight until the subject is the same size: same framing, more world around it, real perspective.
 */
const WIDE = (fov: number) => clamp(fov * 1.45, 72, 86);
const IN = (fov: number) => Math.tan((fov * Math.PI) / 360) / Math.tan((WIDE(fov) * Math.PI) / 360);
const K = (time: number, target: V3, yawDeg: number, pitchDeg: number, dist0: number, fov0: number, roll = 0): Key => {
  const dist = dist0 * IN(fov0), fov = WIDE(fov0);
  const y = (yawDeg * Math.PI) / 180, p = (pitchDeg * Math.PI) / 180;
  return [time, {x: target[0] + dist * Math.sin(y) * Math.cos(p), y: target[1] + dist * Math.sin(p), z: target[2] + dist * Math.cos(y) * Math.cos(p), tx: target[0], ty: target[1], tz: target[2], fov, roll}];
};
/** a free key: where the camera is, what it looks at (the passes between shots, kept clear of chains, towers and people) */
const P = (time: number, p: V3, t: V3, fov: number, roll = 0): Key => {
  const k = IN(fov);
  return [time, {x: t[0] + (p[0] - t[0]) * k, y: t[1] + (p[1] - t[1]) * k, z: t[2] + (p[2] - t[2]) * k, tx: t[0], ty: t[1], tz: t[2], fov: WIDE(fov), roll}];
};
/** a free key placed exactly where written (only the lens is widened) */
const PA = (time: number, p: V3, t: V3, fov: number): Key => [time, {x: p[0], y: p[1], z: p[2], tx: t[0], ty: t[1], tz: t[2], fov: WIDE(fov), roll: 0}];
/**
 * one shot, no cuts. Each line of the voice gets one framing that holds and drifts in; the speed is in the short moves between them.
 * The rules it is built on: a face to camera in every beat, the camera at the characters' height and inside the bridge with them,
 * three sizes per beat (boots, people, the whole bridge), nothing crossing a face, and a last frame that matches the first.
 * [target at the start, at the end], [yaw], [pitch], [distance], [lens]
 */
type Pair = [number, number];
const SH = (a: number, b: number, tA: V3, tB: V3, yaw: Pair, pitch: Pair, dist: Pair, fov: Pair, roll: Pair = [0, 0]): Key[] =>
  [K(a, tA, yaw[0], pitch[0], dist[0], fov[0], roll[0]), K(b, tB, yaw[1], pitch[1], dist[1], fov[1], roll[1])];
/** a point on the head of the column, at time s */
const col = (s: number, x: number, y: number, dz: number): V3 => [x, y, frontZ(s) + dz];
/** a shot that travels with the column from a to b */
const MARCHING = (a: number, b: number, x: number, y: number, dz: Pair, yaw: Pair, pitch: Pair, dist: Pair, fov: Pair, roll: Pair = [0, 0]) =>
  SH(a, b, col(a, x, y, dz[0]), col(b, x, y, dz[1]), yaw, pitch, dist, fov, roll);
const LAST = platoon(BRIDGE_DUR)[1].pos; // the front man of today's platoon, on the last frame
const KEYS: Key[] = [
  // 0 «جنود راجعين للثكنة، ماشين صفوف»: a soldier's face coming at us, then a pull-back that finds the whole column behind him
  ...MARCHING(0, A(0, 0.4), 0, 1.5, [0, 0], [184, 187], [1, 2], [2.3, 2.7], [52, 52]),
  K(A(0, 0.92), col(A(0, 0.92), 0, 1.1, 2.2), 200, 17, 8.6, 54),
  // 1 «يسار، يمين، يسار»: the left file from just ahead, low on the boots, the lens moving back with them (outside the file, clear of the tower)
  ...MARCHING(A(1, 0.2), A(1, 0.92), -1.15, 0.55, [0.2, 0.2], [208, 214], [10, 9], [3.2, 3.0], [46, 46]),
  // 2 «يطلعون على جسر حديد معلّق فوق النهر»: back along the deck: the whole bridge, the column at its far end
  ...SH(A(2, 0.22), A(2, 0.9), [0, 1.9, 10], [0, 1.9, 9], [185, 183], [11, 9], [25, 21.5], [54, 54]),
  // 3 «والجسر يبدأ يهتز تحت رجولهم»: in front of them, at their height, and the planks start to move
  ...MARCHING(A(3, 0.2), A(3, 0.88), 0, 1.15, [0.4, 0.4], [168, 163], [4, 3], [5.4, 4.5], [54, 54]),
  K(A(3, 1.05), col(A(3, 1.05), 0, 1, 0), 160, 52, 6.4, 54), // up over the chain
  // 4 «له إيقاع خاص يهتز عليه»: out to the side, the column small on a span that rises and falls
  ...SH(A(4, 0.2), A(4, 0.92), col(A(4, 0.2), 0, 1.3, 2.2), col(A(4, 0.92), 0, 1.3, 2.2), [122, 114], [8, 7], [13, 11.5], [56, 56]),
  K(A(5, -0.02), col(A(5, -0.02), 0.2, 1, 1), 152, 46, 8, 54), // back over the chain, inside
  // 5 «والصدفة إن خطوة الجنود جاية»: over the first rows, looking down the column
  ...MARCHING(A(5, 0.24), A(5, 0.88), 0, 1.0, [1.4, 1.4], [168, 173], [20, 17], [6.6, 5.8], [54, 54]),
  // 6 «على نفس إيقاعه بالضبط»: boots and planks on one beat
  ...MARCHING(A(6, 0.25), A(6, 0.9), 0.1, 0.9, [2.6, 2.6], [104, 96], [7, 6], [9.5, 8.6], [46, 46], [0.03, 0.03]),
  // 7 «فكل خطوة تنزل باللحظة المناسبة وتزيد الهزة»: low in front of them while the bounce grows
  ...MARCHING(A(7, 0.15), A(7, 0.8), 0, 1.25, [0.8, 0.8], [186, 170], [2, 3], [5.2, 4.2], [56, 56], [-0.03, 0.03]),
  P(A(7, 0.97), [3.4, 6.4, 5], [0, 1.6, 12], 54), // up over the chain, past the north-east tower on its outer side
  P(A(8, 0.06), [7.8, 5.2, 19.5], [-6, 1.8, 25], 52),
  // 8–9 «زي المرجيحة... كل مرة تطير أعلى»: the swing on the bank, a slow orbit as it climbs
  ...SH(A(8, 0.3), A(8, 0.95), [SWING_PIVOT[0] + 0.5, 1.9, SWING_PIVOT[2]], [SWING_PIVOT[0] + 0.5, 2.0, SWING_PIVOT[2]], [34, 44], [5, 5], [8.8, 7.9], [50, 50]),
  K(A(9, 0.5), [SWING_PIVOT[0] + 0.5, 2.2, SWING_PIVOT[2]], 56, 4, 7.0, 50),
  // swing to bridge: round the outside of the north-west tower, low over the river, to the front of the column (no stone, no stays in the lens)
  PA(A(9, 0.98), [-8.5, 6, 21], [0, 1.2, 6], 52),
  PA(A(10, 0.3), [-6.8, 4.2, -1.5], [0, 1.1, -0.5], 52),
  // 10–11 «ولو كانوا ماشين كل واحد على كيفه...»: in front of them again: every man on his own beat, looking around
  ...SH(A(10, 0.5), A(11, 0.9), col(A(10, 0.5), 0, 1.0, 0.9), col(A(11, 0.9), 0, 1.05, 0.7), [172, 188], [13, 8], [7.2, 5.4], [54, 54]),
  // 12 «بس خطواتهم كلها وحدة»: the boots together again, seen from above over the west rail (no rail across a face)
  ...MARCHING(A(12, 0.22), A(12, 0.88), -0.4, 0.2, [1.2, 1.2], [262, 268], [56, 52], [6.2, 5.6], [46, 46]),
  // 13 «تعجبهم الهزة، فيدوسون معها أكثر»: from below, their grins
  ...MARCHING(A(13, 0.16), A(13, 0.82), 0, 1.45, [0.5, 0.4], [174, 184], [-5, -6], [4.0, 3.2], [58, 58], [0.05, -0.03]),
  P(A(13, 1.0), [1.7, 7.9, -13.2], [BOLT[0], BOLT[1] - 0.4, BOLT[2]], 50), // up between the chains and over the east one
  // 14 «لين ينكسر برغي بالجسر»: the pin through the tower that holds the whole chain, held still through the snap
  ...SH(A(14, 0.24), BREAK + 0.12, [BOLT[0], BOLT[1] - 0.08, BOLT[2] + 0.15], [BOLT[0], BOLT[1] - 0.08, BOLT[2] + 0.15], [-30, -24], [10, 8], [3.4, 2.8], [46, 46]),
  // 15 «ويطيح طرفه بالنهر، والجنود معه»: back and wide before it goes: the end drops into the river with everyone on it
  ...SH(FALL - 0.02, A(15, 0.9), [0, 0.4, -10.8], [0, -0.1, -11.5], [66, 58], [17, 15], [17.5, 13.5], [54, 54]),
  P(A(16, 0.02), [15.5, 9.6, -24], [0, -0.2, -12.5], 54), // round the outside of the south-east tower
  PA(A(16, 0.12), [3.4, 3.0, -21.8], [0.1, -0.5, -13], 50), // behind the south-east tower, not through it
  // 16 «ومن حظهم، النهر هذاك اليوم كان واطي»: from the south bank, between the towers: standing in it, knee deep
  ...SH(A(16, 0.28), A(16, 0.92), [0.1, -0.55, -13.0], [0.1, -0.5, -13.2], [170, 176], [33, 28], [7.4, 6.3], [50, 50]),
  // 17 «فيطلعون كلهم عايشين»: up the bank at us, all of them
  ...SH(A(17, 0.2), A(17, 0.95), [0, 0.9, -15.4], [0, 1.15, -16.4], [184, 189], [9, 5], [6.2, 5.0], [52, 52]),
  // 18 «وبعد سنين طويلة»: straight up, over the clouds, down the river...
  P(A(18, 0.14), [5, 15, -30], [22, 8, -6], 54),
  K(A(18, 0.36), [72, 34, 0], 262, 13, 55, 54),
  K(A(18, 0.64), [215, 28, 0], 268, 15, 55, 54),
  // 18–19 «لندن تفتح جسر جديد للمشاة، ويمشي عليه آلاف»: ...and out of them over today's city
  ...SH(A(18, 0.92), A(19, 0.85), [MX, 3, 0], [MX, 2, 0.5], [304, 313], [19, 16], [42, 31], [54, 54]),
  // 20–21 «وهالمرة ما فيه جنود، كل واحد ماشي على كيفه»: beside the deck, walking along with the ones coming at us
  ...SH(A(20, 0.32), A(21, 0.9), [MX + 0.3, 1.35, 2.5], [MX + 0.3, 1.4, 3.5], [388, 398], [20, 17], [8.6, 6.9], [52, 52]),
  // 22 «بس الجسر يميل تحتهم شوي»: round to look straight down the deck as it starts to swing
  ...SH(A(22, 0.22), A(22, 0.9), [MX, 1.4, 4], [MX, 1.4, 4], [386, 382], [15, 14], [11.5, 10], [54, 54]),
  // 23 «فكل واحد يميل معه عشان ما يطيح»: in on them, leaning with it
  ...SH(A(23, 0.2), A(23, 0.92), [MX, 1.6, 2.6], [MX, 1.6, 2.6], [392, 398], [20, 18], [8.4, 7.4], [54, 54], [0.02, -0.02]),
  // 24 «تصير خطوات الآلاف كلها»: the feet from the side, falling into one step
  ...SH(A(24, 0.2), A(24, 0.95), [MX + 0.7, 1.75, 2.4], [MX + 0.7, 1.75, 1.6], [426, 434], [9, 8], [6.8, 5.8], [46, 46]),
  PA(A(25, 0.0), [MX + 1.6, 4.4, 4.6], [MX, 1.4, 1.5], 56), // over the heads, never through them
  // 25 «على إيقاع الجسر، زي الجنود بالضبط»: the whole crowd as one body, swinging
  ...SH(A(25, 0.22), A(25, 0.92), [MX, 1.4, 1.5], [MX, 1.4, 1.5], [338, 332], [19, 17], [11, 10], [58, 58], [0.03, -0.03]),
  // 26 «والجسر يميل أكثر وأكثر»: up and out over the end: the whole span bending from side to side
  ...SH(A(26, 0.22), A(26, 0.9), [MX, 0.6, 1], [MX, 0.6, 2], [368, 362], [25, 22], [30, 25], [52, 52]),
  P(SHUT - 0.04, [MX + 5, 6.2, 26], [MX + 18, -1, 8], 50), // the camera looks off down the river; meanwhile the bridge empties
  P(SHUT + 0.06, [MX + 5, 5.8, 26], [MX + 17.5, -0.8, 8.4], 50),
  // 27 «لين يسكّرونه بعد يومين»: the barrier across the empty bridge
  ...SH(A(27, 0.25), A(27, 0.95), [MX, 1.45, 17.6], [MX, 1.45, 17.6], [372, 366], [7, 6], [7.2, 6.0], [50, 50]),
  P(A(28, 0.1), [MX + 8.5, 3, 15], [MX + 2.4, 0.6, 4], 52), // off the end and out over the water
  // 28–29 «ويصرفون ملايين... قطع تمسك تمايله»: along the side of the deck, the yellow dampers going on one after another
  ...SH(A(28, 0.32), A(29, 0.92), [MX + 2.3, 0.45, 1.0], [MX + 2.3, 0.45, -1.0], [406, 414], [3, 2], [5.4, 4.8], [54, 54]),
  P(A(30, 0.02), [MX + 5.5, 4.6, -11], [MX + 1.5, 1.4, -20], 54),
  // 30 «وعشان كذا، للحين، الجيوش تأمر جنودها»: from the bridge end: a platoon and its officer, facing us
  ...SH(A(30, 0.24), A(30, 0.94), [MX + 0.35, 1.5, -22.6], [MX + 0.45, 1.5, -22.4], [372, 366], [7, 5], [9.0, 7.6], [52, 52]),
  // 31 «يكسرون خطوتهم، كل ما يقطعون جسر»: over they come, every man on his own beat; the last frame is the first one again
  K(A(31, 0.3), [MX + 0.2, 1.0, -21.9], 364, 6, 6.2, 53),
  K(BRIDGE_DUR - 0.1, [LAST[0], LAST[1] + 1.5, LAST[2]], 364, 1, 2.3, 52),
];

/*
 * the camera after the kit's review (camera_and_cuts.md: never inside a mesh, nothing at the lens, no sweep across a face).
 * CAM.kit = false (or test variant 10) gives back the camera as it was. Three moves are fixed:
 *  - «يسار، يمين، يسار»: the tower pushed the lens sideways into the front man's chest; it now stays between the files, ahead of them.
 *  - «بس خطواتهم كلها وحدة» → «تعجبهم الهزة»: the drop from over the west rail to the front of the column went through
 *    the front man's hat; it now goes forward first, above the heads and ahead of the front row, then down in front of them.
 *  - «فيطلعون كلهم عايشين»: they came up the bank through the lens; the camera now rises over them as they arrive.
 *  - «وبعد سنين طويلة»: the climb out passed through the south-east back stay; it now rises on the centre line, clear of
 *    the stays and towers, and turns down the river only once it is above them.
 */
export const CAM = {kit: true};
const camKit = (keys: Key[]): Key[] => {
  const drop = new Set([A(1, 0.2), A(1, 0.92), A(17, 0.95), A(18, 0.14)]);
  const tF = A(12, 0.97);
  return [...keys.filter(([t]) => !drop.has(t)),
    // «يسار، يمين، يسار»: the tower pushed the lens sideways into the front man's chest; now from between the files, 3 m ahead, faces and boots
    ...MARCHING(A(1, 0.2), A(1, 0.92), -0.9, 0.6, [0.2, 0.2], [172, 168], [9, 8], [4.6, 4.3], [46, 46]),
    PA(tF, [-0.9, 4.7, frontZ(tF) - 1.8], col(tF, -0.2, 1.2, 0.4), 50),
    K(A(17, 0.95), [0, 1.15, -16.4], 189, 24, 5.6, 52),
    PA(A(18, 0.04), [-0.2, 5.2, -21.4], [0, 0.6, -17.6], 52),
    PA(A(18, 0.16), [0.2, 10.5, -25.5], [22, 8, -6], 54),
  ];
};
const pathOf = (keys: Key[]): Key[] => [...keys].sort((a, b) => a[0] - b[0]);
// smooth camera: every channel (position, target, lens, roll) goes through the keys on a monotone cubic in time
// (no overshoot), then the whole path is low-passed with a gaussian, so speed and turning change gently everywhere:
// no jumps, no jerks, no sudden stops. Sampled once per frame and read back with a cubic between samples.
const CAM_SIGMA = 0.35; // seconds: light, so the holds stay holds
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
const samplesOf = (PATH: Key[]) => {
  const xs = PATH.map((k) => k[0]);
  const ch = (f: (k: Cam) => number) => {const ys = PATH.map(([, k]) => f(k)); return {ys, m: monoSlopes(xs, ys)};};
  const chans = [ch((k) => k.x), ch((k) => k.y), ch((k) => k.z), ch((k) => k.tx), ch((k) => k.ty), ch((k) => k.tz), ch((k) => k.fov), ch((k) => k.roll ?? 0)];
  const pad = Math.ceil(CAM_SIGMA * 3 * CAM_HZ), N = Math.ceil(BRIDGE_DUR * CAM_HZ) + 1;
  const raw = chans.map((c) => Array.from({length: N + 2 * pad}, (_, i) => hermite(xs, c.ys, c.m, (i - pad) / CAM_HZ)));
  // keep the raw path out of the ground before smoothing too
  for (let i = 0; i < N + 2 * pad; i++) raw[1][i] = Math.max(raw[1][i], groundY(raw[2][i]) + 0.25, -0.75);
  // the old bridge is solid: a move never passes through a tower (the chain crossings are lifted after the smoothing, below)
  const OLD_END = A(18, 0.1);
  for (let i = 0; i < N + 2 * pad; i++) {
    if ((i - pad) / CAM_HZ > OLD_END) break;
    let x = raw[0][i], z = raw[2][i];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cx = sx * TOWER_X, cz = sz * TOWER_Z, hx = 0.48 + 1.0, hz = 0.55 + 1.0;
      if (raw[1][i] < TOWER_H + 0.8 && Math.abs(x - cx) < hx && Math.abs(z - cz) < hz) {
        const px = hx - Math.abs(x - cx), pz = hz - Math.abs(z - cz);
        if (px < pz) x = cx + Math.sign(x - cx || sx) * hx; else z = cz + Math.sign(z - cz || sz) * hz;
      }
    }
    raw[0][i] = x; raw[2][i] = z;
  }
  const w: number[] = []; let ws = 0;
  for (let k = -pad; k <= pad; k++) {const v = Math.exp(-0.5 * (k / (CAM_SIGMA * CAM_HZ)) ** 2); w.push(v); ws += v;}
  const sm = raw.map((r) => Array.from({length: N}, (_, i) => {let a = 0; for (let k = 0; k < w.length; k++) a += w[k] * r[i + k]; return a / ws;}));
  // where a move crosses the side of the old span it goes over the chain, never through it or past a hanger at the lens:
  // each crossing gets a smooth rise and fall in time (raised cosine, 0.4 s each side), just high enough
  const chainY = (z: number) => CHAIN_TOP - 5.85 * Math.sin(Math.PI * clamp((TOWER_Z - z) / (2 * TOWER_Z), 0, 1));
  for (let pass = 0; pass < 3; pass++) {
    const low = (i: number) => {
      const x = sm[0][i], y = sm[1][i], z = sm[2][i];
      if (i / CAM_HZ > OLD_END || Math.abs(z) > TOWER_Z || Math.abs(Math.abs(x) - TOWER_X) > 0.65 || y < -0.2) return 0;
      return Math.max(0, chainY(z) + 0.7 - y);
    };
    for (let i = 0; i < N; i++) {
      if (low(i) <= 0) continue;
      let j = i, amp = 0; while (j < N && low(j) > 0) {amp = Math.max(amp, low(j)); j++;}
      const R = 12;
      for (let k = Math.max(0, i - R); k < Math.min(N, j + R); k++) {
        const e = k < i ? (k - (i - R)) / R : k >= j ? (j + R - k) / R : 1;
        sm[1][k] += amp * 0.5 * (1 - Math.cos(Math.PI * clamp(e, 0, 1)));
      }
      i = j + R;
    }
  }
  return sm;
};
const CAM_SAMPLES_OLD = samplesOf(pathOf(KEYS));
const CAM_SAMPLES_KIT = samplesOf(pathOf(camKit(KEYS)));
const camKitOn = () => CAM.kit && DBG.v !== 10;
const camSamples = () => (camKitOn() ? CAM_SAMPLES_KIT : CAM_SAMPLES_OLD);
export function camAt(t: number): Cam {
  const CAM_SAMPLES = camSamples();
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

// ---------------- the light of each act ----------------
/*
 * Rick's moves the time of day with the story. Here it is one day and then another:
 * bright day on the road and the bridge, golden afternoon while the bounce builds, dusk the moment the bolt goes,
 * a cool hazy morning in today's London, and a golden end. Each change happens inside a camera move.
 * sun: colour, strength, where it sits (lower = longer shadows); sky light; haze colour; a colour wash over the frame.
 */
type Grade = {sun: string; si: number; off: V3; sky: string; gnd: string; hi: number; fog: string; env: number; bg: number; wash: string; wo: number; haze: string; ho: number; bloom: number; ex: number; ct: number};
const DAY: Grade = {sun: '#ffd7a3', si: 5.6, off: [-40, 31, 36], sky: '#c4e2ff', gnd: '#8a8f5e', hi: 0.72, fog: '#b9c6d6', env: 1.0, bg: 1.05, wash: '#ffffff', wo: 0, haze: '#ffffff', ho: 0, bloom: 0.38, ex: 1.08, ct: 0.92};
const GOLD: Grade = {sun: '#ffb267', si: 5.8, off: [-48, 17, 38], sky: '#ffdcb5', gnd: '#7a6a48', hi: 0.78, fog: '#e2c7a2', env: 0.85, bg: 0.95, wash: '#ffd49c', wo: 0.12, haze: '#ffb25e', ho: 0.07, bloom: 0.5, ex: 1.28, ct: 0.92};
const DUSK: Grade = {sun: '#ffb98a', si: 5.0, off: [-50, 15, 30], sky: '#a9c0da', gnd: '#5d6570', hi: 1.08, fog: '#b4c2cf', env: 0.92, bg: 0.92, wash: '#bccbdc', wo: 0.2, haze: '#8fa9c4', ho: 0.06, bloom: 0.45, ex: 1.25, ct: 0.92};
const HAZE: Grade = {sun: '#fff0dc', si: 5.2, off: [-40, 33, 34], sky: '#d2e4ff', gnd: '#7f8a8a', hi: 0.76, fog: '#c9d3de', env: 1.0, bg: 1.0, wash: '#e2ebf5', wo: 0.14, haze: '#b6cbe6', ho: 0.08, bloom: 0.42, ex: 1.12, ct: 0.93};
const GLOW: Grade = {sun: '#ffd09a', si: 5.2, off: [-30, 20, 40], sky: '#cfe2ff', gnd: '#77806f', hi: 0.62, fog: '#d9d6cc', env: 0.95, bg: 1.0, wash: '#ffe9c8', wo: 0.14, haze: '#f0cf94', ho: 0.05, bloom: 0.45, ex: 1.08, ct: 0.93};
const GRADES: [number, Grade][] = [[0, DAY], [A(7, -0.1), DAY], [A(7, 0.12), GOLD], [BREAK, GOLD], [BREAK + 0.5, DUSK], [A(18, 0.45), DUSK], [A(18, 0.85), HAZE], [A(30, -0.08), HAZE], [A(30, 0.15), GLOW]];
const mixC = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
function gradeAt(t: number): Grade {
  let i = 0; while (i < GRADES.length - 2 && t >= GRADES[i + 1][0]) i++;
  const [ta, A] = GRADES[i], [tb, B] = GRADES[i + 1];
  const k = A === B ? 0 : ez(seg(t, ta, tb));
  const n = (x: number, y: number) => lerp(x, y, k);
  return {sun: mixC(A.sun, B.sun, k), si: n(A.si, B.si), off: [n(A.off[0], B.off[0]), n(A.off[1], B.off[1]), n(A.off[2], B.off[2])], sky: mixC(A.sky, B.sky, k), gnd: mixC(A.gnd, B.gnd, k),
    hi: n(A.hi, B.hi), fog: mixC(A.fog, B.fog, k), env: n(A.env, B.env), bg: n(A.bg, B.bg), wash: mixC(A.wash, B.wash, k), wo: n(A.wo, B.wo), haze: mixC(A.haze, B.haze, k), ho: n(A.ho, B.ho), bloom: n(A.bloom, B.bloom), ex: n(A.ex, B.ex), ct: n(A.ct, B.ct)};
}

// ---------------- whip blur ----------------
/** how fast the picture moves (frame heights per second): turning plus zooming, from the camera path itself */
const motionOf = (CAM_SAMPLES: number[][]) => {
  const N = CAM_SAMPLES[0].length, out: number[] = new Array(N).fill(0);
  const at = (i: number) => {
    const [x, y, z, tx, ty, tz, fov] = CAM_SAMPLES.map((c) => c[i]);
    const d = new THREE.Vector3(tx - x, ty - y, tz - z), L = d.length();
    return {d: d.normalize(), s: L * Math.tan((fov * Math.PI) / 360), h: Math.tan((fov * Math.PI) / 360)};
  };
  for (let i = 1; i < N; i++) {
    const a = at(i - 1), b = at(i);
    out[i] = (Math.acos(clamp(a.d.dot(b.d), -1, 1)) / (2 * a.h) + 0.5 * Math.abs(Math.log(b.s / a.s))) * CAM_HZ;
  }
  out[0] = out[1];
  // a touch of smoothing so the blur breathes in and out with the move
  return out.map((_, i) => { let a = 0, w = 0; for (let k = -3; k <= 3; k++) { const j = clamp(i + k, 0, N - 1), g = Math.exp(-0.5 * (k / 1.5) ** 2); a += out[j] * g; w += g; } return a / w; });
};
const MOTION_OLD = motionOf(CAM_SAMPLES_OLD), MOTION_KIT = motionOf(CAM_SAMPLES_KIT);
/** blur in px (1080 wide): none while a shot holds, rising only inside the fast moves between shots (Rick's whip-blur) */
const whipBlur = (t: number) => { const MOTION = camKitOn() ? MOTION_KIT : MOTION_OLD; const m = MOTION[clamp(Math.round(t * CAM_HZ), 0, MOTION.length - 1)]; return clamp((m - 0.9) * 2.2, 0, 5); };
/** the one stylised glitch, on the biggest beat: the bolt snapping */
const glitch = (t: number) => { const k = t - BREAK; return k < 0 || k > 0.32 ? 0 : (1 - k / 0.32) * (0.6 + 0.4 * Math.sin(k * 90)); };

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
        <mesh key={s} position={[BOLT[0] + s * (0.4 + 2.2 * k), BOLT[1] + 2.5 * k - 4.9 * k * k, BOLT[2] + 1.4 * k]} rotation={[k * 9 * s, k * 6, Math.PI / 2 + k * 12]}>
          <cylinderGeometry args={[0.1, 0.1, 0.65, 14]} /><meshStandardMaterial color="#c9ccd0" metalness={0.55} roughness={0.35} emissive="#ff4a1a" emissiveIntensity={Math.max(0, 2 - k * 3)} />
        </mesh>
      ))}
    </>
  );
};

// ---------------- the scene ----------------
const World: React.FC<{t: number; cam: Cam}> = ({t, cam}) => {
  const m = useGround();
  const cp: V3 = [cam.x, cam.y, cam.z];
  const old = t < LONDON;
  const d = oldDeck(t), nd = newDeck(t);
  // the sun follows the action, so shadows stay sharp wherever the camera flies
  const focus = useMemo(() => new THREE.Object3D(), []);
  const fx = clamp(cam.tx, -40, MX + 40), fzc = clamp(cam.tz, -40, 40);
  focus.position.set(fx, 0, fzc); focus.updateMatrixWorld();
  const g = gradeAt(t);
  const sunP: V3 = [fx + g.off[0], g.off[1], fzc + g.off[2]];
  const sunYaw = (p: V3) => Math.atan2(sunP[0] - p[0], sunP[2] - p[2]);
  const boltGlow = seg(t, A(14, 0.1), BREAK) * (0.8 + 0.2 * Math.sin(t * 30));
  const kitOn = KIT_CAST && DBG.v !== 1;
  const cast: Who[] = kitOn ? [] : old ? [...soldiers(t, d), ...swingCast(t)] : [...crowd(t, nd), ...platoon(t)];
  const next: Who[] = kitOn ? [] : old ? [...soldiers(t + GAIT_DT, d), ...swingCast(t + GAIT_DT)] : [...crowd(t + GAIT_DT, nd), ...platoon(t + GAIT_DT)];
  return (
    <>
      <Sky34 env={g.env} bg={g.bg} fog={g.fog} />
      {WORLD.kit && <Horizon fog={g.fog} old={old} />}
      <hemisphereLight args={WORLD.kit ? [mixC(g.sky, '#8eb2ff', 0.35), mixC(g.gnd, '#c9cfe0', 0.3), g.hi] : [g.sky, g.gnd, g.hi]} />
      <primitive object={focus} />
      <directionalLight position={sunP} target={focus} intensity={g.si} color={g.sun} castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0002} shadow-normalBias={0.03}
        shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={1} shadow-camera-far={160} />
      <Real>
        <Land t={t} m={m} />
        <BankSlopes m={m} />
        {old && <Town1831 m={m} t={t} />}
        {old && <Meadow t={t} />}
        {old && WORLD.kit && <KitBanks t={t} />}
        {old && WORLD.kit && <Ducks t={t} />}
        {old && WORLD.kit && <Butterflies t={t} patches={MEADOW} />}
        {old && <Swing theta={swingTheta(t)} m={m} />}
        {old && <OldBridge d={d} m={m} boltGlow={boltGlow} boltGone={t >= BREAK} />}
        {!old && <City m={m} />}
        {!old && <NewBridge d={nd} m={m} t={t} />}
      </Real>
      <Life t={t} old={old} />
      {!old && <Barrier z={MHALF + 0.6} show={nd.closed} />}
      {!old && <Barrier z={-MHALF - 0.6} show={nd.closed} />}
      {t > bs(17) && t < be(18) + 1 && <CloudField count={46} seed={34} area={[260, 10, 100]} center={[130, 36, 0]} size={[14, 34]} opacity={0.95} drift={t * 2} />}
      {old && <Sparks t={t} t0={BREAK} pos={BOLT} n={36} />}
      {old && <BoltBits t={t} />}
      {old && DBG.v !== 5 && <Splash t={t} t0={SPLASH} pos={[0, -1, -12.5]} size={1.3} />}
      {kitOn && <KitActors actors={DBG.v === 2 ? [] : (old ? [...soldiers3(t, d), ...swing3(t)] : [...crowd3(t, nd), ...platoon3(t)]).map((a) => DBG.v === 3 ? {...a, hat: undefined, musket: undefined} : a)} sunDir={g.off} site={{color: g.sun}} oldShare={DBG.v === 6 ? 0 : OLD_FACE_SHARE} noShadow={DBG.v === 4} waterY={WY}
        loose={old && DBG.v !== 2 ? [looseHat(t)].filter((h): h is LooseHat => !!h) : []} />}
      {!kitOn && cast.map((w, i) => {
        if (w.nudge) {
          const dx = cp[0] - w.pos[0], dz = cp[2] - w.pos[2], L = Math.hypot(dx, dz) || 1;
          w = {...w, pos: [w.pos[0] + (dx / L) * w.nudge, w.pos[1], w.pos[2] + (dz / L) * w.nudge]};
        }
        const f = facing(cp, w.pos, w.dir);
        const pose: Pose = w.dir ? gait({...w.pose, side: f.side, back: f.back}, cast[i], next.length === cast.length ? next[i] : undefined, cp) : w.pose;
        return <Fig key={i} look={w.look} pose={pose} face={w.face} position={w.pos} scale={w.scale ?? 1} castShadow sunYaw={sunYaw(w.pos)} pool={0.1}
          extra={w.gun ? musket(pose) : undefined} />;
      })}
    </>
  );
};

/*
 * the sound under the voice, so there is never a silent moment (Rick's: a bed all the way, a whoosh on every fast move):
 * a river bed for 1831, the march on the beat of the bridge, a whoosh in each whip, wind in the clouds, today's street.
 * [start, file (a bare name is one of the ep33 recorded sounds; a path is under public/), volume]
 */
const WHOOSHES: [number, number][] = (() => {
  const out: [number, number][] = [], MOTION = CAM.kit ? MOTION_KIT : MOTION_OLD;
  for (let i = 2; i < MOTION.length - 2; i++) {
    const m = MOTION[i];
    if (m < 1.1 || m < MOTION[i - 1] || m < MOTION[i + 1]) continue;
    const t = i / CAM_HZ;
    if (Math.abs(t - BREAK) < 0.8 || (t > bs(18) && t < A(18, 0.9))) continue; // the bolt has its own sound; the clouds have wind
    if (out.length && t - out[out.length - 1][0] < 0.6) { if (m > out[out.length - 1][1]) out[out.length - 1] = [t, m]; continue; }
    out.push([t, m]);
  }
  return out;
})();
/** Sound switches: MARCH 'sync' lands every boot on the frame the feet touch the deck (old = the first pass, half a step late). */
export const SOUND = {march: 'sync' as 'sync' | 'old'};
const MARCH_OLD: [number, string, number][] = (() => {
  const out: [number, string, number][] = [];
  for (let t = 0.3; t < BREAK - 0.05; t += STEP) {
    const loose = outOfStep(t);
    const swing = t > bs(8) - 0.2 && t < bs(10) + 0.2; // the swing on the bank: the march far off
    const v = (swing ? 0.06 : t > bs(13) ? 0.34 : 0.22);
    if (loose > 0.5) { for (let k = 0; k < 3; k++) out.push([t + hsh(t * 10 + k) * STEP, 'ep34_bridge/step.mp3', v * 0.45]); }
    else out.push([t, 'ep34_bridge/step.mp3', v]);
  }
  return out;
})();
// The soldiers' feet (stepFeet) land when their phase ph(τ)/π crosses a whole number: in step that is every STEP from t=0,
// all together; while they break step each man has his own offset, so each boot lands on its own frame.
const MARCH_SYNC: [number, string, number][] = (() => {
  const out: [number, string, number][] = [], dt = 1 / 240;
  const vol = (t: number) => (t > bs(8) - 0.2 && t < bs(10) + 0.2 ? 0.08 : t > bs(13) ? 0.16 : t < 4 ? 0.46 : t < 9 ? 0.46 + (0.12 - 0.46) * (t - 4) / 5 : 0.12); // loud at the start, then down into the background
  const phase = (t: number, seed: number) => t / STEP + (hsh(seed) - 0.5) * 1.8 * outOfStep(t);
  const MEN = [1, 5, 9, 14, 17]; // five men across the ranks stand in for the platoon when the steps come apart
  let prevG = 0;
  const prev = MEN.map((m) => Math.floor(phase(0, m)));
  out.push([0, 'ep34_bridge/march_boots.mp3', vol(0)]);
  for (let t = dt; t < BREAK - 0.05; t += dt) {
    const loose = outOfStep(t);
    if (loose < 0.03) {
      const g = Math.floor(t / STEP + 1e-6);
      if (g !== prevG) out.push([t, 'ep34_bridge/march_boots.mp3', vol(t)]);
      prevG = g;
      MEN.forEach((m, j) => { prev[j] = Math.floor(phase(t, m)); });
    } else {
      MEN.forEach((m, j) => {
        const k = Math.floor(phase(t, m));
        if (k !== prev[j]) out.push([t, `ep34_bridge/boot_${1 + ((k + j) & 1)}.mp3`, vol(t) * 0.55]);
        prev[j] = k;
      });
      prevG = Math.floor(t / STEP + 1e-6);
    }
  }
  return out;
})();
const MARCH = SOUND.march === 'sync' ? MARCH_SYNC : MARCH_OLD;
export const SFX34: [number, string, number][] = [
  [0, 'ep34_bridge/river_bed.mp3', 0.55], // the river under the old bridge
  ...MARCH,
  // camera whooshes removed (Momin: the camera sound is annoying)
  [BREAK - 0.05, 'iron_thud', 0.45], // the bolt gives
  [BREAK + 0.08, 'crash_hard', 0.26], // the deck comes down
  // wind through the clouds removed (Momin: the wind at the move to modern London is annoying)
  // street ambience removed: the recording carries a mains hum and an engine whine that read as a buzz
  [bs(31) + 0.2, 'boss_steps', 0.22], // the platoon walks over, loose
];
export const BridgeEpisode: React.FC<{noCaps?: boolean; atFrame?: number}> = ({noCaps = false, atFrame}) => {
  const now = useCurrentFrame();
  const frame = atFrame ?? now;
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const cam = camAt(t);
  const g = gradeAt(t);
  const blurPx = whipBlur(t), gl = glitch(t);
  // depth of field only on the close shots (Rick's macro shots of the mechanism); wide shots stay sharp to the horizon
  const camD = Math.hypot(cam.tx - cam.x, cam.ty - cam.y, cam.tz - cam.z);
  const focusRange = camD < 8 ? camD * 1.3 : camD * 1.3 + (camD - 8) * 12;
  const [ready, setReady] = useState(false);
  const [hold] = useState(() => delayRender('ep34 textures'));
  useEffect(() => { Promise.all([texReady, ready34]).then(() => { setReady(true); continueRender(hold); }); }, [hold]);
  return (
    <AbsoluteFill style={{background: '#000', direction: 'ltr', fontFamily: 'Cairo, sans-serif'}}>
      {ready && (
        <div style={{position: 'absolute', inset: 0, filter: `brightness(${g.ex.toFixed(3)}) contrast(${g.ct.toFixed(3)})` + (blurPx > 0.05 ? ` blur(${blurPx.toFixed(2)}px)` : ''), // a lift of the mids and a touch off the blacks: the picture reads in the sun
          transform: gl > 0 ? `translate(${(Math.sin(t * 173) * 14 * gl).toFixed(1)}px, ${(Math.cos(t * 131) * 8 * gl).toFixed(1)}px)` : undefined}}>
          <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false, preserveDrawingBuffer: true}} dpr={1}>
            <CamRig cam={cam} offsetY={-60} />
            {WORLD.kit && <FarPlane />}
            <CamPos.Provider value={[cam.x, cam.y, cam.z]}>
              <World t={t} cam={cam} />
            </CamPos.Provider>
            <Post dof={false} focus={[cam.tx, cam.ty, cam.tz]} focusRange={focusRange} bokeh={2.2} blurDim={0.1} aberration={0.0015 + gl * 0.012}
              ao={1.0} aoRadius={0.8} bloom={g.bloom} bloomThreshold={1.15} vignette={0.2} sat={0.1} />
          </ThreeCanvas>
        </div>
      )}
      {/* the colour of the act: a wash over the whole picture, and a soft glow of haze from the top of the frame */}
      {g.wo > 0.002 && <AbsoluteFill style={{background: g.wash, mixBlendMode: 'multiply', opacity: g.wo}} />}
      {g.ho > 0.002 && <AbsoluteFill style={{background: `radial-gradient(120% 70% at 30% 0%, ${g.haze} 0%, ${g.haze}00 75%)`, mixBlendMode: 'screen', opacity: g.ho * 4}} />}
      {gl > 0 && <AbsoluteFill style={{background: `linear-gradient(transparent ${(40 + 30 * Math.sin(t * 60)).toFixed(0)}%, #ffffff55 ${(42 + 30 * Math.sin(t * 60)).toFixed(0)}%, transparent ${(46 + 30 * Math.sin(t * 60)).toFixed(0)}%)`, mixBlendMode: 'screen', opacity: gl}} />}
      {!noCaps && <ChunkCaptions lines={capsV5 as unknown as CapLine[]} t={t} />}
      {HAS_VO && <Html5Audio src={staticFile('ep34_bridge/vo.wav')} />}
      {/* real recorded SFX (Freesound CC0, the ep33 set; see public/ep33_crumple/sfx/SOURCES.md), low under the voice */}
      {SFX34.map(([sec, file, vol]) => (
        <Sequence key={file + sec} from={Math.round(sec * BR_FPS)} layout="none">
          <Html5Audio src={staticFile(file.includes('/') ? file : `ep33_crumple/sfx/${file}.mp3`)} volume={vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
