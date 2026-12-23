import type { Face, Held, Pose } from '../../people/draw';
import { CAST } from './actors';
export const FPS = 30,
  LEN = 8.4;
export type Now = { pose: Pose; face: Face; held: Held[]; lift: number; over?: string };
export function act(i: number, t: number): Now {
  const a = CAST[i];
  return { pose: a.pose, face: a.face, held: a.held ?? [], lift: 0, over: a.over };
}
