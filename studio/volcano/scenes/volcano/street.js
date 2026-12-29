/** The street that comes down the hill to the port: houses and shops with their gardens, lamps, wires, what stands before the doors. */
import * as THREE from 'three';
import { M, rnd } from '../../engine/kit.js';
import { props } from '../../parts/props.js';
import { markReady } from './mark.js';
import { homes } from './homes.js';
import { isle } from './isle.js';
import { LEVEL } from './places.js';
import { things } from './things.js';
import { Builder, beyond, deliver, ground, kerbs, lamp, rises, sled, stuffs, wire } from './town.js';
import { fireEngine } from './engine.js';
import { room } from './room.js';

const PI = Math.PI;
/** where other streets cross it */
export const CROSS = [-14.2, -39.5];
/** e: -1 left, 1 right; z: the middle; the front looks at the street. w along the street or d, as the kind has it */
const LOTS = [
  { e: -1, z: -5.9, shop: ['FISKBÚÐ', { w: 8.6, d: 6.3, colour: '#2f6a86', wall: '#ece7da', roof: '#b03326', awning: '#4f86a6' }] },
  { e: 1, z: -5.9, kind: 'barn', w: 8.2, d: 6.2, h: 2.9, wall: '#4f86a6', roof: '#7a2f2a' },
  { e: -1, z: -21.9, kind: 'tall', w: 6.4, d: 9.0, h: 2.8, wall: '#d9a441', roof: '#3d6b52' },
  { e: 1, z: -21.9, shop: ['ÚR & KLUKKUR', { w: 8.6, d: 6.3, colour: '#0f2746', wall: '#d98c5f', roof: '#33475c', awning: '#ff8a3d' }] },
  { e: -1, z: -31.4, kind: 'villa', w: 8.0, d: 6.0, h: 2.9, wall: '#dfe3e2', roof: '#2d5f8f' },
  { e: 1, z: -31.4, kind: 'tall', w: 6.4, d: 8.8, h: 2.9, wall: '#7f9f86', roof: '#b03326' },
  { e: -1, z: -47.2, kind: 'cross', w: 8.4, d: 6.2, h: 2.9, wall: '#c9614c', roof: '#6b6660' },
  { e: 1, z: -47.2, kind: 'barn', w: 8.0, d: 6.2, h: 2.8, wall: '#e8c46a', roof: '#3d6b52' },
];
const FRONT = 5.05; // from the middle of the street to the walls
export async function street(s, add, o) {
  await markReady();
  const m = await stuffs(),
    B = new Builder(),
    P = await props('props'),
    q = rnd(77),
    day = !!o.lava,
    H = homes(B, m, q, { day }),
    T = things(B, P, m, q, { day, ground: rises });
  ground(add, m, o);
  kerbs(B, m, CROSS);
  beyond(add, !o.sea);
  for (const l of LOTS) {
    const { e, z } = l,
      ry = (-e * PI) / 2,
      deep = l.shop ? l.shop[1].d : l.kind === 'tall' ? l.w * 0.98 : l.d,
      x = e * (FRONT + deep / 2),
      y = Math.min(rises(x, z - 4), rises(x, z + 4));
    if (l.shop) H.shop(x, y, z, ry, l.shop[0], l.shop[1]);
    else H.home(x, y, z, ry, l);
  }
  // before the doors, on the strip between pavement and wall. a: along the street towards the port, x: from the middle
  const by = (e, x, z, name, turn = 0, k = 1, more = {}) => T.put(name, e * x, z, (-e * PI) / 2 + turn, k, more);
  // the fishmonger: his catch on ice, crates, a hand cart
  const ice = M({ color: new THREE.Color('#dfeaf2'), roughness: 0.3 });
  for (const [z, n] of [[-3.6, 8], [-8.2, 8]]) {
    B.box(0.72, 0.1, 1.7, T.wood, -4.42, 0.74, z, 0.01, [0, 0, -0.14]);
    B.box(0.64, 0.05, 1.6, ice, -4.42, 0.8, z, 0.01, [0, 0, -0.14]);
    for (const [a, b] of [[-0.28, -0.7], [0.28, -0.7], [-0.28, 0.7], [0.28, 0.7]]) B.box(0.06, 0.7, 0.06, T.wood, -4.42 + a, 0.38, z + b, 0);
    for (let i = 0; i < n; i++) P.put(B, 'herring', [-4.42 + 0.03 * (q() - 0.5), 0.86, z - 0.66 + i * 0.19], [0, PI / 2 + 0.2 * (q() - 0.5), PI / 2], 1.35, {});
  }
  by(-1, 4.35, -1.75, 'plastic_crate_01', 0.1);
  by(-1, 4.35, -1.75, 'plastic_crate_01', -0.06, 1, { up: 0.3 });
  by(-1, 4.5, -10.4, 'hand_truck', 0.3);
  by(-1, 4.35, -9.75, 'wooden_crate_01', 0.2, 0.8);
  // the blue house: a bench under the window, milk cans, a bicycle, flowers that wait for spring
  by(1, 4.45, -8.8, 'painted_wooden_bench', 0);
  by(1, 4.42, -4.0, 'planter_box_01', PI / 2, 0.8);
  by(1, 4.42, -2.6, 'metal_trash_can', 0.3, 1, { sub: /^metal_trash_can(?!_rust)/ });
  T.put('bicycle', 4.5, -7.0, 0.05);
  sled(B, m, 4.4, 0.12, -1.55, 0.2);
  // the yellow house
  by(-1, 4.5, -19.0, 'wine_barrel_01', 0, 0.8);
  by(-1, 4.45, -24.3, 'painted_wooden_bench', 0);
  by(-1, 4.4, -25.7, 'rusted_spade_01', 0.4, 1, { rot: [0.2, 0, 0.1] });
  T.put('cargobike', -4.5, -20.4, 0.06);
  // clocks and watches: a post with the page's dial over the pavement
  for (const z of [-18.6, -25.2]) by(1, 4.4, z, 'planter_box_01', PI / 2, 0.8);
  dial(B, H, m, [3.55, rises(3.5, -18.0) + 0.1, -18.0]);
  T.bench(4.42, -23.6, -PI / 2);
  // higher up
  for (const [e, z, n, k] of [[-1, -28.4, 'planter_box_01', 0.8], [-1, -34.6, 'planter_box_01', 0.8], [1, -28.2, 'wine_barrel_01', 0.8], [1, -34.6, 'wooden_crate_02', 0.8], [1, -33.5, 'painted_wooden_bench', 1], [-1, -44.1, 'wine_barrel_01', 0.8], [1, -44.2, 'metal_trash_can', 1], [1, -50.4, 'planter_box_01', 0.8]])
    by(e, 4.45, z, n, 0.1, k, n === 'metal_trash_can' ? { sub: /^metal_trash_can(?!_rust)/ } : {});
  // the corners of the crossings: post box, telephone, hydrants
  T.post(-3.5, -11.35, PI / 2);
  T.phone(4.75, -11.4, -PI / 2);
  for (const [x, z] of [[2.95, -17.7], [-2.95, -36.1]]) T.put('fire_hydrant', x, z, x > 0 ? -PI / 2 : PI / 2, 1, { up: 0.1, sub: /^fire_hydrant(?!.*(rust|aged|old))/ });
  // cars that stay where they were parked: half on the pavement, higher up, where nobody runs
  for (const [x, z, ry, name] of [[2.55, -29.5, PI, 'beetle'], [-2.6, -45.6, 0, 'lada'], [2.6, -46.4, PI, 'pickup']]) P.put(B, name, [x, rises(x, z) + 0.02, z], [Math.atan2(rises(0, z - 1) - rises(0, z + 1), 2) * (ry ? -1 : 1), ry, 0], 1, { tint: undefined });
  for (const [x, z, k] of [[-3.25, -12.6, 1], [3.25, -26.6, -1], [-3.25, -33, 1], [3.25, -42.6, -1]]) lamp(B, m, x, rises(x, z), z, k, k > 0);
  // wires from post to post, and from the posts to the houses
  const posts = [[-3.25, 4], [-3.25, -12.6], [-3.25, -33], [-3.25, -52]];
  for (let i = 1; i < posts.length; i++) for (const d of [0, 0.35]) wire(B, m, [posts[i - 1][0] - d, rises(...posts[i - 1]) + 5.55, posts[i - 1][1]], [posts[i][0] - d, rises(...posts[i]) + 5.55, posts[i][1]]);
  for (const [x, z] of posts.slice(1)) B.box(0.55, 0.06, 0.08, m.dark, x - 0.18, rises(x, z) + 5.5, z, 0.01);
  for (const [i, x, z] of [[1, -5.2, -8.6], [1, 5.2, -8.9], [1, -5.2, -19.2], [2, -5.2, -30], [2, 5.2, -31]]) wire(B, m, [posts[i][0], rises(...posts[i]) + 5.5, posts[i][1]], [x, rises(x, z) + 4.4, z], 0.25);
  // a line of small lamps over the street, as in every winter there
  if (!day) for (const z of [-19.4, -29.6]) garland(B, m, z);
  if (o.room) await room(add, B, m);
  if (o.engine) fireEngine(B, [1.42, -0.02, -13.2], -0.06);
  deliver(s, B);
  if (!o.town) {
    // the whole town round it; the sea is dark and far, its mirror is not seen from here
    const far = M({ color: new THREE.Color(0.01, 0.022, 0.045), roughness: 0.35 });
    add(new THREE.PlaneGeometry(3000, 3000).rotateX(-PI / 2).translate(0, LEVEL, 0), far);
    await isle(s, add, m, [[-13.6, 7.4], [11.6, 7.6], [0, 5]], undefined, { port: false });
  }
}
/** a clock on a post, both sides: the page's sundial in its own colours */
function dial(B, H, m, [x, y, z]) {
  const navy = H.paint('#0f2746', 0.35),
    cream = H.paint('#f6ebda', 0.5),
    orange = H.paint('#ff8a3d', 0.4);
  B.cyl(0.2, 0.3, m.dark, x, y + 0.15, z, [0, 0, 0], 24, 0.12);
  B.cyl(0.055, 2.9, m.dark, x, y + 1.6, z, [0, 0, 0], 16);
  for (const h of [0.5, 1.9, 2.75]) B.put(new THREE.TorusGeometry(0.07, 0.022, 8, 24), m.dark, [x, y + h, z], [PI / 2, 0, 0]);
  B.cyl(0.47, 0.2, navy, x, y + 3.45, z, [PI / 2, 0, 0], 48);
  B.put(new THREE.TorusGeometry(0.47, 0.035, 10, 56), orange, [x, y + 3.45, z + 0.1]);
  B.put(new THREE.TorusGeometry(0.47, 0.035, 10, 56), orange, [x, y + 3.45, z - 0.1]);
  for (const f of [0, PI])
    B.at([x, y + 3.45, z], [0, f, 0], 1, () => {
      B.put(new THREE.CircleGeometry(0.42, 48), cream, [0, 0, 0.104]);
      for (let k = 0; k < 12; k++) B.box(0.03, k % 3 ? 0.05 : 0.1, 0.012, navy, 0.355 * Math.sin((k * PI) / 6), 0.355 * Math.cos((k * PI) / 6), 0.11, 0, [0, 0, (-k * PI) / 6]);
      // two o'clock at night
      B.box(0.045, 0.22, 0.014, navy, 0.085, 0.05, 0.116, 0.004, [0, 0, -PI / 3]);
      B.box(0.03, 0.31, 0.014, orange, 0, 0.14, 0.124, 0.004);
      B.cyl(0.035, 0.02, navy, 0, 0, 0.128, [PI / 2, 0, 0], 20);
    });
}
/** bulbs on a rope across the street */
function garland(B, m, z) {
  const c = [[1, 0.42, 0.1], [1, 0.75, 0.3], [0.9, 0.12, 0.08], [0.25, 0.75, 0.35]].map((v) => M({ color: new THREE.Color(...v), emissive: new THREE.Color(...v), emissiveIntensity: 5 })),
    [a, b, y] = [-5.0, 5.0, rises(0, z) + 5.6];
  wire(B, m, [a, y, z], [b, y, z], 0.7);
  for (let i = 1; i < 18; i++) {
    const u = i / 18,
      h = y - 4 * 0.7 * u * (1 - u);
    B.cyl(0.022, 0.05, m.dark, a + (b - a) * u, h - 0.03, z, [0, 0, 0], 8);
    B.ball(0.05, c[i % 4], a + (b - a) * u, h - 0.1, z, [1, 1.3, 1]);
  }
}
