/**
 * Fetches CC0 models from Poly Haven:   node get.mjs list.txt raw
 * list.txt is the packing list (see README.md); lines that name a .glb file of your own are left alone.
 */
import fs from 'node:fs';
import path from 'node:path';

const [list, raw] = process.argv.slice(2);
if (!raw) throw new Error('node get.mjs list.txt raw');
const get = async (url) => {
  for (let k = 0; k < 4; k++) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) return Buffer.from(await r.arrayBuffer());
    await new Promise((ok) => setTimeout(ok, 1000 * (k + 1)));
  }
  throw new Error('cannot get ' + url);
};
for (const line of fs.readFileSync(list, 'utf8').split('\n')) {
  const [name, , cell, file] = line.trim().split(/\s+/);
  if (!name || name[0] === '#' || file) continue;
  const folder = path.resolve(raw, name);
  if (fs.existsSync(path.join(folder, name + '.gltf'))) continue;
  try {
    const all = JSON.parse(await get('https://api.polyhaven.com/files/' + name)).gltf,
      { gltf } = all[+cell >= 2048 && all['2k'] ? '2k' : '1k'];
    // the .gltf itself comes last: its being there says the object is whole
    for (const [to, { url }] of [...Object.entries(gltf.include), [name + '.gltf', gltf]]) {
      const p = path.resolve(folder, to);
      if (!p.startsWith(folder + path.sep)) throw new Error('strange path ' + to);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, await get(url));
    }
    console.log('got', name);
  } catch (e) {
    console.log('NOT', name, e.message);
  }
}
