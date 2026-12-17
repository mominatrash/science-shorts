// ep35 · the car episode's (ep33) whole head on the ep35 bodies (Momin, Dec 17 00:57: «استخدم الرؤوس اللي كانت في حلقة السيارة، الرأس كامل
// ... وخلي الجسم والرجلين والمشي كله على زي ما هو»). The kit body, legs and walk stay; the 3D head ball, its hair and the face layer give way
// to one camera-facing card drawn with ep33's own head code (scenes/crumple/fig.ts): the soft rounded-square head with the brush ink,
// the flat glossy hair, the hats and the ep33 face. New for the girls and mum (ep33 had none): a ponytail, a bob and long hair, in the same style.
import type {Face} from '../../kit34/character/skeleton';
import {
  type Look, type Face as Face33, X, Y, S, HY, HR, OUT, headDisc, hairAndHat, face as face33, backHair, ear, headPath, gloss, grad, shade, sf,
} from '../crumple/fig';

/** what a cast style carries: the ep33 look of the head only (hair, hat, glasses, mustache, marks) and the girls' new hair */
export type Head33 = Partial<Look> & {hair33?: 'pony' | 'bob' | 'long'; ponyBand?: string};

/** the canvas spans ep33 x −0.55..0.55 m and y HY−0.45..HY+0.65 m (room for hair and hats); the card is drawn at that size */
export const H33 = {x0: -0.55, x1: 0.55, y0: HY - 0.45, y1: HY + 0.65, N: 512};
/** kit D per ep33 metre: the ep33 head's half width (HR·1.04) to the kit head radius (0.5 D) */
export const D_PER_M = 0.5 / (HR * 1.04);

const EYE: Record<string, Face33['eyes']> = {moon: 'lid', line: 'blink', chevron: 'closed', arc: 'closed', blank: 'ring', ring: 'ring'};
function toFace33(f: Face, k: number, down: number): Face33 {
  const ox = f.ox ?? {};
  let eyes: Face33['eyes'] = (ox.eyes as Face33['eyes']) ?? EYE[f.eyes as string] ?? 'open';
  if ((f.blink ?? 0) > 0.85) eyes = 'blink';
  let mouth = (ox.mouth ?? f.mouth) as string;
  if (mouth === 'talk') { const h = f.talk?.h ?? 0; mouth = h < 0.015 ? 'line' : h < 0.06 ? 'talkA' : 'talkB'; }
  if (mouth === 'wavy') mouth = 'frown';
  return {eyes, mouth: mouth as Face33['mouth'], brow: ox.brow, sweat: ox.sweat, look: ox.look, tears: ox.tears, turn: k, down};
}

/** hair that hangs behind the head (drawn before the head disc): the ponytail, the bob's sides, mum's long hair */
function hairBehind(c: CanvasRenderingContext2D, h: Head33, k: number, back: boolean) {
  const col = h.hairCol ?? '#6b4a2a';
  if (h.hair33 === 'pony') {
    // the tail swings out behind the head, on the side away from where she looks
    const s = back ? 0 : k > 0.05 ? -1 : 1, bx = s * HR * 0.72, by = HY + HR * 0.72;
    c.beginPath();
    if (back) { c.moveTo(X(-0.05), Y(HY + 0.05)); c.bezierCurveTo(X(-0.09), Y(HY - 0.15), X(-0.04), Y(HY - 0.3), X(0.0), Y(HY - 0.34)); c.bezierCurveTo(X(0.05), Y(HY - 0.28), X(0.08), Y(HY - 0.14), X(0.05), Y(HY + 0.05)); }
    else { c.moveTo(X(bx), Y(by + 0.04)); c.bezierCurveTo(X(bx + s * 0.2), Y(by + 0.06), X(bx + s * 0.24), Y(by - 0.22), X(bx + s * 0.12), Y(by - 0.36));
      c.bezierCurveTo(X(bx + s * 0.13), Y(by - 0.22), X(bx + s * 0.07), Y(by - 0.08), X(bx - s * 0.02), Y(by - 0.04)); }
    c.closePath(); sf(c, grad(c, col, shade(col, 0.7)));
    if (!back) { c.beginPath(); c.ellipse(X(bx + s * 0.035), Y(by + 0.005), S(0.026), S(0.04), s * 0.5, 0, 7); sf(c, h.ponyBand ?? '#ff4f9a', 0.012); }
  } else if (h.hair33 === 'bob' || h.hair33 === 'long') {
    // Momin, Dec 17: «حوالين راسها صندوق شعر غريب طالع زي الدقن ... خليه شعر مفروض عادي»: no block under the chin any more.
    // A cap of hair behind the crown and a soft lock down each side, hugging the head and ending in a rounded tip at the jaw (bob) or the shoulder (long).
    const long = h.hair33 === 'long', end = long ? HY - 0.2 : HY - 0.07, out = long ? HR * 1.2 : HR * 1.14;
    c.beginPath(); c.ellipse(X(0), Y(HY + 0.04), S(HR * 1.12), S(HR * 1.1), 0, Math.PI, 2 * Math.PI); c.closePath(); sf(c, grad(c, col, shade(col, 0.68)));
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(X(s * HR * 0.7), Y(HY + HR * 0.85));
      c.bezierCurveTo(X(s * HR * 1.12), Y(HY + HR * 0.75), X(s * out), Y(HY + 0.05), X(s * out), Y(end + 0.07));
      c.bezierCurveTo(X(s * out), Y(end - 0.01), X(s * HR * 0.98), Y(end - 0.03), X(s * HR * 0.88), Y(end + 0.02));   // the rounded tip
      c.lineTo(X(s * HR * 0.7), Y(end + 0.06)); c.closePath();
      sf(c, grad(c, col, shade(col, 0.68)));
    }
  }
}

/** the girls' and mum's hair over the head, in ep33's flat glossy style */
function hairFront(c: CanvasRenderingContext2D, h: Head33) {
  const col = h.hairCol ?? '#6b4a2a';
  c.beginPath();
  if (h.hair33 === 'pony') {   // pulled back, with a soft side-swept fringe
    c.moveTo(X(-HR * 1.03), Y(HY + 0.03));
    c.bezierCurveTo(X(-HR * 1.08), Y(HY + HR * 1.08), X(-0.04), Y(HY + HR * 1.2), X(0.06), Y(HY + HR * 1.12));
    c.bezierCurveTo(X(0.16), Y(HY + HR * 1.1), X(HR * 1.08), Y(HY + HR * 0.75), X(HR * 1.03), Y(HY + 0.04));
    c.bezierCurveTo(X(HR * 0.88), Y(HY + 0.12), X(HR * 0.55), Y(HY + 0.15), X(0.08), Y(HY + 0.15));
    c.bezierCurveTo(X(-0.02), Y(HY + 0.13), X(-0.1), Y(HY + 0.09), X(-HR * 0.9), Y(HY + 0.11));
  } else if (h.hair33 === 'bob') {   // straight bangs
    c.moveTo(X(-HR * 1.04), Y(HY - 0.02));
    c.bezierCurveTo(X(-HR * 1.1), Y(HY + HR * 1.12), X(HR * 1.1), Y(HY + HR * 1.12), X(HR * 1.04), Y(HY - 0.02));
    c.bezierCurveTo(X(HR * 0.92), Y(HY + 0.08), X(HR * 0.85), Y(HY + 0.12), X(HR * 0.7), Y(HY + 0.125));
    for (let i = 0; i <= 6; i++) { const x = HR * 0.7 - (i / 6) * HR * 1.4; c.lineTo(X(x), Y(HY + 0.125 + (i % 2 ? 0.008 : 0))); }
    c.bezierCurveTo(X(-HR * 0.85), Y(HY + 0.12), X(-HR * 0.92), Y(HY + 0.08), X(-HR * 1.04), Y(HY - 0.02));
  } else {   // long: parted in the middle; the length shows past the cheeks from the hair behind, so the face stays clear
    c.moveTo(X(-HR * 1.04), Y(HY + 0.02));
    c.bezierCurveTo(X(-HR * 1.1), Y(HY + HR * 1.12), X(HR * 1.1), Y(HY + HR * 1.12), X(HR * 1.04), Y(HY + 0.02));
    c.bezierCurveTo(X(HR * 0.9), Y(HY + 0.14), X(HR * 0.5), Y(HY + 0.19), X(0.01), Y(HY + 0.2));
    c.bezierCurveTo(X(-HR * 0.5), Y(HY + 0.19), X(-HR * 0.9), Y(HY + 0.14), X(-HR * 1.04), Y(HY + 0.02));
  }
  c.closePath(); sf(c, grad(c, col, shade(col, 0.7)));
  gloss(c, -0.13, HY + 0.215, 0.1, HY + 0.225, HY + 0.27);
}

/**
 * The ep33 head as a canvas: k = head turn seen from the camera (−1..1, + = toward screen-right), back = seen from behind,
 * down 0..1 = looking down (the features slide down the face).
 */
export function drawHead33(f: Face, h: Head33, k: number, back: boolean, down: number): HTMLCanvasElement {
  const {N, x0, x1, y1} = H33;
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const c = cv.getContext('2d')!;
  const sc = N / (X(x1) - X(x0));
  c.setTransform(sc, 0, 0, sc, -X(x0) * sc, -Y(y1) * sc);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const look = {shirt: '#fff', shirtDk: '#ddd', legs: '#444', ...h} as Look;
  const front = h.hair33 ? {...look, hair: 'none' as const} : look;   // hats over the girls' hair
  if (back) {
    for (const s of [-1, 1]) ear(c, s, 0.6, look);
    hairBehind(c, h, 0, false);
    headDisc(c, 0);
    backHair(c, h.hair33 ? {...look, hair: 'side'} : look);
    if (h.hair33 === 'pony') hairBehind(c, h, 0, true);
    if (look.hat && look.hat !== 'none') hairAndHat(c, {...look, hair: 'none', hat: look.hat === 'cap' ? 'boater' : look.hat, band: look.hat === 'cap' ? look.hatCol : look.band}, true);
    return cv;
  }
  const ka = Math.abs(k), f33 = toFace33(f, k, down);
  if (ka > 0.2 && look.hat !== 'cowboy' && !h.hair33) ear(c, -Math.sign(k), Math.min(1, (ka - 0.2) / 0.4), look);
  hairBehind(c, h, k, false);
  headDisc(c, k);
  c.save(); c.translate(-S(k * 0.03), 0);
  if (h.hair33) hairFront(c, h);
  hairAndHat(c, front, true, 0, 0, k);
  c.restore();
  c.save(); headPath(c); c.clip();
  c.translate(X(k * 0.12), Y(HY) + S(down * 0.07)); c.scale(1 - 0.22 * ka, 1 - 0.12 * down); c.translate(-X(0), -Y(HY));
  face33(c, f33, ka > 0.3 ? {...look, marks: look.marks?.filter((m) => m !== 'sideburns')} : look);
  c.restore();
  if (look.hat && look.hat !== 'none') { c.save(); c.translate(-S(k * 0.03), 0); hairAndHat(c, {...look, hair: 'none'}, true); c.restore(); }
  void OUT;
  return cv;
}
