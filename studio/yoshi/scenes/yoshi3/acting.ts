/** 28.2 he let it drip on the iron, day by day / 30.4 very salty / 31.7 iron rusts where water and air meet / 34 salt makes it much faster / 36.2 he sees it, pleased / 39 drop by drop / 40.1 brittle / 41.1 it gives way in his hand */
import type { Face, Pose } from '../../people/draw';
import { mix2, onfloor, ramp, sin, snap, there } from '../../people/moves';
import { Now, beats, blink, head, start, sway } from '../yoshi/play';
import { bowl, irons } from '../yoshi/things';
import { CAST } from './actors';

export const FPS = 30,
  T0 = 28.2,
  LEN = 13.55;
const DRIPS = [28.5, 28.92, 29.36, 29.78, 30.12, 39.12, 39.5, 39.88];

export function act(i: number, s: number): Now {
  const t = s + T0,
    n = start(CAST[i]),
    F: Face = n.face;
  if (i === 1) return { ...n, times: DRIPS, t, from: 1.06, to: 0.57, r: 0.026 };
  if (i === 2) return { ...n, t, amount: there(t, 33.1, 33.5, 34.1, 34.6) };
  if (i === 3) return { ...n, s: t - 41.06, from: 0.42 };

  // Yoshi sits on the floor, knees drawn up, one foot in the iron
  const P: Pose = (n.pose = onfloor(n.pose, 1, 1));
  const pour = there(t, 28.0, 28.1, 30.2, 30.45) + there(t, 38.75, 38.98, 40.0, 40.2),
    taste = there(t, 30.42, 30.66, 30.95, 31.12),
    peer = there(t, 36.05, 36.35, 36.85, 37.1),
    down = there(t, 40.2, 40.5, 40.52, 40.72),
    grab = ramp(t, 40.6, 40.85) * (1 - ramp(t, 41.06, 41.1)),
    pull = there(t, 40.84, 41.0, 41.05, 41.07),
    free = snap(t, 41.08, 0.36),
    // the iron gives way: he tips over backwards and swings up again
    back = there(t, 41.06, 41.2, 41.26, 41.6),
    rust = 0.75 * ramp(t, 34.6, 36.0) + 0.25 * ramp(t, 38.8, 40.2);
  sway(P, t, 0.45, 0.012, 0.1);
  // the bowl in both hands, in his lap; over the iron; at his mouth; on the floor
  let r: [number, number] = [-1.22, 0.62 + 0.015 * sin(t, 0.5)],
    l: [number, number] = [-0.72, 0.62 + 0.015 * sin(t, 0.5)];
  r = mix2(r, [-1.02, 0.78], pour);
  l = mix2(l, [-0.52, 0.8], pour);
  r = mix2(r, [-1.24, 1.12], taste);
  l = mix2(l, [-0.74, 1.12], taste);
  r = mix2(r, [-1.62, 0.2], down);
  l = mix2(l, [-1.16, 0.22], down);
  // both hands at the ring, the chain of his irons through it
  const jerk = 0.03 * sin(t, 12) * grab;
  r = mix2(r, [-0.52, 0.42 + jerk], grab);
  l = mix2(l, [-0.2, 0.42 - jerk], grab);
  r = mix2(r, [-1.55, 1.75], free);
  l = mix2(l, [-0.42, 1.85], free);
  P.handR = r;
  P.handL = l;
  if (t > 41.2) [P.bendR, P.bendL] = [-1, 1];
  P.lean += 0.1 * pour + 0.16 * peer + 0.3 * grab - 0.22 * pull - 0.18 * back - 0.05 * taste;
  P.hip = [P.hip[0], P.hip[1] + 0.75 * Math.abs(P.lean)]; // who leans rolls on his round bottom, he does not sink into the floor
  const h = head(P);
  h.tilt += 0.04 * pour - 0.08 * taste + 0.08 * there(t, 31.12, 31.2, 31.5, 31.65) * sin(t, 6) + 0.1 * peer;
  const broken = t >= 41.06,
    lip = (t < 38 ? 0.37 : 0.46) * pour;
  n.held = [
    ...irons(P, rust, broken, false),
    ...(t < 40.52 ? [{ side: 'R' as const, ang: 0, front: true, draw: (c: any) => (c.save(), c.translate(0.25, -0.04), bowl(0.56 - 0.1 * ramp(t, 30.5, 30.95), t, lip, taste)(c), c.restore()) }] : []),
  ];
  if (taste > 0.4 || pour > 0.5) n.over = 'LR';
  beats(t, F, [
    [28, { eyes: 'side', look: [-1, 0], mouth: 'line', browUp: 1.4 }],
    [28.9, { eyes: 'lid', look: [0.8, 0.8], mouth: 'smirk', browUp: 0.8 }],
    [29.7, { eyes: 'side', look: [-1, 0], mouth: 'smirk', browUp: 1.5 }],
    [30.1, { eyes: 'lid', look: [0.4, 0.8], mouth: 'line', browUp: 1 }],
    [30.66, { eyes: 'happy', look: [0, 0], mouth: 'o', browUp: 1 }],
    [31.12, { eyes: 'squeeze', look: [0, 0], mouth: 'wobble', browUp: 1.8 }],
    [31.6, { eyes: 'lid', look: [0.6, 0.8], mouth: 'smirk', browUp: 0.6 }],
    [36.05, { eyes: 'ring', look: [0.7, 0.8], mouth: 'o', browUp: 1.8 }],
    [36.9, { eyes: 'side', look: [-1, 0], mouth: 'line', browUp: 1.4 }],
    [37.5, { eyes: 'happy', look: [0, 0], mouth: 'smile', browUp: 1.8 }],
    [38.3, { eyes: 'lid', look: [0.6, 0.9], mouth: 'smirk', browUp: 0.8 }],
    [40.6, { eyes: 'open', look: [0.6, 0.9], mouth: 'line', browUp: 0.2 }],
    [40.84, { eyes: 'squeeze', look: [0, 0], mouth: 'teeth', browUp: -0.4, sweat: 0.4 }],
    [41.06, { eyes: 'ring', mouth: 'O', browUp: 2, sweat: 0 }],
    [41.36, { eyes: 'happy', mouth: 'laugh', browUp: 2 }],
  ]);
  if (blink(t, [28.7, 29.55, 32.2, 39.6])) F.blink = true;
  return n;
}
