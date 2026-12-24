# Changelog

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
