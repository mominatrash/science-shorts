/**
 * One film on many computers at once. Every step can run on another machine; what it needs lies in the work folder.
 *
 *   node farm.mjs plan   scene work        the camera, the people, which light plates are needed: small files in work/film
 *   node farm.mjs light  scene work 0,3,7  traces these light plates           (work/film/L*.npz, .json)
 *   node farm.mjs points scene work 0,1,2  the light at these places where people stand   (work/film/Q*)
 *   node farm.mjs people scene work        only the acting has changed since the plan, or the camera by a hair: before `frames`
 *   node farm.mjs ready  scene work        after all light: the light people stand in      (work/film/around.json)
 *   node farm.mjs frames scene work 0-41   these pictures                      (work/frames)
 *
 * `film.mjs film` does the same on one computer. farm/README.md says how twenty machines share the work.
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { about, draw } from './film/actors.mjs';
import { flight, pace } from './film/camera.mjs';
import { plates, points, raster, survey } from './film/trace.mjs';
import { dress, KIT, PYTHON } from './setup.mjs';

const [step, scene, where, list = ''] = process.argv.slice(2),
  work = path.resolve(where),
  at = (...p) => path.join(work, ...p),
  read = (...p) => JSON.parse(fs.readFileSync(at(...p), 'utf8')),
  numbers = list
    .split(',')
    .filter(Boolean)
    .flatMap((q) => {
      const [a, b = a] = q.split('-').map(Number);
      return Array.from({ length: b - a + 1 }, (_, i) => a + i);
    });
if (!+process.env.SWIFTSHADER_THREADS) process.env.SWIFTSHADER_THREADS = '4';
process.env.SWIFTSHADER_SUSTAINED_THREADS ??= '4';
const env = (threads) => ({ stdio: 'inherit', env: { ...process.env, OMP_NUM_THREADS: String(threads), PYTHONDONTWRITEBYTECODE: '1' } });
const compose = (args, threads = 4) => execFileSync(PYTHON, [path.join(KIT, 'film/compose.py'), work, ...args.map(String)], env(threads));
const began = Date.now(),
  say = (s) => console.log(`[${((Date.now() - began) / 60000).toFixed(1)} min] ${scene}: ${s}`);

async function bundle() {
  const folder = path.join(KIT, 'scenes', scene),
    common = { bundle: true, logLevel: 'error', nodePaths: [path.join(KIT, 'node_modules')], alias: { '@scene': folder } };
  for (const d of ['film', 'frames', 'still']) fs.mkdirSync(at(d), { recursive: true });
  dress(work, scene);
  await build({ ...common, format: 'esm', entryPoints: [path.join(KIT, 'engine/render.js')], outfile: at('pub/scene.bundle.js') });
  await build({ ...common, entryPoints: [path.join(KIT, 'film/actors.js')], outfile: at('pub/actors.bundle.js') });
}
await bundle();
const steps = {
  async plan() {
    const { KEYS, KICKS, FEEL } = await import(pathToFileURL(path.join(KIT, 'scenes', scene, 'camera.mjs')).href),
      { fps, seconds } = read('scene.json').film,
      cams = flight(KEYS, seconds, fps, { kicks: KICKS, ...FEEL }),
      people = await about(work),
      p = pace(cams, fps);
    if (people.frames !== cams.length) throw new Error(`acting.ts makes ${people.frames} frames, scene.json ${cams.length}`);
    fs.writeFileSync(at('film/cams.json'), JSON.stringify(cams));
    say(`${cams.length} frames; the picture moves ${p.median.toFixed(0)}% of its width a second, still ${(100 * p.still).toFixed(0)}% of the time`);
    compose(['sizes']);
    compose(['sky']);
    compose(['places']);
    await survey(
      work,
      cams.map((_, i) => i).filter((i) => i % 3 === 0),
    );
    say('the camera has been everywhere, small');
    compose(['choose']);
    for (const d of ['low', 'now']) fs.rmSync(at(d), { recursive: true, force: true });
    say(`${read('film/plates.json').length} light plates, ${read('film/points.json').length} places`);
  },
  async light() {
    await plates(work, numbers);
    compose(['light']);
    for (const i of numbers) for (const e of ['hdr', 'alb', 'nrm']) fs.rmSync(at('film', `L${i}.${e}`), { force: true });
    say('light plates ready');
  },
  async points() {
    await points(work, numbers);
    say('places ready');
  },
  /** the acting has changed, the light has not: where people are now, how large they are drawn. The camera may differ by a hair from
   *  the one the light was made for (no shake any more, a softer turn): the light plates reach a little beyond every picture */
  async people() {
    const { KEYS, KICKS, FEEL } = await import(pathToFileURL(path.join(KIT, 'scenes', scene, 'camera.mjs')).href),
      { fps, seconds } = read('scene.json').film,
      planned = read('film/cams.json'),
      cams = flight(KEYS, seconds, fps, { kicks: KICKS, ...FEEL }),
      way = (c) => c.look.map((x, i) => x - c.eye[i]),
      far = Math.max(
        ...cams.map((c, f) => {
          const p = planned[f] ?? { eye: [0, 1e3, 0], look: [0, 0, 0], roll: 0 },
            [a, b] = [way(c), way(p)],
            cos = a.reduce((s, x, i) => s + x * b[i], 0) / Math.hypot(...a) / Math.hypot(...b),
            turn = (Math.acos(Math.min(1, cos)) * 180) / Math.PI,
            step = Math.hypot(...c.eye.map((x, i) => x - p.eye[i]));
          return Math.max(turn / 1.6, step / 0.06, Math.abs(c.roll - p.roll) / 1.5, Math.abs(c.fov - p.fov) / 1.5);
        }),
      );
    if (cams.length !== planned.length || far > 1) throw new Error('the camera goes another way than in the plan: plan and light have to be made again');
    fs.writeFileSync(at('film/cams.json'), JSON.stringify(cams));
    const n = (await about(work)).frames;
    if (n !== cams.length) throw new Error(`acting.ts makes ${n} frames, the plan has ${cams.length}`);
    compose(['sizes']);
    say('people as they act now');
  },
  async ready() {
    compose(['around']);
  },
  async frames() {
    const ids = numbers.filter((i) => i < read('film/cams.json').length); // a list of takes may be longer than its last take
    const missing = () => ids.filter((i) => !fs.existsSync(at('frames', String(i).padStart(4, '0') + '.png')));
    for (const f of fs.readdirSync(at('frames'))) if (!/^\d+\.png$/.test(f)) fs.rmSync(at('frames', f));
    await draw(work, ids);
    say('people drawn');
    const crew = [0, 1].map(() => {
      const p = spawn(PYTHON, [path.join(KIT, 'film/compose.py'), work, 'frames', ids.join(','), '--wait', '--tidy'], env(2));
      return { p, done: new Promise((ok, no) => p.on('exit', (c) => (c === 0 ? ok() : no(new Error('a worker stopped: see above'))))) };
    });
    try {
      await Promise.all([raster(work, ids), ...crew.map((c) => c.done)]);
    } catch (e) {
      crew.forEach((c) => c.p.kill());
      throw e;
    }
    if (missing().length) throw new Error('frames missing: ' + missing().slice(0, 10));
    say(`${ids.length} frames`);
  },
};
await steps[step]();
