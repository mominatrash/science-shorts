/**
 * A take as a list of looks. The camera rushes to a look softly, settles, and creeps on there while somebody acts: the rhythm
 * measured in references/frame_study.md. In camera.mjs, in place of a hand-made list of keys:
 *     import { round, tour } from '../../film/tour.mjs';
 *     export const KEYS = tour([
 *       { ...round([2, 1], 88, 2.8, 1.3, 0.1, 1.3), fov: 54, drift: 1 },
 *       { at: 1.6, in: 1.0, about: [2, 1], ...round([2, 1], 150, 3.4, 1.1, -0.3, 1.2), fov: 56, drift: -1 },
 *     ], LEN);
 *     export const FEEL = { tension: 1, hand: 0, crane: true };
 * at: the second it sets off; in: how long it takes (0.8-1.2; 1.5-2 for a flight); eye, look, fov, roll: as in every camera.mjs
 * drift: it goes on by itself, sideways round what it looks at: 1 to the right, -1 to the left, at a pace one sees and does not notice (every
 *     second 7 % of the distance, close up as from the air); 0.5 calmer, for an explanation; without it the camera stands, and that shows
 * creep: metres a second by which eye and look go on besides, [x, y, z, x, y, z]: in, out, up, or along with somebody who walks
 * about: [x, z]: it goes round this place instead of straight there; turn: +1 or -1 the way round, if not the shorter one
 * over: metres it climbs on the way and comes down again; lean: degrees it leans into the curve
 */

/** 0..1: up in the first 45 %, a longer way to settle */
export const swing = (u) => ((v) => v * v * v * (v * (v * 6 - 15) + 10))(Math.min(1, Math.max(0, u)) ** 0.86);
/**
 * where it stands when it looks at somebody at [X, Z]: `deg` round him (0: from +x, 90: from +z), `far` metres away, `high` above the
 * ground; `aside` > 0: he stands so many metres left of the middle; `up`: the height it looks at
 */
export const round = ([X, Z], deg, far, high, aside, up) => {
  const a = (deg * Math.PI) / 180,
    [x, z] = [Math.cos(a), Math.sin(a)];
  return { eye: [X + x * far, high, Z + z * far], look: [X + z * aside, up, Z - x * aside] };
};
const mix = (a, b, k) => a + (b - a) * k;
export function tour(list, seconds, step = 0.1) {
  const own = (s, t) => {
    const [dx, dz] = [s.look[0] - s.eye[0], s.look[2] - s.eye[2]],
      side = (0.07 * (s.drift ?? 0) * Math.hypot(dx, s.look[1] - s.eye[1], dz)) / Math.max(1e-6, Math.hypot(dx, dz)),
      c = (s.creep ?? [0, 0, 0, 0, 0, 0]).map((q, i) => q + (i === 0 ? -dz * side : i === 2 ? dx * side : 0)),
      on = t - (s.at ?? 0) - 0.7 * (s.in ?? 0); // so that it stands where the list says when it arrives
    return { eye: s.eye.map((x, i) => x + c[i] * on), look: s.look.map((x, i) => x + c[i + 3] * on), fov: s.fov + (s.zoom ?? 0) * on, roll: s.roll ?? 0 };
  };
  const at = (t) =>
    list.slice(1).reduce((A, s) => {
      const q = swing((t - s.at) / s.in);
      if (!q) return A;
      const B = own(s, t),
        eye = A.eye.map((x, i) => mix(x, B.eye[i], q));
      if (s.about) {
        const p = (o) => [Math.atan2(o.eye[2] - s.about[1], o.eye[0] - s.about[0]), Math.hypot(o.eye[0] - s.about[0], o.eye[2] - s.about[1])],
          [a, b] = [p(A), p(B)];
        let d = b[0] - a[0];
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        if (s.turn && Math.sign(d) !== s.turn) d += 2 * Math.PI * s.turn;
        const [w, r] = [a[0] + d * q, mix(a[1], b[1], q)];
        eye[0] = s.about[0] + Math.cos(w) * r;
        eye[2] = s.about[1] + Math.sin(w) * r;
      }
      eye[1] += (s.over ?? 0) * Math.sin(Math.PI * q);
      return { eye, look: A.look.map((x, i) => mix(x, B.look[i], q)), fov: mix(A.fov, B.fov, q), roll: mix(A.roll, B.roll, q) + (s.lean ?? 0) * Math.sin(Math.PI * q) };
    }, own(list[0], t));
  return Array.from({ length: Math.ceil(seconds / step) + 2 }, (_, i) => {
    const t = +(i * step).toFixed(3),
      k = at(t);
    return [t, k.eye, k.look, k.fov, k.roll];
  });
}
