/**
 * Prepares a work folder for a scene: programs, model, fonts, textures, sky.
 *   node setup.mjs [work folder]        default: ./work
 * Takes about five minutes the first time; run it again at any time, finished parts are kept.
 * Needs Node 20 or newer, Python 3.12 or 3.13 and ffmpeg.
 *   LIT_ASSETS=folder   take downloads from this folder first (by file name), for machines without internet
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const KIT = path.dirname(fileURLToPath(import.meta.url));
const say = (s) => console.log('[setup] ' + s);
const run = (cmd, args, o = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...o });
const stop = (s) => {
  console.error('[setup] ' + s);
  process.exit(1);
};

/** the Python inside the kit's own environment */
export const PYTHON = path.join(KIT, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');

async function programs() {
  if (+process.versions.node.split('.')[0] < 20) stop(`Node ${process.versions.node} is too old: install Node 20 or newer`);
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  } catch {
    stop('ffmpeg is missing. Windows: winget install ffmpeg. macOS: brew install ffmpeg. Linux: apt install ffmpeg');
  }
  if (!fs.existsSync(path.join(KIT, 'node_modules/three-gpu-pathtracer'))) {
    say('three.js, path tracer, browser driver');
    run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['ci', '--no-audit', '--no-fund', '--silent'], {
      cwd: KIT,
      shell: process.platform === 'win32',
    });
  }
  const { chromium } = await import('playwright');
  if (!fs.existsSync(chromium.executablePath())) {
    say('Chromium (once, about 150 MB)');
    run(
      process.execPath,
      [path.join(KIT, 'node_modules/playwright/cli.js'), 'install', '--with-deps', 'chromium'].filter(
        (a) => a !== '--with-deps' || process.platform === 'linux',
      ),
    );
  }
  // small repairs in the path tracer: calmer lacquer, the first samples shuffled too, and every random number of a pixel
  // on its own (they all shared one offset, so a whole picture could get too much of one light and too little of another)
  const src = path.join(KIT, 'node_modules/three-gpu-pathtracer/src');
  for (const [file, before, after] of [
    [
      'shader/bsdf/bsdf_functions.glsl.js',
      'surf.clearcoat * schlickFresnel( clearcoatWo.z, 0.04 )',
      'surf.clearcoat * max( 0.6, schlickFresnel( clearcoatWo.z, 0.04 ) )',
    ],
    ['uniforms/stratified/StratifiedSampler.js', 'index = 0;', 'index = l;'],
    ['shader/rand/stratified.glsl.js', 'return fract( stratifiedSample + pixelSeed.r );', 'return fract( stratifiedSample + ownOffset( v ) );'],
    [
      'shader/rand/stratified.glsl.js',
      'vec4 pixelSeed = vec4( 0 );',
      `vec4 pixelSeed = vec4( 0 );
	vec4 ownOffset( int v ) {
		ivec4 k = ( ivec4( 0, 61, 127, 211 ) + v * 167 + int( sobolBounceIndex ) * 397 ) % 1021;
		return fract( pixelSeed.r * vec4( 2 * k + 1 ) );
	}`,    ],
  ]) {
    const f = path.join(src, file),
      s = fs.readFileSync(f, 'utf8');
    if (s.includes(after)) continue;
    if (s.split(before).length !== 2) stop(`three-gpu-pathtracer has changed (${file}): use the version in package.json`);
    fs.writeFileSync(f, s.replace(before, after));
  }
  if (!fs.existsSync(PYTHON)) {
    say('Python');
    const names =
      process.platform === 'win32'
        ? [['py', '-3.13'], ['py', '-3.12'], ['python']]
        : [['python3.13'], ['python3.12'], ['python3'], ['python']];
    const found = names.find(([p, ...a]) => {
      try {
        execFileSync(p, [...a, '-c', 'import sys, venv; assert (3, 12) <= sys.version_info < (3, 14)'], { stdio: 'ignore' });
        return true;
      } catch {
        return false;
      }
    });
    if (!found) stop('Python 3.12 or 3.13 is missing: https://www.python.org (Debian, Ubuntu: apt install python3-venv)');
    run(found[0], [...found.slice(1), '-m', 'venv', path.join(KIT, '.venv')]);
  }
  try {
    execFileSync(PYTHON, ['-c', 'import numpy,scipy,PIL,cv2,oidn,uharfbuzz'], { stdio: 'ignore' });
  } catch {
    run(PYTHON, ['-m', 'pip', 'install', '-q', '--disable-pip-version-check', '-r', path.join(KIT, 'requirements.txt')]);
  }
}

async function get(url, to, sha256) {
  const good = (b) => !sha256 || createHash('sha256').update(b).digest('hex') === sha256;
  if (fs.existsSync(to) && good(fs.readFileSync(to))) return;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  const local = process.env.LIT_ASSETS && path.join(process.env.LIT_ASSETS, path.basename(to));
  let bytes;
  if (local && fs.existsSync(local)) bytes = fs.readFileSync(local);
  else {
    say('download ' + path.basename(to));
    const r = await fetch(url).catch((e) => stop(`${url}: ${e.cause?.message ?? e.message}`));
    if (!r.ok) stop(`${url} answers ${r.status}`);
    bytes = Buffer.from(await r.arrayBuffer());
  }
  if (!good(bytes)) stop(`${path.basename(to)} is not the file the kit was made with`);
  fs.writeFileSync(to, bytes);
}

async function assets(work) {
  const a = JSON.parse(fs.readFileSync(path.join(KIT, 'textures/assets.json'), 'utf8'));
  for (const f of a.files) await get(f.url, path.join(work, f.to), f.sha256);
  for (const t of a.polyhaven.textures)
    for (const m of a.polyhaven.maps) {
      const f = `${t}_${m}_1k.jpg`;
      await get(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${t}/${f}`, path.join(work, 'pub/tex', f));
    }
}

/** the scene's own things: sign lettering, sky */
export function dress(work, scene) {
  const dir = path.join(KIT, 'scenes', scene),
    conf = path.join(work, 'scene.json'),
    now = fs.readFileSync(path.join(dir, 'scene.json'), 'utf8'),
    old = fs.existsSync(conf) ? JSON.parse(fs.readFileSync(conf, 'utf8')) : {},
    c = JSON.parse(now);
  fs.writeFileSync(conf, now);
  // ready-made objects: "props": "volcano" in scene.json takes them from scenes/volcano/objects (packed by textures/props.mjs)
  if (c.props) {
    const [from, to] = [path.join(KIT, 'scenes', c.props, 'objects'), path.join(work, 'pub/props')],
      list = path.join(from, 'props.json');
    if (!fs.existsSync(list)) throw new Error(`${conf}: no packed objects in ${from}`);
    if (!fs.existsSync(path.join(to, 'props.json')) || !fs.readFileSync(list).equals(fs.readFileSync(path.join(to, 'props.json')))) {
      fs.rmSync(to, { recursive: true, force: true });
      fs.cpSync(from, to, { recursive: true });
    }
  }
  const signs = path.join(dir, 'signs.json');
  if (fs.existsSync(signs)) run(PYTHON, [path.join(KIT, 'textures/letters.py'), work, signs]);
  const same = JSON.stringify([old.sun, old.exposure, old.skylight, old.sky]) === JSON.stringify([c.sun, c.exposure, c.skylight, c.sky]);
  if (!same || !fs.existsSync(path.join(work, 'pub/sky.hdr'))) {
    say('sky');
    run(PYTHON, [path.join(KIT, 'film/sky.py'), work]);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const work = path.resolve(process.argv[2] ?? path.join(KIT, 'work'));
  for (const d of ['pub/tex', 'still', 'film', 'frames', 'fonts']) fs.mkdirSync(path.join(work, d), { recursive: true });
  await programs();
  await assets(work);
  fs.writeFileSync(path.join(work, 'pub/scene.html'), '<body><script type="module" src="scene.bundle.js"></script></body>');
  say('textures (three minutes the first time)');
  run(PYTHON, [path.join(KIT, 'textures/paint.py'), work]);
  dress(work, 'harbour');
  say('ready: ' + work);
}
