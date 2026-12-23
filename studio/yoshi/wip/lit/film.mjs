/**
 * The lit world, from code to video.
 *
 *   node film.mjs still            the 4K picture, path traced: look at it and approve it first
 *   node film.mjs people           a picture of every character in the kit
 *   node film.mjs new --scene mine  a scene of your own: a copy of the harbour in scenes/mine, to change
 *   node film.mjs acting           a sheet of everybody's acting, in seconds
 *   node film.mjs draft            the camera and the staging in plain light: every 15th frame, a few minutes
 *   node film.mjs film             the film: camera, people, light, frames, sound, video, check
 *   node film.mjs short out.mp4 a.mp4 b.mp4 --voice voice.wav --words words.json
 *                                  joins scenes to one short with voice and subtitles (more: film/short.py)
 *   node film.mjs clean            forgets the finished frames and the light (after a change in the scene)
 *
 * Options: --scene harbour   --work folder (default ./work)   --out film.mp4   --workers 2 (frames put together at once)
 * An interrupted film goes on where it stopped when the same command is given again.
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { about, draw, people, sheet } from './film/actors.mjs';
import { flight, pace } from './film/camera.mjs';
import { plates, points, raster, still } from './film/trace.mjs';
import { dress, KIT, PYTHON } from './setup.mjs';

const [command, ...rest] = process.argv.slice(2);
const option = (name, otherwise) => (rest.includes('--' + name) ? rest[rest.indexOf('--' + name) + 1] : otherwise);
const scene = option('scene', 'harbour'),
  work = path.resolve(option('work', path.join(KIT, 'work'))),
  out = path.resolve(option('out', scene + '.mp4')),
  workers = +option('workers', 2);
const at = (...p) => path.join(work, ...p),
  has = (...p) => fs.existsSync(at(...p)),
  read = (...p) => JSON.parse(fs.readFileSync(at(...p), 'utf8')),
  write = (v, ...p) => fs.writeFileSync(at(...p), JSON.stringify(v));

// the software renderer in the browser takes its number of threads from here
process.env.SWIFTSHADER_THREADS ??= '4';
process.env.SWIFTSHADER_SUSTAINED_THREADS ??= '4';

const python = (file, args = [], threads = 2) => [
  PYTHON,
  [path.join(KIT, file), ...args.map(String)],
  { stdio: 'inherit', env: { ...process.env, OMP_NUM_THREADS: String(threads), PYTHONDONTWRITEBYTECODE: '1' } },
];
const py = (...a) => execFileSync(...python(...a));
const compose = (step, args = [], threads = 2) => py('film/compose.py', [work, step, ...args], threads);
const began = Date.now(),
  say = (s) => console.log(`[${((Date.now() - began) / 60000).toFixed(1)} min] ${s}`);

/** the scene as one file for the browser */
async function bundle() {
  const folder = path.join(KIT, 'scenes', scene);
  if (!fs.existsSync(path.join(folder, 'scene.json'))) throw new Error(`there is no scene "${scene}" in scenes/`);
  if (!has('pub/tex/tyre_n.png')) throw new Error(`${work} is not prepared: run  node setup.mjs ${work}  first`);
  dress(work, scene);
  const common = { bundle: true, logLevel: 'error', nodePaths: [path.join(KIT, 'node_modules')], alias: { '@scene': folder } };
  await build({ ...common, format: 'esm', entryPoints: [path.join(KIT, 'engine/render.js')], outfile: at('pub/scene.bundle.js') });
  await build({ ...common, entryPoints: [path.join(KIT, 'film/actors.js')], outfile: at('pub/actors.bundle.js') });
}

/** camera path and people, for every frame */
async function plan() {
  const { KEYS, KICKS } = await import(pathToFileURL(path.join(KIT, 'scenes', scene, 'camera.mjs')).href),
    { fps, seconds } = read('scene.json').film,
    cams = flight(KEYS, seconds, fps, { kicks: KICKS }),
    people = await about(work),
    p = pace(cams, fps);
  if (people.frames !== cams.length || people.fps !== fps)
    throw new Error(
      `acting.ts makes ${people.frames} frames at ${people.fps}, scene.json ${cams.length} at ${fps}: make them agree`,
    );
  write(cams, 'film/cams.json');
  say(
    `${cams.length} frames; the picture moves ${p.median.toFixed(0)}% of its width a second, still ${(100 * p.still).toFixed(0)}% of the time`,
  );
  compose('sizes');
  if (!has('film/sky.npz')) compose('sky', [], 4);
  return cams;
}

const steps = {
  async still() {
    await bundle();
    await about(work);
    say('path tracing the still (a quarter of an hour on four processor cores)');
    await still(work);
    py('film/still.py', [work], 4);
    compose('fit', [], 4);
    say('done: ' + at('still/still.png'));
  },

  async people() {
    await bundle();
    await people(work, at('people.png'));
    say('done: ' + at('people.png'));
  },

  async new() {
    const to = path.join(KIT, 'scenes', scene);
    if (!/^[a-z0-9_]+$/.test(scene)) throw new Error('a scene name has small letters, digits and _ only');
    if (fs.existsSync(to)) throw new Error(`scenes/${scene} is there already`);
    fs.cpSync(path.join(KIT, 'scenes/harbour'), to, { recursive: true });
    say(`scenes/${scene} is ready. Give it a work folder of its own:  node setup.mjs work_${scene}`);
    say(`then:  node film.mjs still --scene ${scene} --work work_${scene}`);
  },

  async acting() {
    await bundle();
    const { seconds } = read('scene.json').film,
      times = Array.from({ length: 16 }, (_, i) => +(((i + 0.5) * seconds) / 16).toFixed(2));
    await sheet(work, times, at('acting.png'));
    say('done: ' + at('acting.png'));
  },

  async draft() {
    await bundle();
    const ids = (await plan()).map((_, i) => i).filter((i) => i % 15 === 0);
    await draw(work);
    await raster(work, ids);
    compose('draft', [15]);
    say('done: ' + at('film/draft'));
  },

  async film() {
    if (!read('scene.json').light.points && !has('film/people.json')) throw new Error('make and approve the still first:  node film.mjs still');
    await bundle();
    const ids = (await plan()).map((_, i) => i);
    say('drawing the people');
    await draw(work);
    say('raster pass, every third frame');
    await raster(
      work,
      ids.filter((i) => i % 3 === 0),
    );
    if (!has('film/plates.json')) compose('choose');
    say('the light, path traced');
    await plates(work);
    if (read('scene.json').light.points) {
      compose('places');
      await points(work);
      compose('around');
    }
    compose('light', [], 4);
    say('all frames');
    for (const f of fs.readdirSync(at('frames'))) if (!/^\d+\.png$/.test(f)) fs.rmSync(at('frames', f));
    const crew = Array.from({ length: workers }, () => {
      const p = spawn(
        ...python('film/compose.py', [work, 'frames', 'all', '--wait'], 1).map((a, i) =>
          i === 2 ? { ...a, stdio: ['ignore', 'ignore', 'inherit'] } : a,
        ),
      );
      return {
        p,
        done: new Promise((ok, no) => p.on('exit', (c) => (c === 0 ? ok() : no(new Error('a worker stopped: see above'))))),
      };
    });
    const watch = setInterval(
      () => say(`${fs.readdirSync(at('frames')).filter((f) => /^\d+\.png$/.test(f)).length} of ${ids.length} frames`),
      60000,
    );
    try {
      await Promise.all([raster(work, ids), ...crew.map((c) => c.done)]);
    } catch (e) {
      crew.forEach((c) => c.p.kill());
      throw e;
    } finally {
      clearInterval(watch);
    }
    const missing = ids.filter((i) => !has('frames', String(i).padStart(4, '0') + '.png'));
    if (missing.length) throw new Error(`frames missing: ${missing.slice(0, 10)}; give the command again`);
    encode();
  },

  async encode() {
    encode();
  },

  async short() {
    py('film/short.py', rest, 4);
  },

  async clean() {
    for (const d of ['film', 'frames']) {
      fs.rmSync(at(d), { recursive: true, force: true });
      fs.mkdirSync(at(d), { recursive: true });
    }
  },
};

/** sound, the master video, a small one for a phone, and the quality gate */
function encode() {
  py(path.join('scenes', scene, 'sound.py'), [at('mix.wav')]);
  const { fps } = read('scene.json').film,
    small = out.replace(/\.mp4$/, '') + '_phone.mp4',
    loud =
      'acompressor=threshold=-26dB:ratio=3:attack=15:release=250:makeup=7dB,volume=6dB,alimiter=limit=0.75:level=disabled:release=120';
  const video = (to, ...quality) =>
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-framerate',
        fps,
        '-i',
        at('frames/%04d.png'),
        '-i',
        at('mix.wav'),
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        ...quality,
        '-pix_fmt',
        'yuv420p',
        '-af',
        loud,
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-shortest',
        '-movflags',
        '+faststart',
        to,
      ].map(String),
      { stdio: 'inherit' },
    );
  video(out, '-crf', 15);
  video(small, '-b:v', '8400k', '-maxrate', '12M', '-bufsize', '12M', '-profile:v', 'high');
  say(`videos: ${out} and ${small}`);
  py('../checkers/quality_floor.py', [out, '--sheet', at('check.jpg')]);
}

if (!steps[command]) {
  console.log(
    fs
      .readFileSync(path.join(KIT, 'film.mjs'), 'utf8')
      .split('*/')[0]
      .replace(/^\/\*\*\n|^ \* ?/gm, ''),
  );
  process.exit(command ? 1 : 0);
}
try {
  await steps[command]();
} catch (e) {
  console.error('\n' + (e.message ?? e));
  process.exit(1);
}
