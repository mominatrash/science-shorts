# usage: python -I transcribe.py in.wav out.json [model]
import sys, json, time
from faster_whisper import WhisperModel
src, out = sys.argv[1], sys.argv[2]
name = sys.argv[3] if len(sys.argv) > 3 else "large-v3-turbo"
t0 = time.time()
import numpy as np, scipy.io.wavfile as wf, scipy.signal as sg
import wave  # ملفات AI Studio هيدرها مش نظامي، فبنقرا PCM مباشرة
with wave.open(src) as wv:
    sr, ch = wv.getframerate(), wv.getnchannels()
    a = np.frombuffer(wv.readframes(wv.getnframes()), np.int16).astype(np.float32) / 32768
if ch > 1: a = a.reshape(-1, ch).mean(1)
from math import gcd
g = gcd(16000, sr); audio = sg.resample_poly(a, 16000 // g, sr // g).astype(np.float32)
try:
    m = WhisperModel(name, device="cuda", compute_type="float16")
    segs, info = m.transcribe(audio, language="ar", word_timestamps=True, vad_filter=False, beam_size=5)
    segs = list(segs); dev = "cuda"
except Exception as e:
    print("cuda failed:", str(e)[:200]); dev = "cpu"
    m = WhisperModel(name, device="cpu", compute_type="int8")
    segs, info = m.transcribe(audio, language="ar", word_timestamps=True, vad_filter=False, beam_size=5)
    segs = list(segs)
words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 3)} for s in segs for w in s.words]
json.dump({"device": dev, "words": words, "text": " ".join(s.text for s in segs)}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(dev, len(words), "words", round(time.time() - t0, 1), "s")
