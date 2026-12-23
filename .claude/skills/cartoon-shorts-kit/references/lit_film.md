# The quality floor, and how to reach it

**The floor.** The owner approved the harbour scene (8.4 s, 1080x1920, 30 fps) and said: every video starts from this quality and never goes below it. So this is where a video starts, not something it grows into. Crops of it, pixels one to one, are in `quality_floor/`; its numbers are in `quality_floor/floor.json`.

What the floor is:
- **Light worked out by path tracing**: one sun and one sky for street, objects and people, bounce light in the shade, soft contact shadows, real mirrors in lacquer and water.
- **Built things, not pictures of things**: stones, shutters, boards, raised sign letters, lamps, trees, a ship on the horizon.
- **People in the measured manner** (`lit_world_lessons.md` 1-4), lit by the place they stand in, their ink sharp at every distance.
- **1080x1920 at 30 pictures a second**, no blur, no upscaling, master at crf 15.
- **Always moving**: the camera never rests, crashes in on faces and pulls back, a new expression on every close-up, everybody busy.

Not accepted as a final: a render of the older Remotion scenes (`examples/pirate_ship`, the bridge episode's look), a preview size blown up, or a still that looks better than the film made from it. The older kit stays useful for acting, timing, camera checks, voice, subtitles and quick motion drafts.

## From nothing to the approved film
```
bash studio/car_render/setup.sh            # working folder studio/out/lit: packages, model, textures, sky
cd studio/out/lit
bash film.sh still                         # the 4K picture; the user approves it before anything moves
OUT=scene bash film.sh all                 # camera, people, light, frames, sound, two videos, the check
```
`setup.sh` fixes the versions and makes the two repairs in the path tracer. `film.sh` starts the browser again when it runs out of memory. Run nothing else heavy beside it.

## A new video from the same quality
Change these, nothing else, and work in this order:

| What | Where |
|---|---|
| Who stands where, clothes, size, tilt | `studio/src/carCast.ts` (`CAST`) |
| What they do, faces, timing | `studio/src/carActing.ts` (`act(i, t)`, `LEN`) |
| The place: houses, ground, water, signs, things | `studio/car_render/street.js`, `house.js` |
| The hero object | the model loaded in `scene.js` |
| Sun, sky, puddles, paint, shade | `street_painted.json` for the still, the same keys in `film/film.json` |
| The camera, one line per key view | `K` in `film/path.py` |
| Sound cues | `film/sound.py` |
| Length | `LEN` in `carActing.ts`, `path.py` and `L` in `sound.py`: the same number |

`film/comp.py` also holds places that belong to this scene; move them with the set:
- `SUN` (same direction as the sky's), `PUD` and `WL` (the puddles and their level);
- the box round the car that may mirror (line beginning `pt=pt*`), and `C0` in `probes()`, a point just above the shiny object;
- `HONK` (the lamp flash) and `film/lamps.json` (written by `film/lamps.py`), `gulls`.
- Delete `film/light.json` when sun or sky changes: `film.sh still` fits the people's light anew.

Copy the files for a new scene under a new name instead of overwriting the harbour: it is the yardstick.

A video of 60 s is several such scenes. Every set needs its own light plates; shots in the same set share them. Say the cost before a long render: measure ten frames, multiply.

## Before the full render
1. `python film/comp.py draft` (through `film/py.sh`): the motion in seconds.
2. Six test frames spread over the scene: `bash film/py.sh run pt/out/film/ 9,57,123,...` prints `unseen`. Above 0.03, add a light plate at that frame.
3. Put a test frame beside the approved still, same crop, pixels one to one. The film must look like the still.

## The check, always, on the finished file
`python .claude/skills/cartoon-shorts-kit/checkers/quality_floor.py VIDEO --sheet sheet.jpg`
- It ends in `RESULT: PASS` or `FAIL`. A FAIL is not delivered: find the cause and render again. Never lower a limit to pass; only the owner changes the floor, and only upwards.
- It measures sharpness, detail, compression, brightness, movement and loudness. It cannot see drawing or taste, so look at the sheet too: approved crops above, the new video below.
- The limits were tried out: the approved film and its iPhone version pass; the same film upscaled from 720p, softened by 0.8 px or squeezed at crf 33 fails. The bridge episode's render fails on sharpness and compression too.

## Before publishing
Real makers' badges and models: check the model's licence and take the badges off.
