/**
 * 0.0 they run down the pier, the skipper calls them aboard / 0.75 the man with the clock jumps, 1.35 the mother with her boy, 1.85 and
 * 2.25 two neighbours / 2.2 the boats cast off; from above one sees the whole fleet sail out / 4.9 on the empty pier the old man drinks his
 * coffee, 5.1 looks left, 5.4 looks right: nobody
 */
import { speech } from '../../people/speak';
import WORDS from '../volcano/words.json';
import { flight } from '../../film/camera.mjs';
import { along, blend, cycle, hop, mix, mix2, ramp, Run, sin, stride, V3, Way } from '../../people/moves';
import { acts, beats, Now, reach, shiver, start } from '../../people/play';
import { deckAt } from '../volcano/boat.js';
import { DOWN, firelight } from '../volcano/eruption';
import { BOATS } from '../volcano/places.js';
import { rises } from '../volcano/town.js';
import { alarm } from '../volcano/props';
import { CAST } from './actors';
import { FEEL, KEYS, KICKS } from './camera.mjs';

export const FPS = 30,
  LEN = 6.1;
const BURNS = 6; // so long the hill has been burning when the take begins
const PATH = flight(KEYS as any, LEN + 0.1, FPS, { kicks: KICKS, ...FEEL }),
  eyeAt = (t: number) => {
    const f = Math.max(0, Math.min(PATH.length - 1.001, t * FPS)),
      i = Math.floor(f);
    return PATH[i].eye.map((x: number, k: number) => x + (PATH[i + 1].eye[k] - x) * (f - i)) as V3;
  };

/** when each of them jumps, how long he flies, where he lands and where he stays: x and z on the deck */
const FLY = 0.42;
const JUMPS: Record<number, { t: number; fly: number; to: [number, number]; stay: [number, number] }> = {
  0: { t: 0.75, fly: FLY, to: [-0.75, 1.5], stay: [0.35, 3.0] },
  1: { t: 1.35, fly: FLY, to: [-0.75, 1.45], stay: [0.75, 1.9] },
  3: { t: 1.85, fly: FLY, to: [-0.8, 1.4], stay: [-0.65, 2.45] },
  4: { t: 2.25, fly: 0.5, to: [-0.95, 1.2], stay: [-0.8, 1.35] },
};
const calls = speech(WORDS, 8.1, 10.9); // the skipper: "most of the fishing boats lie here, because of a storm"
const EDGE: V3 = [-1.38, 0, 22.0];
const SPEED = 3.55;

// ---------- the boats ----------
/** metres made good by something that starts at `a`, takes `up` seconds to its speed v */
const made = (t: number, a: number, up: number, v: number) => {
  const q = Math.max(0, t - a);
  return v * (q < up ? (q * q) / (2 * up) : q - up / 2);
};
/** when a boat leaves and how fast it gets: hours pass while we look from above, so they run at many times their speed */
const LEAVES: Record<string, [number, number, number]> = { mizwala: [2.2, 1.7, 19], green: [2.75, 0.9, 18], red: [2.35, 0.9, 20], fleet0: [2.3, 0.9, 21], fleet1: [2.55, 0.9, 20], fleet2: [2.7, 0.9, 22], fleet3: [2.6, 0.9, 19], fleet4: [2.45, 0.9, 21], fleet5: [2.85, 0.9, 20] };
/** the mouth of the harbour: they steer for it one after another and then out to sea */
/** lane (x), where it starts and stops (z), how late it is */
const CARS: [number, number, number, number][] = [[-61.2, -48, 2, 0], [-35.2, -36, 3, 0.1], [-35.2, -46, -4, 0.25], [36.8, -40, 3, 0], [36.8, -52, -5, 0.2], [62.8, -44, 2.5, 0.15], [-1.0, -34, 7.5, 0.3]];
const MOUTH = [-3, 76];
export const rides = (t: number) => {
  const thump = Object.values(JUMPS).reduce((s, j) => s + (t > j.t + j.fly ? Math.exp(-(t - j.t - j.fly) * 4) * Math.sin((t - j.t - j.fly) * 9) : 0), 0),
    swell = (ph: number, k: number) => k * (sin(t, 0.42, ph) - sin(0, 0.42, ph)),
    out: Record<string, number[]> = {};
  BOATS.forEach(({ ride, at, size }: any, n: number) => {
    if (size) return void (out[ride] = [at[0], at[1] + swell(n * 0.31, 0.05), at[2], swell(0.2, 0.012), at[4], swell(0.1 + n * 0.27, 0.018)]);
    const [a, up, v] = LEAVES[ride],
      mine = ride === 'mizwala',
      way = made(t, a, up, v),
      // a curve from the berth, straight ahead at first, through the mouth
      [x0, z0] = [at[0] + (mine ? 0.7 * ramp(t, 2.0, 3) : 0), at[2]],
      goal = MOUTH[0] + at[0] * 0.62, // side by side, nobody runs into anybody
      round = ride === 'fleet3' ? -2.6 : 0, // she goes round the buoy at [15, 44]
      go = (w: number) => {
        const u = Math.min(1.6, w / (MOUTH[1] - z0)),
          k = u < 1 ? u * u * (3 - 2 * u) : 1 + 0.25 * (u - 1);
        return [x0 + (goal - x0) * k + round * Math.exp(-(((z0 + w - 45) / 9) ** 2)), z0 + w];
      },
      [x, z] = go(way),
      [x2, z2] = go(way + 1),
      fast = Math.min(1, Math.max(0, (t - a) / up));
    out[ride] = [x, at[1] + swell(n * 0.31, 0.037) - (mine ? 0.035 * thump : 0), z, swell(0.2 + n * 0.3, 0.012) - 0.035 * fast, mix(at[4], Math.atan2(x2 - x, z2 - z), fast), swell(0.1 + n * 0.27, 0.02) + (mine ? 0.022 * thump : 0)];
    out['wake_' + ride] = fast > 0.12 ? [x, at[1] + 0.08, z, 0, out[ride][4], 0] : [0, -9, 0, 0, 0, 0];
  });
  // cars that came down to the port: along the cross street or a lane, round the corner, and they stop at the quay
  CARS.forEach(([lane, from, stop, late], n) => {
    const d = 13 * Math.max(0, t - 1.6 - late),
      go = Math.min(d, stop - from),
      z = from + go;
    out['car' + n] = t > 1.9 ? [lane, rises(lane, z) + 0.14, z, Math.atan2(rises(lane, z) - rises(lane, z + 1), 1), 0, 0] : [0, -9, 0, 0, 0, 0];
  });
  return out;
};
/** a place on a boat's deck, in the world */
const aboard = (name: string, t: number, [x, z]: number[]): V3 => {
  const [a, b, c, rx, ry, rz] = rides(t)[name],
    y = deckAt(z);
  return [a + x * Math.cos(ry) + z * Math.sin(ry) - y * rz, b + y - z * rx + x * rz, c + z * Math.cos(ry) - x * Math.sin(ry) + y * rx];
};

/** the fire on the hill; a lamp at the mast of every boat goes with it */
export const glows = (t: number) => {
  const lamp = (name: string, k: number) => {
    const [x, y, z] = aboard(name, t, [0, 1.35]);
    return [x, y + 3.55, z, 3.1 * k, 2.1 * k, 1.05 * k];
  };
  return [...firelight(t + BURNS, false, 0.95), lamp('mizwala', 1), lamp('green', 1), lamp('red', 1)];
};

// ---------- the people ----------
const runTo = (at: number): Run => {
  const z0 = EDGE[2] - 0.2 - SPEED * (at + 0.5);
  return { a: -0.5, b: at + 0.02, via: [[-2.15, 0, z0], [-2.1, 0, z0 + (EDGE[2] - z0) * 0.4], [-2.05, 0, EDGE[2] - 1.6], EDGE], go: 0.02, halt: 0.02 };
};
const RUNS: Record<number, Run> = Object.fromEntries(Object.entries(JUMPS).map(([i, j]) => [i, runTo(j.t)]));
const STROLL: Way = [[-1, -2.95, 0, 13.4], [4.0, -2.6, 0, 21.6], [9, -2.6, 0, 21.6]];

/** he runs along the pier, jumps, lands with bent knees, makes room for the next one */
function comes(i: number, t: number, n: Now, eye: V3, arms: any) {
  const j = JUMPS[i],
    land = j.t + j.fly,
    P = n.pose;
  let turn = 0;
  if (t < j.t) {
    const s = along(RUNS[i], t);
    n.at = s.at;
    (n as any).way = s.way;
    stride(P, { ...s, way: s.way + 0.67 * i }, 0.5, { gait: 'flee', eye, arms });
    turn = cycle(s.way + 0.67 * i, 0.5, 'flee');
  } else if (t < land) {
    const u = (t - j.t) / j.fly,
      a = EDGE,
      b = aboard('mizwala', land, j.to);
    n.at = [mix(a[0], b[0], u), mix(a[1], b[1], u) + (i === 4 ? 3.0 : 2.5) * u * (1 - u), mix(a[2], b[2], u)];
    turn = 0.3;
    const up: Partial<typeof P> = { hip: [0, 1.36], lean: 0.2, footR: [-0.62, 0.62], footL: [0.7, 0.72], kneeR: -1, kneeL: -1, toeR: 0.7, toeL: -0.2, yaw: 0.75, turnR: 0.9, turnL: 0.9, head: { tilt: -0.1, dy: 0.05 } };
    Object.assign(P, blend(P, { ...P, ...up }, ramp(u, 0, 0.25) * (1 - 0.5 * ramp(u, 0.75, 1))));
  } else {
    const from = j.to,
      far = Math.hypot(j.stay[0] - from[0], j.stay[1] - from[1]),
      k = ramp(t, land + 0.12, land + 0.12 + Math.max(0.6, far / 1.5)),
      go: V3 = aboard('mizwala', t, [mix(from[0], j.stay[0], k), mix(from[1], j.stay[1], k)]);
    n.at = go;
    if (k > 0 && k < 1) {
      const d = [(j.stay[0] - from[0]) / far, (j.stay[1] - from[1]) / far] as [number, number];
      stride(P, { at: go, way: far * k, dir: d, speed: 2.4 * Math.sin(Math.PI * k) }, 0.5, { gait: 'walk', eye, arms });
    }
    const q = Math.exp(-(t - land) * 9);
    P.hip = [P.hip[0], P.hip[1] - 0.34 * q];
    P.lean += 0.14 * q;
  }
  return { land, turn, q: Math.sin(2 * Math.PI * turn), up: Math.cos(4 * Math.PI * turn) };
}
/** the boy: beside his mother along the pier, over the gap with her, then to his place on the deck */
const DECK: [[number, number], [number, number]] = [[-0.86, 2.15], [0.05, 2.6]];
const boyAt = (t: number): V3 => {
  const j = JUMPS[1],
    land = j.t + j.fly + 0.06,
    s = along(RUNS[1], Math.min(t, j.t)).at,
    from: V3 = [s[0] - 0.7, 0, s[2] - 0.16];
  if (t <= j.t) return from;
  if (t < land) {
    const u = (t - j.t) / (land - j.t),
      to = aboard('mizwala', land, DECK[0]);
    return [mix(from[0], to[0], u), mix(from[1], to[1], u) + 2.5 * u * (1 - u), mix(from[2], to[2], u)];
  }
  const u = ramp(t, land + 0.1, land + 0.72);
  return aboard('mizwala', t, [mix(DECK[0][0], DECK[1][0], u), mix(DECK[0][1], DECK[1][1], u)]);
};
/** the point where their two hands hold each other */
const holding = (t: number): V3 => {
  const j = JUMPS[1],
    a = along(RUNS[1], Math.min(t, j.t)).at,
    b = boyAt(t),
    u = Math.min(1, Math.max(0, (t - j.t) / j.fly)),
    d = aboard('mizwala', Math.max(t, j.t + j.fly), j.to),
    her: V3 = [mix(a[0], d[0], u), mix(a[1], d[1], u) + 2.5 * u * (1 - u), mix(a[2], d[2], u)];
  return [mix(her[0], b[0], 0.6), mix(her[1], b[1], 0.5) + 0.86, mix(her[2], b[2], 0.6)];
};
export function act(i: number, t: number): Now {
  const a = CAST[i],
    n = start(a),
    F = n.face,
    k = 0.5 * (a.s ?? 1),
    eye = eyeAt(t);
  let P = n.pose;
  if (i === 14) {
    const high = eye[1] > 7; // from up there the crack needs a larger card
    return high ? { ...n, at: [eye[0], -4, -12.1], front: [0, 1], s: t + BURNS, eye, view: [0, -1], unit: 0.5 * a.s!, lines: DOWN, near: eye[2] + 12.2, far: 1e3 } : { ...n, at: [0, -40, 0] };
  }
  if (i === 13 && eye[1] > 7) return { ...n, at: [0, -40, 0] };
  if (i === 13) return { ...n, at: [eye[0], -0.6, -12.1], front: [0, 1], s: t + BURNS, eye, view: [0, -1], unit: 0.5 * a.s!, lines: DOWN, near: eye[2] + 11.7, far: 1e3 };
  if (i >= 10) return { ...n, s: t + BURNS, t: t + BURNS, row: Math.max(1, i - 13) };
  if (i === 0) {
    const { land, q, up, turn } = comes(0, t, n, eye, [0, 0]);
    P = n.pose;
    P.handL = [0.16, 1.98 + 0.03 * q];
    P.handR = [-1.02, 2.6 + 0.1 * up];
    P.wind = [t < land ? -0.25 + 0.2 * q : -0.12 + 0.08 * sin(t, 0.9), t < land ? 0.5 + 0.12 * up : 0.12 + 0.05 * sin(t, 1.3), t < land ? turn : t * 0.9];
    n.held = [{ side: 'R', ang: 0, draw: alarm(t < land + 0.5 ? t + 0.01 : 0) }];
    if (t > land + 0.75) {
      // he shuts the clock up, looks back at the island
      n.pose = P = acts(P, t, [
        [land + 0.8, { handR: [-0.62, 1.75], lean: -0.05, head: { tilt: -0.1 } }, 0.16],
        [3.6, { handR: [-0.5, 1.6], handL: [0.3, 1.9], lean: 0.05, yaw: -0.55, head: { tilt: 0.08 } }, 0.2],
      ]);
    }
    beats(t, F, [[0, { eyes: 'ring', mouth: 'O', browUp: 2 }], [0.72, { eyes: 'squeeze', mouth: 'teeth', brow: 0.3 }], [land + 0.1, { eyes: 'ring', mouth: 'o', browUp: 1.8, brow: 0 }], [land + 0.8, { eyes: 'lid', mouth: 'smirk', look: [-0.4, 0.5], browUp: 0.8 }], [3.6, { eyes: 'open', mouth: 'wobble', look: [-0.8, 0], browUp: 1.5 }]]);
    return n;
  }
  if (i === 1) {
    const { land } = comes(1, t, n, eye, [0, 1]);
    P = n.pose;
    // his hand in hers, down the pier and through the air, till both stand on the deck
    P.handR = mix2(reach(n.at!, eye, holding(t), k), [-0.5, 1.3], ramp(t, land + 0.1, land + 0.4));
    if (t > land + 0.8) n.pose = P = acts(P, t, [[land + 0.8, { handR: [-0.35, 2.3], handL: [0.5, 1.25], yaw: -0.6, head: { tilt: 0.08 } }, 0.16]]);
    beats(t, F, [[0, { eyes: 'open', mouth: 'teeth', brow: 0.7, browUp: 0.6 }], [1.35, { eyes: 'squeeze', mouth: 'O', brow: 0.4 }], [land + 0.1, { eyes: 'open', mouth: 'o', brow: 0, browUp: 1.4 }], [land + 0.8, { eyes: 'open', mouth: 'wobble', look: [-0.8, 0], browUp: 1.6 }]]);
    return n;
  }
  if (i === 2) {
    const j = JUMPS[1],
      land = j.t + j.fly + 0.06;
    n.at = boyAt(t);
    if (t < land) {
      if (t < j.t) stride(P, { ...along(RUNS[1], t), at: n.at, way: along(RUNS[1], t).way + 0.3 }, k, { gait: 'flee', eye, arms: [0, 1] });
      else Object.assign(P, blend(P, { ...P, hip: [0, 1.36], lean: 0.12, footR: [-0.55, 0.55], footL: [0.6, 0.7], kneeR: -1, kneeL: -1, toeR: 0.7, yaw: 0.6, handL: [0.85, 2.5] }, ramp(t, j.t, j.t + 0.12)));
      P.handR = reach(n.at, eye, holding(t), k);
      Object.assign(F, { eyes: 'happy', mouth: 'laugh', browUp: 1.4 });
      return n;
    }
    // and stands beside her: once more!
    const go = ramp(t, land + 0.1, land + 0.72),
      path = Math.hypot(DECK[1][0] - DECK[0][0], DECK[1][1] - DECK[0][1]);
    if (go > 0 && go < 1) stride(P, { at: n.at, way: path * go, dir: [0.9, 0.4], speed: 2.6 * Math.sin(Math.PI * go) }, k, { gait: 'walk', eye, arms: 0 });
    n.lift = 0.5 * hop(t, land + 0.75, 0.26) + 0.4 * hop(t, land + 1.05, 0.26) + 0.4 * hop(t, 4.4, 0.26);
    n.pose = acts(P, t, [
      [land + 0.05, { hip: [0, 1.05], handR: [-0.7, 1.9], handL: [0.7, 1.9] }, 0.08],
      [land + 0.7, { hip: [0, 1.28], handR: [-0.72, 2.85], handL: [0.72, 2.85], head: { tilt: 0.1 } }, 0.12],
      [land + 1.5, { handR: [-0.55, 1.2], handL: [0.55, 1.2], head: { tilt: -0.08 } }, 0.16],
      [4.35, { handR: [-0.9, 2.8], yaw: -0.5 }, 0.12],
    ]);
    if (t > 4.4) n.pose.handR[0] += 0.14 * sin(t, 2.6); // he waves to the old man
    beats(t, F, [[0, { eyes: 'happy', mouth: 'laugh', browUp: 1.4 }]]);
    return n;
  }
  if (i === 3) {
    const { land, up, turn } = comes(3, t, n, eye, [0, 1]);
    P = n.pose;
    if (t < land) P.handR = [-0.86, 2.2 + 0.09 * up];
    P.wind = t < land ? [-0.7, 0.7 + 0.16 * up, turn] : [-0.35, 0.2 + 0.06 * sin(t, 1.2), t * 1.1];
    // his friend is still on the pier
    n.pose = P = acts(P, t, [
      [land + 0.25, { handR: [-1.05, 2.2], handL: [0.4, 1.9], lean: -0.14, yaw: -0.5 }, 0.14],
      [3.42, { handR: [-0.95, 1.7], handL: [-0.5, 1.75], lean: -0.05 }, 0.12],
      [3.95, { handR: [-0.55, 1.95], handL: [0.55, 1.95], lean: 0.02, yaw: -0.3, head: { tilt: 0.08 } }, 0.16],
      [4.7, { handR: [-0.5, 1.2], handL: [0.5, 1.2], yaw: -0.6, head: { tilt: -0.06 } }, 0.2],
    ]);
    beats(t, F, [[0, { eyes: 'ring', mouth: 'O', browUp: 2 }], [land + 0.25, { eyes: 'ring', mouth: 'O', look: [-0.8, 0], browUp: 1.8 }], [3.6, { eyes: 'squeeze', mouth: 'teeth' }], [3.95, { eyes: 'happy', mouth: 'o', browUp: 1.2 }], [4.7, { eyes: 'open', mouth: 'line', look: [-0.8, 0], browUp: 1.4 }]]);
    return n;
  }
  if (i === 4) {
    const { land, turn, up } = comes(4, t, n, eye, 1);
    P = n.pose;
    if (t >= JUMPS[4].t && t < land) {
      const u = (t - JUMPS[4].t) / 0.5;
      P.handR = [-0.95, 2.5 + 0.3 * Math.sin(u * 9)];
      P.handL = [1.05, 2.55 - 0.3 * Math.sin(u * 9)]; // he rows with his arms
    }
    if (t > land)
      n.pose = P = acts(P, t, [
        [land, { hip: [0, 0.98], lean: 0.3, handR: [-0.3, 1.0], handL: [0.75, 1.55], footR: [-0.42, 0], footL: [0.36, 0] }, 0.07],
        [land + 0.42, { hip: [0, 1.26], lean: 0.05, handR: [-0.35, 1.75], handL: [0.3, 1.75], footR: [-0.2, 0], footL: [0.2, 0], head: { tilt: -0.1 } }, 0.18],
        [4.6, { handR: [-0.9, 2.6], handL: [0.46, 1.14], yaw: -0.4, head: { tilt: 0.05 } }, 0.16],
      ]);
    if (t > 4.7) n.pose.handR[0] += 0.12 * sin(t, 2.1);
    P.wind = [0, 0.2 * up, turn];
    beats(t, F, [[0, { eyes: 'ring', mouth: 'O', browUp: 2 }], [2.0, { eyes: 'ring', mouth: 'teeth', browUp: 1.8 }], [2.45, { eyes: 'squeeze', mouth: 'O', brow: 0.3 }], [land + 0.08, { eyes: 'ring', mouth: 'wobble', browUp: 2, brow: 0 }], [land + 0.5, { eyes: 'happy', mouth: 'o', browUp: 1.2 }], [4.6, { eyes: 'happy', mouth: 'smile' as any, browUp: 1 }]]);
    return n;
  }
  if (i === 5) {
    // the only one who is in no hurry: he comes along behind them and stays
    const w = along(STROLL, t);
    n.at = w.at;
    stride(P, w, k, { gait: 'walk', eye, arms: [0, 1] });
    n.pose = P = acts(P, t, [
      [-1, { bendR: 1, handR: [-0.2, 1.66] }],
      [4.55, { handR: [-0.06, 2.32], head: { tilt: 0.1, dy: 0.02 } }, 0.1],
      [4.98, { handR: [-0.3, 1.72], yaw: 0, head: { tilt: 0 } }, 0.12],
      [5.12, { yaw: -0.75, head: { tilt: -0.05 } }, 0.1],
      [5.36, { yaw: 0.75, head: { tilt: 0.05 } }, 0.1],
      [5.6, { yaw: 0.05, head: { tilt: 0.08 } }, 0.12],
    ]);
    if (t > 4.53 && t < 5.02) n.over = 'R';
    beats(t, F, [[0, { eyes: 'lid', mouth: 'line', look: [0.4, 0] }], [4.55, { eyes: 'happy', mouth: 'o', browUp: 1 }], [5.0, { eyes: 'open', mouth: 'line', look: [0, 0], browUp: 0.4 }], [5.12, { eyes: 'open', mouth: 'o', look: [-0.8, 0], browUp: 1.3 }], [5.36, { eyes: 'open', mouth: 'line', look: [0.8, 0], browUp: 1.4 }], [5.6, { eyes: 'lid', mouth: 'smirk', look: [0, 0], browUp: 0.8 }]]);
    return n;
  }
  if (i === 6) {
    n.at = aboard('mizwala', t, [0.56, 0.4]);
    n.pose = P = acts({ ...P, yaw: -0.5, handR: [-1.0, 2.5], handL: [0.55, 1.5] }, t, [
      [0.35, { handR: [-0.35, 2.15], lean: 0.08 }, 0.12],
      [0.7, { handR: [-1.05, 2.5], lean: -0.1 }, 0.12],
      [1.05, { handR: [-0.35, 2.2], lean: 0.08 }, 0.12],
      [1.45, { handR: [-1.05, 2.45], lean: -0.1 }, 0.12],
      [1.85, { handR: [-0.35, 2.2], lean: 0.06 }, 0.12],
      [2.3, { handR: [-0.4, 2.5], handL: [0.4, 2.5], hip: [0, 1.32], lean: 0, yaw: -0.2, head: { tilt: 0.08 } }, 0.14],
      [3.05, { handR: [-0.62, 2.55], handL: [0.62, 2.55], hip: [0, 1.2] }, 0.1],
      [3.75, { handR: [-0.45, 1.2], handL: [0.98, 2.35], hip: [0, 1.28], lean: 0.06, yaw: 0.35, head: { tilt: -0.06 } }, 0.16],
    ]);
    beats(t, F, [[0, { eyes: 'open', mouth: 'O', brow: 0.5, look: [-0.7, 0] }], [0.7, { eyes: 'open', mouth: 'teeth', brow: 0.5, look: [-0.7, 0] }], [1.05, { eyes: 'open', mouth: 'O', brow: 0.6, look: [-0.7, 0] }], [2.3, { eyes: 'ring', mouth: 'O', brow: 0, browUp: 1.8, look: [-0.7, 0] }], [3.6, { eyes: 'happy', mouth: 'o', browUp: 1 }], [3.95, { eyes: 'open', mouth: 'line', brow: 0.4, look: [0.5, 0] }]]);
    if (t < 2.4) F.mouth = calls(t + 0.35) ?? F.mouth;
    return n;
  }
  // the other boats
  const [name, spot] = [['green', [0.45, 3.2]], ['green', [-0.35, 2.3]], ['red', [-0.6, 3.0]]][i - 7] as [string, number[]];
  n.at = aboard(name, t, spot);
  n.pose = acts(P, t, i === 7
    ? [[0, { handR: [-0.9, 2.6], handL: [0.8, 2.4] }], [1.4, { handR: [-0.5, 1.3], handL: [1.0, 2.4], yaw: 0.4 }, 0.14], [3.2, { handR: [-0.5, 1.25], handL: [0.5, 1.25], yaw: 0.6 }, 0.16]]
    : i === 8
      ? [[0, { handR: [-0.4, 2.2], handL: [0.4, 2.2], yaw: 0.5 }], [2.2, { handR: [-0.35, 1.9], handL: [0.35, 1.9], yaw: 0.6, head: { tilt: 0.1 } }, 0.2]]
      : [[0, { handR: [-1.0, 2.5], handL: [0.5, 1.4], yaw: -0.5 }], [1.8, { handR: [-0.6, 2.2], handL: [0.5, 1.4] }, 0.14], [2.6, { handR: [-1.0, 2.5] }, 0.14], [3.6, { handR: [-0.5, 1.2] }, 0.16]]);
  shiver(n.pose, t, 0.005, i);
  Object.assign(F, i === 8 ? { eyes: 'ring', mouth: 'wobble', browUp: 1.8, look: [0.7, 0] } : { eyes: 'open', mouth: 'O', brow: 0.3, look: [i === 7 ? 0.7 : -0.7, 0] });
  return n;
}
