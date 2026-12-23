# Path-traced car still (three.js)

**Start here:** `bash setup.sh` builds a working folder (`studio/out/lit`) with fixed versions, textures, sky and model; inside it `bash film.sh still` renders the 4K picture and `OUT=scene bash film.sh all` the moving scene, both videos and the quality check. What it is measured against and how to make a new video from it: `.claude/skills/cartoon-shorts-kit/references/lit_film.md`. The steps below explain the parts.

Renders a 4K studio photograph of a car with three.js 0.170, three-gpu-pathtracer 0.0.23 and three-mesh-bvh 0.7.8 on the CPU (SwiftShader), then denoises and grades it.

1. `npm i three@0.170 three-gpu-pathtracer@0.0.23 three-mesh-bvh@0.7.8 esbuild playwright`
2. Fill `pub/`: `ferrari.glb` (three.js repo, `examples/models/gltf/`), `draco/` (from `three/examples/jsm/libs/draco/gltf`), and `tex/` with the `concrete_wall_008` maps from `../public/ep34_bridge/ph/`.
3. `python tex.py` (set `F` at its top to the bold TTF used for the tyre lettering) writes the procedural textures (floor, paint flakes, leather, carbon, tyre lettering).
4. In `three-gpu-pathtracer/src/shader/bsdf/bsdf_functions.glsl.js`, change `clearcoatWeight` to `surf.clearcoat * max( 0.6, schlickFresnel( clearcoatWo.z, 0.04 ) )`: far less noise in the lacquer.
5. `esbuild scene.js --bundle --format=esm --outfile=pub/scene.bundle.js`, with a `pub/scene.html` that loads it as a module.
6. `node run.cjs final.json out/final 6500`, then `python develop.py out/final .45 --aces 1.12` (needs `pip install oidn==0.2.1 scipy pillow`).

Car model: Ferrari 458 by vicent091036, as shipped with the three.js car example. The model file is not kept here. Everything else (materials, tyres, drilled discs, calipers, hall, lights) is built in `scene.js`.

## In parts, and in an episode

- The sampler works in rounds of 64: stop at 64 samples (or a multiple), otherwise light differs between parts. To use every core, render four quarters (`crop: [cx, cy, 0.5]`, 1920x1080 each) into `out/q0`..`out/q3`, then `python stitch.py` joins them into `out/full` and `python develop.py out/full .45 --aces 1.12 --paint .9` finishes it (`--paint` evens out the lacquer, whose flakes are finer than 64 samples can resolve).
- `bake.js` + `bake.cjs` write the finished car as `car.bin` / `car.json`. Put both in `../out/car_public/` with `fonts/Cairo-Google.ttf`. Bake with the same settings as the photo.
- The photo itself goes into the episode world, unretouched (`src/CarShot.tsx`, `compose.py`). The world is filmed from where the photo's camera stood, so the angle fits exactly; the baked car only gives the shadow and says who is in front, inside or behind.
  1. Reflection of the windscreen alone: `final.json` with `glassOnly: 1, w: 1344, h: 756, crop: [0.45, 0.31, 0.35], spp: 64` into `out/gl`, then `python develop.py out/gl .45 --aces 1.12 --raw`.
  2. Passes: `npx remotion still src/CarShot.tsx CarShot out/car/p_world.png --public-dir=out/car_public --props='{"pass":"world"}' --scale=2 --gl=swangle`, the same for `bare`, `car` and `glass`, and composition `Title` into `p_title.png`.
  3. `python compose.py out/car/ferrari_4k.png out/gl/out.png out/car out/car/car_real_in_episode.png`. It prints the largest difference between the car's pixels and the photo: 0.
- A photo fits one angle. In a moving shot every frame of the car has to be path-traced along the same camera move.

## The car in a lit world (`street.js`, `house.js`)

One path-traced scene: car, granite setts, houses, quay, ship, sea and the painted people share one sun and one sky. Nothing is pasted.

1. Textures: `python stone_tex.py; python town_tex.py; python slate.py`. Skies: `python sky_painted.py 52 30 6.6 .7` (own painted sky) and `python sky_photo.py 52 30 6.6 .856` (photographed sky, its sun moved). The first two numbers are the sun's side and height.
   Sign letters: `python letters.py` (needs `uharfbuzz fonttools`, and the open fonts Lalezar and Aref Ruqaa from `@fontsource`) writes `pub/letters.json`.
2. Bundle `scene.js` with aliases for `three` and `react` (JSX automatic), then `node run_street.cjs street_painted.json out/b 3600` (or `street_photo.json`). `win: [x, y, w, h]` in a 1080x1920 frame renders one part of the picture at any size, for example the car alone with more samples.
3. `python develop.py out/b .7 --sky B --clean 1.0 --con .24 --hi .45` (`A` for the photographed sky). It denoises, puts the sky in at full resolution and adds the haze of distance.

In `three-gpu-pathtracer/src/uniforms/stratified/StratifiedSampler.js`, set `index = l` in `reset`, so that the first samples are shuffled too.

`fine: 1` and `ts: 2048` for the final picture (if the runner says the textures do not fit, take 1792), `fine: 2`, `ts: 1024` for tests. Run one render at a time: each takes 5 GB or more.
What the looks are measured against: `.claude/skills/cartoon-shorts-kit/references/lit_world_lessons.md`.

## The moving scene (`film/`)

The street, the car and the sun stand still, so their light is path-traced once from a few cameras and every frame looks it up. Per frame only the viewer's part is worked out: mirrors of lacquer and water, people, shadows, birds, sky.

1. `python film/path.py` writes the camera (`cams.json`) and prints how fast the picture moves; `src/carActing.ts` holds the acting.
2. `python film/comp.py sizes`, then `node film/toon.cjs sizes 0 1`: every person, every frame, as large as the screen needs.
3. `node film/light.cjs film.json out/film 14000`: a quick raster pass (colour, normal, depth). When it has every third frame, `python film/comp.py choose out/film/` picks the light cameras; the same process then traces them and rasters the other frames.
4. `python film/comp.py fit out/b2/ 2160 3840` takes the people's light from the finished still; `sky` bakes the sky once.
5. `python film/comp.py prepare out/film/` denoises the light; `python film/comp.py draft out/film/ 0:252:3` gives a rough motion preview in seconds; `python film/comp.py run out/film/ 0:252 wait` makes the frames (start two or three of them, they share the list).
6. `python film/sound.py`, then encode.
