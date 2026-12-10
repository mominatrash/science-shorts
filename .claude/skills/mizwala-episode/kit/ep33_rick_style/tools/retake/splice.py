"""Splice chosen Saudi re-takes into vo_v1.wav. Usage: splice.py OUT.wav mock=411 boss=411 inside=411 [--preview]"""
import wave, numpy as np, subprocess, sys, os
FF = r"C:/Users/HP/Desktop/Convertly/tools/ffmpeg.exe"
D = os.path.dirname(os.path.abspath(__file__))
VO = r"C:/Users/HP/Desktop/Projects/science-shorts/studio/public/ep33_crumple/vo_v1.wav"
SLOT = {"mock": (5.10, 6.33), "boss": (11.80, 13.15), "inside": (42.45, 45.99)}
def rd(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float), w.getframerate()
def env(a, sr):
    h = int(sr*0.01); n = len(a)//h; return 20*np.log10(np.sqrt((a[:n*h].reshape(n, h)**2).mean(1))+1e-9)
def take(name, seed, slot_len, sr):
    a, _ = rd(os.path.join(D, f"c_{name}_{seed}.wav")); e = env(a, sr); on = np.where(e > e.max()-35)[0]
    s, t = max(0, on[0]-2)*441, min(len(a), (on[-1]+3)*441); a = a[s:t]
    L = len(a)/sr
    if L > slot_len:                                     # fit the slot with a gentle speed-up (never above 1.15)
        k = min(L/slot_len, 1.15)
        tmp_i, tmp_o = os.path.join(D, "_i.wav"), os.path.join(D, "_o.wav")
        w = wave.open(tmp_i, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(a.astype(np.int16).tobytes()); w.close()
        subprocess.run([FF, "-v", "error", "-y", "-i", tmp_i, "-af", f"atempo={k:.4f}", tmp_o], check=True)
        a, _ = rd(tmp_o)
    return a
def build(choice):
    o, sr = rd(VO); out = o.copy()
    rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 300]**2))
    for name, seed in choice.items():
        t0, t1 = SLOT[name]; a, b = int(t0*sr), int(t1*sr)
        c = take(name, seed, t1-t0, sr); c = c*(rms(o[a:b])/rms(c))
        n = min(len(c), b-a); f = int(0.008*sr)
        c[:f] *= np.linspace(0, 1, f); c[n-f:n] *= np.linspace(1, 0, f)
        out[a:b] = 0; out[a:a+n] = c[:n]
    return out, sr
def save(p, a, sr):
    w = wave.open(p, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes(np.clip(a, -32768, 32767).astype(np.int16).tobytes()); w.close()
if __name__ == "__main__":
    out = sys.argv[1]; choice = {k: int(v) for k, v in (x.split("=") for x in sys.argv[2:] if "=" in x)}
    if "--preview" in sys.argv:                          # one file per line: take 1, 2, 3 in context, 0.9 s apart
        name = list(choice)[0]; parts = []
        for seed in [int(x) for x in os.environ.get("SEEDS", "411 412 413").split()]:
            a, sr = build({name: seed}); t0, t1 = SLOT[name]
            parts += [a[int((t0-2.6)*sr):int((t1+1.6)*sr)], np.zeros(int(0.9*sr))]
        save(out, np.concatenate(parts), sr)
    else:
        a, sr = build(choice); save(out, a, sr)
    print("written", out)
