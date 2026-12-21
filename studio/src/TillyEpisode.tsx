import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Html5Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CamRig, Cam, Post} from './three/common';
import {CapLine} from './components/Captions';
import {ChunkCaptions} from './components/ChunkCaptions';
import caps from './captions/tilly.words.json';
import {clamp, lerp} from './lib/anim';
import {ready35} from './scenes/tilly/assets35';
import {Beach, sandY, makePalm, GROUND_Y, type Swash} from './scenes/tilly/beach';
import {Flood, floodSurface, reachedAt} from './scenes/tilly/flood';
import {Actor, KitActors, S_ADULT, stepFeet, type K3} from './scenes/bridge/actors34';
import {blinking} from './scenes/bridge/cast34';
import {local, type Face} from './kit34/character/skeleton';
import {FACE_READ} from './kit34/character/paint';
import {DAD, F, GUARD, HOLLY, KID_FACE, MUM, TEACHER, TILLY, TILLY_SCHOOL, crowd35, kidStyle, pupil35} from './scenes/tilly/cast35';
import {Classroom, DESKS, SCREEN, TILLY_DESK, wc} from './scenes/tilly/classroom';
import {QUAKE, PUSH, SEA0, SPLIT, Undersea} from './scenes/tilly/undersea';
import VOENV from './scenes/tilly/voenv35.json';
import {alive, type Act} from './scenes/tilly/alive35';
import {COLS_T, GLOBE_IN, GLOBE_OUT, Globe, TOTAL, globeCam, hitCount, readyGlobe} from './scenes/tilly/globe';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/*
 * حلقة 35 — تيلي سميث والتسونامي (26 ديسمبر 2004، شاطئ ماي خاو، بوكيت)
 * نفس مفاهيم حلقة 34: لقطة وحدة بدون قطع، شخصيات السكل (cartoon-shorts-kit) جوّا عالم 3D بخامات حقيقية، مشي طبيعي.
 * الصوت: public/ep35_tilly/vo.wav (70.65 ث). أوقات الكلمات من tools/ep35_tilly_words.json.
 */
export const TL_FPS = 30;
export const TILLY_DUR = 71.0;
export const TILLY_FRAMES = Math.round(TILLY_DUR * TL_FPS);

const ez = (x: number) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const sm = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const env = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], ez((t - k[i][0]) / (k[i + 1][0] - k[i][0])));
  return k[k.length - 1][1];
};

// ---------------- talking (Momin, Dec 16: like Rex: the mouth moves on every syllable of the line, the head nods on the stresses) ----------------
/** the voice's syllable envelope (0..1, 30 per second, from vo.wav): a peak on each syllable, a dip between them */
export const voAt = (t: number) => { const u = clamp(t * 30, 0, VOENV.length - 1), i = Math.floor(u), j = Math.min(i + 1, VOENV.length - 1); return lerp(VOENV[i], VOENV[j], u - i); };
const OPEN_M = new Set(['talkA', 'talkB', 'teeth', 'grin', 'laugh', 'o']);
/** a face that says the line: the old mouth shapes follow the voice; between syllables the mouth goes back to the face's own (closed) mouth */
function lips(face: Face, t: number, on: boolean, big = 0): Face {
  if (!on || !face.ox) return face;
  // (Momin, Dec 16 07:47: «حركة التم كثير سريعة»): the mouth holds each shape ~0.17 s (animated on fives, like a hand-made cartoon),
  // reading the voice averaged over that hold, so it follows the syllables and not every frame of loudness
  const H = big > 0.3 ? 0.2 : 0.17, t0 = Math.floor(t / H) * H;
  let v = 0; for (let i = 0; i < 5; i++) v += voAt(t0 + (i + 0.5) * H / 5); v = (v / 5) * (1 + big);
  const base = face.ox.mouth ?? 'line', shut = OPEN_M.has(base) ? 'line' : base;
  const mouth = v < 0.16 ? shut : v < 0.5 ? 'talkA' : big > 0.3 && v > 0.85 ? 'laugh' : 'talkB';
  return {...face, ox: {...face.ox, mouth}};
}
/** in a window of seconds (soft edges so a head settles) */
const win = (t: number, a: number, b: number, e = 0.15) => sm(a - e, a, t) * (1 - sm(b, b + e, t));
/** a head nod on the stresses: the voice's rise (0..1) */
const beat = (t: number) => Math.max(0, voAt(t) - voAt(t - 0.1));

// ---------------- beats (seconds on the voice) ----------------
/** the cut under the foam: from the beach into the TV in the classroom (hidden by the bubbles) */
export const CUT_CLASS = 11.72;
/** Momin, Dec 16: «بدي نستخدم الوجوه تاعتنا مع تعابيرها كلها»: our own Mizwala faces on everybody */
const OLD_SHARE = 1;
/** through the TV, into the same diagram made real: under the sea (the screen fills the frame at this moment) */
export const CUT_SEA = 16.95;
/** «والحين»: up out of the water, back on the beach with Tilly (under a wash of bubbles) */
export const CUT_BEACH2 = 21.6;
export const W = {
  tilly: 2.78, beach: 5.12, walk: 6.1, notice: 7.04, foam: 10.34, foam2: 11.18, clip: 12.2, teacher: 14.76, quake: 16.36, lift: 17.82,
  push: 19.4, tsunami: 21.1, now: 21.6, change: 23.78, ten: 26.46, said: 27.08, mum: 30.5, believed: 31.46,
};

// ---------------- the swash: every run-up a little further, frothing more ----------------
const SW_P = 6.5, SW_OFF = 0.3 * SW_P - W.foam + 2 * SW_P; // a run-up peaks right on «رغوة»
export function swashAt(t: number): Swash {
  const Rmax = env([[0, 2.0], [5, 2.3], [7, 2.9], [9.8, 3.9], [11.2, 4.2], [22, 6.2], [24.6, 6.8], [26.5, 1.4]], t);
  // after «يتغير» the sea draws back: the waterline goes out ~5 m and the swash dies to a thin lip; the sand it leaves stays wet (dark, not glassy)
  const sea = env([[0, 0], [21, 0.02], [24.6, 0.11], [29, -0.28]], t);
  return {t: t + SW_OFF, P: SW_P, Rmax, sea, wet: t < 24.6 ? Rmax * 0.95 : Math.max(Rmax * 0.95, 7.0 - sea / 0.055), froth: env([[0, 0.05], [7, 0.3], [10, 0.95], [12, 1], [21.5, 0.45], [23.5, 0.25]], t)};
}

// ---------------- the family's walk along the waterline (+x), Tilly nearest the sea ----------------
type Walker = {z: number; v: number; stop: [number, number]; xEnd: number; step: number};
const WALK: Record<'tilly' | 'holly' | 'mum' | 'dad', Walker> = {
  tilly: {z: 2.5, v: 0.95, stop: [6.5, 7.5], xEnd: 0, step: 0.46},
  holly: {z: 3.7, v: 0.95, stop: [7.0, 8.4], xEnd: -1.0, step: 0.42},
  mum: {z: 4.4, v: 0.95, stop: [7.3, 8.8], xEnd: -1.9, step: 0.6},
  dad: {z: 5.5, v: 0.95, stop: [7.6, 9.2], xEnd: -3.3, step: 0.66},
};
/** distance walked by time τ: steady, then a linear slow-down to a stop */
const walked = (w: Walker, tau: number) => {
  const [a, b] = w.stop;
  if (tau <= a) return w.v * tau;
  const u = clamp((tau - a) / (b - a));
  return w.v * a + w.v * (b - a) * (u - u * u / 2);
};
const x0 = (w: Walker) => w.xEnd - walked(w, 1e3);
export const xAt = (w: Walker, tau: number) => x0(w) + walked(w, tau);
const swingHands = (hips: K3, turn: number, fwdR: number, amp: number, out = 0.5, up = 0.3): [K3, K3] =>
  [local(hips, turn, out, up, 0.12 - amp * fwdR), local(hips, turn, -out, up, 0.12 + amp * fwdR)];
const fwdLean = (turn: number, a: number): [number, number] => [Math.sin(turn) * a, Math.cos(turn) * a];

/** the family's footprints along the waterline (x, z, heading, foot length): every step already taken, the newest a step behind each foot */
const WALK_S: Record<keyof typeof WALK, number> = {tilly: 0.4, holly: 0.35, mum: 0.47, dad: 0.5};
function footprints(t: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (const key of ['tilly', 'holly', 'mum', 'dad'] as const) {
    const w = WALK[key], s = WALK_S[key], now = walked(w, t), L = 0.2 * s / 0.4, lat = 0.07 * s / 0.4;
    for (let k = -10; k * w.step < now - 0.6 * w.step; k++) {
      const side = ((k % 2) + 2) % 2 ? 1 : -1, j = Math.sin(k * 12.9 + s * 40);
      out.push([x0(w) + k * w.step + 0.02 * j, w.z + side * lat + 0.015 * j, Math.PI / 2 + 0.12 * side + 0.06 * j, L]);
    }
  }
  return out;
}

// ---------------- after «يتغير»: Tilly runs to her mum, mum laughs it off, Tilly insists, dad believes her ----------------
// then dad, Tilly and Holly go up the beach; behind the palm fronds (JUMP) they are already at the steps of the hotel, where the guard stands
const TL2 = 25.0, JUMP0 = 36.2, JUMP = 36.24;
type PK = [number, number, number]; // time, x, z
type Who = keyof typeof WALK;
/** Tilly at her mum's side, between her and the sea */
const T_AT: PK = [0, -2.4, 3.6];
const PATHS: Record<Who, PK[]> = {
  tilly: [[TL2, 0, 2.5], [25.8, 0, 2.5], [27.0, T_AT[1], T_AT[2]], [34.85, T_AT[1], T_AT[2]], [JUMP0, -2.5, 5.1], [JUMP, -0.6, 26.0], [37.75, -0.6, 27.9]],
  holly: [[TL2, -1, 3.7], [34.7, -1, 3.7], [JUMP0, -1.4, 5.2], [JUMP, -1.5, 25.6], [37.8, -1.5, 27.5]],
  // «أمها لحقتهم تركض» (Momin, Dec 16 07:48: her legs were too fast for the ground she covered): a shorter, longer-lasting run at a real running speed
  mum: [[TL2, -1.9, 4.4], [JUMP0, -1.9, 4.4], [JUMP, -2.4, 16.5], [43.6, -2.4, 16.5], [48.2, -0.95, 27.2]],
  // (Momin, Dec 16 07:48: dad was too far, outside the talk): he joins the family, just behind Tilly, listens, looks where she points, believes her and leads the girls up
  dad: [[TL2, -3.3, 5.5], [25.9, -3.3, 5.5], [27.6, -3.15, 2.9], [34.95, -3.15, 2.9], [JUMP0, -3.0, 4.6], [JUMP, 0.25, 26.4], [37.7, 0.25, 28.4]],
};
/** speed up over the first third, then walk on steadily (no stop before the cut) */
const easeIn = (v: number) => { const a = 0.35; return v < a ? (v * v) / (2 * a * (1 - a / 2)) : (v - a / 2) / (1 - a / 2); };
/** who breaks into a run, and from when */
const RUN: Partial<Record<Who, number>> = {mum: 43.6};
const isJump = (a: PK, b: PK) => b[0] - a[0] < 0.06;
function pathAt(P: PK[], tau: number): [number, number] {
  if (tau <= P[0][0]) return [P[0][1], P[0][2]];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1];
    if (tau < b[0]) {
      if (isJump(a, b)) return [a[1], a[2]];
      const v = clamp((tau - a[0]) / (b[0] - a[0]), 0, 1), into = i + 2 < P.length && isJump(b, P[i + 2]), outof = i > 0 && isJump(P[i - 1], a);
      const u = into ? easeIn(v) : outof ? 1 - easeIn(1 - v) : sm(a[0], b[0], tau);
      return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    }
  }
  const z = P[P.length - 1]; return [z[1], z[2]];
}
/** metres walked along the path by τ (the jump not counted) */
const DIST = (() => {
  const out = {} as Record<Who, Float64Array>, N = Math.ceil((TILLY_DUR - TL2) * 120) + 2;
  for (const k of Object.keys(PATHS) as Who[]) {
    const d = new Float64Array(N); let prev = pathAt(PATHS[k], TL2);
    for (let i = 1; i < N; i++) { const tau = TL2 + i / 120, p = pathAt(PATHS[k], tau), st = Math.hypot(p[0] - prev[0], p[1] - prev[1]); d[i] = d[i - 1] + (st > 0.3 ? 0 : st); prev = p; }
    out[k] = d;
  }
  return out;
})();
const distAt = (k: Who, tau: number) => { const d = DIST[k], u = clamp((tau - TL2) * 120, 0, d.length - 1), i = Math.floor(u), j = Math.min(i + 1, d.length - 1); return lerp(d[i], d[j], u - i); };
/** angle keys (rad, absolute heading); env eases between them */
const TURNS: Record<Who, [number, number][]> = {
  tilly: [[25.55, 0.92 * Math.PI], [25.95, 5.1], [26.8, 5.1], [27.2, 6.84], [27.95, 6.84], [28.4, 4.6], [29.25, 4.6], [29.7, 6.84], [33.9, 6.84], [34.35, 9.6], [34.85, 9.6], [35.2, 12.5], [JUMP0, 12.5], [JUMP, 12.57], [37.6, 12.57]],
  holly: [[26.2, Math.PI / 2], [26.9, 4.64], [34.4, 4.64], [34.9, 6.3], [JUMP, 6.3]],
  mum: [[26.3, Math.PI / 2], [27.0, 3.7], [30.55, 3.7], [31.0, 5.6], [31.95, 5.6], [32.4, 3.7], [JUMP0, 3.7], [JUMP, Math.PI], [43.2, Math.PI], [43.6, 0.11], [48.2, 0.11]],
  dad: [[25.9, Math.PI / 2], [26.3, 3.2], [27.4, 3.2], [27.9, 0.8], [28.5, 0.8], [28.9, 3.7], [30.3, 3.7], [30.7, 0.7], [33.8, 0.7], [34.3, 0.82], [35.0, 0.82], [35.35, 0.15], [JUMP0, 0.15], [JUMP, 0.0], [37.5, 0.0], [37.8, 0.3]],
};
const talking = (t: number, a: number, b: number, k = 1) => t > a && t < b && Math.sin(t * 10.5 * k) + 0.45 * Math.sin(t * 4.3 * k + 1) > 0.05;
/** a hand pointing along world heading a, from the shoulder, as seen by the figure facing `turn` */
const pointHand = (hips: K3, turn: number, a: number, up = 0.95, reach = 0.95): K3 => {
  const r = Math.sin(turn - a), f = Math.cos(a - turn), side = r >= 0 ? 1 : -1;
  return local(hips, turn, side * 0.32 + r * reach, up, f * reach);
};
function family2(t: number): Actor[] {
  const f = t * TL_FPS, out: Actor[] = [];
  const side = (t2: number) => t2 < JUMP ? 0 : 1;
  const mk = (k: Who, s: number, style: typeof TILLY, seed: number, face: Face, arms: (hips: K3, turn: number, sw: [K3, K3], e: number) => [K3, K3], head: Pose3Head = {}, bob = 0, lean0 = 0.04) => {
    const w = WALK[k], P = PATHS[k], sd = side(t);
    const hip = (tau: number): [number, number] => pathAt(P, side(tau) === sd ? tau : (sd ? JUMP + 1e-3 : JUMP0 - 1e-3));
    const [x, z] = hip(t), pos: K3 = [x, sandY(x, z), z], turn = env(TURNS[k], t);
    const r0 = RUN[k], running = r0 !== undefined && t > r0, d0 = r0 !== undefined ? distAt(k, r0) : 0;
    const eff = (tau: number) => { const d = distAt(k, tau); return r0 !== undefined && tau > r0 ? d0 + (d - d0) / 1.5 : d; };   // running: longer strides (1.5 steps' length: the feet still reach the ground under her)
    const st = stepFeet({t, hip, ph: (tau) => (Math.PI * (walked(w, TL2) + eff(tau))) / w.step + seed, pos, s, turn, lift: running ? 0.55 : 0.32, drop: 0.1, width: 0.16});
    const sw = running ? swingHands(st.hips, turn, st.fwdR, 0.55, 0.42, 0.55) : swingHands(st.hips, turn, st.fwdR, 0.26);
    const hips: K3 = [st.hips[0], st.hips[1] + bob - (running ? 0.06 * st.e : 0), st.hips[2]];
    const [hR, hL] = arms(hips, turn, sw, st.e);
    out.push({pos, s, style, pose: {hips, turn, lean: fwdLean(turn, lean0 + (running ? 0.2 : 0.1) * st.e), head: {tilt: 0.04 * Math.sin(t * 1.7 + seed), ...head, turn: turn + (head.turn ?? 0)},
      footR: st.footR, footL: st.footL, handR: hR, handL: hL, face: blinking(face, f, seed * 7)}});
  };
  // ---- Tilly: «قالت لأمها إن فيه تسونامي جاي» points at the sea, «للفندق» at the hotel; «ظلت مصرة» pleads with both hands
  {
    const sayW = win(t, 27.08, 30.4) + win(t, 32.04, 34.3) + win(t, 39.64, 40.4), say = sayW > 0.5;
    const plead = sm(32.0, 32.4, t) * (1 - sm(34.5, 34.9, t));
    // runs up worried, pleads with her brows up, then (dad believes her) sure of herself
    const face: Face = lips(t > 34.9 ? (t > JUMP ? F.sure : F.worried) : plead > 0.5 ? F.plead : F.worried, t, say);
    const _p = 0, toSea = sm(28.1, 28.4, t) * (1 - sm(29.15, 29.4, t)), toHotel = sm(29.75, 30.0, t) * (1 - sm(30.8, 31.2, t));
    mk('tilly', 0.4, TILLY, 1, face, (hips, turn, [r, l]) => {
      let R = r, L = l;
      // headings chosen so the arm reads across the frame (the sea is back-left of camera view, the hotel behind it, up the beach to the right)
      const point = (a: number, up: number, reach: number, u: number) => { const p = pointHand(hips, turn, a, up, reach); if (Math.sin(turn - a) >= 0) R = lerpV(R, p, u); else L = lerpV(L, p, u); };
      if (toSea > 0) point(3.9, 1.15, 1.05, toSea);
      if (toHotel > 0) point(0.75, 1.3, 1.0, toHotel);
      if (plead > 0) { const j = 0.02 * Math.sin(t * 3.2); R = lerpV(R, local(hips, turn, 0.3, 0.8 + j, 0.5), plead); L = lerpV(L, local(hips, turn, -0.3, 0.8 - j, 0.5), plead); }
      return [R, L];
    }, {faceY: 0.04 * (1 - sm(25.6, 26.0, t)) + 0.1 * sm(37.6, 38.0, t), turn: t > JUMP ? 0.55 * sm(37.6, 38.1, t) : 0, tilt: 0.04 * Math.sin(t * 2.2) * plead}, 0, 0.04 + 0.06 * plead);
  }
  // ---- Holly: watches her sister, then goes with dad
  mk('holly', 0.35, HOLLY, 2, t < 27 ? F.happy : t < 30.5 ? F.curious : t < 34.6 ? F.worried : F.sure, (_h, _t, sw) => sw, {turn: 0.35 * win(t, 27.1, 34.4, 0.3), tilt: 0.08 * win(t, 30.5, 31.9)});
  // ---- Mum: turns to Tilly; «ما صدقتها»: laughs, looks at the calm sea, waves it away; then listens
  {
    const laugh = t > 30.5 && t < 32.0, wave = sm(30.9, 31.15, t) * (1 - sm(31.8, 32.1, t));
    const face: Face = laugh ? lips({...F.laugh, ox: {...F.laugh.ox, tears: t - 30.5}}, t, true, 0.5) : t > 43.9 ? F.scared : t > 33.2 ? F.worried : t > 32.2 ? F.curious : t < 27.2 ? F.smile : F.curious;
    mk('mum', 0.47, MUM, 3, face, (hips, turn, [r, l]) => wave > 0 ? [lerpV(r, local(hips, turn, 0.55, 0.75, 0.35 + 0.1 * Math.sin(t * 6)), wave), l] : [r, l],
      {turn: 0.16 * Math.sin(t * 4.6) * sm(30.95, 31.2, t) * (1 - sm(31.6, 31.9, t))}, 0);
  }
  // ---- Dad: «لين اقتنع أبوها»: turns to Tilly, a nod, then leads the girls up the beach
  {
    const nod = sm(34.55, 34.7, t) * (1 - sm(34.95, 35.1, t));
    const sayW = win(t, 37.78, 40.45), say = sayW > 0.5;
    const toGirl = sm(38.4, 38.7, t) * (1 - sm(39.3, 39.6, t)), toSea = sm(39.65, 39.9, t) * (1 - sm(40.6, 40.9, t));
    // «اقتنع أبوها»: from a doubtful look at the empty sea to sure; at the guard he says it with his brows down, sure
    const face: Face = t > JUMP ? lips(t > 40.5 ? F.worried : F.sure, t, say) : t > 34.6 ? F.sure : t > 32.0 ? F.watch : t > 27.4 ? F.curious : F.calm;
    mk('dad', 0.5, DAD, 4, face, (hips, turn, [r, l]) => {
      let R_ = r, L_ = l;
      if (toGirl > 0) L_ = lerpV(l, pointHand(hips, turn, 4.18, 0.75, 0.8), toGirl);
      if (toSea > 0) R_ = lerpV(r, local(hips, turn, 0.55, 1.15, -0.35), toSea);   // a thumb over the shoulder, back at the sea
      return [R_, L_];
    }, {faceY: -0.1 * nod}, 0);
  }
  out.push(guardActor(t));
  out.push(...crowd(t));
  return out;
}
type Pose3Head = {turn?: number; tilt?: number; faceY?: number};
// ---------------- the beach crowd: people out on the sand watching the sea go out; at the guard's warning they turn and hurry for the hotel ----------------
const hh = (n: number) => { const x = Math.sin(n * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
type Walk2 = {x: number; z: number; tx: number; tz: number; t0: number; v: number; s: number; seed: number; i: number; look: number};
const CROWD: Walk2[] = Array.from({length: 22}, (_, i) => {
  const left = i % 2 === 0;
  let z = 2 + 19 * hh(i * 5 + 2), x = (left ? -1 : 1) * (1 + 10 * hh(i * 3 + 1)) - 1;
  if (Math.abs(x + 2) < 4.5 && z < 11) x += left ? -5.5 : 5.5;     // not where the family stands before the cut
  // (Momin, Dec 17 00:26: mum ran right through this boy) he now starts further back and a little to the side, well clear of her line
  const late = i === 16 ? 0.3 : 0;
  if (i === 16) { x -= 0.5; z -= 4; }
  const kid = i % 6 === 4;
  return {x, z, tx: Math.sign(x) * Math.min(Math.abs(x) * 0.3, 1.6), tz: 29.4, t0: 43.45 + 0.9 * hh(i * 11) + Math.abs(x) * 0.02 + late, v: kid ? 2.3 : 1.7 + 1.3 * hh(i * 13),
    s: kid ? 0.37 : 0.45 + 0.06 * hh(i * 17), seed: 600 + i, i, look: Math.PI + (hh(i * 19) - 0.5) * 0.9};
});
function crowdAt(c: Walk2, tau: number): [number, number] {
  const dx = c.tx - c.x, dz = c.tz - c.z, L = Math.hypot(dx, dz), u = tau - c.t0;
  const d = Math.min(L, u <= 0 ? 0 : u < 0.5 ? c.v * u * u : c.v * (u - 0.25));   // half a second to get going
  return [c.x + (dx * d) / L, c.z + (dz * d) / L];
}
function crowd(t: number): Actor[] {
  if (t < TL2) return [];
  const f = t * TL_FPS;
  return CROWD.map((c) => {
    const hip = (tau: number) => crowdAt(c, tau), [x, z] = hip(t), pos: K3 = [x, sandY(x, z), z];
    const moving = t > c.t0, head = Math.atan2(c.tx - c.x, c.tz - c.z), turn = lerp(c.look, head + (head < 0 && c.look > 0 ? 2 * Math.PI : 0), sm(c.t0 - 0.25, c.t0 + 0.2, t));
    const st = stepFeet({t, hip, ph: (tau) => (Math.PI * Math.hypot(hip(tau)[0] - c.x, hip(tau)[1] - c.z)) / (c.v > 2.2 ? 0.95 : 0.62) + c.seed, pos, s: c.s, turn, lift: c.v > 2.2 ? 0.5 : 0.34, drop: 0.1, width: 0.16});
    const run = c.v > 2.2, sw = run ? swingHands(st.hips, turn, st.fwdR, 0.5, 0.42, 0.55) : swingHands(st.hips, turn, st.fwdR, 0.28);
    const shade = !moving && c.i % 3 === 0 ? sm(0, 0.3, 1) : 0;   // some shade their eyes at the strange sea
    const hR = shade ? local(st.hips, turn, 0.2, 1.75, 0.45) : sw[0];
    const face: Face = moving ? (run ? F.scared : F.worried) : t > 42.7 ? F.shock : c.i % 4 === 1 ? F.smile : c.i % 4 === 2 ? F.watch : F.curious;
    return {pos, s: c.s, style: crowd35(c.i), pose: {hips: st.hips, turn, lean: fwdLean(turn, 0.04 + (run ? 0.18 : 0.1) * st.e), head: {tilt: 0.04 * Math.sin(t * 1.5 + c.seed), faceY: shade ? 0.05 : 0},
      footR: st.footR, footL: st.footL, handR: hR, handL: sw[1], face: blinking(face, f, c.seed)}} as Actor;
  });
}
// ---------------- the guard: listens to dad, a call on his radio confirms it, then he turns to the beach and waves everybody off it ----------------
const RADIO_UP: [number, number] = [40.55, 41.85];
function guardActor(t: number): Actor {
  const [gx, gz] = GUARD_AT, pos: K3 = [gx, sandY(gx, gz), gz], s = 0.5, f = t * TL_FPS;
  const turn = Math.PI + 0.25 * sm(36.8, 37.6, t) * (1 - sm(42.3, 42.7, t)) - 0.35 * sm(42.5, 42.9, t) * (1 - sm(44.0, 44.6, t)) + 0.3 * sm(44.0, 44.6, t) * Math.sin((t - 44) * 2.1);
  const st = stepFeet({t, hip: () => [gx, gz], ph: () => 0, pos, s, turn, lift: 0, drop: 0.1, width: 0.17});
  const hips = st.hips, [r0, l0] = swingHands(hips, turn, st.fwdR, 0);
  const radio = sm(RADIO_UP[0], RADIO_UP[0] + 0.3, t) * (1 - sm(RADIO_UP[1], RADIO_UP[1] + 0.3, t));
  const wave = sm(42.55, 42.85, t), w1 = Math.sin((t - 42.55) * 7.5), w2 = Math.sin((t - 42.55) * 7.5 + 2.2);
  let hR = lerpV(r0, local(hips, turn, 0.52, 1.46, 0.55), radio), hL = l0;
  if (wave > 0) { hR = lerpV(hR, local(hips, turn, 0.55 + 0.25 * w1, 2.05, 0.25), wave); hL = lerpV(hL, local(hips, turn, -0.55 - 0.25 * w2, 2.05, 0.25), wave); }
  const shout = t > 42.6 && Math.sin(t * 6.3) > -0.4;
  // listens doubtful, the radio confirms it (eyes go round), then shouts the warning with the voice
  const face: Face = t > 42.55 ? lips(F.scared, t, t < 44.2, 0.6) : t > 41.4 ? F.shock : t > 40.8 ? F.worried : t > 37.9 ? F.curious : F.calm;
  return {pos, s, style: GUARD, hat: {t: 'peaked', color: '#1F2F55', band: '#D9B13A'}, pose: {hips, turn, lean: fwdLean(turn, 0.02 + 0.05 * wave),
    head: {tilt: 0.03 * Math.sin(t * 1.3) + 0.12 * radio, turn: turn - 0.15 * radio}, footR: st.footR, footL: st.footL, handR: hR, handL: hL, face: blinking(face, f, 41)}};
}
/** the guard's radio: in his right hand, up at his ear for the call; a small amber light blinks while it talks */
const Radio: React.FC<{t: number}> = ({t}) => {
  const g = useMemo(() => {
    const o = new THREE.Group(), body = new THREE.MeshStandardMaterial({color: '#1d2126', roughness: 0.55});
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.18, 0.05), body); b.castShadow = true; o.add(b);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.12, 8), body); ant.position.set(0.026, 0.145, 0); o.add(ant);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshStandardMaterial({color: '#ffb02e', emissive: '#ff9a1a', emissiveIntensity: 0})); led.position.set(-0.022, 0.092, 0.026); o.add(led);
    o.userData.led = led; return o;
  }, []);
  const a = guardActor(t), h = a.pose.handR;
  g.position.set(a.pos[0] + a.s * h[0], a.pos[1] + a.s * h[1] + 0.03, a.pos[2] + a.s * h[2]);
  g.rotation.set(0, a.pose.turn, -0.15);
  const talk = t > RADIO_UP[0] + 0.3 && t < RADIO_UP[1] && Math.sin(t * 9) > 0;
  ((g.userData.led as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = talk ? 2.2 : 0;
  g.visible = t > JUMP && t < 47;
  return <primitive object={g} />;
};
const WATER = (t: number) => ({surface: (x: number, z: number) => floodSurface(t, x, z), reached: reachedAt});
const lerpV = (a: K3, b: K3, u: number): K3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

// ---------------- «طلعوا للدور الثالث»: the family on their third-floor balcony, watching the wave come ----------------
export const BALC_T = 47.35;
const BALC_Y = GROUND_Y + 2 * 3.2 + 0.09, BALC_Z = 58.85;
function balcony(t: number): Actor[] {
  const f = t * TL_FPS, out: Actor[] = [], turn = Math.PI;
  const see = sm(50.3, 50.7, t);                        // «شافوا موجة تسونامي»
  const one = (x: number, s: number, style: typeof TILLY, seed: number, delay: number, face: Face, arms: (hips: K3, sw: [K3, K3]) => [K3, K3], head: Pose3Head = {}) => {
    // they come out of the room onto the balcony, then stand at the rail
    const hip = (tau: number): [number, number] => [x, lerp(59.75, BALC_Z, sm(47.85 + delay, 48.75 + delay, tau))];
    const [hx, hz] = hip(t), pos: K3 = [hx, BALC_Y, hz];
    const st = stepFeet({t, hip, ph: (tau) => (Math.PI * (59.75 - hip(tau)[1])) / (0.5 * s / 0.45) + seed, pos, s, turn, lift: 0.3, drop: 0.1, width: 0.16});
    const sw = swingHands(st.hips, turn, st.fwdR, 0.2);
    const [hR, hL] = arms(st.hips, sw);
    out.push({pos, s, style, pose: {hips: st.hips, turn, lean: fwdLean(turn, 0.03 + 0.05 * see), head: {tilt: 0.04 * Math.sin(t * 1.6 + seed), faceY: 0.07 * see, ...head, turn: turn + (head.turn ?? 0)},
      footR: st.footR, footL: st.footL, handR: hR, handL: hL, face: blinking(face, f, seed * 7)}});
  };
  const rail = (hips: K3, s: number, r: number): K3 => local(hips, turn, r, 0.88 / s - 1.21, (BALC_Z - 58.42) / s);
  // Tilly: points out at the sea, then at the wave as it comes
  const pt = sm(49.4, 49.7, t) * (1 - sm(52.6, 53.0, t));
  one(-0.35, 0.4, TILLY, 1, 0.1, t > 50.2 ? F.shock : F.worried, (hips, [r, l]) => {
    const R = pt > 0 ? lerpV(r, pointHand(hips, turn, Math.PI - 0.55, 1.05, 1.0), pt) : r;
    return [R, lerpV(l, rail(hips, 0.4, -0.3), sm(49.0, 49.4, t))];
  }, {turn: 0.15 * Math.sin(t * 0.8) * (1 - see)});
  // Holly: holds on to mum
  one(-0.95, 0.35, HOLLY, 2, 0.25, t > 50.4 ? F.scared : F.worried, (hips, [r, l]) => [lerpV(r, local(hips, turn, 0.55, 0.45, 0.15), sm(48.9, 49.3, t)), lerpV(l, rail(hips, 0.35, -0.3), sm(49.1, 49.5, t))]);
  // Mum: «تضرب الشاطئ»: both hands up to her mouth
  const gasp = sm(51.2, 51.6, t);
  one(0.3, 0.47, MUM, 3, 0.0, t > 50.3 ? F.shock : F.worried, (hips, [r, l]) => [
    lerpV(lerpV(r, rail(hips, 0.47, 0.32), sm(49.0, 49.4, t)), local(hips, turn, 0.13, 1.32, 0.5), gasp),
    lerpV(lerpV(l, rail(hips, 0.47, -0.32), sm(49.0, 49.4, t)), local(hips, turn, -0.13, 1.32, 0.5), gasp)]);
  // Dad: both hands on the rail, then one arm round Tilly
  const hold = sm(51.8, 52.3, t);
  one(0.95, 0.5, DAD, 4, 0.15, t > 50.4 ? F.scared : F.sure, (hips, [r, l]) => [
    lerpV(r, rail(hips, 0.5, 0.35), sm(49.0, 49.4, t)),
    lerpV(lerpV(l, rail(hips, 0.5, -0.35), sm(49.0, 49.4, t)), local(hips, turn, -0.9, 0.55, 0.1), hold)]);
  return out;
}

/** who is acting what right now (the alive layer, Momin Dec 16 06:39: not robots) */
function actOf(a: Actor, t: number): Act {
  const st = a.style;
  // a slow envelope of the voice (0.4 s), so nods follow phrases and not every syllable (Momin: they kept hopping)
  let bs = 0; for (let i = 0; i < 8; i++) bs += beat(t - i * 0.05); const b = clamp(bs * 1.5, 0, 1);
  const say = (w: number): Act => ({talk: w, beat: b * w});
  if (st === TILLY) return {...say(win(t, 27.08, 30.4) + win(t, 32.04, 34.3) + win(t, 39.64, 40.4)), hands: 1 - win(t, 28.0, 31.2, 0.3) - win(t, 31.9, 34.9, 0.3)};
  if (st === DAD) return say(win(t, 37.78, 40.45));
  if (st === MUM) return {laugh: win(t, 30.5, 32.0, 0.25)};
  if (st === GUARD) return say(win(t, 42.55, 44.2));
  if (st === TEACHER) return say(win(t, 15.55, 17.0));
  if (st === HOLLY) return {energy: 0.9};
  return {energy: 0.6};   // crowd, pupils: alive but quieter
}

function family(t: number): Actor[] {
  if (t >= BALC_T) return balcony(t);
  if (t >= TL2) return family2(t);
  const f = t * TL_FPS, out: Actor[] = [];
  const one = (key: keyof typeof WALK, s: number, style: typeof TILLY, seed: number, face: (t: number) => Face, turnOf: (t: number) => number, headOf?: (t: number) => {turn?: number; faceY?: number}) => {
    const w = WALK[key], x = xAt(w, t), pos: [number, number, number] = [x, sandY(x, w.z), w.z], turn = turnOf(t);
    const st = stepFeet({t, hip: (tau) => [xAt(w, tau), w.z], ph: (tau) => (Math.PI * walked(w, tau)) / w.step + seed, pos, s, turn, lift: 0.3, drop: 0.1, width: 0.16});
    const [hR, hL] = swingHands(st.hips, turn, st.fwdR, 0.26);
    out.push({pos, s, style, pose: {hips: st.hips, turn, lean: fwdLean(turn, 0.04 + 0.1 * st.e), head: {tilt: 0.04 * Math.sin(t * 1.7 + seed), ...headOf?.(t)},
      footR: st.footR, footL: st.footL, handR: hR, handL: hL, face: blinking(face(t), f, seed * 7)}});
  };
  // Tilly: walks, slows, then turns to the sea and looks down at the water at her feet
  one('tilly', 0.4, kidStyle(TILLY), 1, (t) => t < W.notice - 0.2 ? F.smile : t < W.foam - 0.6 ? F.probe : t < W.foam + 0.2 ? F.uneasy : F.think,   // Momin, Dec 16 night: uneasy, thinking back to the lesson, not shocked
    (t) => Math.PI / 2 + 0.42 * Math.PI * sm(W.notice - 0.3, W.notice + 0.7, t), (t) => ({faceY: 0.09 * sm(W.notice, W.notice + 0.8, t)}));
  one('holly', 0.35, kidStyle(HOLLY), 2, () => F.happy, () => Math.PI / 2);
  one('mum', 0.47, MUM, 3, () => F.smile, () => Math.PI / 2);
  one('dad', 0.5, DAD, 4, () => F.happy, () => Math.PI / 2);
  return out;
}

// ---------------- the class: 12 pupils at their desks watching the TV, the teacher beside it ----------------
const dl = (turn: number, r: number, u: number, f: number): K3 => local([0, 0, 0], turn, r, u, f);
const KID_FACES = [F.calm, F.curious, F.smile, F.watch, F.curious, F.happy];
function classActors(t: number): Actor[] {
  const f = t * TL_FPS, out: Actor[] = [];
  DESKS.forEach(([x, z], i) => {
    const me = i === TILLY_DESK, s = me ? 0.4 : 0.37 + 0.03 * Math.sin(i * 2.3), seed = 30 + i;
    const turn = me ? 0 : (Math.sin(i * 5.1) * 0.08);
    const toTV = Math.atan2(SCREEN.x - x, SCREEN.z - z), toTeach = Math.atan2(TEACH_AT[0] - x, TEACH_AT[2] - z);
    const look = me ? lerp(toTV, toTeach, sm(W.teacher - 0.1, W.teacher + 0.5, t) * (1 - sm(15.9, 16.4, t))) : toTV + 0.1 * Math.sin(t * 0.7 + i);
    const hips: K3 = [0, 0.06, 0];
    const chin = !me && i % 5 === 2; // a chin on a hand, elbow on the desk
    const desk = (r: number) => local(hips, turn, r, 0.86, 0.62);
    out.push({pos: wc([x, 0.37, z + 0.08]), s, style: me ? kidStyle(TILLY_SCHOOL) : pupil35(i),
      pose: {hips, turn, lean: [0, chin ? 0.14 : 0.06], head: {turn: look, tilt: (chin ? 0.16 : 0.04 * Math.sin(t * 0.9 + i)), faceY: -0.02},
        footR: {p: local(hips, turn, 0.17, -0.74, 0.52), heading: turn, toe: 0.25}, footL: {p: local(hips, turn, -0.17, -0.74, 0.5), heading: turn, toe: 0.25},
        kneePoleR: dl(turn, 0.1, 0.6, 1), kneePoleL: dl(turn, -0.1, 0.6, 1),
        handR: chin ? local(hips, turn, 0.1, 1.5, 0.5) : desk(0.22), handL: me ? desk(-0.12) : desk(-0.24),
        face: blinking(me ? (t > W.quake - 0.2 ? F.shock : {...F.curious, ox: {eyes: 'open', mouth: 'o', brow: 0.6}} as Face) : KID_FACES[i % KID_FACES.length], f, seed)}});
  });
  // the teacher: stands by the TV, half to the class, and points at the screen as he explains
  const h = Math.PI - 0.4, hips: K3 = [0, 1.18, 0], talk = sm(W.teacher - 0.4, W.teacher + 0.1, t);
  const point = sm(W.teacher, W.teacher + 0.6, t);
  const handR = point > 0 ? local(hips, h, lerp(0.36, 1.1, point), lerp(0.2, 0.95, point) + 0.03 * Math.sin(t * 3), lerp(0.1, 0.35, point)) : local(hips, h, 0.36, 0.2, 0.1);
  const mouthOn = t > 15.55 && t < 17.0;   // «شرح لهم…»
  out.push({pos: wc(TEACH_AT), s: S_ADULT, style: TEACHER,
    pose: {hips, turn: h, lean: [0.02, 0.03], head: {turn: h + 0.15 * Math.sin(t * 0.5) - 0.25 * point, tilt: 0.04 * Math.sin(t * 1.3)},
      footR: {p: dl(h, 0.2, 0.034, 0.08), heading: h - 0.15}, footL: {p: dl(h, -0.2, 0.034, -0.12), heading: h + 0.2},
      handR, handL: local(hips, h, -0.34, 0.45, 0.32),
      face: blinking(lips(F.smile, t, mouthOn), f, 77)}});
  return out;
}

// ---------------- the one shot: keys, a monotone cubic per channel, then a soft low-pass ----------------
type Key = [number, Cam];
const K = (time: number, p: K3, q: K3, fov: number): Key => [time, {x: p[0], y: p[1], z: p[2], tx: q[0], ty: q[1], tz: q[2], fov, roll: 0}];
const T0 = (w: keyof typeof WALK, t: number): K3 => { const W_ = WALK[w], x = xAt(W_, t); return [x, sandY(x, W_.z), W_.z]; };
const KEYS: Key[] = (() => {
  const a = T0('tilly', 0), b = T0('tilly', 5.1), c = T0('tilly', 8);
  return [
    K(0, [a[0] - 20, 34, -30], [a[0] + 2, 1.2, 6], 52),                    // the hook: from high over the sea, the beach, the hotel, a family small on the sand
    K(W.tilly, [a[0] - 9, 15, -15], [a[0] + 2.5, 1.0, 4], 50),                // «تيلي»: coming down toward them
    K(W.beach, [b[0] + 4.2, 1.25, -0.8], [b[0] - 0.6, 0.95, 3.4], 56),        // «شاطئ في تايلاند»: low in front of them, the sea on one side, palms and hotel behind
    K(W.walk + 0.4, [c[0] + 2.4, 0.95, 0.2], [c[0] - 0.2, 0.8, 2.8], 54),      // «تمشي»: closer, as she slows
    K(W.notice + 0.6, [c[0] + 0.6, 0.62, 0.0], [c[0] - 0.1, 0.78, 2.5], 60),     // «لاحظت»: she turns to the sea; we are low in the shallows, facing her
    K(W.foam - 0.6, [c[0] + 0.35, 0.45, 0.55], [c[0] - 0.05, 0.72, 2.5], 60),
    K(W.foam + 0.25, [c[0] + 0.15, 0.24, 1.25], [c[0] - 0.05, 0.62, 2.45], 64),   // «رغوة»: down at the foam round her feet, looking up at her looking down
    K(W.foam2 + 0.5, [c[0] + 0.1, 0.3, 1.55], [c[0] - 0.05, 0.12, 2.45], 58),     // down into the froth: the bubbles take the frame
    K(CUT_CLASS, [c[0] + 0.08, 0.26, 1.75], [c[0] - 0.05, 0.08, 2.5], 56),
  ];
})();

// ---------------- the geography lesson (room-local, then into the world at CLS) ----------------
const RL = (p: K3): K3 => wc(p);
const S_C: K3 = [SCREEN.x, SCREEN.y, SCREEN.z];
const TILLY_HEAD: K3 = [DESKS[TILLY_DESK][0], 1.0, DESKS[TILLY_DESK][1] + 0.08];
const TEACH_AT: K3 = [-0.35, 0, 2.85];
const CLASS_KEYS: Key[] = (() => {
  const out: Key[] = [];
  const add = (time: number, p: K3, q: K3, fov: number) => out.push(K(time, RL(p), RL(q), fov));
  add(CUT_CLASS, [S_C[0], S_C[1], S_C[2] - 0.24], S_C, 44);                         // the screen fills the frame: the same foam, now on a TV
  add(12.35, [S_C[0], S_C[1] + 0.01, S_C[2] - 0.62], S_C, 50);
  add(12.85, [1.25, 1.55, 0.9], [0.95, 1.25, 3.1], 48);                              // back over the front row: the TV on its trolley, the teacher beside it
  // round Tilly: from over her shoulder (watching the clip) to her face, lit by the screen
  const H = TILLY_HEAD, orbit = (time: number, az: number, r: number, up: number, q: K3, fov: number) =>
    add(time, [H[0] + r * Math.sin(az), H[1] + up, H[2] + r * Math.cos(az)], q, fov);
  orbit(13.3, 2.65, 1.9, 0.3, [0.9, 1.2, 2.6], 42);
  orbit(13.7, 2.0, 2.0, 0.22, [H[0] + 0.1, H[1] + 0.05, H[2] + 1.0], 42);
  orbit(14.05, 1.3, 2.1, 0.16, [H[0], H[1] - 0.05, H[2] + 0.2], 42);
  orbit(14.4, 0.85, 2.05, 0.14, [H[0], H[1] - 0.08, H[2]], 40);
  orbit(W.teacher, 0.75, 2.05, 0.14, [H[0], H[1] - 0.08, H[2]], 40);
  // «معلم الجغرافيا»: round behind her again, the teacher and his TV ahead
  orbit(15.15, 1.6, 2.1, 0.25, [H[0], 1.05, H[2] + 0.4], 42);
  orbit(15.6, 2.6, 2.0, 0.35, [0.3, 1.35, 2.9], 42);
  add(16.0, [0.95, 1.35, 1.2], S_C, 46);                                           // to the TV: the diagram, two plates under the sea
  add(W.quake, [S_C[0], S_C[1], S_C[2] - 0.55], S_C, 48);
  add(16.9, [S_C[0], S_C[1], S_C[2] - 0.2], S_C, 48);
  add(TILLY_DUR, [S_C[0], S_C[1], S_C[2] - 0.18], S_C, 48);
  return out;
})();
// ---------------- under the sea (local to SEA0; the trench at x = -2.5, the cut face at z = 8, the surface at y = 14) ----------------
const SL = (p: K3): K3 => [p[0] + SEA0[0], p[1] + SEA0[1], p[2] + SEA0[2]];
const SEA_KEYS: Key[] = (() => {
  const out: Key[] = [], add = (time: number, p: K3, q: K3, fov: number) => out.push(K(time, SL(p), SL(q), fov));
  add(CUT_SEA, [3, 1.5, 24], [2.5, 1.0, 8], 46);             // the TV's diagram, now rock and water: the lock between the plates
  add(17.55, [3, -0.5, 46], [3, -0.5, 8], 44);              // back to the whole slice: sea floor to surface, both plates, the trench, the red lock
  add(QUAKE, [3, -0.2, 44], [3, -0.2, 8], 44);              // «يرفع جزء من القاع فجأة»: the edge springs up
  add(18.84, [3, 1.5, 44], [3, 1.0, 8], 45);                // the sea floor up, the water over it bulging
  add(PUSH, [3.2, 3, 44], [3, 2.5, 8], 45);                 // «ويدفع الموية اللي فوقه»: the column rising, a hump on top
  add(20.3, [3.5, 6, 43], [3.5, 5.5, 8], 47);               // the hump at the top of the frame, plates still below
  add(SPLIT + 0.8, [4, 8.5, 46], [4, 8.5, 6], 50);          // «ويسبب تسونامي»: the hump splits into two waves running apart
  add(CUT_BEACH2, [9, 11, 40], [11, 10.5, 6], 50);          // after the one running toward Thailand
  return out;
})();
// ---------------- back on the beach: Tilly watching the sea change ----------------
const BEACH2_KEYS: Key[] = (() => {
  const c = T0('tilly', 8);
  return [
    K(CUT_BEACH2, [c[0] + 0.3, 0.3, -0.6], [c[0], 0.85, 2.5], 52),   // out of the water, facing her
    K(22.6, [c[0] + 1.1, 0.85, 0.7], [c[0], 0.9, 2.5], 52),
    K(22.95, [c[0] + 2.1, 1.05, 2.9], [c[0], 0.85, 2.5], 50),       // beside her, wide enough to keep her whole
    K(23.3, [c[0] + 1.3, 1.3, 4.9], [c[0], 0.8, 2.2], 50),      // round behind her
    K(24.3, [c[0] + 0.35, 1.5, 5.0], [c[0] + 0.55, 0.45, -6], 48),     // «يتغير»: over her shoulder, the sea pulling back
    K(25.6, [0.2, 1.5, 5.4], [0.3, 0.5, -6], 48),
    K(26.6, [-2.4, 1.45, 7.3], [-1.8, 0.95, 3.5], 48),                   // she runs to her mum: the camera swings round to the land side
    // the talk, Rex-style: the camera all but stops while someone speaks, creeping in on the speaker; it moves only between lines
    // (Momin, Dec 16 07:15: «زوم اقوى عالوجوه وتبديل بينهم بسلاسة»): close on whoever speaks, smooth pans between them
    K(27.4, [-3.75, 1.55, 7.55], [-2.15, 0.9, 4.0], 48),                 // Tilly's face, mum, the empty sea behind them
    K(28.0, [-3.19, 1.37, 5.81], [-2.35, 1.25, 3.65], 38),               // push in on Tilly telling her, at her eye level (chest up: the pointing still reads)
    K(30.3, [-3.13, 1.36, 5.65], [-2.35, 1.25, 3.65], 38),
    K(30.75, [-2.44, 1.65, 6.31], [-1.75, 1.55, 4.44], 36),              // «ما صدقتها»: pan over to mum's face laughing
    K(31.85, [-2.39, 1.64, 6.17], [-1.75, 1.55, 4.44], 36),
    K(32.35, [-2.9, 1.4, 5.45], [-2.4, 1.3, 3.6], 36),                   // «ظلت مصرة»: back to Tilly, close on her face
    K(34.15, [-2.84, 1.39, 5.26], [-2.4, 1.3, 3.6], 34),                 // creeping closer while she begs
    K(34.45, [-2.25, 1.8, 4.68], [-3.12, 1.65, 2.95], 36),               // «اقتنع أبوها»: close on dad's face over Tilly's shoulder as he turns to her and nods
    K(35.05, [-2.3, 1.78, 4.55], [-3.1, 1.62, 2.98], 34),
    K(35.8, [-3.0, 1.6, 8.8], [-2.8, 0.9, 3.8], 46),                     // they come up the beach; the camera slides past a palm (the wipe)
    K(36.2, [-2.0, 1.6, 9.3], [-2.7, 0.95, 4.4], 46),
    K(36.6, [-0.8, 1.6, 9.8], [-2.6, 0.95, 5.0], 46),                    // (never seen: keeps the slide going through the cut)
  ];
})();
// after the palm: the hotel steps, over the guard's shoulder
const GY = GROUND_Y;
export const GUARD_AT: [number, number] = [1.1, 29.9];
const HOTEL_KEYS: Key[] = [
  K(35.8, [-1.0, GY + 1.6, 33.7], [-0.4, GY + 0.75, 27.0], 46),         // (never seen)
  K(JUMP, [-0.2, GY + 1.6, 33.6], [-0.55, GY + 0.75, 27.2], 46),
  K(37.4, [1.5, GY + 1.55, 33.3], [0.28, GY + 0.85, 28.0], 47),          // «قال للحارس»: dad's face over the guard's shoulder
  K(40.3, [1.55, GY + 1.5, 32.7], [0.28, GY + 0.95, 28.3], 43),
  K(41.0, [3.0, GY + 1.45, 30.4], [1.15, GY + 1.2, 29.9], 42),          // «وصله بلاغ»: round his radio side to his face
  K(41.6, [1.75, GY + 1.35, 28.1], [1.05, GY + 1.25, 29.9], 40),         // «أكد كلام تيلي»: three-quarter close-up, radio at his mouth
  K(42.3, [2.5, GY + 1.45, 28.5], [1.05, GY + 1.3, 29.9], 42),
  K(42.9, [2.9, GY + 1.8, 30.6], [1.1, GY + 1.15, 29.9], 46),            // «ينبه الناس»: orbit his side as the arms go up
  K(43.5, [1.9, GY + 2.3, 32.6], [1.0, GY + 1.0, 28.5], 46),             // behind him, the beach below
  K(44.3, [1.0, GY + 3.0, 33.6], [-0.5, 0.3, 14.0], 46),               // the guard waving from the steps, people hurrying up the sand, mum running
  K(46.6, [1.0, GY + 3.0, 33.6], [-0.5, 0.3, 14.0], 46),
  // «تيلي وأهلها طلعوا للدور الثالث»: the camera turns to the hotel and rises to their balcony
  K(47.35, [1.4, GY + 3.4, 35.5], [2.0, GY + 5.5, 55.0], 50),
  K(48.0, [1.0, GY + 5.4, 45.5], [0.3, GY + 7.4, 58.6], 50),
  K(48.7, [0.05, GY + 8.2, 53.6], [0.0, GY + 7.6, 58.8], 52),
  K(49.35, [0.0, GY + 8.3, 53.8], [0.0, GY + 7.6, 58.8], 54),
  // «ومن فوق شافوا»: up over their heads to just behind the girls, looking out with them
  K(49.85, [-0.5, GY + 9.6, 57.4], [0.0, GY + 6.0, 46.0], 54),
  K(50.35, [-0.65, GY + 8.55, 59.85], [0.0, GY + 3.0, 30.0], 58),
  K(52.0, [-0.65, GY + 8.57, 59.83], [-0.3, GY + 2.0, 22.0], 58),    // «تضرب الشاطئ»
  K(53.6, [-0.62, GY + 8.6, 59.8], [0.0, GY + 2.0, 28.0], 56),       // «غطت الرمل»
  K(55.0, [-0.6, GY + 8.62, 59.78], [0.4, GY + 1.0, 38.0], 54),      // «وخربت مسبح الفندق»
  K(55.72, [-0.6, GY + 8.62, 59.76], [0.4, GY + 1.0, 39.0], 54),
  // «وهذا كان تسونامي…»: out past the balcony's edge, then straight up over the flooded beach and into the clouds
  K(56.05, [-0.6, GY + 9.6, 57.2], [0.3, GY + 0.5, 34.0], 54),
  K(56.75, [-0.6, GY + 62.0, 50.0], [0.0, 0.0, 22.0], 50),
  K(TILLY_DUR, [-0.6, GY + 70.0, 49.0], [0.0, 0.0, 22.0], 50),
];
/** «وعلى هالشاطئ في تايلند…»: out of the clouds high over the sea, down onto the morning beach, arriving exactly at the opening frame (the loop) */
const END_KEYS: Key[] = (() => {
  const k0 = KEYS[0][1], k1 = KEYS[1];
  const at = (u: number): K3 => [k0.x + u * (k0.x - k1[1].x), k0.y + u * (k0.y - k1[1].y), k0.z + u * (k0.z - k1[1].z)];
  const q: K3 = [k0.tx, k0.ty, k0.tz];
  return [K(GLOBE_OUT - 0.4, at(4.2), q, 52), K(GLOBE_OUT, at(3.4), q, 52), K(68.6, at(1.2), q, 52), K(TILLY_DUR, [k0.x, k0.y, k0.z], q, k0.fov),
    K(TILLY_DUR + k1[0], [k1[1].x, k1[1].y, k1[1].z], [k1[1].tx, k1[1].ty, k1[1].tz], k1[1].fov)];
})();
const CAM_HZ = 30, CAM_SIGMA = 0.3;
function monotone(ts: number[], ys: number[]) {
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
const CH = ['x', 'y', 'z', 'tx', 'ty', 'tz', 'fov'] as const;
/** one set's camera: the keys through a monotone cubic per channel, then a gaussian low-pass, sampled at CAM_HZ */
function track(keys: Key[], sigma: number): number[][] {
  const ts = keys.map((k) => k[0]), N = Math.ceil(TILLY_DUR * CAM_HZ) + 1;
  return CH.map((c) => {
    const f = monotone(ts, keys.map((k) => k[1][c] as number)), raw = Array.from({length: N}, (_, i) => f(i / CAM_HZ));
    const R = Math.ceil(sigma * CAM_HZ * 3), w = Array.from({length: 2 * R + 1}, (_, j) => Math.exp(-0.5 * Math.pow((j - R) / (sigma * CAM_HZ), 2)));
    return raw.map((_, i) => { let s = 0, ws = 0; for (let j = -R; j <= R; j++) { const k = clamp(i + j, 0, N - 1); s += raw[k] * w[j + R]; ws += w[j + R]; } return s / ws; });
  });
}
const TRACKS: [number, number[][]][] = [[0, track(KEYS, CAM_SIGMA)], [CUT_CLASS, track(CLASS_KEYS, 0.16)], [CUT_SEA, track(SEA_KEYS, 0.22)], [CUT_BEACH2, track(BEACH2_KEYS, CAM_SIGMA)], [JUMP, track(HOTEL_KEYS, 0.22)], [GLOBE_OUT, track(END_KEYS, 0.22)]];
export function camAt(t: number): Cam {
  let tab = TRACKS[0][1]; for (const [t0, tb] of TRACKS) if (t >= t0) tab = tb;
  const u = clamp(t * CAM_HZ, 0, tab[0].length - 1), i = Math.floor(u), j = Math.min(i + 1, tab[0].length - 1), f = u - i;
  const v = CH.map((_, c) => lerp(tab[c][i], tab[c][j], f));
  // the quake: a short shudder, dying fast (on the camera, not the world)
  const q = t >= QUAKE && t < CUT_BEACH2 ? 0.22 * Math.exp(-(t - QUAKE) * 2.6) : 0;
  const jx = q * Math.sin(t * 53), jy = q * Math.sin(t * 41 + 1);
  return {x: v[0] + jx, y: v[1] + jy, z: v[2], tx: v[3] + 0.4 * jx, ty: v[4] + 0.4 * jy, tz: v[5], fov: v[6], roll: q * 0.06 * Math.sin(t * 37)};
}

// ---------------- the wipe: two palms set right in front of the lens at the cut, so a trunk fills the frame on both sides of it ----------------
const wipePalm = (tc: number, dist: number, seed: number, onDeck: boolean) => {
  const c = camAt(tc), d = new THREE.Vector3(c.tx - c.x, c.ty - c.y, c.tz - c.z).normalize();
  const P = new THREE.Vector3(c.x, c.y, c.z).addScaledVector(d, dist);
  const h = 7.5, lean = 0.06, dir = Math.atan2(d.z, d.x), base = onDeck ? GY : sandY(P.x, P.z);
  const off = lean * h * Math.pow(Math.max(0, P.y - base) / h, 1.6);
  const p = makePalm(h, lean, dir, seed);
  p.g.position.set(P.x - Math.cos(dir) * off, base, P.z - Math.sin(dir) * off);
  return p.g;
};
const WipePalms: React.FC<{t: number}> = ({t}) => {
  const [a, b] = useMemo(() => [wipePalm(JUMP0 + 0.5 / TL_FPS, 0.62, 91, false), wipePalm(JUMP + 0.9 / TL_FPS, 0.62, 93, true)], []);
  a.visible = t > 33 && t < JUMP; b.visible = t >= JUMP && t < 46;
  return <><primitive object={a} /><primitive object={b} /></>;
};

// ---------------- light: a clear tropical morning, the sun low over the sea in front of the family ----------------
const SUN_DIR = new THREE.Vector3(0.48, 0.6, -0.64).normalize();
const SUN_COL = '#ffe2c2';
/** under the sea the light comes from above and in front, so the cut face is lit */
const SEA_SUN = new THREE.Vector3(0.25, 0.9, 0.36).normalize();

const World: React.FC<{t: number; cam: Cam; away?: boolean}> = ({t, cam, away = false}) => {
  const focus = useMemo(() => new THREE.Object3D(), []);
  const inClass = t >= CUT_CLASS && t < CUT_SEA, inSea = t >= CUT_SEA && t < CUT_BEACH2, onBeach = !inClass && !inSea;
  const fx = onBeach ? clamp(cam.tx, -60, 60) : cam.tx, fy = onBeach ? 0 : cam.ty, fz = onBeach ? clamp(cam.tz, -20, t > 47 ? 62 : 50) : cam.tz;
  focus.position.set(fx, fy, fz); focus.updateMatrixWorld();
  const sd = inSea ? SEA_SUN : SUN_DIR;
  const sunP: K3 = [fx + sd.x * 90, fy + sd.y * 90, fz + sd.z * 90];
  const camD = Math.hypot(cam.x - cam.tx, cam.y - cam.ty, cam.z - cam.tz), sh = t > 49.8 && onBeach ? 42 : clamp(camD * 0.9, 10, 40);
  return (
    <>
      <hemisphereLight args={inClass ? ['#e4ecf6', '#b8a890', 0.5] : inSea ? ['#8fd3ee', '#0b2a40', 0.7] : ['#cfe2fa', '#bfa684', 0.5]} />
      <primitive object={focus} />
      <directionalLight position={sunP} target={focus} intensity={inClass ? 2.6 : inSea ? 2.3 : 3.5} color={inClass ? '#fff3e4' : inSea ? '#e9f7ff' : SUN_COL} castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0002} shadow-normalBias={0.03}
        shadow-camera-left={-sh} shadow-camera-right={sh} shadow-camera-top={sh} shadow-camera-bottom={-sh} shadow-camera-near={1} shadow-camera-far={220} />
      <Beach t={t} sw={swashAt(t)} light={{sun: SUN_DIR, sunCol: SUN_COL}} show={onBeach && !away} prints={footprints(t)} water={WATER(t)} />
      <Flood t={t} show={onBeach && !away} />
      {onBeach && t > 30 && <WipePalms t={t} />}
      {onBeach && <Radio t={t} />}
      <Classroom t={t} show={inClass} />
      {inSea && <directionalLight position={[fx, fy + 18, fz + 70]} target={focus} intensity={1.3} color="#d6eef7" />}
      <Undersea t={t} show={inSea} camX={cam.x} camY={cam.y} />
      <KitActors actors={away || inSea ? [] : (inClass ? classActors(t) : family(t)).map((a) => alive(a, t, actOf(a, t)))} sunDir={[SUN_DIR.x, SUN_DIR.y, SUN_DIR.z]} site={{color: inClass ? '#fff3e4' : SUN_COL}} oldShare={OLD_SHARE} />
    </>
  );
};

/** foam to memory: a froth of bubbles rises over the frame and clears on the TV in the classroom (no flash: soft, textured, ~1 s) */
const FoamDissolve: React.FC<{t: number; at?: number; veil?: string; pre?: number; post?: number}> = ({t, at = CUT_CLASS, veil = '#dff6f5', pre = 0.62, post = 0.72}) => {
  const a = sm(at - pre, at - 0.05, t) * (1 - sm(at + 0.08, at + post, t));
  if (a <= 0.001) return null;
  const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const N = 170, rise = (t - (at - pre)) * 260;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id={`bub${at}`} cx="38%" cy="34%" r="70%"><stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" /><stop offset="55%" stopColor="#f1fbfb" stopOpacity="0.72" /><stop offset="100%" stopColor="#bfe9ec" stopOpacity="0.55" /></radialGradient>
        </defs>
        <rect width={1080} height={1920} fill={veil} opacity={0.5 * a} />
        {Array.from({length: N}, (_, i) => {
          const r0 = 26 + 150 * Math.pow(hsh(i * 3.1), 2.2), grow = sm(0, 0.55, a + (hsh(i * 7) - 0.5) * 0.5);
          const r = r0 * (0.3 + 0.9 * grow), x = hsh(i) * 1180 - 50, y = ((hsh(i * 5) * 2300 - rise * (0.6 + 0.8 * hsh(i * 11))) % 2300 + 2300) % 2300 - 190;
          return (
            <g key={i} opacity={Math.min(1, a * 1.6) * (0.65 + 0.35 * hsh(i * 13))}>
              <circle cx={x} cy={y} r={r} fill={`url(#bub${at})`} stroke="#ffffff" strokeOpacity={0.85} strokeWidth={Math.max(2, r * 0.06)} />
              <circle cx={x - r * 0.35} cy={y - r * 0.38} r={r * 0.16} fill="#ffffff" opacity={0.9} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** out of the TV: its scanlines and dark edge stay on the frame for a moment after we are through, then melt away */
const ScreenOut: React.FC<{t: number}> = ({t}) => {
  const a = t < CUT_SEA ? 0 : 1 - sm(CUT_SEA, CUT_SEA + 0.55, t);
  if (a <= 0.001) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: a}}>
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 4px, rgba(0,0,0,0) 4px, rgba(0,0,0,0) 12px)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(70% 55% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)'}} />
    </AbsoluteFill>
  );
};

/** through the clouds (beach ↔ globe): soft puffs swell from the middle of the frame and clear again, no flash */
const CloudVeil: React.FC<{t: number; at: number}> = ({t, at}) => {
  const a = sm(at - 0.42, at - 0.04, t) * (1 - sm(at + 0.04, at + 0.46, t));
  if (a <= 0.001) return null;
  const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const zoom = 1 + 1.4 * clamp((t - (at - 0.5)) / 1.05);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id={`cl${at}`} cx="45%" cy="40%" r="60%"><stop offset="0%" stopColor="#ffffff" stopOpacity="1" /><stop offset="60%" stopColor="#f2f7fb" stopOpacity="0.85" /><stop offset="100%" stopColor="#dce8f2" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="#eef4f9" opacity={0.7 * sm(0.5, 1, a)} />
        {Array.from({length: 60}, (_, i) => {
          const ang = hsh(i) * Math.PI * 2, d = 120 + 900 * hsh(i * 3.3), r = (160 + 260 * hsh(i * 5.1)) * (0.4 + 0.8 * a);
          const x = 540 + Math.cos(ang) * d * zoom, y = 960 + Math.sin(ang) * d * zoom * 1.3;
          return <circle key={i} cx={x} cy={y} r={r * zoom} fill={`url(#cl${at})`} opacity={Math.min(1, a * 1.5)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** one small badge on the globe: the countries the wave reaches, then dead + missing (the Mizwala badge: navy, Cairo, an orange number) */
const GlobeBadge: React.FC<{t: number}> = ({t}) => {
  const tilly = t >= 64.9, a = tilly ? sm(67.95, 68.3, t) * (1 - sm(70.0, 70.45, t)) : sm(58.9, 59.3, t) * (1 - sm(64.5, 64.9, t));
  if (a <= 0.001) return null;
  if (tilly) return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center', opacity: a}}>
        <div style={{direction: 'rtl', display: 'flex', alignItems: 'baseline', gap: 18, padding: '14px 34px', borderRadius: 26, background: 'rgba(16,26,42,0.82)', border: '3px solid rgba(255,196,61,0.7)', boxShadow: '0 10px 30px rgba(0,0,0,0.35)'}}>
          <span style={{fontSize: 46, fontWeight: 700, color: '#eaf6ff', fontFamily: 'Cairo'}}>حوالي</span>
          <span style={{fontSize: 74, fontWeight: 800, color: '#ffc43d', fontFamily: 'Cairo'}}>100</span>
          <span style={{fontSize: 46, fontWeight: 700, color: '#eaf6ff', fontFamily: 'Cairo'}}>شخص طلعوا بتحذيرها</span>
        </div>
      </div>
    </AbsoluteFill>
  );
  const late = t >= COLS_T - 0.2, n = hitCount(t);
  const num = late ? Math.round(TOTAL * sm(COLS_T, COLS_T + 1.4, t) / 1000) * 1000 : n;
  const txt = late ? `${num.toLocaleString('en-US')}` : `${num}`, label = late ? 'قتيل ومفقود' : n === 1 ? 'دولة' : 'دول';
  const swap = late ? sm(COLS_T - 0.2, COLS_T + 0.1, t) : 1;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center', opacity: a * swap}}>
        <div style={{direction: 'rtl', display: 'flex', alignItems: 'baseline', gap: 18, padding: '14px 34px', borderRadius: 26, background: 'rgba(16,26,42,0.82)', border: '3px solid rgba(90,209,255,0.55)', boxShadow: '0 10px 30px rgba(0,0,0,0.35)'}}>
          <span style={{fontSize: 74, fontWeight: 800, color: '#ff8a3d', fontFamily: 'Cairo', direction: 'ltr'}}>{txt}</span>
          <span style={{fontSize: 46, fontWeight: 700, color: '#eaf6ff', fontFamily: 'Cairo'}}>{label}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const TillyEpisode: React.FC<{noCaps?: boolean; atFrame?: number; kid?: boolean}> = ({atFrame, kid = false, noCaps = false}) => {
  KID_FACE.on = kid;
  const now = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (atFrame ?? now) / fps;
  const cam = camAt(t);
  FACE_READ.pxPerD = 0;   // Momin, Dec 15: keep the faces as they were (the bolder far faces were tried and dropped)
  // the globe between the two cloud veils; after it the beach runs on the clock of the opening, so 71 s meets 0 s
  const onGlobe = t > GLOBE_IN - 0.3 && t < GLOBE_OUT + 0.3, away = t > GLOBE_IN + 0.05 && t < GLOBE_OUT - 0.05;
  const tw = t >= GLOBE_OUT ? t - TILLY_DUR : t;
  const gcam = globeCam(t);
  const camD = Math.hypot(cam.tx - cam.x, cam.ty - cam.y, cam.tz - cam.z);
  const [ready, setReady] = useState(false);
  const [hold] = useState(() => delayRender('ep35 assets'));
  useEffect(() => { Promise.all([ready35, readyGlobe]).then(() => { setReady(true); continueRender(hold); }); }, [hold]);
  return (
    <AbsoluteFill style={{background: '#000', direction: 'ltr', fontFamily: 'Cairo, sans-serif'}}>
      {ready && (
        <div style={{position: 'absolute', inset: 0, filter: 'brightness(1.03) contrast(1.09) saturate(0.97)'}}>
          <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false, preserveDrawingBuffer: true}} dpr={1}>
            <CamRig cam={cam} offsetY={-60} />
            <World t={tw} cam={cam} away={away} />
            <Post dof={camD < 6} focus={[cam.tx, cam.ty, cam.tz]} focusRange={camD * 1.4} bokeh={2.4} blurDim={0.08} aberration={0.0012}
              ao={1.3} aoRadius={0.8} bloom={0.55} bloomThreshold={1.1} vignette={0.26} sat={0.0} />
          </ThreeCanvas>
        </div>
      )}
      {ready && (
        <div style={{position: 'absolute', inset: 0, visibility: onGlobe ? 'visible' : 'hidden', filter: 'contrast(1.04) saturate(1.08)'}}>
          <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} dpr={1}>
            <CamRig cam={gcam} offsetY={-60} />
            <Globe t={t} cam={gcam} />
          </ThreeCanvas>
        </div>
      )}
      <CloudVeil t={t} at={GLOBE_IN} />
      <CloudVeil t={t} at={GLOBE_OUT} />
      <GlobeBadge t={t} />
      {!noCaps && <ChunkCaptions lines={caps as CapLine[]} t={t} />}
      <FoamDissolve t={t} />
      <ScreenOut t={t} />
      <FoamDissolve t={t} at={CUT_BEACH2} veil="#cdeef5" pre={0.3} post={0.4} />
      {/* morning haze: a warm glow from the top of the frame */}
      <AbsoluteFill style={{background: 'radial-gradient(120% 60% at 75% 0%, #fff1d6 0%, #fff1d600 70%)', mixBlendMode: 'screen', opacity: t >= CUT_SEA && t < CUT_BEACH2 ? 0.08 : 0.35}} />
      <Html5Audio src={staticFile('ep35_tilly/vo.wav')} />
    </AbsoluteFill>
  );
};
