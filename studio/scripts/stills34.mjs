// node scripts/stills34.mjs "f1,f2,..." [scale] [caps]: ep34 stills one by one, so one frame that hangs or fails
// doesn't take the others with it. Bundles src/ep34.tsx once (public: out/ep34_public), renders BridgePick frame i = the
// i-th listed frame, a few at a time, each with its own time limit. Writes out/stills/BridgeEpisode_NNNN.jpg.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
const [list, sc = '0.5', capsArg = 'false'] = process.argv.slice(2);
const frames = list.split(',').map(Number);
const inputProps = {frames, caps: capsArg === 'true'};
const serveUrl = await bundle({entryPoint: path.resolve('src/ep34.tsx'), publicDir: path.resolve('out/ep34_public')});
const chromiumOptions = {gl: 'swangle'};
const puppeteerInstance = await openBrowser('chrome', {chromiumOptions});
const composition = await selectComposition({serveUrl, id: 'BridgePick', inputProps, puppeteerInstance});
fs.mkdirSync('out/stills', {recursive: true});
let next = 0, bad = 0;
const one = async () => {
  while (next < frames.length) {
    const i = next++, n = frames[i], t0 = Date.now();
    try {
      await renderStill({composition, serveUrl, frame: i, inputProps, puppeteerInstance, imageFormat: 'jpeg', jpegQuality: 88, scale: Number(sc),
        timeoutInMilliseconds: 240000, output: `out/stills/BridgeEpisode_${String(n).padStart(4, '0')}.jpg`});
      console.log('OK', n, Date.now() - t0, 'ms');
    } catch (e) { bad++; console.log('FAIL', n, Date.now() - t0, 'ms', String(e).split('\n')[0].slice(0, 200)); }
  }
};
await Promise.all(Array.from({length: Math.max(1, Math.min(4, os.cpus().length))}, one));
await puppeteerInstance.close({silent: true}).catch(() => {});
console.log(`done: ${frames.length - bad} ok, ${bad} failed`);
process.exit(0);
