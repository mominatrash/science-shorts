/**
 * Close on the sleeper and his clock, calm / past him out through his window: the whole town asleep / down the street to two friends, close,
 * calm / the ground jerks: back and up from them, and behind them the hill opens
 */
import { tour } from '../volcano/rig.mjs';

export const KEYS = tour(
  [
    { eye: [0.86, 3.72, 4.96], look: [0.1, 3.72, 4.02], fov: 66, roll: -4, drift: -0.4, creep: [-0.13, 0.03, -0.07, -0.05, 0, 0] },
    { at: 0.92, in: 0.85, eye: [0.04, 4.72, 1.6], look: [0.03, 3.6, -5], fov: 72, drift: 1, creep: [0.04, -0.12, -0.5, 0, 0, 0] },
    { at: 2.02, in: 0.98, eye: [0.22, 1.38, -7.12], look: [0.02, 1.32, -10.4], fov: 58, over: 0.5, drift: -1, creep: [-0.05, 0.02, -0.12, 0, 0, 0] },
    { at: 3.62, in: 0.72, eye: [0.08, 1.3, -6.75], look: [0.02, 2.2, -10.6], fov: 73, drift: -1, creep: [0, 0.03, 0.14, 0, 0.04, 0] },
  ],
  5.3,
);
export const KICKS = [3.36];
export const FEEL = { tension: 1, hand: 0 };
