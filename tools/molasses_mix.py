#!/usr/bin/env python3
"""The sound of the molasses scene: voice, a low bed, a small plucked tune, and one effect on each action. Writes studio/public/ep_molasses/mix.wav (stereo, 48 kHz, about -14 LUFS)."""
import subprocess, os, wave
import numpy as np
ST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'studio'); PUB = os.path.join(ST, 'public'); SR = 48000; D = 152 / 30; N = int(D * SR)
SFX, BR = 'ep33_crumple/sfx/', 'ep34_bridge/'; rng = np.random.default_rng(4)
def load(p, ss=0.0, dur=None):
    a = ['ffmpeg', '-v', 'error', '-ss', str(ss)] + (['-t', str(dur)] if dur else []) + ['-i', os.path.join(PUB, p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.run(a, capture_output=True, check=True).stdout, np.float32).astype(float); return x / (np.abs(x).max() + 1e-9)
def lp(x, fc, hp=None):  # brick filters in the frequency domain, soft at the edges
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / (1 + (f / fc) ** 6)
    if hp: g = g * (1 - 1 / (1 + (f / hp) ** 6))
    return np.fft.irfft(X * g, len(x))
def env(n, a, r): t = np.arange(n) / SR; L = n / SR; return np.clip(t / max(a, 1e-4), 0, 1) * np.clip((L - t) / max(r, 1e-4), 0, 1)
fx = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2))
def put(b, x, at, db, pan=0.0):
    i = int(at * SR); x = x[max(0, -i):]; i = max(0, i); x = x[:max(0, N - i)] * 10 ** (db / 20); b[i:i + len(x), 0] += x * np.cos((pan + 1) * np.pi / 4) * 1.414; b[i:i + len(x), 1] += x * np.sin((pan + 1) * np.pi / 4) * 1.414
def pluck(f, L=0.5, br=0.5):  # a plucked string
    n = int(SR / f); b = rng.uniform(-1, 1, n); b = np.convolve(b, np.ones(3) / 3, 'same'); y = np.zeros(int(L * SR)); y[:n] = b
    for k in range(n, len(y), n): m = min(n, len(y) - k); p = y[k - n:k]; y[k:k + m] = (0.985 * (br * p + (1 - br) * np.roll(p, 1)))[:m]
    return y / (np.abs(y).max() + 1e-9) * env(len(y), 0.002, 0.12)
def blob(f0, f1, L):  # a wet drop
    t = np.arange(int(L * SR)) / SR; f = f0 + (f1 - f0) * (t / L) ** 0.6; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / L * 4) * np.clip(t / 0.004, 0, 1)
def noise(L): return rng.standard_normal(int(L * SR))
# bed: the street, then the flood
put(bed, load(SFX + 'street_amb.mp3', 1, 2.9) * env(int(2.9 * SR), 0.02, 0.35)[:int(2.9 * SR)][:len(load(SFX + 'street_amb.mp3', 1, 2.9))], 0, -23)
r = load(BR + 'river_bed.mp3', 1.0, 2.5); put(bed, r * env(len(r), 0.12, 0.1), 2.62, -15)
n = lp(noise(2.45), 170, 32); n /= np.abs(n).max(); t = np.arange(len(n)) / SR; put(bed, n * np.clip(t / 0.05, 0, 1) * (0.7 + 0.3 * np.sin(2 * np.pi * 1.7 * t)), 2.62, -10)
n = lp(noise(2.45), 900, 220); n /= np.abs(n).max(); put(bed, n * np.clip(t / 0.3, 0, 1) * (0.7 + 0.3 * np.sin(2 * np.pi * 5.1 * t + 1)), 2.62, -17)
# the little tune: plucked, light; it stops dead at "suddenly" and gallops off with the wave
G = {'g': 196.0, 'a': 220.0, 'b': 246.9, 'c': 261.6, 'd': 293.7, 'e': 329.6, 'f': 349.2, 'G': 392.0, 'A': 440.0, 'B': 493.9, 'C': 523.3, 'D': 587.3, 'E': 659.3}
for i, k in enumerate(['c', 'G', 'e', 'G', 'a', 'G', 'e', 'G', 'd', 'G', 'f', 'G']): put(mus, pluck(G[k], 0.45), 0.02 + i * 0.165, -16 if i % 2 else -13.5, 0.25 if i % 2 else -0.2)
for i, k in enumerate(['c', 'c', 'e', 'c', 'e', 'G', 'e', 'G', 'C', 'G', 'C', 'E', 'D', 'C']): put(mus, pluck(G[k], 0.4, 0.6), 2.98 + i * 0.139, -17 if i % 3 else -14.5, 0.2 * (-1) ** i)
put(mus, pluck(G['c'] / 2, 0.6), 4.93, -14); put(mus, pluck(G['C'], 0.5), 4.93, -16)
# actions
for i in range(9): put(fx, blob(420 + 90 * (i % 3), 900 + 130 * (i % 4), 0.05), 0.03 + i * 0.085 + 0.012 * (i % 3), -25, 0.3)
c = load(SFX + 'can_crunch.mp3', 0, 0.12); put(fx, lp(c, 5200, 700) * env(len(c), 0.002, 0.06), 0.8, -13, 0.05)  # the bite
put(fx, load(BR + 'whoosh.mp3', 0, 0.8), 0.94, -15)
for a, p in [(1.76, -0.3), (1.84, 0.4), (1.93, -0.5), (2.02, 0.2)]: x = lp(noise(0.55), 7000, 1500); put(fx, x / np.abs(x).max() * env(len(x), 0.006, 0.45), a, -24, p); put(fx, blob(240, 520, 0.09), a, -17, p)
g = load(SFX + 'metal_fold.mp3', 0, 0.62); put(fx, g * env(len(g), 0.05, 0.08), 2.02, -15)  # the wall strains
put(fx, load(BR + 'whoosh.mp3', 0, 0.5), 2.0, -14)
t = np.arange(int(0.32 * SR)) / SR; put(fx, sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) * a for f, d, a in [(2310, 26, 1), (3720, 34, 0.6), (5480, 48, 0.4)]) / 2 * np.clip(t / 0.001, 0, 1), 2.27, -14, 0.1); put(fx, blob(300, 760, 0.1), 2.29, -13)  # the rivet; the cap pops
put(fx, load(SFX + 'crash_hard.mp3', 0, 1.3), 2.62, -5); put(fx, load(SFX + 'iron_thud.mp3', 0, 0.9), 2.62, -7)
t = np.arange(int(0.9 * SR)) / SR; put(fx, np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t * 9)) / SR) * np.exp(-t * 4.6) * np.clip(t / 0.003, 0, 1), 2.62, -4)  # the thump
for a, p, d in [(2.86, 0.6, -19), (3.02, -0.6, -20), (3.3, 0.5, -22)]: put(fx, load(SFX + 'iron_thud.mp3', 0, 0.35) * env(int(0.35 * SR), 0.002, 0.2)[:len(load(SFX + 'iron_thud.mp3', 0, 0.35))], a, d, p)
h = load(BR + 'boot_1.mp3', 0, 0.14); h = lp(h, 3800, 180); h = h / np.abs(h).max() * env(len(h), 0.001, 0.07)
b = 3.05
while b < 4.98:  # the gallop: three beats and a gap
    for k, dt in enumerate((0, 0.075, 0.15)): put(fx, h * (1, 0.8, 0.95)[k], b + dt, -11 if b > 3.8 else -15, -0.25)
    b += 0.37
s = lp(noise(0.5), 2600, 300); put(fx, s / np.abs(s).max() * env(len(s), 0.02, 0.4), 3.53, -15); put(fx, blob(180, 90, 0.16), 3.55, -8)  # the plate lands
put(fx, load(BR + 'whoosh.mp3', 0, 0.6), 3.92, -17); put(fx, blob(420, 260, 0.08), 4.42, -13)  # the cap comes home
put(fx, lp(c, 5200, 700) * env(len(c), 0.002, 0.06), 4.66, -12, 0.1)  # the second bite
# voice, and everything else steps back under it
w = wave.open(os.path.join(PUB, 'ep_molasses', 'vo.wav')); v = np.frombuffer(w.readframes(-1), np.int16) / 32768; v = v[:N]; v = np.pad(v, (0, N - len(v))); v = lp(v, 15000, 75); X = np.fft.rfft(v); f = np.fft.rfftfreq(N, 1 / SR); v = np.fft.irfft(X * (1 + 0.35 * np.exp(-((np.log2(f + 1) - np.log2(3200)) / 0.8) ** 2)), N)
e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); lv = np.maximum(e, 1e-4); gain = np.clip((0.075 / lv) ** 0.35, 0.7, 1.7); v = v * np.convolve(gain, np.hanning(4801) / np.hanning(4801).sum(), 'same'); v /= np.sqrt((v ** 2).mean()) / 0.105
d = np.convolve(np.clip(e / 0.05, 0, 1), np.hanning(3841) / np.hanning(3841).sum(), 'same'); hit = np.zeros(N); i = int(2.6 * SR); hit[i:i + int(0.12 * SR)] = 1; hit = np.convolve(hit, np.hanning(4801) / np.hanning(4801).sum(), 'same')
duck = 10 ** (-(5.5 * d * (1 - 0.7 * hit)) / 20); m = np.stack([v, v], 1) + (fx + bed + mus) * duck[:, None]
m[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))[:, None]
def lufs(x):
    p = '/tmp/_mol.wav'; save(p, x); o = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; o = o[o.rindex('Summary'):]; os.remove(p); return float(o.split('I:')[1].split()[0]), float(o.split('Peak:')[1].split()[0])
def save(p, x): y = (np.clip(x, -1, 1) * 32767).astype(np.int16); q = wave.open(p, 'wb'); q.setnchannels(2); q.setsampwidth(2); q.setframerate(SR); q.writeframes(y.tobytes()); q.close()
def limit(x, c=0.82):  # look-ahead limiter
    a = np.abs(x).max(1); w = 240; k = np.lib.stride_tricks.sliding_window_view(np.pad(a, (w, w)), 2 * w + 1).max(1); g = np.minimum(1, c / np.maximum(k, 1e-9)); return x * np.convolve(np.pad(g, w, 'edge'), np.hanning(2 * w + 1) / np.hanning(2 * w + 1).sum(), 'valid')[:, None]
y = m
for _ in range(4): L, P = lufs(limit(y)); y = y * 10 ** ((-14 - L) / 20)
y = limit(y); print('LUFS, true peak:', lufs(y)); save(os.path.join(PUB, 'ep_molasses', 'mix.wav'), y)
for n, x in (('voice', np.stack([v, v], 1)), ('rest', (fx + bed + mus) * duck[:, None])): print(n, ' '.join(f"{20 * np.log10(np.sqrt((x[int(a * SR):int((a + .5) * SR)] ** 2).mean()) + 1e-6):.0f}" for a in np.arange(0, 5, .5)))
