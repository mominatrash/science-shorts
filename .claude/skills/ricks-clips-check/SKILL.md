---
name: ricks-clips-check
description: Judge how close a video is to the Rick's Clips Shorts style and say, in plain words, how good it is and what differs most from the originals. It measures the video with the same tools the Rick's Clips reverse engineering used (shot length, dissolves, camera motion, light, colour, detail, held frames, loudness, narration pace) and compares every number with the ten reference Shorts. It also checks the research's 183 style patterns: some by measure, the rest by looking at stills and frame strips and reading the transcript. Use it whenever someone asks how close, similar or faithful their video, short, draft or render is to Rick's Clips (Ricks Clips, ricksclips), what differs from the original or the references, whether a shot is too dark, too green, too static or too fast, or asks to gauge, evaluate, score, judge or check a video against that style, even if they don't name this skill.
---

# Rick's Clips check

Says how close a video is to the Rick's Clips Shorts and what differs, in the maker's words: "your camera stands still 60 % of the time, theirs almost never stops", "the picture leans green", "your shots are shorter". The reference is the research on ten Rick's Clips Shorts (13,852 frames, 164 shots). `research/` keeps the parts of it this skill reads, and `research/README.md` lists them. The research's main document, `research/results/stage_03_patterns/01_MAIN_ANALYTICAL_DOCUMENT.md`, sums the style up in §2 ("The profile at a glance").

A video is judged on three levels:
1. **Checks.** 24 measured numbers (light, colour, motion, timing, sound), each set against the range of the ten originals.
2. **Measured patterns.** 30 of the research's 183 style patterns are decided by measure, with the thresholds their statements give.
3. **Judged patterns.** The other patterns (drawing, sets, effects, acting, script) are judged by you, from the stills, the frame strips and the transcript. Patterns about the sound mix go to the maker's ears.

Captions are not checked at all: no check measures them, and the 9 caption patterns are left out. The caption band is only found so that captions stay out of the picture measures.

The numbers see light, colour, motion, timing and sound. They do not see drawing, outlines, shading, how a figure is built or how a set is dressed. A bland build once passed 92 % of the measured checks and still looked like another channel beside the original. So never call a video close on the numbers alone.

Below, `SKILL_DIR` is this skill's folder (the one holding this file), and file paths are relative to it. Write the output folder next to the maker's video, not into `SKILL_DIR`.

## 1. Measure

First check whether whisper is installed:

```bash
python3 SKILL_DIR/scripts/transcribe.py --check
```

If it is not (exit code 3), offer to install it before measuring. It transcribes the narration for the script patterns. Installing it (`pip install openai-whisper`) brings PyTorch, several hundred MB, and whisper downloads its 140 MB `base` model on the first run. Install it only if the maker says yes. If they say no, measure without `--transcribe`: the script patterns are skipped and everything else is checked as usual.

```bash
python3 SKILL_DIR/scripts/measure.py VIDEO --out gauge-NAME --transcribe   # leave out --transcribe without whisper
```

- **Format.** The video must be vertical (9:16), like the references. Any frame rate and size works: it is sampled on a 24 fps grid at 540×960.
- **Shots.** If the maker has the shot list, pass the start of every shot in seconds: `--shots 0,3.2,7.9` or `--shots cuts.txt`. Give only visible joins (cuts and dissolves). The research counted a camera travelling through several framings as one shot, so a join that is only a camera move is not a boundary. Without a list, the script drafts shots with the research's detector, which can merge two shots joined by a long dissolve or split a fast whip. Say which you used.
- **Narration.** `--transcribe` writes the narration word by word (openai-whisper `base`, the research's model). Without it, 9 measured and 16 judged script patterns are skipped, and P002, P141 and P142 are checked without their word parts. The report and `to_judge.md` list what was skipped.
- **Time.** About 1–3 minutes for every 30 s of video (motion runs on all CPU cores). Run it in the background for long videos.
- **Output.**
  - `frames.csv`: one row per grid frame.
  - `shots.csv`: per-shot aggregates, in the research's columns.
  - `transitions.csv`.
  - `pairs.csv`: held frames.
  - `summary.json`: opening, ending, fades, loudness, sound bed and stereo.
  - `stills/`: the middle frame of every shot.
  - `strips/`: every third frame of every shot.
  - `words.json`: the narration word by word (with `--transcribe`).

## 2. Compare

```bash
python3 SKILL_DIR/scripts/compare.py gauge-NAME
```

It writes `report.md`, `report.json` and `to_judge.md`, and prints the report:
- **In words.** How close the video is, what is like theirs, the three biggest measured differences with the shots where they show, and which measured patterns do not hold.
- **Differences, biggest first.** Each check outside the range of the ten originals, ranked by how far outside it lies (in widths of their range). Then the checks that are like theirs.
- **Shots outside 90 % of their shots.** Single shots darker, greener or stiller than nearly all of the 164 reference shots.
- **Patterns.** The 30 measured patterns: whether each holds, yours against theirs. Then the patterns left to judge, and the ones for the ear.

What the checks mean, and their limits:
- **Camera moving / speed / zoom.** Camera motion is the whole picture's motion between frames, with the caption band left out. A big figure moving across a still frame can count as motion too. Their camera almost never stops: it is at rest about 8 % of the shot time.
- **Dissolves.** 113 of their 154 joins are dissolves, about six frames long. Dissolve length is the run of frames where the picture changes, so it is approximate.
- **New pictures per second.** The references update camera and bodies on every source frame (no animation on twos), at about 30 fps. Held frames lower this number.
- **Tint and hue shares.** These are measured on the coded R'G'B' values of the whole frame, so a large coloured set changes them as much as a grade does. Name the cause when you can see it in the stills.
- **Script patterns.** These rest on the whisper transcript: sentence ends come from its punctuation, and a word count from an ASR is good to a few percent. First-person hits may be quoted lines, so check them before calling them a difference.

## 3. Judge the rest

`to_judge.md` lists every pattern that numbers cannot decide, with the research's own statement, grouped by what to judge it from:
- **From the stills.** Drawing, figures, sets, light, colour.
- **From the frame strips.** Motion, acting, effects, staging over time.
- **From the transcript.** The script.
- **Only for some stories.** For example, an explosion ending.

Go through it pattern by pattern. Look at the stills and strips, read `words.json` if there is one, and write `gauge-NAME/judged.md`, one line per pattern:

```
P061 | no | the heads are drawn with a thin even line; theirs have a heavy outline that thins at the chin (shots 2, 4)
```

Answer with `yes`, `no` or `does not apply`, and say what you saw, with shots and times. Count a pattern only if you can see it in the video, or read it in the transcript. Where a statement speaks of captions, judge only the rest of it. Where a statement gives numbers you cannot measure by eye, judge the visible part and say so.

If the original Shorts are on this machine, put their frames beside the stills at full size. Choose the same kind of shot (an interior, a sunlit exterior, a close face). Extract a frame with:

```bash
ffmpeg -ss SECONDS -i ORIGINAL.webm -frames:v 1 -q:v 2 out.jpg
```

`research/results/stage_03_patterns/data/shot_frame_aggregates.csv` gives every reference shot's start (`start_f24`/24 s). `research/results/stage_03_patterns/data/videos.csv` maps V01–V10 to titles and YouTube IDs. Without the originals, judge from the statements alone and say so.

The sound patterns listed at the end of `to_judge.md` (voice, bed, effects at actions) need listening: pass them to the maker as questions. Do not judge them.

## 4. Answer

Start with how good the video is, in two or three sentences of your own. Base them on the report's "In words" and on your judged patterns. Then name the biggest differences in the maker's terms, biggest first. Each one gets:
- **What is wrong**, in the maker's words: "the camera is static", "too dark", "the heads have no outline".
- **The evidence.** A measured value against their range ("yours 0.9 s; theirs 1.8–5.5 s"), or the pattern and what you saw.
- **Where it shows**: the whole video, or which shots.

Keep measured and judged differences apart, so the maker knows which are numbers and which are your eye. Then say briefly what is already like theirs.

Give three counts as the summary:
- "N of 24 checks inside their range";
- "N of M measured patterns hold";
- "N of M judged patterns hold".

Do not give one closeness percentage. The judged part has no common scale with the measured part, so a single number would overstate how close the video is.

## Files

- `scripts/measure.py`: the measurement. It ports the research's stage-1 tools: frame metrics, global motion, update rate, shot detection and per-shot aggregation.
- `scripts/motion_lib.py`: the research's motion estimator, unchanged.
- `scripts/transcribe.py`: the narration, word by word (openai-whisper). `measure.py --transcribe` runs it in its own process.
- `scripts/compare.py`: the 24 checks and the report.
- `scripts/patterns.py`: the 30 measured patterns and `to_judge.md`.
- `scripts/reference.py`: reads the reference values from `research/`.
- `references/how_to_check.csv`: how each of the 214 registry records is checked.
  - `numbers`: measured.
  - `stills`, `frames`, `words`: judged by Claude.
  - `sound`: by ear.
  - `context`: only for some stories.
  - `captions`: not checked.
  - `rejected`, `one video`, `undeterminable`: the R, O and U records, which are not rules of the style.
- `research/`: the research results the skill reads (`research/README.md` lists them).
  - `research/results/stage_03_patterns/registry/patterns.csv`: every pattern with its statement, per-video values and exceptions.
  - `research/results/stage_03_patterns/data/`: the reference shots, joins, held frames, videos and loudness.
  - `research/results/stage_01_numerical/CONVENTIONS.md`: how the numbers were measured.
