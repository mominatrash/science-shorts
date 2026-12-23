# Changelog

## 1.3 (2026-12-23)
- **The quality floor**: the approved harbour scene is the starting point of every video. `references/lit_film.md` (what it is, how to reach it), `references/quality_floor/` (crops and limits), `checkers/quality_floor.py` (PASS or FAIL).
- `studio/car_render/setup.sh` and `film.sh`: from an empty container to the finished film with fixed versions.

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
