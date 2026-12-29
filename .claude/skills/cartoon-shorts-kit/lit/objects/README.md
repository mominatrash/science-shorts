# Ready-made objects

Some things take days to build well and exist already: a compressor, nets, a tug, cars, tools. These programs bring them into a scene at the quality of the rest.

**Once:** `cd lit/objects && npm install` (after `node setup.mjs` in `lit/`).

1. **Choose.** Poly Haven (https://polyhaven.com/models, all CC0) first. Elsewhere take only **CC0** or **CC BY**; leave everything marked NonCommercial, NoAI, Editorial or "Standard". Read the licence on the object's own page on the day you take it, and write title, author, link and licence into `scenes/<name>/objects/CREDITS.md` at once. CC BY names go into the video's description.
2. **List.** `list.txt`, one object a line:
   ```
   # name               triangles  cell   file.glb  length  turn  leave out
   wooden_crate_01      3000       512
   tug                  60000      1024   tug.glb   14.0    180   ^(Plane|water)
   ```
   - *name*: Poly Haven's own name, or yours when a file follows;
   - *triangles*: how many may stay. Hero 40,000-60,000, middle 5,000-15,000, small or far 500-3,000;
   - *cell*: its share of a picture sheet in pixels (256, 512, 1024): 1024 only for what comes close;
   - *file.glb* in `raw/glb/`, its real *length* in metres, *turn* in degrees until its front looks along +z, and a pattern of parts or materials to *leave out*.
3. **Fetch and pack.** `node get.mjs list.txt raw`, then `node pack.mjs list.txt raw ../scenes/<name>/objects`.
   Then `node far.mjs ../scenes/<name>/objects`: coarser versions for things that stand far off. With `seenFrom(KEYS)` (`parts/props.js`, before the scene is built) each copy is only as fine as the nearest camera needs.
4. **Look.** `node show.mjs ../scenes/<name>/objects sheet.jpg`. Throw out what looks melted or dirty. `sheet.jpg tug:*` shows each part with its name.
5. **Use.** In `scene.json`: `"props": "<name>"`. In the scene:
   ```js
   const P = await props('props');
   P.put(B, 'wooden_crate_01', [x, y, z], [0, turn, 0], 1);
   P.put(B, 'tug', at, rot, 1, { not: /flag/, tint: { Hull: '#b8432e' } });
   ```

What we learned:
- **Scanned objects are fine from 5 m on and melt when they come close.** A hero is a clean model whose parts have names; give it new paint with `parts/worn.js`.
- The world has no instancing: every copy costs its triangles again. Keep the whole scene under about 4.5 million.
- `props.json` and `props.dat` belong together: always copy both, and pack once at the end, since every new pack is a large file in your repository.
