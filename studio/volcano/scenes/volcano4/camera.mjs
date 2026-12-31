/**
 * Close on Nils who saves his catch, the front behind him / up: the lava creeps towards the harbour / down to those who live from it,
 * a cod as long as the boy / round them, and behind them stands what comes / nearer, nobody laughs any more
 */
import { round, tour } from '../volcano/rig.mjs';

const THEM = [44.85, 10.95];
export const KEYS = tour(
  [
    { eye: [60.75, 0.85, 4.7], look: [64.6, 1.75, 0.6], fov: 60, drift: 1, creep: [0.42, 0.02, -0.3, 0.1, 0, 0] },
    { at: 1.42, in: 1.1, eye: [40, 34, 58], look: [59, 0, 1], fov: 62, lean: 2, drift: 1, creep: [1.2, -0.5, -1.6, 1.0, 0, 0] },
    { at: 2.72, in: 1.05, about: THEM, ...round(THEM, 84, 4.25, 1.12, -0.12, 1.5), fov: 58, drift: -1, creep: [-0.12, 0, -0.16, 0, 0, 0] },
    { at: 4.02, in: 0.95, about: THEM, ...round(THEM, 153, 4.2, 1.2, 0.14, 1.75), fov: 60, drift: -1, creep: [0.2, 0, -0.1, 0, 0, 0] },
    { at: 5.25, in: 0.6, about: THEM, ...round(THEM, 157, 3.75, 1.38, 0.03, 1.62), fov: 58, drift: -1, creep: [0.14, 0, -0.07, 0, 0, 0] },
  ],
  6.3,
);
export const KICKS = [0.98];
export const FEEL = { tension: 1, hand: 0, crane: true };
