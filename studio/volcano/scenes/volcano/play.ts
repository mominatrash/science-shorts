/** What the takes with the lava share: where the camera is, blocks that roll down, lamps of the glow, parked boats. */
import { flight } from '../../film/camera.mjs';
import type { V3 } from '../../people/moves';
import { ROLLS, inside, top } from './flows.js';
import { BOATS } from './places.js';

export type Cam = { eye: V3; look: V3; fov: number };
/** the camera at any second, between the frames too */
export const path = (KEYS: any, LEN: number, o: any, FPS = 30) => {
  const P = flight(KEYS, LEN + 0.1, FPS, o) as Cam[];
  return (t: number): Cam => {
    const f = Math.max(0, Math.min(P.length - 1.001, t * FPS)),
      i = Math.floor(f),
      m = (a: any, b: any) => a.map((x: number, k: number) => x + (b[k] - x) * (f - i));
    return { eye: m(P[i].eye, P[i + 1].eye), look: m(P[i].look, P[i + 1].look), fov: P[i].fov + (P[i + 1].fov - P[i].fov) * (f - i) };
  };
};
/** a block that comes down: from second `t`, for `d` seconds, along z = `z`, from x to x */
export type Roll = { t: number; d: number; from: number; to: number; z: number; drift?: number };
const cl = (x: number) => Math.min(1, Math.max(0, x));
/** push: how far the whole flow has moved to -x by now */
export const rolls = (name: string, list: Roll[], t: number, push = 0) =>
  Object.fromEntries(
    ROLLS.map((r, i) => {
      const o = list[i];
      if (!o || t < o.t) return ['roll' + i, [0, -20, 0, 0, 0, 0]];
      const u = cl((t - o.t) / o.d),
        k = u < 0.75 ? 1.12 * u * u * (1.4 - 0.25 * u) : 1 - (1 - 1.12 * 0.5625 * 1.2125) * ((1 - u) / 0.25) ** 1.6, // it gathers speed, then runs out
        x = o.from + (o.to - o.from) * k,
        z = o.z + (o.drift ?? 0) * k,
        h = (X: number) => Math.max(inside(name, X + push, z) > 0.2 ? top(name, X + push, z) + 0.25 : -9, 0.02),
        // the way down is a stair of blocks: it hops from one to the next
        ground = (h(x) + h(x + 0.5) + h(x - 0.5)) / 3,
        hop = 0.42 * r * Math.abs(Math.sin(u * 13 + i)) * (1 - u) + 0.0,
        a = (o.to - o.from) * k * (0.9 / r);
      return ['roll' + i, [x, ground + r * 0.62 + hop, z, 0.5 * i + 0.35 * a, i, -a]];
    }),
  );
/** boats in their berths, rocking; `gone`: those that are at sea */
export const berths = (t: number, gone: string[] = []) => {
  const s = (hz: number, ph: number, k: number) => k * (Math.sin((t * hz + ph) * 6.283) - Math.sin(ph * 6.283));
  return Object.fromEntries(
    BOATS.flatMap(({ ride, at }: any, n: number) => [
      [ride, gone.includes(ride) ? [0, -40, -300, 0, 0, 0] : [at[0], at[1] + s(0.4, n * 0.31, 0.03), at[2], s(0.4, 0.2 + n * 0.3, 0.01), at[4], s(0.36, 0.1 + n * 0.27, 0.014)]],
      ['wake_' + ride, [0, -9, 0, 0, 0, 0]],
    ]),
  );
};
/** the glow of the front on whatever stands before it: a few red lamps along it; k: how strong now */
export const ember = (t: number, at: [number, number, number, number][]) => at.map(([x, y, z, k], i) => {
  const f = k * (1 + 0.1 * Math.sin(t * 7.1 + i * 2) + 0.06 * Math.sin(t * 13.7 + i));
  return [x, y, z, 9.5 * f, 2.3 * f, 0.36 * f];
});
/** where a point of somebody's card stands in the room (cards look at the eye); ahead: metres before the card */
export const hand = (at: V3, eye: V3, x: number, y: number, k: number, ahead = 0): V3 => {
  const [dx, dz] = [eye[0] - at[0], eye[2] - at[2]],
    l = Math.hypot(dx, dz) || 1;
  return [at[0] + (dz / l) * x * k + (dx / l) * ahead, at[1] + y * k, at[2] - (dx / l) * x * k + (dz / l) * ahead];
};
