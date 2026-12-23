/** Eight seconds of acting round the car: every pose is a pure function of the time in seconds. The gag: the policeman hands over his ticket, the driver answers with the horn, and the street falls to pieces face by face. */
import type { Face, Held, Pose } from '../../people/draw';
import { Actor, CAST } from './actors';

export const FPS = 30,
  LEN = 8.4,
  HONK = 4.0;
const cl = (x: number) => Math.min(1, Math.max(0, x));
/** 0 -> 1 between a and b, soft at both ends */
export const ramp = (t: number, a: number, b: number) => {
  const q = cl((t - a) / (b - a));
  return q * q * (3 - 2 * q);
};
/** there and back */
const there = (t: number, a: number, b: number, c: number, d: number) => ramp(t, a, b) * (1 - ramp(t, c, d));
/** quick out, a little too far, settle */
const snap = (t: number, a: number, d = 0.3) => {
  const q = cl((t - a) / d);
  return q <= 0 ? 0 : 1 - Math.pow(1 - q, 3) * Math.cos(q * 5.2);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const m2 = (a: [number, number], b: [number, number], k: number): [number, number] => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const sin = (t: number, hz: number, ph = 0) => Math.sin((t * hz + ph) * Math.PI * 2);
/** height of a jump that starts at a and lasts d */
const hop = (t: number, a: number, d: number) => {
  const q = (t - a) / d;
  return q <= 0 || q >= 1 ? 0 : 4 * q * (1 - q);
};
const blink = (t: number, at: number[]) => at.some((a) => t >= a && t < a + 0.09);
/** the face changes on one frame: the last entry whose time has come */
const beats = (t: number, F: Face, list: [number, Partial<Face>][]) => {
  for (const [a, f] of list) if (t >= a) Object.assign(F, f);
};

export type Now = { pose: Pose; face: Face; held: Held[]; lift: number; over?: 'R' | 'L' };
export function act(i: number, t: number): Now {
  const a: Actor = CAST[i],
    P: Pose = JSON.parse(JSON.stringify(a.pose)),
    F: Face = { ...a.face },
    H = [...(a.held ?? [])];
  let lift = 0,
    over: 'R' | undefined;
  P.head = { dx: 0, dy: 0, tilt: 0, ...P.head };
  const h = P.head as { dx: number; dy: number; tilt: number };
  const sway = (hz: number, k: number, ph: number) => {
    P.lean += k * sin(t, hz, ph);
    h.tilt += 1.3 * k * sin(t, hz, ph + 0.12);
    h.dy += 0.25 * k * sin(t, hz * 2, ph);
  };
  const J = HONK + 0.04 + i * 0.012,
    scare = t >= J,
    j = snap(t, J, 0.34);
  if (i === 0) {
    // the driver: chews, sees the ticket, stops chewing, has an idea, the horn; then a calm bite while the street is in pieces
    sway(0.55, 0.018, 0.1);
    const bite = there(t, 0.25, 0.6, 1.0, 1.35) + there(t, 7.0, 7.3, 7.75, 8.1);
    P.handR = m2(a.pose.handR, [-0.52, 2.16], bite);
    H[0] = { ...H[0], ang: mix(H[0].ang, 0.72, bite) };
    h.tilt += -0.1 * bite;
    h.dx -= 0.04 * bite;
    if (bite > 0.3) over = 'R';
    const chew = (t > 0.8 && t < 3.22) || t > 7.5;
    if (chew) {
      F.mouth = 'chew';
      F.cheek = 0.5 + 0.5 * sin(t, 3.1);
      h.dy += 0.014 * sin(t, 3.1);
    }
    if ((t > 0.62 && t < 0.8) || (t > 7.3 && t < 7.5)) F.mouth = 'O';
    if (t > 2.95 && t < 7)
      beats(t, F, [
        [2.95, { eyes: 'side', look: [1, 0.2], browUp: 1.2 }],
        [3.22, { mouth: 'line', cheek: 0 }],
        [3.42, { eyes: 'open', look: [0, 0], browUp: 1.9, mouth: 'o' }],
        [3.66, { eyes: 'lid', look: [0.2, 0], browUp: 0.3, brow: -0.8, mouth: 'smirk' }],
        [4.6, { eyes: 'happy', mouth: 'grin', brow: 0, browUp: 1 }],
        [6.4, { eyes: 'lid', mouth: 'smirk', browUp: 0.7 }],
      ]);
    h.tilt += 0.1 * there(t, 2.95, 3.1, 3.38, 3.5) - 0.08 * there(t, 3.62, 3.74, 3.95, 4.1);
    h.dy += 0.05 * hop(t, 3.4, 0.16);
    if (t > 3.7 && t < 3.95) F.browUp = (F.browUp ?? 0) + 1.5 * Math.abs(sin(t - 3.7, 4)); // the eyebrows go up twice
    const horn = there(t, 3.84, 4.0, 4.55, 4.8);
    P.handL = m2(a.pose.handL, [0.62, 1.86], horn);
    P.lean += 0.05 * horn + (t > HONK && t < HONK + 0.5 ? 0.012 * sin(t, 14) : 0);
    if (t > 4.7 && t < 6.6) h.dy += 0.03 * Math.abs(sin(t, 3.3)); // laughs with his shoulders
    if (blink(t, [2.4, 3.3, 6.9, 8.0])) F.blink = true;
  } else if (i === 1) {
    // the fisherman: strokes the tail, later looks at the florist and bursts out laughing
    sway(0.8, 0.03, 0.3);
    P.handL = [1.12 + 0.26 * sin(t, 0.9), 1.62 + 0.03 * sin(t, 1.8)];
    P.lean += 0.05 * sin(t, 0.9);
  } else if (i === 2) {
    // the florist: cannot stand still for joy
    lift = scare ? 0 : 0.1 * Math.abs(sin(t, 1.15, 0.1));
    sway(1.15, 0.05, 0);
  } else if (i === 3) {
    // the policeman: scribbles, looks up, enjoys it, tears it off, holds it out
    sway(0.5, 0.014, 0.6);
    const w = 1 - ramp(t, 2.12, 2.25),
      out = snap(t, 2.58, 0.36),
      pull = there(t, 2.28, 2.54, 2.58, 2.74),
      up = there(t, 1.62, 1.72, 1.98, 2.08);
    P.handR = [
      a.pose.handR[0] + w * (1 - up) * (0.07 * sin(t, 4.3) + 0.05 * sin(t, 1)) - 0.3 * pull - 0.16 * out,
      a.pose.handR[1] + w * (1 - up) * 0.045 * sin(t, 8.6, 0.2) + 0.3 * pull - 0.25 * out,
    ];
    P.handL = m2(a.pose.handL, [1.34, 2.24], out);
    P.lean += 0.13 * out - 0.1 * pull;
    h.tilt += 0.09 * w * (1 - up) - 0.05 * up - 0.03 * out;
    h.dy += 0.05 * up;
    beats(t, F, [
      [1.62, { eyes: 'open', look: [0.7, -0.1], browUp: 1.9, mouth: 'o' }],
      [1.98, { eyes: 'lid', look: [0.3, 0.4], browUp: 0.2, brow: -0.9, mouth: 'smirk' }],
      [2.56, { eyes: 'happy', brow: 0, browUp: 1, mouth: 'grin' }],
      [3.0, { eyes: 'lid', look: [1, 0], brow: -0.7, browUp: 0.4, mouth: 'line' }],
    ]);
    if (blink(t, [0.7, 1.5, 3.5])) F.blink = true;
  } else {
    // the merchant: waves his money, hops with it
    sway(1.6, 0.05, 0.2);
    P.handL = [a.pose.handL[0] + 0.2 * sin(t, 2.3), a.pose.handL[1] + 0.07 * sin(t, 4.6)];
    H[0] = { ...H[0], ang: a.held![0].ang + 0.35 * sin(t, 2.3, -0.08) };
    lift = scare ? 0 : 0.13 * Math.max(0, sin(t, 1.15, 0.3));
  }
  if (i && scare) {
    // the horn: ring eyes at once, arms and hats up, off the ground, then down; then everybody recovers in their own way
    const T = t - J,
      air = hop(t, J, 0.44),
      up = j * (1 - ramp(T, 0.5, 1.05));
    lift += 0.72 * air + 0.1 * hop(t, J + 0.44, 0.17);
    Object.assign(F, {
      eyes: 'ring',
      mouth: 'O',
      browUp: 1.8,
      brow: 0,
      blush: false,
      look: [0.6, 0.1],
      sweat: Math.min(1, 0.25 + T * 0.5),
      blink: false,
    });
    P.handL = m2(P.handL, [1.15, 3.05 + 0.08 * sin(t, 9)], up);
    P.handR = m2(P.handR, [-1.15, 3 + 0.08 * sin(t, 9, 0.4)], up);
    P.lean -= 0.16 * up;
    h.tilt -= 0.1 * up;
    P.footR = [P.footR[0] - 0.22 * air, P.footR[1] + 0.16 * air];
    P.footL = [P.footL[0] + 0.22 * air, P.footL[1] + 0.24 * air];
    const fly = hop(t, J + 0.02, 0.7),
      hat = { up: P.hat?.up ?? 0, tilt: P.hat?.tilt ?? 0 };
    if (P.hat) P.hat = { up: hat.up + 1.05 * fly, tilt: hat.tilt + 0.5 * fly * (i === 3 ? 1 : -1) };
    const shiver = (k: number) => {
      P.lean += k * sin(t, 11, i * 0.3);
      h.dx += k * 0.8 * sin(t, 13);
    };
    if (i === 4) {
      // terror, a swallow, then he wants it even more
      shiver(0.016 * (1 - ramp(t, 5.35, 5.5)));
      beats(t, F, [
        [4.75, { mouth: 'wobble', look: [-0.8, 0.1] }],
        [5.02, { look: [0.8, 0.1] }],
        [5.24, { look: [0, 0.5], browUp: 2.2 }],
        [5.46, { eyes: 'happy', mouth: 'laugh', browUp: 1.2, sweat: 0.15, blush: true }],
      ]);
      const k = snap(t, 5.46, 0.3);
      h.dy += 0.05 * hop(t, 5.44, 0.2);
      P.handR = m2(P.handR, [-0.95, 2.7 + 0.14 * sin(t, 3.4)], k);
      lift += t > 5.6 ? 0.12 * Math.abs(sin(t, 1.7)) : 0;
      if (blink(t, [5.18])) F.blink = true;
    } else if (i === 2) {
      // squeezes her eyes, peeks, looks at the fisherman, laughs
      shiver(0.013 * (1 - ramp(t, 6.2, 6.35)));
      beats(t, F, [
        [4.75, { eyes: 'squeeze', mouth: 'wobble', browUp: 0.4, brow: 1 }],
        [6.08, { eyes: 'open', mouth: 'o', browUp: 1.6, brow: 0.4, look: [0.9, 0] }],
        [6.4, { eyes: 'happy', mouth: 'laugh', brow: 0, browUp: 1.2, blush: true, sweat: 0 }],
      ]);
      const k = there(t, 4.8, 5.0, 6.08, 6.24);
      P.handL = m2(P.handL, [0.34, 2.42], k);
      P.handR = m2(P.handR, [-0.3, 2.4], k);
      h.tilt += 0.12 * ramp(t, 6.08, 6.2);
      lift += t > 6.4 ? 0.1 * Math.abs(sin(t, 1.9)) : 0;
    } else if (i === 1) {
      shiver(0.014 * (1 - ramp(t, 6.3, 6.45)));
      beats(t, F, [
        [4.8, { mouth: 'teeth', look: [0.7, 0.2] }],
        [6.14, { look: [-0.9, 0], mouth: 'wobble' }],
        [6.5, { eyes: 'happy', mouth: 'laugh', browUp: 1.2, sweat: 0 }],
      ]);
      h.tilt -= 0.1 * ramp(t, 6.14, 6.26);
      h.dy += t > 6.5 ? 0.04 * Math.abs(sin(t, 3)) : 0;
      if (blink(t, [5.7])) F.blink = true;
    } else {
      // the cap comes down over his eyes; he pushes it up; slow burn
      const down = there(t, 4.72, 4.8, 6.86, 6.98);
      P.hat = { up: (P.hat?.up ?? 0) - 0.27 * down, tilt: (P.hat?.tilt ?? 0) + 0.1 * down };
      shiver(0.012 * (1 - ramp(t, 6.6, 6.9)));
      beats(t, F, [
        [4.75, { mouth: 'wobble' }],
        [6.9, { eyes: 'open', look: [0.8, 0], browUp: 0, brow: -1.1, mouth: 'line', sweat: 0.2 }],
        [7.22, { eyes: 'lid', brow: -1.6, browUp: -0.3, mouth: 'teeth', look: [1, 0] }],
      ]);
      const k = there(t, 6.62, 6.84, 7.0, 7.25);
      P.handR = m2(P.handR, [0.3, 3.25], k);
      if (t > 7.22) {
        h.dx += 0.012 * sin(t, 12);
        h.tilt += 0.06;
      }
    }
  }
  return { pose: P, face: F, held: H, lift, over };
}
/** the driver's horn: how bright the lamps flash */
export const flash = (t: number) => ((t >= HONK && t < HONK + 0.14) || (t >= HONK + 0.24 && t < HONK + 0.52) ? 1 : 0);
export const people = CAST.length;
