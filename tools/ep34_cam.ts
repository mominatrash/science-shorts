// camera numbers for ep34 (cartoon-shorts-kit camera_and_cuts.md §1-2, §5): lens range, roll, still time, speed, loop
import {camAt, BRIDGE_DUR} from '../studio/src/BridgeEpisode';
const N = Math.floor(BRIDGE_DUR * 30);
const C = Array.from({length: N}, (_, f) => camAt(f / 30));
let still = 0, maxRoll = 0, fmin = 1e9, fmax = 0, under70 = 0;
const dir = (c: any) => { const d = [c.tx - c.x, c.ty - c.y, c.tz - c.z]; const l = Math.hypot(...d); return d.map((v) => v / l); };
for (let f = 1; f < N; f++) {
  const a = C[f - 1], b = C[f];
  const mv = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), da = dir(a), db = dir(b);
  const turn = Math.acos(Math.min(1, da[0] * db[0] + da[1] * db[1] + da[2] * db[2])) * 180 / Math.PI;
  if (mv < 0.002 && turn < 0.02 && Math.abs(b.fov - a.fov) < 0.01) still++;
}
for (const c of C) { maxRoll = Math.max(maxRoll, Math.abs(c.roll ?? 0) * 180 / Math.PI); fmin = Math.min(fmin, c.fov); fmax = Math.max(fmax, c.fov); if (c.fov < 70) under70++; }
const a = C[0], z = C[N - 1];
console.log(`frames ${N}  still ${(100 * still / N).toFixed(1)} % (target <= 8)  roll max ${maxRoll.toFixed(1)} deg (<= 18)  fov ${fmin.toFixed(1)}-${fmax.toFixed(1)} (70-113), under 70: ${under70} f`);
console.log(`loop: first cam ${[a.x, a.y, a.z, a.fov].map((v) => v.toFixed(2))}  last ${[z.x, z.y, z.z, z.fov].map((v) => v.toFixed(2))}`);
