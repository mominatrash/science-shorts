/**
 * 0.0 the ship sprays / 1.3 up along the jet / 2.6 the bulldozer comes over the lava / 3.55-4.4 it gives way under him / 5.0 water runs
 * in the pipe / 6.06 it bursts / 6.5 two men set in a new piece
 */
import { mix, mix2, ramp, sin, V3 } from '../../people/moves';
import { acts, beats, blink, Now, reach, shiver, start } from '../../people/play';
import { seated } from '../../people/moves';
import { top } from '../volcano/flows.js';
import { berths, ember, path } from '../volcano/play';
import { VENT } from '../volcano/places.js';
import { deep, flight, Jet, pane } from '../volcano/water';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 7.4;
const cam = path(KEYS, LEN, { kicks: KICKS, ...FEEL });
const BURST = 6.06,
  NEW = 6.6, // the new piece is up and goes to its place
  GRAB = 6.4, // they have it in their hands
  FREE = 7.0, // it sits, they let go
  PIPE = 1.75;
const ground = (x: number, z: number) => top('road', x, z) as number;
/** how much the ground gives way now */
const slip = (t: number) => ramp(t, 3.52, 3.8) * (1 - 0.35 * ramp(t, 4.3, 4.8));
const dozer = (t: number): number[] => {
  const d = 1.75 * Math.min(t, 3.5) + 0.55 * Math.max(0, t - 3.5),
    x = 80.6 + d,
    z = -0.5 + 0.2 * slip(t),
    y = (ground(x + 1, z) + ground(x - 1, z)) / 2,
    pitch = Math.atan2(ground(x + 1.1, z) - ground(x - 1.1, z), 2.2),
    s = slip(t);
  return [x, y + 0.03 + 0.012 * sin(t, 11) - 0.16 * s, z, 0.13 * s * (1 + 0.5 * sin(t, 1.3)) + 0.006 * sin(t, 9), 0.05 * s, pitch + 0.012 * sin(t, 4.3) - 0.1 * s + 0.05 * s * sin(t, 1.7)];
};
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
export const glows = (t: number) => ember(t, t < 1.9 ? [[84, 1.0, 17, 2.4], [80, 2.4, 13, 2.2], [76, 1.5, 11, 1.8], [90, 1.2, 24, 1.8]] : [[90.5, 8.6, 5.2, 1.3], [96, 8.8, 5.4, 1.3], [88, 8.4, -5.2, 1.4], [94, 8.7, -5.6, 1.2]]);

// the muzzle of the cannon: it looks the way the water flies (scene.json, ship.aim)
const GUN: V3 = [72.04, 3.913, 19.94],
  HIT: V3 = [85.2, 10.0, 5.6];
const MAIN: Jet = { from: GUN, to: HIT, high: 4.6, wide: 0.17 };
const DECK: V3 = [70.84, 1.33, 21.43]; // on the foredeck, beside the winch
export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    C = cam(t),
    P = n.pose;
  if (i === 7) return { ...n, ...pane(C, 190, a.s!), t, vent: VENT, high: 125 };
  if (i === 4) return t > 2.9 ? { ...n, at: [0, -40, 0] } : { ...n, ...pane(C, t < 1.6 ? 9.5 : 11, a.s!), t, list: [MAIN] };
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
    if (holds(t) < 0.98) return { ...n, at: [0, -40, 0] };
    return { ...n, ...pane(C, Math.abs(C.eye[2] - fresh(t)[2]) - 0.24, a.s!), list: [2, 3].flatMap((m) => [-1, 1].map((e) => [...grip(t, m, e), CAST[m].s!])) };
  }
  if (i === 6) {
    // behind the dozer and its driver: a pane as far as the machine would cut it in two
    const far = Math.max(t > 2.35 ? 8.5 : 14, t < 1.5 ? 0 : deep(C, dozer(t)) + 2.6);
    return { ...n, ...pane(C, far, a.s!), t, list: [{ at: HIT, from: flight(MAIN) - 6, size: 2.4, much: 1.6, wind: [0.1, -0.3] }, { at: [84, -1, 17], size: 3, much: 1.2 }, { at: [89, 7.8, 5.6], size: 1.1, much: 0.8 }, { at: [96, 8.4, 6.2], size: 1.2, much: 0.8 }, { at: [84, 7.8, -5.4], size: 1.2, much: 0.8 }] };
  }
  if (i === 0) {
    // the skipper behind his cannon
    if (t > 2.4) return { ...n, at: [0, -40, 0] };
    n.at = DECK;
    n.pose = acts(P, t, [
      [-1, { handR: [-0.42, 1.3], handL: [0.55, 2.3], yaw: 0.2, lean: -0.04 }],
      [0.25, { handR: [-0.95, 2.75], handL: [0.6, 2.0], yaw: -0.4, lean: -0.1, head: { tilt: -0.08 } }, 0.16],
      [0.75, { handR: [-0.85, 2.45], lean: -0.02 }, 0.16],
      [1.1, { handR: [-0.98, 2.85], lean: -0.12 }, 0.16],
    ]);
    shiver(n.pose, t, 0.008);
    beats(t, F, [[0, { eyes: 'open', mouth: 'teeth', brow: 0.4, look: [-0.4, -0.3] }], [0.25, { eyes: 'open', mouth: 'O', brow: 0.3, look: [-0.7, -0.5] }], [0.75, { eyes: 'happy', mouth: 'grin' }]]);
    return n;
  }
  if (i === 1) {
    // the driver on his seat; it goes with the machine
    if (t < 1.5) return { ...n, at: [0, -40, 0] };
    const [x, y, z, rx, ry, rz] = dozer(t),
      b = [-1.05, 1.31]; // his feet on the floor of the cab
    n.at = [x + b[0] * Math.cos(rz) - b[1] * Math.sin(rz), y + b[0] * Math.sin(rz) + b[1] * Math.cos(rz) * Math.cos(rx), z + b[1] * Math.sin(rx)];
    const s = slip(t);
    n.pose = acts(seated(P, 1.11), t, [
      [-1, { handR: [-0.4, 1.94], handL: [0.42, 1.94], lean: 0.03, yaw: 0 }],
      [3.55, { handR: [-0.72, 2.39], handL: [0.44, 1.89], lean: -0.16, head: { tilt: -0.12 } }, 0.12],
      [3.95, { handR: [-0.42, 1.94], handL: [0.75, 2.34], lean: 0.16, head: { tilt: 0.14 } }, 0.16],
      [4.35, { handR: [-0.42, 1.91], handL: [0.42, 1.91], lean: 0.02, head: { tilt: 0, dy: -0.04 } }, 0.2],
    ]);
    n.pose.lean += 0.02 * sin(t, 4.3) - rx * 0.6;
    shiver(n.pose, t, 0.01 + 0.012 * s);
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
