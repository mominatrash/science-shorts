/** Draws every person of every frame, each as large as the picture needs it. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

async function stage(work) {
  const browser = await chromium.launch({ handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false }),
    page = await browser.newPage();
  page.on('pageerror', (e) => console.error('  page error:', e.message));
  await page.setContent('<body></body>');
  await page.addScriptTag({ path: path.join(work, 'pub/actors.bundle.js') });
  return { page, close: () => browser.close() };
}

export async function about(work) {
  const s = await stage(work),
    m = await s.page.evaluate(() => window.about());
  await s.close();
  fs.writeFileSync(path.join(work, 'film/actors.json'), JSON.stringify(m));
  return m;
}

/** a contact sheet of the acting */
export async function sheet(work, times, to) {
  const s = await stage(work);
  fs.writeFileSync(to, Buffer.from(await s.page.evaluate((t) => window.sheet(t), times), 'base64'));
  await s.close();
}

/** every head of the take, from all sides */
export async function heads(work, to) {
  const s = await stage(work);
  fs.writeFileSync(to, Buffer.from(await s.page.evaluate(() => window.heads()), 'base64'));
  await s.close();
}

/** every character of the kit */
export async function people(work, to) {
  const s = await stage(work);
  fs.writeFileSync(to, Buffer.from(await s.page.evaluate(() => window.people()), 'base64'));
  await s.close();
}

/** ids: only these frames; without it all of them; most: no drawing larger than so many pixels */
export async function draw(work, ids = null, hands = Math.min(4, os.cpus().length), most = Infinity) {
  const dir = path.join(work, 'film/cast'),
    sizes = JSON.parse(fs.readFileSync(path.join(work, 'film/sizes.json'), 'utf8'));
  fs.mkdirSync(dir, { recursive: true });
  const wanted = ids && new Set(ids),
    { place, actors } = JSON.parse(fs.readFileSync(path.join(work, 'film/actors.json'), 'utf8')),
    cams = JSON.parse(fs.readFileSync(path.join(work, 'film/cams.json'), 'utf8')),
    away = (i, f) => place[f]?.[i]?.[0][1] < -10 && !(actors[i].flat && place[f][i][2]); // he is not in this part of the scene (the lower edge of a pane far off lies as deep)
  const todo = sizes
    .flatMap((row, f) => (!wanted || wanted.has(f) ? row.map((n, i) => [i, f, Math.min(n, most)]) : []))
    .filter(([i, f]) => !away(i, f) && !fs.existsSync(`${dir}/${i}_${f}.png`));
  await Promise.all(
    Array.from({ length: hands }, async () => {
      const s = await stage(work);
      for (let e; (e = todo.shift());) {
        const to = `${dir}/${e[0]}_${e[1]}.png`;
        fs.writeFileSync(to + '.part', Buffer.from(await s.page.evaluate((e) => window.drawing(...e), [...e, cams[e[1]].eye]), 'base64'));
        fs.renameSync(to + '.part', to);
      }
      await s.close();
    }),
  );
}
