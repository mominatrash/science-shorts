/** Yoshi's own cell, behind the third door on the right: bed, mat, barred window towards the sea, the irons on the floor. */
import * as THREE from 'three';
import { ss, M, boxUV, n2, prep, rnd } from '../../engine/kit.js';
import { IN, OUT, cubeOf, lacquerNormal, lathe, onion, saltMaps, soupMap, tofuMaps, wakame, weedMap } from '../../people/real.js';
import { boards, chain, wrought } from '../../parts/timber.js';
import { lin } from '../../engine/kit.js';

/** inner size: from the door to the window (x), side to side (z), height; the window; the food slot; the irons */
export const CELL = { x0: 2.46, x1: 6.3, z0: 22.3, z1: 25.7, h: 3.2 },
  DOOR = 24,
  WINDOW = { z0: 23.35, z1: 24.75, y0: 1.4, y1: 2.5 },
  SLOT = { y: 0.6, w: 0.52, h: 0.24, torn: 0.43 },
  IRONS = [4.42, 0, 24.42],
  BOWL = [3.5, 23.45],
  BED = { x: 5.72, z: 23.75, h: 0.42 };

/** rust: colour, and in the fourth channel when it arrives at each spot (0 first, 1 last) */
export function rust(n = 512, seed = 3) {
  const d = new Uint8Array(n * n * 4),
    c = [
      [92, 38, 16],
      [168, 74, 24],
      [222, 122, 40],
      [246, 170, 84],
    ];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 8,
        v = (j / n) * 8,
        a = n2(u + seed, v) * 0.5 + n2(u * 2.3, v * 2.3 + seed) * 0.3 + n2(u * 6, v * 6) * 0.16 + n2(u * 17, v * 17) * 0.12,
        b = n2(u * 1.7 + 9, v * 1.7 + 4) * 0.5 + n2(u * 9, v * 9 + 7) * 0.4 + n2(u * 24, v * 24) * 0.25,
        q = Math.min(2.999, Math.max(0, 1.5 + b * 1.9)),
        k = Math.floor(q),
        f = q - k,
        o = (j * n + i) * 4;
      for (let e = 0; e < 3; e++) d[o + e] = c[k][e] + (c[k + 1][e] - c[k][e]) * f;
      d[o + 3] = 255 * Math.min(1, Math.max(0.004, 0.5 + a * 0.75));
    }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** lets a material rust: `when` = [[seconds, 0..1], ...]; the mapping of the surface is in metres, `size` = metres per picture */
export const rusting = (m, when, size = 0.5, seed) => {
  m.userData.rust = { map: rust(512, seed), when, size };
  return m;
};

export async function cell(add, T, B, W, m, o) {
  const { iron, bright, brass, white, ink, snow } = m,
    { x0, x1, z0, z1, h } = CELL,
    r = rnd(41),
    zm = (z0 + z1) / 2,
    xm = (x0 + x1) / 2,
    broken = !!o.broken;
  const cloth = (c, more = {}) => M({ color: new THREE.Color(c), roughness: 0.95, ...more }),
    indigo = cloth('#2f4f9e'),
    cream = cloth('#f3e7cd'),
    rose = cloth('#d8573f'),
    straw = cloth('#d3c374'),
    straw2 = cloth('#bfae5d'),
    hem = cloth('#24473a');

  // ---------- floor ----------
  boards(add, W.floor, W.wet, iron, { x0: 2.3, x1: x1 + 0.02, z0: z0 - 0.02, z1: z1 + 0.02, eye: [4, 1, 24.2], puds: [], seed: 11 });
  T.box(W.dark, x1 - 2.3, 0.1, z1 - z0 + 0.1, (2.3 + x1) / 2, -0.13, zm, { r: 0 });
  // a straw mat with a dark hem, every rib a rush
  {
    const [a, b, cx, cz] = [1.62, 0.92, 4.72, 24.42],
      n = 84;
    for (let i = 0; i < n; i++) B.box(a, 0.02 + 0.004 * (i % 2), b / n - 0.0012, r() < 0.25 ? straw2 : straw, cx, 0.012, cz - b / 2 + ((i + 0.5) * b) / n, 0);
    for (const s of [-1, 1]) B.box(a + 0.01, 0.03, 0.07, hem, cx, 0.014, cz + s * (b / 2 - 0.01), 0.006);
  }

  // ---------- walls: boards below, whitewashed boards above ----------
  const skin = (len, y0, y1, place, low, high) => {
    const n = Math.max(1, Math.round(len / 0.19)),
      w = len / n;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w;
      for (const [a, b, mat, v] of [
        [Math.max(y0, 0), Math.min(y1, 1.0), low, 0.09],
        [Math.max(y0, 1.0), y1, high, 0.07],
      ])
        if (b - a > 0.02) place(u, (a + b) / 2, w - 0.005, b - a, mat, v);
    }
  };
  const along = (axis, fixed, from, to, y0, y1) => {
    // a sheet inside the wall: no daylight between the boards
    B.box(axis === 'x' ? to - from : 0.01, y1 - y0, axis === 'x' ? 0.01 : to - from, ink, axis === 'x' ? (from + to) / 2 : fixed, (y0 + y1) / 2, axis === 'x' ? fixed : (from + to) / 2, 0);
    skin(
      to - from,
      y0,
      y1,
      (u, y, w, hh, mat, vary) =>
        axis === 'x'
          ? T.box(mat, w, hh, 0.035, from + u, y, fixed, { r: 0.006, along: 1, vary })
          : T.box(mat, 0.035, hh, w, fixed, y, from + u, { r: 0.006, along: 1, vary }),
      W.low,
      W.lime,
    );
  };
  along('x', z0, x0, x1, 0, h);
  along('x', z1, x0, x1, 0, h);
  along('z', x0, z0, DOOR - 0.66, 0, h);
  along('z', x0, DOOR + 0.66, z1, 0, h);
  along('z', x0, DOOR - 0.66, DOOR + 0.66, 2.52, h);
  along('z', x1, z0, WINDOW.z0, 0, h);
  along('z', x1, WINDOW.z1, z1, 0, h);
  along('z', x1, WINDOW.z0, WINDOW.z1, 0, WINDOW.y0);
  along('z', x1, WINDOW.z0, WINDOW.z1, WINDOW.y1, h);
  // rails, skirting, posts in the corners, beams above
  for (const z of [z0 + 0.035, z1 - 0.035]) {
    T.box(W.frame, x1 - x0, 0.07, 0.05, xm, 1.02, z, { r: 0.01 });
    T.box(W.rail, x1 - x0, 0.13, 0.045, xm, 0.07, z, { r: 0.01 });
    for (const x of [x0 + 0.04, 4.38, x1 - 0.04]) T.box(W.beam, 0.13, h, 0.12, x, h / 2, z, { r: 0.014 });
  }
  T.box(W.frame, 0.05, 0.07, z1 - z0, x1 - 0.035, 1.02, zm, { r: 0.01 });
  T.box(W.rail, 0.045, 0.13, z1 - z0, x1 - 0.035, 0.07, zm, { r: 0.01 });
  for (const [a, b] of [[z0, DOOR - 0.66], [DOOR + 0.66, z1]]) T.box(W.frame, 0.05, 0.07, b - a, x0 + 0.035, 1.02, (a + b) / 2, { r: 0.01 });
  for (const x of [2.9, 4.38, 5.86]) T.box(W.beam, 0.14, 0.17, z1 - z0, x, h - 0.09, zm, { r: 0.014 });
  // the ceiling is closed where the camera looks and open above the door side: the light for the room falls in there, through bars
  for (let i = 0; i < 9; i++) T.box(W.roof, 0.21, 0.03, z1 - z0, x1 - 0.1 - i * 0.215, h + 0.01, zm, { r: 0.005, along: 2 });
  // door frame inside, and the thickness of the wall
  for (const s of [-1, 1]) T.box(W.frame, 0.09, 2.56, 0.12, x0 + 0.03, 1.28, DOOR + s * 0.66, { r: 0.012 });
  T.box(W.frame, 0.1, 0.13, 1.54, x0 + 0.03, 2.55, DOOR, { r: 0.012 });
  T.box(W.beam, 0.2, 0.045, 1.1, x0 - 0.06, 0.02, DOOR, { r: 0.01 });
  // outside skin of the cell: dark weathered boards, and the roof with its snow
  for (const [w, d, x, z] of [[x1 - 2.6, 0.05, (2.6 + x1) / 2, z0 - 0.07], [x1 - 2.6, 0.05, (2.6 + x1) / 2, z1 + 0.07]]) T.box(W.dark, w, h + 0.1, d, x, h / 2, z, { r: 0 });
  for (const [a, b, y, hh] of [[z0 - 0.1, WINDOW.z0, h / 2, h + 0.3], [WINDOW.z1, z1 + 0.1, h / 2, h + 0.3], [WINDOW.z0, WINDOW.z1, WINDOW.y0 / 2 - 0.1, WINDOW.y0 + 0.2], [WINDOW.z0, WINDOW.z1, (WINDOW.y1 + h) / 2, h - WINDOW.y1]]) {
    const n = Math.max(1, Math.round((b - a) / 0.2));
    for (let i = 0; i < n; i++) T.box(W.outer, 0.04, hh, (b - a) / n - 0.006, x1 + 0.09, y, a + ((i + 0.5) * (b - a)) / n, { r: 0.006, along: 1 });
  }

  // ---------- the window: frame, iron bars, snow on the sill ----------
  {
    const { z0: a, z1: b, y0, y1 } = WINDOW,
      c = (a + b) / 2;
    for (const z of [a, b]) T.box(W.frame, 0.2, y1 - y0 + 0.2, 0.09, x1 + 0.03, (y0 + y1) / 2, z, { r: 0.012 });
    T.box(W.frame, 0.2, 0.1, b - a + 0.2, x1 + 0.03, y1 + 0.03, c, { r: 0.012 });
    T.box(W.frame, 0.32, 0.08, b - a + 0.26, x1 - 0.0, y0 - 0.02, c, { r: 0.014 });
    for (let i = 0; i < 6; i++) B.cyl(0.019, y1 - y0 + 0.06, iron, x1 + 0.05, (y0 + y1) / 2, a + 0.115 + (i * (b - a - 0.23)) / 5, [0, 0, 0], 14);
    for (const y of [y0 + 0.3, y1 - 0.3]) B.box(0.014, 0.045, b - a, iron, x1 + 0.05, y, c, 0.004);
    heap(add, snow, { x: x1 + 0.1, y: y0 + 0.02, z: c, rx: 0.12, rz: (b - a) / 2 - 0.05, h: 0.13, seed: 8 });
    for (let i = 0; i < 11; i++) {
      const l = 0.05 + 0.2 * r() ** 2;
      B.cyl(0.002, l, m.ice, x1 + 0.13, y1 + 0.03 - l / 2, a + 0.08 + r() * (b - a - 0.16), [0, 0, 0], 8, 0.008 + 0.03 * l);
    }
  }

  // ---------- the bed: planks, quilts, a wooden pillow ----------
  {
    const [bx, bz, bh] = [BED.x, BED.z, BED.h],
      L = 2.0,
      D = 0.86;
    for (let i = 0; i < 5; i++) T.box(W.crate, D / 5 - 0.008, 0.045, L, bx - D / 2 + ((i + 0.5) * D) / 5, bh - 0.022, bz, { r: 0.008 });
    T.box(W.crate, 0.05, 0.15, L, bx - D / 2 + 0.02, bh - 0.11, bz, { r: 0.01 });
    for (const s of [-1, 1]) T.box(W.beam, 0.09, bh - 0.04, 0.09, bx - D / 2 + 0.06, (bh - 0.04) / 2, bz + s * (L / 2 - 0.08), { r: 0.012 });
    // folded quilts
    const q = bz - L / 2 + 0.34;
    for (const [i, [mat, t]] of [[indigo, 0.12], [cream, 0.09], [rose, 0.12], [cream, 0.07]].entries()) {
      const y = bh + [0.06, 0.165, 0.27, 0.365][i];
      B.box(0.7 - i * 0.02, t, 0.52 - (i % 2) * 0.03, mat, bx + 0.02 * (i % 2), y, q, 0.05);
      if (mat === indigo) for (let k = 0; k < 6; k++) B.box(0.026, t + 0.004, 0.523, cream, bx - 0.27 + k * 0.108, y, q, 0.02);
    }
    T.box(W.crate, 0.2, 0.13, 0.32, bx + 0.05, bh + 0.065, bz + 0.72, { r: 0.03 });
    B.cyl(0.05, 0.3, indigo, bx + 0.05, bh + 0.16, bz + 0.72, [Math.PI / 2, 0, 0], 20);
  }
  // a shelf with a cup and a brush, the bucket with its lid, a hook with a towel
  T.box(W.crate, 0.74, 0.03, 0.2, 5.35, 1.52, z1 - 0.13, { r: 0.008 });
  for (const x of [5.08, 5.62]) T.beam(W.beam, [x, 1.36, z1 - 0.05], [x, 1.5, z1 - 0.19], 0.03, 0.03, { r: 0.004 });
  B.cyl(0.04, 0.1, m.green, 5.2, 1.585, z1 - 0.13, [0, 0, 0], 24, 0.05);
  B.cyl(0.055, 0.05, white, 5.45, 1.56, z1 - 0.13, [0, 0, 0], 24, 0.08);
  B.cyl(0.17, 0.34, m.pail, 3.02, 0.17, z1 - 0.36, [0, 0, 0], 30, 0.2);
  for (const y of [0.09, 0.25]) B.cyl(0.178 + y * 0.09, 0.026, iron, 3.02, y, z1 - 0.36, [0, 0, 0], 30, 0.181 + y * 0.09);
  B.cyl(0.205, 0.026, m.pail, 3.02, 0.352, z1 - 0.36, [0, 0, 0], 30);
  B.box(0.24, 0.03, 0.035, m.pail, 3.02, 0.378, z1 - 0.36, 0.008);
  B.cyl(0.01, 0.09, brass, 4.02, 1.75, z1 - 0.06, [Math.PI / 2, 0, 0], 8);
  B.box(0.26, 0.5, 0.02, cream, 4.02, 1.5, z1 - 0.075, 0.008);
  for (const y of [1.33, 1.38]) B.box(0.262, 0.02, 0.022, rose, 4.02, y, z1 - 0.075, 0.004);
  // a lamp under the middle beam
  B.cyl(0.006, 0.32, ink, 4.38, h - 0.32, 24.0, [0, 0, 0], 6);
  B.cyl(0.21, 0.12, m.green, 4.38, h - 0.5, 24.0, [0, 0, 0], 32, 0.045);
  B.cyl(0.203, 0.11, white, 4.38, h - 0.508, 24.0, [0, 0, 0], 32, 0.04);
  B.ball(0.05, o.night ? ink : m.bulb, 4.38, h - 0.56, 24.0);

  // ---------- the days he has counted: strokes scratched into the whitewash, in fives ----------
  {
    const dark = M({ color: lin(0.09, 0.05, 0.035), roughness: 1 }),
      rows = 5,
      cols = 9;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const g = [],
          x = 3.02 + i * 0.145 + (i > 0 && 4.38 > 3 ? 0 : 0),
          y = 1.92 - j * 0.165;
        if (x > 4.26) continue;
        const bar = (w, hh, dx, dy, a) => {
          const q = new THREE.BoxGeometry(w, hh, 0.003);
          q.rotateZ(a).translate(x + dx, y + dy, z0 + 0.0195);
          g.push(q);
        };
        for (let k = 0; k < 4; k++) bar(0.0085, 0.105 + 0.014 * (r() - 0.5), -0.036 + k * 0.024, 0.006 * (r() - 0.5), 0.12 * (r() - 0.5));
        bar(0.0085, 0.13, 0, 0, 1.12 + 0.1 * r());
        for (const e of g) {
          const mesh = add(prep(e), dark);
          const nth = j * cols + i;
          if (o.tally && nth >= 2) mesh.userData.show = [o.tally[0] + ((nth - 2) / (rows * cols)) * (o.tally[1] - o.tally[0]), 1e9];
        }
      }
  }

  // ---------- the irons he is chained to ----------
  {
    const [ix, , iz] = IRONS,
      old = rusting(await wrought(lin(0.62, 0.6, 0.57), 0.35), o.rust ?? [[0, 0]], 0.28);
    const end = o.ankle ?? [4.62, 0.05, 24.55]; // round his ankle; a card's foot stands in the middle of the cuff
    /** the irons, whole or broken */
    const make = (split) => {
      const I = new B.constructor();
      I.box(0.42, 0.026, 0.42, old, ix, 0.036, iz, 0.01, [0, 0.3, 0]);
      // four bolts through the corners of the plate: washer, six-sided nut with its edges broken, the round end of the bolt
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        I.at([ix, 0.049, iz], [0, 0.3, 0], 1, () => {
          const x = u * 0.168,
            z = v * 0.168,
            a = u * 0.4 + v;
          I.cyl(0.031, 0.005, old, x, 0.002, z, [0, 0, 0], 40, 0.03);
          I.cyl(0.0225, 0.003, old, x, 0.006, z, [0, a, 0], 6, 0.0245);
          I.cyl(0.0245, 0.013, old, x, 0.014, z, [0, a, 0], 6);
          I.cyl(0.0245, 0.004, old, x, 0.0225, z, [0, a, 0], 6, 0.0205);
          I.cyl(0.0125, 0.008, old, x, 0.028, z, [0, 0, 0], 28);
          I.cyl(0.0125, 0.004, old, x, 0.034, z, [0, 0, 0], 28, 0.007);
        });
      I.cyl(0.075, 0.04, old, ix, 0.065, iz, [0, 0, 0], 36, 0.06);
      // the ring
      I.put(new THREE.TorusGeometry(0.105, 0.02, 14, 44, split ? 4.7 : 6.2832), old, [ix, 0.165, iz], [0.12, 0.5, split ? 1.1 : 0]);
      // a short chain, slack on the floor, and the cuff that sits round his ankle
      const c = split ? [0.1, 0.0, 0.09] : [0, 0, 0],
        far = Math.hypot(end[0] - ix, end[2] - iz),
        [ux, uz] = [(end[0] - ix) / far, (end[2] - iz) / far],
        side = (a, b, y) => [ix + ux * a - uz * b, y, iz + uz * a + ux * b],
        slack = Math.max(0.05, 0.42 - far * 0.35);
      chain(I, old, [[ix + 0.02 + c[0], split ? 0.05 : 0.1, iz + 0.03 + c[2]], side(far * 0.25, slack * 0.7, 0.055), side(far * 0.62, slack, 0.05), side(far * 0.95, slack * 0.55, 0.05), side(far - 0.02, 0.085, end[1])], 0.062, 0.012);
      for (const s of split ? [-1, 1] : [1])
        I.at([end[0] + (split ? s * 0.075 : 0), end[1], end[2] + (split ? s * 0.05 : 0)], [0, split ? s * 0.9 : 0, 0], 1, () => {
          const g = new THREE.TorusGeometry(0.074, 0.017, 14, 44, split ? 2.7 : 6.2832);
          I.put(g, old, [0, 0, 0], [Math.PI / 2, 0, 0]);
          I.box(0.036, 0.046, 0.05, old, -uz * 0.09, 0, ux * 0.09, 0.008);
        });
      const q = rnd(5);
      if (split) for (let k = 0; k < 12; k++) I.box(0.02 + 0.03 * q(), 0.012, 0.018, old, ix + (q() - 0.5) * 0.6, 0.032, iz + 0.15 + (q() - 0.5) * 0.4, 0.003, [q(), q() * 3, q()]);
      return I.done().children.map((q) => add(prep(boxUV(q.geometry)), q.material));
    };
    if (o.snap && (o.bare || o.at !== undefined)) {
      // both are there, one at a time; the light is traced with whichever stands first in time
      for (const e of make(false)) e.userData.show = [-1, o.snap];
      for (const e of make(true)) {
        e.userData.show = [o.snap, 1e9];
        e.visible = false; // the path tracer sees the whole ones only
      }
    } else make(broken);

    // ---------- what the soup leaves on the iron: beads of liquid, and when they dry, crystals of salt ----------
    if (o.wet && (o.bare || o.at !== undefined)) {
      const wet = M({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }),
        sm = saltMaps(),
        salt = M({ map: sm.map, normalMap: sm.normalMap, normalScale: new THREE.Vector2(1, 1), roughness: 0.6 }),
        clear = M({ vertexColors: true, roughness: 0.12, clearcoat: 0.6, clearcoatRoughness: 0.05 }),
        q = rnd(23),
        TOP_ = 0.049;
      salt.userData.fresh = clear.userData.fresh = 1; // no light plate knows them: they shade themselves
      wet.name = clear.name = 'paint'; // what is wet, and the faces of crystals, have a mirror
      const grow = (g, m, at, from, to, gone) => {
        const e = add(prep(g), m);
        e.position.set(...at);
        e.visible = false; // only the quick pass sees them, each from its own moment on
        e.userData.grow = [from, to];
        if (gone) e.userData.gone = gone;
      };
      const tint = (g, f) => {
        const p = g.attributes.position,
          C = new Float32Array(p.count * 4);
        for (let i = 0; i < p.count; i++) C.set([...f(p.getX(i), p.getY(i), p.getZ(i)), 1], i * 4);
        g.setAttribute('color', new THREE.BufferAttribute(C, 4));
        return g;
      };
      /** one crystal of table salt: a cube, often a smaller one grown into its corner, faces stepped like a staircase */
      const crystal = (s, L, at, spin) => {
        const T = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...spin)).setPosition(...at),
          part = (w, h, x, y, z, shade) => {
            const g = new THREE.BoxGeometry(w, h, w).toNonIndexed();
            g.translate(x, y, z).applyMatrix4(T);
            g.computeVertexNormals();
            const n = g.attributes.normal;
            const C = new Float32Array(n.count * 4);
            for (let i = 0; i < n.count; i++) {
              const v = shade * (0.8 + 0.16 * n.getY(i) + 0.05 * Math.sin(i * 1.7));
              C.set([v * 0.97, v * 0.985, v, 1], i * 4);
            }
            g.setAttribute('color', new THREE.BufferAttribute(C, 4));
            L.push(g);
          };
        part(s, s, 0, 0, 0, 1);
        if (s > 0.004) {
          // steps on the top face, each a little smaller and a little higher
          for (let k = 1; k < 4; k++) part(s * (1 - 0.2 * k), s * 0.05, 0, s * (0.5 + 0.05 * k - 0.025), 0, 1 - 0.05 * k);
          if (q() < 0.6) part(s * 0.55, s * 0.55, s * 0.42 * (q() < 0.5 ? 1 : -1), -s * 0.18, s * 0.4 * (q() < 0.5 ? 1 : -1), 0.94);
        }
      };
      const many = (L) => {
        const n = L.reduce((k, g) => k + g.attributes.position.count, 0),
          G = new THREE.BufferGeometry();
        for (const [name, w] of [['position', 3], ['normal', 3], ['color', 4], ['uv', 2]]) {
          const A = new Float32Array(n * w);
          let k = 0;
          for (const g of L) {
            A.set(g.attributes[name].array, k);
            k += g.attributes[name].array.length;
          }
          G.setAttribute(name, new THREE.BufferAttribute(A, w));
        }
        G.setIndex([...Array(n).keys()]);
        return G;
      };
      // pools and beads of soup; where one dries, its salt is left behind, most of it along the edge
      const pools = [];
      for (let k = 0; k < 1500 && pools.length < 52; k++) {
        const a = q() * 6.283,
          d = 0.2 * Math.sqrt(q()),
          r = 0.004 + 0.028 * q() ** 2,
          x = ix + 0.05 + Math.cos(a) * d,
          z = iz + 0.05 + Math.sin(a) * d,
          home = Math.hypot(x - ix, z - iz);
        const dx = x - ix,
          dz = z - iz,
          c = Math.cos(0.3),
          s = Math.sin(0.3),
          ex = Math.abs(dx * c - dz * s) + r,
          ez = Math.abs(dx * s + dz * c) + r;
        if (ex > 0.2 || ez > 0.2 || home < 0.085 + r) continue;
        if (Math.abs(Math.abs(dx * c - dz * s) - 0.168) < 0.034 + r && Math.abs(Math.abs(dx * s + dz * c) - 0.168) < 0.034 + r) continue; // nor under a bolt // on the plate, clear of the ring's foot
        if (pools.some(([X, Z, R]) => Math.hypot(X - x, Z - z) < R + r + 0.003)) continue;
        pools.push([x, z, r]);
      }
      const span = o.salt[1] - o.salt[0];
      pools.forEach(([x, z, r], k) => {
        const edge = (a) => 1 + 0.12 * Math.sin(a * 2 + k) + 0.07 * Math.sin(a * 3 + k * 2.1) + 0.04 * Math.sin(a * 5 + k),
          tall = Math.min(0.0055, r * 0.3),
          P = [],
          F = [],
          N = 40,
          H = 12;
        for (let j = 0; j <= H; j++)
          for (let i = 0; i <= N; i++) {
            const a = (i / N) * 6.2832,
              u = j / H,
              R = r * edge(a) * u;
            P.push(Math.cos(a) * R, tall * Math.pow(1 - u ** 2.6, 0.62), Math.sin(a) * R);
          }
        for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) {
          const a = j * (N + 1) + i;
          F.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
        g.setIndex(F);
        g.computeVertexNormals();
        // soup is clear at its thin edge and gathers the light at the side away from the sun
        tint(g, (X, Y, Z) => {
          const u = Math.hypot(X, Z) / r,
            c = ss(-0.2, 0.9, (X * 0.6 + Z * 0.5) / r);
          const rim = 1 - 0.6 * ss(0.8, 1, u); // thin at the edge: the dark iron shows through
          return [(0.1 + 0.34 * c) * rim, (0.036 + 0.155 * c) * rim, (0.008 + 0.028 * c) * rim];
        });
        const came = o.wet[0] + ((k * 0.618) % 1) * (o.wet[1] - o.wet[0]),
          dry = o.salt[0] + 0.1 + 0.45 * span * ((k * 0.38) % 1);
        grow(g, wet, [x, TOP_ - 0.0006, z], came, came + 0.1, [dry, dry + 0.55 * span]);
        // the crust: a rough skin, thickest at the edge
        const Q = [],
          uv = [],
          E = 16;
        for (let j = 0; j <= E; j++)
          for (let i = 0; i <= N; i++) {
            const a = (i / N) * 6.2832,
              u = j / E,
              R = r * 1.12 * (edge(a) + 0.16 * n2(Math.cos(a) * 3 + k, Math.sin(a) * 3)) * u,
              X = Math.cos(a) * R,
              Z = Math.sin(a) * R,
              wall = Math.exp(-(((u - 0.84) / 0.12) ** 2));
            Q.push(X, (0.0006 + 0.0022 * wall + 0.0014 * Math.max(0, n2((X + x) * 420, (Z + z) * 420))) * ss(1, 0.86, u) - 0.0003 * ss(0.96, 1, u), Z);
            uv.push(X * 9 + k * 0.37, Z * 9);
          }
        const S = new THREE.BufferGeometry();
        S.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3));
        S.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        const J = [];
        for (let j = 0; j < E; j++) for (let i = 0; i < N; i++) {
          // it does not close everywhere: bare iron shows between the islands
          const a = j * (N + 1) + i,
            u = (j + 0.5) / E,
            hole = u < 0.72 && n2(Q[a * 3] * 260 + k * 3, Q[a * 3 + 2] * 260) > 0.02;
          if (!hole) J.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
        }
        S.setIndex(J);
        S.computeVertexNormals();
        S.computeTangents();
        grow(S, salt, [x, TOP_, z], dry, dry + 0.5 * span);
        // grains and cubes along the edge, a few large ones
        const L = [],
          count = Math.round(16 + r * 1900);
        for (let i = 0; i < count; i++) {
          const a = q() * 6.283,
            R = r * edge(a) * (q() < 0.72 ? 0.86 + 0.24 * q() : Math.sqrt(q())),
            s = 0.0009 + 0.0032 * q() ** 3 + (i < 1 + r * 90 ? 0.0022 + 0.09 * r * q() : 0);
          crystal(s, L, [Math.cos(a) * R, s * 0.36, Math.sin(a) * R], [(q() - 0.5) * 0.5, q() * 3, (q() - 0.5) * 0.5]);
        }
        grow(many(L), clear, [x, TOP_ + 0.0008, z], dry + 0.12 * span, dry + 0.62 * span);
      });
      // the ring itself and its collar get their share: salt sits where the drops ran down and hung
      const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.12, 0.5, 0));
      for (let k = 0; k < 34; k++) {
        const low = k < 22,
          a = low ? -Math.PI / 2 + (q() - 0.5) * 2.6 : q() * 6.283, // most of it low on the ring
          b = q() * 6.283,
          n = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)),
          p = new THREE.Vector3(Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0).addScaledVector(n, 0.0198).applyMatrix4(turn),
          up = n.transformDirection(turn),
          s = new THREE.Vector3(0, 1, 0).cross(up).normalize(),
          v = up.clone().cross(s),
          L = [],
          wide = 0.004 + 0.009 * q();
        if (p.y + 0.165 < 0.092) continue; // inside the collar
        for (let i = 0; i < 26; i++) {
          const c = q() * 6.283,
            R = wide * Math.sqrt(q()),
            e = 0.0008 + 0.003 * q() ** 3,
            sink = (R * R) / 0.04; // the ring is round
          crystal(e, L, [s.x * Math.cos(c) * R + v.x * Math.sin(c) * R - up.x * sink, s.y * Math.cos(c) * R + v.y * Math.sin(c) * R - up.y * sink, s.z * Math.cos(c) * R + v.z * Math.sin(c) * R - up.z * sink], [q() * 3, q() * 3, q() * 3]);
        }
        const from = o.salt[0] + 0.15 + 0.5 * span * q();
        const turned = (a + 12.5664) % 6.2832,
          lost = o.snap && (turned < 1.2 || turned > 5.7); // on the piece of the ring that breaks out
        grow(many(L), clear, [ix + p.x, 0.165 + p.y, iz + p.z], from, from + 0.4 * span, lost ? [o.snap, o.snap + 0.02] : undefined);
      }
    }
  }

  // ---------- the bowl he leaves on the floor ----------
  if (broken || o.bowl) {
    const [x, z] = o.bowl ?? BOWL,
      k = 0.56,
      deep = 0.262, // how high the soup stands in it
      grain = lacquerNormal(),
      show = (e) => {
        if (o.bowlFrom === undefined) return e;
        e.userData.show = [o.bowlFrom, 1e9];
        e.visible = false;
        return e;
      },
      place = (g, m, dx = 0, y = 0, dz = 0, s = 1, turn = 0) => show(add(prep(g.clone().scale(s, s, s).rotateY(turn).translate(dx, y, dz).scale(k, k, k).translate(x, 0.004, z)), m)),
      lacquer = (c, r) => {
        const m = M({ color: c, roughness: r, normalMap: grain, normalScale: new THREE.Vector2(0.3, 0.3), clearcoat: 1, clearcoatRoughness: 0.05 });
        m.name = 'paint';
        return m;
      },
      soup = M({ map: soupMap(1024), roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.02 }),
      tofu = M({ ...tofuMaps(), roughness: 0.45 }),
      weed = M({ map: weedMap(), roughness: 0.25, clearcoat: 1 });
    soup.name = 'paint';
    place(lathe(OUT), lacquer(lin(0.016, 0.01, 0.012), 0.3));
    place(lathe(IN), lacquer(lin(0.36, 0.022, 0.014), 0.3));
    for (const [r, y] of [[0.3035, 0.262], [0.3065, 0.282]]) place(new THREE.TorusGeometry(r, 0.0022, 8, 120).rotateX(Math.PI / 2), brass, 0, y);
    // the surface, a little higher where it touches the wall
    const R = 0.279,
      d = new THREE.CircleGeometry(R, 96).rotateX(-Math.PI / 2),
      ring = new THREE.RingGeometry(R * 0.9, R + 0.002, 96, 6).rotateX(-Math.PI / 2);
    for (const g of [d, ring]) {
      const p = g.attributes.position,
        u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const q = Math.max(0, Math.hypot(p.getX(i), p.getZ(i)) / R - 0.93) / 0.07;
        p.setY(i, (g === ring ? 0.0003 : 0) + 0.006 * q * q);
        u.setXY(i, 0.5 + p.getX(i) / 0.62, 0.5 + p.getZ(i) / 0.62);
      }
      g.computeVertexNormals();
      place(g, soup, 0, deep);
    }
    for (const [a, b, s, t] of [[-0.12, 0.03, 0.085, 0.3], [0.08, 0.1, 0.08, 1.1], [0.02, -0.13, 0.078, 0.7], [0.15, -0.06, 0.07, 0.1], [-0.05, 0.15, 0.072, 1.4]]) place(cubeOf(s), tofu, a, deep + 0.006, b, 1, t);
    for (const [a, b, s, t] of [[-0.01, 0.02, 0.17, 0.4], [0.09, 0.0, 0.13, 2.2], [-0.13, -0.1, 0.12, 4]]) place(wakame(t), weed, a, deep, b, s, t);
    const q = rnd(12);
    for (let i = 0; i < 15; i++) {
      const g = onion(0.0145 + 0.006 * q(), i + 1),
        a = i * 2.4,
        r = 0.05 + 0.19 * Math.sqrt(q());
      g.updateMatrixWorld(true);
      g.traverse((e) => e.isMesh && place(e.geometry.clone().applyMatrix4(e.matrixWorld), e.material, Math.cos(a) * r, deep + 0.0015, Math.sin(a) * r));
    }
  }
}

/** a soft heap of snow */
export function heap(add, m, { x, y, z, rx, rz, h, seed = 1 }) {
  const P = [],
    I = [],
    n = 60,
    k = 18;
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        q = j / k,
        R = q * (1 + 0.16 * n2(Math.cos(a) * 1.4 + seed, Math.sin(a) * 1.4)),
        X = Math.cos(a) * R,
        Z = Math.sin(a) * R;
      P.push(x + X * rx, y + h * Math.pow(Math.cos((q * Math.PI) / 2), 0.7) * (1 + 0.3 * n2(X * 2.4 + seed, Z * 3.1)) - 0.004, z + Z * rz);
    }
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(I);
  g.computeVertexNormals();
  add(prep(g), m);
}
