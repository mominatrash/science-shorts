/** 0.0 he warms his hands / 1.0 steps in the snow, he looks up / 2.0 the other one is there / 2.6 both warm themselves */
import type { Face } from '../../people/draw';
import { flight } from '../../film/camera.mjs';
import { along, mix2, ramp, seated, sin, stride, there, V3, Way } from '../../people/moves';
import { beats, blink, head, Now, start, sway } from '../../people/play';
import { CAST } from './actors';
import { KEYS } from './camera.mjs';

export const FPS = 30,
  LEN = 4;
const PATH = flight(KEYS, LEN, FPS),
  eyeAt = (t: number) => PATH[Math.min(PATH.length - 1, Math.round(t * FPS))].eye as V3;
/** the light of the flames, second by second: [x, y, z, red, green, blue]; two places, so that shadows are soft and never still */
export const glows = (t: number) => {
  const f = 1 + 0.12 * sin(t, 5.3) + 0.08 * sin(t, 8.7),
    e = 0.05 * sin(t, 3.1);
  return [
    [0.5 + e, 0.39, 0.1, 1.1 * f, 0.5 * f, 0.13 * f],
    [0.48 - e, 0.74 + 0.08 * sin(t, 2.3), 0, 0.75 * f, 0.33 * f, 0.08 * f],
  ];
};
/** out of the wood to the fire; his feet stand where they stand, because the steps come from the way he makes */
const COMES: Way = [[-0.6, 2.35, 0, -4.2], [1.95, 1.35, 0, -0.95], [9, 1.35, 0, -0.95]];

export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F: Face = n.face,
    k = 0.5 * (a.s ?? 1);
  let P = n.pose;
  if (i === 2) return { ...n, t };
  if (i === 0) {
    n.front = [0.1, 1]; // he sits along the log, whatever the camera does
    P = n.pose = seated({ ...P, hip: [0, 0.6] }, 0.6);
    const rub = 0.05 * sin(t, 2.6) * (1 - ramp(t, 0.9, 1.1)),
      out = ramp(t, 2.5, 2.8);
    P.handR = mix2([0.36, 1.12 + rub], [0.72, 1.24], out);
    P.handL = mix2([0.62, 1.14 - rub], [0.98, 1.3], out);
    P.lean = 0.1;
    head(P).tilt += 0.08 * there(t, 1.0, 1.2, 2.3, 2.6);
    sway(P, t, 0.7, 0.014, 0.1);
    beats(t, F, [
      [0, { eyes: 'lid', mouth: 'smirk', look: [0.8, 0.7] }],
      [1.0, { eyes: 'side', mouth: 'o', look: [1, 0], browUp: 1.6 }],
      [2.1, { eyes: 'open', mouth: 'smile', look: [0.8, -0.2], browUp: 1.2 }],
      [2.8, { eyes: 'happy', mouth: 'smile', browUp: 1.2 }],
    ]);
    if (blink(t, [0.6, 2.0])) F.blink = true;
    return n;
  }
  const w = along(COMES, t);
  n.at = w.at;
  stride(P, w, k, { eye: eyeAt(t) });
  const warm = ramp(t, 2.3, 2.7);
  P.handR = mix2(P.handR, [-0.94, 1.36 + 0.03 * sin(t, 2)], warm); // one hand to the fire, the other on his hip
  P.handL = mix2(P.handL, [0.4, 1.24], warm);
  P.lean -= 0.1 * warm;
  sway(P, t, 0.8, 0.014, 0.4);
  beats(t, F, [
    [0, { eyes: 'open', mouth: 'line', look: [-0.6, 0.3] }],
    [2.0, { mouth: 'smile', look: [-0.9, 0.3], browUp: 1.3 }],
    [2.75, { eyes: 'happy', mouth: 'grin', browUp: 1.3 }],
  ]);
  if (blink(t, [1.3])) F.blink = true;
  return n;
}
