/** Everybody in the kit on one picture: node film.mjs people */
import { ARABS } from './cast_arab';
import * as HARBOUR from './cast';
import { paint } from './card.js';

/** a few faces and gestures to show them in */
const FACES = [
  { eyes: 'lid', mouth: 'smirk', browUp: 0.4, look: [0.3, 0] },
  { eyes: 'happy', mouth: 'smile', browUp: 1 },
  { eyes: 'open', mouth: 'laugh', browUp: 1.5, blush: true },
  { eyes: 'happy', mouth: 'grin', browUp: 1, blush: true },
  { eyes: 'ring', mouth: 'O', browUp: 1.8 },
  { eyes: 'open', mouth: 'grin', browUp: 1.2, look: [0.4, 0] },
  { eyes: 'lid', mouth: 'line', browUp: 0.9, look: [0.6, 0] },
  { eyes: 'open', mouth: 'o', browUp: 1.7, look: [0.2, -0.2] },
];
const HANDS = [
  [
    [-0.72, 1.5],
    [1.05, 2.1],
  ],
  [
    [-0.8, 1.6],
    [0.8, 1.5],
  ],
  [
    [-0.75, 2.6],
    [0.7, 1.6],
  ],
  [
    [-0.7, 1.4],
    [0.75, 1.45],
  ],
  [
    [-1.0, 2.9],
    [1.0, 2.9],
  ],
  [
    [-0.75, 1.5],
    [1.1, 2.2],
  ],
  [
    [-0.6, 1.55],
    [1.05, 1.7],
  ],
  [
    [-0.7, 1.5],
    [0.95, 2.75],
  ],
];

window.people = () => {
  const all = [...Object.values(HARBOUR), ...ARABS],
    across = 5,
    down = Math.ceil(all.length / across),
    o = document.createElement('canvas'),
    c = o.getContext('2d');
  o.width = across * 500;
  o.height = down * 640;
  const sky = c.createLinearGradient(0, 0, 0, o.height);
  sky.addColorStop(0, '#8fb6c4');
  sky.addColorStop(1, '#d9c3a0');
  c.fillStyle = sky;
  c.fillRect(0, 0, o.width, o.height);
  all.forEach((w, i) => {
    const [handR, handL] = HANDS[i % 8],
      pose = { hip: [0, 1.28], lean: i % 2 ? 0.02 : -0.02, handR, handL, footR: [-0.17, 0], footL: [0.17, 0], head: {} },
      im = paint({ w }, { pose, face: { dx: 0.05, ...FACES[i % 8] }, held: [] }, 1400),
      row = Math.floor(i / across),
      left = row === down - 1 ? ((down * across - all.length) * 500) / 2 : 0;
    c.drawImage(im, left + (i % across) * 500 - 40, row * 640 - 30, 580, 684);
  });
  return o.toDataURL('image/png').slice(22);
};
