# بيركّب الصوت + مؤثرات قليلة وواطية عند اللحظات المهمة (نفس sfx.py الأصلي)، بأوقات التسجيل الجديد.
# usage: python -I mix.py vo.wav warp.json out_mix.wav
import sys, json, wave
import numpy as np, scipy.signal as s
sr = 48000; rng = np.random.default_rng(3)
with wave.open(sys.argv[1]) as wv:  # ملفات AI Studio هيدرها مش نظامي
    vsr, ch = wv.getframerate(), wv.getnchannels()
    vo = np.frombuffer(wv.readframes(wv.getnframes()), np.int16).astype(np.float32) / 32768
if ch > 1: vo = vo.reshape(-1, ch).mean(1)
if vsr != sr:
    from math import gcd
    g = gcd(sr, vsr); vo = s.resample_poly(vo, sr // g, vsr // g).astype(np.float32)
W = json.load(open(sys.argv[2]))
P = np.array(W["pairs"])
to_new = lambda t: float(np.interp(t, P[:, 1], P[:, 0], right=P[-1, 0] + (t - P[-1, 1])))
dur = len(vo) / sr + 1.5; N = int(dur * sr); out = np.zeros(N, np.float32)
def hp(x, f): b, a = s.butter(2, f / (sr / 2), 'high'); return s.lfilter(b, a, x)
def lp(x, f): b, a = s.butter(2, f / (sr / 2), 'low'); return s.lfilter(b, a, x)
def env(n, dec): return np.exp(-np.arange(n) / sr / dec)
def crack():
    L = int(.5 * sr); x = np.zeros(L)
    for k in range(9):
        o = int(rng.uniform(0, .16) * sr); n = int(.03 * sr)
        x[o:o + n] += hp(rng.standard_normal(n), 1500) * env(n, .004) * rng.uniform(.4, 1)
    tail = int(.35 * sr); x[:tail] += hp(rng.standard_normal(tail), 2500) * env(tail, .06) * .15
    return x
def boom():
    L = int(1.6 * sr); t = np.arange(L) / sr
    f = 55 * np.exp(-t * .6); ph = 2 * np.pi * np.cumsum(f) / sr
    return np.sin(ph) * env(L, .45) + lp(rng.standard_normal(L), 300) * env(L, .25) * .6
def snap():
    L = int(.25 * sr); x = hp(rng.standard_normal(L), 2000) * env(L, .012)
    x[:200] += np.linspace(1, 0, 200); return x
def put(t, x, db):
    x = x / np.max(np.abs(x)) * 10 ** (db / 20); i = int(t * sr); n = min(len(x), N - i); out[i:i + n] += x[:n]
for tref, fn, db in [(3.62, crack, -21), (17.9, boom, -20), (32.53, crack, -19), (65.19, snap, -24)]:
    put(to_new(tref), fn(), db)
mix = out.copy(); mix[:len(vo)] += vo[:N]
mix = np.clip(mix, -.98, .98)
with wave.open(sys.argv[3], "wb") as o:
    o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr)
    o.writeframes((mix * 32767).astype(np.int16).tobytes())
print("mix", round(dur, 2), "s; sfx at", [round(to_new(t), 2) for t in (3.62, 17.9, 32.53, 65.19)])
