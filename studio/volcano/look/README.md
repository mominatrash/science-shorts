# The bolder look, tried in one scene
`scenes/volcano5t` is film seconds 20.0-24.1 once more: larger people, true white, thin limbs, a heavier outline, a calmer wall of lava,
one swing of the camera between two calms, no motion blur, a clean blue sky, the far fading into blue, one blue thing before an orange
world, and cooling rock that goes from orange over pink and violet to black.

Approved on 31 December 2026 and part of the kit since then: settings in `references/lit_film.md` 3c, presets in `lit/looks/`, the study
behind it in `references/frame_study.md`. `look.patch` is empty unless the working copy is ahead of the kit; the render workflow applies
whatever is in it.

- `python look/sound.py mix.wav` puts the voice and the recordings under the 4.1 seconds.
- A quick film of a scene in plain light: `node film.mjs preview --scene volcano5 --work ...` (it replaces `low.patch`).
