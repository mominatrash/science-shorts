/** The whole island as one sees it from high up: its shore, rows of houses with their lights, streets, the two moles of the harbour. */
import * as THREE from 'three';
import { Builder, M, lin, n2, rnd, rope, ss } from '../../engine/kit.js';
import { terrain } from '../../parts/winter.js';
import { props } from '../../parts/props.js';
import { countryside } from './country.js';
import { homes } from './homes.js';
import { NAVY, ORANGE, sign } from './mark.js';
import { LEVEL, QUAY } from './places.js';
import { things } from './things.js';
import { deliver, paintOver, rises, tarred } from './town.js';

const PI = Math.PI;
/** 1 well inside the island, 0 at the shore, less than 0 in the sea */
const inland = (x, z) => {
  const a = Math.atan2(z + 175, x - 35),
    r = Math.hypot((x - 35) / 235, (z + 175) / 200),
    coast = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7 + 2) + 0.05 * n2(x * 0.03, z * 0.03);
  return Math.min((coast - r) * 6, (QUAY - 1.2 - 60 * ss(50, 190, Math.abs(x)) - z) / 9 + (Math.abs(x) < 47 ? 3 : 0));
};
/** where the finer ground of the street lies; there this one keeps below it */
const near = (x, z) => ss(90, 87, Math.abs(x)) * ss(-87, -83, z) * (Math.abs(x) < 46 ? 1 : ss(6, 3, z));
const land = (x, z) => {
  const i = inland(x, z);
  const h = i > 0 ? -0.9 + 0.9 * ss(0, 0.6, i) + rises(x, Math.max(z, -76)) + (1.6 * ss(0.5, 3, i) + 0.9 * n2(x * 0.05, z * 0.05)) * ss(88, 120, Math.max(Math.abs(x), -z)) : -1.6 + Math.max(-4, i * 5);
  return h * (1 - near(x, z)) + (Math.min(h, rises(x, z)) - 3) * near(x, z);
};
const STREETS = [-14.2, -39.5], // across, besides the one that comes down
  LANES = [-62, -36, 36, 62];

/** how many cars drive (acting: car0, car1, …) and the lines of the moles */
export const CARS = 7;
const WEST = [[-50, 10], [-58, 32], [-53, 50], [-34, 66]],
  EAST = [[50, 10], [62, 36], [55, 56], [26, 72]];
/** gone(x, z): where the lava lies, or what else has no houses */
export async function isle(s, add, m, taken, gone, { port = true, free = () => false } = {}) {
  const q = rnd(23),
    yard = (x, z) => gone && x > 49.6 && x < 77.4 && z > -2.6 && z < 8.2, // the lava's yard has finer ground of its own
    g = terrain([-260, 330], [-430, 13], 2.4, (x, z) => land(x, z) - (yard(x, z) ? 3 : 0));
  paintOver(g, (x, z, y) => {
    const snow = ss(0.05, 0.5, n2(x * 0.06 + 7, z * 0.055) + 0.5 * n2(x * 0.21, z * 0.2)) * ss(0.5, 2, y),
      rock = ss(1.6, 0.2, y),
      k = 0.75 + 0.35 * n2(x * 0.4, z * 0.4);
    return [0, 1, 2].map((i) => k * ((1 - snow) * ([0.1, 0.1, 0.055][i] * (1 - rock) + [0.045, 0.042, 0.045][i] * rock) + snow * [0.5, 0.55, 0.64][i]));
  });
  add(g, m.field);
  // streets
  for (const z of STREETS)
    for (const e of [-1, 1]) add(tarred(terrain(e < 0 ? [-88, -2.3] : [2.3, 88], [z - 1.9, z + 1.9], 0.5, (x, zz) => rises(x, zz) - 0.05 + 0.17 * ss(2.4, 4.4, Math.abs(x)))), m.asphalt);
  for (const x of LANES) add(tarred(terrain([x - 1.7, x + 1.7], [-62, gone && x > 60 ? -3.4 : 5], 0.5, (xx, z) => rises(xx, z) + 0.14)), m.asphalt);
  const B = new Builder(),
    day = !!gone,
    P = await props('props'),
    H = homes(B, m, q, { day }),
    ground = (x, z) => (Math.abs(x) >= 88 || z < -84 ? land(x, z) : rises(x, z)),
    T = things(B, P, m, q, { day, ground }),
    paint = (c, r) => T.paint(c, r),
    pick = T.pick,
    rock = [0, 1, 2, 3].map((k) => {
      const r = new THREE.IcosahedronGeometry(1, 2),
        p = r.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)],
          v = 1 + 0.32 * n2(a * 1.7 + k * 9, b * 1.7 + c * 1.3) + 0.12 * n2(a * 4 + k, c * 4 + b * 3);
        p.setXYZ(i, a * v, b * v * 0.8, c * v);
      }
      r.computeVertexNormals();
      return r;
    }),
    stoneM = (c) => M({ color: new THREE.Color(c), roughness: 0.95, normalMap: m.rough, normalScale: new THREE.Vector2(0.9, 0.9) }),
    stone = ['#4c4a4c', '#5f5b58', '#3a393d'].map(stoneM),
    rockOf = (i) => rock[i % 4],
    stoneOf = (i) => stone[i % 3],
    ORANGE_ = paint(ORANGE, 0.45),
    board = paint('#8a6a48', 0.9),
    hay = paint('#8f7b45', 0.95),
    glow = day ? m.off[0] : M({ color: lin(1, 0.75, 0.42), emissive: lin(1, 0.62, 0.26), emissiveIntensity: 2.2, roughness: 0.5 });
  T.mizwala = sign(2, 1.24, { show: 'logo', rim: false });
  T.mizwala.side = THREE.DoubleSide;
  // a split cod that dries: two halves that open to the tail
  const codM = paint('#b9a27a', 0.85),
    cod = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.03, -0.03], [0.02, -0.08], [0.1, -0.2], [0.11, -0.34], [0.05, -0.46], [0, -0.52], [-0.05, -0.46], [-0.11, -0.34], [-0.1, -0.2], [-0.02, -0.08], [-0.03, -0.03]].map((v) => new THREE.Vector2(...v))), { depth: 0.018, bevelEnabled: false });
  /** a sheet that lies on the ground */
  const lay = (g, mt, [x, z], up) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, ground(x + p.getX(i), z + p.getZ(i)) + up);
      g.computeVertexNormals();
      B.put(g, mt, [x, 0, z]);
    },
    flat = (w, d, k = 1) => new THREE.PlaneGeometry(w, d, Math.max(1, Math.ceil(w * k)), Math.max(1, Math.ceil(d * k))).rotateX(-PI / 2);
  // ---------- pavements, lines, covers in the streets ----------
  const clear = (x) => !LANES.some((l) => Math.abs(l - x) < 2.4);
  for (const z of STREETS)
    for (let x = -87; x < 87; x += 1.25) {
      if (Math.abs(x) < 4.6 || !clear(x)) continue;
      for (const e of [-1, 1]) B.box(1.23, 0.24, 1.1, m.slab, x, rises(x, z + e * 2.5) + 0.05 + 0.01 * q(), z + e * 2.52, 0, [0, 0, Math.atan2(rises(x + 0.6, z) - rises(x - 0.6, z), 1.2)]);
      if (Math.round(x / 1.25) % 3 === 0) lay(flat(1.3, 0.1), m.trim, [x, z], 0.135);
    }
  for (const x of LANES)
    for (let z = -61; z < 4.6; z += 1.25) {
      if (STREETS.some((l) => Math.abs(l - z) < 2.6) || (gone && x > 60 && z > -4)) continue;
      for (const e of [-1, 1]) B.box(0.9, 0.24, 1.23, m.slab, x + e * 2.2, rises(x, z) + 0.06, z, 0, [Math.atan2(rises(x, z - 0.6) - rises(x, z + 0.6), 1.2), 0, 0]);
    }
  for (const [x, z] of [[-20, -14.6], [18, -13.8], [48, -14.5], [-50, -39.2], [27, -39.9]]) P.put(B, 'water_manhole_cover', [x, rises(x, z) + 0.13, z], [0, q(), 0], 1);
  // ---------- the lots ----------
  // rows on both sides of every street, house by house; farther out they stand as they like
  const TAKEN = [[-49, -26.5, 10], [49, -27, 13], [75, -7, 9], [-75, -27, 13], [-52.5, 0, 10]],
    ROWS = [[-6.4, PI, 13.2], [-21.9, 0, 13.2], [-31.8, PI, 13.2], [-47.2, 0, 13.2], [-58, PI, 5.2]], // z, where the front looks, how near to the middle
    lots = [];
  for (const [z, ry, from] of ROWS)
    for (const e of [-1, 1])
      for (let u = from + 3.7; u < 86; ) {
        const lane = [36, 62].find((l) => Math.abs(l - u) < 6.9);
        if (lane) {
          u = lane + 7;
          continue;
        }
        const x = e * u;
        if (!gone?.(x, z) && !TAKEN.some(([a, b, r]) => Math.abs(a - x) < r + 3.4 && Math.abs(b - z) < r + 2.6) && !taken.some(([a, b, r = 7.6]) => Math.abs(a - x) < r && Math.abs(b - z) < 7.4) && inland(x, z) > 0.4) lots.push({ x, z: z + 0.5 * (q() - 0.5), ry, W: 9.9 });
        u += 9.9 + 0.8 * q();
      }
  for (let z = -8; z > -74; z -= 12.5)
    for (let x = -176; x <= 176; x += 12) {
      const [X, Z] = [x + 2.4 * (q() - 0.5), z + 2.4 * (q() - 0.5)];
      if (Math.abs(X) > 95 && inland(X, Z) > 0.7 && !gone?.(X, Z) && q() > 0.12 && ![[-112, -78], [-140, -40], [112, -88]].some(([a, b]) => Math.hypot(a - X, b - Z) < 27)) lots.push({ x: X, z: Z, ry: X < 0 ? PI / 2 : -PI / 2, W: 11, far: true });
    }
  // trades: each takes the free lot nearest to where it is wanted
  const SHOPS = [
    ['BAKARÍ', -17, -21.9, 0, { colour: '#8a3b30', wall: '#e8c46a', awning: '#c9614c' }],
    ['HÓTEL', 17, -21.9, 0, { colour: '#33475c', wall: '#f1ede2', roof: '#b03326', awning: '#2d5f8f', floors: 3 }],
    ['PÓSTUR', -17, -6.5, 0, { colour: '#b8452f', wall: '#dfe3e2', roof: '#33475c', awning: '#d9a441' }],
    ['KAUPFÉLAG', 17, -6.5, 0, { colour: '#3a5a3f', wall: '#ece7da', awning: '#3d6b52' }],
    ['BÍÓ', -27, -21.9, 0, { colour: '#7a2f2a', wall: '#6f9ab0', awning: '#b8452f' }],
    ['APÓTEK', 27, -21.9, 0, { colour: '#2f6a86', wall: '#f1ede2', roof: '#3d6b52', awning: '#7f9f86' }],
    ['KAFFI', -17, -47, 0, { colour: '#7d5232', wall: '#c9614c', awning: '#e6b23c' }],
    ['BÓKASAFN', 17, -47, 0, { colour: '#33475c', wall: '#d9a441', awning: '#4f86a6' }],
  ];
  for (const [text, x, z, , o] of SHOPS) {
    const l = lots.filter((e) => !e.shop && !e.far).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (l && Math.hypot(l.x - x, l.z - z) < 14) l.shop = [text, o];
  }
  let n = 0;
  for (const l of lots) {
    const { x, z, ry, far, W } = l,
      y = ground(x, z);
    if (l.shop) {
      H.shop(x, y, z, ry, l.shop[0], { w: 8.6, d: 7.4, ...l.shop[1] });
      const at = (a, b) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)];
      for (const a of [-3.2, 2.2]) T.put(pick('planter_box_01', 'wine_barrel_01', 'wooden_crate_02'), ...at(a, 4.6), ry, 0.8);
      T.put('bicycle', ...at(-1.9, 4.7), ry + PI / 2 + 0.1);
      T.bench(...at(3.2, 4.7), ry);
      continue;
    }
    const [w, d] = [6.0 + 0.9 * q(), 6.8 + 0.7 * q()];
    H.home(x, y, z, ry, { w, d, h: 2.8 + 0.4 * q(), kind: far && n % 3 ? 'cottage' : undefined });
    n++;
    if (!far) {
      T.garden(x, z, w, d, ry, { W, park: q() < 0.5 });
    } else if (q() < 0.5) (T.bush(x + 5, z + 4), T.shed(x - 5.2, z - 3, ry));
  }
  // cars at the kerb
  for (const [x, z, ry] of [[-17, -15.5, PI / 2], [-44, -13, -PI / 2], [20, -13, -PI / 2], [30.5, -15.4, PI / 2], [-28, -38.2, -PI / 2], [44, -40.8, PI / 2], [-52, -40.7, PI / 2], [22, -38.2, -PI / 2]]) if (!gone?.(x, z)) T.car(pick('beetle', 'lada', 'pickup', 'jeep', 'vwbus', 'flatbed', 'fordpickup'), [x, rises(x, z) + 0.12, z], ry);
  {
    // the church in its yard: a low wall, graves, a gate
    const [x, z] = TAKEN[0];
    H.church(x, rises(x, z), z - 1.5);
    for (const [a, b, c, d] of [[-9.5, 10.2, -1.6, 10.2], [1.6, 10.2, 9.5, 10.2], [-9.5, -10.5, -9.5, 10.2], [9.5, -10.5, 9.5, 10.2], [-9.5, -10.5, 9.5, -10.5]]) T.fence(x + a, z + b, x + c, z + d, 'wall');
    for (let i = 0; i < 26; i++) {
      const [a, b] = [x + (i % 2 ? 1 : -1) * (5.6 + 1.5 * Math.floor((i % 6) / 2)), z - 9 + Math.floor(i / 6) * 2.4 + 0.4 * q()],
        y = ground(a, b),
        s = stoneOf(i);
      if (i % 3) (B.box(0.5, 0.85, 0.12, s, a, y + 0.38, b, 0.03, [0, 0, 0.09 * (q() - 0.5)]), B.cyl(0.25, 0.12, s, a, y + 0.8, b, [PI / 2, 0, 0], 14));
      else (B.box(0.11, 1.15, 0.1, m.trim, a, y + 0.5, b, 0, [0, 0, 0.07 * (q() - 0.5)]), B.box(0.6, 0.11, 0.1, m.trim, a, y + 0.78, b, 0));
      if (i % 4 === 0) B.box(0.75, 0.12, 1.5, T.snow, a, y + 0.04, b + 0.85, 0.05);
    }
    T.tree(x + 7.4, z + 7.6, 4.4);
    T.tree(x - 7.8, z + 7.2, 3.8);
    T.spruce(x - 7.6, z - 9, 3.6);
  }
  {
    // the school with its yard: a football pitch for the small ones, swings, bicycles
    const [x, z] = TAKEN[1];
    H.flats(x, rises(x, z - 2), z - 3, 0, { w: 21, d: 8.4, wall: '#d9a441', roof: '#7a2f2a', floors: 2 });
    B.put(new THREE.PlaneGeometry(4.6, 0.7), H.plate('BARNASKÓLI', 4.6, 0.7), [x, rises(x, z) + 3.55, z + 1.27]);
    T.put('swings', x - 7.5, z + 5.2, PI / 2);
    for (let i = 0; i < 6; i++) T.put(pick('bicycle', 'cargobike'), x + 5 + i * 0.7, z + 3.4, 0.06 * q());
    T.flag(x + 10.8, z + 4.4, T.mizwala, { h: 7.5 });
    T.fence(x - 12, z + 8.2, x - 2, z + 8.2, 'wall');
    T.fence(x + 2, z + 8.2, x + 12, z + 8.2, 'wall');
  }
  for (const [dx, dz, r, h] of gone ? [] : [[-4, -2, 3.6, 6], [4, -1.5, 3.6, 6], [0, 4.2, 2.8, 4.6]]) {
    // oil tanks: plates, a stair that winds round, a railing
    const [x, z] = [TAKEN[2][0] + dx, TAKEN[2][1] + dz],
      white = paint('#ece8dd', 0.5);
    B.cyl(r, h, white, x, h / 2 - 0.2, z, [0, 0, 0], 48);
    for (let k = 1; k < 4; k++) B.cyl(r + 0.02, 0.04, m.plinth, x, (k * h) / 4, z, [0, 0, 0], 48);
    B.cyl(r + 0.06, 0.7, ORANGE_, x, h - 0.9, z, [0, 0, 0], 48);
    B.put(new THREE.ConeGeometry(r + 0.05, 0.7, 48), white, [x, h + 0.14, z]);
    for (let i = 0; i < 26; i++) {
      const a = i * 0.075;
      B.box(0.6, 0.05, 0.28, m.steel, x + (r + 0.32) * Math.cos(a), 0.15 + i * (h / 26), z + (r + 0.32) * Math.sin(a), 0, [0, -a, 0]);
      B.box(0.03, 0.95, 0.03, m.steel, x + (r + 0.6) * Math.cos(a), 0.6 + i * (h / 26), z + (r + 0.6) * Math.sin(a), 0);
    }
    for (let i = 0; i < 30; i++) B.box(0.03, 0.8, 0.03, m.steel, x + r * Math.cos(i * 0.21), h + 0.3, z + r * Math.sin(i * 0.21), 0);
    B.put(new THREE.TorusGeometry(r, 0.025, 4, 48), m.steel, [x, h + 0.7, z], [PI / 2, 0, 0]);
  }
  {
    // the football pitch: lines, two goals with nets, a stand
    const [x, z] = TAKEN[3],
      f = M({ color: new THREE.Color('#3c5a2e'), roughness: 0.95, normalMap: m.rough, normalScale: new THREE.Vector2(0.6, 0.6) }),
      white = m.trim;
    lay(flat(22, 15), f, [x, z], 0.16);
    for (const e of [-1, 1]) {
      lay(flat(21, 0.16), white, [x, z + e * 7], 0.2);
      lay(flat(0.16, 14), white, [x + e * 10.5, z], 0.2);
      lay(flat(0.14, 7), white, [x + e * 7.6, z], 0.2);
      for (const k of [-3.5, 3.5]) lay(flat(2.9, 0.14), white, [x + e * 9.05, z + k], 0.2);
      const y = rises(x, z);
      for (const k of [-1.8, 1.8]) B.cyl(0.07, 2.2, white, x + e * 10.5, y + 1.1, z + k, [0, 0, 0], 8);
      B.box(0.12, 0.12, 3.7, white, x + e * 10.5, y + 2.2, z, 0);
      for (let k = -8; k <= 8; k++) B.box(1.4, 0.012, 0.012, white, x + e * 11.1, y + 1.2, z + k * 0.22, 0, [0, 0, -e * 1.0]);
      for (let k = 0; k < 8; k++) B.box(0.012, 0.012, 3.6, white, x + e * (10.6 + k * 0.1), y + 2.1 - k * 0.27, z, 0);
    }
    lay(flat(0.16, 14), white, [x, z], 0.2);
    lay(new THREE.RingGeometry(2.4, 2.56, 40, 1).rotateX(-PI / 2), white, [x, z], 0.2);
    for (let k = 0; k < 3; k++) B.box(12, 0.4 + k * 0.4, 0.7, board, x, rises(x, z - 8.6) + 0.2 + k * 0.2, z - 8.4 - k * 0.7, 0);
  }
  // ---------- outside the town ----------
  countryside({ s, add, m, B, P, H, T, q, land, inland, day, gone, rockOf, stoneOf, hay, board });
  // ---------- halls along the quay ----------
  const hall = (x, z, w, d, text, c, r) => {
    H.home(x, 0, z, 0, { kind: 'cottage', w, d, h: 4.4, wall: c, roof: r });
    if (text) B.at([x, 0, z + d / 2], [0, 0, 0], 1, () => (B.box(w * 0.72 + 0.2, 1.0, 0.1, m.trim, 0, 4.75, 0.1, 0), B.put(new THREE.PlaneGeometry(w * 0.72, 0.85), H.plate(text, w * 0.72, 0.85, { paper: r }), [0, 4.75, 0.16])));
  };
  if (port) {
  H.factory(-29, 0, 5.6, 0, 'ÍSFÉLAGIÐ', { teeth: 3, w: 3.7, d: 7.4, stacks: 0, wall: '#6f9ab0', roof: '#33475c' });
  hall(-41.4, 6.2, 7, 6.6, 'NETAGERÐ', '#c9614c', '#33475c');
  hall(24.4, 6.2, 7.4, 6.8, 'VÉLSMIÐJA', '#d9a441', '#3d6b52');
  if (!gone) hall(42.4, 6.2, 7.2, 6.8, 'SLÖKKVILIÐ', '#e4dccb', '#b03326');
  if (!gone?.(-52, 0)) H.factory(-52.5, 0, -0.4, 0, 'FISKIÐJAN', { teeth: 4, w: 3.7, d: 8.4, stacks: 2 });
  }
  // lamps in the other streets and along the quay
  for (const z of STREETS) for (let x = -84; x <= 84; x += 14) if (Math.abs(x) > 9 && !gone?.(x, z)) T.lamp(x, z - 3.0, 0);
  for (const x of LANES) for (const z of [-6, -26, -52]) if (!gone?.(x, z)) T.lamp(x + 2.7, z, -PI / 2);
  for (let x = -43; x <= 44; x += 12.4) if (port && Math.abs(x) > 14 && !(gone && x > 38)) T.lamp(x, 10.6, 0);
  // what stands along the streets
  for (const [x, z, ry] of [[-13.4, -11.5, 0], [31, -17, PI], [-31.5, -42.4, PI]]) T.post(x, z, ry);
  for (const [x, z, ry] of [[14.6, -17.2, PI], [-40.6, -11.4, 0]]) T.phone(x, z, ry);
  T.shelter(-20, -17.8, 0);
  T.shelter(23, -43, 0);
  for (const [x, z] of [[-14, -17], [32.6, -11.4], [-32.8, -36.6], [40, -42.4], [-58.6, -17]]) T.put('fire_hydrant', x, z, q() * 6, 1, { sub: /^fire_hydrant(?!.*aged)/ });
  for (const [x, z, ry, k] of [[-33.4, -17.2, PI, 'stop'], [33.4, -11.2, 0, 'give'], [-3.6, -17.2, PI / 2, 'give'], [3.6, -11, -PI / 2, 'give'], [-59.2, -42.6, PI, 'stop'], [59, -36.4, 0, 'speed'], [-33.4, -36.2, 0, 'speed']]) T.road(x, z, ry, k);
  // the square above the harbour: the whale of bronze, benches, flags
  T.put('bronze_whale_statue', 17.2, -11.2, -0.7, 0.9);
  for (const [x, z, k] of [[15.4, 10.4, 0], [-15.6, 10.6, 1]]) T.flag(x, z, k ? T.mizwala : H.flag('#2d5f8f'), { h: 8, w: 2.2 });
  if (!port) return deliver(s, B); // from the street nothing more is seen
  // the two moles: heaps of rock, a light on each head
  const mole = (way, colour) => {
    const c = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z))),
      n = Math.round(c.getLength() / 0.8);
    for (let i = 0; i <= n; i++) {
      const p = c.getPointAt(i / n);
      for (let j = 0; j < 4; j++) {
        const e = (q() - 0.5) * 8,
          r = 1 + 0.9 * q(),
          z = p.z + (q() - 0.5) * 3,
          [k, l, a, b] = [q() * 4, q() * 3, q() * 6, q() * 6];
        if (!free(p.x + e, z) && !(gone && Math.abs(p.x + e) < 46.1 + r && z < 14.2 + r)) B.put(rock[Math.floor(k)].clone().scale(r, r, r), stone[Math.floor(l)], [p.x + e, -0.4 - 0.3 * Math.abs(e), z], [a, b, 0]);
      }
    }
    const [x, z] = way[way.length - 1];
    B.cyl(1.7, 1.2, m.plinth, x, 0.9, z, [0, 0, 0], 20);
    B.cyl(1.0, 6.5, m.trim, x, 3.4, z, [0, 0, 0], 24, 0.75);
    for (let i = 0; i < 14; i++) B.box(0.04, 0.8, 0.04, m.steel, x + 1.05 * Math.cos(i * 0.449), 7.1, z + 1.05 * Math.sin(i * 0.449), 0);
    B.put(new THREE.TorusGeometry(1.05, 0.03, 4, 28), m.steel, [x, 7.5, z], [PI / 2, 0, 0]);
    B.box(0.7, 1.7, 0.1, paint('#2f6a86', 0.5), x, 1.9, z + 0.94, 0);
    B.cyl(0.92, 1.3, paint(colour, 0.5), x, 3.6, z, [0, 0, 0], 20);
    B.cyl(1.1, 0.2, m.dark, x, 6.7, z, [0, 0, 0], 20);
    B.ball(0.6, M({ color: new THREE.Color(colour), emissive: new THREE.Color(colour), emissiveIntensity: day ? 1.5 : 9 }), x, 7.3, z);
  };
  mole(WEST, '#d8322a');
  mole(EAST, '#2aa85a');
  // ---------- the port ----------
  const wood = board,
    rust = paint('#7d4a2c', 0.9),
    pier = (x, z1, w = 2) => {
      for (let z = QUAY; z < z1; z += 0.34) B.box(w, 0.09, 0.3, wood, x, -0.08, z, 0, [0, 0.02 * (q() - 0.5), 0]);
      for (let z = QUAY + 2; z <= z1; z += 3.4) for (const e of [-1, 1]) {
        B.cyl(0.16, 3.4, rust, x + e * (w / 2), -1.2, z, [0, 0, 0], 8);
        if (q() < 0.6) P.put(B, 'old_tyre', [x + e * (w / 2 + 0.2), -0.75, z], [0, PI / 2, 0], 0.8, { sub: undefined });
      }
      P.put(B, 'wooden_ladder_02', [x + w / 2 + 0.08, -2.2, z1 - 3], [0, PI / 2, 0], 0.75);
      T.crates(x - 0.4, z1 - 1.4, 0.1, 1);
      T.coil(x + 0.5, z1 - 0.8, 0.28);
    };
  for (const x of [-22, -30.2, 22.6, 31.4]) pier(x, 25 + 3 * q());
  // rowing boats at the piers, buoys in rows
  const small = ['rowboat', 'rowboat2', 'rowboat3'];
  [[-23.9, 17.5], [-23.8, 22], [-28.4, 19], [24.4, 18], [24.6, 22.6], [29.5, 20.4], [-43, 18], [-41, 20.5], [43.5, 18.5], [41.2, 21]].forEach(([x, z], i) => P.put(B, small[i % 3], [x, LEVEL - 0.22, z], [0, 0.3 * (q() - 0.5) + (i % 2 ? PI : 0), 0.03 * (q() - 0.5)], 0.9, { tint: pick('#ffffff', '#ffd0c0', '#c8e0ff', '#fff0c0') }));
  for (const [x, z] of [[-40, 34], [-37, 45], [-44, 53], [40, 36], [43, 48], [37, 58], [-14, 40], [15, 44]]) P.put(B, 'ocean_buoy', [x, LEVEL - 0.5, z], [0.08 * (q() - 0.5), q() * 6, 0.08 * (q() - 0.5)], 1);
  for (const [x, z] of [[-24, 74], [20, 80]]) P.put(B, 'lateral_sea_marker', [x, LEVEL - 0.6, z], [0.04, q() * 6, 0.03], 1);
  // cranes on rails
  const yellow = paint('#e6b23c', 0.42);
  for (const x of [-24.5, 27.8]) {
    B.at([x, 0, 11.6], [0, x < 0 ? 0.5 : -0.4, 0], 1, () => {
      for (const a of [-1, 1]) {
        B.box(0.16, 0.16, 3.4, m.dark, a * 1.1, 0.1, 0, 0.02);
        for (const b of [-1, 1]) {
          H.bar([a * 1.1, 0.3, b * 1.2], [a * 0.8, 4, b * 0.8], 0.2, 0.2, yellow);
          B.cyl(0.2, 0.16, m.dark, a * 1.1, 0.25, b * 1.2, [0, 0, PI / 2], 16);
          H.bar([a * 1.05, 0.9, b * 1.1], [a * 0.85, 3.4, -b * 0.85], 0.08, 0.08, yellow);
          H.bar([b * 1.05, 0.9, a * 1.1], [-b * 0.85, 3.4, a * 0.85], 0.08, 0.08, yellow);
        }
      }
      B.cyl(1.1, 0.3, m.dark, 0, 4.1, 0, [0, 0, 0], 28);
      B.box(1.7, 1.9, 2.3, yellow, 0, 5.2, -0.2, 0.08);
      B.box(1.9, 0.12, 2.5, paint('#7a2f2a', 0.5), 0, 6.2, -0.2, 0.02);
      B.box(1.4, 0.9, 0.05, glow, 0, 5.45, 0.97, 0);
      for (const e of [-1, 1]) (B.box(0.05, 0.8, 1.1, glow, e * 0.86, 5.45, 0.1, 0), B.box(0.05, 0.95, 0.06, m.dark, e * 0.35, 5.45, 1.0, 0));
      B.box(1.5, 1.0, 1.0, m.dark, 0, 4.9, -1.7, 0.05);
      // the jib: four chords and their lattice
      const [p0, p1] = [[0, 5.6, 0.95], [0, 10.6, 8.3]],
        at = (u, a, b) => [a * 0.42 * (1 - 0.55 * u), p0[1] + (p1[1] - p0[1]) * u + b * 0.3 * (1 - 0.5 * u), p0[2] + (p1[2] - p0[2]) * u - b * 0.2];
      for (const a of [-1, 1]) for (const b of [-1, 1]) H.bar(at(0, a, b), at(1, a, b), 0.075, 0.075, yellow);
      for (let i = 0; i < 12; i++) for (const a of [-1, 1]) (H.bar(at(i / 12, a, -1), at((i + 1) / 12, a, 1), 0.04, 0.04, yellow), H.bar(at(i / 12, a, i % 2 ? 1 : -1), at(i / 12, -a, i % 2 ? 1 : -1), 0.04, 0.04, yellow));
      for (const a of [-0.2, 0.2]) (B.cyl(0.018, 6.6, m.dark, a * 0.5, 7.2, 8.35, [0, 0, 0], 4), H.bar([a, 7.6, -1.2], [a, 10.6, 8.2], 0.03, 0.03, m.dark));
      for (const e of [-1, 1]) H.bar([e * 0.5, 6.2, -0.9], [e * 0.25, 7.6, -1.2], 0.08, 0.08, yellow);
      B.cyl(0.22, 0.16, m.steel, 0, 10.6, 8.32, [0, 0, PI / 2], 18);
      B.box(0.3, 0.5, 0.24, yellow, 0, 3.8, 8.35, 0.04);
      B.put(new THREE.TorusGeometry(0.16, 0.045, 8, 18, PI * 1.5), m.steel, [0, 3.4, 8.35], [0, 0, PI]);
    });
  }
  // the port's own things: boxes, drums, nets, pots, a winch, hand trucks, vehicles
  for (const [x, z, n, a] of [[-20.5, 11.8, 5, 0], [-34, 11.6, 4, 0.1], [-38, 12, 5, -0.05], [17.8, 11.8, 5, 0.04], [21, 12.2, 3, 0], [34, 11.8, 5, 0.06], ...(gone ? [] : [[42, 11.6, 4, 0]])]) T.crates(x, z, a, n);
  for (const [x, z, n] of [[-17.5, 9.2, 5], [-31.4, 11.8, 4], [-44.4, 11, 5], [19.4, 9.4, 4], [31.6, 9.2, 6]]) T.barrels(x, z, n);
  T.nets(-17.9, 12.1, 1.0);
  if (gone) {
    // the end of the quay, where people stand and look at the lava: what the fishermen left
    T.crates(43.4, 8.0, 0.1, 5);
    T.barrels(41.2, 8.2, 3);
    T.coil(43.2, 13.2, 0.34);
    T.put('anchor', 45.5, 7.9, 0.8, 0.8);
    // round those who stand there: a cat's supper, floats, a lantern, small gear
    T.barrels(45.6, 9.0, 2);
    T.coil(43.0, 10.3, 0.3);
    T.put('wooden_bucket_01', 43.75, 9.35, 0.4, 1);
    T.nets(45.4, 13.1, 0.75, '#b8653a');
    T.pots(43.3, 14.1, 3);
    T.put('lifebuoy', 42.4, 12.5, 0.4, 0.8, { rot: [PI / 2, 0, 0.4], up: 0.06 });
  }
  T.nets(38.6, 11.6, 1.5);
  T.nets(-42.2, 12, 1.2, '#b8653a');
  T.pots(-36.6, 10.4, 6);
  T.pots(23.6, 11.4, 5);
  T.put('winch', -22, 9.6, 0.4);
  T.put('hand_truck', 18.4, 9.9, 1);
  T.put('anchor', -15.6, 8.9, 0.4, 1.1, { rot: [-1.35, 0.4, 0] });
  for (const [x, z] of [[-26.6, 12.6], [30, 12.4], [-19, 12.8]]) T.coil(x, z);
  if (!day) {
    T.car('forklift', [-18.7, 0.03, 7.4], 0.5);
    T.car('zilcovered', [19.8, 0.02, 2.4], 0.1);
  }
  T.car('flatbed', [-36.6, 0.02, 9.2], PI / 2 + 0.1);
  T.car('tractor', [33.4, 0.02, 7.6], -0.5);
  T.car('ziltruck', [-45.8, 0.02, 9.4], 0.15);
  // boats pulled up on land, on trestles
  for (const [x, z, ry] of [[-70, 3.2, 0.3], [-78, 2.4, -0.2]]) {
    const y = ground(x, z);
    for (const k of [-1.6, 1.4]) (B.box(2.6, 0.22, 0.22, wood, x, y + 0.45, z + k, 0, [0, ry, 0]), [-1, 1].forEach((e) => B.box(0.16, 1.5, 0.16, wood, x + e * 1.2, y + 0.5, z + k, 0, [0, ry, e * 0.25])));
    P.put(B, 'fishboat', [x, y + 0.5, z], [0, ry, 0], 0.72);
  }
  // racks where cod dries, by the shore on both sides
  for (const [x0, z0] of [[-84, -1], [-84, -5.2], ...(gone ? [] : [[55, 1.5], [58, -52]])])
    for (let i = 0; i < 6; i++) {
      const x = x0 + i * 2.1,
        y = ground(x, z0);
      for (const e of [-1, 1]) B.box(0.1, 2.9, 0.1, wood, x, y + 1.3, z0 + e * 0.75, 0, [-e * 0.5, 0, 0]);
      if (i < 5) for (const h of [1.2, 1.8, 2.5]) for (const e of [-1, 1]) {
        const z = z0 + e * (1.32 - h * 0.52);
        B.box(2.1, 0.06, 0.06, wood, x + 1.05, y + h, z, 0);
        for (let k = 0; k < 6; k++) B.put(cod, codM, [x + 0.2 + k * 0.34 + 0.05 * q(), y + h - 0.02, z], [0.1 * (q() - 0.5), q() * 3, 0], [1, 0.85 + 0.3 * q(), 1]);
      }
    }
  // gulls: on roofs, posts and piers, and some in the air
  T.gulls([[-22.4, 0.02, 24.4], [31.6, 0.02, 24], [-30.5, 0.02, 22], [22.2, 0.02, 23.4], [-20.2, 0.5, 12.9], [35.6, 0.3, 12.8], [-8.6, 0.12, 13.6], [12.2, 0.12, 13.6], [-40.4, 0.1, 13.6]]);
  T.birds(Array.from({ length: 16 }, () => [-45 + 90 * q(), 7 + 15 * q(), 16 + 38 * q()]));
  // power lines along the streets: poles with three wires, a transformer here and there
  for (const z of STREETS)
    for (const e of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const [a, b] = [e * (11 + i * 16), e * (11 + (i + 1) * 16)],
          zz = z + 3.5,
          y = rises(a, zz);
        if (gone?.(a, zz)) continue;
        B.cyl(0.12, 7.4, board, a, y + 3.5, zz, [0, 0, 0], 8, 0.085);
        for (const h of [6.5, 5.9]) (B.box(0.1, 0.1, 1.5, board, a, y + h, zz, 0), [-0.6, 0, 0.6].forEach((k) => B.cyl(0.035, 0.14, m.trim, a, y + h + 0.11, zz + k, [0, 0, 0], 7)));
        if (i % 3 === 1) (B.cyl(0.24, 0.75, m.steel, a, y + 5, zz + 0.34, [0, 0, 0], 14), B.box(0.1, 0.1, 0.5, m.dark, a, y + 5.2, zz + 0.1, 0));
        if (Math.abs(b) < 88 && !gone?.(b, zz)) for (const k of [-0.6, 0, 0.6]) B.put(rope(new THREE.Vector3(a, y + 6.7, zz + k), new THREE.Vector3(b, rises(b, zz) + 6.7, zz + k), 0.5, 0.018, 8), m.dark);
      }
  // surf along the moles and the shore, whitecaps outside: the storm is not long gone
  const white = M({ color: lin(0.6, 0.68, 0.78), roughness: 0.9 }),
    fleck = (x, z, size, long, ry) => {
      if (free(x, z)) return;
      // a patch of foam: a few ragged ones of all sizes, not one round sheet
      const n = size > 0.25 ? 5 : 2;
      for (let i = 0; i < n; i++) {
        const g = new THREE.CircleGeometry(size * (i ? 0.12 + 0.3 * q() : 0.42), 11),
          p = g.attributes.position,
          k = q() * 50;
        for (let j = 1; j < p.count - 1; j++) {
          const a = 1 + 0.75 * n2(j * 1.9 + k, k);
          p.setXY(j, p.getX(j) * a, p.getY(j) * a);
        }
        p.setXY(p.count - 1, p.getX(1), p.getY(1));
        B.put(g.rotateX(-PI / 2).scale(0.8, 1, long), white, [x + (i ? 2.2 : 0) * size * (q() - 0.5), LEVEL + 0.04 + 0.02 * q(), z + (i ? 3 * long : 0) * size * (q() - 0.5)], [0, ry + 0.5 * (q() - 0.5), 0]);
      }
    };
  for (const [way, e] of [[WEST, -1], [EAST, 1]]) {
    const c = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    for (let i = 0; i < 620; i++) {
      const u = q(),
        p = c.getPointAt(u),
        t = c.getTangentAt(u),
        o = e * (q() < 0.75 ? 1 : -1) * (4.6 + 2.6 * q() ** 2);
      fleck(p.x + t.z * o * (e > 0 ? 1 : 1), p.z - t.x * o, 0.1 + 0.3 * q(), 1 + 1.6 * q(), Math.atan2(t.x, t.z) + 0.4 * (q() - 0.5));
    }
  }
  for (let i = 0; i < 1700; i++) {
    const a = q() * 2 * PI,
      k = 0.98 + 0.5 * q() ** 2,
      [x, z] = [35 + 235 * k * Math.cos(a), -175 + 200 * k * Math.sin(a)];
    if (inland(x, z) < -0.03 && inland(x, z) > -0.5 && Math.abs(x) > 48) fleck(x, z, 0.3 + 0.7 * q(), 1.5 + 2 * q(), a + PI / 2);
  }
  for (let i = 0; i < 420; i++) {
    const [x, z] = [-190 + 380 * q(), 88 + 60 * q()],
      n = 3 + Math.floor(6 * q()),
      w = 0.35 + 0.2 * (q() - 0.5);
    if (n2(x * 0.05, z * 0.05) > -0.05) for (let j = 0; j < n; j++) fleck(x + j * 0.6 * Math.cos(w), z + j * 0.6 * Math.sin(w) + 0.3 * (q() - 0.5), 0.1 + 0.22 * q(), 1.2, PI / 2 - w);
  }
  // rocks and small islands far out
  for (const [x, z, r, h] of [[-330, -260, 44, 34], [-398, -340, 26, 44], [-300, -520, 60, 52], [420, -210, 40, 34], [-190, -640, 40, 38], [-60, -760, 70, 60], [120, -820, 44, 40]]) {
    // a crag: steep, broken, higher on one side, grass and snow on its back
    const g = terrain([-r * 1.5, r * 1.5], [-r * 1.3, r * 1.3], r / 26, (a, b) => {
        const k = Math.hypot(a / (1.35 * r), b / (1.05 * r)) + 0.16 * n2(a * 0.055 + x, b * 0.055) + 0.07 * n2(a * 0.17, b * 0.17 + z);
        return -4 + (h + 4) * ss(1, 0.62, k) * (0.62 + 0.3 * n2(a * 0.045 + z, b * 0.045) + (0.22 * a) / r + 0.1 * n2(a * 0.2, b * 0.2));
      });
    paintOver(g, (a, b, y) => {
      const k = 0.8 + 0.5 * n2(a * 0.3, b * 0.3),
        top = ss(h * 0.45, h * 0.62, y),
        snow = top * ss(0.1, 0.45, n2(a * 0.12, b * 0.12));
      return [0, 1, 2].map((i) => k * ([0.05, 0.046, 0.05][i] * (1 - top) + top * ((1 - snow) * [0.085, 0.09, 0.05][i] + snow * [0.5, 0.55, 0.64][i])));
    });
    const e = new THREE.Mesh(g, m.field);
    e.position.set(x, 0, z);
    s.add(e);
  }
  deliver(s, B);
  // cars that hurry to the port with their lamps on
  const kinds = ['beetle', 'pickup', 'jeep', 'lada', 'vwbus', 'flatbed', 'fordpickup'],
    lens = [[0.6, 0.72, 1.72], [0.72, 0.8, 2.36], [0.6, 0.98, 2.08], [0.6, 0.72, 1.95], [0.6, 0.86, 2.14], [0.6, 0.98, 2.5], [0.5, 0.95, 1.9]],
    headM = M({ color: lin(1, 0.95, 0.8), emissive: lin(1, 0.88, 0.62), emissiveIntensity: 18 }),
    tailM = M({ color: lin(1, 0.05, 0.02), emissive: lin(1, 0.04, 0.02), emissiveIntensity: 6 });
  for (let i = 0; i < CARS; i++) {
    const b = new Builder(),
      g = new THREE.Group(),
      [x, y, z] = lens[i];
    things(b, P, m, rnd(40 + i), {}).car(kinds[i % kinds.length], [0, 0, 0], 0);
    for (const e of [-1, 1]) (b.ball(0.13, headM, e * x, y, z, [1, 1, 0.4]), b.ball(0.07, tailM, e * x, y, -z - 0.1, [1, 1, 0.4]));
    if (!day) b.put(new THREE.PlaneGeometry(4.4, 11).rotateX(-PI / 2), T.glow, [0, 0.12, 6.6]);
    g.userData.ride = 'car' + i;
    deliver(g, b);
    g.position.set(0, -9, 0);
    s.add(g);
  }
}
/** the foam a boat leaves: two arms that open and the churned water between them; the boat sails along +z */
export function wake(s, name) {
  const q = rnd(5),
    B = new Builder(),
    foam = M({ color: lin(0.5, 0.58, 0.68), roughness: 0.9 });
  for (let i = 0; i < 520; i++) {
    const k = q() ** 1.4,
      z = -5.8 - 34 * k + 10 * (i % 3 > 0 ? 1 - k : 0),
      arm = i % 3 ? (i % 2 ? -1 : 1) * (1.7 + 0.24 * Math.max(0, 5 - z)) : (q() - 0.5) * 2.6,
      r = (0.05 + 0.2 * q() ** 2) * (1 - 0.5 * k);
    B.put(new THREE.CircleGeometry(r, 9).rotateX(-PI / 2).scale(0.55 + 0.5 * q(), 1, 1.3 + 1.4 * q()), foam, [arm + 0.5 * (q() - 0.5), 0.03 + 0.01 * q(), z], [0, i % 3 ? Math.sign(-arm) * 0.24 : 0, 0]);
  }
  const g = new THREE.Group();
  g.userData.ride = name;
  deliver(g, B);
  g.position.set(0, -9, 0);
  s.add(g);
}
