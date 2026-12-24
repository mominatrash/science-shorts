/** One take in the snow: down to the fire and round it to his face; he hears them; away before him; the leap; his face in the snow. */
const T0 = 44.15;
export const KEYS = [
  [44.15, [1.55, 1.35, -0.8], [0.2, 0.25, -6.0], 50, -2.5], // a fire in the wide white night
  [44.56, [1.3, 0.62, -1.9], [0.2, 0.2, -5.7], 47, -1.0], // down to it
  [44.94, [0.8, 0.32, -2.75], [0.05, 0.24, -5.8], 45, 0.5], // past the flames; behind him something moves
  [45.26, [0.12, 0.28, -3.1], [-0.14, 0.28, -5.9], 42, 1.5], // his face: what was that?
  [45.56, [-0.2, 0.22, -2.35], [-0.2, 0.34, -5.8], 50, 0.0],
  [45.87, [-0.75, 0.06, -0.75], [-0.55, 0.4, -4.6], 55, -2.5], // away before him, low
  [46.18, [-1.45, -0.04, 0.1], [-1.05, 0.42, -3.4], 56, -4.0], // they are upon him
  [46.53, [-2.0, -0.1, 0.0], [-1.7, 0.2, -2.95], 54, -1.0], // the crash
  [47.1, [-2.35, -0.12, -0.55], [-1.93, 0.16, -2.95], 50, 1.0],
  [49, [-2.4, -0.1, -0.95], [-1.93, 0.17, -2.95], 46, 2.5], // his face in the snow
].map(([t, ...k]) => [t - T0, ...k]);
export const KICKS = [46.48 - T0];
