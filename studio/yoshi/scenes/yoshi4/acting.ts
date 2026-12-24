/** 41.55 he puts his shoulders out, one after the other: the picture is a little ahead of the voice */
import type { Face, Pose } from '../../people/draw';
import { hop, mix2, sin, snap, there } from '../../people/moves';
import { Now, beats, blink, head, start, sway } from '../yoshi/play';
import { CAST } from './actors';

export const FPS = 30,
  T0 = 41.55,
  LEN = 0.95;
/** the stove in the hall still burns low */
export const glows = (s: number) => {
  const f = 1 + 0.1 * sin(s, 4.1) + 0.07 * sin(s, 7.3);
  return [[1.45, 0.5, 21.2, 0.7 * f, 0.3 * f, 0.075 * f]];
};
export function act(i: number, s: number): Now {
  const t = s + T0,
    a = CAST[i],
    n = start(a),
    F: Face = n.face;
  const P: Pose = n.pose;
  // in the cell: one shoulder out, then the other; then the arms hang like ropes
  n.at = a.p;
  n.flip = true;
  const l = snap(t, 41.8, 0.26),
    r = snap(t, 42.04, 0.26),
    wind = there(t, 41.5, 41.62, 41.74, 41.8) + there(t, 41.88, 41.96, 41.99, 42.04);
  P.handL = mix2([0.36, 1.9], [0.3, 1.02 + 0.05 * sin(t, 5)], l);
  P.handR = mix2([-0.36, 1.9], [-0.3, 1.0 + 0.05 * sin(t, 5, 0.4)], r);
  P.lean = 0.16 * wind - 0.1 * l + 0.1 * r;
  P.hip = [0, 1.28 - 0.08 * wind];
  n.lift = 0.14 * hop(t, 41.8, 0.2) + 0.14 * hop(t, 42.04, 0.2);
  head(P).tilt = -0.14 * wind + 0.12 * l * (1 - r);
  sway(P, t, 0.6, 0.012, 0);
  beats(t, F, [
    [41, { eyes: 'squeeze', mouth: 'teeth', browUp: 0 }],
    [41.8, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }],
    [41.92, { eyes: 'squeeze', mouth: 'teeth', browUp: 0 }],
    [42.04, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }],
    [42.17, { eyes: 'lid', mouth: 'smirk', browUp: 1, look: [0.8, 0.4] }],
  ]);
  return n;
}
