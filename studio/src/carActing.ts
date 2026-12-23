/* Five seconds of acting round the car: every pose is a pure function of the time in seconds. The gag: the policeman hands over his ticket, the driver answers with the horn. */
import type {Face, Held, Pose} from './scenes/molasses/toon';
import {Actor, CAST} from './carCast';

export const FPS = 30, LEN = 5, HONK = 2.4;
const cl = (x: number) => Math.min(1, Math.max(0, x));
/** 0 -> 1 between a and b, soft at both ends */
export const ramp = (t: number, a: number, b: number) => { const q = cl((t - a) / (b - a)); return q * q * (3 - 2 * q); };
/** quick out, a little too far, settle */
const snap = (t: number, a: number, d = 0.3) => { const q = cl((t - a) / d); return q <= 0 ? 0 : 1 - Math.pow(1 - q, 3) * Math.cos(q * 5.2); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const m2 = (a: [number, number], b: [number, number], k: number): [number, number] => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const sin = (t: number, hz: number, ph = 0) => Math.sin((t * hz + ph) * Math.PI * 2);
/** up and down again: height of a jump that starts at a and lasts d */
const hop = (t: number, a: number, d: number) => { const q = (t - a) / d; return q <= 0 || q >= 1 ? 0 : 4 * q * (1 - q); };
const blink = (t: number, at: number[]) => at.some((a) => t >= a && t < a + 0.09);

export type Now = {pose: Pose; face: Face; held: Held[]; lift: number; over?: 'R' | 'L'};
export function act(i: number, t: number): Now {
  const a: Actor = CAST[i], P: Pose = JSON.parse(JSON.stringify(a.pose)), F: Face = {...a.face}, H = [...(a.held ?? [])]; let lift = 0, over: 'R' | undefined;
  const sway = (hz: number, k: number, ph: number) => { P.lean += k * sin(t, hz, ph); P.head = {...P.head, tilt: (P.head?.tilt ?? 0) + 1.3 * k * sin(t, hz, ph + 0.12), dy: (P.head?.dy ?? 0) + 0.25 * k * sin(t, hz * 2, ph)}; };
  const scare = t >= HONK + 0.04 + i * 0.012, J = HONK + 0.04 + i * 0.012, j = snap(t, J, 0.34);
  if (i === 0) { // the driver: bread up, a bite, a look at the ticket, the horn, another bite
    sway(0.55, 0.018, 0.1);
    const bite = ramp(t, 0.25, 0.6) * (1 - ramp(t, 0.95, 1.3)) + ramp(t, 3.35, 3.7) * (1 - ramp(t, 4.15, 4.5));
    P.handR = m2(a.pose.handR, [-0.52, 2.16], bite); H[0] = {...H[0], ang: mix(H[0].ang, 0.72, bite)}; P.head!.tilt! += -0.10 * bite; P.head!.dx = (P.head!.dx ?? 0) - 0.04 * bite;
    if (bite > 0.3) over = 'R';
    const chew = (t > 0.72 && t < 1.65) || (t > 3.82 && t < 4.9); if (chew) { F.mouth = 'chew'; F.cheek = 0.5 + 0.5 * sin(t, 3.1); P.head!.dy! += 0.012 * sin(t, 3.1); }
    if (t > 0.6 && t < 0.72 || t > 3.7 && t < 3.82) F.mouth = 'O';
    if (t > 1.72 && t < 2.3) { F.eyes = 'side'; F.look = [1, 0.2]; F.browUp = mix(0.5, 1.5, ramp(t, 1.72, 1.9)); F.mouth = 'line'; }
    const horn = ramp(t, 2.18, 2.36) * (1 - ramp(t, 3.0, 3.25)); P.handL = m2(a.pose.handL, [0.62, 1.86], horn); P.lean += 0.05 * horn; if (t >= 2.3 && t < 3.3) { F.eyes = 'lid'; F.mouth = 'smirk'; F.browUp = 1.1; }
    if (blink(t, [1.5, 3.2, 4.6])) F.blink = true;
  } else if (i === 1) { // the docker: strokes the tail, then lands on his heels
    sway(0.8, 0.03, 0.3); P.handL = [1.12 + 0.26 * sin(t, 0.9), 1.62 + 0.03 * sin(t, 1.8)]; P.lean += 0.05 * sin(t, 0.9);
  } else if (i === 2) { // the lady: cannot stand still for joy
    const b = Math.abs(sin(t, 1.15, 0.1)); lift = scare ? 0 : 0.10 * b; sway(1.15, 0.05, 0.0);
  } else if (i === 3) { // the policeman: scribbles, tears it off, holds it out
    sway(0.5, 0.014, 0.6); const w = 1 - ramp(t, 1.0, 1.15), out = snap(t, 1.42, 0.36), pull = ramp(t, 1.12, 1.4) * (1 - ramp(t, 1.42, 1.6));
    P.handR = [a.pose.handR[0] + w * (0.07 * sin(t, 4.3)) + 0.05 * w * sin(t, 1.0) - 0.30 * pull - 0.16 * out, a.pose.handR[1] + w * 0.045 * sin(t, 8.6, 0.2) + 0.30 * pull - 0.25 * out];
    P.handL = m2(a.pose.handL, [1.34, 2.24], out); P.lean += 0.13 * out - 0.10 * pull; P.head!.tilt! += 0.10 * w * 0.6 - 0.03 * out;
    if (out > 0) { F.look = [1, 0]; F.brow = 0.9; F.browUp = 0.5; } if (blink(t, [0.7, 1.95])) F.blink = true;
  } else { // the banker: waves his money, hops with it
    sway(1.6, 0.05, 0.2); P.handL = [a.pose.handL[0] + 0.20 * sin(t, 2.3), a.pose.handL[1] + 0.07 * sin(t, 4.6)]; H[0] = {...H[0], ang: a.held![0].ang + 0.35 * sin(t, 2.3, -0.08)}; lift = scare ? 0 : 0.13 * Math.max(0, sin(t, 1.15, 0.3));
  }
  if (i && scare) { // the horn: ring eyes at once, arms and hats up, off the ground, then down with stiff knees
    const T = t - J, hold = 1 - ramp(t, 3.7, 4.2);
    lift += 0.62 * hop(t, J, 0.40) + 0.09 * hop(t, J + 0.40, 0.17); F.eyes = 'ring'; F.mouth = T < 0.75 ? 'O' : 'wobble'; F.browUp = 1.8; F.brow = 0; F.blush = false; F.look = [i === 4 ? 0.8 : 0.6, 0.1]; F.sweat = Math.min(1, 0.25 + T * 0.5);
    const up = j * (1 - ramp(T, 0.45, 1.0)), side = i === 3 ? 1 : i === 2 ? 0.95 : 1;
    P.handL = m2(P.handL, [1.15 * side, 3.05 + 0.08 * sin(t, 9)], up); P.handR = m2(P.handR, [-1.15 * side, 3.0 + 0.08 * sin(t, 9, 0.4)], up); P.lean += -0.16 * up; P.head!.tilt! += -0.10 * up;
    const air = hop(t, J, 0.40); P.footR = [P.footR[0] - 0.22 * air, P.footR[1] + 0.16 * air]; P.footL = [P.footL[0] + 0.22 * air, P.footL[1] + 0.24 * air];
    if (P.hat) P.hat = {up: (P.hat.up ?? 0) + 0.95 * hop(t, J + 0.02, 0.62), tilt: (P.hat.tilt ?? 0) + 0.45 * hop(t, J + 0.02, 0.62) * (i === 3 ? 1 : -1)};
    P.lean += 0.012 * hold * sin(t, 11, i * 0.3); if (blink(t, [3.45 + i * 0.13, 3.62 + i * 0.13])) F.blink = true;
  }
  return {pose: P, face: F, held: H, lift, over};
}
/** the driver's horn: how bright the lamps flash */
export const flash = (t: number) => (t >= HONK && t < HONK + 0.14) || (t >= HONK + 0.24 && t < HONK + 0.52) ? 1 : 0;
export const people = CAST.length;
