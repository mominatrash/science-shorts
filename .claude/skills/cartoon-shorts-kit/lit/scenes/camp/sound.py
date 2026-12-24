"""The camp's sounds, every cue on its frame: python sound.py <out.wav>. The times are those of acting.ts."""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'film'))
import sound as s

LOUD = 3  # there is no voice in this scene; under a voice it is 1
mix = s.Mix(4)
mix.put(s.band(4, 120, 900) * s.slow(4, 5, 0.5), 0, 0.06, 0.2, 0.2)  # the fire breathes
rng = np.random.default_rng(4)
for at in np.sort(rng.uniform(0.05, 3.9, 30)):  # and crackles
    mix.put(s.band(0.012, 700, 3000) * np.exp(-np.linspace(0, 6, int(0.012 * s.RATE))), at, rng.uniform(0.012, 0.04), 0.2)
# his steps in the snow: node film/steps.mjs steps.json camp:0:4 lists when each foot comes down
for at in (0.217, 0.5, 0.783, 1.05, 1.35, 1.75):
    mix.put(s.crunch(0.2), at, 0.10, 0.4, 0.02)
mix.out *= LOUD
mix.save(sys.argv[1])
