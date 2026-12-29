/** The bedroom under the roof at the end of the street: a bed below the window, a bedside table with a lamp and an alarm clock that says two. */
import { CREAM, NAVY, ORANGE, mark } from './mark.js';
import * as THREE from 'three';
import { M, canvasTex, lin, n2, rnd, ss, tex, v2 } from '../../engine/kit.js';
import { windowIn } from './town.js';

const PI = Math.PI,
  hex = (c) => new THREE.Color(c);
export const FLOOR = 2.8,
  WALL = 3.3; // the inner face of the wall with the window
const picture = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return canvasTex(c);
};
const tiled = (t, a, b = a) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / a, 1 / b);
  t.updateMatrix();
  return t;
};
/** wallpaper: small sprigs between fine stripes; one tile is 0.32 m */
const paper = () =>
  tiled(
    picture(512, 512, (x, n) => {
      x.fillStyle = '#b9cbbd';
      x.fillRect(0, 0, n, n);
      for (let i = 0; i < 8; i++) {
        x.fillStyle = i % 2 ? '#c6d5c8' : '#a9bfae';
        x.fillRect((i * n) / 8 + 6, 0, 5, n);
      }
      const sprig = (X, Y) => {
        x.strokeStyle = '#5f8268';
        x.lineWidth = 5;
        x.beginPath();
        x.moveTo(X, Y + 46);
        x.quadraticCurveTo(X + 14, Y + 14, X, Y - 16);
        x.stroke();
        for (const [a, b, r] of [[-20, 18, -0.7], [22, 8, 0.7], [-14, 38, -0.9]]) {
          x.fillStyle = '#6f9478';
          x.beginPath();
          x.ellipse(X + a, Y + b, 16, 7, r, 0, 7);
          x.fill();
        }
        for (let k = 0; k < 5; k++) {
          x.fillStyle = '#d9786a';
          x.beginPath();
          x.arc(X + Math.cos(k * 1.257) * 13, Y - 24 + Math.sin(k * 1.257) * 13, 10, 0, 7);
          x.fill();
        }
        x.fillStyle = '#f3d27a';
        x.beginPath();
        x.arc(X, Y - 24, 7, 0, 7);
        x.fill();
      };
      sprig(n * 0.25, n * 0.25);
      sprig(n * 0.75, n * 0.75);
    }),
    0.34,
  );
/** a quilt of squares; one tile is 0.9 m */
const quilt = () =>
  tiled(
    picture(1024, 1024, (x, n) => {
      const q = rnd(9),
        cols = ['#b8432f', '#e9dfc8', '#2f5f86', '#d9a441', '#6f8f74', '#e9dfc8'],
        k = 6,
        s = n / k;
      for (let j = 0; j < k; j++)
        for (let i = 0; i < k; i++) {
          x.fillStyle = cols[(i * 2 + j * 3 + (i * j) % 2) % 6];
          x.fillRect(i * s, j * s, s, s);
          x.fillStyle = cols[(i + j * 2 + 1) % 6];
          x.save();
          x.translate((i + 0.5) * s, (j + 0.5) * s);
          x.rotate(PI / 4);
          x.fillRect(-s * 0.23, -s * 0.23, s * 0.46, s * 0.46);
          x.restore();
          x.strokeStyle = 'rgba(40,24,30,.5)';
          x.setLineDash([9, 7]);
          x.lineWidth = 3;
          x.strokeRect(i * s + 9, j * s + 9, s - 18, s - 18);
        }
      x.setLineDash([]);
      for (let i = 0; i < 9000; i++) {
        x.fillStyle = `rgba(${q() > 0.5 ? '255,255,255' : '0,0,0'},.05)`;
        x.fillRect(q() * n, q() * n, 3, 3);
      }
    }),
    0.95,
  );
const face = () =>
  picture(1024, 1024, (x, n) => {
    const c = n / 2;
    x.fillStyle = NAVY;
    x.fillRect(0, 0, n, n);
    x.translate(c, c);
    x.strokeStyle = x.fillStyle = CREAM;
    for (let i = 0; i < 60; i++) {
      x.save();
      x.rotate((i * PI) / 30);
      x.fillRect(i % 5 ? -3 : -7, -c * 0.93, i % 5 ? 6 : 14, i % 5 ? 26 : 50);
      x.restore();
    }
    x.font = '700 128px Cairo, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) x.fillText(String(i), Math.sin((i * PI) / 6) * c * 0.71, -Math.cos((i * PI) / 6) * c * 0.71 + 8);
    mark(x, 0, c * 0.33, c * 0.62);
    const hand = (a, l, w, col) => {
      x.save();
      x.rotate(a);
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(-w, c * 0.12);
      x.lineTo(-w * 1.2, -l * 0.7);
      x.lineTo(0, -l);
      x.lineTo(w * 1.2, -l * 0.7);
      x.lineTo(w, c * 0.12);
      x.fill();
      x.restore();
    };
    hand(PI / 3, c * 0.5, 17, CREAM);
    hand(0, c * 0.78, 12, CREAM);
    hand(4.55, c * 0.8, 4, ORANGE);
    x.fillStyle = ORANGE;
    x.beginPath();
    x.arc(0, 0, 26, 0, 7);
    x.fill();
  });

/** a cloth that lies over something: a grid with the height h(u, v), u and v from 0 to 1 */
function cloth([x0, x1], [z0, z1], h, nx = 90, nz = 90) {
  const g = new THREE.PlaneGeometry(1, 1, nx, nz),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      v = p.getY(i) + 0.5,
      x = x0 + (x1 - x0) * u,
      z = z1 + (z0 - z1) * v;
    p.setXYZ(i, x, h(u, v, x, z), z);
    uv.setXY(i, x, z);
  }
  g.computeVertexNormals();
  return g;
}

/** where the sleeper's head lies: its middle and its radius; the pillow gives way to it, so keep it with the pose in volcano1/acting.ts */
const HEAD = { at: [-0.2, 3.735, 3.93], r: 0.285 };
/**
 * A feather pillow that leans on the headboard and carries a head: where the head lies the filling is pressed aside, it swells
 * round the dent, the cloth is drawn into it in creases. Below it lies on the mattress (`bed`), behind it on the headboard (`back`).
 */
function pillow(at, head, bed, back) {
  const g = new THREE.SphereGeometry(1, 220, 150),
    p = g.attributes.position,
    sq = (v, e) => Math.sign(v) * Math.abs(v) ** e,
    soft = (d, r, s) => (d - r > 12 * s ? d : r + s * Math.log(1 + Math.exp((d - r) / s))), // never nearer than r, without an edge
    c = Math.cos(1.12),
    si = Math.sin(1.12);
  for (let i = 0; i < p.count; i++) {
    const [a, b, d] = [p.getX(i), p.getY(i), p.getZ(i)],
      rim = 1 - 0.55 * Math.max(Math.abs(sq(a, 0.62)), Math.abs(sq(d, 0.62))) ** 5; // thin at the seam, full in the middle
    let x = sq(a, 0.62) * 0.5,
      h = sq(b, 0.8) * 0.17 * rim,
      z = sq(d, 0.62) * 0.33;
    h += 0.006 * n2(x * 9, z * 9) * Math.sign(b);
    // stand it up against the headboard
    [x, h, z] = [x + at[0], at[1] + h * c - z * si, at[2] + h * si + z * c];
    const v = [x - head.at[0], h - head.at[1], z - head.at[2]],
      l = Math.hypot(...v) || 1,
      turn = Math.atan2(v[1], v[0]),
      out = Math.max(0, l - head.r),
      crease = 0.009 * Math.sin(turn * 17 + 3 * n2(turn * 2, 4)) * Math.exp(-((out - 0.06) ** 2) / 0.0032),
      swell = 0.024 * Math.exp(-((out - 0.08) ** 2) / 0.005),
      k = (soft(l, head.r, 0.018) + swell + crease) / l;
    x = head.at[0] + v[0] * k;
    h = soft(head.at[1] + v[1] * k, bed, 0.012);
    z = soft(head.at[2] + v[2] * k, back, 0.012);
    p.setXYZ(i, x, h, z);
  }
  g.computeVertexNormals();
  return g;
}

export async function room(add, B, m) {
  const boardsD = await tex('clap_d.png', 1, 1 / 1.6),
    boardsN = await tex('clap_n.png', 0, 1 / 1.6),
    plankD = await tex('weathered_brown_planks_diff_1k.jpg', 1, 0.7),
    plankN = await tex('weathered_brown_planks_nor_gl_1k.jpg', 0, 0.7),
    wall = M({ map: paper(), roughness: 0.9 }),
    panel = M({ map: boardsD, color: hex('#e7dcc4'), normalMap: boardsN, normalScale: v2(0.8), roughness: 0.6 }),
    floor = M({ map: plankD, color: lin(0.95, 0.8, 0.62), normalMap: plankN, normalScale: v2(0.7), roughness: 0.55 }),
    wood = M({ color: hex('#8a5330'), roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
    linen = M({ color: hex('#f2ece0'), roughness: 0.92 }),
    cover = M({ map: quilt(), roughness: 0.95 }),
    brass = M({ color: lin(0.7, 0.44, 0.14), roughness: 0.22, metalness: 0.9 }),
    teal = M({ color: hex('#1f7f86'), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
    shade = M({ color: hex('#f6d9a0'), roughness: 0.8, emissive: lin(1, 0.62, 0.26), emissiveIntensity: 0.9 }),
    y = FLOOR,
    zw = WALL,
    [X, Z, KNEE, TOP] = [2.15, 5.1, 1.35, 2.75];
  for (const q of [wall, panel, floor]) q.userData.metres = 1;
  // the wall with the window: gable of a room under the roof
  const win = [0.05, y + 1.12, 1.62, 1.22],
    s = new THREE.Shape([[-X, y], [X, y], [X, y + KNEE], [0.35, y + TOP], [-0.35, y + TOP], [-X, y + KNEE]].map((q) => new THREE.Vector2(...q))),
    hole = new THREE.Path();
  hole.moveTo(win[0] - win[2] / 2, win[1]);
  hole.lineTo(win[0] - win[2] / 2, win[1] + win[3]);
  hole.lineTo(win[0] + win[2] / 2, win[1] + win[3]);
  hole.lineTo(win[0] + win[2] / 2, win[1]);
  s.holes.push(hole);
  B.put(new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }), wall, [0, 0, zw - 0.24]);
  // the frame of the window: one large pane, a narrow one beside it
  {
    const [cx, wy, w, h] = win,
      z = zw - 0.1;
    for (const e of [-1, 1]) B.box(0.09, h + 0.18, 0.2, m.trim, cx + e * (w / 2 + 0.02), wy + h / 2, z + 0.06, 0.014);
    B.box(w + 0.22, 0.09, 0.2, m.trim, cx, wy + h + 0.03, z + 0.06, 0.014);
    B.box(w + 0.3, 0.045, 0.34, m.trim, cx, wy - 0.005, z + 0.12, 0.014);
  }
  // curtains to both sides, on a rail
  const red = M({ color: hex('#c8553d'), roughness: 0.95 });
  for (const e of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.46, 1.5, 70, 24),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / 0.46 + 0.5,
        v = p.getY(i) / 1.5 + 0.5,
        tie = 1 - 0.45 * Math.exp(-(((v - 0.36) / 0.16) ** 2));
      p.setX(i, e * (0.23 - 0.46 * (e > 0 ? 1 - u : u) * tie));
      p.setZ(i, 0.045 * Math.sin(u * 38 + 0.6 * Math.sin(v * 5)) * (0.6 + 0.4 * tie));
    }
    g.computeVertexNormals();
    B.put(g, red, [win[0] + e * 0.92 - e * 0.13, win[1] + 0.55, zw + 0.13]);
    B.box(0.2, 0.05, 0.13, M({ color: hex('#f0c46a'), roughness: 0.8 }), win[0] + e * 0.9, win[1] + 0.34, zw + 0.13, 0.015);
  }
  B.cyl(0.017, 2.15, brass, win[0], win[1] + win[3] + 0.12, zw + 0.13, [0, 0, PI / 2], 14);
  for (const e of [-1, 1]) B.ball(0.035, brass, win[0] + e * 1.08, win[1] + win[3] + 0.12, zw + 0.13);
  // side walls, slopes, ceiling, floor
  for (const e of [-1, 1]) {
    B.box(0.08, KNEE, Z, wall, e * (X + 0.04), y + KNEE / 2, zw + Z / 2, 0);
    B.box(0.03, 0.62, Z, panel, e * (X - 0.012), y + 0.31, zw + Z / 2, 0.004);
    B.box(0.05, 0.05, Z, m.trim, e * (X - 0.02), y + 0.64, zw + Z / 2, 0.01);
    const run = X - 0.35,
      L = Math.hypot(run, TOP - KNEE);
    B.box(L + 0.04, 0.06, Z + 0.16, panel, e * (0.35 + run / 2 + 0.02), y + (KNEE + TOP) / 2 + 0.03, zw + Z / 2 - 0.08, 0, [0, 0, -e * Math.atan2(TOP - KNEE, run)]);
  }
  B.box(0.8, 0.06, Z + 0.16, panel, 0, y + TOP + 0.03, zw + Z / 2 - 0.08, 0); // over the gable's edge: no light through the seam
  B.box(2 * X, 0.62, 0.03, panel, 0, y + 0.31, zw + 0.012, 0.004);
  B.box(2 * X, 0.05, 0.05, m.trim, 0, y + 0.64, zw + 0.02, 0.01);
  B.box(2 * X, 0.1, Z, floor, 0, y - 0.05, zw + Z / 2, 0);
  // the bed, its head at the window
  const bx = -0.32,
    bw = 0.62;
  for (const e of [-1, 1]) {
    B.cyl(0.036, 1.02, wood, bx + e * bw, y + 0.51, zw + 0.14, [0, 0, 0], 20);
    B.ball(0.052, wood, bx + e * bw, y + 1.05, zw + 0.14);
    B.cyl(0.036, 0.7, wood, bx + e * bw, y + 0.35, zw + 2.2, [0, 0, 0], 20);
    B.ball(0.05, wood, bx + e * bw, y + 0.73, zw + 2.2);
    B.box(0.035, 0.18, 2.05, wood, bx + e * bw, y + 0.36, zw + 1.17, 0.01);
  }
  for (const [h, z] of [[0.96, 0.14], [0.62, 0.14], [0.64, 2.2], [0.36, 2.2]]) B.cyl(0.026, 2 * bw, wood, bx, y + h, zw + z, [0, 0, PI / 2], 16);
  for (let i = 1; i < 9; i++) B.cyl(0.013, 0.36, wood, bx - bw + (2 * bw * i) / 9, y + 0.79, zw + 0.14, [0, 0, 0], 12);
  for (let i = 1; i < 9; i++) B.cyl(0.013, 0.28, wood, bx - bw + (2 * bw * i) / 9, y + 0.5, zw + 2.2, [0, 0, 0], 12);
  B.box(1.16, 0.2, 2.0, linen, bx, y + 0.47, zw + 1.17, 0.06);
  B.put(pillow([bx + 0.03, y + 0.86, zw + 0.34], HEAD, y + 0.565, zw + 0.175), linen);
  // the quilt over him: chest, hips and two legs lift it, his feet stand up under its end, it sags between them and hangs down at the
  // sides; the sheet is turned over its upper edge. v runs from the foot of the bed (0) to his chin (1)
  const hump = (x, w) => Math.exp(-((x / w) ** 2)),
    lies = (u, v, x, z) => {
      const over = ss(0.0, 0.13, u) * ss(1, 0.87, u) * ss(0.02, 0.09, v),
        a = (u - 0.5) * 1.48, // metres from the middle of the bed
        trunk = 0.25 * hump(a, 0.33) * ss(0.42, 0.72, v),
        legs = 0.13 * Math.max(hump(a - 0.12, 0.1), hump(a + 0.12, 0.1)) * ss(0.75, 0.5, v),
        feet = 0.11 * Math.max(hump(a - 0.13, 0.07), hump(a + 0.13, 0.07)) * hump(v - 0.17, 0.07),
        pulled = 0.012 * Math.sin(a * 26 + 9 * v) * ss(0.35, 0.6, v) * ss(0.98, 0.8, v) * ss(0.1, 0.3, Math.abs(a)); // folds that run from his weight to the edge
      return y + 0.24 + 0.34 * over + (trunk + legs + feet + pulled) * over - 0.03 * ss(0.97, 1, v) + 0.012 * n2(x * 7, z * 4) + 0.009 * n2(x * 17, z * 9);
    };
  B.put(cloth([bx - bw - 0.12, bx + bw + 0.12], [zw + 0.72, zw + 2.3], lies), cover);
  B.put(
    cloth([bx - bw - 0.14, bx + bw + 0.14], [zw + 0.7, zw + 1.0], (u, v, x, z) => {
      const U = Math.min(1, Math.max(0, (x - bx + bw + 0.12) / (2 * bw + 0.24)));
      return lies(U, Math.min(1, 1 - (z - zw - 0.72) / 1.58), x, z) + 0.022 - 0.03 * ss(0.08, 0, v) + 0.004 * n2(x * 13, z * 21);
    }),
    linen,
  );
  // bedside table, lamp, clock, a glass of water, a book
  const tx = 0.86,
    tz = zw + 1.05, // beside his chest: seen from the foot of the bed the clock stands before his face
    ty = y + 0.66;
  B.box(0.52, 0.035, 0.44, wood, tx, ty, tz, 0.012);
  B.box(0.46, 0.17, 0.38, wood, tx, ty - 0.1, tz, 0.012);
  B.ball(0.022, brass, tx, ty - 0.1, tz + 0.21);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.cyl(0.02, 0.5, wood, tx + a * 0.2, y + 0.25, tz + b * 0.16, [0, 0, 0], 12, 0.026);
  const lx = tx + 0.14,
    lz = tz - 0.1;
  B.cyl(0.085, 0.03, brass, lx, ty + 0.03, lz, [0, 0, 0], 40, 0.075);
  B.put(new THREE.LatheGeometry([[0.03, 0], [0.065, 0.05], [0.07, 0.1], [0.035, 0.17], [0.014, 0.2], [0.014, 0.27]].map((q) => new THREE.Vector2(...q)), 48), teal, [lx, ty + 0.04, lz]);
  B.put(new THREE.CylinderGeometry(0.085, 0.155, 0.2, 60, 1, true), shade, [lx, ty + 0.4, lz]);
  // the alarm clock
  const cx = tx - 0.17,
    cz = tz + 0.12,
    cy = ty + 0.125;
  B.at([cx, cy, cz], [-0.06, 0.3, 0], 1, () => {
    B.cyl(0.085, 0.055, teal, 0, 0, 0, [PI / 2, 0, 0], 72);
    B.put(new THREE.TorusGeometry(0.081, 0.008, 16, 72), brass, [0, 0, 0.029]);
    B.put(new THREE.CircleGeometry(0.077, 64), M({ map: face(), roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 }), [0, 0, 0.0295]);
    for (const e of [-1, 1]) {
      B.at([e * 0.05, 0.088, 0], [0, 0, -e * 0.5], 1, () => {
        B.put(new THREE.SphereGeometry(0.036, 36, 18, 0, 2 * PI, 0, PI / 2), brass, [0, 0.008, 0], [0, 0, 0], [1, 0.8, 1]);
        B.cyl(0.006, 0.03, brass, 0, -0.004, 0, [0, 0, 0], 10);
        B.ball(0.007, brass, 0, 0.04, 0);
      });
      B.cyl(0.008, 0.05, brass, e * 0.05, -0.088, 0, [0, 0, e * 0.45], 12, 0.006);
      B.ball(0.01, brass, e * 0.061, -0.11, 0);
    }
    B.box(0.007, 0.05, 0.007, brass, 0, 0.108, 0, 0.002);
    B.box(0.03, 0.013, 0.013, brass, 0, 0.132, 0, 0.004);
  });
  const gl = M({ color: lin(0.8, 0.88, 0.9), roughness: 0.02, transparent: true, opacity: 0.35 });
  B.cyl(0.032, 0.1, gl, tx - 0.02, ty + 0.07, tz - 0.12, [0, 0, 0], 36, 0.036);
  B.box(0.14, 0.03, 0.2, M({ color: hex('#7a2f2a'), roughness: 0.6 }), tx + 0.14, ty + 0.034, tz + 0.09, 0.006, [0, 0.4, 0]);
  B.box(0.13, 0.022, 0.19, linen, tx + 0.142, ty + 0.034, tz + 0.091, 0.002, [0, 0.4, 0]);
  // a picture of a boat, slippers, a rug
  B.box(0.42, 0.34, 0.03, wood, -1.55, y + 1.28, zw + 0.02, 0.01);
  B.put(new THREE.PlaneGeometry(0.35, 0.27), M({ map: picture(400, 310, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f2d9a6');
    g.addColorStop(0.55, '#e8a86a');
    g.addColorStop(0.56, '#2f6a86');
    g.addColorStop(1, '#1d4760');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#7a2f2a';
    x.beginPath();
    x.moveTo(110, 185);
    x.lineTo(300, 180);
    x.lineTo(270, 222);
    x.lineTo(135, 222);
    x.fill();
    x.fillStyle = '#f7f1e2';
    x.beginPath();
    x.moveTo(200, 60);
    x.lineTo(200, 176);
    x.lineTo(280, 170);
    x.fill();
    x.fillRect(150, 150, 36, 34);
  }), roughness: 0.4 }), [-1.55, y + 1.28, zw + 0.037]);
}
/** what the room looks like as a house from the street, so that light meets a wall there */
export { windowIn };
