/** 41.8 they say he put his shoulders out / 43.3 to get through the slot / 44.5 he lived outside for a while / 45.14 he hears them and runs / 45.54 until they caught him */
import type { Face, Pose } from '../../people/draw';
import { along, hop, mix, mix2, ramp, seated, sin, snap, stride, there, V3 } from '../../people/moves';
import { AWAY, Now, beats, blink, head, start, sway } from '../yoshi/play';
import { CAST } from './actors';

export const FPS = 30,
  T0 = 41.8,
  LEN = 4.2;
const G = -0.44, // the snow
  HOME: V3 = [-0.12, G, -5.88], // on his log
  DOWN: V3 = [-1.0, G, -4.28], // where they bring him down
  TOWARDS: [number, number] = [-0.25, 1]; // the three who lie in a heap lie side by side, one behind the other
/** falling: 0 -> 1 from a on, as gravity has it, over the height h (metres) */
const fall = (t: number, a: number, h: number) => Math.min(1, Math.max(0, (4.905 * (t - a) ** 2 * (t > a ? 1 : 0)) / h));
/** the camp fire, and the lantern of those who come */
export const glows = (s: number) => {
  const t = s + T0,
    f = 1 + 0.12 * sin(t, 5.3) + 0.08 * sin(t, 8.7);
  return [[0.62, 0.0, -4.95, 1.15 * f, 0.52 * f, 0.15 * f], [2.9, 1.4, 24, 0.1, 0.16, 0.26]];
};

export function act(i: number, s: number): Now {
  const t = s + T0,
    a = CAST[i],
    n = start(a),
    F: Face = n.face,
    k = 0.5 * (a.s ?? 1);
  let P: Pose = n.pose;
  if (i === 1) return { ...n, t };
  if (i === 5) return { ...n, s: t - 45.7, dir: -1, reach: 1, front: TOWARDS };
  if (i === 2) {
    // the chief: on tiptoe out of the dark, a run, and a flying leap; he lands on Yoshi's back
    const w = along([[44.4, -1.2, G, -8.9], [45.09, -1.25, G, -7.5], [45.34, -1.05, G, -6.7], [60, -1.05, G, -6.7]], t),
      q = Math.min(1, Math.max(0, (t - 45.3) / 0.3)), // in the air
      lie = ramp(t, 45.3, 45.52),
      slid = 1 - Math.exp(-7 * Math.max(0, t - 45.6));
    stride(P, w, k, { arms: t < 45.04 ? 0.2 : 1.2, step: t < 45.04 ? 0.34 : 0.55, high: 0.32 });
    if (t < 45.3) {
      n.at = w.at;
      P.lean += 0.1 + 0.2 * ramp(t, 45.04, 45.24);
      if (t < 45.04) [P.handR, P.handL] = [[-0.2, 1.75], [0.62, 1.9]];
    } else {
      n.front = TOWARDS;
      const x = mix(-1.05, DOWN[0] + 0.12, q) - 0.34 * slid,
        z = mix(-6.7, DOWN[2] - 0.14, q),
        top = 0.88; // he comes to lie on Yoshi
      n.at = [x, G + (0.5 * 9.81 * 0.3 * 0.3 * q * (1 - q)), z];
      P.hip = [0.62 * lie, mix(1.28, 0.4 + top, lie)];
      P.lean = mix(0.3, -1.42, lie) + 0.05 * Math.exp(-6 * Math.max(0, t - 45.6)) * sin(t, 7);
      P.handR = mix2([-0.6, 2.2], [-1.0, 0.62], lie);
      P.handL = mix2([0.5, 2.3], [-0.35, 0.55], lie);
      P.bendR = P.bendL = 0.6;
      P.footR = mix2([-0.3, 0.3], [2.0, 0.95 + 0.12 * sin(t, 5) * (1 - slid)], lie);
      P.footL = mix2([0.4, 0.4], [1.95, 1.3 - 0.16 * sin(t, 5) * (1 - slid)], lie);
      P.kneeR = P.kneeL = 0.3;
      P.turnR = P.turnL = 0.4;
      head(P).tilt = 1.02 * lie;
      head(P).dy = 0.08 * lie;
    }
    sway(P, t, 0.9, 0.01, 0.2);
    beats(t, F, [
      [44, { eyes: 'open', mouth: 'line', look: [0.6, 0.4], brow: -0.8, browUp: 0.4 }],
      [45.08, { eyes: 'open', mouth: 'O', brow: -1, browUp: 0.4 }],
      [45.6, { eyes: 'squeeze', mouth: 'teeth', browUp: 0.4 }],
      [45.74, { eyes: 'happy', mouth: 'laugh', browUp: 1.4 }],
    ]);
    return n;
  }
  if (i === 3 || i === 4) {
    // the other two: one comes round the other side of the fire and holds his legs, one stays behind the log, field glasses still before his eyes
    const w =
        i === 3
          ? along([[44.4, 2.35, G, -7.6], [45.08, 1.9, G, -5.9], [45.38, 1.5, G, -4.42], [45.7, 0.3, G, -4.28], [60, 0.3, G, -4.28]], t)
          : along([[44.6, 0.5, G, -9.6], [45.24, 0.55, G, -7.6], [60, 0.55, G, -7.3]], t),
      down = i === 3 ? ramp(t, 45.54, 45.72) : 0;
    n.at = w.at;
    n.flip = i === 3;
    stride(P, w, k, { arms: 1, step: 0.5, high: 0.3, flip: n.flip });
    P.lean += 0.14 + 0.45 * down;
    P.hip = [P.hip[0] - 0.1 * down, P.hip[1] - 0.62 * down];
    P.footR = mix2(P.footR, [-0.62, 0], down);
    P.footL = mix2(P.footL, [0.3, 0], down);
    P.handR = mix2(P.handR, [0.62, 0.62], down);
    P.handL = mix2(P.handL, [0.95, 0.5], down);
    if (i === 4) {
      P.handL = [0.5, 1.95 + 0.03 * sin(t, 2)];
      P.handR = [-0.5, 1.4];
    }
    sway(P, t, 1.1, 0.012, i * 0.3);
    beats(t, F, [
      [44, { eyes: 'open', mouth: 'line', browUp: 1, look: [0.8, 0.3] }],
      [45.14, { eyes: 'ring', mouth: 'O', browUp: 1.8, look: [0.8, 0.3] }],
      [45.69, { eyes: 'happy', mouth: 'smile', browUp: 1.4 }],
    ]);
    return n;
  }
  if (t < 43.46) {
    // in the cell: one shoulder out, then the other; then the arms hang like ropes
    n.at = a.p;
    n.flip = true;
    const l = snap(t, 42.62, 0.3),
      r = snap(t, 42.94, 0.3),
      wind = there(t, 41.95, 42.4, 42.55, 42.62) + there(t, 42.72, 42.84, 42.88, 42.94);
    P.handL = mix2([0.36, 1.9], [0.3, 1.02 + 0.05 * sin(t, 5)], l);
    P.handR = mix2([-0.36, 1.9], [-0.3, 1.0 + 0.05 * sin(t, 5, 0.4)], r);
    P.lean = 0.16 * wind - 0.1 * l + 0.1 * r;
    P.hip = [0, 1.28 - 0.08 * wind];
    n.lift = 0.14 * hop(t, 42.62, 0.2) + 0.14 * hop(t, 42.94, 0.2);
    const h = head(P);
    h.tilt = -0.14 * wind + 0.12 * l * (1 - r);
    sway(P, t, 0.6, 0.012, 0);
    beats(t, F, [
      [41, { eyes: 'lid', mouth: 'line', look: [0.6, 0], browUp: 0.6 }],
      [42.2, { eyes: 'squeeze', mouth: 'teeth', browUp: 0 }],
      [42.62, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }],
      [42.8, { eyes: 'squeeze', mouth: 'teeth', browUp: 0 }],
      [42.94, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }],
      [43.15, { eyes: 'lid', mouth: 'smirk', browUp: 1, look: [0.8, 0.6] }],
    ]);
    return n;
  }
  if (t < 44.6) {
    // through the slot, head first, like toothpaste
    // on his belly at the height of the slot, hands first, then on the floor on his palms
    const q = ramp(t, 43.5, 44.4),
      wag = sin(t, 4.5) * (1 - q),
      x = mix(3.0, 1.76, q),
      door = (2.35 - x) / (Math.SQRT1_2 * k); // where on his own card the door is
    n.at = [x, 0, x + 21.65]; // along his own card, which keeps its direction: so he passes the door in the middle of the hole
    n.front = [-1, 1];
    n.flip = false;
    n.squeeze = { x: door, y: 0.6 / k, h: 0.33 / k };
    P = n.pose = { ...a.pose, hip: [0.35, 1.11 - 0.06 * q], lean: -1.54 + 0.05 * wag, handR: [-1.0, mix(1.0, 0.09, ramp(q, 0.42, 0.8))], handL: [-0.7, mix(0.95, 0.09, ramp(q, 0.5, 0.86))], footR: [1.72, 1.14 + 0.03 * wag], footL: [1.74, 1.04 - 0.03 * wag], kneeR: 0.1, kneeL: 0.1, turnR: 0.4, turnL: 0.4, head: { tilt: mix(-0.38, 1.0, ramp(q, 0.4, 0.66)) + 0.06 * wag, dx: 0, dy: 0.08 * ramp(q, 0.4, 0.66) } }; // the head in line with the body until it is through
    Object.assign(F, q < 0.75 ? { eyes: 'squeeze', mouth: 'teeth', browUp: 0.6, sweat: 0.7 } : { eyes: 'happy', mouth: 'smile', browUp: 1.6 });
    return n;
  }
  // outside: he warms his hands, pleased with the world; a twig snaps; he is up and away, straight at us; too late
  const RUN = 45.18,
    HIT = 45.56;
  if (t < RUN) {
    n.at = HOME;
    n.front = [0.1, 1]; // he sits along the log
    n.flip = false;
    P = n.pose = seated({ ...P, hip: [0, 0.6] }, 0.6, 0.08);
    const rub = 0.05 * sin(t, 3.2) * (t < 44.98 ? 1 : 0),
      up = snap(t, 44.98, 0.16);
    P.handR = mix2([0.36, 1.12 + rub], [-0.3, 1.5], up);
    P.handL = mix2([0.62, 1.14 - rub], [0.36, 1.5], up);
    P.lean = 0.1 - 0.12 * up;
    head(P).dy = 0.05 * up;
    sway(P, t, 0.7, 0.014, 0.1);
    beats(t, F, [
      [44, { eyes: 'happy', mouth: 'smile', browUp: 1.2 }],
      [44.98, { eyes: 'ring', mouth: 'line', browUp: 2, look: [-1, 0] }],
      [45.08, { look: [1, 0], mouth: 'o' }],
    ]);
    return n;
  }
  const w = along([[RUN, HOME[0], G, HOME[2] + 0.06], [HIT, DOWN[0], G, DOWN[2]], [60, DOWN[0], G, DOWN[2]]], t),
    slid = 1 - Math.exp(-7 * Math.max(0, t - HIT)),
    f = Math.max(fall(t, HIT - 0.12, 0.42), 0),
    off = ramp(t, RUN, RUN + 0.1);
  n.flip = false;
  n.at = [w.at[0] - 0.34 * slid, G + 0.012 * f, w.at[2]];
  n.front = t > HIT - 0.12 ? TOWARDS : undefined;
  P.hip = [0, mix(0.95, 1.26, off)];
  stride(P, w, k, { arms: 1.5, step: 0.62, high: 0.42 });
  P.handR = mix2(P.handR, [-0.62, 2.5], off * (1 - f));
  P.handL = mix2(P.handL, [0.62, 2.55], off * (1 - f));
  P.lean = 0.1 * (1 - f) - 1.5 * f;
  P.hip = [mix(P.hip[0], 0.3, f), mix(P.hip[1], 0.43, f)];
  P.handR = mix2(P.handR, [-1.32, 0.06], f);
  P.handL = mix2(P.handL, [-1.0, 0.06], f);
  P.footR = mix2(P.footR, [1.7, 0.1], f);
  P.footL = mix2(P.footL, [1.76, 0.24 + 0.14 * Math.max(0, sin(t, 4)) * f], f);
  if (f > 0) P.kneeR = P.kneeL = 0.3;
  head(P).tilt = 1.06 * f;
  head(P).dy = 0.12 * f;
  beats(t, F, [
    [45, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0] }],
    [HIT - 0.02, { eyes: 'squeeze', mouth: 'wobble', browUp: 1 }],
    [45.74, { eyes: 'lid', mouth: 'line', browUp: 0.3, look: [0, 0] }],
  ]);
  return n;
}
