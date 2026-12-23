// A quayside row in the clean manner of the cartoon's own towns: calm walls, slim white trim, windows set into the wall, slate roofs, trees. Local axes: x along the street, y up, +z towards the street.
import * as THREE from 'three';
import { Builder } from '../engine/kit.js';
const V = THREE.Vector3;
const rnd = (sd) => () => {
  sd = (sd + 0x6d2b79f5) | 0;
  let t = Math.imul(sd ^ (sd >>> 15), 1 | sd);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const named = (name, o = {}) => {
  const m = new THREE.MeshStandardMaterial(o);
  m.name = name;
  return m;
};
const cv = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const cloth = (a, b) =>
  cv(1024, 512, (c, w, h) => {
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i % 2 ? a : b;
      c.fillRect((i * w) / 14, 0, w / 14 + 1, h);
    }
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,.10)');
    g.addColorStop(1, 'rgba(50,30,70,.10)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
const goods = (sd) =>
  cv(1024, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a2a20');
    g.addColorStop(0.5, '#6b4a2c');
    g.addColorStop(1, '#2b2028');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const q = c.createRadialGradient(w / 2, h * 0.2, 20, w / 2, h * 0.2, w * 0.6);
    q.addColorStop(0, 'rgba(255,205,120,.85)');
    q.addColorStop(1, 'rgba(255,190,100,0)');
    c.fillStyle = q;
    c.fillRect(0, 0, w, h);
    const r = rnd(sd);
    for (let s = 0; s < 3; s++) {
      const y = 430 + s * 250;
      for (let x = 30; x < w - 80;) {
        const W = 46 + r() * 60,
          H = 80 + r() * 120,
          col = ['#d9a441', '#b8503c', '#e6d6b8', '#4f8f86', '#8a6db0', '#cf7a3e'][Math.floor(r() * 6)];
        c.fillStyle = col;
        c.beginPath();
        c.roundRect(x, y - H, W, H, r() < 0.5 ? 8 : W * 0.35);
        c.fill();
        c.fillStyle = 'rgba(20,10,20,.30)';
        c.fillRect(x + W * 0.68, y - H, W * 0.32, H);
        c.fillStyle = 'rgba(255,240,210,.35)';
        c.fillRect(x + W * 0.12, y - H + 8, W * 0.12, H - 16);
        x += W + 14;
      }
      c.fillStyle = '#5a3c26';
      c.fillRect(0, y, w, 20);
      c.fillStyle = 'rgba(10,5,10,.5)';
      c.fillRect(0, y + 20, w, 16);
    }
  });
/** leaves: small folded blades in clumps; returns one geometry with vertex colours */
export function leaves(list, seed, cols) {
  const r = rnd(seed),
    n = list.reduce((a, l) => a + l.n, 0),
    pos = new Float32Array(n * 4 * 9),
    col = new Float32Array(n * 4 * 12),
    C = cols.map((c) => new THREE.Color(c)),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v = new V();
  let o = 0,
    k = 0;
  const P = [
    [0, 0, 0],
    [0.5, 0.42, 0.1],
    [0, 1, 0],
    [0, 0.45, -0.05],
    [-0.5, 0.42, 0.1],
  ];
  const T = [
    [0, 1, 3],
    [1, 2, 3],
    [3, 2, 4],
    [0, 3, 4],
  ];
  for (const l of list)
    for (let i = 0; i < l.n; i++) {
      let x, y, z, d;
      do {
        x = r() * 2 - 1;
        y = r() * 2 - 1;
        z = r() * 2 - 1;
        d = x * x + y * y + z * z;
      } while (d > 1);
      const s = l.s * (0.6 + 0.7 * r()),
        dd = Math.cbrt(d) / Math.sqrt(d || 1);
      x *= dd;
      y *= dd;
      z *= dd;
      const X = l.p[0] + x * l.r[0],
        Y = l.p[1] + y * l.r[1],
        Z = l.p[2] + z * l.r[2];
      e.set(r() * 6.3, r() * 6.3, r() * 6.3);
      q.setFromEuler(e);
      const c = C[Math.floor(r() * C.length)],
        b = (0.72 + 0.5 * r()) * (0.8 + 0.28 * (y * 0.5 + 0.5));
      for (const t of T)
        for (const j of t) {
          v.set(P[j][0] * s * 0.62, (P[j][1] - 0.5) * s, P[j][2] * s).applyQuaternion(q);
          pos[o++] = X + v.x;
          pos[o++] = Y + v.y;
          pos[o++] = Z + v.z;
          col[k++] = c.r * b;
          col[k++] = c.g * b;
          col[k++] = c.b * b;
          col[k++] = 1;
        }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}
export function tree(seed, h) {
  const r = rnd(seed),
    W = [],
    L = [];
  const seg = (a, b, r0, r1) => {
    const d = new V().subVectors(b, a),
      g = new THREE.CylinderGeometry(r1, r0, d.length(), 9);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    W.push(g);
  };
  const top = new V(0.1, h * 0.42, 0.05);
  seg(new V(0, 0, 0), new V(0.03, h * 0.2, 0), 0.17, 0.135);
  seg(new V(0.03, h * 0.2, 0), top, 0.135, 0.11);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r(),
      l = h * (0.2 + 0.18 * r()),
      b = top.clone().add(new V(Math.cos(a) * l * 0.75, l * (0.55 + 0.6 * r()), Math.sin(a) * l * 0.75));
    seg(top.clone().add(new V(0, (r() - 0.7) * h * 0.08, 0)), b, 0.065, 0.028);
    for (let k = 0; k < 5; k++) {
      const c = b.clone().add(new V((r() - 0.5) * h * 0.24, (r() - 0.35) * h * 0.2, (r() - 0.5) * h * 0.24));
      seg(b, c, 0.024, 0.009);
      L.push({ p: c.toArray(), r: [h * 0.105, h * 0.075, h * 0.105], n: 520, s: 0.115 });
    }
  }
  return [W, L];
}
// ---------- shop signs: carved boards with raised letters, never a printed plane ----------
const GOLD = named('gold');
const ext = (sh, d, bv = 0.004) =>
  new THREE.ExtrudeGeometry(sh, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: 2,
    curveSegments: 7,
  });
/** outlines from letters.json, joined and shaped; centred, scaled to fit w x h */
function word(C, w, h, d, sx = 1) {
  const P = [];
  for (const gl of C) {
    const sp = new THREE.ShapePath();
    for (const c of gl) {
      if (c[0] == 'M') sp.moveTo(c[1], c[2]);
      else if (c[0] == 'L') sp.lineTo(c[1], c[2]);
      else if (c[0] == 'Q') sp.quadraticCurveTo(...c.slice(1));
      else sp.bezierCurveTo(...c.slice(1));
    }
    if (gl.length) P.push(...sp.toShapes(false));
  }
  const b = new THREE.Box2();
  for (const p of P) for (const q of p.getPoints(4)) b.expandByPoint(q);
  const k = Math.min(w / sx / (b.max.x - b.min.x), h / (b.max.y - b.min.y)),
    g = ext(P, d / k, 0.004 / k);
  g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0);
  g.scale(k * sx, k, k);
  return [g, (b.max.x - b.min.x) * k * sx];
}
const lum = (c) => {
  const q = new THREE.Color(c);
  return q.r * 0.3 + q.g * 0.6 + q.b * 0.1;
};
function signboard(A, B, h, x, G, w, paint, LT) {
  const W = w * 0.62,
    H = 0.56,
    y = G - 0.3,
    [bg, fg] = h.sc,
    ink = lum(bg) > 0.4 ? paint(fg, 0.35) : GOLD;
  B(W + 0.12, H + 0.06, 0.05, paint(fg == '#ffe7b0' || fg == '#f0cf83' ? '#f3e3bd' : fg, 0.4), x, y, 0.125, 0.018);
  B(W, H - 0.06, 0.03, paint(bg, 0.38), x, y, 0.15, 0.006);
  const z = 0.17,
    X = W / 2 - 0.07,
    Y = H / 2 - 0.085;
  for (const s of [-1, 1]) {
    B(2 * X, 0.012, 0.01, ink, x, y + s * Y, z, 0.003);
    B(0.012, 2 * Y, 0.01, ink, x + s * X, y, z, 0.003);
  }
  const [g, tw] = word(LT[h.sign], W - 0.75, 0.37, 0.024, 1.45);
  A.put(g, ink, [x, y, z - 0.004]);
  const a = tw / 2 + 0.16,
    b = X - 0.12;
  if (b - a > 0.12)
    for (const s of [-1, 1]) {
      B(b - a, 0.012, 0.012, ink, x + (s * (a + b)) / 2, y, z, 0.003);
      const q = new THREE.OctahedronGeometry(0.036);
      q.scale(1, 1, 0.5);
      A.put(q, ink, [x + s * a, y, z + 0.002]);
    }
  // swan-neck lamps that light the board
  const dk = paint('#1f2f2c', 0.35);
  for (const u of [-0.36, 0, 0.36]) {
    const X0 = x + u * W,
      c = new THREE.CatmullRomCurve3(
        [
          [0, 0, 0.18],
          [0, 0.2, 0.22],
          [0, 0.3, 0.42],
          [0, 0.22, 0.6],
          [0, 0.13, 0.63],
        ].map((p) => new V(...p)),
      );
    A.put(new THREE.TubeGeometry(c, 18, 0.013, 8), dk, [X0, G + 0.06, 0]);
    const s = new THREE.CylinderGeometry(0.028, 0.115, 0.12, 18, 1, true),
      t = new THREE.CylinderGeometry(0.1, 0.024, 0.1, 18, 1, false);
    A.put(s, dk, [X0, G + 0.13, 0.65], [0.35, 0, 0]);
    A.put(t, named('lampglass2'), [X0, G + 0.1, 0.64], [0.35 + Math.PI, 0, 0]);
    A.ball(0.034, dk, X0, G + 0.075, 0.185);
  }
}
const circ = (r, n = 0) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, Math.PI * 2);
  if (n) {
    const h = new THREE.Path();
    h.absarc(0, 0, n, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return s;
};
const poly = (P) => {
  const s = new THREE.Shape();
  P.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
  return s;
};
/** [raised shapes, engraved strokes on top], in a disc of radius 1 */
const ICON = {
  scissors() {
    const o = [],
      T = (g, x, y, a) => {
        g.rotateZ(a);
        g.translate(x, y, 0);
        o.push(g);
      };
    for (const s of [-1, 1]) {
      T(ext(circ(0.2, 0.115), 0.09, 0.012), s * 0.24, -0.46, 0);
      const b = new THREE.Shape();
      b.moveTo(-0.055, -0.3);
      b.lineTo(0.055, -0.3);
      b.quadraticCurveTo(0.1, 0.3, 0.0, 0.86);
      b.quadraticCurveTo(-0.05, 0.3, -0.055, -0.3);
      T(ext(b, 0.07, 0.012), s * 0.1, -0.05, s * 0.36);
    }
    T(ext(circ(0.05), 0.14, 0.01), 0, 0.03, 0);
    return [o, []];
  },
  fish() {
    const b = new THREE.Shape();
    b.moveTo(-0.72, 0.02);
    b.bezierCurveTo(-0.45, 0.42, 0.15, 0.4, 0.4, 0.06);
    b.lineTo(0.74, 0.34);
    b.quadraticCurveTo(0.6, 0, 0.74, -0.32);
    b.lineTo(0.4, -0.04);
    b.bezierCurveTo(0.15, -0.38, -0.45, -0.36, -0.72, 0.02);
    const h = new THREE.Path();
    h.absarc(-0.48, 0.07, 0.045, 0, Math.PI * 2, true);
    b.holes.push(h);
    const e = [];
    for (const x of [-0.26, -0.04, 0.16]) {
      const c = new THREE.CatmullRomCurve3(
        [
          [x - 0.03, 0.17, 0.115],
          [x + 0.05, 0, 0.115],
          [x - 0.03, -0.15, 0.115],
        ].map((p) => new V(...p)),
      );
      e.push(new THREE.TubeGeometry(c, 10, 0.016, 6));
    }
    return [[ext(b, 0.1, 0.02)], e];
  },
  letter() {
    const r = ext(
        poly([
          [-0.62, -0.4],
          [0.62, -0.4],
          [0.62, 0.4],
          [-0.62, 0.4],
        ]),
        0.09,
        0.02,
      ),
      e = [];
    for (const P of [
      [
        [-0.62, 0.4],
        [0, -0.06],
        [0.62, 0.4],
      ],
      [
        [-0.62, -0.4],
        [-0.16, 0.04],
      ],
      [
        [0.62, -0.4],
        [0.16, 0.04],
      ],
    ])
      for (let i = 1; i < P.length; i++)
        e.push(new THREE.TubeGeometry(new THREE.LineCurve3(new V(...P[i - 1], 0.11), new V(...P[i], 0.11)), 1, 0.018, 6));
    return [[r], e];
  },
  bread() {
    const b = new THREE.Shape();
    b.absellipse(0, 0, 0.74, 0.3, 0, Math.PI * 2);
    const g = ext(b, 0.12, 0.05);
    g.rotateZ(0.35);
    const e = [];
    for (const x of [-0.36, -0.12, 0.12, 0.36]) {
      const t = new THREE.TubeGeometry(
        new THREE.LineCurve3(new V(x - 0.08, -0.15, 0.175), new V(x + 0.08, 0.15, 0.175)),
        1,
        0.024,
        6,
      );
      t.rotateZ(0.35);
      e.push(t);
    }
    return [[g], e];
  },
  anchor() {
    const o = [],
      b = ext(
        poly([
          [-0.05, -0.62],
          [0.05, -0.62],
          [0.05, 0.42],
          [-0.05, 0.42],
        ]),
        0.09,
        0.012,
      ),
      r = ext(circ(0.15, 0.08), 0.09, 0.012);
    r.translate(0, 0.56, 0);
    const c = ext(
        poly([
          [-0.3, 0.2],
          [0.3, 0.2],
          [0.3, 0.29],
          [-0.3, 0.29],
        ]),
        0.09,
        0.012,
      ),
      a = new THREE.Shape();
    a.absarc(0, -0.06, 0.62, Math.PI * 1.12, Math.PI * 1.88, false);
    a.absarc(0, -0.02, 0.5, Math.PI * 1.86, Math.PI * 1.14, true);
    o.push(b, r, c, ext(a, 0.09, 0.012));
    for (const s of [-1, 1])
      o.push(
        ext(
          poly(
            [
              [s * 0.7, -0.1],
              [s * 0.42, -0.2],
              [s * 0.66, -0.44],
            ].sort((p, q) => s * (p[1] - q[1])),
          ),
          0.09,
          0.012,
        ),
      );
    return [o, []];
  },
  clock() {
    const o = [ext(circ(0.7, 0.58), 0.09, 0.012)],
      r = (w, l, a) => {
        const g = ext(
          poly([
            [-w, -0.08],
            [w, -0.08],
            [w * 0.6, l],
            [-w * 0.6, l],
          ]),
          0.07,
          0.008,
        );
        g.rotateZ(a);
        o.push(g);
      };
    r(0.04, 0.48, -0.5);
    r(0.05, 0.32, 1.1);
    for (let k = 0; k < 12; k++) {
      const g = ext(
        poly([
          [-0.018, 0.44],
          [0.018, 0.44],
          [0.018, 0.53],
          [-0.018, 0.53],
        ]),
        0.05,
        0.005,
      );
      g.rotateZ((k * Math.PI) / 6);
      o.push(g);
    }
    return [o, []];
  },
};
function blade(A, B, h, x, G, paint, iron) {
  const y = G + 0.98,
    z = 0.84,
    R = 0.46;
  A.cyl(0.02, 1.4, iron, x, y + 0.66, 0.66, [Math.PI / 2, 0, 0], 10);
  A.ball(0.034, iron, x, y + 0.66, 1.37);
  A.cyl(0.07, 0.03, iron, x, y + 0.66, 0.03, [Math.PI / 2, 0, 0], 16);
  {
    const p = [];
    for (let k = 0; k <= 46; k++) {
      const t = k / 46,
        a = t * Math.PI * 3.3,
        r = 0.17 * (1 - t * 0.78);
      p.push(new V(0, -0.19 + r * Math.cos(a), 0.24 + r * Math.sin(a)));
    }
    A.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 60, 0.01, 7), iron, [x, y + 0.64, 0]);
  }
  for (const q of [-0.2, 0.2]) {
    A.cyl(0.007, 0.24, iron, x, y + 0.53, z + q, [0, 0, 0], 6);
  }
  const bg = lum(h.sc[0]) > 0.4 ? h.sc[1] : h.sc[0],
    d = new THREE.CylinderGeometry(R, R, 0.07, 56);
  d.rotateZ(Math.PI / 2);
  A.put(d, paint(bg, 0.35), [x, y, z]);
  for (const s of [-1, 1]) {
    for (const [r, t] of [
      [R - 0.012, 0.026],
      [R - 0.075, 0.008],
    ])
      A.put(new THREE.TorusGeometry(r, t, 10, 64), GOLD, [x + s * 0.034, y, z], [0, Math.PI / 2, 0]);
    const [o, e] = ICON[h.icon]();
    for (const g of o) {
      g.scale(R * 0.78, R * 0.78, R * 0.45);
      A.put(g, GOLD, [x + s * 0.034, y, z], [0, (s * Math.PI) / 2, 0]);
    }
    for (const g of e) {
      g.scale(R * 0.78, R * 0.78, R * 0.45);
      A.put(g, paint(bg, 0.5), [x + s * 0.034, y, z], [0, (s * Math.PI) / 2, 0]);
    }
  }
}
/** the row. spec: {z,w,floors,wall,kind,trim,shut,door,roof:'gable'|'eaves',aw,sign,sc} */
export function row(H, X, LT) {
  const A = new Builder(),
    M = new Map(),
    paint = (c, r = 0.5) => {
      const k = c + r;
      if (!M.has(k)) M.set(k, named('paint', { color: c, roughness: r }));
      return M.get(k);
    },
    pane = named('pane'),
    slate = named('slate'),
    iron = paint('#23262c', 0.4),
    lampG = named('lampglass'),
    LV = [],
    FL = [];
  const br = new Map(),
    wallM = (k, c) => {
      const n = k + ' ' + c;
      if (!br.has(n)) br.set(n, named(n));
      return br.get(n);
    };
  H.forEach((h, i) => {
    const r = rnd(i * 77 + 5),
      w = h.w - 0.03,
      G = 3.7,
      F = 3.05,
      top = G + (h.floors - 1) * F + 0.35,
      D = 8,
      wall = wallM(h.kind, h.wall),
      tr = paint(h.trim, 0.45),
      sh = paint(h.shut, 0.45),
      dr = paint(h.door, 0.35),
      gable = h.roof == 'gable',
      rise = gable ? w * 0.52 : 2.6,
      nw = w > 8.4 ? 4 : 3;
    A.at([X, 0, h.z], [0, Math.PI / 2, 0], 1, () => {
      const B = (a, b, c, m, x, y, z, q = 0) => A.box(a, b, c, m, x, y, z, q);
      // front wall with real openings
      const S = new THREE.Shape();
      S.moveTo(-w / 2, 0);
      S.lineTo(w / 2, 0);
      S.lineTo(w / 2, top);
      if (gable) S.lineTo(0, top + rise);
      S.lineTo(-w / 2, top);
      const hole = (x, y, a, b) => {
        const p = new THREE.Path();
        p.moveTo(x - a / 2, y - b / 2);
        p.lineTo(x - a / 2, y + b / 2);
        p.lineTo(x + a / 2, y + b / 2);
        p.lineTo(x + a / 2, y - b / 2);
        S.holes.push(p);
      };
      const win = (x, y, a, b, shut, blind) => {
        hole(x, y, a, b);
        A.box(a + 0.02, b + 0.02, 0.02, pane, x, y, -0.17, 0);
        const f = 0.055;
        for (const s of [-1, 1]) {
          B(f, b, 0.07, tr, x + s * (a / 2 - f / 2), y, -0.13);
          B(a, f, 0.07, tr, x, y + s * (b / 2 - f / 2), -0.13);
        }
        B(a, 0.05, 0.06, tr, x, y, -0.125);
        for (const s of a > 1.1 ? [-1 / 6, 1 / 6] : [0]) B(0.028, b, 0.04, tr, x + s * a, y, -0.135);
        if (blind > 0) {
          B(a - 0.1, b * blind, 0.012, paint('#efe4cd', 0.8), x, y + b / 2 - (b * blind) / 2 - 0.04, -0.152);
        }
        const t = 0.105;
        for (const s of [-1, 1]) B(t, b + 0.02, 0.05, tr, x + s * (a / 2 + t / 2), y, 0.02, 0.008);
        B(a + 2 * t + 0.1, 0.16, 0.09, tr, x, y + b / 2 + 0.08, 0.035, 0.012);
        B(a + 2 * t + 0.2, 0.045, 0.14, tr, x, y + b / 2 + 0.18, 0.055, 0.012);
        B(a + 2 * t + 0.12, 0.07, 0.17, tr, x, y - b / 2 - 0.035, 0.06, 0.014);
        if (shut)
          for (const s of [-1, 1]) {
            const W = a * 0.5,
              cx = x + s * (a / 2 + t + W / 2 + 0.015);
            B(W, b + 0.04, 0.028, sh, cx, y, 0.022, 0.004);
            for (const q of [-1, 1]) {
              B(0.06, b + 0.04, 0.05, sh, cx + q * (W / 2 - 0.03), y, 0.034, 0.006);
            }
            for (const q of [-1, 0, 1]) B(W, 0.075, 0.05, sh, cx, y + q * (b / 2 - 0.02), 0.034, 0.006);
            const n = Math.round(b / 0.062);
            for (let k = 1; k < n; k++) {
              const yy = y - b / 2 + (k * b) / n;
              if (Math.abs(yy - y) < 0.05) continue;
              A.box(W - 0.11, 0.045, 0.012, sh, cx, yy, 0.044, 0, [-0.55, 0, 0]);
            }
          }
      };
      for (let f = 1; f < h.floors; f++)
        for (let k = 0; k < nw; k++) {
          const x = ((k - (nw - 1) / 2) * (w - 0.5)) / nw,
            y = G + (f - 1) * F + 1.72,
            a = 0.92,
            b = 1.62;
          win(x, y, a, b, 1, r() < 0.55 ? 0.18 + 0.4 * r() : 0);
          if (f == 1 && (k + i) % 2 == 0) {
            B(1.12, 0.2, 0.24, tr, x, y - b / 2 - 0.02, 0.24, 0.012);
            LV.push({ at: h.z, x, y: y - b / 2 + 0.14, z: 0.24, w: 0.52 });
          }
        }
      if (gable) win(0, top + rise * 0.36, 0.8, 1.15, 0, 0.25);
      // shop: a painted timber front
      const sx = -w * 0.17,
        sw = w * 0.52,
        sy = 1.72,
        sb = 2.1;
      hole(sx, sy, sw, sb);
      A.box(sw, sb, 0.02, named('goods' + i, { map: goods(i * 13 + 2) }), sx, sy, -0.3, 0);
      A.box(sw + 0.04, sb + 0.04, 0.012, named('shopglass'), sx, sy, -0.12, 0);
      for (let k = 0; k <= 3; k++) B(0.07, sb, 0.1, sh, sx - sw / 2 + (k * sw) / 3, sy, -0.09);
      B(sw, 0.07, 0.1, sh, sx, sy + sb * 0.22, -0.09);
      const dx = w * 0.33,
        dw = 1.12,
        db = 2.35;
      hole(dx, db / 2 + 0.28, dw, db);
      B(dw - 0.1, db - 0.05, 0.06, dr, dx, db / 2 + 0.27, -0.18, 0.01);
      B(0.62, 1.0, 0.03, pane, dx, db / 2 + 0.7, -0.145);
      for (const s of [-1, 1]) B(0.05, 1.08, 0.05, dr, dx + s * 0.335, db / 2 + 0.7, -0.135, 0.01);
      B(0.72, 0.05, 0.05, dr, dx, db / 2 + 1.22, -0.135, 0.01);
      B(0.72, 0.05, 0.05, dr, dx, db / 2 + 0.18, -0.135, 0.01);
      B(0.66, 0.62, 0.03, dr, dx, db / 2 - 0.36, -0.14, 0.02);
      A.ball(0.035, paint('#c9a14a', 0.25), dx - 0.42, db / 2 + 0.18, -0.1);
      for (const s of [-1, 1]) B(0.13, db + 0.3, 0.07, tr, dx + s * (dw / 2 + 0.065), db / 2 + 0.2, 0.03, 0.01);
      B(1.6, 0.14, 0.55, wallM('stone', '#c9c4bb'), dx, 0.07, 0.24, 0.02);
      B(1.4, 0.14, 0.3, wallM('stone', '#c9c4bb'), dx, 0.21, 0.12, 0.02);
      for (const x of [-w / 2 + 0.14, sx + sw / 2 + 0.14, w / 2 - 0.14])
        B(0.22, G - 0.55, 0.1, sh, x, (G - 0.55) / 2, 0.04, 0.012);
      B(w * 0.6, 0.6, 0.07, sh, sx, 0.31, 0.03, 0.012);
      for (let k = 0; k < 4; k++)
        B((w * 0.6) / 4 - 0.16, 0.36, 0.03, sh, sx - w * 0.3 + ((k + 0.5) * w * 0.6) / 4, 0.31, 0.07, 0.02);
      B(w, 0.62, 0.12, sh, 0, G - 0.3, 0.05, 0.012);
      B(w + 0.06, 0.07, 0.24, tr, 0, G + 0.045, 0.09, 0.015);
      B(w + 0.02, 0.05, 0.17, tr, 0, G - 0.63, 0.07, 0.012);
      signboard(A, B, h, sx, G, w, paint, LT);
      // awning with a scalloped edge
      const aw = named('cloth', { map: cloth(h.aw[0], h.aw[1]) }),
        aW = sw + 0.3;
      {
        const n = 28,
          p = [],
          u = [],
          ix = [];
        for (let a = 0; a <= n; a++)
          for (let b = 0; b <= 6; b++) {
            const t = b / 6,
              x = -aW / 2 + (aW * a) / n;
            p.push(sx + x, G - 0.72 - 0.62 * t - 0.05 * Math.sin(Math.PI * t) - 0.012 * Math.sin(a * 1.4) * t, 0.1 + 1.15 * t);
            u.push(a / n, 1 - t * 0.8);
          }
        for (let a = 0; a < n; a++)
          for (let b = 0; b < 6; b++) {
            const k = a * 7 + b;
            ix.push(k, k + 1, k + 7, k + 7, k + 1, k + 8);
          }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
        g.setIndex(ix);
        g.computeVertexNormals();
        A.put(g, aw);
        const m = 14,
          s2 = new THREE.Shape();
        s2.moveTo(-aW / 2, 0);
        for (let k = 0; k < m; k++) {
          const x0 = -aW / 2 + (k * aW) / m,
            x1 = x0 + aW / m;
          s2.absarc((x0 + x1) / 2, -0.13, aW / m / 2, Math.PI, 2 * Math.PI, false);
        }
        s2.lineTo(aW / 2, 0);
        const g2 = new THREE.ShapeGeometry(s2, 5),
          uu = g2.attributes.uv,
          pp = g2.attributes.position;
        for (let k = 0; k < pp.count; k++) uu.setXY(k, pp.getX(k) / aW + 0.5, 0.1);
        A.put(g2, aw, [sx, G - 1.335, 1.255]);
      }
      for (const s of [-1, 1]) A.cyl(0.012, 1.25, iron, sx + s * (aW / 2 - 0.03), G - 1.05, 0.66, [1.05, 0, 0], 6);
      if (h.icon) blade(A, B, h, w * 0.4, G, paint, iron);
      // lantern by the door, down-pipe
      B(0.05, 0.05, 0.3, iron, dx - 0.85, 2.75, 0.18);
      A.cyl(0.075, 0.26, lampG, dx - 0.85, 2.56, 0.32, [0, 0, 0], 6, 0.1);
      A.cyl(0.12, 0.1, iron, dx - 0.85, 2.74, 0.32, [0, 0, 0], 6, 0.02);
      A.cyl(0.05, top - 0.2, tr, w / 2 - 0.02, top / 2, 0.09, [0, 0, 0], 10);
      for (let f = 1; f < h.floors; f++)
        if (f > 1 && h.kind == 'brick') B(w, 0.12, 0.05, tr, 0, G + (f - 1) * F + 0.18, 0.02, 0.01);
      if (h.kind == 'clap') for (const s of [-1, 1]) B(0.17, top - G, 0.05, tr, s * (w / 2 - 0.085), (top + G) / 2, 0.02, 0.008);
      const g = new THREE.ExtrudeGeometry(S, { depth: 0.24, bevelEnabled: false });
      A.put(g, wall, [0, 0, -0.24]);
      A.box(w, top, D - 0.3, wall, 0, top / 2, -D / 2 - 0.2, 0);
      A.box(w - 0.3, top - 0.3, 0.02, paint('#17131a', 0.9), 0, top / 2, -0.32, 0);
      // roof
      const RP = (P) => {
        const a = P.map((p) => new V(...p)),
          U = a[1].clone().sub(a[0]),
          L = U.length();
        U.normalize();
        const N = new V().crossVectors(U, a[3].clone().sub(a[0])).normalize(),
          W = new V().crossVectors(N, U),
          q = [],
          u = [];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          q.push(...a[k].toArray());
          const d = a[k].clone().sub(a[0]);
          u.push(d.dot(U) / 2.6, d.dot(W) / 2.6);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
        g.computeVertexNormals();
        A.put(g, slate);
      };
      if (gable) {
        const o = 0.32,
          k = rise / (w / 2),
          y0 = top - o * k,
          yr = top + rise + 0.05;
        RP(
          [
            [-w / 2 - o, y0, 0.42],
            [-w / 2 - o, y0, -D],
            [0, yr, -D],
            [0, yr, 0.42],
          ].map((p) => p),
        );
        RP([
          [w / 2 + o, y0, -D],
          [w / 2 + o, y0, 0.42],
          [0, yr, 0.42],
          [0, yr, -D],
        ]);
        const L = Math.hypot(w / 2 + o, yr - y0),
          a = Math.atan2(yr - y0, w / 2 + o);
        for (const s of [-1, 1]) {
          A.box(L, 0.24, 0.07, tr, (s * (w / 2 + o)) / 2, (y0 + yr) / 2 - 0.13, 0.4, 0.01, [0, 0, -s * a]);
          A.box(L, 0.05, 0.42, tr, (s * (w / 2 + o)) / 2, (y0 + yr) / 2 - 0.06, 0.2, 0, [0, 0, -s * a]);
        }
        A.cyl(0.05, 0.9, tr, 0, yr + 0.1, 0.4, [0, 0, 0], 8, 0.02);
      } else {
        const o = 0.42;
        RP([
          [-w / 2 - 0.05, top + 0.1, o],
          [w / 2 + 0.05, top + 0.1, o],
          [w / 2 + 0.05, top + rise, -3.4],
          [-w / 2 - 0.05, top + rise, -3.4],
        ]);
        B(w + 0.1, 0.3, 0.16, tr, 0, top - 0.02, 0.08, 0.012);
        B(w + 0.14, 0.06, 0.46, tr, 0, top + 0.1, 0.22, 0.012);
        A.cyl(0.07, w + 0.1, tr, 0, top + 0.1, 0.46, [0, 0, Math.PI / 2], 10);
        const nd = Math.round(w / 0.42);
        for (let k = 0; k < nd; k++) B(0.12, 0.16, 0.22, tr, -w / 2 + ((k + 0.5) * w) / nd, top - 0.0, 0.18, 0.01);
        for (const s of w > 8.3 ? [-0.27, 0.27] : [0]) {
          const x = s * w,
            y = top + 1.15,
            z = -0.55;
          A.box(1.25, 1.5, 2.2, tr, x, y, z - 1.1, 0.02);
          A.box(0.78, 1.0, 0.03, pane, x, y, z + 0.02, 0);
          B(0.05, 1.0, 0.04, tr, x, y, z + 0.03);
          B(0.78, 0.05, 0.04, tr, x, y, z + 0.03);
          RP([
            [x - 0.85, y + 0.62, z + 0.25],
            [x - 0.85, y + 0.62, z - 2.4],
            [x, y + 1.28, z - 2.4],
            [x, y + 1.28, z + 0.25],
          ]);
          RP([
            [x + 0.85, y + 0.62, z - 2.4],
            [x + 0.85, y + 0.62, z + 0.25],
            [x, y + 1.28, z + 0.25],
            [x, y + 1.28, z - 2.4],
          ]);
          const t = new THREE.Shape();
          t.moveTo(-0.72, 0);
          t.lineTo(0.72, 0);
          t.lineTo(0, 0.56);
          A.put(new THREE.ShapeGeometry(t), tr, [x, y + 0.7, z + 0.02]);
        }
      }
      const cx = (i % 2 ? -1 : 1) * w * 0.32,
        cy = top + rise * 0.75;
      A.box(0.85, 2.6, 0.85, wallM('brick', '#a5543f'), cx, cy, -2.6, 0.01);
      A.box(1.0, 0.14, 1.0, wallM('stone', '#c9c4bb'), cx, cy + 1.3, -2.6, 0.02);
      for (const s of [-0.2, 0.2]) A.cyl(0.12, 0.42, wallM('stone', '#b5673f'), cx + s, cy + 1.56, -2.6, [0, 0, 0], 12, 0.1);
    });
  });
  return { g: A.done(), boxes: LV };
}
