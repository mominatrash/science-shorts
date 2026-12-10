"""ep33 re-takes in Saudi dialect: each line is voiced inside its real neighbours (same request), then cut out
by the per-input voice segments. Key comes from the project .env via dotenv, never printed."""
import os, sys, json, base64
from dotenv import load_dotenv
ROOT = r"C:\Users\HP\Desktop\Projects\science-shorts"
load_dotenv(os.path.join(ROOT, ".env"))
from elevenlabs import ElevenLabs
NAR = "XdoLPWNt7ytn6BtU4FBf"
OUT = os.path.dirname(os.path.abspath(__file__))
jobs = {
  "mock": ["[fast, amused storyteller, Saudi dialect] مُهَنْدِس بْشَرِكَة سَيَّارَات قَرَّر يْصَمِّم سَيَّارَة قِدَّامْهَا يِنْطِعِج بالقَصْد. واللي حَوْلُه يِضْحَكُون:",
           "[mocking, laughing at him, Saudi dialect] سَيَّارَة مِن كَرْتُون؟",
           "[fast, Saudi dialect] لأَن وَقْتْهَا، الكُل مِقْتِنِع: كُل مَا كَانَت السَّيَّارَة أَقْسَى كُل مَا كَانَت أَأْمَن."],
  "boss": ["[fast, amused storyteller, Saudi dialect] كُل مَا كَانَت السَّيَّارَة أَقْسَى كُل مَا كَانَت أَأْمَن. ومُدِيرُه يْقُول لُه:",
           "[cutting in, dismissive, bossy, Saudi dialect] النَّاس تْحِب الحَدِيد!",
           "[fast, amused storyteller, Saudi dialect] بَس هُو يْكَمِّل يِرْسِم: قِدَّام السَّيَّارَة ووَرَا يِنْطَوُون زَي الوَرَق."],
  "inside": ["[fast, Saudi dialect] اللي يْأَذِيك بالحَادِث مُو الضَّرْبَة، هُو إِنَّك تُوقَف فَجْأَة.",
             "[fast, Saudi dialect] السَّيَّارَة القَاسْيَة تُوقَف بْلَحْظَة، وانْت دَاخِلْهَا تْكَمِّل بْنَفْس السُّرْعَة",
             "[fast, Saudi dialect] لِين يُوقْفَك الدِّرِكْسُون."],
}
only = [a for a in sys.argv[1:] if not a.isdigit()] or list(jobs)
SEEDS = [int(a) for a in sys.argv[1:] if a.isdigit()] or [411, 412, 413]
c = ElevenLabs()
for name in only:
    for seed in SEEDS:
        r = c.text_to_dialogue.convert_with_timestamps(inputs=[{"text": t, "voice_id": NAR} for t in jobs[name]],
              model_id="eleven_v4", language_code="ar", output_format="mp3_44100_192", seed=seed)
        p = os.path.join(OUT, f"{name}_{seed}")
        open(p + ".mp3", "wb").write(base64.b64decode(r.audio_base_64))
        segs = [{"i": s.dialogue_input_index, "s": s.start_time_seconds, "e": s.end_time_seconds} for s in r.voice_segments]
        json.dump(segs, open(p + ".json", "w"))
        print(name, seed, segs, flush=True)
