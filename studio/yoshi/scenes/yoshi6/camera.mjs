/** One take in the snow: down to the fire and round it to his face; he hears them; away before him; the leap; his face in the snow. */
const T0 = 45.0;
export const KEYS = [
  [45.0, [2.6, 1.5, -0.9], [0.2, 0.25, -6.0], 50, -2.5], // a fire in the wide white night
  [45.75, [2.05, 0.62, -2.1], [0.2, 0.2, -5.7], 47, -1.0], // down to it
  [46.45, [1.05, 0.3, -2.85], [0.05, 0.24, -5.8], 45, 0.5], // past the flames; behind him something moves
  [47.0, [0.12, 0.28, -3.1], [-0.14, 0.28, -5.9], 42, 1.5], // his face: what was that?
  [47.38, [-0.2, 0.22, -2.35], [-0.2, 0.34, -5.8], 50, 0.0],
  [47.8, [-0.75, 0.06, -0.75], [-0.55, 0.4, -4.6], 55, -2.5], // away before him, low
  [48.2, [-1.45, -0.04, 0.1], [-1.05, 0.42, -3.4], 56, -4.0], // they are upon him
  [48.55, [-2.0, -0.1, 0.0], [-1.7, 0.2, -2.95], 54, -1.0], // the crash
  [49.1, [-2.35, -0.12, -0.55], [-2.02, 0.14, -2.95], 50, 1.0],
  [50.15, [-2.4, -0.1, -0.95], [-2.12, 0.14, -2.95], 46, 2.5], // his face in the snow
].map(([t, ...k]) => [t - T0, ...k]);
export const KICKS = [48.5 - T0];
