/** Runs in the browser: draws the scene's people, frame by frame, from their acting. */
import * as acting from '@scene/acting';
import { CAST } from '@scene/actors';
import { frame, paint, scaleOf } from '../people/card.js';
import '../people/sheet.js';

const { act, FPS, LEN } = acting,
  frames = Math.round(FPS * LEN);

/** what the compositor must know about the people */
window.about = () => ({
  fps: FPS,
  frames,
  actors: CAST.map((a) => ({ p: a.p, k: scaleOf(a), flip: !!a.flip, dim: a.dim ?? 1, glow: a.glow ?? 0, thing: !!a.w.thing, y0: frame(a).y0 })),
  // light that moves or flickers, frame by frame: [x, y, z, red, green, blue]
  glows: acting.glows ? Array.from({ length: frames }, (_, f) => acting.glows(f / FPS)) : null,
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
window.drawing = (i, f, size) => {
  const n = act(i, f / FPS);
  return png(paint({ ...CAST[i], flip: n.flip ?? CAST[i].flip }, n, size));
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
