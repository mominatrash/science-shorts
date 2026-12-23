"""The harbour's sounds, every cue on its frame: python sound.py <out.wav>. The times are those of acting.ts and camera.mjs."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'film'))
import sound as s

mix = s.Mix(8.4)
mix.put(s.street(8.4), 0, 0.10, fade=0.15)
for at, pitch, side in ((0.35, 1.0, 0.5), (0.95, 0.92, 0.5), (3.1, 1.06, -0.4), (6.85, 0.96, 0.4)):
    mix.put(s.gull(0.42, pitch), at, 0.018, side)
# the policeman writes and tears it off
for k in [*range(1, 13), *range(16, 18)]:
    mix.put(s.scribble(k), 0.03 + k * 0.1163, 0.12, -0.45)
mix.put(s.tear(), 2.27, 0.30, -0.3)
# the camera
for at, loud, side in ((1.05, 0.13, -0.3), (2.62, 0.17, 0.1), (4.02, 0.22, 0), (4.80, 0.17, 0.3), (5.62, 0.16, -0.2), (6.52, 0.13, -0.3), (7.50, 0.11, 0.2)):
    mix.put(s.whoosh(), at, loud, side, 0.03)
# the horn, and the street that answers
for at, d in ((4.0, 0.14), (4.24, 0.28)):
    mix.put(s.horn(d), at, 0.50, 0.05)
    for late, loud, side in ((0.071, 0.10, -0.6), (0.127, 0.07, 0.5), (0.21, 0.035, -0.2)):
        mix.put(s.horn(d), at + late, loud, side)
# everybody jumps, lands, birds fly up, knees shake
for i, (side, pitch) in enumerate(((-0.1, 330), (-0.3, 420), (-0.6, 250), (0.6, 290))):
    mix.put(s.boing(pitch, pitch * 2.1, 0.24), 4.06 + i * 0.012, 0.13, side)
    mix.put(s.thud(), 4.49 + i * 0.013, 0.26, side)
for k in range(9):
    mix.put(s.flap(), 4.45 + k * 0.085, 0.35 * (1 - k / 11), 0.5)
for k in range(10):
    mix.put(s.boing(150 + 8 * (k % 2), 120, 0.05), 4.8 + k * 0.045, 0.05, -0.3)
mix.put(s.thud(0.08), 4.78, 0.13, -0.5)
# faces change
for at, pitch, loud, side in ((5.20, 340, 0.10, 0.3), (5.46, 420, 0.14, 0.3), (6.08, 620, 0.09, -0.3), (6.4, 700, 0.12, -0.2), (6.5, 760, 0.10, 0), (6.93, 480, 0.20, -0.4)):
    mix.put(s.pop(pitch), at, loud, side)
# the bread
for at in (0.66, 7.36):
    mix.put(s.crunch(), at, 0.20, 0.25)
for at in (0.95, 1.27, 1.6, 7.62, 7.94):
    mix.put(s.crunch(), at, 0.05, 0.25)
mix.save(sys.argv[1])
