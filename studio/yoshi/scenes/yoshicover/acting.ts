/** The cover: everybody stands as in the first scene at 1.5 s, at night, a fire burning just outside the picture */
import { act as scene } from '../yoshi1/acting';
import type { Now } from '../yoshi/play';

export const FPS = 30,
  LEN = 0.1;
export const act = (i: number, _s: number): Now => scene(i, 1.5);
export const glows = (_s: number) => [
  [0.95, 0.95, 26.95, 4.6, 2.35, 0.72],
  [-1.3, 1.5, 22.6, 3.2, 1.6, 0.5],
];
