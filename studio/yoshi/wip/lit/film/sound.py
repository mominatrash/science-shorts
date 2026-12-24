"""Sounds made from scratch, so nobody can claim them, and a table to put them on.

A scene has its own sound.py that fills a Mix; see scenes/harbour/sound.py. Every sound is mono, about -1..1.
"""
import subprocess

import numpy as np

RATE = 48000
rng = np.random.default_rng(3)


def time_(d):
    return np.arange(int(d * RATE)) / RATE


def full(x):
    return x / max(1e-6, np.abs(x).max())


def band(d, low, high, tilt=0.0):
    """noise between two pitches; tilt < 0 makes it darker"""
    n = int(d * RATE)
    f = np.fft.rfftfreq(n, 1 / RATE)
    gain = 1 / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4) * np.maximum(f, 20) ** tilt
    return full(np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * gain, n))


def slow(d, hz, depth=1.0):
    """a wandering loudness, about hz changes a second"""
    n = max(4, int(d * hz) + 3)
    return 1 - depth * np.interp(time_(d) * hz, np.arange(n), rng.uniform(0, 1, n))


# ---------------------------------------------------------------- places
def street(d):
    """an open quay: air, water lapping on stone, a distant murmur of voices"""
    air = band(d, 80, 900, -0.6) * 0.35
    lap = band(d, 250, 2200, -0.4) * slow(d, 1.7) ** 3 * 0.55
    talk = sum(band(d, f, f * 1.5) * slow(d, 4.5) ** 4 for f in (260, 420, 640, 980)) * 0.16
    return full(air + lap + talk)


def gull(d=0.5, pitch=1.0):
    """one cry: a bent, reedy note that falls"""
    t = time_(d)
    f = pitch * (1250 + 500 * np.sin(np.pi * np.minimum(1, t / d * 1.3)) - 500 * t / d)
    p = 2 * np.pi * np.cumsum(f) / RATE
    x = np.sin(p) + 0.6 * np.sin(2 * p + 0.4) + 0.35 * np.sin(3 * p) + 0.2 * np.sin(4 * p)
    return full(x * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.6 * (1 + 0.2 * np.sin(2 * np.pi * 31 * t)))


# ---------------------------------------------------------------- movements and things
def whoosh(d=0.55, bright=1.0):
    """the camera passes"""
    t = time_(d) / d
    low, high = band(d, 150, 900), band(d, 700, 3800 * bright)
    e = np.sin(np.pi * t**0.8) ** 2
    return full((low * (1 - t) + high * 0.6 * np.sin(np.pi * t) ** 2) * e)


def scribble(k=0):
    """one stroke of a pencil"""
    d = 0.085
    return full(band(d, 2600 + 500 * (k % 2), 5200) * np.sin(np.linspace(0, np.pi, int(d * RATE))) ** 1.5)


def tear(d=0.42):
    """a sheet comes off the pad"""
    e = np.minimum(1, time_(d) / 0.05) * np.exp(-3.5 * time_(d))
    return full(band(d, 1500, 9000) * slow(d, 90, 0.8) * e)


def horn(d):
    """two reeds a third apart, as car horns are, with the bark of the metal cone"""
    t, x = time_(d), 0
    for f0, g in ((415, 1), (523, 0.85)):
        for h in range(1, 15):
            wave = np.sin(2 * np.pi * f0 * h * t * (1 + 0.0012 * np.sin(2 * np.pi * 5 * t)) + h * 0.7)
            x = x + g * wave / h**0.75 * np.exp(-(((f0 * h - 2100) / 2300) ** 2))
    return np.tanh(full(x) * 1.7) * np.minimum(1, t / 0.012) * np.minimum(1, (d - t) / 0.03)


def boing(low, high, d):
    t = time_(d)
    return np.sin(2 * np.pi * np.cumsum(low + (high - low) * (t / d) ** 0.6) / RATE) * np.exp(-t * 9)


def thud(d=0.11):
    t = time_(d)
    body = np.sin(2 * np.pi * (95 * np.exp(-t * 14) + 50) * t) * np.exp(-t * 34)
    return body + rng.normal(size=len(t)) * np.exp(-t * 90) * 0.22


def pop(pitch=520, d=0.07):
    t = time_(d)
    return np.sin(2 * np.pi * (pitch * t + pitch * 6 * t * t)) * np.exp(-t * 55)


def flap(d=0.07):
    """one beat of a wing"""
    n = int(d * RATE)
    return np.convolve(rng.normal(size=n) * np.sin(np.linspace(0, np.pi, n)) ** 2, np.ones(18) / 18, 'same')


def crunch(d=0.16):
    """teeth in a crust"""
    x = np.zeros(int(d * RATE))
    for _ in range(26):
        i, n = int(rng.beta(1.4, 3) * len(x) * 0.8), int(rng.uniform(0.002, 0.007) * RATE)
        b = rng.normal(size=n) * np.exp(-np.linspace(0, 5, n)) * rng.uniform(0.3, 1)
        x[i : i + n] += b[: max(0, len(x) - i)]
    return full(x)


# ---------------------------------------------------------------- the table
class Mix:
    def __init__(self, seconds):
        self.out = np.zeros((int(RATE * seconds), 2), np.float32)

    def put(self, sound, at, loud, side=0.0, fade=0.004):
        """sound at a time in seconds; side -1 is left, 1 right"""
        x = sound.astype(np.float32) * loud
        k = min(int(fade * RATE), len(x) // 2)
        x[:k] *= np.linspace(0, 1, k)
        x[len(x) - k :] *= np.linspace(1, 0, k)
        x = np.stack([x * (1 - max(0, side)), x * (1 + min(0, side))], 1)
        i = int(at * RATE)
        n = min(len(x), len(self.out) - i)
        self.out[i : i + n] += x[:n]

    def put_file(self, path, at, loud, side=0.0, start=0, seconds=None):
        """a recording of your own: a voice, a sound effect"""
        cut = ['-t', str(seconds)] if seconds else []
        c = ['ffmpeg', '-v', 'error', '-ss', str(start), '-i', path, *cut, '-f', 'f32le', '-ac', '1', '-ar', str(RATE), '-']
        self.put(full(np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32)), at, loud, side)

    def save(self, path):
        x = np.tanh(self.out)
        c = ['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-']
        subprocess.run([*c, '-af', 'alimiter=limit=.85', '-c:a', 'pcm_s24le', path], input=x.astype(np.float32).tobytes(), check=True)
        print(f'sound: {path}, highest peak before limiting {np.abs(self.out).max():.2f}')
