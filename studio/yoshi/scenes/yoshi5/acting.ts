/** 49.9 and he entered his fourth prison: the chief shoots the bolt, dusts off his hands; behind the bars a face looks for the way out */
import type { Face, Pose } from '../../people/draw';
import { mix, mix2, ramp, sin, snap, there } from '../../people/moves';
import { Now, beats, blink, head, start, sway } from '../yoshi/play';
import { CAST } from './actors';

export const FPS = 30,
  T0 = 49.9,
  LEN = 2.2;

export function act(i: number, s: number): Now {
  const t = s + T0,
    n = start(CAST[i]),
    F: Face = n.face,
    P: Pose = n.pose;
  const h = head(P);
  if (i === 0) {
    const up = ramp(t, 50.02, 50.26);
    n.at = [2.62, 0.22 - 0.5 * (1 - up), 24.0]; // on tiptoe behind the door
    h.tilt = -0.05 + 0.1 * ramp(t, 50.5, 50.7);
    sway(P, t, 0.6, 0.01, 0);
    beats(t, F, [
      [49.9, { eyes: 'side', look: [-1, 0], mouth: 'line', browUp: 1 }],
      [50.36, { eyes: 'side', look: [1, 0.2], mouth: 'smirk', browUp: 1.2 }],
      [50.64, { eyes: 'lid', look: [0, 0], mouth: 'smirk', browUp: 0.6 }],
    ]);
    if (t > 50.8) F.browUp = 0.6 + 1.3 * Math.abs(sin(t - 50.8, 2.6));
    if (blink(t, [50.56])) F.blink = true;
    return n;
  }
  // the bolt goes home, then both palms are dusted off
  const shoot = snap(t, 49.92, 0.16),
    dust = ramp(t, 50.24, 50.4),
    rub = 0.12 * sin(t, 3.4) * dust;
  P.handL = mix2([0.62 + 0.24 * shoot, 1.86], [0.1, 1.72 + rub], dust);
  P.handR = mix2([-0.4, 1.4], [-0.02, 1.72 - rub], dust);
  P.lean = mix(0.12, -0.02, dust);
  h.tilt += 0.06 * there(t, 50.3, 50.5, 51.3, 51.5);
  sway(P, t, 0.7, 0.012, 0.2);
  beats(t, F, [
    [49.9, { eyes: 'open', look: [0.9, 0], mouth: 'line', brow: -0.8, browUp: 0.4 }],
    [50.3, { eyes: 'happy', mouth: 'smirk', brow: 0, browUp: 1 }],
  ]);
  return n;
}
