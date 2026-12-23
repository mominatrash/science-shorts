/** Carpentry: boards and beams with the grain along their length, floors, chains, enamel lamps, a stove. */
import * as THREE from 'three';
import { M, lin, n2, prep, rnd, roundedBox, ss, tex, v2 } from '../engine/kit.js';

const V = THREE.Vector3;

/** wood in the colours of a scene: { name: ['bare' | 'paint', '#colour', roughness] } */
export async function woods(list) {
  const get = async (n) => [await tex(n + '_d.png', 1), await tex(n + '_n.png')],
    [bd, bn] = await get('timber'),
    [gd, gn] = await get('gloss'),
    br = await tex('timber_r.png');
  return Object.fromEntries(
    Object.entries(list).map(([k, [kind, col, rough = 1, more = {}]]) => {
      const bare = kind === 'bare',
        m = M({
          map: bare ? bd : gd,
          normalMap: bare ? bn : gn,
          normalScale: v2(bare ? 1 : 0.8),
          color: new THREE.Color(col),
          roughness: rough,
          vertexColors: true,
          side: THREE.FrontSide,
          ...(bare ? { roughnessMap: br } : {}),
          ...more,
        });
      m.name = k;
      return [k, m];
    }),
  );
}
export async function wrought(colour = lin(0.32, 0.32, 0.34), size = 0.6) {
  const one = 1 / size,
    m = M({
      map: await tex('iron_d.png', 1, one),
      normalMap: await tex('iron_n.png', 0, one),
      roughnessMap: await tex('iron_r.png', 0, one),
      metalnessMap: await tex('iron_r.png', 0, one),
      normalScale: v2(0.55),
      metalness: 0.75,
      roughness: 0.95,
      color: colour,
    });
  m.name = 'iron';
  return m;
}

/** a heap of timber: every piece has its own grain and its own shade; done() gives one mesh for each kind of wood */
export class Timber {
  lists = new Map();
  base = new THREE.Matrix4();
  constructor(seed = 1) {
    this.r = rnd(seed);
  }
  at(p, ry, fn) {
    const before = this.base.clone();
    this.base.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(...p));
    fn();
    this.base = before;
    return this;
  }
  /** a piece w x h x d round (x, y, z); the grain runs along its longest side unless `along` (0, 1, 2) says otherwise */
  box(m, w, h, d, x, y, z, { rot = [0, 0, 0], along, r = 0.008, vary = 0.13, tint = 1 } = {}) {
    const q0 = roundedBox(w, h, d, r),
      g = q0.index ? q0.toNonIndexed() : q0,
      p = g.attributes.position,
      n = p.count,
      size = [w, h, d],
      a = along ?? size.indexOf(Math.max(...size)),
      uv = new Float32Array(n * 2),
      col = new Float32Array(n * 4),
      ou = this.r(),
      ov = this.r(),
      b = tint * (1 + (this.r() - 0.5) * 2 * vary),
      hue = (this.r() - 0.5) * vary * 0.5,
      flip = this.r() < 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const c = [p.getX(i), p.getY(i), p.getZ(i)],
        f = Math.floor((i / n) * 6) >> 1,
        q = f === a ? (a + 1) % 3 : 3 - a - f;
      uv[2 * i] = (f === a ? c[3 - a - q] * 0.35 : c[a] * flip) / 1.6 + ou;
      uv[2 * i + 1] = c[q] / 0.8 + ov + f * 0.31;
      col.set([b * (1 + hue), b, b * (1 - hue), 1], 4 * i);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    g.clearGroups();
    const k = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).setPosition(x, y, z);
    g.applyMatrix4(k.premultiply(this.base));
    if (!this.lists.has(m)) this.lists.set(m, []);
    this.lists.get(m).push(g);
    return this;
  }
  /** a beam from a to b with a section w x h */
  beam(m, a, b, w, h, o = {}) {
    const d = new V(...b).sub(new V(...a)),
      l = d.length(),
      e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(1, 0, 0), d.divideScalar(l)));
    return this.box(m, l, h, w, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, {
      along: 0,
      ...o,
      rot: [e.x, e.y, e.z],
    });
  }
  done(add) {
    for (const [m, L] of this.lists) {
      const g = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'uv', 'color']) {
        const s = L[0].attributes[k].itemSize,
          A = new Float32Array(L.reduce((q, e) => q + e.attributes[k].array.length, 0));
        let o = 0;
        for (const e of L) {
          A.set(e.attributes[k].array, o);
          o += e.attributes[k].array.length;
        }
        g.setAttribute(k, new THREE.BufferAttribute(A, s));
      }
      add(prep(g), m);
    }
    this.lists.clear();
  }
}

/** how deep the floor sags at (x, z): puds = [x, z, rx, rz, depth] */
export const sag = (puds, x, z) => {
  let d = 0;
  for (const [a, b, rx, rz, k] of puds) d += k * Math.exp(-(((x - a) / rx) ** 2 + ((z - b) / rz) ** 2) * 1.1);
  return d * (1 + 0.35 * n2(x * 1.7 + 9, z * 1.7));
};

/** a floor of worn boards laid along z between x0 and x1, z0 and z1, with nails; it sags where the puddles are */
export function boards(add, m, wet, nail, { x0, x1, z0, z1, eye, puds = [], water = -0.006, seed = 4 }) {
  const r = rnd(seed),
    out = { dry: [[], [], [], []], wet: [[], [], [], []] },
    nails = [];
  for (let x = x0; x < x1;) {
    const w = Math.min(0.155 + 0.05 * r(), x1 - x);
    for (let z = z1 + r() * 2; z > z0;) {
      const l = 1.7 + 1.5 * r(),
        a = z - l,
        cx = x + w / 2,
        near = Math.max(0.6, Math.hypot(cx - eye[0], Math.max(0, eye[2] - z), eye[1])),
        st = Math.min(0.4, 0.006 * near),
        nl = Math.max(2, Math.ceil(l / Math.max(st * 2, 0.02))),
        nw = Math.max(6, Math.min(20, Math.ceil(w / st))),
        ou = r(),
        ov = r(),
        b = 0.8 + 0.36 * r(),
        hue = 0.05 * (r() - 0.5),
        cup = (r() - 0.4) * 0.0035,
        lift = (r() - 0.5) * 0.0035,
        s = r() * 90,
        is = sag(puds, cx, z - l / 2) > 0.0035 || sag(puds, cx, z - 0.2) > 0.0035 || sag(puds, cx, a + 0.2) > 0.0035,
        [P, U, C, I] = is ? out.wet : out.dry,
        o = P.length / 3,
        W = nw + 3;
      for (let j = -1; j <= nl + 1; j++)
        for (let i = -1; i <= nw + 1; i++) {
          const skirt = i < 0 || j < 0 || i > nw || j > nl,
            u = Math.min(1, Math.max(0, i / nw)) * 2 - 1,
            t = Math.min(1, Math.max(0, j / nl)),
            // more points at the rounded edges
            e = Math.sign(u) * Math.pow(Math.abs(u), 0.62),
            X = cx + e * (w / 2 - 0.0022) * (1 + 0.006 * n2(t * l * 5 + s, u * 2)),
            Z = z - 0.0015 - t * (l - 0.003),
            side = (1 - Math.abs(e)) * (w / 2),
            end = Math.min(t, 1 - t) * l,
            edge = 0.0045 * (1 - ss(0, 0.009, side)) + 0.004 * (1 - ss(0, 0.012, end)),
            chip = 0.007 * Math.max(0, n2(X * 9 + s, Z * 14) - 0.42) * (1 - ss(0, 0.03, Math.min(side, end)));
          let y = cup * e * e + lift - edge - chip + 0.0012 * n2(X * 14 + s, Z * 2.2) - sag(puds, X, Z);
          if (skirt) y -= 0.03;
          P.push(X, y, Z);
          U.push(Z / 1.6 + ou, X / 0.8 + ov);
          const d = sag(puds, X, Z),
            soak = ss(0.0, 0.011, d + 0.004 * n2(X * 3, Z * 3)) * (d > 0.0006 ? 1 : 0),
            wear = 1 + 0.09 * n2(X * 1.3, Z * 0.7) - 0.45 * (1 - ss(0, 0.006, Math.min(side, end))),
            k = b * wear * (1 - 0.5 * soak) * (skirt ? 0.25 : 1);
          C.push(k * (1 + hue), k, k * (1 - hue), 1);
        }
      for (let j = 0; j < nl + 2; j++)
        for (let i = 0; i < W - 1; i++) {
          const q = o + j * W + i;
          I.push(q, q + 1, q + W, q + 1, q + W + 1, q + W);
        }
      if (near < 13)
        for (const zz of [z - 0.05, a + 0.05]) for (const q of [-0.28, 0.28]) nails.push([cx + q * w, zz, lift - sag(puds, cx + q * w, zz)]);
      z = a;
    }
    x += w;
  }
  for (const [k, [P, U, C, I]] of Object.entries(out)) {
    if (!I.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
    g.computeVertexNormals();
    g.computeTangents();
    add(g, k === 'wet' ? wet : m);
  }
  {
    const e = new THREE.SphereGeometry(0.006, 10, 6),
      P = [],
      N = [],
      q = e.toNonIndexed().attributes;
    for (const [x, z, y] of nails)
      for (let i = 0; i < q.position.count; i++) {
        P.push(q.position.getX(i) + x, q.position.getY(i) * 0.35 + y + 0.0006, q.position.getZ(i) + z);
        N.push(q.normal.getX(i), q.normal.getY(i), q.normal.getZ(i));
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    add(prep(g), nail);
  }
  // the water: a level sheet wherever the floor lies lower
  const P = [],
    I = [],
    st = 0.02,
    id = new Map();
  const vtx = (i, j) => {
    const k = i * 100000 + j;
    if (!id.has(k)) {
      id.set(k, P.length / 3);
      P.push(i * st, water, j * st);
    }
    return id.get(k);
  };
  for (let i = Math.floor(x0 / st); i < x1 / st; i++)
    for (let j = Math.floor(z0 / st); j < z1 / st; j++)
      if (sag(puds, (i + 0.5) * st, (j + 0.5) * st) > -water - 0.005) {
        const [A, B, C, D] = [vtx(i, j), vtx(i + 1, j), vtx(i, j + 1), vtx(i + 1, j + 1)];
        I.push(A, C, B, B, C, D);
      }
  if (I.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    g.setIndex(I);
    const w = M({ color: lin(0.86, 0.84, 0.8), transmission: 1, roughness: 0, ior: 1.6, thickness: 0 });
    w.name = 'water';
    add(g, w);
  }
}

/** a chain of iron links through the points p */
export function chain(B, m, p, size = 0.045, thick = 0.0085) {
  const c = new THREE.CatmullRomCurve3(p.map((q) => new V(...q)), false, 'centripetal'),
    n = Math.max(2, Math.round(c.getLength() / (size * 1.32))),
    q = new THREE.Quaternion(),
    e = new THREE.Euler();
  const link = new THREE.TorusGeometry(size / 2, thick, 8, 20);
  link.scale(1.55, 1, 1);
  for (let i = 0; i <= n; i++) {
    const at = c.getPointAt(i / n),
      t = c.getTangentAt(i / n);
    q.setFromUnitVectors(new V(1, 0, 0), t).multiply(
      new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), i % 2 ? Math.PI / 2 - 0.35 : 0.35),
    );
    e.setFromQuaternion(q);
    B.put(link, m, [at.x, at.y, at.z], [e.x, e.y, e.z]);
  }
}
