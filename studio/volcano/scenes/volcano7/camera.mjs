/**
 * The idea: almost still before him and one glowing block, as long as he explains it / back with him to two blocks side by side, one is
 * sprayed, one is not, and still again
 */
import { tour } from '../volcano/rig.mjs';

export const KEYS = tour(
  [
    { eye: [66.75, 1.22, 2.8], look: [69.88, 1.12, 0.72], fov: 58, drift: 0.5, creep: [0.1, 0, -0.068, 0, 0, 0] },
    { at: 2.52, in: 1.0, eye: [64.55, 1.42, 5.65], look: [68.6, 1.14, 1.05], fov: 64, drift: 1, creep: [0.12, 0, -0.13, 0, 0, 0] },
  ],
  5.4,
);
export const KICKS = [];
export const FEEL = { tension: 1, hand: 0, crane: true };
