"""The sound of the film: the approved voice as it is, and under it real recordings, one for each movement.

    python sound.py <kit>/lit steps.json out.wav      (steps.json comes from film/steps.mjs: when every foot comes down)

Levels are peaks in dB under the voice's peak. Nothing may cover a word: loud things sit in the gaps or are short.
"""
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, sys.argv[1] + '/film')
import sound as made  # noqa: E402

RATE, END = 48000, 49.0
rng = np.random.default_rng(7)
# name: file, where in it, how long
REAL = {
    'fire': ('fire', 2, 50), 'wind': ('wind_high', 0, 3.2), 'boot_a': ('boot_1', 0, 0.38), 'boot_b': ('boot_2', 0, 0.38), 'bare': ('step', 0, 0.24),
    'chain_a': ('metal', 0.85, 0.5), 'chain_b': ('metal', 4.5, 0.5), 'chain_c': ('metal', 8.6, 0.6), 'chain_d': ('metal', 22.4, 0.5),
    'latch': ('door_open', 0, 0.5), 'slide': ('door_open', 0.35, 0.7), 'bowl': ('plate', 5.15, 0.5), 'bowl_b': ('plate', 12.35, 0.5),
    'iron': ('iron_thud', 0, 0.78), 'snap': ('metal_fold', 0, 0.5), 'crack': ('can_crunch', 0, 0.16), 'knock': ('knock', 0, 0.3), 'tick': ('pencil_tap', 0, 0.2),
    'buckle': ('buckle', 5.0, 0.5), 'whoosh': ('whoosh', 0, 0.74),
    'drop_0': ('drop_1', 0.07, 0.4), 'drop_1': ('drop_2', 0.11, 0.4), 'drop_2': ('drop_3', 0.29, 0.1), 'sip': ('sip', 3.4, 0.8), 'salt': ('salt', 4.5, 1.0),
    'fizz': ('fizz', 0.9, 1.75), 'snow_0': ('snow_steps', 2.03, 0.3), 'snow_1': ('snow_steps', 2.86, 0.3), 'snow_2': ('snow_steps', 3.76, 0.3), 'snow_3': ('snow_steps', 4.64, 0.3),
    'snow_pat': ('snow_pat', 0, 0.45), 'fall': ('body_fall', 0.24, 0.5), 'twig': ('twig', 0.165, 0.2), 'cloth': ('cloth', 0, 0.55), 'joint': ('knuckles', 0.17, 0.25),
    'bolt': ('bolt', 0.57, 0.6), 'hatch': ('hatch', 0.59, 1.0),
}
HITS = {'boot_a', 'boot_b', 'bare', 'chain_a', 'chain_b', 'chain_c', 'chain_d', 'latch', 'slide', 'bowl', 'bowl_b', 'iron', 'snap', 'crack', 'knock', 'tick', 'buckle'}
HITS |= {'drop_0', 'drop_1', 'drop_2', 'snow_0', 'snow_1', 'snow_2', 'snow_3', 'snow_pat', 'twig', 'joint', 'bolt', 'hatch'}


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


def room(seconds, dark):
    """how a stone room answers"""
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
hall, cell, outside = Bus(), Bus(), Bus()


def loop(x, seconds, seam=0.4):
    """as long as needed, without a seam to hear"""
    k, out = int(seam * RATE), np.array(x)
    fade = np.sqrt(np.linspace(0, 1, k))
    while len(out) < seconds * RATE:
        out = np.concatenate([out[:-k], out[-k:] * fade[::-1] + x[:k] * fade, x[k:]])
    return out[: int(seconds * RATE)]


# ------------------------------------------------ places: the stove in the hall, the wind round the prison, the camp fire
hall.put(shape(R['fire'][: 24 * RATE], 200, 6000), 0, -33, -0.3, 0.05, 1.0)
wind = shape(loop(R['wind'], 24, 0.8), 90, 700, 0.8)
cell.put(wind[: int(24 * RATE)], 8.4, -36, 0.2, 1.5, 1.5)
cell.put(shape(R['wind'], 120, 1500, 0.9), 32.7, -25, 0.4, 0.5, 1.0)  # "and the air": the window
cell.put(wind[: int(12 * RATE)], 32.4, -37, 0.2, 1.0, 0.5)
outside.put(shape(loop(R['wind'], 6, 0.8), 100, 1100, 0.85), 44.05, -31, 0.2, 0.3, 0.7)
outside.put(shape(R['fire'][25 * RATE : 31 * RATE], 120, 9000), 44.05, -22, 0.25, 0.15, 0.7)
# ------------------------------------------------ feet
for n, s in enumerate(json.load(open(sys.argv[2]))):
    snow, barefoot = s['take'] == 'yoshi6', (s['take'] == 'yoshi1' and s['who'] == 0) or (s['take'] == 'yoshi6' and s['who'] == 0)
    side = float(np.clip(s['at'][0] / 4, -0.5, 0.5))
    vary = 1 + 0.12 * (rng.random() - 0.5)
    hard = -21 + 4 * min(1, s['speed'] / 4) - 3 * rng.random()
    if snow:
        x = shape(R[f'snow_{n % 4}'], 90, 5500, vary)
        outside.put(x, s['t'], hard + (1 if s['speed'] > 3 else -4), side)
    elif barefoot:
        (hall if s['t'] < 8.4 else cell).put(shape(R['bare'], 60, 2500, vary), s['t'], hard - 1, side)
    else:
        (hall if s['t'] < 8.4 or 20.9 < s['t'] < 24 else cell).put(shape(R['boot_a' if n % 2 else 'boot_b'], 60, 3800, vary), s['t'] - 0.01, hard, side)
# ------------------------------------------------ 0-8.4 the hall
hall.put(shape(R['boot_b'], 40, 2500, 0.85), 1.07, -13, 0.3)  # the chief lands on his box
hall.put(shape(R['knock'], 60, 2500, 0.8), 1.07, -18, 0.3)
hall.put(shape(R['buckle'], 400, 9000), 1.2, -26, 0.3)  # his lantern swings
hall.put(shape(R['boot_a'], 40, 2500, 0.85), 5.55, -14, 0.3)  # and jumps down
hall.put(shape(R['iron'], 40, 1800, 1.3), 6.5, -22, -0.35)  # the young one sinks on the iron ball
hall.put(shape(R['chain_b'], 300, 9000), 5.04, -23, 0)  # Yoshi sits down
hall.put(R['chain_a'], 7.36, -13, 0)  # shows his irons
hall.put(R['chain_c'], 7.7, -16, 0.05)
hall.put(shape(R['chain_d'], 300, 9000), 8.3, -23, 0)
# ------------------------------------------------ 8.4-20.9 the door, the bowl, the laugh, the soup
cell.put(shape(R['whoosh'], 100, 2500, 0.8), 8.5, -27, 0.1, 0.05, 0.1)
cell.put(shape(R['hatch'], 80, 5000, 1.15), 10.22, -17, 0.1)  # the slot
cell.put(shape(R['bowl'], 200, 6000), 10.9, -20, 0.1)
cell.put(shape(made.band(0.42, 500, 3000, -0.3) * made.slow(0.42, 22, 0.6), 300, 3500), 10.87, -27, 0.1, 0.05, 0.1)  # the bowl slides through
cell.put(shape(R['latch'], 100, 5000, 0.85), 11.72, -19, 0.1)
cell.put(shape(R['bowl_b'], 200, 5000), 14.62, -21, 0)  # he takes it
cell.put(shape(R['sip'], 250, 6500), 17.16, -24, 0, 0.08, 0.2)  # and drinks
cell.put(shape(R['chain_b'], 400, 8000), 14.7, -25, 0)
cell.put(shape(R['bowl'], 300, 5000, 1.1), 18.42, -23, 0.1)
cell.put(shape(R['chain_d'], 400, 8000), 18.62, -24, 0)
# ------------------------------------------------ 20.9-28.2 the lamps go out, the empty cell
for i in range(4):
    hall.put(shape(R['bolt'][: int(0.16 * RATE)], 200, 4500, 0.85), 21.95 - 0.14 * i, -17 - 1.5 * i, 0, 0.001, 0.05)
hall.put(shape(R['hatch'], 50, 700, 0.7), 21.94, -15, 0)  # and it is dark
hall.put(shape(R['buckle'], 500, 9000), 22.3, -25, -0.1)
cell.put(shape(R['iron'], 60, 3500), 24.62, -13, 0.1)  # the broken irons, the torn slot
cell.put(R['chain_c'], 24.8, -18, 0.1)
cell.put(shape(R['iron'], 60, 5000, 1.25), 25.62, -17, -0.1)


# ------------------------------------------------ 28.2-41.5 the secret
for k, t in enumerate((28.5, 28.92, 29.36, 29.78, 30.12, 39.12, 39.5, 39.88)):
    cell.put(shape(R[f'drop_{k % 3}'], 150, 7000, 1 + 0.06 * (k % 4)), t + 0.3, -17, 0.15)
cell.put(shape(R['bowl'], 300, 5000, 1.05), 30.45, -24, -0.1)
cell.put(shape(R['sip'][: int(0.5 * RATE)], 250, 6500, 1.05), 30.6, -25, 0, 0.05, 0.15)  # half of it he drinks
cell.put(shape(R['salt'], 500, 8000), 34.15, -28, 0.1, 0.15, 0.4)
cell.put(shape(R['fizz'], 300, 6500, 0.9), 34.65, -26, 0.1, 0.3, 0.6)  # rust eats the iron
cell.put(shape(R['bowl_b'], 200, 5000), 40.44, -19, -0.2)  # down with the bowl
cell.put(R['chain_b'], 40.66, -19, 0.05)
cell.put(shape(R['chain_d'], 200, 9000, 1.1), 40.86, -18, 0.05)
cell.put(shape(R['iron'], 60, 7000, 1.15), 41.06, -12.5, 0)  # it gives way
cell.put(shape(R['snap'], 300, 9000), 41.06, -15.5, 0)
for t, db, side in ((41.3, -21, -0.3), (41.38, -23, 0.35), (41.47, -26, 0.1)):
    cell.put(shape(R['tick'], 800, 12000, 1.4), t, db, side)  # bits of iron on the floor
# ------------------------------------------------ 41.55-44.15 the shoulders, the hole
for t, side in ((41.81, -0.15), (42.05, 0.15)):
    cell.put(shape(R['joint'], 150, 4000, 0.8), t, -17, side)
    cell.put(shape(R['knock'], 80, 1200, 1.2), t, -17, side)
cell.put(shape(R['cloth'], 150, 4500, 0.8), 42.3, -23, 0, 0.1, 0.2)  # cloth on wood
for t in (42.66, 42.8):
    cell.put(shape(R['bare'], 60, 2500, 1.1), t, -18, 0.1)
cell.put(shape(R['fall'], 40, 2500), 43.0, -11, 0)  # on his belly
cell.put(shape(R['knock'], 60, 1500, 0.8), 43.14, -15, 0)
cell.put(shape(R['bare'], 60, 2000, 0.9), 43.27, -20, 0)
for t in (43.68, 43.98):
    cell.put(shape(R['bare'], 60, 2500), t, -18, 0)
# ------------------------------------------------ 44.15-49 the fire in the snow
outside.put(shape(R['twig'], 200, 7000), 45.17, -14, -0.25)
outside.put(shape(R['whoosh'], 120, 5000, 1.1), 45.95, -19, -0.1, 0.05, 0.1)  # the leap
outside.put(shape(R['fall'], 35, 1200, 0.9), 46.24, -10, 0)  # into the snow
outside.put(shape(R['snow_pat'], 60, 4500, 0.75), 46.39, -13, 0)
outside.put(shape(R['snow_pat'], 300, 4500, 1.1), 46.7, -25, 0.2, 0.05, 0.2)  # what flew up comes down
for t in (47.16, 47.42, 47.68):
    outside.put(shape(R['snow_pat'][: int(0.2 * RATE)], 150, 3000, 1.2), t, -24, -0.2)  # he pats the snow
outside.put(shape(R['iron'], 60, 1500, 0.75), 46.62, -30, 0.3)

# ------------------------------------------------ rooms, then together with the voice
dry = np.zeros_like(hall.x)
for bus, seconds, dark, wet in ((hall, 1.1, 2600, 0.055), (cell, 0.6, 2200, 0.05), (outside, 0.25, 1500, 0.01)):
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
out = dry[:N] * peak + said[:, None]
out[-int(0.35 * RATE) :] *= np.linspace(1, 0, int(0.35 * RATE))[:, None] ** 0.7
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
(dry[:N] * peak * 10 ** (gain / 20)).astype(np.float32).tofile(raw)
subprocess.run(['ffmpeg', '-y', '-v', 'error', *as_is, '-c:a', 'pcm_s24le', effects], check=True)
os.remove(raw)
print(f'sound: {sys.argv[3]}, voice and effects, gain {gain:.1f} dB')
