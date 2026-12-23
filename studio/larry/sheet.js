import { paint } from '@kit/people/card.js';
import { POLICEMAN } from '@kit/people/cast';
import { ALL } from './cast';
const cv = document.createElement('canvas'); cv.width = 2500; cv.height = 900; document.body.append(cv);
const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 900);
g.addColorStop(0, '#6fa9d8'); g.addColorStop(1, '#f1d3a6'); c.fillStyle = g; c.fillRect(0, 0, 2500, 900);
const F = [{ eyes: 'happy', mouth: 'grin', browUp: 1 }, { eyes: 'happy', mouth: 'laugh', browUp: 1.2, blush: true }, { eyes: 'ring', mouth: 'O', browUp: 1.8 }, { eyes: 'open', mouth: 'o', browUp: 1.8, look: [0.3, -0.2] }, { eyes: 'lid', mouth: 'line', browUp: 1, look: [-0.6, 0] }];
const H = [[[-0.72, 1.5], [1.0, 2.85]], [[-0.75, 2.6], [0.7, 1.6]], [[-1.0, 2.9], [1.05, 2.2]], [[-0.7, 1.5], [0.55, 2.35]], [[-0.62, 1.5], [0.7, 1.45]]];
[...ALL, POLICEMAN].forEach((w, i) => c.drawImage(paint({ w }, { pose: { hip: [0, 1.28], lean: i % 2 ? 0.02 : -0.02, handR: H[i][0], handL: H[i][1], footR: [-0.17, 0], footL: [0.17, 0], head: {} }, face: { dx: i == 4 ? -0.05 : 0.05, ...F[i] }, held: [] }, 1600), i * 500 - 40, 120, 580, 684));
