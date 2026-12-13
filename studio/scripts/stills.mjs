// node scripts/stills.mjs <compId> f1,f2,...  -> out/stills/<comp>_<f>.jpg
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
const [id, list, ip] = process.argv.slice(2);
const inputProps = ip ? JSON.parse(ip) : {};
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const chromiumOptions = {gl: process.env.REMOTION_GL || 'angle'};
const browserExecutable = process.env.REMOTION_CHROME;
const composition = await selectComposition({serveUrl, id, chromiumOptions, browserExecutable, inputProps, inputProps});
fs.mkdirSync('out/stills', {recursive: true});
try {
  for (const f of list.split(',').map(Number)) {
    const t0 = Date.now();
    await renderStill({composition, serveUrl, frame: f, output: `out/stills/${id}_${String(f).padStart(4, '0')}.jpg`, imageFormat: 'jpeg', timeoutInMilliseconds: 120000, jpegQuality: 85, scale: Number(process.env.SCALE || 1), chromiumOptions, browserExecutable, inputProps,
      onBrowserLog: (l) => { if (!l.text.includes('THREE.Clock')) console.log('[browser]', l.type, l.text.slice(0, 300)); }});
    console.log('frame', f, Date.now() - t0, 'ms');
  }
} finally {
  // كل bundle نسخة كاملة من public (~436MB) بـTemp؛ بدون مسح بتتراكم وبتعبّي الديسك
  if (serveUrl.includes('remotion-webpack-bundle')) fs.rmSync(serveUrl, {recursive: true, force: true});
}
