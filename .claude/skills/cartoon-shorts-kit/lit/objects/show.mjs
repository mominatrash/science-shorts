/**
 * A picture of every packed object, or of the parts of one:
 *     node show.mjs ../scenes/<name>/objects sheet.jpg            all objects
 *     node show.mjs ../scenes/<name>/objects sheet.jpg tug:*      each part of "tug", with its name
 * Look at the sheet before an object goes into the world: melted, dirty or badly cut ones are seen here, not in the film.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';
import sharp from 'sharp';
import { open } from '../film/browser.mjs';

const [from, out, ...names] = process.argv.slice(2),
  here = import.meta.dirname,
  work = fs.mkdtempSync(path.join(os.tmpdir(), 'objects-')),
  T = 220,
  N = 8;
if (!out) throw new Error('node show.mjs <objects folder> sheet.jpg [name | name:* | name:part]');
await build({ bundle: true, logLevel: 'error', format: 'esm', entryPoints: [path.join(here, 'show_page.js')], outfile: work + '/pub/p.js' });
fs.cpSync(from, work + '/pub/props', { recursive: true });
fs.writeFileSync(work + '/pub/p.html', '<body><script type="module" src="p.js"></script></body>');
const b = await open(work, 'p.html', work + '/out'),
  all = await b.page.evaluate(() => go()),
  todo = (names.length ? names : all.map((a) => a[0])).flatMap((n) => {
    const [k, s] = n.split(':');
    return s === '*' ? [...new Set(all.find((a) => a[0] === k)[1])].map((q) => [k, q]) : [[k, s]];
  }),
  im = [];
for (const [i, [k, s]] of todo.entries()) {
  const jpg = await b.page.evaluate(([k, s]) => shot(k, s), [k, s?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')]),
    left = (i % N) * T,
    top = Math.floor(i / N) * (T + 16),
    text = (s || k).slice(-34).replace(/[<&>]/g, ' ');
  im.push({ input: await sharp(Buffer.from(jpg, 'base64')).resize(T, T).toBuffer(), left, top });
  im.push({ input: Buffer.from(`<svg width="${T}" height="16"><text x="3" y="12" font-size="11" fill="#fff" font-family="sans-serif">${text}</text></svg>`), left, top: top + T });
}
await sharp({ create: { width: N * T, height: Math.ceil(todo.length / N) * (T + 16), channels: 3, background: '#223' } })
  .composite(im)
  .jpeg({ quality: 86 })
  .toFile(out);
await b.close();
fs.rmSync(work, { recursive: true, force: true });
console.log(todo.length, 'pictures ->', out);
