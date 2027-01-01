/** The two passes that need the 3D scene: path tracing (the still, the light plates) and the quick raster pass of the frames. */
import fs from 'node:fs';
import path from 'node:path';
import { open } from './browser.mjs';

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const seconds = (t) => ((Date.now() - t) / 1000).toFixed(0) + ' s';

/** scene.json -> what the renderer wants to know */
function settings(c, more) {
  return { ...c.set, strata: 2, fg: 0.15, hdr: 'sky.hdr', pud: c.puddles, sun: 0, ...more };
}

/** samples until the count is reached, then saves the light */
async function trace(page, samples, name, tell) {
  const t = Date.now();
  let done = 0;
  for (;;) {
    const [n] = await page.evaluate(() => window.tile());
    if (tell && Math.floor(n + 1e-4) > done) console.log(`  sample ${(done = Math.floor(n + 1e-4))} of ${samples}, ${seconds(t)}`);
    if (n >= samples - 1e-4) break;
  }
  await page.evaluate((n) => window.dump(n), name);
}

/** where the sun reaches, seen from the sun */
async function sunmap(page, c, out) {
  const [a, e] = [c.sun.azimuth, c.sun.elevation].map((v) => (v * Math.PI) / 180),
    d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)],
    { half, centre } = c.shadows;
  const j = await page.evaluate(([d, h, q]) => window.sunmap('sun', d, 4096, h, q), [d, half, centre]);
  fs.writeFileSync(path.join(out, 'sun.json'), j);
}

/** the still: the picture to be approved before anything moves */
export async function still(work) {
  const c = read(path.join(work, 'scene.json')),
    s = c.still,
    out = path.join(work, 'still');
  const o = settings(c, { w: s.w, h: s.h, tx: 2, ty: 4, b: 5, ts: s.textures, fine: s.fine, cam: s.camera, at: s.at });
  const b = await open(work, 'scene.html', out);
  try {
    const t = Date.now();
    const [triangles] = await b.page.evaluate((o) => window.init(o), o);
    console.log(`  scene ready: ${(triangles / 1e6).toFixed(1)} million triangles, ${seconds(t)}`);
    const cam = await b.page.evaluate(() =>
      JSON.stringify({ p: window.C.projectionMatrixInverse.elements, m: window.C.matrixWorld.elements }),
    );
    fs.writeFileSync(path.join(out, 'cam.json'), cam);
    await b.page.evaluate(() => window.aux('aux'));
    if (c.shafts) await sunmap(b.page, c, out);
    await trace(b.page, s.samples, 'hdr', true);
  } finally {
    await b.close();
  }
}

/** the camera that stands farthest in decides how the floor is laid: the same for every picture of the film */
const lead = (work) => read(path.join(work, 'film/cams.json')).reduce((a, c) => (c.eye[2] < a.eye[2] ? c : a));
/** what travels is lit where it stands at the second light.home: 3.2, or [[from second, home], ...] when one thing takes another's place.
 *  The picture in which everything stands as it does for the light of picture f */
const home = (c, f = 0) => {
  const steps = Array.isArray(c.light.home) ? c.light.home : [[0, c.light.home ?? 0]];
  return Math.floor(steps.filter(([from], i) => !i || from * c.film.fps <= f + 1e-6).at(-1)[1] * c.film.fps + 0.5);
};
/** the lamps of every frame that burn: [file for what they see, where] */
export function lampsOf(work) {
  const { glows } = read(path.join(work, 'film/actors.json'));
  return glows?.map((row, f) => row.map((q, i) => [`${f}.g${i}`, q.slice(0, 3), Math.max(...q.slice(3))]).filter((q) => q[2] > 0)) ?? null;
}
const filmSettings = (c, cams, more) =>
  settings(c, { steady: c.light.steady, w: c.film.w, h: c.film.h, tx: 1, ty: 1, b: 4, ts: c.light.textures, fine: 2, nocast: 1, bare: 1, cams, ...more });

/**
 * the quick pass; the browser starts afresh now and then because it keeps the memory of what it has sent
 * ready(i): this picture is finished and its files are tidied away; plain: without what the lamps see
 */
export async function raster(work, ids, note = () => {}, { folder = 'film', part = 1, plain = false, real = false, ready = (i) => part === 1 && fs.existsSync(path.join(work, 'frames', String(i).padStart(4, '0') + '.png')) } = {}) {
  const c = read(path.join(work, 'scene.json')),
    out = path.join(work, folder),
    cams = read(path.join(work, 'film/cams.json')),
    [w, h] = [c.film.w / part, c.film.h / part],
    lamps = part === 1 && !plain ? lampsOf(work) : null, // a small picture is for choosing the light plates only
    all = read(path.join(work, 'film/actors.json')).rides,
    away = (q) => Object.fromEntries(Object.keys(q).map((k) => [k, [0, -900, 0, 0, 0, 0]])),
    rides = part === 1 || real ? all : all?.map((q, f) => (c.light.away && f >= c.light.away * c.film.fps ? away(q) : all[home(c, f)])),
    size = w * h * 8,
    good = (i) =>
      ready(i) ||
      ['a8', 'json'].every((e) => fs.existsSync(`${out}/${i}.${e}`)) &&
      fs.existsSync(`${out}/${i}.n16`) &&
      fs.statSync(`${out}/${i}.n16`).size === size;
  for (let tries = 0; ;) {
    const need = ids.filter((i) => !good(i)).slice(0, 54);
    if (!need.length) return;
    const b = await open(work, 'scene.html', out);
    try {
      await b.page.evaluate((o) => window.init(o), filmSettings(c, cams, { noPT: 1, w, h, lamps, rides, level: c.planar && part === 1 ? c.water : undefined, lead: lead(work) }));
      if (part === 1 && !fs.existsSync(path.join(out, 'sun.json'))) await sunmap(b.page, c, out);
      const keys = (c.set.keys ?? []).map(([at], i) => [`key${i}`, at]).filter(([n]) => part === 1 && !fs.existsSync(path.join(out, n)));
      if (keys.length) await b.page.evaluate((k) => window.depths(k), keys);
      for (let i = 0; i < need.length; i += 6) {
        await b.page.evaluate((ids) => window.fast(ids), need.slice(i, i + 6));
        note(ids.filter(good).length, ids.length);
      }
      tries = 0;
    } catch (e) {
      if (++tries > 3) throw e;
      console.log('  the browser stopped, once more:', String(e.message).split('\n')[0].slice(0, 120));
    } finally {
      await b.close();
    }
  }
}

/** small pictures for choosing the light plates: in `low` everything stands where its light is made, in `now`, if anything travels, as it is */
export async function survey(work, ids) {
  await raster(work, ids, undefined, { folder: 'low', part: 4 });
  if (travels(work)) await raster(work, ids, undefined, { folder: 'now', part: 4, real: true });
}
export const travels = (work) => {
  const c = read(path.join(work, 'scene.json')),
    { rides } = read(path.join(work, 'film/actors.json'));
  return !!rides?.some((q, f) => JSON.stringify(q) !== JSON.stringify(rides[home(c, f)]));
};

/** the light that arrives at every place in film/points.json, from all sides: six small pictures each */
export async function points(work, only = null) {
  const c = read(path.join(work, 'scene.json')),
    out = path.join(work, 'film'),
    places = read(path.join(out, 'points.json')),
    { rides } = read(path.join(out, 'actors.json')),
    size = 48,
    sides = [[1, 0, 0], [-1, 0, 0], [0, 1, 0.001], [0, -1, 0.001], [0, 0, 1], [0, 0, -1]],
    cams = places.flatMap((p) => sides.map((d) => ({ eye: p, look: p.map((v, k) => v + d[k]), fov: 90, roll: 0, aspect: 1 }))),
    missing = () => cams.map((_, i) => i).filter((i) => (!only || only.includes(Math.floor(i / 6))) && !(fs.existsSync(`${out}/Q${i}.hdr`) && fs.existsSync(`${out}/Q${i}.json`)));
  for (let tries = 0; missing().length;) {
    const b = await open(work, 'scene.html', out);
    try {
      await b.page.evaluate((o) => window.init(o), filmSettings(c, cams, { w: size, h: size, lead: lead(work), lies: cams.map(() => rides?.[home(c)]) }));
      const t = Date.now();
      for (const i of missing()) {
        fs.writeFileSync(`${out}/Q${i}.json`, await b.page.evaluate((i) => window.cam(i), i));
        await trace(b.page, c.light.around ?? 20, `Q${i}.hdr`);
        tries = 0;
      }
      console.log(`  light at ${places.length} places, ${seconds(t)}`);
    } catch (e) {
      if (++tries > 3) throw e;
      console.log('  the browser stopped, once more:', String(e.message).split('\n')[0].slice(0, 120));
    } finally {
      await b.close();
    }
  }
}

/** the light plates, path traced from the cameras in film/plates.json */
export async function plates(work, only = null) {
  const c = read(path.join(work, 'scene.json')),
    out = path.join(work, 'film'),
    list = read(path.join(out, 'plates.json')),
    { rides } = read(path.join(out, 'actors.json')),
    missing = () => list.map((_, i) => i).filter((i) => (!only || only.includes(i)) && !fs.existsSync(`${out}/L${i}.ok`)),
    order = (a, b) => !!list[a].gone - !!list[b].gone || home(c, list[a].f) - home(c, list[b].f);
  for (let tries = 0; missing().length;) {
    const b = await open(work, 'scene.html', out);
    try {
      await b.page.evaluate((o) => window.init(o), filmSettings(c, list, { w: c.light.w, h: c.light.h, lead: lead(work), lies: list.map((q) => rides?.[home(c, q.f)]), first: missing().sort(order)[0] }));
      for (const i of missing().sort(order)) {
        const t = Date.now();
        fs.writeFileSync(`${out}/L${i}.json`, await b.page.evaluate((i) => window.cam(i), i));
        await trace(b.page, list[i].spp ?? c.light.samples, `L${i}.hdr`);
        await b.page.evaluate((n) => window.aux(n), 'L' + i);
        fs.writeFileSync(`${out}/L${i}.ok`, '');
        console.log(`  light plate ${i + 1} of ${list.length}, ${seconds(t)}`);
        tries = 0;
      }
    } catch (e) {
      if (++tries > 3) throw e;
      console.log('  the browser stopped, once more:', String(e.message).split('\n')[0].slice(0, 120));
    } finally {
      await b.close();
    }
  }
}
