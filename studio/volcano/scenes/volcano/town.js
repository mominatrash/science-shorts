/** Heimaey, winter 1973: houses with ribbed iron roofs, the street between them, lamps, the ground, the hill where it opens. */
import * as THREE from 'three';
import { boxUV, Builder, M, canvasTex, lin, n2, prep, rnd, ss, tex, v2 } from '../../engine/kit.js';
import { terrain } from '../../parts/winter.js';

const PI = Math.PI;
const hex = (c) => new THREE.Color(c);

/** a normal map of ribs that run up the wall; one tile is one rib */
function ribMap() {
  const n = 64,
    c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = c.height = n;
  for (let i = 0; i < n; i++) {
    const a = -Math.cos((i / n) * 2 * PI) * 0.75,
      l = Math.hypot(a, 1);
    x.fillStyle = `rgb(${((a / l) * 0.5 + 0.5) * 255},128,${((1 / l) * 0.5 + 0.5) * 255})`;
    x.fillRect(i, 0, 1, n);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 0.13, 1);
  t.updateMatrix();
  return t;
}
/** what a window shows: a dark room or a lit one behind its curtains */
function pane(lit, seed) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    q = rnd(seed),
    [W, H] = [320, 400];
  c.width = W;
  c.height = H;
  const g = x.createLinearGradient(0, 0, 0, H);
  for (const [a, b] of lit ? [[0, '#ffd58a'], [0.6, '#f0a850'], [1, '#a8602a']] : [[0, '#1c2536'], [0.7, '#121826'], [1, '#0c1018']]) g.addColorStop(a, b);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  const cloth = ['#e9dfca', '#c96a4a', '#7fa39a', '#d8b25a'][Math.floor(q() * 4)];
  for (const s of [0, 1]) {
    const w = W * (0.2 + 0.14 * q());
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * w,
        k = 0.62 + 0.38 * Math.sin(i * 2.4 + seed) ** 2,
        col = hex(cloth).multiplyScalar(k * (lit ? 0.95 : 0.4));
      x.fillStyle = `rgb(${col.convertLinearToSRGB().toArray().map((v) => Math.min(255, v * 255) | 0)})`;
      x.beginPath();
      const X = (v) => (s ? W - v : v);
      x.moveTo(X(a), 0);
      x.lineTo(X(a + w / 9 + 1), 0);
      x.quadraticCurveTo(X(a * 0.8 + w / 9), H * 0.6, X((a + w / 9) * 0.86 + 1), H);
      x.lineTo(X(a * 0.86), H);
      x.fill();
    }
  }
  x.fillStyle = lit ? 'rgba(255,236,200,.75)' : 'rgba(150,160,180,.35)';
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(W, 0);
  x.lineTo(W, 46);
  for (let i = 12; i >= 0; i--) x.quadraticCurveTo(((i + 0.5) / 13) * W + 6, 62, (i / 13) * W, 44);
  x.fill();
  return canvasTex(c);
}

export async function stuffs() {
  const rough = await tex('granite_n.png', 0, 0.8),
    grit = await tex('river_small_rocks_diff_1k.jpg', 1, 0.9),
    gritN = await tex('river_small_rocks_nor_gl_1k.jpg', 0, 0.9),
    chips = await tex('river_small_rocks_diff_1k.jpg', 1, 2.1),
    chipsN = await tex('river_small_rocks_nor_gl_1k.jpg', 0, 2.1),
    board = await tex('clap_d.png', 1),
    boardN = await tex('clap_n.png'),
    ribs = ribMap(),
    m = { ribs, rough };
  m.wall = (c) => M({ map: board, color: hex(c).multiplyScalar(1.08), roughness: 0.78, normalMap: boardN, normalScale: v2(1.1) });
  m.iron = (c) => M({ color: hex(c), roughness: 0.5, metalness: 0.05, normalMap: ribs, normalScale: v2(1) });
  m.roof = (c) => M({ color: hex(c), roughness: 0.42, metalness: 0.08 });
  m.ice = M({ color: lin(0.7, 0.82, 0.95), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.lampOn = M({ color: lin(1, 0.86, 0.6), emissive: lin(1, 0.72, 0.36), emissiveIntensity: 5 });
  m.trim = M({ color: hex('#efe9dc'), roughness: 0.6 });
  m.dark = M({ color: hex('#2b2a30'), roughness: 0.6 });
  m.steel = M({ color: hex('#7d828a'), roughness: 0.38, metalness: 0.75 });
  m.plinth = M({ color: hex('#8c8880'), roughness: 0.95, normalMap: rough, normalScale: v2(0.9) });
  // tar with its chippings showing; the colours of the points carry patches, wear and dirt
  m.asphalt = M({ map: chips, vertexColors: true, roughness: 0.74, normalMap: chipsN, normalScale: v2(0.75) });
  m.snow = M({ vertexColors: true, roughness: 0.7, normalMap: rough, normalScale: v2(0.6) });
  m.slab = M({ color: lin(0.3, 0.29, 0.27), roughness: 0.88, normalMap: rough, normalScale: v2(0.7) });
  m.ash = M({ map: grit, color: lin(0.22, 0.2, 0.2), roughness: 0.95, normalMap: gritN, normalScale: v2(1.2) });
  m.field = M({ vertexColors: true, roughness: 0.94, normalMap: gritN, normalScale: v2(0.5) });
  for (const k of ['plinth', 'slab']) m[k].userData.metres = 1;
  m.off = [1, 2, 3].map((i) => M({ map: pane(0, i * 7), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06 }));
  m.on = [4, 5].map((i) => {
    const t = pane(1, i * 7);
    return M({ map: t, roughness: 0.4, emissive: lin(1, 1, 1), emissiveMap: t, emissiveIntensity: 1.1 });
  });
  return m;
}

/** ribbed iron, w wide and l long, lying in the plane z = 0 with its ribs along y */
export function ribbed(w, l, pitch = 0.13, amp = 0.02) {
  const n = Math.max(6, Math.round((w / pitch) * 6)),
    g = new THREE.PlaneGeometry(w, l, n, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, amp * Math.cos(((p.getX(i) + w / 2) / pitch) * 2 * PI));
  g.computeVertexNormals();
  return g;
}

/** a wall with its openings cut out: outline and holes [cx, y0, w, h] */
function wall(outline, holes, thick) {
  const s = new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)));
  for (const [cx, y, w, h] of holes) {
    const o = new THREE.Path();
    o.moveTo(cx - w / 2, y);
    o.lineTo(cx - w / 2, y + h);
    o.lineTo(cx + w / 2, y + h);
    o.lineTo(cx + w / 2, y);
    o.closePath();
    s.holes.push(o);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick);
  return g; // the uv of an extruded shape are its own x and y: metres
}
/** frame, sash bars, sill and pane in an opening of the plane z = 0 */
export function windowIn(B, m, [cx, y, w, h], glass, trim = m.trim) {
  const f = 0.07,
    z = -0.04;
  for (const s of [-1, 1]) B.box(f, h + 0.1, 0.12, trim, cx + s * (w / 2), y + h / 2, z + 0.02, 0.012);
  B.box(w + 0.16, f, 0.14, trim, cx, y + h, z + 0.03, 0.012);
  B.box(w + 0.24, 0.055, 0.24, trim, cx, y - 0.01, z + 0.07, 0.012);
  const side = w > 1.2 ? w * 0.18 : 0;
  B.box(0.045, h, 0.07, trim, cx + side, y + h / 2, z, 0.008);
  B.box(w / 2 + (side ? side : 0), 0.045, 0.07, trim, cx + (side ? -w / 2 + (w / 2 + side) / 2 : w / 4), y + h * 0.7, z, 0.008);
  if (glass) B.put(new THREE.PlaneGeometry(w, h), glass, [cx, y + h / 2, z - 0.03]);
}
function door(B, m, [cx, y, w, h], col, lit) {
  const p = M({ color: hex(col), roughness: 0.5 });
  B.box(w, h, 0.06, p, cx, y + h / 2, -0.06, 0.01);
  for (const s of [-1, 1]) B.box(0.09, h + 0.09, 0.12, m.trim, cx + s * (w / 2 + 0.03), y + h / 2, 0.0, 0.012);
  B.box(w + 0.24, 0.1, 0.14, m.trim, cx, y + h + 0.03, 0.0, 0.012);
  B.box(w * 0.62, h * 0.3, 0.02, m.trim, cx, y + h * 0.73, -0.03, 0.006);
  B.put(new THREE.PlaneGeometry(w * 0.52, h * 0.24), lit ? m.on[0] : m.off[0], [cx, y + h * 0.73, -0.018]);
  B.box(w * 0.62, h * 0.32, 0.02, p, cx, y + h * 0.27, -0.028, 0.006);
  B.ball(0.032, m.steel, cx + w * 0.38, y + h * 0.47, 0.0);
  // a little roof on two brackets, and the steps
  B.box(w + 0.7, 0.05, 0.75, m.dark, cx, y + h + 0.36, 0.34, 0.01, [0.16, 0, 0]);
  for (const s of [-1, 1]) B.box(0.05, 0.05, 0.62, m.trim, cx + s * (w / 2 + 0.2), y + h + 0.16, 0.28, 0.008, [0.55, 0, 0]);
  // a lamp on the wall beside it
  B.cyl(0.05, 0.05, m.dark, cx + w / 2 + 0.3, y + h * 0.86, 0.03, [PI / 2, 0, 0], 12);
  B.cyl(0.075, 0.1, m.dark, cx + w / 2 + 0.3, y + h * 0.86 + 0.05, 0.13, [0, 0, 0], 14, 0.05);
  B.ball(0.055, m.lampOn, cx + w / 2 + 0.3, y + h * 0.86 - 0.02, 0.13);
  const n = Math.max(1, Math.round(y / 0.17));
  for (let i = 0; i < n; i++) B.box(w + 0.5, (y / n) * (n - i), 0.3, m.plinth, cx, ((y / n) * (n - i)) / 2, 0.16 + i * 0.29, 0.014);
}

/**
 * A house; its gables look along its own z. spec: { at: [x, y, z], ry, w, d, h (eaves), rise, wall, roof, ribbed (walls of
 * iron), front, back, left, right: openings [cx, y, w, h, 'on' | 'off' | 'door' | 'hole', colour], chimney, open (no floor) }
 */
export function house(B, m, o) {
  const { w = 7, d = 9, h = 3, rise = 2.6, foot = 0.5 } = o,
    q = rnd(Math.round(o.at[0] * 31 + o.at[2] * 17) + 5),
    W = o.ribbed ? m.iron(o.wall) : m.wall(o.wall),
    R = m.roof(o.roof),
    top = foot + h,
    t = 0.2;
  const face = (list = [], outline, put) => {
    const holes = list.map((e) => e.slice(0, 4));
    put(() => {
      B.put(wall(outline, holes, t), W);
      for (const e of list) {
        if (e[4] === 'door') door(B, m, e, e[5] ?? '#7a2f2a', false);
        else windowIn(B, m, e, e[4] === 'hole' ? null : e[4] === 'on' ? m.on[Math.floor(q() * 2)] : m.off[Math.floor(q() * 3)]);
      }
    });
  };
  const gable = [[-w / 2, foot], [w / 2, foot], [w / 2, top], [0, top + rise], [-w / 2, top]],
    flat = [[-d / 2, foot], [d / 2, foot], [d / 2, top], [-d / 2, top]];
  B.at(o.at, [0, o.ry ?? 0, 0], 1, () => {
    face(o.front, gable, (fn) => B.at([0, 0, d / 2], [0, 0, 0], 1, fn));
    face(o.back, gable, (fn) => B.at([0, 0, -d / 2], [0, PI, 0], 1, fn));
    face(o.right, flat, (fn) => B.at([w / 2, 0, 0], [0, PI / 2, 0], 1, fn));
    face(o.left, flat, (fn) => B.at([-w / 2, 0, 0], [0, -PI / 2, 0], 1, fn));
    B.box(w + 0.08, foot + 1.2, d + 0.08, m.plinth, 0, foot / 2 - 0.6, 0, 0.02);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        B.box(0.16, h - 0.02, 0.035, m.trim, a * (w / 2 - 0.07), foot + h / 2, b * (d / 2 + 0.012), 0.008);
        B.box(0.035, h - 0.02, 0.16, m.trim, a * (w / 2 + 0.012), foot + h / 2, b * (d / 2 - 0.07), 0.008);
      }
    for (const a of [-1, 1]) {
      B.box(0.03, 0.17, d - 0.3, m.trim, a * (w / 2 + 0.01), top - 0.1, 0, 0.006);
      B.box(0.05, 0.07, d + 0.12, m.trim, a * (w / 2 + 0.03), foot + 0.02, 0, 0.01);
      B.box(w + 0.12, 0.07, 0.05, m.trim, 0, foot + 0.02, a * (d / 2 + 0.03), 0.01);
    }
    // the roof: two sheets of ribbed iron on boards, white boards along the gables, gutters, a ridge
    const a = Math.atan2(rise, w / 2),
      over = 0.28,
      L = Math.hypot(rise, w / 2) + over,
      D = d + 0.62;
    for (const s of [-1, 1]) {
      const cx = (s * (w / 2 + over * Math.cos(a))) / 2,
        cy = top + rise - ((w / 2 + over * Math.cos(a)) * Math.tan(a)) / 2;
      B.at([cx, cy, 0], [0, 0, -s * a], 1, () => {
        B.box(L, 0.07, D - 0.06, m.trim, 0, 0.0, 0, 0);
        B.put(ribbed(D, L + 0.05), R, [s * 0.02, 0.062, 0], [-PI / 2, 0, PI / 2]);
        for (const e of [-1, 1]) B.box(L + 0.02, 0.2, 0.035, m.trim, 0, -0.02, e * (D / 2), 0.008);
      });
      const gx = s * (w / 2 + over * Math.cos(a) + 0.05),
        gy = top - over * Math.sin(a) - 0.02;
      B.cyl(0.055, D, m.steel, gx, gy, 0, [PI / 2, 0, 0], 10);
      for (let z = -D / 2 + 0.2; z < D / 2; z += 0.08 + 0.22 * q()) if (q() > 0.35) {
        const l = 0.08 + 0.3 * q() ** 2;
        B.cyl(0.004, l, m.ice, gx, gy - 0.05 - l / 2, z, [0, 0, 0], 6, 0.017);
      }
      B.cyl(0.035, gy - 0.1, m.steel, s * (w / 2 + 0.06), gy / 2 + 0.02, d / 2 - 0.12, [0, 0, 0], 8);
    }
    B.cyl(0.085, D + 0.02, R, 0, top + rise + 0.075, 0, [PI / 2, 0, 0], 12);
    const [kx, kz] = o.chimney ?? [0.5, -d * 0.2];
    B.box(0.55, 1.7, 0.55, m.plinth, kx, top + rise + 0.1, kz, 0.02);
    B.box(0.68, 0.1, 0.68, m.trim, kx, top + rise + 0.98, kz, 0.02);
    B.cyl(0.11, 0.24, m.dark, kx, top + rise + 1.12, kz, [0, 0, 0], 12);
    if (o.aerial) {
      const [x, z] = o.aerial;
      B.cyl(0.02, 2.2, m.steel, x, top + rise + 0.9, z, [0, 0, 0], 6);
      for (let i = 0; i < 5; i++) B.cyl(0.009, 0.9 - i * 0.1, m.steel, x, top + rise + 1.95, z - 0.4 + i * 0.2, [0, 0, PI / 2], 5);
      B.cyl(0.012, 1.0, m.steel, x, top + rise + 1.95, z, [PI / 2, 0, 0], 5);
    }
  });
}

/** a street lamp: concrete post, bent arm, enamel head; `burns` puts a glowing bulb in it */
export function lamp(B, m, x, y, z, side = 1, burns = true) {
  B.cyl(0.11, 5.6, m.plinth, x, y + 2.8, z, [0, 0, 0], 12, 0.07);
  const c = new THREE.CatmullRomCurve3([[0, 5.5], [0.05, 6.0], [0.5, 6.3], [1.25, 6.32]].map(([a, b]) => new THREE.Vector3(x + side * a, y + b, z)));
  B.put(new THREE.TubeGeometry(c, 20, 0.035, 8), m.steel);
  B.cyl(0.12, 0.14, m.steel, x + side * 1.3, y + 6.3, z, [0, 0, 0], 14, 0.07);
  B.cyl(0.26, 0.1, m.steel, x + side * 1.3, y + 6.2, z, [0, 0, 0], 20, 0.12);
  B.ball(0.1, burns ? (m.bulb ??= M({ color: lin(1, 0.8, 0.5), emissive: lin(1, 0.72, 0.38), emissiveIntensity: 9 })) : m.trim, x + side * 1.3, y + 6.13, z);
}

/** a picket fence from a to b on the ground */
export function fence(B, m, [x0, z0], [x1, z1], H, col = m.trim) {
  const L = Math.hypot(x1 - x0, z1 - z0),
    n = Math.round(L / 0.16),
    ry = -Math.atan2(z1 - z0, x1 - x0),
    q = rnd(Math.round(x0 * 9 + z0 * 3));
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      x = x0 + (x1 - x0) * u,
      z = z0 + (z1 - z0) * u,
      y = H(x, z);
    B.box(0.085, 0.86 + 0.02 * q(), 0.022, col, x, y + 0.5, z, 0.006, [0, ry, 0.02 * (q() - 0.5)]);
    if (i % 12 === 0) B.box(0.09, 1.02, 0.09, col, x, y + 0.5, z, 0.01, [0, ry, 0]);
  }
  for (const h of [0.3, 0.74]) B.box(L, 0.07, 0.03, col, (x0 + x1) / 2, (H(x0, z0) + H(x1, z1)) / 2 + h, (z0 + z1) / 2, 0.006, [0, ry, Math.atan2(H(x1, z1) - H(x0, z0), L)]);
}

/** the ground of the street scene: flat where people are, rising to the field that opens */
export const FISSURE = -71;
export const rises = (x, z) => 7.5 * ss(-30, FISSURE + 4, z) + 0.5 * ss(-26, -50, z) * n2(x * 0.05 + 3, z * 0.05) * ss(FISSURE, FISSURE + 14, z) - 10 * ss(FISSURE - 12, FISSURE - 70, z);
const ROAD = 2.4;

/** the street's own height: it falls a little to both sides, and has hollows where water stands */
export const roadY = (x, z, pud = []) => {
  let y = rises(x, z) - 0.045 * (x / ROAD) ** 2 + 0.006 * n2(x * 1.7, z * 1.7);
  for (const [a, b, rx, rz, deep] of pud) y -= deep * ss(1.25, 0.35, Math.hypot((x - a) / rx, (z - b) / rz) + 0.16 * n2(x * 1.9 + a, z * 1.9) + 0.05 * n2(x * 7, z * 7));
  return y;
};
/** how the tar looks at a place: bright where wheels rub it, dark where it was mended, stained, cracked */
const MENDED = [[-1.1, -3.2, 0.7, 1.1], [0.9, -7.6, 0.9, 0.55], [-0.6, -11.8, 1.0, 0.8], [1.4, -16.5, 0.6, 1.5], [-1.2, -21, 0.8, 1.0], [0.4, -27, 1.2, 0.7], [-5.6, 8.6, 1.3, 0.9], [2.6, 9.8, 0.9, 1.4], [6.8, 8.2, 1.1, 0.7], [0.2, 6.2, 1.0, 0.8]];
const tar = (x, z) => {
  const wear = 0.5 * ss(0.5, 0.1, Math.abs(Math.abs(x) - 0.95)) * ss(6, 3, z),
    big = 0.8 + 0.3 * n2(x * 0.7, z * 0.6 + 4) + 0.18 * n2(x * 2.6, z * 2.6),
    oil = 1 - 0.5 * ss(0.25, 0.55, n2(x * 1.1 + 20, z * 0.9)),
    line = Math.abs(n2(x * 0.55 + 3, z * 0.4) + 0.12 * n2(x * 3, z * 3) + 0.03 * n2(x * 11, z * 11)),
    crack = 1 - 0.75 * ss(0.03, 0.008, line) * ss(-0.1, 0.3, n2(x * 0.3, z * 0.2 + 5));
  let v = 0.3 * big * oil * crack * (1 + wear);
  for (const [a, b, w, d] of MENDED) {
    const e = Math.max(Math.abs(x - a) - w, Math.abs(z - b) - d) + 0.03 * n2(x * 6, z * 6);
    if (e < 0) v = 0.15 + 0.04 * n2(x * 5, z * 5);
    v *= 1 - 0.65 * ss(0.05, 0.015, Math.abs(e));
  }
  return [v * 1.02, v, v * 1.03];
};
/** gives every point of a geometry its colour */
export const paintOver = (g, f) => {
  const p = g.attributes.position,
    C = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) C.set([...f(p.getX(i), p.getZ(i), p.getY(i)), 1], 4 * i);
  g.setAttribute('color', new THREE.BufferAttribute(C, 4));
  return g;
};
export const tarred = (g) => paintOver(g, tar);
/** old snow in a strip along x0..x1: lumps that thin out to nothing, grey at the rim; `under` is the ground it lies on */
export function drift(add, m, [x0, x1], [z0, z1], under, o = {}) {
  const { cell = 0.045, high = 0.13, much = 0.1, seed = 0 } = o,
    lump = (x, z) => {
      const e = Math.min(x - x0, x1 - x, z - z0, z1 - z),
        a = n2(x * 0.9 + seed, z * 0.55 + seed) + 0.35 * n2(x * 3.1, z * 3.1 + seed) + 0.12 * n2(x * 9, z * 9);
      return ss(-0.02, 0.5, a - 0.25 + much) * ss(0, Math.min(0.22, (x1 - x0) * 0.4), e);
    };
  const g = terrain([x0, x1], [z0, z1], cell, (x, z) => under(x, z) - 0.03 + (high + 0.03) * lump(x, z) ** 0.7 + 0.012 * n2(x * 13, z * 13) * lump(x, z));
  add(paintOver(g, (x, z) => {
    const k = 0.35 + 0.65 * ss(0.05, 0.4, lump(x, z)),
      ash = 1 - 0.35 * ss(0.2, 0.6, n2(x * 7 + 3, z * 7));
    return [0.62 * k * ash, 0.68 * k * ash, 0.78 * k * ash];
  }), m.snow);
}
export function ground(add, m, o) {
  const colour = (x, z) => {
    const g = 0.75 + 0.3 * n2(x * 3.1, z * 3.1) + 0.2 * n2(x * 11, z * 11),
      s = ss(0.18, 0.42, n2(x * 0.32 + 7, z * 0.3) + 0.35 * n2(x * 1.3, z * 1.3) + 0.12 * n2(x * 5, z * 5)) * (0.86 + 0.1 * n2(x * 9, z * 9)),
      dry = 0.5 + 0.5 * n2(x * 0.8, z * 0.8 + 9),
      c = [0.1 + 0.07 * dry, 0.1 + 0.03 * dry, 0.05].map((v) => v * g);
    return c.map((v, i) => v * (1 - s) + [0.62, 0.68, 0.76][i] * s);
  };
  const wild = (x, z) => rises(x, z) + 0.05 * n2(x * 0.9, z * 0.9) + 0.025 * n2(x * 4, z * 4) + 0.05 * ss(0.18, 0.5, n2(x * 0.32 + 7, z * 0.3) + 0.35 * n2(x * 1.3, z * 1.3));
  const lay = (xs, zs, cell, h) => {
    const g = terrain(xs, zs, cell, h),
      p = g.attributes.position,
      C = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) C.set([...colour(p.getX(i), p.getZ(i)), 1], 4 * i);
    g.setAttribute('color', new THREE.BufferAttribute(C, 4));
    add(g, m.field);
  };
  const cut = (x, z) => -0.3 * ss(ROAD + 1.5, ROAD + 1.15, Math.abs(x)) * ss(-52, -49, z);
  const far = o.place === 'street' ? 1 : 2.2; // from the harbour nobody sees its grains
  lay([-14, 14], [-34, 4], 0.09 * far, (x, z) => wild(x, z) + cut(x, z));
  lay([-24, 24], [-80, -34], 0.11 * far, (x, z) => wild(x, z) + cut(x, z)); // the hill that opens is seen from close by
  lay([-90, 90], [-150, 6], 0.6, (x, z) => wild(x, z) - ((Math.abs(x) < 13.4 && z > -33.4) || (Math.abs(x) < 23.4 && z < -34.6 && z > -79.4) ? 0.4 : 0) - (o.lava && x > 49.6 && x < 77.4 && z > -2.6 ? 0.8 : 0) + cut(x, z));
  // road, kerbs, pavements
  const road = terrain([-ROAD, ROAD], [-52, 4], 0.07 * far, (x, z) => {
    const crack = ss(0.022, 0.0, Math.abs(n2(x * 0.55 + 3, z * 0.4) + 0.12 * n2(x * 3, z * 3) + 0.03 * n2(x * 11, z * 11))) * ss(-0.1, 0.3, n2(x * 0.3, z * 0.2 + 5));
    return roadY(x, z, o.pud) - 0.012 * crack + 0.004 * n2(x * 9, z * 9);
  });
  if (o.pud?.length) {
    const w = M({ color: lin(0.02, 0.024, 0.03), roughness: 0.02, ior: 1.33, clearcoat: 1, clearcoatRoughness: 0 });
    w.name = 'water';
    for (const [x, z, rx, rz] of o.pud) add(prep(new THREE.PlaneGeometry(rx * 3.2, rz * 3.2).rotateX(-PI / 2).translate(x, o.level, z)), w);
  }
  add(tarred(road), m.asphalt);
  for (const s of [-1, 1]) drift(add, m, s < 0 ? [-ROAD, -ROAD + 0.5] : [ROAD - 0.5, ROAD], [-50, 3.6], (x, z) => roadY(x, z, o.pud), { seed: s * 7, high: 0.1, much: 0.2 });
}
export function kerbs(B, m, cross = []) {
  for (const s of [-1, 1])
    for (let z = 3.6; z > -51; z -= 1) {
      if (cross.some((c) => Math.abs(z - 0.5 - c) < 2.1)) continue; // another street opens here
      const y = rises(0, z - 0.5),
        pitch = Math.atan2(rises(0, z - 1) - rises(0, z), 1);
      B.box(0.16, 0.26, 0.985, m.plinth, s * (ROAD + 0.08), y - 0.02, z - 0.5, 0.02, [pitch, 0, 0]);
      B.box(1.12, 0.2, 0.98, m.slab, s * (ROAD + 0.73), y, z - 0.5, 0.015, [pitch, 0, s * 0.012 * n2(z, s)]);
    }
}
/** Helgafell, the old volcano beside the town, and the sea behind the hill */
export function beyond(add, sheet = true) {
  // ribs of rock run down from the rim, between them gullies that hold the snow; it is worn: no two alike, the ribs fork on the way
  const rib = (x, z) => {
      const d = Math.hypot(x - 150, z + 330) || 1,
        [a, b] = [(x - 150) / d, (z + 330) / d],
        bent = 0.5 * n2(x * 0.018 + 5, z * 0.018);
      return Math.min(1, Math.abs(n2(a * 3.4 + bent, b * 3.4 + 0.004 * d)) * 1.7) * 0.62 + Math.min(1, Math.abs(n2(a * 9 + bent * 2, b * 9 + 0.012 * d)) * 1.7) * 0.38; // 0 in a gully, 1 on a rib
    },
    h = (x, z) => {
      const r = Math.hypot(x - 150, z + 330) / 210,
        worn = ss(0.1, 0.3, r) * ss(1, 0.62, r);
      return -16 + 150 * Math.max(0, 1 - r) ** 1.25 * (1 + 0.05 * n2(x * 0.03, z * 0.03)) - 16 * ss(0.16, 0.02, r) - 5 * ss(0.9, 1, r) + worn * (13 * rib(x, z) - 7);
    },
    crag = (x, z) => n2(x * 0.09, z * 0.09) + 0.7 * n2(x * 0.31, z * 0.31) + 0.4 * n2(x * 0.83, z * 0.83),
    g = terrain([-62, 362], [-500, -112], 1.15, (x, z) => h(x, z) + 1.3 * crag(x, z)),
    p = g.attributes.position,
    C = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
      deep = rib(x, z),
      loose = 0.5 * n2(x * 0.05, z * 0.05) + 0.28 * n2(x * 0.22, z * 0.22) + 0.2 * n2(x * 0.7, z * 0.7),
      s = ss(0.3, 0.42, 0.62 - deep + 0.75 * loose + y / 330) * (0.88 + 0.12 * n2(x * 0.4, z * 0.4)), // snow has an edge
      turf = (1 - s) * ss(46, 12, y + 16 * loose) * ss(-0.3, 0.2, loose), // grass on its foot
      bands = 0.84 + 0.22 * Math.sin(y * 0.55 + 3 * n2(x * 0.04, z * 0.04)) * ss(20, 50, y), // layers of old lava
      d = (0.72 + 0.4 * crag(x, z) * 0.6) * bands,
      rock = [0.062, 0.053, 0.05],
      grass = [0.075, 0.085, 0.036],
      white = [0.52, 0.57, 0.66];
    C.set([...rock.map((v, k) => Math.max(0.012, (1 - s) * d * (v * (1 - turf) + grass[k] * turf) + s * white[k])), 1], 4 * i);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 4));
  add(g, M({ vertexColors: true, roughness: 0.95 }));
  if (!sheet) return;
  // the sea far out, standing up like a backdrop: a flat sheet at this angle is a white mirror
  add(prep(new THREE.PlaneGeometry(6000, 260).translate(0, -121, -900)), M({ color: lin(0.01, 0.03, 0.06), roughness: 1, emissive: lin(0.004, 0.014, 0.04), emissiveIntensity: 1 }));
}
/** what stands about in gardens and at walls */
export function dustbin(B, m, x, y, z) {
  B.cyl(0.24, 0.62, m.steel, x, y + 0.31, z, [0, 0, 0], 28, 0.27);
  for (const h of [0.08, 0.3, 0.52]) B.put(new THREE.TorusGeometry(0.25 + h * 0.04, 0.012, 8, 32), m.steel, [x, y + h, z], [PI / 2, 0, 0]);
  B.cyl(0.29, 0.05, m.steel, x, y + 0.65, z, [0.05, 0, 0.04], 28, 0.25);
  B.put(new THREE.TorusGeometry(0.06, 0.012, 8, 16, PI), m.steel, [x, y + 0.69, z]);
}
export function barrel(B, m, x, y, z, col) {
  const c = M({ color: hex(col), roughness: 0.45 });
  B.cyl(0.29, 0.86, c, x, y + 0.43, z, [0, 0, 0], 36);
  for (const h of [0.02, 0.29, 0.57, 0.85]) B.put(new THREE.TorusGeometry(0.292, 0.016, 8, 40), c, [x, y + h, z], [PI / 2, 0, 0]);
}
export function sled(B, m, x, y, z, ry) {
  const wood = M({ color: hex('#a8713c'), roughness: 0.6 }),
    red = M({ color: hex('#c23a2c'), roughness: 0.45 });
  B.at([x, y, z], [0, ry, 0], 1, () => {
    for (let i = 0; i < 5; i++) B.box(0.09, 0.02, 0.95, wood, -0.2 + i * 0.1, 0.24, 0, 0.006);
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([[-0.52, 0.03], [0.4, 0.02], [0.58, 0.1], [0.6, 0.24]].map(([a, b]) => new THREE.Vector3(s * 0.2, b, a)));
      B.put(new THREE.TubeGeometry(c, 24, 0.018, 8), red);
      for (const e of [-0.3, 0.25]) B.box(0.025, 0.2, 0.03, red, s * 0.2, 0.13, e, 0.004);
    }
  });
}
/** a wire between two points */
export function wire(B, m, a, b, sag = 0.7) {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)],
    l = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    l.push(p.clone().lerp(q, u).add(new THREE.Vector3(0, -4 * sag * u * (1 - u), 0)));
  }
  B.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 24, 0.013, 5), m.dark);
}
/** hands over what the builder holds, with what normal maps need */
export function deliver(s, B, show) {
  const g = B.done();
  for (const x of [...g.children]) {
    if (x.material.userData.metres) x.geometry = boxUV(x.geometry); // its picture is so many metres wide, whatever it lies on
    if (x.material.normalMap) prep(x.geometry);
    if (show) x.userData.show = show;
    s.add(x);
  }
}
export { Builder };
