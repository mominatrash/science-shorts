/**
 * Coarser versions of every packed object, for when it stands far from every camera:
 *     node far.mjs ../scenes/<name>/objects
 * Writes props_far.json and props_far.dat beside props.dat (only lists of corners; the points stay where they are).
 * parts/props.js takes the coarsest one that still looks the same from where the camera passes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';

const folder = process.argv[2],
  SHARES = [0.35, 0.12, 0.04, 0.015];
await MeshoptSimplifier.ready;
const list = JSON.parse(fs.readFileSync(path.join(folder, 'props.json'))),
  raw = fs.readFileSync(path.join(folder, 'props.dat')),
  all = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length),
  F = new Float32Array(all, 0, list.points * 8),
  I = new Uint32Array(all, list.points * 32, list.corners),
  far = {},
  out = [];
let at = 0;
for (const [name, m] of Object.entries(list.models)) {
  const total = m.parts.reduce((a, p) => a + p.k / 3, 0),
    size = Math.hypot(...m.box[1].map((v, k) => v - m.box[0][k]));
  far[name] = [];
  let before = total;
  for (const share of SHARES) {
    if (total * share < 24) break;
    const parts = m.parts.map((p) => {
      const pos = new Float32Array(p.n * 3);
      for (let i = 0; i < p.n; i++) pos.set(F.subarray((p.v + i) * 8, (p.v + i) * 8 + 3), i * 3);
      const from = new Uint32Array(I.subarray(p.i, p.i + p.k)),
        want = Math.max(3, Math.round((p.k / 3) * share)) * 3;
      let own = 0;
      for (let k = 0; k < 3; k++) {
        let a = 1e9, b = -1e9;
        for (let i = k; i < pos.length; i += 3) (a = Math.min(a, pos[i])), (b = Math.max(b, pos[i]));
        own = Math.max(own, b - a);
      }
      // small parts may lose more of their form than large ones: the error is measured against the whole object
      const [ix] = from.length <= want ? [from] : MeshoptSimplifier.simplify(from, pos, 3, want, Math.min(1, (size * 0.12 * (1 - share)) / Math.max(own, 1e-6)), ['Permissive', 'Prune']);
      return ix;
    });
    const n = parts.reduce((a, x) => a + x.length / 3, 0);
    if (n > before * 0.75 || n < 4) continue;
    before = n;
    far[name].push({ n, parts: parts.map((x) => { const q = [at, x.length]; at += x.length; out.push(Buffer.from(x.buffer, x.byteOffset, x.byteLength)); return q; }) });
  }
  console.log(name, total, '->', far[name].map((l) => l.n).join(' '));
}
fs.writeFileSync(path.join(folder, 'props_far.json'), JSON.stringify(far));
fs.writeFileSync(path.join(folder, 'props_far.dat'), Buffer.concat(out));
console.log('MB', ((at * 4) / 1e6).toFixed(1));
