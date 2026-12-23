/** The harbour: a row of old houses on the left, the quay and the sea on the right, ships, the far shore, barrels, crates and street lamps. */
import * as THREE from 'three';
import { Builder, M, flatUV, lin, merge, n2, prep, rnd, rope, spar, tex, v2 } from '../../engine/kit.js';
import { leaves, row, tree } from '../../parts/houses.js';
import { SEA, ship } from '../../parts/ship.js';

const V = THREE.Vector3;
/** the quay's edge (x) and its far end (z) */
const QX = 4.7,
  QZ = -64;

/** adds the whole harbour to the scene; o.cams = a film (birds are then drawn per frame, not modelled) */
export async function harbour(s, add, o) {
  const bd = await tex('brick_d.png', 1),
    bn = await tex('brick_n.png'),
    cd = await tex('clap_d.png', 1),
    cn = await tex('clap_n.png'),
    wn = await tex('water_n.png', 0, 1),
    sl = await tex('sail_d.png', 1),
    pd = await tex('weathered_brown_planks_diff_1k.jpg', 1),
    pn = await tex('weathered_brown_planks_nor_gl_1k.jpg'),
    gd = await tex('granite_d.png', 1),
    gn = await tex('granite_n.png');
  // the row of houses, down to the end of the quay
  const A1 = ['#f6efe2', '#2f6f8f'],
    A2 = ['#f6efe2', '#c4503c'],
    A3 = ['#f6efe2', '#3f8a78'],
    SP = [
      {
        w: 7.6,
        floors: 3,
        wall: '#f0cf83',
        kind: 'clap',
        trim: '#fbf6ec',
        shut: '#2f7277',
        door: '#c4503c',
        roof: 'eaves',
        aw: A2,
        sign: 'مخبز الحارة',
        icon: 'bread',
        sc: ['#7c2b20', '#ffe7b0'],
      },
      {
        w: 7.4,
        floors: 3,
        wall: '#86cfc8',
        kind: 'clap',
        trim: '#fdfaf3',
        shut: '#2b4a78',
        door: '#d9634c',
        roof: 'gable',
        aw: A1,
        sign: 'خيّاط',
        icon: 'scissors',
        sc: ['#1f3a63', '#ffe7b0'],
      },
      {
        w: 8.6,
        floors: 4,
        wall: '#b9583f',
        kind: 'brick',
        trim: '#f8efdf',
        shut: '#2d5a4d',
        door: '#23473d',
        roof: 'eaves',
        aw: A3,
        sign: 'سمك طازج',
        icon: 'fish',
        sc: ['#23473d', '#ffe7b0'],
      },
      {
        w: 7.2,
        floors: 3,
        wall: '#f6e6c9',
        kind: 'clap',
        trim: '#fffdf8',
        shut: '#4a86a8',
        door: '#2b5f86',
        roof: 'gable',
        aw: A2,
        sign: 'حبال وأشرعة',
        icon: 'anchor',
        sc: ['#2b4a78', '#fbf1da'],
      },
      {
        w: 8.8,
        floors: 3,
        wall: '#ec8f73',
        kind: 'clap',
        trim: '#fdf7ec',
        shut: '#2b4a78',
        door: '#2b4a78',
        roof: 'eaves',
        aw: A1,
        sign: 'بريد',
        icon: 'letter',
        sc: ['#fbf1da', '#8f3324'],
      },
      {
        w: 7.2,
        floors: 4,
        wall: '#9fcbe2',
        kind: 'clap',
        trim: '#fdfaf3',
        shut: '#fdfaf3',
        door: '#c4503c',
        roof: 'gable',
        aw: A2,
        sign: 'ساعات',
        icon: 'clock',
        sc: ['#2b2a3a', '#f0cf83'],
      },
      {
        w: 8.6,
        floors: 3,
        wall: '#a84f3b',
        kind: 'brick',
        trim: '#f8efdf',
        shut: '#2b4a78',
        door: '#2b4a78',
        roof: 'eaves',
        aw: A3,
        sign: 'حلّاق',
        sc: ['#fbf1da', '#23473d'],
      },
      {
        w: 7.4,
        floors: 3,
        wall: '#f0cf83',
        kind: 'clap',
        trim: '#fdfaf3',
        shut: '#2d5a4d',
        door: '#c4503c',
        roof: 'gable',
        aw: A1,
        sign: 'أحذية',
        sc: ['#23473d', '#ffe7b0'],
      },
      {
        w: 8.8,
        floors: 4,
        wall: '#86cfc8',
        kind: 'clap',
        trim: '#fdfaf3',
        shut: '#c86a4f',
        door: '#8f3324',
        roof: 'eaves',
        aw: A2,
        sign: 'فندق',
        sc: ['#8f3324', '#ffe7b0'],
      },
    ];
  let z = 24.5;
  const H = SP.map((h) => {
    z -= h.w / 2;
    const o = { ...h, z };
    z -= h.w / 2;
    return o;
  });
  const rowG = row(H, -6.3, await (await fetch('letters.json')).json()),
    sdt = await tex('slate_d.png', 1),
    snt = await tex('slate_n.png'),
    b1 = bd.clone(),
    b2 = bn.clone(),
    c1 = cd.clone(),
    c2 = cn.clone(),
    g1 = gd.clone(),
    g2 = gn.clone();
  for (const t of [b1, b2]) t.repeat.set(1 / 2.78, 1 / 2.78);
  for (const t of [c1, c2]) t.repeat.set(1 / 2.38, 1 / 2.38);
  for (const t of [b1, b2, c1, c2]) t.updateMatrix();
  const cache = new Map(),
    lc = (c) => new THREE.Color(c);
  rowG.g.traverse((e) => {
    if (!e.isMesh) return;
    const a = e.material,
      [k, c] = a.name.split(' ');
    let m = cache.get(a);
    if (!m) {
      m =
        k == 'brick'
          ? M({ map: b1, normalMap: b2, normalScale: v2(1), roughness: 0.88, color: lc(c).multiplyScalar(1.3) })
          : k == 'clap'
            ? M({ map: c1, normalMap: c2, normalScale: v2(0.8), roughness: 0.5, color: lc(c).multiplyScalar(0.96) })
            : k == 'stone'
              ? M({ map: g1, normalMap: g2, normalScale: v2(1), roughness: 0.8, color: lc(c).multiplyScalar(1.6) })
              : k == 'slate'
                ? M({ map: sdt, normalMap: snt, normalScale: v2(1), roughness: 0.5, color: lin(0.3, 0.37, 0.5) })
                : k == 'pane'
                  ? M({ color: lin(0.025, 0.035, 0.045), roughness: 0.02, ior: 1.9 })
                  : k == 'shopglass'
                    ? M({ color: lin(0.9, 0.95, 0.95), transmission: 1, roughness: 0, ior: 1.5, thickness: 0 })
                    : k == 'gold'
                      ? M({
                          color: lin(0.98, 0.69, 0.27),
                          metalness: 0.45,
                          roughness: 0.32,
                          emissive: lin(1, 0.66, 0.25),
                          emissiveIntensity: 0.05,
                        })
                      : k == 'lampglass2'
                        ? M({ color: lin(0.9, 0.8, 0.6), roughness: 0.3, emissive: lin(1, 0.78, 0.45), emissiveIntensity: 2.2 })
                        : k == 'lampglass'
                          ? M({
                              color: lin(0.9, 0.75, 0.45),
                              roughness: 0.3,
                              emissive: lin(1, 0.72, 0.35),
                              emissiveIntensity: 1.2,
                            })
                          : k.startsWith('goods')
                            ? M({
                                map: a.map,
                                roughness: 0.7,
                                emissive: lin(1, 1, 1),
                                emissiveMap: a.map,
                                emissiveIntensity: 0.22,
                              })
                            : k == 'cloth' || k == 'sign'
                              ? M({ map: a.map, roughness: k == 'sign' ? 0.45 : 0.85, color: lin(0.95, 0.95, 0.95) })
                              : M({ color: a.color.clone().multiplyScalar(0.94), roughness: a.roughness });
      m.name = k == 'shopglass' ? 'glass' : k;
      cache.set(a, m);
    }
    e.material = m;
    if (['brick', 'clap', 'stone'].includes(k)) flatUV(e.geometry);
    prep(e.geometry);
  });
  s.add(rowG.g);
  // window boxes and trees: leaves, not balls
  {
    const L = [],
      P = [];
    for (const b of rowG.boxes) {
      if (b.at < -34) continue;
      const p = [-6.3 + b.z, b.y, b.at - b.x];
      for (let k = -2; k <= 2; k++) {
        L.push({ p: [p[0], p[1], p[2] + k * 0.2], r: [0.13, 0.1, 0.13], n: 70, s: 0.075 });
        P.push({ p: [p[0] + 0.05, p[1] + 0.05, p[2] + k * 0.2], r: [0.13, 0.09, 0.12], n: 16, s: 0.055 });
      }
    }
    const leafM = M({ vertexColors: true, roughness: 0.55 }),
      bark = M({ map: pd, color: lin(0.55, 0.42, 0.32), roughness: 0.9 }),
      tr2 = [];
    for (const [x, z2, h, sd] of [
      [-3.75, -6, 5.4, 8],
      [-3.7, -30, 5.6, 12],
      [-3.7, -52, 5.6, 21],
    ]) {
      const [w, l] = tree(sd, h);
      for (const g of merge(w)) {
        g.translate(x, 0.0, z2);
        add(prep(g), bark);
      }
      for (const q of l) {
        q.p = [q.p[0] + x, q.p[1], q.p[2] + z2];
        if (z2 < -15) {
          q.n = Math.round(q.n * 0.45);
          q.s *= 1.5;
        }
        tr2.push(q);
      }
    }
    add(leaves(L, 5, ['#4f9a3c', '#3d8232', '#6bb04a']), leafM);
    add(leaves(P, 6, ['#ff6f86', '#ffd3dc', '#ff9c5a', '#ffffff']), leafM);
    add(leaves(tr2, 7, ['#6fa03c', '#5a8c34', '#8bb04c', '#4c7c34']), leafM);
  }
  // pavement: worn granite flags with a kerb
  const flag = M({ map: gd, normalMap: gn, normalScale: v2(1), roughness: 0.75, vertexColors: true }),
    r = rnd(91),
    boxes = [],
    box = (w, h, d, x, y, z2, t, ry = 0) => {
      const q = new THREE.BoxGeometry(w, h, d, 1, 1, 1),
        n = q.attributes.position.count,
        c = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) c.set([t, t * 0.97, t * 0.93, 1], i * 4);
      q.setAttribute('color', new THREE.BufferAttribute(c, 4));
      const p = q.attributes.position,
        N = q.attributes.normal,
        u = q.attributes.uv,
        o = r() * 9;
      for (let i = 0; i < n; i++) {
        const ax = Math.abs(N.getX(i)) > 0.5,
          ay = Math.abs(N.getY(i)) > 0.5;
        u.setXY(i, (ax ? p.getZ(i) : p.getX(i)) + o, (ay ? p.getZ(i) : p.getY(i)) + o);
      }
      q.rotateX((r() - 0.5) * 0.006);
      q.rotateY(ry);
      q.translate(x, y, z2);
      boxes.push(q);
    };
  for (let q = 27; q > QZ;) {
    const d = 0.55 + 0.5 * r();
    const w = 0.62 + 0.2 * r();
    box(w - 0.008, 0.2, d - 0.01, -6.3 + w / 2, 0.1 + r() * 0.004, q - d / 2, 0.8 + 0.4 * r());
    box(1.27 - w - 0.006, 0.2, d - 0.01, -6.3 + w + (1.27 - w) / 2, 0.1 + r() * 0.004, q - d / 2, 0.8 + 0.4 * r());
    q -= d;
  }
  for (let q = 27; q > QZ;) {
    const d = 0.9 + 0.4 * r();
    box(0.24, 0.22, d - 0.012, -4.9, 0.1, q - d / 2, 0.72 + 0.25 * r());
    q -= d;
  }
  for (let q = 20; q > QZ;) {
    const d = 1.1 + 0.5 * r();
    box(0.62, 0.42, d - 0.012, QX - 0.31, -0.17 + r() * 0.005, q - d / 2, 0.8 + 0.3 * r());
    for (let k = 0; k < 3; k++) box(0.3, 0.46, d - 0.02, QX - 0.2, -0.62 - k * 0.48, q - d / 2, 0.5 + 0.2 * r());
    q -= d;
  }
  for (let x = QX; x > -7;) {
    const d = 1.1 + 0.5 * r();
    box(d - 0.012, 0.42, 0.62, x - d / 2, -0.17, QZ + 0.31, 0.9);
    x -= d;
  }
  for (const b of merge(boxes)) add(prep(b), flag);
  // mooring posts, ropes, a ladder rail
  const iron = M({ color: lin(0.018, 0.018, 0.02), roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    hemp = M({ color: lin(0.34, 0.25, 0.14), roughness: 0.9 });
  for (let q = 14; q > QZ + 3; q -= 6.5) {
    const pr = [
        [0, 0],
        [0.26, 0],
        [0.26, 0.05],
        [0.17, 0.09],
        [0.145, 0.42],
        [0.21, 0.5],
        [0.235, 0.57],
        [0.2, 0.64],
        [0.1, 0.685],
        [0, 0.69],
      ].map((a) => new THREE.Vector2(...a)),
      b = new THREE.LatheGeometry(pr, 28);
    b.translate(QX - 0.5, 0.04, q);
    add(b, iron);
    for (let k = 0; k < 4; k++) {
      const t = new THREE.TorusGeometry(0.175, 0.026, 8, 28);
      t.rotateX(Math.PI / 2 + 0.05 * k);
      t.translate(QX - 0.5, 0.17 + k * 0.05, q);
      add(t, hemp);
    }
    add(rope(new V(QX - 0.4, 0.25, q), new V(QX + 2.2, 1.2, q - 3.2), 0.35, 0.03), hemp);
  }
  // water
  {
    const g = new THREE.PlaneGeometry(6000, 6000);
    g.rotateX(-Math.PI / 2);
    g.translate(0, SEA, -1500);
    const u = g.attributes.uv,
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 9, -p.getZ(i) / 9);
    prep(g);
    const w = M({ color: lin(0.01, 0.17, 0.2), roughness: 0.09, ior: 1.33, normalMap: wn, normalScale: v2(0.55) });
    w.name = 'sea';
    add(g, w);
  }
  // ships
  const mt = {
    hull: M({ map: pd, normalMap: pn, roughness: 0.45, color: lin(0.1, 0.11, 0.13), clearcoat: 0.4, clearcoatRoughness: 0.25 }),
    cream: M({ color: lin(0.78, 0.7, 0.52), roughness: 0.5 }),
    gold: M({ color: lin(0.72, 0.42, 0.08), roughness: 0.35 }),
    deck: M({ map: pd, roughness: 0.7, color: lin(1.5, 1.3, 1.1) }),
    dark: M({ color: lin(0.02, 0.018, 0.016), roughness: 0.5 }),
    mast: M({ color: lin(0.42, 0.22, 0.085), roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.2 }),
    sail: M({ map: sl, roughness: 0.9, color: lin(1, 0.98, 0.94) }),
    furl: M({ color: lin(0.7, 0.65, 0.53), roughness: 0.9 }),
    rope: M({ color: lin(0.09, 0.07, 0.05), roughness: 0.9 }),
    flag: M({ color: lin(0.62, 0.05, 0.03), roughness: 0.7 }),
  };
  ship(add, mt, ...(o.ship || [13, -100, 42, 0.75]), [1, 0, 1, 1]);
  ship(add, mt, 46, -190, 38, 1.15, [1]);
  ship(add, mt, -14, -330, 36, -1.3, [1]);
  // small boats: a hull, a mast, two sails
  const SB = [
    [13.5, -74, 7, 0.5, '#c9513d'],
    [4, -120, 8, -0.7, '#f0e4cc'],
    [27, -118, 7.5, 0.9, '#2f6fbf'],
  ];
  for (const [x, z2, L, ry, c] of SB) {
    const G = new THREE.Matrix4().makeRotationY(ry).setPosition(x, SEA, z2),
      hp = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    hp.scale(L * 0.15, L * 0.11, L * 0.5);
    hp.translate(0, L * 0.09, 0);
    hp.applyMatrix4(G);
    add(hp, M({ color: new THREE.Color(c), roughness: 0.4, clearcoat: 0.5 }));
    const b = spar(new V(0, 0, -0.5), new V(0, L * 1.35, -0.3), 0.07, 0.04);
    b.applyMatrix4(G);
    add(b, mt.mast);
    for (const [a, b2, c2] of [
      [
        [0, L * 1.3, -0.2],
        [0, L * 0.2, -0.2],
        [0.5, L * 0.2, L * 0.46],
      ],
      [
        [0, L * 1.15, -0.55],
        [0, L * 0.16, -L * 0.55],
        [0.35, L * 0.2, -0.7],
      ],
    ]) {
      const n = 12,
        p = [],
        u = [],
        ix = [];
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n; j++) {
          const s = i / n,
            t = (j / n) * s,
            q = [0, 1, 2].map((k) => a[k] * (1 - s) + b2[k] * (s - t) + c2[k] * t);
          q[0] += L * 0.1 * Math.sin(Math.PI * s) * Math.sin(Math.PI * (s ? t / s : 0));
          p.push(...q);
          u.push(q[2] / 3, q[1] / 3);
        }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const k = i * (n + 1) + j;
          ix.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      g.applyMatrix4(G);
      add(g, mt.sail);
    }
  }
  // the far shore: hills, a town at the water, a lighthouse on its rock
  {
    const hill = (z0, h0, seed, col, x0 = -900, x1 = 1500) => {
      const n = 300,
        m2 = 14,
        p = [],
        ix = [],
        cl = [];
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m2; j++) {
          const x = x0 + ((x1 - x0) * i) / n,
            t = j / m2,
            e = Math.max(
              0,
              h0 * (0.42 + 0.42 * n2(x * 0.0042 + seed, 1) + 0.18 * n2(x * 0.013 + seed, 3) + 0.05 * n2(x * 0.05, seed)),
            );
          p.push(x, SEA - 0.5 + e * Math.sin((t * Math.PI) / 2) * (1 + 0.06 * n2(x * 0.03, t * 6 + seed)), z0 - t * 260);
          const k = 0.8 + 0.3 * n2(x * 0.04 + seed, t * 9) + 0.2 * n2(x * 0.15, t * 30);
          cl.push(col[0] * k, col[1] * k, col[2] * k, 1);
        }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m2; j++) {
          const a = i * (m2 + 1) + j,
            b = a + m2 + 1;
          ix.push(a, b, a + 1, a + 1, b, b + 1);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 4));
      g.setIndex(ix);
      g.computeVertexNormals();
      add(g, M({ vertexColors: true, roughness: 1 }));
    };
    hill(-900, 64, 3, [0.13, 0.3, 0.055]);
    hill(-1500, 150, 8, [0.12, 0.27, 0.08], -1500, 2400);
    hill(-2300, 260, 14, [0.12, 0.22, 0.14], -2600, 3600);
    const q = rnd(31),
      cols = ['#e8d9bd', '#d98b5f', '#f3e7d2', '#c9653f', '#d9b45a', '#b9c6cf', '#efd0b0'].map((c) =>
        M({ color: new THREE.Color(c).multiplyScalar(0.85), roughness: 0.8 }),
      ),
      roof = M({ color: lin(0.3, 0.09, 0.05), roughness: 0.8 }),
      L = {};
    for (let i = 0; i < 150; i++) {
      const x = -210 + q() * 560,
        z2 = -880 - q() * 26,
        w = 7 + q() * 8,
        h = 6 + q() * 10,
        b = new THREE.BoxGeometry(w, h, 9);
      b.translate(x, SEA + 1 + h / 2, z2);
      const k = Math.floor(q() * 7);
      (L[k] || (L[k] = [])).push(b);
      const rf = new THREE.CylinderGeometry(0.01, w * 0.74, w * 0.42, 4, 1);
      rf.rotateY(Math.PI / 4);
      rf.scale(1, 1, 9 / w);
      rf.translate(x, SEA + 1 + h + w * 0.21, z2);
      (L.r || (L.r = [])).push(rf);
    }
    for (const k in L) for (const b of merge(L[k])) add(b, k == 'r' ? roof : cols[k]);
    for (const [x, h] of [
      [-52, 34],
      [96, 42],
    ]) {
      const b = new THREE.BoxGeometry(7, h, 7);
      b.translate(x, SEA + h / 2, -884);
      add(b, cols[0]);
      const c = new THREE.CylinderGeometry(0.01, 5, 17, 4);
      c.rotateY(Math.PI / 4);
      c.translate(x, SEA + h + 8, -884);
      add(c, M({ color: lin(0.12, 0.22, 0.2), roughness: 0.6 }));
    }
    const lx = 30,
      lz = -420,
      pr = [
        [0, 0],
        [2.6, 0],
        [1.75, 19],
        [2.3, 19.2],
        [2.3, 19.7],
        [1.2, 19.8],
        [1.2, 22.4],
        [1.5, 22.5],
        [0, 24.4],
      ].map((a) => new THREE.Vector2(...a));
    for (let k = 0; k < 5; k++) {
      const y0 = (19 * k) / 5,
        y1 = (19 * (k + 1)) / 5,
        ra = (y) => 2.6 - (0.85 * y) / 19,
        b = new THREE.CylinderGeometry(ra(y1), ra(y0), y1 - y0, 32, 1, true);
      b.translate(lx, SEA + 3 + (y0 + y1) / 2, lz);
      add(b, M({ color: k % 2 ? lin(0.62, 0.05, 0.03) : lin(0.82, 0.8, 0.75), roughness: 0.5 }));
    }
    {
      const b = new THREE.LatheGeometry(pr.slice(2), 32);
      b.translate(lx, SEA + 3, lz);
      add(b, M({ color: lin(0.05, 0.05, 0.055), roughness: 0.4 }));
      const rk = new THREE.IcosahedronGeometry(1, 4),
        p = rk.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = new V().fromBufferAttribute(p, i),
          k = 1 + 0.25 * n2(v.x * 2.3 + 3, v.z * 2.3 + v.y * 2);
        p.setXYZ(i, lx + v.x * 13 * k, SEA + v.y * 3.6 * k, lz + v.z * 8 * k);
      }
      rk.computeVertexNormals();
      add(rk, M({ color: lin(0.16, 0.14, 0.12), roughness: 0.95 }));
    }
  }
  // gulls
  if (!o.cams) {
    const gm = M({ color: lin(0.85, 0.85, 0.85), roughness: 0.7 });
    for (const [x, y, z2, k, a] of [
      [2.2, 9.5, -6, 1, 0.4],
      [3.6, 11.4, -12, 1.05, -0.3],
      [-1.2, 13.2, -20, 1.1, 0.9],
      [5.6, 15.5, -26, 1.1, 0.1],
      [1.0, 8.4, -34, 1.1, -0.8],
    ]) {
      const p = [],
        ix = [];
      const W = [
        [0, 0, 0.16],
        [0.22, 0.1, 0.13],
        [0.45, 0.1, 0.09],
        [0.68, 0.02, 0.02],
      ];
      for (const sd of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const A = W[i],
            B = W[i + 1],
            b = p.length / 3;
          p.push(
            sd * A[0],
            A[1],
            -A[2],
            sd * A[0],
            A[1],
            A[2] * 0.7,
            sd * B[0],
            B[1],
            -B[2] + 0.04 * i,
            sd * B[0],
            B[1],
            B[2] * 0.7 + 0.05 * i,
          );
          ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      const g2 = g.toNonIndexed();
      g2.computeVertexNormals();
      const bd2 = new THREE.SphereGeometry(1, 10, 8);
      bd2.scale(0.065, 0.06, 0.24);
      const T = new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(-0.35, a, 0.25 * Math.sin(a * 5)))
        .scale(new V(k, k, k))
        .setPosition(x, y, z2);
      g2.applyMatrix4(T);
      bd2.applyMatrix4(T);
      add(g2, gm);
      add(bd2, gm);
    }
  }
  // plain cobbles where no view comes near
  {
    const cf = await tex('cobblestone_floor_01_diff_1k.jpg', 1),
      cg = await tex('cobblestone_floor_01_nor_gl_1k.jpg');
    const pl = (x0, x1, z0, z1, y, mt) => {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
      g.rotateX(-Math.PI / 2);
      g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
      const u = g.attributes.uv,
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 1.4, -p.getZ(i) / 1.4);
      add(prep(g), mt);
    };
    const far = M({ map: cf, normalMap: cg, roughness: 0.8, color: lin(0.95, 0.95, 0.95) });
    pl(-4.8, QX - 0.6, QZ + 0.6, -4, -0.004, far);
    pl(-40, QX - 0.6, -6, 120, -0.055, far);
    pl(-40, -4.8, QZ, -6, -0.055, far);
  }
}

// ---------- things on the quay ----------
let wood, woodN;
const oak = () => M({ map: wood, normalMap: woodN, normalScale: v2(0.8), roughness: 0.75, color: lin(1.5, 1.35, 1.15) });

function barrel() {
  const A = new Builder(),
    w = oak(),
    hoop = M({ color: lin(0.036, 0.057, 0.108), roughness: 0.4, metalness: 0.6 }),
    side = Array.from({ length: 11 }, (_, i) => new THREE.Vector2(0.44 + 0.13 * Math.sin((Math.PI * i) / 10), i * 0.135));
  A.put(new THREE.LatheGeometry(side, 24), w);
  A.cyl(0.42, 0.04, w, 0, 1.29, 0, [0, 0, 0], 24);
  for (const [y, r] of [
    [0.14, 0.502],
    [0.42, 0.57],
    [0.93, 0.57],
    [1.21, 0.502],
  ])
    A.cyl(r, 0.11, hoop, 0, y, 0, [0, 0, 0], 24);
  return A.done();
}

function crate(s) {
  const A = new Builder(),
    w = oak(),
    d = M({ color: lin(0.39, 0.16, 0.033), roughness: 0.8 });
  A.box(s, 0.9 * s, s, w, 0, 0.45 * s, 0);
  for (const z of [-0.5, 0.5]) for (const y of [0.08, 0.82]) A.box(1.08 * s, 0.16 * s, 0.07 * s, d, 0, y * s, z * s);
  for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) A.box(0.14 * s, 0.94 * s, 0.14 * s, d, x * s, 0.45 * s, z * s);
  return A.done();
}

function lamp() {
  const A = new Builder(),
    iron = M({ color: lin(0.011, 0.064, 0.056), roughness: 0.4 }),
    glass = M({ color: lin(0.82, 0.73, 0.45), roughness: 0.3 });
  A.cyl(0.24, 0.5, iron, 0, 0.25, 0, [0, 0, 0], 12, 0.16);
  A.cyl(0.075, 4.2, iron, 0, 2.3, 0, [0, 0, 0], 10);
  A.ball(0.14, iron, 0, 0.62);
  A.ball(0.12, iron, 0, 3.4);
  A.box(1.0, 0.06, 0.06, iron, 0, 3.75);
  A.cyl(0.17, 0.62, glass, 0, 4.72, 0, [0, 0, 0], 6, 0.27);
  A.cyl(0.36, 0.26, iron, 0, 5.15, 0, [0, 0, 0], 6, 0.05);
  A.cyl(0.2, 0.08, iron, 0, 4.38, 0, [0, 0, 0], 6);
  A.ball(0.07, iron, 0, 5.34);
  return A.done();
}

export async function props(s) {
  wood = await tex('weathered_brown_planks_diff_1k.jpg', 1, 1, 3);
  woodN = await tex('weathered_brown_planks_nor_gl_1k.jpg', 0, 1, 3);
  for (const t of [wood, woodN]) {
    t.rotation = Math.PI / 2;
    t.updateMatrix();
  }
  const put = (g, p, ry) => {
    g.position.set(...p);
    g.rotation.y = ry;
    g.traverse((e) => e.isMesh && prep(e.geometry));
    s.add(g);
  };
  for (const [p, r] of [
    [[-4.3, 0, 13.6], 1],
    [[-4.5, 0, 12.3], 2.2],
    [[-4.35, 1.36, 13.0], 0.4],
    [[-3.6, 0, 9.0], 3],
    [[3.6, 0, 7.4], 1],
    [[3.9, 0, 6.0], 2],
  ])
    put(barrel(), p, r);
  put(crate(1.1), [-3.5, 0, 10.6], 0.25);
  put(crate(1), [3.55, 0, 2.2], -0.2);
  put(crate(0.8), [3.5, 0.99, 2.2], 0.3);
  for (const z of [15.1, -11, -25, -41]) put(lamp(), [-4.55, 0.2, z], 0);
}
