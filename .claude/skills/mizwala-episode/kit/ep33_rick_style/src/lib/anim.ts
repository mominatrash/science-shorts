import gsap from 'gsap';

export const FPS = 60;
export const W = 1080;
export const H = 1920;

export const BRAND = {
  bg0: '#26364f',
  bg1: '#151f30',
  bg2: '#0a0f18',
  orange: '#ff8a3d',
  cyan: '#5ad1ff',
  red: '#ff4d5e',
};

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// أسماء منحنيات GSAP (power3.out, expo.inOut, back.out(1.7)...) تشتغل كدوال عادية
const easeCache = new Map<string, (t: number) => number>();
export const ease = (name: string) => {
  let f = easeCache.get(name);
  if (!f) {
    f = gsap.parseEase(name) as (t: number) => number;
    easeCache.set(name, f);
  }
  return f;
};

/** تقدّم من 0 لـ1 بين a وb بالثواني */
export const P = (t: number, a: number, b: number, e = 'power2.inOut') =>
  ease(e)(clamp((t - a) / (b - a)));

/**
 * تايملاين GSAP متوقف، منحركه بإيدنا لكل فريم (seek) — حتمي 100% عشان الريندر.
 * build بيبني الحركات على كائن قيم، والدالة اللي بترجع بتعطيك القيم عند الزمن t.
 */
export function track<T extends Record<string, number>>(
  init: T,
  build: (tl: gsap.core.Timeline, o: T) => void,
): (t: number) => T {
  const o = {...init};
  const tl = gsap.timeline({paused: true, defaults: {ease: 'power2.inOut'}});
  build(tl, o);
  // تهيئة كل التوينات بالترتيب مرة وحدة
  tl.seek(tl.duration() + 1, true);
  tl.seek(0, true);
  return (t: number) => {
    tl.seek(Math.max(0, t), true);
    return {...o};
  };
}

/** اهتزاز كاميرا حتمي عند لحظات الصدمة */
export const shake = (t: number, hits: [number, number][]) => {
  let x = 0, y = 0, r = 0;
  hits.forEach(([t0, a], i) => {
    if (t > t0 && t < t0 + 1.2) {
      const d = a * Math.exp(-(t - t0) * 5.5);
      x += d * Math.sin((t - t0) * 55 + i);
      y += d * Math.cos((t - t0) * 47 + i * 2);
      r += d * 0.4 * Math.sin((t - t0) * 38 + i * 3);
    }
  });
  return {x, y, r};
};

/** عشوائي حتمي */
export const rng = (seed: number) => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
