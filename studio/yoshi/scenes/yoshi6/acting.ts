/** 44.15 he lives outside for a while / 45.2 a twig snaps / 45.5 he runs / 46.1 the leap / 46.4 they have caught him; then all the time the picture needs, the voice ends at 47.2 */
import type { Face, Pose } from '../../people/draw';
import { along, mix, mix2, ramp, seated, sin, snap, stride, there, V3, Way } from '../../people/moves';
import { flight } from '../../film/camera.mjs';
import { Now, beats, blink, head, start, sway } from '../yoshi/play';
import { CAST } from './actors';
import { KEYS } from './camera.mjs';

export const FPS = 30,
  T0 = 44.15,
  LEN = 4.9;
const PATH = flight(KEYS, LEN, FPS),
  eyeAt = (t: number) => PATH[Math.min(PATH.length - 1, Math.max(0, Math.round((t - T0) * FPS)))].eye as V3;
const G = -0.44, // the snow
  HOME: V3 = [-0.12, G, -5.88], // on his log
  DOWN: V3 = [-1.2, G, -3.0], // where they bring him down
  TOWARDS: [number, number] = [-0.25, 1], // those who lie in a heap lie side by side, one behind the other
  SNAP = 45.2, // a twig
  RUN = 45.5,
  LEAP = 46.1,
  HIT = 46.4; // the chief is on his back
/** falling: 0 -> 1 from a on, as gravity has it, over the height h (metres) */
const fall = (t: number, a: number, h: number) => Math.min(1, Math.max(0, (4.905 * (t - a) ** 2 * (t > a ? 1 : 0)) / h));
/** the camp fire */
export const glows = (s: number) => {
  const t = s + T0,
    f = 1 + 0.12 * sin(t, 5.3) + 0.08 * sin(t, 8.7);
  // two places in the flames, so that the shadows are soft and never still
  const e = 0.05 * sin(t, 3.1);
  return [
    [0.62 + e, -0.05, -4.9, 1.1 * f, 0.5 * f, 0.13 * f],
    [0.6 - e, 0.3 + 0.08 * sin(t, 2.3), -5.0, 0.75 * f, 0.33 * f, 0.08 * f],
  ];
};
const CHIEFS: Way = [[43.85, -1.72, G, -8.35], [44.64, -1.66, G, -7.95], [44.81, -1.66, G, -7.95], [45.22, -1.5, G, -7.55], [45.4, -1.5, G, -7.55], [LEAP, -1.32, G, -4.75], [60, -1.32, G, -4.75]],
  // round the other side of the fire
  THINS: Way = [[43.85, 2.34, G, -7.95], [44.7, 2.5, G, -7.3], [44.86, 2.5, G, -7.3], [45.22, 2.6, G, -6.6], [45.4, 2.6, G, -6.6], [45.98, 1.65, G, -4.3], [46.59, 0.3, G, -2.98], [60, 0.3, G, -2.98]],
  CAREFULS: Way = [[43.85, 0.74, G, -9.2], [44.75, 0.72, G, -8.6], [44.92, 0.72, G, -8.6], [45.22, 0.7, G, -8.1], [45.61, 0.7, G, -8.1], [46.01, 0.72, G, -7.0], [60, 0.72, G, -7.0]];

export function act(i: number, s: number): Now {
  const t = s + T0,
    a = CAST[i],
    n = start(a),
    F: Face = n.face,
    k = 0.5 * (a.s ?? 1);
  let P: Pose = n.pose;
  if (i === 1) return { ...n, t };
  if (i === 5) return { ...n, s: t - (HIT + 0.12), dir: -1, reach: 1, front: TOWARDS };
  if (i === 2) {
    // the chief: on tiptoe out of the dark, stops, a finger to his lips, a run, and a flying leap; he lands on Yoshi's back
    const w = along(CHIEFS, t),
      q = Math.min(1, Math.max(0, (t - LEAP) / (HIT - LEAP))), // in the air
      lie = ramp(t, LEAP, LEAP + 0.24),
      slid = 1 - Math.exp(-5 * Math.max(0, t - HIT)),
      sneak = t < 45.42;
    if (t < LEAP) {
      n.at = w.at;
      stride(P, w, k, { gait: sneak ? 'sneak' : 'run', arms: sneak ? 0 : 1, eye: eyeAt(t) });
      if (sneak) {
        const hush = there(t, 44.64, 44.72, 44.83, 44.92);
        P.handR = mix2([-0.3, 1.8 + 0.04 * sin(t, 1.4)], [-0.02, 2.36], hush);
        P.handL = [0.5, 1.72 - 0.04 * sin(t, 1.4)];
        P.lean += 0.08;
      }
    } else {
      n.front = TOWARDS;
      const top = 0.88; // he comes to lie on Yoshi
      n.at = [mix(-1.32, DOWN[0] + 0.12, q) - 0.42 * slid, G + 0.5 * 9.81 * (HIT - LEAP) ** 2 * q * (1 - q), mix(-4.75, DOWN[2] - 0.14, q)];
      P.hip = [0.62 * lie, mix(1.28, 0.4 + top, lie)];
      P.lean = mix(0.3, -1.42, lie) + 0.06 * Math.exp(-5 * Math.max(0, t - HIT)) * sin(t, 6);
      P.handR = mix2([-0.6, 2.2], [-1.0, 0.62], lie);
      P.handL = mix2([0.5, 2.3], [-0.35, 0.55], lie);
      P.bendR = P.bendL = 0.6;
      const kick = 0.13 * Math.exp(-1.6 * Math.max(0, t - HIT)) * sin(t, 3.2);
      P.footR = mix2([-0.3, 0.3], [2.0, 0.95 + kick], lie);
      P.footL = mix2([0.4, 0.4], [1.95, 1.3 - kick], lie);
      P.kneeR = P.kneeL = 0.3;
      P.turnR = P.turnL = 0.4;
      head(P).tilt = 1.02 * lie + 0.05 * ramp(t, 47, 47.28) * sin(t, 4) * (1 - 0.6 * ramp(t, 47.64, 48.55));
      head(P).dy = 0.08 * lie;
      const ha = ramp(t, 46.75, 46.95) * Math.abs(sin(t, 2.6)); // he shakes with laughter
      P.hip = [P.hip[0], P.hip[1] + 0.035 * ha];
      head(P).dy += 0.07 * ha;
    }
    sway(P, t, 0.9, 0.01, 0.2);
    beats(t, F, [
      [44, { eyes: 'open', mouth: 'line', look: [0.6, 0.4], brow: -0.8, browUp: 0.4 }],
      [44.67, { eyes: 'side', mouth: 'o', look: [1, 0], browUp: 1 }],
      [44.92, { eyes: 'open', mouth: 'smirk', look: [0.6, 0.4], browUp: 0.4 }],
      [45.46, { eyes: 'open', mouth: 'O', brow: -1, browUp: 0.4, look: [0.3, 0.3] }],
      [HIT, { eyes: 'squeeze', mouth: 'teeth', browUp: 0.4 }],
      [46.74, { eyes: 'happy', mouth: 'laugh', brow: 0, browUp: 1.4 }],
    ]);
    return n;
  }
  if (i === 3 || i === 4) {
    // the other two: one comes round the fire and holds his legs, one stays behind the log, field glasses still before his eyes
    const w = along(i === 3 ? THINS : CAREFULS, t),
      down = i === 3 ? ramp(t, 46.43, 46.69) : 0,
      sneak = t < 45.42;
    n.at = w.at;
    n.flip = i === 3;
    stride(P, w, k, { gait: sneak ? 'sneak' : 'run', arms: sneak ? 0 : 1, flip: n.flip, eye: eyeAt(t) });
    if (sneak) {
      P.handR = [-0.42, 1.78 + 0.04 * sin(t, 1.3, i * 0.3)];
      P.handL = [0.36, 1.82 - 0.04 * sin(t, 1.3, i * 0.3)];
    }
    P.lean += 0.45 * down;
    P.hip = [P.hip[0] - 0.1 * down, P.hip[1] - 0.62 * down];
    P.footR = mix2(P.footR, [-0.62, 0], down);
    P.footL = mix2(P.footL, [0.3, 0], down);
    P.handR = mix2(P.handR, [0.62, 0.62], down);
    P.handL = mix2(P.handL, [0.95, 0.5], down);
    if (i === 4) {
      P.handL = [0.5, 1.95 + 0.03 * sin(t, 2)];
      if (!sneak) P.handR = [-0.5, 1.4];
    }
    sway(P, t, 1.1, 0.012, i * 0.3);
    beats(t, F, [
      [44, { eyes: 'open', mouth: 'line', browUp: 1, look: [0.8, 0.3] }],
      [44.72, { eyes: 'side', mouth: 'line', look: [i === 3 ? 1 : -1, 0], browUp: 1.4 }],
      [44.92, { eyes: 'open', mouth: 'line', look: [0.8, 0.3], browUp: 1 }],
      [45.5, { eyes: 'ring', mouth: 'O', browUp: 1.8, look: [0.8, 0.3] }],
      [46.79, { eyes: 'happy', mouth: 'smile', browUp: 1.4 }],
    ]);
    return n;
  }
  // he warms his hands, pleased with the world; a twig snaps; he is up and away, straight at us; too late
  if (t < RUN) {
    n.at = HOME;
    n.front = [0.1, 1]; // he sits along the log
    n.flip = false;
    P = n.pose = seated({ ...P, hip: [0, 0.6] }, 0.6, 0.08, t < 45.13 ? 0.05 * sin(t, 0.8) : 0);
    const cold = t < SNAP ? 1 : 0,
      rub = 0.05 * sin(t, 2.6) * there(t, 44.15, 44.26, 44.75, 44.86) * cold,
      out = there(t, 44.78, 44.92, 45.13, SNAP), // both palms towards the flames
      up = snap(t, SNAP, 0.16);
    P.handR = mix2(mix2([0.36, 1.12 + rub], [0.72, 1.24], out), [-0.3, 1.5], up);
    P.handL = mix2(mix2([0.62, 1.14 - rub], [0.98, 1.3], out), [0.36, 1.5], up);
    P.lean = 0.1 + 0.06 * out - 0.14 * up;
    head(P).dy = 0.06 * up;
    head(P).tilt += 0.07 * there(t, 44.37, 44.48, 44.81, 44.92) - 0.05 * up;
    sway(P, t, 0.7, 0.014, 0.1);
    beats(t, F, [
      [44, { eyes: 'happy', mouth: 'smile', browUp: 1.2 }],
      [44.81, { eyes: 'lid', mouth: 'smirk', browUp: 0.8, look: [0.8, 0.7] }],
      [SNAP, { eyes: 'ring', mouth: 'line', browUp: 2, look: [-1, 0] }],
      [45.34, { look: [1, 0], mouth: 'o' }],
      [45.45, { look: [0, 0], mouth: 'O' }],
    ]);
    if (blink(t, [44.78])) F.blink = true;
    return n;
  }
  const w = along([[RUN, HOME[0], G, HOME[2] + 0.06], [RUN + 0.25, HOME[0] - 0.16, G, HOME[2] + 0.6], [HIT, DOWN[0], G, DOWN[2]], [60, DOWN[0], G, DOWN[2]]], t),
    slid = 1 - Math.exp(-5 * Math.max(0, t - HIT)),
    f = fall(t, HIT - 0.08, 0.42),
    off = ramp(t, RUN, RUN + 0.14);
  n.flip = false;
  n.at = [w.at[0] - 0.42 * slid, G + 0.012 * f, w.at[2]];
  n.front = t > HIT - 0.08 ? TOWARDS : undefined;
  P.hip = [0, mix(0.95, 1.26, off)];
  stride(P, w, k, { gait: 'run', arms: 0, eye: eyeAt(t) });
  const wave = 0.16 * sin(t, 3.4); // his arms in the air
  P.handR = mix2(P.handR, [-0.66, 2.45 + wave], off);
  P.handL = mix2(P.handL, [0.66, 2.45 - wave], off);
  P.lean = P.lean * (1 - f) - 1.5 * f;
  P.hip = [mix(P.hip[0], 0.3, f), mix(P.hip[1], 0.43, f)];
  P.handR = mix2(P.handR, [-1.32, 0.06], f);
  P.handL = mix2(P.handL, [-1.0, 0.06 + 0.1 * Math.abs(sin(t, 2)) * there(t, 47, 47.05, 47.73, 47.82)], f); // he pats the snow: enough
  P.footR = mix2(P.footR, [1.7, 0.1], f);
  P.footL = mix2(P.footL, [1.76, 0.2 + 0.14 * Math.max(0, sin(t, 3)) * Math.exp(-1.5 * Math.max(0, t - HIT))], f);
  if (f > 0) P.kneeR = P.kneeL = 0.3;
  head(P).tilt = mix(head(P).tilt, 1.06, f);
  head(P).dy = mix(head(P).dy, 0.12, f);
  beats(t, F, [
    [45.26, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }],
    [45.83, { look: [-0.9, 0] }],
    [46, { look: [0, 0], mouth: 'teeth' }],
    [HIT - 0.04, { eyes: 'squeeze', mouth: 'wobble', browUp: 1 }],
    [46.84, { eyes: 'lid', mouth: 'line', browUp: 0.3, look: [0, 0] }],
    [47.73, { eyes: 'side', mouth: 'smirk', browUp: 1.2, look: [1, 0] }],
  ]);
  if (blink(t, [47.64])) F.blink = true;
  return n;
}
