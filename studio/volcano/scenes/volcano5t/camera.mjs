/**
 * One shot: calm on his face while the idea comes / one swing round him while he is introduced, and what he is up against stands behind
 * him / calm for the throw / in on the proud man, calm again.
 * Said in his own terms: [second, degrees round him, metres from him, height, look aside, look height, lens, roll]
 */
const HIM = [61.9, 1.9],
  FRONT = 127.6; // degrees 0 is here: half right before the wall
const key = ([t, turn, far, high, aside, up, fov, roll]) => {
  const a = ((FRONT + turn) * Math.PI) / 180,
    [x, z] = [Math.cos(a), Math.sin(a)]; // from him to the camera; to the right in the picture is [z, -x]
  return [t, [HIM[0] + x * far, high, HIM[1] + z * far], [HIM[0] + z * aside, up, HIM[1] - x * aside], fov, roll];
};
/** from a to b: softly off, fastest a little before the middle, long to settle */
const swing = (u) => ((v) => v * v * v * (v * (v * 6 - 15) + 10))(Math.min(1, Math.max(0, u)) ** 0.86);
const REST = [-40, 2.75, 1.32, 0.04, 1.3, 52, 0],
  THROW = [13, 3.55, 0.98, 0.5, 0.98, 54, 0],
  PROUD = [6, 3.2, 0.92, 0.33, 1.12, 54, 0];
const between = (t) => {
  const q = swing((t - 0.72) / 1.0),
    p = swing((t - 2.98) / 0.85);
  return REST.map((r, i) => {
    const a = r + (THROW[i] - r) * q;
    return a + (PROUD[i] - a) * p;
  });
};
export const KEYS = Array.from({ length: 43 }, (_, i) => {
  const t = i / 10,
    k = between(t);
  k[0] += 1.6 * Math.min(t, 0.75) - 1.5 * Math.max(0, Math.min(t, 3) - 1.7); // it never stands quite still
  k[1] -= 0.16 * Math.min(t, 0.75) + 0.12 * Math.max(0, Math.min(t, 3) - 1.7) + 0.1 * Math.max(0, t - 3.8);
  return key([t, ...k]);
});
export const KICKS = [];
export const FEEL = { tension: 1, hand: 0, crane: true };
