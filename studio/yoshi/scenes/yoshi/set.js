/** The prison in the far north of Japan: a long timber hall of cells under a skylight, snow on the roof, a stove, lamps, irons. */
import * as THREE from 'three';
import { PhysicalSpotLight } from 'three-gpu-pathtracer';
import { Builder, M, boxUV, canvasTex, lin, n2, prep, rnd, ss, tex, v2 } from '../../engine/kit.js';
import { barkMaps, emberMap, ringMap, stoneMap } from '../../people/real.js';
import { Timber, boards, chain, woods, wrought } from '../../parts/timber.js';
import { board } from './board.js';
import { CELL, DOOR, SLOT, cell as room, heap } from './cell.js';
import { shore } from './shore.js';
import { Firs, print, snowStuff, terrain } from '../../parts/winter.js';

const V = THREE.Vector3;
/** half the hall's width, height of its walls, where it ends, one bay */
export const HX = 2.25,
  EAVE = 3.72,
  END = 4,
  BAY = 2.4,
  ROOF = 26.45;
const OPEN = 1.12, // half the width of the skylight
  RISE = 0.62; // slope of the roof

/** height of the snow round the camp fire */
export const CAMP = -0.44;
const mixed = (a, b, k) => a + (b - a) * k;
const plain = (c, o = {}) => M({ color: new THREE.Color(c), roughness: 0.5, ...o });

export async function prison(s, add, o) {
  const W = await woods({
    beam: ['bare', '#cdb092'],
    roof: ['paint', '#fdf8ea', 0.6],
    floor: ['bare', '#b89c82', 0.78],
    wet: ['bare', '#94785e', 0.5, { clearcoat: 0.8, clearcoatRoughness: 0.12 }],
    crate: ['bare', '#dfc096'],
    door: ['paint', o.fourth ? '#2c6a94' : '#c2402a', 0.5], // the fourth prison has other colours
    frame: ['paint', '#f4ead6', 0.55],
    low: ['paint', o.fourth ? '#c4683a' : '#2a9a98', 0.45],
    high: ['paint', '#f7dc9c', 0.6],
    rail: ['paint', o.fourth ? '#7c3422' : '#1f6066', 0.5],
    slat: ['paint', '#1f6066', 0.55],
    dark: ['bare', '#3a2a22'],
    lime: ['paint', '#fbf0d8', 0.7],
    outer: ['bare', '#8d7663'],
  });
  const iron = await wrought(lin(0.2, 0.2, 0.215)),
    bright = await wrought(lin(0.62, 0.63, 0.66)),
    red = plain('#d8362a', { roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    green = plain('#1f7a5c', { roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
    white = plain('#fdf8ec', { roughness: 0.35 }),
    ink = plain('#20222e', { roughness: 0.6 }),
    brass = plain('#e8b13a', { metalness: 0.55, roughness: 0.3, emissive: lin(0.05, 0.03, 0.005) }),
    bulb = plain('#fff0c0', { emissive: lin(1, 0.72, 0.36), emissiveIntensity: o.night ? 0 : 7 }),
    ember = plain('#ff7a20', { emissive: lin(1, 0.3, 0.05), emissiveIntensity: 6 }),
    snow = plain('#dce6f2', { roughness: 0.8 }),
    ice = plain('#dff1ff', { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }),
    pine = plain('#2f6b4c', { roughness: 0.9 });
  const T = new Timber(7),
    B = new Builder(),
    r = rnd(19);

  // ---------- floor ----------
  const cams = o.lead ? [o.lead] : o.cams?.length ? o.cams : [o.cam]; // lead: the same floor for frames, light plates and probes
  const eye = cams.reduce((a, c) => (c.eye[2] < a[2] ? c.eye : a), cams[0].eye);
  boards(add, W.floor, W.wet, iron, { x0: -HX, x1: HX, z0: END, z1: 31.2, eye, puds: o.pud, water: -0.006 });
  T.box(W.dark, HX * 2 + 0.6, 0.1, 31.2 - END, 0, -0.13, (31.2 + END) / 2, { r: 0 });

  // ---------- the two walls of cells ----------
  const bays = [];
  for (let z = 30 - BAY / 2, i = 0; z > END; z -= BAY, i++) bays.push([z, i]);
  for (const side of [-1, 1]) {
    // everything is built for a wall along x that faces +z, then turned to its place
    for (const [z, i] of bays) {
      if (side > 0 && z > 27) continue; // open behind the camera: the sun comes in there
      T.at([side * HX, 0, z], side < 0 ? Math.PI / 2 : -Math.PI / 2, () => {
        B.at([side * HX, 0, z], [0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0], 1, () => cell(T, B, W, { iron, bright, brass, white, ink }, i, side, r, o));
      });
    }
    // posts and the long plates that tie them
    for (let k = 0; k <= bays.length; k++) {
      const z = 30 - k * BAY;
      if (side > 0 && z > 27) continue;
      T.box(W.frame, 0.17, EAVE, 0.17, side * (HX - 0.02), EAVE / 2, z, { r: 0.016 });
      T.box(W.rail, 0.22, 0.17, 0.22, side * (HX - 0.03), 0.085, z, { r: 0.014 });
      // knee braces, under the tie beams that stand over the posts
      if (z <= ROOF) T.beam(W.beam, [side * (HX - 0.1), EAVE - 0.75, z], [side * (HX - 0.75), EAVE - 0.05, z], 0.08, 0.09, { r: 0.012 });
    }
    for (let k = 0; k < bays.length; k += 2) {
      const l = Math.min(BAY * 2, 30 - k * BAY - END);
      if (side > 0 && k === 0) continue;
      T.box(W.beam, 0.22, 0.2, l - 0.01, side * (HX - 0.03), EAVE - 0.02, 30 - k * BAY - l / 2, { r: 0.014 });
    }
    // outside skin: no daylight through the joints
    const far = side > 0 ? 27.6 : 31.2;
    for (const [a, b] of side > 0 ? [[END, CELL.z0 - 0.06], [CELL.z1 + 0.06, far]] : [[END, far]])
      T.box(W.dark, 0.06, EAVE + 0.2, b - a, side * (HX + 0.42), EAVE / 2, (a + b) / 2, { r: 0 });
    if (side > 0) T.box(W.dark, 0.06, EAVE + 0.2 - CELL.h, CELL.z1 - CELL.z0 + 0.12, side * (HX + 0.42), (EAVE + 0.2 + CELL.h) / 2, (CELL.z0 + CELL.z1) / 2, { r: 0 });
    T.box(W.dark, 0.5, 0.06, far - END, side * (HX + 0.2), EAVE + 0.06, (far + END) / 2, { r: 0 });
  }

  // ---------- roof ----------
  const at = (x) => EAVE + 0.12 + (HX - Math.abs(x)) * RISE;
  for (const side of [-1, 1]) {
    const run = HX + 0.3 - OPEN,
      n = 8,
      a = Math.atan(RISE);
    for (let i = 0; i < n; i++) {
      const x = OPEN + ((i + 0.5) / n) * run;
      for (let z = ROOF; z > END;) {
        const l = Math.min(2.4 + 1.6 * r(), z - END);
        T.box(W.roof, run / n / Math.cos(a) - 0.004, 0.03, l - 0.004, side * x, at(x) + 0.09, z - l / 2, { rot: [0, 0, -side * a], along: 2, r: 0.005, vary: 0.2 });
        z -= l;
      }
    }
    T.box(W.dark, run / Math.cos(a) + 0.05, 0.03, ROOF - END, side * (OPEN + run / 2 + 0.03), at(OPEN + run / 2) + 0.15, (ROOF + END) / 2, { rot: [0, 0, -side * a], r: 0 });
    // the curb of the skylight and a purlin
    T.box(W.frame, 0.1, 0.24, ROOF - END, side * OPEN, at(OPEN) + 0.12, (ROOF + END) / 2, { r: 0.012 });
    T.box(W.beam, 0.11, 0.12, ROOF - END, side * 1.72, at(1.72) - 0.03, (ROOF + END) / 2, { r: 0.012 });
  }
  // rafters every half bay; every second pair stands over a post and has a tie beam, and so has the open front
  const rafters = [ROOF - 0.08];
  for (let z = 30 - 2 * BAY; z > END + 0.1; z -= BAY / 2) rafters.push(z);
  for (const [i, z] of rafters.entries()) {
    const main = i === 0 || i % 2 === 1;
    for (const side of [-1, 1])
      T.beam(W.beam, [side * HX, at(HX) - 0.02, z], [side * (OPEN - 0.02), at(OPEN) - 0.02, z], main ? 0.13 : 0.08, main ? 0.17 : 0.11, { r: 0.012 });
    if (main) {
      T.box(W.beam, HX * 2, 0.19, 0.14, 0, EAVE + 0.02, z, { r: 0.016 });
      for (const side of [-1, 1]) T.box(W.beam, 0.1, at(OPEN) - EAVE, 0.1, side * (OPEN - 0.08), (at(OPEN) + EAVE) / 2, z, { r: 0.012 });
      for (const side of [-1, 1]) B.cyl(0.02, 0.012, iron, side * (OPEN - 0.08), EAVE + 0.02, z + 0.074, [Math.PI / 2, 0, 0], 8);
    }
    // glazing bars of the skylight: a low ridge of white timber
    const top = at(OPEN) + 0.62;
    for (const side of [-1, 1])
      T.beam(W.frame, [side * OPEN, at(OPEN) + 0.2, z], [0, top, z], main ? 0.07 : 0.045, main ? 0.08 : 0.055, { r: 0.008 });
  }
  // the open front is a finished gable: white boards cover the cut edge of the roof, a gutter runs below
  for (const side of [-1, 1]) {
    T.beam(W.frame, [side * (HX + 0.42), at(HX + 0.42) + 0.1, ROOF + 0.02], [side * (OPEN - 0.06), at(OPEN - 0.06) + 0.1, ROOF + 0.02], 0.045, 0.27, { r: 0.012 });
    T.beam(W.rail, [side * (HX + 0.42), at(HX + 0.42) + 0.23, ROOF + 0.035], [side * (OPEN - 0.06), at(OPEN - 0.06) + 0.23, ROOF + 0.035], 0.07, 0.05, { r: 0.012 });
    T.box(W.frame, 0.2, EAVE + 0.1, 0.17, side * (HX - 0.03), (EAVE + 0.1) / 2, ROOF - 0.08, { r: 0.014 });
  }
  T.box(W.frame, 0.09, 0.11, ROOF - END, 0, at(OPEN) + 0.62, (ROOF + END) / 2, { r: 0.012 });
  for (const side of [-1, 1])
    T.beam(W.frame, [side * OPEN * 0.5, at(OPEN) + 0.41, ROOF], [side * OPEN * 0.5, at(OPEN) + 0.41, END], 0.035, 0.04, { r: 0.006 });
  // snow that lies along the foot of the glass, thicker here and there
  {
    const P = [],
      I = [],
      nz = 420,
      nx = 14;
    for (const side of [-1, 1]) {
      const o0 = P.length / 3;
      for (let j = 0; j <= nz; j++) {
        const z = ROOF - ((ROOF - END) * j) / nz,
          w = 0.1 + 0.06 * n2(z * 1.1 + side * 9, 3) + 0.03 * n2(z * 4, side * 5);
        for (let i = 0; i <= nx; i++) {
          const t = i / nx,
            x = OPEN + 0.04 - w * t,
            h = 0.13 * Math.sqrt(Math.max(0, 1 - t * t)) * (1 + 0.5 * n2(x * 6, z * 5)) - 0.012,
            slope = at(OPEN) + 0.24 + (OPEN - x) * 0.375;
          P.push(side * x, slope + h, z);
        }
      }
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
          const a = o0 + j * (nx + 1) + i;
          I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    g.setIndex(I);
    g.computeVertexNormals();
    add(prep(g), snow);
  }

  for (let z = ROOF - 0.3; z > END; z -= 0.05 + 0.2 * r() * r() * 4)
    for (const side of [-1, 1]) {
      const l = 0.05 + 0.24 * r() ** 2.2;
      if (r() < 0.75) B.cyl(0.002, l, ice, side * (OPEN - 0.045 - 0.02 * r()), at(OPEN) - l / 2 + 0.005, z + 0.06 * r(), [0, 0, 0], 9, 0.007 + l * 0.055);
    }

  // ---------- the far end: a tall arched window, and winter behind it ----------
  {
    const w = 1.15,
      sill = 1.0,
      spring = 2.55,
      sh = new THREE.Shape([new THREE.Vector2(-3, 0), new THREE.Vector2(3, 0), new THREE.Vector2(3, 5.6), new THREE.Vector2(-3, 5.6)]),
      hole = new THREE.Path();
    hole.moveTo(-w, sill);
    hole.lineTo(-w, spring);
    hole.absarc(0, spring, w, Math.PI, 0, true);
    hole.lineTo(w, sill);
    hole.lineTo(-w, sill);
    sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false, curveSegments: 40 });
    const u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) / 1.6, u.getX(i) / 0.8);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4));
    g.translate(0, 0, END - 0.1);
    add(prep(g.index ? g : (g.setIndex([...Array(g.attributes.position.count).keys()]), g)), W.high);
    T.at([0, 0, END + 0.08], 0, () => {
      for (let i = 0; i < 24; i++) {
        const x = -HX + ((i + 0.5) / 24) * HX * 2;
        T.box(W.low, (HX * 2) / 24 - 0.004, 0.92, 0.03, x, 0.5, 0, { r: 0.004 });
      }
      T.box(W.rail, HX * 2, 0.09, 0.07, 0, 0.99, 0.01);
      T.box(W.frame, w * 2 + 0.4, 0.08, 0.24, 0, sill + 0.03, 0.04);
      for (const s2 of [-1, 1]) T.box(W.frame, 0.12, spring - sill, 0.1, s2 * (w + 0.05), (spring + sill) / 2, 0);
      for (let k = 0; k < 14; k++) {
        const a0 = (k / 14) * Math.PI,
          a1 = ((k + 1) / 14) * Math.PI,
          q = w + 0.05;
        T.beam(W.frame, [Math.cos(a0) * q, spring + Math.sin(a0) * q, 0], [Math.cos(a1) * q, spring + Math.sin(a1) * q, 0], 0.1, 0.12, { r: 0.004 });
      }
      for (const x of [-w * 0.5, 0, w * 0.5]) T.box(W.slat, 0.045, spring - sill + Math.sqrt(w * w - x * x), 0.05, x, (sill + spring + Math.sqrt(w * w - x * x)) / 2, -0.06);
      for (const y of [1.55, 2.1, spring, 3.1]) T.box(W.slat, 2 * (y > spring ? Math.sqrt(w * w - (y - spring) ** 2) : w), 0.04, 0.045, 0, y, -0.06);
    });
    // hills, firs and a watchtower in the snow
    const field = snowStuff(),
      Z = END - 1.5;
    /** the lie of the land: drifts, rising to hills; round the camp fire the snow is trodden flat, whoever stands there stands on it */
    const land = (x, z) => {
      const d = END - z,
        camp = ss(3.4, 6, Math.hypot(x - 0.1, z + 5.9));
      return mixed(CAMP, -0.4 + 0.35 * n2(x * 0.3, z * 0.3) + ss(18, 70, d) * (1.6 + 2.2 * n2(x * 0.06 + 3, z * 0.05)), camp);
    };
    if (!o.log) add(terrain([-35, 35], [Z - 80, Z], 0.5, land), field);
    else {
      // near the fire every step has left its mark: the track that leads here, and the trampled ground round the log
      const [fx, , fz] = o.fire,
        near = [[-4.6, 4.6], [-12.5, 0.6]],
        inside = (x, z, m) => x > near[0][0] + m && x < near[0][1] - m && z > near[1][0] + m && z < near[1][1] - m,
        steps = [],
        q = rnd(23),
        way = new THREE.CatmullRomCurve3([[2.9, -13], [1.9, -10.6], [1.25, -8.4], [0.75, -6.9], [0.3, -6.55]].map(([x, z]) => new V(x, 0, z)));
      for (let i = 0; i < 22; i++) {
        const p = way.getPointAt(i / 21),
          d = way.getTangentAt(i / 21),
          s = i % 2 ? 1 : -1;
        steps.push(print(p.x + d.z * 0.075 * s, p.z - d.x * 0.075 * s, Math.atan2(d.x, d.z), 0.115, 0.042, 0.035));
      }
      for (let i = 0; i < 46; i++) {
        const a = q() * 6.28,
          r = 0.62 + 1.5 * q() ** 1.4;
        steps.push(print(fx - 0.45 + Math.cos(a) * r, fz + Math.sin(a) * r * 0.8, q() * 6.28, 0.11, 0.042, 0.012 + 0.012 * q()));
      }
      const fine = (x, z) => {
        const e = Math.min(x - near[0][0], near[0][1] - x, z - near[1][0], near[1][1] - z),
          r = Math.hypot(x - fx, z - fz) + 0.05 * n2(x * 5, z * 5 + 3) + 0.02 * n2(x * 16, z * 16);
        let y = land(x, z) - 0.012 + 0.012 * n2(x * 1.7, z * 1.7) + 0.006 * n2(x * 6, z * 6) + 0.003 * n2(x * 19, z * 19);
        for (const f of steps) y += f(x, z);
        y += 0.016 * ss(0.75, 0.52, r) - 0.075 * ss(0.47, 0.36, r); // a wall of old snow round the fire, and the hole it has melted
        return y - 0.12 * ss(0.5, 0, e); // the edge dips under the wide field
      };
      add(terrain(...near, 0.022, fine), field);
      add(terrain([-35, 35], [Z - 80, Z], 0.5, (x, z) => land(x, z) - (inside(x, z, 0.75) ? 0.2 : 0)), field);
    }
    const firs = new Firs(field);
    for (const [x, z, k, rows] of [[o.log ? -2.75 : -2.3, -9, 0.9, 20], [-3.6, -16, 1.1, 18], [1.2, -21, 1.0, 13], [-1.6, -29, 1.1, 12], [-6.0, -30, 1.4, 12], [3.6, -34, 1.2, 12], ...(o.log ? [[3.6, -9.6, 1.15, 20], [-5.2, -11.5, 1.25, 19], [5.4, -14.5, 1.3, 14], [2.4, -15.5, 0.95, 18], [-7.5, -17, 1.4, 13], [8, -22, 1.5, 12]] : [])])
      firs.tree(x, Math.min(land(x, z), land(x + 0.3, z), land(x, z + 0.3)) - 0.05, z, k, rows);
    firs.done(add, W.dark);
  }

  // ---------- the camp in the snow: a log to sit on, a ring of stones, charred wood, embers ----------
  if (o.log) {
    const [x, y, z] = o.log,
      [fx, fy, fz] = o.fire,
      flat = (p, k = 1) => ({ map: p.map, normalMap: p.normalMap, normalScale: new THREE.Vector2(k, k) }),
      bark = M({ ...flat(barkMaps()), roughness: 0.9 }),
      burnt = M({ ...flat(barkMaps(1)), roughness: 0.85 }),
      cut = M({ map: ringMap(), roughness: 0.8 }),
      stone = M({ map: stoneMap(), roughness: 0.75 }),
      hot = emberMap(),
      embers = M({ map: hot, roughness: 1, emissive: lin(1, 1, 1), emissiveMap: hot, emissiveIntensity: 1.6 });
    const q = rnd(8);
    /** a round of wood between two points: bark, knots, sawn ends */
    const trunk = (p, e, r0, r1, m, ends = true) => {
      const A = new THREE.Vector3(...p),
        C = new THREE.Vector3(...e),
        L = A.distanceTo(C),
        g = new THREE.CylinderGeometry(r1, r0, L, 48, 24, true),
        P = g.attributes.position,
        U = g.attributes.uv,
        k = q() * 20;
      for (let i = 0; i < P.count; i++) {
        const a = Math.atan2(P.getZ(i), P.getX(i)),
          s = 1 + 0.05 * n2(Math.cos(a) * 1.6 + k, P.getY(i) * 5) + 0.025 * n2(Math.cos(a) * 7, Math.sin(a) * 7 + P.getY(i) * 20 + k);
        P.setX(i, P.getX(i) * s);
        P.setZ(i, P.getZ(i) * s);
        U.setXY(i, U.getX(i), (U.getY(i) * L) / (6.28 * r0));
      }
      g.computeVertexNormals();
      const T = new THREE.Matrix4().compose(A.clone().add(C).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), C.clone().sub(A).normalize()), new THREE.Vector3(1, 1, 1));
      const put = (h, w) => {
        h.applyMatrix4(T);
        if (w.normalMap) h.computeTangents();
        add(prep(h), w);
      };
      put(g, m);
      if (ends) for (const s of [-1, 1]) put(new THREE.CircleGeometry((s > 0 ? r1 : r0) * 0.985, 48).rotateX((-s * Math.PI) / 2).translate(0, (s * L) / 2, 0), cut);
    };
    trunk([x - 0.52, y + 0.165, z + 0.04], [x + 0.52, y + 0.165, z - 0.05], 0.17, 0.16, bark);
    heap(add, snow, { x: x - 0.42, y: y + 0.315, z, rx: 0.13, rz: 0.09, h: 0.05, seed: 3 });
    // a kettle's worth of ground without snow, wet and dark, then the embers
    const wetGround = M({ color: lin(0.06, 0.034, 0.02), roughness: 0.7 });
    const pan = new THREE.CircleGeometry(0.44, 60).rotateX(-Math.PI / 2),
      p = pan.attributes.position;
    for (let i = 1; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)),
        s = 1 + 0.12 * Math.sin(a * 3) + 0.08 * Math.sin(a * 5 + 1);
      p.setX(i, p.getX(i) * s);
      p.setZ(i, p.getZ(i) * s);
    }
    add(prep(pan.translate(fx, fy - 0.022, fz)), wetGround);
    const bed = new THREE.SphereGeometry(1, 40, 14, 0, 6.2832, 0, Math.PI / 2);
    bed.scale(0.25, 0.045, 0.25);
    const e = bed.attributes.position,
      eu = bed.attributes.uv;
    for (let i = 0; i < e.count; i++) {
      e.setY(i, e.getY(i) * (1 + 0.5 * n2(e.getX(i) * 22, e.getZ(i) * 22)));
      eu.setXY(i, 0.5 + e.getX(i) * 2, 0.5 + e.getZ(i) * 2);
    }
    bed.computeVertexNormals();
    add(prep(bed.translate(fx, fy - 0.022, fz)), embers);
    for (const [a, l] of [[0.2, 0.3], [1.5, 0.27], [2.7, 0.31], [3.9, 0.28], [5.1, 0.3]]) trunk([fx + Math.cos(a) * l, fy + 0.045, fz + Math.sin(a) * l], [fx + Math.cos(a) * 0.05, fy + 0.2, fz + Math.sin(a) * 0.05], 0.036, 0.028, burnt, false);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.2832 + 0.15 * q(),
        r = 0.055 + 0.022 * q(),
        g = new THREE.SphereGeometry(1, 40, 26),
        P = g.attributes.position;
      for (let k = 0; k < P.count; k++) {
        const v = new THREE.Vector3().fromBufferAttribute(P, k),
          s = 1 + 0.22 * n2(v.x * 1.3 + i * 5, v.y * 1.3 + v.z) + 0.05 * n2(v.x * 6, v.z * 6 + i);
        P.setXYZ(k, v.x * s * r * 1.2, v.y * s * r * 0.82, v.z * s * r);
      }
      const h = prep(g.rotateY(a * 3));
      h.computeVertexNormals();
      h.translate(fx + Math.cos(a) * 0.38, fy + r * 0.62, fz + Math.sin(a) * 0.38);
      add(h, stone);
    }
  }

  // ---------- lamps in a row ----------
  for (let z = 30 - 3 * BAY, k = 0; z > END; z -= BAY, k++) {
    if (k % 2) continue;
    const y = EAVE - 0.78;
    B.cyl(0.006, EAVE - y - 0.1, ink, 0, (EAVE + y) / 2 + 0.05, z, [0, 0, 0], 6);
    B.cyl(0.035, 0.08, brass, 0, y + 0.13, z, [0, 0, 0], 14);
    B.cyl(0.24, 0.13, green, 0, y + 0.045, z, [0, 0, 0], 32, 0.05);
    B.cyl(0.232, 0.12, white, 0, y + 0.036, z, [0, 0, 0], 32, 0.045);
    B.cyl(0.247, 0.012, green, 0, y - 0.018, z, [0, 0, 0], 32);
    B.ball(0.055, bulb, 0, y - 0.005, z);
  }

  // ---------- the stove ----------
  B.at([1.5, 0, 20.7], [0, -0.1, 0], 1, () => {
    B.cyl(0.36, 0.04, bright, 0, 0.02, 0, [0, 0, 0], 28);
    for (const a of [0.8, 2.3, 3.9, 5.5]) B.cyl(0.02, 0.2, iron, Math.cos(a) * 0.19, 0.12, Math.sin(a) * 0.19, [0, 0, 0], 8);
    B.cyl(0.22, 0.1, iron, 0, 0.26, 0, [0, 0, 0], 30, 0.26);
    B.cyl(0.26, 0.42, iron, 0, 0.52, 0, [0, 0, 0], 30, 0.24);
    for (const y of [0.32, 0.72]) B.put(new THREE.TorusGeometry(0.262, 0.016, 8, 34), bright, [0, y, 0], [Math.PI / 2, 0, 0]);
    B.cyl(0.29, 0.035, iron, 0, 0.75, 0, [0, 0, 0], 30);
    B.box(0.22, 0.2, 0.05, iron, 0, 0.52, 0.245, 0.02);
    for (const x of [-0.06, 0, 0.06]) B.box(0.026, 0.12, 0.02, ember, x, 0.52, 0.27, 0.004);
    B.cyl(0.012, 0.08, brass, 0.13, 0.52, 0.28, [Math.PI / 2, 0, 0], 8);
    B.cyl(0.07, 3.9, iron, 0, 2.71, -0.12, [0, 0, 0], 20); // out through the roof
    B.cyl(0.15, 0.03, bright, 0, EAVE + 0.47, -0.12, [0, 0, 0], 28);
    for (const y of [1.2, 1.9, 2.6, 3.3, 3.9]) B.cyl(0.076, 0.03, bright, 0, y, -0.12, [0, 0, 0], 20);
    // a kettle
    B.ball(0.12, brass, 0.02, 0.84, 0.06, [1, 0.72, 1]);
    B.cyl(0.05, 0.02, brass, 0.02, 0.93, 0.06, [0, 0, 0], 16);
    B.ball(0.014, ink, 0.02, 0.95, 0.06);
    B.cyl(0.024, 0.14, brass, 0.15, 0.87, 0.06, [0, 0, -0.9], 10, 0.013);
    B.put(new THREE.TorusGeometry(0.09, 0.008, 6, 20, Math.PI), ink, [0.02, 0.9, 0.06]);
  });
  // a scuttle of coal and a bench opposite
  B.cyl(0.13, 0.24, bright, 1.85, 0.13, 21.5, [0, 0, 0], 20, 0.17);
  for (let k = 0; k < 14; k++) B.ball(0.045, ink, 1.85 + (r() - 0.5) * 0.2, 0.25 + r() * 0.03, 21.5 + (r() - 0.5) * 0.2, [1, 0.8, 1.1]);

  // ---------- red fire buckets on their rail, brooms, the board of keys ----------
  T.box(W.beam, 0.06, 0.1, 1.7, -HX + 0.1, 1.62, 19.2, { r: 0.01 });
  for (let k = 0; k < 4; k++) {
    const z = 18.6 + k * 0.4;
    B.cyl(0.012, 0.12, iron, -HX + 0.17, 1.6, z, [0, 0, Math.PI / 2], 8);
    B.cyl(0.1, 0.23, red, -HX + 0.21, 1.3, z, [0, 0, 0], 26, 0.135);
    B.put(new THREE.TorusGeometry(0.136, 0.008, 6, 28), red, [-HX + 0.21, 1.415, z], [Math.PI / 2, 0, 0]);
    B.cyl(0.117, 0.05, white, -HX + 0.21, 1.3, z, [0, 0, 0], 26, 0.1245);
    B.put(new THREE.TorusGeometry(0.135, 0.006, 6, 22, Math.PI), iron, [-HX + 0.21, 1.42, z], [0, Math.PI / 2, 0], [1, 1.4, 1]);
  }
  T.at([HX - 0.09, 1.72, 22.35], -Math.PI / 2, () => {
    T.box(W.beam, 0.62, 0.44, 0.03, 0, 0, 0, { r: 0.01 });
    T.box(W.door, 0.7, 0.05, 0.05, 0, 0.23, 0.01);
    T.box(W.door, 0.7, 0.05, 0.05, 0, -0.23, 0.01);
  });
  for (let a = 0; a < 5; a++)
    for (let b = 0; b < 2; b++) {
      const z = 22.35 - 0.22 + a * 0.11,
        y = 1.86 - b * 0.2;
      B.cyl(0.006, 0.05, iron, HX - 0.13, y, z, [0, 0, Math.PI / 2], 6);
      B.put(new THREE.TorusGeometry(0.022, 0.005, 6, 16), brass, [HX - 0.145, y - 0.022, z], [0, Math.PI / 2, 0]);
      B.cyl(0.005, 0.075, brass, HX - 0.145, y - 0.08, z, [0, 0, 0], 6);
      B.box(0.006, 0.024, 0.026, brass, HX - 0.145, y - 0.108, z + 0.014, 0);
    }

  // ---------- Yoshi's seat and his irons ----------
  const [sx, , sz] = o.seat;
  T.at([sx, 0, sz - 0.27], 0.12, () => {
    for (const y of [0.075, 0.235, 0.395]) {
      T.box(W.crate, 0.62, 0.145, 0.022, 0, y, 0.2);
      T.box(W.crate, 0.62, 0.145, 0.022, 0, y, -0.2);
      for (const q of [-1, 1]) T.box(W.crate, 0.022, 0.145, 0.38, q * 0.3, y, 0);
    }
    for (const q of [-1, 1]) for (const w2 of [-1, 1]) T.box(W.crate, 0.07, 0.47, 0.024, q * 0.265, 0.235, w2 * 0.223);
    for (let k = 0; k < 4; k++) T.box(W.crate, 0.66, 0.024, 0.104, 0, 0.482, -0.165 + k * 0.11);
    for (const q of [-1, 1]) for (const y of [0.075, 0.235, 0.395]) for (const e of [-0.016, 0.016]) B.ball(0.005, iron, sx + q * 0.265 + e, y, sz - 0.27 + 0.236 - q * 0.032);
  });
  // the chief stands on a box, so that he sees better
  T.at([-0.42, 0, 23.93], -0.2, () => {
    for (const y of [0.08, 0.235]) for (const q of [-1, 1]) {
      T.box(W.crate, 0.6, 0.145, 0.022, 0, y, q * 0.19);
      T.box(W.crate, 0.022, 0.145, 0.36, q * 0.29, y, 0);
    }
    for (let k = 0; k < 4; k++) T.box(W.crate, 0.64, 0.024, 0.1, 0, 0.32, -0.16 + k * 0.107);
  });
  const ball = [0.62, 0.17, 26.3];
  B.put(new THREE.SphereGeometry(0.17, 80, 56), iron, ball);
  B.put(new THREE.TorusGeometry(0.035, 0.011, 8, 20), iron, [ball[0] - 0.05, 0.345, ball[2] + 0.02], [0, 0.4, 0]);
  B.cyl(0.045, 0.02, iron, ball[0] - 0.035, 0.332, ball[2] + 0.015, [0, 0, 0.2], 40);
  // both ankle irons lie on the floor, open and empty: nobody has noticed
  chain(B, iron, [[ball[0] - 0.05, 0.37, ball[2] + 0.02], [ball[0] - 0.16, 0.24, ball[2] + 0.02], [0.33, 0.016, 26.32], [0.2, 0.015, 26.16], [0.16, 0.016, 25.95], [0.24, 0.016, 25.78]], 0.055, 0.0105);
  chain(B, iron, [[-0.6, 0.05, 26.62], [-0.46, 0.017, 26.5], [-0.3, 0.015, 26.26], [-0.4, 0.015, 26.02], [-0.3, 0.016, 25.86]], 0.055, 0.0105);
  for (const [x, z, a] of [[0.3, 25.7, 0.5], [-0.25, 25.76, -0.7]])
    B.at([x, 0.018, z], [0, a, 0], 1, () => {
      for (const q of [-1, 1]) {
        const g = new THREE.TorusGeometry(0.075, 0.0155, 12, 40, 2.75);
        g.translate(0.075, 0, 0).rotateZ(-0.2).rotateZ(0.62).scale(1, q, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
        B.put(g, bright);
      }
      B.cyl(0.024, 0.04, bright, 0, 0.002, 0, [0, 0, 0], 28);
      B.cyl(0.011, 0.05, iron, 0, 0.002, 0, [0, 0, 0], 20);
    });
  // the ring bolted to the floor
  B.cyl(0.09, 0.014, iron, -0.63, 0.01, 26.65, [0, 0, 0], 24);
  for (const a of [0.6, 2.2, 3.8, 5.3]) B.ball(0.012, bright, -0.63 + Math.cos(a) * 0.068, 0.02, 26.65 + Math.sin(a) * 0.068, [1, 0.6, 1]);
  B.put(new THREE.TorusGeometry(0.05, 0.012, 8, 22), iron, [-0.63, 0.05, 26.65], [0.3, 0.7, 0]);

  // a heap of snow that fell through the skylight
  {
    const P = [],
      I = [],
      n = 96,
      m2 = 34,
      [cx, cz] = [-1.62, 24.25];
    for (let j = 0; j <= m2; j++)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2,
          q = j / m2,
          R = 0.33 * (1 + 0.28 * n2(Math.cos(a) * 1.3 + 4, Math.sin(a) * 1.3)) * q;
        const x = cx + Math.cos(a) * R,
          z = cz + Math.sin(a) * R * 1.25;
        P.push(x, 0.27 * Math.pow(Math.cos((q * Math.PI) / 2), 1.25) * (1 + 0.3 * n2(x * 6, z * 6) + 0.07 * n2(x * 19, z * 19)) - 0.004, z);
      }
    for (let j = 0; j < m2; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    g.setIndex(I);
    g.computeVertexNormals();
    add(prep(g), snow);
    for (let k = 0; k < 16; k++) {
      const a = r() * 6.3,
        q = 0.3 + 0.24 * r(),
        b = 0.014 + 0.03 * r() ** 2;
      B.ball(b, snow, cx + Math.cos(a) * q, b * 0.6, cz + Math.sin(a) * q * 1.25, [1.1, 0.8, 1]);
    }
  }

  board(add, T, B, W, { x: -HX + 0.05, y: 1.72, z: 30 - 0.5 * BAY, red, white, brass, ink });
  await room(add, T, B, W, { iron, bright, brass, white, ink, snow, ice, green, bulb, pail: plain('#c98f55', { roughness: 0.6 }) }, o);
  await shore(add, B, { snow, pine, dark: W.dark, ink, white }, o);
  T.done(add);
  const all = B.done();
  for (const m of all.children) add(prep([iron, bright].includes(m.material) ? boxUV(m.geometry) : m.geometry), m.material);

  // soft lamps the picture never shows, as a photographer would set them: [where], [what they light], radius, half angle in degrees, [r, g, b]
  for (const [p, at, radius, angle, [r, g, b]] of o.keys ?? []) {
    const m = Math.max(r, g, b),
      l = new PhysicalSpotLight(new THREE.Color().setRGB(r / m, g / m, b / m, THREE.LinearSRGBColorSpace), m, 0, (angle * Math.PI) / 180, 0.8, 2);
    l.radius = radius;
    l.position.set(...p);
    l.target.position.set(...at);
    s.add(l, l.target);
  }

  // never seen, only their shade: a barred window behind the camera lays its bars on the floor in front
  const shade = M({ color: lin(0.2, 0.2, 0.2), roughness: 0.9 });
  const off = (w, h, d, x, y, z) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    add(prep(g), shade).name = 'off';
  };
  for (const [w, h, d, x, y, z] of o.bars ?? []) off(w, h, d, x, y, z);
}

/** one bay: a door with its irons between boarded walls; built along x, facing +z, its middle at x = 0 */
function cell(T, B, W, m, i, side, r, o) {
  const { iron, bright, brass, white, ink } = m,
    D = 0.58, // half the door: a man with his cap on walks through upright
    H = 2.45,
    back = -0.03,
    real = side > 0 && Math.abs(30 - BAY / 2 - i * BAY - DOOR) < 0.1; // the one that opens into Yoshi's cell
  if (side < 0 && i === 0) return plainWall(T, W); // here hangs the map
  // boards left and right of the door, teal below, cream above
  for (const q of [-1, 1]) {
    const from = D + 0.12,
      to = BAY / 2 - 0.1,
      n = 6,
      w = (to - from) / n;
    for (let k = 0; k < n; k++) {
      const x = q * (from + (k + 0.5) * w);
      T.box(W.low, w - 0.004, 1.0, 0.03, x, 0.6, back, { r: 0.006, vary: 0.06 });
      T.box(W.high, w - 0.004, EAVE - 1.2, 0.03, x, 1.2 + (EAVE - 1.2) / 2, back, { r: 0.006, vary: 0.05 });
    }
    B.box(to - from, EAVE - 0.1, 0.008, ink, (q * (from + to)) / 2, 0.1 + (EAVE - 0.1) / 2, back, 0); // no daylight between them
    T.box(W.rail, to - from, 0.09, 0.06, (q * (from + to)) / 2, 1.14, back + 0.02, { r: 0.012 });
    T.box(W.frame, to - from, 0.03, 0.085, (q * (from + to)) / 2, 1.2, back + 0.025, { r: 0.008 });
    T.box(W.rail, to - from, 0.16, 0.05, (q * (from + to)) / 2, 0.08, back + 0.02, { r: 0.01 });
    // the door's frame
    T.box(W.frame, 0.13, H + 0.62, 0.14, q * (D + 0.065), (H + 0.62) / 2, 0.0, { r: 0.012 });
  }
  T.box(W.frame, D * 2 + 0.36, 0.13, 0.16, 0, H + 0.065, 0.005, { r: 0.012 });
  T.box(W.frame, D * 2 + 0.4, 0.13, 0.17, 0, H + 0.62, 0.01, { r: 0.012 });
  T.box(W.beam, D * 2, 0.05, 0.2, 0, 0.025, -0.02, { r: 0.01 });
  // above it: a grille of slanting slats, dark behind
  for (let k = 0; k < 10; k++) T.box(W.slat, 0.045, 0.46, 0.05, -D + 0.06 + k * 0.117, H + 0.34, -0.02, { r: 0.006, rot: [0, 0.5, 0] });
  if (!real) T.box(W.dark, D * 2 + 0.1, 0.6, 0.02, 0, H + 0.35, -0.3, { r: 0 });
  for (let k = 0; k < 8; k++) T.box(W.high, 0.165, EAVE - H - 0.69, 0.03, -0.58 + k * 0.166, (EAVE + H + 0.69) / 2, back, { r: 0.006, vary: 0.05 });
  // the leaf: five boards, three iron bands
  const z = -0.1;
  const gone = real && o.broken, // the night he left: the slot is torn out, and the hole is larger than it was
    slot = [SLOT.y, SLOT.w, gone ? SLOT.torn : SLOT.h],
    peep = [1.78, 0.4, 0.26];
  for (let k = 0; k < 5; k++) {
    const w = (D * 2 - 0.02) / 5,
      x = -D + 0.01 + (k + 0.5) * w,
      piece = (x0, x1, y0, y1) => T.box(W.door, x1 - x0 - 0.005, y1 - y0, 0.06, (x0 + x1) / 2, (y0 + y1) / 2, z, { r: 0.008, along: 1, vary: 0.09 });
    // the boards stop at the two openings
    let y = 0.045;
    for (const [c, ww, hh] of [slot, peep]) {
      const l = Math.max(-ww / 2, x - w / 2),
        q = Math.min(ww / 2, x + w / 2);
      if (q - l < 0.01) continue;
      piece(x - w / 2, x + w / 2, y, c - hh / 2);
      if (l > x - w / 2 + 0.01) piece(x - w / 2, l, c - hh / 2, c + hh / 2);
      if (q < x + w / 2 - 0.01) piece(q, x + w / 2, c - hh / 2, c + hh / 2);
      y = c + hh / 2;
    }
    piece(x - w / 2, x + w / 2, y, H - 0.005);
  }
  // tongues: no daylight between the boards
  for (let k = 1; k < 5; k++) {
    const x = -D + 0.01 + (k * (D * 2 - 0.02)) / 5;
    let y = 0.045;
    for (const [c, ww, hh] of [slot, peep, [H - 0.005, 9, 0]]) {
      if (Math.abs(x) > ww / 2) continue;
      B.box(0.016, c - hh / 2 - y, 0.02, ink, x, (y + c - hh / 2) / 2, z - 0.005, 0);
      y = c + hh / 2;
    }
  }
  for (const y of [0.24, 1.2, 2.22]) {
    B.box(D * 2 - 0.05, 0.075, 0.014, iron, 0, y, z + 0.037, 0.004);
    for (let k = 0; k < 7; k++) B.ball(0.013, bright, -D + 0.09 + (k * (D * 2 - 0.18)) / 6, y, z + 0.044, [1, 1, 0.6]);
    B.cyl(0.022, 0.13, iron, -D + 0.01, y, z + 0.045, [0, 0, 0], 12);
  }
  // the peephole and the food slot with its shelf
  for (const [y, w, h] of [peep, slot]) {
    const torn = gone && y < 1;
    if (!real) T.box(W.dark, w, h, 0.01, 0, y, z - 0.005, { r: 0 });
    for (const q of torn ? [] : [-1, 1]) {
      B.box(w + 0.07, 0.035, 0.03, iron, 0, y + (q * (h + 0.03)) / 2, z + 0.045, 0.006);
      B.box(0.035, h + 0.07, 0.03, iron, (q * (w + 0.03)) / 2, y, z + 0.045, 0.006);
    }
    if (torn) {
      // its iron frame lies on the floor of the hall, one side bent up
      B.at([0.62, 0.02, 0.34], [0, 0.5, 0], 1, () => {
        const H2 = SLOT.h;
        for (const q of [-1, 1]) B.box(w + 0.07, 0.03, 0.035, iron, 0, 0, (q * (H2 + 0.03)) / 2, 0.006);
        B.box(0.035, 0.03, H2 + 0.07, iron, -(w + 0.03) / 2, 0, 0, 0.006);
        B.box(0.035, 0.03, H2 + 0.07, iron, (w + 0.03) / 2 + 0.01, 0.05, 0, 0.006, [0, 0, 0.5]);
      });
      // the marks it has left: pale wood where it sat, splinters pointing out of the planks' ends
      const raw = plain('#dfc096', { roughness: 0.8 });
      for (const q of [-1, 1])
        for (let u = -w / 2 + 0.01; u < w / 2 - 0.01; u += 0.008 + 0.02 * r()) {
          const l = 0.006 + 0.03 * r() ** 3;
          B.cyl(0.003 + 0.007 * r(), l, raw, u, y + q * (h / 2 - l / 2 + 0.003), z + (r() - 0.5) * 0.045, [q > 0 ? Math.PI : 0, r() * 3, (r() - 0.5) * 0.3], 4, 0.001);
        }
    }
    if (y > 1) for (let k = 0; k < 4; k++) B.cyl(0.009, h, iron, -0.12 + k * 0.08, y, z + 0.035, [0, 0, 0], 8);
    else if (!torn) B.box(w + 0.06, 0.02, 0.15, iron, 0, y - h / 2 - 0.02, z + 0.1, 0.006);
  }
  if (real && o.fourth) {
    // the enamel plate with the number of the prison
    const cv = document.createElement('canvas'),
      c = cv.getContext('2d');
    cv.width = cv.height = 512;
    c.fillStyle = '#fdf8ec';
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = '#1d3f8a';
    c.lineWidth = 22;
    c.beginPath();
    c.arc(256, 256, 222, 0, 7);
    c.stroke();
    c.fillStyle = '#1d3f8a';
    c.font = '800 330px Cairo';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const q4 = c.measureText('4');
    c.fillText('4', 256, 256 + (q4.actualBoundingBoxAscent - q4.actualBoundingBoxDescent) / 2);
    B.cyl(0.158, 0.02, brass, 0, 2.16, z + 0.05, [Math.PI / 2, 0, 0], 48, 0.006);
    const e = new THREE.Mesh(new THREE.CircleGeometry(0.146, 64), M({ map: canvasTex(cv), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }));
    B.put(e.geometry, e.material, [0, 2.16, z + 0.0615]);
    for (const q of [-1, 1]) B.ball(0.009, brass, q * 0.128, 2.16, z + 0.062);
  }
  // bolt and padlock
  B.box(0.34, 0.035, 0.03, bright, D - 0.12, 1.02, z + 0.06, 0.008);
  for (const x of [D - 0.24, D - 0.08]) B.box(0.035, 0.08, 0.05, iron, x, 1.02, z + 0.055, 0.008);
  B.put(new THREE.TorusGeometry(0.032, 0.008, 8, 18, Math.PI), bright, [D - 0.17, 0.965, z + 0.09]);
  B.box(0.095, 0.085, 0.036, brass, D - 0.17, 0.92, z + 0.09, 0.012);
  B.cyl(0.01, 0.04, ink, D - 0.17, 0.925, z + 0.09, [Math.PI / 2, 0, 0], 10);
  // the number: an enamel plate, one to nine in brush strokes made of bars
  const y = H + 0.93;
  B.cyl(0.15, 0.02, ink, 0, y, back + 0.035, [Math.PI / 2, 0, 0], 32);
  B.cyl(0.135, 0.024, white, 0, y, back + 0.037, [Math.PI / 2, 0, 0], 32);
  const n = (i % 3) + 1;
  for (let k = 0; k < n; k++) {
    const e = n === 1 ? 0 : (k / (n - 1) - 0.5) * 0.11;
    B.box(k === n - 1 ? 0.15 : 0.11, 0.021, 0.008, ink, 0, y - e, back + 0.051, 0);
  }
}

/** a bay without a door: boards, a rail, and room for the map */
function plainWall(T, W) {
  const n = 12,
    w = (BAY - 0.17) / n;
  for (let k = 0; k < n; k++) {
    const x = -BAY / 2 + 0.085 + (k + 0.5) * w;
    T.box(W.low, w - 0.004, 0.72, 0.03, x, 0.44, -0.03, { r: 0.006, vary: 0.06 });
    T.box(W.high, w - 0.004, EAVE - 0.8, 0.03, x, 0.8 + (EAVE - 0.8) / 2, -0.03, { r: 0.006, vary: 0.05 });
  }
  T.box(W.rail, BAY - 0.17, 0.09, 0.06, 0, 0.8, -0.01, { r: 0.012 });
  T.box(W.rail, BAY - 0.17, 0.16, 0.05, 0, 0.08, -0.01, { r: 0.01 });
}
