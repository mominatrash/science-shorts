/** node film/steps.mjs <out.json> <take:start:seconds> ... — when every foot comes down, from the acting itself, for the sound */
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

globalThis.Image ??= class {}; // drawings that load a picture are not drawn here

const [out, ...takes] = process.argv.slice(2),
  here = path.resolve(import.meta.dirname, '..'),
  list = [];
for (const q of takes) {
  const [take, t0, len] = q.split(':'),
    file = path.join(here, `.steps_${take}.mjs`);
  await build({ bundle: true, format: 'esm', logLevel: 'error', outfile: file, stdin: { contents: `export { act } from './scenes/${take}/acting'; export { CAST } from './scenes/${take}/actors';`, resolveDir: here, loader: 'ts' } });
  const { act, CAST } = await import(file);
  fs.unlinkSync(file);
  CAST.forEach((a, i) => {
    let was = null;
    for (let f = 0; f <= len * 60; f++) {
      const n = act(i, f / 60),
        P = n.pose;
      if (!P?.footR || !n.at || n.at[1] < -10) {
        was = null;
        continue;
      }
      const up = [P.footR[1], P.footL[1]],
        // a foot that has just come down from the air, while he goes somewhere
        v = was ? Math.hypot(n.at[0] - was.at[0], n.at[2] - was.at[2]) * 60 : 0;
      up.forEach((y, s) => was && v > 0.25 && was.top[s] > 0.05 && y < 0.02 && (list.push({ take, who: i, t: +(+t0 + f / 60).toFixed(3), at: n.at.map((v) => +v.toFixed(2)), speed: +v.toFixed(2) }), (was.top[s] = 0)));
      was = { at: [...n.at], top: up.map((y, s) => (y < 0.02 ? 0 : Math.max(y, was?.top[s] ?? 0))) };
    }
  });
}
list.sort((a, b) => a.t - b.t);
fs.writeFileSync(out, JSON.stringify(list));
console.log(list.length + ' steps');
