/** The camera: a smooth curve through the keys of scenes/<scene>/camera.mjs, never fully at rest. */

/**
 * a key: [seconds, where it stands, what it looks at, field of view, roll]
 * tension 0.55 slows down at every key: many views in one take. 1 runs through them at an even pace: one long move.
 * hand: how much a hand that holds it is felt. A scene sets both with  export const FEEL = { tension: 1, hand: 0.6 };
 */
export function flight(keys, seconds, fps, { kicks = [], hand = 1, tension = 0.55 } = {}) {
  const T = keys.map((k) => k[0]),
    V = keys.map(([, eye, look, fov, roll]) => [...eye, ...look, fov, roll]),
    n = T.length;
  // slopes at the keys, damped: the curve keeps moving but does not overshoot
  const M = V.map((v, i) =>
    v.map((_, j) => {
      const rate = (a, b) => (V[b][j] - V[a][j]) / (T[b] - T[a]);
      if (i === 0) return 0.9 * rate(0, 1);
      if (i === n - 1) return 0.8 * rate(n - 2, n - 1);
      return (tension * (rate(i, i + 1) + rate(i - 1, i))) / 2;
    }),
  );
  const at = (t) => {
    let i = 0;
    while (i < n - 2 && t >= T[i + 1]) i++;
    const h = T[i + 1] - T[i],
      u = (t - T[i]) / h,
      a = 2 * u ** 3 - 3 * u * u + 1,
      b = (u ** 3 - 2 * u * u + u) * h,
      c = -2 * u ** 3 + 3 * u * u,
      d = (u ** 3 - u * u) * h;
    const v = V[i].map((_, j) => a * V[i][j] + b * M[i][j] + c * V[i + 1][j] + d * M[i + 1][j]);
    for (const k of kicks) {
      // a bang shakes the picture and dies away
      const q = t - k;
      if (q <= 0) continue;
      const e = 0.045 * Math.exp(-q * 7);
      v[1] += e * Math.sin(q * 55);
      v[4] += e * 0.8 * Math.sin(q * 55 + 0.5);
      v[7] += 1.3 * Math.exp(-q * 7) * Math.sin(q * 48);
    }
    // a hand holds it
    v[0] += hand * 0.012 * Math.sin(t * 2 * Math.PI * 0.37);
    v[1] += hand * 0.008 * Math.sin(t * 2 * Math.PI * 0.61 + 1);
    const r = (x, d) => +x.toFixed(d);
    return { eye: v.slice(0, 3).map((x) => r(x, 5)), look: v.slice(3, 6).map((x) => r(x, 5)), fov: r(v[6], 4), roll: r(v[7], 4) };
  };
  return Array.from({ length: Math.round(fps * seconds) }, (_, f) => at(f / fps));
}

/** how fast the picture moves, in percent of its width per second; and how much of the film is as good as still */
export function pace(cams, fps) {
  const len = (v) => Math.hypot(...v),
    sub = (a, b) => a.map((x, i) => x - b[i]),
    dir = (c) => {
      const d = sub(c.look, c.eye),
        l = len(d);
      return d.map((x) => x / l);
    };
  const s = cams.slice(1).map((b, i) => {
    const a = cams[i],
      u = dir(a),
      v = dir(b),
      dot = Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]);
    const turn = ((Math.acos(dot) * 180) / Math.PI / ((b.fov * 9) / 16)) * 100 * fps;
    return turn + (len(sub(a.eye, b.eye)) / 2.2) * 100 * fps + (Math.abs(b.fov - a.fov) / b.fov) * 100 * fps;
  });
  const sorted = [...s].sort((a, b) => a - b);
  return { slowest: sorted[0], median: sorted[s.length >> 1], still: s.filter((x) => x < 4).length / s.length };
}
