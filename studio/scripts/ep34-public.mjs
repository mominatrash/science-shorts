// ep34 uses a small part of public/ (1.9 GB): hard-link just that into out/ep34_public, so a render doesn't copy the rest
import {existsSync, linkSync, mkdirSync, readdirSync, rmSync, statSync} from 'node:fs';
import {dirname, join} from 'node:path';
const root = join(import.meta.dirname, '..'), from = join(root, 'public'), to = join(root, 'out', 'ep34_public');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
rmSync(to, {recursive: true, force: true});
let n = 0, bytes = 0;
for (const dir of ['fonts', 'ep34_bridge', 'ep33_crumple/pbr', 'ep33_crumple/sfx']) {
  if (!existsSync(join(from, dir))) continue;
  for (const f of walk(join(from, dir))) { const d = join(to, f.slice(from.length)); mkdirSync(dirname(d), {recursive: true}); linkSync(f, d); n++; bytes += statSync(f).size; }
}
console.log(`ep34 public: ${n} files, ${(bytes / 1e6).toFixed(0)} MB`);
