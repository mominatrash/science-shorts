// the molasses scene needs only its font and its sound: hard-link just that into out/mol_public
import {existsSync, linkSync, mkdirSync, readdirSync, rmSync} from 'node:fs';
import {join} from 'node:path';
const root = join(import.meta.dirname, '..'), from = join(root, 'public'), to = join(root, 'out', 'mol_public');
rmSync(to, {recursive: true, force: true});
for (const [d, keep] of [['fonts', /^Cairo-Google\.ttf$/], ['ep_molasses', /./]]) { if (!existsSync(join(from, d))) continue; mkdirSync(join(to, d), {recursive: true}); for (const f of readdirSync(join(from, d))) if (keep.test(f)) linkSync(join(from, d, f), join(to, d, f)); }
