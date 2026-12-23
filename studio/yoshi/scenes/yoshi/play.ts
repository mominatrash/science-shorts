/** Small helpers every take of the story uses. The times are those of the voice. */
import type { Face, Held, Pose } from '../../people/draw';
import { sin, V3 } from '../../people/moves';
import type { Actor } from './things';

export type Now = { pose: Pose; face: Face; held: Held[]; lift: number; over?: string; at?: V3; flip?: boolean; [k: string]: any };
/** somewhere no camera looks */
export const AWAY: V3 = [0, -30, 40];
export const beats = (t: number, F: Face, list: [number, Partial<Face>][]) => {
  for (const [a, f] of list) if (t >= a) Object.assign(F, f);
};
export const blink = (t: number, at: number[]) => at.some((a) => t >= a && t < a + 0.09);
export const start = (a: Actor): Now => ({
  pose: JSON.parse(JSON.stringify(a.pose)),
  face: { ...a.face },
  held: [...(a.held ?? [])],
  over: a.over,
  flip: !!a.flip,
  lift: 0,
  at: a.p,
});
export const head = (P: Pose) => (P.head = { dx: 0, dy: 0, tilt: 0, ...P.head }) as { dx: number; dy: number; tilt: number };
/** nobody is ever quite still */
export const sway = (P: Pose, t: number, hz: number, q: number, ph: number) => {
  P.lean += q * sin(t, hz, ph);
  const h = head(P);
  h.tilt += 1.3 * q * sin(t, hz, ph + 0.12);
  h.dy += 0.25 * q * sin(t, hz * 2, ph);
};
