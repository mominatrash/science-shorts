"""The sound of the film: the approved voice as it is, and under it real recordings, one for each thing that happens.

    python sound.py <kit>/lit steps.json out.wav      (steps.json comes from film/steps.mjs: when every foot comes down)

Levels are peaks in dB under the voice's peak. Nothing may cover a word: loud things sit in the gaps or are short and soft.
"""
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, sys.argv[1] + '/film')
import sound as made  # noqa: E402

RATE, END = 48000, 50.6
rng = np.random.default_rng(7)
# name: file, where in it, how long
REAL = {
    'snore': ('snore', 1.6, 2.0), 'tick': ('clock', 0.2, 2.2), 'pop': ('pop', 0, 0.3), 'bell': ('bell', 0.2, 3.4),
    'quake': ('quake', 0.3, 7), 'crack': ('crack', 0.0, 0.5), 'out': ('burst_out', 0, 3.2), 'fire': ('burst_out', 3.9, 3.4), 'lava': ('lava', 0, 38), 'molten': ('molten', 3.5, 4.5),
    'siren': ('siren', 1, 28), 'dock': ('dock_steps', 6, 3.4), 'crowd': ('crowd', 9, 14), 'engine': ('engine', 0, 24), 'horn': ('horn', 0.5, 1.5),
    'sea': ('sea', 0, 26), 'gulls': ('gulls', 9.6, 6), 'gull': ('gulls', 27.5, 2),
    'crate': ('crate', 1.4, 0.7), 'crate_b': ('crate', 6.1, 0.8), 'snap': ('wood_snap', 0.95, 0.5),
    'bucket': ('bucket', 0, 1.6), 'hiss': ('hiss', 0.1, 4.5), 'steam': ('steam', 0.5, 2.0), 'hose': ('hose', 6, 9), 'jet': ('jet', 0.4, 14), 'water': ('water', 0, 20),
    'dozer': ('dozer', 14, 10), 'squeak': ('squeak', 5.0, 1.3), 'hammer': ('hammer', 0, 0.5), 'clank': ('clank', 0.5, 0.5), 'clank_b': ('clank', 0, 0.45),
    'rocks': ('rocks', 0, 3.4), 'slide': ('slide', 0, 8), 'stone': ('stone', 0, 0.5), 'cool_a': ('cooling', 0.4, 0.5), 'cool_b': ('cooling', 0.95, 0.6), 'cool_c': ('cooling', 1.9, 0.5),
    'wind': ('wind', 0.6, 6), 'cheer': ('cheer', 0.3, 4.5), 'swoosh': ('swoosh', 0.15, 0.7), 'whoosh': ('swoosh', 0.2, 0.6),
    'step_0': ('run_steps', 0.0, 0.2), 'step_1': ('run_steps', 0.54, 0.2), 'step_2': ('run_steps', 0.81, 0.2), 'step_3': ('run_steps', 5.36, 0.2), 'step_4': ('run_steps', 9.4, 0.2), 'cloth': ('cloth', 0, 0.55),
}
HITS = {'pop', 'crate', 'crate_b', 'snap', 'hammer', 'clank', 'clank_b', 'stone', 'step_0', 'step_1', 'step_2', 'step_3', 'step_4', 'cool_a', 'cool_b', 'cool_c', 'bucket', 'crack'}


def recording(name):
    f, start, seconds = REAL[name]
    c = ['ffmpeg', '-v', 'error', '-ss', str(start), '-i', f'{HERE}/sound/{f}.mp3', '-t', str(seconds), '-f', 'f32le', '-ac', '1', '-ar', str(RATE), '-']
    x = made.full(np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32))
    if name in HITS:  # a blow is heard when it is seen: no silence before it
        x = x[max(0, int(np.argmax(np.abs(x) > 0.25 * np.abs(x).max())) - int(0.004 * RATE)) :]
    return x


def shape(x, low=20, high=20000, rate=1.0):
    """a band of it, slower and lower (rate < 1) or faster and higher"""
    if rate != 1:
        x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    return made.full(np.fft.irfft(np.fft.rfft(x) / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4), len(x)))


def even(x, ratio=0.5, slow=0.12):
    """steady sounds without sudden peaks: kind to the ear"""
    k = int(slow * RATE)
    e = np.sqrt(np.convolve(x**2, np.ones(k) / k, 'same')) + 1e-4
    return made.full(np.tanh(1.6 * x / e**ratio / np.percentile(np.abs(x / e**ratio), 99.5)))


def loop(x, seconds, seam=0.4):
    """as long as needed, without a seam to hear"""
    k, out = int(seam * RATE), np.array(x)
    fade = np.sqrt(np.linspace(0, 1, k))
    while len(out) < seconds * RATE:
        out = np.concatenate([out[:-k], out[-k:] * fade[::-1] + x[:k] * fade, x[k:]])
    return out[: int(seconds * RATE)]


def room(seconds, dark):
    t = made.time_(seconds)
    return np.stack([shape(rng.normal(size=len(t)), 150, dark) * np.exp(-6.9 * t / seconds) for _ in range(2)], 1)


class Bus:
    def __init__(self):
        self.x = np.zeros((int(RATE * (END + 3)), 2))

    def put(self, x, at, db, side=0.0, inn=0.002, out=0.03):
        x = np.array(x) * 10 ** (db / 20)
        a, b = min(int(inn * RATE), len(x) // 2), min(int(out * RATE), len(x) // 2)
        x[:a] *= np.linspace(0, 1, a)
        x[len(x) - b :] *= np.linspace(1, 0, b)
        i = max(0, int(at * RATE))
        n = min(len(x), len(self.x) - i)
        self.x[i : i + n] += np.stack([x[:n] * min(1, 1 - side), x[:n] * min(1, 1 + side)], 1)


R = {k: recording(k) for k in REAL}
R['whoosh'] = made.full(made.whoosh(0.74, 0.5))
near, out_, deep = Bus(), Bus(), Bus()


def bed(bus, name, start, end, db, low, high, side=0.0, rate=1.0, inn=0.4, out=0.4, calm=0.7):
    """a place that is heard for a while"""
    x = even(shape(R[name], low, high, rate), calm)
    bus.put(loop(x, end - start), start, db, side, inn, out)


# starts of the takes: 0, 4.8, 8.45, 14.0, 20.0, 28.9, 36.3, 41.4
def go(at, db=-27, rate=0.75, high=2000):
    """the camera sets off: a soft breath of air under its fastest moment, never a hit"""
    out_.put(shape(R['whoosh'], 80, high, rate), at, db, 0, 0.2, 0.3)


# ------------------------------------------------ 0-4.8 a quiet night, the street, the ground opens
bed(near, 'tick', 0, 1.5, -27, 300, 6000, 0.15, inn=0.02, out=0.4, calm=0)
near.put(shape(R['snore'], 80, 2600, 0.9), 0.05, -24, -0.1, 0.1, 0.3)
bed(out_, 'wind', 1.0, 5.2, -33, 80, 1100, 0.1, inn=0.6)
go(1.0, -26)  # out of the window
go(2.15, -28)  # down to the two in the street
deep.put(shape(R['quake'], 28, 500), 3.15, -16, 0, 0.25, 1.6)  # the ground opens
for t, db, side in ((3.32, -15, 0.1), (3.52, -18, -0.1), (3.7, -17, 0.05), (3.93, -19, 0)):
    out_.put(shape(R['crack'], 90, 6500, 0.9 + 0.12 * rng.random()), t, db, side)
out_.put(shape(R['rocks'], 120, 3000), 3.45, -24, 0, 0.1, 1.0)
out_.put(shape(R['out'], 40, 2200, 0.9), 3.98, -15, 0, 0.12, 0.6)  # and fire comes out
# the fire that burns through the night, far or near as the camera is
fire = even(shape(loop(R['fire'], 4), 50, 1800), 0.7)
for a, b, db in ((4.4, 8.9, -23), (8.5, 11.4, -26), (11.0, 13.0, -29), (12.5, 14.3, -26)):
    out_.put(loop(fire, b - a), a, db, 0, 0.4, 0.4)
bed(deep, 'lava', 4.3, 14.3, -26, 30, 400)
# ------------------------------------------------ 4.8-8.45 he wakes, sirens, everybody runs
near.put(shape(R['pop'], 200, 7000), 4.93, -16, 0)
near.put(shape(R['cloth'], 150, 4500), 5.0, -24, 0, 0.05, 0.2)
siren = even(shape(R['siren'][: 9 * RATE], 250, 2200), 0.5)
out_.put(siren[: int(5.2 * RATE)], 5.7, -23, 0.25, 0.35, 1.2)
go(5.75, -26, 0.8)
bed(out_, 'crowd', 6.0, 11.2, -26, 200, 3000, -0.1, inn=0.5, out=0.9, calm=0.5)
go(7.3, -29, 0.85)
# ------------------------------------------------ 8.45-14 the harbour, the boats, the storm
near.put(even(shape(R['bell'][: int(1.5 * RATE)], 500, 5000), 0.5), 8.5, -26, -0.1, 0.05, 0.6)  # he took his alarm clock along
near.put(shape(R['dock'], 70, 3000), 8.5, -20, 0, 0.1, 0.5)
bed(out_, 'engine', 9.6, 14.1, -28, 60, 1200, 0.15, 0.85, inn=0.8, out=0.8)
bed(out_, 'sea', 8.45, 14.2, -28, 100, 3500, inn=0.3)
out_.put(shape(R['horn'], 70, 1100, 1.0), 10.75, -23, 0.2, 0.06, 0.35)
go(11.1, -26, 0.65)  # up into the sky
go(12.5, -27, 0.65)  # and down to the pier
bed(out_, 'wind', 10.8, 14.2, -29, 80, 1500, -0.1, inn=0.5)
# ------------------------------------------------ 14-20 the lava creeps, the crate, the harbour from above, those who live from it
bed(out_, 'lava', 13.9, 36.4, -27, 40, 2500, 0.1, inn=0.2, out=0.6)
bed(out_, 'molten', 13.9, 15.9, -30, 300, 5000, 0.2, 0.8, inn=0.2, out=0.6)
bed(out_, 'slide', 14.0, 17.6, -27, 90, 2600, 0.2, inn=0.2, out=0.6)
near.put(shape(R['crate'], 80, 5000), 14.95, -13, 0, 0.002, 0.2)
near.put(shape(R['snap'], 120, 6000), 15.0, -18, 0.1)
near.put(shape(R['crate_b'], 120, 5000), 15.3, -21, -0.1, 0.002, 0.2)
near.put(shape(R['stone'], 80, 2500, 0.7), 15.12, -18, 0.15)
go(15.55, -25, 0.6)  # up into the sky
bed(out_, 'wind', 15.5, 17.4, -29, 80, 1200, 0.1, inn=0.4, out=0.6)
bed(out_, 'sea', 15.6, 20.2, -30, 100, 3500, -0.2, inn=0.5)
out_.put(even(shape(R['gulls'][: int(3 * RATE)], 700, 6000), 0.4), 16.4, -31, -0.35, 0.3, 0.8)
go(16.85, -27, 0.7)
near.put(even(shape(R['cheer'][: int(1.3 * RATE)], 300, 4500), 0.5), 17.3, -30, 0, 0.2, 0.6)  # they laugh, for now
go(18.15, -28, 0.75)
deep.put(shape(R['quake'], 30, 300, 0.85), 18.4, -24, 0.1, 0.4, 1.3)  # what stands behind them
# ------------------------------------------------ 20-28.9 the bucket, the hoses that are too weak, six floors
near.put(shape(R['pop'], 300, 6000, 1.15), 20.43, -24, 0)  # the idea
near.put(shape(R['swoosh'], 300, 6000, 1.1), 21.6, -28, 0, 0.05, 0.2)  # he swings back
near.put(shape(R['bucket'], 120, 8000), 22.18, -15, 0.05, 0.01, 0.5)
near.put(shape(R['hiss'], 400, 9000), 22.37, -18, 0.1, 0.03, 1.6)
for t, n in ((22.7, 'cool_a'), (22.95, 'cool_c'), (23.2, 'cool_b')):
    near.put(shape(R[n], 300, 7000), t, -20, 0.1)
bed(near, 'hose', 23.6, 25.6, -24, 250, 6500, 0.2, inn=0.12, out=0.5)  # full
go(23.9, -29, 0.8)
bed(near, 'hose', 25.3, 26.9, -30, 900, 7000, 0.15, 1.2, inn=0.3, out=0.4, calm=0.3)  # and then only a trickle
near.put(shape(R['pop'], 120, 1800, 0.6), 26.13, -21, 0.05)  # it spits once more
bed(out_, 'hiss', 24.2, 25.9, -30, 500, 6000, 0.25, 0.9, inn=0.4, out=0.6, calm=0.9)
go(26.75, -25, 0.55)  # up along the house
deep.put(shape(R['quake'], 30, 300, 0.8), 26.6, -23, 0.1, 0.8, 1.5)  # the lava is higher
bed(out_, 'slide', 26.6, 28.9, -28, 90, 2400, 0.3, inn=0.6, out=0.4)
bed(out_, 'wind', 27.2, 29.1, -29, 80, 1300, 0.1, inn=0.5, out=0.4)
# ------------------------------------------------ 28.9-36.3 the ship with the pump, the bulldozer, the pipes
out_.put(shape(R['horn'], 70, 1200, 0.85), 28.95, -20, -0.15, 0.05, 0.35)
bed(out_, 'engine', 28.9, 31.2, -26, 50, 1400, -0.1, 0.8, inn=0.15, out=0.4)
near.put(shape(R['clank'], 300, 5000, 1.1), 29.1, -22, 0.1)  # the lever
near.put(even(shape(R['jet'][: int(0.9 * RATE)], 90, 4200, 0.8), 0.5), 29.74, -17, 0, 0.01, 0.5)  # it comes
bed(near, 'jet', 29.76, 31.6, -23, 200, 5500, 0, inn=0.05, out=0.6)
bed(out_, 'sea', 28.9, 31.0, -29, 100, 3500, -0.2, inn=0.1)
go(30.6, -26, 0.65)
bed(near, 'dozer', 30.8, 34.2, -22, 45, 2600, 0.1, 0.9, inn=0.5, out=0.6, calm=0.6)
near.put(shape(R['squeak'], 600, 5000, 0.8), 31.7, -30, 0.15, 0.1, 0.3)
near.put(shape(R['squeak'], 600, 5000, 0.75), 32.45, -29, 0.15, 0.1, 0.3)
near.put(shape(R['rocks'], 90, 2400, 0.9), 32.42, -21, 0.1, 0.05, 0.9)  # the ground gives way
bed(deep, 'molten', 32.3, 33.8, -26, 60, 1500, 0, 0.7, inn=0.3, out=0.6)
go(33.4, -28, 0.8)
near.put(shape(R['clank'], 150, 5500, 0.95), 34.2, -23, 0.1)
near.put(shape(R['clank_b'], 90, 5000, 0.7), 34.96, -12, 0)  # the pipe breaks
near.put(even(shape(R['jet'][: int(1.1 * RATE)], 250, 7000), 0.5), 34.97, -18, 0, 0.01, 0.45)
near.put(shape(R['steam'], 800, 9000), 34.9, -23, 0.1, 0.05, 0.6)
near.put(shape(R['clank_b'], 70, 3000, 0.62), 35.26, -19, -0.05)  # it lies on the ground
near.put(shape(R['clank'], 150, 5000, 1.05), 35.33, -25, 0.1)  # two men take up the new one
near.put(shape(R['clank'], 100, 5000, 0.8), 35.87, -15, 0)  # and let it down between the flanges
near.put(shape(R['hammer'], 250, 5000, 0.8), 35.95, -22, 0.1)
# ------------------------------------------------ 36.3-41.4 the idea: water turns it to stone, and fifty times as fast
bed(out_, 'lava', 36.2, 49.0, -29, 40, 2500, 0.1, inn=0.4, out=2.0)
bed(near, 'jet', 36.82, 38.1, -23, 200, 5500, 0.1, inn=0.1, out=0.4)
near.put(shape(R['hiss'], 400, 8500, 0.95), 37.25, -18, 0.1, 0.06, 1.6)
for t, n, db in ((37.5, 'cool_a', -18), (37.74, 'cool_b', -19), (37.98, 'cool_c', -20)):
    near.put(shape(R[n], 200, 7000, 0.85 + 0.2 * rng.random()), t, db, 0.1)
for t, db in ((38.38, -17), (38.6, -17)):  # he knocks: stone
    near.put(shape(R['stone'][: int(0.3 * RATE)], 250, 6000, 1.35), t, db, 0.05, 0.002, 0.12)
go(38.95, -28, 0.8)
bed(near, 'hose', 39.64, 40.45, -23, 250, 6500, 0.1, inn=0.05, out=0.1)  # on the one block, not on the other
near.put(shape(R['hiss'], 500, 8500), 39.75, -20, 0.1, 0.05, 1.0)
near.put(shape(R['cool_a'], 250, 7000), 40.1, -21, 0.1)
bed(near, 'molten', 39.0, 41.4, -31, 300, 5000, -0.2, 0.9, inn=0.4, out=0.4)  # grandpa's cod over the hot one
bed(out_, 'water', 39.0, 41.6, -29, 120, 3500, 0, inn=0.4, out=0.4)
near.put(shape(R['swoosh'], 200, 5000), 40.4, -27, 0, 0.05, 0.2)  # the board comes up
near.put(shape(R['pop'], 200, 6000, 0.9), 40.62, -20, 0)
near.put(shape(R['step_1'], 70, 2600, 0.8), 40.97, -18, 0.05)  # the boy lands on the stone
# ------------------------------------------------ 41.4-50.6 fifteen days later: the last 100 metres
for k in range(14):  # a day, and a day, and a day
    near.put(shape(R['cloth'][int(0.05 * RATE) : int(0.17 * RATE)], 900, 7500, 1.5 + 0.03 * k), 41.4 + 0.1 + (k + 1) * 0.082, -27 + 0.2 * k, 0.05 * (-1) ** k, 0.004, 0.05)
bed(out_, 'wind', 41.2, 49.0, -31, 80, 1200, -0.1, inn=0.5, out=0.8)
bed(out_, 'sea', 41.2, 50.6, -29, 100, 3500, 0, inn=0.4, out=0.5)
bed(out_, 'engine', 41.3, 48.4, -29, 60, 1100, 0.1, 0.9, inn=0.3, out=0.8)
bed(out_, 'slide', 42.4, 45.7, -30, 90, 2200, 0.25, inn=0.6, out=0.8)
go(42.95, -26, 0.65)
out_.put(even(shape(R['gulls'], 700, 6000), 0.4), 43.0, -32, -0.3, 0.3, 1.0)
near.put(shape(R['swoosh'], 200, 5000, 0.9), 44.0, -25, 0, 0.05, 0.2)  # the gauge rises
near.put(shape(R['pop'], 150, 5000, 0.8), 44.38, -19, 0)
go(45.45, -28, 0.75)
near.put(shape(R['hiss'], 400, 8000, 0.85), 45.6, -19, 0.15, 0.15, 2.2)
for t, n, db in ((46.0, 'cool_a', -20), (46.35, 'cool_c', -21), (46.7, 'cool_b', -20), (47.1, 'stone', -21), (47.4, 'cool_a', -23)):
    out_.put(shape(R[n], 150, 6500, 0.8 + 0.2 * rng.random()), t, db, 0.15)
go(47.75, -28, 0.7)
go(49.0, -26, 0.65)  # down to them
near.put(even(shape(R['cheer'], 250, 5000), 0.5), 49.55, -24, 0, 0.12, 0.6)
# ------------------------------------------------ feet
for n, s in enumerate(json.load(open(sys.argv[2]))):
    side = float(np.clip((s['at'][0] % 8 - 4) / 8, -0.4, 0.4))
    wood = s['take'] == 'volcano3'
    x = shape(R[f'step_{n % 5}'], 70 if wood else 110, 1900 if wood else 3000, (0.85 if wood else 1.0) + 0.14 * (rng.random() - 0.5))
    near.put(x, s['t'], (-22 if s['take'] in ('volcano2', 'volcano3') else -25) + 3 * min(1, s['speed'] / 4) - 4 * rng.random(), side)

# ------------------------------------------------ rooms, then together with the voice
dry = np.zeros_like(near.x)
for bus, seconds, dark, wet in ((near, 0.3, 2200, 0.015), (out_, 0.9, 1500, 0.03), (deep, 1.2, 500, 0.02)):
    h = room(seconds, dark)
    n = len(bus.x) + len(h)
    for c in range(2):
        dry[:, c] += bus.x[:, c] + wet * np.fft.irfft(np.fft.rfft(bus.x[:, c], n) * np.fft.rfft(h[:, c], n), n)[: len(bus.x)]
c = ['ffmpeg', '-v', 'error', '-i', HERE + '/voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(RATE), '-']
voice = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32)
N = int(RATE * END)
said = np.zeros(N)
said[: min(N, len(voice))] = voice[:N]
peak = np.percentile(np.abs(voice), 99.9)
# while he speaks everything else steps back a little
k = int(0.12 * RATE)
talk = np.sqrt(np.convolve(said**2, np.ones(k) / k, 'same')) / peak
back = 1 - 0.38 * np.clip(talk / 0.12, 0, 1)
g = int(0.18 * RATE)
back = np.convolve(back, np.ones(g) / g, 'same')
dry = dry[:N] * back[:, None]
out = dry * peak + said[:, None]
out[-int(0.6 * RATE) :] *= np.linspace(1, 0, int(0.6 * RATE))[:, None] ** 0.7
raw = sys.argv[3] + '.f32'
out.astype(np.float32).tofile(raw)
as_is = ['-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', raw]


def loudness():
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *as_is, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(p.split('I:')[-1].split('LUFS')[0])


gain = -14 - loudness()
limit = f'volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=false,aresample={RATE}'
subprocess.run(['ffmpeg', '-y', '-v', 'error', *as_is, '-af', limit, '-c:a', 'pcm_s24le', sys.argv[3]], check=True)
effects = sys.argv[3].replace('.wav', '_effects.wav')
(dry * peak * 10 ** (gain / 20)).astype(np.float32).tofile(raw)
subprocess.run(['ffmpeg', '-y', '-v', 'error', *as_is, '-c:a', 'pcm_s24le', effects], check=True)
os.remove(raw)
print(f'sound: {sys.argv[3]}, voice and effects, gain {gain:.1f} dB')
