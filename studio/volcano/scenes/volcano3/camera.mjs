/**
 * Beside them on the pier while they jump, calm / up at once: the whole island, the fire across it, and the fleet that runs out to sea,
 * calm / down to the one man who is still there
 */
import { tour } from '../volcano/rig.mjs';

export const KEYS = tour(
  [
    { eye: [-2.62, 1.14, 24.35], look: [-0.75, 1.42, 19.3], fov: 62, drift: 1, creep: [0.02, 0.02, 0.14, 0.1, 0, 0.1] },
    { at: 2.5, in: 1.12, eye: [8, 58, 92], look: [0.5, 2, -34], fov: 66, roll: 0, lean: 2, drift: -1, creep: [-0.6, -0.8, -2.6, 0, 0, 0] },
    { at: 3.92, in: 0.98, eye: [-2.95, 1.42, 23.72], look: [-2.45, 1.56, 21.6], fov: 56, drift: -1, creep: [0.02, 0, -0.14, 0, 0, 0] },
  ],
  6.1,
);
export const KICKS = [];
export const FEEL = { tension: 1, hand: 0, crane: true };
