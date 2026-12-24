/** What runs through what: a person through a wall, a fir or another person, feet under the ground, the camera into a thing or a face. */
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { open } from './browser.mjs';

const KIT = path.resolve(import.meta.dirname, '..');

/** tests every `step`th frame; prints each clash once with its time, depth in metres and place; gives back how many */
export async function clash(work, scene, step = 6) {
  const cams = JSON.parse(fs.readFileSync(path.join(work, 'film/cams.json'), 'utf8')),
    c = JSON.parse(fs.readFileSync(path.join(work, 'scene.json'), 'utf8')),
    fps = c.film.fps;
  await build({
    bundle: true,
    logLevel: 'error',
    format: 'esm',
    nodePaths: [path.join(KIT, 'node_modules')],
    alias: { '@scene': path.join(KIT, 'scenes', scene) },
    entryPoints: [path.join(KIT, 'film/clash_page.js')],
    outfile: path.join(work, 'pub/clash.bundle.js'),
  });
  fs.writeFileSync(path.join(work, 'pub/clash.html'), '<body><script type="module" src="clash.bundle.js"></script></body>');
  const b = await open(work, 'clash.html', path.join(work, 'film')),
    all = new Map();
  try {
    const set = { ...c.set, hdr: 'sky.hdr', pud: c.puddles, cam: c.still.camera, eye: c.still.camera.eye, look: c.still.camera.look };
    await b.page.evaluate((o) => window.prepare(o), set);
    for (let f = 0; f < cams.length; f += step)
      for (const q of await b.page.evaluate(([cam, t]) => window.test(cam, t), [cams[f], f / fps])) {
        const g = all.get(q.what) ?? { ...q, times: [] };
        if (q.size > g.size) Object.assign(g, q);
        g.times.push(f / fps);
        all.set(q.what, g);
      }
  } finally {
    await b.close();
  }
  for (const g of all.values())
    console.log(`  ${g.times[0].toFixed(2)}-${g.times.at(-1).toFixed(2)} s  ${g.what}${g.deep ? `, ${g.deep.toFixed(3)} m deep` : ''}, at [${g.at.map((v) => v.toFixed(2)).join(', ')}]`);
  return all.size;
}
