import * as THREE from 'three';
import { drawProf, drawHero, drawExplorer, REST2, Pose2 } from '../src/char/Char2D';
const A = (a1: number, a2: number) => ({ a1, a2 });
const P = (o: Partial<Pose2>): Pose2 => ({ ...REST2, ...o });
const wind = new THREE.Vector3(0.6, 0.15, 0);
const items: [string, (c: CanvasRenderingContext2D) => void][] = [
  ['Explorer: smug', (c) => drawExplorer(c, P({ L: A(0.2, 0.12), R: A(0.85, -0.6) }), 'smug', 'smile', 1.5, wind)],
  ['happy wave', (c) => drawExplorer(c, P({ L: A(2.45, 2.9), R: A(0.3, 0.15) }), 'happy', 'grin', 0.4, wind)],
  ['angry / run', (c) => drawExplorer(c, P({ L: A(0.3, -1.85), R: A(0.2, 2.2), run: 1, liftL: 0.8 }), 'angry', 'wide', 0.7, new THREE.Vector3(1.5, 0.5, 0))],
  ['shock', (c) => drawExplorer(c, P({ L: A(1.25, 2.95), R: A(1.25, 2.95) }), 'shock', 'o', 1.0, wind)],
  ['+ Professor (C)', (c) => drawProf(c, P({ L: A(2.2, 2.75), R: A(0.5, 1.35), tilt: 0.04 }), 'explain', 'wide', 0.6)],
  ['+ old hero (scale)', (c) => drawHero(c, P({ L: A(0.2, 0.12), R: A(0.25, 0.15) }), 'smug', 'smile', 1.5, new THREE.Vector3(0.05, 0, 0))],
];
const W = 952, H = 1400, sc = 0.5;
const big = document.createElement('canvas'); big.width = W * sc * 3; big.height = (H * sc + 40) * 2;
const bc = big.getContext('2d')!;
bc.fillStyle = '#d8cdb8'; bc.fillRect(0, 0, big.width, big.height);
items.forEach(([name, fn], i) => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; fn(cv.getContext('2d')!);
  const x = (i % 3) * W * sc, y = Math.floor(i / 3) * (H * sc + 40);
  bc.drawImage(cv, x, y + 34, W * sc, H * sc);
  bc.fillStyle = '#1b2430'; bc.font = 'bold 28px sans-serif'; bc.fillText(name, x + 14, y + 30);
});
document.body.appendChild(big);
(window as any).__done = true;
