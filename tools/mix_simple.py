# صوت + مؤثرات قليلة وواطية بأوقات محددة.
# usage: python -I mix_simple.py vo.wav out.wav "slap:5.3:-18" "click:46.3:-24" "whoosh:57.0:-24"
import sys, wave
import numpy as np, scipy.signal as s
sr = 48000; rng = np.random.default_rng(5)
with wave.open(sys.argv[1]) as wv:
    vsr, ch = wv.getframerate(), wv.getnchannels()
    vo = np.frombuffer(wv.readframes(wv.getnframes()), np.int16).astype(np.float32) / 32768
if ch > 1: vo = vo.reshape(-1, ch).mean(1)
if vsr != sr:
    from math import gcd
    g = gcd(sr, vsr); vo = s.resample_poly(vo, sr // g, vsr // g).astype(np.float32)
N = len(vo) + int(2.0 * sr); out = np.zeros(N, np.float32)
def hp(x, f): b, a = s.butter(2, f / (sr / 2), 'high'); return s.lfilter(b, a, x)
def lp(x, f): b, a = s.butter(2, f / (sr / 2), 'low'); return s.lfilter(b, a, x)
def bp(x, f0, f1): b, a = s.butter(2, [f0 / (sr / 2), f1 / (sr / 2)], 'band'); return s.lfilter(b, a, x)
def env(n, dec): return np.exp(-np.arange(n) / sr / dec)
def slap():
    L = int(.4 * sr); x = hp(rng.standard_normal(L), 600) * env(L, .02)
    t = np.arange(L) / sr; x += np.sin(2 * np.pi * 90 * t) * env(L, .05) * .8
    return x
def click():
    L = int(.12 * sr); x = hp(rng.standard_normal(L), 3000) * env(L, .004)
    L2 = int(.06 * sr); x[int(.05 * sr):int(.05 * sr) + L2] += hp(rng.standard_normal(L2), 2500) * env(L2, .003) * .7
    return x
def whoosh():
    L = int(.6 * sr); n = rng.standard_normal(L)
    a = np.sin(np.linspace(0, np.pi, L)) ** 2
    return bp(n, 400, 2500) * a
def pop():
    # فرقعة قصيرة ناعمة (متل فشارة): ضجيج بنطاق متوسط + ضربة واطية قصيرة
    L = int(.16 * sr); x = bp(rng.standard_normal(L), 350, 3200) * env(L, .012)
    t = np.arange(L) / sr; x += np.sin(2 * np.pi * (170 - 300 * t) * t) * env(L, .025) * .7
    return x
FX = {'slap': slap, 'click': click, 'whoosh': whoosh, 'pop': pop}
for spec in sys.argv[3:]:
    name, t, db = spec.split(':'); t = float(t); db = float(db)
    x = FX[name](); x = x / np.max(np.abs(x)) * 10 ** (db / 20)
    i = int(t * sr); n = min(len(x), N - i); out[i:i + n] += x[:n]
mix = out.copy(); mix[:len(vo)] += vo
mix = np.clip(mix, -.98, .98)
with wave.open(sys.argv[2], 'wb') as o:
    o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr)
    o.writeframes((mix * 32767).astype(np.int16).tobytes())
print('mix', round(N / sr, 2), 's')
