/**
 * "The guards must not take their eyes off him": Yoshi gets up, strolls right, turns, strolls left, sits down again, and four men
 * shuffle along with him, never blinking. Then one of them can no longer stand. Every pose is a pure function of the time.
 * The voice: 0 this is Yoshi / 1.5 the guards / 3.4 because he escaped twice / 5.15 moved him to the far north / 7.4 chained his hands
 */
import type { Face, Held, Pose } from '../../people/draw';
import { along, hop, mix, mix2, ramp, seated, sin, sit, snap, stride, there, V3, Way } from '../../people/moves';
import { Actor, CAST, SEAT } from './actors';

export const FPS = 30,
  LEN = 8.7;
export type Now = { pose: Pose; face: Face; held: Held[]; lift: number; over?: string; at?: V3; flip?: boolean };
const beats = (t: number, F: Face, list: [number, Partial<Face>][]) => {
  for (const [a, f] of list) if (t >= a) Object.assign(F, f);
};
const blink = (t: number, at: number[]) => at.some((a) => t >= a && t < a + 0.09);

// ---------- where everybody goes ----------
const [SX, , SZ] = SEAT;
const YO: Way = [
  [0, SX, 0, SZ],
  [1.3, SX, 0, SZ],
  [2.35, 0.55, 0, 25.45],
  [2.95, 0.55, 0, 25.45],
  [4.0, -0.45, 0, 25.42],
  [4.15, -0.45, 0, 25.42],
  [4.62, SX, 0, SZ],
];
/** beside Yoshi, a moment later than he */
const beside = (dx: number, z: number, late: number, share = 1): Way =>
  YO.slice(1).map(([t, x]) => [t + late, x * share + dx, 0, z]);
const THIN: Way = [[-0.5, -2.15, 0, 25.1], [0.75, -0.9, 0, 25.5], ...beside(-0.9, 25.5, 0.1)];
const YOUNG: Way = [
  [-0.4, 2.1, 0, 24.7],
  [0.8, 1.0, 0, 24.95],
  ...beside(1.0, 24.95, 0.14, 0.8),
  [5.35, 1.0, 0, 24.95],
  [6.15, 0.68, 0, 26.42],
];
const CAREFUL: Way = [[-0.5, 0.7, 0, 21.2], [0.95, 0.47, 0, 24.05], ...beside(0.47, 24.05, 0.2, 0.62)];
const CHIEF: Way = [
  [-0.4, -1.0, 0, 21.9],
  [0.62, -0.42, 0, 23.62],
  [0.8, -0.42, 0, 23.7],
  [1.0, -0.42, 0.33, 24.0],
  [5.25, -0.42, 0.33, 24.0],
  [5.5, -0.5, 0, 24.42],
];

export function act(i: number, t: number): Now {
  const a: Actor = CAST[i],
    F: Face = { ...a.face },
    k = 0.5 * (a.s ?? 1);
  let P: Pose = JSON.parse(JSON.stringify(a.pose)),
    H = [...(a.held ?? [])],
    over = a.over,
    flip = !!a.flip,
    lift = 0;
  const head = () => (P.head = { dx: 0, dy: 0, tilt: 0, ...P.head }) as { dx: number; dy: number; tilt: number };
  const sway = (hz: number, q: number, ph: number) => {
    P.lean += q * sin(t, hz, ph);
    head().tilt += 1.3 * q * sin(t, hz, ph + 0.12);
    head().dy += 0.25 * q * sin(t, hz * 2, ph);
  };

  if (i === 0) {
    // Yoshi: up, a stroll, a look back, a stroll the other way, down again; in the end he shows his irons
    const s = along(YO, t),
      up: Pose = {
        ...P,
        hip: [0, 1.32],
        handR: [-0.22, 1.56],
        handL: [0.24, 1.56],
        footR: [-0.17, 0],
        footL: [0.17, 0],
        kneeR: -0.6,
        kneeL: -0.6,
      },
      down = seated(P, 0.98);
    const k1 = 1 - ramp(t, 0.86, 1.24) + ramp(t, 4.68, 5.04);
    P = sit(up, down, Math.min(1, k1));
    flip = t > 2.72 && t < 4.08;
    stride(P, s, k, { arms: 0.25, step: 0.4, high: 0.24, flip });
    sway(0.5, 0.014, 0.1);
    const h = head();
    // he stretches when he is up, looks round at them, shrugs when he sits
    const stretch = there(t, 1.1, 1.3, 1.42, 1.62),
      shrug = there(t, 5.02, 5.14, 5.42, 5.6),
      show = snap(t, 7.32, 0.34) * (1 - ramp(t, 8.25, 8.6)),
      rattle = show * (t > 7.62 && t < 8.1 ? sin(t, 9) : 0);
    P.handR = mix2(P.handR, [-0.2, 2.3], stretch * 0.6);
    P.handL = mix2(P.handL, [0.24, 2.3], stretch * 0.6);
    h.dy += 0.05 * stretch + 0.05 * hop(t, 5.02, 0.4);
    P.handR = [P.handR[0], P.handR[1] + 0.12 * shrug + 0.36 * show + 0.05 * rattle];
    P.handL = [P.handL[0], P.handL[1] + 0.12 * shrug + 0.36 * show - 0.05 * rattle];
    h.tilt += 0.1 * there(t, 2.4, 2.5, 2.66, 2.74) - 0.09 * there(t, 7.35, 7.5, 8.2, 8.4);
    beats(t, F, [
      [0.84, { eyes: 'open', mouth: 'line', browUp: 1.2 }],
      [1.12, { eyes: 'happy', mouth: 'yum', browUp: 1 }],
      [1.42, { eyes: 'lid', mouth: 'smirk', browUp: 0.6, look: [0.8, 0] }],
      [2.4, { eyes: 'side', mouth: 'line', look: [-1, 0], browUp: 1.2 }],
      [2.74, { eyes: 'side', mouth: 'smirk', look: [1, 0], browUp: 1.4 }],
      [3.0, { eyes: 'lid', mouth: 'smirk', browUp: 0.5, look: [0.7, 0] }],
      [4.08, { eyes: 'lid', mouth: 'line', look: [0.2, 0] }],
      [5.04, { eyes: 'happy', mouth: 'smile', browUp: 1.7 }],
      [5.6, { eyes: 'lid', mouth: 'line', browUp: 0.4, look: [0.5, 0] }],
      [7.34, { eyes: 'open', mouth: 'o', browUp: 1.5, look: [0, 0.8] }],
      [7.95, { eyes: 'lid', mouth: 'smirk', browUp: 0.9, look: [0, 0] }],
    ]);
    if (t > 8.05 && t < 8.3) F.browUp = (F.browUp ?? 0) + 1.4 * Math.abs(sin(t - 8.05, 4));
    if (blink(t, [0.5, 1.8, 3.4, 6.2])) F.blink = true;
    return { pose: P, face: F, held: H, lift, over, at: s.at, flip };
  }

  if (i === 1) {
    // the thin one: tiptoes in with his glass, keeps it a hand's breadth from Yoshi, sinks into his knees
    const s = along(THIN, t),
      low = ramp(t, 5.45, 5.9);
    stride(P, s, k, { arms: 0.15, step: 0.34, high: 0.3, flip });
    sway(0.7, 0.016, 0.3);
    const near = 0.06 * sin(t, 0.8);
    P.handL = [P.handL[0] + near, P.handL[1] + 0.03 * sin(t, 1.3)];
    P.hip = [P.hip[0] - 0.08 * low, P.hip[1] - 0.42 * low];
    P.footR = mix2(P.footR, [-0.55, 0], low);
    P.footL = mix2(P.footL, [0.3, 0], low);
    P.handL = [P.handL[0], P.handL[1] - 0.34 * low];
    P.handR = mix2(P.handR, [-0.38, 0.86], low);
    beats(t, F, [
      [1.0, { mouth: 'o', browUp: 1.8 }],
      [1.6, { mouth: 'line', browUp: 1.2 }],
      [2.7, { mouth: 'wobble', sweat: 0.3, look: [1, 0] }],
      [3.4, { mouth: 'teeth', sweat: 0.6 }],
      [4.7, { mouth: 'line', sweat: 0.9, browUp: 1.6 }],
      [5.9, { mouth: 'wobble', look: [1, 0.3] }],
    ]);
    return { pose: P, face: F, held: H, lift, over, at: s.at, flip };
  }

  if (i === 2) {
    // the young one: holds his lids open, follows; then he can stand no more and sinks on the iron ball, and starts up again
    const s = along(YOUNG, t),
      down = ramp(t, 6.15, 6.5),
      doze = there(t, 6.62, 7.0, 8.0, 8.06),
      wake = snap(t, 8.0, 0.25) * (1 - ramp(t, 8.3, 8.6)),
      walk = ramp(t, 5.3, 5.5) * (1 - down);
    const stand: Pose = { ...P, bendL: mix(P.bendL ?? -1, -1, walk), bendR: mix(P.bendR ?? 1, 1, walk), lean: P.lean * (1 - walk) + 0.12 * walk, handL: mix2(P.handL, [0.5, 1.5], walk), handR: mix2(P.handR, [-0.4, 1.5], walk) };
    const seat = seated({ ...P, lean: 0.06, handL: [0.42, 1.22], handR: [-0.4, 1.2], bendL: -1, bendR: 1 }, 0.74, 0.44);
    P = sit(stand, seat, down);
    stride(P, s, k, { arms: walk, step: 0.38, high: 0.22, flip });
    sway(0.9, 0.014 * (1 - down), 0.5);
    const h = head();
    h.tilt += 0.32 * doze + 0.05 * doze * sin(t, 0.9);
    h.dy -= 0.07 * doze;
    P.lean += 0.12 * doze;
    lift = 0.22 * hop(t, 8.0, 0.24);
    P.handL = mix2(P.handL, [0.44, 2.34], wake);
    P.handR = mix2(P.handR, [-0.02, 2.38], wake);
    if (t > 5.35 && t < 8.04) over = undefined;
    beats(t, F, [
      [1.7, { mouth: 'teeth' }],
      [2.9, { mouth: 'wobble', sweat: 0.7 }],
      [4.6, { mouth: 'O', sweat: 0.9 }],
      [5.35, { eyes: 'lid', mouth: 'wobble', browUp: -0.2, look: [0, 0.5], sweat: 1 }],
      [6.48, { mouth: 'yum', eyes: 'happy', browUp: 0.2, sweat: 0 }],
      [6.75, { mouth: 'o', eyes: 'lid', look: [0, 0.8], browUp: 0 }],
      [7.0, { blink: true, mouth: 'smile' }],
      [8.0, { blink: false, eyes: 'ring', mouth: 'O', browUp: 2, look: [0.8, 0], sweat: 0.4 }],
    ]);
    return { pose: P, face: F, held: H, lift, over, at: s.at, flip };
  }

  if (i === 3) {
    // the careful one: comes up the hall at a trot, field glasses to his eyes from the first step
    const s = along(CAREFUL, t);
    stride(P, s, k, { arms: 0.5, step: 0.4, high: 0.26, flip });
    P.handR = a.pose.handR;
    sway(0.6, 0.014, 0.7);
    // lowers them, looks with his own eyes, looks through them again
    const off = there(t, 5.3, 5.5, 6.05, 6.25);
    P.handR = mix2(P.handR, [-0.5, 1.95], off);
    if (off > 0.4) over = undefined;
    beats(t, F, [
      [2.0, { mouth: 'line' }],
      [3.2, { mouth: 'o' }],
      [5.35, { eyes: 'ring', mouth: 'wobble', look: [0.6, 0.5], browUp: 1.8 }],
      [6.2, { eyes: 'open', mouth: 'line', browUp: 1.4 }],
    ]);
    return { pose: P, face: F, held: H, lift, over, at: s.at, flip };
  }

  // the chief: marches up, jumps on his box, swings the lantern over Yoshi's head, jumps down and comes close
  const s = along(CHIEF, t),
    off = t > 5.2 ? 1 : 0;
  stride(P, { ...s, speed: s.speed * (1 - ramp(t, 0.5, 0.74)) }, k, { arms: 0.6, step: 0.42, high: 0.26, flip });
  sway(0.55, 0.016, 0.2);
  const air = hop(t, 0.74, 0.34) + 0.8 * hop(t, 5.22, 0.34),
    land = there(t, 1.06, 1.12, 1.16, 1.34) + there(t, 5.52, 5.58, 5.62, 5.84);
  lift = 0.5 * air;
  P.hip = [P.hip[0], P.hip[1] - 0.2 * land];
  P.footR = [P.footR[0] - 0.12 * air, P.footR[1] + 0.12 * air];
  P.footL = [P.footL[0] + 0.1 * air, P.footL[1] + 0.22 * air];
  // the lantern goes where Yoshi goes
  const yx = along(YO, t - 0.08).at[0];
  P.handL = [P.handL[0] + 0.3 * yx + 0.05 * sin(t, 0.9), P.handL[1] + 0.04 * sin(t, 1.8) - 0.3 * ramp(t, 5.3, 5.6)];
  P.lean += 0.16 * yx + 0.12 * off * ramp(t, 5.3, 5.7);
  P.hat = { up: 0.2 * hop(t, 1.02, 0.3) + 0.16 * hop(t, 5.48, 0.3) };
  if (H[0]) H[0] = { ...H[0], ang: 0.28 * sin(t, 1.1) * (0.5 + 0.5 * Math.abs(yx)) + 0.4 * air };
  F.look = [mix(0.4, 1, yx + 0.5), 0.6];
  beats(t, F, [
    [1.05, { mouth: 'teeth', browUp: 1.2 }],
    [1.5, { mouth: 'line', brow: -1, browUp: 0.4 }],
    [2.6, { mouth: 'wobble', brow: -0.4, browUp: 1.2 }],
    [3.6, { mouth: 'teeth', brow: -1.2 }],
    [5.5, { mouth: 'line', brow: -1, browUp: 0.2 }],
    [7.4, { mouth: 'smirk', brow: -0.6, browUp: 0.8 }],
  ]);
  return { pose: P, face: F, held: H, lift, over, at: s.at, flip };
}
