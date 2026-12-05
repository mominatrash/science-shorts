import {Arm2, Eyes2, Mouth2, Pose2, REST2, ProfExpr} from '../../char/Char2D';
import {clamp, ease, lerp} from '../../lib/anim';

/* محرّك حركة الشخصيات (على طريقة heroAnim بالـclone): مسار وضعيات + مسار وجه + رمش + مشي */

const A = (a1: number, a2: number, glove = 0): Arm2 => ({a1, a2, glove});
const PP = (o: Partial<Pose2>): Pose2 => ({...REST2, ...o});
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eio = (x: number) => ease('sine.inOut')(x);

// L = الإيد الشمال عالشاشة، R = اليمين. الزوايا من تحت لبرّا
export const POSES: Record<string, Pose2> = {
  stand: PP({L: A(0.2, 0.12), R: A(0.24, 0.15)}),
  whoa: PP({L: A(1.25, 2.95), R: A(1.25, 2.95)}),
  present: PP({L: A(1.0, 1.65), R: A(0.2, 0.12), tilt: -0.04}),
  presentR: PP({L: A(0.2, 0.12), R: A(1.0, 1.65), tilt: 0.04}),
  point: PP({L: A(0.18, 0.1), R: A(1.3, 1.45), tilt: -0.06}),
  pointUp: PP({L: A(0.2, 0.12), R: A(2.45, 2.75), tilt: -0.05}),
  hip: PP({L: A(0.18, 0.08), R: A(0.85, -0.6)}),
  hips: PP({L: A(0.85, -0.6), R: A(0.85, -0.6)}),
  talk: PP({L: A(0.3, 0.6), R: A(0.25, 0.5)}),
  talkWide: PP({L: A(0.7, 1.2), R: A(0.4, 0.8), tilt: 0.03}),
  shrug: PP({L: A(0.9, 1.9), R: A(0.9, 1.9), tilt: 0.05}),
  wave: PP({L: A(0.2, 0.12), R: A(2.45, 2.9)}),
  armsUp: PP({L: A(2.6, 2.75), R: A(2.6, 2.75)}),
  cheer: PP({L: A(2.35, 2.95), R: A(2.45, 2.85)}),
  think: PP({L: A(0.25, 0.4), tilt: 0.07}),
  shock: PP({L: A(0.7, 1.3), R: A(0.7, 1.3), lean: -0.03}),
  count: PP({L: A(0.2, 0.12), R: A(1.6, 2.2), tilt: 0.03}),
};

export type Track = [number, keyof typeof POSES, number][]; // [وقت، وضعية، مدة الانتقال]
type Face<E> = [number, E, Mouth2 | 'speak', Mouth2?];

const mixA = (a: Arm2, b: Arm2, k: number): Arm2 => ({a1: lerp(a.a1, b.a1, k), a2: lerp(a.a2, b.a2, k), glove: lerp(a.glove ?? 0, b.glove ?? 0, k)});
const mixPose = (a: Pose2, b: Pose2, k: number): Pose2 => {
  const o: Record<string, unknown> = {};
  for (const key of Object.keys(a) as (keyof Pose2)[]) {
    const va = a[key] as unknown, vb = b[key] as unknown;
    o[key] = typeof va === 'number' ? lerp(va, vb as number, k) : mixA(va as Arm2, vb as Arm2, k);
  }
  return o as Pose2;
};

const poseAt = (track: Track, t: number): Pose2 => {
  let i = 0;
  while (i < track.length - 1 && track[i + 1][0] <= t) i++;
  const [t0, name, bl] = track[i];
  const prev = i > 0 ? POSES[track[i - 1][1]] : POSES[name];
  const k = bl > 0 ? eio(seg(t, t0, t0 + bl)) : 1;
  const p = mixPose(prev, POSES[name], k);
  p.L = {...p.L}; p.R = {...p.R};
  return p;
};

const faceAt = <E extends string>(face: Face<E>[], blinks: number[], closed: E, t: number, noBlink: E[]) => {
  let i = 0;
  while (i < face.length - 1 && face[i + 1][0] <= t) i++;
  let [, eyes, m, alt] = face[i];
  for (const b of blinks) if (t > b && t < b + 0.1 && !noBlink.includes(eyes)) eyes = closed;
  if (m !== 'speak') return {eyes, mouth: m as Mouth2, speaking: false};
  // مقاطع حكي متنوعة
  const ph = Math.floor(t * 11);
  const seq: Mouth2[] = [alt ?? 'open', 'wideS', 'line', alt ?? 'open', 'wide', 'o', 'smile', 'wideS'];
  return {eyes, mouth: seq[(ph * 5 + 3) % seq.length], speaking: true};
};

/** دورة مشي (نفس قياسات الـclone: ~1.45 خطوة/ثانية، أسرع شوي للصغار) */
const walk = (p: Pose2, t: number, w: number, rate = 1.7) => {
  if (w <= 0) return;
  const ph = t * Math.PI * 2 * rate;
  const s = Math.sin(ph);
  p.liftL = Math.pow(Math.max(0, s), 0.8) * w; p.liftR = Math.pow(Math.max(0, -s), 0.8) * w;
  p.legL = -0.05 * s * w; p.legR = -0.05 * s * w;
  p.bob += Math.abs(Math.cos(ph)) * 0.03 * w;
  p.run = w;
  p.L.a1 += s * 0.12 * w; p.L.a2 += s * 0.18 * w;
  p.R.a1 += -s * 0.12 * w; p.R.a2 += -s * 0.18 * w;
};

/** قفزة: ارتفاع + squash عند الهبوط */
const hop = (p: Pose2, t: number, t0: number, h = 0.07, d = 0.32) => {
  const q = seg(t, t0, t0 + d);
  if (q > 0 && q < 1) p.bob += Math.sin(q * Math.PI) * h;
  const land = seg(t, t0 + d, t0 + d + 0.22);
  if (land > 0 && land < 1) p.squash *= 1 - Math.sin(land * Math.PI) * 0.07;
};

/** حياة دايمة: تنفّس، وحركة إيدين خفيفة وقت الحكي */
const alive = (p: Pose2, t: number, speaking: boolean, seed: number) => {
  p.squash *= 1 + Math.sin(t * 3.2 + seed) * 0.01;
  p.tilt += Math.sin(t * 1.3 + seed) * 0.015;
  if (speaking) {
    p.R.a2 += Math.sin(t * 7.3 + seed) * 0.16; p.L.a2 += Math.sin(t * 6.1 + seed + 1) * 0.12;
    p.R.a1 += Math.sin(t * 3.7 + seed) * 0.05;
    p.bob += Math.abs(Math.sin(t * 5.5)) * 0.008;
  }
};

/* ================= البروفيسور (أستاذ الرياضيات) ================= */

const PROF_TRACK: Track = [
  [8.1, 'whoa', 0], [8.5, 'stand', 0.2], [8.62, 'present', 0.25], [9.08, 'point', 0.18], [9.55, 'hips', 0.22],
  [9.86, 'talk', 0.18], [10.5, 'talkWide', 0.22], [11.05, 'pointUp', 0.16], [11.75, 'shrug', 0.2],
];
const PROF_FACE: Face<ProfExpr>[] = [
  [8.1, 'shock', 'o'], [8.42, 'happy', 'grin'], [8.62, 'smug', 'smile'], [9.06, 'explain', 'speak', 'open'], [9.7, 'smug', 'grin'],
  [9.88, 'explain', 'speak', 'o'], [11.1, 'happy', 'speak', 'open'], [11.8, 'smug', 'grin'],
];

export const profAt = (t: number) => {
  const p = poseAt(PROF_TRACK, t);
  const f = faceAt<ProfExpr>(PROF_FACE, [9.35, 10.35, 11.55], 'blink', t, ['happy', 'shock']);
  hop(p, t, 8.22, 0.1, 0.3);
  alive(p, t, f.speaking, 0.7);
  // بيمشي خطوتين لجهة اللوح بعد ما يقدّم حاله
  const stepW = seg(t, 9.95, 10.1) * (1 - seg(t, 10.75, 10.9));
  walk(p, t, stepW, 1.8);
  const dx = lerp(0, -3.2, eio(seg(t, 9.95, 10.9)));
  return {pose: p, expr: f.eyes, mouth: f.mouth, dx};
};

/* ================= بريتني ================= */

const BRIT_TRACK: Track = [
  [11.8, 'stand', 0], [12.95, 'stand', 0.15], [13.38, 'wave', 0.18], [13.9, 'presentR', 0.2], [14.1, 'think', 0.25],
  [14.95, 'count', 0.2], [15.45, 'shrug', 0.2],
  // فوق رزمة الـ12
  [33.85, 'armsUp', 0.1], [34.26, 'cheer', 0.12], [35.2, 'point', 0.2], [36.5, 'wave', 0.2], [37.9, 'whoa', 0.12], [38.6, 'shock', 0.2], [39.25, 'armsUp', 0.15],
];
const BRIT_FACE: Face<Eyes2>[] = [
  [11.8, 'happy', 'smile'], [12.95, 'neutral', 'o'], [13.35, 'happy', 'open'], [13.9, 'smug', 'smile'], [14.1, 'lidded', 'line'],
  [14.55, 'neutral', 'frown'], [14.95, 'neutral', 'speak', 'o'], [15.7, 'shock', 'o'],
  [33.85, 'happy', 'grin'], [34.9, 'happy', 'open'], [35.2, 'smug', 'speak', 'grin'], [36.5, 'happy', 'smile'], [37.9, 'shock', 'O'], [38.8, 'shock', 'o'], [39.25, 'happy', 'grin'],
];

export const britAt = (t: number) => {
  const p = poseAt(BRIT_TRACK, t);
  const f = faceAt<Eyes2>(BRIT_FACE, [13.05, 14.75, 35.05, 36.25, 37.3], 'closed', t, ['happy', 'shock', 'lidded']);
  // بتمشي من اليمين لجنب الرزمة
  const wW = 1 - seg(t, 12.75, 12.95);
  walk(p, t, t < 12.95 ? wW : 0, 1.9);
  const dx = lerp(13, 0, eio(seg(t, 11.8, 12.95)));
  const land = seg(t, 12.95, 13.15);
  if (land > 0 && land < 1) p.squash *= 1 - Math.sin(land * Math.PI) * 0.05;
  // قفزات فرح فوق الرزمة
  hop(p, t, 33.86, 0.12, 0.3);
  hop(p, t, 34.3, 0.09, 0.28);
  hop(p, t, 39.28, 0.08, 0.26);
  if (t > 34.26 && t < 35.1) { const w = Math.sin(t * 14); p.L.a1 += w * 0.12; p.R.a1 -= w * 0.12; }
  if (t > 36.5 && t < 37.8) p.R.a2 += Math.sin(t * 11) * 0.3; // بتلوّح
  alive(p, t, f.speaking, 2.1);
  return {pose: p, eyes: f.eyes, mouth: f.mouth, dx, think: t > 14.1 && t < 14.95, chin: t > 14.2 && t < 14.95};
};
