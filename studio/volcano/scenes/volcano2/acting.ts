/** 0.0 the hill lies still / 0.62 it splits, the crack runs towards us / 1.3 fire stands up along it */
import { flight } from '../../film/camera.mjs';
import { Now, start } from '../../people/play';
import type { V3 } from '../../people/moves';
import { firelight, SPLITS } from '../volcano/eruption';
import { CAST } from './actors';
import { FEEL, KEYS } from './camera.mjs';

export const FPS = 30,
  LEN = 2.3,
  OPENS = 0.5;
const PATH = flight(KEYS as any, LEN, FPS, FEEL),
  eyeAt = (t: number) => {
    const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
      i = Math.floor(f);
    return PATH[i].eye.map((x: number, k: number) => x + (PATH[i + 1].eye[k] - x) * (f - i)) as V3;
  };
export const glows = (t: number) => firelight(t - OPENS, false, 0.4);

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a);
  if (i < 3) return { ...n, s: t - OPENS, t };
  const eye = eyeAt(t); // the card of the crack stands between the hill and the camera
  return { ...n, at: [a.p[0], a.p[1], Math.min(-46, eye[2] - 4.9)], s: t - OPENS, front: [0, 1], eye, unit: 0.5 * a.s!, lines: SPLITS };
}
