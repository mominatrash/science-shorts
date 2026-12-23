/**
 * The hero: a car from a glTF file, with real lacquer, own tyres and own materials.
 * To use another model: put its .glb in pub/, list its materials in LOOK and the parts to leave out in DROP.
 * The model must be in metres, nose towards +z. Names the renderer relies on: material 'paint' and 'glass', meshes 'tyre_*'.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { M, boxUV, lin, merge, ss, tex, v2 } from '../../engine/kit.js';

const V = THREE.Vector3;

/** parts left out: the roof and its glass (an open car shows its driver), and every brand mark */
const DROP =
  /^(BodyRoofPanel|BodyWindowsRearSides|BodyRearwindow|BodyDoor[LR]Window.*|License Plate|InteriorSteeringEmblem|InteriorCage|BodyWindshieldWipers.*)$/;

/** parts cut off level at this height (metres above the file's ground): the door frames, which are one piece with the wings */
const CUT = { BodyPillars: 0.9 };

/** the file's material -> ours */
const LOOK = {
  'Paint 1 Carmine': 'paint',
  'Paint 2 Carmine': 'gloss',
  Glass: 'glass',
  Mirror: 'chrome',
  Headlight: 'lamp',
  Brakelight: 'tail',
  Signallight: 'tail',
  Rim1: 'rimDark',
  Rim2: 'rim',
  Disc: 'disc',
  Brake: 'caliper',
  'Interior 1': 'leatherDark',
  'Interior 2': 'leatherDark',
  'Interior 3 Carmine': 'leather',
  Hardware: 'metal',
  Floormat: 'carpet',
  Dashboard: 'black',
  Mechanical: 'black',
};

async function materials(o) {
  const flake = await tex('flake_n.png', 0, 2),
    peel = await tex('peel_n.png', 0, 1 / 0.6),
    hide = await tex('leather_n.png', 0, 1 / 0.16),
    rubber = await tex('tyre_n.png');
  const m = {
    paint: M({
      color: lin(...(o.paint || [0.4, 0.0028, 0.0042])),
      metalness: o.pm ?? 0.45,
      roughness: 0.33,
      normalMap: flake,
      normalScale: v2(0.16),
      clearcoat: 1,
      clearcoatRoughness: 0.012,
      clearcoatNormalMap: peel,
      clearcoatNormalScale: v2(o.peel ?? 0.02),
      ior: 1.5,
    }),
    gloss: M({ color: lin(0.012, 0.012, 0.014), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }),
    black: M({ color: lin(0.012, 0.012, 0.013), roughness: 0.42 }),
    metal: M({ color: lin(0.42, 0.42, 0.43), metalness: 1, roughness: 0.3 }),
    chrome: M({ color: lin(0.86, 0.87, 0.88), metalness: 1, roughness: 0.035 }),
    rim: M({ color: lin(0.62, 0.62, 0.63), metalness: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 }),
    rimDark: M({ color: lin(0.02, 0.02, 0.022), metalness: 0.4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }),
    disc: M({ color: lin(0.26, 0.255, 0.25), metalness: 1, roughness: 0.36 }),
    caliper: M({ color: lin(0.62, 0.34, 0.004), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 }),
    rubber: M({ color: lin(0.034, 0.034, 0.035), roughness: 0.46, normalMap: rubber, normalScale: v2(1) }),
    leather: M({ color: lin(0.27, 0.105, 0.035), roughness: 0.48, normalMap: hide, normalScale: v2(0.55) }),
    leatherDark: M({ color: lin(0.016, 0.015, 0.015), roughness: 0.5, normalMap: hide, normalScale: v2(0.5) }),
    carpet: M({ color: lin(0.012, 0.012, 0.012), roughness: 1 }),
    glass: M({ color: lin(0.9, 0.945, 0.93), transmission: 1, roughness: 0, ior: 1.5, thickness: 0 }),
    tail: M({ color: lin(0.42, 0.004, 0.004), roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.01 }),
    lamp: M({ color: lin(1, 1, 1), roughness: 0.1, emissive: lin(1, 0.97, 0.92), emissiveIntensity: o.lamp ?? 14 }),
  };
  for (const k in m) m[k].name = k;
  return m;
}

// tyre: lathe around x with real tread grooves; r0 bead radius, R crown radius, w width
function tyre(w, r0, R, seg, hi) {
  const pts = [];
  const h = R - r0;
  const side = [
    [0.4, 0],
    [0.445, 0.03],
    [0.462, 0.075],
    [0.475, 0.12],
    [0.468, 0.17],
    [0.485, 0.3],
    [0.497, 0.45],
    [0.5, 0.58],
    [0.494, 0.72],
    [0.478, 0.84],
    [0.455, 0.925],
    [0.43, 0.965],
  ];
  const cv = new THREE.CatmullRomCurve3(side.map(([a, b]) => new V(a * w, r0 + b * h, 0)));
  const ns = hi ? 46 : 20;
  const S = cv.getPoints(ns);
  const nt = hi ? 150 : 40;
  const crown = (a) => r0 + h * (0.965 + 0.035 * (1 - (a / 0.43) ** 2));
  for (const q of S) pts.push([q.x, q.y, 0]);
  for (let i = 1; i < nt; i++) {
    const a = 0.43 - (0.86 * i) / nt;
    pts.push([a * w, crown(a), 1]);
  }
  for (const q of S.slice().reverse()) pts.push([-q.x, q.y, 0]);
  const n = pts.length,
    pos = [],
    uv = [],
    idx = [];
  const gr = [
    [-0.15, 0.006],
    [0.15, 0.006],
    [-0.33, 0.0048],
    [0.33, 0.0048],
  ];
  for (let j = 0; j <= seg; j++) {
    const th = (j / seg) * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      let [x, r, t] = pts[i];
      if (t) {
        let d = 0;
        const a = x / w;
        for (const [c, hw] of gr) d = Math.max(d, 0.0062 * (1 - ss(hw - 0.0008, hw, Math.abs(x - c * w))));
        const k = Math.abs(a);
        const pitch = (th * R) / 0.036 + (k > 0.33 ? ((1.2 * (k - 0.33)) / 0.1) * Math.sign(a) + 0.5 : a * 5);
        const f = Math.abs((((pitch % 1) + 1) % 1) - 0.5) * 0.036;
        if (k > 0.35 || k < 0.12) d = Math.max(d, (k > 0.35 ? 0.0045 : 0.003) * (1 - ss(0.0011, 0.0019, f)));
        r -= d;
      }
      pos.push(x, r * Math.cos(th), r * Math.sin(th));
      uv.push((-j / seg) * 2, 1 - (r - r0) / h);
    }
  }
  for (let j = 0; j < seg; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i,
        b = a + 1,
        c = a + n,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nn = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const a = i,
      b = seg * n + i;
    const v = new V().fromBufferAttribute(nn, a).add(new V().fromBufferAttribute(nn, b)).normalize();
    nn.setXYZ(a, v.x, v.y, v.z);
    nn.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** the part of a mesh below height h, cut clean through its triangles */
function below(g, h) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    ix = g.index?.array ?? Array.from({ length: p.count }, (_, i) => i),
    pos = [],
    nor = [];
  const vert = (i) => ({ p: new V().fromBufferAttribute(p, i), n: new V().fromBufferAttribute(n, i) });
  for (let i = 0; i < ix.length; i += 3) {
    const t = [vert(ix[i]), vert(ix[i + 1]), vert(ix[i + 2])],
      out = [];
    t.forEach((a, k) => {
      const b = t[(k + 1) % 3];
      if (a.p.y <= h) out.push(a);
      if (a.p.y <= h !== b.p.y <= h) {
        const q = (h - a.p.y) / (b.p.y - a.p.y);
        out.push({ p: a.p.clone().lerp(b.p, q), n: a.n.clone().lerp(b.n, q).normalize() });
      }
    });
    for (let k = 2; k < out.length; k++)
      for (const v of [out[0], out[k - 1], out[k]]) {
        pos.push(...v.p.toArray());
        nor.push(...v.n.toArray());
      }
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return r;
}

/** a tyre under load: flat where it touches the stones, a little wider just above */
function press(g, sink) {
  const p = g.attributes.position;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox,
    mid = (min.x + max.x) / 2,
    half = (max.x - min.x) / 2,
    flat = sink + 0.0008;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) - mid) / half,
      h = p.getY(i) - min.y;
    p.setX(i, p.getX(i) + Math.sign(u) * Math.abs(u) ** 3 * 0.009 * Math.exp(-(((Math.max(0, h) - 0.035) / 0.035) ** 2)));
    if (h < flat) p.setY(i, min.y + flat - (0.0006 * (flat - h)) / flat);
  }
}

/** loads the car and stands it at `place` = { p, ry }; returns the group and where its tyres touch the ground, [x, z] */
export async function car(url, place, o = {}) {
  const { scene } = await new GLTFLoader().loadAsync(url),
    m = await materials(o),
    byLook = new Map(),
    wheels = {},
    group = new THREE.Group();
  scene.updateMatrixWorld(true);
  const turn = new THREE.Matrix4().makeRotationY(Math.PI); // the kit's cars look towards -z
  const bake = (x) => {
    const g = new THREE.BufferGeometry(),
      src = x.geometry;
    for (const k of ['position', 'normal'])
      g.setAttribute(
        k,
        new THREE.Float32BufferAttribute(
          Array.from({ length: src.attributes[k].count * 3 }, (_, i) => src.attributes[k].getComponent(Math.floor(i / 3), i % 3)),
          3,
        ),
      );
    g.setIndex(src.index ? Array.from(src.index.array) : null);
    return g.applyMatrix4(x.matrixWorld).applyMatrix4(turn);
  };
  const named = (x) => {
    for (let n = x; n; n = n.parent) if (DROP.test(n.userData.name ?? n.name)) return false;
    return true;
  };
  scene.traverse((x) => {
    if (!x.isMesh || !named(x)) return;
    const from = x.material.name;
    if (/^Tire/.test(from)) {
      const c = new V().setFromMatrixPosition(x.matrixWorld),
        key = (c.z > 0 ? 'f' : 'r') + (c.x > 0 ? 'l' : 'r');
      x.geometry.computeBoundingBox();
      (wheels[key] ||= { box: new THREE.Box3(), at: x.matrixWorld.clone().premultiply(turn) }).box.union(x.geometry.boundingBox);
      return;
    }
    const cut = CUT[x.userData.name ?? x.name],
      g = cut ? below(bake(x), cut) : bake(x);
    const k = LOOK[from] ?? 'black';
    if (!byLook.has(k)) byLook.set(k, []);
    byLook.get(k).push(g);
  });
  for (const [k, list] of byLook)
    for (const g of merge(list)) {
      const e = new THREE.Mesh(m[k].normalMap ? boxUV(g) : g, m[k]);
      e.name = k;
      group.add(e);
    }
  const sink = 0.009,
    touch = [];
  let low = 0;
  for (const [k, { box, at }] of Object.entries(wheels)) {
    // the file's wheel says how wide, how high, where, and how far it is steered
    const size = box.getSize(new V()),
      R = size.y / 2,
      c = new V().setFromMatrixPosition(at),
      axle = new V(1, 0, 0).transformDirection(at),
      g = tyre(size.x, R * (o.bead ?? 0.708), R, 600, true);
    g.computeTangents();
    g.rotateX(k[0] == 'f' ? 0.5 : 2.1);
    press(g, sink);
    g.rotateY(Math.atan2(-axle.z, axle.x));
    g.translate(c.x, c.y, c.z);
    low = c.y - R;
    const e = new THREE.Mesh(g, m.rubber);
    e.name = 'tyre_' + k;
    group.add(e);
    touch.push(c);
  }
  group.position.set(place.p[0], 0.001 - sink - low, place.p[2]);
  group.rotation.y = place.ry;
  group.updateMatrixWorld(true);
  return { group, touch: touch.map((c) => c.applyMatrix4(group.matrixWorld)).map((c) => [c.x, c.z]) };
}
