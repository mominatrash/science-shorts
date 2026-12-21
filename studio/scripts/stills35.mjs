// node scripts/stills35.mjs "f1,f2,..." [scale] [caps]: ep35 stills one by one, so one frame that hangs or fails
// doesn't take the others with it. Bundles src/ep35.tsx once (public: out/ep35_public), renders TillyPick frame i = the
// i-th listed frame, a few at a time, each with its own time limit. Writes out/stills/TillyEpisode_NNNN.jpg.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {execSync} from 'node:child_process';
// PUSH=1: each still is committed to previews/ and pushed the moment it is done (one by one, in order of finishing)
let chain = Promise.resolve();
const push = (file) => { if (process.env.PUSH !== '1') return; chain = chain.then(() => { try {
  fs.mkdirSync('previews', {recursive: true}); fs.copyFileSync(file, path.join('previews', path.basename(file)));
  execSync(`git add --sparse previews && git commit -q -m "ep35 preview still ${path.basename(file)} [skip ci]"`, {stdio: 'ignore'});
  for (let k = 0; k < 12; k++) { try { execSync("git pull -q --rebase origin ep35-tilly && git push -q origin HEAD:ep35-tilly", {stdio: "ignore"}); break; } catch { execSync(`sleep ${2 + Math.floor(Math.random() * 6)}`); } }
} catch (e) { console.log('push failed', String(e).slice(0, 120)); } }); };
const [list, sc = '0.5', capsArg = 'false', kidArg = 'false'] = process.argv.slice(2);
const SUF = kidArg === 'true' ? '_kid' : '';
const frames = list.split(',').map(Number);
const inputProps = {frames, caps: capsArg === 'true', kid: kidArg === 'true'};
const serveUrl = await bundle({entryPoint: path.resolve('src/ep35.tsx'), publicDir: path.resolve('out/ep35_public')});
const chromiumOptions = {gl: 'swangle'};
const puppeteerInstance = await openBrowser('chrome', {chromiumOptions});
const composition = await selectComposition({serveUrl, id: 'TillyPick', inputProps, puppeteerInstance});
fs.mkdirSync('out/stills', {recursive: true});
let next = 0, bad = 0;
const one = async () => {
  while (next < frames.length) {
    const i = next++, n = frames[i], t0 = Date.now();
    try {
      await renderStill({composition, serveUrl, frame: i, inputProps, puppeteerInstance, imageFormat: 'jpeg', jpegQuality: 88, scale: Number(sc),
        timeoutInMilliseconds: 240000, output: `out/stills/TillyEpisode_${String(n).padStart(4, '0')}${SUF}.jpg`});
      console.log('OK', n, Date.now() - t0, 'ms');
      push(`out/stills/TillyEpisode_${String(n).padStart(4, '0')}${SUF}.jpg`);
    } catch (e) { bad++; console.log('FAIL', n, Date.now() - t0, 'ms', String(e).split('\n')[0].slice(0, 200)); }
  }
};
await Promise.all(Array.from({length: Math.max(1, Math.min(4, os.cpus().length))}, one));
await chain;
await puppeteerInstance.close({silent: true}).catch(() => {});
console.log(`done: ${frames.length - bad} ok, ${bad} failed`);
process.exit(0);
