/** node film/pace.mjs <scene> — how long everybody's steps take. Legs that are too quick read as a machine: a walk has 9-13 frames to a step, a run 7-10 (at 30 fps) */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

globalThis.Image ??= class {}; // drawings that load a picture are not drawn here

const QUICK = 6.6; // frames of 1/30 s: nobody's legs are faster

export async function pace(scene) {
  const here = path.resolve(import.meta.dirname, '..'),
    file = path.join(here, `.pace_${scene}.mjs`);
  await build({ bundle: true, format: 'esm', logLevel: 'error', outfile: file, stdin: { contents: `export { act, LEN } from './scenes/${scene}/acting'; export { CAST } from './scenes/${scene}/actors';`, resolveDir: here, loader: 'ts' } });
  try {
    const { act, CAST, LEN } = await import(pathToFileURL(file).href),
      out = [];
    CAST.forEach((a, i) => {
      if (a.w.thing) return;
      const down = [];
      let top = [0, 0],
        way = 0,
        was = null;
      for (let f = 0; f <= LEN * 120; f++) {
        const n = act(i, f / 120),
          feet = [n.pose?.footR, n.pose?.footL];
        if (!feet[0] || !n.at || n.at[1] < -10) {
          was = null;
          continue;
        }
        const v = was ? Math.hypot(n.at[0] - was[0], n.at[2] - was[2]) * 120 : 0;
        way += v / 120;
        feet.forEach(([, y], s) => {
          if (y > 0.02) top[s] = Math.max(top[s], y);
          else {
            if (top[s] > 0.05 && v > 0.25) down.push(f / 120);
            top[s] = 0;
          }
        });
        was = [...n.at];
      }
      const gaps = down.slice(1).map((t, j) => (t - down[j]) * 30).filter((g) => g < 30).sort((p, q) => p - q);
      if (gaps.length) out.push({ who: i, frames: gaps[gaps.length >> 1], first: down[0], metres: way });
    });
    return out;
  } finally {
    fs.unlinkSync(file);
  }
}
export const report = (rows) => rows.map((r) => `  person ${r.who}: ${r.frames.toFixed(1)} frames to a step (${(r.frames / 30).toFixed(3)} s), one foot comes down at ${r.first.toFixed(3)} s${r.frames < QUICK ? '  <- too quick: he covers too much ground, shorten his way or give him more time' : ''}`).join('\n');
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const scene of process.argv.slice(2)) console.log(scene + '\n' + report(await pace(scene)));
