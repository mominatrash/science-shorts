// ep34's own copy of crumple/fig.ts (the shared file stays as it is for the other episodes). The one change:
// a pose with `gait` draws each leg as a thigh and a shin through a real knee, with the feet where the walk puts them
// (the cartoon kit's walk, sheet §11), instead of the old swing on a sine.
// Rick's Clips–style flat figures, drawn on a canvas every frame:
// oversized round pale head with a heavy dark contour, bean torso, stick limbs, ball hands.
// Characters differ by hair/hat and one garment colour; faces share one small vocabulary.

export const PPM = 480; // canvas pixels per metre
export const CW = 1.5, CH = 2.5; // card size (m)
const OUT = '#321D26'; // the kit's aubergine ink (sheet §3), never black
const HAND = '#2E1415'; // the kit's hand ball (sheet §5)
const LW = 0.022; // contour (≈4.5 % of head width)
const LW_FACE = 0.014;
export const HEAD = '#f8f5ef';
const HEAD_SH = '#e6dfd6';

type Ctx = CanvasRenderingContext2D;
const X = (x: number) => (x + CW / 2) * PPM;
const Y = (y: number) => (CH - 0.05 - y) * PPM;
const S = (v: number) => v * PPM;

export type Look = {
  shirt: string; shirtDk: string; legs: string; shoe?: string;
  hair?: 'side' | 'bald' | 'pomp' | 'none'; hairCol?: string;
  hat?: 'none' | 'fedora' | 'boater' | 'cap' | 'cowboy' | 'shako' | 'helmet'; hatCol?: string; band?: string;
  /** open leather vest over the shirt (a wide stripe of shirt shows down the middle) */
  vest?: string; vestDk?: string;
  /** a wheat straw chewed in the mouth corner */
  straw?: boolean;
  glasses?: boolean; tie?: string; mustache?: string;
  jacket?: string; jacketDk?: string; pocket?: boolean; suspenders?: string; pencilEar?: boolean;
  sleeves?: 'short' | 'long';
  /** cloth print over the whole bean (the reference suits are pinstriped, shirts plaid, overalls denim) */
  pattern?: 'pin' | 'plaid' | 'denim' | 'coat';
  /** mustache shape (colour is `mustache`) */
  stache?: 'walrus' | 'pencil' | 'handlebar' | 'chevron' | 'toothbrush' | 'bushy';
  /** small face details that make extras read as different people */
  marks?: ('freckles' | 'mole' | 'blush' | 'bags' | 'wrinkles' | 'stubble' | 'scar' | 'bigbrows' | 'nose' | 'sideburns')[];
};
export type Eyes = 'lid' | 'open' | 'ring' | 'closed' | 'angry' | 'smug' | 'down' | 'blink';
export type Mouth = 'line' | 'smile' | 'grin' | 'teeth' | 'o' | 'talkA' | 'talkB' | 'frown' | 'smirk' | 'laugh';
/** turn: head turn, -1..1 (+ = toward screen-right); by default it follows look, so a figure looking aside turns its head */
export type Face = { eyes: Eyes; mouth: Mouth; brow?: number; sweat?: number; look?: number; tears?: number; turn?: number;
  /** anger (Rick's railroad boss): rage 0..1 fills the face with violet from the chin up; steam = seconds since the steam started */
  rage?: number; steam?: number;
  /** looking down 0..1 (eyeing the car's body): the features slide down the face and flatten a little */
  down?: number };
export const headTurn = (f: Face) => Math.max(-1, Math.min(1, f.turn ?? (f.look ?? 0) * 0.6));
export type Arm = { a1: number; a2: number }; // a1: upper arm from straight down (+ = outward), a2: forearm bend (+ = up/inward)
export type Prop = 'mug' | 'case' | 'roll' | 'pencil' | 'camera';
/**
 * walk: gait phase in radians (legs scissor, small head bob); stride 0..1 fades the gait in/out.
 * hatLift / hatRot: the hat leaves the head (metres / radians). propL / propR: something held, drawn in the figure style.
 */
export type Pose = {
  L: Arm; R: Arm; lean: number; bob: number; tilt: number; stance: number; stepL?: number; stepR?: number; squash?: number;
  walk?: number; stride?: number; hatLift?: number; hatRot?: number; propL?: Prop; propR?: Prop;
  /** body side-on: -1..1 (+ = facing screen-right, 1 = full profile): narrower bean, front details slide over, back arm behind */
  side?: number;
  /** seen from behind: no face, the hair covers the back of the head, both ears, plain back of the jacket */
  back?: boolean;
  /** half-kneel 0..1 (Rick's crouch by a wheel): the body drops, the front leg folds with the foot planted ahead,
   *  the back knee goes down to the ground with the toes curled under. Use with side for the profile look. */
  kneel?: number;
  /** sitting 0..1, seen from the front (ep34: a kid on a swing): the body drops to the seat, the thighs come at the viewer, the shins hang down */
  sit?: number;
  /** seated legs: + straighten forward, - tuck under the seat */
  kick?: number;
  /** natural walk (ep34): each foot's place in card metres from the hips' centre line (x: + = screen-right, y: lift off the
   *  ground) and toe pitch, by leg (L = the screen-left leg, s = -1); dir = which way the knees point (+1 screen-right) */
  gait?: {L: [number, number, number]; R: [number, number, number]; dir: number};
};
const KNEEL_DROP = 0.5;
/** the body's vertical offset: its bob plus the kneel drop */
const SIT_DROP = 0.36;
export const bobOf = (p: Pose) => p.bob - KNEEL_DROP * (p.kneel ?? 0) - SIT_DROP * (p.sit ?? 0);
export const REST: Pose = { L: { a1: 0.18, a2: 0.1 }, R: { a1: 0.18, a2: 0.1 }, lean: 0, bob: 0, tilt: 0, stance: 0 };

// figure geometry (metres, feet at y = 0)
const HY = 1.36, HR = 0.255; // head centre / radius
const SHY = 1.02, SHX = 0.135; // shoulders
const UA = 0.23, FA = 0.22; // arm segments
const HIPY = 0.5;
/** the upper body is drawn LIFT higher than the legs' old hip. ep34 follows the kit's sheet (§1, §4): legs 1.3 head widths,
 *  the whole figure about 3.5 heads tall (the crumple figure's 0.32 gave 1.65 and 3.8, a spider's legs) */
export const LIFT = 0.15;
/** card height of a seated hip (the swing kid is placed by it) */
export const SEAT_HIP = 0.5 + LIFT + 0.02 - 0.36;
const TORSO_X = 0.8; // the torso is narrower than the head

function sf(c: Ctx, fill: string | CanvasGradient, lw = LW) {
  c.fillStyle = fill; c.fill();
  c.lineWidth = S(lw); c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
}
function grad(c: Ctx, a: string, b: string, x0 = -0.22, x1 = 0.24) {
  const g = c.createLinearGradient(X(x0), 0, X(x1), 0); g.addColorStop(0, a); g.addColorStop(1, b); return g;
}

/** hand position (card metres) of an arm; side -1 = screen-left */
export function handAt(side: 1 | -1, a: Arm, p: Pose = REST) {
  const sb = Math.abs(p.side ?? 0), sx = side * SHX * (1 - 0.85 * sb) + 0.06 * (p.side ?? 0), sy = SHY + LIFT + bobOf(p);
  const ex = sx + side * Math.sin(a.a1) * UA, ey = sy - Math.cos(a.a1) * UA;
  const ang = a.a1 + a.a2;
  return { ex, ey, hx: ex + side * Math.sin(ang) * FA, hy: ey - Math.cos(ang) * FA, sx, sy };
}

function arm(c: Ctx, side: 1 | -1, a: Arm, p: Pose, look: Look) {
  const hw = handAt(side, a, p);
  const h = {...hw, sy: hw.sy - LIFT, ey: hw.ey - LIFT, hy: hw.hy - LIFT};
  c.beginPath(); c.moveTo(X(h.sx), Y(h.sy)); c.lineTo(X(h.ex), Y(h.ey)); c.lineTo(X(h.hx), Y(h.hy));
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = OUT; c.lineWidth = S(0.026); c.stroke();
  // the reference arms are bare dark sticks straight out of the body, ending in a small dark knob (no sleeve, no white mitt)
  const pr = side < 0 ? p.propL : p.propR;
  if (pr) drawProp(c, pr, h.hx, h.hy, side);
  c.beginPath(); c.arc(X(h.hx), Y(h.hy), S(0.04), 0, 7); c.fillStyle = HAND; c.fill(); // ball of 0.16 head widths (sheet §5)
}

/** things a figure carries are drawn like the figure: flat fill + dark contour */
function drawProp(c: Ctx, kind: Prop, hx: number, hy: number, side: 1 | -1) {
  c.save(); c.lineJoin = 'round';
  if (kind === 'mug') {
    const x = hx + side * 0.045, y = hy - 0.02;
    c.beginPath(); c.arc(X(x + side * 0.05), Y(y + 0.02), S(0.028), -1.6, 1.6); c.lineWidth = S(0.03); c.strokeStyle = OUT; c.stroke();
    c.lineWidth = S(0.012); c.strokeStyle = '#f4efe4'; c.stroke();
    c.beginPath(); c.rect(X(x - 0.045), Y(y + 0.07), S(0.09), S(0.1)); sf(c, grad(c, '#f7f2e8', '#d8d0c2', x - 0.05, x + 0.05), 0.014);
    c.fillStyle = '#c8392c'; c.fillRect(X(x - 0.045), Y(y + 0.035), S(0.09), S(0.018));
    c.fillStyle = '#5a3a22'; c.beginPath(); c.ellipse(X(x), Y(y + 0.07), S(0.04), S(0.008), 0, 0, 7); c.fill();
  } else if (kind === 'case') {
    const x = hx, y = hy - 0.05;
    c.beginPath(); c.moveTo(X(x - 0.035), Y(y + 0.02)); c.lineTo(X(x - 0.035), Y(y + 0.05)); c.lineTo(X(x + 0.035), Y(y + 0.05)); c.lineTo(X(x + 0.035), Y(y + 0.02));
    c.lineWidth = S(0.016); c.strokeStyle = OUT; c.stroke();
    c.beginPath(); c.roundRect(X(x - 0.14), Y(y + 0.02), S(0.28), S(0.2), S(0.02)); sf(c, grad(c, '#8a5a32', '#5e3a1e', x - 0.14, x + 0.14), 0.015);
    c.fillStyle = '#d9b45a'; for (const dx of [-0.08, 0.08]) c.fillRect(X(x + dx - 0.015), Y(y + 0.0), S(0.03), S(0.03));
    c.strokeStyle = 'rgba(30,18,12,0.5)'; c.lineWidth = S(0.006); c.beginPath(); c.moveTo(X(x - 0.13), Y(y - 0.05)); c.lineTo(X(x + 0.13), Y(y - 0.05)); c.stroke();
  } else if (kind === 'roll') {
    c.save(); c.translate(X(hx), Y(hy)); c.rotate(side * 0.5);
    c.beginPath(); c.roundRect(S(-0.035), S(-0.2), S(0.07), S(0.4), S(0.03)); sf(c, grad(c, '#cfe0f2', '#8fb0d8', -0.035, 0.035), 0.013);
    c.beginPath(); c.ellipse(0, S(-0.2), S(0.035), S(0.012), 0, 0, 7); sf(c, '#e8f0fa', 0.01);
    c.restore();
  } else if (kind === 'camera') {
    // press camera: dark body, big lens toward the viewer, flash bulb on top
    const x = hx - side * 0.06, y = hy + 0.02;
    c.beginPath(); c.roundRect(X(x - 0.11), Y(y + 0.08), S(0.22), S(0.15), S(0.02)); sf(c, grad(c, '#3a3a42', '#16161c', x - 0.11, x + 0.11), 0.012);
    c.beginPath(); c.arc(X(x), Y(y), S(0.055), 0, 7); sf(c, '#2a2a30', 0.012);
    c.beginPath(); c.arc(X(x), Y(y), S(0.032), 0, 7); c.fillStyle = '#5a7a9a'; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(X(x - 0.012), Y(y + 0.012), S(0.01), 0, 7); c.fill();
    c.beginPath(); c.rect(X(x + 0.03), Y(y + 0.14), S(0.05), S(0.06)); sf(c, '#c9ccd2', 0.01);
    c.beginPath(); c.arc(X(x + 0.055), Y(y + 0.175), S(0.04), Math.PI, 0); sf(c, '#f4f4f0', 0.01);
  } else if (kind === 'pencil') {
    c.save(); c.translate(X(hx), Y(hy)); c.rotate(side * -0.9);
    c.beginPath(); c.rect(S(-0.012), S(-0.17), S(0.024), S(0.2)); sf(c, '#e9b93a', 0.008);
    c.beginPath(); c.moveTo(S(-0.012), S(0.03)); c.lineTo(0, S(0.07)); c.lineTo(S(0.012), S(0.03)); c.closePath(); sf(c, '#e8cfa6', 0.008);
    c.restore();
  }
  c.restore();
}

function legs(c: Ctx, p: Pose, look: Look) {
  for (const s of [-1, 1] as const) {
    const st = p.stride ?? 0, ph = (p.walk ?? 0) + (s < 0 ? 0 : Math.PI);
    const swing = st * Math.sin(ph) * 0.14, gaitLift = st * Math.max(0, Math.cos(ph)) * 0.08;
    const lift = (s < 0 ? p.stepL ?? 0 : p.stepR ?? 0) + gaitLift;
    const sd = p.side ?? 0, sb = Math.abs(sd);
    const fx = s * (0.075 + p.stance * 0.05) * (1 - 0.45 * st) * (1 - 0.55 * sb) + swing + (s < 0 ? -0.01 : 0.004);
    const fy = 0.012 + lift + (s < 0 ? 0.01 : 0);
    const kq = p.kneel ?? 0;
    const hx0 = s * 0.06 * (1 - 0.6 * sb), hy0 = HIPY + LIFT + 0.02 + p.bob;
    const kn = Math.max(0, lift - gaitLift);
    let footX = fx, footY = fy, footRot = s * -0.06 * (1 - sb);
    c.beginPath();
    const sq = p.sit ?? 0;
    const gt = p.gait;
    if (gt && sq <= 0 && kq <= 0) {
      // thigh and shin of equal length through a knee found by two-bone IK. Side-on the knee points the way he walks;
      // from the front it bends a little outward, as a knee coming at the viewer reads in a flat drawing.
      const g = s < 0 ? gt.L : gt.R;
      const base = s * (0.075 + p.stance * 0.05) * (1 - 0.55 * sb);
      footX = base + g[0]; footY = 0.012 + g[1];
      const hx = hx0, hy = hy0, ankleY = footY + 0.04;
      const T = (HIPY + LIFT + 0.02 - 0.052) * 0.57;
      let dx = footX - hx, dy = ankleY - hy, d = Math.hypot(dx, dy);
      const dmax = 2 * T * 0.995;
      if (d > dmax) { const k = dmax / d; dx *= k; dy *= k; d = dmax; footX = hx + dx; footY = hy + dy - 0.04; }
      const h = Math.sqrt(Math.max(0, T * T - (d / 2) * (d / 2)));
      let px = -dy / d, py = dx / d; // a perpendicular to the hip-ankle line
      const want = gt.dir * sb + s * 0.35 * (1 - sb);
      if (px * want < 0) { px = -px; py = -py; }
      // the knee bends toward where he walks; from the front that bend points at the viewer and almost vanishes in the drawing
      const hv = h * (0.18 + 0.82 * sb);
      const kx = hx + dx / 2 + px * hv, ky = hy + dy / 2 + py * hv;
      // a curve that passes through the knee: soft, never a hard corner
      c.moveTo(X(hx), Y(hy));
      c.quadraticCurveTo(X(2 * kx - (2 * hx + dx) / 2), Y(2 * ky - (2 * hy + dy) / 2), X(hx + dx), Y(hy + dy));
      footRot = (sb > 0.3 ? gt.dir * g[2] : 0) + s * -0.06 * (1 - sb);
    } else if (sq > 0 && kq <= 0) {
      // seated on a board like a real child: the thigh rests forward along the seat, the knee bends and the shin hangs down
      // a little in front of it. Side-on (sb -> 1) the thigh reads at full length; from the front it foreshortens.
      // kick (-1..1): legs straighten out forward on the forward swing, tuck back under the seat on the back swing.
      const hy = hy0 - SIT_DROP * sq, dS = sd >= 0 ? 1 : -1, kk = p.kick ?? 0;
      const far = sb > 0.3 && s === -dS ? -1 : 1; // the far leg sits a touch higher and behind
      const thL = 0.34 * sb + 0.05 * (1 - sb), thUp = 0.02 * Math.max(0, kk);
      const kx = dS * thL * sb + s * 0.11 * (1 - sb) + (far < 0 ? -dS * 0.03 : 0), ky = hy - 0.012 + thUp + (far < 0 ? 0.012 : 0);
      const a = (0.24 + 0.32 * Math.max(0, kk) - 0.36 * Math.max(0, -kk)) * sb, shin = 0.36 * sq;
      footX = kx + dS * Math.sin(a) * shin + swing * 0.5; footY = Math.max(0.012, ky - Math.cos(a) * shin);
      footRot = sb > 0.3 ? dS * (0.15 + a * 0.6) : s * -0.1;
      const hx = hx0 * (1 - sb) - dS * 0.06 * sb;
      c.moveTo(X(hx), Y(hy)); c.quadraticCurveTo(X((hx + kx) / 2), Y(Math.max(hy, ky) + 0.012), X(kx), Y(ky));
      c.lineTo(X(footX), Y(footY + 0.03)); // a clear knee: the round line join keeps it soft, not a sharp corner
    } else if (kq <= 0) {
      c.moveTo(X(hx0), Y(hy0)); c.quadraticCurveTo(X(s * (0.075 + kn * 1.6) + swing * 0.4), Y(0.42 + gaitLift * 0.6 + kn * 1.5), X(fx + s * kn * 0.3), Y(fy + 0.04));
    } else {
      // half-kneel: the leg on the facing side is the front one (thigh level, shin upright, foot flat ahead),
      // the other knee rests on the ground behind with the foot back and the toes under
      const dir = sd >= 0 ? 1 : -1, front = s === dir;
      const hy1 = hy0 - KNEEL_DROP;
      // knees bend in a soft curve, never a right angle: the front shin leans a little forward, the thigh rises to the hip
      const k1: [number, number] = front ? [dir * 0.28, 0.23] : [-dir * 0.09, 0.055];
      const f1: [number, number] = front ? [dir * 0.33, 0.022] : [-dir * 0.33, 0.04];
      const L = (a: number, b: number) => a + (b - a) * kq;
      const hx = L(hx0, s * 0.03), hy = L(hy0, hy1);
      const kx = L(fx * 0.6 + hx0 * 0.4, k1[0]), ky = L((hy0 + fy) / 2, k1[1]);
      footX = L(fx, f1[0]); footY = L(fy, f1[1]);
      footRot = L(footRot, front ? 0 : dir * 0.9);
      const fy2 = footY + 0.04 * (1 - kq) + 0.02 * kq;
      c.moveTo(X(hx), Y(hy)); c.arcTo(X(kx), Y(ky), X(footX), Y(fy2), S(0.07 * kq + 0.3 * (1 - kq))); c.lineTo(X(footX), Y(fy2));
    }
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = OUT; c.lineWidth = S(0.032); c.stroke();
    // foot (sheet §4): the leg stroke ends in a short hook bent forward, the same ink, a touch thicker like a flat shoe.
    // Side-on it points where he faces; from the front it is short and turns a little outward.
    const fdir = sb > 0.3 ? (sd >= 0 ? 1 : -1) : s;
    const fl = 0.1 * (0.4 + 0.6 * sb);
    c.save(); c.translate(X(footX), Y(footY + 0.04)); c.rotate(footRot);
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(S(fdir * 0.004), S(0.04), S(fdir * fl), S(0.036));
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = OUT; c.lineWidth = S(0.038); c.stroke();
    c.restore();
  }
}

function beanPath(c: Ctx, w = 1) {
  c.beginPath();
  c.moveTo(X(-0.15 * w), Y(SHY + 0.03));
  c.bezierCurveTo(X(-0.21 * w), Y(0.95), X(-0.235 * w), Y(0.72), X(-0.22 * w), Y(0.56));
  c.bezierCurveTo(X(-0.205 * w), Y(0.45), X(-0.1), Y(0.43), X(0), Y(0.43));
  c.bezierCurveTo(X(0.1), Y(0.43), X(0.205 * w), Y(0.45), X(0.22 * w), Y(0.56));
  c.bezierCurveTo(X(0.235 * w), Y(0.72), X(0.21 * w), Y(0.95), X(0.15 * w), Y(SHY + 0.03));
  c.quadraticCurveTo(X(0), Y(SHY + 0.085), X(-0.15 * w), Y(SHY + 0.03));
  c.closePath();
}

/** cloth print, seams and pocket flaps over the bean (clipped by the caller) */
function cloth(c: Ctx, look: Look) {
  const pat = look.pattern;
  c.save();
  if (pat === 'pin') {
    c.strokeStyle = 'rgba(235,235,245,0.42)'; c.lineWidth = S(0.004);
    for (let x = -0.3; x < 0.3; x += 0.028) { c.beginPath(); c.moveTo(X(x), Y(1.2)); c.lineTo(X(x * 0.96), Y(0.4)); c.stroke(); }
  } else if (pat === 'plaid') {
    c.fillStyle = 'rgba(255,255,255,0.16)';
    for (let x = -0.3; x < 0.3; x += 0.07) c.fillRect(X(x), Y(1.2), S(0.02), S(0.8));
    for (let y = 0.42; y < 1.2; y += 0.07) c.fillRect(X(-0.3), Y(y), S(0.6), S(0.02));
    c.strokeStyle = 'rgba(20,30,40,0.35)'; c.lineWidth = S(0.004);
    for (let x = -0.3; x < 0.3; x += 0.07) { c.beginPath(); c.moveTo(X(x + 0.035), Y(1.2)); c.lineTo(X(x + 0.035), Y(0.4)); c.stroke(); }
    for (let y = 0.42; y < 1.2; y += 0.07) { c.beginPath(); c.moveTo(X(-0.3), Y(y + 0.035)); c.lineTo(X(0.3), Y(y + 0.035)); c.stroke(); }
  } else if (pat === 'denim') {
    c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = S(0.003);
    for (let x = -0.5; x < 0.5; x += 0.012) { c.beginPath(); c.moveTo(X(x), Y(1.2)); c.lineTo(X(x + 0.3), Y(0.4)); c.stroke(); }
    c.setLineDash([S(0.012), S(0.01)]); c.strokeStyle = 'rgba(230,190,90,0.75)'; c.lineWidth = S(0.005);
    for (const s of [-1, 1]) { c.beginPath(); c.rect(X(s > 0 ? 0.05 : -0.15), Y(0.98), S(0.1), S(0.09)); c.stroke(); }
    c.beginPath(); c.moveTo(X(-0.012), Y(1.1)); c.lineTo(X(-0.012), Y(0.42)); c.stroke();
    c.setLineDash([]);
  } else if (pat === 'coat') {
    // lab coat: vertical placket, two hip pockets, soft folds
    c.strokeStyle = 'rgba(60,70,90,0.45)'; c.lineWidth = S(0.006);
    c.beginPath(); c.moveTo(X(0.01), Y(1.08)); c.lineTo(X(0.0), Y(0.42)); c.stroke();
    for (const s of [-1, 1]) { c.beginPath(); c.rect(X(s > 0 ? 0.05 : -0.16), Y(0.68), S(0.11), S(0.09)); c.stroke(); }
    c.strokeStyle = 'rgba(120,140,170,0.25)'; c.lineWidth = S(0.012);
    for (const x of [-0.12, 0.1]) { c.beginPath(); c.moveTo(X(x), Y(1.0)); c.quadraticCurveTo(X(x + 0.02), Y(0.7), X(x - 0.01), Y(0.45)); c.stroke(); }
  }
  if (look.jacket) {
    // jacket front edge, flap pockets and buttons
    c.strokeStyle = 'rgba(10,8,12,0.55)'; c.lineWidth = S(0.006);
    c.beginPath(); c.moveTo(X(0.0), Y(0.8)); c.lineTo(X(0.0), Y(0.42)); c.stroke();
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.06), Y(0.62)); c.lineTo(X(s * 0.17), Y(0.62)); c.stroke(); }
  }
  c.restore();
}
/** soft cylindrical shading: a light band on the key side, a cool shadow on the far side, a hem line */
function shadeBean(c: Ctx) {
  const g = c.createLinearGradient(X(-0.24), 0, X(0.24), 0);
  g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.22, 'rgba(255,255,255,0.22)'); g.addColorStop(0.42, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.75, 'rgba(20,24,48,0.12)'); g.addColorStop(1, 'rgba(20,24,48,0.4)');
  c.fillStyle = g; c.fillRect(X(-0.3), Y(1.25), S(0.6), S(0.9));
  const v = c.createLinearGradient(0, Y(0.62), 0, Y(0.42));
  v.addColorStop(0, 'rgba(20,24,48,0)'); v.addColorStop(1, 'rgba(20,24,48,0.25)');
  c.fillStyle = v; c.fillRect(X(-0.3), Y(0.62), S(0.6), S(0.21));
}

function torso(c: Ctx, look: Look, dx = 0, back = false) {
  if (back) { torsoBack(c, look); return; }
  beanPath(c);
  const body = look.jacket ?? look.shirt, bodyDk = look.jacketDk ?? look.shirtDk;
  sf(c, grad(c, body, bodyDk));
  c.save(); beanPath(c); c.clip();
  c.save(); c.translate(S(dx), 0);
  cloth(c, look);
  if (look.vest) {
    // open vest: two leather panels, shirt showing between them, a stitched edge and a lapel fold
    const vk = look.vestDk ?? shade(look.vest, 0.7);
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(X(s * 0.3), Y(1.2)); c.lineTo(X(s * 0.085), Y(1.12)); c.lineTo(X(s * 0.06), Y(0.86));
      c.quadraticCurveTo(X(s * 0.055), Y(0.6), X(s * 0.08), Y(0.38)); c.lineTo(X(s * 0.3), Y(0.38)); c.closePath();
      c.fillStyle = grad(c, look.vest, vk); c.fill(); c.strokeStyle = OUT; c.lineWidth = S(0.009); c.stroke();
      c.strokeStyle = 'rgba(255,230,190,0.35)'; c.lineWidth = S(0.004); c.setLineDash([S(0.012), S(0.01)]);
      c.beginPath(); c.moveTo(X(s * 0.095), Y(1.09)); c.lineTo(X(s * 0.075), Y(0.86)); c.quadraticCurveTo(X(s * 0.07), Y(0.6), X(s * 0.095), Y(0.4)); c.stroke(); c.setLineDash([]);
      c.strokeStyle = 'rgba(20,10,6,0.5)'; c.lineWidth = S(0.007);
      c.beginPath(); c.moveTo(X(s * 0.085), Y(1.12)); c.lineTo(X(s * 0.15), Y(0.95)); c.lineTo(X(s * 0.065), Y(0.88)); c.stroke();
    }
  }
  if (look.jacket) {
    // closed suit: a V of shirt under the collar, lapel lines, a breast-pocket square
    c.beginPath(); c.moveTo(X(-0.075), Y(1.1)); c.lineTo(X(0.0), Y(0.8)); c.lineTo(X(0.075), Y(1.1)); c.closePath();
    c.fillStyle = look.shirt; c.fill(); c.strokeStyle = OUT; c.lineWidth = S(0.009); c.stroke();
    c.fillStyle = '#d8323a'; c.beginPath(); c.moveTo(X(0.08), Y(0.93)); c.lineTo(X(0.1), Y(0.965)); c.lineTo(X(0.115), Y(0.935)); c.lineTo(X(0.13), Y(0.965)); c.lineTo(X(0.145), Y(0.93)); c.closePath(); c.fill();
    // lapel notches + buttons
    c.strokeStyle = 'rgba(20,14,18,0.7)'; c.lineWidth = S(0.008);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.06), Y(1.07)); c.lineTo(X(s * 0.11), Y(0.92)); c.lineTo(X(s * 0.03), Y(0.83)); c.stroke(); }
    c.fillStyle = '#1c1418'; for (const y of [0.66, 0.74]) { c.beginPath(); c.arc(X(0.03), Y(y), S(0.011), 0, 7); c.fill(); }
  }
  if (look.suspenders) {
    c.strokeStyle = look.suspenders; c.lineWidth = S(0.028);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.1), Y(1.1)); c.lineTo(X(s * 0.08), Y(0.6)); c.stroke(); }
    c.strokeStyle = OUT; c.lineWidth = S(0.006);
    for (const s of [-1, 1]) for (const d of [-0.014, 0.014]) { c.beginPath(); c.moveTo(X(s * 0.1 + d), Y(1.1)); c.lineTo(X(s * 0.08 + d), Y(0.6)); c.stroke(); }
  }
  if (look.pocket) {
    c.beginPath(); c.rect(X(0.06), Y(0.92), S(0.085), S(0.075)); c.fillStyle = 'rgba(0,0,0,0.08)'; c.fill(); c.strokeStyle = 'rgba(30,20,24,0.6)'; c.lineWidth = S(0.007); c.stroke();
    const pens: [number, string][] = [[0.075, '#d8452f'], [0.1, '#2f5fa8'], [0.123, '#e8c440']];
    for (const [x, col] of pens) { c.beginPath(); c.rect(X(x), Y(0.95), S(0.012), S(0.05)); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = S(0.004); c.stroke(); }
  }
  c.restore();
  shadeBean(c);
  c.restore();
  c.save(); c.translate(S(dx), 0);
  // collar + tie
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(X(s * 0.008), Y(SHY + 0.045)); c.lineTo(X(s * 0.085), Y(SHY + 0.05)); c.lineTo(X(s * 0.05), Y(SHY - 0.05)); c.closePath();
    sf(c, '#fbfaf6', 0.01);
  }
  if (look.tie) {
    c.beginPath(); c.moveTo(X(-0.022), Y(SHY + 0.03)); c.lineTo(X(0.022), Y(SHY + 0.03)); c.lineTo(X(0.012), Y(SHY - 0.01));
    c.lineTo(X(0.03), Y(0.72)); c.lineTo(X(0), Y(0.68)); c.lineTo(X(-0.03), Y(0.72)); c.lineTo(X(-0.012), Y(SHY - 0.01)); c.closePath();
    sf(c, look.tie, 0.01);
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = S(0.006);
    for (const y of [0.78, 0.84, 0.9]) { c.beginPath(); c.moveTo(X(-0.02), Y(y)); c.lineTo(X(0.02), Y(y + 0.025)); c.stroke(); }
  }
  c.restore();
}

/** the back of the bean: same cloth, a centre seam and a collar band, no tie or pockets */
function torsoBack(c: Ctx, look: Look) {
  beanPath(c);
  const body = look.vest ?? look.jacket ?? look.shirt, bodyDk = look.vestDk ?? look.jacketDk ?? look.shirtDk;
  sf(c, grad(c, body, bodyDk));
  c.save(); beanPath(c); c.clip();
  if (!look.vest) cloth(c, {...look, jacket: undefined, pattern: look.pattern === 'coat' ? undefined : look.pattern});
  c.strokeStyle = 'rgba(20,14,18,0.35)'; c.lineWidth = S(0.006);
  c.beginPath(); c.moveTo(X(0), Y(1.06)); c.lineTo(X(0), Y(0.45)); c.stroke();
  if (look.pattern === 'coat') { c.beginPath(); c.moveTo(X(-0.12), Y(0.62)); c.lineTo(X(0.12), Y(0.62)); c.stroke(); }
  if (look.suspenders) {
    c.strokeStyle = look.suspenders; c.lineWidth = S(0.028);
    c.beginPath(); c.moveTo(X(-0.1), Y(1.1)); c.lineTo(X(0), Y(0.82)); c.lineTo(X(0.1), Y(1.1)); c.moveTo(X(0), Y(0.82)); c.lineTo(X(0), Y(0.58)); c.stroke();
  }
  shadeBean(c);
  c.restore();
  // collar band round the back of the neck
  c.beginPath(); c.moveTo(X(-0.085), Y(SHY + 0.05)); c.quadraticCurveTo(X(0), Y(SHY + 0.075), X(0.085), Y(SHY + 0.05));
  c.lineTo(X(0.08), Y(SHY + 0.01)); c.quadraticCurveTo(X(0), Y(SHY + 0.035), X(-0.08), Y(SHY + 0.01)); c.closePath();
  sf(c, look.jacket ? look.shirt : '#fbfaf6', 0.01);
}

/** back of the head: the hair covers the crown and the back down to the neck line; bald men keep a horseshoe fringe */
function backHair(c: Ctx, look: Look) {
  const col = look.hairCol ?? '#3b2a22';
  c.save(); headPath(c); c.clip();
  if (look.hair === 'side' || look.hair === 'pomp') {
    // hair down to the nape: lower at the sides, a soft point in the middle
    const nape = () => { c.moveTo(X(-HR * 1.2), Y(HY - 0.1)); c.quadraticCurveTo(X(-HR * 0.5), Y(HY - 0.15), X(0), Y(HY - 0.19)); c.quadraticCurveTo(X(HR * 0.5), Y(HY - 0.15), X(HR * 1.2), Y(HY - 0.1)); };
    c.beginPath(); c.moveTo(X(-HR * 1.2), Y(HY + HR * 1.3)); c.lineTo(X(HR * 1.2), Y(HY + HR * 1.3)); c.lineTo(X(HR * 1.2), Y(HY - 0.1));
    c.quadraticCurveTo(X(HR * 0.5), Y(HY - 0.15), X(0), Y(HY - 0.19)); c.quadraticCurveTo(X(-HR * 0.5), Y(HY - 0.15), X(-HR * 1.2), Y(HY - 0.1)); c.closePath();
    const g = c.createRadialGradient(X(-0.06), Y(HY + 0.12), S(0.03), X(0), Y(HY), S(HR * 1.25));
    g.addColorStop(0, shade(col, 1.25)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, 0.6));
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.14)'; c.lineWidth = S(0.005);
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(X(i * 0.06), Y(HY + HR * 0.9)); c.quadraticCurveTo(X(i * 0.07 + 0.01), Y(HY + 0.02), X(i * 0.05), Y(HY - 0.13 + Math.abs(i) * 0.012)); c.stroke(); }
    c.beginPath(); nape(); c.strokeStyle = OUT; c.lineWidth = S(0.012); c.stroke();
  } else if (look.hair === 'bald') {
    c.beginPath(); c.moveTo(X(-HR * 1.2), Y(HY + 0.06)); c.quadraticCurveTo(X(0), Y(HY - 0.02), X(HR * 1.2), Y(HY + 0.06));
    c.lineTo(X(HR * 1.2), Y(HY - 0.1)); c.quadraticCurveTo(X(0), Y(HY - 0.16), X(-HR * 1.2), Y(HY - 0.1)); c.closePath();
    c.fillStyle = col; c.fill();
  }
  c.restore();
  // contour again over the hair
  headPath(c); c.lineWidth = S(LW * 1.15); c.strokeStyle = OUT; c.stroke();
  if (look.hair === 'side' || look.hair === 'pomp') gloss(c, -0.12, HY + 0.2, 0.1, HY + 0.21, HY + 0.25);
}

/** the reference heads are a soft rounded square, a little wider than tall, flatter on top */
function headPath(c: Ctx) {
  c.beginPath();
  const n = 2.9, rx = HR * 1.04, ry = HR * 0.98;
  for (let i = 0; i <= 96; i++) {
    const t = (i / 96) * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t);
    const x = rx * Math.sign(ct) * Math.abs(ct) ** (2 / n), y = ry * Math.sign(st) * Math.abs(st) ** (2 / n) * (st < 0 ? 1.02 : 1);
    if (i === 0) c.moveTo(X(x), Y(HY + y)); else c.lineTo(X(x), Y(HY + y));
  }
  c.closePath();
}
/**
 * The head's ink line swells on the shade side and thins toward the light, like a brush (Rick's heads):
 * heavy on the back of the head and down toward the jaw, so it swings round with the head turn.
 */
function headInk(c: Ctx, k: number) {
  const sx = k > 0.15 ? -1 : 1, th = Math.atan2(-0.55, sx);
  const n = 2.9, rx = HR * 1.04, ry = HR * 0.98;
  c.beginPath();
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t);
    const x = rx * Math.sign(ct) * Math.abs(ct) ** (2 / n), y = ry * Math.sign(st) * Math.abs(st) ** (2 / n) * (st < 0 ? 1.02 : 1);
    const nl = Math.hypot(x / rx, y / ry) || 1, nx = x / rx / nl, ny = y / ry / nl;
    const h = Math.max(0, Math.cos(Math.atan2(ny, nx) - th)) ** 1.4;
    const w = LW * 0.575 * (0.55 + 1.6 * h);
    if (i === 0) c.moveTo(X(x + nx * w), Y(HY + y + ny * w)); else c.lineTo(X(x + nx * w), Y(HY + y + ny * w));
  }
  c.closePath(); c.fillStyle = OUT; c.fill();
}
function headDisc(c: Ctx, k = 0, rage = 0, t = 0) {
  headInk(c, k);
  headPath(c);
  const g = c.createRadialGradient(X(-0.08), Y(HY + 0.08), S(0.05), X(0), Y(HY), S(HR * 1.15));
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, HEAD); g.addColorStop(1, HEAD_SH);
  sf(c, g, LW * 0.6);
  if (rage > 0) {
    // violet rising like a liquid from the chin; its top edge wobbles a little, the face stays drawn over it
    c.save(); headPath(c); c.clip();
    const top = HY - HR * 1.05 + rage * HR * 2.3;
    const v = c.createRadialGradient(X(-0.08), Y(HY + 0.06), S(0.04), X(0), Y(HY), S(HR * 1.2));
    v.addColorStop(0, '#a35ee0'); v.addColorStop(0.65, '#8340c4'); v.addColorStop(1, '#5d2793');
    c.beginPath(); c.moveTo(X(-HR * 1.2), Y(HY - HR * 1.2));
    for (let i = 0; i <= 24; i++) { const x = -HR * 1.2 + (i / 24) * HR * 2.4; c.lineTo(X(x), Y(top + (rage < 1 ? 0.008 * Math.sin(x * 40 + t * 14) : 0))); }
    c.lineTo(X(HR * 1.2), Y(HY - HR * 1.2)); c.closePath(); c.fillStyle = v; c.fill();
    if (rage < 1) { c.strokeStyle = 'rgba(60,20,90,0.5)'; c.lineWidth = S(0.006); c.stroke(); }
    c.restore();
    headPath(c); c.lineWidth = S(LW * 0.6); c.strokeStyle = OUT; c.stroke();
  }
  // cool shade crescent on the far side, like the reference
  c.save(); headPath(c); c.clip();
  c.fillStyle = 'rgba(150,160,190,0.22)'; c.beginPath(); c.ellipse(X(HR * 1.05 * (k > 0.15 ? -1 : 1)), Y(HY - 0.02), S(HR * (0.32 + 0.12 * Math.abs(k))), S(HR * 1.1), 0, 0, 7); c.fill();
  c.restore();
}

function hairAndHat(c: Ctx, look: Look, front: boolean, hatLift?: number, hatRot?: number, turnK = 0) {
  const col = look.hairCol ?? '#3b2a22';
  if (!front) return;
  if (look.hair === 'side') {
    c.beginPath();
    c.moveTo(X(-HR * 1.02), Y(HY + 0.02));
    c.bezierCurveTo(X(-HR * 1.08), Y(HY + HR * 1.05), X(-0.05), Y(HY + HR * 1.22), X(0.07), Y(HY + HR * 1.12));
    c.bezierCurveTo(X(0.17), Y(HY + HR * 1.12), X(HR * 1.08), Y(HY + HR * 0.75), X(HR * 1.02), Y(HY + 0.03));
    c.bezierCurveTo(X(HR * 0.9), Y(HY + 0.1), X(HR * 0.75), Y(HY + 0.17), X(0.1), Y(HY + 0.16));
    c.bezierCurveTo(X(0.0), Y(HY + 0.2), X(-0.12), Y(HY + 0.12), X(-HR * 0.86), Y(HY + 0.1));
    c.closePath(); sf(c, grad(c, col, shade(col, 0.7)));
    gloss(c, -0.13, HY + 0.215, 0.11, HY + 0.225, HY + 0.27);
  } else if (look.hair === 'pomp') {
    c.beginPath();
    c.moveTo(X(-HR * 1.03), Y(HY + 0.0));
    c.bezierCurveTo(X(-HR * 1.15), Y(HY + HR * 1.2), X(0.05), Y(HY + HR * 1.55), X(HR * 0.95), Y(HY + HR * 1.05));
    c.bezierCurveTo(X(HR * 1.12), Y(HY + HR * 0.6), X(HR * 1.06), Y(HY + 0.05), X(HR * 1.0), Y(HY + 0.02));
    c.bezierCurveTo(X(HR * 0.8), Y(HY + 0.16), X(0.0), Y(HY + 0.2), X(-HR * 0.88), Y(HY + 0.08));
    c.closePath(); sf(c, grad(c, col, shade(col, 0.65)));
    gloss(c, -0.09, HY + 0.29, 0.15, HY + 0.27, HY + 0.36);
  } else if (look.hair === 'bald') {
    for (const s of [-1, 1]) {
      if (Math.abs(turnK) > 0.3 && s === Math.sign(turnK)) continue; // the tuft on the side he faces turns out of view
      c.beginPath(); c.ellipse(X(s * HR * 0.93), Y(HY + 0.04), S(0.05), S(0.085), s * 0.25, 0, 7); sf(c, col, 0.016);
    }
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(X(-0.08), Y(HY + 0.19), S(0.05), S(0.025), -0.4, 0, 7); c.fill();
  }
  const hc = look.hatCol ?? '#5a4a3a';
  c.save();
  c.translate(X(0), Y(HY + HR * 1.1 + (hatLift ?? 0))); c.rotate(hatRot ?? 0); c.translate(-X(0), -Y(HY + HR * 1.1));
  if (look.hat === 'fedora') {
    c.beginPath(); c.ellipse(X(0), Y(HY + HR * 0.72), S(HR * 1.45), S(0.05), 0, 0, 7); sf(c, grad(c, hc, shade(hc, 0.65)));
    c.beginPath(); c.moveTo(X(-HR * 0.95), Y(HY + HR * 0.74)); c.bezierCurveTo(X(-HR * 0.95), Y(HY + HR * 1.6), X(-0.05), Y(HY + HR * 1.45), X(0), Y(HY + HR * 1.5));
    c.bezierCurveTo(X(0.05), Y(HY + HR * 1.45), X(HR * 0.95), Y(HY + HR * 1.6), X(HR * 0.95), Y(HY + HR * 0.74)); c.closePath();
    sf(c, grad(c, hc, shade(hc, 0.7)));
    c.beginPath(); c.rect(X(-HR * 0.95), Y(HY + HR * 0.98), S(HR * 1.9), S(0.05)); c.fillStyle = look.band ?? '#2a1e1a'; c.fill();
    gloss(c, -HR * 0.6, HY + HR * 1.25, HR * 0.1, HY + HR * 1.42, HY + HR * 1.45);
  } else if (look.hat === 'boater') {
    c.beginPath(); c.ellipse(X(0), Y(HY + HR * 0.75), S(HR * 1.5), S(0.045), 0, 0, 7); sf(c, grad(c, hc, shade(hc, 0.75)));
    c.beginPath(); c.rect(X(-HR * 0.9), Y(HY + HR * 1.38), S(HR * 1.8), S(HR * 0.6)); sf(c, grad(c, hc, shade(hc, 0.78)));
    c.beginPath(); c.rect(X(-HR * 0.9), Y(HY + HR * 1.0), S(HR * 1.8), S(0.045)); c.fillStyle = look.band ?? '#b8322a'; c.fill();
    c.strokeStyle = 'rgba(120,80,30,0.35)'; c.lineWidth = S(0.004);
    for (let i = 0; i < 10; i++) { const x = -HR * 0.9 + i * HR * 0.19; c.beginPath(); c.moveTo(X(x), Y(HY + HR * 1.38)); c.lineTo(X(x + 0.03), Y(HY + HR * 1.05)); c.stroke(); }
  } else if (look.hat === 'cowboy') {
    // wide brim that curls up at both sides, tall crown with a centre crease, dark band
    c.beginPath(); c.moveTo(X(-HR * 1.75), Y(HY + HR * 1.12));
    c.bezierCurveTo(X(-HR * 1.55), Y(HY + HR * 0.72), X(-HR * 0.6), Y(HY + HR * 0.6), X(0), Y(HY + HR * 0.62));
    c.bezierCurveTo(X(HR * 0.6), Y(HY + HR * 0.6), X(HR * 1.55), Y(HY + HR * 0.72), X(HR * 1.75), Y(HY + HR * 1.12));
    c.bezierCurveTo(X(HR * 1.5), Y(HY + HR * 0.95), X(HR * 0.9), Y(HY + HR * 0.86), X(0), Y(HY + HR * 0.88));
    c.bezierCurveTo(X(-HR * 0.9), Y(HY + HR * 0.86), X(-HR * 1.5), Y(HY + HR * 0.95), X(-HR * 1.75), Y(HY + HR * 1.12));
    c.closePath(); sf(c, grad(c, hc, shade(hc, 0.72)));
    c.beginPath(); c.moveTo(X(-HR * 0.85), Y(HY + HR * 0.86));
    c.bezierCurveTo(X(-HR * 0.95), Y(HY + HR * 1.55), X(-HR * 0.75), Y(HY + HR * 1.78), X(-HR * 0.35), Y(HY + HR * 1.72));
    c.quadraticCurveTo(X(0), Y(HY + HR * 1.6), X(HR * 0.35), Y(HY + HR * 1.72));
    c.bezierCurveTo(X(HR * 0.75), Y(HY + HR * 1.78), X(HR * 0.95), Y(HY + HR * 1.55), X(HR * 0.85), Y(HY + HR * 0.86));
    c.quadraticCurveTo(X(0), Y(HY + HR * 0.8), X(-HR * 0.85), Y(HY + HR * 0.86)); c.closePath();
    sf(c, grad(c, hc, shade(hc, 0.74)));
    c.strokeStyle = 'rgba(90,60,30,0.45)'; c.lineWidth = S(0.008);
    c.beginPath(); c.moveTo(X(0), Y(HY + HR * 1.62)); c.quadraticCurveTo(X(0.01), Y(HY + HR * 1.35), X(0), Y(HY + HR * 1.15)); c.stroke();
    c.beginPath(); c.moveTo(X(-HR * 0.86), Y(HY + HR * 0.9)); c.quadraticCurveTo(X(0), Y(HY + HR * 0.84), X(HR * 0.86), Y(HY + HR * 0.9));
    c.lineTo(X(HR * 0.88), Y(HY + HR * 1.08)); c.quadraticCurveTo(X(0), Y(HY + HR * 1.02), X(-HR * 0.88), Y(HY + HR * 1.08)); c.closePath();
    c.fillStyle = look.band ?? '#5a3a22'; c.fill(); c.strokeStyle = OUT; c.lineWidth = S(0.008); c.stroke();
    gloss(c, -HR * 0.6, HY + HR * 1.3, -HR * 0.2, HY + HR * 1.6, HY + HR * 1.6);
  } else if (look.hat === 'shako') {
    // 1830s infantry shako (ep34): tall stiff crown a little wider at the top, short black peak, brass plate, pompom
    c.beginPath(); c.moveTo(X(-HR * 0.92), Y(HY + HR * 0.72)); c.lineTo(X(-HR * 1.02), Y(HY + HR * 2.05));
    c.lineTo(X(HR * 1.02), Y(HY + HR * 2.05)); c.lineTo(X(HR * 0.92), Y(HY + HR * 0.72)); c.closePath();
    sf(c, grad(c, hc, shade(hc, 0.6)));
    c.beginPath(); c.ellipse(X(0), Y(HY + HR * 2.05), S(HR * 1.02), S(0.03), 0, 0, 7); sf(c, shade(hc, 0.8), 0.014);
    c.beginPath(); c.moveTo(X(-HR * 0.95), Y(HY + HR * 0.74)); c.quadraticCurveTo(X(0), Y(HY + HR * 0.35), X(HR * 0.95), Y(HY + HR * 0.74));
    c.closePath(); sf(c, '#16141a', 0.014);
    c.fillStyle = look.band ?? '#c9a24a'; c.fillRect(X(-HR * 0.94), Y(HY + HR * 0.92), S(HR * 1.88), S(0.03));
    c.beginPath(); c.moveTo(X(0), Y(HY + HR * 1.75)); c.lineTo(X(HR * 0.32), Y(HY + HR * 1.4)); c.lineTo(X(0), Y(HY + HR * 1.05)); c.lineTo(X(-HR * 0.32), Y(HY + HR * 1.4)); c.closePath();
    sf(c, grad(c, '#f0d27a', '#a87e2a', -0.08, 0.08), 0.01);
    c.beginPath(); c.arc(X(0), Y(HY + HR * 2.2), S(0.05), 0, 7); sf(c, '#e9e4d6', 0.012);
    gloss(c, -HR * 0.7, HY + HR * 1.2, -HR * 0.55, HY + HR * 1.85, HY + HR * 1.6);
  } else if (look.hat === 'helmet') {
    // modern combat helmet (ep34): a low rounded dome sitting down over the brow, a thin rim, a chin strap
    c.beginPath(); c.moveTo(X(-HR * 1.14), Y(HY + HR * 0.42));
    c.bezierCurveTo(X(-HR * 1.2), Y(HY + HR * 1.55), X(HR * 1.2), Y(HY + HR * 1.55), X(HR * 1.14), Y(HY + HR * 0.42));
    c.quadraticCurveTo(X(0), Y(HY + HR * 0.58), X(-HR * 1.14), Y(HY + HR * 0.42)); c.closePath();
    sf(c, grad(c, hc, shade(hc, 0.62)));
    c.beginPath(); c.moveTo(X(-HR * 1.2), Y(HY + HR * 0.4)); c.quadraticCurveTo(X(0), Y(HY + HR * 0.56), X(HR * 1.2), Y(HY + HR * 0.4));
    c.lineTo(X(HR * 1.18), Y(HY + HR * 0.5)); c.quadraticCurveTo(X(0), Y(HY + HR * 0.66), X(-HR * 1.18), Y(HY + HR * 0.5)); c.closePath();
    sf(c, shade(hc, 0.72), 0.01);
    c.strokeStyle = shade(hc, 0.5); c.lineWidth = S(0.012);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * HR * 1.05), Y(HY + HR * 0.45)); c.quadraticCurveTo(X(s * HR * 0.9), Y(HY - HR * 0.5), X(s * HR * 0.35), Y(HY - HR * 0.95)); c.stroke(); }
    gloss(c, -HR * 0.7, HY + HR * 0.9, -HR * 0.2, HY + HR * 1.25, HY + HR * 1.28);
  } else if (look.hat === 'cap') {
    c.beginPath(); c.moveTo(X(-HR * 1.02), Y(HY + HR * 0.55));
    c.bezierCurveTo(X(-HR * 1.1), Y(HY + HR * 1.45), X(HR * 1.2), Y(HY + HR * 1.4), X(HR * 1.35), Y(HY + HR * 0.75));
    c.lineTo(X(HR * 1.5), Y(HY + HR * 0.55)); c.lineTo(X(-HR * 1.02), Y(HY + HR * 0.55)); c.closePath();
    sf(c, grad(c, hc, shade(hc, 0.7)));
    gloss(c, -HR * 0.6, HY + HR * 1.0, HR * 0.3, HY + HR * 1.25, HY + HR * 1.32);
  }
  c.restore();
}

/** the glossy white streak the reference draws on hair and hats */
function gloss(c: Ctx, x0: number, y0: number, x1: number, y1: number, peak: number) {
  c.save(); c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = S(0.014);
  c.beginPath(); c.moveTo(X(x0), Y(y0)); c.quadraticCurveTo(X((x0 + x1) / 2), Y(peak), X(x1), Y(y1)); c.stroke();
  c.restore();
}
function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}

function face(c: Ctx, f: Face, look: Look) {
  const ey = HY + 0.015, ex = 0.088, lk = (f.look ?? 0) * 0.025;
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const x = s * ex + lk;
    c.strokeStyle = OUT; c.fillStyle = OUT; c.lineWidth = S(LW_FACE);
    if (f.eyes === 'lid' || f.eyes === 'smug' || f.eyes === 'down') {
      // half-lidded: lower half-oval under a straight lid line
      const drop = f.eyes === 'down' ? -0.015 : 0;
      c.beginPath(); c.ellipse(X(x), Y(ey - 0.005 + drop), S(0.03), S(0.036), 0, 0, Math.PI); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(X(x - 0.045), Y(ey + (f.eyes === 'smug' ? s * 0.008 : 0.003) + drop)); c.lineTo(X(x + 0.045), Y(ey + (f.eyes === 'smug' ? -s * 0.0 : 0.003) + drop)); c.lineWidth = S(0.016); c.stroke();
    } else if (f.eyes === 'open' || f.eyes === 'angry') {
      c.beginPath(); c.ellipse(X(x), Y(ey), S(0.03), S(0.042), 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(X(x - 0.01), Y(ey + 0.015), S(0.009), 0, 7); c.fill();
    } else if (f.eyes === 'ring') {
      c.beginPath(); c.arc(X(x), Y(ey + 0.005), S(0.05), 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = S(0.013); c.stroke();
      c.fillStyle = OUT; c.beginPath(); c.arc(X(x + lk * 0.5), Y(ey + 0.005), S(0.012), 0, 7); c.fill();
    } else if (f.eyes === 'blink') {
      c.beginPath(); c.moveTo(X(x - 0.034), Y(ey - 0.006)); c.lineTo(X(x + 0.034), Y(ey - 0.006)); c.lineWidth = S(0.016); c.stroke();
    } else if (f.eyes === 'closed') {
      c.beginPath(); c.arc(X(x), Y(ey - 0.02), S(0.034), Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = S(0.016); c.stroke();
    }
    // brows
    const b = f.brow ?? 0;
    const by = ey + (f.eyes === 'ring' ? 0.085 : 0.07) + Math.abs(b) * 0.01;
    const angry = f.eyes === 'angry' ? 1 : 0;
    c.beginPath();
    c.moveTo(X(x - s * 0.04), Y(by + b * 0.025 - angry * 0.0));
    c.lineTo(X(x + s * 0.04), Y(by - b * 0.025 - angry * 0.03));
    c.lineWidth = S(look.marks?.includes('bigbrows') ? 0.03 : 0.016); c.strokeStyle = OUT; c.stroke();
  }
  if (look.glasses) {
    c.strokeStyle = '#2a2024'; c.lineWidth = S(0.011);
    for (const s of [-1, 1]) { c.beginPath(); c.arc(X(s * ex + lk * 0.3), Y(ey), S(0.058), 0, 7); c.stroke(); }
    c.beginPath(); c.moveTo(X(-ex + 0.058), Y(ey + 0.01)); c.quadraticCurveTo(X(0), Y(ey + 0.03), X(ex - 0.058), Y(ey + 0.01)); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = S(0.008);
    for (const s of [-1, 1]) { c.beginPath(); c.arc(X(s * ex), Y(ey), S(0.042), -2.4, -1.8); c.stroke(); }
  }
  marks(c, look, ex, ey, lk);
  // mouth
  const my = HY - 0.115, mx = lk * 0.6;
  c.strokeStyle = OUT; c.lineWidth = S(LW_FACE + 0.002);
  const m = f.mouth;
  if (m === 'line') { c.beginPath(); c.moveTo(X(mx - 0.045), Y(my)); c.lineTo(X(mx + 0.045), Y(my)); c.stroke(); }
  else if (m === 'smile') { c.beginPath(); c.arc(X(mx), Y(my + 0.045), S(0.06), 0.25 * Math.PI, 0.75 * Math.PI); c.stroke(); }
  else if (m === 'frown') { c.beginPath(); c.arc(X(mx), Y(my - 0.05), S(0.055), 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); }
  else if (m === 'smirk') { c.beginPath(); c.moveTo(X(mx - 0.05), Y(my)); c.quadraticCurveTo(X(mx + 0.02), Y(my - 0.01), X(mx + 0.06), Y(my + 0.03)); c.stroke(); }
  else if (m === 'o') { c.beginPath(); c.ellipse(X(mx), Y(my - 0.005), S(0.022), S(0.03), 0, 0, 7); sf(c, '#5a1f24', LW_FACE); }
  else {
    // open shapes: talkA (small open), talkB (wider), grin/teeth/laugh (D with tooth grid)
    const w = m === 'talkA' ? 0.04 : m === 'talkB' ? 0.055 : m === 'laugh' ? 0.085 : 0.075;
    const h = m === 'talkA' ? 0.028 : m === 'talkB' ? 0.05 : m === 'laugh' ? 0.085 : 0.055;
    c.beginPath(); c.moveTo(X(mx - w), Y(my + 0.01));
    c.quadraticCurveTo(X(mx), Y(my + 0.025), X(mx + w), Y(my + 0.01));
    c.quadraticCurveTo(X(mx + w * 0.9), Y(my - h), X(mx), Y(my - h));
    c.quadraticCurveTo(X(mx - w * 0.9), Y(my - h), X(mx - w), Y(my + 0.01)); c.closePath();
    c.fillStyle = '#4a1a20'; c.fill();
    c.save(); c.clip();
    if (m !== 'talkA') {
      c.fillStyle = '#ffffff'; c.fillRect(X(mx - w), Y(my + 0.03), S(2 * w), S(Math.min(0.03, h * 0.5)));
      c.strokeStyle = 'rgba(40,30,34,0.8)'; c.lineWidth = S(0.005);
      for (let i = 1; i < 6; i++) { const x = mx - w + (2 * w * i) / 6; c.beginPath(); c.moveTo(X(x), Y(my + 0.03)); c.lineTo(X(x), Y(my + 0.03 - Math.min(0.03, h * 0.5))); c.stroke(); }
      c.fillStyle = '#c8505a'; c.beginPath(); c.ellipse(X(mx), Y(my - h + 0.01), S(w * 0.55), S(h * 0.35), 0, 0, 7); c.fill();
    }
    c.restore();
    c.beginPath(); c.moveTo(X(mx - w), Y(my + 0.01));
    c.quadraticCurveTo(X(mx), Y(my + 0.025), X(mx + w), Y(my + 0.01));
    c.quadraticCurveTo(X(mx + w * 0.9), Y(my - h), X(mx), Y(my - h));
    c.quadraticCurveTo(X(mx - w * 0.9), Y(my - h), X(mx - w), Y(my + 0.01)); c.closePath();
    c.strokeStyle = OUT; c.lineWidth = S(LW_FACE); c.stroke();
  }
  if (look.mustache) stache(c, look.stache ?? 'walrus', look.mustache, mx, my);
  if (look.straw) {
    // wheat straw from the mouth corner, angled down and out, with a seed head
    c.save(); c.translate(X(mx - 0.06), Y(my + 0.005)); c.rotate(0.45);
    c.beginPath(); c.rect(S(-0.19), S(-0.007), S(0.19), S(0.014)); sf(c, '#e7c46a', 0.006);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(S(-0.2 - i * 0.022), S((i % 2 ? 1 : -1) * 0.01), S(0.016), S(0.008), (i % 2 ? -0.5 : 0.5), 0, 7); sf(c, '#d9a94a', 0.005); }
    c.restore();
  }
  if (f.sweat && f.sweat > 0) {
    const a = Math.min(1, f.sweat);
    c.save(); c.globalAlpha = a;
    const sx = HR * 0.82, sy = HY + 0.12 - (1 - a) * 0.02;
    c.beginPath(); c.moveTo(X(sx), Y(sy + 0.07));
    c.bezierCurveTo(X(sx + 0.04), Y(sy + 0.01), X(sx + 0.035), Y(sy - 0.03), X(sx), Y(sy - 0.03));
    c.bezierCurveTo(X(sx - 0.035), Y(sy - 0.03), X(sx - 0.04), Y(sy + 0.01), X(sx), Y(sy + 0.07));
    sf(c, '#7fc6ef', 0.011);
    c.restore();
  }
  if (f.tears !== undefined) {
    // laughing tears: drops spring from the outer eye corners and arc away (the reference reporters)
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const k = (f.tears * 2.4 + i / 3 + (s > 0 ? 0.17 : 0)) % 1;
      const x = s * (ex + 0.05 + 0.2 * k), y = ey + 0.1 * k - 0.32 * k * k, r = 0.024 * (1 - 0.35 * k);
      c.beginPath(); c.moveTo(X(x), Y(y + r * 1.9));
      c.bezierCurveTo(X(x + r * 1.2), Y(y + r * 0.2), X(x + r), Y(y - r), X(x), Y(y - r));
      c.bezierCurveTo(X(x - r), Y(y - r), X(x - r * 1.2), Y(y + r * 0.2), X(x), Y(y + r * 1.9));
      sf(c, '#8fd2f7', 0.009);
    }
    // wet streak down the cheek
    c.strokeStyle = 'rgba(120,200,245,0.7)'; c.lineWidth = S(0.014);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * (ex + 0.04)), Y(ey - 0.01)); c.quadraticCurveTo(X(s * (ex + 0.07)), Y(ey - 0.06), X(s * (ex + 0.06)), Y(ey - 0.1)); c.stroke(); }
  }
  if (look.pencilEar && false) {
    c.save(); c.translate(X(HR * 0.95), Y(HY + 0.05)); c.rotate(-0.5);
    c.beginPath(); c.rect(S(-0.11), S(-0.012), S(0.2), S(0.024)); sf(c, '#e9b93a', 0.008);
    c.beginPath(); c.moveTo(S(0.09), S(-0.012)); c.lineTo(S(0.13), 0); c.lineTo(S(0.09), S(0.012)); c.closePath(); sf(c, '#e8cfa6', 0.008);
    c.restore();
  }
}

function stache(c: Ctx, kind: NonNullable<Look['stache']>, col: string, mx: number, my: number) {
  const y = my + 0.035;
  c.beginPath();
  if (kind === 'walrus') {
    c.moveTo(X(mx - 0.09), Y(my + 0.005));
    c.bezierCurveTo(X(mx - 0.07), Y(my + 0.06), X(mx - 0.02), Y(my + 0.055), X(mx), Y(my + 0.035));
    c.bezierCurveTo(X(mx + 0.02), Y(my + 0.055), X(mx + 0.07), Y(my + 0.06), X(mx + 0.09), Y(my + 0.005));
    c.bezierCurveTo(X(mx + 0.05), Y(my + 0.02), X(mx - 0.05), Y(my + 0.02), X(mx - 0.09), Y(my + 0.005));
  } else if (kind === 'pencil') {
    // thin line split in the middle
    for (const s of [-1, 1]) { c.moveTo(X(mx + s * 0.008), Y(y - 0.002)); c.quadraticCurveTo(X(mx + s * 0.04), Y(y + 0.012), X(mx + s * 0.07), Y(y - 0.006)); c.lineTo(X(mx + s * 0.04), Y(y + 0.002)); c.closePath(); }
  } else if (kind === 'handlebar') {
    // thick body with curled tips
    for (const s of [-1, 1]) {
      c.moveTo(X(mx), Y(y + 0.012));
      c.bezierCurveTo(X(mx + s * 0.05), Y(y + 0.03), X(mx + s * 0.09), Y(y + 0.0), X(mx + s * 0.115), Y(y + 0.03));
      c.bezierCurveTo(X(mx + s * 0.13), Y(y + 0.055), X(mx + s * 0.105), Y(y + 0.06), X(mx + s * 0.1), Y(y + 0.045));
      c.bezierCurveTo(X(mx + s * 0.09), Y(y - 0.015), X(mx + s * 0.04), Y(y - 0.02), X(mx), Y(y - 0.008));
      c.closePath();
    }
  } else if (kind === 'bushy') {
    // thick, wide, drooping at the ends
    c.moveTo(X(mx - 0.115), Y(my - 0.005));
    c.bezierCurveTo(X(mx - 0.11), Y(my + 0.07), X(mx - 0.03), Y(my + 0.075), X(mx), Y(my + 0.055));
    c.bezierCurveTo(X(mx + 0.03), Y(my + 0.075), X(mx + 0.11), Y(my + 0.07), X(mx + 0.115), Y(my - 0.005));
    c.bezierCurveTo(X(mx + 0.1), Y(my + 0.012), X(mx + 0.08), Y(my + 0.02), X(mx + 0.06), Y(my + 0.012));
    c.bezierCurveTo(X(mx + 0.03), Y(my + 0.022), X(mx - 0.03), Y(my + 0.022), X(mx - 0.06), Y(my + 0.012));
    c.bezierCurveTo(X(mx - 0.08), Y(my + 0.02), X(mx - 0.1), Y(my + 0.012), X(mx - 0.115), Y(my - 0.005));
  } else if (kind === 'chevron') {
    c.moveTo(X(mx - 0.075), Y(y - 0.02)); c.lineTo(X(mx - 0.06), Y(y + 0.025)); c.lineTo(X(mx + 0.06), Y(y + 0.025)); c.lineTo(X(mx + 0.075), Y(y - 0.02));
    c.quadraticCurveTo(X(mx), Y(y - 0.005), X(mx - 0.075), Y(y - 0.02));
  } else {
    c.rect(X(mx - 0.028), Y(y + 0.022), S(0.056), S(0.034));
  }
  c.closePath(); sf(c, col, 0.011);
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = S(0.004);
  if (kind === 'walrus' || kind === 'handlebar' || kind === 'chevron' || kind === 'bushy') for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(mx + s * 0.02), Y(y + 0.01)); c.lineTo(X(mx + s * 0.05), Y(y + 0.005)); c.stroke(); }
}

/** freckles, moles, blush, eye bags, forehead lines, stubble, a scar, bushy brows, a bigger nose, sideburns */
function marks(c: Ctx, look: Look, ex: number, ey: number, lk: number) {
  const m = new Set(look.marks ?? []);
  if (!m.size) return;
  c.save();
  if (m.has('blush')) {
    c.fillStyle = 'rgba(240,120,130,0.35)';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(X(s * (ex + 0.035) + lk), Y(ey - 0.075), S(0.045), S(0.022), 0, 0, 7); c.fill(); }
  }
  if (m.has('freckles')) {
    c.fillStyle = 'rgba(170,100,70,0.75)';
    for (const s of [-1, 1]) for (const [dx, dy] of [[0.0, 0], [0.025, -0.012], [0.045, 0.006], [0.018, 0.016], [0.05, -0.02]]) {
      c.beginPath(); c.arc(X(s * (ex - 0.01 + dx) + lk), Y(ey - 0.07 + dy), S(0.0065), 0, 7); c.fill();
    }
  }
  if (m.has('mole')) { c.fillStyle = '#3a2a26'; c.beginPath(); c.arc(X(0.085 + lk), Y(ey - 0.12), S(0.011), 0, 7); c.fill(); }
  if (m.has('bags')) {
    c.strokeStyle = 'rgba(60,50,70,0.55)'; c.lineWidth = S(0.006);
    for (const s of [-1, 1]) for (const d of [0, 0.016]) { c.beginPath(); c.arc(X(s * ex + lk), Y(ey - 0.02 - d), S(0.03), 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
  }
  if (m.has('wrinkles')) {
    c.strokeStyle = 'rgba(60,50,70,0.45)'; c.lineWidth = S(0.006);
    for (const d of [0, 0.022]) { c.beginPath(); c.moveTo(X(-0.07 + lk), Y(ey + 0.125 + d)); c.quadraticCurveTo(X(lk), Y(ey + 0.135 + d), X(0.07 + lk), Y(ey + 0.125 + d)); c.stroke(); }
  }
  if (m.has('stubble')) {
    c.fillStyle = 'rgba(70,60,70,0.45)';
    for (let i = 0; i < 70; i++) {
      const a = Math.PI * (0.12 + 0.76 * ((i * 0.618) % 1)), r = HR * (0.72 + 0.22 * ((i * 0.37) % 1));
      c.beginPath(); c.arc(X(Math.cos(a) * r * 0.95), Y(HY - Math.sin(a) * r * 0.92), S(0.0045), 0, 7); c.fill();
    }
  }
  if (m.has('scar')) {
    c.strokeStyle = 'rgba(190,90,100,0.8)'; c.lineWidth = S(0.006);
    c.beginPath(); c.moveTo(X(-ex - 0.03 + lk), Y(ey + 0.08)); c.lineTo(X(-ex + 0.02 + lk), Y(ey - 0.06)); c.stroke();
    for (const k of [0.3, 0.55, 0.8]) { const x = -ex - 0.03 + 0.05 * k + lk, y = ey + 0.08 - 0.14 * k; c.beginPath(); c.moveTo(X(x - 0.014), Y(y - 0.004)); c.lineTo(X(x + 0.014), Y(y + 0.004)); c.stroke(); }
  }
  if (m.has('nose')) {
    c.strokeStyle = OUT; c.lineWidth = S(0.009);
    c.beginPath(); c.moveTo(X(-0.012 + lk), Y(ey - 0.02)); c.quadraticCurveTo(X(0.04 + lk), Y(ey - 0.06), X(lk), Y(ey - 0.075)); c.stroke();
  }
  if (m.has('sideburns')) {
    c.fillStyle = look.hairCol ?? '#3b2a22';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * HR * 0.97), Y(HY + 0.08)); c.lineTo(X(s * HR * 0.8), Y(HY + 0.08)); c.lineTo(X(s * HR * 0.86), Y(HY - 0.06)); c.lineTo(X(s * HR * 0.98), Y(HY - 0.03)); c.closePath(); c.fill(); }
  }
  c.restore();
}

/** cartoon steam puffs bursting from both sides of the head, again and again (outlined white clouds) */
function steam(c: Ctx, t: number) {
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    const k = (t * 1.6 + i * 0.5 + (s > 0 ? 0.23 : 0)) % 1;
    const a = Math.min(1, k / 0.15) * (1 - Math.max(0, (k - 0.7) / 0.3));
    if (a <= 0) continue;
    // puffs grow out and shrink away (no transparency, so the inner circles never show through)
    const x = s * (HR * 1.0 + 0.05 + 0.16 * k), y = HY + HR * 0.55 + 0.1 * k, r = (0.035 + 0.05 * Math.min(1, k * 2.2)) * a;
    c.save();
    c.beginPath();
    for (const [dx, dy, rr] of [[0, 0, 1], [0.9, 0.25, 0.75], [-0.85, 0.2, 0.72], [0.35, 0.75, 0.7], [-0.4, -0.55, 0.6], [0.5, -0.5, 0.6]]) {
      c.moveTo(X(x + dx * r) + S(r * rr), Y(y + dy * r)); c.arc(X(x + dx * r), Y(y + dy * r), S(r * rr), 0, 7);
    }
    c.fillStyle = '#ffffff'; c.strokeStyle = OUT; c.lineWidth = S(0.01); c.stroke(); c.fill();
    c.restore();
  }
}

/** an ear on side s of the head (shown when the head turns away from it); a = 0..1 how far it shows */
function ear(c: Ctx, s: number, a: number, look: Look) {
  const x = s * (HR * 0.98 + 0.012 * a), y = HY - 0.01;
  c.save();
  c.beginPath(); c.ellipse(X(x), Y(y), S(0.03 + 0.012 * a), S(0.058), s * 0.15, 0, 7);
  sf(c, HEAD, LW_FACE * 1.1);
  c.strokeStyle = 'rgba(60,50,70,0.55)'; c.lineWidth = S(0.008);
  c.beginPath(); c.arc(X(x + s * 0.004), Y(y), S(0.026), s > 0 ? -1.3 : Math.PI - 1.9, s > 0 ? 1.9 : Math.PI + 1.3); c.stroke();
  c.restore();
}

/** draws one figure into the card canvas */
export function drawFig(c: Ctx, look: Look, p: Pose, f: Face) {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  const sq = p.squash ?? 1;
  c.translate(X(0), Y(0)); c.scale(1 / Math.sqrt(sq), sq); c.translate(-X(0), -Y(0));
  legs(c, p, look);
  c.save();
  c.translate(0, -S(LIFT));
  c.translate(X(0), Y(HIPY)); c.rotate(p.lean); c.translate(-X(0), -Y(HIPY));
  c.translate(0, -S(bobOf(p)));
  // arms raised above the shoulder go behind the torso
  const behind = (a: Arm) => a.a1 > 2.3;
  if (behind(p.L)) arm(c, -1, p.L, { ...p, bob: 0, kneel: 0 }, look);
  if (behind(p.R)) arm(c, 1, p.R, { ...p, bob: 0, kneel: 0 }, look);
  // side-on: the arm on the far side goes behind the body
  const sd = p.side ?? 0, sb = Math.abs(sd);
  const farSide = sd > 0 ? -1 : 1;
  const farBehind = (s: 1 | -1) => sb > 0.35 && s === farSide;
  if (!behind(p.L) && farBehind(-1)) arm(c, -1, p.L, { ...p, bob: 0, kneel: 0 }, look);
  if (!behind(p.R) && farBehind(1)) arm(c, 1, p.R, { ...p, bob: 0, kneel: 0 }, look);
  c.save(); c.translate(X(0), 0); c.scale(TORSO_X * (1 - 0.1 * sb), 1); c.translate(-X(0), 0);
  torso(c, look, sd * 0.13, p.back);
  c.restore();
  c.save();
  c.translate(X(0), Y(SHY + 0.05)); c.rotate(p.tilt); c.translate(-X(0), -Y(SHY + 0.05));
  if (look.pencilEar && !p.back) {
    // pencil tucked behind the ear: drawn before the head so the head overlaps it
    c.save(); c.translate(X(HR * 0.88), Y(HY + 0.16)); c.rotate(-0.75);
    c.beginPath(); c.rect(S(-0.06), S(-0.013), S(0.2), S(0.026)); sf(c, '#e9b93a', 0.009);
    c.beginPath(); c.moveTo(S(0.14), S(-0.013)); c.lineTo(S(0.18), 0); c.lineTo(S(0.14), S(0.013)); c.closePath(); sf(c, '#e8cfa6', 0.009);
    c.restore();
  }
  // head turn (the reference's three-quarter look): the face slides toward where he looks and narrows,
  // the ear shows on the back of the head, the hair parts toward the back
  if (p.back) {
    for (const s of [-1, 1]) ear(c, s, 0.6, look);
    headDisc(c, 0);
    backHair(c, look);
    if (look.hat && look.hat !== 'none') hairAndHat(c, {...look, hair: 'none', hat: look.hat === 'cap' ? 'boater' : look.hat, band: look.hat === 'cap' ? look.hatCol : look.band}, true, p.hatLift, p.hatRot);
    c.restore();
    arm(c, -1, p.L, { ...p, bob: 0, kneel: 0 }, look); arm(c, 1, p.R, { ...p, bob: 0, kneel: 0 }, look);
    c.restore(); c.restore();
    return;
  }
  const k = headTurn(f), ka = Math.abs(k);
  if (ka > 0.2 && look.hat !== 'cowboy') ear(c, -Math.sign(k), Math.min(1, (ka - 0.2) / 0.4), look);
  headDisc(c, k, f.rage ?? 0, f.steam ?? 0);
  c.save(); c.translate(-S(k * 0.03), 0);
  hairAndHat(c, look, true, p.hatLift, p.hatRot, k);
  c.restore();
  c.save(); headPath(c); c.clip();
  const nd = f.down ?? 0;
  c.translate(X(k * 0.12), Y(HY) + S(nd * 0.07)); c.scale(1 - 0.22 * ka, 1 - 0.12 * nd); c.translate(-X(0), -Y(HY));
  face(c, f, ka > 0.3 ? {...look, marks: look.marks?.filter((m) => m !== 'sideburns')} : look);
  c.restore();
  if (look.hat === 'cowboy' || look.hat === 'fedora' || look.hat === 'boater' || look.hat === 'cap' || look.hat === 'shako' || look.hat === 'helmet') {
    // hats sit over the face edge: draw them again on top so a turned face never covers the brim
    c.save(); c.translate(-S(k * 0.03), 0); hairAndHat(c, {...look, hair: 'none'}, true, p.hatLift, p.hatRot); c.restore();
  }
  c.restore();
  if (f.steam !== undefined && f.steam > 0) steam(c, f.steam);
  if (!behind(p.L) && !farBehind(-1)) arm(c, -1, p.L, { ...p, bob: 0, kneel: 0 }, look);
  if (!behind(p.R) && !farBehind(1)) arm(c, 1, p.R, { ...p, bob: 0, kneel: 0 }, look);
  c.restore();
  c.restore();
}

// ---- cast ----
export const LOOKS: Record<string, Look> = {
  engineer: { pattern: 'coat', shirt: '#f2f3f4', shirtDk: '#c9d2de', legs: '#4a5568', hair: 'side', hairCol: '#4a3222', glasses: true, tie: '#2f6fb0', pocket: true, pencilEar: true, shoe: '#3b2a22' },
  coworker: { stache: 'chevron', mustache: '#2a1f1c', marks: ['sideburns'], pattern: 'plaid', shirt: '#e8b04a', shirtDk: '#c48a2e', legs: '#5b4636', hair: 'pomp', hairCol: '#2a1f1c', suspenders: '#7a2a2a', tie: '#7a2a2a', shoe: '#2b1f1a' },
  drafter: { marks: ['bags', 'freckles'], pattern: 'plaid', shirt: '#56b7a0', shirtDk: '#3a8a78', legs: '#4b4a5a', hair: 'side', hairCol: '#a8622c', tie: '#3d3a4a' },
  boss: { stache: 'handlebar', marks: ['wrinkles', 'bags'], pattern: 'pin', shirt: '#f4f1ea', shirtDk: '#d6d0c6', legs: '#2c2f3a', hair: 'bald', hairCol: '#8b8a88', jacket: '#3a4256', jacketDk: '#262c3b', tie: '#a3242e', mustache: '#6b6460', sleeves: 'long' },
  // the boss: cowboy hat, thick black mustache, a straw in his mouth, teal shirt under an open brown leather vest
  chief: { stache: 'bushy', mustache: '#1d1718', marks: ['bags'], pattern: 'denim', shirt: '#3aa89a', shirtDk: '#267a70', legs: '#55657a', hair: 'none', hat: 'cowboy', hatCol: '#e6d3a8', band: '#6a4428', vest: '#8a5a34', vestDk: '#5e3a1e', straw: true, sleeves: 'long', shoe: '#4a2e1c' },
  salesman: { stache: 'pencil', mustache: '#2a1f1c', pattern: 'pin', shirt: '#f4f1ea', shirtDk: '#d6d0c6', legs: '#e8e2d2', hat: 'boater', hatCol: '#e9cf8a', band: '#b8322a', jacket: '#c9423a', jacketDk: '#93281f', tie: '#1f2a44', sleeves: 'long', shoe: '#efe9dd' },
};
