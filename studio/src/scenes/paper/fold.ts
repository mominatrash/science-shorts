import {P, lerp} from '../../lib/anim';

/** سماكة الطبقة (سم، مكبّرة شوي عشان تبين) */
export const TH = 0.016;
/** ورقة A4: العرض (x) والطول (z) */
export const A4W = 21, A4D = 29.7;

export type Box = {cx: number; cz: number; w: number; d: number; layers: number};

/** وضع الورقة بعد k طيّات. الطيّات الفردية على z (النص القريب فوق البعيد)، والزوجية على x (اليمين فوق الشمال) */
export const afterFolds = (k: number, start: Box): Box => {
  let b = {...start};
  for (let i = 1; i <= k; i++) {
    if (i % 2 === 1) b = {cx: b.cx, cz: b.cz - b.d / 4, w: b.w, d: b.d / 2, layers: b.layers * 2};
    else b = {cx: b.cx - b.w / 4, cz: b.cz, w: b.w / 2, d: b.d, layers: b.layers * 2};
  }
  return b;
};

/** بداية الورقة: مزاحة بحيث تخلص الطيّة السادسة عند الأصل */
const probe = afterFolds(6, {cx: 0, cz: 0, w: A4W, d: A4D, layers: 1});
export const SHEET0: Box = {cx: -probe.cx, cz: -probe.cz, w: A4W, d: A4D, layers: 1};
export const BLOCK = afterFolds(6, SHEET0); // cx,cz ≈ 0

type Ev = {k: number; t0: number; t1: number; a: number; b: number; e?: string; bounce?: number};
const PI = Math.PI;
/** جدول الطيّات (من توقيت الصوت): طي، محاولتين فاشلات للسابعة، وفتح بالآخر للّوب */
const EVENTS: Ev[] = [
  {k: 1, t0: 0.95, t1: 1.3, a: 0, b: PI, e: 'power3.inOut'},
  {k: 2, t0: 1.74, t1: 2.08, a: 0, b: PI, e: 'power3.inOut'},
  {k: 3, t0: 2.38, t1: 2.7, a: 0, b: PI, e: 'power3.inOut'},
  {k: 4, t0: 2.84, t1: 3.02, a: 0, b: PI, e: 'power2.inOut'},
  {k: 5, t0: 3.02, t1: 3.18, a: 0, b: PI, e: 'power2.inOut'},
  {k: 6, t0: 3.18, t1: 3.34, a: 0, b: PI, e: 'power2.inOut'},
  {k: 7, t0: 3.45, t1: 4.15, a: 0, b: 0, bounce: 0.62},
  {k: 7, t0: 4.55, t1: 5.15, a: 0, b: 0, bounce: 0.36},
  // اللوب: الورقة بترجع تنفتح (عكس الترتيب)
  {k: 6, t0: 50.4, t1: 50.6, a: PI, b: 0},
  {k: 5, t0: 50.6, t1: 50.8, a: PI, b: 0},
  {k: 4, t0: 50.8, t1: 51.0, a: PI, b: 0},
  {k: 3, t0: 51.0, t1: 51.22, a: PI, b: 0},
  {k: 2, t0: 51.22, t1: 51.46, a: PI, b: 0},
  {k: 1, t0: 51.46, t1: 51.75, a: PI, b: 0, e: 'power2.out'},
];

/** زاوية كل طيّة بلحظة t */
export const foldAngles = (t: number) => {
  const ang = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const ev of EVENTS) {
    if (t < ev.t0) continue;
    if (ev.bounce) {
      // ترفع لفوق شوي… وبترجع تسقط (الورقة قاسية)
      const u = (t - ev.t0) / (ev.t1 - ev.t0);
      if (u >= 1) { ang[ev.k] = 0; continue; }
      const up = P(u, 0, 0.58, 'power2.out');
      const down = P(u, 0.58, 0.86, 'power3.in');
      const wob = u > 0.86 ? 0.06 * Math.exp(-(u - 0.86) * 40) * Math.sin((u - 0.86) * 90) : 0;
      ang[ev.k] = ev.bounce * up * (1 - down) + wob * ev.bounce;
    } else {
      ang[ev.k] = lerp(ev.a, ev.b, P(t, ev.t0, ev.t1, ev.e ?? 'power2.inOut'));
    }
  }
  // K = عدد الطيّات المكتملة بالأول، والطيّة النشطة بعدها
  let K = 0;
  while (K < 7 && ang[K + 1] >= PI - 1e-4) K++;
  const active = K + 1;
  return {K, active, theta: active <= 7 ? ang[active] : 0};
};

/* ---------- مقطع الطبقات (طي باتجاه واحد) ---------- */

export type Section = {layer: number[]; arcs: {y0: number; y1: number; end: 1 | -1; j: number}[]; n: number};

/**
 * بعد n طيّات بنفس الاتجاه: الشريط بيتقسم 2^n قطعة. لكل قطعة (بترتيب الشريط) منعرف
 * رقم طبقتها، وبين كل قطعتين ورا بعض في قوس على طرف (يمين أو شمال).
 */
export const makeSection = (n: number): Section => {
  const N = 2 ** n;
  const at = (s: number) => {
    // s ∈ [0,1) على طول الشريط الأصلي
    let x = s, L = 1, layer = 0, m = 1;
    for (let i = 0; i < n; i++) {
      const half = L / 2;
      if (x > half) { x = L - x; layer = 2 * m - 1 - layer; }
      L = half; m *= 2;
    }
    return {x: x / L, layer};
  };
  const layer: number[] = [];
  const dir: number[] = [];
  for (let j = 0; j < N; j++) {
    const a = at((j + 0.3) / N), b = at((j + 0.7) / N);
    layer.push(a.layer);
    dir.push(b.x > a.x ? 1 : -1);
  }
  const arcs: Section['arcs'] = [];
  for (let j = 0; j < N - 1; j++) arcs.push({y0: layer[j], y1: layer[j + 1], end: dir[j] > 0 ? 1 : -1, j});
  return {layer, arcs, n};
};
