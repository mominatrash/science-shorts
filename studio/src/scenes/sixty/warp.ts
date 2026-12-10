import warp from '../../captions/ep27_warp.json';

/**
 * المشاهد متزبطة على توقيت التسجيل الأول (زمن مرجعي). مقطع "ليش اسمها دقيقة" انسجّل من جديد،
 * فمنحوّل الزمن الحقيقي للزمن المرجعي بنقاط ربط (كلمة بكلمة) وكل شي بيمشي مع الصوت الجديد.
 */
const PAIRS = (warp as {pairs: number[][]}).pairs; // [new, ref]
const NEW = PAIRS.map((p) => p[0]), REF = PAIRS.map((p) => p[1]);
const interp = (x: number, xs: number[], ys: number[]) => {
  if (x <= xs[0]) return ys[0] + (x - xs[0]);
  const n = xs.length - 1;
  if (x >= xs[n]) return ys[n] + (x - xs[n]);
  let i = 0;
  while (i < n - 1 && xs[i + 1] <= x) i++;
  return ys[i] + ((x - xs[i]) / (xs[i + 1] - xs[i])) * (ys[i + 1] - ys[i]);
};
export const toRef27 = (tNew: number) => interp(tNew, NEW, REF);
export const toNew27 = (tRef: number) => interp(tRef, REF, NEW);
