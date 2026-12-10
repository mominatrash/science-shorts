# ricks-clips-check

An agent skill that judges how close a vertical video is to the Rick's Clips Shorts and says what differs. It measures the video the same way the reverse engineering of ten Rick's Clips Shorts measured them, and compares the numbers with the ten originals. It also checks the research's 183 style patterns, by measure or by eye. `SKILL.md` is the skill itself. `research/` holds the research results it compares against.

## Install

You need Python 3.9 or later and ffmpeg (with ffprobe).

```bash
git clone https://github.com/Beerwerd/ricks-clips-checker.git
cd ricks-clips-checker
pip install -r requirements.txt
```

`openai-whisper` transcribes the narration for the script patterns. It is optional and not in that list: it brings PyTorch (several hundred MB). The skill checks for it and offers to install it; without it, the script patterns are skipped and the rest runs.

Then, from that folder, make the skill visible to your agent by linking the folder into its skills folder.

Claude Code:

```bash
ln -s "$PWD" ~/.claude/skills/ricks-clips-check
```

Codex:

```bash
ln -s "$PWD" ~/.codex/skills/ricks-clips-check
```

Copy the folder instead of linking it if you prefer. Start a new session, then ask, for example: "How close is my_video.mp4 to Rick's Clips?"

## Run it by hand

```bash
python3 scripts/measure.py my_video.mp4 --out gauge-my_video --transcribe
python3 scripts/compare.py gauge-my_video
```

`gauge-my_video/report.md` is the measured report, and `to_judge.md` lists the patterns that need an eye. `SKILL.md` explains both.
