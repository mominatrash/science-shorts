/**
 * What stands between the houses: vehicles, gardens, street things, the port's own things. All of it from the packed objects
 * (parts/props.js) or built here at the same quality.   const T = things(B, P, m, q, { day, ground });
 */
import * as THREE from 'three';
import { M, lin, rope } from '../../engine/kit.js';

const PI = Math.PI,
  V = THREE.Vector3;
/** the vehicles by name: which of their materials is the paint, and the colours they may have */
export const FLEET = {
  pickup: ['Body', ['#ffffff', '#ff9a86', '#ffd98a', '#cfd8dc']],
  beetle: [null, ['#ffffff', '#ffb0a0', '#ffe2a0', '#c9ffd8']],
  lada: ['body', ['#ffffff', '#9ab8ff', '#d8ffd0']],
  jeep: ['Body', ['#ffffff', '#9ad0c0', '#ff9a86']],
  vwbus: [null, ['#ffffff']],
  flatbed: ['van_paint_2', ['#ffffff', '#6f9ab0', '#9ad08a']],
  fordpickup: [null, ['#ffffff']],
  tractor: [null, ['#ffffff']],
};
export function things(B, P, m, q, { day = false, ground = () => 0 } = {}) {
  const pick = (...a) => a[Math.floor(q() * a.length)],
    kept = new Map(),
    keep = (k, f) => (kept.has(k) || kept.set(k, f()), kept.get(k)),
    paint = (c, r = 0.7, o = {}) => keep(c + r + JSON.stringify(o), () => M({ color: new THREE.Color(c), roughness: r, ...o })),
    head = keep('head', () => (day ? m.trim : M({ color: lin(1, 0.95, 0.8), emissive: lin(1, 0.88, 0.62), emissiveIntensity: 16 }))),
    snow = keep('snow', () => M({ color: lin(0.62, 0.68, 0.78), roughness: 0.75, normalMap: m.rough, normalScale: new THREE.Vector2(0.5, 0.5) })),
    twig = paint('#4a3a2c', 0.95),
    wood = paint('#8a6a48', 0.9);
  const T = { paint, pick, snow, twig, wood };
  const put = (T.put = (name, x, z, ry = 0, s = 1, o = {}) => P.put(B, name, [x, (o.y ?? ground(x, z)) + (o.up ?? 0), z], o.rot ?? [0, ry, 0], s, o));
  /** a vehicle; its front looks along ry */
  const car = (T.car = (name, at, ry, o = {}) => {
    const [part, colours] = FLEET[name] ?? [null, ['#ffffff']],
      c = o.colour ?? colours[Math.floor(q() * colours.length)];
    return P.put(B, name, at, [0, ry, 0], 1, { tint: part ? { [part]: c } : c });
  });
  T.parked = (x, z, ry, name) => car(name ?? pick('beetle', 'lada', 'pickup', 'jeep', 'vwbus', 'beetle', 'fordpickup'), [x, ground(x, z) - 0.02, z], ry);
  // ---------- green things ----------
  /** a bare bush of twigs, some snow in it */
  T.bush = (x, z, r = 0.6) => {
    const y = ground(x, z);
    for (let i = 0; i < 26; i++) {
      const a = q() * 2 * PI,
        lean = 0.15 + 0.75 * q(),
        l = r * (1.1 + 0.9 * q());
      B.put(new THREE.CylinderGeometry(0.004, 0.018, l, 3).translate(0, l / 2, 0), twig, [x + 0.15 * r * Math.cos(a), y - 0.04, z + 0.15 * r * Math.sin(a)], [lean * Math.sin(a), 0, -lean * Math.cos(a)]);
    }
    if (q() < 0.6) B.put(new THREE.IcosahedronGeometry(r * 0.55, 2), snow, [x, y + 0.02, z], [0, q() * 3, 0], [1.3, 0.28, 1.1]);
  };
  /** a small bare tree, bent by the wind from the west */
  T.tree = (x, z, h = 3) => {
    const y = ground(x, z) - 0.1,
      grow = (p, d, l, r, n) => {
        const e = p.clone().addScaledVector(d, l);
        B.put(new THREE.CylinderGeometry(r * 0.62, r, l, n > 2 ? 6 : 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d)), twig, p.clone().add(e).multiplyScalar(0.5).toArray());
        if (n) for (let i = 0; i < (n > 2 ? 3 : 2); i++) grow(e, d.clone().add(new V((q() - 0.35) * 1.3, 0.25 * q(), (q() - 0.5) * 1.5)).normalize(), l * (0.62 + 0.2 * q()), r * 0.6, n - 1);
      };
    grow(new V(x, y, z), new V(0.1, 1, 0).normalize(), h * 0.33, 0.04 * h * 0.45, 4);
  };
  /** a spruce: whorls of hanging branches with ragged needles, snow lying along them */
  const firs = [0, 1, 2].map((kind) => () => {
    const greens = [[], [], []],
      white = [],
      face = (to, a, b, c) => to.push(...a, ...b, ...c);
    for (let k = 0, h = 0.13; h < 0.985; k++, h += 0.062 - 0.03 * h) {
      const long = 0.26 * (1 - h) ** 0.86 + 0.025,
        n = Math.round(6 + 5 * (1 - h));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI + k * 2.4 + 0.35 * (q() - 0.5),
          L = long * (0.8 + 0.34 * q()),
          up = 0.55 * h - 0.05 + 0.1 * (q() - 0.5),
          teeth = L > 0.14 ? 9 : 6,
          wide = (0.23 + 0.05 * kind) * L + 0.012,
          // along the branch u, across it v (-1..1): it rises a little, then hangs; its sides hang lower than its middle
          P = (u, v, lift = 0) => {
            const d = 0.012 + L * u,
              y = h + up * L * u - 0.62 * L * u * u - 0.35 * wide * Math.abs(v) + lift,
              w = v * wide * (1 - u) ** 0.55 * (0.35 + 1.1 * Math.min(1, 3 * u));
            return [d * Math.cos(a) - w * Math.sin(a), y, d * Math.sin(a) + w * Math.cos(a)];
          },
          to = greens[Math.floor(q() * 3)];
        for (let t = 0; t < teeth; t++) {
          const u0 = t / teeth,
            u1 = (t + 1) / teeth;
          for (const e of [-1, 1]) {
            // a needle twig that points outwards: its tip, its root, both faces
            const A = P(u0, 0), C = P(u1, 0), D = P(Math.min(1, u1 + 0.35 / teeth), e * (0.8 + 0.4 * q())), E = P(u0 + 0.35 / teeth, e * 0.5);
            for (const f of [[A, D, C], [A, E, D]]) (face(to, f[0], f[e > 0 ? 1 : 2], f[e > 0 ? 2 : 1]), face(to, f[0], f[e > 0 ? 2 : 1], f[e > 0 ? 1 : 2]));
          }
        }
        if (q() < 0.55) for (let t = 1; t < 5; t++) {
          const u0 = t / 6, u1 = (t + 1) / 6, w0 = 0.42 * Math.sin((PI * (t - 1)) / 4 + 0.3), w1 = t === 4 ? 0 : 0.42 * Math.sin((PI * t) / 4 + 0.3), up0 = 0.007;
          for (const e of [-1, 1]) {
            const f = [P(u0, 0, up0 * 1.6), P(u1, 0, up0 * 1.6), P(u1, e * w1, up0 * 0.3), P(u0, e * w0, up0 * 0.3)];
            for (const g of [[0, 1, 2], [0, 2, 3]]) face(white, f[g[0]], f[g[e < 0 ? 2 : 1]], f[g[e < 0 ? 1 : 2]]);
            for (const g of [[0, 1, 2], [0, 2, 3]]) face(white, f[g[0]], f[g[e < 0 ? 1 : 2]], f[g[e < 0 ? 2 : 1]]);
          }
        }
      }
    }
    return [...greens, white].map((l) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
      g.computeVertexNormals();
      return g;
    });
  });
  T.spruce = (x, z, h = 2.6) => {
    const y = ground(x, z),
      kind = Math.floor(q() * 3),
      g = keep('fir' + kind, firs[kind]),
      turn = q() * 6.28,
      wide = 0.9 + 0.2 * q();
    B.put(new THREE.CylinderGeometry(0.004 * h, 0.022 * h, h * 0.97, 8).translate(0, h * 0.485, 0), twig, [x, y, z]);
    g.forEach((l, i) => l.attributes.position.count && B.put(l, i < 3 ? paint(['#2f4a35', '#3a5a3c', '#274034'][i], 0.9) : snow, [x, y, z], [0, turn, 0], [h * wide, h, h * wide]));
  };
  // ---------- fences: planks, a low wall, wire, a hedge ----------
  T.fence = (ax, az, bx, bz, kind, c = m.trim) => {
    const L = Math.hypot(bx - ax, bz - az),
      ry = -Math.atan2(bz - az, bx - ax),
      at = (u) => [ax + (bx - ax) * u, az + (bz - az) * u],
      step = kind === 'wall' ? 1.2 : kind === 'wire' ? 1.8 : kind === 'hedge' ? 0.5 : 0.17,
      n = Math.max(1, Math.round(L / step));
    for (let i = 0; i <= n; i++) {
      const [x, z] = at(i / n),
        y = ground(x, z);
      if (kind === 'planks') B.box(0.1, 0.8 + 0.03 * q(), 0.025, c, x, y + 0.46, z, 0, [0, ry, 0.03 * (q() - 0.5)]);
      if (kind === 'planks' && i % 12 === 0) B.box(0.1, 1.1, 0.1, c, x, y + 0.42, z, 0, [0, ry, 0]);
      if (kind === 'wall' && i < n) {
        const [a, b] = at((i + 0.5) / n);
        B.box(L / n + 0.01, 1.2, 0.18, m.plinth, a, ground(a, b) + 0.05, b, 0, [0, ry, 0]);
        B.box(L / n + 0.01, 0.07, 0.26, m.trim, a, ground(a, b) + 0.68, b, 0, [0, ry, 0]);
      }
      if (kind === 'wire') B.cyl(0.04, 1.3, wood, x, y + 0.45, z, [0, 0, 0.06 * (q() - 0.5)], 5);
      if (kind === 'hedge') for (let k = 0; k < 9; k++) B.put(new THREE.CylinderGeometry(0.004, 0.016, 1, 3).translate(0, 0.5, 0), twig, [x + 0.3 * (q() - 0.5), y, z + 0.2 * (q() - 0.5)], [0.5 * (q() - 0.5), 0, 0.5 * (q() - 0.5)], [1, 0.7 + 0.5 * q(), 1]);
      if (i < n && (kind === 'wire' || (kind === 'planks' && i % 12 === 0))) {
        const j = Math.min(n, i + (kind === 'wire' ? 1 : 12)),
          [x2, z2] = at(j / n),
          y2 = ground(x2, z2);
        for (const h of kind === 'wire' ? [0.4, 0.7, 1.0] : [0.28, 0.68]) {
          const [a, b] = [new V(x, y + h, z), new V(x2, y2 + h, z2)],
            w = kind === 'wire' ? 0.012 : 0.05;
          B.put(new THREE.BoxGeometry(w, kind === 'wire' ? w : 0.08, a.distanceTo(b)).applyMatrix4(new THREE.Matrix4().lookAt(b, a, new V(0, 1, 0))), kind === 'wire' ? m.steel : c, a.clone().add(b).multiplyScalar(0.5).toArray());
        }
      }
    }
  };
  /** washing on its line: shirts, trousers, sheets, socks that the wind lifts */
  T.washing = (x, z, ry = 0, L = 3.6) => {
    const y = ground(x, z);
    B.at([x, y, z], [0, ry, 0], 1, () => {
      for (const e of [-1, 1]) (B.cyl(0.045, 2.1, m.steel, (e * L) / 2, 0.95, 0, [0, 0, 0], 7), B.box(0.05, 0.05, 1.0, m.steel, (e * L) / 2, 1.95, 0, 0));
      for (const d of [-0.4, 0.4]) {
        B.put(rope(new V(-L / 2, 1.96, d), new V(L / 2, 1.96, d), 0.1, 0.007, 8), m.dark);
        for (let u = -L / 2 + 0.35; u < L / 2 - 0.3; ) {
          const c = paint(pick('#c9614c', '#4f86a6', '#e6b23c', '#efe9dc', '#7f9f86', '#dfe3e2', '#d98c9a', '#33475c'), 0.95, { side: THREE.DoubleSide }),
            kind = Math.floor(q() * 4),
            top = 1.93 - 0.1 * (1 - (2 * u) / L) * (1 + (2 * u) / L),
            blow = 0.12 + 0.3 * q(),
            sheet = (w, h, ox, oy) => {
              const g = new THREE.PlaneGeometry(w, h, 3, 4).translate(ox, oy - h / 2, 0),
                p = g.attributes.position;
              for (let i = 0; i < p.count; i++) p.setZ(i, blow * Math.max(0, -p.getY(i)) * (0.8 + 0.4 * Math.sin(p.getX(i) * 9)));
              g.computeVertexNormals();
              B.put(g, c, [u, top, d]);
            };
          if (kind === 0) (sheet(0.44, 0.6, 0, 0), sheet(0.17, 0.3, -0.28, -0.02), sheet(0.17, 0.3, 0.28, -0.02));
          else if (kind === 1) (sheet(0.38, 0.22, 0, 0), sheet(0.17, 0.65, -0.105, -0.2), sheet(0.17, 0.65, 0.105, -0.2));
          else if (kind === 2) sheet(0.8, 0.95, 0.12, 0);
          else for (const k of [-0.16, 0.02, 0.2]) sheet(0.1, 0.28, k, 0);
          u += kind === 2 ? 1.05 : 0.62;
        }
      }
    });
  };
  /** a green house of glass and white bars */
  T.glasshouse = (x, z, ry = 0) =>
    B.at([x, ground(x, z), z], [0, ry, 0], 1, () => {
      const g = keep('glass', () => M({ color: lin(0.09, 0.13, 0.12), roughness: 0.05, clearcoat: 1, ...(day ? {} : { emissive: lin(0.5, 0.42, 0.16), emissiveIntensity: 0.3 }) }));
      B.box(2.2, 0.5, 3.2, m.plinth, 0, 0.1, 0, 0);
      B.box(2.05, 1.3, 3.05, g, 0, 0.95, 0, 0);
      for (const e of [-1, 1]) {
        B.box(1.27, 0.03, 3.1, g, e * 0.54, 1.93, 0, 0, [0, 0, -e * 0.62]);
        for (let i = 0; i <= 5; i++) (B.box(0.05, 1.3, 0.05, m.trim, e * 1.04, 0.95, -1.52 + i * 0.608, 0), B.box(1.3, 0.05, 0.05, m.trim, e * 0.54, 1.95, -1.52 + i * 0.608, 0, [0, 0, -e * 0.62]));
        for (const a of [-1.04, -0.35, 0.35, 1.04]) B.box(0.05, a * a > 1 ? 1.3 : 1.85, 0.05, m.trim, a, a * a > 1 ? 0.95 : 1.2, e * 1.54, 0);
        B.box(0.06, 0.06, 3.1, m.trim, e * 1.05, 1.6, 0, 0);
      }
      B.box(0.09, 0.09, 3.2, m.trim, 0, 2.31, 0, 0);
    });
  /** a small shed */
  T.shed = (x, z, ry = 0) => {
    const c = pick('#7d4a2c', '#8a6a48', '#b8452f', '#6f9ab0', '#3d6b52');
    B.at([x, ground(x, z), z], [0, ry, 0], 1, () => {
      B.box(1.9, 2.3, 1.7, m.iron ? keep('sh' + c, () => m.iron(c)) : paint(c), 0, 0.95, 0, 0);
      B.box(0.75, 1.65, 0.05, m.trim, -0.35, 0.95, 0.87, 0);
      B.box(0.65, 1.55, 0.06, paint(pick('#2f6a86', '#3a5a3f', '#7a2f2a')), -0.35, 0.93, 0.88, 0);
      B.box(0.5, 0.45, 0.04, m.trim, 0.55, 1.35, 0.87, 0);
      B.box(0.4, 0.35, 0.05, m.off[1], 0.55, 1.35, 0.875, 0);
      B.box(2.2, 0.08, 2.1, paint('#6b6660', 0.6), 0, 2.2, 0, 0, [0.16, 0, 0]);
      if (q() < 0.6) B.box(1.9, 0.09, 1.3, snow, 0.05, 2.27, 0.1, 0.04, [0.16, 0, 0]);
    });
  };
  /** split wood in a stack */
  T.logs = (x, z, ry = 0, n = 26) =>
    B.at([x, ground(x, z), z], [0, ry, 0], 1, () => {
      const c = [paint('#a8845c', 0.9), paint('#8f6a44', 0.9), paint('#c29a6c', 0.9)];
      for (let i = 0; i < n; i++) B.cyl(0.075 + 0.02 * q(), 0.5 + 0.05 * q(), c[i % 3], -0.7 + (i % 8) * 0.18 + (Math.floor(i / 8) % 2) * 0.09, 0.08 + Math.floor(i / 8) * 0.155, 0, [PI / 2, 0, 0], 7);
      for (const e of [-1, 1]) B.box(0.06, 0.9, 0.06, wood, e * 0.86, 0.4, 0, 0);
    });
  /**
   * the ground that belongs to a house: x0..x1, z0..z1 around it; front: +1 or -1, the side (z) of its street.
   * Every garden is another one: fence, path, shed or glasshouse, washing, a car, toys, something somebody forgot outside
   */
  T.garden = (x, z, w, d, ry, { gap = 1, path = true, W = w + 4, front = 1.0, back = 1.5, park = false } = {}) => {
    const [c, s] = [Math.cos(ry), Math.sin(ry)],
      at = (a, b) => [x + a * c + b * s, z - a * s + b * c], // a: to the right, b: to the front
      [hw, f, k] = [W / 2 - 0.12, d / 2 + front, d / 2 + back],
      yard = pick(-1, 1), // the wider side: a drive or a garden
      kind = pick('planks', 'planks', 'wall', 'hedge', 'wire', 'planks'),
      col = pick(m.trim, m.trim, paint('#c9614c'), paint('#7f9f86'), wood),
      run = (a, b, e, g) => T.fence(...at(a, b), ...at(e, g), kind, col),
      side = (e) => (e * (w / 2 + hw)) / 2; // the middle of the strip beside the house
    const drive = park ? yard : 0;
    for (const e of [-1, 1]) (drive !== e && run(e * gap, f, e * hw, f), run(e * hw, f, e * hw, -k));
    run(-hw, -k, hw, -k);
    if (path) for (let b = d / 2 + 0.7; b < f + 0.4; b += 0.62) {
      const [a, e] = at(0.12 * (q() - 0.5), b);
      B.box(1.0, 0.09, 0.56, m.slab, a, ground(a, e) + 0.03, e, 0, [0, ry + 0.06 * (q() - 0.5), 0]);
    }
    if (drive) {
      T.parked(...at(side(drive), d * 0.12), ry + (q() < 0.5 ? PI : 0) + 0.05 * (q() - 0.5));
      for (const u of [-0.75, 0.75]) for (let b = -1.5; b < f + 0.6; b += 0.7) {
        const [a, e] = at(side(drive) + u, b);
        B.box(0.5, 0.08, 0.66, m.slab, a, ground(a, e) + 0.02, e, 0, [0, ry, 0]);
      }
    }
    // beside and behind the house: narrow strips, so small things
    const small = (a, b) => {
      const n = Math.floor(q() * 15),
        [X, Z] = at(a, b);
      if (n < 2) T.bush(X, Z, 0.45 + 0.25 * q());
      else if (n === 2) T.tree(X, Z, 2.8 + 1.4 * q());
      else if (n === 3) T.spruce(X, Z, 2 + 1.2 * q());
      else if (n === 4) put('snowman', X, Z, ry + q() - 0.5, 1.1);
      else if (n === 5) put('wheelbarrow', X, Z, q() * 6);
      else if (n === 6) put(pick('bicycle', 'cargobike'), X, Z, ry + 0.1);
      else if (n === 7) T.logs(X, Z, ry + PI / 2, 22);
      else if (n === 8) (put('garden_gnome', X, Z, ry + q() - 0.5, 1.1), put('watering_can_metal_01', ...at(a, b - 0.5), q() * 6));
      else if (n === 9) put(pick('rowboat', 'rowboat3'), X, Z, ry + 0.05, 0.62);
      else if (n === 10) (put('tree_stump_01', X, Z, 0, 0.6), put('wooden_axe_02', X, Z, q() * 6, 1, { up: 0.42, rot: [0, q() * 6, 0.9] }));
      else if (n === 11) (put('wine_barrel_01', X, Z, 0, 0.75), put('planter_box_01', ...at(a, b - 0.9), ry + PI / 2, 0.8));
      else if (n === 12) put('Rockingchair_01', X, Z, ry + q() - 0.5);
      else if (n === 13) (put('dirty_football', X, Z, 0), put('wooden_bucket_01', ...at(a, b + 0.6), 1));
      else (put('old_tyre', X, Z, 0, 1, { rot: [PI / 2, 0, 0], up: 0.12 }), put('metal_jerrycan', ...at(a, b + 0.7), 1));
    };
    for (const e of [-1, 1]) {
      if (e === drive) {
        if (q() < 0.6) T.shed(...at(side(e), -d / 2 - 0.1), ry);
        continue;
      }
      const n = q();
      if (n < 0.24) T.washing(...at(side(e), -0.4), ry + PI / 2, 3.0);
      else if (n < 0.34) T.glasshouse(...at(side(e), -1.2), ry);
      else if (n < 0.5) (T.shed(...at(side(e), -d / 2 + 0.6), ry), small(side(e), 0.8));
      else (small(side(e), -d / 2 + 0.7), small(side(e), 0.4));
      small(side(e), d / 2 - 0.4);
    }
    if (q() < 0.5) small((q() - 0.5) * w * 0.8, -d / 2 - 0.75);
    if (q() < 0.6) {
      const [a, b] = at(-yard * (w / 2 + 0.4), -0.6);
      put('metal_trash_can', a, b, q() * 6, 1, { sub: q() < 0.5 ? /^metal_trash_can(?!_rust)/ : /_rust/ });
    }
    if (q() < 0.12) put('dog', ...at(gap + 0.7, d / 2 + 0.5), ry + q() - 0.5);
  };
  // ---------- along the streets ----------
  /** a lamp with a swan neck; from above one sees its pool of light, a soft round one */
  const glow = keep('glow', () => {
    const c = document.createElement('canvas'),
      x = c.getContext('2d'),
      h = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    c.width = c.height = 128;
    for (const [a, k] of [[0, 1], [0.18, 0.72], [0.4, 0.34], [0.7, 0.1], [1, 0]]) h.addColorStop(a, `rgb(${255 * k},${255 * k},${255 * k})`);
    x.fillStyle = h;
    x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    return M({ color: lin(0.02, 0.015, 0.01), roughness: 1, emissive: lin(1, 0.62, 0.27), emissiveIntensity: 0.85, alphaMap: t, transparent: true, depthWrite: false });
  });
  T.pool = (x, z, r = 3.4, up = 0.17, long = 1) => {
    if (day) return;
    const g = new THREE.PlaneGeometry(2 * r, 2 * r * long, 8, 8).rotateX(-PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, ground(x + p.getX(i), z + p.getZ(i)) + up);
    g.computeVertexNormals();
    B.put(g, glow, [x, 0, z]);
  };
  T.glow = glow;
  const bulb = keep('bulb', () => (day ? m.trim : M({ color: lin(1, 0.8, 0.5), emissive: lin(1, 0.72, 0.38), emissiveIntensity: 16 })));
  T.lamp = (x, z, ry = 0) => {
    const y = ground(x, z);
    B.at([x, y, z], [0, ry, 0], 1, () => {
      B.cyl(0.13, 0.7, m.dark, 0, 0.3, 0, [0, 0, 0], 8);
      B.cyl(0.085, 5.6, m.steel, 0, 3.0, 0, [0, 0, 0], 8, 0.055);
      B.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 5.7, 0], [0, 6.2, 0.15], [0, 6.35, 0.6], [0, 6.25, 1.15]].map((p) => new V(...p))), 8, 0.04, 6), m.steel);
      B.cyl(0.3, 0.16, m.dark, 0, 6.2, 1.2, [0, 0, 0], 14, 0.1);
      B.ball(0.14, bulb, 0, 6.08, 1.2, [1, 0.7, 1]);
    });
    T.pool(x + 1.2 * Math.sin(ry), z + 1.2 * Math.cos(ry));
  };
  T.bench = (x, z, ry) => put('painted_wooden_bench', x, z, ry);
  /** a post box, yellow as they were */
  T.post = (x, z, ry = 0) =>
    B.at([x, ground(x, z), z], [0, ry, 0], 1, () => {
      B.box(0.09, 1.1, 0.09, m.dark, 0, 0.5, 0, 0);
      B.box(0.42, 0.55, 0.32, paint('#e0a01c', 0.35), 0, 1.2, 0, 0.04);
      B.box(0.46, 0.06, 0.36, paint('#b8452f', 0.4), 0, 1.5, 0, 0.02);
      B.box(0.28, 0.03, 0.02, m.dark, 0, 1.36, 0.165, 0);
      B.box(0.2, 0.14, 0.01, m.trim, 0, 1.14, 0.165, 0);
    });
  /** a box to telephone from, lit inside */
  T.phone = (x, z, ry = 0) =>
    B.at([x, ground(x, z), z], [0, ry, 0], 1, () => {
      const c = paint('#2f6a86', 0.4);
      B.box(1.0, 0.16, 1.0, m.plinth, 0, 0.04, 0, 0);
      for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(0.08, 2.2, 0.08, c, a * 0.44, 1.2, b * 0.44, 0.01);
      B.box(0.82, 2.0, 0.82, day ? m.off[0] : keep('booth', () => M({ color: lin(0.8, 0.75, 0.6), emissive: lin(1, 0.82, 0.5), emissiveIntensity: 0.8, roughness: 0.2, clearcoat: 1 })), 0, 1.2, 0, 0);
      for (const h of [0.7, 1.2, 1.7]) for (const e of [-1, 1]) (B.box(0.9, 0.05, 0.05, c, 0, h, e * 0.43, 0), B.box(0.05, 0.05, 0.9, c, e * 0.43, h, 0, 0));
      B.box(1.02, 0.28, 1.02, c, 0, 2.4, 0, 0.05);
      B.box(0.7, 0.16, 0.02, m.trim, 0, 2.4, 0.515, 0);
    });
  /** a shelter where one waits for the bus */
  T.shelter = (x, z, ry = 0) =>
    B.at([x, ground(x, z), z], [0, ry, 0], 1, () => {
      const c = paint('#d9a441', 0.6);
      B.box(3.2, 0.14, 1.6, m.slab, 0, 0.03, 0, 0);
      B.box(3.1, 2.1, 0.08, keep('shw', () => m.iron('#d9a441')), 0, 1.15, -0.68, 0);
      for (const e of [-1, 1]) B.box(0.08, 2.1, 1.1, keep('shw', () => m.iron('#d9a441')), e * 1.52, 1.15, -0.16, 0);
      B.box(3.5, 0.1, 1.9, paint('#7a2f2a', 0.5), 0, 2.26, 0, 0, [-0.07, 0, 0]);
      B.box(2.6, 0.07, 0.4, wood, 0, 0.55, -0.42, 0);
      for (const e of [-1, 1]) B.box(0.07, 0.5, 0.35, wood, e * 1.1, 0.28, -0.42, 0);
      B.cyl(0.035, 2.8, m.steel, 2.0, 1.4, 0.5, [0, 0, 0], 7);
      B.cyl(0.26, 0.03, c, 2.0, 2.65, 0.5, [PI / 2, 0, 0], 20);
    });
  /** a sign for those who drive */
  T.road = (x, z, ry, kind = 'stop') =>
    B.at([x, ground(x, z), z], [0, ry, 0], 1, () => {
      B.cyl(0.035, 2.5, m.steel, 0, 1.2, 0, [0, 0, 0], 7);
      if (kind === 'stop') (B.cyl(0.32, 0.03, paint('#b0261e', 0.4), 0, 2.3, 0.04, [PI / 2, PI / 8, 0], 8), B.box(0.4, 0.09, 0.02, m.trim, 0, 2.3, 0.065, 0));
      else if (kind === 'give') (B.cyl(0.36, 0.03, paint('#b0261e', 0.4), 0, 2.3, 0.04, [PI / 2, 0, 0], 3), B.cyl(0.24, 0.032, paint('#e6b23c', 0.4), 0, 2.3, 0.045, [PI / 2, 0, 0], 3));
      else (B.cyl(0.32, 0.03, paint('#b0261e', 0.4), 0, 2.3, 0.04, [PI / 2, 0, 0], 24), B.cyl(0.24, 0.032, paint('#e6b23c', 0.4), 0, 2.3, 0.045, [PI / 2, 0, 0], 24));
    });
  /** a pole with a flag that the wind holds out; colours: stripes from top to bottom, or a material */
  T.flag = (x, z, mat, { h = 7, w = 1.8, ry = 0.5, y = ground(x, z) } = {}) => {
    B.cyl(0.07, h, m.trim, x, y + h / 2, z, [0, 0, 0], 8, 0.045);
    B.ball(0.1, paint('#e6b23c', 0.3), x, y + h + 0.05, z);
    B.cyl(0.2, 0.3, m.plinth, x, y + 0.1, z, [0, 0, 0], 10);
    const g = new THREE.PlaneGeometry(w, w * 0.62, 10, 4).translate(w / 2, 0, 0),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) (p.setZ(i, 0.14 * Math.sin((p.getX(i) / w) * 7) * (p.getX(i) / w)), p.setY(i, p.getY(i) - 0.16 * (p.getX(i) / w) ** 2));
    g.computeVertexNormals();
    B.put(g, mat, [x, y + h - 0.6, z], [0, ry, 0]);
  };
  // ---------- the port ----------
  /** wooden boxes in stacks, some full of fish */
  T.crates = (x, z, ry = 0, n = 5) =>
    B.at([x, ground(x, z), z], [0, ry, 0], 1, () => {
      for (let i = 0; i < n; i++) {
        const k = 1 + Math.floor(3.4 * q()),
          a = (i % 3) * 0.95 + 0.08 * q(),
          b = Math.floor(i / 3) * 0.72;
        const name = pick('wooden_crate_01', 'wooden_crate_02', 'plastic_crate_01', 'plastic_crate_03', 'wooden_crate_02');
        let y = 0;
        const big = name.startsWith('wooden_crate') ? 0.72 : 1;
        for (let j = 0; j < k; j++) y += big * P.put(B, name, [a + 0.04 * q(), y, b], [0, 0.14 * (q() - 0.5) + (big < 1 ? 0 : PI / 2), 0], big).y;
      }
    });
  T.barrels = (x, z, n = 4) => {
    for (let i = 0; i < n; i++) put(pick('Barrel_01', 'Barrel_02', 'barrel_03', 'Barrel_02'), x + (i % 3) * 0.66 + 0.1 * q(), z + Math.floor(i / 3) * 0.66 + 0.1 * q(), q() * 6, 1, { tint: pick('#ffffff', '#8fb8ff', '#ff9a80', '#ffe09a') });
  };
  /** a heap of net with its floats */
  T.nets = (x, z, r = 1.4, c = pick('#3f7f6d', '#b8653a', '#2f5f7f')) => {
    const net = paint(c, 0.95),
      dark = paint('#' + new THREE.Color(c).multiplyScalar(0.55).getHexString(), 0.98),
      float0 = paint('#d8c9a3', 0.9),
      float = paint('#ff8a3d', 0.45);
    // a heap: long folds of thin twine that run round and over it, its edge rope with the floats lies loose on top
    const high = (d) => 0.5 * r * Math.max(0, 1 - (d / r) ** 2) ** 0.8,
      lie = (n, wide, thick, mat, up, turns) => {
        const p0 = q() * 6.28,
          e = 0.05 + 0.9 * q(),
          P = Array.from({ length: n }, (_, i) => {
            const a = p0 + (i / n) * 2 * PI * turns,
              d = r * wide * (e + (1 - e) * Math.abs(Math.sin(a * 1.5 + p0)) + 0.1 * (q() - 0.5));
            return new THREE.Vector3(d * Math.cos(a), high(d) + thick + up * q(), d * Math.sin(a));
          });
        B.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n * 4, thick, 5), mat, [x, ground(x, z), z]);
        return P;
      };
    B.put(new THREE.SphereGeometry(1, 28, 8, 0, 2 * PI, 0, PI / 2), dark, [x, ground(x, z) - 0.02, z], [0, 0, 0], [r * 0.78, 0.4 * r, r * 0.78]);
    for (let i = 0; i < 34; i++) lie(22, i % 3 ? 0.35 + 0.65 * q() : 1.03, 0.011 + 0.008 * q(), i % 4 ? net : dark, 0.05, 1.5 + q());
    const rope = lie(26, 1.02, 0.02, float0, 0.03, 1.1);
    rope.forEach((p, i) => i % 2 || B.put(new THREE.SphereGeometry(0.075, 14, 10), float, [x + p.x, ground(x, z) + p.y + 0.05, z + p.z], [q(), q(), 0], [1, 0.8, 1]));
  };
  /** a ship's rope wound up on the ground */
  T.coil = (x, z, r = 0.4) => {
    for (let i = 0; i < 5; i++) B.put(new THREE.TorusGeometry(r - 0.02 * i, 0.03, 6, 26), wood, [x, ground(x, z) + 0.03 + i * 0.052, z], [PI / 2 + 0.05 * (q() - 0.5), 0.05 * (q() - 0.5), 0]);
  };
  /** a pot of net on a frame, for lobsters */
  T.pots = (x, z, n = 5) => {
    for (let i = 0; i < n; i++) B.at([x + (i % 3) * 0.85, ground(x, z) + 0.02 + Math.floor(i / 3) * 0.46, z], [0, 0.1 * (q() - 0.5), 0], 1, () => {
      B.box(0.78, 0.04, 0.5, wood, 0, 0.03, 0, 0);
      for (const k of [-0.36, 0, 0.36]) B.put(new THREE.TorusGeometry(0.23, 0.02, 4, 12, PI), wood, [k, 0.05, 0], [0, PI / 2, 0]);
      for (let a = 0; a <= 8; a++) B.cyl(0.006, 0.74, paint('#3f7f6d', 0.95), 0, 0.05 + 0.23 * Math.sin((a * PI) / 8), 0.23 * Math.cos((a * PI) / 8), [0, 0, PI / 2], 3);
      for (let a = -8; a <= 8; a++) B.put(new THREE.TorusGeometry(0.23, 0.005, 3, 10, PI), paint('#3f7f6d', 0.95), [a * 0.043, 0.05, 0], [0, PI / 2, 0]);
    });
  };
  /** gulls that stand about */
  T.gulls = (list) => list.forEach(([x, y, z]) => P.put(B, 'gull', [x, y, z], [0, q() * 6, 0], 0.95 + 0.2 * q()));
  /** gulls in the air */
  T.birds = (list) => list.forEach(([x, y, z]) => P.put(B, 'gullfly', [x, y, z], [0.25 * (q() - 0.5), q() * 6, 0.6 * (q() - 0.5)], 1 + 0.3 * q()));
  return T;
}
