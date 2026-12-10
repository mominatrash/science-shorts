import { drawWorker, WORKER_PALS, REST2, Pose2, WorkerPal } from '../src/char/Char2D';
const A = (a1: number, a2: number) => ({ a1, a2 });
const P = (o: Partial<Pose2>): Pose2 => ({ ...REST2, ...o });
const O = WORKER_PALS.orange, M = WORKER_PALS.mizwala, V = WORKER_PALS.olive;
const items: [string, (c: CanvasRenderingContext2D) => void, WorkerPal | null][] = [
  ['A  orange (like ref)', (c) => drawWorker(c, P({ L: A(0.2, 0.12), R: A(0.85, -0.6) }), 'smug', 'smile', 1.5, O), O],
  ['B  Mizwala slate', (c) => drawWorker(c, P({ L: A(0.2, 0.12), R: A(0.85, -0.6) }), 'smug', 'smile', 1.5, M), M],
  ['C  olive + red', (c) => drawWorker(c, P({ L: A(0.2, 0.12), R: A(0.85, -0.6) }), 'smug', 'smile', 1.5, V), V],
  ['talk / explain', (c) => drawWorker(c, P({ L: A(2.2, 2.75), R: A(0.5, 1.35), tilt: 0.04 }), 'neutral', 'wide', 0.6, O), null],
  ['happy wave', (c) => drawWorker(c, P({ L: A(2.45, 2.9), R: A(0.3, 0.15) }), 'happy', 'grin', 0.4, O), null],
  ['shock', (c) => drawWorker(c, P({ L: A(1.25, 2.95), R: A(1.25, 2.95) }), 'shock', 'O', 1.0, O), null],
];
const W = 952, H = 1400, sc = 0.5, SW = 70;
const big = document.createElement('canvas'); big.width = W * sc * 3; big.height = (H * sc + 40) * 2 + SW;
const bc = big.getContext('2d')!;
bc.fillStyle = '#d8cdb8'; bc.fillRect(0, 0, big.width, big.height);
items.forEach(([name, fn, pal], i) => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; fn(cv.getContext('2d')!);
  const x = (i % 3) * W * sc, y = Math.floor(i / 3) * (H * sc + 40 + SW);
  bc.drawImage(cv, x, y + 34, W * sc, H * sc);
  bc.fillStyle = '#1b2430'; bc.font = 'bold 28px sans-serif'; bc.fillText(name, x + 14, y + 30);
  if (pal) {
    const cols = [pal.vest[1], pal.kerchief, pal.cap[0], pal.hair[0], pal.legs, pal.glove];
    cols.forEach((col, k) => { bc.fillStyle = col; bc.fillRect(x + 20 + k * 74, y + 34 + H * sc + 4, 64, 56); bc.strokeStyle = '#1b2430'; bc.lineWidth = 2; bc.strokeRect(x + 20 + k * 74, y + 34 + H * sc + 4, 64, 56); });
  }
});
document.body.appendChild(big);
(window as any).__done = true;
