# Changelog

## 2.2 (in work)
What the volcano film and the study of a model film, picture by picture, taught.
- **Frame study** (`references/frame_study.md`): every picture of a 65-second film looked at and measured; its rules for camera rhythm, acting, colour and showing an idea, what went wrong while we built them, ten questions before a render. Older numbers in the other references are corrected to it.
- **Rush, settle, creep**: `lit/film/tour.mjs` makes a take from a list of looks; `drift` keeps every calm part moving at the measured pace, near or from the air. `checkers/camera_rhythm.py` measures any film beside the study's numbers and can write every picture to sheets.
- **The bolder look**, optional: `film.mjs new --look day|night` (`lit/looks/`): heavier outlines, true white heads, a little brighter, no motion blur, with the harbour's calm colours. A first version with strong blue and violet hurt the eye and is gone; `camera_rhythm.py` now says so when a picture gets too loud (`--night` for a night). Arms, legs and feet are unchanged, and so is every scene without these settings.
- **People who speak**: `people/speak.ts` moves the lips with the words of the voice, Arabic or Latin.
- **`film.mjs preview`**: the whole scene as a small film in plain light, minutes instead of hours.
- Repaired: a blue thread along edges before far smoke, dots in the blur of small fast things, pores of lava rock that stood in rows.
- **Rich worlds**: `references/rich_world.md`, how a town gets full near, in the middle and far away, every object like the hero, and two lists to tick before a render.
- **Ready-made objects**: `lit/objects`, fetches free models, packs them small, shows them on a sheet; `parts/props.js` places them.
- **Billows** for smoke, steam and ash (`people/puffs.ts`); far objects get coarser by themselves (`objects/far.mjs`, `seenFrom`).
- **Lava** that creeps, rolls and cools (`parts/lava.js`), **worn paint** (`parts/worn.js`), daylight outdoors, the sea from above.
- **Weight and touch** (`references/physics.md`): hands that hold what they carry (`reach`, `pose.behind`), arms in a U when somebody is frightened (`elbowSide`), beds one lies in (`pose.rests`).
- **Water and steam** (`people/water.ts`): jets that fly their parabola and tear, splash, clouds of steam, the plume of a volcano; `deep` keeps them clear of people and machines.
- **Subtitles in cards** of two or three words, by rule (`--together`) or by hand (`--cards`), with an outline of your choice.
- **People who drive sit** (`onseat`), hands on the levers; the cloud of a splash can be kept small beside a face (`mist`).
- **`draft --frames`**: a few pictures in plain light, always drawn anew; the farm takes lists of pictures too (`frames 60,98,460-565`).
- **`set.keys`**: `false` after a lamp's colour, and people throw no shadow in it.
- **Lava that cools** goes dark in uneven patches, no longer in slanting rows of dots; what was cold before the film began has no glowing rim, and blocks that were never hot do not turn orange.
- **A step of `light.home`** may take its time (`[from second, home, seconds]`), so that the light on a machine does not jump.
- **`light.home` in `scene.json`**: things that travel are lit where they are large in the picture, not where they stood at 0 s; the plan looks at them where they really are and names what its plates do not see.
- **`open` in `scene.json`**: things that travel out from a hidden place get sun and sky worked out for them.
- **A camera that glides**: no hand shake; a small change of the camera keeps the light that is there (`farm.mjs people`).
- **One-shot camera**: down from the sky to the people and up again; motion blur (`film.shutter`).

## 2.1 (2026-12-24)
What the first full story (49 s, six scenes) taught, as code and as text.
- **People walk, run, sit and hand things over.** Steps come from the distance covered; new boots and bare feet; sitting on a seat or on the floor.
- **Light of lamps and fire on faces and clothes**, measured wherever somebody walks. Night sky, soft moon shadows, walls no light passes, eyes that get used to the dark, exact mirrors in water.
- **New example `scenes/camp`**: a fire at night. `film.mjs new --from camp` copies it.
- **New things to use**: irons that rust and break, bowl and soup, drops, wind, splinters, simulated fire, snow, firs, lantern.
- **New commands**: `clash` (who runs into what), `film --frames` (a few pictures in the final light), `cover`.
- **New checker `film_flaws.py`**: repeated pictures, unplanned cuts, sudden changes.
- **Twenty machines at once**: `lit/farm`, with a GitHub workflow to copy.
- References: a table of every fault of that film with its cure, and a list to go through before handing over.

## 2.0 (2026-12-23)
- **The lit world is part of the kit** (`lit/`): engine, set parts, characters, the harbour scene and the film programs, rewritten to be read and changed. One setup, one command per step, on Windows, macOS and Linux.
- **Thirteen characters** in one drawing style: driver, fisherman, florist, policeman, merchant, and eight Arab characters.
- **Shop signs in any script**, Arabic included, as raised letters.
- `film.mjs new` makes a scene of your own; `film.mjs short` joins scenes with voice and word-by-word subtitles.
- Sounds are made from scratch; textures are painted by the kit or CC0; the car is free to use with credit.
- New licence for buyers (`LICENSE`); credits in `NOTICE.md`.

## 1.3 (2026-12-23)
- **The quality floor**: the approved harbour scene is the starting point of every video. `references/lit_film.md` (what it is, how to reach it), `references/quality_floor/` (crops and limits), `checkers/quality_floor.py` (PASS or FAIL).

## 1.2 (2026-12-23)
- New `references/lit_world_lessons.md`: measured head outline and ink, features, caps, face colour under different lights, ground and sky values, scale of people and cars, real objects in the world.
- `SKILL.md`: rule to write every correction into the references in the same turn.

## 1.1 (2026-12-13)
Fixes reported by a viewer of the demo video. Thank you.

- **Contact checker no longer passes when nothing is checked.** An empty spec, or a check whose frame span is empty, now FAILS.
- **A floating foot now FAILS.** A foot declared planted must be on the ground for the whole span (or at least `minOnGround` of it, for walks). Before, a foot that never touched the ground passed, because only the frames on the ground were measured. The report now also prints the highest lift.
- **The head is checked too.** The example measures each character as two capsules, torso and head; the head is wider than the torso (head radius + ink ring), so a head that pokes into something is caught. New helper `airTo(surface, center, r)` for a head near a seat back, a beam or a door frame.
- **The stricter checker found a real flaw in the example:** the captain's relaxed foot hovered up to 2.9 cm above the deck. The free foot now rests exactly on its toe, and the check measures the toe tip.
- **Docs now say what the shadows really are:** soft blob contact shadows, not silhouette shadows.
- **README "Honest limits"** now lists what is not in the kit: no production layer (shot list, transitions, beats, captions), no interiors, city or crowd sets.

## 1.0 (2026-12-12)
First release.
