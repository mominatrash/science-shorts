/**
 * Feet and boots. A foot turns like a real one: turn = 1 shows it from the side, pointing right, -1 pointing left, and in
 * between it comes towards the viewer and gets shorter. pitch > 0 presses the toes down (the heel leaves the floor).
 */
import { INK, LIMB, brush, lg, line, shape } from './draw';
import type { C2, P2 } from './draw';

/** what somebody wears on his feet; without it he has the plain foot: the leg's own stroke round a clean ankle */
export type Boots = { leather: string; light: string; dark: string; sole?: string; tall?: number };
export const BLACK_BOOTS: Boots = { leather: '#3b3440', light: '#8d8698', dark: '#1d1722', sole: '#b98146' };
export const BROWN_BOOTS: Boots = { leather: '#7a4426', light: '#c98a55', dark: '#3f2012', sole: '#d8b07a' };

/** boots are light: this much of their drawn size */
const SMALL = 0.78;
const front = (turn: number) => Math.sqrt(Math.max(0, 1 - turn * turn));

/** where the feet of somebody point whose body is turned by `yaw`: the same way as he does; at the viewer when he faces him */
export const facing = (yaw = 0) => Math.max(-1, Math.min(1, 1.3 * yaw));

/** how thick a plain foot is and how far its toes and its heel lie from the ankle; a foot seen from the front is a round toe cap */
const plain = (turn: number, w: number) => {
  const f = front(turn);
  return { thick: w * (1.06 + 0.08 * f), toe: 0.25 * Math.abs(turn) + 0.04 * f, heel: 0.03 * f };
};

/** how high the ankle stands over the floor, so that nothing sinks into it */
export function ankle(turn: number, pitch: number, boots: Boots | undefined, w: number) {
  const f = front(turn),
    c = Math.abs(turn),
    reach = boots ? 0.27 * SMALL * c : plain(turn, w).toe;
  const base = boots ? (0.15 + 0.03 * f) * SMALL : plain(turn, w).thick / 2;
  return base + (pitch > 0 ? reach * Math.sin(pitch) * 0.9 : 0.1 * c * Math.sin(-pitch));
}

/** the plain foot, flat on the floor: heel and toes on one level, or everybody seems to stand on tiptoe. a: the ankle */
export function foot(c: C2, a: P2, turn: number, pitch: number, w: number) {
  const s = Math.sign(turn) || 1,
    { thick, toe, heel } = plain(turn, w);
  c.save();
  c.translate(...a);
  c.scale(s, 1);
  c.rotate(pitch * Math.min(1, 2 * Math.abs(turn))); // from the front a foot does not tip sideways
  // a stroke like the leg's own, a little flatter below; more than that (a step, a cap) and it is a shoe
  const [r, b] = [thick / 2, thick * 0.36];
  c.beginPath();
  c.roundRect(-heel - r, -r, heel + toe + 2 * r, thick, [r, r, b, b]);
  c.fillStyle = LIMB;
  c.fill();
  if (Math.abs(turn) > 0.35) line(c, [[toe * 0.2, -thick * 0.18], [toe * 0.94, -thick * 0.18]], w * 0.12, 'rgba(150,136,146,0.55)'); // prettier-ignore
  c.restore();
}

/** a leather boot over the lower leg. a: the ankle, knee: where the shin comes from */
export function boot(c: C2, a: P2, knee: P2, turn: number, pitch: number, b: Boots) {
  const f = front(turn),
    k = Math.abs(turn),
    s = Math.sign(turn) || 1,
    tall = b.tall ?? 0.36,
    l = Math.hypot(knee[0] - a[0], knee[1] - a[1]) || 1;
  c.save();
  c.translate(...a);
  c.scale(s * SMALL, SMALL);
  // the foot's own frame is pitched, the shaft follows the shin
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch),
    F = (x: number, y: number): P2 => [x * cp - y * sp, x * sp + y * cp],
    u: P2 = [(s * (knee[0] - a[0])) / l, (knee[1] - a[1]) / l],
    n: P2 = [-u[1], u[0]],
    T = (across: number, up: number): P2 => [u[0] * up + n[0] * across, u[1] * up + n[1] * across];
  const floor = 0.13 + 0.03 * f,
    xb = -(0.1 * k + 0.1 * f),
    xt = 0.28 * k + 0.12 * f,
    welt = floor - 0.035;
  const upper = () => {
    c.moveTo(...T(-0.112, tall));
    c.quadraticCurveTo(...T(-0.088, tall * 0.5), ...T(-0.086, 0.05));
    c.quadraticCurveTo(...F(xb - 0.012, 0.03), ...F(xb, welt));
    c.lineTo(...F(xt - 0.01, welt));
    c.bezierCurveTo(...F(xt + 0.025, welt - 0.075), ...F(xt - 0.035, welt - 0.125), ...F(xt - 0.1, welt - 0.118));
    c.quadraticCurveTo(...F(0.1, -0.035), ...T(0.088, 0.07));
    c.quadraticCurveTo(...T(0.092, tall * 0.55), ...T(0.118, tall));
  };
  // the sole with its heel
  shape(
    c,
    () => {
      c.moveTo(...F(xb - 0.008, welt - 0.01));
      c.lineTo(...F(xb - 0.002, floor + 0.012));
      c.lineTo(...F(xb + 0.1 * k + 0.05 * f, floor + 0.012));
      c.lineTo(...F(xb + 0.115 * k + 0.07 * f, floor - 0.004));
      c.lineTo(...F(xt - 0.03, floor + 0.01));
      c.quadraticCurveTo(...F(xt + 0.02, floor + 0.006), ...F(xt + 0.014, welt - 0.01));
    },
    b.dark,
    0.034,
  );
  shape(
    c,
    upper,
    lg(c, ...T(-0.12, tall * 0.5), ...T(0.13, tall * 0.5), [
      [0, b.dark],
      [0.3, b.leather],
      [0.62, b.light],
      [0.74, b.leather],
      [1, b.dark],
    ]),
    0.046,
  );
  c.save();
  c.beginPath();
  upper();
  c.closePath();
  c.clip();
  // the foot has its own light: dark at the welt, polished on the toe
  c.fillStyle = lg(c, ...F(0, -0.05), ...F(0, welt), [
    [0, `${b.leather}00`],
    [0.5, b.leather],
    [1, b.dark],
  ]);
  c.beginPath();
  c.moveTo(...F(xb - 0.05, -0.05));
  c.lineTo(...F(xt + 0.05, -0.05));
  c.lineTo(...F(xt + 0.05, floor));
  c.lineTo(...F(xb - 0.05, floor));
  c.fill();
  // the instep shines along its ridge
  brush(c, T(0.062, 0.05), F(0.09, -0.012), F(xt - 0.15, welt - 0.1), 0.026, b.light, 0.1);
  brush(c, F(xt - 0.115, welt - 0.092), F(xt - 0.045, welt - 0.1), F(xt - 0.018, welt - 0.045), 0.03, b.light, 0.1);
  brush(c, F(xt - 0.095, welt - 0.09), F(xt - 0.062, welt - 0.09), F(xt - 0.045, welt - 0.07), 0.014, 'rgba(255,255,255,0.85)', 0.1);
  // toe cap, folds where the ankle bends, the seam down the back
  c.globalAlpha = 0.75;
  brush(c, F(xt - 0.13, welt - 0.125), F(xt - 0.1, welt - 0.06), F(xt - 0.115, welt), 0.014, INK, 0.5);
  c.globalAlpha = 0.6;
  brush(c, T(0.085, 0.075), T(0.03, 0.045), T(-0.03, 0.06), 0.016, INK, 0.2);
  brush(c, T(0.09, 0.115), T(0.045, 0.092), T(0.0, 0.1), 0.013, INK, 0.2);
  brush(c, T(-0.085, 0.03), T(-0.045, 0.02), T(-0.015, 0.03), 0.012, INK, 0.2);
  c.globalAlpha = 1;
  // the polish on the shaft
  brush(c, T(0.05, tall * 0.8), T(0.034, tall * 0.55), T(0.036, tall * 0.36), 0.018, 'rgba(255,255,255,0.75)', 0.15);
  c.restore();
  // turned cuff
  shape(
    c,
    () => {
      c.moveTo(...T(-0.122, tall + 0.012));
      c.quadraticCurveTo(...T(0, tall - 0.03), ...T(0.128, tall + 0.012));
      c.lineTo(...T(0.12, tall - 0.055));
      c.quadraticCurveTo(...T(0, tall - 0.1), ...T(-0.114, tall - 0.055));
    },
    lg(c, ...T(-0.12, tall), ...T(0.13, tall), [
      [0, b.dark],
      [0.6, b.light],
      [1, b.dark],
    ]),
    0.034,
  );
  // welt stitching
  c.save();
  c.setLineDash([0.016, 0.012]);
  c.lineCap = 'butt';
  c.beginPath();
  c.moveTo(...F(xb + 0.012, welt + 0.012));
  c.lineTo(...F(xt - 0.012, welt + 0.012));
  c.lineWidth = 0.013;
  c.strokeStyle = b.sole ?? '#b98146';
  c.stroke();
  c.restore();
  c.restore();
}
