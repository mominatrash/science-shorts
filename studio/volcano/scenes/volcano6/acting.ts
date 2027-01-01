/**
 * 0.0 the skipper pulls the lever of the great pump: drops, then / 0.86 it comes: he is blown back, holds on to his hat / 1.5 along the
 * water to the lava / 2.6 the bulldozer comes over it / 3.55-4.4 the ground gives way under him / 5.0 water runs in the pipe /
 * 6.06 it bursts / 6.5 two men set in a new piece
 */
import { mix, mix2, ramp, sin, V3 } from '../../people/moves';
import { acts, beats, blink, Now, reach, shiver, start } from '../../people/play';
import { onseat } from '../../people/moves';
import { top } from '../volcano/flows.js';
import { berths, ember, path } from '../volcano/play';
import { VENT } from '../volcano/places.js';
import { deep, flight, Jet, pane } from '../volcano/water';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 7.7;
const cam = path(KEYS, LEN, { kicks: KICKS, ...FEEL });
const BURST = 6.06,
  NEW = 6.6, // the new piece is up and goes to its place
  GRAB = 6.4, // they have it in their hands
  FREE = 7.0, // it sits, they let go
  PIPE = 1.75;
const ground = (x: number, z: number) => top('road', x, z) as number;
/** how much the ground gives way now */
const slip = (t: number) => 1.5 * ramp(t, 3.52, 3.74) * (1 - 0.35 * ramp(t, 4.3, 4.8));
const dozer = (t: number): number[] => {
  const d = 1.25 * Math.min(t, 3.5) + 0.75 * Math.max(0, t - 3.5),
    x = 82.2 + d,
    z = -0.5 + 0.2 * slip(t),
    y = (ground(x + 1, z) + ground(x - 1, z)) / 2,
    pitch = Math.atan2(ground(x + 1.1, z) - ground(x - 1.1, z), 2.2),
    s = slip(t);
  return [x, y + 0.03 + 0.012 * sin(t, 11) - 0.16 * s, z, 0.09 * s * (1 + 0.4 * sin(t, 1.3)) + 0.006 * sin(t, 9), 0.05 * s, pitch + 0.012 * sin(t, 4.3) - 0.1 * s + 0.05 * s * sin(t, 1.7)];
};
/** a place in the bulldozer, measured from the middle of its tracks (nose +x) -> in the world */
const aboard = (t: number, [a, b, c]: number[]): V3 => {
  const [x, y, z, rx, ry, rz] = dozer(t),
    turn = (p: number, q: number, w: number) => [p * Math.cos(w) - q * Math.sin(w), p * Math.sin(w) + q * Math.cos(w)],
    [a1, b1] = turn(a, b, rz),
    [c1, a2] = turn(c, a1, ry),
    [b2, c2] = turn(b1, c1, rx);
  return [x + a2, y + b2, z + c2];
};
const SEAT = (1.68 - 1.305) / 0.5, // the seat over the floor of the cab, in his units
  LEVERS = [[-0.835, 2.02, 0.445], [-0.835, 2.02, -0.405]]; // the two steering levers: his right, his left
const MID: V3 = [93.1, ground(93.1, PIPE) + 0.42, PIPE],
  SPARE = 0.38; // so far behind the pipe the new piece lies ready on its timbers (scene.json, pipes)
/** the new piece: it lies ready, is lifted by two, carried over the flanges and let down between them */
const fresh = (t: number): number[] => {
  const up = ramp(t, GRAB, GRAB + 0.2),
    over = ramp(t, NEW - 0.04, NEW + 0.26),
    down = ramp(t, NEW + 0.16, FREE - 0.02),
    lies = ground(MID[0], MID[2] + SPARE) + 0.28,
    y = mix(mix(lies, MID[1] + 0.3, up), MID[1], down);
  return [MID[0], y + 0.012 * sin(t, 3) * up * (1 - down), MID[2] + SPARE * (1 - over), 0, 0, 0.045 * up * (1 - down)];
};
/** where the hands hold it: near its ends, on top, a little on the camera's side; who: 2 or 3 of the cast, side: -1 right hand, 1 left hand */
const MEN: Record<number, number> = { 2: 92.22, 3: 93.98 };
const grip = (t: number, who: number, side: number): V3 => {
  const [x, y, z, , , rz] = fresh(t),
    l = MEN[who] - x - side * 0.2;
  return [x + l * Math.cos(rz), y + l * Math.sin(rz) + 0.095, z - 0.085];
};
const holds = (t: number) => ramp(t, GRAB - 0.14, GRAB - 0.01) * (1 - ramp(t, FREE, FREE + 0.12));
export const rides = (t: number) => {
  const b = Math.max(0, t - BURST),
    off = ramp(t, BURST, BURST + 0.1),
    fall = Math.min(0.24, 4.9 * b * b);
  return {
    ...berths(t),
    dozer: dozer(t),
    // the old piece jumps out of its place, drops before the pipe and lies there
    burst: [MID[0] + 0.12 * off, MID[1] + 0.16 * Math.sin(Math.PI * Math.min(1, b / 0.3)) - fall, MID[2] - 0.62 * ramp(t, BURST, BURST + 0.35), 0, 0.12 * off, 0.16 * off * (1 - 0.6 * ramp(t, BURST + 0.2, BURST + 0.4))],
    fresh: fresh(t),
  };
};
export const glows = (t: number) => {
  // those by the ship fade while the camera flies over the lava to the others
  const [near, over] = [1 - ramp(t, 1.8, 2.15), ramp(t, 1.45, 1.85)];
  return ember(t, [[84, 1.0, 17, 2.4 * near], [80, 2.4, 13, 2.2 * near], [76, 1.5, 11, 1.8 * near], [90, 1.2, 24, 1.8 * near], [90.5, 8.6, 5.2, 1.3 * over], [96, 8.8, 5.4, 1.3 * over], [88, 8.4, -5.2, 1.4 * over], [94, 8.7, -5.6, 1.2 * over]]);
};

// the muzzle of the cannon: it looks the way the water flies (scene.json, ship.aim)
const GUN: V3 = [72.04, 3.913, 19.94],
  HIT: V3 = [85.2, 10.0, 5.6];
const BANG = 0.86; // the pump is there
const MAIN: Jet = { from: GUN, to: HIT, high: 4.6, wide: 0.2, on: BANG };
const DROPS: Jet = { from: GUN, to: [71.9, 1.3, 19.3], high: 0.06, wide: 0.022, off: BANG };
const DECK: V3 = [70.84, 1.33, 21.43]; // on the foredeck, beside the winch
export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    C = cam(t),
    P = n.pose;
  if (i === 7) return { ...n, ...pane(C, 190, a.s!), t, vent: VENT, high: 125 };
  if (i === 4) return t > 2.7 ? { ...n, at: [0, -40, 0] } : { ...n, ...pane(C, t < 1.75 ? deep(C, GUN) + 0.1 : 11, a.s!), t, list: [MAIN, DROPS] };
  if (i === 5) {
    if (t < BURST || t > NEW + 0.8) return { ...n, at: [0, -40, 0] };
    // it shoots from both open ends, the right one low, for a face is behind it; when the new piece comes down between them it is shut in
    const k = 1 - ramp(t, NEW - 0.05, FREE - 0.05),
      x = [MID[0] - 1.27, MID[0] + 1.27],
      low = MID[1] - 0.4;
    return { ...n, ...pane(C, 2.62, a.s!), t, list: [
      { from: [x[0], MID[1], PIPE], to: [x[0] + 0.95, low, PIPE - 0.95], high: 0.55 * k + 0.03, wide: 0.12 * k + 0.02, on: BURST, off: NEW + 0.3 },
      { from: [x[1], MID[1], PIPE], to: [x[1] - 0.42, low - 0.12, PIPE - 0.42], high: 0.04 * k + 0.02, wide: 0.1 * k + 0.02, on: BURST, off: NEW + 0.26 },
    ] };
  }
  if (i === 8) {
    if (t > 1.6 && t < 4.7) return { ...n, ...pane(C, deep(C, aboard(t, LEVERS[1])) - 0.08, a.s!), list: LEVERS.slice(0, t > 3.48 && t < 4.4 ? 1 : 2).map((q) => [...aboard(t, q), CAST[1].s!]) };
    if (holds(t) < 0.98) return { ...n, at: [0, -40, 0] };
    return { ...n, ...pane(C, Math.abs(C.eye[2] - fresh(t)[2]) - 0.24, a.s!), list: [2, 3].flatMap((m) => [-1, 1].map((e) => [...grip(t, m, e), CAST[m].s!])) };
  }
  if (i === 6) {
    // behind the dozer and its driver: a pane as far as the machine would cut it in two
    const far = Math.max(t > 2.35 ? 8.5 : 14, t < 1.6 ? 0 : deep(C, dozer(t)) + 2.9);
    // behind the two at the pipe it stands close: they are dark, it is light
    if (t > 4.62) return { ...n, ...pane(C, 7.4, a.s!), unit: 0.5 * a.s!, t, list: [{ at: [90.6, 8.2, 5.6], size: 1.9, much: 2.2, wind: [0.12, 0.1] }, { at: [93.2, 8.0, 5.6], size: 1.6, much: 2.0, wind: [0.1, 0.1] }, { at: [95.8, 8.2, 5.6], size: 2.0, much: 2.2, wind: [-0.08, 0.1] }] };
    return { ...n, ...pane(C, far, a.s!), t, list: [{ at: HIT, from: BANG + 0.9, size: 2.4, much: 1.6, wind: [0.1, -0.3] }, { at: [84, -1, 17], size: 3, much: 1.2 }, { at: [91.3, 8.7, 5.0], size: 1.7, much: 1.5, wind: [0.25, 0.2] }, { at: [95.6, 8.7, 5.6], size: 1.9, much: 1.3, wind: [0.2, 0.2] }, { at: [84, 7.8, -5.4], size: 1.2, much: 0.8 }] };
  }
  if (i === 0) {
    // the skipper behind his cannon
    if (t > 2.2) return { ...n, at: [0, -40, 0] };
    n.at = DECK;
    // his left hand on the lever: he pulls, nothing, pulls again, and it nearly throws him off the deck
    n.pose = acts(P, t, [
      [-1, { hip: [0, 1.24], handR: [-0.46, 1.3], handL: [0.72, 2.0], yaw: 0.45, lean: 0.06, head: { tilt: 0.06 } }],
      [0.2, { hip: [0, 1.16], handL: [0.7, 1.62], lean: -0.08, head: { tilt: -0.04 } }, 0.12],
      [0.42, { handL: [0.7, 1.85], lean: 0.14, yaw: 0.65, head: { tilt: 0.12, dy: -0.02 } }, 0.14],
      [BANG, { hip: [-0.16, 1.1], handR: [-0.2, 3.2], elbowR: [-0.66, 0.1, 1], handL: [0.74, 1.7], lean: -0.34, yaw: 0.3, footL: [0.42, 0.2], head: { tilt: -0.2, dy: 0.05 } }, 0.08],
      [1.14, { hip: [-0.06, 1.2], handR: [-0.24, 3.12], elbowR: [-0.66, 0.06, 1], lean: -0.2, footL: [0.28, 0], head: { tilt: -0.1, dy: 0.02 } }, 0.16],
    ]);
    shiver(n.pose, t, t > BANG ? 0.022 : 0.005);
    beats(t, F, [[0, { eyes: 'open', mouth: 'teeth', brow: 0.5, look: [0.6, 0.1] }], [0.42, { eyes: 'open', mouth: 'line', brow: 0, browUp: 1.4, look: [0.7, -0.6] }], [BANG, { eyes: 'ring', mouth: 'O', browUp: 2.1, look: [0.4, -0.5] }], [1.2, { eyes: 'happy', mouth: 'laugh', browUp: 1.6 }]]);
    return n;
  }
  if (i === 1) {
    // the driver on his seat, feet on the floor of the cab, a hand on each steering lever; all of it goes with the machine
    if (t < 1.5) return { ...n, at: [0, -40, 0] };
    n.at = aboard(t, [-1.27, 1.305, -0.36]);
    const s = slip(t),
      free = ramp(t, 3.5, 3.6) * (1 - ramp(t, 4.24, 4.38)); // the ground gives way: one hand flies to his helmet
    n.pose = acts(onseat(P, SEAT, -1), t, [
      [-1, { lean: -0.04, yaw: -0.5, head: { tilt: -0.03 } }],
      [3.55, { lean: 0.03, yaw: -0.35, head: { tilt: 0.1, dy: 0.02 } }, 0.12],
      [3.95, { lean: -0.07, yaw: -0.45, head: { tilt: -0.08, dy: 0 } }, 0.16],
      [4.35, { lean: -0.02, yaw: -0.5, head: { tilt: 0, dy: -0.04 } }, 0.2],
    ]);
    const up = reach(n.at, C.eye, aboard(t, [-1.27, 2.755, -0.36]), 0.5 * a.s!); // he tips with his seat: a body that stays upright slides behind the cab's side
    n.pose.lean += 0.015 * sin(t, 4.3) + Math.atan2(up[0], up[1]);
    shiver(n.pose, t, 0.008 + 0.012 * s);
    n.pose.handR = reach(n.at, C.eye, aboard(t, LEVERS[0]), 0.5 * a.s!);
    n.pose.handL = mix2(reach(n.at, C.eye, aboard(t, LEVERS[1]), 0.5 * a.s!), [0.62, 2.72], free);
    beats(t, F, [[0, { eyes: 'open', mouth: 'teeth', brow: 0.7, look: [0.2, 0.4] }], [3.1, { eyes: 'open', mouth: 'line', brow: 0.5, look: [0, 0.5] }], [3.55, { eyes: 'ring', mouth: 'O', browUp: 2, look: [0, 0.8] }], [4.35, { eyes: 'squeeze', mouth: 'teeth', brow: 0.6 }]]);
    return n;
  }
  // the two at the pipe: one at each end of the piece
  if (t < 1.7) return { ...n, at: [0, -40, 0] };
  const x = MEN[i],
    z = PIPE + 0.72,
    side = i === 2 ? -1 : 1; // on the picture the first stands on the right: the look goes to +z
  n.at = [x, ground(x, z) + 0.02, z];
  n.pose = acts(P, t, [
    [-1, { hip: [0, 1.2], handR: [-0.34, 1.35], handL: [0.34, 1.35], lean: 0.05, yaw: side * 0.3, head: { tilt: 0.05 } }],
    [5.35, { handR: [-0.36, 1.45], handL: [0.4, 1.35], yaw: side * 0.55, head: { tilt: side * 0.06 } }, 0.2],
    [BURST, { hip: [0, 1.06], handR: [-0.72, 2.4], handL: [0.72, 2.4], lean: -0.2, yaw: 0, head: { tilt: -0.08 } }, 0.07],
    [GRAB, { hip: [0, 0.86], handR: [-0.4, 0.9], handL: [0.4, 0.9], lean: 0.03 * side, yaw: side * 0.15, head: { tilt: 0.08 * side, dy: -0.07 } }, 0.16],
    [GRAB + 0.22, { hip: [0, 1.26], handR: [-0.4, 1.6], handL: [0.4, 1.6], lean: -0.05, yaw: side * 0.2, head: { tilt: 0, dy: 0 } }, 0.16],
    [FREE - 0.05, { hip: [0, 0.9], handR: [-0.4, 1.1], handL: [0.4, 1.1], lean: 0.02, yaw: side * 0.25, head: { tilt: 0.06, dy: -0.05 } }, 0.24],
    [FREE + 0.24, { hip: [0, 1.24], handR: i === 2 ? [-0.42, 1.3] : [-0.5, 2.7], handL: i === 2 ? [0.55, 2.6] : [0.42, 1.3], lean: -0.05, yaw: side * 0.2, head: { tilt: 0 } }, 0.16],
  ]);
  shiver(n.pose, t, 0.005, i);
  const h = holds(t);
  if (h > 0) {
    n.pose.handR = mix2(n.pose.handR, reach(n.at, C.eye, grip(t, i, -1), 0.5 * a.s!), h);
    n.pose.handL = mix2(n.pose.handL, reach(n.at, C.eye, grip(t, i, 1), 0.5 * a.s!), h);
  }
  beats(t, F, [[0, { eyes: 'open', mouth: 'line', brow: 0.2, look: [side * 0.5, 0.6] }], [5.35, { eyes: 'open', mouth: 'smirk', look: [side * 0.8, 0] }], [BURST, { eyes: 'squeeze', mouth: 'O', browUp: 1.6 }], [BURST + 0.24, { eyes: 'open', mouth: 'teeth', brow: 0.7, browUp: 0.8, look: [side * 0.4, 0.8] }], [FREE + 0.12, { eyes: 'happy', mouth: 'grin', brow: 0, browUp: 1.2 }]]);
  if (blink(t, [5.2])) F.eyes = 'lid';
  return n;
}
