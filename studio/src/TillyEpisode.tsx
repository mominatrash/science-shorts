import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Html5Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CamRig, Cam, Post} from './three/common';
import {clamp, lerp} from './lib/anim';
import {ready35} from './scenes/tilly/assets35';
import {Beach, sandY, type Swash} from './scenes/tilly/beach';
import {Actor, KitActors, S_ADULT, stepFeet, type K3} from './scenes/bridge/actors34';
import {blinking} from './scenes/bridge/cast34';
import {local, type Face} from './kit34/character/skeleton';
import {DAD, F, HOLLY, KID_FACE, MUM, TEACHER, TILLY, TILLY_SCHOOL, kidStyle, pupil35} from './scenes/tilly/cast35';
import {Classroom, DESKS, SCREEN, TILLY_DESK, wc} from './scenes/tilly/classroom';
import {QUAKE, PUSH, SEA0, SPLIT, Undersea} from './scenes/tilly/undersea';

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

// ---------------- beats (seconds on the voice) ----------------
/** the cut under the foam: from the beach into the TV in the classroom (hidden by the bubbles) */
export const CUT_CLASS = 11.72;
/** Momin, Dec 15: mix our own Mizwala faces with the skill's, as in ep34 (half the people wear the old face features) */
const OLD_SHARE = 0.5;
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
  const Rmax = env([[0, 2.0], [5, 2.3], [7, 2.9], [9.8, 3.9], [11.2, 4.2], [22, 6.2], [25, 7.5]], t);
  return {t: t + SW_OFF, P: SW_P, Rmax, sea: env([[0, 0], [21, 0.02], [25, 0.12]], t), wet: Rmax * 0.95, froth: env([[0, 0.05], [7, 0.3], [10, 0.95], [12, 1], [21.5, 0.45], [23.5, 0.25]], t)};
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

function family(t: number): Actor[] {
  const f = t * TL_FPS, out: Actor[] = [];
  const one = (key: keyof typeof WALK, s: number, style: typeof TILLY, seed: number, face: (t: number) => Face, turnOf: (t: number) => number, headOf?: (t: number) => {turn?: number; faceY?: number}) => {
    const w = WALK[key], x = xAt(w, t), pos: [number, number, number] = [x, sandY(x, w.z), w.z], turn = turnOf(t);
    const st = stepFeet({t, hip: (tau) => [xAt(w, tau), w.z], ph: (tau) => (Math.PI * walked(w, tau)) / w.step + seed, pos, s, turn, lift: 0.3, drop: 0.1, width: 0.16});
    const [hR, hL] = swingHands(st.hips, turn, st.fwdR, 0.26);
    out.push({pos, s, style, pose: {hips: st.hips, turn, lean: fwdLean(turn, 0.04 + 0.1 * st.e), head: {tilt: 0.04 * Math.sin(t * 1.7 + seed), ...headOf?.(t)},
      footR: st.footR, footL: st.footL, handR: hR, handL: hL, face: blinking(face(t), f, seed * 7)}});
  };
  // Tilly: walks, slows, then turns to the sea and looks down at the water at her feet
  one('tilly', 0.4, kidStyle(TILLY), 1, (t) => t < W.notice - 0.2 ? F.smile : t < W.foam - 0.6 ? F.curious : F.worried,
    (t) => Math.PI / 2 + 0.42 * Math.PI * sm(W.notice - 0.3, W.notice + 0.7, t), (t) => ({faceY: 0.09 * sm(W.notice, W.notice + 0.8, t)}));
  one('holly', 0.35, kidStyle(HOLLY), 2, () => F.happy, () => Math.PI / 2);
  one('mum', 0.47, MUM, 3, () => F.smile, () => Math.PI / 2);
  one('dad', 0.5, DAD, 4, () => F.calm, () => Math.PI / 2);
  return out;
}

// ---------------- the class: 12 pupils at their desks watching the TV, the teacher beside it ----------------
const dl = (turn: number, r: number, u: number, f: number): K3 => local([0, 0, 0], turn, r, u, f);
const KID_FACES = [F.calm, F.curious, F.smile, F.calm, F.curious, F.happy];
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
        face: blinking(me ? (t > W.quake - 0.2 ? F.worried : {eyes: 'moon', lid: 0.9, mouth: 'o', mouthOpen: 0.45, mouthScale: 0.75, brows: {ang: 0.16, height: 0.08}} as Face) : KID_FACES[i % KID_FACES.length], f, seed)}});
  });
  // the teacher: stands by the TV, half to the class, and points at the screen as he explains
  const h = Math.PI - 0.4, hips: K3 = [0, 1.18, 0], talk = sm(W.teacher - 0.4, W.teacher + 0.1, t);
  const point = sm(W.teacher, W.teacher + 0.6, t);
  const handR = point > 0 ? local(hips, h, lerp(0.36, 1.1, point), lerp(0.2, 0.95, point) + 0.03 * Math.sin(t * 3), lerp(0.1, 0.35, point)) : local(hips, h, 0.36, 0.2, 0.1);
  const mouthOn = talk > 0.5 && Math.sin(t * 10.5) + 0.4 * Math.sin(t * 4.1) > 0.1;
  out.push({pos: wc(TEACH_AT), s: S_ADULT, style: TEACHER,
    pose: {hips, turn: h, lean: [0.02, 0.03], head: {turn: h + 0.15 * Math.sin(t * 0.5) - 0.25 * point, tilt: 0.04 * Math.sin(t * 1.3)},
      footR: {p: dl(h, 0.2, 0.034, 0.08), heading: h - 0.15}, footL: {p: dl(h, -0.2, 0.034, -0.12), heading: h + 0.2},
      handR, handL: local(hips, h, -0.34, 0.45, 0.32),
      face: blinking(mouthOn ? {...F.smile, mouth: 'o', mouthOpen: 0.45} : F.smile, f, 77)}});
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
    K(TILLY_DUR, [c[0] + 0.3, 1.55, 5.4], [c[0] + 0.6, 0.35, -8], 48),
  ];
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
const TRACKS: [number, number[][]][] = [[0, track(KEYS, CAM_SIGMA)], [CUT_CLASS, track(CLASS_KEYS, 0.16)], [CUT_SEA, track(SEA_KEYS, 0.22)], [CUT_BEACH2, track(BEACH2_KEYS, CAM_SIGMA)]];
export function camAt(t: number): Cam {
  let tab = TRACKS[0][1]; for (const [t0, tb] of TRACKS) if (t >= t0) tab = tb;
  const u = clamp(t * CAM_HZ, 0, tab[0].length - 1), i = Math.floor(u), j = Math.min(i + 1, tab[0].length - 1), f = u - i;
  const v = CH.map((_, c) => lerp(tab[c][i], tab[c][j], f));
  // the quake: a short shudder, dying fast (on the camera, not the world)
  const q = t >= QUAKE && t < CUT_BEACH2 ? 0.22 * Math.exp(-(t - QUAKE) * 2.6) : 0;
  const jx = q * Math.sin(t * 53), jy = q * Math.sin(t * 41 + 1);
  return {x: v[0] + jx, y: v[1] + jy, z: v[2], tx: v[3] + 0.4 * jx, ty: v[4] + 0.4 * jy, tz: v[5], fov: v[6], roll: q * 0.06 * Math.sin(t * 37)};
}

// ---------------- light: a clear tropical morning, the sun low over the sea in front of the family ----------------
const SUN_DIR = new THREE.Vector3(0.48, 0.6, -0.64).normalize();
const SUN_COL = '#ffe2c2';
/** under the sea the light comes from above and in front, so the cut face is lit */
const SEA_SUN = new THREE.Vector3(0.25, 0.9, 0.36).normalize();

const World: React.FC<{t: number; cam: Cam}> = ({t, cam}) => {
  const focus = useMemo(() => new THREE.Object3D(), []);
  const inClass = t >= CUT_CLASS && t < CUT_SEA, inSea = t >= CUT_SEA && t < CUT_BEACH2, onBeach = !inClass && !inSea;
  const fx = onBeach ? clamp(cam.tx, -60, 60) : cam.tx, fy = onBeach ? 0 : cam.ty, fz = onBeach ? clamp(cam.tz, -20, 50) : cam.tz;
  focus.position.set(fx, fy, fz); focus.updateMatrixWorld();
  const sd = inSea ? SEA_SUN : SUN_DIR;
  const sunP: K3 = [fx + sd.x * 90, fy + sd.y * 90, fz + sd.z * 90];
  const camD = Math.hypot(cam.x - cam.tx, cam.y - cam.ty, cam.z - cam.tz), sh = clamp(camD * 0.9, 10, 40);
  return (
    <>
      <hemisphereLight args={inClass ? ['#e4ecf6', '#b8a890', 0.5] : inSea ? ['#8fd3ee', '#0b2a40', 0.7] : ['#cfe6ff', '#f3dcb6', 0.75]} />
      <primitive object={focus} />
      <directionalLight position={sunP} target={focus} intensity={inClass ? 2.6 : inSea ? 2.3 : 3.1} color={inClass ? '#fff3e4' : inSea ? '#e9f7ff' : SUN_COL} castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0002} shadow-normalBias={0.03}
        shadow-camera-left={-sh} shadow-camera-right={sh} shadow-camera-top={sh} shadow-camera-bottom={-sh} shadow-camera-near={1} shadow-camera-far={220} />
      <Beach t={t} sw={swashAt(t)} light={{sun: SUN_DIR, sunCol: SUN_COL}} show={onBeach} prints={footprints(t)} />
      <Classroom t={t} show={inClass} />
      {inSea && <directionalLight position={[fx, fy + 18, fz + 70]} target={focus} intensity={1.3} color="#d6eef7" />}
      <Undersea t={t} show={inSea} camX={cam.x} camY={cam.y} />
      <KitActors actors={inClass ? classActors(t) : inSea ? [] : family(t)} sunDir={[SUN_DIR.x, SUN_DIR.y, SUN_DIR.z]} site={{color: inClass ? '#fff3e4' : SUN_COL}} oldShare={OLD_SHARE} />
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

export const TillyEpisode: React.FC<{noCaps?: boolean; atFrame?: number; kid?: boolean}> = ({atFrame, kid = false}) => {
  KID_FACE.on = kid;
  const now = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (atFrame ?? now) / fps;
  const cam = camAt(t);
  const camD = Math.hypot(cam.tx - cam.x, cam.ty - cam.y, cam.tz - cam.z);
  const [ready, setReady] = useState(false);
  const [hold] = useState(() => delayRender('ep35 assets'));
  useEffect(() => { ready35.then(() => { setReady(true); continueRender(hold); }); }, [hold]);
  return (
    <AbsoluteFill style={{background: '#000', direction: 'ltr', fontFamily: 'Cairo, sans-serif'}}>
      {ready && (
        <div style={{position: 'absolute', inset: 0, filter: 'brightness(1.04) contrast(1.05) saturate(1.06)'}}>
          <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: false, preserveDrawingBuffer: true}} dpr={1}>
            <CamRig cam={cam} offsetY={-60} />
            <World t={t} cam={cam} />
            <Post dof={camD < 6} focus={[cam.tx, cam.ty, cam.tz]} focusRange={camD * 1.4} bokeh={2.4} blurDim={0.08} aberration={0.0012}
              ao={0.9} aoRadius={0.7} bloom={0.55} bloomThreshold={1.1} vignette={0.22} sat={0.08} />
          </ThreeCanvas>
        </div>
      )}
      <FoamDissolve t={t} />
      <ScreenOut t={t} />
      <FoamDissolve t={t} at={CUT_BEACH2} veil="#cdeef5" pre={0.3} post={0.4} />
      {/* morning haze: a warm glow from the top of the frame */}
      <AbsoluteFill style={{background: 'radial-gradient(120% 60% at 75% 0%, #fff1d6 0%, #fff1d600 70%)', mixBlendMode: 'screen', opacity: t >= CUT_SEA && t < CUT_BEACH2 ? 0.08 : 0.35}} />
      <Html5Audio src={staticFile('ep35_tilly/vo.wav')} />
    </AbsoluteFill>
  );
};
