"""Generate a multi-voice episode voiceover with ElevenLabs Text to Dialogue (eleven_v4).

The API key comes from ELEVENLABS_API_KEY, loaded from the project's .env (never printed).

  python -I tools/elevenlabs_dialogue.py studio/public/ep33_crumple/dialogue.json \
      studio/public/ep33_crumple/takes --n 2

dialogue.json:
  {"voices": {"narrator": "<voice_id>", "boss": "<voice_id>"},
   "lines": [{"who": "narrator", "text": "[fast] ..."}, {"who": "boss", "text": "..."}]}

Each take is saved as take_<seed>.mp3 and take_<seed>.wav with its duration and words per minute printed.
"""
import argparse, json, os, re, subprocess, sys, wave

from dotenv import load_dotenv

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = os.path.join(ROOT, "studio", "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe")
load_dotenv(os.path.join(ROOT, ".env"))

from elevenlabs import ElevenLabs  # noqa: E402  (needs the key in the environment first)


def words(lines):
    text = " ".join(re.sub(r"\[[^\]]*\]", " ", l["text"]) for l in lines)
    return len(re.findall(r"\S+", text))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dialogue")
    ap.add_argument("out_dir")
    ap.add_argument("--n", type=int, default=1, help="number of takes")
    ap.add_argument("--seed", type=int, default=100, help="first seed")
    ap.add_argument("--model", default="eleven_v4")
    args = ap.parse_args()

    spec = json.load(open(args.dialogue, encoding="utf-8"))
    voices, lines = spec["voices"], spec["lines"]
    inputs = [{"text": l["text"], "voice_id": voices[l["who"]]} for l in lines]
    n_words = words(lines)
    os.makedirs(args.out_dir, exist_ok=True)

    client = ElevenLabs()
    for i in range(args.n):
        seed = args.seed + i
        raw = client.text_to_dialogue.with_raw_response.convert(
            inputs=inputs, model_id=args.model, language_code="ar",
            output_format="mp3_44100_192", seed=seed)
        with raw as r:
            data = b"".join(r.data)
            chars = r.headers.get("x-character-count")
        mp3 = os.path.join(args.out_dir, f"take_{seed}.mp3")
        path = mp3[:-4] + ".wav"
        with open(mp3, "wb") as f:
            f.write(data)
        # WAV output needs the Pro tier, so convert the 192k MP3 (Creator tier) locally.
        subprocess.run([FFMPEG, "-v", "error", "-y", "-i", mp3, "-ar", "44100", path], check=True)
        with wave.open(path) as w:
            dur = w.getnframes() / w.getframerate()
        print(f"{path}  {dur:.1f}s  {n_words / dur * 60:.0f} wpm  chars={chars}", flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
