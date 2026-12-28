/**
 * One slow pull back in a straight line: from the dial to the whole room, until the sleeper, the clock and, in the window, the
 * town with its hill are in one picture. The distance grows by the same share every second: so the picture opens at an even pace.
 */
const [NEAR, FAR, LEN] = [0.44, 2.6, 2.9];
export const KEYS = Array.from({ length: 9 }, (_, i) => {
  const s = i / 8,
    far = NEAR * (FAR / NEAR) ** (s * (1.16 - 0.16 * s)),
    u = (far - NEAR) / (FAR - NEAR),
    side = u ** 0.72, // towards the bed a little earlier than back, so that he is seen in time
    mix = (a, b) => [a[0] + (b[0] - a[0]) * side, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  return [s * LEN, mix([0.79, 3.63, 4.28], [0.17, 4.24, 6.42]), mix([0.763, 3.595, 3.84], [0.11, 4.0, 3.3]), 44 + 12 * s, -5 + 5 * s];
});
export const KICKS = [];
export const FEEL = { tension: 1, hand: 0.4 };
