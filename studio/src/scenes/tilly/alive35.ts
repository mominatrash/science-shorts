// ep35 · the "alive" layer (Momin, Dec 16 06:39: «حاسسهم رجال آليين … بفيديوهات ريكس بتحسهم جدا واقعيين وحركتهم ناعمة»).
// A pass over every finished pose, the way an animator works on top of the blocking:
//  - pose to pose, not sine waves: the head, the eyes and the weight move to a new pose, overshoot a little and hold (no endless wobble)
//  - the eyes lead: they get to the new look a beat before the head turns there
//  - breathing and weight shifts: the bean bends and the hips settle, so nobody stands like a post
//  - talking is acted: the body leans into the line, the head nods on the stressed syllables, a hand comes up with the beat
//  - follow-through: the hands trail the body's moves, so the arms drag instead of moving rigidly with the torso
//  - laughing: anticipation (a lean back), then bounces doubled over, the head thrown back
// Everything is still a pure function of the time (no state between frames). Units: D (the kit's head width).
import type {Actor} from '../bridge/actors34';
import type {Pose3, V3} from '../../kit34/character/skeleton';

const hs = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
/** quick move that settles with a small overshoot (follow-through), then holds */
const settle = (u: number) => { if (u >= 1) return 1; const c = 1.4, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; };

/** pose-to-pose noise: a new value in −1..1 every ~P seconds; moves there in `mv` seconds with a small overshoot, then holds */
export function holdNoise(t: number, seed: number, P: number, mv = 0.35): number {
  const ph = hs(seed * 3.3) * P, k = Math.floor((t + ph) / P), into = (t + ph) - k * P;
  const val = (j: number) => (hs(seed * 7.1 + j * 13.7) * 2 - 1) * (0.35 + 0.65 * hs(seed * 2.9 + j * 5.3));
  return val(k - 1) + (val(k) - val(k - 1)) * settle(cl(into / mv));
}

/** what the character is doing, 0..1 each */
export type Act = {
  talk?: number;   // speaking (envelope of the line)
  beat?: number;   // the voice's attack right now (stressed syllables)
  laugh?: number;  // laughing
  tears?: number;  // (unused here: the face has them)
  calm?: number;   // 0 = normal, 1 = very still (watchers, kids at desks)
  energy?: number; // size of the acting (1 normal)
  hands?: number;  // 0 = the hands are busy with a scripted action (pointing, pleading): no beat gestures
};

const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

export function alive(a: Actor, t: number, act: Act = {}): Actor {
  const p = a.pose, seed = (a.style as {seed?: number}).seed ?? 7, en = (act.energy ?? 1) * (1 - 0.6 * (act.calm ?? 0));
  const talk = act.talk ?? 0, beat = act.beat ?? 0, laugh = act.laugh ?? 0;
  const g = p.turn, fx = Math.sin(g), fz = Math.cos(g), rx = -Math.cos(g), rz = Math.sin(g);
  // ---- body: breath, weight shift, the lean into a line (all as spine bend + lean, so the bean curves)
  const breath = Math.sin((2 * Math.PI * t) / (3.4 + 0.8 * hs(seed)) + seed);
  const shiftP = 2.6 + 1.6 * hs(seed * 1.9), shift = (tt: number) => holdNoise(tt, seed + 11, shiftP, 0.6);
  const intoLine = talk * (0.55 + 0.45 * holdNoise(t, seed + 5, 1.1, 0.25));
  const torso = (tt: number) => {
    const s = shift(tt) * 0.13 * en;                      // weight from one leg to the other: the top of the bean drifts sideways
    const fwd = 0.2 * intoLine + 0.05 * breath * en;     // leaning into the line; breathing
    return [rx * s + fx * fwd, fz * fwd + rz * s] as [number, number];
  };
  const [bx, bz] = torso(t);
  // laugh: anticipation (lean back), then doubled over in bounces
  // (Momin, Dec 16 07:15: «ليش بيضلو ينقزو وهم بيحكو»): no fast bounces; one doubled-over pose with a slow heave
  const heave = Math.sin(t * 4.4), lb = laugh * (0.2 + 0.05 * heave - 0.3 * (1 - sm(0, 0.35, laugh)));
  const bend: [number, number] = [(p.bend?.[0] ?? 0) + bx + fx * lb, (p.bend?.[1] ?? 0) + bz + fz * lb];
  const lean: [number, number] = [(p.lean?.[0] ?? 0) + 0.4 * bx + 0.25 * fx * lb, (p.lean?.[1] ?? 0) + 0.4 * bz + 0.25 * fz * lb];
  // the hips settle: down a touch on the stressed syllables (weight) and with the breath
  const hips: V3 = [p.hips[0] - rx * 0.05 * shift(t) * en, p.hips[1] + 0.01 * breath * en, p.hips[2] - rz * 0.05 * shift(t) * en];   // the hips never hop
  // ---- head: pose to pose; faster and bigger while talking; nods on the beats; the eyes get there first
  const hP = talk > 0.3 ? 1.25 + 0.4 * hs(seed * 4.1) : 1.8 + 1.2 * hs(seed * 4.1);
  const ht = holdNoise(t, seed + 21, hP, 0.45), hl = holdNoise(t + 0.14, seed + 21, hP, 0.3);   // eyes lead by 0.14 s
  const hTilt = holdNoise(t, seed + 31, hP * 1.3, 0.5);
  const nod = talk * beat;   // beat comes in already smoothed (a slow envelope, not per syllable)
  const h = p.head ?? {};
  const head = {...h,
    turn: (h.turn ?? g) + ht * (0.22 + 0.14 * talk) * en,
    tilt: (h.tilt ?? 0) + hTilt * (0.15 + 0.06 * talk) * en - laugh * (0.22 + 0.04 * Math.sin(t * 4.4 + 0.6)),
    faceY: (h.faceY ?? 0) - 0.07 * nod + 0.02 * breath * en - 0.08 * laugh,
  };
  // ---- hands: follow-through (they trail the torso by ~0.12 s) and a beat gesture while talking
  const [lx, lz] = torso(t - 0.12), drag: V3 = [(lx - bx) * 0.9, 0, (lz - bz) * 0.9];
  const side = hs(seed * 8.3) > 0.5 ? 1 : -1, gestP = 1.4;
  const gest = (act.hands ?? 1) * talk * sm(0.15, 0.6, holdNoise(t, seed + 41, gestP, 0.22) * 0.5 + 0.5) ;
  const g3: V3 = [-rx * side * 0.12 * gest + fx * 0.2 * gest, 0.42 * gest, -rz * side * 0.12 * gest + fz * 0.2 * gest];
  const handR = add3(add3(p.handR, drag), side > 0 ? g3 : [0, 0, 0]), handL = add3(add3(p.handL, drag), side < 0 ? g3 : [0, 0, 0]);
  // laughing: a hand goes to the belly
  const belly: V3 = [p.hips[0] + fx * 0.42 - rx * 0.12, p.hips[1] + 0.55, p.hips[2] + fz * 0.42 - rz * 0.12];
  const hL2: V3 = laugh > 0 ? [handL[0] + (belly[0] - handL[0]) * laugh, handL[1] + (belly[1] - handL[1]) * laugh, handL[2] + (belly[2] - handL[2]) * laugh] : handL;
  // ---- eyes: dart with the head (lead), unless the face already looks somewhere
  const ox = p.face.ox ? {...p.face.ox, look: (p.face.ox.look ?? 0) + 0.9 * hl * en * (1 - laugh)} : p.face.ox;
  const pose: Pose3 = {...p, hips, bend, lean, head, handR, handL: hL2, face: {...p.face, ox}};
  return {...a, pose};
}
