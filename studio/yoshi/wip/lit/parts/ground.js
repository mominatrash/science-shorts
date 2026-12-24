/** Ground of real stones with sand between them, hollows, and water that lies in the hollows. */
import * as THREE from 'three';
import { M, lin, n2, rnd, ss, tex, v2 } from '../engine/kit.js';

/** level of the water, a centimetre under the stones' tops */
export const WL = -0.0105;
/** set by ground(): hollows [x, z, rx, rz, depth], places pressed flat [x, z], and the views the stones are cut for */
let PUD = [],
  TY = [],
  EY = [],
  EZ = 0,
  HERO = [0, 0, 0];
const dip = (x, z) => {
  let d = 0;
  for (const [a, b, rx, rz, k] of PUD) {
    const q = ((x - a) / rx) ** 2 + ((z - b) / rz) ** 2;
    d += k * Math.exp(-q * 1.1);
  }
  return d * (1 + 0.35 * n2(x * 1.7 + 9, z * 1.7));
};
const under = (x, z) => {
  let k = 0;
  for (const [a, b] of TY) k = Math.max(k, Math.exp(-((x - a) ** 2 + (z - b) ** 2) / 0.035));
  return k;
};
const U = (x, z) => {
  const k = under(x, z);
  return (-dip(x, z) + 0.0035 * n2(x * 0.9, z * 0.9 + 4)) * (1 - k);
};
const wet = (x, z) => ss(0.0045, 0.0125, dip(x, z) + 0.0035 * n2(x * 2.3, z * 2.3 + 7));
function mesh(pos, nor, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  else g.computeVertexNormals();
  return g;
}
// uv = plane x,z -> tangent +x; bitangent sign for v = -z
const tangents = (g) => {
  const n = g.attributes.normal,
    t = new Float32Array(n.count * 4);
  for (let i = 0; i < n.count; i++) {
    let x = n.getX(i),
      y = n.getY(i),
      z = n.getZ(i);
    let a = 1 - x * x,
      b = -x * y,
      c = -x * z;
    const l = Math.hypot(a, b, c) || 1;
    t.set([a / l, b / l, c / l, 1], i * 4);
  }
  g.setAttribute('tangent', new THREE.BufferAttribute(t, 4));
  return g;
};
const TINT = [
  [1, 0.98, 0.95],
  [0.86, 0.88, 0.92],
  [1.02, 0.93, 0.8],
  [0.95, 0.85, 0.78],
  [0.74, 0.76, 0.8],
  [0.9, 0.92, 0.9],
  [1.12, 1.09, 1.02],
  [1.0, 0.88, 0.68],
];
/** the setts: each one its own rounded, chipped, slightly tilted block; the nearer, the finer (about four picture pixels per facet) */
function setts(eye, inView, fine) {
  const rows = [],
    L = 0.196,
    D = 0.122,
    r0 = rnd(5);
  const list = [];
  for (let j = 0, z = -4; z < 35; j++) {
    const d = D * (0.93 + 0.14 * r0());
    z += d / 2;
    const w0 = 0.02 * (r0() - 0.5);
    for (let x = -9 + (j % 2) * 0.1 + r0() * 0.05; x < 4.0;) {
      const w = L * (0.78 + 0.46 * r0());
      list.push([x + w / 2, z + w0 * x * 0.0, w, d, Math.floor(r0() * 1e9)]);
      x += w;
    }
    z += d / 2;
  }
  const out = { dry: [], wet: [] };
  let nv = { dry: 0, wet: 0 },
    ni = { dry: 0, wet: 0 };
  for (const [x, z, w, d, sd] of list) {
    const dist = Math.min(...EY.map((e) => Math.hypot(x - e[0], z - e[2], e[1]))),
      v = inView(x, z, 0.35);
    if (z > EZ + 1.2) continue;
    if (!v && Math.hypot(x - HERO[0], z - HERO[2]) > 7.5) continue;
    const st = v ? Math.max(0.0022, dist * 0.0011) * fine : 0.05;
    const nx = Math.max(4, Math.min(90, Math.round(w / st))),
      nz = Math.max(4, Math.min(60, Math.round(d / st)));
    const k = wet(x, z) > 0.35 ? 'wet' : 'dry';
    out[k].push([x, z, w, d, sd, nx, nz]);
    nv[k] += (nx + 3) * (nz + 3);
    ni[k] += (nx + 2) * (nz + 2) * 6;
  }
  const G = {};
  for (const k in out) {
    const pos = new Float32Array(nv[k] * 3),
      uv = new Float32Array(nv[k] * 2),
      col = new Float32Array(nv[k] * 4),
      idx = new Uint32Array(ni[k]);
    let o = 0,
      q = 0;
    for (const [x, z, w, d, sd, nx, nz] of out[k]) {
      const r = rnd(sd),
        gap = 0.0045 + 0.0035 * r(),
        hx = w / 2 - gap,
        hz = d / 2 - gap,
        rot = (r() - 0.5) * 0.05,
        cr = Math.cos(rot),
        sr = Math.sin(rot),
        un = 1 - under(x, z),
        tx = (r() - 0.5) * 0.028 * un,
        tz = (r() - 0.5) * 0.03 * un,
        lift = (r() - 0.5) * 0.0055 * un,
        crown = 0.0025 + 0.003 * r(),
        rad = 0.013 + 0.013 * r(),
        dep = 0.013 + 0.01 * r(),
        ou = r() * 40,
        ov = r() * 40,
        flip = r() < 0.5 ? 1 : -1,
        tn = TINT[Math.floor(r() * TINT.length)],
        br = 0.72 + 0.42 * r(),
        sx = r() * 100,
        sz = r() * 100,
        W = nx + 3,
        H = nz + 3;
      const map = (i, n, h) => {
        if (i < 0) return -h;
        if (i > n) return h;
        const t = (i / n) * 2 - 1,
          a = Math.abs(t),
          e = Math.min(0.55, rad / h),
          c = 0.72;
        const m = a < c ? (a / c) * (1 - e) : 1 - e * Math.cos((((a - c) / (1 - c)) * Math.PI) / 2);
        return Math.sign(t) * m * h;
      };
      for (let jj = 0; jj < H; jj++)
        for (let ii = 0; ii < W; ii++) {
          const i = ii - 1,
            j = jj - 1,
            skirt = i < 0 || j < 0 || i > nx || j > nz;
          let px = map(i, nx, hx),
            pz = map(j, nz, hz);
          let ax = Math.max(0, rad - (hx - Math.abs(px))),
            az = Math.max(0, rad - (hz - Math.abs(pz))),
            e = Math.hypot(ax, az) / rad;
          if (e > 1) {
            const f = 1 - 1 / e;
            px -= Math.sign(px) * ax * f;
            pz -= Math.sign(pz) * az * f;
            e = 1;
          }
          // worn outline, broken corners
          const nA = n2(px * 22 + sx, pz * 22 + sz),
            nB = n2(px * 60 + sx, pz * 60 + sz),
            nC = n2(px * 150 + sz, pz * 150 + sx);
          const ed = ss(0.15, 1, e);
          px *= 1 + 0.045 * nA * ed;
          pz *= 1 + 0.06 * n2(px * 22 + sz, pz * 22 + sx + 9) * ed;
          let y = -dep * (1 - Math.sqrt(Math.max(0, 1 - e * e))) + crown * (1 - (px / hx) ** 2 * 0.6 - (pz / hz) ** 2 * 0.6);
          y += 0.0028 * nA * un + 0.0013 * nB + 0.00045 * nC;
          const chip = Math.max(0, n2(px * 30 + sz, pz * 30 + sx) - 0.38);
          y -= chip * 0.022 * ss(0.05, 0.7, e);
          y += px * tx + pz * tz + lift;
          if (skirt) y -= 0.05;
          const X = x + px * cr - pz * sr,
            Z = z + px * sr + pz * cr;
          y += U(x * 0.6 + X * 0.4, z * 0.6 + Z * 0.4);
          pos[o * 3] = X;
          pos[o * 3 + 1] = y;
          pos[o * 3 + 2] = Z;
          uv[o * 2] = px * flip + ou;
          uv[o * 2 + 1] = -pz + ov;
          const m = wet(X, Z),
            dirt = Math.min(1, ss(0.35, 1, e) * 0.75 + (skirt ? 1 : 0) + chip * 0.5) * (0.7 + 0.5 * nA),
            b = br * (1 - 0.12 * Math.max(0, nA)),
            dk = 1 - 0.52 * m;
          for (let c = 0; c < 3; c++)
            col[o * 4 + c] = Math.max(0.02, (tn[c] * b * (1 - dirt) + [0.3, 0.25, 0.19][c] * dirt) * dk);
          col[o * 4 + 3] = 1;
          o++;
        }
      const b = o - W * H;
      for (let j = 0; j < H - 1; j++)
        for (let i = 0; i < W - 1; i++) {
          const a = b + j * W + i;
          idx[q++] = a;
          idx[q++] = a + W;
          idx[q++] = a + 1;
          idx[q++] = a + 1;
          idx[q++] = a + W;
          idx[q++] = a + W + 1;
        }
    }
    G[k] = tangents(mesh(pos, null, uv, col, idx.subarray(0, q)));
  }
  return [G, list.length];
}
function bed(eye, dir, fine) {
  const nr = Math.round(620 / fine),
    nc = Math.round(420 / fine),
    pos = [],
    uv = [],
    col = [],
    idx = [],
    r1 = 30,
    r0 = 0.5;
  for (let j = 0; j <= nr; j++) {
    const d = r0 * Math.pow(r1 / r0, j / nr);
    for (let i = 0; i <= nc; i++) {
      const a = (i / nc - 0.5) * 0.86,
        X = eye.x + dir.x * d + -dir.z * Math.tan(a) * d,
        Z = eye.z + dir.z * d + dir.x * Math.tan(a) * d;
      const y = U(X, Z) - 0.0128 + 0.0038 * n2(X * 11, Z * 11) + 0.0016 * n2(X * 45, Z * 45) + 0.0009 * n2(X * 160, Z * 160);
      pos.push(X, y, Z);
      uv.push(X / 0.9, -Z / 0.9);
      const m = wet(X, Z),
        moss = ss(0.18, 0.6, n2(X * 1.3 + 50, Z * 1.3) + 0.35 * n2(X * 9, Z * 9)),
        k = 1 - 0.5 * m;
      col.push((0.8 - 0.42 * moss) * k, (0.76 - 0.2 * moss) * k, (0.7 - 0.52 * moss) * k, 1);
    }
  }
  const W = nc + 1;
  for (let j = 0; j < nr; j++)
    for (let i = 0; i < nc; i++) {
      const a = j * W + i;
      idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W);
    }
  const g = mesh(new Float32Array(pos), null, new Float32Array(uv), new Float32Array(col), new Uint32Array(idx));
  if (g.attributes.normal.getY(5) < 0) {
    const I = g.index.array;
    for (let i = 0; i < I.length; i += 3) {
      const t = I[i];
      I[i] = I[i + 1];
      I[i + 1] = t;
    }
    g.computeVertexNormals();
  }
  return tangents(g);
}
/** loose grit lying in the joints */
function grit(eye, inView) {
  const r = rnd(77),
    ico = new THREE.IcosahedronGeometry(1, 1),
    ip = ico.attributes.position,
    pos = [],
    col = [];
  const n = 5200;
  for (let k = 0; k < n; k++) {
    const d = 1.9 + 7 * Math.pow(r(), 1.4),
      x = eye.x + (r() - 0.5) * 0.62 * d - 0.02 * d,
      z = eye.z - d,
      s = 0.0011 + 0.0032 * r() ** 3;
    const y = U(x, z) - 0.01 + 0.002 * r();
    const a = r() * 9,
      q = new THREE.Quaternion().setFromEuler(new THREE.Euler(a, a * 2, a * 3)),
      g = 0.25 + 0.5 * r(),
      w = 1 - 0.45 * wet(x, z);
    const sc = new THREE.Vector3(s * (0.7 + 0.7 * r()), s * (0.5 + 0.4 * r()), s * (0.7 + 0.7 * r()));
    for (let i = 0; i < ip.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(ip, i).multiply(sc).applyQuaternion(q);
      pos.push(x + v.x, y + v.y, z + v.z);
      col.push(g * w, g * 0.93 * w, g * 0.84 * w, 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}
// ---------- the harbour ----------
/** the light that catches the edge of a card: a cream line just inside the outline, on the sun's side, sharp */

/**
 * Lays the ground and adds it to the scene.
 * o.eye, o.look (or o.cams): the views; stones are cut finer the nearer they are, and only where a view sees them
 * o.pud: hollows that hold water, o.press: where tyres or feet press the stones flat, o.hero: centre of the action, o.fine: 1 final, 2 test
 */
export async function ground(add, o) {
  const eye = new THREE.Vector3(...o.eye),
    dir = new THREE.Vector3(...o.look).sub(eye).setY(0).normalize();
  PUD = o.pud;
  TY = o.press || [];
  HERO = o.hero || HERO;
  EY = (o.cams || [{ eye: o.eye }]).filter((_, i) => i % 10 == 0).map((c) => c.eye);
  EZ = Math.max(...EY.map((e) => e[2]));
  const half = o.hx ?? 0.38;
  const inView = (x, z, pad) => {
    if (o.cams)
      return o.cams.some((c, i) => {
        if (i % 6) return false;
        const ax = c.look[0] - c.eye[0],
          az = c.look[2] - c.eye[2],
          n = Math.hypot(ax, az),
          ux = ax / n,
          uz = az / n,
          px = x - c.eye[0],
          pz = z - c.eye[2],
          d = px * ux + pz * uz,
          l = px * -uz + pz * ux;
        return d > 0.7 && Math.abs(l) < 0.42 * d + pad;
      });
    const dx = x - eye.x,
      dz = z - eye.z,
      d = dx * dir.x + dz * dir.z,
      l = dx * -dir.z + dz * dir.x;
    return d > 0.9 && l > -(half * d + pad) && l < half * d + pad;
  };
  const gd = await tex('granite_d.png', 1),
    gn = await tex('granite_n.png'),
    gr = await tex('granite_r.png'),
    sd = await tex('river_small_rocks_diff_1k.jpg', 1),
    sn = await tex('river_small_rocks_nor_gl_1k.jpg');

  const SC = lin(1.02, 0.87, 0.72),
    dry = M({
      map: gd,
      color: SC,
      normalMap: gn,
      normalScale: v2(1),
      roughnessMap: gr,
      roughness: 1,
      vertexColors: true,
      side: THREE.FrontSide,
    }),
    wetM = M({
      map: gd,
      color: SC,
      normalMap: gn,
      normalScale: v2(0.8),
      roughnessMap: gr,
      roughness: 0.8,
      vertexColors: true,
      clearcoat: 0.75,
      clearcoatRoughness: 0.16,
      clearcoatNormalMap: gn,
      clearcoatNormalScale: v2(0.22),
      side: THREE.FrontSide,
    });
  dry.name = 'dry';
  wetM.name = 'wet';
  const [Gs, n] = setts(eye, inView, o.fine ?? 1);
  add(Gs.dry, dry);
  add(Gs.wet, wetM);
  add(
    bed(eye, dir, o.fine ?? 1),
    M({ map: sd, normalMap: sn, normalScale: v2(1), vertexColors: true, roughness: 0.92, side: THREE.FrontSide }),
  ).name = 'bed';
  add(grit(eye, inView), M({ vertexColors: true, roughness: 0.8 }));
  // water: only where it lies deeper than the sand; lapping at the stones by itself
  {
    const pos = [],
      idx = [],
      st = 0.02;
    for (const [a, b, rx, rz] of PUD) {
      const nx = Math.ceil((rx * 3.4) / st),
        nz = Math.ceil((rz * 3.4) / st);
      const id = new Map();
      const vtx = (i, j) => {
        const k = i * 10000 + j;
        if (!id.has(k)) {
          id.set(k, pos.length / 3);
          pos.push(a + (i - nx / 2) * st, WL, b + (j - nz / 2) * st);
        }
        return id.get(k);
      };
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const x = a + (i + 0.5 - nx / 2) * st,
            z = b + (j + 0.5 - nz / 2) * st;
          if (dip(x, z) < 0.0035) continue;
          let own = PUD.reduce((p, q) =>
            ((x - q[0]) / q[2]) ** 2 + ((z - q[1]) / q[3]) ** 2 < ((x - p[0]) / p[2]) ** 2 + ((z - p[1]) / p[3]) ** 2 ? q : p,
          );
          if (own[0] !== a || own[1] !== b) continue;
          const A = vtx(i, j),
            B = vtx(i + 1, j),
            C = vtx(i, j + 1),
            D = vtx(i + 1, j + 1);
          idx.push(A, C, B, B, C, D);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        pos.map((_, i) => (i % 3 == 1 ? 1 : 0)),
        3,
      ),
    );
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(idx);
    const w = M({ color: lin(0.8, 0.76, 0.68), transmission: 1, roughness: 0, ior: 1.6, thickness: 0 });
    w.name = 'water';
    add(g, w);
  }
  return n;
}
