/**
 * Real things for drawn hands: modelled, textured and lit in a small studio of their own, then handed to the drawing as a
 * picture. Everything is a pure function of its arguments, so any frame can be drawn at any time.
 *   bowlPicture(size, { full, tip, drink, t }), dropPicture(size, kind), flame(t) ...
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { lin, n2, rnd } from '../engine/kit.js';

let R, ENV;
const studio = () => {
  if (R) return R;
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.toneMapping = THREE.NeutralToneMapping;
  const g = new THREE.PMREMGenerator(R);
  ENV = g.fromScene(new RoomEnvironment(), 0.02).texture;
  return R;
};
const fbm = (x, y, o = 5) => {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * n2(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.2;
    a *= 0.5;
  }
  return s;
};
const canvas = (w, h = w) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const texture = (cv, colour = true) => {
  const t = new THREE.CanvasTexture(cv);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
/** a height field -> normal map */
const normals = (n, h, k) => {
  const c = canvas(n),
    x = c.getContext('2d'),
    d = x.createImageData(n, n),
    H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = h(i / n, j / n);
  const at = (i, j) => H[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = -(at(i + 1, j) - at(i - 1, j)) * k,
        b = (at(i, j + 1) - at(i, j - 1)) * k,
        l = Math.hypot(a, b, 1);
      d.data.set([((a / l) * 0.5 + 0.5) * 255, ((b / l) * 0.5 + 0.5) * 255, ((1 / l) * 0.5 + 0.5) * 255, 255], (j * n + i) * 4);
    }
  x.putImageData(d, 0, 0);
  return texture(c, false);
};
const painted = (n, f) => {
  const c = canvas(n),
    x = c.getContext('2d'),
    d = x.createImageData(n, n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [r, g, b] = f(i / n, j / n);
      d.data.set([r, g, b, 255], (j * n + i) * 4);
    }
  x.putImageData(d, 0, 0);
  return texture(c);
};
const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, k)));

/** miso soup from above: clouds of miso that hang in clear broth, eyes of oil, crumbs. u and v run over the whole bowl */
export const soupMap = (n = 768) => {
  const r = rnd(77),
    eyes = Array.from({ length: 70 }, () => [r(), r(), 0.002 + 0.011 * r() ** 3]);
  const t = painted(n, (u, v) => {
    const wx = fbm(u * 3 + 5, v * 3, 4),
      wy = fbm(u * 3, v * 3 + 7, 4),
      cloud = 0.5 + 0.9 * fbm(u * 4 + 2.2 * wx, v * 4 + 2.2 * wy, 6),
      fine = fbm(u * 38, v * 38, 3),
      d = Math.hypot(u - 0.5, v - 0.5) * 2; // deep in the middle, thin at the rim
    let c = mixc([112, 58, 16], [214, 158, 84], cloud * 1.15 - 0.12);
    c = mixc(c, [236, 196, 128], Math.max(0, fine - 0.12) * 1.1 * cloud);
    return mixc(c, [150, 84, 26], Math.max(0, d - 0.82) * 3);
  });
  const x = t.image.getContext('2d');
  for (const [u, v, s] of eyes) {
    const g = x.createRadialGradient(u * n, v * n, 0, u * n, v * n, s * n);
    g.addColorStop(0, 'rgba(255,214,120,0.35)');
    g.addColorStop(0.8, 'rgba(255,206,104,0.5)');
    g.addColorStop(0.93, 'rgba(255,244,200,0.8)');
    g.addColorStop(1, 'rgba(120,64,14,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(u * n, v * n, s * n, 0, 7);
    x.fill();
  }
  return t;
};
/** tofu: silky, with small pores and a skin that is not quite flat */
export const tofuMaps = (n = 256) => {
  const r = rnd(5),
    pores = Array.from({ length: 60 }, () => [r(), r(), 0.004 + 0.012 * r() ** 2]),
    pit = (u, v) => pores.reduce((s, [a, b, q]) => s + Math.max(0, 1 - Math.hypot(u - a, v - b) / q), 0);
  return {
    map: painted(n, (u, v) => mixc(mixc([250, 241, 219], [232, 214, 178], 0.5 + fbm(u * 5, v * 5)), [186, 152, 104], pit(u, v) * 0.7)),
    normalMap: normals(n, (u, v) => 0.16 * fbm(u * 6, v * 6, 3) - pit(u, v) * 0.35, 1.6),
  };
};
/** wakame: dark, wet, veined */
export const weedMap = (n = 256) =>
  painted(n, (u, v) => mixc(mixc([20, 44, 16], [52, 88, 30], 0.5 + fbm(u * 7, v * 7)), [104, 132, 58], Math.max(0, 1 - Math.abs(Math.sin(u * 16 + 3 * fbm(u * 4, v * 4))) * 5) * 0.5));
/** lacquer over turned wood: fine rings that show through */
export const lacquerNormal = (n = 512) => normals(n, (u, v) => 0.35 * Math.sin(v * 240 + 5 * fbm(u * 3, v * 6)) + 0.9 * fbm(u * 22, v * 90, 3), 0.34);

/** a ring of spring onion, cut across: two or three skins, pale inside */
export const onion = (s = 1, seed = 1) => {
  const g = new THREE.Group(),
    q = rnd(seed),
    skin = new THREE.MeshPhysicalMaterial({ color: lin(0.16, 0.42, 0.06), roughness: 0.35, clearcoat: 0.6 }),
    pale = new THREE.MeshPhysicalMaterial({ color: lin(0.62, 0.78, 0.36), roughness: 0.4, clearcoat: 0.5 });
  for (const [r, m] of [[1, skin], [0.72, pale], [0.45, pale]]) {
    const shape = new THREE.Shape(),
      hole = new THREE.Path();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * 6.2832,
        w = 1 + 0.08 * Math.sin(a * 2 + seed) + 0.03 * Math.sin(a * 5 + seed * 3);
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * w, Math.sin(a) * r * w * (0.86 + 0.1 * q()));
      hole[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.84 * w, Math.sin(a) * r * 0.84 * w * 0.9);
    }
    shape.holes.push(hole);
    const e = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 20 }), m);
    e.rotation.x = -Math.PI / 2;
    g.add(e);
  }
  g.scale.setScalar(s);
  return g;
};
/** a torn leaf of wakame that lies in folds on the soup */
export const wakame = (seed = 1) => {
  const g = new THREE.PlaneGeometry(1, 0.62, 30, 18),
    p = g.attributes.position;
  g.rotateX(-Math.PI / 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      e = 1 + 0.55 * n2(x * 5 + seed * 7, z * 5);
    p.setXYZ(i, x * e, 0.09 * n2(x * 7 + seed, z * 8) + 0.03, z * e + 0.12 * Math.sin(x * 5 + seed));
  }
  g.computeVertexNormals();
  return g;
};

/** a block of tofu, its edges soft */
const cubeOf = (x) => {
  const q = new THREE.BoxGeometry(x, x * 0.8, x, 8, 8, 8),
    p = q.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // soft edges: pulled towards a rounded box
    const v = new THREE.Vector3().fromBufferAttribute(p, i),
      k = new THREE.Vector3(v.x / (x / 2), v.y / (x * 0.4), v.z / (x / 2)),
      r = 0.16,
      c = k.clone().clampScalar(-1 + r, 1 - r),
      d = k.clone().sub(c);
    if (d.length() > 1e-5) d.setLength(r);
    c.add(d);
    p.setXYZ(i, c.x * (x / 2), c.y * x * 0.4, c.z * (x / 2));
  }
  q.computeVertexNormals();
  return q;
};
// ---------- the bowl ----------
const RIM = 0.31,
  TALL = 0.32,
  PIVOT = 0.12;
const OUT = [[0, 0.0], [0.125, 0], [0.13, 0.012], [0.127, 0.045], [0.14, 0.052], [0.205, 0.085], [0.262, 0.15], [0.296, 0.23], [RIM, 0.31], [RIM - 0.003, TALL]],
  IN = [[RIM - 0.003, TALL], [RIM - 0.014, 0.314], [0.28, 0.235], [0.246, 0.16], [0.19, 0.1], [0.12, 0.072], [0, 0.066]];
/** radius of the hollow at the height y */
const hollow = (y) => {
  for (let i = 1; i < IN.length; i++) if (y >= IN[i][1]) return IN[i][0] + ((IN[i - 1][0] - IN[i][0]) * (y - IN[i][1])) / (IN[i - 1][1] - IN[i][1]);
  return 0;
};
const lathe = (pts) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(70), 96);
let B;
const bowlModel = () => {
  if (B) return B;
  const grain = lacquerNormal(),
    s = new THREE.Scene(),
    g = new THREE.Group(),
    urushi = (c, k) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.34, normalMap: grain, normalScale: new THREE.Vector2(k, k), clearcoat: 1, clearcoatRoughness: 0.06, side: 2 });
  g.add(new THREE.Mesh(lathe(OUT), urushi(lin(0.016, 0.01, 0.012), 0.5)));
  g.add(new THREE.Mesh(lathe(IN), urushi(lin(0.36, 0.022, 0.014), 0.4)));
  // two fine gold lines, as on a temple's bowl
  const gold = new THREE.MeshStandardMaterial({ color: lin(0.86, 0.55, 0.16), metalness: 1, roughness: 0.28 });
  for (const [r, y] of [[0.3035, 0.262], [0.3065, 0.282]]) {
    const e = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0022, 8, 120), gold);
    e.rotation.x = Math.PI / 2;
    e.position.y = y;
    g.add(e);
  }
  const map = soupMap(),
    soup = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ map, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.02, side: 2 }));
  const tm = tofuMaps(),
    tofu = new THREE.MeshPhysicalMaterial({ ...tm, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.2, sheen: 0.4 }),
    weed = new THREE.MeshPhysicalMaterial({ map: weedMap(), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, side: 2 });
  const bits = [];
  const put = (e, x, z, dy, turn) => {
    e.userData.at = [x, z, dy, turn];
    s.add(e);
    bits.push(e);
  };
  for (const [x, z, k, a] of [[-0.42, 0.1, 0.085, 0.3], [0.3, 0.34, 0.08, 1.1], [0.05, -0.42, 0.078, 0.7], [0.52, -0.22, 0.07, 0.1], [-0.18, 0.52, 0.072, 1.4]]) put(new THREE.Mesh(cubeOf(k), tofu), x, z, 0.004, a);
  for (const [x, z, k, a] of [[-0.05, 0.08, 0.17, 0.4], [0.28, -0.02, 0.13, 2.2], [-0.5, -0.32, 0.12, 4]]) {
    const e = new THREE.Mesh(wakame(a), weed);
    e.scale.setScalar(k);
    put(e, x, z, -0.002, a);
  }
  const q = rnd(12);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 0.24 + 0.55 * Math.sqrt(q());
    put(onion(0.0145 + 0.006 * q(), i + 1), Math.cos(a) * r, Math.sin(a) * r, 0.0, a);
  }
  s.add(g, soup);
  s.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight(lin(1, 0.93, 0.82), 2.3);
  key.position.set(-1.6, 2.6, 1.7);
  s.add(key);
  B = { s, g, soup, bits, key };
  return B;
};
const cache = new Map();
/** a picture of the bowl; it covers `view` figure units each way round the point where the hand holds it */
export const VIEW = 0.46;
export function bowlPicture(n, { full = 1, tip = 0, drink = 0, t = 0 }) {
  const key = [n, full.toFixed(3), tip.toFixed(3), drink.toFixed(3), t.toFixed(3)].join();
  if (cache.has(key)) return cache.get(key);
  const r = studio(),
    { s, g, soup, bits } = bowlModel();
  s.environment = ENV;
  const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-1.25 * drink, 0, -tip, 'ZXY')),
    M = turn.multiply(new THREE.Matrix4().makeTranslation(0, -PIVOT, 0)),
    I = M.clone().invert();
  g.matrixAutoUpdate = false;
  g.matrix.copy(M);
  // the soup finds its level: flat in the world, up to the lowest point of the rim, bounded by the hollow of the bowl
  const v = new THREE.Vector3();
  let lip = 9;
  for (let i = 0; i < 48; i++) lip = Math.min(lip, v.set(Math.cos(i * 0.1309) * (RIM - 0.01), TALL, Math.sin(i * 0.1309) * (RIM - 0.01)).applyMatrix4(M).y);
  const own = 0.07 + 0.205 * Math.pow(full, 0.8),
    axis = (y) => v.set(0, y, 0).applyMatrix4(M).y,
    level = Math.min(axis(own), lip + 0.004),
    on = full > 0.015;
  soup.visible = on;
  if (on) {
    // the middle of the pool: the point of the bowl's axis at that level, pulled into the hollow
    const c = new THREE.Vector3(),
      a = new THREE.Vector3(0, 0, 0).applyMatrix4(M),
      b = new THREE.Vector3(0, 1, 0).applyMatrix4(M);
    c.copy(a).lerp(b, (level - a.y) / (b.y - a.y || 1e-6));
    const inside = (x, z) => {
      v.set(x, level, z).applyMatrix4(I);
      return v.y < TALL && v.y > 0.066 && Math.hypot(v.x, v.z) < hollow(v.y) - 0.002;
    };
    if (!inside(c.x, c.z)) {
      let sx = 0,
        sz = 0,
        k = 0;
      for (let x = -0.4; x <= 0.4; x += 0.02) for (let z = -0.4; z <= 0.4; z += 0.02) if (inside(x, z)) (sx += x), (sz += z), k++;
      if (k) c.set(sx / k, level, sz / k);
      else soup.visible = false;
    }
    const N = 90,
      reach = [];
    for (let i = 0; i < N; i++) {
      const x = Math.cos((i / N) * 6.2832),
        z = Math.sin((i / N) * 6.2832);
      let lo = 0,
        hi = 0.8;
      for (let k = 0; k < 18; k++) {
        const m = (lo + hi) / 2;
        if (inside(c.x + x * m, c.z + z * m)) lo = m;
        else hi = m;
      }
      reach.push(lo);
    }
    const P = [],
      U = [],
      F = [],
      H = 10;
    for (let k = 0; k <= H; k++)
      for (let i = 0; i <= N; i++) {
        const q = k / H,
          e = reach[i % N] * q,
          x = Math.cos((i / N) * 6.2832) * e,
          z = Math.sin((i / N) * 6.2832) * e,
          climb = 0.006 * Math.max(0, (q - 0.9) / 0.1) ** 2; // it creeps up the wall
        P.push(c.x + x, level + climb + 0.0008 * Math.sin(x * 60 + t * 9) * Math.sin(z * 55 - t * 7), c.z + z);
        U.push(0.5 + (x / 0.62) * 1 + 0.01 * Math.sin(t), 0.5 + z / 0.62);
      }
    for (let k = 0; k < H; k++)
      for (let i = 0; i < N; i++) {
        const a = k * (N + 1) + i;
        F.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
      }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    G.setIndex(F);
    G.computeVertexNormals();
    soup.geometry.dispose();
    soup.geometry = G;
    for (const [k, e] of bits.entries()) {
      const [x, z, dy, turn] = e.userData.at,
        i = Math.round(((Math.atan2(z, x) / 6.2832 + 1) % 1) * N) % N,
        far = Math.hypot(x, z) * Math.max(0, reach[i] - 0.03);
      e.visible = soup.visible && reach[i] > 0.09 && (full > 0.3 || k % 2 == 0);
      e.position.set(c.x + Math.cos(Math.atan2(z, x)) * far, level + dy + 0.0015 * Math.sin(t * 5 + k), c.z + Math.sin(Math.atan2(z, x)) * far);
      e.rotation.set(0.04 * Math.sin(t * 4 + k), turn + 0.05 * Math.sin(t * 1.3 + k), 0.04 * Math.cos(t * 3 + k));
    }
  }
  if (!soup.visible) for (const e of bits) e.visible = false;
  const cam = new THREE.OrthographicCamera(-VIEW, VIEW, VIEW, -VIEW, 0.1, 10),
    el = 0.34;
  cam.position.set(0, Math.sin(el) * 4, Math.cos(el) * 4);
  cam.lookAt(0, 0, 0);
  r.setPixelRatio(1);
  r.setSize(n, n, false);
  r.setClearColor(0, 0);
  r.toneMappingExposure = 1.05;
  r.render(s, cam);
  const out = canvas(n);
  out.getContext('2d').drawImage(r.domElement, 0, 0);
  if (cache.size > 24) cache.delete(cache.keys().next().value);
  cache.set(key, out);
  return out;
}

/** a drop of soup or water: a real little lens. The light goes through it and gathers opposite its highlight */
let D = {};
export function dropPicture(kind = 'soup') {
  if (D[kind]) return D[kind];
  const n = 192,
    c = canvas(n),
    x = c.getContext('2d'),
    d = x.createImageData(n, n),
    [deep, mid, bright] = kind == 'soup' ? [[92, 44, 8], [206, 132, 44], [255, 214, 130]] : [[44, 74, 92], [140, 180, 198], [236, 248, 255]];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 - 1,
        v = ((j + 0.5) / n) * 2 - 1,
        r = Math.hypot(u, v) / 0.94;
      if (r > 1.03) continue;
      const z = Math.sqrt(Math.max(0, 1 - r * r)),
        caustic = Math.exp(-((u - 0.28) ** 2 + (v - 0.42) ** 2) / 0.16) * 1.1,
        rim = (1 - z) ** 2.2,
        sky = Math.exp(-(((u + 0.34) / 0.2) ** 2 + ((v + 0.44) / 0.13) ** 2)) * 1.3 + 0.5 * Math.exp(-(((u + 0.1) / 0.5) ** 2 + ((v + 0.8) / 0.09) ** 2));
      let q = mixc(mid, deep, 0.35 + 0.75 * rim - 0.5 * v * 0.3);
      q = mixc(q, bright, caustic * 0.85);
      q = mixc(q, [255, 255, 255], sky);
      d.data.set([...q, 255 * Math.min(1, Math.max(0, (1.03 - r) / 0.05))], (j * n + i) * 4);
    }
  x.putImageData(d, 0, 0);
  return (D[kind] = c);
}

// ---------- fire ----------
/**
 * A small fluid simulation: hot gas rises from the embers, is cooled by the air, curls, pinches off. The same start and
 * the same steps every time, so the same second always shows the same flames.
 */
const NX = 128,
  NY = 208,
  DT = 1 / 60;
let F;
const fluid = () => {
  const z = () => new Float32Array(NX * NY);
  return { u: z(), v: z(), T: z(), s: z(), p: z(), d: z(), w: z(), a: z(), b: z(), step: 0, frames: [] };
};
const advance = (f) => {
  const { u, v, T, s, p, d, w, a, b } = f,
    at = (q, x, y) => {
      x = Math.min(NX - 1.001, Math.max(0, x));
      y = Math.min(NY - 1.001, Math.max(0, y));
      const i = x | 0,
        j = y | 0,
        k = j * NX + i,
        e = x - i,
        g = y - j;
      return (q[k] * (1 - e) + q[k + 1] * e) * (1 - g) + (q[k + NX] * (1 - e) + q[k + NX + 1] * e) * g;
    };
  const t = f.step * DT;
  // fuel: gas that leaves the wood in a few places, in puffs
  for (let j = 2; j < 12; j++)
    for (let i = 8; i < NX - 8; i++) {
      const x = (i / NX - 0.5) * 2;
      let q = 0;
      for (const [c, wd, k, ph] of [[-0.3, 0.13, 1.0, 0], [0.02, 0.19, 1.25, 1.7], [0.33, 0.12, 0.9, 3.1], [-0.12, 0.08, 0.9, 4.4], [0.18, 0.08, 0.95, 5.2]])
        q += k * Math.exp(-(((x - c - 0.03 * Math.sin(t * 5 + ph)) / wd) ** 2)) * (0.62 + 0.38 * Math.sin(t * (7 + ph) + ph * 3)) * (0.75 + 0.5 * n2(x * 9, t * 6 + ph));
      const k = j * NX + i;
      T[k] = Math.max(T[k], Math.min(1.5, 1.25 * q * (1 - (j - 2) / 14)));
    }
  // lift, cooling, whirls
  w.fill(0);
  for (let j = 1; j < NY - 1; j++)
    for (let i = 1; i < NX - 1; i++) {
      const k = j * NX + i;
      w[k] = (v[k + 1] - v[k - 1] - u[k + NX] + u[k - NX]) * 0.5;
    }
  for (let j = 2; j < NY - 2; j++)
    for (let i = 2; i < NX - 2; i++) {
      const k = j * NX + i,
        gx = Math.abs(w[k + 1]) - Math.abs(w[k - 1]),
        gy = Math.abs(w[k + NX]) - Math.abs(w[k - NX]),
        l = Math.hypot(gx, gy) + 1e-3,
        e = 17 * DT * w[k];
      v[k] += (T[k] * 640 - 2) * DT - (gx / l) * e;
      u[k] += (gy / l) * e + 60 * DT * T[k] * n2(i * 0.09, j * 0.07 - t * 9);
    }
  // what flows keeps its volume
  for (let k = NX; k < NX * (NY - 1); k++) d[k] = -0.5 * (u[k + 1] - u[k - 1] + v[k + NX] - v[k - NX]);
  p.fill(0);
  for (let n = 0; n < 34; n++)
    for (let c = 0; c < 2; c++)
      for (let j = 1; j < NY - 1; j++) for (let i = 1 + ((j + c) & 1); i < NX - 1; i += 2) {
        const k = j * NX + i,
          q = (d[k] + p[k - 1] + p[k + 1] + p[k - NX] + p[k + NX]) * 0.25;
        p[k] += 1.7 * (q - p[k]);
      }
  for (let j = 1; j < NY - 1; j++)
    for (let i = 1; i < NX - 1; i++) {
      const k = j * NX + i;
      u[k] -= 0.5 * (p[k + 1] - p[k - 1]);
      v[k] -= 0.5 * (p[k + NX] - p[k - NX]);
    }
  // everything travels with the flow
  for (const [q, o, keep] of [[u, a, 0.995], [v, b, 0.995]]) {
    for (let j = 1; j < NY - 1; j++)
      for (let i = 1; i < NX - 1; i++) {
        const k = j * NX + i;
        o[k] = at(q, i - u[k] * DT, j - v[k] * DT) * keep;
      }
  }
  const nT = d,
    nS = w;
  nT.fill(0);
  nS.fill(0);
  for (let j = 1; j < NY - 1; j++)
    for (let i = 1; i < NX - 1; i++) {
      const k = j * NX + i,
        x = i - u[k] * DT,
        y = j - v[k] * DT,
        q = at(T, x, y);
      nT[k] = Math.max(0, q - DT * (0.5 + 0.95 * q ** 3)); // hot gas radiates its heat away
      nS[k] = at(s, x, y) * 0.99 + (q > 0.08 && q < 0.35 ? 0.012 : 0);
    }
  u.set(a);
  v.set(b);
  T.set(nT);
  s.set(nS);
  f.step++;
};
/** the heat at second t: [NX x NY], bottom first */
const heat = (t) => {
  F ??= fluid();
  const want = Math.max(0, Math.round(t * 30));
  while (F.frames.length <= want) {
    while (F.step < 150 + F.frames.length * 2) advance(F);
    F.frames.push([Float32Array.from(F.T), Float32Array.from(F.s)]);
  }
  return F.frames[want];
};
/** colour of glowing soot: dark red, orange, yellow, nearly white; the hottest is not white as snow */
const glow = (q) => {
  const k = Math.min(1.25, q);
  return [255 * Math.min(1, k * 2.4), 255 * Math.min(1, 0.27 * Math.min(1, k * 2.4) + Math.max(0, 1.18 * (k - 0.12)) ** 1.3), 255 * Math.min(1, Math.max(0, 1.1 * (k - 0.52)) ** 1.9)];
};
export const FLAME = [NX, NY];
export function flamePicture(t) {
  const [T, S] = heat(t),
    c = canvas(NX * 4, NY * 4),
    x = c.getContext('2d'),
    d = x.createImageData(NX * 4, NY * 4),
    W = NX * 4,
    H = NY * 4;
  const at = (q, a, b) => {
    a = Math.min(NX - 1.001, Math.max(0, a));
    b = Math.min(NY - 1.001, Math.max(0, b));
    const i = a | 0,
      j = b | 0,
      k = j * NX + i,
      e = a - i,
      g = b - j,
      E = e * e * (3 - 2 * e),
      Gg = g * g * (3 - 2 * g);
    return (q[k] * (1 - E) + q[k + 1] * E) * (1 - Gg) + (q[k + NX] * (1 - E) + q[k + NX + 1] * E) * Gg;
  };
  for (let y = 0; y < H; y++)
    for (let i = 0; i < W; i++) {
      const b = NY - (y + 0.5) / 4,
        a = (i + 0.5) / 4,
        wob = 1.5 * n2(a * 0.32, b * 0.22 - t * 14),
        q = at(T, a + wob, b + 0.8 * n2(a * 0.3 + 9, b * 0.3 - t * 11)),
        lick = q * (0.86 + 0.3 * n2(a * 0.55, b * 0.16 - t * 16)), // threads in the flame
        fade = Math.min(1, (NY - b) / 30),
        e = Math.max(0, lick - 0.13) * fade;
      const [r, g, bl] = glow(e * 1.45),
        A = Math.min(1, e * 3.4),
        sm = 0.25 * Math.min(1, at(S, a, b)) * fade * (1 - A);
      const k = (y * W + i) * 4,
        al = A + sm;
      d.data[k] = al ? (r * A + 60 * sm) / al : 0;
      d.data[k + 1] = al ? (g * A + 52 * sm) / al : 0;
      d.data[k + 2] = al ? (bl * A + 50 * sm) / al : 0;
      d.data[k + 3] = 255 * al;
    }
  x.putImageData(d, 0, 0);
  return c;
}

/** bark: long plates with deep cracks, lichen; `char` = 0..1 burnt black, cracked into squares */
export const barkMaps = (char = 0, n = 512) => {
  const h = (u, v) => {
    const w = 0.35 * fbm(u * 5, v * 1.2, 3),
      plates = Math.abs(((u * 9 + w * 3) % 1) - 0.5) * 2,
      across = Math.abs(((v * (char ? 9 : 2.5) + 0.6 * fbm(u * 9, v * 3, 2)) % 1) - 0.5) * 2;
    return Math.min(1, plates * 2.2) * 0.7 + Math.min(1, across * (char ? 3 : 6)) * 0.35 + 0.35 * fbm(u * 30, v * 9, 4);
  };
  return {
    map: painted(n, (u, v) => {
      const q = h(u, v);
      const live = mixc(mixc([44, 30, 22], [128, 96, 70], q), [150, 152, 128], Math.max(0, fbm(u * 6 + 3, v * 6) - 0.18) * 2.2);
      return mixc(live, mixc([10, 8, 9], [58, 52, 52], q * 0.8), char);
    }),
    normalMap: normals(n, h, 3.2),
  };
};
/** the sawn end of a log: rings, rays, cracks */
export const ringMap = (n = 384) =>
  painted(n, (u, v) => {
    const x = u - 0.5 + 0.02 * n2(u * 6, v * 6),
      y = v - 0.46 + 0.02 * n2(u * 6 + 9, v * 6),
      r = Math.hypot(x, y) * 2,
      a = Math.atan2(y, x),
      ring = 0.5 + 0.5 * Math.sin(r * 70 + 2 * n2(a * 2, r * 4)),
      crack = Math.max(0, 1 - Math.abs(((a * 1.27 + 0.1 * n2(r * 5, a)) % 1) - 0.5) * 60 * r) * (r > 0.15 && r < 0.8 ? 1 : 0);
    return mixc(mixc(mixc([222, 178, 120], [176, 122, 72], ring * 0.7), [92, 60, 40], Math.max(0, r - 0.88) * 9), [70, 44, 28], crack * 0.8);
  });
/** river stone: speckles, soot on the side of the fire */
export const stoneMap = (n = 384) => painted(n, (u, v) => mixc(mixc([96, 96, 104], [168, 160, 150], 0.5 + fbm(u * 5, v * 5)), n2(u * 90, v * 90) > 0.3 ? [205, 200, 190] : [70, 68, 74], 0.4 * Math.abs(n2(u * 60, v * 60))));
/** a bed of embers: grey ash over cracks that glow */
export const emberMap = (n = 384) =>
  painted(n, (u, v) => {
    const q = Math.abs(fbm(u * 9, v * 9, 5)) * 5,
      hot = Math.max(0, 1 - q * 1.6) * Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2.3);
    return mixc(mixc([14, 10, 10], [74, 66, 64], Math.min(1, q)), [255, 92, 10], hot * 2.2);
  });
/** salt that has grown over a surface: fine white grains, grey where it is thin */
export const saltMaps = (n = 384) => ({
  map: painted(n, (u, v) => mixc([250, 251, 252], [190, 194, 200], 0.4 + 0.9 * fbm(u * 26, v * 26, 4))),
  normalMap: normals(n, (u, v) => Math.max(0, n2(u * 46, v * 46)) + 0.7 * Math.max(0, n2(u * 90 + 4, v * 90)) + fbm(u * 9, v * 9), 2.6),
});
export { RIM, TALL, OUT, IN, lathe, cubeOf };
