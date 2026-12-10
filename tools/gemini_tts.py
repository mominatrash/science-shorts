"""Generate several Gemini TTS takes of an episode voiceover and measure them.

Key: env GEMINI_API_KEY, or a file tools/.gemini_key (one line, never printed).

  python -I tools/gemini_tts.py --list-models
  python -I tools/gemini_tts.py --text studio/public/ep18_rain/vo_text.txt \
      --style studio/public/ep18_rain/vo_style.txt --out studio/public/ep18_rain/takes \
      --n 5 --voice Puck --temp 0.7
"""
import argparse, base64, json, os, sys, time, wave, urllib.request, urllib.error
import numpy as np

API = "https://generativelanguage.googleapis.com/v1beta"
HERE = os.path.dirname(os.path.abspath(__file__))


def key():
    k = os.environ.get("GEMINI_API_KEY", "").strip()
    if not k:
        p = os.path.join(HERE, ".gemini_key")
        if os.path.exists(p):
            k = open(p, encoding="utf-8").read().strip()
    if not k:
        sys.exit("No API key: set GEMINI_API_KEY or create tools/.gemini_key")
    return k


def call(url, body=None, timeout=300):
    req = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode("utf-8"),
                                 headers={"x-goog-api-key": key(), "Content-Type": "application/json"},
                                 method="GET" if body is None else "POST")
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            msg = e.read().decode("utf-8", "replace")[:400]
            if e.code in (429, 500, 503) and attempt < 4:
                wait = 15 * (attempt + 1)
                print(f"  HTTP {e.code}, retry in {wait}s", flush=True)
                time.sleep(wait)
                continue
            sys.exit(f"HTTP {e.code}: {msg}")


def list_models():
    d = call(f"{API}/models?pageSize=200")
    for m in d.get("models", []):
        if "tts" in m["name"].lower():
            print(m["name"], "-", m.get("displayName", ""))


def analyse(pcm, sr):
    x = pcm.astype(np.float32) / 32768
    hop = int(0.01 * sr)
    n = len(x) // hop
    db = 20 * np.log10(np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1)) + 1e-9)
    sil = db < -42
    gaps, i = [], 0
    while i < n:
        if sil[i]:
            j = i
            while j < n and sil[j]:
                j += 1
            if i > 0 and j < n:
                gaps.append((j - i) * 0.01)
            i = j
        else:
            i += 1
    long_ = [g for g in gaps if g >= 0.5]
    return len(x) / sr, max(gaps or [0]), len(long_), sum(g - 0.3 for g in gaps if g > 0.3)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--list-models", action="store_true")
    ap.add_argument("--text")
    ap.add_argument("--style")
    ap.add_argument("--out")
    ap.add_argument("--n", type=int, default=5)
    ap.add_argument("--voice", default="Puck")
    ap.add_argument("--model", default="gemini-2.5-flash-preview-tts")
    ap.add_argument("--temp", type=float, default=0.7)
    ap.add_argument("--start", type=int, default=1, help="first take number")
    ap.add_argument("--style-as-system", action="store_true",
                    help="send style as systemInstruction (newer TTS models may read it aloud otherwise)")
    a = ap.parse_args()
    if a.list_models:
        return list_models()

    text = open(a.text, encoding="utf-8").read().strip()
    style = open(a.style, encoding="utf-8").read().strip()
    prompt = text if a.style_as_system else f"{style}\n\nTranscript:\n{text}"
    os.makedirs(a.out, exist_ok=True)
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "temperature": a.temp,
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": a.voice}}},
        },
    }
    if a.style_as_system:
        body["systemInstruction"] = {"parts": [{"text": style}]}
    url = f"{API}/models/{a.model}:generateContent"
    print(f"model={a.model} voice={a.voice} temp={a.temp} takes={a.n}", flush=True)
    for t in range(a.start, a.start + a.n):
        d = call(url, body)
        part = next(p for p in d["candidates"][0]["content"]["parts"] if "inlineData" in p)
        mime = part["inlineData"].get("mimeType", "")
        sr = 24000
        if "rate=" in mime:
            sr = int(mime.split("rate=")[1].split(";")[0])
        pcm = np.frombuffer(base64.b64decode(part["inlineData"]["data"]), dtype=np.int16)
        fn = os.path.join(a.out, f"take_{t:02d}.wav")
        w = wave.open(fn, "wb")
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes()); w.close()
        dur, mx, nlong, extra = analyse(pcm, sr)
        print(f"take_{t:02d}: {dur:5.1f}s  longest pause {mx:.2f}s  pauses>=0.5s: {nlong}  "
              f"excess pause time {extra:.1f}s", flush=True)


if __name__ == "__main__":
    main()
