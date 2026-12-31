# The bolder look, tried in one scene
`scenes/volcano5t` is film seconds 20.0-24.1 once more, closer to the reference: larger people, true white, limbs of one dark colour,
a heavier outline, a calmer wall of lava, deeper blacks, a camera that moves in phases of about a second.

- `look.patch`: what it needs in the kit. On a copy: `cd <copy of lit> && patch -p1 < look.patch`. Switched on by `"look"`,
  `portrait.white`, `lava.veins` and `open` in scene.json; a scene without them stays as it is.
- `python look/sound.py mix.wav` puts the voice and the recordings under the 4.1 seconds.

It goes into the kit itself only once it is approved.
