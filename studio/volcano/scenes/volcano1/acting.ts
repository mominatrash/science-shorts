/** 0.0 two o'clock at night, he snores / 0.9 his face, the bubble grows / 1.6 the sleeping town in the window, and out over the roofs */
import { mix, ramp, sin } from '../../people/moves';
import { head, Now, start } from '../../people/play';
import { CAST } from './actors';

export const FPS = 30,
  LEN = 2.95;
const LONG = 1.5; // one breath
/** 0 empty, 1 full: in quickly with a snore, a short halt, out slowly through the lips */
export const lungs = (t: number) => {
  const q = (((t + 0.62) / LONG) % 1 + 1) % 1;
  return ramp(q, 0.0, 0.36) * (1 - ramp(q, 0.46, 0.97));
};

export function act(i: number, t: number): Now {
  const n = start(CAST[i]),
    P = n.pose,
    air = lungs(t),
    late = lungs(t - 0.07);
  n.front = [0, 1];
  if (i === 1) return { ...n, at: [-0.2, 3.72 + 0.03 * late, 3.95], big: 0.1 + 0.9 * (1 - air) ** 1.4, zzz: t + 3, faint: ramp(t, 1.4, 1.6) };
  if (i > 1) return { ...n, front: undefined, zzz: t + 3 + i * 0.7 }; // the whole island sleeps
  P.lean = 0.02 + 0.05 * air;
  P.hip = [0, 1.28 + 0.1 * air];
  const h = head(P);
  h.tilt = 0.3 - 0.2 * late + (air > 0.1 && air < 0.95 && lungs(t + 0.02) > air ? 0.012 * sin(t, 17) : 0); // the snore rattles him
  h.dy = 0.05 * late;
  P.hat = { flop: [mix(0.3, 0.12, late), mix(-0.6, -0.74, late)] };
  Object.assign(n.face, air > 0.12 && lungs(t + 0.02) > air ? { mouth: 'O', browUp: 1.2 } : { mouth: 'o', browUp: 0.4 });
  return n;
}
