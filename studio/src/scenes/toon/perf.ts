import {P, clamp} from '../../lib/anim';

/**
 * أداء الشخصيات (حركة طبيعية): كل شي دالة بالزمن t بالثواني، حتمي 100%.
 * spring() بيحاكي نابض مخمّد من 0 لـt — بيعطي متابعة وارتداد ناعم (follow-through)
 * بدون useFrame.
 */
export const spring = (target: (s: number) => number, t: number, stiffness = 140, damping = 15) => {
  const dt = 1 / 240;
  let x = target(0), v = 0;
  const n = Math.max(0, Math.round(t / dt));
  for (let i = 0; i < n; i++) {
    const s = i * dt;
    const a = stiffness * (target(s) - x) - damping * v;
    v += a * dt;
    x += v * dt;
  }
  return x;
};

/** نبضة: بتطلع بين a وb وبترجع بين c وd */
const env = (t: number, a: number, b: number, c: number, d: number, ein = 'sine.inOut', eout = 'sine.inOut') =>
  P(t, a, b, ein) * (1 - P(t, c, d, eout));

export type Pose = {
  mouth: number; // 0..1 فتحة التم
  eyes: number; // 0..1 تغميض
  brows: number; // 0..1 رفعة الحواجب
  head: number; // ميلان الراس لورا (راديان)
  arch: number; // ميلان الجسم لورا (راديان)
  chest: number; // شهيق (0..1)
  arms: number; // تمطيط الإيدين لفوق (0..1، فيه ارتداد)
  sway: number; // تمايل جانبي (راديان)
  nod: number; // هزة راس صغيرة (راديان)
  shake: number; // نفضة راس الكلب (راديان)
  smack: number; // تمطّق بعد التثاؤب (0..1)
  cover?: number; // الإيدين عالتم (مقاومة) 0..1
  puff?: number; // خدود منفوخة 0..1
  lx?: number; // اتجاه النظر -1..1
  ly?: number;
  turn?: number; // لفة الراس يمين/شمال (راديان)
  wow?: number; // تم "o" مستغرب 0..1
  smile?: number; // ابتسامة أعرض 0..1
};

/** idle: نفس + تمايل وزن خفيف + رمش طبيعي */
const idle = (t: number, seed: number) => {
  const blinks = [1.1, 3.9, 6.4, 8.8].map((b) => b + seed * 0.7);
  const blink = Math.max(0, ...blinks.map((b) => 1 - Math.abs(t - b) / 0.075));
  return {
    chest: 0.5 + 0.5 * Math.sin(t * 2.1 + seed),
    sway: 0.022 * Math.sin(t * 1.15 + seed * 2),
    nod: 0.03 * Math.sin(t * 0.8 + seed),
    blink: Math.min(1, blink),
  };
};

/**
 * تثاؤب إنسان (حوالي 3.3 ثانية من t0):
 * تحضير (شهيق والراس لورا) ← فتحة بطيئة وتمطيط ← ثبات مع رجفة ← تسكير وتمطّق ← رمشة.
 */
export const personYawn = (t: number, t0: number, seed = 0, amt = 1, armsAmt = 1): Pose => {
  const u = (s: number) => s - t0;
  const id = idle(t, seed);
  const mouthT = (s: number) => {
    const x = u(s);
    const open = P(x, 0.2, 1.15, 'sine.inOut') * 0.97 + 0.03 * Math.sin(Math.max(0, x - 1.15) * 7) * env(x, 1.1, 1.3, 1.9, 2.1);
    return open * (1 - P(x, 2.0, 2.5, 'power2.in'));
  };
  const mouth = clamp(mouthT(t), 0, 1);
  const x = u(t);
  const smack = env(x, 2.55, 2.68, 2.72, 2.85) * 0.8 + env(x, 2.9, 3.0, 3.03, 3.15) * 0.5;
  const eyes = Math.max(id.blink, P(x, 0.35, 1.0, 'sine.inOut') * (1 - P(x, 2.2, 2.65, 'sine.inOut')), env(x, 3.15, 3.22, 3.25, 3.35));
  const brows = P(x, 0.1, 0.9, 'sine.inOut') * (1 - P(x, 2.1, 2.6, 'sine.inOut'));
  const head = spring((s) => -0.2 * env(u(s), 0.0, 1.0, 2.0, 2.5, 'sine.inOut', 'power2.in'), t, 90, 11);
  const arch = spring((s) => -0.1 * env(u(s), 0.3, 1.25, 2.05, 2.55), t, 70, 10);
  const arms = spring((s) => env(u(s), 0.45, 1.3, 2.15, 2.6, 'power2.inOut', 'power2.in'), t, 120, 9);
  const chestY = env(x, -0.1, 0.6, 2.0, 2.6);
  return {
    mouth: mouth * amt, eyes: Math.max(id.blink, eyes * Math.min(1, amt * 1.3)), brows: brows * amt, head: head * amt, arch: arch * amt * armsAmt, arms: arms * armsAmt,
    chest: Math.max(id.chest * (1 - chestY), chestY * 1.4),
    sway: id.sway * (1 - 0.7 * env(x, 0, 0.5, 2.3, 2.8)),
    nod: id.nod, shake: 0, smack,
  };
};

/**
 * تثاؤب كلب (أقصر وألطف): الراس لفوق، التم بيفتح، الأدنين بتطير، وبعدها نفضة راس صغيرة.
 */
export const dogYawn = (t: number, t0: number, seed = 1, amt = 1): Pose => {
  const u = (s: number) => s - t0;
  const id = idle(t, seed);
  const x = u(t);
  const mouth = P(x, 0.15, 0.85, 'sine.inOut') * (1 - P(x, 1.55, 1.95, 'power2.in'));
  const eyes = Math.max(id.blink, P(x, 0.2, 0.7, 'sine.inOut') * (1 - P(x, 1.7, 2.05, 'sine.inOut')));
  const head = spring((s) => -0.24 * env(u(s), 0.0, 0.8, 1.5, 1.95, 'sine.inOut', 'power2.in'), t, 100, 11);
  // نفضة راس بعد التثاؤب (اهتزاز مخمّد)
  const sh = x > 2.05 ? Math.sin((x - 2.05) * 26) * Math.exp(-(x - 2.05) * 4.5) * 0.16 : 0;
  const smack = env(x, 2.0, 2.1, 2.14, 2.26) * 0.7;
  return {
    mouth: mouth * amt, eyes, brows: P(x, 0.1, 0.7) * (1 - P(x, 1.6, 2.0)) * amt, head: head * amt, arch: 0, arms: 0,
    chest: id.chest, sway: id.sway * 0.6, nod: id.nod, shake: sh, smack,
  };
};

/** وضع عادي بدون تثاؤب */
export const idlePose = (t: number, seed = 0): Pose => {
  const id = idle(t, seed);
  return {mouth: 0, eyes: id.blink, brows: 0, head: 0, arch: 0, chest: id.chest, arms: 0, sway: id.sway, nod: id.nod, shake: 0, smack: 0};
};

/** دمج وضعين (للانتقال الناعم بين حالتين) */
export const mixPose = (a: Pose, b: Pose, k: number): Pose => {
  const o = {...a} as Record<string, number>;
  const bb = b as unknown as Record<string, number>;
  Object.keys(bb).forEach((key) => { o[key] = (o[key] ?? 0) + ((bb[key] ?? 0) - (o[key] ?? 0)) * k; });
  return o as unknown as Pose;
};
