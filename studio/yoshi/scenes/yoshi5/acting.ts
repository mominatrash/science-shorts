/** 46 and he entered his fourth prison: the chief shoots the bolt, dusts off his hands; behind the bars a face looks for the way out */
import type { Face, Pose } from '../../people/draw';
import { mix, mix2, ramp, sin, snap, there } from '../../people/moves';
import { Now, beats, blink, head, start, sway } from '../yoshi/play';
import { CAST } from './actors';

export const FPS = 30,
  T0 = 46.0,
  LEN = 1.4;

export function act(i: number, s: number): Now {
  const t = s + T0,
    n = start(CAST[i]),
    F: Face = n.face,
    P: Pose = n.pose;
  const h = head(P);
  if (i === 0) {
    const up = ramp(t, 46.12, 46.36);
    n.at = [2.62, 0.22 - 0.5 * (1 - up), 24.0]; // on tiptoe behind the door
    h.tilt = -0.05 + 0.1 * ramp(t, 46.6, 46.8);
    sway(P, t, 0.6, 0.01, 0);
    beats(t, F, [
      [46, { eyes: 'side', look: [-1, 0], mouth: 'line', browUp: 1 }],
      [46.46, { eyes: 'side', look: [1, 0.2], mouth: 'smirk', browUp: 1.2 }],
      [46.74, { eyes: 'lid', look: [0, 0], mouth: 'smirk', browUp: 0.6 }],
    ]);
    if (t > 46.9) F.browUp = 0.6 + 1.3 * Math.abs(sin(t - 46.9, 2.6));
    if (blink(t, [46.66])) F.blink = true;
    return n;
  }
  // the bolt goes home, then both palms are dusted off
  const shoot = snap(t, 46.02, 0.16),
    dust = ramp(t, 46.34, 46.5),
    rub = 0.12 * sin(t, 3.4) * dust;
  P.handL = mix2([0.62 + 0.24 * shoot, 1.86], [0.1, 1.72 + rub], dust);
  P.handR = mix2([-0.4, 1.4], [-0.02, 1.72 - rub], dust);
  P.lean = mix(0.12, -0.02, dust);
  h.tilt += 0.06 * there(t, 46.4, 46.6, 47.4, 47.6);
  sway(P, t, 0.7, 0.012, 0.2);
  beats(t, F, [
    [46, { eyes: 'open', look: [0.9, 0], mouth: 'line', brow: -0.8, browUp: 0.4 }],
    [46.4, { eyes: 'happy', mouth: 'smirk', brow: 0, browUp: 1 }],
  ]);
  return n;
}
