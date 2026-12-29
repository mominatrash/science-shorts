/** Small helpers an acting.ts needs all the time. Times are seconds. */
import type { Face, Held, Pose } from './draw';
import { blend, sin, V3 } from './moves';
import type { Actor } from './effects';
import { FLOP } from './head';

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
/** a beat of acting: [second, what changes in the pose, how many seconds it takes (0.13 = four frames)] */
export type Beat = [number, Partial<Pose>, number?];
/**
 * Acting from pose to pose: he goes into each pose quickly and holds it until the next. The body leads, the arms follow a
 * frame later, the head and the cap after them: that is what keeps a figure from moving like a machine.
 */
export const acts = (P: Pose, t: number, list: Beat[]): Pose => {
  const at = (q: number) => {
    let p = P;
    for (const [a, to, d = 0.13] of list) {
      if (q <= a) break;
      const u = Math.min(1, (q - a) / d),
        k = u * u * (3 - 2 * u),
        [x, y] = [p.hat ?? {}, to.hat ?? p.hat ?? {}],
        go = (m = 0, n = 0) => m + (n - m) * k;
      p = {
        ...blend(p, { ...p, ...to }, k),
        hat: { up: go(x.up, y.up), tilt: go(x.tilt, y.tilt), gone: y.gone, flop: x.flop || y.flop ? [go((x.flop ?? FLOP)[0], (y.flop ?? FLOP)[0]), go((x.flop ?? FLOP)[1], (y.flop ?? FLOP)[1])] : undefined },
      };
    }
    return p;
  };
  const arms = at(t - 0.034),
    top = at(t - 0.05);
  return { ...at(t), handR: arms.handR, handL: arms.handL, elbowR: arms.elbowR, elbowL: arms.elbowL, head: top.head, hat: at(t - 0.09).hat };
};
/** fear, cold, strain: he keeps his pose and trembles in it */
export const shiver = (P: Pose, t: number, q = 0.014, ph = 0) => {
  P.lean += q * sin(t, 11, ph);
  head(P).dx += q * 0.8 * sin(t, 13, ph);
};
/**
 * Where a point of the world lies on somebody's card as the camera sees it, in his own units: his hand there really holds what is
 * there, also when the thing is nearer to the camera than he is. Two who go hand in hand get one point between them and each his own
 * hand on it. k: his scale (0.5 * s).
 */
export const reach = (at: V3, eye: V3, q: V3, k = 0.5): [number, number] => {
  const [dx, dz] = [eye[0] - at[0], eye[2] - at[2]],
    l = Math.hypot(dx, dz) || 1,
    n = [dx / l, dz / l],
    deep = (eye[0] - q[0]) * n[0] + (eye[2] - q[2]) * n[1],
    u = deep > 0.05 ? l / deep : 1, // from the eye through the point on to the card
    p = [0, 1, 2].map((i) => eye[i] + (q[i] - eye[i]) * u);
  return [((p[0] - at[0]) * n[1] - (p[2] - at[2]) * n[0]) / k, (p[1] - at[1]) / k];
};
/**
 * Who looks a certain way in the room while the camera comes from the side. His card still turns to the camera, so the head
 * stays a full round (a card seen from the side is a sheet of paper); what tells the side are his features, hair and clothes,
 * which slide round. way: the direction he looks in, [x, z]; eye: the camera; at: where he is.
 */
export const faces = (P: Pose, way: [number, number], eye: V3, at: V3) => {
  const [x, z] = [eye[0] - at[0], eye[2] - at[2]],
    l = Math.hypot(x, z) || 1;
  P.yaw = Math.max(-0.9, Math.min(0.9, (way[0] * z - way[1] * x) / l + (P.yaw ?? 0)));
};
