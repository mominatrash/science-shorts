import type {Cam} from '../../three/common';

/**
 * حلقة 18 — ريحة المطر.
 * حدود المشاهد (ثواني، من توقيت whisper للتسجيل النهائي vo.wav = 57.64 ث)
 *  0  القطرة: هوك + تصوير بطيء + الضربة + الفقاعات + الرذاذ + جزيء الجيوسمين
 *  1  محبوسة بالتراب الناشف
 *  2  المسبح
 *  3  البكتيريا
 *  4  الإيد بترش موية
 *  5  ليش؟ + قافز الذيل
 *  6  مطر خفيف بعد أيام ناشفة (اللوب)
 */
export const RB = [0, 18.0, 20.85, 26.6, 29.05, 33.38, 51.2, 57.64];
export const T_END = RB[RB.length - 1];

export type CamKey = {t: number; p: [number, number, number]; q: [number, number, number]; fov?: number; roll?: number};

/** Fritsch–Carlson: منحنى ناعم بدون تجاوز (ما في رجعة لورا بين المفاتيح) */
export const monotone = (xs: number[], ys: number[]) => {
  const n = xs.length;
  if (n === 1) return () => ys[0];
  const d = xs.slice(0, -1).map((x, k) => (ys[k + 1] - ys[k]) / (xs[k + 1] - x));
  const m = ys.map((_, k) => (k === 0 ? d[0] : k === n - 1 ? d[n - 2] : d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2));
  for (let k = 0; k < n - 1; k++) {
    if (d[k] === 0) { m[k] = 0; m[k + 1] = 0; continue; }
    const a = m[k] / d[k], b = m[k + 1] / d[k], s = a * a + b * b;
    if (s > 9) { const tau = 3 / Math.sqrt(s); m[k] = tau * a * d[k]; m[k + 1] = tau * b * d[k]; }
  }
  // بالمفاتيح الطرفية منخلي السرعة صفر (بداية ونهاية ناعمة)
  m[0] = 0; m[n - 1] = 0;
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let k = 0;
    while (xs[k + 1] < x) k++;
    const h = xs[k + 1] - xs[k], u = (x - xs[k]) / h;
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
    return h00 * ys[k] + h10 * h * m[k] + h01 * ys[k + 1] + h11 * h * m[k + 1];
  };
};

/**
 * كاميرا من مفاتيح: الموقع = الهدف + اتجاه × بُعد (البعد log) — حركة ناعمة
 * حتى لو البعد تغيّر كتير (من ملم لسنتيمترات).
 */
export const camPath = (keys: CamKey[]) => {
  const ts = keys.map((k) => k.t);
  const qx = monotone(ts, keys.map((k) => k.q[0])), qy = monotone(ts, keys.map((k) => k.q[1])), qz = monotone(ts, keys.map((k) => k.q[2]));
  const dv = keys.map((k) => [k.p[0] - k.q[0], k.p[1] - k.q[1], k.p[2] - k.q[2]]);
  const len = dv.map((d) => Math.hypot(d[0], d[1], d[2]));
  const ld = monotone(ts, len.map((l) => Math.log(l)));
  const dx = monotone(ts, dv.map((d, i) => d[0] / len[i])), dy = monotone(ts, dv.map((d, i) => d[1] / len[i])), dz = monotone(ts, dv.map((d, i) => d[2] / len[i]));
  const fov = monotone(ts, keys.map((k) => k.fov ?? 32));
  const roll = monotone(ts, keys.map((k) => k.roll ?? 0));
  return (t: number): Cam => {
    const x = dx(t), y = dy(t), z = dz(t), n = Math.hypot(x, y, z) || 1, L = Math.exp(ld(t));
    const tx = qx(t), ty = qy(t), tz = qz(t);
    return {x: tx + (x / n) * L, y: ty + (y / n) * L, z: tz + (z / n) * L, tx, ty, tz, fov: fov(t), roll: roll(t)};
  };
};

/** تنفّس خفيف للكاميرا (ما في لقطة ثابتة) */
export const breathe = (c: Cam, t: number, a = 0.012): Cam => {
  const d = Math.hypot(c.x - c.tx, c.y - c.ty, c.z - c.tz);
  return {...c, x: c.x + Math.sin(t * 0.7) * d * a, y: c.y + Math.sin(t * 0.53 + 1) * d * a * 0.7};
};
