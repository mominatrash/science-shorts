/** Runs in the browser: draws the scene's people, frame by frame, from their acting. */
import * as acting from '@scene/acting';
import conf from '@scene/scene.json';
import { CAST } from '@scene/actors';
import { frame, paint, scaleOf } from '../people/card.js';
import { LIGHT, STYLE } from '../people/draw';
import '../people/sheet.js';

STYLE.bold = !!conf.look?.bold;
if (conf.look?.rim) STYLE.rim = conf.look.rim;
const { act, FPS, LEN } = acting,
  frames = Math.round(FPS * LEN),
  SHUTTER = conf.film.shutter ?? 0, // the part of a frame's time that the shutter is open: 0.5 is a film camera's, 0 keeps all sharp
  MOMENTS = 12;

/** what the compositor must know about the people */
window.about = () => ({
  fps: FPS,
  frames,
  actors: CAST.map((a) => ({ p: a.p, k: scaleOf(a), flip: !!a.flip, dim: a.dim ?? 1, glow: a.glow ?? 0, thing: !!a.w.thing, flat: !!a.flat, layers: !!SHUTTER, y0: frame(a).y0 })),
  // light that moves or flickers, frame by frame: [x, y, z, red, green, blue]
  glows: acting.glows ? Array.from({ length: frames }, (_, f) => acting.glows(f / FPS)) : null,
  // things of the set that travel: { name: [x, y, z, rx, ry, rz] } in every frame
  rides: acting.rides ? Array.from({ length: frames }, (_, f) => acting.rides(f / FPS)) : null,
  lift: Array.from({ length: frames }, (_, f) => CAST.map((_, i) => act(i, f / FPS).lift)),
  // who walks says where he is in every frame: act() returns `at` [x, y, z], and `flip` when he turns round
  place: Array.from({ length: frames }, (_, f) =>
    CAST.map((a, i) => {
      const n = act(i, f / FPS);
      // `before`: drawn as if so many metres nearer: a thing in front of the hand that holds it
      // `front` [x, z]: a card that keeps its own direction instead of turning to the camera
      return n.at || n.front || n.flip !== undefined ? [n.at ?? a.p, n.flip ?? !!a.flip, n.front ?? null, n.before ?? 0] : null;
    }),
  ),
});
const png = (cv) => cv.toDataURL('image/png').slice(22);
window.drawing = (i, f, size, eye) => {
  const n = act(i, f / FPS),
    a = { ...CAST[i], flip: n.flip ?? CAST[i].flip };
  if (!SHUTTER || a.flat) return png(paint(a, n, size));
  // Motion blur: the drawing is the mean of what he does while the shutter is open. Each moment stands where he is at that
  // moment, so the foot on the ground stays sharp while the rest of him moves past it.
  const o = new OffscreenCanvas(size, size),
    c = o.getContext('2d', { colorType: 'float16' }), // twelve thin layers in 8 bits would leave bands
    k = scaleOf(a),
    at = n.at ?? a.p,
    front = n.front ? [n.front[0], 0, n.front[1]] : [eye[0] - at[0], 0, eye[2] - at[2]],
    long = Math.hypot(...front) * (a.flip ? -1 : 1);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = 1 / MOMENTS;
  for (let j = 0; j < MOMENTS; j++) {
    const m = act(i, Math.max(0, f + SHUTTER * ((j + 0.5) / MOMENTS - 0.5)) / FPS),
      go = (m.at ?? a.p).map((v, e) => (v - at[e]) / k);
    if (Math.hypot(...go) > 2) go.fill(0); // he comes or leaves at this frame
    const right = (go[0] * front[2] - go[2] * front[0]) / long,
      up = go[1] + (m.lift ?? 0) - (n.lift ?? 0);
    c.drawImage(paint(a, m, size), (right / 3.6) * size, (-up / (4.2 - frame(a).y0)) * size);
  }
  const last = document.createElement('canvas');
  last.width = last.height = size;
  last.getContext('2d').drawImage(o, 0, 0);
  return png(last);
};
/** everybody at the times ts, one row per person: the acting at a glance */
window.sheet = (ts, n = 220) => {
  const o = document.createElement('canvas');
  o.width = ts.length * n;
  o.height = CAST.length * n * 1.15;
  const c = o.getContext('2d');
  c.fillStyle = '#8fb4c4';
  c.fillRect(0, 0, o.width, o.height);
  ts.forEach((t, x) =>
    CAST.forEach((a, i) => {
      const now = act(i, t),
        flip = now.flip ?? !!a.flip,
        h = (n * (4.2 - frame(a).y0)) / 4.5;
      c.save();
      c.translate((x + (flip ? 1 : 0)) * n, (i * 1.15 + 0.15) * n - (now.lift * n) / 4.5);
      if (flip) c.scale(-1, 1);
      c.drawImage(paint({ ...a, flip }, now, 640), 0, 0, n * 0.8, h);
      c.restore();
    }),
  );
  return png(o);
};

/**
 * Everybody's head, large. For each person two rows: turned from one side to the other, then as it is in the take, at the moments
 * where he is turned most, bent most, and in between. A head must be a full round in every one of them, its face whole.
 */
window.heads = (n = 230) => {
  const all = CAST.map((a, i) => [a, i]).filter(([a]) => !a.w.thing),
    across = 9,
    o = document.createElement('canvas'),
    c = o.getContext('2d');
  o.width = across * n;
  o.height = all.length * 2 * n;
  c.fillStyle = '#7f9fb4';
  c.fillRect(0, 0, o.width, o.height);
  const put = (a, now, x, y, says) => {
    LIGHT.heads = [];
    const im = paint(a, now, 1100),
      m = LIGHT.heads.pop();
    LIGHT.heads = undefined;
    const wide = 1.75 * Math.hypot(m.a, m.b); // a head is 1 wide, hair and hat stand over it
    c.save();
    c.beginPath();
    c.rect(x * n, y * n, n, n);
    c.clip();
    if (a.flip) {
      c.translate((2 * x + 1) * n, 0);
      c.scale(-1, 1);
    }
    c.drawImage(im, m.e - wide / 2, m.f - wide * 0.56, wide, wide, x * n, y * n, n, n);
    c.restore();
    c.fillStyle = '#fff';
    c.font = '15px sans-serif';
    c.fillText(says, x * n + 6, y * n + 18);
  };
  all.forEach(([a, i], r) => {
    const at = Array.from({ length: frames }, (_, f) => [f, act(i, f / FPS)]).filter(([, q]) => (q.at ?? a.p)[1] > -10),
      by = (g) => [...at].sort((p, q) => g(q[1]) - g(p[1]))[0]?.[0],
      yaw = (q) => q.pose.yaw ?? 0,
      tilt = (q) => q.pose.lean + (q.pose.head?.tilt ?? 0),
      even = [0.08, 0.3, 0.5, 0.7, 0.92].map((u) => at[Math.floor(u * at.length)]?.[0]),
      picks = [...new Set([by(yaw), by((q) => -yaw(q)), by(tilt), by((q) => -tilt(q)), ...even])].filter((f) => f !== undefined).sort((p, q) => p - q);
    for (let x = 0; x < across; x++) {
      const now = act(i, (picks[0] ?? 0) / FPS),
        turn = -1 + (2 * x) / (across - 1);
      put({ ...a, flip: false }, { ...now, over: undefined, squeeze: undefined, pose: { ...now.pose, yaw: turn, lean: 0, head: { tilt: 0 } }, face: { ...now.face, look: [turn * 0.5, 0], eyes: x % 2 ? 'ring' : 'open' } }, x, r * 2, `${i}  ${turn}`);
    }
    picks.forEach((f, x) => {
      const now = act(i, f / FPS);
      put({ ...a, flip: now.flip ?? !!a.flip }, now, x, r * 2 + 1, (f / FPS).toFixed(2) + ' s');
    });
  });
  return png(o);
};
