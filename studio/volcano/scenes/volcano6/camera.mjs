/**
 * Close on the skipper beside his cannon when the pump comes on / along the water, over the edge, to the bulldozer on the lava, close to the
 * man in it, calm while the ground gives way / past its blade to the two at the pipe, calm: it breaks, a new piece goes in
 */
import { tour } from '../volcano/rig.mjs';

export const KEYS = tour(
  [
    { eye: [69.0, 3.05, 17.45], look: [70.75, 3.55, 20.36], fov: 60, drift: -0.7, creep: [0.1, 0.02, 0.12, 0.05, 0.05, 0] },
    { at: 1.42, in: 1.15, eye: [84.75, 10.75, -4.1], look: [84.3, 10.2, -0.5], fov: 58, over: 4.2, lean: 2, creep: [1.22, 0, 0.12, 1.22, 0, 0] },
    { at: 4.28, in: 0.95, eye: [93.1, 9.62, -1.8], look: [93.1, 9.92, 2.3], fov: 60, drift: 1, creep: [0, -0.02, 0.17, 0, 0, 0] },
  ],
  7.7,
);
export const KICKS = [0.86, 6.06];
export const FEEL = { tension: 1, hand: 0, crane: true };
