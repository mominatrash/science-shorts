/** The sirens have woken them: they come running down the street past the camera, the fire behind the houses. */
import { along, sin, stride, V3, Way } from '../../people/moves';
import { blink, Now, start, sway } from '../../people/play';
import { flight } from '../../film/camera.mjs';
import { firelight } from '../volcano/eruption';
import { CAST } from './actors';
import { FEEL, KEYS } from './camera.mjs';

export const FPS = 30,
  LEN = 2.2;
const BURNS = 2.6; // so long the hill has been burning when the take begins
const PATH = flight(KEYS as any, LEN, FPS, FEEL),
  eyeAt = (t: number) => {
    const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
      i = Math.floor(f);
    return PATH[i].eye.map((x: number, k: number) => x + (PATH[i + 1].eye[k] - x) * (f - i)) as V3;
  };
export const glows = (t: number) => firelight(t + BURNS, true);

const ground = (x: number) => (Math.abs(x) > 2.45 ? 0.1 : -0.045 * (x / 2.4) ** 2);
/** [seconds, x, y, z]: they are running before the take begins and after it ends */
const WAYS: (Way | null)[] = [
  [[-1, -1.25, 0, -11.0], [3, -0.3, 0, 0.9]],
  [[-1, -0.95, 0, -12.2], [3, 0.72, 0, -0.5]],
  [[-1, -2.0, 0, -13.4], [3, -1.3, 0, -2.5]],
  null,
  [[-1, 1.0, 0, -9.9], [3, 1.9, 0, -3.9]],
];

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    k = 0.5 * (a.s ?? 1),
    P = n.pose,
    w = WAYS[i];
  if (i >= 5) return { ...n, s: t + BURNS, t: t + BURNS };
  if (w) {
    const s = along(w, t);
    n.at = [s.at[0], ground(s.at[0]), s.at[2]];
    stride(P, { ...s, way: s.way + 0.62 * i }, k, { gait: 'run', eye: eyeAt(t) }); // nobody runs in step with the other
  }
  if (i === 0) Object.assign(F, { eyes: 'open', mouth: 'O', look: [0.5, -0.2], browUp: 1.6 });
  if (i === 1) Object.assign(F, { eyes: 'ring', mouth: 'o', look: [0.4, 0.2], browUp: 1.8 });
  if (i === 2) Object.assign(F, { eyes: 'open', mouth: 'teeth', look: [0.4, 0], browUp: 1.4 });
  if (i === 3) {
    // he waves them past
    const v = sin(t, 1.7);
    P.handR = [-0.86 + 0.16 * v, 2.1 + 0.2 * v];
    P.elbowR = [-0.42, -0.36 + 0.08 * v, 1];
    P.handL = [0.5, 1.2];
    Object.assign(F, { eyes: 'open', mouth: 'O', look: [0.3, 0.1], browUp: 0.9 });
    sway(P, t, 1.1, 0.03, 0.1);
  }
  if (i === 4) Object.assign(F, { eyes: 'lid', mouth: 'line', look: [0.4, 0.1], browUp: 0.7 });
  if (blink(t, [0.5 + i * 0.27])) F.blink = true;
  return n;
}
