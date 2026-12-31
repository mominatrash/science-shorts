/**
 * Calm on his face while the idea comes / round him to the wall he is up against, calm for the throw / in on the proud man / past him to
 * the men with the hoses / close, where the water has become a trickle / up along a house of six floors, and the lava stands above it
 */
import { round, tour } from '../volcano/rig.mjs';

const HIM = [61.9, 1.9];
export const KEYS = tour(
  [
    { ...round(HIM, 87.6, 2.75, 1.32, 0.04, 1.3), fov: 52, drift: 1, creep: [0.02, 0, -0.16, 0, 0, 0] },
    { at: 0.72, in: 1.0, about: HIM, ...round(HIM, 140.6, 3.5, 0.98, 0.37, 0.98), fov: 54, drift: -1, creep: [0.05, 0, -0.17, 0, 0, 0] },
    { at: 2.94, in: 0.7, about: HIM, ...round(HIM, 133.6, 3.05, 0.92, 0.33, 1.12), fov: 54, drift: -1, creep: [0.08, 0, -0.1, 0, 0, 0] },
    { at: 3.74, in: 0.95, eye: [60.05, 1.25, 8.35], look: [64.6, 2.15, 5.3], fov: 63, drift: -1, creep: [0.34, 0, -0.26, 0.1, 0, 0] },
    { at: 5.12, in: 0.62, eye: [61.75, 1.1, 7.55], look: [63.1, 1.18, 5.55], fov: 58, drift: -0.6, creep: [0.1, 0, -0.16, 0, -0.03, 0] },
    { at: 6.5, in: 1.55, eye: [61.75, 18.3, -7.2], look: [65.9, 18.98, -9.12], fov: 61, drift: 0.6, creep: [0.24, 0.03, -0.05, 0, 0.04, 0] },
  ],
  9.2,
);
export const KICKS = [];
export const FEEL = { tension: 1, hand: 0, crane: true };
