/** The street that ends at the hill: houses, fire engine, lamps; behind it the field that opens. */
import { markReady } from './mark.js';
import { barrel, Builder, beyond, deliver, dustbin, fence, ground, house, kerbs, lamp, rises, sled, stuffs, wire } from './town.js';
import { fireEngine } from './engine.js';
import { room } from './room.js';

const win = (cx, y, on = 'off', w = 1.15, h = 1.25) => [cx, y, w, h, on];
export async function street(s, add, o) {
  await markReady();
  const m = await stuffs(),
    B = new Builder(),
    side = Math.PI / 2;
  ground(add, m, o);
  kerbs(B, m);
  beyond(add);
  const at = (x, z) => [x, Math.min(rises(x, z - 4), rises(x, z + 4)), z];
  // left, from near to far
  house(B, m, { at: at(-7.6, -8.4), w: 6.6, d: 9.4, h: 3.0, rise: 2.7, wall: '#e9e4d6', roof: '#b03326', aerial: [0.6, 1.5],
    front: [win(-1.5, 1.35), win(1.6, 1.35, 'on'), win(0, 4.0, 'off', 1.0, 1.1)], right: [win(3.1, 1.35, 'on'), [0.3, 0.5, 1.0, 2.1, 'door', '#2f6a86'], win(-2.9, 1.35)] });
  house(B, m, { at: at(-7.9, -21), w: 7, d: 9, h: 3.1, rise: 2.5, wall: '#d9a441', roof: '#3d6b52', ribbed: true,
    front: [win(-1.7, 1.4), win(1.7, 1.4), win(0, 4.1, 'on', 1.0, 1.1)], right: [win(2.9, 1.4), win(0.4, 1.4, 'on'), [-2.6, 0.5, 1.0, 2.1, 'door', '#e8e0cf']] });
  house(B, m, { at: at(-8.2, -34), w: 7, d: 9, h: 3.4, rise: 2.4, wall: '#dfe3e2', roof: '#2d5f8f', front: [win(-1.7, 1.4), win(1.7, 1.4), win(0, 4.4, 'off', 1, 1.1)], right: [win(2.6, 1.4), win(-0.2, 1.4), win(-2.9, 1.4)] });
  house(B, m, { at: at(-8.4, -47), w: 7, d: 8, h: 3, rise: 2.6, wall: '#c9614c', roof: '#6b6660', ribbed: true, front: [win(-1.7, 1.4), win(1.7, 1.4, 'on')], right: [win(2.2, 1.4), win(-1.8, 1.4)] });
  // right
  house(B, m, { at: at(7.7, -5.6), w: 6.8, d: 8.6, h: 3.1, rise: 2.6, wall: '#4f86a6', roof: '#7a2f2a', ribbed: true,
    front: [win(-1.6, 1.35), win(1.6, 1.35)], left: [win(-2.9, 1.35, 'on'), [-0.2, 0.5, 1.0, 2.1, 'door', '#b8452f'], win(2.6, 1.35)] });
  house(B, m, { at: at(7.6, -18), w: 6.6, d: 9.2, h: 3.0, rise: 2.9, wall: '#ece7da', roof: '#33475c', aerial: [-0.4, 2],
    front: [win(-1.6, 1.35, 'on'), win(1.6, 1.35), win(0, 4.1, 'off', 1.0, 1.15)], left: [win(-3.1, 1.35), win(-0.6, 1.35, 'on'), [2.4, 0.5, 1.0, 2.1, 'door', '#3a5a3f']] });
  house(B, m, { at: at(8.0, -31), w: 7, d: 9, h: 3.2, rise: 2.4, wall: '#7f9f86', roof: '#b03326', ribbed: true, front: [win(-1.7, 1.4), win(1.7, 1.4), win(0, 4.2, 'off', 1, 1.1)], left: [win(-2.6, 1.4), win(0.2, 1.4), win(2.9, 1.4, 'on')] });
  house(B, m, { at: at(8.3, -44.5), w: 7, d: 9, h: 3, rise: 2.7, wall: '#e6dfcd', roof: '#3f3f46', front: [win(-1.7, 1.4), win(1.7, 1.4)], left: [win(-2.4, 1.4, 'on'), win(1.6, 1.4)] });
  // those behind, for the line of the roofs
  for (const [x, z, wall, roof, r, ry] of [[-19, -26, '#e4dccb', '#7a2f2a', 2.6, 0], [-20, -41, '#6f9ab0', '#4a4a52', 2.4, 1], [19.5, -24, '#d8c9a4', '#2d5f8f', 2.6, 0], [20, -39, '#dfe3e2', '#3d6b52', 2.5, 1], [-31, -36, '#c9614c', '#33475c', 2.6, 0], [32, -33, '#e9e4d6', '#b03326', 2.5, 0], [-13, -58, '#e9e4d6', '#33475c', 2.5, 1], [14, -57, '#d9a441', '#7a2f2a', 2.4, 1]])
    house(B, m, { at: at(x, z), ry: ry * side, w: 7, d: 8.6, h: 3, rise: r, wall, roof, front: [win(-1.7, 1.4), win(1.7, 1.4, x > 0 && !ry ? 'on' : 'off')], left: [win(-2, 1.4), win(1.8, 1.4)], right: [win(-2, 1.4), win(1.8, 1.4)] });
  // gardens
  fence(B, m, [-3.6, -13.6], [-3.6, -16], rises);
  fence(B, m, [3.6, -10.4], [3.6, -13], rises);
  fence(B, m, [-3.6, -26], [-3.6, -29.2], rises, m.trim);
  fence(B, m, [3.6, -23], [3.6, -26.2], rises, m.trim);
  for (const [x, z, k] of [[-3.25, -12.6, 1], [3.25, -22.6, -1], [-3.25, -33, 1], [3.25, -45, -1]]) lamp(B, m, x, rises(x, z), z, k, k > 0);
  // wires from post to post
  const posts = [[-3.25, 4], [-3.25, -12.6], [-3.25, -33], [-3.25, -52]];
  for (let i = 1; i < posts.length; i++) for (const d of [0, 0.35]) wire(B, m, [posts[i - 1][0] - d, rises(...posts[i - 1]) + 5.55, posts[i - 1][1]], [posts[i][0] - d, rises(...posts[i]) + 5.55, posts[i][1]]);
  for (const d of [-0.18]) for (const [x, z] of posts.slice(1)) B.box(0.55, 0.06, 0.08, m.dark, x + d, rises(x, z) + 5.5, z, 0.01);
  dustbin(B, m, -4.0, 0.1, -5.3);
  dustbin(B, m, 3.95, 0.1, -8.4);
  sled(B, m, -3.95, 0.12, -10.6, 0.25);
  barrel(B, m, 3.95, 0.1, -10.2, '#2d5f8f');
  barrel(B, m, 3.98, 0.1, -10.9, '#b8452f');
  await room(add, B, m);
  deliver(s, B);
  // the fire engine has come while the camera looked up at the fire
  fireEngine(B, [1.05, -0.02, -13.2], -0.06);
  deliver(s, B, o.engine);
}
