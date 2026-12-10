# Rick's Clips: research results used by the check

These files come from the reverse engineering of ten Rick's Clips Shorts. It measured them on a 24 fps grid: 13,852 frames, 164 shots, 10 videos (V01–V10). Only the files the skill reads are kept. Folders keep their original names, so the paths inside the documents still hold.

| File | What the skill uses it for |
|---|---|
| `results/stage_03_patterns/01_MAIN_ANALYTICAL_DOCUMENT.md` | The style profile: the 183 patterns (P001–P183) with numbers, exceptions and limits. §2 is the profile at a glance; §4 narration, §5 camera, editing and transitions, §6 visual style, §7 animation, §8 VFX, §9 post-processing, §10 sound, §11 across directions. Claude reads it when judging a pattern. |
| `results/stage_03_patterns/registry/patterns.csv` | All 214 records, one row each, with the statement, per-video values, base rate and exceptions. P001–P183 are the patterns. The R, O and U records were rejected, seen once, or undeterminable. `patterns.py` takes its thresholds and the statements in `to_judge.md` from here. |
| `results/stage_03_patterns/data/shot_frame_aggregates.csv` | Every reference shot's light, colour, motion and detail measures: the reference for the checks and the per-shot bands. |
| `results/stage_03_patterns/data/transitions.csv` | Every join: cut or dissolve, and the dissolve's length. |
| `results/stage_03_patterns/data/update_rate_per_shot.csv` | Held frames per shot (new pictures per second). |
| `results/stage_03_patterns/data/videos.csv` | The ten videos: titles, YouTube IDs, lengths. |
| `results/stage_03_patterns/data/audio_per_video.csv` | Loudness per video. |
| `results/stage_01_numerical/CONVENTIONS.md` | How the numbers were measured: frame grid, IDs, units, colour spaces. `scripts/measure.py` follows it. |

The documents cite other tables, frames and tools of the full research. Those are not part of this skill.
