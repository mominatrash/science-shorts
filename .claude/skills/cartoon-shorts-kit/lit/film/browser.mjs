/** A page that runs the scene: a small server for the work folder, the browser, and a place for what the page sends back. */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

/**
 * Without a graphics card all cores draw, also on cloud machines that are set to one core (LIT_THREADS changes the number).
 * LIT_GPU=1 uses the computer's own graphics card, which is many times faster; without it everything is calculated on
 * the processor, slowly, but the same on every machine.
 */
const ARGS = process.env.LIT_GPU
  ? ['--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-watchdog']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'];
const TYPE = { '.html': 'text/html', '.js': 'text/javascript' };

/** opens pub/<page>; whatever the page posts to /save?name lands in the folder `out`, whole or not at all */
export async function open(work, page, out) {
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((q, r) => {
    const [where, sent = ''] = q.url.split('?');
    if (q.method === 'POST') {
      const [name, from, end] = sent.split('&'),
        to = path.join(out, path.basename(name)),
        w = fs.createWriteStream(to + '.part', { flags: +from ? 'a' : 'w' });
      q.pipe(w);
      w.on('finish', () => {
        if (end) fs.renameSync(to + '.part', to);
        r.end();
      });
      return;
    }
    fs.readFile(path.join(work, 'pub', path.normalize(decodeURIComponent(where))), (e, b) => {
      r.statusCode = e ? 404 : 200;
      r.setHeader('content-type', TYPE[path.extname(where)] ?? 'application/octet-stream');
      r.end(e ? undefined : b);
    });
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args: ARGS, env: { ...process.env, SWIFTSHADER_THREADS: process.env.LIT_THREADS ?? String(os.cpus().length) }, handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false }),
    p = await browser.newPage();
  p.setDefaultTimeout(0);
  p.on('console', (m) => {
    const t = m.text();
    if (/too large|INVALID_OPERATION/.test(t)) {
      console.error('The textures do not fit into memory: lower "textures" in scene.json.\n' + t.slice(0, 200));
      process.exit(3);
    }
    if (!/GL Driver|parallel_shader|INVALID_FRAMEBUFFER|favicon|404/.test(t)) console.log('  page:', t.slice(0, 600));
  });
  p.on('pageerror', (e) => console.error('  page error:', e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/${page}`);
  return {
    page: p,
    async close() {
      await browser.close().catch(() => {});
      server.close();
    },
  };
}
