/**
 * Close on him as he shoots up, calm on his face / past him, out through his window, where the hill burns, and down to the street: they run
 * towards it, the mother's face large / a little on to the old man who has time, calm
 */
import { tour } from '../volcano/rig.mjs';

export const KEYS = tour(
  [
    { eye: [0.05, 3.98, 4.86], look: [-0.22, 3.89, 3.9], fov: 68, drift: 0.4, creep: [0, 0.03, -0.12, 0, 0.02, 0] },
    { at: 0.86, in: 1.12, eye: [0.66, 1.34, -2.6], look: [-0.36, 1.42, -6.6], fov: 66, over: 1.05, drift: 1, creep: [0.02, 0, -0.1, 0, 0, 0] },
    { at: 2.42, in: 0.72, eye: [-0.02, 1.38, -1.55], look: [-1.05, 1.56, -3.95], fov: 62, drift: 1, creep: [0.05, 0, -0.16, 0, 0, 0] },
  ],
  4.1,
);
export const KICKS = [];
export const FEEL = { tension: 1, hand: 0 };
