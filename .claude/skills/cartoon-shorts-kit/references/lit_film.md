# The lit world: from code to a finished film

Read this before you plan a video. It says what the quality floor is, which commands make a film, and what to change for a new story. Everything is in `lit/`.

## 1. The quality floor
The harbour scene (`lit/scenes/harbour`, 8.4 s) is where every video starts. Crops of it, pixels one to one, are in `quality_floor/`, its numbers in `quality_floor/floor.json`. The floor means:
- **Light worked out by path tracing**: one sun and one sky for street, objects and people; bounce light in the shade, soft contact shadows, real mirrors in lacquer and water.
- **Built things, not pictures of things**: stones, shutters, boards, raised sign letters, lamps, trees, a ship on the horizon.
- **People in the kit's drawing** (`lit_world_lessons.md` 1-4), lit by the place they stand in, their ink sharp at every distance.
- **1080x1920 at 30 pictures a second**, no upscaling. Motion blur is off unless `film.shutter` in scene.json says otherwise (0.5 = a film camera).
- **Always moving**: the camera never rests, goes in on faces and pulls back; a new expression on every close-up; everybody busy.

Not accepted as a final: a render in the older Remotion look (`examples/pirate_ship`), a preview blown up, or a film that looks worse than its own still.

## 2. The commands
All in `lit/`. Setup once per work folder, then the rest in this order:

| Command | What you get | Time on 4 processor cores |
|---|---|---|
| `node setup.mjs` | programs, model, fonts, textures and sky in `lit/work/` | 5 min |
| `node film.mjs people` | `work/people.png`: every character in the kit | seconds |
| `node film.mjs still` | `work/still/still.png`, 2160x3840: **the user approves this picture before anything moves** | 10-15 min |
| `node film.mjs acting` | `work/acting.png`: every person at 16 moments | seconds |
| `node film.mjs heads` | `work/heads.png`: every head large, turned from side to side and as it is in the take | seconds |
| `node film.mjs clash` | **who runs into what**: feet under the floor, a person inside a thing or another person, the camera through somebody | 1 min |
| `node film.mjs draft` | `work/film/draft/`: every 15th frame in plain light, to judge camera and staging. `--frames 60-70,90` only those: for a hand, a splash, the order of steam and people | 3 min |
| `node film.mjs preview` | `work/preview.mp4`: the whole scene as a small silent film in plain light, every 2nd picture: rhythm, acting, joins. Measure it with `checkers/camera_rhythm.py` | 3-5 min |
| `node film.mjs film --frames 0,45,100-110` | only these pictures in the final light: **look at three to ten before the whole film** | 10 min |
| `node film.mjs film --out name.mp4` | the film with sound, a small copy for a phone, the quality check | about 1 hour for 8 s |
| `node film.mjs cover cover.png --picture still.png --title "one line\|two lines"` | the cover: a picture of the film and its title (`--by`, `--colour`, `--down`, `--font`) | seconds |

The order is fixed: `acting`, `clash`, `draft`, `preview`, a few `--frames`, then the film. Every fault found in the last step costs an hour, in the first a minute.

- Stopped half way? Give the same command again: finished parts are kept.
- After a change in the set, the light or the camera: `node film.mjs clean`, then `film`. After a change of acting or faces only: nothing, the program sees it and draws the people again.
- Run nothing else heavy beside it. 16 GB of memory is enough; with less, use `--workers 1`.
- Without a graphics card all cores work on the light. `LIT_THREADS=2` in front of the command leaves some for other work.
- `LIT_GPU=1` in front of the command uses the computer's graphics card and is much faster where the browser supports it. It has not been tested on every card: compare one still with and without it first.
- `LIT_ASSETS=folder` lets `setup.mjs` take downloads from a folder, for a machine without internet.

## 3. A new scene
`node film.mjs new --scene market` copies the harbour to `lit/scenes/market/`. Never change the harbour itself: it is the yardstick. `--from camp` copies the night camp instead: **take that one whenever people walk, or lamps and fire give the light** (section 3b). Then work in this order, and add `--scene market --work work_market` to every command:

| What | File in the scene folder |
|---|---|
| Who stands where, size, pose, face, what they hold | `actors.ts` (`CAST`) |
| What they do, second by second | `acting.ts` (`act(i, t)`, `LEN`) |
| The place: houses, water, things | `set.js` (from `lit/parts/`: `ground`, `houses`, `ship`, and `timber` for boards, beams, plank floors, chains) |
| Shop signs, Arabic or Latin | `signs.json` |
| The hero object | `car.js`: another `.glb` in `work/pub/`, its materials in `LOOK` |
| Sun, exposure, haze, puddles, lamps, birds | `scene.json` |
| The camera, one line per key view | `camera.mjs` (`KEYS`) |
| Sounds on their frame | `sound.py` |

`--look day` or `--look night` puts the bolder look of `lit/looks/` over the copy: heavier outlines, white heads, a little brighter, no motion blur (section 3c). The colours stay as calm as the harbour's. The light of the place still has to be set for it: turn `sun.azimuth` and `portrait.from` so that the sun stands behind the camera where people act.

`skylight` in `scene.json` (1.25 outdoors) is how much more light the sky gives than it shows: raise it to 2.5-3 for a room or a hall, or its shade goes black. A room also needs an opening: leave the side behind the camera open, and a skylight or a window in view.

Things in `scene.json` that belong to the place and must move with it:
- `mirror`: the box round the shiny object; only inside it lacquer mirrors the street;
- `probes`: five views from a point just above that object and one low over the puddle; they hold what is mirrored;
- `lamps`: when they flash and where they are; `shadows`: half the width and the centre of the area with sharp sun shadows; `ground`: the walkable part;
- `film.seconds` must equal `LEN` in `acting.ts`; the program says so if it does not.

### 3b. Two ways to light people
- **From the still (harbour):** people stay about where they stand; their light is read from the approved still. The still comes first.
- **Measured at places (camp, `light.points: true`):** the light is measured at every place where somebody stands on his way, so people can walk from the dark to the fire. No still is needed first; `still.at` says which second of the film the still shows. Every scene in which somebody walks, and every scene with a lamp or a fire, uses this way.

More things `scene.json` knows, all optional:

| Setting | What it does |
|---|---|
| `sun.colour`, `size` | colour and size of sun or moon |
| `sun.round` | how soft its shadows get with distance (moon: more) |
| `sun.shade`, `through` | how much people's shadows take away beside a fire (below 1: softer); how much sun window panes let through (0.82) |
| `sky: "night"` | stars and moon in place of the day sky |
| `skylight`, `warm`, `expose: [[picture, stops], ...]` | light from the sky; tint of the whole; the eye getting used to dark or bright |
| `walls: [{x: [a, b], y: [a, b], z: [a, b]}]` | round every boarded wall, a few cm thick: threads of light in its joints are taken off. **Give every closed room its walls** |
| `later: [{x, y, z, flat: "z"}]` | round marks that come one after another (scratches, tally marks on a wall): the light does not show those not made yet; `flat` is the axis the wall faces |
| `set.keys: [[at], [aim], radius, angle, [r, g, b]]` | soft lamps nobody sees, for faces. `false` after the colour: people throw no shadow in this one (somebody who lies under a blanket) |
| `portrait` | light for the faces in a dark scene, as a film crew sets it: `level` (how bright a figure gets at least: 0.8, or `[[second, level], …]` when the camera goes from a dark room to a fire), `key` (warm, from the side `from`), `fill` (cool, from `against`). Who already stands in good light gets none, so nobody glares. `from` is right, up, towards the camera: choose the side of a lamp that is in the picture |
| `planar`, `water` | a level water surface mirrored exactly |
| `sea: true`, `swell`, `deep` | the water is open sea at the height `water`: waves from 0.2 to 14 m that move with the time, reflections broken by them. `swell` 1 is a quiet harbour, `deep` the colour of the depth |
| `shafts: {amount, box}` | visible beams of light, only inside the box |
| `light.plates`, `samples` | at most so many light plates at first (more are added where a gap is left); how finely |
| `open: ["boat", ...]` | rides (by the first letters of their names) that come out of a hidden place: sun and sky are worked out for them |
| `light.home: 3.2` | the second at which things that travel stand still for the light plates (0 if nothing is said). Choose the middle of the time such a thing is large in the picture. `[[0, 2.3], [2.6, 3.0, 0.5], [6.06, 7.3]]`: from each second on another one, for a machine that drives on, or a thing that takes another's place. A third number is the seconds it takes to go over from one to the other: always give one (0.5) if the thing is in the picture then, or its light jumps |
| `light.steady: true` | a lamp or fire that always burns: its light is in the plates, only its flicker is added |

### 3c. The bolder look
All of it is optional; a scene without these keys looks like the harbour, pixel for pixel. Arms, legs and feet are the same in both.

| Setting | What it does |
|---|---|
| `look.bold` | heavier outline of body and head, head a little lower on the shoulders, clearer edge light |
| `look.white` | heads keep their own white, whatever the exposure of the place |
| `look.contrast`, `black`, `crisp` | how strong the S-curve is (0.24 is the harbour's); the level that becomes black; sharpening |
| `look.shade: [r, g, b, much]` | the colour dark parts lean to and how much: navy, about 0.2; more turns the picture violet |
| `look.hold`, `mid` | how far bright areas are held back (0.45 is the harbour's); lifts the middle tones (1.06 by night, 1.08 by day) |
| `look.edges` | no dark or bright stitches along the edge of near things |
| `portrait.white`, `portrait.steam` | how heads, and steam or spray, are lit: `level`, `shade` (0-1, how much of the turn from light to dark they show), `sides` (how much warm and cool side differ), `tint` (0-1, how much of the place's colour they take) |
| `haze` | `from` and `depth` in metres, `colour`: a soft grey-blue by day, dark navy by night |
| `air: {from, depth, most, colour}` | a little warm dust between people and what stands behind them |
| `open_level` | how light the inside of open vessels in `open` gets |
| `lava.veins`, `tint`, `cold`, `dull` | how much of the glow is taken off (0.6: only the hottest cracks are left); how far the colours run ahead of the cold (orange, dark red, black); how light cold rock is; how much of its paint it loses |

Things of the set say by themselves when they are there: `userData.show = [from, to]`, `grow`, `gone`, `rust`, `fresh` (seconds; examples in `parts/lights.js` and `parts/camp.js`). Flames and lamps that flicker are `glows(t)` in `acting.ts`.

Things that travel (a boat, a cart, a lift): build the thing round its own middle in a `THREE.Group`, give it `userData.ride = 'boat'`, call `ride(s, acting.rides(t))` in `scene.js` (after `moment`), and let `acting.ts` export `rides(t)` that returns `{ boat: [x, y, z, rx, ry, rz] }`. Whoever stands on it gets his place from the same function, so that he moves with the deck (`aboard` in the example `acting.ts` of a harbour scene is three lines). The light on it is the light where it stood at the second `light.home`: it may go on a few metres from there, not into another light. The plan (`farm.mjs plan`, or the beginning of `film`) says by name what strays, and in which pictures the light of more than 6 % would be guessed.

`act()` may return for a person: `at` (place), `flip` (turned round), `front` ([x, z], where the body faces), `before` (so many metres nearer to the camera when drawn; below 0: farther), `lift`, `squeeze`, `pose`, `face`, `held`.

A short of 60 s is several such scenes; shots in the same place share one. Join them with the voice and word-by-word subtitles (Latin or Arabic):
`node film.mjs short out.mp4 a.mp4 b.mp4 --voice voice.wav --words words.json --font Lalezar --fonts work/fonts --dissolve 9`
(`voice.wav` and `words.json` come from `audio/voice_prep.py`), then run the check on the result. `--together 2` puts two words on a card (three when they are short), `--cards cards.txt` takes the cards from a text with one card in each line, `--outline 5.5` makes the black edge of the letters thinner. Tell the user the cost before a long render: 8 s take about an hour on four cores.

## 4. The characters
`lit/people/cast.ts`: driver, fisherman, florist, policeman, merchant. `lit/people/cast_arab.ts`: Khalid (white robe, headcloth), the Sheikh (cloak), Noura (headscarf), Teta (grandmother), Abu Khalil (shopkeeper), the baker, the Effendi (tarboosh), the scholar (turban).
A new one is data: copy an entry, change colours, hair, beard, cap and clothes. **Never change the drawing itself** (`draw.ts`, `head.ts`): head outline, eyes, mouths, ink and shading are the style.
- Caps: `dome police beanie bowler top straw souwester scarf bun crop`, and `ghutra` (with or without `agal`) `hijab kufi tarboosh turban`; `beard`: `short`, `full`, `long`; `robe: true` for clothes to the ground.
- Uniforms in their real colours, so that the job is read at once: police navy with gold buttons and a silver star.
- Eyes: `lid open ring happy squeeze side`. Mouths: `line smirk smile grin laugh o O wobble chew teeth yum`; for speaking `say_m say_a say_e say_u say_f`, which `speech()` chooses.

## 5. How it works
Tracing every frame takes about 40 s a frame. But street, car and sun do not move, so their light is worked out once from some 20 cameras along the path ("light plates") and looked up for every frame. Per frame there is only a quick raster pass (3 s), and what depends on the viewer: the mirrors in lacquer and water, the people with their shadows and reflections, birds, sky. The people take their light from the finished still, which is why the still comes first.

| File | Does |
|---|---|
| `engine/render.js`, `film/trace.mjs` | the renderer in the browser, and the program that drives it |
| `film/camera.mjs`, `film/tour.mjs` | the camera's path; a take as a list of looks: rush, settle, creep |
| `film/actors.*` | drawing the people |
| `looks/` | the bolder look by day and by night, for `new --look` |
| `people/speak.ts` | mouths that say the words of the voice |
| `film/compose.py` with `light.py`, `sky.py`, `people.py`, `optics.py`, `grade.py` | puts the frames together |
| `film/still.py`, `film/sound.py` | develops the still; makes sounds from scratch |
| `film/blur.py` | motion blur of a moving camera (`film.shutter`) |
| `film/lamps.py`, `film/air.py` | light of flames and lamps on people; beams, haze, snow in the air |
| `film/clash.mjs`, `film/steps.mjs` | who runs into what; the second of every footstep, for the sound (`node film/steps.mjs steps.json camp:0:4` = scene, its start in the film, its length) |
| `people/moves.ts`, `play.ts`, `effects.ts` | walking, running, sitting; small acting helpers; irons, bowl, soup, drops, wind, splinters, fire, snow |
| `people/water.ts`, `puffs.ts` | jets of water with their splash, steam, the plume of a volcano or chimney; the soft puffs they are made of |
| `parts/lights.js`, `camp.js`, `winter.js` | lamps, rust over time; log, fire place, snow heaps; firs, snow |
| `farm.mjs`, `farm/` | the same work cut in pieces for many machines |
| `textures/` | paints the textures, letters the signs, lists the downloads with their licences |

## 6. The check, always, on the finished file
`python ../checkers/quality_floor.py VIDEO --sheet sheet.jpg` (the film command does it by itself).
- It ends in `RESULT: PASS` or `FAIL`. A FAIL is not delivered: find the cause and render again. Never lower a limit to pass.
- It measures sharpness, detail, compression, brightness, movement and loudness. It cannot see drawing or taste, so look at the sheet too: approved crops above, the new video below.
- **Night scenes:** the limits come from a film by day. A dark, plain sky has little detail and less light, so night shots fail `share of the frame with real detail`, `compression blocks` or `brightness` although nothing is wrong (`scenes/camp` does). Do not touch the limits: say which line fails and why, compare the picture with the camp, and let the owner decide.
- `python ../checkers/film_flaws.py VIDEO --cuts 627,846 --sheet flaws.jpg`: repeated pictures, cuts nobody planned (both fail), and a list of sudden changes with a sheet. Fast camera turns are in that list; so is everyone who vanishes for a moment. Look at every row.
- The limits were tried out: the approved film and its phone version pass; the same film upscaled from 720p, softened by 0.8 px or squeezed at crf 33 fails.
- Put a frame beside the still, same crop, pixels one to one. The film must look like the still.

## 7. If something goes wrong
| You see | Do this |
|---|---|
| `is not prepared: run node setup.mjs` | run setup for that work folder |
| `The textures do not fit into memory` | lower `textures` in `scene.json` (`still` or `light`) by a quarter |
| `the browser stopped, once more` | nothing: it goes on by itself; if it gives up, close other programs and repeat the command |
| `unseen` above 0.03 beside a frame | the camera shows a place no light plate saw: delete `work/film/plates.json` and render again |
| Water or lacquer shows no reflection | the object is outside the `mirror` box, or a probe stands inside something |
| A face glares while the others are fine | give that person `dim: 0.86` in `actors.ts`; leave the light alone |

## 7b. Many machines at once
A minute of film takes a computer with four cores a day and a half. `farm/README.md` shows how twenty GitHub machines do it in four to five hours, and in about twenty minutes when the light is finished and only acting or things in hands changed. Starting it can cost money or need a public repository: **the owner decides, not you.**
- After a fix in the drawing or in the engine, render **every** picture it touches again, not only the ones where the fault was seen. Old and new pictures side by side jump.
- Check one picture of each scene in the final light before starting all machines.
- Files over 100 MB are refused by GitHub, and phones like less: 13 Mbit/s gives about 80 MB for 49 s. Make a copy under 10 MB for the preview.

## 8. Real things in a video
The channel's own name belongs on things that carry a name in life (a boat, a pump, a bucket, a number plate): two or three places in a film, at the size the thing would have. Write the name, not the logo: a logo changes, the name stays. The logo once or twice at most, on a flag or a clock.

A real maker's car, badge or logo needs the maker's permission; a 3D model needs a licence that allows your use. The kit's car is a free concept model without a maker (CC BY 4.0: credit its authors, see `NOTICE.md`).
