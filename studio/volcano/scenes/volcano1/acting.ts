/** 0.0 two o'clock at night / 1.3 he sleeps under the window / 2.3 the quiet street and the hill behind it */
import { sin } from '../../people/moves';
import { head, Now, start } from '../../people/play';
import { CAST } from './actors';

export const FPS = 30,
  LEN = 2.9;

export function act(i: number, t: number): Now {
  const n = start(CAST[i]),
    P = n.pose,
    breath = sin(t, 0.3);
  n.front = [0, 1];
  P.handR = [-0.16, 0.86]; // arms close to him, under the quilt
  P.handL = [0.16, 0.86];
  head(P).tilt = 0.3 + 0.016 * breath;
  head(P).dy = 0.018 * breath;
  Object.assign(n.face, { eyes: 'happy', mouth: 'o', browUp: 0.5 });
  return n;
}
