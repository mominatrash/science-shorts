# Known errors (symptom → cause → fix)

Purpose: every row came from a real failure; read it when setting up a project and again at review.

## Environment and render
| Symptom | Cause | Fix |
|---|---|---|
| The EffectComposer draws nothing | newer library versions | use the exact versions pinned in the kit's `package.json`; `npm install --legacy-peer-deps` |
| Black screen or WebGL error on a machine without GPU | Chromium without GPU | `--gl=swangle` (WebGL on the CPU). If there is no WebGL at all, it cannot render on that machine: tell the user |
| The render never finishes | one minute of 1080x1920 video on the CPU is very slow | first time 10 frames at 540x960 (`--frames=0-9`), compute s/frame × total × 1.3 before launching; if it does not fit, tell the user the number |
| Disk full | every bundle copies `public/` to the temp folder | keep only what the video uses in `public/`; delete old bundles at the end |
| Two languages rendered at once: one dies with SIGTERM | both bundle at the same time | one language, then the other, never in parallel |
| Remotion writes a silent audio track | render without audio | when muxing: `-map 0:v:0 -map 1:a:0` |
| `tsc` breaks on draft files | stray `.ts` files inside `out/` | name drafts `.txt` |

## Engine
| Symptom | Cause | Fix |
|---|---|---|
| A second-language render crashes on one frame with `createLinearGradient non-finite` | a retimed cut gives fractional frames (`canon(f)`); an array indexed with a decimal gives `undefined` → NaN | `Math.floor` on every index by frame, phase or step |
| Black squares | NaN in an effect or in the sound | find the division or the index; never a zero-length fade or tail |
| Blotches on a varnish or lacquer layer | `polygonOffset` −1/−1 loses the depth test | `polygonOffset` −2/−24 |
| Ink lines flicker on cars and smooth objects | crease lines on noisy normals | only silhouette and depth-jump lines, smoothed normals, minimum roughness on the specular |
| "The lamp flickers" | animated intensity by default | fixed lights; only flames flicker ±4 % |
| First frame of a cross-fade burnt to white | the fade's start | check the frames of every transition |
| Huge flares and blotches at the edge | shiny props within 2 m of the lens | move the camera away; the foreground frames, it never sweeps |
| A hit lands on another word | the hit's word is not in `words_<lang>.json` | list the beats whose word was not found; fix the word or the beat |

## Image
| Symptom | Cause | Fix |
|---|---|---|
| A strip flickering in a corner or on the floor | two faces on the same plane (z-fighting) | walls 6 mm shorter, slabs 1 cm above the floor, decals at 3-4 mm |
| Sky or a cut wall visible inside an interior | the set was closed only for the first camera key | check the whole camera path |
| Empty or model-kit background | everything dressed the same, or nothing | dress what each shot's camera sees; ≥ 2 living things per shot |
| Copy-paste panels | the same piece unvaried | ±5 % value, ±3° hue, rotation and scale from a fixed seed |
| Texture looks like dirt | strong texture on smooth painted surfaces | calm smooth surfaces; strong texture only on wood, rock and joints |
| Milky glass | glass with roughness or haze | clear, ~4 % haze; what is behind stays visible |
| Sepia or single-colour image | warm light without a cool counterpoint | colour families (`look_and_light.md` §1): no family > 80 % in a wide shot |
| Garish picture, tiring for the eye | sky, haze, shade and skylight pushed to reach the numbers of a daylight film | strong colour below 30 % of the picture; navy sky, `look.shade` about 0.2, only the fire is strong |
| Black or purple night | no visible sources; badly tinted fill | ≥ 2 sources in frame (≥ 3 outdoors), cool and warm; black ≤ 3 % |
| Dull or over-tinted face | the card receives all the light of the place | raise the character's tint/shade gain; a limited coloured light near the face |
| Sign washed out by the light | text with a lit material | emissive text |
| Twinkling motes | many, small and fast | few, big and slow |
| Blur in the centre ("zombies") | aperture or depth blur on | depth blur off; everything sharp |
| Flicker or one-frame pops in the final video | a piece appears, vanishes or blinks | `checkers/flaw_scan.py` on the render; look at every sheet |
| A character inside a set piece | stage positions or paths collide | debug render with HIT logging + `checkers/cam_dump.cjs` + `checkers/hit_scan.py` |

## Characters
| Symptom | Cause | Fix |
|---|---|---|
| Hand passing through an object or the face | pose reused with another object or distance | change the pose, the placement or the object size |
| An object "in the hand" floats | not attached to the hand | 0 px gap, thumb in front, with its shadow |
| Seated character floats or sinks into the seat | different seat height | seat at 0.30 × the character |
| Small, unreadable characters on a phone | camera far or lens too tight | `fov` 85-88°, camera at chest height and close, head at 45 % of the height |
| Features shifted or deformed | look offset out of range | feature offset ≤ 0.2 D |
| "Meaningless" gestures | a pose added just for variety | every pose comes from a row of the production sheet |
| Extras reappear or collide | repeated paths | one pass per scene, ≤ 1.3 m/s, ≥ 0.3 m clearance |

## The lit world: faults of a finished film, and what cured them
| Symptom | Cause | Fix |
|---|---|---|
| Somebody vanishes for a few pictures in a close-up | sorted behind a thing, or cut by the near plane | `before` in `act()`; the engine keeps whoever is close. Run `film_flaws.py`, look at every row |
| A thing vanishes when it leaves the hand | it was part of the hand's drawing | make it an actor of its own from the moment of letting go: it falls, lands, stays |
| Something goes through a hatch and is gone | nobody drew the other side | show it arriving, or let the person's body cover it |
| Running looks like a trot, or slides | steps timed by the clock | `Run` + `stride(..., {gait: 'sprint'})`: steps come from metres covered; speed even between `go` and `halt` |
| Guards seem to walk backwards or sideways | feet point at the camera, not along the way | give `flip`, `front` and `eye`; look at eight neighbouring pictures of one step |
| People seem to stand on tiptoe | the foot ran down the picture instead of lying on the floor | it goes to the side at least twice as far as down (`FALL` in `feet.ts`); look at the feet enlarged |
| Somebody who faces us has no feet, or both point to one side | a foot straight at the viewer hides behind the leg | leave `turnR`, `turnL` out: `facing()` turns each out a little to its own side, and both the way he looks once he turns |
| Feet look like shoes, hooves or balls | a cap, a flat sole or a thicker end was drawn | the leg's own thin stroke, softly bent at the ankle, and nothing more |
| Rings in the glow round a fire at night | a faint, wide glow in 8 bits has only a few steps | `unbanded()` in `lit/film/people.py`: on for whatever has `glow` |
| People stand on the rocks of a mole, barrels hang over the water | things were placed by numbers, the ground under them was not looked at | look at the place from the side and from above; `film.mjs clash` after every change of the set |
| Feet in the snow or the floor | ankle at height 0 | `ankle()`, `stride()`; `film.mjs clash` |
| Two bodies, or a body and a thing, overlap | paths planned from above only | `film.mjs clash` after every change of path. Whoever is passed leaves over the edge of the picture |
| `preview` stops with `FileNotFoundError ... film/4.json` | helpers of an earlier run that was stopped hard still take the pictures | `ps -eo pid,args \| grep compose.py`, stop those of this work folder; since 2.2 they stop by themselves |
| The driver stands in his cab | `seated()` faces the camera, the seat is beside him | `onseat()` from the front quarter, on the height of the real seat, hands on the levers |
| A machine shouts louder than the story | clean, strong paint on a large thing | dusty paint (`worn`: dirt 0.7, a muted base colour); the strong colour belongs to the hero of the scene |
| Calm in the draft, garish in the film | plain light has no glow of lava or fire | a dozen pictures in the final light first; lower `exposure` and `air`, never new light for that (`frame_study.md` 1) |
| Sitting looks like squatting | knees out, bottom in the air | `seated` with the height of the seat, or `onfloor`: one leg stretched, back against something |
| Somebody leaning sinks into the floor | the body was lowered | roll him over the supporting hand |
| Something feels off, nobody can say what | a thing floats, comes out of nowhere, or a hand holds nothing | the questions of `physics.md` on a sheet of every fifth picture |
| Arms like wings in a fright or a run | elbow above the line from shoulder to hand | built in since 2.2 (`elbowSide`): the elbow hangs; do not give `elbowR/L` for raised hands |
| A sleeper seems to sit | too upright, chest over the blanket, clean pillow behind him | `pose.rests`, head sunk into a pillow that is shaped by it (`physics.md`) |
| A hand beside the handle it should hold | the thing was put near the hand | the thing leads, the hand follows with `reach()` |
| The film is sharp, rich and well lit, and still feels cheap or sleepy | the camera drifts evenly: half of the time calm, few rushes; pictures dark and pale | `frame_study.md`: `tour()`, `lit/looks/`, then `camera_rhythm.py` until no line says `look` |
| A calm part looks like a photograph | the creep is too small for the distance, or goes straight in | `drift: 1` or `-1` in `tour()`: every second 7 % of the distance, sideways |
| Fast moves look smeared | motion blur | `film.shutter: 0` |
| The narrator speaks for somebody whose lips are shut | the line was not given to him | `speech()` in `people/speak.ts` |
| Steam rises before the water arrives | both start together | time of flight = way / speed of the water |
| Spray or steam covers the face that is explaining | its pane lies in his depth | `deep(C, him) - 0.1` |
| A thing that was put away shows in the shot from the air | hidden just below the ground | y = -20 |
| Those who stand before lava stand in it, or before dead rock | the cooled patch is too small, or too large | `lava.cool`: 0.5 m past the feet and no farther |
| The picture trembles through the whole film | `human` or `hand` in `FEEL` | `FEEL = { tension: 0.95, hand: 0 }`; the camera still never stands, that is the work of the keys. The light can stay: `farm.mjs people` takes a camera that differs by a hair |
| A bucket, a machine or a man's body disappears in steam while his hands stay in front | the pane with the steam stands in the middle of them | a pane clear before or clear behind: `deep(C, point)` in `people/water.ts`; or, when only the order is wrong, `before` (below 0: drawn earlier, so it lies behind) |
| Steam or a splash is there from one picture to the next | its size or distance leaps with an `if` over the time | `ramp` instead of `if`; `jets` lets its splash grow by itself. `film_flaws.py` lists such places as sudden changes: look at each |
| A jet of water ends in a straight cut | its start or end in the air was drawn like the nozzle | `jets` tears both ends; a cut at the ground: bring its pane forward |
| Lines of light on closed walls or a door | light passes joints of boards | `walls` in `scene.json` |
| Blotches in a fast turn | no light plate saw that wall | add a view to `work/film/plates.json` (copy an entry; eye and look from `cams.json`), delete nothing, render again; look at single pictures of every turn |
| Light jumps from one picture to the next | two plates meet | one more plate between the two, as above; a lamp that always burns needs `light.steady` |
| A thing that comes later has a shadow already | the light was worked out with it | `later` |
| Fire looks like paper | drawn tongues | `fire` in `effects.ts` (simulated), two lights inside it, flicker ±4 %, sparks |
| Fire does not light faces or clothes | only the set was lit | `glows(t)`: flames light people too, with shadows |
| Fire, steam or drops throw a shadow | treated like bodies | they shade nothing (built into `effects.ts`) |
| Warm grade makes faces yellow and flat | a colour filter over the finished picture | change sun, skylight and lamps, then render |
| Faces violet at night | moon or lamp too strong and too blue | weaker moon, warmer fill |
| The film shows an older acting or older clothes than the draft | drawings of an earlier run were used again | cured in 2.1: the program notices and draws again. After a change of set, light or camera still `film.mjs clean` |
| Pictures repeat, or a cut nobody planned | pieces joined with an overlap | `film_flaws.py --cuts ...` |
| Fixed pictures jump against the old ones | only the faulty pictures were rendered again | render the whole stretch the fix touches |
| "The textures do not fit into memory" | too many pictures times their size | lower `light.textures` (768); see `rich_world.md`, traps |
| Something drawn is in no picture | its place lies far below the ground and counts as "not here" | a pane must hand over `front`; look for it in the draft |
| People, machines and stones float a hand's breadth over the ground; no draft shows it, only the shadow does | they were placed by a formula, the ground is built a little lower | `clash` now says "person 2 floats over ..."; build the ground at the very height they are placed by (`even` in `parts/lava.js`) |
| A thing that travels looks like smeared brass beside its twin | it was packed as if far away: at 0, 0, 0 no camera is near | `b.near = metres` on its Builder before `props.put` |
| A machine that drives in is flat, smeared with dark patches, or cut off by a black band | its light was made where it stood at 0 s, out of the picture; what no plate sees is guessed, and black at the border | `light.home` at a second when it is large in the picture (`lit_film.md` 3b); read what the plan says with a `!` |
| An orange or dark red stain with steps in it on a blanket or wall beside somebody | his card reaches through the cloth and takes a coloured lamp of `set.keys` from it; the other colours stay | `false` as the last entry of that lamp (`lit_film.md` 3b) |
| A dark panel with a blurred light spot slides along the road before a car at night | a see-through light pool was built into a thing that travels: on a bumpy road it cuts through the ground | no pool on things that travel; their lamps belong in `glows()` |
| The light of a house, the ground or a machine jumps from one picture to the next | `glows(t)` swaps one set of lamps for another at a second, or `light.home` changes at once | fade lamps in and out with `ramp()`, each keeps its place in the list; give the step of `light.home` its third number. `film_flaws.py` lists such jumps under `sudden` |
| A few stones glow pink or white among dark ones, a round bright spot on the ground | a lamp of `glows` hangs less than a metre from them | 2 m away or more: light falls with the square of the distance |
| Orange smears on rocks at the edge of lava that is cold from the start | fixed in 2.2: the glowing rim of `lava.cool` belongs to lava that cools during the film | `to` before 0 s: no rim |
| Stones shine orange although the lava beside them is grey | the lamp of `glows` that stands for that lava still burns | each lamp goes out over the same seconds as its entry in `lava.cool` |
| A cloud of smoke or steam stands before somebody's body | a vent of `steam` was placed by where he stood once; he has moved, or holds the thing elsewhere now | look at every vent against the people in the finished picture, not only in the draft: take it out or move it behind him |
| A pink or white spot on lava or a wall | a lamp of `glows()` stands less than half a metre from it | a metre away from every surface |
| Foam, a sign or a boat is dark or half in shade although it is out in the open | it travels and was hidden (under water, under the quay) at 0 s, where the light plates saw it | name it in `open` in `scene.json` (the first letters of its ride are enough): sun and sky are worked out for it |
| Smoke hangs in the air before a mountain | nothing in the set it could come from | build the crater, the chimney; see `physics.md` |
| The place where the work is done is black, only its rim is bright | the camera looks into the sun | choose `sun.azimuth` for each take so that the sun stands behind the camera's shoulder where people work; turn `portrait.from` with it |
| The subtitle lies on somebody's mouth or eyes | his head is at 0.66-0.75 of the picture's height, mostly a child in front or a person who stands low | lower the camera's `look` by 0.3-0.5 m: all of them rise, the words lie on a chest. Look at the strip 0.6-0.8 of the whole draft, three pictures a second |
| A board that is held up cannot be read | the subtitle lies over it (its middle is at 0.70 of the height) | whatever is to be read stays above 0.64 of the height: let the camera look lower |
| Faults in the finished film that no draft showed | shade, foam and dark things look different in the real light | one test film of all takes in the final light, joined and looked at from end to end, before the last render |
| Black hole at the edge of the land | one looks under the ground | stones or a wall along the edge |
| Machine waits for ever while installing ffmpeg | the system's package mirror hangs | `farm/machine.sh` takes it from PyPI |

## Process
| Symptom | Cause | Fix |
|---|---|---|
| A wrong shot accepted | nobody looked | nothing counts until it is seen on the contact sheet |
| Rounds on the same piece | changes nobody asked for | what is approved is not touched; at most 2 rounds and only for a serious fault |
| The end does not close the loop | the last shot was planned without looking at f0 | last row of the sheet = same subject, centre, size and speed as f0 |
| Fixing what no longer failed | outdated review list | confirm the fault is still there before touching it |
| Effort spent on reading | whole guides, logs or images | grep sections, `tail` logs, look at ~800 px sheets and full-res crops |
| An hour of rendering for a fault that was in the draft | steps left out | `acting`, `clash`, `draft`, `--frames`, then the film |
| The user waits for a text | it was kept for the end of a render | caption, title or cover asked for: send it at once, in the message itself |
| A scene nobody needs | every word got its own set | ask what the scene is for. Two words need no car, no street |
