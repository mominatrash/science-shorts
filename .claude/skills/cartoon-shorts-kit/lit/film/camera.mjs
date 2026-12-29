/** The camera: a smooth curve through the keys of scenes/<scene>/camera.mjs, never fully at rest. */

/**
 * a key: [seconds, where it stands, what it looks at, field of view, roll]
 * tension 0.55 slows down at every key: in fast, settle, creep, on. 1 runs through them at an even pace, which soon looks lifeless.
 * hand: a slow sway of a centimetre, as if somebody held it; 0 for a camera that glides. A scene sets it with  export const FEEL = { tension: 0.6, hand: 0 };
 * human: the shake of one who carries the camera on his shoulder: 0 none, 1 a film shot from the hand. Leave it at 0: over a whole
 * film it only looks nervous. For one short stretch where somebody runs there is `tread`.
 * tread: he runs beside somebody: [[from, to, second of a footfall, seconds a step takes, size]]; the picture drops at every
 * footfall and leans to the other side; size 0.03 is felt, 0.06 shakes. Take the numbers from  node film/pace.mjs <scene>.
 * crane: true for a flight up into the sky and down again: the way never swings past a key, however unequal the distances are.
 * hold: [[from, to]]: between two keys made with vertigo() whoever he looks at keeps his size while the world behind him swells.
 */
export function flight(keys, seconds, fps, { kicks = [], hand = 1, tension = 0.55, human = 0, tread = [], hold = [], crane = false } = {}) {
  const T = keys.map((k) => k[0]),
    V = keys.map(([, eye, look, fov, roll]) => [...eye, ...look, fov, roll]),
    n = T.length;
  // slopes at the keys, damped: the curve keeps moving but does not overshoot
  const M = V.map((v, i) =>
    v.map((_, j) => {
      const rate = (a, b) => (V[b][j] - V[a][j]) / (T[b] - T[a]);
      if (i === 0) return 0.9 * rate(0, 1);
      if (i === n - 1) return 0.8 * rate(n - 2, n - 1);
      const [p, q] = [rate(i - 1, i), rate(i, i + 1)];
      if (crane) return p * q <= 0 ? 0 : Math.sign(p) * Math.min(Math.abs(p + q) / 2, 2.4 * Math.min(Math.abs(p), Math.abs(q))) * tension;
      return (tension * (p + q)) / 2;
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
    for (const [from, to] of hold) {
      if (t <= from || t >= to) continue;
      const k = keys.find((q) => q[0] === from),
        size = Math.hypot(...k[1].map((x, j) => x - k[2][j])) * Math.tan((k[3] * Math.PI) / 360),
        d = [0, 1, 2].map((j) => v[j] - v[j + 3]),
        m = size / Math.tan((v[6] * Math.PI) / 360) / Math.hypot(...d);
      for (let j = 0; j < 3; j++) v[j] = v[j + 3] + d[j] * m;
    }
    for (const [from, to, first, beat, size] of tread) {
      const soft = (q) => Math.min(1, Math.max(0, q / 0.12)),
        on = size * soft(t - from) * soft(to - t);
      if (on <= 0) continue;
      const q = (t - first) / beat,
        up = Math.abs(Math.sin(Math.PI * q)) - 0.62; // it falls hard and rises softly, like a head
      v[1] += on * up;
      v[4] += on * 0.55 * up;
      v[7] += on * 45 * Math.sin(Math.PI * q);
    }
    // a hand holds it
    v[0] += hand * 0.012 * Math.sin(t * 2 * Math.PI * 0.37);
    v[1] += hand * 0.008 * Math.sin(t * 2 * Math.PI * 0.61 + 1);
    if (human) {
      // slow drifts and a small quick tremor, in the direction he looks and in the horizon
      const w = (a, b, c) => 0.68 * Math.sin(t * 2 * Math.PI * a + b) + 0.28 * Math.sin(t * 2 * Math.PI * a * 2.3 + c) + 0.04 * Math.sin(t * 2 * Math.PI * a * 5.1 + b + c),
        far = Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]),
        deg = (human * far * Math.PI) / 180,
        [dx, dz] = [v[3] - v[0], v[5] - v[2]],
        l = Math.hypot(dx, dz) || 1,
        aside = 0.55 * deg * w(0.9, 0.4, 2.1);
      v[3] -= (dz / l) * aside;
      v[5] += (dx / l) * aside;
      v[4] += 0.65 * deg * w(1.2, 1.7, 0.6);
      v[7] += 0.6 * human * w(0.7, 2.9, 1.3);
    }
    const r = (x, d) => +x.toFixed(d);
    return { eye: v.slice(0, 3).map((x) => r(x, 5)), look: v.slice(3, 6).map((x) => r(x, 5)), fov: r(v[6], 4), roll: r(v[7], 4) };
  };
  return Array.from({ length: Math.round(fps * seconds) }, (_, f) => at(f / fps));
}

/** a key that shows whoever `key` looks at just as large through another lens: the eye goes back (or nearer) by what the lens takes away */
export const vertigo = ([, eye, look, fov], second, lens, roll = 0) => {
  const m = Math.tan((fov * Math.PI) / 360) / Math.tan((lens * Math.PI) / 360);
  return [second, eye.map((x, i) => look[i] + (x - look[i]) * m), look, lens, roll];
};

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
