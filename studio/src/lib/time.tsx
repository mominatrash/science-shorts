import React, {createContext, useContext} from 'react';
import {useCurrentFrame} from 'remotion';
import {FPS} from './anim';
import warp from '../captions/warp.json';

/**
 * المشاهد متزبطة على "زمن مرجعي" (التسجيل الأول للحلقة).
 * لما يتغيّر التسجيل، warp.json بيربط كل كلمة بوقتها الجديد،
 * فمنحوّل الزمن الحقيقي لزمن مرجعي وكل الحركات بتمشي مع الصوت الجديد لحالها.
 */
const PAIRS = (warp as unknown as {pairs: [number, number][]}).pairs; // [new, ref]
export const END_NEW = (warp as {endNew: number}).endNew;

const interp = (x: number, xs: number[], ys: number[]) => {
  if (x <= xs[0]) return ys[0] + (x - xs[0]);
  const n = xs.length - 1;
  if (x >= xs[n]) return ys[n] + (x - xs[n]);
  let lo = 0, hi = n;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (xs[m] <= x) lo = m; else hi = m;
  }
  const k = (x - xs[lo]) / (xs[hi] - xs[lo]);
  return ys[lo] + k * (ys[hi] - ys[lo]);
};
const NEW = PAIRS.map((p) => p[0]), REF = PAIRS.map((p) => p[1]);
export const toRef = (tNew: number) => interp(tNew, NEW, REF);
export const toNew = (tRef: number) => interp(tRef, REF, NEW);

/** بداية المشهد بالزمن الحقيقي (من التركيب الكامل) */
export const SceneStart = createContext<number | null>(null);
export const WithStart: React.FC<{start: number; children: React.ReactNode}> = ({start, children}) => (
  <SceneStart.Provider value={start}>{children}</SceneStart.Provider>
);

/** الزمن المرجعي للفريم الحالي. T0 = بداية المشهد بالزمن المرجعي */
export const useRefTime = (T0: number) => {
  const frame = useCurrentFrame();
  const start = useContext(SceneStart);
  return toRef((start ?? toNew(T0)) + frame / FPS);
};

/** زمن مباشر بالثواني (للحلقات اللي ما إلها خريطة زمن). T0 = بداية المشهد */
export const useEpTime = (T0: number) => {
  const frame = useCurrentFrame();
  const start = useContext(SceneStart);
  return (start ?? T0) + frame / FPS;
};
