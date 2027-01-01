/**
 * The lit world, from code to video.
 *
 *   node film.mjs still            the 4K picture, path traced: look at it and approve it first
 *   node film.mjs people           a picture of every character in the kit
 *   node film.mjs new --scene mine  a scene of your own: a copy of the harbour in scenes/mine, to change;
 *                                  with --from camp a copy of the night camp: for rooms, nights and people who walk;
 *                                  with --look day or night the bolder look of lit/looks (references/frame_study.md)
 *   node film.mjs acting           a sheet of everybody's acting, in seconds
 *   node film.mjs heads            every head large: turned from side to side, and as it is in the take
 *   node film.mjs draft            the camera and the staging in plain light: every 15th frame, a few minutes; or --frames 0,30,90-95
 *   node film.mjs preview          the whole scene as a small silent film in plain light (540 x 960), a few minutes: rhythm and acting
 *   node film.mjs clash            what runs through what: people, things, camera (look at it before any final light)
 *   node film.mjs film             the film: camera, people, light, frames, sound, video, check
 *                                  with --frames 0,40-45,200 only these pictures, in the final light, to try something
 *   node film.mjs short out.mp4 a.mp4 b.mp4 --voice voice.wav --words words.json
 *                                  joins scenes to one short with voice and subtitles (more: film/short.py)
 *   node film.mjs cover out.png --picture frame.png --title "first line|second line" --by "@name"
 *   node film.mjs clean            forgets the finished frames and the light (after a change in the scene)
 *
 * Options: --scene harbour   --work folder (default ./work)   --out film.mp4   --workers 2 (frames put together at once)
 *          --step 6 (clash: every 6th frame)   --every 2 (preview: every 2nd picture)
 * An interrupted film goes on where it stopped when the same command is given again.
 */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { about, draw, heads, people, sheet } from './film/actors.mjs';
import { pace as stepPace, report } from './film/pace.mjs';
import { flight, pace } from './film/camera.mjs';
import { plates, points, raster, still, survey, travels } from './film/trace.mjs';
import { clash } from './film/clash.mjs';
import { cover } from './film/cover.mjs';
import { dress, KIT, PYTHON } from './setup.mjs';

const [command, ...rest] = process.argv.slice(2);
const option = (name, otherwise) => (rest.includes('--' + name) ? rest[rest.indexOf('--' + name) + 1] : otherwise);
const scene = option('scene', 'harbour'),
  main = path.resolve(option('work', path.join(KIT, 'work'))),
  work = command === 'preview' ? path.join(main, 'preview') : main,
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
  const { KEYS, KICKS, FEEL } = await import(pathToFileURL(path.join(KIT, 'scenes', scene, 'camera.mjs')).href),
    { fps, seconds } = read('scene.json').film,
    cams = flight(KEYS, seconds, fps, { kicks: KICKS, ...FEEL }),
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
  redraw();
  return cams;
}

/** drawings and finished frames of an earlier acting, cast or camera must not be used again */
function redraw() {
  const hash = createHash('sha256');
  for (const f of ['pub/actors.bundle.js', 'film/sizes.json']) hash.update(fs.readFileSync(at(f)));
  const now = hash.digest('hex'),
    file = at('film/cast/made_from');
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === now) return;
  const old = has('film/cast') && fs.readdirSync(at('film/cast')).length > 0;
  for (const d of ['film/cast', 'frames']) {
    fs.rmSync(at(d), { recursive: true, force: true });
    fs.mkdirSync(at(d), { recursive: true });
  }
  fs.writeFileSync(file, now);
  if (old) say('acting, people or camera have changed: they are drawn again');
}

/** "0,30,90-95" -> those of the pictures */
const these = (wish, ids) =>
  wish.split(',').flatMap((q) => {
    const [a, b = a] = q.split('-').map(Number);
    return ids.filter((i) => i >= a && i <= b);
  });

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
    const from = path.join(KIT, 'scenes', option('from', 'harbour'));
    if (!fs.existsSync(from)) throw new Error('there is no such scene to copy: ' + from);
    const look = option('look'), // looks/day.json, looks/night.json: its settings go over those of the copied scene
      preset = look && JSON.parse(fs.readFileSync(path.join(KIT, 'looks', look + '.json'), 'utf8'));
    fs.cpSync(from, to, { recursive: true });
    if (preset) {
      const file = path.join(to, 'scene.json'),
        c = JSON.parse(fs.readFileSync(file, 'utf8'));
      fs.writeFileSync(file, JSON.stringify({ ...c, ...preset, film: { ...c.film, ...preset.film } }, null, 1) + '\n');
    }
    say(`scenes/${scene} is ready. Give it a work folder of its own:  node setup.mjs work_${scene}`);
    say(`then:  node film.mjs still --scene ${scene} --work work_${scene}`);
  },

  async acting() {
    await bundle();
    const { seconds } = read('scene.json').film,
      times = Array.from({ length: 16 }, (_, i) => +(((i + 0.5) * seconds) / 16).toFixed(2));
    await sheet(work, times, at('acting.png'));
    const feet = await stepPace(scene);
    if (feet.length) say('steps:\n' + report(feet));
    say('done: ' + at('acting.png'));
  },

  async heads() {
    await bundle();
    await heads(work, at('heads.png'));
    say('done: ' + at('heads.png'));
  },

  async draft() {
    await bundle();
    const all = (await plan()).map((_, i) => i),
      wish = option('frames'),
      ids = wish ? these(wish, all) : all.filter((i) => i % 15 === 0);
    await draw(work, wish ? ids : null);
    for (const i of wish ? ids : []) for (const e of ['a8', 'json', 'n16', 'g3']) fs.rmSync(at(`film/${i}.${e}`), { force: true }); // asked for by number: the world may have changed since
    await raster(work, ids);
    compose('draft', [ids.join(',')]);
    say('done: ' + at('film/draft'));
  },

  async preview() {
    // a work folder of its own inside the real one, so that nothing of the film is touched; downloads and textures are shared
    if (!fs.existsSync(path.join(main, 'pub/tex'))) throw new Error(`${main} is not prepared: run  node setup.mjs ${main}  first`);
    fs.rmSync(at('film'), { recursive: true, force: true });
    for (const d of ['film/draft', 'frames', 'still', 'pub']) fs.mkdirSync(at(d), { recursive: true });
    const share = (from, to) => fs.existsSync(to) || !fs.existsSync(from) || fs.symlinkSync(from, to, 'junction');
    for (const d of ['pub/tex', 'pub/props', 'fonts']) share(path.join(main, d), at(d));
    for (const f of fs.readdirSync(path.join(main, 'pub'), { withFileTypes: true }))
      if (f.isFile() && !/^sky\.|\.bundle\.js$/.test(f.name)) fs.copyFileSync(path.join(main, 'pub', f.name), at('pub', f.name));
    await bundle();
    const c = read('scene.json'),
      every = +option('every', 2);
    write({ ...c, planar: false, film: { ...c.film, w: c.film.w / 2, h: c.film.h / 2 } }, 'scene.json');
    const ids = (await plan()).map((_, i) => i).filter((i) => i % every === 0),
      jpg = (i) => at('film/draft', String(i).padStart(4, '0') + '.jpg');
    say(`${ids.length} small pictures`);
    const crew = [0, 1].map((k) => spawn(...python('film/compose.py', [work, 'preview', ids.filter((_, n) => n % 2 === k).join(',')], 1)));
    process.on('exit', () => crew.forEach((p) => p.kill()));
    for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => process.exit(1)); // stopped by hand: the helpers stop too, or they would take the next run's pictures
    await Promise.all([
      draw(work, every === 1 ? null : ids, 2, 1280),
      raster(work, ids, undefined, { ready: (i) => fs.existsSync(jpg(i)), plain: true }),
      ...crew.map((p) => new Promise((ok, no) => p.on('exit', (n) => (n === 0 ? ok() : no(new Error('the preview stopped: see above')))))),
    ]);
    ids.forEach((i, n) => fs.renameSync(jpg(i), at('film/draft', `p${String(n).padStart(4, '0')}.jpg`)));
    const to = path.join(main, 'preview.mp4');
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', `${c.film.fps}/${every}`, '-i', at('film/draft/p%04d.jpg'), '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', to]);
    say('done: ' + to + '   its rhythm:  python ../checkers/camera_rhythm.py ' + to);
  },

  async clash() {
    await bundle();
    await plan();
    const found = await clash(work, scene, +option('step', 6));
    if (found) throw new Error(`${found} places to look at (see above)`);
    say('nothing runs into anything');
  },

  async cover() {
    const picture = option('picture'),
      title = option('title');
    if (!picture || !title || !rest[0] || rest[0].startsWith('--')) throw new Error('node film.mjs cover out.png --picture frame.png --title "first line|second line"');
    await cover({ out: path.resolve(rest[0]), picture: path.resolve(picture), title, by: option('by', ''), colour: option('colour', '#ff8a3d'), down: +option('down', 230), font: option('font', at('pub/Cairo.ttf')) });
    say('done: ' + rest[0]);
  },

  async film() {
    if (!read('scene.json').light.points && !has('film/people.json')) throw new Error('make and approve the still first:  node film.mjs still');
    await bundle();
    const ids = (await plan()).map((_, i) => i),
      wish = option('frames'),
      wanted = wish ? these(wish, ids) : ids;
    say('drawing the people');
    await draw(work, wish ? wanted : null);
    if (!has('film/plates.json')) {
      say('raster pass, every third frame');
      await (travels(work) ? survey : raster)(
        work,
        ids.filter((i) => i % 3 === 0),
      );
      compose('choose');
      for (const d of ['low', 'now']) fs.rmSync(at(d), { recursive: true, force: true });
    }
    say('the light, path traced');
    await plates(work);
    if (read('scene.json').light.points) {
      compose('places');
      await points(work);
      compose('around');
    }
    compose('light', [], 4);
    say(wish ? 'the wished frames' : 'all frames');
    for (const f of fs.readdirSync(at('frames'))) if (!/^\d+\.png$/.test(f)) fs.rmSync(at('frames', f));
    const crew = Array.from({ length: workers }, () => {
      const p = spawn(
        ...python('film/compose.py', [work, 'frames', wish ? wanted.join(',') : 'all', '--wait'], 1).map((a, i) =>
          i === 2 ? { ...a, stdio: ['ignore', 'ignore', 'inherit'] } : a,
        ),
      );
      return {
        p,
        done: new Promise((ok, no) => p.on('exit', (c) => (c === 0 ? ok() : no(new Error('a worker stopped: see above'))))),
      };
    });
    process.on('exit', () => crew.forEach((c) => c.p.kill())); // also when the browser or the disk breaks off
    for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => process.exit(1)); // stopped by hand: the helpers stop too, or they would take the next run's pictures
    const watch = setInterval(
      () => say(`${fs.readdirSync(at('frames')).filter((f) => /^\d+\.png$/.test(f)).length} of ${wanted.length} frames`),
      60000,
    );
    try {
      await Promise.all([raster(work, wanted), ...crew.map((c) => c.done)]);
    } catch (e) {
      crew.forEach((c) => c.p.kill());
      throw e;
    } finally {
      clearInterval(watch);
    }
    const missing = wanted.filter((i) => !has('frames', String(i).padStart(4, '0') + '.png'));
    if (missing.length) throw new Error(`frames missing: ${missing.slice(0, 10)}; give the command again`);
    if (wish) return say('done: ' + at('frames'));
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
