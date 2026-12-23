/** Runs in the browser: draws the scene's people, frame by frame, from their acting. */
import { act, FPS, LEN } from '@scene/acting';
import { CAST } from '@scene/actors';
import { frame, paint, scaleOf } from '../people/card.js';
import '../people/sheet.js';

const frames = Math.round(FPS * LEN);

/** what the compositor must know about the people */
window.about = () => ({
  fps: FPS,
  frames,
  actors: CAST.map((a) => ({ p: a.p, k: scaleOf(a), flip: !!a.flip, dim: a.dim ?? 1, y0: frame(a).y0 })),
  lift: Array.from({ length: frames }, (_, f) => CAST.map((_, i) => act(i, f / FPS).lift)),
});
const png = (cv) => cv.toDataURL('image/png').slice(22);
window.drawing = (i, f, size) => png(paint(CAST[i], act(i, f / FPS), size));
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
        h = (n * (4.2 - frame(a).y0)) / 4.5;
      c.save();
      c.translate((x + (a.flip ? 1 : 0)) * n, (i * 1.15 + 0.15) * n - (now.lift * n) / 4.5);
      if (a.flip) c.scale(-1, 1);
      c.drawImage(paint(a, now, 640), 0, 0, n * 0.8, h);
      c.restore();
    }),
  );
  return png(o);
};
