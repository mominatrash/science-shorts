import * as THREE from 'three';
import { Pose2, REST2, Arm2, Eyes2, Mouth2 } from './Char2D';
import { seg, easeInOut, lerp, clamp } from '../timeline';

const A = (a1: number, a2: number, glove = 0): Arm2 => ({ a1, a2, glove });
const P = (o: Partial<Pose2>): Pose2 => ({ ...REST2, ...o });

// L = screen-left arm, R = screen-right arm. Angles from straight down, + = outward.
const POSES: Record<string, Pose2> = {
  walk: P({ L: A(0.3, -1.85), R: A(0.2, 2.2), scarfHold: 0, scarfFly: 1, run: 1 }),
  whoa: P({ L: A(1.25, 2.95), R: A(1.25, 2.95), scarfHold: 1 }),
  these: P({ L: A(0.6, 1.0), R: A(0.55, 0.35), scarfHold: 1 }),
  snap: P({ L: A(2.2, 3.05), R: A(0.3, 0.2), scarfHold: 0 }),
  wave: P({ L: A(2.45, 2.9), R: A(0.3, 0.15) }),
  rest: P({ L: A(0.18, 0.1), R: A(0.18, 0.1) }),
  shrug: P({ L: A(0.9, 1.9), R: A(0.9, 1.9), tilt: 0.05 }),
  present: P({ L: A(1.0, 1.65), R: A(0.2, 0.12), tilt: -0.04 }),
  talk: P({ L: A(0.3, 0.6), R: A(0.25, 0.5) }),
  point: P({ L: A(0.18, 0.1), R: A(1.3, 1.45), tilt: -0.06 }),
  hip: P({ L: A(0.18, 0.08), R: A(0.85, -0.6) }),
  shock: P({ L: A(0.7, 1.3), R: A(0.7, 1.3), lean: -0.03 }),
  armsUp: P({ L: A(2.6, 2.75), R: A(2.6, 2.75) }),
  stand: P({ L: A(0.2, 0.12), R: A(0.25, 0.15) }),
  hip2: P({ L: A(0.16, 0.08), R: A(0.16, 0.08) }),
  spin: P({ L: A(1.5, 1.6), R: A(1.5, 1.6) }),
};

const TRACK: [number, string, number][] = [
  [0, 'walk', 0], [0.95, 'whoa', 0.08], [1.13, 'these', 0.14], [1.55, 'snap', 0.14], [1.92, 'wave', 0.2], [2.45, 'rest', 0.25],
  [2.95, 'shrug', 0.22], [3.85, 'present', 0.22], [4.4, 'talk', 0.25], [4.98, 'point', 0.14], [5.55, 'hip', 0.25],
  [6.22, 'shock', 0.1], [6.85, 'armsUp', 0.15], [7.3, 'stand', 0.3], [8.4, 'snap', 0.12], [8.9, 'hip2', 0.2], [9.25, 'spin', 0.15], [9.55, 'armsUp', 0.15], [9.82, 'spin', 0.12],
];

const mixA = (a: Arm2, b: Arm2, k: number): Arm2 => ({ a1: lerp(a.a1, b.a1, k), a2: lerp(a.a2, b.a2, k), glove: lerp(a.glove ?? 0, b.glove ?? 0, k) });
function mixPose(a: Pose2, b: Pose2, k: number): Pose2 {
  const o: any = {};
  for (const key of Object.keys(a) as (keyof Pose2)[]) {
    const va = a[key] as any, vb = b[key] as any;
    o[key] = typeof va === 'number' ? lerp(va, vb, k) : mixA(va, vb, k);
  }
  return o;
}

export function heroPose(t: number): Pose2 {
  let i = 0;
  while (i < TRACK.length - 1 && TRACK[i + 1][0] <= t) i++;
  const [t0, name, bl] = TRACK[i];
  const prev = i > 0 ? POSES[TRACK[i - 1][1]] : POSES[name];
  const k = bl > 0 ? easeInOut(seg(t, t0, t0 + bl)) : 1;
  const p = mixPose(prev, POSES[name], k);
  p.L = { ...p.L }; p.R = { ...p.R };
  p.scarfHold = k < 0.5 ? prev.scarfHold : POSES[name].scarfHold;
  // walk cycle (starts mid-stride)
  const wa = 1 - seg(t, 0.85, 1.1);
  if (wa > 0) {
    // measured from the reference: ~1.45 strides/s, screen-left foot up at frame 2
    const ph = t * Math.PI * 2 * 1.45 + Math.PI * 0.283;
    const s = Math.sin(ph);
    p.liftL = Math.pow(Math.max(0, s), 0.8) * wa; p.liftR = Math.pow(Math.max(0, -s), 0.8) * wa;
    p.legL = -0.05 * s * wa; p.legR = -0.05 * s * wa;
    p.bob = Math.abs(Math.cos(ph)) * 0.03 * wa;
    p.run = wa;
    // folded arms bob a little with the stride
    p.L.a1 += s * 0.08 * wa; p.L.a2 += s * 0.12 * wa;
    p.R.a2 += -s * 0.15 * wa;
  }
  const hop = seg(t, 0.94, 1.12);
  if (hop > 0 && hop < 1) p.bob += Math.sin(hop * Math.PI) * 0.06;
  const st = seg(t, 1.1, 1.4);
  if (st > 0 && st < 1) p.squash *= 1 - Math.sin(st * Math.PI) * 0.035;
  p.squash *= 1 + Math.sin(t * 3.4) * 0.008;
  for (const ts of [1.68, 8.53]) {
    const q = seg(t, ts - 0.04, ts + 0.12);
    if (q > 0 && q < 1) p.L.a2 += Math.sin(q * Math.PI) * 0.3;
  }
  // running away at the end (back view): full stride
  if (t > 9.58) {
    const ph = t * Math.PI * 2 * 2.2;
    const s2 = Math.sin(ph);
    p.liftL = Math.pow(Math.max(0, s2), 0.8); p.liftR = Math.pow(Math.max(0, -s2), 0.8);
    p.bob += Math.abs(Math.cos(ph)) * 0.04;
    p.run = 1;
  }
  return p;
}

// horizontal flip factor for the 2D spin
// 2D spin: turn away (back view) then whip round again
export const heroTurn = (t: number) => {
  const a = easeInOut(seg(t, 9.48, 9.62)) * Math.PI + easeInOut(seg(t, 9.77, 9.87)) * Math.PI;
  return a;
};
export const heroFlip = (t: number) => Math.cos(heroTurn(t));
export const heroBack = (t: number) => Math.cos(heroTurn(t)) < 0;

type F = [number, Eyes2, Mouth2 | 'speak', Mouth2?];
const FACE: F[] = [
  [0, 'angry', 'line'], [0.13, 'angry', 'speak', 'o'], [0.88, 'angry', 'line'], [0.95, 'shock', 'o'], [1.32, 'smug', 'grin'],
  [1.72, 'happy', 'open'], [2.42, 'shock', 'o'], [2.62, 'smug', 'speak', 'grin'], [3.85, 'happy', 'smile'], [4.15, 'happy', 'speak', 'open'],
  [4.62, 'stern', 'speak', 'o'], [5.42, 'smug', 'grin'], [6.25, 'shock', 'O'], [6.6, 'happy', 'smile'], [7.6, 'smug', 'smile'],
  [8.45, 'happy', 'grin'], [8.9, 'smug', 'smile'], [9.25, 'happy', 'open'], [9.8, 'shock', 'O'],
];

export function heroFace(t: number): { eyes: Eyes2; mouth: Mouth2 } {
  let i = 0;
  while (i < FACE.length - 1 && FACE[i + 1][0] <= t) i++;
  let [, eyes, m, alt] = FACE[i];
  // blinks
  for (const b of [2.85, 3.55, 4.95, 6.05, 7.45, 9.12]) if (t > b && t < b + 0.1 && eyes !== 'happy' && eyes !== 'shock') eyes = 'closed';
  if (m !== 'speak') return { eyes, mouth: m };
  // syllable-ish mouth shapes
  const ph = Math.floor(t * 11);
  const seqAngry: Mouth2[] = ['wide', 'line', 'wideS', 'wide', 'line', 'o', 'wideS', 'line'];
  const seqHappy: Mouth2[] = [alt as Mouth2, 'wideS', alt as Mouth2, 'line', 'wide', 'smile'];
  const seq = eyes === 'angry' || eyes === 'stern' ? seqAngry : seqHappy;
  const mm = seq[(ph * 5 + 3) % seq.length];
  return { eyes, mouth: eyes === 'smug' && mm === 'line' ? 'smile' : mm };
}

export function heroWind(t: number): THREE.Vector3 {
  const keys: [number, [number, number, number]][] = [
    [0, [0.3, 0.05, 0]], [1.4, [0.35, 0.05, 0]], [1.62, [0.8, 0.2, 0]], [1.78, [-1.5, 0.35, 0]], [2.4, [-1.3, 0.25, 0]],
    [2.65, [0.05, 0, 0]], [9.3, [0.05, 0, 0]], [9.5, [0.9, 0.3, 0]], [9.85, [-1.5, 0.35, 0]], [10.1, [-1.6, 0.4, 0]],
  ];
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const k = b[0] > a[0] ? easeInOut(clamp((t - a[0]) / (b[0] - a[0]))) : 1;
  return new THREE.Vector3(...a[1]).lerp(new THREE.Vector3(...b[1]), k);
}
