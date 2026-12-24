/**
 * "The guards must not take their eyes off him": Yoshi gets up, strolls right, turns, strolls left, sits down again, and four men
 * shuffle along with him, never blinking. Then one of them can no longer stand. Every pose is a pure function of the time.
 * The voice: 0 this is Yoshi / 1.5 the guards / 3.4 because he escaped twice / 5.15 moved him to the far north / 7.4 chained his hands
 */
import type { Face, Pose } from '../../people/draw';
import { along, hop, mix, mix2, ramp, seated, sin, sit, snap, stride, there, Way } from '../../people/moves';
import { AWAY, Now, beats, blink, head as headOf, start, sway as swing } from '../yoshi/play';
import { Actor, bowl, irons } from '../yoshi/things';
import { CAST, SEAT } from './actors';
import { KEYS } from './camera.mjs';
import { flight } from '../../film/camera.mjs';

export const FPS = 30,
  LEN = 20.9;
/** where the camera is: a walk looks different from the side and from the front */
const PATH = flight(KEYS, LEN, FPS),
  eyeAt = (t: number) => PATH[Math.min(PATH.length - 1, Math.max(0, Math.round(t * FPS)))].eye as [number, number, number];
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
const THIN: Way = [[-0.5, -2.15, 0, 25.1], [0.75, -0.9, 0, 25.5], [1.4, -0.9, 0, 25.5], [2.35, -0.35, 0, 25.5], [3.3, -0.35, 0, 25.5], [4.15, -1.35, 0, 25.5], [4.35, -1.35, 0, 25.5], [4.8, -0.9, 0, 25.5]];
const YOUNG: Way = [
  [-0.4, 2.3, 0, 24.7],
  [0.8, 1.42, 0, 24.95],
  [5.25, 1.42, 0, 24.95],
  [6.2, 0.62, 0, 26.5],
];
const CAREFUL: Way = [[-0.5, 0.7, 0, 21.9], [0.95, 0.74, 0, 24.05]];
const CHIEF: Way = [
  [-0.4, -1.0, 0, 21.9],
  [0.62, -0.42, 0, 23.5],
  [0.76, -0.42, 0, 23.56],
  [1.0, -0.42, 0.355, 24.0],
  [5.25, -0.42, 0.355, 24.0],
  [5.5, -0.5, 0, 24.42],
];

/** after the hall: what happens at the door and in the cell */
const HALL = 8.72,
  BEDSIDE: [number, number, number] = [5.23, 0, 23.98]; // the front edge of his bed
export function act(i: number, t: number): Now {
  // the young one has stepped out of the way before the camera turns to the door
  if (i === CAST.length - 1) return bowlOnItsWay(i, t);
  return t < HALL ? (i === 2 && t > 8.28 ? { ...hall(i, t), at: AWAY } : hall(i, t)) : cell(i, t);
}

/** the guard's bowl leaves his hand and goes through the slot, over its shelf, down into the cell: a thing in the scene, so the door hides it */
const LETGO = 10.95;
function bowlOnItsWay(i: number, t: number): Now {
  const n = start(CAST[i]);
  if (t < LETGO || t > 12) return { ...n, at: AWAY };
  const { at, front } = cell(3, t),
    { handL } = cell(3, t).pose,
    k = 0.5 * (CAST[3].s ?? 1),
    l = Math.hypot(front[0], front[1]),
    [fx, fz] = [front[0] / l, front[1] / l],
    low = ramp(t, 10.97, 11.17), // down to the height of the slot
    away = ramp(t, 11.12, 11.55), // he gives it a push: it slides on over the shelf
    fall = ramp(t, 11.42, 11.72);
  return {
    ...n,
    at: [
      at![0] + fz * handL[0] * k + 0.62 * away,
      (handL[1] + 0.12 - 0.4 * low) * k - 0.36 * fall,
      mix(at![2] - fx * handL[0] * k, 24.02, ramp(t, 11.0, 11.25)),
    ],
    before: 1.5, // the hand is under it, then behind it
    t,
  };
}

function cell(i: number, t: number): Now {
  const a: Actor = CAST[i],
    n = start(a),
    P = n.pose,
    F = n.face,
    k = 0.5 * (a.s ?? 1);
  n.over = undefined;

  if (i === 0) {
    // Yoshi on the edge of his bed: says nothing, drinks half, makes the other half disappear
    n.at = BEDSIDE;
    n.front = [-1, 0]; // he sits along the edge of the bed, whichever way the camera goes
    n.flip = false;
    n.pose = seated({ ...P, hip: [0, 0.8] }, 0.8, 0.04);
    const Q = n.pose;
    swing(Q, t, 0.4, 0.012, 0.1);
    const take = ramp(t, 14.55, 14.95),
      drink = there(t, 16.9, 17.2, 17.72, 17.92),
      hide = there(t, 17.96, 18.14, 18.46, 18.6),
      show = snap(t, 18.6, 0.3),
      full = 1 - 0.45 * ramp(t, 17.2, 17.8) - 0.55 * ramp(t, 18.2, 18.4);
    // the bowl waits on his knees, both hands hold it
    const R: [number, number] = [-0.2, 1.02 + 0.3 * take],
      L: [number, number] = [0.22, 1.02 + 0.3 * take];
    Q.handR = mix2(mix2(R, [-0.3, 2.0], drink), [0.62, 1.02], hide);
    Q.handL = mix2(mix2(L, [0.3, 2.0], drink), [0.78, 1.0], hide);
    Q.handR = mix2(Q.handR, [-0.36, 1.62], show);
    Q.handL = mix2(Q.handL, [0.52, 1.5], show);
    if (drink > 0.4) [Q.bendR, Q.bendL] = [-1, 1]; // elbows out
    n.over = drink > 0.3 || show > 0.3 ? 'LR' : undefined; // the bowl comes before his face
    const h = headOf(Q);
    h.tilt += -0.12 * drink + 0.12 * there(t, 14.1, 14.25, 14.4, 14.55) + 0.05 * sin(t, 2.4) * there(t, 15.9, 16.0, 16.6, 16.8);
    h.dy += 0.03 * drink * sin(t, 4) + 0.05 * hop(t, 18.6, 0.3);
    Q.lean += -0.06 * drink + 0.2 * hide;
    n.held = [
      ...irons(Q),
      { side: 'R' as const, ang: 0, front: true, draw: (c: any) => (c.save(), c.translate(show > 0.2 ? 0 : 0.2 + 0.08 * drink - 0.1 * hide, -0.02), bowl(full, t, 0.6 * hide, show > 0.2 ? 0.35 : drink)(c), c.restore()) },
    ];
    beats(t, F, [
      [HALL, { eyes: 'lid', mouth: 'line', browUp: 0.2, look: [-0.6, 0] }],
      [14.2, { eyes: 'side', look: [-1, 0], mouth: 'line', browUp: 1 }],
      [14.6, { eyes: 'lid', look: [0, 0.8], mouth: 'smirk', browUp: 0.8 }],
      [15.3, { eyes: 'lid', look: [-0.3, 0], mouth: 'line', browUp: 0.1 }],
      [15.9, { eyes: 'open', look: [0, 0.7], mouth: 'smile', browUp: 1 }],
      [16.9, { eyes: 'happy', mouth: 'o', browUp: 1.2 }],
      [17.75, { eyes: 'happy', mouth: 'smile', browUp: 1.4 }],
      [17.95, { eyes: 'side', look: [-1, 0], mouth: 'line', browUp: 1.6 }],
      [18.25, { eyes: 'side', look: [1, 0], mouth: 'line', browUp: 1.6 }],
      [18.6, { eyes: 'happy', look: [0, 0], mouth: 'smile', browUp: 2 }],
    ]);
    if (blink(t, [14.05, 15.55, 15.75, 16.6])) F.blink = true;
    return n;
  }
  if (i === 3) {
    // the careful one brings the bowl to the slot, kneels, pushes it through, dusts his hands and goes
    const s = along([[8.7, 1.42, 0, 21.8], [9.75, 1.8, 0, 23.34], [12.0, 1.8, 0, 23.34], [13.1, 1.3, 0, 21.8]], t);
    n.at = t > 13.1 ? AWAY : s.at;
    n.flip = t > 12;
    const down = there(t, 10.35, 10.7, 11.55, 11.85),
      push = ramp(t, 10.85, 11.3);
    P.lean = 0.06;
    P.handR = [-0.42, 1.5];
    P.bendR = 1;
    P.handL = [0.5, 1.78];
    P.bendL = -1;
    stride(P, s, k, { arms: [1, 0], flip: n.flip, eye: eyeAt(t) });
    // at the door his card turns along his arm, so the hand reaches the slot itself
    const e = eyeAt(t),
      q = Math.hypot(e[0] - s.at[0], e[2] - s.at[2]),
      turned = ramp(t, 10.2, 10.75) * (1 - ramp(t, 11.75, 12));
    n.front = [mix((e[0] - s.at[0]) / q, -0.77, turned), mix((e[2] - s.at[2]) / q, 0.64, turned)];
    if (t > 9.4 && t < 12) P.yaw = Math.max(P.yaw ?? 0, 0.62); // he faces the door
    P.hip = [P.hip[0] - 0.1 * down, P.hip[1] - 0.5 * down];
    P.lean += 0.42 * down;
    P.footR = mix2(P.footR, [-0.6, 0], down);
    P.footL = mix2(P.footL, [0.34, 0], down);
    P.handL = mix2(P.handL, [0.98 + 0.6 * push, 1.12], down);
    swing(P, t, 0.7, 0.014, 0.4);
    n.held = t < LETGO ? [{ side: 'L', ang: 0, front: true, draw: (c: any) => (c.save(), c.translate(0, -0.12), bowl(1, t)(c), c.restore()) }] : [];
    beats(t, F, [
      [HALL, { eyes: 'open', mouth: 'line', look: [0.8, 0.4], browUp: 0.6 }],
      [9.3, { mouth: 'smile' }],
      [10.4, { mouth: 'o', look: [1, 0.8], browUp: 1.4 }],
      [11.35, { mouth: 'smile', eyes: 'happy', browUp: 1.2 }],
    ]);
    return n;
  }
  if (i === 4) {
    // the chief: strolls to the door, slaps his belly with laughter, points at the slot: "run now, if you can"
    const s = along([[8.7, 0.9, 0, 27.6], [9.2, 0.9, 0, 27.6], [11.1, 1.62, 0, 24.98], [16, 1.62, 0, 24.98]], t);
    n.at = t > 14.6 ? AWAY : s.at;
    n.flip = t < 11.0 ? false : true;
    n.held = [];
    P.lean = 0.02;
    P.handR = [-0.5, 1.5];
    P.handL = [0.5, 1.5];
    P.bendR = 1;
    P.bendL = -1;
    stride(P, s, k, { arms: 0.9, flip: n.flip, eye: eyeAt(t) });
    const laugh = there(t, 11.7, 11.85, 12.7, 12.86),
      point = snap(t, 12.86, 0.28) * (1 - ramp(t, 14.2, 14.5)),
      shake = laugh * sin(t, 6.5);
    P.handR = mix2(P.handR, [-0.3, 1.52 + 0.03 * shake], laugh);
    P.handL = mix2(P.handL, [0.36, 1.46 - 0.03 * shake], laugh);
    P.handL = mix2(P.handL, [1.12, 1.6 + 0.05 * there(t, 13.4, 13.5, 13.6, 13.75)], point);
    P.lean += -0.14 * laugh + 0.2 * point;
    P.hip = [P.hip[0], P.hip[1] + 0.035 * shake];
    const h = headOf(P);
    h.tilt += -0.16 * laugh + 0.05 * shake + 0.1 * point;
    h.dy += 0.04 * shake;
    swing(P, t, 0.6, 0.012, 0.2);
    beats(t, F, [
      [HALL, { eyes: 'lid', mouth: 'smirk', brow: 0, browUp: 0.6, look: [0.6, 0.2] }],
      [11.68, { eyes: 'squeeze', mouth: 'laugh', browUp: 1.6 }],
      [12.86, { eyes: 'lid', mouth: 'smirk', brow: -0.8, browUp: 0.9, look: [0.9, 0.5] }],
      [13.35, { mouth: 'O', eyes: 'open' }],
      [13.6, { mouth: 'smirk', eyes: 'lid' }],
    ]);
    return n;
  }
  if (i === 2) {
    // the young one looks in through the bars of the peephole, sees nothing wrong, yawns, drops off
    n.at = t < 19 ? AWAY : [2.12, 0.46, 24.07];
    n.flip = false;
    n.held = [];
    P.lean = 0;
    P.hip = [0, 1.24];
    P.handR = [-0.44, 1.4];
    P.handL = [0.44, 1.4];
    P.bendR = 1;
    P.bendL = -1;
    n.lift = 0.12;
    const h = headOf(P),
      doze = ramp(t, 20.3, 20.7);
    h.tilt = 0.16 * doze + 0.06 * sin(t, 1.2) * (1 - doze);
    h.dy = -0.16 * doze;
    h.dx = 0.12 * sin(t, 0.9) * (1 - doze);
    F.sweat = 0;
    beats(t, F, [
      [19, { eyes: 'open', mouth: 'line', look: [-1, 0], browUp: 1.2 }],
      [19.95, { eyes: 'open', look: [1, 0.1] }],
      [20.2, { eyes: 'squeeze', mouth: 'O', browUp: 1.8 }],
      [20.6, { eyes: 'lid', mouth: 'line', browUp: -0.2, look: [0, 0.8] }],
      [20.72, { blink: true, mouth: 'smile' }],
    ]);
    return n;
  }
  n.at = AWAY;
  return n;
}

function hall(i: number, t: number): Now {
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
      down = seated(P, 0.915);
    const k1 = 1 - ramp(t, 0.86, 1.24) + ramp(t, 4.68, 5.04);
    P = sit(up, down, Math.min(1, k1));
    flip = t > 2.72 && t < 4.08;
    stride(P, s, k, { arms: 0, flip, eye: eyeAt(t) });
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
    return { pose: P, face: F, held: irons(P), lift, over, at: s.at, flip };
  }

  if (i === 1) {
    // the thin one: tiptoes in with his glass, keeps it a hand's breadth from Yoshi, sinks into his knees
    const s = along(THIN, t),
      low = ramp(t, 5.45, 5.9);
    stride(P, s, k, { gait: 'sneak', arms: 0, flip, eye: eyeAt(t) });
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
    const seat = seated({ ...P, lean: 0.06, handL: [0.42, 1.22], handR: [-0.4, 1.2], bendL: -1, bendR: 1 }, 0.66);
    P = sit(stand, seat, down);
    stride(P, s, k, { arms: walk, flip, eye: eyeAt(t) });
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
    stride(P, s, k, { arms: 0, flip, eye: eyeAt(t) });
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
  stride(P, { ...s, speed: s.speed * (1 - ramp(t, 0.5, 0.74)) }, k, { arms: 0, flip, eye: eyeAt(t) });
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
