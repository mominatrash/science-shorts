# The bolder look, tried in one scene
`scenes/volcano5t` is film seconds 20.0-24.1 once more, closer to the reference: larger people, true white, the thin limbs as they were,
a heavier outline, a calmer wall of lava. The second version uses what `studio/study/railroads_every_frame.md` found: one swing of the
camera between two calms, no motion blur, a clean blue sky, the far fading into blue, one blue thing before an orange world, and cooling
rock that goes from orange over pink and violet to black.

- `look.patch`: what it needs in the kit. On a copy: `cd <copy of lit> && patch -p1 < look.patch`. All of it is switched on in scene.json;
  a scene without these keys keeps its look:
  - `look`: bold outlines, contrast, black, shade, crispness, middle tones; `edges`: no dark or bright stitches along the edges of near things
  - `portrait.white`, `portrait.steam`, `open`, `open_level`: heads truly white, steam and open vessels lit from inside
  - `lava.veins`, `lava.tint`: fewer glowing cracks; how far ahead of the cold the colours run
  - `air`: warm or violet dust between the people and what stands behind them
  - `"sky": "azure"`: strong clean blue with few soft clouds
  - `film.shutter: 0`: no motion blur

  Three repairs in it hold for every scene: smoke far off no longer leaves a blue thread along edges, small fast things blur without dots,
  and the pores of the lava rock no longer stand in rows.
- `python look/sound.py mix.wav` puts the voice and the recordings under the 4.1 seconds.

It goes into the kit itself only once it is approved.
