/**
 * Beside the skipper on his way home, fifteen days fly off his calendar, behind him the front / up: a hundred metres are left / down to its
 * edge, the calmest look of the film: the glow goes out of it / over the edge: behind it the lava stands / down to those who can stay
 */
import { round, tour } from '../volcano/rig.mjs';

const THEM = [45.2, 10.95];
export const KEYS = tour(
  [
    { eye: [81.85, 1.32, 59.42], look: [83.4, 0.58, 57.14], fov: 56, creep: [-2.4, 0, 0, -2.4, 0, 0.1] },
    { at: 1.36, in: 1.25, eye: [74.4, 21, 85], look: [77.6, 0.4, 34], fov: 62, over: 2, lean: 2, creep: [0.2, -0.5, -1.5, 0, 0, 0] },
    { at: 3.98, in: 0.9, eye: [74.5, 4.2, 53], look: [90.2, 4.3, 33.6], fov: 58, creep: [0.4, 0, -0.45, 0, 0, 0] },
    { at: 6.2, in: 0.95, eye: [70, 24.5, 63], look: [97, 5.2, 30], fov: 62, creep: [0.5, -0.2, -0.6, 0, 0, 0] },
    { at: 7.42, in: 1.05, eye: round(THEM, 151, 3.7, 1.25, 0, 1.7).eye, look: round(THEM, 151, 3.7, 1.25, 0, 1.7).look, fov: 60, over: 4, creep: [0.26, 0, -0.16, 0, 0, 0] },
  ],
  9.2,
);
export const KICKS = [];
export const FEEL = { tension: 1, hand: 0, crane: true };
