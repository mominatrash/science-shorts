/**
 * Down out of the sky to two friends; a jerk, and into their faces; down to the ground, where the crack comes straight at us
 * between their feet; back and long with the lens, so that the fire swells behind them; and round to their side as they run:
 * the legs go where the body goes, so a run is seen from three quarters.
 */
import { vertigo } from '../../film/camera.mjs';

const X = -1.25, // the crack beside them
  LOW = [1.12, [X + 0.1, 6.35, -54.05], [X, 6.95, -56.5], 88, -3];
export const KEYS = [
  [0.0, [X + 0.7, 7.5, -52.2], [X, 6.9, -56.8], 84, 5],
  [0.36, [X + 0.1, 6.85, -54.0], [X, 6.95, -56.5], 78, -2],
  [0.5, [X - 0.28, 7.28, -55.2], [X - 0.46, 7.3, -56.5], 60, 5],
  [0.66, [X - 0.28, 7.26, -55.24], [X - 0.45, 7.28, -56.5], 57, 3],
  [0.86, [X, 5.95, -53.9], [X, 6.75, -56.5], 90, -4],
  LOW,
  vertigo(LOW, 1.55, 48, 1),
  [1.98, [X + 1.75, 6.05, -52.6], [X + 0.12, 6.75, -55.5], 82, 4],
  [2.3, [X + 1.95, 5.75, -51.4], [X + 0.05, 6.55, -54.4], 80, 2],
];
export const KICKS = [0.37, 1.2];
export const FEEL = { tension: 0.62, human: 1, hold: [[1.12, 1.55]], tread: [[1.75, 2.4, 0.1, 0.283, 0.035]] };
