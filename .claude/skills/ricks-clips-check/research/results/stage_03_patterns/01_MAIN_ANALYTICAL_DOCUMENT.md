# Stage 3 — Profile of style and construction regularities of the ten reference videos

Main analytical document (deliverable A). Machine-readable registry: `registry/patterns.jsonl` / `patterns.csv` (B); computations and code: `appendix/APPENDIX_INDEX.md` (C); visual and audio references: `visual_audio_index.csv` (D); coverage and control pass: `coverage/` (E). Folder index: `README.md`.

## 1. What this document is, and its limits

- **Sample:** ten vertical 1080×1920 YouTube Shorts of one channel (V01…V10, 39–67 s, 164 shots, 154 shot boundaries). Every statement is about this set only: nothing here says what the author does in other videos, why, or with which tools.
- **Sources:** Stage 1 numeric tables (statuses M measured / D derived / E estimated / U unavailable), 1,833 Stage 2 text records, and the reduced Stage 2 gallery (23,178 kept elements). For Stage 3 the per-video tables were first unified (`data/`, built by Sonnet 5.5 workers and checked by script); patterns were searched by Fable 5.2 analysts and then attacked in a separate control pass (same model family — an internal check, not an independent verification).
- **Record classes:** `P###` regularities; `O###` single observations; `R###` rejected or not confirmed hypotheses; `U###` questions that cannot be decided from the material. Only P records describe the style; O, R and U are kept so that nobody mistakes them for rules.
- **Evidence status** (per record): *confirmed in sample / подтверждено в выборке*, *tentatively supported / предварительно поддержано*, *hypothesis / гипотеза*, *not confirmed / не подтверждено*, *undeterminable / неопределимо*. A status describes the support inside these ten videos; it is not a probability.
- **Control verdict** (per record): upheld / refined / weakened / rejected / added / supplement. Records P175–P183, O006, O007 and R019 come from a later visual supplement pass; they were attacked by their own analyst but had no separate control pass ("supplement"), so read their statuses more cautiously. Where the control pass corrected a statement, the corrected statement is the one printed; the first wording is kept in the registry (`statement_before_control`), and a title marked "(revised)" may still carry the first wording — read the statement.
- **Things that limit every reading:** nobody listened to the audio (sound is described from signal measurements, ASR and spectrograms); many movement series are region-activity estimates, not tracks; hand and finger trajectories do not exist; category labels (shot scale, angle, move type, effect family, lighting) are keyword readings of Stage 1 free text; several tables exist only for some videos (those videos are "unknown", not "absent"); visual-style statements rest mainly on text records, confirmed on a limited number of comparison sheets (81 viewed in all of Stage 3); the gallery is not a random sample and no frequency was taken from picture counts; all data took part in the search, so every robustness check is internal.
- **Not contained here, on purpose:** no story, script, generation prompts or production steps.

## 2. The profile at a glance

Each line names the registry records behind it. Numbers are those that survived the control pass.

**Narration and script (D1).** One continuous voice-over at 201–235 words per minute, words covering 86–91 % of the running time (P001); no intro, outro, greeting, call to action or narrator "I" (P002, P010). Pauses are short and frequent — none reaches 0.5 s — and no dramatic pause precedes the reveal (P003, P017). The opening is a one-sentence statement of an oddity (alone in 8 videos, within two sentences in all 10; P005); a spoken question states the puzzle in the first third in 7 of 10 (P008); "You see," opens an explanation once per video (P007); the answer section starts at 0.55–0.75 of the running time (P009); the last sentence is a statement, the story outcome in 8 videos (P011). Characters are roles rather than names, no years are spoken, exact figures are rare (P013); 29–50 % of sentences open with So / But / And / Then / You see (P015); vocabulary is plain and spoken (P018).

**Camera, editing, transitions (D2).** 10–22 shots per video; short shots mixed with a few long takes of 5 s and more that hold about half of the running time and work as travels through several framings (P023, P024, P042). The frame is almost never locked off (rest about 8 % of shot time; P029); forward, expanding motion is the dominant move — net growth above 3 % in 112 of 161 known shots, the majority in 7 videos, not in V07, V09, V10 — and it is travel, not necessarily a closer final framing (P031). Moves come in chained phases of about a second, are compound (zoom with drift), ease in and out, and run through the shot boundaries (P030, P032, P033, P035). The default join is a cross-dissolve of about six frames (113 of 154 boundaries; V01 is cut-led) over two moving pictures, with a straight-line mix (P037, P038, P039, P043); 17 joins are motivated by an object in the scene (P040). Absent in all ten: fades through black or white, geometric wipes, title and end cards (P041).

**Visual style (D3).** One character construction throughout: oversized round pale head on a bean torso with stick limbs (P061); the head is the lightest large surface (P062) and about a fifth of the frame width in measured specimens (P075); characters are told apart by headwear or hair plus one garment colour and share one face vocabulary of a few line marks (P063, P064). Flat outlined figures stand in detailed, softly lit, volumetric sets with legible in-scene lettering (P066, P067, P072). Dark shots stay saturated in one hue family with a bright accent (P068); shots are built on two colour families (P069). From the supplement pass: a standing figure is about 2.6–4.7 head heights tall (P177); things held in the hand or lying on a table are about one head tall whatever their real size (median 0.94, 16 props in 7 videos; P176), while doors, vehicles and animals stay near life-size against the figure (9 cases, hypothesis; P180). The figure's ground shadow is mostly absent (none in 37 of 60 judged shots) and is drawn mainly in sunlit exteriors (18 of 25 against 5 of 35 elsewhere; 104 shots not judged; P178). Sunlit exteriors are 40 % of all shots and three videos have none (P175); in daylight the head keeps its normal fill, tinted or dimmed heads occur only outside daylight (P179). Deep focus is the rule (139 of 164 shots); a defocused background is the look of V09 (P181). Small lights carry a halo of about 55 px beyond the core in the four videos with figures (P182).

**Animation (D4).** Camera and body motion update on every source frame — no on-twos cadence (P076) — while faces are drawn states swapped in one frame and held (P077). Much of a figure's apparent motion is the camera's (P087); between actions figures hold a near-static pose (P081). Percussive actions go from a held pose to contact in 1–4 frames with the effect on the contact frame (P082). Mouths cycle only on quoted character lines (19 of 19 lines in the 7 videos that have them; P151).

**Effects (D5).** Effects appear in about three shots out of four; 16–31 registry records per minute correspond to about 7–14 effect moments (P094). A common repertoire — glows, star glints, sweat drops, sparks, debris, dust, light trails — in two drawing registers, soft volumes and flat outlined accents (P095, P096); most are small (half under 2 % of the frame; P101); colours named are white and warm, blue for the sweat drop and cold light (P109). In explosions the fireball precedes smoke by 3–13 frames (P103).

**Post-processing (D6).** One caption typography and one fixed position in all ten videos, words swapped instantly with no animation, as a separate top layer (P115–P118). Nothing else is laid over the picture; all other text lives inside the scene (P112, P113). No grain, no lens artefacts, no added shake or flash frames (P119, P120, P123); contrast is the stable grading quantity (P114).

**Sound (D7).** Master near −14 LUFS with a narrow loudness range (P125); loudness flat over the running time (P126); a continuous bed fills every pause (P127); a centred, practically mono mix (P128); one narrator voice in all ten (P129).

**Across directions.** A shot change changes only the picture: voice, caption and camera are at the join what they are at any other moment (P139). Where a sentence break and a join meet, the sentence starts first (56 cases against 3; P140). Captions follow the spoken word within about ±125 ms (P134) and after a pause precede the voice by about 90 ms (P171). No sound accent was found on joins, camera moves or movement, within stated detection limits (P157, P158); most effects are silent, sound going mainly to fire and explosions (P160). The opening starts everything at once on the first frame (P141); the ending puts the last caption word on the last frame with no fade (P142, P027). Reveal shots contain a pull-out more often than other shots (14 of 22 against 38 of 108; P163).

**What did not hold.** The dissolve "S-curve" was an artefact of sampling a ~30 fps source on the 24 fps grid (see the R records of D2); "a word is in progress at the join" is exactly the base rate of speech and is not a device by itself (P139); with the available narrative labels (each video has its own vocabulary) no dependence of join type, shot scale, shot length or effect use on narrative function was found — an absence of evidence, not established independence (R016); in-shot "light steps" were mostly fast camera moves; V05 and V10 do not form a separate visual "explainer" regime — V10 alone is the visual outlier of the set (R019, O007). All such records are listed at the end of each section.

## 3. How the sections below are organised

Sections 4–10 are the seven directions, section 11 the cross-direction regularities. Inside each: invariants in the sample → typical values and predominant solutions → conditional rules → sets of alternatives → negative regularities → rare and special devices → unresolved hypotheses → records that are not patterns. Some records describe the same thing from two analysts' sides (for example P028/P150, P149/P152, P151/P164); they are kept separate and linked through "Related".


## 4. Script, dramaturgy and narration (D1)

22 regularities.

#### Invariants in the sample (no known exception)

### P001 — One continuous voice-over carries the whole video at 200-235 words per minute

*Directions:* D1, D7 · *level:* video · *kind:* absolute-in-sample, typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* refined

One narration runs through each video at 201-235 words per minute; words cover 86-91 % of the running time in the nine videos with resolved gaps (V02 unknown).

- **words per video** (words; video; data E): n=10; median 219; 145 (V10, 39 s) - 244 (V03, 64 s); proportional to duration (Spearman 0.72, leave-one-out 0.62..0.85)
- **narration rate over the full length** (words/min; video duration; data D from E): n=10; median 223.8; mean 220.0; min 200.6 (V08), max 235.4 (V09); two videos near 200 (V07 201.0, V08 200.6), eight at 212-235
- **rate inside sentences** (words/s; sentence; data D from E): per-video median 3.46-4.44 (median of medians 3.95)
- **speech share of running time** (fraction; video; data E): 0.856-0.907 in nine videos (V02 0.994, contiguous ASR times)
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 (100 %). every video; rate from videos.csv n_words / dur_s_f24
- **Per video:** V01 231 w, 226.9 wpm; V02 236 w, 211.9; V03 244 w, 228.5; V04 216 w, 234.2; V05 161 w, 214.5; V06 237 w, 225.0; V07 205 w, 201.0; V08 218 w, 200.6; V09 220 w, 235.4; V10 145 w, 222.6
- **Base rate / comparison:** Not an association; reference distribution only. Per-shot check: 0 of 164 shots with speech share < 0.5 (appendix/d7_shot_loudness.csv).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median of the rate 222.6-225.0 wpm; range without the most influential video (V09) 200.6-234.2. Insensitive to thresholds (counts of ASR words).
- **Exception** (V07, V08): the two slowest videos (about 201 wpm) are still inside one regime: their sentence rate is 3.5-3.6 words/s and they have no longer pauses (max gap 0.34-0.38 s); the lower figure comes from slightly slower articulation, not from silent stretches — explained: yes
- **Limits:** ASR word times are estimates (E); V02 word times are contiguous, so its coverage (0.994) is an upper bound; Nobody listened: 'single voice' rests on spectrograms and f0 statistics (one harmonic track, f0 median 195-216 Hz in every video); the quoted character lines may be another voice (see P012).
- **Control pass (ctK1):** refined — the upper end "99 %" is V02, whose ASR has no gaps between words (timing artefact) Recomputed: from original asr_words.csv: 145-244 words, 200.7-235.4 wpm; union of word intervals 86-91 % in nine videos
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_video_script_profile.csv`, `stage_03_patterns/work/anA/appendix/d1_rate_over_time.csv`, `stage_03_patterns/work/anA/appendix/d7_shot_loudness.csv`, `stage_03_patterns/work/anA/appendix/robust_leave_one_out.csv`; supporting V01-D1-ASRW-000001, V10-D1-ASRW-000145; text V06-TXT-D7-0014, V08-TXT-D7-0002, V02-TXT-D7-0014, V01-TXT-D7-0022, V07-TXT-D7-0009; 3 rows in `visual_audio_index.csv`
- **Related:** P002, R001, P003, P133, P129
- **What it reflects:** The video is told, not shown with pauses: the narration is the continuous carrier and fixes the amount of script (about 3.7 words per second of running time).

### P002 — No intro and no outro: voice at full level within 0.1 s, last word 0.04-0.52 s before the end of the file

*Directions:* D1, D7 · *level:* video · *kind:* absolute-in-sample, negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

In all ten videos the first ASR word starts at 0.00 s and the 50 ms level of the mix is within 10 dB of the video's median level by 0.03-0.09 s (first voiced frame 0.05-0.25 s); the last word ends 0.04-0.52 s before the end of the audio (median 0.31 s) and the level stays above -30 dBFS until 0.0-0.28 s before the end. There is no musical lead-in, no silence before the first word, no tail or fade longer than about half a second and no closing sting after the narration.

- **time until level within 10 dB of the video median** (s; audio clock from 0; data M): n=10; median 0.06; 0.03 (V07) - 0.09 (V10)
- **first voiced frame (YIN)** (s; audio clock; data E): 0.05-0.25 (V09 0.23, V10 0.25)
- **tail after the last word** (s; audio end; data D from E): n=10; median 0.31; 0.035 (V05) - 0.523 (V10); values 0.20, 0.40, 0.35, 0.12, 0.04, 0.33, 0.45, 0.29, 0.19, 0.52
- **last time the level exceeds -30 dBFS, before the end** (s; audio end; data M): 0.0 (V05) - 0.28 (V10, V03); fade of the bed where measured about 0.2 s (V06: -25.8 dBFS at 62.95 s to -68.9 at 63.15 s)
- **Counts** (unit: video (start and end counted as one case each)): relevant 20, known 20, confirmed 20, exceptions 0, unknown 0, n/a 0; share of known: 20/20. 10 starts + 10 ends
- **Per video:** V01 start and end confirmed; V02 start and end confirmed; V03 start and end confirmed; V04 start and end confirmed; V05 start and end confirmed; V06 start and end confirmed; V07 start and end confirmed; V08 start and end confirmed; V09 start and end confirmed; V10 start and end confirmed
- **Base rate / comparison:** Opportunity set for the negative part: 10 starts and 10 ends, each could carry a lead-in or an outro; none does.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median of the tail 0.29-0.33 s; a 10 dB criterion instead of 6 or 15 dB moves the start time by <= 0.03 s (10 ms frames). Depends on E ASR times only for the 'tail' figure; the level profile is M.
- **Exception** (V10): longest tail (0.52 s): after the last word a short tonal accent (V10-AU-SFX015, 38.67-39.0 s) is registered; still under 0.6 s — explained: yes
- **Exception** (V05): the file ends 35 ms after the last word with the level still at -26 dBFS in the last frame (no fade at all) — explained: yes
- **Limits:** ASR assigns 0.00 s to the first word in all ten videos (E); the level figures are M (10 ms frames of the mixdown); Whether the very first sound is the voice or an effect cannot be heard; in V01, V06, V07, V09 a transient is registered in the first second together with the voice (see P132).
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_voice_onset_end.csv`, `stage_03_patterns/work/anA/appendix/d1_video_script_profile.csv`; supporting V06-AU-MU002, V03-AU-SIL001; text V06-TXT-D7-0015, V06-TXT-D7-0013, V03-TXT-D7-0015, V07-TXT-D7-0012, V05-TXT-D7-0010, V08-TXT-D7-0003; 13 rows in `visual_audio_index.csv`
- **Related:** P001, P010, P132
- **What it reflects:** The narration starts with the first frame and the video stops with the last word: no title card audio, greeting or sign-off time.

### P003 — Pauses are short, frequent and sit only at punctuation: about 26 per minute, median 0.23 s, none of 0.5 s

*Directions:* D1, D7 · *level:* event · *kind:* absolute-in-sample, negative, typical-range · *status:* confirmed in sample (short, frequent, none of 0.5 s); tentatively supported (placement only at punctuation, E) / подтверждено в выборке · *control pass:* refined

Pauses are short and frequent: 20-35 ASR gaps of >= 150 ms per minute, none of 0.5 s (longest 0.34-0.42 s; longest level dip 0.16-0.28 s). They sit mostly at sentence ends and clause marks (all ASR gaps; about three quarters of the level dips).

- **gaps >= 150 ms per minute** (1/min; video; data E): n=9; median 25.5; 20.3 (V09) - 34.6 (V03); at 200 ms 18.6-26.2; at 100 ms 21.4-35.8
- **gap length (gaps >= 150 ms)** (s; gap; data E): per-video median 0.22-0.28; Q3 0.26-0.30; maximum 0.34-0.42; counts >= 0.3 s: 2-8 per video; >= 0.4 s: 2 in total (V01 0.42, V05 0.40); >= 0.5 s: 0
- **total pause time (gaps >= 150 ms)** (share of running time; video; data E): 0.086-0.135 (4.2-8.7 s)
- **words between pauses >= 200 ms** (words; run; data E): median 5-9.5 (median of videos 7); max 21-55
- **quiet intervals below -30 dBFS** (count/min; s; video; interval; data M): 8.1-26.1 per min (median 16.4); median length 0.11-0.20 s; max 0.16-0.27 s
- **Counts** (unit: word boundary (9 videos)): relevant 1868, known 1868, confirmed 1868, exceptions 0, unknown 235, n/a 0; share of known: gaps >= 150 ms: 229/269 punctuated boundaries (85 %) vs 0/1599 unpunctuated (0 %). unknown = V02 boundaries; punctuated = 129 sentence ends + 140 clause marks
- **Per video:** V01 26 gaps>=150ms, max 0.42 s; V02 ASR gaps unknown; 9 quiet intervals, max 0.19 s; Stage 1 lists 38 level pauses of 0.12-0.36 s; V03 37, max 0.38; V04 26, max 0.38; V05 19, max 0.40; V06 32, max 0.36; V07 26, max 0.34; V08 28, max 0.38; V09 19, max 0.36; V10 16, max 0.36
- **Base rate / comparison:** P(gap >= 150 ms | sentence end) = 109/129 (84.5 %); P(gap | clause mark) = 120/140 (85.7 %); P(gap | no punctuation) = 0/1599. Independent measure: 60-90 % of the -30 dBFS quiet intervals (M) overlap an ASR gap >= 100 ms (103 of 138 in nine videos), the rest are short level dips inside words.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out: median rate 25.5-25.7/min, median maximum 0.37-0.38 s. Thresholds 100/150/200 ms change the rate (29.3 / 25.5 / 21.3 per min in the median) but not the placement or the upper limit. With a relative criterion (level 24 dB under the video median) no run of >= 100 ms exists in any of the ten videos (appendix/robust_threshold_sensitivity.csv).
- **Exception** (20 of 129 sentence ends without a gap >= 150 ms (13 with < 50 ms)): run-on delivery between two sentences, mostly before a sentence starting with And / But / So or inside a quoted exchange; no common position in the video — explained: partly
- **Limits:** V02 unknown for ASR gaps (contiguous word times); Whisper tends to place gaps at segment / punctuation boundaries, so the 'only at punctuation' part is partly a property of the tool - the independent check is the quiet-interval table; Pause lengths are bounded by the ASR time resolution (20 ms steps) and by the bed that fills the pauses (see P127); breathing or editing cannot be told apart.
- **Control pass (ctK1):** refined — the ASR gives no gap at all, not even 50 ms, at any unpunctuated boundary (84-90 % of boundaries are exactly contiguous): "only at punctuation" is a property of the recogniser timing (E). The level measure does not confirm it fully: 103 of 138 quiet intervals (75 %, anA table) overlap an ASR gap; by my version 82 of 125 are nearest a punctuated word end. The absolute -30 dBFS limit also counts more intervals in V10, which is 1.5 dB quieter (23 vs 17 per minute) Recomputed: nine videos: 229 gaps >= 150 ms = 109 at sentence ends + 120 at clause marks, 0 of 1,599 unpunctuated boundaries; 20-35 per minute; longest 0.34-0.42 s. Level-based quiet intervals >= 100 ms: 6-23 per minute at -30 dBFS, 6-20 per minute at 12 dB under each video's speech level; longest 0.16-0.28 s
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_pause_profile.csv`, `stage_03_patterns/work/anA/appendix/d1_pause_vs_boundary.csv`, `stage_03_patterns/work/anA/appendix/d1_pauses_all.csv`, `stage_03_patterns/work/anA/appendix/d1_longest_pauses.csv`, `stage_03_patterns/work/anA/appendix/d7_quiet_vs_punctuation.csv`, `stage_03_patterns/work/anA/appendix/robust_threshold_sensitivity.csv`; text V02-TXT-D7-0015, V04-TXT-D7-0005, V06-TXT-D7-0014, V08-TXT-D7-0002, V05-TXT-D7-0003; 3 rows in `visual_audio_index.csv`
- **Related:** P001, P127, P017
- **What it reflects:** Tightly cut delivery: breaks exist only as punctuation, are a quarter of a second long, and never become a rest - the reference for how much air the narration has.

### P005 — Opening line: a one-sentence paradoxical statement, in three forms

*Directions:* D1 · *level:* video · *kind:* absolute-in-sample, with-alternatives · *status:* confirmed in sample (same-family re-coding, not an independent reader) / подтверждено в выборке · *control pass:* refined

The opening is a statement in one of three forms (6 / 2 / 2); it states the oddity by itself in 8 videos and within the first two sentences in all 10.

- **length of the first sentence** (words; s; sentence; data D from E): words 15, 19, 12, 15, 5, 9, 15, 9, 9, 14 (median 13); duration 3.50, 5.46, 2.92, 3.70, 1.58, 2.08, 3.60, 3.14, 2.10, 3.56 s (median 3.3)
- **form** (category; video; data E (reading)): (a) He + past odd deed 6/10; (b) If you ... 2/10; (c) flat statement 2/10
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: statement of an oddity 10/10; form (a) 6/10. one opening per video
- **Per video:** V01 a; V02 a; V03 a; V04 a; V05 c; V06 a; V07 b; V08 a; V09 c; V10 b
- **Base rate / comparison:** Comparison group for 'He + past tense': 13 later sentences begin with 'He' or 'His' (in V01, V02, V03, V04, V05, V06, V08, V09) and all 13 are in the present tense ('He smashes', 'He bolts', 'He just sits', 'He slides'), so the past-tense deed is specific to the opening sentence (6 of 6 vs 0 of 13).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out: 'statement of an oddity' stays 9/9; form (a) 5/9 or 6/9. No thresholds.
- **Alternatives:** (a) He + past odd deed; (b) If you ..., you'll ...; (c) flat statement then contradiction
- **Limits:** classification by reading the ASR / caption text (E); 10 cases; Ten cases; the three forms are tied to the kind of video (story about 'him' vs explanation addressed to 'you'), which cannot be separated from topic.
- **Control pass (ctK1):** refined — the first sentence is odd by itself in 8/10; in V05 and V09 (form c) the oddity appears only with sentence 2 Recomputed: blind re-coding: same form class in 10/10 (a 6, b 2, c 2)
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_opening_closing_lines.csv`, `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`, `stage_03_patterns/work/anA/appendix/d1_sentences.csv`; supporting V01-NB01, V02-NB01, V03-NB01, V04-NB01, V05-NB01, V06-NB01, V07-NB01, V08-NB01 …; text V05-TXT-D1-0017
- **Related:** P006, P008, P019, P021
- **What it reflects:** The hook is the first sentence itself: an action or claim that raises 'why would anyone do that', said without preparation.

### P006 — Past-tense opening, present-tense telling

*Directions:* D1 · *level:* video · *kind:* absolute-in-sample, conditional · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

In the seven videos whose first sentence is in the past tense (V01, V02, V03, V04, V06, V08, V09) the narration switches to the present tense for the story itself, at the latest by sentence 4: V01 'His buddy just watches', V02 'an army is marching' (inside sentence 1), V03 'is laughing', V04 'Even if he robs it' (sentence 4), V06 'his rival copies it', V08 'two companies are racing', V09 'Imagine you're standing'. The three videos that open in the present (V05, V07, V10) stay in the present. In all ten the body of the story is told in the present tense; the past returns only for backstory inside explanations ('He's dug this mine for 10 years', 'back then, betting rooms didn't find out', 'some prison guards figured out', 'you caught it before you even realized').

- **tense of sentence 1 / of the body** (category; video; data E (reading)): past/present 7; present/present 3
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: present-tense body 10/10; past -> present switch 7/7 where the opening is past. 3 videos open in the present, so the switch does not apply there
- **Per video:** V01 past -> present (s2); V02 past -> present (within s1); V03 past -> present (s2); V04 past -> present (s4); V05 present; V06 past -> present (s2-3); V07 present/future; V08 past -> present (s2); V09 past -> present (s3); V10 present
- **Base rate / comparison:** Not an association; an invariant with one condition (opening tense).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out unchanged (9/9; 6/6 or 7/7).
- **Exception** (V04): the second sentence ('It came up right inside the vault') is still past: it completes the opening statement before the question 'But why?' — explained: yes
- **Limits:** tense read from the ASR / caption text; not coded sentence by sentence for all 154 sentences; ASR may mis-hear verb endings (V08 'saw' for 'sawed', V04 'stormed' vs caption form); the captions were consulted for the opening sentences.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`, `stage_03_patterns/work/anA/appendix/d1_sentences.csv`, `stage_03_patterns/work/anA/appendix/d1_opening_closing_lines.csv`
- **Related:** P005, P007
- **What it reflects:** The deed is reported as done ('He did X'), then the story is replayed as if happening now - the tense change marks the move from hook to story.

### P009 — The final answer section starts at 0.55-0.75 of the running time and lasts 14-29 s

*Directions:* D1 · *level:* video · *kind:* absolute-in-sample, typical-range · *status:* confirmed in sample (range under the stated reading; interpretive) / подтверждено в выборке · *control pass:* upheld

In every video one sentence opens the last part, in which the puzzle of the hook is resolved (mechanism explained or the twist played out). It starts at 0.551-0.750 of the running time (median 0.66; 23-48 s) and the section from there to the end lasts 13.9-29.3 s (median 19). The opening words are 'You see,' in five videos (V03, V04, V05, V06, V09) and 'That's when' (V02), 'That's because' (V10), 'Well,' (V07), 'Then summer comes and something weird happens.' (V08), 'So the rich guy pays up, and while ...' (V01) in the others. Before it comes the build-up (context, obstacles, mockery, the puzzle question); nothing of the mechanism is given away earlier except in V01, where the trick is named at 0.15 and the late section is a second twist.

- **start of the answer section** (share of running time; s; video; data D from E): 0.704, 0.714, 0.707, 0.750, 0.672, 0.649, 0.577, 0.551, 0.649, 0.591 (median 0.661); 43.0, 47.7, 45.3, 41.5, 30.3, 41.0, 35.3, 35.9, 36.4, 23.1 s
- **length of the answer section** (s; video; data D from E): 18.1, 19.1, 18.8, 13.9, 14.8, 22.2, 25.9, 29.3, 19.7, 16.0 (median 18.95)
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 inside 0.55-0.75. one turning sentence per video, coded by reading
- **Per video:** V01 0.704 (So ...); V02 0.714 (That's when); V03 0.707 (You see); V04 0.750 (You see); V05 0.672 (You see); V06 0.649 (You see); V07 0.577 (Well; question at 0.537); V08 0.551 (Then ...); V09 0.649 (You see); V10 0.591 (That's because)
- **Base rate / comparison:** Independent check with the Stage 1 narrative blocks: the last block labelled explanation/reveal or turn/twist starts at 0.55-0.82 (appendix/d1_block_sequence.csv, column last_X_or_T_rel_start) - same region, different coder.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median 0.649-0.672; range without V04 0.551-0.714. Sensitive to the choice of the turning sentence: taking the puzzle-restating question instead (V07) moves that video from 0.577 to 0.537.
- **Exception** (V01): two-step structure: the trick is explained at 0.15 ('it's called salting') and the section from 0.70 is a counter-twist (the buyer has dynamite) with the payoff at 0.90 — explained: yes
- **Exception** (V08): earliest turn (0.55) and no verbal explanation of the cause: the answer is carried by the picture and by the two parallel outcomes — explained: partly
- **Limits:** the turning sentence was chosen by reading (E); in V08 the cause is never said in words (the rails are only shown to expand), in V01 the first answer comes at 0.15; Ten stories; 'answer section' is a reading of the text, not a measured boundary.
- **Control pass (ctK1):** upheld — the blind coder named a second possible sentence in 7 videos (V01 at 0.15, others 0.54-0.82): the range holds for the stated reading only Recomputed: blind re-coding picks the same sentence in 10/10: 0.551-0.750 of the running time
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`, `stage_03_patterns/work/anA/appendix/d1_story_marker_positions.csv`, `stage_03_patterns/work/anA/appendix/d1_block_sequence.csv`, `stage_03_patterns/work/anA/appendix/d1_block_profile.csv`; supporting V02-NB05, V03-NB08, V04-NB06, V05-NB05, V06-NB10, V07-NB07, V09-NB07, V10-NB05 …; text V05-TXT-D1-0017
- **Related:** P007, P008, P019, P011
- **What it reflects:** Proportion of the story: roughly two thirds question, one third answer; the reveal is held back until well past the middle.

### P010 — No call to action, greeting, narrator 'I' or closing question anywhere in the ten scripts

*Directions:* D1 · *level:* set · *kind:* absolute-in-sample, negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

None of the ten narrations (154 sentences, 2,113 words) contains a greeting or channel reference, a request to like, follow, subscribe or comment, a 'part two' or 'next video' pointer, a summary of the lesson, or a first-person reference of the narrator ('I', 'my', 'we' outside quoted lines: 0). No video ends on a question; the last sentence is in all ten a statement about the story's outcome.

- **occurrences** (count; 154 sentences / 10 openings / 10 endings; data D from E): call to action 0; greeting / self-reference 0; narrator first person 0 (one 'my' inside the quoted line 'You're wrecking my railroad', V08); closing question 0
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 0 occurrences in 10 videos. opportunities: every opening, every ending, every sentence
- **Per video:** V01 none; V02 none; V03 none; V04 none; V05 none; V06 none; V07 none; V08 none; V09 none; V10 none
- **Base rate / comparison:** Opportunity set is explicit: 10 openings and 10 endings where such framing normally sits, and all 154 sentences for first-person narrator speech.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out unchanged (0 in any nine). Regex list in code/07_d1_structure_links.py; the texts were also read in full.
- **Limits:** ASR text only; on-screen end cards or buttons are outside this analyst's tables; Says nothing about titles, descriptions or end screens of the platform.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`, `stage_03_patterns/work/anA/appendix/d1_sentences.csv`, `stage_03_patterns/work/anA/appendix/d1_opening_closing_lines.csv`
- **Related:** P002, P011
- **What it reflects:** The video is pure story from first to last word; nothing addresses the viewer as an audience of a channel.

### P014 — Story time is advanced with spoken markers ('That night', 'The next morning', 'Then summer comes')

*Directions:* D1 · *level:* event · *kind:* absolute-in-sample, conditional · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

All seven third-person stories span more than one day or stage and say so in words, mostly at the start of a sentence, 2-4 times per video: V01 'And tomorrow ...', 'Next morning, ...'; V02 'That night, it pours.', 'The next morning, ...'; V03 'Race after race, ...', 'And by the fifth, ...', 'In the last race, ...'; V04 '... the next night', 'Then, one morning, ...', 'So every morning, ...'; V06 'But the night before opening, ...', 'The next morning, ...'; V07 'That night, ...', 'The next morning, ...', 'And every hour they drift, ...'; V08 'Then summer comes', 'In May, ...', 'By July, ...', 'On the hottest day ...'. The three videos addressed to 'you' (V05, V09, V10) have no such marker: they run in one continuous scenario.

- **time markers per video** (count; video; data D from E): 2, 2, 3, 3, 0, 2, 3, 4, 0, 0
- **Counts** (unit: video): relevant 10, known 10, confirmed 7, exceptions 0, unknown 0, n/a 3; share of known: 7/7 stories; 0/3 second-person videos. 19 markers
- **Per video:** V01 2; V02 2; V03 3; V04 3; V05 n.a. (0); V06 2; V07 3; V08 4; V09 n.a. (0); V10 n.a. (0)
- **Base rate / comparison:** Comparison: 19 markers in 7 stories vs 0 in 3 second-person videos; confounded with the kind of video by construction.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out 6/6 or 7/7.
- **Limits:** regex list + reading (E); whether the picture changes location or lighting at the same moment belongs to the D2/D3 analysts (scenes.csv has a time_jump_into field only for V03); Seven stories.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`, `stage_03_patterns/work/anA/appendix/d1_rhetoric_markers.csv`, `stage_03_patterns/work/anA/appendix/d1_sentences.csv`; supporting V02-NB03, V07-NB04, V08-NB05
- **Related:** P019, P013
- **What it reflects:** Ellipsis is verbal: the script jumps a night or a season in three words instead of showing time pass.

### P016 — Captions show the narration one word at a time (about 3 captions per second), two or three words when a function word leads

*Directions:* D1, D6 · *level:* event · *kind:* absolute-in-sample, typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

The burned-in captions are the script shown word by word: 68-83 % of the non-empty merged captions hold one word, 16-25 % two and at most 7 % three or more (maximum 3 words apart from OCR artefacts). There are 2.9-3.6 captions per second, each on screen for 5-8 frames in the median (0.21-0.33 s; quartiles 4-10 frames, longest 17-35 frames), following one another without a gap; captions cover 89-100 % of the frames. Multi-word captions are mostly a function word plus its content word ('into the wall,', 'the rich guy', 'for his fort.': 225 of 441) or function words only (87). Captions keep the script's punctuation and sentence capitals; no caption contains a sentence end in its middle in six videos (1-3 OCR-doubtful cases in V02, V04, V06; 12 in V07, from scene text mixed into the caption band).

- **words per caption** (share of captions; video; data E (OCR)): 1 word 0.68-0.83 (median 0.75); 2 words 0.16-0.25; >= 3 words 0.005-0.067
- **captions per second** (1/s; video; data M/E): 3.03, 3.10, 3.12, 3.49, 3.06, 3.29, 3.63, 2.87, 3.00, 3.04
- **caption duration** (frames at 24 fps; caption; data M): per-video median 5-8 (median 7); Q1 2-5, Q3 9-11; max 17-35
- **ASR words per caption** (ratio; video; data D): 0.92-1.31 (median 1.17)
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10. 1,827 non-empty merged captions
- **Per video:** V01 76 % one-word; V02 80 %; V03 75 %; V04 68 % (OCR noise); V05 83 %; V06 74 %; V07 76 % (OCR noise); V08 81 %; V09 73 %; V10 74 %
- **Base rate / comparison:** Not an association.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median one-word share 0.750-0.757; without V04 the minimum is 0.726.
- **Exception** (V04, V07): more multi-word and unreadable captions: the OCR band also caught in-scene lettering; not a different caption style — explained: yes
- **Limits:** caption text is OCR (E); V04 and V07 include on-screen scene text read by the OCR ('X RAY INSPECTION', 'CAPCOM', 'no GPS'), which inflates their multi-word and empty counts; visual styling of captions is another analyst's subject; Merging of caption events is Stage 1's (uncertain cases V01-UNC035, V02-UNC037, V04-UNC031, V07-UNC039).
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_caption_chunking.csv`, `stage_03_patterns/work/anA/appendix/d1_caption_chunk_rules.csv`, `stage_03_patterns/work/anA/appendix/d1_caption_lag.csv`; text V08-TXT-D1-0016, V06-TXT-D7-0017
- **Related:** P134
- **What it reflects:** The on-screen text is a word-level transcript paced by the voice - reading speed equals speaking speed.

### P018 — Plain spoken vocabulary: short words, contractions, few long words

*Directions:* D1 · *level:* video · *kind:* absolute-in-sample, typical-range · *status:* confirmed in sample (profile of ten scripts) / подтверждено в выборке · *control pass:* added

In all ten narrations (ASR text, 145-244 words) the mean word length is 3.86-4.47 letters with a median of 4; 57-72 % of the words have at most four letters and 2-13 % have eight or more; contracted forms (it's, doesn't, he's, gonna ...) occur 1.3-5.4 times per 100 words in every video; 52-68 % of the words of a script are distinct. Long technical words are single items (hypnagogia, technically, astronauts).

- **mean word length** (letters; ASR tokens; data D from E text): 10 videos, 3.86-4.47
- **contractions** (per 100 words; ASR tokens, possessive 's excluded; data D from E text): 1.3-5.4
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 inside the stated ranges (the ranges are the observed ones). 2,113 words
- **Per video:** V01 mean 3.86, >=8 letters 0.03, contractions 3.5/100; V02 mean 4.11, >=8 letters 0.059, contractions 1.3/100; V03 mean 3.97, >=8 letters 0.041, contractions 2.5/100; V04 mean 3.97, >=8 letters 0.037, contractions 3.2/100; V05 mean 4.3, >=8 letters 0.081, contractions 2.5/100; V06 mean 3.94, >=8 letters 0.017, contractions 1.7/100; V07 mean 4.34, >=8 letters 0.083, contractions 5.4/100; V08 mean 4.47, >=8 letters 0.128, contractions 1.8/100; V09 mean 3.95, >=8 letters 0.032, contractions 2.7/100; V10 mean 4.21, >=8 letters 0.034, contractions 2.1/100. ranges over videos
- **Base rate / comparison:** no outside reference corpus in the kit; the figures are a profile, not a contrast
- **Robustness:** each video inside the range by construction; the type-token share falls with script length (shortest script V10 has the highest)
- **Limits:** ASR text (E): spelling of numbers and contractions follows the recogniser; descriptive ranges; no comparison group
- **Evidence:** tables `stage_03_patterns/work/ctK1/appendix/K_g01_lexical_register.csv`
- **Related:** P004, P013, P015
- **What it reflects:** the script is written in everyday spoken English; rare terms appear once as the named subject

### P019 — Block structure: hook first (2-12 s), payoff last (starts at 0.83-0.94, 3-11 s), 6-13 blocks in between

*Directions:* D1 · *level:* episode · *kind:* absolute-in-sample, typical-range, with-alternatives · *status:* tentatively supported (order); confirmed in sample (timing as coded) / предварительно поддержано · *control pass:* upheld

Stage 1 divides each video into 6-13 narrative blocks (5.4-12.3 per minute; block length median 5.1-11.6 s, single blocks 1.1-18.6 s). In all ten the first block is the hook or premise (1.9-12.4 s, 6-43 words) and the last block is the payoff or resolution, starting at 0.832-0.935 of the running time (median 0.906) and lasting 3.1-11.0 s (11-34 words). Between them the order is not fixed, but: the hook is followed directly by setup/context in 6 videos (expected 0.8 if block order were random) and by an early explanation or development in the other 4; a block of explanation/reveal exists in 9 videos (not V08) and is the block immediately before the payoff in 5; obstacle/conflict blocks (6 videos) come before the first turn block in the four videos that have both.

- **number of blocks** (count; per minute; video; data E): 7, 6, 10, 7, 6, 13, 8, 7, 9, 7; 5.39-12.34 per min (median 7.9)
- **first block (hook)** (s; words; block; data E): 9.2, 12.4, 3.5, 7.7, 1.9, 2.4, 4.0, 3.3, 3.5, 3.6 s (median 3.6); 35, 43, 14, 30, 6, 10, 17, 9, 12, 14 words; two regimes: about 2-4 s (7 videos) and 8-12 s (V01, V02, V04, where the block also holds the first reaction / question)
- **last block (payoff)** (share of running time at start; s; words; block; data E): start 0.912, 0.891, 0.907, 0.890, 0.904, 0.908, 0.850, 0.832, 0.935, 0.921; length 5.4, 7.3, 6.0, 6.1, 4.3, 5.8, 9.2, 11.0, 3.6, 3.1 s (median 5.9); 20, 23, 19, 25, 14, 19, 32, 34, 15, 11 words
- **sequence of macro functions** (string; video; data E): V01 H X C X T T P; V02 H D C D X P; V03 H S S D D T D X K P; V04 H X D D T X P; V05 H D C X X P; V06 H S C C D D D D D X X T P; V07 H S C T D D X P; V08 H S C C T D P; V09 H S D Q D X X X P; V10 H S X D X K P (H hook, S setup, C conflict/obstacle, D development/action, T turn, X explanation/reveal, K climax, Q question, P payoff)
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: first = hook 10/10; last = payoff 10/10; explanation block 9/10; H>S 6/10. 80 blocks
- **Per video:** V01 H..P, 7 blocks; V02 H..P, 6; V03 H..P, 10; V04 H..P, 7; V05 H..P, 6; V06 H..P, 13; V07 H..P, 8; V08 H..P, 7 (no X); V09 H..P, 9; V10 H..P, 7
- **Base rate / comparison:** Bigram counts against the product of marginal frequencies (appendix/d1_block_bigrams.csv): H>S 6 observed vs 0.8 expected, X>P 5 vs 1.8, S>C 3 vs 0.6, D>X 6 vs 3.3. First = hook and last = payoff are near-definitional for labelled story blocks, so their value is the timing, not the label.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out: last-block start median 0.904-0.907 (range without V08 0.850-0.935); first-block median 3.5-3.6 s. With the uncorrected normalised labels first = hook would be 8/10 and last = payoff 7/10 (the corrections follow the original Stage 1 wording, see NOTES).
- **Exception** (V08): no explanation block: the cause (heat expansion) is shown, not told; the turn 'Then summer comes' starts the answer — explained: yes
- **Exception** (V07, V08): payoff block starts earlier (0.83-0.85) and is longer (9-11 s): both end with a two-sentence outcome instead of one closing line — explained: partly
- **Limits:** block boundaries and functions are Stage 1 interpretations with different wording per video (status E); 7 of 80 normalised labels were corrected here from the original wording (V04-NB01, V05-NB01 -> hook; V04-NB06 -> explanation; V04-NB07, V02-NB06, V08-NB07 -> payoff; V09-NB04 -> question); Stage 1 segmented each video separately with its own granularity (6 vs 13 blocks), so block counts are not strictly comparable; the n-gram result uses 70 transitions from ten sequences.
- **Control pass (ctK1):** upheld — blocks are E segmentations by different Stage 1 workers Recomputed: original Stage 1 wording: first block is hook / premise in 10/10, last block payoff / resolution in 10/10 (the unified labels give 8 and 7: anA's seven corrections are justified); 6-13 blocks; first block 1.9-12.4 s; last starts at 0.832-0.935
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_block_profile.csv`, `stage_03_patterns/work/anA/appendix/d1_block_sequence.csv`, `stage_03_patterns/work/anA/appendix/d1_block_bigrams.csv`, `stage_03_patterns/work/anA/appendix/d1_block_function_stats.csv`; supporting V01-NB07, V06-NB13, V08-NB07, V10-NB07; contradicting V08-NB05; text V05-TXT-D1-0017
- **Related:** P005, P009, P011
- **What it reflects:** Macro form of the story: immediate hook, a build-up whose parts vary, a late explanation, and a payoff that occupies the last tenth.


#### Typical values, ranges and predominant solutions

### P015 — Spoken-style sentence openers: 29-50 % of sentences start with So / But / And / Then / You see

*Directions:* D1 · *level:* event · *kind:* typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

60 of the 154 sentences (39 %) begin with a connector: But 16, So 13, And 11, You see 10, Then 5, Well 2, Now 1, Meanwhile/While 2. Per video the share is 0.29-0.50. 'So' starts sentences later in the video than other sentences in 6 of 7 videos where it occurs (median difference +0.09 of the running time): it introduces consequences and endings ('So he floats over without a scratch.', 'So the hall only ever gives out prizes ...').

- **share of sentences starting with a connector** (fraction; video; data D from E): 0.48, 0.31, 0.38, 0.43, 0.33, 0.50, 0.40, 0.37, 0.29, 0.38 (median 0.38)
- **Counts** (unit: sentence): relevant 154, known 154, confirmed 60, exceptions 94, unknown 0, n/a 0; share of known: 60/154 (39 %). exceptions = sentences without a connector
- **Per video:** V01 10/21; V02 5/16; V03 6/16; V04 6/14; V05 4/12; V06 8/16; V07 6/15; V08 7/19; V09 5/17; V10 3/8
- **Base rate / comparison:** Not an association (a share).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median share 0.37-0.38.
- **Limits:** first-word regex on ASR sentences (E); Depends on where the ASR ends sentences.
- **Control pass (ctK1):** upheld — lower end 24 % (V09) rather than 29 % with my connector list Recomputed: nine videos from ASR punctuation: 52/138 sentences start with a connector (so 12, but 11, you see 10, and 10, then 4); per video 24-50 %
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_sentences.csv`, `stage_03_patterns/work/anA/appendix/d1_rhetoric_markers.csv`, `stage_03_patterns/work/anA/appendix/screen_categorical.csv`
- **Related:** P004, P007
- **What it reflects:** Conversational register: the narration is linked like speech ('So ...', 'But ...'), not like written prose.

### P020 — Comic comparison or hyperbole: 1-4 lines per video in nine of ten

*Directions:* D1 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Comic comparison or exaggeration lines: 1-4 per video in 8-9 of 10 videos (18-21 lines, depending on the reader).

- **comic lines per video** (count; per minute; video; data E (reading)): 3, 3, 3, 1, 0, 3, 2, 4, 1, 1; 2.95, 2.69, 2.81, 1.08, 0, 2.85, 1.96, 3.68, 1.07, 1.54 per min
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: 9/10. 21 lines
- **Per video:** V01 3; V02 3; V03 3; V04 1; V05 0; V06 3; V07 2; V08 4; V09 1; V10 1
- **Base rate / comparison:** No comparison group in the data; the count is of a text device among 154 sentences (21 = 14 %). Longer videos have more such lines (Spearman 0.87 with duration, leave-one-out 0.84-0.90; 0.71 with the number of sentences).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out 8/9 or 9/9.
- **Exception** (V05): no exaggeration line: the text is a sober walk-through in the second person with an ironic final clause — explained: partly
- **Limits:** selection by reading (E); another reader could add or drop single lines; Humour is a judgement; only lines with an explicit comparison or retort were counted.
- **Control pass (ctK1):** refined — the count depends on the reader: V07's two lines were not read as comic Recomputed: blind re-coding: 18 lines in 8 videos against 21 in 9; 15 in common; kappa 0.74
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`, `stage_03_patterns/work/anA/appendix/d1_story_marker_positions.csv`, `stage_03_patterns/work/anA/appendix/screen_video_level.csv`
- **Related:** P004, P012
- **What it reflects:** Tone of the writing: plain storytelling with a concrete, funny image every 20-50 seconds.

### P022 — Dense action list: 17-40 narrative events per minute; the first one is already running at 0.00 s (9 of 10)

*Directions:* D1 · *level:* event · *kind:* predominant, typical-range · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Stage 1 lists 18-39 narrative events per video, i.e. 16.9-39.9 per minute (median 28.9), one per 5.6-13.6 spoken words and 1.1-3.3 per sentence; the median distance between event starts is 1.5-3.2 s. In nine videos the first listed event starts at frame 0 (an action already in progress: loading the shotgun, drilling, raising the mallet, digging, hammering, sawing); in V09 the first action (the shot) is at 0.67 s.

- **narrative events per minute** (1/min; video; data E): 38.3, 23.3, 16.9, 29.3, 33.3, 26.6, 28.4, 32.2, 26.7, 39.9
- **spoken words per event** (words; video; data D from E): 5.6-13.6 (median 7.6)
- **start of the first event** (s; video; data E): 0.00 in 9; 0.67 (V09)
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: first event at 0.00 s: 9/10. 278 events
- **Per video:** V01 39 ev., first 0.0; V02 26, 0.0; V03 18, 0.0; V04 27, 0.0; V05 25, 0.0; V06 28, 0.0; V07 29, 0.0; V08 35, 0.0; V09 25, 0.67; V10 26, 0.0
- **Base rate / comparison:** Not an association.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median 28.4-29.3 events/min. Depends entirely on Stage 1 segmentation (E).
- **Exception** (V09): 0.67 s of standing gunslinger before the shot; the narration still starts at 0.00 — explained: yes
- **Limits:** event granularity and typing differ between the ten Stage 1 tables (status E; V01 has no type column), so the per-minute figures are comparable only roughly; types were not pooled; Which visible action illustrates which word is the cross-direction worker's subject; the word-to-picture lag exists for two videos only (U004).
- **Control pass (ctK1):** upheld — event lists are E and of different granularity per Stage 1 worker, as stated Recomputed: original event tables: 18-39 events, 16.9-39.9 per minute; first event at 0.00 s in 9/10 (V09 0.67 s)
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_narr_event_density.csv`; supporting V01-NE001, V02-NE001, V04-NE001, V06-NE001, V08-NE001; contradicting V09-NE001
- **Related:** P005, P133, U004
- **What it reflects:** Something new happens on screen every two seconds or so, and the video opens in the middle of an action.


#### Context-dependent (conditional) rules

### P012 — Quoted character lines: 1-5 short lines in the stories, mostly without a speaker tag, spoken at a different pitch

*Directions:* D1, D7 · *level:* event · *kind:* conditional, predominant · *status:* confirmed in sample (presence); tentatively supported (pitch) / подтверждено в выборке · *control pass:* upheld

Seven videos contain lines spoken as a character's words (19 sentences: 14 complete lines of 1-17 words, median 5.5, and 5 sentences with an embedded quote): V01 5, V02 2, V03 2, V04 2, V07 4, V08 3, V09 1 ('After you'). Six of the seven third-person stories have them (V06 has a rival but only the narrator's own question and answer) and so does the second-person scenario V09; the two explainers without characters (V05, V10) have none. Only 3 of the 19 carry a speaker tag ('his commander asks', 'says the guard', 'and says'); in the others the speaker is clear only from the picture or from the sentence before ('And his buddy nods.'). The lines are jokes, objections or reactions. Their median pitch differs from the narration of the same video: ratio of f0 medians 1.19 (V01, 4 lines), 1.27 (V03, 2), 1.10 (V04, 1), 1.82 (V07, 4), 0.76 (V08, 2), i.e. higher in 4 of 5 videos and lower in one; in V02 the commander's question has 343 Hz against 160-270 Hz for the narration phrases. Whether another speaker voices them is undetermined in all six videos where Stage 1 asked (V01-UNC007, V02-UNC003, V03-UNC003, V04-UNC007, V07-UNC010, V08-UNC006).

- **number of quoted lines** (count per video; video; data E (reading)): 5, 2, 2, 2, 0, 0, 4, 3, 1, 0
- **length of complete quoted lines** (words; sentence; data D from E): n=14: 8, 8, 2, 2 | 9 | 7, 17 | 10 | 3, 4, 4, 2 | 1, 7; median 5.5
- **f0 median of quoted line / f0 median of narration sentences** (ratio; same video; data E): 13 lines in 5 videos with ASR sentences: pooled median 1.32; per-video medians 1.19, 1.27, 1.10, 1.82, 0.76
- **Counts** (unit: video): relevant 10, known 10, confirmed 7, exceptions 3, unknown 0, n/a 0; share of known: 7/10 videos; 6/7 third-person stories. 19 quoted sentences; 3 videos without (V05, V06, V10)
- **Per video:** V01 5 lines (buddy, expert, buyer, buddy); V02 2 (commander, hero); V03 2 (regular, clerk) + narrator question; V04 2 (cellmate, guard); V05 0; V06 0 (narrator Q&A); V07 4 (new guy x2, radio x2); V08 3 (boss); V09 1 embedded ('after you'); V10 0
- **Base rate / comparison:** Comparison group: narration sentences of the same video. Quoted lines are shorter (median difference -6 words in 5/5 videos) and differ in pitch (higher in 4/5); narrator questions, by contrast, are quieter (-0.7..-4.1 dB, 5/5).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out: 6/9 or 7/9 videos with quotes; pitch direction 3/4 or 4/4 higher when one video is left out. Rests on E pitch estimates and on 13 lines.
- **Exception** (V08 lines 14-15): the boss's second quote is lower than the narration (156 Hz vs about 206 Hz): a low mocking register instead of a raised one; the first boss quote (embedded) could not be separated — explained: partly
- **Exception** (V06): story with a rival but no quoted line: the comic beat is the narrator's own 'Does he know what he's doing? Not really.' — explained: yes
- **Limits:** quote status assigned by reading; f0 is YIN on the mixdown (E, the bed can bias it; one 328 Hz value in V03 is suspected to be a second-harmonic lock, V03-TXT-D7-0016); Speaker identity cannot be decided without listening; lip-sync of the characters belongs to the animation analysts (V04-UNC012, V07-UNC016, V09-UNC013).
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`, `stage_03_patterns/work/anA/appendix/d1_story_marker_positions.csv`, `stage_03_patterns/work/anA/appendix/d1d7_voice_by_sentence_type.csv`, `stage_03_patterns/work/anA/appendix/d1d7_sentence_voice_cases.csv`, `stage_03_patterns/work/anA/appendix/screen_categorical.csv`; supporting V02-AU-SP003, V02-AU-SP010, V03-AU-SP004, V03-AU-SP008, V03-AU-SP012; contradicting V08-AUCLIP013-SPEC; text V01-TXT-D7-0022, V02-TXT-D7-0014, V03-TXT-D7-0016, V08-TXT-D7-0002; 9 rows in `visual_audio_index.csv`
- **Related:** P004, P008, P020, P129
- **What it reflects:** Dialogue is done as one-liners inside the narration: a character gets a single short sentence, marked by a change of voice register rather than by 'he said'.


#### Sets of alternatives

### P004 — Sentence profile: 12-21 sentences per minute, median 9-18.5 words, long sentences broken by 2-5-word beats

*Directions:* D1 · *level:* event · *kind:* typical-range, with-alternatives · *status:* confirmed in sample (ranges); tentatively supported (role of the short sentences) / подтверждено в выборке · *control pass:* upheld

The narration has 8-21 sentences per video (12.3-20.6 per minute, median 15.2). Sentence length ranges from 1 to 33 words; the per-video median is 9-18.5 words (pooled median 13, quartiles 9-19, n = 154). Every video mixes long and short sentences: sentences of >= 20 words are 5-50 % of the sentences and sentences of <= 5 words 0-27 % (present in 9 of 10 videos, 22 sentences in total). The short sentences are not random: 7 are quoted lines, 1 is a quote tag ('And his buddy nods.'), 2 are narrator questions ('But why?', 'How is that possible?') and the other 12 are flat statements that mark a turn or a rule ('But it gets weirder.', 'That night, it pours.', 'Now here's the weird part.', 'But it's too late.', 'His gaps start shrinking.', 'Rail touching rail.', 'Never draw first.', 'Not really.', 'Eddie never decides anything.').

- **sentence length** (words; sentence; data D from E): pooled n=154: median 13, mean 13.7, Q1 9, Q3 19, min 1, max 33; per-video median 10, 12.5, 13.5, 14.5, 14, 15.5, 12, 9, 13, 18.5
- **sentences per minute** (1/min; video; data D from E): median 15.2; 12.3 (V10) - 20.6 (V01)
- **share of sentences <= 5 words / >= 20 words** (fraction; video; data D from E): <=5: 0 (V03) - 0.27 (V07), median 0.125; >=20: 0.05 (V01) - 0.50 (V10), median 0.25
- **variation of sentence length inside a video** (CV; video; data D): 0.30-0.70; lag-1 correlation of consecutive lengths negative in 7/10 (-0.40..-0.03), positive in V05, V07, V10 (not a rule)
- **Counts** (unit: sentence): relevant 154, known 154, confirmed 154, exceptions 0, unknown 0, n/a 0; share of known: None. distribution; 22 sentences <= 5 words classified by reading
- **Per video:** V01 21 sent., median 10, 4 short; V02 16, 12.5, 2 short; V03 16, 13.5, 0 short; V04 14, 14.5, 1; V05 12, 14, 1; V06 16, 15.5, 2; V07 15, 12, 4; V08 19, 9, 3; V09 17, 13, 4; V10 8, 18.5, 1
- **Base rate / comparison:** Not an association. For the role of the short sentences the comparison group is the 132 longer sentences: quoted lines are 13 of the 138 ASR-punctuated sentences but 7 of the 20 sentences <= 5 words there.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median of medians 13.0-13.5 words; sentences/min 15.2 in every leave-one-out. Depends on E punctuation: with caption punctuation the nine videos have 155 instead of 138 sentence ends (more splits), which lowers medians by about 1-2 words.
- **Exception** (V03): no sentence of <= 5 words: its shortest lines are the 7-word question and quote; the device (short quoted line after a long sentence) is still there with longer wording — explained: yes
- **Exception** (V10): only 8 sentences, half of them >= 20 words: the explainer without characters and quotes uses long instruction-like sentences — explained: partly
- **Limits:** ASR punctuation is a model output (E); against caption punctuation it agrees on 115 of 138 sentence ends in nine videos (appendix/d1_sentence_boundary_caption_vs_asr.csv); Sentence boundaries of spoken text are a transcription decision; counts would differ with another punctuation model.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_sentences.csv`, `stage_03_patterns/work/anA/appendix/d1_video_script_profile.csv`, `stage_03_patterns/work/anA/appendix/d1_sentence_length_by_position.csv`, `stage_03_patterns/work/anA/appendix/d1_sentence_alternation.csv`, `stage_03_patterns/work/anA/appendix/d1_sentence_boundary_caption_vs_asr.csv`
- **Related:** P003, P008, P012, P015
- **What it reflects:** Rhythm of the text: mostly one-breath sentences of 9-19 words, with a very short line every 3-8 sentences to land a reaction, a question or a turn.

### P007 — 'You see,' opens an explanation: once per video, either right after the hook or at about two thirds

*Directions:* D1 · *level:* event · *kind:* predominant, with-alternatives · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Nine of ten videos contain the sentence opener 'You see,' (10 occurrences; V06 has two, V02 none). It is always the first words of a sentence, the sentence is long (median 18 words) and explanatory, and it sits in one of two places: as the 2nd-4th sentence at 0.04-0.15 of the running time, where it supplies context or names the trick (V01 0.15, V06 0.04, V07 0.06, V08 0.05, V10 0.10), or at 0.65-0.75, where it opens the final explanation (V03 0.71, V04 0.75, V05 0.67, V06 0.65, V09 0.65). No 'You see' lies between 0.16 and 0.64.

- **position of 'You see,'** (share of running time; video; data D from E): n=10 in 9 videos; early cluster 0.04, 0.05, 0.06, 0.10, 0.15; late cluster 0.65, 0.65, 0.67, 0.71, 0.75
- **length of the sentence it opens** (words; sentence; data D from E): 5-30, median 18 (the only short one: V01 'You see, it's called salting.')
- **gap before it** (s; ASR gap; data E): 0.18-0.34, median 0.23 (same as other sentence starts, 0.22)
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: 9/10 videos (10 occurrences). opportunity = one explanation per video
- **Per video:** V01 1 (0.15); V02 0; V03 1 (0.71); V04 1 (0.75); V05 1 (0.67); V06 2 (0.04; 0.65); V07 1 (0.06); V08 1 (0.05); V09 1 (0.65); V10 1 (0.10)
- **Base rate / comparison:** Base rate of other sentence openers: But 16, So 13, And 11, Then 5, Well 2 of 154 sentences; 'You see' 10. Its position is bimodal while 'So' and 'But' are spread over the whole length.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out: 8/9 or 9/9 videos. No thresholds.
- **Alternatives:** late explanation openers when 'You see' was used early or not at all: 'Well,' (V07), 'That's because' (V10), 'That's when' (V02), 'Then ... something weird happens' (V08)
- **Exception** (V02): no 'You see': the mechanism is revealed by action ('That's when he rips off the coat and lights the rope'), i.e. the alternative opener of the final section (see P009) — explained: yes
- **Exception** (V01): who says 'You see, it's called salting' (narrator or the miner answering his buddy) is an open Stage 1 case (V01-UNC007) — explained: no
- **Limits:** ASR wording (E), confirmed by captions in the kept text records where quoted; A verbal habit of this narrator; ten occurrences.
- **Control pass (ctK1):** upheld — ten occurrences: the empty middle is a description, not a tested gap Recomputed: from the ASR originals: 10 sentence-initial "You see" in nine videos at 0.04, 0.05, 0.06, 0.10, 0.15 and 0.65, 0.65, 0.67, 0.71, 0.75; none elsewhere; V02 none
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_rhetoric_markers.csv`, `stage_03_patterns/work/anA/appendix/d1_story_marker_positions.csv`, `stage_03_patterns/work/anA/appendix/d1_video_script_profile.csv`; supporting V01-AUCLIP016-SPEC; text V08-TXT-D7-0002
- **Related:** P009, P019
- **What it reflects:** A recognisable verbal signature of the series: the explanation is announced with the same two words, either as early context or as the late reveal.

### P008 — A spoken question states the puzzle in the first third (7 of 10)

*Directions:* D1 · *level:* event · *kind:* predominant, with-alternatives · *status:* confirmed in sample (7/10) / подтверждено в выборке · *control pass:* upheld

In seven videos a short question (2-10 words) that says what the viewer should be wondering appears between 0.11 and 0.35 of the running time (6.5-19.7 s): V01 'So we're shooting gold into a gold mine?' (0.11), V02 'Are we fighting them or grating cheese?' (0.14), V03 'Wait, what's a mirror going to do?' (0.17), V04 'But why?' (0.13), V06 'Does he know what he's doing?' (0.30), V07 'What's it gonna do?' (0.21) and again 'But how do you get lost from one flush?' (0.54), V09 'How is that possible?' (0.35). Three are put in a character's mouth (V01, V02, V07 first), five are the narrator's. The other three videos mark the puzzle with a statement instead: V05 'Police stroll right past the door, but nobody ever gets arrested' (0.23), V10 'Now here's the weird part.' (0.30), V08 'You're wrecking my railroad' (boss, 0.28) and 'Then summer comes and something weird happens.' (0.55). No video ends on a question.

- **position of the first puzzle question** (s; share of running time; video; data D from E): 6.5, 9.2, 10.8, 7.1, 19.1, 12.6, 19.7 s; 0.11, 0.14, 0.17, 0.13, 0.30, 0.21, 0.35
- **length** (words; sentence; data D from E): 8, 10 (with tag), 7, 2, 6, 4, 9, 4
- **voice level and pitch of narrator questions** (dB; ratio; vs the video's narration sentences; data E (YIN on the mixdown)): 5 questions in 5 videos: level -0.7..-4.1 dB (all lower), f0 90th percentile x1.04-1.57 (all higher)
- **Counts** (unit: video): relevant 10, known 10, confirmed 7, exceptions 3, unknown 0, n/a 0; share of known: 7/10 with a question; 10/10 with a question or a 'weird' statement. one puzzle per video
- **Per video:** V01 question (character); V02 question (character, tagged 'his commander asks'); V03 question (narrator); V04 question (narrator); V05 statement; V06 question (narrator) + 'Not really.'; V07 two questions; V08 statement; V09 question (narrator); V10 statement
- **Base rate / comparison:** Questions are 11 of 154 sentences (7 %); 8 of the 11 are these puzzle questions, the other 3 are quoted lines (V01 'Why would anyone shoot gold into a wall?', V07 'Who flushed?', V08 'See?').
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out 6/9 or 7/9.
- **Alternatives:** question by a character / question by the narrator / statement of weirdness
- **Exception** (V05, V08, V10): no question: the puzzle is stated as a contradiction or announced as 'weird'; V05 and V10 are the two explainers without characters, V08 gives the objection to the boss — explained: partly
- **Limits:** function assigned by reading (E); Function labels are the analyst's reading; with n = 10 the choice between question and statement cannot be tied to a condition.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_story_marker_positions.csv`, `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`, `stage_03_patterns/work/anA/appendix/d1d7_voice_by_sentence_type.csv`; supporting V03-AUCLIP001-SPEC, V02-AUCLIP001-SPEC; text V03-TXT-D7-0016
- **Related:** P004, P007, P009, P012
- **What it reflects:** The script says the viewer's question out loud early, before answering it late - an explicit open loop.

### P011 — Closing line: a statement of the outcome, often a fragment, that repeats words of the opening

*Directions:* D1 · *level:* video · *kind:* predominant, with-alternatives · *status:* confirmed in sample (statement, no question); tentatively supported (echo) / подтверждено в выборке · *control pass:* refined

The last sentence is a statement (never a question or an address to the viewer): the story outcome in 8 videos, a closing line of explanation in 2; it echoes the opening in 8-9.

- **length of the last sentence** (words; s; sentence; data D from E): 9, 12, 22, 14, 15, 12, 33, 20, 16, 32 (median 15.5); 1.9-8.9 s
- **shared content-word stems, first two vs last two sentences** (count; video; data D from E): 1, 2, 3, 0, 2, 0, 2, 2, 1, 3; base rate: 0.12-0.67 of middle sentences share a stem with the first two
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: outcome statement 10/10; lexical echo >= 1 stem 8/10; specific multi-word echo 3/10. one ending per video
- **Per video:** V01 fragment; echo 'gold'; V02 final event; 'army'; V03 reversal; 'laugh, room, horse'; V04 fragment; no echo; V05 restated claim; 'gambl, hall'; V06 fragment; no stem echo (loop -> circle); V07 mechanism line; 'astro, space'; V08 final event; 'railr, canyo'; V09 mechanism line; 'never'; V10 swap; 'balls, holdi, wake'
- **Base rate / comparison:** Base rate given in the statement: stem sharing with the opening is common for any sentence of the same story, so the echo is counted as specific only where several stems or the opening's key phrase return.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out: outcome statement 9/9; echo 7/9 or 8/9.
- **Alternatives:** fragment with ironic outcome / reversal or restatement of the opening / final event / one-line mechanism
- **Exception** (V04, V06): no shared stem: the ending uses other words for the same objects (cell/bank -> 'out'; loop -> 'perfect circle') — explained: yes
- **Limits:** forms assigned by reading; lexical echo measured on 5-letter stems of content words; Ten endings; forms overlap.
- **Control pass (ctK1):** refined — V07 and V09 end on a line of explanation (anA lists them so) - "outcome statement 10/10" is too wide Recomputed: blind re-coding: outcome statement 8/10, fragment 3/10, echo of the opening 9/10
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_opening_closing_lines.csv`, `stage_03_patterns/work/anA/appendix/d1_callback_title_overlap.csv`, `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`; supporting V01-NB07, V03-NB10, V05-NB06, V10-NB07; text V05-TXT-D1-0017
- **Related:** P002, P009, P019, P010
- **What it reflects:** The story ends on its punch: the consequence is stated in one line and nothing follows it.

### P021 — Titles: 4-7 words in the forms How / Why / The X that / This-Your; their key noun returns in the first two sentences (9 of 10)

*Directions:* D1 · *level:* video · *kind:* predominant, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

The ten titles have 4-7 words and four forms: 'How ...' (V01, V02, V03), 'Why ...' (V07, V08, V09), 'The X Who/That ...' (V04, V05), 'This / Your ...' (V06, V10). They name the device or domain of the story (mine salting, a cart, a mirror, a tunnel, a window, a shape, flushing, railroads, the second draw, an idea zone), not the person. In nine videos at least one content word of the title is spoken in the first two sentences (mine; army; horse, race; tunnel, prison, bank; gambling, Japan; roller coaster, shape; flush, spaceship/astronaut; railroad; draw); V10 is the exception (title words 'brain', 'idea' come only later).

- **title length** (words; title; data M): 4, 7, 7, 7, 7, 5, 6, 5, 6, 5
- **title content-word stems spoken in sentences 1-2** (count; video; data D from E): 1, 1, 2, 3, 2, 3, 3, 1, 1, 0
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: 9/10. one title per video
- **Per video:** V01 How; 'mine'; V02 How; 'army'; V03 How; 'horse, race'; V04 The X Who; 'tunnel, prison, bank'; V05 The X That; 'gambling, Japan'; V06 This; 'roller coaster, shape'; V07 Why; 'flush, space, astronaut'; V08 Why; 'railroad'; V09 Why; 'draw'; V10 Your; none
- **Base rate / comparison:** No comparison group; the titles are metadata of the ten files.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out 8/9 or 9/9.
- **Alternatives:** How ... / Why ... / The X that ... / This-Your ...
- **Exception** (V10): title names the outcome ('Secret Idea Zone'), the opening names the procedure (steel balls); 'brain' and 'idea' appear in the answer section — explained: yes
- **Limits:** titles from videos.csv metadata; stems of 5 letters; Titles are not part of the video stream; included because they frame the hook.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_callback_title_overlap.csv`, `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`
- **Related:** P005
- **What it reflects:** The title promises an explanation of a thing; the first line immediately shows that thing in an odd situation.


#### Negative regularities (what is not used where it could be)

### P013 — People are called by role, not by name; no dates; at most three figures per video

*Directions:* D1 · *level:* set · *kind:* negative, predominant · *status:* confirmed in sample (names, no years); tentatively supported (number count) / подтверждено в выборке · *control pass:* refined

Characters are role labels (two names in the set), no year is spoken; exact quantities are rare (8 digit figures) next to small spelled numbers (about 23 number words in 2,113).

- **personal names** (count per video; video; data D from E): 0 in 8 videos; 1 in V09 (Eddie), 1 in V10 (Thomas Edison)
- **calendar years / dates** (count; set; data D from E): 0 in 10 videos (months 'May', 'July' in V08 as season markers)
- **spoken figures (digits in the ASR text)** (count per video; video; data D from E): 3, 3, 0, 0, 0, 1, 0, 1, 0, 0
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: unnamed protagonist 10/10; no date 10/10; names 2/10 videos. opportunities: 10 protagonists; every secondary character; 9 past-set stories without a date
- **Per video:** V01 roles only; V02 roles only; V03 roles; nickname 'mirror man' in a quote; V04 roles only; V05 you; 'Japan'; V06 roles only; V07 roles; 'Mission Control'; V08 roles; 'May', 'July'; V09 you; 'slow Eddie'; 'the West'; V10 you; 'Thomas Edison'
- **Base rate / comparison:** Opportunity set stated in the counts. No comparison group inside the data.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out unchanged for protagonist and dates; names 1/9 or 2/9.
- **Exception** (V09, V10): the two names are not protagonists: Eddie is the subject of a legend told to 'you', Edison is a one-clause appeal to authority — explained: yes
- **Limits:** ASR capitalisation and digits (E); spelled-out numbers ('two', 'five', 'thousands') occur 2-6 times per video and are not counted as figures; Titles do carry topic nouns (see P021); visual text in the scenes is outside this table.
- **Control pass (ctK1):** refined — the "0-3 figures, 8 in all" counts only numerals the ASR wrote as digits; with spelled number words there are 23 (V03 "nine" four times, "two", "three", "five", "half", "thousand"); month names are spoken in V08 ("In May", "By July") Recomputed: names: Eddie (V09), Thomas Edison (V10); no calendar year; 8 digit-written figures
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_sentences.csv`, `stage_03_patterns/work/anA/appendix/d1_manual_story_coding.csv`
- **Related:** P005, P014, P021
- **What it reflects:** Anecdote style: the story is told as a parable about 'a guy', stripped of who, where and when.

### P017 — No dramatic pause: the reveal and the last line are preceded by the ordinary 0.2 s gap, and the bed does not drop

*Directions:* D1, D7 · *level:* event · *kind:* negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

The gap before the sentence that opens the answer section is 0.18-0.34 s (median 0.22 s, nine videos), before 'You see' 0.18-0.34 s (median 0.23), before the puzzle question 0.18-0.32 s, before the last sentence 0.00-0.36 s (median 0.16) - the same as before any sentence (median 0.22 s, 129 sentence starts). The longest pause of each video (0.34-0.42 s) lies at varying places: in or next to quoted lines (V01, V04, V08), inside a list (V05), inside the first sentence (V10), after a short statement (V09), inside the explanation (V06), inside the turn sentence (V03), and directly before the answer sentence in V07 (0.34 s, its longest) and V01 (0.34 s, its third longest). No pause in the set reaches 0.5 s, and the level in these gaps is that of all other pauses.

- **gap before key sentences** (s; ASR gap; data E): answer turn: n=9, 0.18-0.34, median 0.22; You see: n=10, median 0.23; puzzle question: n=7, median 0.24; last sentence: n=9, median 0.16; all sentence starts: n=129, median 0.22, max 0.42
- **Counts** (unit: key line (answer turn + last sentence)): relevant 20, known 18, confirmed 18, exceptions 0, unknown 2, n/a 0; share of known: 0/18 with a gap >= 0.4 s. unknown = V02
- **Per video:** V01 0.34 s before the answer turn / 0.14 s before the last sentence; V02 unknown (no ASR gaps); V03 0.18 s before the answer turn / 0.36 s before the last sentence; V04 0.20 s before the answer turn / 0.14 s before the last sentence; V05 0.22 s before the answer turn / 0.16 s before the last sentence; V06 0.26 s before the answer turn / 0.34 s before the last sentence; V07 0.34 s before the answer turn / 0.16 s before the last sentence; V08 0.22 s before the answer turn / 0.24 s before the last sentence; V09 0.20 s before the answer turn / 0.00 s before the last sentence; V10 0.32 s before the answer turn / 0.28 s before the last sentence
- **Base rate / comparison:** Comparison group: all other sentence starts of the same video (deviation of the key lines from the video's median sentence gap: 0.00 s for the answer turn, -0.06 s for the last sentence).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Unchanged in every leave-one-out (no gap >= 0.5 s exists in any video).
- **Exception** (V10 36.0-36.1 s): the only place with an audible-size hole before a final clause is V10's 0.1 s all-band dropout (O002); it is a dip of the whole mix, not a longer speech pause (ASR gap there below 0.4 s) — explained: partly
- **Limits:** V02 unknown; ASR gap estimates (E, 20 ms steps); Per-video values come from appendix/d1_sentences.csv (column gap_before_s) for the sentences coded in d1_manual_story_coding.csv.
- **Control pass (ctK1):** upheld — gaps are ASR timing (E); the level measure supports the absence of a long pause Recomputed: gap before the answer sentence 0.18-0.34 s, before any sentence median 0.22 s (max 0.42 s); the level-based longest dip of any video is 0.16-0.28 s
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1d7_pause_before_key_lines.csv`, `stage_03_patterns/work/anA/appendix/d1_longest_pauses.csv`, `stage_03_patterns/work/anA/appendix/d1_pause_profile.csv`; text V06-TXT-D7-0014
- **Related:** P003, P009, P127
- **What it reflects:** Suspense is made by withholding information, not by silence: the delivery runs straight into the reveal.


#### Single observations, rejected hypotheses and undeterminable questions (not style rules)

- **R001 — The speech rate is flat over the running time; no acceleration and no systematic slowdown at the end** (confirmed in sample (flat); not confirmed (slowdown)). Per tenth of the running time the rate stays between 157 and 280 words/min in every video (coefficient of variation over the ten deciles 0.056-0.146, median 0.07); the linear trend over the deciles is between -3.0 and +2.7 words/min per decile (median -0.5). The hypothesis that the narration slows down at the end is not supported: the last decile is below the video's mean rate in 6 of 10 videos and above it in 4; the last narrative block is slower than the video's median block in 7 of 10 (ratio 0.84-0.98) and faster in 3 (1.04-1.05). *Why not a pattern:* Stage 1 phrase-level rates (136-667 wpm) describe short phrases and are not comparable between videos; only the uniform word counts are used here.
- **R002 — Sentences usually run across shot changes; cuts are not locked to sentence starts (0-82 % per video)** (not confirmed as a rule; the excess over chance is real in four videos). In seven videos there are more shots than sentences (1.05-1.40 shots per sentence; V06 0.94) and a single sentence runs over up to 3-6 shots; in these eight videos only 12.5-43 % of sentences sit inside one shot. V08 and V09 are the reverse (0.6 shots per sentence; 47-53 % of sentences in one shot, at most 2-3 shots per sentence). Shot changes within 250 ms of a sentence start are 42 of 154 (27 %) against 12.5 % for random times, but the share differs strongly by video: V08 82 %, V05 54 %, V01 38 %, V09 33 %, V07 30 %, V04 22 %, V06 21 %, V10 11 %, V03 5 %, V02 0 %. A rule 'cut on the sentence break' therefore holds in two videos and not in the set. *Why not a pattern:* Only the sentence level was tested here; alignment of cuts with single key words is the cross-direction worker's question.
- **R003 — Rejected: delivery does not change with story function or position (rate, pitch, level, sentence length)** (not confirmed). Four hypotheses were tested and not supported. (1) Speech rate by block function: the median rate of a function relative to the video's median block is 0.94-1.05 for all functions with more than one block (hook 1.00, setup 1.00, conflict 1.05, development 1.00, turn 1.00, explanation 1.00, climax 1.03, payoff 0.94). (2) Slower or lower ending: the payoff block is slower than the median block in 7 of 10 videos; sentence pitch in the last third is lower than in the first in 6 of 9; the last sentence's level is within -0.8 to +1.1 dB of the narration. (3) Longer sentences in the answer section: the median sentence is longer there in 6 of 10 videos (V01, V03, V06, V07, V09, V10), shorter or equal in 4. (4) A louder opening: the first sentence is 1.0 dB above the narration median in the median, higher in 6 of 9 videos and lower in 3. None of these reaches more than 7 of 10 in one direction, and effect sizes are within the spread between sentences. *Why not a pattern:* Absence of evidence with ten videos; small systematic effects cannot be excluded.

## 5. Directing, camera, editing and transitions (D2)

38 regularities.

#### Invariants in the sample (no known exception)

### P025 — First cut arrives within the first seconds; the video opens directly on the protagonist in motion

*Directions:* D2, D1 · *level:* video · *kind:* absolute-in-sample, predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Frame 0 of all ten videos is a full picture of one character (no title, no black frame, no fade-in: mean luma of frame 0 differs from the mean of the next 12 frames by 0.0–2.6 Y′ in nine videos and 7.0 in V10, i.e. the picture is at full level from the start), and the frame is already moving: observed edge speed in the first 12 frame pairs is 9–156 % of frame width per second, a push-in (positive zoom rate 6–36 %/s) in 8 of 10 videos. The first shot starts as a full or medium figure in 9 videos (close-up in V10) and never as an extreme wide/establishing view. The first shot boundary comes at 0.83–4.79 s in 9 videos (median 2.5 s) and at 11.71 s in V08.

- **time of first boundary** (s; video timeline; data M): V01 1.79, V02 4.79, V03 3.46, V04 2.54, V05 2.00, V06 2.83, V07 1.17, V08 11.71, V09 0.83, V10 3.96
- **edge speed, first 12 pairs (median)** (% width/s; frame; data D): V01 9.9, V02 9.2, V03 11.9, V04 13.7, V05 38.0, V06 20.5, V07 12.4, V08 27.5, V09 20.7, V10 155.6
- **zoom rate, first 12 pairs (median)** (%/s; frame; data D): +6.8, +6.2, +10.5, +8.8, +35.9, −0.9, +10.5, +15.5, +19.3, −83.4 (V01…V10)
- **start scale of first shot (E)** (class; shot; data E): full shot V01, V04, V06, V08; medium V02, V03, V07(medium-full), V09(medium-long); long V05; close-up V10 (pull-out)
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 open on a character picture in motion; 9/10 first boundary <5 s; 8/10 open with a push-in. three sub-statements with their own counts
- **Per video:** V01 first boundary 1.79 s; V02 first boundary 4.79 s; V03 first boundary 3.46 s; V04 first boundary 2.54 s; V05 first boundary 2.00 s; V06 first boundary 2.83 s; V07 first boundary 1.17 s; V08 first boundary 11.71 s; V09 first boundary 0.83 s; V10 first boundary 3.96 s. video is the unit
- **Base rate / comparison:** extreme-wide starts are 16/164 shots overall (10 %), 0/10 first shots (expected 1 at the base rate: the absence alone is weak evidence)
- **Robustness:** Each sub-statement stays true whichever video is dropped; the "push-in" part is 8/10 (V06 lateral then pull-out, V10 fast pull-out from a close-up). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V08-S001): 11.7 s opening take: instead of cutting it re-frames eight times inside the shot (12 motion phases; full figure → aerial → station) — explained: yes
- **Exception** (V10-S001, V06-S001): open with a pull-out instead of a push-in (V10 from a close-up of the face; V06 from the hero to the extreme wide view of the loop) — explained: yes
- **Limits:** narration/caption content of the first frame belongs to D1/D6 and is only noted
- **Control pass (ctK1):** upheld — edge-speed range 9-156 % w/s not reproduced with my edge-speed definition (8-84); direction of the finding unchanged Recomputed: from original frame_metrics/global_motion: luma frame 0 vs next 12 differs 0.0-2.6 (V10 7.1); first 12 pairs zoom rate positive in 8/10 (5.9-35.5 %/s; V06 -0.5, V10 -48.8); first boundary 0.88-4.79 s in nine, 11.71 s V08
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/J01_video_first_last_frames.csv`, `stage_03_patterns/work/anB/appendix/A03_first_last_longest_shots.csv`, `stage_03_patterns/work/anB/appendix/B04_first_last_shot_scale.csv`, `stage_03_patterns/work/anB/appendix/D00_shot_profile_with_classes.csv`; 10 rows in `visual_audio_index.csv`
- **Related:** P027, P031
- **What it reflects:** There is no establishing preamble: picture, motion and the first caption word are present from the very first frame.


#### Typical values, ranges and predominant solutions

### P024 — Shot duration profile: short shots mixed with a few long takes that carry about half of the running time

*Directions:* D2 · *level:* shot · *kind:* predominant, typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Pooled shot duration (n=164): median 2.71 s, mean 3.52 s, IQR 1.74–4.93 s, range 0.21–12.75 s; 9 % of shots last ≤1 s, 35 % ≤2 s, 59 % ≤3 s, 24 % (39) last ≥5 s. Every video contains 2–7 shots of ≥5 s and these hold 26–81 % of its running time (pooled 49 %); the longest shot takes 12–23 % of the video. The distribution is right-skewed in every video (mean > median in 10/10).

- **shot duration** (s; F24 grid (1/24 s); data M): n=164; median 2.71; mean 3.52; q1 1.74; q3 4.93; min 0.21; max 12.75; per-video medians 1.83–5.52; CV per video 0.37–0.89
- **shots >=5 s per video** (count; video; data M): V01 4, V02 4, V03 5, V04 2, V05 2, V06 5, V07 4, V08 4, V09 7, V10 2
- **share of running time inside shots >=5 s** (fraction; video; data D): V01 .42, V02 .50, V03 .57, V04 .26, V05 .34, V06 .57, V07 .44, V08 .59, V09 .81, V10 .31; pooled .49
- **longest shot** (s / share of video; video; data M): 6.71–12.75 s; 0.12–0.23 of the video; its midpoint lies at 0.65–0.79 of the running time in 6 videos (V01, V04, V05, V07, V08, V09), 0.91 in V06, 0.13–0.34 in V02, V03, V10
- **Counts** (unit: shot): relevant 164, known 164, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. distribution; per-video statement "has 2–7 shots >=5 s" holds 10/10
- **Per video:** V01 2.33; V02 1.96; V03 1.83; V04 2.46; V05 2.71; V06 3.00; V07 2.12; V08 4.71; V09 5.52; V10 3.62. equal-weight mean of video medians 3.03 s
- **Base rate / comparison:** not applicable (distribution)
- **Robustness:** leave-one-video-out range 2.58–2.77 (pooled 2.71; extremes when V06 / V01 is dropped); time share of >=5 s shots leave-one-video-out range 0.46–0.52 (pooled 0.49; extremes when V09 / V04 is dropped). Threshold 5 s is arbitrary: with 4 s the count is 52 shots. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V01-S002, V05-S003): the two shots under 0.5 s: V01-S002 follows a flash cut (0.21 s), V05-S003 precedes a cut-on-motion inside the same aisle (0.42 s) — both are fragments of one continuing action — explained: yes
- **Limits:** ten videos; no claim about other videos of the channel
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/A01_shot_duration_per_video.csv`, `stage_03_patterns/work/anB/appendix/A01b_shot_duration_histogram.csv`, `stage_03_patterns/work/anB/appendix/A03_first_last_longest_shots.csv`, `stage_03_patterns/work/anB/appendix/R01_leave_one_video_out_main_statistics.csv`; supporting V02-S007 (12.75 s), V08-S008 (11.79 s), V08-S001 (11.71 s), V06-S015 (10.79 s), V05-S011 (10.17 s), V01-S002 (0.21 s)
- **Related:** P023, P046, P042
- **What it reflects:** Rhythm is uneven by design of the material: bursts of 1–3 s shots are interleaved with long continuous takes that hold half of the time.

### P027 — The video ends on a settled final picture, without fade-out or end card

*Directions:* D2, D6 · *level:* video · *kind:* predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

In 9 of 10 videos the last 12 frame pairs are almost still: observed edge speed 0.1–7.1 % of frame width per second (video medians 15–43 %/s). V08 ends during a fast pull-back from the explosion (95 %/s). Mean luma of the last frame equals the mean of the last 12 frames within 1.9 Y′ in all ten videos (no fade to black or white), and the last frames show the scene itself with the last caption word (visual check of ten last frames). The last shot lasts 1.08–10.79 s and is among the longest of its video only in V06 and V01/V03 (rank 1, 4, 4).

- **edge speed, last 12 pairs (median)** (% width/s; frame; data D): V01 4.1, V02 0.5, V03 2.6, V04 0.6, V05 4.7, V06 7.1, V07 0.1, V08 95.0, V09 1.5, V10 4.0
- **share of rest in the last shot vs video mean** (fraction; shot; data D): V02 .62 vs .07, V07 1.00 vs .21, V04 .30 vs .03, V09 .26 vs .13, V03 .11 vs .05; not higher in V01, V05, V06, V08, V10
- **last shot duration** (s; shot; data M): 5.38, 1.42, 5.96, 2.58, 1.42, 10.79, 1.08, 2.25, 4.92, 2.67 (V01…V10)
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: 9/10 settle; 10/10 no fade/end card. settled = last-12-pair median edge speed < 8 % width/s
- **Per video:** V01 settled; V02 settled; V03 settled; V04 settled; V05 settled; V06 settled; V07 settled; V08 in motion (95 %/s); V09 settled; V10 settled. video is the unit
- **Base rate / comparison:** within shots in general only 19 of 161 end at rest (P030), so the settling of the final frames is specific to the end of the video
- **Robustness:** Threshold 8 %/s: with 5 %/s it is 8/10 (V06 7.1). One exception examined. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V08-S012): final shot is a pull-back from a fireball to the two characters (net scale ×0.69, zoom rate −57 %/s in the last 12 pairs); the video stops while the move is still running — explained: yes
- **Limits:** the caption/narration part belongs to D1/D6
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/J01_video_first_last_frames.csv`, `stage_03_patterns/work/anB/appendix/D00_shot_profile_with_classes.csv`, `stage_03_patterns/work/anB/appendix/A03_first_last_longest_shots.csv`; supporting V07-S021, V02-S020, V04-S019; contradicting V08-S012; 10 rows in `visual_audio_index.csv`
- **Related:** P025, P030
- **What it reflects:** The ending is a held final tableau that coincides with the last word; nothing is appended after the story.

### P028 — Centre of attention sits in the central column, slightly above mid-height, above the caption line

*Directions:* D2, D6 · *level:* shot · *kind:* predominant · *status:* confirmed in sample for the six videos with data; tentatively supported for the set / подтверждено в выборке · *control pass:* refined

Where recorded (87 shots, six videos) the attention centre lies above the caption line: y 30-60 % in 77/87; horizontally central in 60/87.

- **attention centre x** (% of frame width; full frame, origin left; data E (V01 box centres M)): n=87: median 50.0, IQR 41.0–51.4, min 12.5, max 82.3
- **attention centre y** (% of frame height; full frame, origin top; data E): n=87: median 45.0, IQR 39.1–50.0, min 16.5, max 80.0
- **caption box centre** (% width, % height; full frame; data M): x 50.0, y 70.3 (IQR 70.3–70.6) in every video
- **Counts** (unit: shot): relevant 164, known 87, confirmed 77, exceptions 10, unknown 77, n/a 0; share of known: 77/87 (89 %) with y inside 30–60 %; 60/87 (69 %) with x inside 40–60 %. one representative position per shot; unknown for V03, V05, V07, V08 (no such field) and for 10 shots of the six covered videos
- **Per video:** V01 y 16/16, x 9/16; V02 y 19/20, x 17/20; V04 y 15/19, x 11/19; V06 y 12/13, x 9/13; V09 y 7/10, x 5/10; V10 y 8/9, x 9/9. per-video medians: x 41.8–51.0, y 42.8–50.5
- **Base rate / comparison:** a uniform spread over the frame would put 30 % of points in the 30–60 % height band and 20 % in the 40–60 % width band
- **Robustness:** leave-one-video-out range 0.86–0.91 (pooled 0.89; extremes when V01 / V04 is dropped); x leave-one-video-out range 0.64–0.72 (pooled 0.69; extremes when V02 / V04 is dropped). Sources differ per video (attention centre, first subject box, box midpoint), which adds scatter but not a common bias. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V04-S002, V04-S015, V04-S017): attention below 66 % of the height: two cross-section cutaways whose action is underground and one shovel detail — explained: yes
- **Exception** (V09-S003, V09-S008, V10-S004): attention above 20 %: a head at the top of a close framing that then pulls out (V09) and the x-ray figure (V10) — explained: yes
- **Exception** (V01-S005, V01-S006, V01-S008, V01-S012, V01-S016, V09-S001, V09-S007, V09-S010, V04-S016): x outside 25–75 %: the recorded box is the first-named of two subjects in a two-shot or a subject held on one side of a tracking/duel staging; the pair as a whole is centred — explained: partly
- **Limits:** positions are single representative moments of moving shots; four videos only visual
- **Control pass (ctK1):** refined — 77 of 164 shots (four videos) are unknown; values are E and come from three different fields (attention centre 52, first subject box 26, composition note 9) Recomputed: 87 known shots in six videos; x 40-60 %: 60/87 (per video 50-100 %); y 30-60 %: 77/87 (per video 70-100 %); caption centre (50.0, 70.3-70.6) in 10/10
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/H01_attention_centre_per_shot.csv`, `stage_03_patterns/work/anB/appendix/H01b_attention_centre_summary_per_video.csv`, `stage_03_patterns/work/anB/appendix/H01c_attention_centre_grid_counts.csv`, `stage_03_patterns/work/anB/appendix/J02_caption_box_centre_per_video.csv`, `stage_03_patterns/work/anB/appendix/J02b_V08_luminance_centroid_frames.csv`; text V10-TXT-D2-0014, V02-TXT-D2-0010; 20 rows in `visual_audio_index.csv`
- **Related:** P145, P049
- **What it reflects:** The vertical frame is used as a centred portrait: the subject occupies the middle band and never competes with the caption zone.

### P030 — Shots start and end in motion; moves run through the boundaries

*Directions:* D2 · *level:* shot · *kind:* predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Only 6 of 161 shots begin with a quarter second of rest (4 of them in V07) and 19 end with one (5 in V09). In the Stage 1 move records the first move of a shot starts within 6 frames of the cut in 155 of 160 shots (median offset 1 frame) and the last move ends within 6 frames of the next cut in 142 of 160. At the boundaries themselves both the outgoing and the incoming picture are moving in 119 of 148 measurable cases (80 %), the incoming one in 138 (93 %).

- **shots starting at rest** (count; shot; data D): 6/161: V06 1, V07 4, V10 1
- **shots ending at rest** (count; shot; data D): 19/161: V01 1, V02 1, V03 2, V04 1, V05 2, V06 2, V07 4, V09 5, V10 1
- **offset of first Stage 1 move from the cut** (frames; shot; data M/E): q1 0, median 1, q3 4, p90 5
- **Counts** (unit: shot): relevant 164, known 161, confirmed 155, exceptions 6, unknown 3, n/a 0; share of known: 155/161 (96 %) start in motion; 142/161 (88 %) end in motion. same thresholds as P029
- **Per video:** V01 0.00; V02 0.00; V03 0.00; V04 0.00; V05 0.00; V06 0.07; V07 0.19; V08 0.00; V09 0.00; V10 0.10. 7 videos have no shot that starts at rest
- **Base rate / comparison:** not applicable
- **Robustness:** leave-one-video-out range 0.01–0.04 (pooled 0.04; extremes when V07 / V01 is dropped); ending at rest leave-one-video-out range 0.09–0.13 (pooled 0.12; extremes when V09 / V01 is dropped). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V09 (5 of 10 shots end at rest)): the long takes of V09 come to a hold before each dissolve (also visible in Stage 1: last move ends within 6 frames of the cut in only 4/10 shots) — explained: partly
- **Exception** (V07 (4 start at rest)): static space exteriors and inserts after hard cuts in the last third of V07 — explained: partly
- **Limits:** threshold-dependent like P029
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/D05_first_last_segment_state_per_video.csv`, `stage_03_patterns/work/anB/appendix/F05_camera_moving_at_boundary_per_video.csv`, `stage_03_patterns/work/anB/appendix/E02_stage1_move_duration_coverage_per_video.csv`; contradicting V09-S005, V09-S007, V09-S008, V09-S009, V09-S010, V07-S015, V07-S016, V07-S018
- **Related:** P029, P036, P039
- **What it reflects:** A cut or dissolve does not interrupt the motion: the new picture arrives already travelling.

### P031 — Push-in is the default move: seven of ten shots end closer than they began

*Directions:* D2 · *level:* shot · *kind:* predominant · *status:* confirmed in sample (dominance of forward motion); not confirmed (shots end closer) / подтверждено в выборке · *control pass:* refined

Forward (expanding) frame motion is the dominant motion: net content growth above 3 % in 112/161 shots (70 %; per video 48-90 %, majority in 7 videos, most frequent class in all 10), three times as often as net shrinking. This is forward travel, not a closer end framing: by scale wording 51 shots end closer and 40 wider.

- **net scale ratio per shot** (ratio (end/start content scale); clean shot interval; data D (cumulative values method-dependent: Stage 1 UNC034-type notes)): n=161: median 1.18, q1 1.00, q3 1.67, p10 0.71, p90 2.42, p95 3.68
- **net zoom class** (count; shot; data D): <0.67: 13; 0.67–0.91: 20; 0.91–0.97: 5; 0.97–1.03: 11; 1.03–1.1: 22; 1.1–1.5: 44; 1.5–2.5: 31; >2.5: 15
- **Counts** (unit: shot): relevant 164, known 161, confirmed 112, exceptions 49, unknown 3, n/a 0; share of known: 112/161 (70 %) net push-in. ±3 % dead band
- **Per video:** V01 19/21; V02 16/20; V03 12/20; V04 14/19; V05 10/13; V06 12/15; V07 10/21; V08 9/12; V09 5/10; V10 5/10. median per-video share 0.74
- **Base rate / comparison:** pull-out shots 38/161; no-change 11/161
- **Robustness:** leave-one-video-out range 0.66–0.73 (pooled 0.70; extremes when V01 / V07 is dropped). The sign is robust to the estimator; amplitudes of long compound shots are E-like (independent estimators disagree by >5 % in some Stage 1 checks). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (38 net pull-out shots): 15 of the 38 start in the close group (reveal pull-outs, P046); others end a scene on a wider view (e.g. V04-S019, V08-S012, V05-S014 last shots) — explained: partly
- **Exception** (V09, V10): the two videos with only 10 shots have 5 push-in and 4 pull-out shots each: long takes that go in and out — explained: yes
- **Limits:** 2D frame scale; dolly vs zoom not separable (U001)
- **Control pass (ctK1):** refined — (1) push-in is NOT the majority in every video: V07 10/21, V09 5/10, V10 5/10; (2) the share depends on the limit: 67 % at 5 %, 56 % at 10 %, 48 % at 20 % (in:out stays about 3:1); (3) "end closer than they began" does not follow: by the scale wording 51 shots end closer, 40 wider, 73 in the same class, and 19 shots with net growth end wider (V08-S001 ratio 10.2, V03-S010 10.0) - on the sheet these are forward travels through the set to a new subject Recomputed: net growth > +3 %: 112/161, < -3 %: 38, flat 11; leave-one-out 66-73 %; equal weight 68 %; time shares zoom-in 45 %, translation 34 %, zoom-out 13 %, rest 8 %
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/D02_net_zoom_class_per_shot_per_video.csv`, `stage_03_patterns/work/anB/appendix/E01b_shots_with_move_kind_per_video.csv`, `stage_03_patterns/work/anB/appendix/R01_leave_one_video_out_main_statistics.csv`; text V03-TXT-D2-0002
- **Related:** P046, P029, P034, P051, P057
- **What it reflects:** The picture keeps closing in on its subject; this slow approach is the visual pulse of the videos.

### P033 — Moves are compound: zoom and drift together

*Directions:* D2 · *level:* event · *kind:* predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

In 254 of 441 moving phases of ≥0.25 s (58 %; per video 50–72 %) the frame both scales by ≥5 % edge-equivalent and translates by ≥5 % of width; 69 phases (16 %) are pure zoom, 51 (12 %) pure translation, 67 small. Inside zoom-in phases the translation amplitude is a median 0.29 of the zoom amplitude. In the Stage 1 records 55 % of moves name more than one component (push-in + lateral, + tilt, + roll are the commonest combinations).

- **phase composition** (count; uniform segments ≥0.25 s; data D): both 254, zoom only 69, translation only 51, both small 67 (n=441)
- **Stage 1 multi-component share** (fraction; move; data E): V01 .63, V02 .40, V03 .24, V04 .79, V05 .65, V06 .64, V07 .47, V08 .65, V09 .56, V10 .42
- **Counts** (unit: motion phase): relevant 441, known 441, confirmed 254, exceptions 187, unknown 0, n/a 0; share of known: 254/441 (58 %). 5 % thresholds; phases, not frames
- **Per video:** V01 0.60; V02 0.51; V03 0.52; V04 0.69; V05 0.61; V06 0.72; V07 0.50; V08 0.57; V09 0.59; V10 0.52. median per-video share 0.58
- **Base rate / comparison:** not applicable
- **Robustness:** leave-one-video-out range 0.56–0.59 (pooled 0.58; extremes when V06 / V02 is dropped). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** thresholds
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/I02_segment_component_combination_per_video.csv`, `stage_03_patterns/work/anB/appendix/E01_stage1_move_types_per_video.csv`
- **Related:** P031, P032, P053
- **What it reflects:** A push-in is rarely axial: it slides and re-centres while it approaches.

### P034 — Push-in speed is a continuum from slow creep to crash-in

*Directions:* D2 · *level:* event · *kind:* typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Zoom-in phases (n=187, ≥0.25 s): mean zoom rate median 21 %/s (IQR 9–41; 10th–90th percentile 4–61), peak rate median 38 %/s; 53 phases (28 %) are slow creeps below 10 %/s with a net ratio of about 1.04–1.07, 47 are in the 20–40 %/s band (ratio ≈1.44), 48 exceed 40 %/s with net ratios around 2–3. Phase length hardly depends on speed (Spearman 0.11). Stage 1 push-in records: net ratio median 1.22 (IQR 1.08–1.69, 90th percentile 2.29), duration median 1.21 s. Slow creeps occur in 9 videos, fast ones (≥40 %/s) in all ten.

- **mean zoom rate of zoom-in phases** (%/s (ln scale); uniform segments; data D): n=187: p10 4.4, q1 9.3, median 21.0, q3 41.2, p90 61.2; bins 0–5: 21, 5–10: 32, 10–20: 38, 20–40: 47, 40–80: 38, >80: 10
- **net scale ratio of zoom-in phases** (ratio; uniform segments; data D): median 1.23, IQR 1.08–1.69
- **Stage 1 push-in net ratio** (ratio; move; data D/E): n=154: p10 1.03, q1 1.08, median 1.22, q3 1.69, p90 2.29
- **Counts** (unit: zoom-in phase): relevant 190, known 187, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. distribution; no natural gap between "slow" and "fast"
- **Per video:** V01 24.3; V02 23.9; V03 16.8; V04 24.1; V05 17.0; V06 41.1; V07 10.7; V08 35.6; V09 14.8; V10 12.0. per-video medians 10.7–41.1 %/s
- **Base rate / comparison:** not applicable
- **Robustness:** leave-one-video-out range 17.0–22.7 (pooled 21.0; extremes when V06 / V07 is dropped). Fast phases are partly unfitted in the source (bursts, P052), so the top of the range is a lower bound. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** rates of very fast moves are under-measured
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/D04_uniform_segments_by_state_per_video.csv`, `stage_03_patterns/work/anB/appendix/D04b_zoom_in_segments_mean_rate_bins_per_video.csv`, `stage_03_patterns/work/anB/appendix/E00_stage1_moves_working_table.csv`; text V03-TXT-D2-0002
- **Related:** P031, P051, P052
- **What it reflects:** Both the barely visible creep on a held pose and the abrupt crash-in belong to the vocabulary; most moves lie between.

### P036 — Motion settles toward the end of the shot but rarely stops

*Directions:* D2 · *level:* shot · *kind:* predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Splitting each shot into five equal parts (150 shots of ≥20 clean frame pairs), the last fifth is the slowest part in 70 shots (47 %; 20 % expected by chance) and its edge speed is a median 0.56 of the shot mean (per-video medians 0.32–0.92, below 1 in all ten videos); the first fifth is at 0.86 and the middle three at 0.97–1.05. The peak falls in the first three fifths in 106 shots. Zoom phases that end at a cut have their last third at 0.67 (in) and 0.39 (out) of mean speed. Around a boundary the incoming side is faster than the outgoing side in 95 of 150 cases (median 24.6 vs 14.9 % width/s).

- **relative edge speed per fifth** (ratio to shot mean; shot; data D): medians 0.86, 1.05, 1.03, 0.97, 0.56
- **slowest fifth** (count; shot; data D): b1 40, b2 10, b3 17, b4 13, b5 70 (n=150)
- **edge speed before / after boundary** (% width/s; 6 pairs each side; data D): median 14.9 / 24.6
- **Counts** (unit: shot): relevant 164, known 150, confirmed 70, exceptions 80, unknown 14, n/a 0; share of known: 70/150 (47 %) slowest in the last fifth; last fifth below the shot mean in 111/150 (74 %). 14 shots shorter than 20 clean pairs
- **Per video:** V01 0.48; V02 0.80; V03 0.71; V04 0.92; V05 0.64; V06 0.32; V07 0.40; V08 0.49; V09 0.68; V10 0.32. mean of per-video medians 0.57
- **Base rate / comparison:** chance level 20 % for "slowest fifth"; first fifth as comparison (0.86)
- **Robustness:** leave-one-video-out range 0.51–0.63 (pooled 0.56; extremes when V02 / V07 is dropped); the same holds in short (<2 s: 0.55), medium (0.48) and long (≥5 s: 0.64) shots. The boundary asymmetry is weaker (per video 4/8 … 16/20; reversed in V02). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V04 (0.92), V02 (0.80)): the two videos whose dissolves are explicitly described as "over continuous camera motion in both shots" keep moving almost to the boundary — explained: partly
- **Limits:** speed mixes camera and large object motion
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/G01_shot_speed_envelope_fifths.csv`, `stage_03_patterns/work/anB/appendix/G01b_speed_envelope_summary_per_video.csv`, `stage_03_patterns/work/anB/appendix/D06_zoom_segment_shape_by_position.csv`
- **Related:** P029, P030, P035, P039
- **What it reflects:** Each shot arrives fast, settles on its final framing, and is replaced while still drifting.

### P038 — Dissolve length: about six frames (a quarter of a second), 4–8 frames in four cases out of five

*Directions:* D2 · *level:* transition · *kind:* typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

The picture mix of the 113 dissolves lasts 2–16 frames on the 24 fps grid: median 6 (0.25 s), mean 6.5, IQR 5–8; 89 (79 %) last 4–8 frames, 61 last 5–7. Per-video medians are 5 (V02, V05, V10), 6 (V01, V08, V09), 7 (V04, V06, V07) and 9 (V03). The shot boundary (50 % weight) lies in the middle of the mix (relative position median 0.50, IQR 0.43–0.57). The length is unrelated to the length of the neighbouring shots (Spearman 0.17), to the position in the video (−0.02) and barely to scene changes (median 7 vs 6 frames). The mix takes a median 12 % of the shorter neighbouring shot.

- **mix duration** (frames at 24 fps / s; F24 grid; data M): n=113: median 6 (0.25 s), mean 6.5, q1 5, q3 8, min 2, max 16; counts 2:2, 3:3, 4:15, 5:20, 6:20, 7:21, 8:13, 9:9, 10:6, 11:2, 13:1, 16:1
- **boundary position inside the mix** (fraction; mix interval; data D): median 0.50, p10 0.38, p90 0.63
- **Counts** (unit: dissolve): relevant 113, known 113, confirmed 89, exceptions 24, unknown 0, n/a 0; share of known: 89/113 (79 %) inside 4–8 frames. mix interval as stated by Stage 1 (accuracy ±1 frame)
- **Per video:** V01 median 6 (n=3); V02 median 5 (n=18); V03 median 9 (n=14); V04 median 7 (n=17); V05 median 5 (n=12); V06 median 7 (n=13); V07 median 7 (n=9); V08 median 6 (n=11); V09 median 6 (n=9); V10 median 5 (n=7). median of per-video medians 6
- **Base rate / comparison:** not applicable
- **Robustness:** leave-one-video-out range 6–7 (pooled 6; extremes when V01 / V02 is dropped); share 4–8 frames leave-one-video-out range 0.76–0.85 (pooled 0.79; extremes when V08 / V03 is dropped). The sources are 30 fps and the grid is 24 fps: about one grid frame of uncertainty at each end of a mix. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V03-T015 (16), V02-T019 (13), V03-T011 (11), V07-T015 (11), V03-T012, V03-T020, V04-T006, V04-T011, V06-T011, V09-T009 (10)): long mixes: 4 of 10 in V03 (its median is 9); V03-T015 has a plateau near 50 %, V02-T019 and V07-T015 run during a push-in (compound) — explained: partly
- **Exception** (V05-T012 (2), V09-T001 (2), V03-T019 (3), V05-T006 (3), V06-T010 (3)): very short mixes: V03-T019 joins two near-identical framings, V09-T001 follows a muzzle flash (UNC001: possibly a hidden cut) — explained: partly
- **Limits:** grid resampling
- **Control pass (ctK1):** upheld — grid frames: 6 frames at 24 fps = 0.25 s = about 7.5 source frames Recomputed: 113 dissolves: median 6 frames, mean 6.5, IQR 5-8, range 2-16; 4-8 frames 89, 5-7 frames 61; per-video medians 5-9
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/F02_dissolve_mix_frames_per_video.csv`, `stage_03_patterns/work/anB/appendix/F02b_dissolve_mix_frames_histogram.csv`; 48 rows in `visual_audio_index.csv`
- **Related:** P037, R008, P039
- **What it reflects:** The dissolve is quick enough to read as a soft cut, not as a slow lyrical blend.

### P039 — Dissolves join two moving pictures; the moves start before and end after the mix

*Directions:* D2, D6 · *level:* transition · *kind:* predominant · *status:* confirmed in sample (most dissolves join moving pictures) / подтверждено в выборке · *control pass:* refined

At most dissolves both pictures are moving (70-90 % for limits of 5-3 % width/s; 46 % at 10 % width/s); the incoming side moves more often than the outgoing one.

- **both sides moving** (count; dissolve; data D): 89/110
- **start of outgoing motion component** (frames relative to boundary; Stage 1 component; data M/E): median −10, q1 −17, q3 −7 (n=97, 9 videos)
- **end of incoming motion component** (frames relative to boundary; Stage 1 component; data M/E): median +10, q1 +8, q3 +16 (n=97, 7 videos)
- **Counts** (unit: dissolve): relevant 113, known 110, confirmed 89, exceptions 21, unknown 3, n/a 0; share of known: 89/110 (81 %). component intervals are how Stage 1 delimited the moves, not independent events
- **Per video:** V01 0.90; V02 0.95; V03 0.83; V04 0.94; V05 0.82; V06 0.86; V07 0.60; V08 0.82; V09 0.33; V10 0.78. all boundary types; V09 3/9 (shots come to rest before the mix)
- **Base rate / comparison:** hard cuts: both sides moving 23/29 — motion through the boundary is general (P030), not specific to dissolves
- **Robustness:** leave-one-video-out range 0.78–0.84 (pooled 0.80; extremes when V02 / V07 is dropped) (all boundary types). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V09): outgoing shots of V09 mostly come to a hold before the dissolve (6 of 9 outgoing sides at rest) — explained: yes
- **Control pass (ctK1):** refined — the 81 % holds for anB's rest limit only; the share is limit-dependent Recomputed: unified gm_out/gm_in means, 111 dissolves known on both sides: both sides >= 3 % width/s 100, >= 5: 78, >= 10: 51; at >= 5: V09 3/9, V07 5/9
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/F05_camera_moving_at_boundary_per_video.csv`, `stage_03_patterns/work/anB/appendix/F06_component_roles_presence_per_video.csv`; text V09-TXT-D2-0002, V08-TXT-D2-0017, V05-TXT-D2-0022; 48 rows in `visual_audio_index.csv`
- **Related:** P030, P036, P037, P038
- **What it reflects:** The dissolve is laid over continuing movement, so the join never shows a static frame.

### P043 — The dissolve mix weight is a straight ramp in source time

*Directions:* D2, D6 · *level:* transition · *kind:* predominant, typical-range · *status:* confirmed in sample (eight videos with usable data); V01 and V03 unknown; internal validation only / подтверждено в выборке · *control pass:* added

For 96 dissolves of eight videos with a clean per-frame series of mix weights (Stage 1, M per frame), the weight of the outgoing picture plotted against the source presentation time of each frame lies on a straight line: the RMS deviation of the mixed frames from the fitted line has a median of 0.017 (weight units 0-1) and is <= 0.03 in 78 and <= 0.05 in 92 dissolves. On the 24 fps analysis grid the same weights look stepped (largest step a median 1.9 times the mean step) because neighbouring grid frames are one or two source intervals apart; the largest step falls on a double interval in 84 of 96 dissolves. V01 has no per-frame weights and the parsed series of V03 (13 dissolves) run beyond the mix, so both are unknown.

- **RMS deviation from a straight line (mixed frames)** (mix weight 0-1; source PTS; data M per frame / D): n=96, median 0.017; grid-index axis 0.037; per-video medians 0.013-0.026
- **Counts** (unit: dissolve): relevant 113, known 96, confirmed 78, exceptions 18, unknown 17, n/a 0; share of known: 78/96 (81 %) within 0.03; 92/96 within 0.05. 96 = dissolves of eight videos with a clean weight series of >= 4 points; V01 (3) has none, V03 (14) not usable as parsed
- **Per video:** V02 16/18; V04 10/17; V05 11/12; V06 9/13; V07 9/9; V08 11/11; V09 6/9; V10 6/7. per-video medians 0.013-0.026 in the eight videos
- **Base rate / comparison:** comparison: the same series against the grid frame index (median RMS 0.037; <= 0.03 in 27/96); source time fits better in 79/96
- **Robustness:** holds in each of the eight videos; depends on the Stage 1 weight fits (noise about 0.02-0.05)
- **Alternatives:** R008 (mild S-curve) is the same data read on the grid axis
- **Exception** (V03): not an exception but unknown: the parsed series of V03 contain values before and after the mix (other processes of compound joins), so the straight-line test is not valid for them; the inner ramps look the same — explained: partly
- **Limits:** V01 has no per-frame weights (unknown); weights are least-squares fits between two moving pictures, 4-10 samples per dissolve; 4-10 samples per dissolve: small eases at the two ends cannot be excluded
- **Evidence:** tables `stage_03_patterns/work/ctK1/appendix/K_b04_dissolve_mix_linearity.csv`; supporting V02-T001, V02-T009, V08-T001
- **Related:** P038, R008, P039
- **What it reflects:** the join is a plain short cross-fade without a shaped curve

### P044 — Scenes are short and often a single shot; a location change occurs at about every second boundary

*Directions:* D2, D1 · *level:* scene · *kind:* typical-range · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

The ten videos have 5–11 scenes (77 in total; Stage 1 scene tables for six videos, derived from shot scene IDs for V05, V07, V09, V10). 39 of 77 scenes consist of one shot, 17 of two, 21 of three to seven; median scene duration per video 3.0–11.6 s. 67 of 154 shot boundaries (44 %) are also scene changes (per video 21–82 %).

- **scenes per video** (count; video; data M/D): V01 8, V02 5, V03 11, V04 7, V05 8, V06 8, V07 9, V08 10, V09 5, V10 6
- **shots per scene** (count; scene; data D): 1:39, 2:17, 3:4, 4:11, 5:3, 6:1, 7:2
- **share of boundaries that change the scene** (fraction; video; data D): {"V01": 0.33, "V02": 0.21, "V03": 0.5, "V04": 0.33, "V05": 0.54, "V06": 0.5, "V07": 0.4, "V08": 0.82, "V09": 0.44, "V10": 0.56}
- **Counts** (unit: scene): relevant 77, known 77, confirmed None, exceptions None, unknown 0, n/a 0; share of known: 39/77 single-shot scenes. scene segmentation is Stage 1 judgement (E for boundaries of meaning) and derived for four videos
- **Per video:** V01 7/21; V02 4/19; V03 10/20; V04 6/18; V05 7/13; V06 7/14; V07 8/20; V08 9/11; V09 4/9; V10 5/9. per-video share of scene-changing boundaries: median 0.47
- **Base rate / comparison:** not applicable
- **Robustness:** leave-one-video-out range 0.41–0.47 (pooled 0.44; extremes when V08 / V02 is dropped). Depends on how finely Stage 1 split scenes (V08: 10 scenes for 12 shots, V02: 5 scenes for 20 shots). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** scene granularity differs between videos
- **Control pass (ctK1):** upheld — weakest point (already stated): scene definitions differ per video, four are derived from shot scene IDs Recomputed: 77 scenes; 39 one-shot, 17 two-shot; 67/154 boundaries change scene (21-82 % per video)
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/A06_scenes_per_video.csv`, `stage_03_patterns/work/anB/appendix/F04_type3_by_scene_change_per_video.csv`
- **What it reflects:** The story jumps location often; a scene is typically 1–2 shots long.

### P045 — Scale repertoire at shot start: medium and full/long framings dominate; close and extreme-wide starts are the minority

*Directions:* D2 · *level:* shot · *kind:* predominant, typical-range · *status:* tentatively supported (E) / предварительно поддержано · *control pass:* upheld

By the first scale named for each shot (keyword classes, E): medium group (MS, medium-long, medium-wide, medium-full) 64/164 = 39 %, wide group (full shot, long shot) 56 = 34 %, close group (ECU, CU, MCU, detail/insert) 28 = 17 %, extreme wide 16 = 10 %. Medium + wide together make 50–91 % of shot starts in every video. Close starts range from 0 % (V03, V06) to 50 % (V10); extreme-wide starts are absent in V09 and V10.

- **start scale group** (category; shot; data E): close 28, medium 64, wide 56, extreme wide 16 (n=164); equal-weight shares .18/.37/.36/.09
- **fine classes at start** (category; shot; data E): ls 40, ms 32, mls 17, els 16, fs 16, detail 10, mws 9, mcu 8, ecu 6, mfs 6, cu 4 — vocabulary differs per Stage 1 worker, fine classes are not comparable between videos
- **Counts** (unit: shot): relevant 164, known 164, confirmed 120, exceptions 44, unknown 0, n/a 0; share of known: 120/164 (73 %) start medium or wide. class = first scale named in the Stage 1 text
- **Per video:** V01 16/22; V02 14/20; V03 19/21; V04 14/19; V05 12/14; V06 13/15; V07 12/21; V08 7/12; V09 8/10; V10 5/10. equal-weight mean share 0.73
- **Base rate / comparison:** not applicable (distribution)
- **Robustness:** leave-one-video-out range 0.71–0.76 (pooled 0.73; extremes when V03 / V07 is dropped). Labels are visual estimates (Stage 1 notes V03-UNC010, V06-UNC020); the coarse grouping reduces but does not remove this. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V10, V07): V10 (5/10 close starts) is a one-character chair piece shot mostly as close-up/insert; V07 (8/21 close) has many inserts of devices and hull details — explained: yes
- **Limits:** scale labels are E and worker-dependent
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/B01_scale_groups_start_end_per_video.csv`, `stage_03_patterns/work/anB/appendix/B01b_scale_fine_start_per_video.csv`; 8 rows in `visual_audio_index.csv`
- **Related:** P026, P046, R005
- **What it reflects:** The default framing shows whole figures in their set; close-ups are inserts or the starting point of a pull-out.

### P047 — Camera height: eye level is the most frequent class but the mix differs strongly between videos

*Directions:* D2 · *level:* shot · *kind:* predominant, typical-range · *status:* tentatively supported (E) / предварительно поддержано · *control pass:* upheld

Vertical angle by the first class named (keyword, E; 155 of 164 shots known): eye level 90 (58 %), low 23, high 22, slightly low 10, slightly high 10. Eye level is the majority in V01–V05 and V09 (60–85 % of known shots) and the minority in V06 (4/15), V07 (3/17), V08 (5/12) and V10 (2/7), where high, low and slightly raised angles prevail. Azimuth (122 known): frontal 75 (61 %), three-quarter 31, profile 12, rear 4. The angle changes inside the shot in 14–80 % of shots per video (pooled 38 %).

- **vertical angle class** (category; shot; data E): eye 90, low 23, high 22, slightly low 10, slightly high 10, unknown 9
- **azimuth class** (category; shot; data E): frontal 75, three-quarter 31, profile 12, rear 4, unknown 42
- **Counts** (unit: shot): relevant 164, known 155, confirmed 90, exceptions 65, unknown 9, n/a 0; share of known: 90/155 (58 %) eye level. 9 shots without a vertical angle statement; azimuth unknown for 42
- **Per video:** V01 0.71; V02 0.60; V03 0.85; V04 0.74; V05 0.71; V06 0.27; V07 0.18; V08 0.42; V09 0.80; V10 0.29. median per-video share 0.66
- **Base rate / comparison:** not applicable (distribution)
- **Robustness:** leave-one-video-out range 0.54–0.63 (pooled 0.58; extremes when V03 / V07 is dropped). Classes are keyword readings of free text written by different Stage 1 workers. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** E labels; many shots change angle during camera travel
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/B05_angle_vertical_per_video.csv`, `stage_03_patterns/work/anB/appendix/B05b_angle_azimuth_per_video.csv`
- **Related:** P048, P059
- **What it reflects:** Frontal, eye-level staging is the base, with video-specific excursions to high/low viewpoints.

### P049 — Deep staging: foreground, middle ground and background are present in most shots; horizon near mid-height

*Directions:* D2, D3 · *level:* shot · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Where Stage 1 recorded depth layers (V01, V02, V04, V06, V10; 86 shots) all three layers are named in 67 shots and at least two in 83; the three cases with fewer than two layers are a texture insert (gold flakes), a flat diagram and a card board. One-point perspective or a vanishing point is described in 28 D2 text records from 7 videos (aisles, corridors, streets, rails). The horizon or main vanishing height, where given (35 shots, 5 videos), has median 48 % of frame height (IQR 39–54 %).

- **depth layers named** (count 0–3; shot; data E): 3 layers 67, 2 layers 16, <2 layers 3 (n=86)
- **horizon / vanishing height** (% of frame height from top; full frame; data E): n=35: median 48, IQR 39–54, min 8, max 63
- **Counts** (unit: shot): relevant 164, known 86, confirmed 83, exceptions 3, unknown 78, n/a 0; share of known: 83/86 with ≥2 layers; 67/86 with 3. depth field absent for V03, V05, V07, V08, V09
- **Per video:** V01 18/22 three layers; V02 15/20; V04 17/19; V06 13/15; V10 4/10. V10 (bare room, one character) is the flattest
- **Base rate / comparison:** not applicable
- **Robustness:** Keyword reading of free text; V10 lowers the share when it is the only video considered (4/10). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V01-S013, V10-S007, V10-S008): single-plane insert (extreme close-up of gold flakes), a flat 2D diagram and a board of cards — explained: yes
- **Limits:** five videos
- **Control pass (ctK1):** upheld — 78 shots of five videos unknown, as stated Recomputed: 86 shots with layers (V01, V02, V04, V06, V10): 3 layers 67, >=2 layers 83; horizon 35 shots / 5 videos, median 48.5 %, IQR 39-54.5
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/H03_depth_layers_named_per_shot.csv`, `stage_03_patterns/work/anB/appendix/H02_horizon_height_known_shots.csv`, `stage_03_patterns/work/anB/appendix/J04_d2_text_keyword_tally.csv`; text V01-TXT-D2-0011, V02-TXT-D2-0005, V03-TXT-D2-0001, V03-TXT-D2-0008
- **Related:** P028, U001
- **What it reflects:** Sets are built in depth with a foreground element, which gives the constant camera motion something to slide against.

### P051 — Pull-outs are faster and shorter than push-ins

*Directions:* D2 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Zoom-out phases last a median 0.67 s at a mean rate of 40 %/s; zoom-in phases 1.08 s at 21 %/s. Stage 1 move records give the same asymmetry: pull-outs change scale at a median 39 %/s (net ratio median 0.60, i.e. the view widens ×1.67), push-ins at 17 %/s (ratio 1.22) with similar durations (1.15 vs 1.21 s). The asymmetry holds in 7 of 10 videos in the uniform segments (not V04, V05, V06) and in 8 of 10 in the Stage 1 records (not V05, V08).

- **mean zoom rate, out vs in** (%/s; uniform segments; data D): out median 40.1 (n=80), in 21.0 (n=187)
- **duration, out vs in** (s; uniform segments; data D): 0.67 vs 1.08
- **per-video median rate out / in** (%/s; uniform segments; data D): V01 45/24, V02 39/24, V03 51/17, V04 19/24, V05 4/17, V06 35/41, V07 32/11, V08 48/36, V09 47/15, V10 43/12
- **Counts** (unit: video): relevant 10, known 10, confirmed 7, exceptions 3, unknown 0, n/a 0; share of known: 7/10 videos (uniform segments); 8/10 (Stage 1 records). video-level comparison of medians; pooled phases 80 vs 187
- **Per video:** V01 yes; V02 yes; V03 yes; V04 no; V05 no; V06 no; V07 yes; V08 yes; V09 yes; V10 yes. video is the unit
- **Base rate / comparison:** push-in phases as comparison group
- **Robustness:** leave-one-video-out range 38.5–42.3 (pooled 40.1; extremes when V08 / V04 is dropped) vs zoom-in leave-one-video-out range 17.0–22.7 (pooled 21.0; extremes when V06 / V07 is dropped). V05 has only 3 zoom-out phases, V04 5. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V04, V05, V06): few zoom-out phases (5, 3, 7); V05 pull-backs are slow crane rises to aerial views — explained: partly
- **Limits:** small numbers of pull-outs per video
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/D04_uniform_segments_by_state_per_video.csv`, `stage_03_patterns/work/anB/appendix/E00_stage1_moves_working_table.csv`
- **Related:** P046, P031, P034
- **What it reflects:** Approach is gradual, reveal is quick: a pull-out works as a punctuation mark.


#### Context-dependent (conditional) rules

### P026 — More than half of the shots change scale inside the shot; the share grows with shot length

*Directions:* D2 · *level:* shot · *kind:* conditional, predominant · *status:* confirmed in sample (dependence on shot length); tentatively supported (overall share, E) / подтверждено в выборке · *control pass:* refined

Scale changes inside the shot in 93/164 shots by the fine wording (72/164 = 44 % cross a coarse group boundary); the share rises with shot length in every video (29 % under 2 s, 79 % from 3 s).

- **number of scale classes in a shot** (count; shot; data E): 1:71, 2:60, 3:23, 4:7, 5:3
- **Spearman classes ~ duration** (rho; pooled / per video; data D from E): pooled 0.53; per video 0.04–0.80, positive in 10/10 (V10 0.04, V05 0.13)
- **Counts** (unit: shot): relevant 164, known 164, confirmed 93, exceptions 71, unknown 0, n/a 0; share of known: 93/164 (57 %). a shot counts as changing when the Stage 1 scale text names more than one class
- **Per video:** V01 16/22; V02 7/20; V03 11/21; V04 7/19; V05 5/14; V06 13/15; V07 5/21; V08 12/12; V09 9/10; V10 8/10. equal-weight mean share 0.62
- **Base rate / comparison:** P(change | dur ≥3 s) = 0.79 vs P(change | dur <2 s) = 0.29; among ≥5 s shots per video: 3/4, 3/4, 3/5, 2/2, 1/2, 5/5, 3/4, 4/4, 6/7, 1/2
- **Robustness:** leave-one-video-out range 0.53–0.62 (pooled 0.57; extremes when V08 / V07 is dropped); conditional share for ≥3 s shots leave-one-video-out range 0.76–0.82 (pooled 0.79; extremes when V06 / V05 is dropped). The uniform global-motion profile agrees: |net ln scale| correlates with duration (rho 0.51) and with the number of named classes (0.47). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V01-S003, V02-S004, V03-S009, V03-S021, V05-S009, V07-S003, V09-S007, V10-S004): the 8 shots of ≥5 s with one named scale (7 videos; 5.1–7.2 s): a beat held in one framing with a slow push-in or drift — explained: partly
- **Limits:** counting classes depends on how detailed the Stage 1 description is (V08, V09 describe every phase)
- **Control pass (ctK1):** refined — the 57 % depends on how many classes each Stage 1 worker wrote down (24-100 % per video); with the four coarse groups only 72/164 (44 %) change group Recomputed: 93/164 by fine classes; <2 s 16/55, >=3 s 55/70, >=5 s 31/39; within-video rho(duration, n classes) > 0 in 10/10, >= 0.3 in 8
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/B02_in_shot_scale_change_per_video.csv`, `stage_03_patterns/work/anB/appendix/B02b_duration_by_n_scale_classes.csv`, `stage_03_patterns/work/anB/appendix/G02_screen_numeric_pairs_shot_level.csv`; supporting V08-S003 (5 classes), V01-S001 (5 classes, 1.79 s), V02-S001 (5 classes), V09-S008, V03-S002
- **Related:** P024, R005, P058, P042
- **What it reflects:** A shot is usually not one framing: the camera travels between framings, and the longer the shot the more framings it strings together.

### P032 — Camera motion comes in phases of about one second, chained without pauses; their number grows with shot length

*Directions:* D2 · *level:* event · *kind:* conditional, typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Uniform segmentation of the frame motion gives 450 moving phases (zoom-in 190, translation 178, zoom-out 82) and 62 rests. Phase duration: median 0.92 s (IQR 0.50–1.38); zoom-in 1.08 s, translation 0.79 s, zoom-out 0.67 s, rest 0.46 s. The number of moving phases per shot follows shot duration (Spearman 0.73; ≤1.5 s: median 1; 1.5–3 s: 2; 3–5 s: 3; ≥5 s: 5, up to 13), i.e. about 0.84 phases per second of shot (IQR 0.56–1.23). 50 of 161 shots are a single move (median length 2.0 s); 101 are multi-phase (median 4.2 s). In the Stage 1 records (excluding the automatically segmented V08) moves last a median 1.21 s (IQR 0.83–2.00) and 61 % follow the previous move within 0.1 s.

- **moving phase duration** (s; uniform segments; data D): n=450: median 0.92, q1 0.50, q3 1.38, max 7.0
- **moving phases per second of shot** (1/s; shot; data D): median 0.84, IQR 0.56–1.23; per-video medians 0.42–1.33
- **Stage 1 move duration (9 videos without V08)** (s; move record; data M/D): n=297: median 1.21, q1 0.83, q3 2.00, p90 2.96, max 5.42
- **Counts** (unit: shot): relevant 164, known 161, confirmed None, exceptions None, unknown 3, n/a 0; share of known: None. descriptive rate; single-move shots 50/161, multi-phase 101/161, mostly at rest 7, rest 3 single zoom-out
- **Per video:** V01 1.14; V02 0.99; V03 1.33; V04 0.77; V05 0.42; V06 0.66; V07 0.88; V08 0.92; V09 0.72; V10 0.69. median of per-video medians 0.83 /s
- **Base rate / comparison:** Spearman phases ~ duration positive in 9/10 videos (V10 −0.15)
- **Robustness:** leave-one-video-out range 0.81–0.89 (pooled 0.84; extremes when V03 / V05 is dropped). Segment counts depend on the thresholds (2 %/s, 3 %/s, minimum 6 frames); Stage 1 segmentation, made independently per video, gives the same order of magnitude (≈2 moves per shot, 1.2 s each). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V05): slowest phase rhythm (0.42 /s): V05 uses one long push-in per shot (8 of 13 shots are a single zoom-in, median phase 2.6 s) — explained: yes
- **Limits:** segmentation thresholds
- **Control pass (ctK1):** upheld — minor: 57 shots have exactly one moving phase (anB 50); 0.77 phases per second (anB 0.84); the lower end of phase length is set by the segmentation (9-frame smoothing, 6-frame minimum) Recomputed: 450 moving phases (zoom-in 190, translation 178, zoom-out 82), 62 rests; median 0.92 s, IQR 0.50-1.38; per video 0.75-1.10 s, V05 2.19 s; rho(phases, duration) 0.73
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/C02_motion_segments_uniform.csv`, `stage_03_patterns/work/anB/appendix/D03_shot_camera_behaviour_class_per_video.csv`, `stage_03_patterns/work/anB/appendix/D03b_moving_segments_by_shot_duration.csv`, `stage_03_patterns/work/anB/appendix/D04_uniform_segments_by_state_per_video.csv`, `stage_03_patterns/work/anB/appendix/D05b_segment_state_bigrams.csv`, `stage_03_patterns/work/anB/appendix/E02_stage1_move_duration_coverage_per_video.csv`
- **Related:** P026, P029, P033, P042
- **What it reflects:** Long takes are not one slow drift but a chain of second-long moves, each to a new framing.

### P042 — The long take as in-shot montage: one shot strings several framings together by camera travel

*Directions:* D2, D4 · *level:* shot · *kind:* conditional, cross-cutting · *status:* confirmed in sample / подтверждено в выборке · *control pass:* refined

Shots of 5 s and more (2-7 per video, half of the running time) are travels through several framings: two or more scale classes in 31/39; phase and fast-reframing counts are proportional to length.

- **motion phases in shots ≥5 s** (count; shot; data D): median 5, IQR 4–7, max 13 (n=39)
- **scale classes in shots ≥5 s** (count; shot; data E): 1: 8, 2: 15, 3: 11, 4: 4, 5: 1
- **shots ≥5 s with ≥1 fast reframing** (count; shot; data D): 25/39
- **Counts** (unit: shot): relevant 39, known 39, confirmed 31, exceptions 8, unknown 0, n/a 0; share of known: 31/39 (79 %) with ≥2 scale classes; 25/39 with a fast reframing. threshold 5 s
- **Per video:** V01 3/4; V02 3/4; V03 3/5; V04 2/2; V05 1/2; V06 5/5; V07 3/4; V08 4/4; V09 6/7; V10 1/2. present in every video
- **Base rate / comparison:** short shots (<2 s): 16/55 change scale, median 1 motion phase
- **Robustness:** Same components as P026, C024, C030 (see their robustness); stated here as one linked construction. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V01-S003, V02-S004, V03-S009, V03-S021, V05-S009, V07-S003, V09-S007, V10-S004): 8 long shots hold one named framing with a slow push-in or drift — explained: yes
- **Limits:** whether individual fast passages hide cuts is open (P052)
- **Control pass (ctK1):** refined — the number of phases and the presence of a fast reframing follow from length alone (same rate per minute as in short shots, see P052); specific to long shots is the scale travel (79 % vs 29 % under 2 s). Six shots viewed: the camera travels from one subject or place to another inside the shot Recomputed: 39 shots >= 5 s; >= 2 scale classes 31, >= 3 classes 16; a fast reframing in 25; median 5 phases; 49 % of running time
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/B02b_duration_by_n_scale_classes.csv`, `stage_03_patterns/work/anB/appendix/D03b_moving_segments_by_shot_duration.csv`, `stage_03_patterns/work/anB/appendix/I01_fast_reframing_bursts_thr150.csv`; supporting V08-S001, V02-S007, V09-S002, V06-S015, V04-S013, V03-S002, V08-S008, V05-S011; text V08-TXT-D2-0014, V02-TXT-D2-0016; 54 rows in `visual_audio_index.csv`
- **Related:** P024, P026, P058, P032, P052
- **What it reflects:** Half of the screen time is spent in takes that behave like edited sequences without edits.

### P046 — Direction of in-shot scale change: wide starts close in, close starts open up

*Directions:* D2 · *level:* shot · *kind:* conditional · *status:* tentatively supported (small excess over the bounded-scale expectation) / предварительно поддержано · *control pass:* weakened

Shots that start at an end of the scale range move toward the middle (57/67), which is close to what the bounded scale alone gives (52/67 expected); wide (FS/LS) starts end closer in 31 of 39; medium starts split 12/14.

- **end vs start scale** (category; shot; data E): close start: 8 constant, 18 wider, 2 return; medium: 38 constant, 12 closer, 14 wider; wide: 17 constant, 31 closer, 8 wider; extreme wide: 8 constant, 8 closer
- **net scale ratio by start group** (ratio; shot, clean interval; data D): median ln-change: close −8.6 %, extreme wide +14.3 %, medium +16.3 %, wide +31.8 %
- **Counts** (unit: shot): relevant 93, known 93, confirmed 57, exceptions 10, unknown 0, n/a 26; share of known: 57/67 (85 %) of changing shots that start wide/extreme wide or close move toward the middle of the scale range. 26 changing shots start medium and can go either way (12 closer, 14 wider)
- **Per video:** close starts with net pull-out V01 1/4, V02 1/3, V04 2/2, V05 0/1, V07 4/8, V08 1/3, V09 2/2, V10 4/5. close starts exist in 8 videos
- **Base rate / comparison:** P(net pull-out | close start) = 15/28 (54 %) vs 23/133 (17 %) for other starts; a bounded scale forces part of this (an extreme-wide view cannot get wider), which is why the net-zoom figures are given as well
- **Robustness:** Holds in 7 of the 8 videos that have close starts (not V05, n=1). Scale classes are E; net zoom amplitudes are D with method-dependent cumulative values, the sign is robust. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (8 wide-start shots ending wider, 2 close-start shots returning): wide → wider cases are pull-backs to aerial/establishing views (e.g. V05-S002, V06-S001, V03-S010); not errors — explained: yes
- **Limits:** partly a ceiling/floor effect of the scale range
- **Control pass (ctK1):** weakened — mostly a bounded-scale effect: pairing the same start and end classes at random gives 52.4 of 67 (95 % range 47-58); the second support (net zoom by start scale) measures forward travel, not the end framing (see P031) Recomputed: 93 changing shots: 51 closer, 40 wider, 2 return; toward the middle 57/67 (extreme-wide 8/8 closer, wide 31/39 closer, close 18/20 wider; medium 12/14)
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/B02_in_shot_scale_change_per_video.csv`, `stage_03_patterns/work/anB/appendix/D02b_net_zoom_direction_by_start_scale_group.csv`; supporting V10-S001, V04-S003, V07-S011, V09-S003, V04-S015
- **Related:** P026, P031, P051
- **What it reflects:** Close-ups are used as launch points of reveals (pull-outs), wide views as launch points of approaches (push-ins).

### P048 — Extreme-wide views are mostly taken from above

*Directions:* D2 · *level:* shot · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Of the 16 shots that start as extreme wide, 10 are high or slightly high angle (V02 2/3, V03 2/2, V04 1/3, V05 1/1, V06 1/2, V07 1/1, V08 2/2; V01 0/2), against 22 of 148 other shots (15 %). High-angle shots have a median of 0 character IDs in the shot record (eye-level shots 2): they are aerial establishing views, crowd/landscape views and cutaways.

- **P(high | extreme wide)** (fraction; shot; data E): 10/16 = 0.63
- **P(high | other scale)** (fraction; shot; data E): 22/148 = 0.15
- **Counts** (unit: shot): relevant 16, known 16, confirmed 10, exceptions 6, unknown 0, n/a 0; share of known: 10/16 (63 %). extreme-wide starts exist in 8 videos (none in V09, V10)
- **Per video:** V01 0/2; V02 2/3; V03 2/2; V04 1/3; V05 1/1; V06 1/2; V07 1/1; V08 2/2. 7 of 8 applicable videos have at least one
- **Base rate / comparison:** 0.63 vs 0.15 (base rate of high/slightly high among non-extreme-wide shots)
- **Robustness:** Not driven by one video (no video contributes more than 2 of the 10). Both labels are E. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V01-S007, V01-S021, V04-S002, V04-S017, V02-S013, V06-S005): eye-level exceptions are flat cross-section cutaways (V04-S002, S017: ground + street diagram), horizon landscapes (V01) and a crowd band (V02-S013); V06-S005 is a low view up to the loop — explained: yes
- **Limits:** 16 cases
- **Control pass (ctK1):** upheld — unknown angles were inside the comparison denominator Recomputed: 10/16 extreme-wide starts are high / slightly high; others 22 of 139 with a known angle (16 %; anB wrote 22/148 with 9 unknown inside the denominator)
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/B05_angle_vertical_per_video.csv`, `stage_03_patterns/work/anB/appendix/G04_screen_categorical_pairs_shot_level.csv`; 16 rows in `visual_audio_index.csv`
- **Related:** P047
- **What it reflects:** Geography is shown from an elevated map-like viewpoint, action from the height of the characters.


#### Sets of alternatives

### P023 — Shot count and cutting density: 10–22 shots per video, three density levels

*Directions:* D2 · *level:* video · *kind:* typical-range, with-alternatives · *status:* confirmed in sample (the three "levels" are a description of ten values, not tested clusters) / подтверждено в выборке · *control pass:* upheld

Each video (39–67 s) consists of 10–22 shots (164 in total), i.e. 10.7–21.6 shots per minute. Six videos cut densely (V01–V05, V07: 14–22 shots, 18.0–21.6 shots/min, median shot 1.8–2.7 s), two are built from long takes (V08, V09: 12 and 10 shots, 11.0 and 10.7 shots/min, median shot 4.7 and 5.5 s) and two lie between (V06, V10: 15 and 10 shots, 14.2 and 15.4 shots/min, median 3.0 and 3.6 s). The number of shots does not follow the video length (Spearman 0.39, n=10).

- **shots per video** (count; video; data M): n=10: 10,10,12,14,15,19,20,21,21,22
- **shots per minute** (1/min; video timeline; data D): min 10.7, median 18.3, max 21.6; per video {"V01": 21.6, "V02": 18.0, "V03": 19.7, "V04": 20.6, "V05": 18.6, "V06": 14.2, "V07": 20.6, "V08": 11.0, "V09": 10.7, "V10": 15.4}
- **median shot duration per video** (s; F24 grid; data M): V01 2.33, V02 1.96, V03 1.83, V04 2.46, V05 2.71, V06 3.00, V07 2.12, V08 4.71, V09 5.52, V10 3.62
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 inside 10–22 shots. range statement; the three groups are a description, not a tested clustering
- **Per video:** V01 22 shots, 21.6/min; V02 20 shots, 18.0/min; V03 21 shots, 19.7/min; V04 19 shots, 20.6/min; V05 14 shots, 18.6/min; V06 15 shots, 14.2/min; V07 21 shots, 20.6/min; V08 12 shots, 11.0/min; V09 10 shots, 10.7/min; V10 10 shots, 15.4/min. video is the unit
- **Base rate / comparison:** not applicable (distribution of a single characteristic)
- **Robustness:** Ranges are per-video values themselves; dropping any one video changes the pooled median shot duration only within 2.58–2.77 s. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Alternatives:** dense cutting vs long takes with in-shot reframing (P058)
- **Exception** (V08, V09): the two long-take videos replace cuts by in-shot reframing (see P058, P052): highest rates of fast in-shot reframings (26.7 and 24.6 per min) — explained: partly
- **Limits:** ten videos; grouping into three levels is descriptive
- **Control pass (ctK1):** upheld — V09 original intervals overlap at dissolves (sum 1405 frames vs 1346 in the video): its median is 5.8 s in the original table, 5.5 s after the unified adjustment Recomputed: from original shots.csv: 164 shots, 10-22 per video, 10.7-21.6 per min; Spearman n_shots~length 0.39
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/A01_shot_duration_per_video.csv`, `stage_03_patterns/work/anB/appendix/R03_video_level_editing_profile.csv`
- **Related:** P024, P058, P052
- **What it reflects:** Cutting density is not fixed: the same style is realised both with ~20 cuts a minute and with ~11 cuts a minute.

### P037 — Transition repertoire: the short cross-dissolve is the default join; one video is cut-led

*Directions:* D2 · *level:* transition · *kind:* predominant, with-alternatives · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Of 154 shot boundaries 113 (73 %) are dissolves (106 plain cross-dissolves, 7 compound ones), 32 (21 %) hard cuts (29 plain, 1 whip-pan cut, 1 flash cut, 1 body-wipe cut) and 9 (6 %) other devices (4 iris insets, 3 continuous pull-out reveals, 1 dust-cloud wipe, 1 push-in reveal). Eight videos are dissolve-led (V02 18/19, V03 14/20, V04 17/18, V05 12/13, V06 13/14, V08 11/11, V09 9/9, V10 7/9); V01 is cut-led (17 cuts, 3 dissolves, 1 other) and V07 mixed (9 dissolves, 8 cuts, 3 other).

- **type (three classes)** (count; boundary; data M (type), E (fine label)): dissolve 113, hard cut 32, other 9 (n=154)
- **dissolve share per video** (fraction; video; data D): .14 .95 .70 .94 .92 .93 .45 1.00 1.00 .78 (V01…V10)
- **Counts** (unit: boundary): relevant 154, known 154, confirmed 113, exceptions 41, unknown 0, n/a 0; share of known: 113/154 (73 %) dissolves; 8/10 videos dissolve-led. one transition record per boundary
- **Per video:** V01 3 dissolve / 17 cut / 1 other; V02 18 dissolve / 1 cut / 0 other; V03 14 dissolve / 2 cut / 4 other; V04 17 dissolve / 1 cut / 0 other; V05 12 dissolve / 1 cut / 0 other; V06 13 dissolve / 1 cut / 0 other; V07 9 dissolve / 8 cut / 3 other; V08 11 dissolve / 0 cut / 0 other; V09 9 dissolve / 0 cut / 0 other; V10 7 dissolve / 1 cut / 1 other. median per-video dissolve share 0.93
- **Base rate / comparison:** not applicable (repertoire)
- **Robustness:** leave-one-video-out range 0.70–0.83 (pooled 0.73; extremes when V02 / V01 is dropped) — the pooled share depends strongly on V01 (without it 110/133 = 83 %). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V01): the only cut-led video: 17 instant cuts; it is also the densest (21.6 shots/min) and has the most push-in shots (19/21). No Stage 1 or Stage 2 note suggests a measurement artefact (Pass C verified cuts) — explained: no
- **Exception** (V07): cuts take over in the second half (the last five boundaries are cuts, at 0.85–0.98 of the running time; cuts lead to static inserts and space exteriors), the opening uses three pull-out reveals — explained: partly
- **Limits:** two regimes on ten videos: the choice condition between them is not identifiable
- **Control pass (ctK1):** upheld — the pooled 73 % is pulled down by V01 (83 % without it) and V07; equal weight per video: mean 78 %, median 93 % Recomputed: own keyword typing of the original mechanism text: 113 dissolves, 32 cuts, 9 other; V01 3/17/1, V07 9/8/3; no dissolve shows a one-pair picture change (0/113)
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/F01_transition_type3_per_video.csv`, `stage_03_patterns/work/anB/appendix/F01b_transition_type_norm_per_video.csv`, `stage_03_patterns/work/anB/appendix/F00_transitions_working_table.csv`
- **Related:** P038, P039, P055, P040, P041
- **What it reflects:** The default join is soft — a quarter-second mix — which lets the constantly moving pictures flow into each other; hard cutting is an alternative regime, not a mistake.

### P054 — Extra softening or brightness lift inside the mix is video-specific

*Directions:* D2, D6 · *level:* transition · *kind:* variable, with-alternatives · *status:* tentatively supported (video-specific; V01 unknown) / предварительно поддержано · *control pass:* upheld

Additional processes during the dissolve are stated for some videos only: softening beyond a plain mix in all 12 dissolves of V05 and in 2 of V03; a brightness bump (up to +13.6 Y′ over the linear expectation) with a sharpness dip in 6 of the 7 dissolves of V10; horizontal streak smear in single dissolves of V08. For V02, V04, V06, V07, V09 the luma change is described as monotonic between the endpoints (no dip or flash). V01 has no such measurements (unknown).

- **label modifiers** (count; dissolve; data E): softening: V05 12, V03 2; brightness bump + sharpness dip: V10 6; none stated: 93
- **Counts** (unit: dissolve): relevant 113, known 110, confirmed 20, exceptions None, unknown 3, n/a 0; share of known: 20/110 with a stated add-on. a 50/50 mix of two sharp pictures lowers sharpness by itself: Stage 1 marks the separation as E (V05-UNC003, V10-UNC001, V08-UNC010)
- **Per video:** V05 12/12 softening; V10 6/7 bump + dip; V03 2/14 softening; others none stated. 2 of 10 videos systematically
- **Base rate / comparison:** not applicable
- **Robustness:** Rests on Stage 1 labels and open uncertain cases; treat as presence/absence per video. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** mechanism open
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/F06_component_roles_presence_per_video.csv`; supporting V05-UNC003, V10-UNC001; text V05-TXT-D2-0022, V10-TXT-D2-0033
- **Related:** P038, R008
- **What it reflects:** The basic mix is the same everywhere; whether it is dressed with blur or glow varies from video to video.


#### Negative regularities (what is not used where it could be)

### P029 — The frame is practically never locked off

*Directions:* D2 · *level:* shot · *kind:* negative, predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* refined

The frame is almost never locked off (rest 8 % of shot time; 7/161 shots at rest for half their length, 4 of them in V07), but about two fifths of the time the motion is a slow drift below 10 %/s zoom and 15 % width/s.

- **share of rest per shot** (fraction; clean shot interval; data D from M pairs): n=161: mean 0.08, median 0.01, q3 0.08, max 1.00; per-video means .05 .07 .05 .03 .01 .08 .21 .04 .13 .17
- **time shares of motion states** (fraction of profiled time; all videos; data D): zoom-in 0.45, translation 0.34, zoom-out 0.13, rest 0.08
- **frame-to-frame translation residual around the smoothed path** (% width per pair; shot; data D): shot-median 0.06 (IQR 0.03–0.12): no hand-held type jitter at this resolution
- **Counts** (unit: shot): relevant 164, known 161, confirmed 154, exceptions 7, unknown 3, n/a 0; share of known: 154/161 (96 %) move for more than half of their length; 126/161 (78 %) for ≥90 %. 3 shots too short or inside long transitions (V01-S002, V03-S017, V05-S003)
- **Per video:** V01 0.05; V02 0.07; V03 0.05; V04 0.03; V05 0.01; V06 0.08; V07 0.21; V08 0.04; V09 0.13; V10 0.17. median of per-video mean rest share 0.06
- **Base rate / comparison:** not applicable (prevalence); threshold table in appendix/D01b
- **Robustness:** leave-one-video-out range 0.06–0.09 (pooled 0.08; extremes when V07 / V04 is dropped). Threshold sensitivity: mean rest 0.05 / 0.08 / 0.18 / 0.29 / 0.42 for zoom thresholds 1 / 2 / 4 / 6 / 10 %/s. Unfitted pairs (1–8 % per video) are counted as rest, which biases the rest share upward. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V10-S003, V07-S018): point-of-view inserts onto the character's own hands / phone: held still — explained: yes
- **Exception** (V07-S014, V07-S015, V07-S021): exterior views of the ship in space (star field); short (1.1–1.3 s); V07-S021 is the last shot of the video — explained: partly
- **Exception** (V02-S020, V06-S003): a push-in that settles into a hold for the second half (V02-S020 is the final shot) — explained: yes
- **Limits:** measures frame motion, not the camera as such: a drifting 2D picture and a moving 3D camera are not distinguished
- **Control pass (ctK1):** refined — the 3 unknown shots are V01-S002 (5 frames), V05-S003 (10 frames) and V03-S017 (37 frames lying entirely inside the core of the push-in transition V03-T017): unknown, not dropped. Not stated: with five times looser limits (zoom < 10 %/s, translation < 15 % width/s) 40 % of the profiled time and 61 shots (>= 50 % of their length) are slow Recomputed: from original global_motion.csv: 161 known; mean rest 8.2 %; <=10 % rest 126; none 73; >=50 % 7; >=90 % 2; unfitted pairs as unknown 8.0 %; unsmoothed sub-pixel criterion 5.5 %; fixed-margin window 7.4 % (156 shots)
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/C01_shot_camera_profile_uniform.csv`, `stage_03_patterns/work/anB/appendix/D01_camera_rest_vs_motion_per_video.csv`, `stage_03_patterns/work/anB/appendix/D01b_rest_share_threshold_sensitivity.csv`, `stage_03_patterns/work/anB/appendix/E02_stage1_move_duration_coverage_per_video.csv`, `stage_03_patterns/work/anB/appendix/I05_translation_jitter_per_shot.csv`; contradicting V07-S021, V10-S003, V07-S014, V07-S015, V07-S018, V02-S020, V06-S003; text V03-TXT-D2-0002, V09-TXT-D2-0043; 2 rows in `visual_audio_index.csv`
- **Related:** P030, P031, P032, P036
- **What it reflects:** Constant slow travel of the frame is a base property of the look; a static tripod frame is the rare special case.

### P035 — Moves ease in and out; constant-speed moves are absent

*Directions:* D2 · *level:* event · *kind:* negative, predominant · *status:* confirmed in sample (easing predominant) / подтверждено в выборке · *control pass:* refined

Moves ease: a single constant-speed law is practically never the best description (0/253 by RMSE, 1 % by BIC); an S-curve is best for 61 %; 14 % are best described by two constant-speed segments.

- **best-fitting law (Stage 1)** (category; move; data D/E (consistency statements, not the author's function)): logistic 154, damped_spring 44, piecewise_linear_2seg 35, ease_out_power 7, ease_in_power 5, exponential_ease_out 4, ease_in_out_power 4; linear 0 (n=253)
- **normalised progress of zoom phases** (fraction at 0.1 … 0.9 of time; uniform zoom phases; data D): median .06 .16 .28 .40 .54 .67 .79 .89 .96 (zoom-in); quartile band about ±.07 at mid-time
- **time of half progress t50** (fraction; zoom phase; data D): median 0.48 (IQR 0.38–0.58)
- **peak velocity / mean velocity** (ratio; zoom phase; data D): median 1.89
- **Counts** (unit: move): relevant 408, known 253, confirmed 154, exceptions 99, unknown 155, n/a 0; share of known: 154/253 (61 %) logistic; 0/253 linear best. unknown = V01 (40) and V08 (111) without law fits and 4 single moves
- **Per video:** V02 20/52; V03 27/41; V04 14/24; V05 11/17; V06 32/44; V07 24/34; V09 14/23; V10 12/18. logistic is the most frequent law in all 8 videos
- **Base rate / comparison:** alternative laws listed above; front-loaded / even / back-loaded classes of the uniform zoom phases are 80 / 86 / 60, i.e. no single-sided easing
- **Robustness:** leave-one-video-out range 0.46–0.48 (pooled 0.48; extremes when V01 / V10 is dropped); peak/mean leave-one-video-out range 1.86–1.93 (pooled 1.89; extremes when V01 / V03 is dropped). Uniform phases are cut at speed thresholds, which trims the slow tails and makes them look more linear than they are, so the S-shape is if anything understated. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (44 damped-spring moves): moves that overshoot or settle with a small rebound (median amplitude 27 % edge-equivalent, smaller than the logistic ones at 63 %): mostly short re-framings — explained: partly
- **Exception** (35 two-segment linear): moves with a speed change in the middle (a fast part and a slow creep) — often a push-in that turns into a creep — explained: partly
- **Limits:** laws describe consistency with data, not the generating function; V01, V08 unknown
- **Control pass (ctK1):** refined — "constant-speed moves are absent" is too strong: a two-segment constant-speed law is the best description of 35/253 moves (14 %); the slow last third of the uniform phases is partly built into a segmentation that cuts phases at speed thresholds (interior phases 0.91 / 1.19 / 0.77 of mean speed) Recomputed: best law (RMSE): logistic 154/253, damped spring 44, two-segment linear 35, power/exponential 20; with the BIC penalty a single linear law is best for 8 of 748 camera parameter curves
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/E04_stage1_easing_best_law_per_video.csv`, `stage_03_patterns/work/anB/appendix/E04b_curve_fit_best_law_camera_parameters_per_video.csv`, `stage_03_patterns/work/anB/appendix/C03_zoom_segment_normalised_curves.csv`, `stage_03_patterns/work/anB/appendix/D06_zoom_segment_shape_by_position.csv`, `stage_03_patterns/work/anB/appendix/D06b_zoom_segment_shape_per_video.csv`, `stage_03_patterns/work/anB/appendix/D06c_zoom_normalised_curve_quartiles.csv`
- **Related:** P032, P036, R008
- **What it reflects:** Moves accelerate smoothly out of the previous state and decelerate into the next; nothing moves at mechanical constant speed.

### P041 — Absent editing devices: no fades through black or white, no geometric wipes, no title or end cards

*Directions:* D2, D6 · *level:* set · *kind:* negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Across the 154 boundaries no transition passes through black or white (the luma components are described as monotonic between the endpoints or as a small bump inside a cross-mix; none of the 12 D2 text records containing "fade" describes a fade to or from black or white: they describe cross-fades or elements fading in inside a shot), none is a geometric wipe, slide or push (the three occlusion cases are scene objects: body, dust cloud, doors), and none uses a blur- or zoom-burst as the sole join (one compound case, V10-T007). None of the ten videos starts with a fade-in or a title card (frame 0 is the scene) and none ends with a fade-out or end card (last-frame luma equals the mean of the last half second within 1.9 Y′). Within shots no D2 record describes a freeze frame, slow motion or split screen (the circular inset of V03 and the screens of V07 are the only pictures inside pictures).

- **fades through black/white** (count; boundary; data M (luma series of Stage 1 transition components where measured; type labels for all)): 0/154
- **fade-in at start / fade-out at end** (count; video; data D from frame luma): 0/10 and 0/10
- **geometric wipe / slide / push** (count; boundary; data E (type labels)): 0/154
- **Counts** (unit: boundary / video): relevant 154, known 154, confirmed 154, exceptions 0, unknown 0, n/a 0; share of known: 0/154 fades; 0/20 starts and ends with a fade. opportunities are stated explicitly; for V01 the luma course inside its 3 dissolves is not recorded (type label only)
- **Per video:** V01 none; V02 none; V03 none; V04 none; V05 none; V06 none; V07 none; V08 none; V09 none; V10 none. absent in every video
- **Base rate / comparison:** the devices that are used instead: plain cross-dissolve 106, plain hard cut 29, object-motivated joins 17, whip-pan cut 1, dissolve with residual step 1
- **Robustness:** An absence in ten videos; no statement about other videos of the channel. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V03-T004…T007): the iris inset darkens the surround to a dark field for 0.5–0.75 s; this is the closest thing to a black frame and is a picture-in-picture, not a fade — explained: yes
- **Exception** (V10 dissolves): brightness bump up to +13.6 Y′ inside the mix: a lift, not a flash to white — explained: yes
- **Limits:** absence in the sample only
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/F01b_transition_type_norm_per_video.csv`, `stage_03_patterns/work/anB/appendix/F06_component_roles_presence_per_video.csv`, `stage_03_patterns/work/anB/appendix/J01_video_first_last_frames.csv`, `stage_03_patterns/work/anB/appendix/J04_d2_text_keyword_tally.csv`; 20 rows in `visual_audio_index.csv`
- **Related:** P037, P040
- **What it reflects:** The editing vocabulary is deliberately narrow: mix, cut and a few staged passages.

### P050 — Everything is sharp: no depth-of-field separation or focus pulls, except soft backgrounds in V09

*Directions:* D2, D6 · *level:* shot · *kind:* negative, predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

The focus field of V01, V02, V04 and V06 states for all 76 shots that all layers render sharp and that no focus pull was observed. V09 is the exception: 8 of its 10 focus statements describe sharp characters against a soft or blurred background (a rendered shallow-depth look), V10 has flat-shaded backgrounds. No D2 text record of any video describes a rack focus (0 of 390).

- **"no defocus / no focus pull" statement** (count; shot; data E): 76/76 in V01, V02, V04, V06
- **soft-background statement** (count; shot; data E): V09 8/10 (S001–S005, S007–S009; read individually)
- **Counts** (unit: shot): relevant 164, known 86, confirmed 78, exceptions 8, unknown 68, n/a 10; share of known: 78/86 shots with a usable statement are sharp throughout (76 in four videos + 2 in V09). focus field exists for 6 videos (96 shots); the 10 statements of V10 concern flat-shaded backgrounds and are not applicable
- **Per video:** V01 22/22 sharp; V02 20/20; V04 19/19; V06 15/15; V09 8/10 soft background; V10 flat backgrounds (n.a.). one of six videos uses a soft background
- **Base rate / comparison:** rack focus: 0 mentions in 390 D2 text records (opportunities: every shot with foreground and background subjects)
- **Robustness:** Statements are visual (E) plus Laplacian-variance ratios that depend on texture. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V09): a different rendering choice in one video (background blur behind sharp characters); V05-UNC007 also notes a defocused foreground in one push-in — explained: partly
- **Limits:** six videos
- **Control pass (ctK1):** upheld — anB table H04 shows 3 soft-background statements for V09; the field gives 8, as the statement says; V03, V05, V07, V08 unknown Recomputed: focus field: V01 22, V02 20, V04 19, V06 15 sharp throughout; V09 8/10 soft background (read from the field)
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/H04_focus_statements_per_video.csv`, `stage_03_patterns/work/anB/appendix/J04_d2_text_keyword_tally.csv`; contradicting V09-S002, V09-S003, V09-S004
- **Related:** P049
- **What it reflects:** Attention is steered by framing and motion, not by focus.


#### Rare and special devices

### P040 — Object-motivated transitions: the next picture arrives through or out of something in the scene

*Directions:* D2, D5 · *level:* transition · *kind:* rare, with-alternatives · *status:* confirmed in sample (as a rare device) / подтверждено в выборке · *control pass:* upheld

At 17 of 154 boundaries (6 videos) the replacement is tied to an object or event in the picture: a push-in into a round object that ends in a dissolve (V03-T002 hand mirror, V03-T017 telescope eyepiece, V09-T008 eye pupil → porthole, and, less clearly object-bound, V07-T015 toward the hull), a circular inset opening from and closing into the mirror (V03-T004…T007), a continuous pull-out that turns the picture into a screen or porthole view inside the next set (V07-T001…T003), a push into the pupil with the next picture revealed inside it (V10-T007), sliding doors (V05-T002), a scan line (V10-T003), a dust cloud that covers and clears (V01-T021), a body passing the lens before a cut (V01-T020) and a muzzle flash before a cut (V01-T002). None is typed in V02, V04, V06, V08. They occur at any position (0.02–0.91 of the running time) and their core lasts 2–32 frames.

- **cases per sub-type** (count; boundary; data M/E): push-in into object + dissolve 4; iris inset open/close 4; pull-out reveal 3; pupil reveal 1; door wipe 1; scan-line reveal 1; dust-cloud wipe 1; body wipe + cut 1; flash + cut 1
- **core duration** (frames; transition; data M): iris 4–5; pull-out reveal 12–17; push-in into object 15–32 (mix 9–11 at its end); pupil reveal 12; dust wipe 4 + hold
- **Counts** (unit: boundary): relevant 154, known 154, confirmed 17, exceptions None, unknown 0, n/a 0; share of known: 17/154 (11 %); 6/10 videos. as typed by Stage 1 labels; plain dissolves were not systematically checked for portal objects
- **Per video:** V01 3; V02 0; V03 6; V04 0; V05 1; V06 0; V07 4; V08 0; V09 1; V10 2. median 1 per video; V03 and V07 carry 10 of 17
- **Base rate / comparison:** not applicable (rare device)
- **Robustness:** Presence in 6 of 10 videos does not depend on any single video; the count (17) is dominated by V03 and V07. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V07-UNC001, V07-UNC002, V09-UNC004, V10-UNC002, V01-UNC004, V05-UNC002, V03-UNC006): the exact mechanism of each (3D move vs composite, hidden mix) is an open uncertain case; the visible behaviour is as described — explained: partly
- **Limits:** mechanisms undetermined
- **Control pass (ctK1):** upheld — observation added (exploratory, post hoc): all 19 non-plain joins lie at 0.02-0.32 or 0.72-0.98 of the running time, none in between, where 57 of the 135 plain joins lie Recomputed: 17 boundaries found by ID in six videos, relative position 0.02-0.91, core 2-32 frames; three of them darken through the object by 27-44 Y (V03-T017, V07-T001, V09-T008)
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/F01b_transition_type_norm_per_video.csv`, `stage_03_patterns/work/anB/appendix/F00_transitions_working_table.csv`; supporting V03-T002, V03-T004, V03-T005, V03-T006, V03-T007, V03-T017, V07-T001, V07-T002 …; text V03-TXT-D2-0009, V09-TXT-D2-0002; 48 rows in `visual_audio_index.csv`
- **Related:** P037, P056
- **What it reflects:** A few joins per video are staged as a passage through a prop — mirror, lens, eye, screen, door — which ties two locations together visually.

### P052 — Very fast in-shot reframings (whip-like moves) inside continuous shots

*Directions:* D2, D4 · *level:* event · *kind:* conditional, rare · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Very fast in-shot reframings occur 11-15 times per minute of shot time whatever the shot length (video rates 1.3-26.7 per minute); long shots contain more of them only because they last longer.

- **burst duration** (frames (1/24 s); event; data D): n=132: median 7, q1 4, q3 13, max 50
- **bursts per minute** (1/min; video; data D): min 1.3, median 13.6, max 26.7; pooled 13.8
- **threshold sensitivity** (count; all videos; data D): ≥100 %/s: 199 events in 92 shots; ≥150: 132 in 69; ≥250: 71 in 40 (9 videos, none in V05)
- **Counts** (unit: event): relevant None, known 132, confirmed 132, exceptions None, unknown 0, n/a 0; share of known: None. event count depends on the speed threshold; opportunities = shots: 69/161 shots contain at least one at 150 %/s
- **Per video:** V01 15 in 11/21 shots; V02 17 in 8/20; V03 13 in 10/20; V04 6 in 3/19; V05 1 in 1/13; V06 8 in 7/15; V07 15 in 9/21; V08 29 in 10/12; V09 23 in 6/10; V10 5 in 4/10. median 13.6 per minute; V05 almost none
- **Base rate / comparison:** P(≥1 burst | shot ≥5 s) = 25/39 vs 13/54 for shots <2 s (longer shots also offer more time: per second of shot the rates are 0.25 vs 0.18 /s, 0.21 for shots of 2–5 s)
- **Robustness:** leave-one-video-out range 12.1–14.8 (pooled 13.8; extremes when V08 / V05 is dropped). Unfitted pairs are counted as fast, which is true for blur/whiteout passages but may include flat frames (V08: 106 unfitted pairs, UNC040). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V05): V05 is built from single slow push-ins joined by dissolves; one burst only — explained: yes
- **Limits:** whether a given burst is a camera move or an invisible cut cannot be decided from the data for every case (open uncertain cases)
- **Control pass (ctK1):** refined — "concentrated in the long takes" is an exposure effect: per minute of shot time 11.1 (< 2 s), 12.8, 12.7, 15.2 (>= 5 s); long-shot rate higher than short-shot rate in 5/10 videos Recomputed: 132 runs in 69 shots, 10 videos; 96 interior; per video 1.3-26.7 per minute
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/I01_fast_reframing_bursts_thr150.csv`, `stage_03_patterns/work/anB/appendix/I01b_bursts_threshold_sensitivity.csv`, `stage_03_patterns/work/anB/appendix/J05_uncertain_fast_move_or_hidden_cut_cases.csv`; supporting V08-UNC001, V08-UNC002, V09-UNC002, V09-UNC003, V06-UNC002, V07-UNC003, V04-UNC003, V01-UNC003 …; text V08-TXT-D2-0014, V02-TXT-D2-0016, V08-TXT-D2-0008; 25 rows in `visual_audio_index.csv`
- **Related:** P058, P032, P042
- **What it reflects:** Inside a take the view can jump to a new framing in a quarter of a second: an edit-like change without an edit.

### P053 — Small roll accompanies the moves; large roll is a special device of a few shots

*Directions:* D2 · *level:* shot · *kind:* rare, typical-range · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Cumulative screen roll inside a shot has a median range of 2.7° (third quartile 6.0°); it reaches ≥3° in 76 of 161 shots and ≥10° in 28 shots from 9 videos (none in V05), the largest being 74.8° (V08), 42.5° (V07), 31.7° (V06) and 29.9° (V02). 46 shots stay below 1°. V08 is the most rolled video (median 12.5°, 7 of 12 shots ≥10°). A roll component is named in 80 of 408 Stage 1 moves, in 45 of 164 shots, in all ten videos.

- **roll range per shot** (degrees; clean shot interval; data D): n=161: median 2.65, q3 6.02, max 74.8; ≥3°: 76; ≥10°: 28; <1°: 46
- **Counts** (unit: shot): relevant 164, known 161, confirmed None, exceptions None, unknown 3, n/a 0; share of known: 28/161 with ≥10°. distribution
- **Per video:** V01 2 shots ≥10°; V02 3; V03 3; V04 1; V05 0; V06 4; V07 4; V08 7; V09 3; V10 1. per-video median range 1.0–12.5°
- **Base rate / comparison:** not applicable
- **Robustness:** Roll range grows with shot length (Spearman 0.57); measured rotation can include rotating objects (V01-UNC009 swirling pan, V10-UNC003). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** camera vs object rotation
- **Control pass (ctK1):** upheld — minor: by my split a roll component is named in 9 videos, not 10 Recomputed: roll range median 2.7 deg, Q3 6.0; >= 3 deg 76/161; >= 10 deg 28 shots in 9 videos (V08 7/12); < 1 deg 46
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/I03_roll_per_shot_uniform.csv`, `stage_03_patterns/work/anB/appendix/I03b_roll_per_video.csv`; text V08-TXT-D2-0014, V02-TXT-D2-0016
- **Related:** P033, P052
- **What it reflects:** The horizon is allowed to tip during fast moves; strong banking is reserved for dives and swings.

### P055 — Hard cuts inside dissolve-led videos sit inside a scene and on fast camera motion

*Directions:* D2 · *level:* transition · *kind:* conditional, rare · *status:* tentatively supported (7 cases) / предварительно поддержано · *control pass:* upheld

The eight dissolve-led videos contain 7 hard cuts (one each in V02, V04, V05, V06, V10, two in V03; none in V08, V09). Six of the seven stay in the same scene (dissolves in these videos: 52 of 101), and the picture is moving fast when it is cut: median edge speed 91 % of frame width per second before and 95 after the cut, against 15 before dissolves. Stage 1 labels four of them as cuts on motion (push-in motion match V02-T006, continuing forward motion V03-T014 and V05-T003, end of a whip pan V03-T018) and one as a change of angle in the same location (V10-T004).

- **edge speed before the cut** (% width/s; 6 pairs; data D): 145.7, 96.3, 91.4, 11.4, 99.0, 2.8, 44.5 (median 91.4)
- **scene change** (count; boundary; data D/E): 1/7 (V06-T005)
- **Counts** (unit: hard cut): relevant 7, known 7, confirmed 5, exceptions 2, unknown 0, n/a 0; share of known: 5/7 on fast motion (≥44 %/s); 6/7 inside a scene. only the 7 cuts of the 8 dissolve-led videos
- **Per video:** V02 T006; V03 T014, T018; V04 T012; V05 T003; V06 T005; V10 T004. one or two per video
- **Base rate / comparison:** dissolves in the same videos: 52/101 inside a scene; median edge speed before the boundary 15 %/s
- **Robustness:** 7 cases: descriptive only. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V04-T012, V06-T005): plain cuts from a nearly still picture (11 and 3 %/s); V06-T005 also changes the scene. No distinguishing condition found — explained: no
- **Limits:** seven cases
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/F00_transitions_working_table.csv`, `stage_03_patterns/work/anB/appendix/F04_type3_by_scene_change_per_video.csv`; supporting V02-T006, V03-T014, V03-T018, V05-T003, V10-T004; contradicting V04-T012, V06-T005; text V02-TXT-D2-0014
- **Related:** P037, P052
- **What it reflects:** In the soft-joined videos a hard cut is kept for moments where the motion itself hides the join.

### P056 — Position- or shape-matched dissolves

*Directions:* D2 · *level:* transition · *kind:* rare · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Nine Stage 2 text records from five videos describe a join (eight dissolves, one hard cut) in which a subject or shape keeps its screen position: the same character at the same place while the world changes (V02-TXT-D2-0010, -0017, V05-TXT-D2-0025, V10-TXT-D2-0021, -0030), a shape replaced by a similar shape (arch → round gate V02-TXT-D2-0006; sign pole → thermometer V08-TXT-D2-0017; gun barrel → foreground barrel V09-TXT-D2-0002), and a hard cut matched on board and cart position (V02-TXT-D2-0014); the Stage 1 label of V09-T008 adds a pupil → porthole match. One record states the opposite, an unmatched scale jump (V09-TXT-D2-0006).

- **text records describing a match** (count; transition text record; data OBSERVATION (Stage 2, confirmed/corrected)): 9 of 139 transition records; V02 4, V05 1, V08 1, V09 1, V10 2 (+ V09-T008 by its Stage 1 label)
- **Counts** (unit: transition): relevant 154, known 10, confirmed 9, exceptions 1, unknown 144, n/a 0; share of known: None. no percentage: the other transitions were not examined for alignment, so they are unknown, not unmatched
- **Per video:** V02 4 described; V05 1; V08 1; V09 1 + T008 label (+1 unmatched); V10 2; V01, V03, V04, V06, V07 unknown. 5 videos with at least one described case
- **Base rate / comparison:** none available (no systematic check)
- **Robustness:** Text-based; depends on what the Stage 2 writers chose to mention. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** denominator unknown
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/J04_d2_text_keyword_tally.csv`; contradicting V09-TXT-D2-0006; text V02-TXT-D2-0006, V02-TXT-D2-0010, V02-TXT-D2-0014, V02-TXT-D2-0017, V05-TXT-D2-0025, V08-TXT-D2-0017, V09-TXT-D2-0002, V10-TXT-D2-0021 …
- **Related:** P040, P039
- **What it reflects:** Some dissolves are composed so that a figure seems to stay while the place changes.

### P057 — Move repertoire by frequency: push-in, lateral, pull-out common; crane, orbit and follow moves occasional

*Directions:* D2 · *level:* shot · *kind:* rare, typical-range · *status:* tentatively supported (E labels) / предварительно поддержано · *control pass:* upheld

Counting shots in which a Stage 1 move record names the component (keyword classes, E; comparable between videos although move segmentation is not): push-in 128 of 164 shots (all videos), lateral pan/truck 99 (all videos), pull-out 54 (all), roll 45 (all), tilt 44 (all), hold/near-static 23 (5 videos), follow/tracking of a subject 22 (8 videos), crane rise 16 (6 videos), orbit/arc 13 (8 videos), reframe 5, crane descent 5. Four shots have no move record (V07-S018, S020, S021, V10-S003: static inserts).

- **shots containing the move kind** (count of 164; shot; data E): push-in 128, lateral 99, pull-out 54, roll 45, tilt 44, hold 23, follow 22, crane rise 16, orbit 13, reframe 5, crane descent 5
- **Counts** (unit: shot): relevant 164, known 160, confirmed None, exceptions None, unknown 0, n/a 4; share of known: push-in in 128/164 shots. 4 shots without move records are static inserts
- **Per video:** push-in V01 21/22, V02 19/20, V03 11/21, V04 14/19, V05 10/14, V06 12/15, V07 15/21, V08 10/12, V09 7/10, V10 9/10. push-in in ≥52 % of shots of every video
- **Base rate / comparison:** not applicable (repertoire)
- **Robustness:** Keyword classes of free text written by different workers; 3D interpretation (pan vs truck, dolly vs zoom, crane vs tilt) is E everywhere (uncertain cases in all ten videos). Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** labels E
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/E01_stage1_move_types_per_video.csv`, `stage_03_patterns/work/anB/appendix/E01b_shots_with_move_kind_per_video.csv`
- **Related:** P031, P033, P053
- **What it reflects:** A small set of everyday moves does most of the work; showy crane and orbit moves are occasional accents.


#### Unresolved hypotheses

### P058 — Two ways of re-framing: by cutting or by camera travel inside the shot

*Directions:* D2 · *level:* video · *kind:* with-alternatives · *status:* hypothesis (merge into P026 / P042) / гипотеза · *control pass:* weakened

Videos with longer shots show more in-shot scale changes (same dependence as P026); the combined rate of joins and fast reframings is 19-37 per minute and is not equalised between videos.

- **share of scale-changing shots** (fraction; video; data E): {"V01": 0.73, "V02": 0.35, "V03": 0.52, "V04": 0.37, "V05": 0.36, "V06": 0.87, "V07": 0.24, "V08": 1.0, "V09": 0.9, "V10": 0.8}
- **view changes per minute (boundaries + bursts ≥150 % width/s)** (1/min; video; data D): min 20.0, median 32.5, max 37.7
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: 9/10 follow the ordering (V01 does both). rank correlation on ten videos; exploratory
- **Per video:** V01 16/22; V02 7/20; V03 11/21; V04 7/19; V05 5/14; V06 13/15; V07 5/21; V08 12/12; V09 9/10; V10 8/10. video is the unit
- **Base rate / comparison:** rank correlation with median shot duration; Spearman of shots/min with share of scale-changing shots −0.66
- **Robustness:** n=10; sensitive to how richly Stage 1 described long shots (V08, V09 phase by phase) and to the burst threshold (see P052). Not robust enough for a quantitative rule. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Exception** (V01): 22 shots at 21.6/min and still 73 % of shots change scale; no confound found — it is the busiest video of the set — explained: no
- **Limits:** ten data points
- **Control pass (ctK1):** weakened — not a separate regularity: scale classes grow with shot length inside every video (P026), so the across-video correlation restates it; no compensation: the combined rate varies as much as the cut rate (CV 0.23 vs 0.25) Recomputed: video-level Spearman 0.77 reproduced; boundaries + fast reframings per minute 19-37
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/R03_video_level_editing_profile.csv`, `stage_03_patterns/work/anB/appendix/B02_in_shot_scale_change_per_video.csv`
- **Related:** P023, P026, P052, P042
- **What it reflects:** A change of view can be delivered either by an edit or by a fast camera move within a take; videos differ in the mix but not much in the total rate.

### P059 — Side-on views travel sideways with the action

*Directions:* D2, D4 · *level:* shot · *kind:* conditional, hypothesis · *status:* hypothesis / гипотеза · *control pass:* upheld

Shots described as profile/side views spend most of their time in lateral translation: translation is the dominant motion state for ≥50 % of the shot in 8 of 12 such shots, against 16 of 75 frontal shots; median edge speed 91 vs 42 % width/s. Six of the twelve are the horse-race shots of V03; the others are single shots in V02 (2), V06, V08, V09, V10.

- **share of shot time in translation state** (fraction; shot; data D + E): profile median 0.69 (n=12); frontal 0.23 (n=72); three-quarter 0.33 (n=31)
- **Counts** (unit: shot): relevant 12, known 12, confirmed 8, exceptions 4, unknown 0, n/a 0; share of known: 8/12. azimuth unknown for 42 shots
- **Per video:** V03 6 shots; V02 2; V06 1; V08 1; V09 1; V10 1. half of the cases come from one video
- **Base rate / comparison:** 8/12 vs 16/75 (frontal)
- **Robustness:** Without V03 the count is 6 profile shots; too few for a rule. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** dominated by V03
- **Control pass (ctK1):** upheld — half of the cases are one sequence of V03, as stated Recomputed: 12 profile shots confirmed (azimuth class); 8/12 not recomputed
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/G03_screen_numeric_by_categorical_shot_level.csv`, `stage_03_patterns/work/anB/appendix/G00_shot_level_screening_table.csv`
- **Related:** R006
- **What it reflects:** A subject moving across the frame is followed by a parallel tracking camera.

### P060 — Sideways travel tends to keep its direction across the boundary

*Directions:* D2 · *level:* transition · *kind:* conditional, hypothesis · *status:* hypothesis (weak, limit-dependent) / гипотеза · *control pass:* weakened

Lateral direction is kept across the join in 67-81 % of the 12-36 cases depending on the speed limit (55 % expected).

- **same horizontal direction** (count; boundary; data D): 17/21
- **Counts** (unit: boundary): relevant 21, known 21, confirmed 17, exceptions 4, unknown 0, n/a 127; share of known: 17/21 (81 %). boundaries without lateral motion on both sides are not applicable
- **Per video:** V01 1/1; V02 1/1; V03 3/5; V04 6/7; V06 2/2; V07 1/2; V08 2/2; V09 1/1. a third of the cases are from V04
- **Base rate / comparison:** 50 % if directions were independent (overall left/right split is 57/49)
- **Robustness:** Without V04: 11/14. Threshold 5 %/s chosen once; with 10 %/s the set shrinks below 15 cases. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** 21 cases
- **Control pass (ctK1):** weakened — fitted to the limit: 24/36 (67 %) at >= 3 and 8/12 (67 %) at >= 10; marginal directions alone give 55 %; 14 of the 21 are joins inside one scene Recomputed: 17/21 at >= 5 % width/s
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/F05b_boundary_motion_working_table.csv`
- **Related:** R006, R007, P039
- **What it reflects:** When a dissolve joins two tracking shots, the flow of the picture is usually carried on in the same direction.


#### Single observations, rejected hypotheses and undeterminable questions (not style rules)

- **R004 — No trend of cutting speed along the running time and no short/long alternation** (not confirmed (rejection sound)). Shot duration does not change systematically with position in the video: the Spearman correlation of duration with position is between −0.27 and +0.34 per video (negative in 7, positive in 3, |rho| ≤0.34), the median duration per fifth of the running time is 3.0, 2.7, 2.6, 3.0, 2.3 s, and the lag-1 correlation of log durations (mean over videos −0.12) lies inside the range produced by shuffling the shot order (−0.22…+0.07). Neither "cuts get faster toward the end" nor "long and short shots alternate" is supported. *Why not a pattern:* small n per video
- **R005 — No scale matching or scale progression across the cut** (not confirmed (rejection sound)). The scale group in which a shot ends equals the group in which the next shot starts at 46 of 154 boundaries (30 %), which is what shuffled shot orders give (mean 53.5, 95 % range 43–64) and what the marginal frequencies predict (0.30). The next shot starts wider at 59 boundaries and closer at 49; a jump of two or more groups (e.g. close → wide) occurs at 40 boundaries (26 %). The net zoom direction of consecutive shots is also independent: push-in shot followed by push-in shot 74 of 148 pairs versus 73 expected. *Why not a pattern:* coarse groups only; finer continuity (e.g. same subject size) is not measurable from the tables
- **R006 — No preferred direction of lateral or vertical travel** (not confirmed (rejection sound)). Among 174 translation phases the picture content moves left in 57, right in 49, up in 37 and down in 31; no video shows a consistent single direction (e.g. V03 10 left / 5 right, V08 7 left / 13 right). Stage 1 lateral moves: content-left 65, content-right 57.
- **R007 — Zoom direction is not matched or alternated across the boundary** (not confirmed (rejection sound)). Comparing the last 6 frame pairs of the outgoing shot with the first 6 of the incoming one (148 boundaries): the zoom class (in / flat / out) is the same on both sides at 70 boundaries (47 %), against 43 % expected from the marginal frequencies. When both sides zoom (92 boundaries) the directions agree in 61 (push-in into push-in 55) and oppose in 31; with push-in present on 57 % of outgoing and 62 % of incoming sides, 52 in→in pairs are expected by chance. The commonest chain "push-in — boundary — push-in" (55 of 148) therefore reflects the dominance of push-ins, not a matching rule.
- **R008 — The mix weight follows a mild S-curve rather than a strictly linear ramp** (not confirmed (S-curve); replaced by P043). The mix weight is a linear ramp in source time (see P043). *Why not a pattern:* the S-shape and the "largest step 1.9 times the mean" come from the 24 fps grid: neighbouring grid frames are 1 or 2 source intervals apart; the largest step falls on a double interval in 84/96. Against source time the weights lie on a straight line: median RMS deviation 0.017 (0.037 on the grid axis), <= 0.03 in 78/96
- **O001 — V07: staged pull-out reveals at the start, hard cuts at the end** (single observation). In V07 the first three boundaries (1.2, 4.0 and 9.5 s) are continuous pull-outs that turn the previous picture into a porthole or monitor image inside the next set, the middle of the video is joined by dissolves, and the last five boundaries (52–60 s) are hard cuts to short inserts and space exteriors (incoming shots of 0.7–3.7 s, four of the five ≤2.2 s). No other video changes its transition type by section. *Why not a pattern:* one video
- **R009 — Rejected: scene-opening shots are not reliably longer, and the transition type does not depend on shot length** (not confirmed (rejection sound)). Pooled, shots that open a scene are longer than shots inside a scene (median 3.42 vs 2.17 s), but per video the difference holds in only 6 of 10 (V01, V02, V03, V07, V08, V09) and is reversed in V04, V05, V06, V10. Shots ending in a hard cut are shorter than those ending in a dissolve (2.06 vs 2.96 s), but 25 of the 32 cuts are in V01 and V07, the two fast-cut videos; inside V01 the difference disappears (2.17 s before cuts, 2.58 before its three dissolves).
- **U001 — Undeterminable: camera travel versus digital zoom of the picture** (undeterminable). Whether the push-ins and pull-outs are a camera moving through a 3D set or a scaling of the rendered picture cannot be decided from the kit: nine videos have an explicit Stage 1 uncertain case on this point (V01-UNC011, V02-UNC007, V03-UNC009, V04-UNC004, V06-UNC007, V07-UNC007, V08-UNC004, V09-UNC012, V10-UNC004) and V05 two parallax-related ones (UNC007, UNC034). Observable signs point both ways in different shots: parallax between foreground and background is described in 11 D2 text records of 6 videos (e.g. V02 lateral truck with foreground 86–102 vs background 26–32 % of width per second), while other push-ins show none (V03-TXT-D2-0002 "no visible parallax", V05-UNC007). *Why not a pattern:* no parallax measurements

## 6. Visual style (D3)

21 regularities.

#### Invariants in the sample (no known exception)

### P061 — One character construction in all ten videos: oversized round pale head on a bean torso, stick limbs, ball hands

*Directions:* D3 · *level:* entity · *kind:* absolute-in-sample · *status:* confirmed in sample (predominant) / подтверждено в выборке · *control pass:* refined

Same construction in all ten videos (stated per video, seen on uncited frames of 8 videos); predominant, not absolute: one character with a nose dot (V03) and one hand drawn with finger lobes (V09). Garments carry drawn detail (quilting, buttons, pockets), so "flat" applies to head and limbs.

- **visible head width / height** (ratio; specimen bbox, full frame px; data M/D; head rule differs per video): per-video medians 1.09-1.68 (V05 1.09, V09 1.17, V03 1.20, V07/V10 1.24, V08 1.32, V02 1.35, V04/V06 1.36, V01 1.68); wider than tall because hair/hat covers the top of the disc
- **torso width as % of head width** (%; specimen; data D): per-video medians 42-99 % (V06 42, V07 43, V02 55, V09 65, V10 66, V05 67, V08 71, V03 94, V04 99); V01 unknown
- **torso height as % of head height** (%; specimen; data D): per-video medians 47-147 % (V06 47, V02 64, V07 73, V05 96, V08 104, V09 113, V10 115, V03 137, V04 147)
- **head share of visible figure height** (%; single reference frames (Stage 1 text); data M/E): V02 about 27 %, V03 27 %, V05 28.9 %, V04 29 % (37 % with tuft), V10 32 %, V07 about 38 %, V08 head+headwear 41.6 % (median of 25); V01 hat 15.5 % + head 16.7 %, V09 hat 11 % + head 17-20 %; V06 head:torso height 1.07
- **limb stroke width as % of head width** (%; specimen; data M/E): V08 4.6, V09 6.1, V02 7.9, V06 10.1 (medians); V04 6-7 % (text); V07 30.9 % is not comparable (other measuring rule); V01 leg stroke about 20 px
- **fingers drawn** (count; text / static counts; data E): 0 on every character where counted (V01, V02, V03, V04, V05, V06, V07, V08, V10)
- **Counts** (unit: individual character entity (class character)): relevant 72, known 72, confirmed 71, exceptions 0, unknown 0, n/a 0; share of known: 71/72 with a round/egg/bean/disc head stated by keyword; stick limbs stated for 49, ball hands / no fingers for 48 (keyword parse; no contrary statement found). keyword counts understate: a character without the word is "not mentioned", not an exception; the one entity without the head word (V10-CH02) is described as "same oversized round head as CH01"
- **Per video:** V01 all characters; V02 all characters; V03 all characters; V04 all characters; V05 all characters; V06 all characters; V07 all characters; V08 all characters; V09 all characters; V10 all characters. present in 10/10 videos; equal-weight share 100 %
- **Base rate / comparison:** not applicable (design invariant; there is no character built differently to compare with)
- **Robustness:** holds in every video, so leave-one-video-out cannot change it; proportions are per-video medians with different head rules, so only ranges are comparable
- **Alternatives:** torso may be very short and narrow (V06, V07: about 42 % of head width) or as wide as the head (V03, V04)
- **Exception** (V10-TXT-D3-0004, V10-TXT-D3-0015): V10 X-ray variant: translucent cyan body with right-angled tube limbs and a visible brain; a special state of the same character — explained: yes
- **Exception** (V09-TXT-D3-0001): V09 heads are described as bean/egg-shaped rather than round discs; same construction — explained: yes
- **Limits:** animals (horses V03/V09, cat V05) and the X-ray / pictogram variants of V10 follow other drawing rules; proportions are not one fixed number; hands/feet details are small on screen
- **Control pass (ctK2):** refined — Rated absolute-in-sample with exceptions 0; the keyword parse could not see contrary statements. Two exist. Recomputed: Per-video statement check (entity descriptions / D3 text / Stage 1 static rows / D4 text): round head, stick limbs, ball hands or no fingers and dark outline are each stated in 10/10 videos; "no nose" stated in 8/10 (not stated V06, V08). Recorded deviations: V03-CH02 pink nose dot and cheek dots (V03-TXT-D3-0011, confirmed; seen at F373); V09 hand with finger lobes / splayed fingers (V09-D3-STAT-000185 E; V09-TXT-D4-0040; seen at F866).
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/char_specimen_measures_per_video.csv`, `stage_03_patterns/work/anC/appendix/char_identity_markers.csv`, `stage_03_patterns/work/anC/appendix/char_identity_markers_summary.csv`, `stage_03_patterns/work/anC/appendix/text_feature_presence_matrix.csv`; text V01-TXT-D3-0001, V01-TXT-D3-0023, V02-TXT-D3-0001, V03-TXT-D3-0001, V04-TXT-D3-0001, V05-TXT-D3-0016, V06-TXT-D3-0001, V07-TXT-D3-0002 …; 20 rows in `visual_audio_index.csv`
- **Related:** P062, P070, P063, P064
- **What it reflects:** the recognisable silhouette of the series: head-dominated figure readable at any shot size

### P066 — Flat outlined figures inside detailed, softly lit 3D-looking sets: the hybrid look of every video

*Directions:* D3, D6 · *level:* video · *kind:* absolute-in-sample · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

In all ten videos flat, contour-drawn 2D figures stand in environments that look like shaded 3D renders: perspective, smooth gradients, soft cast shadows, specular highlights, glow around lamps, haze in the distance. Environments and set objects have no contour line; figures have no perspective shading. How the picture is produced is not determinable from the material.

- **statement of the hybrid in the records** (videos; text + static; data E): stated in D3/D6 text of 8 videos and in Stage 1 static "rendering style" rows of V06 and V10
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10.
- **Per video:** V01 stated; V02 stated; V03 stated; V04 stated; V05 stated; V06 stated; V07 stated; V08 stated; V09 stated; V10 stated
- **Base rate / comparison:** not applicable
- **Robustness:** every video; V10 is the softest case (painted-looking set, gradient-shaded figures), V05 has thin outline linework on the buildings too
- **Alternatives:** photoreal-leaning sets (V01, V02, V04) / stylised low-poly sets (V06, V08) / painted-looking sets (V05, V10)
- **Exception** (V05-TXT-D3-0002, V05-TXT-D3-0003): V05 exteriors are "painted-looking" with thin dark linework on walls and flat-colour buildings: the set moves towards the figures' drawing style — explained: partly
- **Exception** (V04-TXT-D3-0017, V10-TXT-D3-0018): diagram shots (V04 cutaway, V10 sleep-depth chart) are flat graphics without a 3D set — explained: yes
- **Limits:** production technique undetermined (uncertain cases about 2D/3D/technique in all 10 videos); no claim about tools
- **Control pass (ctK2):** upheld — Nothing. Recomputed: 10/10 by text; consistent on all ten uncited sheets (flat outlined figures in shaded rendered sets).
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/text_feature_presence_matrix.csv`; text V01-TXT-D6-0001, V02-TXT-D3-0015, V05-TXT-D3-0016, V07-TXT-D6-0006, V08-TXT-D3-0001, V09-TXT-D6-0001, V06-TXT-D3-0001, V03-TXT-D3-0011 …; 13 rows in `visual_audio_index.csv`
- **Related:** P061, P072, P067
- **What it reflects:** the contrast of flat characters and rich sets is the core of the look
- **Hypotheses about mechanism (not established):** a 2D character layer composited over rendered backgrounds, or toon-shaded 3D characters: not decidable


#### Typical values, ranges and predominant solutions

### P064 — Face vocabulary: a handful of line marks; half-lidded default, ring eyes, closed arcs, tooth-grid mouth, sweat drop

*Directions:* D3, D4 · *level:* entity · *kind:* predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* refined

Vocabulary is common to all ten videos for half-lidded eyes, teeth mouth and ring eyes; closed arcs 9/10; sweat drop 7/10 (V01, V02, V05: not recorded).

- **dark face components inside the head** (count; specimen; data M): medians 3 (V03, V06, V08), 4 (V04), 5 (V02, V07, V10); unknown V01, V05, V09
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: half-lidded 10/10; tooth mouth 9/10 (not mentioned V03); ring eyes 7/10; closed arcs 7/10; sweat drop 7/10. mention counts from appendix/text_feature_presence_matrix.csv
- **Per video:** V01 half-lidded default mentioned; V02 half-lidded default mentioned; V03 half-lidded default mentioned; V04 half-lidded default mentioned; V05 half-lidded default mentioned; V06 half-lidded default mentioned; V07 half-lidded default mentioned; V08 half-lidded default mentioned; V09 half-lidded default mentioned; V10 half-lidded default mentioned
- **Base rate / comparison:** not applicable
- **Robustness:** the default (half-lidded) holds in each video; rarer states are known only where mentioned
- **Alternatives:** extra marks per role: pink cheek dots (V03 CH02, V04), band-aid crosses and stitches (V09 effort state), X eyes (V01, V09)
- **Exception** (V10-TXT-D3-0008, V10-TXT-D3-0019): V10 underwater close-up uses detailed glossy blue irises with radial texture and a highlight - a one-off rendering outside the line vocabulary — explained: yes
- **Limits:** presence per video is a keyword parse; a video without a hit is "not mentioned"; frequencies of states per shot are not available
- **Control pass (ctK2):** refined — Counts of 7/10 for ring eyes and closed arcs were undercounts of a D3/D6-only keyword parse (unknown, not absent). Recomputed: With D4 text and static rows added to D3/D6: half-lidded 10/10, teeth mouth 10/10 (V03 in D4 only), ring / wide round eyes 10/10 (V05 one D4 mention), closed arcs 9/10 (none found in V02 by my rule), sweat drop 7/10 (no mention in V01, V02, V05).
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/text_feature_presence_matrix.csv`, `stage_03_patterns/work/anC/appendix/char_specimen_measures_per_video.csv`; text V03-TXT-D3-0001, V09-TXT-D3-0039, V09-TXT-D3-0040, V08-TXT-D3-0022, V04-TXT-D3-0001, V07-TXT-D3-0024, V10-TXT-D3-0019; 7 rows in `visual_audio_index.csv`
- **Related:** P061, P063
- **What it reflects:** expressions read at thumbnail size because they are a few high-contrast marks on a white disc

### P065 — Secondary cast and crowds reuse the same figure with other hat, hair and colour; crowds are rows of small copies

*Directions:* D3 · *level:* entity · *kind:* predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Bystanders and crowds are the lead construction repeated with varied headwear, hair colour and garment colour; large groups are rows of small near-identical figures (V02 army of roughly 150-250 soldiers in rows of 12-20, V03 grandstand crowd of white heads on dark bodies, V05 seated players along both machine rows, V08 platform crowd, V09 riders and onlookers).

- **crowd size** (count; V02 S012; data E): 150-250 soldiers, about 10 banners (E)
- **Counts** (unit: video): relevant 10, known 7, confirmed 7, exceptions 0, unknown 3, n/a 0; share of known: 7/7 videos with a crowd or bystander group described (V01, V02, V03, V04, V05, V08, V09). V06 queue, V07 controllers also follow it on the sheet; V10 has two characters only
- **Per video:** V10 not applicable (two characters)
- **Base rate / comparison:** not applicable
- **Robustness:** holds wherever a group exists
- **Limits:** counts are Stage 1 estimates
- **Control pass (ctK2):** upheld — Nothing. Recomputed: Not a count claim beyond 7 videos with groups; seen on uncited frames: V02 army of small copies (F84), V04 group behind the lead (F1320), V05 seated rows (F119).
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/text_feature_presence_matrix.csv`; text V02-TXT-D3-0008, V02-TXT-D3-0024, V03-TXT-D3-0014, V05-TXT-D3-0005, V05-TXT-D3-0016, V08-TXT-D3-0017, V01-TXT-D3-0015, V04-TXT-D3-0035; 9 rows in `visual_audio_index.csv`
- **Related:** P061, P063
- **What it reflects:** a whole population is produced from one figure by swapping the head marker

### P067 — Dense, readable sets: wood, pebbles and grass tufts, saturated blue sky with white cumulus, and legible joke lettering on props

*Directions:* D3, D1 · *level:* video · *kind:* predominant · *status:* confirmed in sample for lettering and density; tentatively supported for the material list / подтверждено в выборке · *control pass:* refined

Dense readable sets with legible in-scene lettering: 10/10. Planked wood and pebble / ballast / grass detail belong to the seven period or outdoor videos; V04 (tile), V05 (carpet, metal, glass) and V07 (metal, quilted panels) use other detailed surfaces. Blue sky with white cumulus: 7 of 7 videos with a daylight exterior.

- **in-scene text items recorded** (count; text_overlays.csv (8 videos); data M/E): in_scene 56 rows: V10 19, V07 16, V01 7, V06 6, V04 3, V02 2, V05 2, V08 1 (rows often group several signs)
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 for wood, ground detail and lettering; blue sky 9/9 applicable (V10 has no exterior).
- **Per video:** V01 mentioned; V02 mentioned; V03 mentioned; V04 mentioned; V05 mentioned; V06 mentioned; V07 mentioned; V08 mentioned; V09 mentioned; V10 mentioned
- **Base rate / comparison:** not applicable
- **Robustness:** holds per video
- **Exception** (V07): V07 exteriors are space: black star field instead of sky — explained: yes
- **Limits:** keyword mention counts; detail level differs (V10 and V05 simpler, painted); no measure of detail density
- **Control pass (ctK2):** refined — 10/10 for wood and ground detail and 9/9 for blue sky came from keyword hits that are not the feature (text of one kind generalised to all videos). Recomputed: Reading of the keyword hits: "wood" in V04 = a shovel handle, V05 = a clipboard frame, V07 = a shelf and a sextant grip; "ground detail" in V05 = hair tufts (false hit), V07 = speckled carpet / tile; "blue sky" in V05 = pictures on machine screens, V07 = stars. Planked wood surfaces: V01, V02, V03, V06, V08, V09, V10 (7/10). Daylight exteriors with blue sky and cumulus: V01, V02, V03, V04, V06, V08, V09 (7/7 applicable; V05, V07, V10 have none).
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/text_feature_presence_matrix.csv`, `stage_03_patterns/work/anC/appendix/text_overlays_list.csv`; text V01-TXT-D3-0008, V02-TXT-D3-0004, V03-TXT-D3-0002, V04-TXT-D6-0008, V05-TXT-D3-0007, V06-TXT-D3-0014, V07-TXT-D6-0013, V08-TXT-D3-0009 …; 7 rows in `visual_audio_index.csv`
- **Related:** P066, P112
- **What it reflects:** sets reward a pause: period props and small written jokes

### P070 — Dark contour of constant character around head and body, a few per cent of head width, not strictly proportional to figure size

*Directions:* D3 · *level:* entity · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

All characters carry a near-black (dark brown / violet-black) contour of roughly uniform width around head, hair/hat and torso; measured on the head it is 3-8 % of head width (per-video medians 2.9-7.6 %), inner face marks use a thinner line. In six videos the contour grows with the size of the figure but less than proportionally (log-log slope 0.4-0.95), so small distant figures have relatively thicker lines.

- **outline as % of head width** (%; specimen, recomputed; data M/D): medians V01 2.9, V05 4.1, V09 4.5, V06 4.6, V08 4.8, V04 5.4, V02 6.2, V07 7.5, V10 7.6; V03 1.3 (row-run method)
- **outline px vs head width px** (log-log slope; Spearman; specimens within a video; data D): V04 0.95 (rho 0.53), V02 0.77 (0.53), V07 0.57 (0.74), V08 0.53 (0.73), V09 0.43 (0.43), V06 0.42 (0.45); V03, V05, V10 no relation (rho -0.3...-0.1, n 7-10); V01 unreliable
- **edge softness of the contour** (px (10-90 %); full resolution; data M): 1.4-2.2 px (V06), 2-3 px (V07, V08), 2.1 px (V01): anti-aliased, no ringing
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 videos state a dark contour on the characters; size relation known in 9, positive in 6. counting unit for presence is the video; specimens n=174 with outline px
- **Per video:** V01 contour present; V02 contour present; V03 contour present; V04 contour present; V05 contour present; V06 contour present; V07 contour present; V08 contour present; V09 contour present; V10 contour present. present in all videos
- **Base rate / comparison:** set objects and backgrounds: no contour (V04-TXT-D6-0010 "backgrounds have no contour"); props drawn with the figures (hats, holsters, mugs) carry it
- **Robustness:** presence holds in every video; the sub-proportional scaling is exploratory (three videos show no relation, one is unreliable)
- **Alternatives:** line colour: near-black in most videos, dark brown in V05 and V10, dark violet in V09 close views
- **Exception** (V05-TXT-D3-0016): V05 text states that the contour scales with the figure (2.4-3.0 % of head height) - with n=7 specimens no size relation is measurable either way — explained: partly
- **Exception** (V10 specimens): V10 contour is dark brown and softer, and the head box excludes hair, which raises the percentage — explained: yes
- **Limits:** outline pixels are hard to measure against dark backgrounds; the rule used differs per video; thickness numbers are not comparable across videos beyond the 3-8 % range
- **Control pass (ctK2):** upheld — Lower end of the per-video range depends on the head rule (V03). Recomputed: 174 specimens with outline px; per-video median outline 1.3-7.6 % of head width with the unified column (V03 1.3 %: mixed head definitions; other nine 2.9-7.6 %); log-log slope 0.42-0.95 in V02, V04, V06, V07, V08, V09; no relation or negative in V03, V05, V10; V01 unreliable (slope 1.65, r 0.38).
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/char_specimen_measures_per_video.csv`, `stage_03_patterns/work/anC/appendix/char_outline_vs_head_size.csv`; text V01-TXT-D3-0032, V04-TXT-D6-0010, V05-TXT-D3-0016, V09-TXT-D3-0004, V04-TXT-D6-0015; 5 rows in `visual_audio_index.csv`
- **Related:** P061
- **What it reflects:** gives the flat figures a graphic edge that separates them from the rendered set

### P073 — Highlights are warmer than shadows; shadows lean blue

*Directions:* D3, D6 · *level:* shot · *kind:* predominant · *status:* tentatively supported (six videos) / предварительно поддержано · *control pass:* refined

Highlights are warmer than shadows in 93 of 111 shots of six videos (per video 53-95 %). Shadows are blue in half of the shots (all of V07, none of V01).

- **shadow B-R / highlight B-R** (coded levels; darkest / brightest tone means; data M): video medians: V01 -18.6 / -46.8; V02 -1.0 / -28.4; V06 +4.4 / +0.7; V07 +20.3 / -0.4
- **V04 tint of darkest vs brightest quartile** (B-R; 39 rows; data M): example row: shadows -18.9, highlights -2.2 (shadows warmer here) - different measure, not pooled
- **Counts** (unit: shot): relevant 164, known 78, confirmed 67, exceptions 11, unknown 86, n/a 0; share of known: 67/78 (86 %). known = shots of V01, V02, V06, V07
- **Per video:** V01 21/22; V02 19/20; V06 8/15; V07 19/21. equal weight over the four videos: mean share 0.83
- **Base rate / comparison:** a neutral grade would give about equal counts in both directions
- **Robustness:** three of four videos above 0.90; V06 is balanced (blue sky fills the brightest tones); six videos unknown
- **Exception** (V06 7 shots, V07-S009/S020 and others): shots whose brightest area is blue sky or a cyan light: the highlight is the cool element — explained: yes
- **Limits:** only four videos carry these columns; V03, V04, V10 have other tint measures; V05, V08, V09 unknown; six videos unknown; V04 measured differently and partly opposite
- **Control pass (ctK2):** refined — "Six videos unknown" was wrong for V03 and V04; "shadows lean blue" holds as a rule only in V07. Recomputed: Recount V01 21/22, V02 19/20, V06 8/15, V07 19/21. Stage 1 also holds shadow / highlight tints for V03 (14 shots) and V04 (19 shots), not used by the analyst: highlights warmer than shadows in 10/14 and 16/19. Six videos: 93/111 (84 %). Shadows blue (B > R): V07 21/21, V02 10/20, V06 10/15, V04 10/19, V03 5/14, V01 0/22 = 56/111.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/tint_shadow_highlight_per_shot.csv`, `stage_03_patterns/work/anC/appendix/tint_shadow_highlight_per_video.csv`, `stage_03_patterns/work/anC/appendix/lighting_lit_shadow_per_video.csv`; contradicting V04 static tone_split_tint rows (39); text V08-TXT-D6-0002, V02-TXT-D6-0007, V08-TXT-D6-0019
- **Related:** P068, P069, P074
- **What it reflects:** the complementary warm-light / cool-shadow scheme of the daylight and lamp scenes

### P074 — Set lighting: one dominant key with soft shadows, about one to two stops between lit and shadowed surfaces

*Directions:* D3 · *level:* shot · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Where lit/shadow pairs were measured on set surfaces (68 pairs in six videos), the coded luma ratio is typically 1.4-2.5 (about 1-2 stops in linear light) and the shadow edges are tens of pixels wide, i.e. soft. Setups are described as one key (sun, lamp, window, moon) plus coloured ambient; hard-edged light appears as deliberate shapes: light shafts and cones (7 videos), stripe shadows, hard silhouettes.

- **lit/shadow coded Y' ratio** (ratio; surface pairs; data M/E): video medians: V03 1.43, V04 1.51, V01 2.05, V06 2.18, V02 2.49, V07 5.61; pooled median 2.24 (IQR 1.5-4.5), n=68
- **difference in stops (linear)** (stops; surface pairs; data D): video medians: V03 1.0, V04 1.0, V06 1.9, V02 2.0, V01 2.0, V07 3.5
- **penumbra width** (px full frame; shadow edge 10-90 %; data M): V02 20, V04 61, V03 78 (medians; n=7, 5, 7); hard edges 1.8-3 px only for V07 S004 silhouettes
- **Counts** (unit: measured lit/shadow pair): relevant 68, known 68, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. level description; V05, V08, V09, V10 have text only
- **Per video:** V05 unknown (text only); V08 unknown; V09 unknown; V10 unknown (bulb cone edge 190 px)
- **Base rate / comparison:** not applicable
- **Robustness:** without V07 the pooled median falls to about 2.0
- **Alternatives:** soft sun / point practical / cone or shaft
- **Limits:** ROIs were chosen by Stage 1 workers; ratios mix surfaces and regions; six videos, uneven ROIs
- **Control pass (ctK2):** upheld — "71 % and 64 %" rest on 7 and 11 pairs. Recomputed: 68 pairs in six videos: per-video median ratio 1.43-2.49, V07 5.61; pooled median 2.24, IQR 1.51-4.46; penumbra median 35 px (n=30). Shadow bluer than lit: V02 5/7, V06 7/11 pairs with both tints.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/lighting_measurements.csv`, `stage_03_patterns/work/anC/appendix/lighting_lit_shadow_per_video.csv`, `stage_03_patterns/work/anC/appendix/lighting_tags_per_video.csv`; text V02-TXT-D3-0015, V04-TXT-D3-0007, V10-TXT-D3-0002, V01-TXT-D3-0004, V09-TXT-D3-0028; 4 rows in `visual_audio_index.csv`
- **Related:** P071, P068, P073
- **What it reflects:** sets look softly and naturally lit, with a few graphic light shapes for emphasis

### P176 — Things held in the hand or lying on a table are about one head tall, whatever their real size

*Directions:* D3 · *level:* entity · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* supplement

Where a hand-held or table-top prop is measured against the head of the figure using it (16 props, 7 videos), its height is a median 0.94 head units (quartiles 0.69-1.26, range 0.29-1.9); 12 of 16 lie between 0.5 and 1.6 head units. Because a figure is only about 3-5 head heights tall (P177), this is about a quarter of the figure height. Small real things come out enlarged against the body (banknote stack, telegraph key, piggy bank: 3-4 times an assumed real proportion; steel ball about 11 times) and long tools come out shortened (shovel, sword, banner: 0.6-0.8 times).

- **prop height / head size** (head units; same frame, same figure; data 11 Stage 1 ratios (E/M), 3 derived from M boxes (D), 2 sheet estimates (E)): n 16, median 0.94, IQR 0.69-1.26, min-max 0.29-1.9; Stage 1 rows only (n 11): median 0.91, IQR 0.66-1.15
- **prop height / nominal figure height (3.7 head heights)** (figure heights; derived; data D/E): median 0.26, range 0.08-0.51
- **size against an assumed real-world proportion** (ratio; analyst's nominal real sizes (orientation only); data E): median 1.3; real size <= 0.15 figure heights: 1.1-4.2 (ball 11.4); long tools: 0.6-0.8
- **Counts** (unit: prop (object x reference figure)): relevant 16, known 16, confirmed 12, exceptions 4, unknown None, n/a None; share of known: 12/16 (75 %) within 0.5-1.6 head units. Only props with a figure reference. Stage 1 holds 228 size rows for 101 objects in 7 videos, but a ratio to a figure exists in 26 rows (V03 12, V04 8, V07 2, V10 4); 13 V03 objects are marked 'no character at comparable depth'; the number of props without any measurement is unknown.
- **Per video:** V01 1/1; V02 2/2; V03 7/7; V04 1/2; V08 0/1; V09 0/1; V10 1/2; V05 unknown; V06 unknown; V07 unknown. V03 supplies 7 of 16; per-video medians: V01 0.79, V02 1.31, V03 0.91, V04 1.0, V08 1.9, V09 0.4, V10 0.7
- **Base rate / comparison:** Comparison group: other object classes measured the same way - furniture and containers median 2.1 head units (0.6-3.2, n 10), vehicles and animals 2.8 (1.7-3.4, n 5), doors and portals 4.5 (4.3-5.5, n 4).
- **Robustness:** Leave-one-video-out median 0.88-1.07 (without V03: 1.07, n 9, IQR 0.48-1.51 - wider). Attack: V03 dominates the count and all its values are E estimates at 540p; the band 0.5-1.6 was chosen after seeing the data; the four outside values are the two smallest things (ball 0.29, mug 0.4), one close-up box (lunchbox 0.48) and the newspaper (1.9). The enlargement figures rest on my assumed real sizes and are orientation only.
- **Alternatives:** Deliberately oversized story objects (O006).
- **Refinements:** A two-scale reading (props follow the head, large things follow the body, P180) fits the classes but rests on few cases.
- **Exception** (V10-OB01, V09-F24-000562-FULL): very small things (steel ball, beer mug) stay below half a head, yet are still far larger than life against the body — explained: partly
- **Exception** (V08-F24-000809): the newspaper is a reading surface with legible lettering and is nearly two heads tall — explained: partly
- **Limits:** head unit = head height (V01-V03, V08, V09) or head width (V04, V10): the two differ by a factor 1.1-1.5; Seven videos; no measurement for V05, V06, V07 props; real-world reference sizes are assumptions.
- **Evidence:** tables `stage_03_patterns/work/anV/appendix/q1_scale_objects.csv`, `stage_03_patterns/work/anV/appendix/q1_scale_by_class.csv`, `stage_03_patterns/work/anV/appendix/q1_hand_prop_leave_one_out.csv`, `stage_03_patterns/work/anV/appendix/q1_scale_coverage.csv`; supporting V03-OB01, V03-OB02, V03-OB03, V03-OB14, V03-OB15, V03-OB20, V03-OB23, V04-OB01 …; contradicting V10-OB01, V04-OB08, V08-F24-000809, V09-F24-000562-FULL; text V03-TXT-D3-0003, V03-TXT-D3-0008; 3 rows in `visual_audio_index.csv`
- **Related:** P180, O006, P177, P072, P075, P061
- **What it reflects:** Props are sized to read next to the oversized head rather than to the small body: a recognisable object is roughly head-sized.

### P177 — A standing figure is about three to five head heights tall

*Directions:* D3 · *level:* entity · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* supplement

In the six videos with a proportion measurement the whole standing figure is 2.6-4.7 head heights tall (V07 2.6, V10 3.1, V04 3.5, V02 3.7, V03 4.2, V08 4.7 as the median of ten standing specimens, range 3.3-5.5), against roughly 7.5 for a real adult. The spread comes partly from what is counted as head (disc only, with hair, with hat).

- **figure height / head height** (ratio; same specimen; data V08 M, V10 M, others E): 6 videos: 2.63, 3.12, 3.45, 3.70, 4.17, 4.67; median 3.6; V08 specimens 3.26-5.49 (n 10)
- **Counts** (unit: video): relevant 10, known 6, confirmed 6, exceptions 0, unknown 4, n/a 0; share of known: 6/6 between 2.6 and 4.7. V01, V05, V06, V09: no full-figure proportion row
- **Per video:** V02 3.7; V03 4.2; V04 3.5; V07 2.6; V08 4.7 (3.3-5.5); V10 3.1; V01 unknown; V05 unknown; V06 unknown; V09 unknown. one value per video
- **Base rate / comparison:** not applicable (a proportion, not an association)
- **Robustness:** Range unchanged by leaving out any one video except the ends (V07 lowest, V08 highest). Attack: one specimen per video except V08; V07 and V10 include hair in the head, V08 excludes the hat - a common definition would narrow or shift the range by an unknown amount.
- **Limits:** head definition differs per video; four videos unknown
- **Evidence:** tables `stage_03_patterns/work/anV/appendix/q1_figure_height.csv`; supporting V08-CH01, V08-CH02, V02-CH01, V04-CH01, V10-CH01, V07-CH01, V03-CH02; 2 rows in `visual_audio_index.csv`
- **Related:** P061, P075, P176, P180
- **What it reflects:** Quantifies the oversized head: the head is a fifth to more than a third of the body height.

### P075 — Heads are large on screen: about a fifth of the frame width in the measured specimens

*Directions:* D3, D2 · *level:* entity · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* added

In the 183 measured character specimens of the ten videos the head is a median 21.7 % of the frame width (IQR 15.7-30.1 %; per-video medians 17.5-30.1 %, V10 40.5 %); 139 of 183 are at least 15 % wide and 20 are under 10 %. Taking the largest head of each measured shot (89 shots) the median is 26.6 % (IQR 21.0-35.3 %). Head height is a median 7-12 % of the frame height (V10 18.6 %).

- **head width** (% of frame width; full frame; data M/D): n=183, median 21.7, IQR 15.7-30.1, min 1.3, max 75.0; per-video medians 17.5-40.5
- **Counts** (unit: specimen): relevant 188, known 183, confirmed 139, exceptions 44, unknown 5, n/a 0; share of known: 139/183 (76 %) at least 15 % of the frame width. threshold 15 % is descriptive only
- **Per video:** V01 30.1; V02 17.5; V03 22.5; V04 20.0; V05 18.9; V06 20.4; V07 21.0; V08 21.9; V09 28.9; V10 40.5. median of the per-video medians 21.5 %
- **Base rate / comparison:** not applicable (level description)
- **Robustness:** nine of ten per-video medians lie in 17.5-30.1 %; without V10 the pooled median is about 21 %; internal validation only
- **Alternatives:** distant figures under 10 % of the width occur in 20 specimens (crowds, wide views)
- **Exception** (V10): two-character close-up video: heads fill 33-58 % of the width — explained: yes
- **Limits:** specimens are chosen frames, not a random sample of screen time; seven different head delimitations; cannot be read as share of screen time
- **Evidence:** tables `stage_03_patterns/work/ctK2/appendix/k12_head_size_on_screen_per_video.csv`
- **Related:** P061, P150
- **What it reflects:** figure scale: the face of the acting character is big enough to read its few line marks on a phone screen


#### Context-dependent (conditional) rules

### P068 — Dark shots are saturated low-key pictures in one hue family with a bright accent, never grey

*Directions:* D3, D6 · *level:* shot · *kind:* conditional, predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* refined

As stated, with: more saturated than the other shots of the same video in 8 of 10 videos.

- **saturation by tone class** (HSV mean; shot; data D): dark 0.576 (IQR 0.50-0.65, n=41, 10 videos); mid 0.479 (n=87); bright 0.394 (n=36, 8 videos)
- **Spearman luma vs saturation** (rho; shot; data D): pooled -0.56; per-video median -0.65; same sign in 9 of 10 videos; leave-one-video-out -0.60...-0.50
- **luma p95 in dark shots** (Y'; shot; data D): median 169; IQR 144-190; per-video medians 141-196
- **colourfulness (Hasler-type) by tone class** (index; shot; data D): dark 46, mid 62, bright 74: absolute colour amplitude is lower in the dark although saturation is higher
- **Counts** (unit: dark shot): relevant 41, known 41, confirmed 41, exceptions 0, unknown 0, n/a 0; share of known: 41/41 in a single hue family (23 cool, 18 warm); 29/41 with p95 >= 150. hue family from saturation-weighted circular hue mean with concentration >= 0.25
- **Per video:** V01 4 warm; V02 1 cool; V03 1 warm; V04 3 cool; V05 5 cool; V06 2 cool; V07 11 cool, 2 warm; V08 2 warm; V09 1 cool, 1 warm; V10 8 warm. dark shots exist in 10/10 videos; V07 holds 13 of the 41
- **Base rate / comparison:** non-dark shots: hue family mixed or green in 29 of 123 (24 %); among dark shots 0 of 41
- **Robustness:** without V07 (13 dark shots): 28/28 single family, saturation median 0.55; threshold 60 or 80 keeps the direction
- **Alternatives:** blue-violet night with warm lights / amber lamp-lit darkness
- **Exception** (12 dark shots with p95 < 150 (e.g. V01-S012 p95 75, V06 106, V07 113)): shots without a visible lamp in frame: tunnel macro, star field, moonlit field — explained: partly
- **Limits:** saturation of dark pixels is numerically inflated in HSV; the hue-family and p95 facts do not depend on it; the warm-practical statement is a keyword parse of text; HSV saturation exaggerates dark colours
- **Control pass (ctK2):** refined — Pooled saturation ordering does not hold in V10 and V02; single-family finding rests mostly on videos that are single-family anyway. Recomputed: 41 dark shots: 23 cool, 18 warm, 0 mixed or green (non-dark shots: 23 % mixed or green); p95 >= 150 in 29, median 169; saturation 0.58 / 0.48 / 0.39. Within video, dark shots are more saturated in 8/10 (reverse in V02, one shot, and V10). 30 of the 41 dark shots lie in V01, V05, V07, V10; the six mixed-palette videos give 11 dark shots, all single-family.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/screen_categorical_shot_level.csv`, `stage_03_patterns/work/anC/appendix/screen_tone_x_hue_family.csv`, `stage_03_patterns/work/anC/appendix/dark_shots_profile_per_video.csv`, `stage_03_patterns/work/anC/appendix/screen_numeric_pairs_shot_level.csv`, `stage_03_patterns/work/anC/appendix/text_feature_presence_matrix.csv`; text V02-TXT-D6-0007, V05-TXT-D3-0020, V06-TXT-D6-0008, V04-TXT-D6-0011, V09-TXT-D6-0012, V10-TXT-D3-0002, V01-TXT-D3-0004, V07-TXT-D3-0009 …; 10 rows in `visual_audio_index.csv`
- **Related:** P062, P136, P069, P073
- **What it reflects:** darkness reads as colour and atmosphere, and the eye is led to one warm light and the white heads

### P178 — The figure's shadow on the ground is mostly absent; it is drawn mainly in sunlit exteriors

*Directions:* D3, D6 · *level:* shot · *kind:* conditional, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* supplement

Of the 60 shots in which a figure's ground contact could be judged, 37 show no shadow of the figure, 8 a soft contact pool or blob and 15 a cast shadow (directional or silhouette). A shadow is drawn in 18 of 25 judged sunlit exterior shots (72 %) against 5 of 35 other shots (14 %): 0 of 6 night exteriors, 3 of 13 bright interiors, 2 of 16 dark or night interiors. Seven videos mix treatments inside the video; V05 (12 shots) and V10 (6 shots) never draw one - neither has a sunlit exterior shot.

- **treatment share among judged shots** (shots; 60 judged shots; data 40 backed by a Stage 1 row or text record, 20 from my crops only (E visual)): none 37 (62 %), cast 15 (25 %), contact pool 8 (13 %)
- **shadow drawn, sunlit exterior vs other** (share of judged shots; per shot; data E): 18/25 vs 5/35; record-backed shots only: 16/20 vs 4/20
- **shadow colour and edge** (description; per case; data M/E (Stage 1)): V09 pools and casts are blue; V07 S004 and V04 S019 edges hard (1.8-3.3 px, 14 px), V02, V03, V06, V08 soft
- **Counts** (unit: shot): relevant 164, known 60, confirmed 23, exceptions 37, unknown 17, n/a 87; share of known: shadow drawn 23/60 (38 %); none 37/60 (62 %). not applicable = no figure, figure cut above the ground contact, figure in a vehicle or in the air, graphic insert; unknown = contact hidden by grass, darkness, a dissolve frame, or conflicting records
- **Per video:** V01 3/7 drawn (unknown 2, n.a. 13); V02 5/8 (6, 6); V03 2/4 (2, 15); V04 2/3 (4, 12); V05 0/12 (0, 2); V06 2/5 (1, 9); V07 1/5 (0, 16); V08 2/3 (1, 8); V09 6/7 (1, 2); V10 0/6 (0, 4). mean of the ten per-video shares 0.43; within the six videos that have both contexts judged, the sunlit share is higher in five (V01, V03, V04, V06, V09) and lower in one (V08: 1/2 vs 1/1)
- **Base rate / comparison:** P(shadow | sunlit exterior) 18/25 = 0.72 vs P(shadow | other) 5/35 = 0.14; sunlit exteriors are 65 of all 164 shots.
- **Robustness:** Leave-one-video-out: 0.63-0.76 vs 0.10-0.22 (lowest sunlit share without V09, highest other share without V05). Record-backed classifications only: 16/20 vs 4/20. Attack: (1) a third of the classes come from my 0.36-scale crops alone, and a faint shadow can be missed - Stage 1 measured character shadows on the V02 wall walk (S015, S017, lit/shadow 1.35) which I had not seen in the crops, so the three crop-only 'none' in V02 daylight (S002, S003, S011) may be faint shadows; this error works against the association, not for it. (2) V05 and V10 supply 18 of the 30 non-sunlit 'none'; without both the contrast is 18/25 vs 5/17. (3) one frame per shot. The five shadows outside sunlit exteriors all sit in a marked directional light: the window patch in the V01 chamber (S015, S016), the frontal key of V07 S004, the lit hall of V08 S007 and the cell block of V04 S013.
- **Alternatives:** Three treatments plus none, as in P071; the hard silhouette of P071 is kept here as a cast shadow with a hard edge (V07 S004, V01 S015 by the Stage 1 row).
- **Refinements:** Set objects are shaded where the figure is not: stools, toilet, dishes, pan and easel carry contact or cast shadows in shots with a shadow-less figure (V01 S009, V05 S003/S007, V06 S002, V07 S001, V10 S004/S006; not counted systematically).
- **Exception** (V01-S005, V06-S001, V06-S002, V08-S003): sunlit exterior, no figure shadow, stated by text records; in V06 S002 the set objects cast shadows while the figure does not — explained: no
- **Exception** (V02-S002, V02-S003, V02-S011): crop-only 'none' in daylight; faint shadows cannot be excluded — explained: partly
- **Exception** (V06-S003, V04-S019): records disagree (text: figure lit flat / 'no shadows under them'; Stage 1 lighting rows: a measured figure shadow); classed as cast — explained: partly
- **Limits:** one frame per shot (the kept frame nearest mid-shot); 104 of 164 shots are not judged (87 not applicable incl. 4 horse-only shots, 17 unknown); Internal check only; 104 shots not judged; shadow of animals (4 horse shots, all cast) kept apart.
- **Evidence:** tables `stage_03_patterns/work/anV/appendix/shot_classification.csv`, `stage_03_patterns/work/anV/appendix/shadow_per_video.csv`, `stage_03_patterns/work/anV/appendix/shadow_by_context.csv`, `stage_03_patterns/work/anV/appendix/shadow_by_context_per_video.csv`, `stage_03_patterns/work/anV/appendix/shadow_context_leave_one_out.csv`, `stage_03_patterns/work/anV/appendix/shadow_context_supported_only.csv` …; supporting V09-F24-000010, V07-F24-000280, V06-F24-000723, V02-F24-001188, V01-F24-000946-FULL, V03-F24-000403@uncertain/V03-UNC018, V09-F24-000683@uncertain/V09-UNC026; contradicting V06-F24-000117, V08-F24-000424-FULL, V01-F24-000322; text V01-TXT-D3-0010, V01-TXT-D3-0016, V01-TXT-D3-0024, V02-TXT-D3-0001, V03-TXT-D3-0011, V05-TXT-D3-0021, V06-TXT-D3-0001, V06-TXT-D3-0005 …; 12 rows in `visual_audio_index.csv`
- **Related:** P071, P066, P074, P146, P181, P179, P175
- **What it reflects:** Whether the flat figure is tied to the ground by a shadow depends on the light of the set: under the sun usually yes, indoors and at night usually not; the look tolerates both inside one video.


#### Sets of alternatives

### P062 — Head fill is the lightest large surface: near-white in eight videos, warm cream/peach in two; it stays light in dark shots

*Directions:* D3, D6 · *level:* entity · *kind:* predominant, with-alternatives · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

The head fill is near-white (coded Y' >= 215 with saturation <= 0.12) in 111 of 147 measured specimens; two videos use a warm variant (V09 cream about #FEE9CC, V10 peach about #E8CAB1 with a soft top-lit gradient). The head stays light whatever the key of the shot: Y' >= 200 in 143 of 147 specimens, and the head is on median 139 levels brighter than the mean of its frame.

- **head fill Y'** (0-255 coded; specimen colour; data M): per-video medians: V04 253, V07 253, V02 251, V06 250, V03 243, V09 238, V05 236, V10 208
- **head fill saturation** (0-1 HSV; specimen colour; data M): medians 0.01-0.05 in V02, V03, V04, V06, V07; 0.12 V05; 0.15 V09; 0.24 V10 (0.47 for the lamp-lit Edison)
- **head fill in dark shots (shot luma < 70)** (Y'; specimen x shot; data M/D): V07 248 (7/7 near-white), V04 249 (2/2), V06 219 (2/2), V02 228 (1/4, cream), V09 237 (0/6, cream), V10 208 (peach), V05 149 (1/4; back views and shaded heads)
- **Counts** (unit: measured head specimen): relevant 188, known 147, confirmed 111, exceptions 36, unknown 41, n/a 0; share of known: 111/147 near-white (76 %); 143/147 with Y' >= 200. the 36 non-near-white: 20 light tinted (V09 14, V02 3, V05 2, V03 1), 16 tinted/dim (V10 11, V05 4, V09 1)
- **Per video:** V02 24/27; V03 14/16; V04 13/13; V05 6/12; V06 18/18; V07 25/25; V09 9/23; V10 2/13; V01 unknown (text: white); V08 unknown (text: pure white). near-white share >= 0.88 in 5 of 8 measured videos; V09 and V10 are a different (warm) regime, V05 mixed
- **Base rate / comparison:** frame mean luma of the same shots: median head-minus-frame +139 levels; Spearman head Y' vs frame luma 0.38 (heads dim only slightly with the shot)
- **Robustness:** leave-one-video-out near-white share 0.70-0.82 (dropping V09 or V10 raises it to 0.81-0.82); thresholds 210/0.15 give the same split of videos
- **Alternatives:** white flat fill (V01-V08) versus cream/peach fill with gradient (V09, V10)
- **Refinements:** special tint states are listed in C006
- **Exception** (V05-CH02 S010/S011 specimens (#3E2523, #412C31)): back view of the head: the measured patch is the black cap/hair, not the face — explained: yes
- **Exception** (V05-CH09 S012 (#7C71D3), V05-CH07 S001 (#BBA0BB)): small figures standing in the blue-violet night shadow away from the lit window: the head takes the ambient tint — explained: partly
- **Exception** (V10 all specimens): V10 uses a peach head with a painted top-light gradient throughout (different rendering of the same design) — explained: yes
- **Limits:** V01 and V08 have no measured head colour (text: white in both); eight videos measured; the warm variant rests on two videos
- **Control pass (ctK2):** upheld — Nothing. V01 and V08 remain text-only (unknown numerically). Recomputed: 147 specimens with a head colour (8 videos): near-white 111, Y>=200 143; per video V02 24/27, V03 14/16, V04 13/13, V05 6/12, V06 18/18, V07 25/25, V09 9/23, V10 2/13. Heads in dark shots (38 specimens): median Y 230 (V05 149, min 51). Head minus frame mean: median 139.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/char_head_fill_specimens.csv`, `stage_03_patterns/work/anC/appendix/char_head_fill_per_video.csv`, `stage_03_patterns/work/anC/appendix/head_fill_by_shot_tone.csv`; text V08-TXT-D6-0002, V06-TXT-D3-0011, V02-TXT-D3-0023, V10-TXT-D3-0001, V09-TXT-D3-0014, V07-TXT-D3-0027; 6 rows in `visual_audio_index.csv`
- **Related:** P061, P146, P068
- **What it reflects:** the head works as the brightest patch of the frame, so the figure separates from any background by value

### P063 — Characters are told apart by headwear/hair plus one garment colour; faces share one vocabulary

*Directions:* D3, D1 · *level:* entity · *kind:* predominant, with-alternatives · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Each individual character has its own head marker: a hat, cap, helmet, beanie, visor or headband for most (named in the descriptions of 67 of 72 characters; keyword upper bound, because one record often describes several characters) and a distinctive hair shape for the rest (tuft, bowl cut, bun, slick cap of hair: at least the leads of V04, V05, V07 and V10 and V06-CH02 by reading); the principal characters of one video also differ in the colour of the single garment that forms the torso. Moustache/beard (33 of 72) and glasses/sunglasses (35 of 72, keyword upper bound) are the secondary markers. Where several characters wear a uniform, only the head marker separates them.

- **lead garment / head marker pairs (text)** (category; text records; data E (text)): V01 red plaid vest + brown hat with lamp / teal shirt + mustard beanie / white suit + white top hat / maroon coat + black bowler; V02 red quilted coat + headband / navy armour + plumed helmet / black armour + horned helmet; V03 mint shirt + boater / green shirt, blue overalls + straw hat / yellow plaid vest + bowler; V04 orange jumpsuit + hair tuft with headlamp / grey uniform + peaked cap; V05 orange jacket + bowl hair / purple jacket + flat cap, sunglasses / blue uniform + peaked cap; V06 yellow shirt, blue overalls + red cap / cream coat + slick hair; V07 yellow shirt + hair tuft / red shirt + blue cap / purple suit + bun; V08 teal jacket + striped cap / mustard waistcoat + bowler / navy uniform + peaked cap; V09 brown vest, teal shirt + cream cowboy hat / red fringed coat + black flat hat; V10 blue torso + brown hair / black suit + grey hair
- **Counts** (unit: individual character): relevant 72, known 72, confirmed 72, exceptions 0, unknown 0, n/a 0; share of known: 72/72 with a head marker in the text (headwear keyword 67, hair only 5; by reading at least 9 are hair-marked). characters present in >= 2 shots: 43, of which 40 headwear, 3 hair only
- **Per video:** V01 6/6; V02 6/6; V03 12/12; V04 7/7 (1 hair only); V05 9/9 (2 hair only); V06 6/6; V07 7/7; V08 8/8; V09 9/9; V10 2/2 (hair only). all videos
- **Base rate / comparison:** not applicable (no unmarked character exists in the sample)
- **Robustness:** holds per video; removing any video does not change it
- **Alternatives:** uniformed groups versus individually coloured leads
- **Exception** (V09-CH02, V09-CH03, V09-CH06, V09-CH07, V09-CH10): five V09 roles wear the same red fringed coat; they differ by hat, visor, glasses or moustache only — explained: yes
- **Exception** (V04 inmates, V04 guards, V08-CH02/CH08): uniforms (orange jumpsuits, grey uniforms) and one repeated costume (mustard waistcoat + bowler) — explained: yes
- **Exception** (V08-UNC024 (V08-TXT-D3-0025)): two bowler-hatted passengers cannot be told apart as one or two characters: the marker system fails when hat colour and coat change together — explained: no
- **Limits:** keyword parse of descriptions: "cap" can also describe hair; counts are upper bounds; counts of moustache/glasses are keyword upper bounds
- **Control pass (ctK2):** upheld — Nothing beyond the disclosed keyword upper bound. Recomputed: anC table recount: head_marker_any 72/72, headwear keyword 67, hair 57, moustache/beard 33, glasses 35. Every character on my uncited sheets has headwear or a distinct hair shape.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/char_identity_markers.csv`, `stage_03_patterns/work/anC/appendix/char_identity_markers_summary.csv`; text V01-TXT-D3-0023, V05-TXT-D3-0018, V08-TXT-D3-0025, V09-TXT-D3-0003, V04-TXT-D3-0035, V02-TXT-D3-0023; 22 rows in `visual_audio_index.csv`
- **Related:** P061, P064, P065
- **What it reflects:** with identical faces and bodies, hat silhouette and one flat garment colour make each role readable at small size

### P069 — Hue structure: two colour families per shot; three single-family videos, the others pair warm and cool

*Directions:* D3 · *level:* video · *kind:* with-alternatives · *status:* confirmed in sample (split of videos); shares indicative / подтверждено в выборке · *control pass:* upheld

A shot is built from few hue families: the median shot has two 30-degree hue bins above 10 % of the saturation-weighted colour, one family (warm / yellow-green / cool) holds >= 80 % of it in 52 % of shots, and warm and cool both exceed 20 % in 38 %. Videos split into two regimes: a single-family palette throughout (V01 warm in 21 of 22 shots, V07 cool in 18 of 21, V10 warm in 9 of 10) and complementary warm-plus-cool pictures (both families >= 20 % in 57-70 % of the shots of V02, V03, V04, V09, 50 % in V08).

- **share of shots with warm and cool both >= 20 %** (share; per video; data D): V09 0.70, V02 0.60, V04 0.58, V03 0.57, V08 0.50, V06 0.33, V05 0.29, V07 0.19, V10 0.10, V01 0.05; pooled 0.38
- **share of shots with one family >= 80 %** (share; per video; data D): V01 0.95, V07 0.81, V10 0.80, V05 0.71, V08 0.50, V04 0.37, V03 0.33, V09 0.30, V06 0.27, V02 0.10; pooled 0.52
- **hue bins >= 10 % per shot** (count of 12; shot; data D): median 2 (V02, V04, V08: 3; V09: 4)
- **Stage 1 palettes (V02-V08 only)** (cluster share; representative frame; data M/E): largest cluster 17-52 % of the frame (video medians); most saturated cluster S 0.60-0.86; V01, V09, V10 unknown
- **Counts** (unit: shot): relevant 164, known 164, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. regime description; per-video shares given
- **Per video:** V01 warm single family; V07 cool single family; V10 warm single family; V05 cool nights + warm interiors (mostly one family per shot); V06 blue sky + green; V02 warm-cool-green; V03 warm-cool; V04 warm-cool; V08 orange vs blue; V09 sand vs blue
- **Base rate / comparison:** not applicable
- **Robustness:** the split of videos is stable to the 20 % / 80 % thresholds within +-5 points; pooled shares are driven by no single video (leave-one-out pooled warm+cool share 0.35-0.44)
- **Alternatives:** single-family video / warm-cool video
- **Exception** (V01-S007 (the only V01 shot outside the warm family)): the one daylight exterior with forest and sky — explained: yes
- **Limits:** hue weights are saturation-weighted and ignore near-black and near-white areas; leave-one-out figure for the pooled share recomputed from the per-shot table
- **Control pass (ctK2):** upheld — Shares depend on bin limits more than the stated +-5 points. Recomputed: From hue bins with my family limits: median 2 bins above 10 %; single family >= 80 % in 48 % of shots (analyst 52 %), warm and cool both >= 20 % in 43 % (38 %). V01 warm 22/22 dominant, V07 cool 18/21, V10 warm 9/10; warm+cool share V02 0.75, V03 0.57, V04 0.58, V08 0.67, V09 0.80. With limits 15 % / 25 % the shares move by 10-30 points; the order of videos stays.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/hue_structure_per_shot.csv`, `stage_03_patterns/work/anC/appendix/hue_structure_per_video.csv`, `stage_03_patterns/work/anC/appendix/palette_per_video_derived.csv`, `stage_03_patterns/work/anC/appendix/colour_regimes_per_video.csv`; text V01-TXT-D6-0008, V07-TXT-D6-0014, V08-TXT-D6-0002, V02-TXT-D6-0007, V03-TXT-D6-0006, V10-TXT-D6-0001; 168 rows in `visual_audio_index.csv`
- **Related:** P136, P068, P073
- **What it reflects:** each video has its own colour identity, built from one or two families rather than many

### P175 — Setting and light state per shot: sunlit exteriors are 40 % of all shots, three videos have none

*Directions:* D3, D6 · *level:* shot · *kind:* predominant, with-alternatives · *status:* confirmed in sample / подтверждено в выборке · *control pass:* supplement

Coding every shot by setting and light state gives 65 sunlit exterior shots (day 57, dusk or dawn 8), 12 night exteriors, 30 bright interiors, 32 dark lamp-lit interiors, 9 night interiors, 7 space exteriors and 9 graphic, cutaway or inset shots. A video holds 2-5 of these states (median 4). V02, V03, V06, V08 and V09 are mainly sunlit exterior (62-95 % of shots), V01, V04, V07 and V10 mainly interior, V05 is half night street and half lit hall; V05, V07 and V10 have no sunlit exterior shot and V04 has one.

- **shots per state** (shots; 164; data E coding; median shot luma by state: day 127, bright interior 115, dusk 120, dark lamp-lit 68, night 63): exterior day 57, dusk/dawn 8, night 12; interior bright 30, dark lamp-lit 32, night 9; space 7; graphic, cutaway or inset 9
- **Counts** (unit: shot): relevant 164, known 164, confirmed 164, exceptions 0, unknown 0, n/a 0; share of known: 65/164 sunlit exterior (40 %). every shot coded
- **Per video:** V01 5 sunlit of 22; V02 19/20; V03 13/21; V04 1/19; V05 0/14; V06 11/15; V07 0/21; V08 9/12; V09 7/10; V10 0/10. mean per-video share of sunlit exterior shots 0.40
- **Base rate / comparison:** not applicable (distribution)
- **Robustness:** Checked against measured shot luma: only 4 of 93 shots coded day or bright lie below luma 75 and no shot coded night or dark lies above 120. Attack: the boundary between 'bright interior' and 'dark lamp-lit' is a judgement (V08 S005, V07 S003); the count of sunlit exteriors does not depend on it.
- **Limits:** analyst coding from the mid-shot frame; a shot that travels between states is coded by that frame; one frame per shot
- **Evidence:** tables `stage_03_patterns/work/anV/appendix/shot_classification.csv`, `stage_03_patterns/work/anV/appendix/setting_light_per_video.csv`, `stage_03_patterns/work/anV/appendix/census_frames.csv`; text V05-TXT-D3-0020, V05-TXT-D3-0021; 3 rows in `visual_audio_index.csv`
- **Related:** P136, P147, P068, P178, P179, P183
- **What it reflects:** Gives the base rates against which shadow, tint and focus treatments have to be read.

### P071 — Cast shadows of the figures: four interchangeable treatments, including none

*Directions:* D3 · *level:* shot · *kind:* with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

There is no single rule for the shadow a flat figure throws on the rendered set. Four treatments occur: (a) no shadow at all (V10 in every room shot; V06 S001, S002, S006; V07 S001; V05 hall), (b) a soft dark or blue contact pool under the feet (V09 S001-S003, S006-S007; V08 S001), (c) a soft directional cast shadow (V02, V03, V04, V06 S008), (d) a hard silhouette shadow of the whole figure on floor or wall (V01 S015, V07 S004).

- **shadow edge width** (px (10-90 %); full frame; data M/E): hard: 1.8-3 px (V07 S004); soft: 37-150 px (V02 bands 37 px half-depth, V06 S008 149 px)
- **Counts** (unit: video): relevant 10, known 10, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. treatments by video: none 4 videos, contact pool 2, soft cast 4, hard silhouette 2 (a video can show several); shot-level denominator unknown
- **Per video:** V01 d (S015), unlit figure elsewhere; V02 c faint/soft; V03 c (S004 long shadow); V04 c (canteen); V05 a/soft floor ellipse; V06 a (S001, S002, S006), c (S008); V07 a (S001), d (S004); V08 b (S001), none seen at half size S003; V09 b (day), none at night S010; V10 a
- **Base rate / comparison:** not applicable
- **Robustness:** descriptive inventory; not a frequency claim
- **Alternatives:** see statement
- **Limits:** only shots with a stated shadow observation are known; most shots are not described; no shot-level table of shadow presence exists
- **Control pass (ctK2):** upheld — Not a frequency claim; shot-level denominator still missing. Recomputed: Inventory, no frequency. Uncited frames viewed (10): faint or no figure shadow in most, small contact shadows under the V02 army.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/text_feature_presence_per_video.csv`; text V06-TXT-D3-0001, V06-TXT-D3-0006, V07-TXT-D3-0028, V07-TXT-D3-0002, V09-TXT-D3-0001, V08-TXT-D3-0001, V01-TXT-D3-0010, V03-TXT-D3-0011; 6 rows in `visual_audio_index.csv`
- **Related:** P146, P074
- **What it reflects:** grounding of the figures is loose: a figure may float without a shadow in the same video where another shot gives it a full silhouette

### P072 — Set objects are volumetric and glossy; they contrast with the flat figures, and things worn or carried are drawn with the figure

*Directions:* D3 · *level:* entity · *kind:* predominant, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Props of the set are modelled with volume, material detail and specular highlights (double-barrel shotgun V01, pink piggy bank V03, vault door V04, cars V01/V06, steel balls V10, rails and ballast V08, ship hull V07), which the records repeatedly contrast with the flat characters. Items that belong to a figure (hats, holster and mugs in V09, sledgehammer V06, lunchbox V04) are drawn in the figure style with contour.

- **specular / glossy surface mentions** (videos; text; data E): 10/10 videos
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 videos mention specular/glossy rendered objects; explicit object-versus-figure contrast in V01, V03, V09, V10.
- **Per video:** V01 mentioned; V02 mentioned; V03 mentioned; V04 mentioned; V05 mentioned; V06 mentioned; V07 mentioned; V08 mentioned; V09 mentioned; V10 mentioned
- **Base rate / comparison:** not applicable
- **Robustness:** qualitative
- **Alternatives:** rendered prop / outlined toon prop
- **Exception** (V09-TXT-D3-0017, V09-TXT-D3-0043): V09 bullet and horses are flat-shaded toon objects with outline — explained: yes
- **Limits:** object style is described, not measured; some hand props are in the 3D style (V01 shotgun, V09 revolver with contour plus shading); no per-object style table
- **Control pass (ctK2):** upheld — Stays qualitative; no per-object denominator. Recomputed: Text-based (object records read truncated by the analyst). Uncited frames: volumetric glossy props without contour (V05 stools and machines, V07 hull, V08 rails and toolbox, V02 parasol); carried items drawn with contour (V01 newspaper F380, V03 hat F373).
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/text_feature_presence_matrix.csv`; text V01-TXT-D3-0002, V03-TXT-D3-0003, V09-TXT-D3-0001, V10-TXT-D3-0003, V06-TXT-D3-0003, V09-TXT-D3-0042, V08-TXT-D3-0020, V04-TXT-D3-0023; 7 rows in `visual_audio_index.csv`
- **Related:** P066, P067
- **What it reflects:** props read as real things while the people stay cartoon marks


#### Negative regularities (what is not used where it could be)

### P179 — In daylight the head keeps its normal fill in every measured shot; tinted or dimmed heads occur only outside daylight

*Directions:* D3, D6 · *level:* shot · *kind:* conditional, negative · *status:* tentatively supported / предварительно поддержано · *control pass:* supplement

In the 70 shots (8 videos) with a head-fill measurement, the fill stays at the video's normal value in all 27 daylight exterior shots (5 videos). Outside daylight it deviates (more than 25 luma levels darker or 0.10 more saturated than the video median) in 8 of 43 shots: 4 of 14 night shots, 1 of 3 dusk shots, 2 of 15 bright interiors, 1 of 11 dark lamp-lit interiors. Night does not imply a tint: V04 keeps the normal head in 3 of 3 night shots, V05 tints it in 2 of 3.

- **shots with a deviating head fill** (shots; 70 shots with specimens; data M colours, D classification): day 0/27; night 4/14; dusk or dawn 1/3; bright interior 2/15; dark lamp-lit 1/11
- **Counts** (unit: shot): relevant 164, known 70, confirmed 62, exceptions 8, unknown 94, n/a None; share of known: normal fill 62/70; daylight 27/27. unknown = no head specimen in the shot (92) or back-view specimen (2, V05 S010 and S011, excluded after viewing)
- **Per video:** V02 1 deviating of 10; V03 0/10; V04 0/7; V05 2/6; V06 1/11; V07 1/10; V09 2/10; V10 1/6; V01 unknown; V08 unknown. daylight shots: V02 8, V03 4, V04 1, V06 8, V09 6 - all normal
- **Base rate / comparison:** P(deviating | daylight) 0/27 vs P(deviating | other light) 8/43 (19 %).
- **Robustness:** Leave-one-video-out keeps daylight at 0 of 19-26. Attack: thresholds are mine; three of the eight deviations are marginal (V07 S004 27 levels below the median, V06 S007 saturation only, V09 S009 saturation 0.27 on a cream head) - with those removed the non-daylight rate is 5/43. Two extreme values were back views of a dark-haired figure and were removed. The measurement covers the head only; whole-figure tint states listed in P146 for V01 and V08 are outside it.
- **Alternatives:** Half-shadow split on the face (V05 night exteriors, text) and a soft top-lit gradient (V10) are shading forms not captured by a single fill value.
- **Exception** (V04-S009, V04-S015, V04-S016): night cell and corridor with a normal near-white head: the tint at night is a per-video choice — explained: partly
- **Limits:** V01 and V08 have no head-colour measurement; specimens are chosen frames; Head only; no per-shot record of body shading.
- **Evidence:** tables `stage_03_patterns/work/anV/appendix/shot_classification.csv`, `stage_03_patterns/work/anV/appendix/figure_fill_per_video.csv`, `stage_03_patterns/work/anV/appendix/figure_fill_by_light.csv`, `stage_03_patterns/work/anV/appendix/figure_fill_by_light_per_video.csv`; supporting V05-F24-000935, V10-F24-000815, V02-S3B-SPEC-CH01-F000010; text V05-TXT-D3-0020, V01-TXT-D3-0007; 2 rows in `visual_audio_index.csv`
- **Related:** P146, P062, P068, P178
- **What it reflects:** The figure is not relit by daylight sets; a colour state of the figure belongs to night, dusk and special interiors.


#### Unresolved hypotheses

### P180 — Doors, vehicles and animals keep a life-like size relative to the height of the figure

*Directions:* D3 · *level:* entity · *kind:* predominant · *status:* hypothesis / гипотеза · *control pass:* supplement

In the nine cases where a door, portal, vehicle or animal stands beside a figure, its height is 0.8-1.25 times what the same thing would be for a standing adult: doorways and the mine portal 4.3-5.5 head units = 1.2-1.5 figure heights (4 cases, V01, V04, V05), car body 3.4 and its wheel 1.7 head units, hand cart 3.05, coaster car 1.9, horse 2.8 (5 cases, V01, V02, V06, V09). Furniture is less regular (0.6-3.2 head units, 0.5-2.4 times the assumed real proportion; 10 cases, 6 videos).

- **door / portal height** (figure heights (nominal 3.7 head heights); same frame; data 3 E sheet, 1 Stage 1 (M box, depth assumed)): n 4: 1.16, 1.16, 1.27, 1.49
- **vehicle or animal height** (head units; same frame; data 1 D, 4 E sheet): n 5: 1.7-3.4, median 2.8 (0.46-0.92 figure heights)
- **furniture height** (head units; same frame; data 6 Stage 1, 1 D, 3 E sheet): n 10: 0.61-3.24, median 2.1
- **Counts** (unit: object): relevant 9, known 9, confirmed 9, exceptions 0, unknown None, n/a None; share of known: 9/9 within 0.8-1.25 of the assumed real proportion. doors/portals and vehicles/animals only; furniture reported separately; objects of these classes without a figure beside them are not counted (unknown number)
- **Per video:** V01 3/3; V02 1/1; V04 1/1; V05 2/2; V06 1/1; V09 1/1; V03 unknown; V07 unknown; V08 unknown; V10 not applicable (no door or vehicle beside a figure). six videos, 1-3 cases each
- **Base rate / comparison:** Hand props in the same table: 0.6-11 times the assumed real proportion (median 1.3), i.e. far less regular (P176).
- **Robustness:** No single video carries it (max 3 of 9). Attack: with nine cases, sheet estimates and assumed real sizes this cannot be more than a hypothesis; the figure height used for conversion (3.7 head heights) is itself a per-video quantity (2.6-4.7), which alone moves the ratios by +-30 %.
- **Alternatives:** Oversized story objects (O006).
- **Limits:** 7 of the 9 values are my sheet estimates (+-15 %); real proportions are assumed; Buildings as wholes were not measurable (no figure at the same depth); V03, V07, V08 have no usable case.
- **Evidence:** tables `stage_03_patterns/work/anV/appendix/q1_scale_objects.csv`, `stage_03_patterns/work/anV/appendix/q1_scale_by_class.csv`, `stage_03_patterns/work/anV/appendix/q1_figure_height.csv`; supporting V01-F24-000485, V01-F24-000552, V05-F24-000292, V05-F24-000613, V06-F24-000789, V09-F24-000683@uncertain/V09-UNC026, V04-OB03, V02-OB03; text V01-TXT-D3-0014, V09-TXT-D3-0043; 6 rows in `visual_audio_index.csv`
- **Related:** P176, O006, P177, P067
- **What it reflects:** The set is built to the body height of the figures: they fit through doors and into seats although their heads are far larger than life.


#### Single observations, rejected hypotheses and undeterminable questions (not style rules)

- **O006 — A few story objects are deliberately giant against the figure** (hypothesis). Three videos hold an object that is far larger against the figure than any ordinary prop: V03 the easel mirror, 5.2 head heights (about 1.4 figure heights) and the sack over it, 6.7; V06 the sledgehammer, handle about twice the hero's height; V04 the X-ray machine, 6.2 head widths tall (depth assumed). V09 describes its revolver as oversized without a figure-relative number. Each is the object the story turns on. *Why not a pattern:* no denominator; role 'story object' is my reading

## 7. Animation (D4)

18 regularities.

#### Invariants in the sample (no known exception)

### P076 — Motion is rendered at the full frame rate: no stepped (on-twos / on-threes) cadence

*Directions:* D4 · *level:* shot · *kind:* absolute-in-sample, negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* refined

Camera and body motion update on every source frame (about 30 per second) in the whole frame and in the character regions; no on-twos / on-threes cadence. Faces are the exception by design: discrete drawings swapped and held.

- **share of still source pairs per shot** (share; source frame pairs inside the shot; data M pixel difference / D flag): n=164 shots, median 0.15, IQR 0.02-0.37, min 0, max 0.95; per-video medians 0.04 (V02, V05) - 0.37 (V07)
- **share of still pairs that lie in runs <= 3 pairs** (share; per video; data D): V01 0.09, V02 0.16, V03 0.10, V04 0.10, V05 0.01, V06 0.08, V07 0.05, V08 0.08, V09 0.06, V10 0.09
- **still share inside character/object ROIs** (share; 191 Stage 1 ROI measurements; data M): median 0.00, Q3 0.13, max 0.61
- **Counts** (unit: source frame pair (aggregated per shot and per video)): relevant 17299, known 17299, confirmed 17005, exceptions 294, unknown 0, n/a 0; share of known: 17005/17299 pairs are either new content or part of a still run longer than 3 pairs (98.3 %). pairs crossing a cut excluded
- **Per video:** V01 short-run still pairs <= 16 % of still pairs; V02 short-run still pairs <= 16 % of still pairs; V03 short-run still pairs <= 16 % of still pairs; V04 short-run still pairs <= 16 % of still pairs; V05 short-run still pairs <= 16 % of still pairs; V06 short-run still pairs <= 16 % of still pairs; V07 short-run still pairs <= 16 % of still pairs; V08 short-run still pairs <= 16 % of still pairs; V09 short-run still pairs <= 16 % of still pairs; V10 short-run still pairs <= 16 % of still pairs. median over videos of the short-run share: 0.085
- **Base rate / comparison:** A cadence on twos at 30 fps would give about 50 % still pairs in runs of 1; observed runs of 1-3 pairs hold 1.7 % of all pairs.
- **Robustness:** Holds in each of the ten videos separately (short-run share 0.8-16 %), so leave-one-video-out cannot change it. Depends on the Stage 1 noise thresholds (2 x noise floor); a lower threshold would lower the still share further, not create a stepped pattern.
- **Alternatives:** Abrupt pose changes exist, but as single jumps between held poses (see P082, P077), not as a reduced frame rate.
- **Exception** (V06-D0-UNC-B2-000010): Stage 1 asked whether held poses of up to 9 source pairs in V06-S009 are a stepped animation of the waving rival; the run structure of that shot is a few long holds, not a regular step — explained: partly
- **Limits:** whole-frame measure: a small local change (a blink) below the frame-level threshold counts as still; Says nothing about sub-frame motion blur; source rate 30 fps, the F24 grid drops every fifth source frame.
- **Control pass (ctK2):** refined — Denominator note wrong (cut pairs were not excluded); the whole-frame test alone cannot see a stepped character under a moving camera - the ROI records settle that. Face and mouth drawings are held states by nature (mouth shapes change every 1-3 grid frames), so they are outside the claim. Recomputed: Whole frame, pairs not crossing a cut: 17,114 (the 17,299 of the draft include 185 cut pairs); still 3,989 (23.3 %); still pairs in runs of 1-3: 294; in runs >= 8: 3,290; 37 shots without a still pair. Stretches of alternating short runs (>= 4 runs of <= 3 pairs): 112 pairs (0.7 %) in 11 shots. Character regions (191 ROI records, 15,682 pairs, ten videos): still 11.8 %, short-run still pairs 1.8 % of pairs; no ROI record reaches 3 short holds per second (on twos would give about 15).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A7_update_rate_per_shot_runs.csv`, `stage_03_patterns/work/anD/appendix/A7_held_pairs_by_run_length_per_video.csv`, `stage_03_patterns/work/anD/appendix/A5_roi_update_rate.csv`; text V06-TXT-D4-0001, V03-TXT-D4-0001
- **Related:** P078, P077, P082
- **What it reflects:** Movement of camera, bodies and effects is smooth; the cartoon snap comes from pose swaps, not from a low frame rate.

### P077 — Faces are a set of drawn states swapped in a single frame and then held

*Directions:* D4, D3 · *level:* event · *kind:* absolute-in-sample, with-alternatives · *status:* confirmed in sample (predominant) / подтверждено в выборке · *control pass:* refined

Faces are drawn states replaced from one frame to the next and held (median labelled hold 16 frames); longer changes are chains of 2-3 drawings, never a morph. A registered change about every 3 s of running time (lower bound).

- **labelled hold of a face state** (frames (24/s); face record interval; data E): n=46 (V03-V06, V08-V10), median 16, IQR 12-33, min 5, max 103
- **face changes per second of shot** (1/s; shots with face records, 7 videos; data E): n=55 shots, median 0.48, IQR 0.29-0.80, max 1.73
- **Counts** (unit: video (vocabulary); shot (flags)): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 videos show the swap-and-hold face states. shot flags are keyword hits in D4 text and Stage 1 descriptions: presence stated, absence unknown
- **Per video:** V01 yes; V02 yes; V03 yes; V04 yes; V05 yes; V06 yes; V07 yes; V08 yes; V09 yes; V10 yes
- **Base rate / comparison:** not applicable
- **Robustness:** Vocabulary items half-lidded, ring eyes, closed arcs, teeth grid, smirk and raised brow are each named in all ten videos; wink is missing in the text of V02 and V05 (unknown, not confirmed absent).
- **Alternatives:** Rare special states: X or spiral eyes after a hit (V01, V07, V09, V10), glowing gold eyes (V09), tongue out (V01, V02, V07, V09), face recolour (V08 purple, V07 pale, V10 lilac).
- **Exception** (V03-TXT-D4-0021, V10-TXT-D4-0019): lids closing gradually over F212-F217 (V03) and the eye-open sequence F650-F652 (V10) pass through 2-3 intermediate drawings: short stepped transitions rather than one swap — explained: partly
- **Limits:** shot counts are keyword hits, not exhaustive codings
- **Control pass (ctK2):** refined — Not absolute: some changes pass through one or two intermediate drawings. The rate was computed only over shots with face records; registries are not a census. Recomputed: Explicit single-step statements in the D4 text of V01, V03, V05, V06, V07, V09, V10 (V04 "swapped flat marks"); none in V02, V08, where consecutive frames viewed show one-frame swaps (V02 F250-254, V08 F1294-1295). Gradual cases: V03 F210-218 lids narrow through 2-3 drawings over about 6 frames; V06 grin to deadpan through one intermediate drawing in 4 frames. Registered changes: 134 in 55 of 101 shots of seven videos = 0.35 per second of total running time (0.48 only in shots that have face records).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A9_text_flags_by_video.csv`, `stage_03_patterns/work/anD/appendix/A6_face_events_visual_reading.csv`, `stage_03_patterns/work/anD/appendix/A6_face_event_types_by_video.csv`; text V01-TXT-D4-0007, V10-TXT-D4-0078, V10-TXT-D4-0021, V07-TXT-D4-0016, V09-TXT-D4-0048, V05-TXT-D4-0036, V08-TXT-D4-0020, V04-TXT-D4-0007 …; 23 rows in `visual_audio_index.csv`
- **Related:** P151, P080, P090
- **What it reflects:** Expression is cut-out style: a small library of eye and mouth drawings, switched on the beat.
- **Hypotheses about mechanism (not established):** replacement shapes rather than interpolated morphs (Stage 2 interpretation V01-TXT-D4-0007)


#### Typical values, ranges and predominant solutions

### P079 — What moves: face states first, then arm actions and props; full-body motion is the smaller part

*Directions:* D4 · *level:* shot · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Shots that contain at least one movement record of each kind (analyst recoding of the 765 Stage 1 records): face 85 of 164 (52 %, 10 videos), arm gesture or action 72 (44 %, 10), prop/object 67 (41 %, 10), head 52 (32 %, 9), walk/locomotion 41 (25 %, 9), idle sway 34 (21 %, 10), dynamic body reaction (fall, jump, jolt, tumble) 30 (18 %, 8), vehicle 17 (10 %, 6), gallop/ride 9 (5 %, 3).

- **shots with the kind** (shots of 164; shot; data M/E mix): face 85, arm 72, prop 67, head 52, walk 41, idle 34, body dynamic 30, vehicle 17, gallop 9
- **Counts** (unit: shot): relevant 164, known 162, confirmed 85, exceptions None, unknown 2, n/a 0; share of known: face in 85/164. two shots have no movement record (V02-S019, V03-S014)
- **Per video:** face shots V01 19, V02 4, V03 8, V04 12, V05 8, V06 1, V07 9, V08 5, V09 9, V10 10; walk shots V01 1, V02 5, V03 5, V04 9, V05 8, V06 2, V07 4, V08 6, V09 1, V10 0
- **Base rate / comparison:** not applicable
- **Robustness:** Face is among the two most frequent kinds in 7 of 10 videos; V02, V06 and V08 record faces in a separate table or under head tracks, so their face counts are undercounts (text flags: face states are described in every shot group of all ten videos).
- **Alternatives:** V07 moves objects (ship, parts, phone) more than people; V10 has one seated character and no walking.
- **Limits:** record granularity differs per video
- **Control pass (ctK2):** upheld — Ranking depends on what each Stage 1 registry listed; shares are lower bounds. Recomputed: Recount with the analyst recode: face 85, arm 72, prop 67, head 52, walk 41, idle 34, dynamic 30, vehicle 17, gallop 9 shots. Record density differs 4-fold between videos (40-151 records per minute; V01 gives 19 of the 85 face shots); faces.csv has rows in 159 shots.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A1_shots_with_kind.csv`, `stage_03_patterns/work/anD/appendix/A9_text_flags_by_video.csv`, `stage_03_patterns/work/anD/appendix/A1_movement_recode.csv`
- **Related:** P077, P083
- **What it reflects:** A limited-animation performance: expression and one gesture tell the beat, bodies stay planted.

### P080 — Blinks are 1-3 frame closures and are sparse; long blink-free holds are normal

*Directions:* D4 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Blinks read by eye last 1-4 grid frames (six videos); no blink census exists.

- **blink closure** (grid frames; visual readings; data E): 1-3 frames in five videos
- **Counts** (unit: video with visual blink readings): relevant 10, known 6, confirmed 6, exceptions 0, unknown 4, n/a 0; share of known: 6/6. V01, V02, V07 have only automatic proxies (many rejected in Pass C); V05 sampled every 4th frame
- **Per video:** V03 1-2 frames; V04 3 frames; V06 2 frames; V08 verified blinks, lengths 2-4 frames in the face table; V09 2-3 frames; V10 1-2 frames
- **Base rate / comparison:** not applicable
- **Robustness:** Blink rate per minute cannot be computed (no complete blink census in any video).
- **Alternatives:** Closed-arc "smile" eyes and winks are held states (13-63 frames), not blinks.
- **Exception** (V08-D0-UNC-000037, V09-D0-UNC-000031): short closures that may be expression changes rather than blinks (left open in Stage 1) — explained: no
- **Limits:** no rate
- **Control pass (ctK2):** refined — Range should read 1-4 frames; registry durations are not closure lengths. Recomputed: Text statements: 1-3 frames in V03, V04, V06, V09, V10; V08 face table 2-4 frames (median 2, n=7). Closure records of the visual-reading videos are partly windows or long closures (9 of 29 longer than 6 frames; V03 lids closing over 6 frames without reopening).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A6_blink_length_statements.csv`, `stage_03_patterns/work/anD/appendix/A6_face_events_visual_reading.csv`; text V03-TXT-D4-0002, V09-TXT-D4-0031, V10-TXT-D4-0009, V10-TXT-D4-0075, V09-TXT-D4-0053, V04-TXT-D4-0016
- **Related:** P077
- **What it reflects:** Blinks are an occasional accent, not a regular idle cycle.

### P081 — Between actions characters hold a near-static pose with a small sway or bob

*Directions:* D4 · *level:* shot · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

A character that is not acting stands or sits almost still; the residual motion is a slight sway of torso and head, a head tilt of a few degrees or a dangling leg. Near-static wording occurs in 64 of 164 shots (all ten videos, 4-9 shots each except V07 1), sway/bob wording in 81 (10 videos). Rest shares of tracked time, where Stage 1 gave them: V01 median 0.31 of frames at rest (145 tracks), V04 0.16 (29 tracks, 5-frame displacement rule), V08 0.75 (68 records).

- **rest share of a tracked point** (share of frames; per track; thresholds differ per video; data D/E): V01 median 0.31 (IQR 0.12-0.57); V04 0.16 (0.09-0.43); V08 0.75 (0.36-0.87)
- **motion-rest interval** (s; 518 intervals, 8 videos, different speed thresholds; data D): median 0.33, IQR 0.21-0.58, max 4.6
- **Counts** (unit: shot): relevant 164, known 164, confirmed 64, exceptions None, unknown 100, n/a 0; share of known: None. keyword presence: shots without the wording are unknown, so no share is given
- **Per video:** V01 7; V02 8; V03 9; V04 4; V05 8; V06 8; V07 1; V08 4; V09 8; V10 7
- **Base rate / comparison:** not applicable
- **Robustness:** Present in every video; rest-share numbers are not comparable between videos (speed < 69 px/s, < 12 px/s, step < 2 px, 5-frame displacement < 3 px).
- **Alternatives:** Occupied idle: a repeated small task (cranking V02, sawing V08, snoring V06, eating V09).
- **Limits:** no common rest measure
- **Control pass (ctK2):** upheld — Nothing beyond the disclosed keyword basis. Recomputed: Keyword flags as stated (64 / 81 shots, ten videos). Rest shares: V01 0.31 (145 tracks), V04 0.16 (29) reproduced from idle.csv; the V08 figure was not re-derived.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A9_text_flags_by_video.csv`, `stage_03_patterns/work/anD/appendix/A5_rest_share_of_tracks.csv`; text V09-TXT-D4-0004, V04-TXT-D4-0008, V06-TXT-D4-0002, V01-TXT-D4-0008, V02-TXT-D4-0016, V05-TXT-D4-0010, V10-TXT-D4-0020, V08-TXT-D4-0011 …
- **Related:** P078, P088
- **What it reflects:** Stillness is used as performance (the deadpan hold); idle is not a looping breathing cycle.

### P083 — Walks: stick legs scissor under an upright torso with a small head bob

*Directions:* D4, D3 · *level:* event · *kind:* predominant · *status:* tentatively supported (gait); undeterminable (period) / предварительно поддержано · *control pass:* refined

Qualitative gait as stated (9 videos). Period estimates span 0.17-0.92 s with four estimators: not a usable parameter.

- **step/stride period** (s; per-video median of resolved cycle analyses of leg/foot signals; data E): V01 0.71 (n=14), V02 0.28 (2), V03 0.29 (1), V04 0.17 (11; at the estimator floor of 4 frames, doubtful), V06 0.38 (4), V08 0.92 (4), V09 0.29 (8)
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 0, unknown 0, n/a 1; share of known: 9/9 videos with walking. V10 has no walking character
- **Per video:** V01 yes; V02 yes; V03 yes; V04 yes; V05 yes; V06 yes; V07 yes; V08 yes; V09 yes; V10 n.a.
- **Base rate / comparison:** not applicable
- **Robustness:** Qualitative gait holds in each of the nine videos; the periods come from four different estimators and are not comparable (cycle tables exist for seven videos only).
- **Alternatives:** Running in place with scissoring legs and ghost trails (V01-S017); horses gallop with a stretch/gather cycle (V03, V09).
- **Exception** (V06-D0-UNC-B2-000007): whether the far couple in V06-S008 steps or glides was left open — explained: no
- **Limits:** no reliable common step period
- **Control pass (ctK2):** refined — Range given as 0.28-0.92 s leaves out V04 (0.17 s). Recomputed: Walk-step period medians in the cycle table: V01 0.71 s (14), V02 0.28 (2), V03 0.29 (1), V04 0.17 (11, omitted in the draft), V06 0.38 (4), V08 0.92 (4), V09 0.29 (8); all E.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A4_cycles_resolved.csv`, `stage_03_patterns/work/anD/appendix/A9_text_flags_by_video.csv`, `stage_03_patterns/work/anD/appendix/A1_shots_with_kind.csv`; text V05-TXT-D4-0001, V05-TXT-D4-0003, V09-TXT-D4-0017, V06-TXT-D4-0012, V04-TXT-D4-0024, V02-TXT-D4-0002, V08-TXT-D4-0014; 24 rows in `visual_audio_index.csv`
- **Related:** P093
- **What it reflects:** The walk is a simple two-pose leg swing that keeps the big head steady and readable.

### P084 — Movement records last about one to two seconds; dynamic body reactions are the shortest

*Directions:* D4 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Event-like movement records (530 records that do not span their whole shot; region and control records excluded) last a median of 1.42 s (IQR 0.83-2.13 s); per-video medians 0.96-1.85 s. By kind (median, median of per-video medians): dynamic body reaction 0.88 / 1.10 s, walk 1.21 / 1.25, prop 1.25 / 1.34, arm gesture 1.38 / 1.49, head 1.42 / 1.42, face 1.54 / 1.31, idle sway 1.75 / 2.00, vehicle 1.96 / 1.96.

- **record duration** (s; interval [start,end) on the F24 grid; data M/E mix): n=530, median 1.42, IQR 0.83-2.13, min 0.04, max 6.04
- **Counts** (unit: movement record): relevant 765, known 530, confirmed None, exceptions None, unknown 0, n/a 235; share of known: None. 235 whole-shot tracks, region or control records left out
- **Per video:** V01 1.5; V02 1.0; V03 1.23; V04 0.96; V05 1.79; V06 1.71; V07 1.85; V08 1.38; V09 1.73; V10 1.33. median of per-video medians 1.44 s
- **Base rate / comparison:** Median shot length is about 2.8 s, so a record typically fills half a shot.
- **Robustness:** Per-video medians stay inside 0.96-1.85 s; the kind ranking is exploratory (classes are keyword recodings).
- **Limits:** intervals are measurement windows of Stage 1 (often bounded by the shot), not pure action lengths; not a measure of pure action time
- **Control pass (ctK2):** upheld — Nothing; record windows are Stage 1 segments, differently defined per video. Recomputed: 530 event-like records: median 1.42 s, IQR 0.83-2.12; per video 0.96-1.85. 236 touch a shot boundary; the 294 that do not: median 1.38 s, IQR 0.76-1.96.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A2_duration_by_kind_event_records.csv`, `stage_03_patterns/work/anD/appendix/A1_movement_recode.csv`
- **Related:** P082, P092
- **What it reflects:** Actions are short beats inside short shots.

### P089 — Tracked movers travel little on screen: a net displacement of about a tenth of the frame height per record

*Directions:* D4, D2 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

For the 256 movement records with a true position track and an amplitude (7 videos), the observed net displacement or maximum excursion is a median of 0.10 frame heights (IQR 0.05-0.17, max 0.51); per-video medians 0.06-0.15. Smallest for face/head-in-place and idle records (0.06), about 0.10 for walks, gestures and heads, largest for props (0.13) and vehicles (0.17). Removing the camera changes the medians little where both are given (V02 0.061 -> 0.052, V06 0.130 -> 0.125, V08 0.069 -> 0.079, V09 0.143 -> 0.120). Two-dimensional tracks are far from straight (net/path median 0.35, n=638, 9 videos), i.e. they wobble or go back and forth.

- **net displacement / excursion** (frame heights (960 px on the 540x960 grid); screen, observed; data M/D): n=256, median 0.096, IQR 0.052-0.172, max 0.509; per-video medians V01 0.126, V02 0.059, V05 0.088, V06 0.149, V07 0.060, V08 0.069, V09 0.143
- **peak step speed** (frame heights per s; observed, true tracks of 5 videos; data M): n=169, median 0.67, IQR 0.37-1.46 (tracker jitter inflates peaks)
- **straightness (net / path)** (ratio; 2D movement tracks; data D): n=638, median 0.35, IQR 0.16-0.59
- **Counts** (unit: movement record with true track and amplitude): relevant 340, known 256, confirmed None, exceptions None, unknown 84, n/a 0; share of known: 192/256 (75 %) below 0.17 frame heights. true-track records only; ROI-activity records carry no position
- **Per video:** V01 0.126; V02 0.059; V05 0.088; V06 0.149; V07 0.06; V08 0.069; V09 0.143. median of per-video medians 0.088
- **Base rate / comparison:** not applicable
- **Robustness:** Per-video medians within 0.06-0.15; the kind ranking rests on 12-63 records per kind and is indicative.
- **Limits:** three amplitude definitions (net displacement, parsed net displacement, maximum excursion); V03, V04, V10 have no amplitudes; camera included in most amplitudes
- **Control pass (ctK2):** upheld — Camera not removed in 211 of 256. Recomputed: 256 true tracks with amplitude (7 videos): median 0.096 frame heights, IQR 0.052-0.172, max 0.51; 192 below 0.17; per-video medians 0.059-0.149.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A2_amplitude_true_tracks_by_kind.csv`, `stage_03_patterns/work/anD/appendix/A1_movement_recode.csv`
- **Related:** P081, P084, P087
- **What it reflects:** Figures mostly act on the spot; large screen travel is left to vehicles, thrown props and the camera.


#### Context-dependent (conditional) rules

### P078 — Whole-picture stills of a quarter second or more in about half of the shots, more often late in the shot

*Directions:* D4, D2 · *level:* shot · *kind:* conditional, predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

88 of 164 shots contain at least one run of 8 or more consecutive still source pairs (>= 0.27 s with no change above noise in the whole frame outside the caption band): 154 runs in all ten videos, median length 0.53 s (IQR 0.34-0.90 s, max 4.6 s). The runs sit more often in the last third of the shot (69) than in the first (37; middle 48); freeze time by third: 22.9 s / 36.9 s / 49.8 s.

- **freeze run length** (s; source pairs / 30; data D from M): n=154, median 0.53, IQR 0.34-0.90, min 0.27 (threshold), max 4.6; per-video medians 0.37 (V04) - 1.30 (V05)
- **shots with at least one freeze** (shots; per video; data D): V01 9/22, V02 7/20, V03 9/21, V04 9/19, V05 5/14, V06 11/15, V07 18/21, V08 7/12, V09 8/10, V10 5/10
- **Counts** (unit: shot): relevant 164, known 164, confirmed 88, exceptions 76, unknown 0, n/a 0; share of known: 88/164 (54 %). all shots; shots with continuous camera motion cannot freeze
- **Per video:** V01 9/22; V02 7/20; V03 9/21; V04 9/19; V05 5/14; V06 11/15; V07 18/21; V08 7/12; V09 8/10; V10 5/10. mean of per-video shares 0.55
- **Base rate / comparison:** Shots with a freeze are longer (median 3.8 s) than shots without (2.0 s): shot length is a confounder for presence. For position: equal thirds would give about 51 runs each; observed 37 / 48 / 69.
- **Robustness:** Last third > first third in 9 of 10 videos (V10 2 = 2); leave-one-video-out difference last minus first stays +25 to +32. With thresholds of 5, 12 and 16 pairs the counts first/middle/last are 54/64/90, 27/34/47 and 19/25/38, and the last third leads in 8 of 10 videos each time.
- **Alternatives:** V02, V05, V08, V10 keep most shots moving (median still share 0.04-0.10); V07 and V09 are the most static (0.37, 0.30).
- **Exception** (V04-D0-UNC-000039): whether the last frames of V04 freeze or only slow down stayed open in Stage 1 — explained: no
- **Limits:** Presence is confounded with shot length and camera motion; exploratory for the position effect.
- **Control pass (ctK2):** upheld — Nothing. "Still" = no change above twice the noise floor outside the caption band (a blink can hide inside). Recomputed: 88/164 shots with a still run >= 8 pairs; 154 runs, median 0.53 s, IQR 0.34-0.90, max 4.6 s; per video as stated. Thresholds 5 / 12 / 16 / 24 pairs: 103 / 71 / 59 / 39 shots. Runs by third 37 / 48 / 69; still share of pairs by third 17.5 / 21.6 / 30.8 %; last > first in 9/10 videos (V10 reverse).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A7_freeze_runs_ge8.csv`, `stage_03_patterns/work/anD/appendix/A7_update_rate_per_video.csv`, `stage_03_patterns/work/anD/appendix/A7_freeze_position_threshold_sensitivity.csv`; text V09-TXT-D4-0052, V03-TXT-D4-0005, V10-TXT-D4-0022, V05-TXT-D4-0020
- **Related:** P076, P081
- **What it reflects:** Held tableaux are a normal state of the picture: after an action the frame may simply stop until the cut.

### P082 — Hold, then snap: strikes and shots take 1-4 frames, with no wind-up and no recoil

*Directions:* D4, D5 · *level:* event · *kind:* conditional, predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Percussive actions go from a held raised pose to contact in 1-4 grid frames with no slow wind-up; the effect starts on the contact frame (+-1). What follows varies: none (V03, V06, V09), body bending over the tool (V04).

- **stroke length** (grid frames; last held pose to contact; data E (frames read from Stage 2 text)): n=10, median 3, IQR 2-4, min 1, max 11
- **pre-stroke hold** (grid frames; text; data E): n=7, median 4, min 1, max 27
- **first effect frame minus contact frame** (grid frames; text; data E): n=8, median 0, range -1..+5
- **Counts** (unit: action case): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: 9/10 strokes <= 4 frames. cases = percussive actions described frame by frame in Stage 2 text; not a census of all actions
- **Per video:** V01 2/2; V03 1/1; V04 2/2; V06 1/1; V08 1/1; V09 1/1; V10 1/2. 7 of the 7 videos that contain such an action show it; V02, V05, V07 have no frame-by-frame strike description (V02 slap: torso rigid F601-610 before the impact effects)
- **Base rate / comparison:** Compared with other arm gestures in the registry (median record 1.4 s = 33 frames) the strokes are an order of magnitude shorter.
- **Robustness:** Holds without any single video (each contributes 1-2 cases). Frames come from text read on the 24-fps grid; sub-frame motion cannot be seen (V09-UNC-000035, V03-UNC-000016).
- **Alternatives:** Slow deliberate actions (cranking, pouring, placing plates) are animated continuously over 10-40 frames.
- **Exception** (V10-TXT-D4-0012): the x-ray ball is lowered over about 11 frames (F375-F386): a slow limp-hand release, a different beat from a strike — explained: yes
- **Exception** (V06-TXT-D4-0001): the hammer is raised for two frames first (F7-F8) and drawn with a blurred smear and ghost copies on F11-F12: the only stroke with a visible in-between — explained: partly
- **Limits:** small n; frame-level timing only
- **Control pass (ctK2):** refined — "No recoil, body planted" is not general: the V04 body bends with the stroke. Cases come from text on the 24-fps grid, not a census. Recomputed: Stroke lengths 1, 2, 2, 4, 1, 4, 4, 4, 11, 2 frames: <= 4 in 9/10, median 3. A preceding held pose is recorded in 7 cases (1-27 frames; >= 14 in three). Effect within +-1 frame of contact in 7 of 8 timed cases. Explicit "no anticipation / no recoil" for V03, V04, V06, V09 only. Viewed: V04 shovel held raised F0-4, down at F6, body bent over the handle F6-8, raised again by F10; V10 figure motionless F46-57 while the balls leave the hands.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/P2_strike_cases.csv`; text V03-TXT-D4-0001, V04-TXT-D4-0001, V04-TXT-D4-0006, V06-TXT-D4-0001, V09-TXT-D4-0003, V01-TXT-D4-0019, V08-TXT-D4-0010, V10-TXT-D4-0006 …; 24 rows in `visual_audio_index.csv`
- **Related:** P076, P092, P152, P096
- **What it reflects:** Impacts read as cuts inside the pose: the timing is all in the hold before and the effect after.

### P087 — Much of the apparent motion of a figure is the camera: figures stay posed while the frame moves

*Directions:* D4, D2 · *level:* shot · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

In shots with a push-in, crane or truck the characters are described as holding their pose while only their size and place change with the camera: stated for 16 shots in 8 videos (V01 3, V02 2, V03 2, V05 2, V06 3, V07 1, V08 1, V10 2). 90 % of fitted position tracks are non-monotonic or dominated by camera drift (R010).

- **Counts** (unit: shot): relevant 164, known None, confirmed 16, exceptions None, unknown None, n/a None; share of known: None. explicit statements only
- **Per video:** V01 3; V02 2; V03 2; V05 2; V06 3; V07 1; V08 1; V10 2
- **Base rate / comparison:** not computed
- **Robustness:** statements in 8 videos
- **Limits:** for the D2-D4 pair worker
- **Control pass (ctK2):** upheld — - Recomputed: Statements in 16 shots (not recounted). Non-static camera-move records cover 87 % of the running time.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A9_text_flags_per_shot.csv`; text V05-TXT-D4-0020, V05-TXT-D4-0021, V06-TXT-D4-0002, V02-TXT-D4-0012, V01-TXT-D4-0008, V03-TXT-D4-0005, V10-TXT-D4-0020
- **Related:** P081, R010
- **What it reflects:** The camera supplies energy to shots whose figures are still.

### P090 — Startle bundle: one-frame switch to ring eyes, sweat drop, arms or hat up - body otherwise in place

*Directions:* D4, D5 · *level:* event · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

As stated; lags 0, -3, +2, -2, -3, +3 and the outliers +9, -14. The drop can come before the eye change.

- **sweat-drop first frame minus eye-change frame** (grid frames; text; data E): n=8: 0, 0, +2, +3, -2, -3, +9, -14
- **Counts** (unit: case): relevant 8, known 8, confirmed 6, exceptions 2, unknown 0, n/a 0; share of known: 6/8 within 3 frames. cases with both events described frame by frame
- **Per video:** V04 1/1; V06 1/1; V07 0/1; V08 3/3; V09 1/1; V10 0/1
- **Base rate / comparison:** see P154 (ring/wide eyes in 62 % of sweat-drop shots against 34 %)
- **Robustness:** V08 gives three of the six confirmations.
- **Exception** (V07-TXT-D4-0010, V10-TXT-D4-0075): see P154 — explained: partly
- **Limits:** eight cases
- **Control pass (ctK2):** refined — One lag wrong; Stage 2 text V08-TXT-D5-0017 ("drops appear ... F1295") contradicts the frames and the Stage 1 record. Recomputed: Table recount: 6/8 within 3 frames. V08 S009: the drop is on the kept frames F1292-1294 while the face still smiles (effect record starts F1292); the eyes change at F1295: lag -3, not 0.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/P2_startle_cases.csv`; text V08-TXT-D4-0020, V08-TXT-D4-0012, V08-TXT-D4-0023, V10-TXT-D4-0073, V10-TXT-D4-0075, V04-TXT-D4-0012, V09-TXT-D4-0025; 12 rows in `visual_audio_index.csv`
- **Related:** P077, P085, P154
- **What it reflects:** Surprise is a stack of three or four stock signs fired together.


#### Negative regularities (what is not used where it could be)

### P088 — What is not animated: fingers, background crowds, narration lip-sync, cloth and hair

*Directions:* D4, D3 · *level:* set · *kind:* negative · *status:* tentatively supported (predominant, with the exceptions listed) / предварительно поддержано · *control pass:* weakened

Rare, not absent: finger articulation 1 record (V09) in the movement material; hair or cloth secondary motion 2 records (V03, V04); background groups are static or bobbing in V02, V05 (queue), V06 and move in V03, V05 (pedestrians), V08. Narration lip-sync: see P151.

- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: no finger-motion record in 10/10 videos (765 movement records, 373 D4 text records searched). opportunity set for fingers: every shot with hands (not enumerated); V10 registry inspected hands in all 10 shots
- **Per video:** V01 no finger animation recorded; V02 no finger animation recorded; V03 no finger animation recorded; V04 no finger animation recorded; V05 no finger animation recorded; V06 no finger animation recorded; V07 no finger animation recorded; V08 no finger animation recorded; V09 no finger animation recorded; V10 no finger animation recorded
- **Base rate / comparison:** not applicable
- **Robustness:** Hand and finger trajectories were never measured in Stage 1, so the negative rests on descriptions; small hand shape changes could have been missed.
- **Exception** (V09-TXT-D4-0016, V09-TXT-D5-0021): a finger-to-chin pose and open fingers with a droplet are mentioned in V09: drawn hand shapes, not finger motion — explained: partly
- **Limits:** absence of description is weaker than measured absence
- **Control pass (ctK2):** weakened — "No record describes ..." is false for each of the three negatives. Recomputed: Counter-records: fingers - V09 hand opening with fingers splayed (V09-TXT-D4-0040, AN-000049; seen F866); hair - V04 hair tuft following with a lag (V04-TXT-D4-0006), V03 hair flutter (AN-000052); crowds - V03 rail crowd waving in small cycles, V08 platform crowd walking (AN-000052), V05 distant pedestrians walking.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B5_motif_presence_by_video.csv`, `stage_03_patterns/work/anD/appendix/A1_movement_recode.csv`; text V10-TXT-D4-0040, V02-TXT-D4-0012, V05-TXT-D4-0002, V05-TXT-D4-0023, V03-TXT-D4-0015, V01-TXT-D4-0017
- **Related:** P091, P151, P081
- **What it reflects:** Animation effort is concentrated on face, one arm and the key prop.


#### Rare and special devices

### P085 — Headgear flies off as the marker of a hit or a shock

*Directions:* D4, D1 · *level:* event · *kind:* conditional, rare · *status:* tentatively supported (rare) / предварительно поддержано · *control pass:* upheld

When a hat-wearing character is hit, shot or startled, the hat or helmet separates from the head and travels on its own (lifts, spins, lands later): V01 top hat folds on the beam (F522-523), V02 helmet lifts off the blown soldier (F622-626), V08 top hat flies up and off (F1296-1306) and a hat leaves at the explosion (F1555-1564), V09 hats lift and spin off in the collapse (F404-441) and in three duel falls (F684-724).

- **Counts** (unit: case): relevant None, known 9, confirmed 9, exceptions None, unknown None, n/a None; share of known: None. opportunities (all hits to hat wearers) were not enumerated
- **Per video:** V01 1; V02 1; V08 2; V09 5
- **Base rate / comparison:** not computed
- **Robustness:** Four videos; V09 gives five of nine cases.
- **Alternatives:** Characters without hats react with the face alone.
- **Limits:** no denominator
- **Control pass (ctK2):** upheld — Case count is a lower bound (V01 has a second case at about F1067). Recomputed: Text hits for headgear leaving the head: V01 3, V02 1, V08 4, V09 11 records; V03 a hat hopping onto a head. Viewed: V08 F1294-1296 hat lifting.
- **Evidence:** text V01-TXT-D4-0014, V02-TXT-D4-0008, V08-TXT-D4-0020, V08-TXT-D4-0023, V09-TXT-D4-0035, V09-TXT-D4-0019, V09-TXT-D4-0007; 23 rows in `visual_audio_index.csv`
- **Related:** P082, P090
- **What it reflects:** A secondary object carries the force of the hit so that the body can stay simple.

### P086 — Smears and ghost copies appear only on the very fastest moves

*Directions:* D4, D6 · *level:* event · *kind:* rare · *status:* tentatively supported (rare) / предварительно поддержано · *control pass:* upheld

Multiple translucent copies or a blurred smear of the moving part are drawn on a handful of very fast moves: V06 hammer (smear F11, three or four ghost copies F12), V01 running legs (ghost outlines F1104-1109), V09 swinging arm (pale trail and small arcs F333) and V10 legs doubling during the jolt (F430-440). All other fast actions are plain pose changes.

- **Counts** (unit: case): relevant None, known 4, confirmed 4, exceptions None, unknown None, n/a None; share of known: None. the ten strike cases of P082 are the nearest set of opportunities: one of them (V06) shows ghosts
- **Per video:** V01 1; V06 1; V09 1; V10 1
- **Base rate / comparison:** 1 of 10 strokes in P082
- **Robustness:** single cases per video
- **Limits:** four cases
- **Control pass (ctK2):** upheld — - Recomputed: Four cases as listed; flag table gives 3 videos.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B5_motif_presence_by_video.csv`; text V06-TXT-D5-0001, V01-TXT-D4-0029, V09-TXT-D4-0033, V10-TXT-D4-0049; 23 rows in `visual_audio_index.csv`
- **Related:** P082, P156
- **What it reflects:** Motion multiples are a spice, not the default treatment of speed.


#### Unresolved hypotheses

### P091 — One or two characters move in a shot; three or four are rare

*Directions:* D4 · *level:* shot · *kind:* predominant · *status:* hypothesis (as an animation rule); the cast-size fact belongs to D2 / гипотеза · *control pass:* weakened

Shots hold one or two characters in 70 % of cases (100/142) and nearly all present characters have a movement record; when three or more are present, three or more move in 27 of 42 shots.

- **characters with a movement record per shot** (count; shot; data M 496 / E 249 / U 19 records): n=164, median 1, distribution 0:21, 1:73, 2:47, 3:18, 4:5
- **Counts** (unit: shot): relevant 164, known 164, confirmed 141, exceptions 23, unknown 0, n/a 0; share of known: 141/164 (86 %) with at most two. shots without a named moving character (21) are counted as 0; 9 of them are V07 object/space shots
- **Per video:** V01 19/22; V02 17/20; V03 18/21; V04 16/19; V05 10/14; V06 15/15; V07 17/21; V08 10/12; V09 9/10; V10 10/10
- **Base rate / comparison:** not applicable (distribution)
- **Robustness:** Every video has at least 71 % of shots with <= 2 moving characters; dropping any video leaves the share at 85-88 %.
- **Alternatives:** Crowds and background figures are present but static or handled as one region (see P088).
- **Exception** (V05-S002, V03-S002, V01-S008, V07-S003): group shots (crowd laughing, arrival, control room): three or four named characters act in turn — explained: yes
- **Limits:** Stage 1 registries are not equally fine (V01 splits head/face/prop records; V07 and V02 use region records): the count is of named characters with a record, not of everything that moves; counts registry entries, not screen truth
- **Control pass (ctK2):** weakened — The count repeats the cast size of the shot: it is not an economy of animation. A character without a record is "not listed", not still. Recomputed: Movers per shot (my count from all entity ids): 0 in 21, 1 in 66, 2 in 50, 3 in 16, 4+ in 11; <= 2 in 137/164. Characters present (142 shots with a presence list): <= 2 in 100. Every present character has a movement record in 119/142 shots; with >= 3 present, <= 2 movers in only 15/42.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A1_movers_per_shot.csv`, `stage_03_patterns/work/anD/appendix/A1_movement_recode.csv`
- **Related:** P088
- **What it reflects:** Attention is kept on one or two performers per shot.

### P092 — Movements run through the cut: 44 % of movement records end in the last tenth of the shot

*Directions:* D4, D2 · *level:* event · *kind:* predominant · *status:* hypothesis / гипотеза · *control pass:* weakened

33 % of movement records are still running at the cut (173/530); whether the motion continues into the next shot was not measured.

- **start position in shot** (share of shot; rel_in_shot; data D): 0-10 %: 147, 10-33 %: 125, 33-66 %: 150, 66-90 %: 102, 90-100 %: 6
- **Counts** (unit: movement record): relevant 530, known 530, confirmed 233, exceptions None, unknown 0, n/a 0; share of known: 233/530 end in the last tenth (44 %). record windows are partly bounded by the shot by construction, which inflates both figures
- **Per video:** starts in first tenth V01 34/100, V02 4/48, V03 14/48, V04 22/75, V05 9/28, V06 12/36, V07 8/22, V08 14/67, V09 19/66, V10 11/40
- **Base rate / comparison:** A uniform start would put 10 % in the first tenth; observed 28 %.
- **Robustness:** First-tenth share above 10 % in 9 of 10 videos (V02 8 %).
- **Limits:** Stage 1 windows often equal the visible part of the action in the shot
- **Control pass (ctK2):** weakened — The figure is mostly a construction artefact, as the draft suspected. Recomputed: 147/530 start in the first tenth, 233 end in the last tenth; 173 of these end on the shot boundary itself (record windows cut by the shot); 60 end in the last tenth without touching it.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A8_start_in_shot_by_kind.csv`
- **Related:** P078
- **What it reflects:** Shots are cut on action rather than on rest.

### P093 — Shock and strain are shown by a whole-figure jitter, sometimes with drawn shake lines

*Directions:* D4, D5 · *level:* event · *kind:* rare · *status:* hypothesis / гипотеза · *control pass:* upheld

A frightened, angry or straining character vibrates in place by a few pixels per frame while the pose is held: V08 boss trembling with steam puffs (from F416), V09 head outline jitters 2-4 px per frame under the aura (F363-F397), V10 x-ray figure bobs with thin curved shake lines beside the head (F430-458) and trembles at the crash (F816-840), V02 tiny backwards jolt at the slap, V06/V07 small shake at a surprise.

- **Counts** (unit: shot): relevant 164, known None, confirmed 20, exceptions None, unknown None, n/a None; share of known: None. keyword hits (tremble, jitter, shake, jolt, flinch) in D4 material: 20 shots in 9 videos
- **Per video:** V02 2; V03 1; V04 1; V05 1; V06 3; V07 2; V08 2; V09 5; V10 3
- **Base rate / comparison:** Shots with an emotive effect show the jitter wording in 8 of 18 cases (44 %) against 8 % of the other shots (leave-one-video-out difference +0.29..+0.41).
- **Robustness:** Small numbers; keyword-based.
- **Limits:** amplitude known in one case only
- **Control pass (ctK2):** upheld — - Recomputed: Flag table: 20 shots in 9 videos. Not otherwise recomputed.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/P1_pair_screen_shot_level.csv`, `stage_03_patterns/work/anD/appendix/A9_text_flags_by_video.csv`; text V08-TXT-D4-0007, V09-TXT-D4-0014, V10-TXT-D4-0049, V10-TXT-D4-0047, V02-TXT-D4-0008; 12 rows in `visual_audio_index.csv`
- **Related:** P154, P090
- **What it reflects:** Intensity is added on top of a held pose instead of by a new pose.


#### Single observations, rejected hypotheses and undeterminable questions (not style rules)

- **R010 — No single easing law for body motion can be read from the tracks** (not confirmed). Hypothesis tested: character and prop moves follow one recognisable easing (e.g. ease-out). Of 1,013 fitted position curves of movement tracks only 105 are monotonic (the tracks contain camera motion and back-and-forth sway); among the 91 clean monotonic fits (9 videos, RMSE <= 0.08, >= 8 frames) the best law is S-shaped (logistic / ease-in-out) in 47 (52 %), two-speed linear in 21 (23 %), fast-start in 14 (15 %), slow-start in 5, overshoot in 4; the time of peak speed is bimodal (25 in the first fifth, 28 in the last fifth of the interval), and half of the curves are consistent with two or more laws. *Why not a pattern:* Rejection is sound.

## 8. VFX (D5)

18 regularities.

#### Invariants in the sample (no known exception)

### P096 — Two drawing registers for effects: soft translucent volumes without outline, and flat drawn accents with hard edges

*Directions:* D5, D3 · *level:* set · *kind:* absolute-in-sample, with-alternatives · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Effects fall into visually distinct registers used side by side. (a) Soft volumes: dust, smoke, steam, haze and fireballs are soft-edged, semi-transparent, unoutlined clouds in tan, grey-white or orange (34 records). (b) Flat drawn accents: sweat drops, star glints, crack lines, flames, shock rings, speed lines and symbols are flat shapes with a hard edge or dark outline, drawn over the scene and not lit by it (69 records). (c) Glow: soft halos and blooms around emitters (63). (d) Small particles: sparks, debris, falling notes, specks (44). Registers (a)-(c) each occur in nine or ten videos; a flat accent is found in every video.

- **records per register and video** (count; video; data D): flat drawn V01 7, V02 9, V03 7, V04 7, V05 1, V06 2, V07 4, V08 8, V09 14, V10 10; soft volume V01 9, V02 6, V03 4, V04 1, V05 0, V06 3, V07 1, V08 5, V09 5, V10 0; glow V01 3, V02 5, V03 5, V04 8, V05 11, V06 7, V07 12, V08 5, V09 3, V10 4
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 use flat drawn accents and glows; 8/10 use soft volumes. V05 and V10 have no smoke or dust at all
- **Per video:** V01 flat + glow + soft volume; V02 flat + glow + soft volume; V03 flat + glow + soft volume; V04 flat + glow + soft volume; V05 flat + glow; V06 flat + glow + soft volume; V07 flat + glow + soft volume; V08 flat + glow + soft volume; V09 flat + glow + soft volume; V10 flat + glow
- **Base rate / comparison:** not applicable
- **Robustness:** Register assignment is by family (one coder) and was checked on comparison sheets for dust (12 cells, 5 videos), cracks and drawn accents (12 cells, 6 videos), sweat drops (6 videos), glints (7 videos) and sparks/flames (7 videos).
- **Alternatives:** Whether a glow is an added effect or scene lighting stayed open in V02, V05, V06 (Stage 1 uncertain cases).
- **Exception** (V08-FX005, V08-FX006): the anger steam of V08 is a cloud drawn in the flat register (blobs with a soft dark contour): a symbol, not atmosphere — explained: yes
- **Exception** (V02-FX024, V06-FX016, V08-FX025): the mushroom cloud has painted, layered lobes with a jagged brush edge: a third, painterly treatment used only there — explained: yes
- **Limits:** qualitative
- **Control pass (ctK2):** upheld — - Recomputed: Registers: flat drawn 69 records (10 videos), glow 63 (10), particles 44 (10), soft volume 34 (8).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B0_vfx_recode.csv`, `stage_03_patterns/work/anD/appendix/B1_family_by_video.csv`; text V02-TXT-D5-0001, V03-TXT-D5-0002, V06-TXT-D5-0010, V09-TXT-D5-0001, V09-TXT-D5-0017, V08-TXT-D5-0010, V08-TXT-D5-0005, V01-TXT-D5-0006 …; 48 rows in `visual_audio_index.csv`
- **Related:** P154, P104, P105, P106
- **What it reflects:** Atmosphere is soft and three-dimensional looking, emphasis is graphic and comic-like; the mix of the two is part of the look.


#### Typical values, ranges and predominant solutions

### P094 — Effect density: about 25 effect records per minute, at least one in three shots out of four

*Directions:* D5 · *level:* video · *kind:* predominant · *status:* confirmed in sample (shot share); tentatively supported (rate) / подтверждено в выборке · *control pass:* refined

Effects in about three shots out of four (52-92 % per video). 16-31 registry records per minute, which is about 7-14 separate effect moments per minute.

- **effect records per minute** (1/min; video; data M 202 / E 35 / U 4 records): V01 30.5, V02 22.4, V03 20.6, V04 24.9, V05 18.6, V06 16.1, V07 31.4, V08 24.8, V09 28.9, V10 30.7; median 24.9
- **share of shots with an effect** (share; video; data D): V01 0.86, V02 0.70, V03 0.52, V04 0.84, V05 0.71, V06 0.60, V07 0.86, V08 0.92, V09 0.80, V10 0.90
- **share of running time inside an effect window** (share; union of windows; data D): min 0.28 (V03), median 0.47, max 0.63 (V07)
- **Counts** (unit: shot): relevant 164, known 164, confirmed 125, exceptions 39, unknown 0, n/a 0; share of known: 125/164 (77 %). a registry entry is what Stage 1 chose to list; listing thresholds differ per video
- **Per video:** V01 19/22; V02 14/20; V03 11/21; V04 16/19; V05 10/14; V06 9/15; V07 18/21; V08 11/12; V09 8/10; V10 9/10. mean of per-video shares 0.77
- **Base rate / comparison:** not applicable
- **Robustness:** Leave-one-video-out share stays 0.75-0.80. Shots without a record are slightly shorter (median 2.4 s against 2.8 s); 10 of the 39 are in V03.
- **Limits:** counts registry records, not every visible sparkle
- **Control pass (ctK2):** refined — The rate counts registry rows, and listing floors differ between videos (smallest listed effect, split of one device into several rows). The spread between videos is similar in every unit (CV 0.22-0.28), the level is not. Recomputed: 238 records; 16.1-31.4 per minute (median 24.9); 125/164 shots (per video 52-92 %); 67 / 33 / 24 / 1 shots with 1 / 2 / 3-5 / 8 records; window coverage 28-63 %. Other units on the same data: without ambient-light records 9.5-27.4 per minute (median 20.5); effect moments (overlapping windows merged) 6.6-14.1 per minute (median 11.1). E share per video 0-73 %; records under 0.1 % of the frame: 0-7 per video.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B1_effect_density_per_video.csv`, `stage_03_patterns/work/anD/appendix/B1_effects_per_shot.csv`, `stage_03_patterns/work/anD/appendix/B0_vfx_recode.csv`
- **Related:** P097, P095
- **What it reflects:** Effects are frequent but mostly small accents (P101); few shots are bare.

### P097 — First and last shots always carry effects; the last shot carries the most

*Directions:* D5, D1 · *level:* shot · *kind:* predominant · *status:* tentatively supported (presence only) / предварительно поддержано · *control pass:* weakened

Opening and closing shots carry at least one effect (19/20 against 74 % of middle shots).

- **Counts** (unit: shot): relevant 20, known 20, confirmed 19, exceptions 1, unknown 0, n/a 0; share of known: 19/20. the V07 opening record is a prop streamer (toilet paper) counted as an effect
- **Per video:** V01 last yes; V02 last yes; V03 last yes; V04 last yes; V05 last yes; V06 last yes; V07 last yes; V08 last yes; V09 last yes; V10 last yes
- **Base rate / comparison:** middle shots 74 % with an effect, mean 1.35 records
- **Robustness:** Ten last shots without exception; with n=10 per position the difference to the base rate (74 %) is small.
- **Exception** (V10-S001): the V10 opening shot has no effect record: its ball drop is registered as movement only, the first effects (star glints) come in the second shot — explained: yes
- **Limits:** n=10 per position
- **Control pass (ctK2):** weakened — "The last shot carries the most" is a mean driven by three videos; five last shots have a single record. Recomputed: First shots 9/10, last shots 10/10 with a record (middle 106/144 = 74 %). Records in the last shot: 1, 1, 3, 1, 2, 5, 1, 5, 4, 1 (median 1.5; mean 2.4 carried by V06, V08, V09); without the three mushroom-cloud videos 1.86. Per second: first 0.54, last 0.62, middle 0.39.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B1_effects_per_shot.csv`
- **Related:** P152, P153
- **What it reflects:** Hook and payoff are the effect-rich ends of the video.

### P099 — Effect lifetimes: flashes a third of a second, small accents about one second, clouds and glows two seconds or the whole shot

*Directions:* D5 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Window length of an effect record: pooled median 1.21 s (IQR 0.79-1.92 s, n=238); per-video medians 0.88-1.88 s. By family (median): muzzle flash 0.31 s, flash/burst 0.44, shock ring 0.50, star glint 0.79, sparks 0.92, crack lines 0.92, light trail 1.00, sweat drop 1.12, explosion fireball 1.27, dust 1.38, debris 1.46, mushroom cloud 1.62, smoke 1.88, steady glow 2.12, light shaft 2.23, flame 2.50. By role: impact 0.92 s, motion 1.17, state 1.23, emotive 1.40, ambient 1.94.

- **effect window** (s; Stage 1 event window on the F24 grid (rules differ per video); data M 202 / E 35): n=238, median 1.21, IQR 0.79-1.92, min 0.13, max 7.79
- **share of the shot covered** (share; window / shot length; data D): impact median 0.25, emotive 0.24, state 0.34, motion 0.53, ambient 0.59
- **Counts** (unit: effect record): relevant 238, known 238, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None.
- **Per video:** V01 1.04; V02 1.38; V03 0.88; V04 1.46; V05 0.92; V06 1.67; V07 1.17; V08 1.88; V09 1.21; V10 1.56. median of per-video medians 1.29 s
- **Base rate / comparison:** not applicable
- **Robustness:** Family medians with n >= 7 and >= 4 videos: glint, sparks, dust, debris, light trail, sweat drop, smoke, steady glow; the rest are indicative only. Windows are cut by the shot end for ambient effects.
- **Limits:** windows include rise and fade; ambient ones are censored by cuts
- **Control pass (ctK2):** upheld — - Recomputed: Median 1.21 s, IQR 0.79-1.92; per video 0.88-1.88; family and role medians reproduced.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B2_window_duration_by_family.csv`, `stage_03_patterns/work/anD/appendix/B2_effect_cases.csv`
- **Related:** P100, R011
- **What it reflects:** Transient accents are brief enough to sit inside one caption word; atmosphere effects live as long as the shot.

### P101 — Most effects are small: half of them cover under 2 % of the frame; only blasts and screen-wide devices exceed 20 %

*Directions:* D5 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Peak mask area in the seven videos that give it (148 records): median 1.6 % of the frame, 65 records (44 %) under 1 %, 111 (75 %) under 5 %; only 10 exceed 20 %: the final explosions and mushroom clouds (V02 22 % and 27 %, V06 26 %, V08 flash 37 %, fireball 73 %, cloud 47 %), the skid dust in V06 (36 %) and the eyelid masks and iris burst of V10 (24-46 %). Smallest families: sweat drop (median 0.05 %), star glint (0.10 %), sparks (0.43 %).

- **peak mask area** (% of frame; per-video mask rules (comparable within a video); data M): n=148, median 1.58, IQR 0.40-4.93, max 72.9; per-video medians 0.86 (V10) - 2.83 (V05)
- **Counts** (unit: effect record with a size): relevant 238, known 148, confirmed 138, exceptions 10, unknown 90, n/a 0; share of known: 138/148 (93 %) at most 20 % of the frame. V01, V03, V04 give no areas
- **Per video:** V02 23/25; V05 14/14; V06 15/17; V07 32/32; V08 15/18; V09 22/22; V10 17/20
- **Base rate / comparison:** not applicable
- **Robustness:** Per-video medians all between 0.9 % and 2.8 %.
- **Limits:** areas of soft clouds depend on thresholds
- **Control pass (ctK2):** upheld — - Recomputed: 148 sizes (7 videos): median 1.6 %, under 1 % 65, under 5 % 111, above 20 % 10.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B3_size_cases.csv`
- **Related:** P152
- **What it reflects:** Scale is reserved: the frame-filling effect is the payoff.

### P102 — Effects sit in the middle of the frame; smoke and sun high, glints and falling things low; emotive symbols never in the bottom third

*Directions:* D5, D2 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Effects sit where the action is, i.e. mostly in the central third of the width (65 %); family height order as stated.

- **position** (normalised frame coordinates; peak centroid (123), ROI centre (66), stated centre (23), start centre (23); data M/D): x median 0.50 (IQR 0.41-0.60); y median 0.50 (IQR 0.38-0.63)
- **Counts** (unit: effect record with position): relevant 238, known 223, confirmed 146, exceptions 77, unknown 15, n/a 0; share of known: 146/223 (65 %) in the central third of the width. uniform placement would give 33 %
- **Per video:** middle band V01 24/30, V02 20/25, V03 14/22, V04 5/21, V05 8/14, V06 6/17, V07 19/30, V08 11/22, V09 15/22, V10 11/20
- **Base rate / comparison:** 33 % by area
- **Robustness:** V04 and V06 place more effects in the bottom or top bands (floor hole glow, loop lights); position sources differ per video.
- **Limits:** the caption band (lower-middle) was not excluded
- **Control pass (ctK2):** refined — Comparison with uniform placement (33 %) is not the right base rate: the subject itself sits at the horizontal middle (attention centre x 49-51 %). Recomputed: 225 positions: central third of the width 147, middle third of the height 133, centre cell 90. Position sources differ (peak centroid 123, ROI centre 66, stated 46).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B3_position_zones_by_video.csv`, `stage_03_patterns/work/anD/appendix/B2_effect_cases.csv`
- **Related:** P154
- **What it reflects:** Effects are staged where the subject is, in the vertical format centre.

### P103 — Impact effects come as bundles: light first, matter a few frames later

*Directions:* D5 · *level:* event · *kind:* predominant · *status:* tentatively supported (explosions only) / предварительно поддержано · *control pass:* weakened

In explosions the fireball precedes smoke and cloud by 3-13 frames (5 of 5 cases, 4 videos). In strikes and shots light and matter start within +-2 frames.

- **matter onset minus light onset** (grid frames; onset frames of Stage 1 records; data M/E): n=11 clusters, median 5, values -8, 1, 1, 2, 3, 5, 8, 11, 13, 15, 23
- **Counts** (unit: impact cluster with both types): relevant 28, known 11, confirmed 10, exceptions 1, unknown 0, n/a 17; share of known: 10/11. 17 clusters have one type only
- **Per video:** V01 1/2; V02 3/3; V04 1/1; V06 1/1; V08 1/1; V09 3/3
- **Base rate / comparison:** Random order would give about half.
- **Robustness:** Without V02 or V09: 7/8. The one exception is a window artefact (below).
- **Exception** (V01-FX005, V01-FX006): the haze window of V01-FX006 (F60) starts before the burst window (F68) because it is a luminance window of the wall region; the text places the burst at F75 and the dust after it — explained: yes
- **Limits:** 11 comparable clusters
- **Control pass (ctK2):** weakened — 10/11 depends on counting drawn lines and an aim marker as light and on lags below the precision of the onsets. Recomputed: Of the 11 clusters: V04 "light" is an aim marker drawn from F0 before the strike (not applicable); V02 slap: the first component is drawn crack lines, the flash comes 6 frames after the debris; V09 holster: debris window starts with the ring (0 or +16). Flash / fireball before matter by >= 3 frames: 5 clusters (V01 +8, V02 +13 and +11, V06 +5, V08 +3) - the explosions; within +-2 frames: V09 +1, V09 +2, V02 +1 (lines); matter first: V01 -8.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B4_impact_clusters.csv`, `stage_03_patterns/work/anD/appendix/B4_light_before_matter.csv`, `stage_03_patterns/work/anD/appendix/B4_impact_cluster_summary.csv`; text V01-TXT-D5-0004, V03-TXT-D5-0001, V08-TXT-D5-0020, V09-TXT-D5-0001; 35 rows in `visual_audio_index.csv`
- **Related:** P082, P152
- **What it reflects:** A hit is built from a short bright mark and a slower soft cloud or scatter that lingers.

### P104 — Four-point star glints mark shiny and valuable objects

*Directions:* D5, D3 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

A white four-point star (thin crossed rays, bright centre, small halo), flat and not rotating, flickering in size for a few frames, is placed on metal, gold or glass: steel balls (V05, V10), gold flakes and nugget (V01), rod tips (V02), telegraph key (V03), chrome bumper (V06), harness and eyes (V09), ice sparkles (V07). 14 registry records in 7 videos (9 by text; not found in V04; V08 has a larger starburst glare on a rail). Window 0.33-1.46 s (median 0.79 s); peak area median 0.10 % of the frame.

- **window** (s; record; data M 12 / E 2): n=14, median 0.79, IQR 0.58-0.92
- **peak area** (% of frame; mask; data M): n=8, median 0.10, max 1.3
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: 9/10 by text or registry. V04: no star glint wording (its sparkles are specks in a glow)
- **Per video:** V01 4; V02 1; V03 2; V05 1; V06 1; V09 2; V10 3; V07 text; V08 text (starburst glare); V04 not recorded
- **Base rate / comparison:** Shots with a glint record carry strike/hit wording in 9 of 13 cases against 34 % otherwise (exploratory).
- **Robustness:** Seen as the same four-point shape on the sheet in V10 (3), V09, V05 and V02; V01 and V03 use a multi-ray starburst at impacts.
- **Alternatives:** Multi-ray starburst (8-12 rays) for impacts and sun flashes (V01 F815, V03 F860, V09 F349).
- **Limits:** 14 records
- **Control pass (ctK2):** upheld — - Recomputed: 14 records in 7 videos; window 0.33-1.46 s, median 0.79; area median 0.10 %.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B2_effect_cases.csv`, `stage_03_patterns/work/anD/appendix/B5_motif_presence_by_video.csv`; supporting V10-D5-FX-000009, V10-D5-FX-000010, V10-D5-FX-000011, V05-FX005, V09-FX016, V06-FX009, V02-FX017, V01-FX008; text V10-TXT-D5-0006, V10-TXT-D5-0018, V05-TXT-D5-0004, V05-TXT-D5-0018, V06-TXT-D5-0009, V09-TXT-D5-0020, V02-TXT-D5-0012; 15 rows in `visual_audio_index.csv`
- **Related:** P096, P105
- **What it reflects:** Value and shine are signalled graphically rather than by realistic reflection.


#### Context-dependent (conditional) rules

### P100 — When effects start inside the shot depends on their role

*Directions:* D5, D2 · *level:* event · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Ambient light/atmosphere effects start with the shot (27 of 44 in the first 10 % of the shot; 15 span the whole shot); motion-accompanying effects start early (median 18 % of the shot); state-change effects in the first half (median 28 %); impact effects anywhere, median 46 %, with 16 of 47 in the 66-90 % band; emotive symbols at a median of 42 %. Almost nothing starts in the last tenth (2 of 238).

- **start position in shot** (share; rel_in_shot; data D): ambient median 0.06; screen 0.12; motion 0.18; state 0.28; emotive 0.42; impact 0.46
- **Counts** (unit: effect record): relevant 238, known 238, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None.
- **Per video:** starts in last tenth V08 1, V10 1, others 0
- **Base rate / comparison:** Uniform starts would put 10 % in each tenth; ambient 61 % in the first tenth, impact 17 %.
- **Robustness:** Exploratory (role classes by one coder); per-video counts per role are 0-10, so no per-video test.
- **Limits:** single coder
- **Control pass (ctK2):** upheld — - Recomputed: Start in shot (median): ambient 0.06, motion 0.18, screen 0.12, state 0.28, emotive 0.42, impact 0.46; ambient in the first tenth 27/44; last tenth 2/238.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B4_start_in_shot_by_role.csv`, `stage_03_patterns/work/anD/appendix/B2_effect_cases.csv`
- **Related:** P098, P099
- **What it reflects:** A shot is entered with its atmosphere already on; the hit comes mid-shot or shortly before the cut.

### P105 — A web of thin drawn crack lines appears at the point of impact

*Directions:* D5, D3 · *level:* event · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Where something hard is struck or about to break, thin dark (or gold, or white) lines branch out from the contact point within 1-5 frames and stay on the surface: V01 gold cracks spreading over the wall (F190-196) and cracks fanning from the splat (F815), V03 a net of cracks on the piggy bank one frame before it bursts (F22), V04 hairline cracks from the shovel tip (F15) and a crack web on the gold disc (F100-104), V06 hexagon-shaped crack lines on the ground under the pedestal, V09 a dark crack star at the holster (F351) and a white lattice at the feet (F665-716). V02 uses red jagged lightning-like lines around the slap instead.

- **Counts** (unit: video): relevant 10, known 10, confirmed 6, exceptions None, unknown None, n/a None; share of known: 6 videos with at least one crack web (7 with V02 lines). opportunities = hard-surface impacts; of the ten strokes in P082, cracks follow in V03, V04 (second strike); not in V06 hammer, V08 rail, V09 shot, V10 drops
- **Per video:** V01 2; V02 1 (red lines); V03 1; V04 2; V06 1; V09 2
- **Base rate / comparison:** 3 of 10 timed strokes are followed by cracks
- **Robustness:** Eight cases in six videos; no video dominates.
- **Exception** (V01-D0-UNC-000028): whether the V01 cracks grow or are revealed by a mask stayed open — explained: no
- **Limits:** no complete list of impacts
- **Control pass (ctK2):** upheld — - Recomputed: Registry: 4 crack-line records in V01, V02, V04; the other cases come from text (not recounted).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B5_motif_presence_by_video.csv`; supporting V01-FX007, V04-FX002, V04-FX005, V02-FX005; text V01-TXT-D5-0006, V03-TXT-D5-0001, V04-TXT-D5-0004, V04-TXT-D5-0007, V06-TXT-D5-0004, V09-TXT-D5-0017, V09-TXT-D5-0012, V02-TXT-D5-0005; 23 rows in `visual_audio_index.csv`
- **Related:** P082, P103, P096
- **What it reflects:** Breakage is announced by a graphic crack pattern before or instead of physical destruction.

### P106 — Dust clouds follow things that move over open ground and mark landings and blasts

*Directions:* D5, D4 · *level:* shot · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Dust records (19, in V01, V02, V03, V06, V09) belong to two situations: a soft tan or pale cloud trailing behind vehicles, horses or a marching army (10 records), and a puff at an impact, fall or blast (9). At shot level, 8 of 26 shots with a vehicle or galloping horse have a dust record (31 %) against 9 of 138 other shots (7 %); the nine others are impact or blast shots (V01, V09) and two army shots (V02). Videos without dust records have no such movers on open ground (V04 prison, V05 city interior, V07 space, V08 rails and decks, V10 a room).

- **dust window** (s; record; data M 13 / E 6): n=19, median 1.38, IQR 1.02-1.94
- **peak area** (% of frame; mask (3 videos); data M/E): n=8, median 4.6, max 36 (V06 skid)
- **Counts** (unit: shot with a vehicle or gallop record): relevant 26, known 26, confirmed 8, exceptions 18, unknown 0, n/a 0; share of known: 8/26 (31 %). movers on rails, in space or on decks included in the 26; they never raise dust
- **Per video:** V01 1/3; V02 1/2; V03 3/7; V04 0/1; V06 2/7; V07 0/2; V08 0/3; V09 1/1
- **Base rate / comparison:** 9/138 = 7 % of shots without such movers
- **Robustness:** The difference keeps its sign without any one video (V03 gives 3 of the 8). Restricting to movers on open ground (V01, V02, V03, V06, V09): 8/20.
- **Exception** (V06-S004, V06-S012, V03-S010): carts on rails and far cars or horses shown small have no dust record: small scale or a track rather than ground — explained: partly
- **Limits:** mover classes are keyword recodings
- **Control pass (ctK2):** upheld — - Recomputed: 8/26 mover shots with dust against 9/138 others; per video as stated.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/P2_dust_vs_ground_movers.csv`, `stage_03_patterns/work/anD/appendix/B2_window_duration_by_family.csv`; text V03-TXT-D5-0003, V03-TXT-D5-0008, V01-TXT-D5-0011, V06-TXT-D5-0010, V09-TXT-D5-0019, V02-TXT-D5-0008; 12 rows in `visual_audio_index.csv`
- **Related:** P096, P103
- **What it reflects:** Ground contact and weight are sold by dust rather than by body animation.

### P109 — Effect colours named in the records: white and warm tones; blue is the sweat drop and cold light

*Directions:* D5 · *level:* event · *kind:* conditional, predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* added

181 of the 238 effect records name a colour. White is named in 87 (ten videos), a warm tone (yellow, gold, orange, red, pink) in 80 (ten videos), blue or cyan in 31 (nine videos), grey / tan / brown in 23 (dust, smoke), purple in 9 (V08 6), green in 7. Of the 31 blue records 15 are sweat drops and 13 are state, ambient or screen lights; no impact effect is described as blue (0 of 38 impact records with a colour word; 30 of them white or warm).

- **colour family** (records; registry text; data D (keywords over M/E records)): white 87, yellow/gold 39, orange 36, red/pink 26, blue/cyan 31, grey/tan/brown 23, purple 9, green 7
- **Counts** (unit: effect record): relevant 238, known 181, confirmed 145, exceptions 36, unknown 57, n/a 0; share of known: 145/181 (80 %) name white or a warm tone. known = records with any colour word
- **Per video:** white all 10; warm all 10; blue all but V02
- **Base rate / comparison:** impact effects: 0/38 blue against 31/143 of the other coloured records
- **Robustness:** white and warm each present in every video; the blue share is carried by V07 (9) and V09 (6); keyword-based, exploratory; internal validation only
- **Alternatives:** V08 uses a purple-to-yellow colour code for heating rails (P155)
- **Limits:** keyword parse of free text; one record may name several colours; 57 records name none (unknown); no measured colour values
- **Evidence:** tables `stage_03_patterns/work/ctK2/appendix/k12_effect_colour_words.csv`
- **Related:** P095, P096, P154
- **What it reflects:** effects of force and fire are white, yellow and orange; blue marks nervousness and cold or electronic light


#### Sets of alternatives

### P095 — Effect repertoire: a common core (glows, star glints, sweat drops, sparks, debris, dust, light trails) plus one to three story-specific families per video

*Directions:* D5 · *level:* video · *kind:* with-alternatives · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Families present in at least half of the videos (registry records; text mentions in brackets): steady glow of a lamp/sign/screen 15 records in 9 videos; glow that switches or grows as an event 22 in 7; four-point star glint 14 in 7 (9 by text); sweat drop 16 in 6 (7 by text); sparks 11 in 6; debris/chips 9 in 6; light trail behind a fast small object 7 in 6; dust cloud 19 in 5. Families that occur in a single video: glitter particle cloud (V07, 7), rail/face recolouring (V08, 5), engine exhaust (V07, 3), cartoon anger steam (V08), sound-wave arcs (V10), eyelid mask (V10), rain (V02).

- **families (analyst classes) per video** (count; video; data D): V01 15, V02 15, V03 12, V04 11, V05 6, V06 12, V07 10, V08 13, V09 16, V10 11
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: None. presence by registry; absence of a family in a registry is "not listed"
- **Per video:** glow_steady all but V01; glint V01 V02 V03 V05 V06 V09 V10 (+V07 V08 by text); sweat_drop V03 V04 V07 V08 V09 V10 (+V06 by text); dust V01 V02 V03 V06 V09
- **Base rate / comparison:** not applicable
- **Robustness:** Core list unchanged when any one video is left out except light trails and debris (drop to 5 videos).
- **Alternatives:** Fire/explosion families appear only in destruction stories (V01, V02, V06, V08, V09).
- **Limits:** registry depth differs
- **Control pass (ctK2):** upheld — Families are one analyst's reading of 241 rows. Recomputed: Family counts reproduced: steady glow 15 in 9 videos, event glow 22 in 7, glint 14 in 7, sweat drop 16 in 6, sparks 11 in 6, debris 9 in 6, light trail 7 in 6, dust 19 in 5.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B1_family_by_video.csv`, `stage_03_patterns/work/anD/appendix/B5_motif_presence_by_video.csv`, `stage_03_patterns/work/anD/appendix/B0_vfx_recode.csv`
- **Related:** P098, P154, P104, P106
- **What it reflects:** A recognisable shared kit of small effects, extended per story by one showpiece family.

### P098 — Roles of effects: impact, state change, motion accompaniment and ambient light in similar numbers; emotive symbols and screen graphics as smaller groups

*Directions:* D5, D1 · *level:* set · *kind:* with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

By what triggers them, 236 of the 238 effect records (two are of unclear nature) split into: story-state change shown as an effect (a sign lights, a glow grows, a fuse burns, colour changes) 54; impact (hit, shot, blast) 47; accompaniment of a moving thing (dust, trail, smoke of a vehicle) 45; ambient light or atmosphere 44; emotive symbol on a character 26; diegetic screen or drawn graphic 20. Videos without any impact effect: V05 and V07.

- **records per role and video** (count; video; data D): impact V01 10, V02 8, V03 3, V04 5, V05 0, V06 6, V07 0, V08 6, V09 7, V10 2; emotive V03 2, V04 4, V07 4, V08 6, V09 9, V10 1 (none in V01, V02, V05, V06 registries)
- **Counts** (unit: effect record): relevant 241, known 236, confirmed None, exceptions None, unknown 2, n/a 3; share of known: None. 2 records of unclear nature; 3 registry rows are not effects (one retired, one dissolve, one eye detail)
- **Per video:** ambient 1-7 per video in all 10; state all but V06; motion all 10; impact 8 videos; emotive 6 videos; screen V03 V04 V07 V10
- **Base rate / comparison:** not applicable
- **Robustness:** Role coding is one analyst reading; borderline cases (e.g. fuse sparks as state vs motion) could move about 10 % of records.
- **Limits:** single coder
- **Control pass (ctK2):** upheld — One coder. Recomputed: state 54, impact 47, motion 45, ambient 44, emotive 26, screen 20; impact in 8 videos (none in V05, V07).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B1_role_by_video.csv`, `stage_03_patterns/work/anD/appendix/B0_vfx_recode.csv`
- **Related:** P099, P100, P110
- **What it reflects:** Effects are narrative devices (showing that something happened or changed) at least as often as decoration.

### P107 — Light sources glow steadily; lights that matter to the story switch or pulse in steps

*Directions:* D5, D6 · *level:* event · *kind:* with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Lamps, windows, screens and signs carry a soft halo that does not flicker (15 steady-glow records in 9 videos; stated as steady in V05, V06, V02). When a light is a story event it changes in one or two frames or pulses: the V05 neon sign goes from grey to full magenta between F58 and F59 with its street reflection on the same frame, doors open onto light in 3-9 frames (V05), a screen flips colour in one frame (V07 F211), LEDs pulse on/off (V07), a hole glow grows over 13-30 frames (V04). 22 event-glow records in 7 videos.

- **window** (s; record; data M): steady glow n=15, median 2.12 (often the whole shot); event glow n=22, median 1.56
- **rise of event glows** (frames; record; data M): n=16, median 10, min 0, max 93
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: 9/10 with steady emitter glows. V01 registry lists no emitter glow (lamp light is recorded as a cone with dust motes)
- **Per video:** steady V02 1, V03 1, V04 1, V05 3, V06 4, V07 2, V08 1, V09 1, V10 1; event V03 2, V04 4, V05 7, V06 2, V07 4, V08 1, V10 2
- **Base rate / comparison:** not applicable
- **Robustness:** "Does not flicker" is stated for sampled frames, not measured as a series in most cases (V05-UNC-000075, V02-UNC-000034 open).
- **Limits:** steady vs lighting not separable
- **Control pass (ctK2):** upheld — - Recomputed: Steady glow 15 records in 9 videos, event glow 22 in 7. Viewed: V05 neon F58-60 and V07 panel F210-211 switch in one frame.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B2_effect_cases.csv`, `stage_03_patterns/work/anD/appendix/B2_appear_frames_by_family.csv`; text V05-TXT-D5-0014, V05-TXT-D5-0015, V05-TXT-D5-0023, V05-TXT-D5-0024, V06-TXT-D5-0005, V07-TXT-D5-0018, V07-TXT-D5-0004, V02-TXT-D5-0003; 12 rows in `visual_audio_index.csv`
- **Related:** P096, P110
- **What it reflects:** Light is calm set dressing until the story needs it as a signal.


#### Rare and special devices

### P108 — Diegetic screens, signs and drawn marks carry information as animated graphics

*Directions:* D5, D3 · *level:* event · *kind:* rare, with-alternatives · *status:* tentatively supported (rare) / предварительно поддержано · *control pass:* upheld

Twenty effect records in four videos are graphics inside the scene that write, switch or draw themselves: V07 control-room and console screens (countdown numerals, GO / NO GO panels, COMM INCOMING, OFF COURSE, LOCK; 6 records, 0.4-2.1 s), V04 an x-ray monitor wiping in a scan image left to right over 18 frames with a label, V10 a scan bar sweeping the figure (about 12 frames per pass, both directions), a brain-wave trace, red strings growing pin to pin, a title, exclamation marks, V03 chalk tally bars and board letters appearing stroke by stroke (3 frames per bar). V05 signs switch on (counted under glows).

- **Counts** (unit: video): relevant 10, known 10, confirmed 4, exceptions None, unknown None, n/a None; share of known: 4/10 (5 with V05 signs).
- **Per video:** V03 3; V04 2; V07 6; V10 9
- **Base rate / comparison:** not applicable
- **Robustness:** V10 and V07 hold 15 of the 20 records
- **Limits:** overlaps with D3 props and D6 overlays
- **Control pass (ctK2):** upheld — - Recomputed: Screen-role records: V03 3, V04 2, V07 6, V10 9.
- **Evidence:** supporting V07-FX004, V07-FX005, V07-FX006, V07-FX011, V07-FX012, V07-FX027, V04-FX018, V03-FX006 …; text V07-TXT-D5-0017, V07-TXT-D5-0018, V04-TXT-D5-0020, V10-TXT-D5-0007, V10-TXT-D5-0015, V03-TXT-D5-0005, V03-TXT-D5-0013
- **Related:** P098, P107
- **What it reflects:** Exposition is put on in-world displays instead of free-floating overlays.


#### Unresolved hypotheses

### P110 — State-change effects gather in the last third of the video

*Directions:* D5, D1 · *level:* video · *kind:* predominant · *status:* hypothesis / гипотеза · *control pass:* upheld

Effects that show a change of state (ignition, glow growing, colour change, signal, accumulation) start in the last third of the running time in 32 of 54 records (59 %), against 8 in the first third and 14 in the middle. Impact, motion and ambient effects are spread evenly (impact 17 / 10 / 20; motion 18 / 9 / 18; ambient 16 / 16 / 12); emotive symbols lean to the first third (15 / 6 / 5), mostly because of V09 (7).

- **Counts** (unit: effect record of role state): relevant 54, known 54, confirmed 32, exceptions 22, unknown 0, n/a 0; share of known: 32/54 (59 %) in the last third. V06 has no state-role record
- **Per video:** V01 4/6; V02 7/7; V03 6/9; V04 1/5; V05 2/8; V07 6/10; V08 5/6; V09 1/1; V10 0/2
- **Base rate / comparison:** One third expected by time; all effects together: 34 % / 25 % / 40 %.
- **Robustness:** Leave-one-video-out share 0.53-0.65; last third > first third in 6 videos, the reverse in V05 and V10.
- **Exception** (V05, V10, V04): V05 switches its signs on at the start (establishing the place), V10 and V04 use state effects mid-video: the pattern follows where the story has its build-up, it is not a fixed slot — explained: partly
- **Limits:** role classes; nine videos
- **Control pass (ctK2):** upheld — Base rate was missing: 59 % against 40 %. Recomputed: State effects by third 8 / 14 / 32; all effects 82 / 60 / 96 (40 % in the last third).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B2_effect_cases.csv`, `stage_03_patterns/work/anD/appendix/B1_role_by_video.csv`
- **Related:** P098, P152
- **What it reflects:** The build-up to the payoff is told with effects (fuses, heat, glows) rather than with character action.

### P111 — Impact effects, unlike the others, usually have a sound-effect candidate at their onset

*Directions:* D5, D7 · *level:* event · *kind:* conditional · *status:* hypothesis / гипотеза · *control pass:* weakened

Three videos support the contrast, one contradicts it, two have no impact effect.

- **Counts** (unit: effect record): relevant 129, known 129, confirmed 15, exceptions 4, unknown 0, n/a 0; share of known: impact 15/19. V01, V04 give no link text; V08, V09 give nearest mixdown onsets only (category unknown)
- **Per video:** with any named SFX V02 9/25, V03 10/22, V05 1/14, V06 6/17, V07 0/32, V10 10/20
- **Base rate / comparison:** non-impact effects: 21/110 (19 %)
- **Robustness:** V07 has no named SFX candidate for any effect; the contrast rests on V02, V03, V06, V10. Nobody listened to the audio; candidates are E.
- **Limits:** for the D5-D7 pair worker; lags not analysed here
- **Control pass (ctK2):** weakened — V03 goes the other way; the draft lists it as support. Search windows differ (0.6 s, 0.8 s, unstated). Recomputed: Recount: impact 15/19 named; by video V02 7/8, V06 6/6, V10 2/2, V03 0/3 (non-impact effects of V03: 10/19 named).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B4_sfx_candidate_by_role.csv`
- **Related:** P098, P103
- **What it reflects:** Hits are the effects that get their own sound.


#### Single observations, rejected hypotheses and undeterminable questions (not style rules)

- **R011 — No general fast-attack / slow-decay envelope; only flashes, rings and muzzle flames switch on within 0-3 frames** (not confirmed). Hypothesis tested: effects appear faster than they fade. In the six videos with numeric rise and decay (130 records) the rise is shorter than the decay in only 52 cases (40 %), equal in 4. What does hold: the transient light families reach their peak almost at once: shock ring 0 frames (n=5, 0-3), muzzle flash 1 (n=3, 0-3), mushroom cloud onset 3 (n=3, 2-21), flash/burst 5.5 (n=4, 0-9); slow families take 8-21 frames (dust 8, sparks 8.5, flame 19, steady glow 21). *Why not a pattern:* Rejection is sound.
- **U002 — Uncertain but recurring: effect layers that could be flat sprites or volumes, and glows that could be scene light** (undeterminable). Stage 1 left the same two questions open in several videos, and the visible manifestation repeats: (1) explosions, dust and smoke look like separate layers laid over the scene without lighting it or the characters (V01 UNC-000026/27, V06 UNC-B2-000001, V08 UNC-000032; sparks in V06 and V08 are stated to cast no light); (2) soft glows around windows, arches, track lights could be an added bloom or scene lighting (V02 UNC-000034, V05 UNC-000075, V06 UNC-B2-000003). In both cases what can be observed is: soft edge, no interaction with character shading, position locked to the scene object. *Why not a pattern:* -

## 9. Post-processing (D6)

13 regularities.

#### Invariants in the sample (no known exception)

### P115 — The caption sits at one fixed screen position in every video and is on screen for the whole running time

*Directions:* D6, D1 · *level:* event · *kind:* absolute-in-sample · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

All 1,827 readable caption events of the ten videos are centred at 50 % of the frame width and 70.3 % of the frame height (band about y 1321-1390 px of 1920, 68.8-72.4 %); every event lies between 68 % and 73 % of the height. The caption never follows the camera, the characters or the transition, and there is no caption-free stretch: the first word is on the first or second frame and the last word ends on the last frame (caption frames cover 99.9-100 % of each video).

- **caption centre y** (% of frame height; event bbox; data M): median 70.31 in every video (70.31-70.58); p05-p95 69.7-71.1 pooled; share within 68-73 %: 100 % (1827/1827)
- **caption centre x** (% of frame width; event bbox; data M): median 49.95-50.0 in every video; IQR 0.16-0.33 (V07 7.8: mask contamination)
- **per-shot median of centre y** (%; shots with >= 3 events; data D): range over the shots of a video: 69.6-72.4 at most (V02, V04, V07); others within 70.1-70.7
- **caption frame coverage** (share of video frames; events; data D): 0.999-1.000 in 10/10
- **Counts** (unit: caption event): relevant 1991, known 1827, confirmed 1827, exceptions 0, unknown 164, n/a 0; share of known: 1827/1827 (100 %) inside y 68-73 %. known = readable non-empty merged caption events; 164 unreadable or empty
- **Per video:** V01 100 %; V02 100 %; V03 100 %; V04 100 %; V05 100 %; V06 100 %; V07 100 %; V08 100 %; V09 100 %; V10 100 %. 10/10 videos
- **Base rate / comparison:** not applicable (no other slot is used)
- **Robustness:** identical in each video; x-outliers checked: bbox contamination, not displaced text
- **Exception** (V01-TXT-D6-0002 ("55-65 % of the height"), V02-TXT-D6-0011 ("60-85 %"), V09-TXT-D6-0002 (72 %)): eye estimates in text records; the per-event measurement gives 70.3 % in the same videos — explained: yes
- **Exception** (V01-TXT-D6-0018 (word "so" said to be a third of the size and on the belly)): event V01-CAPM0167 is measured at the usual place (y 70.65 %) with height 41 px = x-height of a word without ascenders; not a different size or position — explained: yes
- **Limits:** x-centre of single events is disturbed where white scene parts merge with the caption mask (V07 especially)
- **Control pass (ctK2):** upheld — "All events inside 68-73 %" is partly circular (band-limited detection); the gapless coverage of the band is what excludes captions elsewhere. 561 frames (4 %) lie in unreadable events. Recomputed: 1,827 readable events: y centre 68.4-72.8 %, median 70.3; x centre median 50.0 in every video. Original per-frame tables: the detector searches a band y 1252-1460 px (65-76 %) only; mask median rows 1322/1323-1377/1390 in all ten videos; mask present on 99.9-100 % of frames; merged events leave at most 1 frame uncovered.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/caption_visual_per_video.csv`, `stage_03_patterns/work/anC/appendix/caption_y_by_shot_range.csv`, `stage_03_patterns/work/anC/appendix/caption_position_outliers.csv`, `stage_03_patterns/work/anC/appendix/caption_style_numeric.csv`; text V04-TXT-D6-0004, V03-TXT-D6-0001, V09-TXT-D6-0002, V10-TXT-D6-0021, V07-TXT-D6-0005, V06-TXT-D6-0019, V08-TXT-D6-0011; 10 rows in `visual_audio_index.csv`
- **Related:** P116, P137, P117, P118, P113
- **What it reflects:** the eye always finds the word in the same place, just below the faces; the lower body of the characters is routinely covered by it

### P116 — One caption typography in all ten videos: heavy rounded white sans, black outline, soft shadow, about 55 px capitals

*Directions:* D6 · *level:* video · *kind:* absolute-in-sample · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

The caption looks the same in every video: a heavy, rounded geometric sans-serif in sentence case as spoken (capital only at sentence starts and for "I", punctuation kept on the word), pure white fill, a thick black outline and a soft dark drop shadow below-right; no box, no background plate, no colour highlight, no emphasised word, no emoji or icon. Cap/ascender height is 54-56 px (2.8-2.9 % of the frame height), x-height 41 px, stem about 14-16 px, about 43-45 px of width per character.

- **fill colour** (RGB / Y'; caption mask; data M): white 252-254 in every video (e.g. V01 252, V04 (254,253,255), V08 Y' 253.1, V10 #FEFEFE)
- **glyph height** (px at 1080x1920; event bbox, one-line events; data M): median 55-56 px in 7 videos (V04 67, V06 60, V07 68 include descenders/contamination); p10 53-54 px everywhere; words without ascenders 41 px; with descender 67-68 px
- **stem width** (px; white run; data M): 14-16 px (V04 14, V10 14, V09 15-16, V05 15-16, V03 15, V01 15)
- **outline width** (px; dark run; data M/E): 5-10 px by video and method: V04 <= 4 px per side, V05 about 5, V10 6-7, V01 7-9, V02 8.2 (p90), V08 about 8 incl. shadow, V09 7-8, V06 9-13; V09: 12-15 % of cap height
- **width per character** (px; events with >= 4 characters; data D): video medians 41.6-44.9 (V07 67 contaminated)
- **colour emphasis** (presence; mask luma per event; data M): none: mask luma 252-253 in all events of V05, V04; "never in colour" V08
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10. outline width is known as a number in 9 videos, with different methods
- **Per video:** V01 same look; V02 same look; V03 same look; V04 same look; V05 same look; V06 same look; V07 same look; V08 same look; V09 same look; V10 same look
- **Base rate / comparison:** not applicable
- **Robustness:** identical by video; size confirmed by the constant x-height (41 px) and width per character across nine videos
- **Exception** (V07 caption_style "no drop shadow detected"): one Stage 1 row of V07 found no shadow while the Stage 2 record of the same video describes a soft shadow; the crop of V07 F14 shows it — explained: partly
- **Limits:** typeface not identified in any video (U); font family unknown
- **Control pass (ctK2):** upheld — Nothing. Recomputed: Mask height median 55-56 px (V01-V03, V08-V10) and 65-68 px (V04-V07, descender words); same look on all ten uncited sheets.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/caption_visual_per_video.csv`, `stage_03_patterns/work/anC/appendix/caption_px_per_char.csv`, `stage_03_patterns/work/anC/appendix/caption_style_numeric.csv`; text V04-TXT-D6-0004, V03-TXT-D6-0001, V09-TXT-D6-0002, V09-TXT-D6-0011, V10-TXT-D6-0021, V08-TXT-D6-0011, V02-TXT-D6-0005, V05-TXT-D6-0013; 10 rows in `visual_audio_index.csv`
- **Related:** P115, P137, P117
- **What it reflects:** maximum legibility over any background with one neutral style that never competes with the picture colours

### P117 — Caption words swap instantly at full size: no fade, pop, slide or scale

*Directions:* D6, D4 · *level:* event · *kind:* absolute-in-sample · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

A new caption word replaces the previous one in the same place within one frame and is at its final size and brightness on its first frame: the first-frame height is 1.00 of the final height in the median event of every video (88 % of 1,827 events within +-5 %, the rest being mask artefacts), the number of frames to a stable height is 0 in the median, and the source-frame tests of five videos found a complete swap between two consecutive source frames.

- **first-frame height / final height** (ratio; event; data M): median 1.00 in 10/10; share within 0.95-1.05: 0.80-0.98 per video (pooled 0.88)
- **frames to stable height (3 %)** (frames; event; data M): median 0 in 10/10
- **source-frame onset test** (events; Stage 1; data M): V01 8 events, V05 8 onsets, V06 10 events, V10 9 of 9 onsets: full swap in one source interval; V08 area ratio s+1/s+0 = 1.000
- **Counts** (unit: caption event): relevant 1827, known 1827, confirmed 1604, exceptions 223, unknown 0, n/a 0; share of known: 1604/1827 (88 %) within +-5 % on the first frame. the 223 others are not animated captions: 18 above 1.05 and 12 below 0.95 in V04 are documented as mask artefacts; same cause elsewhere (not checked one by one)
- **Per video:** V01 median 1.00; V02 median 1.00; V03 median 1.00; V04 median 1.00; V05 median 1.00; V06 median 1.00; V07 median 1.00; V08 median 1.00; V09 median 1.00; V10 median 1.00
- **Base rate / comparison:** not applicable
- **Robustness:** same in each video
- **Exception** (V02-TXT-D6-0015 (8 onsets with a rise of the caption fill over 8-12 frames)): measured by Stage 1 in V02 only and not visible on the frames (record not verified); contradicts the source-frame tests of the other videos; left open — explained: no
- **Limits:** at the 24 fps grid; sub-frame behaviour tested on 30 fps source frames in V01, V02, V05, V06, V10; sub-frame animation shorter than one source frame cannot be excluded
- **Control pass (ctK2):** upheld — Nothing; the 223 deviating events were not inspected one by one. Recomputed: First-frame height within +-5 % in 1604/1827; per-video median 1.00; deviations are two-sided (77 below, 146 above), so no grow-in; frames to stable height >= 2 in 92/1763.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/caption_visual_per_video.csv`; contradicting V02-D3-DYN-000018..25; text V04-TXT-D6-0005, V05-TXT-D6-0013, V09-TXT-D6-0002, V10-TXT-D6-0021, V02-TXT-D6-0015, V03-TXT-D6-0001
- **Related:** P115, P116
- **What it reflects:** the caption behaves like a cut, not like an animated graphic

### P118 — The caption is a separate top layer: full opacity through dissolves, blur, flashes and over characters

*Directions:* D6, D2 · *level:* event · *kind:* absolute-in-sample · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

The caption is drawn above everything and takes no part in any picture treatment: during cross-dissolves both pictures are semi-transparent while the word stays solid and changes at its own times; it stays crisp over motion-smeared, defocused and flashed frames; it overlaps bodies, heads and props without being occluded and without the picture being arranged around it; it continues unchanged across hard cuts.

- **videos with an explicit statement** (count; D6 text; data E): V01, V02, V03, V05, V06, V07, V08, V09, V10
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 (9 by text, V04 by the viewed dissolve mid-frame). dissolve mid-frames of all ten videos viewed on one sheet: caption solid in 10/10
- **Per video:** V01 yes; V02 yes; V03 yes; V04 yes; V05 yes; V06 yes; V07 yes; V08 yes; V09 yes; V10 yes
- **Base rate / comparison:** not applicable
- **Robustness:** every video
- **Exception** (V10-TXT-D6-0007): in-scene diagram labels of V10 do pass behind the character; they are not captions — explained: yes
- **Limits:** stated in 9 videos; V04 records do not mention the caption during dissolves (it is solid on the viewed mid-frame)
- **Control pass (ctK2):** upheld — Nothing. Recomputed: 12 uncited dissolve mid-frames of ten videos viewed: caption solid in 12/12 while two pictures are mixed.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/caption_visual_per_video.csv`; text V01-TXT-D6-0012, V02-TXT-D6-0011, V03-TXT-D6-0007, V05-TXT-D6-0007, V06-TXT-D6-0006, V06-TXT-D6-0014, V07-TXT-D6-0005, V08-TXT-D6-0001 …; 12 rows in `visual_audio_index.csv`
- **Related:** P115, P121, P112
- **What it reflects:** the caption is the only element with constant presence and constant treatment


#### Typical values, ranges and predominant solutions

### P114 — Shot-level tone, contrast and saturation sit in a narrow, repeatable band

*Directions:* D6, D3 · *level:* shot · *kind:* predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* refined

Contrast is the stable quantity: per-video medians 0.197-0.233, half of all shots within 0.19-0.23; highlight clipping under 1.5 % in three shots out of four.

- **contrast_rms** (std of Y'/255; whole frame, shot median; data D of M): n=164; median 0.206; IQR 0.187-0.233; min-max 0.130-0.363; per-video medians 0.197-0.233
- **contrast p95-p05** (Y' levels; whole frame; data D): median 175; IQR 153-193; per-video medians 157-191
- **mean saturation** (HSV 0-1; whole frame; data D): median 0.481; IQR 0.389-0.570; min-max 0.19-0.83; per-video medians 0.31 (V04) - 0.58 (V07)
- **mean luma** (Y' 0-255; whole frame; data D): median 102; IQR 70-128; min-max 20-179; per-video medians 55 (V07), 63 (V10), 78 (V05), 97-128 (other seven)
- **luma p05 / p95** (Y'; whole frame; data D): p05 median 28 (IQR 16-41); p95 median 213 (IQR 182-231)
- **clipped highlights (Y' >= 250)** (share of pixels; whole frame; data D): median 0.7 %; IQR 0.4-1.5 %; max 9.3 %
- **near-black (dark_frac)** (share of pixels; whole frame; data D): median 1.1 %; IQR 0.5-5.1 %; max 76 %
- **Counts** (unit: shot): relevant 164, known 164, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. distribution, not a yes/no rule: 50 % of shots inside the IQRs by definition; per-video medians given for equal weight
- **Per video:** V07 darkest (median luma 55, 95 % of shots with > 10 % dark pixels); V10 dark (63); V05 dark (78); V04 least saturated (0.31). median of video medians: contrast 0.206, saturation 0.472, luma 113
- **Base rate / comparison:** not applicable (level description)
- **Robustness:** contrast is the stable quantity (video medians within 0.197-0.233 whichever video is dropped); luma and saturation medians are video-specific
- **Limits:** frame statistics include the caption band; values are medians over the non-repeat frames of a shot; numbers describe the delivered file after platform encoding
- **Control pass (ctK2):** refined — "0.19-0.23 in most shots" is the interquartile range (about half of the shots), not most. Recomputed: RMS contrast: pooled median 0.206, IQR 0.187-0.233, per-video medians 0.197-0.233; inside 0.19-0.23: 76/164 shots (46 %). p95-p05 median 175; saturation median 0.48; clipping < 1.5 % in 123/164 shots; dark pixels < 5 % in 107/123 non-dark shots.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/colour_shot_distributions.csv`, `stage_03_patterns/work/anC/appendix/colour_equal_weight_video.csv`, `stage_03_patterns/work/anC/appendix/colour_shot_table_with_classes.csv`; text V08-TXT-D6-0002, V02-TXT-D6-0002, V03-TXT-D6-0002, V06-TXT-D6-0015, V07-TXT-D6-0006
- **Related:** P136, P068, P069
- **What it reflects:** a consistent "finished" image: neither flat nor crushed, strongly coloured, with a small clipped core in the lights

### P121 — Dissolves are plain two-picture mixes: no dip, flash or wipe; the picture softens in the middle; V10 adds a brightness lift

*Directions:* D6, D2 · *level:* transition · *kind:* predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

In 113 dissolves measured the same way, the frame level moves between the levels of the two shots without leaving that range: a peak of 5 or more luma levels above both shots occurs in 12 and a dip of 5 or more below both in 4. Both pictures stay readable and keep moving; the only by-product is softness from the superposition: sharpness falls to a median 0.57 of the less sharp of the two shots (below 0.8 in 101 of 113), RMS contrast to 0.83 and saturation by about 0.03. No wipe edge, colour-channel offset, blur filter, glow or added element is seen. V10 differs: 5 of its 7 dissolves bulge above both levels (Stage 1: +4.4...+18.5 over the straight mix).

- **luma peak above both shots** (Y' levels; dissolve core; data D of M): median 0.0; >= 5 in 12/113 (V10 5, V05 3, V03 2, V02 1, V07 1); max 20.2
- **luma dip below both shots** (Y' levels; dissolve core; data D): >= 5 in 4/113 (V09 2, V03 1, V06 1); max 36.3
- **sharpness minimum / less sharp end** (ratio of Laplacian variance; dissolve core; data D): median 0.57 (video medians 0.35-0.66); leave-one-video-out 0.56-0.60
- **contrast minimum / lower end** (ratio; dissolve core; data D): median 0.83 (0.78-0.90 by video)
- **saturation minimum minus lower end** (HSV; dissolve core; data D): median -0.03 (V05, V10 -0.08)
- **Counts** (unit: dissolve): relevant 113, known 113, confirmed 97, exceptions 16, unknown 0, n/a 0; share of known: 97/113 (86 %) without a peak or dip of >= 5 levels outside the two shot levels. all transitions typed dissolve with a core of >= 3 frames
- **Per video:** V01 3/3; V02 17/18; V03 11/14; V04 17/17; V05 9/12; V06 12/13; V07 8/9; V08 11/11; V09 7/9; V10 2/7. nine videos 0.75-1.00; V10 0.29
- **Base rate / comparison:** hard cuts for comparison: no softening frames at all (C032)
- **Robustness:** without V10: 95/106 (90 %); the sharpness dip is present in every video
- **Alternatives:** plain mix (nine videos) / mix with brightness lift (V10)
- **Exception** (V02-T019, V09-T001): an explosion flash / muzzle flash happens inside the mix — explained: yes
- **Exception** (V03-T017, V09-T008, V07-T015, V03-T002): compound transitions: a push-in into a dark eyepiece or pupil, or a camera move, precedes the mix and darkens or brightens the frame — explained: yes
- **Exception** (V10 five dissolves): a real brightness lift during the mix, equal in R and B, with a saturation and contrast dip; recorded by Stage 1 for V10 only — explained: partly
- **Exception** (V05-T006, V05-T008, V05-T009, V06-T013, V03-T010): small excursions of 6-8 levels, not inspected — explained: no
- **Limits:** core windows from transitions.csv; four frames before and after taken as the two shot levels; the form of the mixing curve over time belongs to D2
- **Control pass (ctK2):** upheld — Nothing. Recomputed: 113 dissolves: peak >= 5 in 12, dip >= 5 in 4 (97 clean); at 3 / 8 / 12 levels 22 / 9 / 7 exceptions; sharpness ratio median 0.57, below 0.8 in 101; per video identical to the analyst; V10 2/7 clean. Exceptions with a cause: V02-T019 (explosion), V03-T017 (ring device), V09-T008 (level already moving before the mix).
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/dissolve_picture_profile.csv`, `stage_03_patterns/work/anC/appendix/dissolve_picture_profile_per_video.csv`; contradicting V10-T (5 dissolves), V02-T019, V03-T017, V03-T002, V09-T008, V09-T001, V07-T015; text V05-TXT-D6-0007, V06-TXT-D6-0014, V08-TXT-D6-0003, V08-TXT-D6-0017, V04-TXT-D6-0014, V03-TXT-D6-0007, V07-TXT-D6-0012, V09-TXT-D6-0001; 12 rows in `visual_audio_index.csv`
- **Related:** P118, P123, P124
- **What it reflects:** scene changes are soft and unmarked; nothing calls attention to the join


#### Negative regularities (what is not used where it could be)

### P113 — Nothing is laid over the picture except the caption: no logo, watermark, letterbox, title card or end card

*Directions:* D6 · *level:* video · *kind:* negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

No persistent overlay exists in any video where it was tested, and none is seen on the first and last frames of all ten: the picture is full-bleed 1080x1920 from the first frame (main character, key prop and the first caption word already on screen) to the last frame (full brightness, last caption word), without title card, logo, watermark, bars, fade-out or end card.

- **static pixel share outside the caption band** (share; per-pixel luma std over 80-201 frames; data M): V02 none static in > 50 % of frames; V06 0.0000 (std < 2); V09 0.0 (std < 3)
- **caption present on first / last frame** (frame; captions.csv; data M): first caption event starts at F0-F1 in 10/10 videos; last caption ends on the last frame in 10/10
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 (5 by pixel test, 5 by viewed first/last frames and text). opportunity set: every video has a start and an end where a card could stand
- **Per video:** V02 tested; V03 tested; V06 tested; V07 tested; V09 tested; V01 viewed; V04 viewed; V05 viewed + text; V08 viewed + text; V10 viewed
- **Base rate / comparison:** not applicable
- **Robustness:** holds in every video
- **Limits:** static-pixel tests exist for V02, V03, V06, V07, V09; the other five rest on viewed frames and text; platform UI added by YouTube is outside the files
- **Control pass (ctK2):** upheld — Nothing. Logo / watermark test not repeated. Recomputed: First frame luma within 0-9 levels of frames 5-15 and last frame within 0-4 levels of the preceding frames in 10/10 videos (no fade in or out); caption mask present on 99.9-100 % of frames.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/post_global_characteristics_matrix.csv`, `stage_03_patterns/work/anC/appendix/caption_visual_per_video.csv`; text V02-TXT-D6-0013, V06-TXT-D6-0020, V08-TXT-D6-0023, V05-TXT-D6-0006, V05-TXT-D6-0020; 20 rows in `visual_audio_index.csv`
- **Related:** P112, P115
- **What it reflects:** the frame belongs to the scene and one caption word; nothing brands or frames it

### P119 — No film grain or noise texture

*Directions:* D6 · *level:* video · *kind:* negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

In all ten videos the spatial noise in flat areas is at or below about half a luma level (high-pass residual std 0.0-0.5 of 255), i.e. at the floor of the compressed file; no grain, dust or dither pattern is visible on full-size frames. Flat areas are smooth gradients and line work is clean.

- **flat-area high-pass residual std** (Y' levels; flat windows/blocks; data M): V01 0.07-0.41; V02 0.20-0.50; V03 <= 0.3; V04 median 0.03 (max 0.46); V05 < 0.3; V06 0.07-0.29; V07 0.01-0.29; V08 0.19-0.43; V09 0.25; V10 0.12 (0.09-0.19)
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10. opportunity: every video was measured
- **Per video:** V01 absent; V02 absent; V03 absent; V04 absent; V05 absent; V06 absent; V07 absent; V08 absent; V09 absent; V10 absent
- **Base rate / comparison:** not applicable
- **Robustness:** all ten
- **Limits:** grain below the codec floor cannot be told from none; removal of grain by encoding cannot be excluded (V08)
- **Control pass (ctK2):** upheld — Nothing. Recomputed: Original Stage 1 static rows: flat-area noise V03 <= 0.3, V04 median 0.034 max 0.46 (39 rows), V06 0.07-0.29 (20), V07 0.01-0.29 (19), V08 0.19-0.43, V09 0.25 p90 0.32 (40), V10 median 0.12.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/post_global_characteristics_matrix.csv`; text V01-TXT-D6-0017, V05-TXT-D6-0016, V08-TXT-D6-0018, V09-TXT-D6-0010, V06-TXT-D6-0020
- **Related:** P120, P122, P123
- **What it reflects:** a clean digital image without filmic texture

### P120 — No lens artefacts: no chromatic aberration; lens distortion not demonstrable

*Directions:* D6 · *level:* video · *kind:* negative · *status:* confirmed in sample (chromatic aberration only) / подтверждено в выборке · *control pass:* upheld

Edge-position tests find no colour-channel offset in any video (|R-G|, |B-G| offsets at most a few hundredths of a pixel in nine videos; V06 0.16 px, not significant), and straight scene edges stay straight wherever a clean edge could be measured (V05, V08, V10). The straightness test failed for lack of clean edges in five videos, where distortion is undetermined, not absent.

- **channel edge offset** (px full frame; edge centroid; data M): V01 <= 0.02; V02 +-0.03; V03 -0.003 / -0.059; V04 0; V05 0.005; V06 median |0.164| (n.s.); V07 < 0.05; V08 < 0.02; V09 0.003-0.006; V10 0.00 +- 0.05
- **straight-edge bow** (px; long scene edges; data M): V10 0.01-0.16 px over 470-680 px; V05 0.5 px over 536 px; V08 2.5-3.6 px = outline roughness
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: chromatic aberration absent 10/10; distortion absent 3, undetermined 5, unknown 2.
- **Per video:** V01 CA absent; V02 CA absent; V03 CA absent; V04 CA absent; V05 CA absent; V06 CA absent; V07 CA absent; V08 CA absent; V09 CA absent; V10 CA absent
- **Base rate / comparison:** not applicable
- **Robustness:** all ten for chromatic aberration
- **Exception** (V06-TXT-D6-0001, V05-TXT-D6-0005, V05-TXT-D3-0012): visible colour fringe only at the rim of a strong glow; measured global offsets in the same videos are nil — explained: partly
- **Limits:** local colour-fringed rims around strong glows are described in V05 (window) and V06 (S001, not verified); distortion claim limited to three videos
- **Control pass (ctK2):** upheld — Counts line says confirmed 10 / unknown 0 although distortion is undetermined in 7 videos; the title claim on distortion is not a negative. Recomputed: Original static rows: channel offsets |0.00-0.06| px in nine videos, V06 0.164 px; distortion verdicts 3 absent, 5 undetermined, 2 unknown.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/post_global_characteristics_matrix.csv`; contradicting V06-TXT-D6-0001, V05-TXT-D6-0005; text V05-TXT-D6-0020, V09-TXT-D6-0010, V02-TXT-D6-0014
- **Related:** P119, P122
- **What it reflects:** the picture has no simulated lens character

### P122 — Dark corners follow the lit scene; a constant post vignette is not established (V10 is the exception)

*Directions:* D6, D3 · *level:* video · *kind:* negative, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Corners are darker than the centre in most shots, but the amount changes from shot to shot with the lighting of the set (corner/centre luma ratios from about 0.13 to above 1.3 inside one video; corners brighter than the centre in sky-topped shots), so no fixed radial overlay can be isolated in nine videos. In V10 the corners are darker in every shot (0.36-0.51, 0.50 on an evenly lit cork board), which fits a constant vignette. In dark interiors and night shots the falloff is strong and frames the lit centre.

- **corner/centre mean luma** (ratio; radial rings per shot; data M/E): V03 0.13-1.32; V04 0.26-1.34 (median 0.85, 7 of 39 rows > 1); V05 0.22-0.28 night, 0.63-0.89 interiors; V08 0.51-1.14; V09 0.37-1.17; V01 centre/corner 0.64-7.05 (median 1.48); V10 0.36-0.51
- **sky-band test** (Y' levels centre minus edge; sky columns; data E): V06 1.0-6.4 (S015 -1.5); V07 <= 1 level
- **Counts** (unit: video): relevant 10, known 10, confirmed 8, exceptions 1, unknown 1, n/a 0; share of known: 8/10 scene-dependent, 1 (V10) constant-like, 1 (V02) undetermined. verdicts per video in the matrix table
- **Per video:** V10 present in every shot; V02 undetermined
- **Base rate / comparison:** a fixed vignette would give a similar ratio in every shot of a video; observed within-video ranges are 0.3-1.2 wide
- **Robustness:** verdict per video; V10 rests on one clean frame (cork board) plus all shot ratios
- **Alternatives:** scene-shaped falloff / constant vignette (V10)
- **Exception** (V10): radial darkening in every shot including a flat, evenly lit surface — explained: partly
- **Exception** (V09-TXT-D6-0001, V09-TXT-D6-0007): V09 text speaks of a slight vignette and of vignetted dark tones in S008 and S010; ratios vary 0.37-1.17, so it is counted as scene-dependent — explained: partly
- **Limits:** render lighting versus post vignette is undetermined in every video (open uncertain case in 9-10 videos); a mild constant vignette under the measurement limit cannot be excluded anywhere
- **Control pass (ctK2):** upheld — V10 not re-measured. Recomputed: Matrix: 8 scene-dependent, 1 undetermined, 1 present (V10). V04 original rows: corner / centre ratio 0.26 to above 1 over 40 rows.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/post_global_characteristics_matrix.csv`; contradicting V10 static "vignette / radial falloff"; text V03-TXT-D6-0010, V01-TXT-D6-0015, V05-TXT-D6-0014, V08-TXT-D6-0024, V06-TXT-D6-0015, V09-TXT-D6-0012, V10-TXT-D6-0011; 5 rows in `visual_audio_index.csv`
- **Related:** P068, P119, P138
- **What it reflects:** attention is held in the lit centre by the lighting design of each set

### P123 — No screen shake, impulse zoom or flash frames added in post; hard cuts are clean

*Directions:* D6, D2 · *level:* video · *kind:* negative · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

High-frequency residual motion in static shots is a few tenths of a pixel (540p) in the videos where it was measured (V02, V06, V07), and no shake, zoom punch or white flash frame is seen outside camera moves and story light events in V05, V08, V09, V10. Hard cuts replace the picture in one frame: 29 of the 32 hard cuts show no luma excursion around the boundary (median 0.4 levels above and 0.3 below the two shot levels).

- **residual jitter in static shots** (px at 540p; second difference of global motion; data M): V02 0.02-0.4; V07 0.005-0.3; V06 0.04-5.5 with moving shots included
- **luma excursion at hard cuts** (Y' levels; frames -2..+1 against levels 3-5 frames away; data D): median above-both 0.45, below-both 0.30 (n=32); > 8 levels in 3 cuts
- **Counts** (unit: video): relevant 10, known 8, confirmed 7, exceptions 0, unknown 2, n/a 0; share of known: 7/8 absent, 1 (V01) "only with camera moves". unknown V03, V04
- **Per video:** V03 unknown; V04 unknown
- **Base rate / comparison:** hard cuts: 29/32 clean
- **Robustness:** cut check repeated without V01 (17 cuts): 14/15 clean
- **Exception** (V01-T002): a muzzle flash sits on the cut (flash cut): +47 levels for the boundary frames — explained: yes
- **Exception** (V01-T020): wipe-by of a body across the lens: -21 levels — explained: yes
- **Exception** (V03-T014): +25 levels near the cut from warm dusk to cold daylight; not inspected on frames — explained: no
- **Limits:** V03 and V04 have no shake measurement; V01 estimated; two videos without measurement
- **Control pass (ctK2):** upheld — Nothing. Recomputed: Hard cuts: 29/32 without a luma excursion of 5 levels (exceptions V01-T002 +47 = muzzle flash at the cut, V01-T020 -21, V03-T014 +25); without V01 14/15. Shake residuals not recomputed.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/post_global_characteristics_matrix.csv`, `stage_03_patterns/work/anC/appendix/hard_cut_luma_check.csv`; contradicting V01-T002, V03-T014, V01-T020; text V05-TXT-D6-0020, V08-TXT-D6-0022, V09-TXT-D6-0005, V07-TXT-D6-0012, V10-TXT-D6-0012, V02-TXT-D6-0014
- **Related:** P172, P121
- **What it reflects:** impact is carried by animation, VFX and light inside the scene; the frame itself stays steady


#### Rare and special devices

### P112 — All text other than the captions lives inside the scene; screen-space titles are a rare exception

*Directions:* D6, D3 · *level:* event · *kind:* predominant, rare · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Apart from the running captions, on-screen text is part of the set: signs, banners, chalkboards, monitor and phone interfaces, labels and posters that follow perspective, lighting and blur of their surfaces. Of the 58 non-caption text rows in the eight videos with a text table, 56 are in-scene; screen-space graphics are two cases: the HYPNAGOGIA title of V10 and (undecided) the chalk "10 FT" of V01.

- **V10 title overlay** (frames; F24; data M): HYPNAGOGIA: lilac-white caps with thin rule above, semi-transparent, fades in over about 4 frames (F652-655), holds to F680; placed below the caption so the two do not overlap
- **V10 small label** (frames; F24; data M): BRAIN WAVES pops in within one frame (F596 -> F597)
- **Counts** (unit: non-caption text row): relevant 58, known 58, confirmed 56, exceptions 2, unknown 0, n/a 0; share of known: 56/58 in-scene (97 %). rows of text_overlays.csv excluding absence statements and one unknown; a row may group several signs
- **Per video:** V01 7 in-scene, 1 overlay?; V02 2/2; V04 3/3 (+1 unknown); V05 2/2; V06 6/6; V07 16/16; V08 1/1; V10 19 in-scene, 1 overlay; V03 no table; in-scene only in text; V09 no table; in-scene only in text
- **Base rate / comparison:** captions themselves are always screen-space (C024)
- **Robustness:** without V10 the overlay count is 1 (undecided) of 38
- **Alternatives:** in-scene lettering / screen-space title (once)
- **Exception** (V10-TXT-D6-0006): V10 title: a real screen-space title, tied to the spoken word "hypnagogia" — explained: yes
- **Exception** (V01-TXT-D6-0016): V01 "10 FT": drawn in the perspective of the mound and moving with it; surface decal or tracked overlay not decided — explained: no
- **Limits:** V03 and V09 have no text-overlay table; their text records describe in-scene lettering only; row units are uneven
- **Control pass (ctK2):** upheld — Nothing. Recomputed: text_overlays.csv: 62 non-caption rows = 56 in-scene, 2 post overlay (V01, V10), 3 absence records, 1 unknown; 8 videos with a table.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/text_overlays_per_video.csv`, `stage_03_patterns/work/anC/appendix/text_overlays_list.csv`; contradicting V10-D6-TXR-000002; text V02-TXT-D6-0013, V04-TXT-D6-0007, V07-TXT-D6-0013, V06-TXT-D6-0021, V08-TXT-D6-0002, V10-TXT-D6-0006, V10-TXT-D6-0014, V10-TXT-D6-0022 …; 10 rows in `visual_audio_index.csv`
- **Related:** P067, P113, P115
- **What it reflects:** information is delivered through the world, keeping the screen free for the caption

### P124 — Camera moves are free of motion blur; directional smear appears only on whip pans and the fastest fly-throughs

*Directions:* D6, D2 · *level:* event · *kind:* conditional, predominant, rare · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Edge widths do not grow with camera speed in seven videos (V01, V02, V04, V05, V07, V09, V10) and stay within 8 % at 1000-1220 px/s in V06: ordinary pushes, pans and crane moves are sharp frame by frame. Visible directional smear is confined to a few very fast moves: the whip pan of V03 (T018), two long stretches of the opening flight and one whip in V08, and less certainly a whip in V06 and V09 and a short pan in V02. In whips the subject can stay sharp while the background streaks (V03 horse, V09 character).

- **edge width vs camera speed** (px; equivalent 10-90 % edge width; data M): V01 2.13 px, correlation with speed -0.04; V04 1.47 px540 in all speed bins; V10 2.32 -> 2.08 px540 from 0 to 500 px540/s; V09 fast 1.81 vs slow 1.73; V05 no anisotropy at 228 px540/s
- **smear episodes** (frames; F24; data M/E): V08 F198-226 (29) and F228-256 (29); V03 F1329-1346 (18); V06 F867-876 (10, E); V09 F334-344 (11, text)
- **Counts** (unit: video): relevant 10, known 10, confirmed 7, exceptions 3, unknown 0, n/a 0; share of known: 7/10 without any measurable motion blur; 2 with confirmed smear episodes (V03, V08), 1 estimated (V06). episode counts: 3 confirmed + about 3 uncertain in 408 camera moves
- **Per video:** V03 whip pan smear; V08 flight and whip smear; V06 sharpness loss in whip (E)
- **Base rate / comparison:** camera moves in total 408; smear episodes about 6
- **Robustness:** the "blur-free" majority holds without any single video; the exception set is small
- **Alternatives:** sharp fast move (usual) / smeared whip (rare)
- **Exception** (V08-TXT-D6-0004): thin lattice structures appear as several parallel copies during the swing (ghosting like frame mixing) rather than a smooth smear — explained: no
- **Limits:** V06, V09, V02 cases are estimates or unverified text; smear inventory depends on what Stage 1 inspected
- **Control pass (ctK2):** upheld — Nothing found; numeric part taken from Stage 1 as read by the analyst. Recomputed: Matrix per video: 7 absent, 2 present (V03, V08), 1 scene (V06). V08 streak stretch seen at F199. Edge width against speed not recomputed.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/post_global_characteristics_matrix.csv`; supporting V03-D6-PPEV whip-pan blur, V08-PP000015, V08-PP000017; text V08-TXT-D6-0001, V08-TXT-D6-0004, V03-TXT-D6-0008, V06-TXT-D6-0012, V09-TXT-D6-0006, V05-TXT-D6-0020, V10-TXT-D6-0015, V02-TXT-D6-0006; 6 rows in `visual_audio_index.csv`
- **Related:** P148, P121
- **What it reflects:** motion reads as crisp stepped images; blur is a special accent of the fastest moves


#### Single observations, rejected hypotheses and undeterminable questions (not style rules)

- **R012 — No common brightness or saturation trend over the running time (rejected hypothesis)** (not confirmed). A shared arc of the grade over the video (for example darker towards the end, or brighter at the climax) is not present: the rank correlation of shot luma with shot position is positive in five videos and negative in five (-0.89...+0.64), saturation likewise (-0.70...+0.71); the darkest shot lies anywhere between 40 % and 98 % of the running time; first and last shot share a tone class in five of ten videos. *Why not a pattern:* Rejection is sound.
- **R013 — Dissolves do not carry bigger palette jumps than hard cuts (rejected; one-video confound)** (not confirmed). Pooled, the hue change across a boundary is larger at dissolves (median 30 degrees, hue family changes at 42 %) than at hard cuts (4 degrees, 19 %), but this comes from V01, which holds 17 of the 32 hard cuts and is a single-hue video. Inside the only other video with enough of both types (V07: 9 dissolves, 8 cuts) hue change is alike (17 vs 13 degrees) and the luma step is larger at dissolves (35 vs 15). The luma step itself is similar pooled (22.5 vs 19.2). *Why not a pattern:* Rejection is sound.
- **U003 — Blocky or banded patches in single frames are file artefacts, not a style element (single observations)** (undeterminable). A few frames show block structure or banding: square texels of 12-20 px on a stone wall and macroblocks in a near-black ground (V02 S020, S007), stair-stepped edges of a ceiling light strip (V05), stepped blocks inside a motion smear (V08 F228-256), posterised blocks in a crash-zoom frame (V10 F687), ring banding in dark gradients (V07). They are isolated, tied to very dark, very fast or heavily magnified content, and do not recur as a look. *Why not a pattern:* -

## 10. Sound design (D7)

8 regularities.

#### Invariants in the sample (no known exception)

### P125 — Master: about -14 LUFS integrated, loudness range 1.6-3.5 LU, true peak -1.1 to -2.9 dBTP, 48 kHz stereo, no clipping

*Directions:* D7 · *level:* video · *kind:* absolute-in-sample, typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Nine of ten videos have an integrated loudness of -14.0 to -14.3 LUFS (six exactly -14.0); V10 is -15.6 LUFS. The loudness range (EBU LRA) is 1.6-3.5 LU, the true peak -1.13 to -2.89 dBTP (sample peak -1.14 to -3.27 dBFS), no sample is clipped, the whole-file RMS is -16.7 to -18.7 dBFS, the maximum momentary loudness is 3.3-5.2 LU above the integrated value and the short-term (3 s) loudness stays within a 1.4-3.0 LU band between its 10th and 90th percentile. All files are 48 kHz two-channel.

- **integrated loudness** (LUFS; EBU R128, whole file; data M): -14.0, -14.1, -14.0, -14.1, -14.3, -14.0, -14.0, -14.0, -14.0, -15.6 (median -14.0)
- **loudness range (LRA)** (LU; EBU R128; data M): 2.7, 2.9, 2.5, 1.6, 2.3, 1.7, 1.8, 3.2, 1.7, 3.5 (median 2.4)
- **true peak** (dBTP; whole file; data M): -1.48, -1.91, -1.93, -1.66, -1.13, -1.99, -1.80, -1.98, -2.61, -2.89 (median -1.92)
- **maximum momentary / short-term loudness** (LUFS; 400 ms / 3 s; data M): momentary -9.3..-10.7; short-term -11.9..-12.9
- **clipped samples** (count; file; data M): 0 in 10
- **Counts** (unit: video): relevant 10, known 10, confirmed 9, exceptions 1, unknown 0, n/a 0; share of known: -14.0..-14.3 LUFS in 9/10; LRA <= 3.5 LU and no clipping in 10/10. one track per video
- **Per video:** V01 -14.0 / 2.7 / -1.5; V02 -14.1 / 2.9 / -1.9; V03 -14.0 / 2.5 / -1.9; V04 -14.1 / 1.6 / -1.7; V05 -14.3 / 2.3 / -1.1; V06 -14.0 / 1.7 / -2.0; V07 -14.0 / 1.8 / -1.8; V08 -14.0 / 3.2 / -2.0; V09 -14.0 / 1.7 / -2.6; V10 -15.6 / 3.5 / -2.9 (LUFS / LRA / dBTP)
- **Base rate / comparison:** Not an association.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median -14.0 LUFS in every case; without V10 the range is -14.3..-14.0. No thresholds.
- **Exception** (V10): 1.6 LU quieter with the widest range and lowest peak; the same video has the two all-band dropouts and the largest number of registered effects (O002). Whether this is a different mix or a platform effect cannot be told — explained: no
- **Limits:** measured on the decoded Opus stream of the downloaded file (the platform's encode), not on an original master; -14 LUFS equals the usual platform normalisation target, so the common value may be produced by the platform rather than by the mix; the narrow range and the absence of clipping are properties of the mix itself.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d7_master_profile.csv`, `stage_03_patterns/work/anA/appendix/robust_leave_one_out.csv`; text V06-TXT-D7-0014, V08-TXT-D7-0003, V01-TXT-D7-0022
- **Related:** P126, O002
- **What it reflects:** A loud, even, limited mix with almost no dynamics - voice-forward and uniform from video to video.

### P126 — Loudness is flat over the running time; the loudest moment lies in running speech in the middle, never at the final effect

*Directions:* D7, D1 · *level:* video · *kind:* absolute-in-sample, negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Momentary loudness stays within +-3 LU of the video's median for 84-93 % of the 100 ms hops; by tenth of the running time the energy-mean loudness deviates from the video mean by -2.2 to +2.1 LU (range between the loudest and quietest tenth 1.2-3.6 LU) with no common profile (the loudest tenth is the 1st-9th, differently in each video). Shot means (shots >= 1 s) have a standard deviation of 0.34-1.09 LU, and 90-100 % of shots are within 2 LU of the video's median shot. There is no fade-in (first 3 s: -0.2 to +1.8 LU against the mean) and no build towards the end (last 3 s: -1.0 to +1.5 LU; first third minus last third -1.2 to +1.0 LU, median 0.0). The loudest 400 ms of every video lies at 0.21-0.70 of the running time inside a spoken phrase (e.g. V03 'waving to his mom', V05 'a single yen', V09 'ever moved in your life'), not at the closing explosion or crash.

- **share of hops within +-3 LU of the median** (fraction; 100 ms hops, momentary; data D from M): 0.852, 0.877, 0.870, 0.904, 0.855, 0.908, 0.908, 0.866, 0.925, 0.835
- **range of the ten decile means** (LU; video deciles; data D from M): 1.56, 2.54, 2.06, 1.25, 1.79, 1.22, 1.41, 3.54, 2.10, 3.60 (median 1.9)
- **SD of shot-mean momentary loudness** (LU; shots >= 1 s; data D from M): 0.87, 1.09, 0.78, 0.64, 0.76, 0.54, 0.56, 1.04, 0.34, 1.03
- **position of the momentary maximum** (share of running time; video; data D from M): 0.21, 0.35, 0.48, 0.70, 0.40, 0.62, 0.52, 0.33, 0.29, 0.46
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10. 5,765 hops, 152 shots >= 1 s
- **Per video:** V01 max at 13.0 s 'and found nothing'; V02 23.2 s 'rope nobody's'; V03 30.8 s 'waving to his mom'; V04 38.8 s 'there's nothing under'; V05 17.9 s 'a single yen'; V06 39.4 s 'skinny loop ahead'; V07 32.0 s 'thousand miles from'; V08 21.2 s 'a single one'; V09 16.2 s 'ever moved in your life'; V10 17.8 s 'the noise jolt(s)' (also a registered rising noise 17.4-18.05 s)
- **Base rate / comparison:** Opportunity set for the negative part: the four videos that end with an explosion (V01, V02, V06, V08) and V10's crash; in none of them is the effect the loudest moment (last-3-s loudness +1.5 LU at most).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median decile range 1.79-2.06 LU; the pattern holds for the short-term (3 s) series as well (range 2.5-5.3 LU over the whole file).
- **Exception** (V10): the momentary maximum coincides with a registered effect under the words (rising noise and low thump at the cut, V10-AU-SFX005/006): the only case where the peak is not speech alone — explained: partly
- **Exception** (V08, V10): largest decile ranges (3.5-3.6 LU): V08 has a quieter passage at 31-40 s (decile 6: -2.2 LU), V10 a louder middle (+2.1 LU) — explained: partly
- **Limits:** 400 ms and 3 s loudness windows; shots shorter than 1 s excluded from the shot statistics; Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. Loudness of single effects is not separable from the voice in the mixdown.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d7_loudness_over_time.csv`, `stage_03_patterns/work/anA/appendix/d7_shot_loudness.csv`, `stage_03_patterns/work/anA/appendix/d7_master_profile.csv`; text V08-TXT-D7-0003, V08-TXT-D7-0005, V06-TXT-D7-0014
- **Related:** P125, P135, R003
- **What it reflects:** No dynamic arc: the climax is not made louder; emphasis comes from words and picture.

### P127 — A continuous bed fills every pause: the mix never falls silent, and the pause floor sits 15-19 dB under the voice

*Directions:* D7 · *level:* video · *kind:* absolute-in-sample, typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Between the first 0.2 s and the last 0.35 s the 50 ms level of the mix never drops below -41 to -55.5 dBFS, and at most 1 % of the 10 ms frames are below -40 dBFS. In the speech pauses (ASR gaps >= 150 ms; for V02 the 38 Stage 1 pauses) the level is -23 to -32 dBFS in the median (6-13 dB under the speech median of -17.1 to -19.0 dBFS) and the deepest point of a pause is -32.5 to -37.3 dBFS in the median (15-19 dB under the speech level); only 0-8 pauses per video touch -40 dBFS. The pause floor does not change over the video (first half vs second half of the pauses: within 3 dB in all ten). With a criterion relative to each video (24 dB under its median level) there is no stretch of 100 ms in any video.

- **speech level (median of 50 ms RMS inside ASR words)** (dBFS; mixdown; data M (level) / E (word intervals)): -17.3, -17.5, -17.1, -17.4, -17.5, -17.2, -17.4, -17.6, -17.2, -19.0
- **median of pause minima** (dBFS; pauses >= 150 ms; data M/E): -33.4, -33.0, -36.1, -32.5, -35.5, -34.2, -34.9, -35.0, -36.5, -37.3 (median -35.0)
- **speech level minus pause minima** (dB; same video; data D): 16.1, 15.5, 19.0, 15.1, 18.0, 17.0, 17.5, 17.4, 19.3, 18.3 (median 17.5)
- **lowest level inside the file** (dBFS; 0.2 s .. end-0.35 s; data M): -41.3, -43.4, -44.5, -46.0, -45.8, -48.8, -44.7, -49.4, -44.5, -55.5
- **share of frames below -40 dBFS** (fraction; 10 ms frames; data M): 0.0005-0.0099
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 (266 measured pauses). pauses: 229 ASR gaps in nine videos + 37 Stage 1 pauses in V02
- **Per video:** V01 floor -33.4, min -41.3; V02 -33.0, -43.4; V03 -36.1, -44.5; V04 -32.5, -46.0; V05 -35.5, -45.8; V06 -34.2, -48.8; V07 -34.9, -44.7; V08 -35.0, -49.4; V09 -36.5, -44.5; V10 -37.3, -55.5 (two dropouts)
- **Base rate / comparison:** Comparison inside each video: speech frames vs pause frames. Opportunity set for 'never silent': 266 pauses and every 10 ms frame of the ten files.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median of the pause floor -35.0..-34.9 dBFS. Stage 1 quiet-interval lists at -35 dBFS hold 1-4 intervals per video (max 0.17 s) and at -40 dBFS 0-1 (appendix/robust_threshold_sensitivity.csv).
- **Exception** (V10): two near-silent dips (-45 to -55.5 dBFS, about 0.1 s) at 31.0 s and 36.0-36.1 s; see O002 — explained: partly
- **Exception** (V02): Stage 1 sees the melodic lines of the bed only in clusters (0.4-16 s, 26-40 s, 60-67 s); the level floor in the pauses is nevertheless as high as in the other videos (-33 dBFS) — explained: partly
- **Limits:** the 50 ms RMS window smears the neighbouring words into pauses of 0.2 s, so the pause medians overstate the bed; the pause minima are the better estimate of its level; Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. The bed cannot be separated from breath or reverb of the voice by level alone; the spectrogram lines and the low band show a non-voice layer.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d7_bed_in_pauses.csv`, `stage_03_patterns/work/anA/appendix/robust_threshold_sensitivity.csv`, `stage_03_patterns/work/anA/appendix/d7_music_events.csv`; supporting V01-AU-MU001, V03-AU-MU001, V04-AU-MU001, V05-AU-MU001, V06-AU-MU001, V07-AU-MU001, V08-AU-MU001, V09-AU-MU001; text V03-TXT-D7-0013, V04-TXT-D7-0003, V05-TXT-D7-0002, V06-TXT-D7-0015, V08-TXT-D7-0001, V09-TXT-D7-0003, V02-TXT-D7-0015, V10-TXT-D7-0025; 7 rows in `visual_audio_index.csv`
- **Related:** P003, P130, P131, O002
- **What it reflects:** The voice is never left alone: a quiet sustained layer glues the phrases together and hides the edits.

### P128 — Stereo: a centred, practically mono mix (correlation 0.98-1.00, side 21-32 dB under mid) that widens only in short bursts

*Directions:* D7 · *level:* video · *kind:* absolute-in-sample · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

The two channels are almost identical in all ten videos: whole-file correlation 0.984-0.999, side channel 21.0-31.6 dB below the mid channel, level balance within 0.03 dB; per 100 ms hop the median side-minus-mid is -24.9 to -32.3 dB and the median absolute balance 0.05-0.10 dB. Only 0.5-4.7 % of the hops have a side level within 12 dB of the mid level; these are the effect bursts of P144/C031 (longest runs: V06 61.9-62.7 s, V08 64.3-64.7 s, V02 64.4-64.6 s and 25.8-26.3 s). The voice and the bed are therefore centred; nothing is panned for longer than about a second.

- **L/R correlation (whole file)** (-; file; data M): 0.995, 0.984, 0.999, 0.994, 0.996, 0.989, 0.998, 0.992, 0.997, 0.996
- **side minus mid (whole file)** (dB; file; data M): -25.9, -21.0, -31.6, -25.6, -26.9, -22.7, -29.4, -23.8, -28.2, -26.8
- **share of hops with side > mid - 12 dB** (fraction; 100 ms hops; data D from M): 0.012, 0.047, 0.005, 0.017, 0.023, 0.035, 0.007, 0.009, 0.016, 0.029
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10.
- **Per video:** V01 centred; V02 centred; V03 centred; V04 centred; V05 centred; V06 centred; V07 centred; V08 centred; V09 centred; V10 centred
- **Base rate / comparison:** Not an association.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median side-minus-mid -26.8..-25.9 dB.
- **Exception** (V02, V06): widest on average (-21.0 and -22.7 dB): they hold the most and longest wide bursts (31 and 22 hops) — explained: yes
- **Limits:** 100 ms hops; platform encode; Says nothing about headphone impression.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d7_stereo_profile.csv`, `stage_03_patterns/work/anA/appendix/d7_master_profile.csv`; text V06-TXT-D7-0014, V08-TXT-D7-0003
- **Related:** P144, P135
- **What it reflects:** Phone-speaker mix: everything important is in the centre.

### P129 — One narrator voice in all ten videos: median pitch 195-216 Hz, wide pitch arcs (5th-95th percentile about 120-340 Hz)

*Directions:* D7, D1 · *level:* video · *kind:* absolute-in-sample · *status:* confirmed in sample (pitch range); speaker identity undeterminable / подтверждено в выборке · *control pass:* upheld

The pitch statistics of the narration are the same in every video: median f0 195-216 Hz, 5th percentile 119-139 Hz, 95th percentile 319-345 Hz, voiced share of frames 0.21-0.32. The spectrograms of all ten show one harmonic stack at a time moving in arcs of 0.2-0.6 s with fundamentals swinging between about 100 and 350 Hz, without a second simultaneous voice. Inside a video the sentence pitch does not follow a common course: the last third is lower than the first in 6 of 9 videos and higher in 3; the last sentence is within 0.77-1.11 of the narration median.

- **median f0** (Hz; voiced frames of the file; data E): 195.0, 216.5, 199.6, 198.0, 216.0, 197.6, 202.3, 205.7, 200.0, 195.1 (median 199.8)
- **f0 5th / 95th percentile** (Hz; file; data E): p05 118.9-138.9; p95 319.2-344.7
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 inside 195-216 Hz.
- **Per video:** V01 same range; V02 same range; V03 same range; V04 same range; V05 same range; V06 same range; V07 same range; V08 same range; V09 same range; V10 same range
- **Base rate / comparison:** Not an association.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median 199.6-200.0 Hz.
- **Limits:** YIN on the mixdown (E); the bed and effects can bias single values; Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. 
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d7_master_profile.csv`, `stage_03_patterns/work/anA/appendix/d1d7_voice_by_third.csv`, `stage_03_patterns/work/anA/appendix/d1d7_voice_by_sentence_type.csv`; text V07-TXT-D7-0009, V08-TXT-D7-0002, V04-TXT-D7-0002, V10-TXT-D7-0027; 10 rows in `visual_audio_index.csv`
- **Related:** P001, P012
- **What it reflects:** A constant, lively narrator with large pitch movement is part of the series identity.


#### Typical values, ranges and predominant solutions

### P130 — What the bed looks like: a steady band below 120 Hz plus thin sustained tonal lines at 0.5-2 kHz; no visible beat, tempo not determinable

*Directions:* D7 · *level:* video · *kind:* predominant, undeterminable · *status:* tentatively supported; tempo undeterminable / предварительно поддержано · *control pass:* upheld

In all ten videos the 20-120 Hz band has the same level in speech and in pauses (difference -0.3 to +3.2 dB, median 1.3 dB), while the 120-300 Hz band drops by 13-21 dB and the 300-3400 Hz band by 8-13 dB when the voice stops: the lowest band belongs to the bed. In the pause clips of the nine videos viewed, thin horizontal lines of constant frequency remain between the voice arches, most often one near 0.6-0.7 kHz and others near 1-2 kHz (V02 as stepped note-like lines at 0.5-1 kHz); for V07 the text record describes the same at 0.6-0.9 kHz. No regular vertical (percussive) pattern is visible in any pause clip. The tempo estimate of the full mix is not distinguishable from chance in all ten videos (beat salience at or below the 95th percentile of the shuffled null in nine, 0.02 above it in V01); Stage 1 could name neither instruments nor key.

- **band level in speech minus in pauses** (dB; per band, per video; data M/E): 20-120 Hz: -0.3..3.2 (median 1.3); 120-300 Hz: 12.7..21.4 (17.1); 300-3400 Hz: 8.0..13.2 (10.1); 3.4-8 kHz: 1.0..11.6 (7.5); 8-20 kHz: -6.4..11.6 (7.5)
- **low band level in pauses** (dB (band level); 20-120 Hz; data M): -36.0..-45.4 (median -41.1); varies by 1.8-4.7 dB between fifths of the video
- **tempo estimate (full envelope)** (BPM; video; data U): 66-111, verdict 'not distinguishable from shuffled noise' in 10/10
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: low band bed-owned 10/10; tonal lines seen 9/9 viewed + V07 by text; tempo undetermined 10/10. visual part: 9 clips, one per video except V07
- **Per video:** V01 line about 0.7 kHz; V02 stepped lines 0.5-1 kHz; V03 lines about 1.5 kHz; V04 0.65 and 0.8 kHz; V05 0.6-0.7, 1.3, 1.5-2 kHz; V06 about 0.65 kHz + low pulse; V07 0.6-0.9 kHz (text record); V08 about 0.6 kHz; V09 0.6-1 kHz; V10 0.65-1 kHz
- **Base rate / comparison:** Comparison of five bands between speech and pause frames of the same video; the voice band (120-300 Hz) serves as the contrast to the low band.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median low-band difference 1.3 dB in every subset; without V01 the range is 0.3-3.2 dB.
- **Exception** (V02): 8-20 kHz is 6 dB higher in the pauses than in speech and the melodic lines are the clearest of the set: a brighter, more melodic bed than in the other nine — explained: partly
- **Limits:** tonal lines read from clip spectrograms (a selected, non-random set of pauses); note names given by Stage 1 for V02 (D, E, F, G, A, A#, C#) and V08 (E5, E6, D6, F#6, G6, B6, A6, A5) are E; Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. A line near 0.65 kHz recurs in most clips, but whether the videos share one piece of music cannot be decided from mixdown tables (see P131).
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d7_band_profile.csv`, `stage_03_patterns/work/anA/appendix/d7_low_band_over_time.csv`, `stage_03_patterns/work/anA/appendix/d7_master_profile.csv`, `stage_03_patterns/work/anA/appendix/d7_music_events.csv`; text V02-TXT-D7-0016, V03-TXT-D7-0013, V04-TXT-D7-0003, V05-TXT-D7-0008, V06-TXT-D7-0015, V07-TXT-D7-0010, V08-TXT-D7-0001, V09-TXT-D7-0017 …; 9 rows in `visual_audio_index.csv`
- **Related:** P127, P131
- **What it reflects:** Background = low, sustained, tonal and un-rhythmic to the eye: felt rather than followed, leaving the mid band to the voice.

### P131 — Low-band pulses: 43-54 bursts per minute in every video, with a weak 2.3-2.4 s periodicity in six

*Directions:* D7 · *level:* event · *kind:* hypothesis, typical-range · *status:* tentatively supported (rate, as a property of the mix); hypothesis weakened (bed pulse, common period) / предварительно поддержано · *control pass:* weakened

The 20-120 Hz band shows 43-54 short rises per minute in every video, more often during speech than in pauses; they are not tied to joins. A bed pulse is not established.

- **low-band bursts per minute (>= 10 dB, >= 30 ms)** (1/min; video; data D from M): 46.2, 44.9, 43.1, 49.9, 44.0, 54.1, 50.0, 48.8, 42.8, 47.6
- **interval between burst starts** (s; video; data D from M): median 1.15, 0.99, 1.20, 1.06, 1.26, 0.87, 1.07, 0.98, 1.29, 1.14; CV 0.45-0.66
- **lag of the autocorrelation maximum (0.25-3 s)** (s; low-band envelope; data D from M): 2.40, 1.60, 2.55, 2.32, 1.68, 2.53, 2.35, 2.30, 2.29, 2.32 (top local peaks); values 0.05-0.23
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: burst rate 43-54/min in 10/10; 2.29-2.40 s periodicity 6/10. 454 bursts
- **Per video:** V01 46.2/min; 2.40 s; V02 44.9; 1.60; V03 43.1; 2.55; V04 49.9; 2.32; V05 44.0; 1.68; V06 54.1; 2.53; V07 50.0; 2.35; V08 48.8; 2.30; V09 42.8; 2.29; V10 47.6; 2.32
- **Base rate / comparison:** Chance comparison for the periodicity: maximum autocorrelation of 200 block-shuffled envelopes per video (95th percentile 0.09-0.12); for coincidences with cuts and events: 300 random draws of the same number of times per video.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median rate 46.2-47.6/min. The similarity of the rate between videos survives the threshold change (at 12 dB: 54-70/min in all ten), the absolute figure does not. The 2.3 s periodicity is weak and was found after looking at several lags (exploratory).
- **Exception** (V02, V03, V05, V06): other peak lags; V06's Stage 1 record gives a pulse period of 1.01 s (half 0.51 s), which is 0.4 x 2.53 s - a different sub-division or a different piece — explained: no
- **Limits:** threshold-dependent counts (at 8 / 12 / 15 dB with 0.3 s merging: median 69 / 64 / 46 per minute); the band may include plosives and the lowest voice fundamentals (narrator f0 5th percentile 119-139 Hz); Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. Whether the bursts are bass notes, a kick-like pulse or rumble cannot be told.
- **Control pass (ctK1):** weakened — the bursts are not bed-only: their onset rate in speech pauses is lower than elsewhere in 8 of 9 videos (0.0-0.8 vs 0.7-1.0 per second) and 44 % of onsets lie within 50 ms of a word onset against 36 % for shifted times; 1-5 % of voiced frames have f0 below 120 Hz. The equal rate therefore partly reflects the equal speech rhythm Recomputed: own detection: 42.8-54.1 bursts per minute at 10 dB (41-59 at 8 dB, 30-51 at 12 dB); within 250 ms of a join 13 % vs 13 % shifted
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d7_event_rates.csv`, `stage_03_patterns/work/anA/appendix/d7_event_position.csv`, `stage_03_patterns/work/anA/appendix/d7_bed_low_band_periodicity.csv`, `stage_03_patterns/work/anA/appendix/d7_bed_low_band_cross_video.csv`, `stage_03_patterns/work/anA/appendix/d7_event_coincidence.csv`, `stage_03_patterns/work/anA/appendix/robust_threshold_sensitivity.csv`; supporting V06-AU-MU001; text V06-TXT-D7-0015, V09-TXT-D7-0017; 1 rows in `visual_audio_index.csv`
- **Related:** P127, P130
- **What it reflects:** The background has a slow, soft low pulse of about one per second or slower - movement without a countable beat.
- **Hypotheses about mechanism (not established):** A bed track (or a family of similar tracks) with a slow bass figure; a bar or figure length near 2.3 s would fit six videos.

### P132 — A non-voice transient accompanies the opening action in the first three seconds (7-8 of 10)

*Directions:* D7, D1 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Within the first 3.2 s at least one of three measures registers a non-voice sound in eight videos: V01 (push-in transient 0.56 s, gunshot 1.92 s, impact 3.12 s = strongest onset of the file), V04 (strongest onset of the file at 0.22 s on 'dug', side burst at 0.2 s), V05 (thin broadband transient 2.44 s at the sign switching on), V06 (transients 0.23 and 0.53 s at the hammer swing, side burst 1.9 s), V07 (0.82-1.29 s, strongest onset of the file, at the pull-out), V08 (onsets 1.04 and 3.16 s, side burst 2.8 s, locomotive passing), V09 (gunshot 0.66 s), and doubtfully V03 (high-band event 2.98 s, possibly a sibilant). V02 and V10 have none before 14.5 s and 7.4 s. Strong side bursts are 3.6 times as frequent in the first 3 s (5 in 30 s = 10 per minute, in V01, V04, V06, V08, V09) as in the rest of the videos (25 in 547 s = 2.7 per minute).

- **time of the first registered non-voice sound** (s; video start; data E / D from M): 0.56, 14.5, 2.98?, 0.2, 2.44, 0.23, 0.82, 1.04, 0.66, 7.43
- **strong side bursts in the first 3 s** (count; video; data D from M): 1, 0, 0, 1, 0, 1, 0, 1, 1, 0
- **Counts** (unit: video): relevant 10, known 10, confirmed 7, exceptions 2, unknown 1, n/a 0; share of known: 7/9 clear (V03 doubtful). V03 counted as unknown
- **Per video:** V01 yes; V02 no; V03 doubtful; V04 yes; V05 yes (weak); V06 yes; V07 yes; V08 yes; V09 yes; V10 no
- **Base rate / comparison:** Rate of strong side bursts: first 3 s 10.0 per minute vs 2.7 per minute elsewhere (pooled); 5 of 10 videos have one in the first 3 s where about 1.5 events in total would be expected at the overall rate.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out 6/8 or 7/8 clear cases. Sensitive to the 3 s limit (V08's side burst is at 2.8 s, V01's impact at 3.12 s).
- **Exception** (V02, V10): openings without a hit-like action (drilling shown, a sleeper): no transient registered; V02's first low thump is at 14.5 s, V10's first glint tones at 7.4 s — explained: partly
- **Limits:** three different measures (Stage 1 records, onset strength, side bursts) were combined after the fact; exploratory; Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. 
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1d7_events_by_story_position.csv`, `stage_03_patterns/work/anA/appendix/d7_strongest_onsets.csv`, `stage_03_patterns/work/anA/appendix/d7_sfx_stage1_events.csv`, `stage_03_patterns/work/anA/appendix/d7_uniform_events.csv`; supporting V01-AU-SFX001, V01-AU-SFX002, V06-AU-SFX001, V06-AU-SFX002, V07-AU-SFX001, V09-AU-SFX001, V05-AU-SFX001; contradicting V02-AU-SFX002, V10-AU-SFX001; text V09-TXT-D7-0012, V06-TXT-D7-0016; 5 rows in `visual_audio_index.csv`
- **Related:** P002, P144
- **What it reflects:** The hook is supported by a sound accent on its action where the action makes a noise.


#### Single observations, rejected hypotheses and undeterminable questions (not style rules)

- **R014 — No sound is tied to the cuts: bursts, onsets and level steps at shot changes are at chance level** (not confirmed (no systematic transition sound; rejection sound)). Of the 154 shot changes none of the uniform measures singles them out: side bursts lie within 250 ms of a transition in 12.1 % of cases (12.6 % expected for random times), low-band bursts in 13.0 % (13.4 %), spectral-flux onsets within 100 ms in 2.7-9.5 % per video (3.2-7.0 % expected), and the percussive high-band peak within +-0.15 s of a transition is not higher than at random times (higher in 3 of 10 videos). The level does step more at transitions than at random times in 9 of 10 videos (median extra step 0.2-6.2 dB), but this follows the speech: it is largest in V08 (+6.2 dB) and V05 (+3.6 dB), the two videos whose cuts sit on sentence breaks (R002). The hypothesis of a systematic transition sound (whoosh on every cut or dissolve) is not supported; isolated candidates exist (Stage 1: V10 rising noise into the cut at 17.9 s, V03 high-band events at two iris closes, V07 burst at the first pull-out, V05 clip at T002). *Why not a pattern:* Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. 
- **O002 — Single observation (V10): two 0.1 s all-band dropouts before clauses, and a quieter master** (single observation). V10 is the only video in which the level falls below -45 dBFS inside the running time: at 31.0 s (-55.5 dBFS, before 'Normally, you sink right past it') and at 36.0-36.1 s (before 'so you wake up holding the idea instead of the balls'; Stage 1 quiet interval 36.015-36.13 s, and the bed is recorded as two sections 0-36.02 s and 36.135-39.08 s). In the other nine videos the deepest dip is -41 to -49 dBFS for a few frames. V10 is also the only video below -14.3 LUFS (-15.6) and has the most registered effect candidates (15, including tonal ones). *Why not a pattern:* Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. Whether the hole is a deliberate stop of the bed before the last line or an edit artefact is not known.

## 11. Cross-direction regularities

45 regularities.

#### Invariants in the sample (no known exception)

### P133 — Every shot is spoken over: 163 of 164 shots contain narration, at 3.3-3.9 words per second

*Directions:* D1, D2, D7 · *level:* shot · *kind:* absolute-in-sample, negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

163 of the 164 shots contain at least one word onset (the exception is V05-S003, 0.42 s long); no shot has a speech share below 0.58. The number of words in a shot is the shot's length times the narration rate (correlation of duration and words 0.957-0.993 in every video; median rate inside shots of >= 1 s 3.32-3.94 words/s), so shots hold 1-46 words with a per-video median of 7-22.5. There is no shot that plays in silence or only with music and effects, and the first and last shots are no different (first: 4-39 words, last: 1-37 words).

- **words per shot** (words; shot; data D from E): per-video median 8.5, 7, 8, 10, 10, 13, 7, 13.5, 22.5, 14.5; min 0-7, max 25-46
- **words per second inside shots >= 1 s** (1/s; shot; data D from E): per-video median 3.32-3.94; IQR 0.35-1.27
- **shots with no / at most 2 words** (count; 164 shots; data D from E): 0 words: 1; <= 2 words: 8 (all shorter than 1.5 s)
- **Counts** (unit: shot): relevant 164, known 164, confirmed 163, exceptions 1, unknown 0, n/a 0; share of known: 163/164 (99.4 %). shot with >= 1 ASR word onset
- **Per video:** V01 22/22; V02 20/20; V03 21/21; V04 19/19; V05 13/14; V06 15/15; V07 21/21; V08 12/12; V09 10/10; V10 10/10
- **Base rate / comparison:** Opportunity set for the negative part: 164 shots, each could be a wordless beat; one 0.42 s shot is.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out: every subset of nine videos has at most one shot without a word onset. Threshold-free.
- **Exception** (V05-S003): 0.42 s shot between two word onsets (a word is still sounding across it); not a silent beat — explained: yes
- **Limits:** ASR word onsets (E); shot boundaries from Stage 1; Links to shot design (what is shown per sentence) are the cross-direction worker's.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_words_per_shot.csv`, `stage_03_patterns/work/anA/appendix/d1_density_per_video.csv`, `stage_03_patterns/work/anA/appendix/d7_shot_loudness.csv`; contradicting V05-S003
- **Related:** P001, R002
- **What it reflects:** The picture never gets a moment of its own without the voice; pacing of information is uniform across shots.

### P134 — Captions change with the spoken word: median lag +10 to +50 ms, 81-94 % within +-125 ms

*Directions:* D1, D6, D7 · *level:* event · *kind:* absolute-in-sample, typical-range · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

The onset of a caption relative to the onset of its first spoken word has a per-video median of +10 to +50 ms (median of videos +18 ms; quartiles about -31 to +70 ms; 5th-95th percentile -110 to +150 ms); 81-94 % of captions start within +-125 ms (3 frames) of the word and 0-5.6 % per video (36 of 1,642) are off by more than 250 ms. 4-10 % of captions straddle a shot boundary, i.e. the word-level captions run through cuts.

- **caption lag** (ms; word onset; data D from M/E): per-video median 10, 50, 10, 14, 20, 10, 16.5, 30, 30, 20; Q1 -50..+10; Q3 60-93; p05 -123..-30; p95 110-240
- **share within +-125 ms** (fraction; video; data D): 0.88, 0.81, 0.93, 0.88, 0.92, 0.89, 0.81, 0.84, 0.94, 0.89
- **captions spanning a shot boundary** (fraction; video; data M): 0.043-0.097
- **Counts** (unit: caption with an aligned word): relevant 1642, known 1642, confirmed 1441, exceptions 201, unknown 185, n/a 0; share of known: 1441/1642 (88 %) within +-125 ms. unknown = captions without an aligned ASR word
- **Per video:** V01 88 %; V02 81 % (median +50 ms; contiguous ASR times); V03 93 %; V04 88 %; V05 92 %; V06 89 %; V07 81 %; V08 84 %; V09 94 %; V10 89 %
- **Base rate / comparison:** Chance level for a +-125 ms window around word onsets with about 3.7 words/s would be near 0.6-0.9 for unrelated events, so the tight inter-quartile range (about 100 ms) rather than the share is the evidence of locking.
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). Leave-one-out median lag 16.5-20 ms; share 0.881-0.886.
- **Exception** (V02): median +50 ms: its ASR word times are contiguous (no gaps), which shifts onsets early after pauses — explained: yes
- **Limits:** ASR onsets are E with about +-40-80 ms uncertainty, caption onsets are on the 24 fps grid (41.7 ms steps), so the sign of a 10-30 ms median is not resolved; Absolute sync below one frame cannot be judged with these inputs.
- **Control pass (ctK1):** upheld — denominator differs slightly from anA (1,642) Recomputed: original alignment: median lag +10..+50 ms; within +-125 ms 80-94 % per video (1476/1688 = 87 % by first aligned word); beyond 250 ms 41
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d1_caption_lag.csv`, `stage_03_patterns/work/anA/appendix/d1_caption_chunking.csv`; text V06-TXT-D7-0017, V08-TXT-D7-0004, V02-TXT-D7-0018
- **Related:** P016
- **What it reflects:** Word-accurate caption timing: the text is driven by the voice track, frame by frame.

### P135 — When the story ends in an explosion, a stereo-wide burst of 0.4-1.1 s marks it; in three videos it is the strongest non-voice sound and lies in the last 4 %

*Directions:* D7, D5, D1 · *level:* event · *kind:* absolute-in-sample, conditional · *status:* confirmed in sample (4/4, small set) / подтверждено в выборке · *control pass:* upheld

The four videos whose picture has an explosion (V01 at 55.0 s, V02 at 64.4 s, V06 at 61.4 s, V08 at 64.25 s) all have a side-channel burst starting within 0.5 s of it, 0.4-1.1 s long and 18-29 dB above the running side level (V01 54.5 s, 0.4 s, +18 dB; V02 64.4 s, 1.0 s, +18 dB; V06 61.9 s, 1.1 s, +29 dB; V08 64.2 s, 0.8 s, +23 dB), together with a low-band (20-120 Hz) rise lasting 0.4-1.1 s. In V02, V06 and V08 it is the longest and highest-level side event of the whole video and lies at 0.96-0.99 of the running time; the side channel reaches the level of the mid channel only there (side minus mid -3.9, +3.0, -0.3 dB against a video median of -25 to -30 dB). The narration continues over it ('not a single one misses', 'hits the bottom of that perfect circle', 'rolls onto it'), and the loudness of the last 3 s is at most 1.5 LU above the video mean. For V08 this settles an open Stage 1 case in favour of 'a non-voice sound is present at the blast' (V08-UNC007).

- **side burst at the explosion** (s; dB above running side level; side-minus-mid dB; 100 ms stereo hops; data D from M): V01 0.4 s / 18.4 / -8.9; V02 1.0 s / 18.1 / -3.9; V06 1.1 s / 28.7 / +3.0; V08 0.8 s / 23.2 / -0.3
- **low-band burst at the explosion** (s; dB; 20-120 Hz; data D from M): V01 0.36 s / +18.6; V02 1.07 s / +17.2; V06 1.02 s / +17.8; V08 0.88 s / +15.3
- **Counts** (unit: video with an explosion): relevant 4, known 4, confirmed 4, exceptions 0, unknown 0, n/a 6; share of known: 4/4. 6 videos have no explosion
- **Per video:** V01 confirmed (0.89 of running time); V02 confirmed (0.96); V06 confirmed (0.98); V08 confirmed (0.985); V03 n.a.; V04 n.a.; V05 n.a.; V07 n.a.; V09 n.a.; V10 n.a. (crash at 33.8 s: weak side burst 0.2 s, low-band rise 1.2 s)
- **Base rate / comparison:** Base rate: strong side bursts are rare (pooled 3.1 per minute, i.e. about 0.05 expected in a 1 s window), so a burst within +-0.5 s of four given moments in four videos is not expected by chance. Other impact pictures checked the same way: gunshots V01 1.93 s and V09 0.67 s and the slap V02 25.87 s have a side burst; V09's second shot (55.0 s), the V03 hill flash, the V05 sign and the V07 flush do not (appendix/robust_explosion_side_events.csv).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). All four bursts exceed 15 dB, so the result holds for thresholds of 8-15 dB. Leave-one-out 3/3.
- **Exception** (V08-UNC007, V08-TXT-D7-0005): the mono spectrogram shows no distinct explosion (only haze between the voice harmonics), which is why Stage 1 left it open; the event is clear only in the side channel — explained: yes
- **Limits:** four cases; the kind of sound is not known; Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. 
- **Control pass (ctK1):** upheld — chance level: a strong burst within 0.5 s of a random time about 5 % Recomputed: side burst within 0.6 s of the explosion in 4/4: V01 54.5 s (+18 dB), V02 64.4 s (1.0 s), V06 61.9 s (1.1 s, +29 dB), V08 64.2 s (0.8 s); longest side event of the video in V02, V06, V08
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/robust_explosion_side_events.csv`, `stage_03_patterns/work/anA/appendix/d7_uniform_events.csv`, `stage_03_patterns/work/anA/appendix/d1d7_events_by_story_position.csv`, `stage_03_patterns/work/anA/appendix/d7_stereo_profile.csv`; supporting V01-AU-SFX013, V02-AU-SFX006, V06-AU-SFX010; text V08-TXT-D7-0005, V06-TXT-D7-0013, V02-TXT-D7-0017, V01-TXT-D7-0020; 10 rows in `visual_audio_index.csv`
- **Related:** P126, P144, P128
- **What it reflects:** The final blast gets width rather than loudness: the only place where the mix opens to the sides.

### P136 — Every video swings widely in brightness between shots and contains at least one dark shot

*Directions:* D6, D3, D2 · *level:* video · *kind:* absolute-in-sample, predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Inside each video the shot mean luma spans at least 69 levels (69-112) and every video has at least one dark shot (mean luma below 70; 41 of 164 shots). The typical step between neighbouring shots is about 22 luma levels (median of 154 boundaries), and about half of the boundaries change mean luma by 20 levels or more. Inside a shot the level is comparatively steady.

- **luma span of shot medians per video** (Y' levels; per video; data D): V10 69, V06 79, V05 83, V02 86, V09 91, V01 103, V03 105, V08 106, V07 109, V04 112
- **|delta luma| between adjacent shots** (Y' levels; boundary; data D): n=154; median about 22; per-video medians 14 (V02), 15 (V10), 18 (V06), 21 (V05), 23 (V08, V09), 26 (V01), 29 (V04), 31 (V07), 37 (V03); share >= 20 levels: 0.42-0.85 per video
- **in-shot drift (last minus first interior frames)** (Y' levels; shot; data D): per-video medians 3.7-7.6, V10 11.9, V09 15.0
- **dark shots (< 70) per video** (count; shot; data D): V01 4, V02 1, V03 1, V04 3, V05 5, V06 2, V07 13, V08 2, V09 2, V10 8
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 videos with span >= 69 and >= 1 dark shot. threshold 70 is arbitrary; with a threshold of 60 only six videos keep a dark shot (V01, V05, V06, V07, V08, V10); the darkest shots of V02, V03, V04, V09 lie at 61-67
- **Per video:** V01 yes; V02 yes; V03 yes; V04 yes; V05 yes; V06 yes; V07 yes; V08 yes; V09 yes; V10 yes. equal weight: 10/10
- **Base rate / comparison:** in-shot change is much smaller than between-shot change (median in-shot drift 3.7-15 vs median boundary step 14-37 in the same videos)
- **Robustness:** true for each video separately; threshold sensitivity noted; bright shots (>= 130) are absent in V07 and V10, so "dark and bright in every video" does not hold
- **Exception** (V07, V10): no bright shot at all: both videos live in a dark key (space; lamp-lit rooms) — explained: yes
- **Limits:** mean luma of the whole frame including the caption; whether the swing is planned as a "colour script" cannot be said
- **Control pass (ctK2):** upheld — Nothing (threshold dependence disclosed). Recomputed: Span 69-112 per video; 41 dark shots (< 70) in 10/10 videos, at < 60 in 6 videos; boundary step median 22.8 (n=154), >= 20 in 86.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/colour_span_per_video.csv`, `stage_03_patterns/work/anC/appendix/colour_boundary_by_video.csv`, `stage_03_patterns/work/anC/appendix/colour_regimes_per_video.csv`, `stage_03_patterns/work/anC/appendix/inshot_luma_sharpness_per_video.csv`; text V02-TXT-D6-0004, V01-TXT-D6-0009, V09-TXT-D6-0001, V10-TXT-D6-0001, V07-TXT-D6-0014; 164 rows in `visual_audio_index.csv`
- **Related:** P114, P068, R012
- **What it reflects:** visual variety from shot to shot comes largely from key and palette changes

### P138 — Every emissive or very bright source carries a soft halo

*Directions:* D6, D3, D5 · *level:* event · *kind:* absolute-in-sample · *status:* confirmed in sample (presence); radii indicative / подтверждено в выборке · *control pass:* upheld

Lamps, lanterns, bulbs, neon, windows, screens, the moon, the sun, glowing objects and explosion cores are surrounded by a smooth halo without a hard edge in all ten videos. For small practical lights the halo falls to 10 % of its peak excess at roughly 45-175 px from the source (4-16 % of the frame width); the moon reaches 15-16 % and the V07 sun 34 %. The core of the source is often clipped to white while the halo keeps the colour of the light. Whether the halo is rendered emission or a post bloom is undetermined.

- **radius at 10 % of peak excess (r10)** (px full frame; % of width; radial profile; data M/E): V01 lamp 92 (8.5 %), candle 144 (13.3 %), lantern 40; V02 lanterns 66-86 (6.1-8.0 %); V06 moon 162-174 (15-16 %), lantern 48; V07 sun 366 (33.9 %), star 81 (7.5 %); V08 headlamps 56-64 (5.2-5.9 %); V09 44-173 (4-16 %); V10 bulbs 96-135 (8.9-12.5 %)
- **radius at 50 % (r50)** (px; radial profile; data M/E): 24-68 px for lamps and bulbs (V02 24-50, V01 52-68, V10 39-47, V06 lantern 24); moon 30-66; sun 174
- **peak** (Y'; source core; data M): 212-255, clipped core radius 7-82 px
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 with halos described; radii measured in 7.
- **Per video:** V01 present; V02 present; V03 present; V04 present; V05 present; V06 present; V07 present; V08 present; V09 present; V10 present
- **Base rate / comparison:** not applicable (no bright source without a halo is recorded)
- **Robustness:** all ten videos; the radius range is wide and source-dependent
- **Alternatives:** small coloured halo / wide white haze glare (V05 hall, V08 sun) / four-point star flares (V07, V09, V10)
- **Exception** (V07-TXT-D6-0007): a flat red screen banner has no bloom while the neon numerals beside it do — explained: yes
- **Exception** (V09-TXT-D6-0005): the night muzzle flash of V09 has only a very small halo — explained: partly
- **Limits:** radii come from different ROI rules; six videos have numbers; no common ROI rule for radii
- **Control pass (ctK2):** upheld — Radii rest on Stage 1 ROIs chosen per video. Recomputed: 10/10 by text and matrix; halos seen on uncited frames (V10 bulb, V05 neon and windows, V02 lantern, V07 screens). Radii not recomputed.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/post_global_characteristics_matrix.csv`, `stage_03_patterns/work/anC/appendix/text_feature_presence_matrix.csv`; text V02-TXT-D6-0009, V05-TXT-D6-0015, V06-TXT-D6-0005, V07-TXT-D6-0009, V04-TXT-D6-0013, V08-TXT-D6-0020, V10-TXT-D6-0001, V09-TXT-D6-0004 …; 10 rows in `visual_audio_index.csv`
- **Related:** P068, P172, P122
- **What it reflects:** light sources feel luminous and tie the flat figures into the atmosphere of the set
- **Hypotheses about mechanism (not established):** post bloom or renderer emission (open in 8 videos)

### P141 — The opening across all directions: voice, caption, music, camera move and character action all start on the first frame

*Directions:* D1, D2, D3, D4, D5, D6, D7 · *level:* video · *kind:* absolute-in-sample, predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

In all ten videos the first word starts at 0.00 s and 6-9 words are spoken in the first 2 s (9-13 in 3 s); the first caption is on screen at frame 0 or 1; a camera move starts at frame 0 or 1 (push-in 7, lateral 2, pull-out 1); the loudness of the first second is 1.2 LU below to 2.0 LU above the video median (no fade-in); the first frame shows the protagonist figure, centred, in a lit set (first-frame mean luma 55-147, no black or title frame). A music bed is detected from 0.0 s in 9 videos (V02 0.38 s, E). The first shot lasts 0.8-4.8 s in nine videos (V08 11.7 s) and 1-3 shots have started within 5 s; it holds 2-11 registered movements and at least one visual effect in 9 of 10 (V10 none); the first narrative block is a hook in 8 of 10 (setup in V04 and V05).

- **first word onset** (s; audio time; data M): 0.00 in 10/10
- **words in the first 2 s** (count; ASR; data M/E): 6-9, median 8
- **first shot duration** (s; F24; data M): 0.83, 1.17, 1.79, 2.00, 2.54, 2.83, 3.46, 3.96, 4.79, 11.71
- **loudness of the first second minus video median** (LU; momentary LUFS; data M): -1.2..+2.0
- **effects in the first shot** (count; effect records; data M): 0-5; >= 1 in 9/10 (base rate over all shots 0.75)
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 for voice, caption, camera move and character on the first frame. music 9/10 at 0.0 s (E); effect in first shot 9/10; hook block 8/10; first shot under 5 s 9/10
- **Per video:** V01 confirmed; V02 confirmed; V03 confirmed; V04 confirmed; V05 confirmed; V06 confirmed; V07 confirmed; V08 confirmed; V09 confirmed; V10 confirmed. one case per video
- **Base rate / comparison:** Base rates inside the videos: shots with an effect 0.75 (first shots 9/10); camera edge speed in the first 12 frames is not higher than the video median (lower in 8 of 10) - the opening is in motion but not faster than the rest.
- **Robustness:** No video departs on the frame-0 components. Partial departures: V08 (long first take of 11.7 s), V10 (no effect; first shot is a close-up; fast opening camera move 156 % width/s), V02 (music start detected at 0.38 s).
- **Alternatives:** Opening framing varies: full shot 4, medium/medium-long 4, long 1, close-up 1; the first join is a dissolve in 8.
- **Exception** (V08-S001): V08 opens with an 11.7 s travelling take that contains several framings (in-shot montage, P042) instead of early joins — explained: yes
- **Exception** (V10-S001): V10 (second-person explainer) opens on a close-up without a visual effect — explained: partly
- **Limits:** music start signal-derived (E); Ten cases; the list describes what is on the first frame, not why. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** upheld — Nothing material. Not re-derived: type of the opening move, music start (E), hook label (E), the centred protagonist (anX viewed the frames). The loudness range depends on the measure (anX: -1.2..+2.0 LU with the 400 ms loudness). Recomputed: ORIGINAL tables, ten videos: first word at 0.00 s 10/10; words started in 2 s 6-9, in 3 s 9-13; first caption at frame 0 (8 videos) or 1 (V03, V05); first camera-move record at frame 0 (9) or 1 (V08); first-frame mean luma 54.8-146.9; level of the first second -4.8..+0.4 dB against the video median (50 ms RMS); effect record in the first shot 9/10 (V10 none; all shots 125/164); first shot 21-115 frames in nine videos, V08 281.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X08_opening_ending.csv`, `stage_03_patterns/work/anX/appendix/X10_narrative_function_tables.csv`; supporting V01, V02, V03, V04, V05, V06, V07, V08 …; 20 rows in `visual_audio_index.csv`
- **Related:** P002, P005, P022, P025, P113, P115, P142, P097, P153, P132
- **What it reflects:** The video starts at full density with no build-up: the first frame already has the protagonist doing something, the first caption word, the moving camera and the voice at working level.

### P142 — The ending across all directions: last caption word on the last frame, voice ends 0.04-0.52 s before the file, camera nearly at rest, an effect in the last shot, no fade

*Directions:* D1, D2, D3, D5, D6, D7 · *level:* video · *kind:* absolute-in-sample, predominant · *status:* confirmed in sample (picture, caption, voice timing); sound tail corrected / подтверждено в выборке · *control pass:* refined

As stated for caption, voice, camera, picture brightness and the effect in the last shot; replace the loudness sentence by: the 0.04-0.52 s after the last word are a quiet tail, 4.5-23 dB below the video median level (10/10); whether the music is faded or simply continues without the voice is not determined.

- **tail after the last word** (s; audio time vs F24 end; data M): 0.04, 0.13, 0.18, 0.20, 0.33, 0.34, 0.37, 0.39, 0.45, 0.52
- **camera edge speed, last 12 frames (median)** (% width per s; global-motion series; data D): 0.1-7.1 in 9 videos; V08 95.0; video medians 15-43
- **mean luma change over the last 12 frames** (levels; frame series; data M): -10.7 (V02), -4.0 (V08), others within -1.5..+3.0
- **last join before the end** (s; F24; data M): 1.08, 1.42, 1.42, 2.25, 2.58, 2.67, 4.92, 5.38, 5.96, 10.79
- **absolute zoom rate, payoff-block shots vs others** (% per s (median); per shot; data D): 5.1 (n=12) vs 13.5 (n=152); lower in 7/7 videos with a payoff block
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: 10/10 last caption on the last frame, effect in the last shot, voice to within 0.52 s of the end; 9/10 camera nearly at rest; 9/10 no luma drift. payoff-block comparison: 7 videos have a block labelled payoff/resolution
- **Per video:** V01 confirmed; V02 confirmed; V03 confirmed; V04 confirmed; V05 confirmed; V06 confirmed; V07 confirmed; V08 confirmed; V09 confirmed; V10 confirmed. one case per video
- **Base rate / comparison:** Base rates: effect in a shot 0.75; extreme-wide start 16/164 shots; camera speed compared with the same video's median.
- **Robustness:** V08 is the one departure on camera rest (final shot still dissolving in and moving). Burst-type effects fall in the last 15 % of the running time in 6 of 10 videos (V01, V02, V04, V06, V08, V09); three end on a mushroom cloud (P149).
- **Alternatives:** Final picture: character(s) in deadpan or smug pose (V01, V03, V04, V05, V09, V10), explosion cloud with a character in front (V02, V06, V08), spacecraft leaving (V07).
- **Exception** (V08-S012): V08: last join 2.25 s before the end, camera still travelling at 95 % width/s in the last half second — explained: partly
- **Limits:** music end signal-derived (E); Ten cases. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** refined — "The loudness of the last 300 ms is 1.1 LU above to 3.2 LU below the median" is an artefact of the 400 ms loudness window that still contains the last word. After the last word the sound level drops by 4.5-23 dB in every video. "No fade" is shown for the picture only. Recomputed: ORIGINAL tables: last caption runs to the last frame 10/10; last word ends 0.04-0.52 s before the end 10/10; camera edge speed over the last 12 frames 0.1-7.1 %/s in nine videos (video medians 15-43), V08 95.0; mean luma change over the last 12 frames -4.0..+3.0 in nine, V02 -10.7; effect record in the last shot 10/10 (all shots 0.76). Level of the last 300 ms 4.5-23.0 dB BELOW the video median in 10/10 (50 ms RMS); last second 0.9-7.8 dB below in 10/10.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X08_opening_ending.csv`, `stage_03_patterns/work/anX/appendix/X10_narrative_function_tables.csv`, `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`; supporting V01, V02, V03, V04, V05, V06, V07, V08 …; contradicting V08-S012; 20 rows in `visual_audio_index.csv`
- **Related:** P002, P011, P027, P036, P149, P113, P141, P097, P152, P126, P135, P017
- **What it reflects:** The video stops on the last word: no outro, no fade, no held end card; the camera has almost come to rest on a final tableau that still carries an effect.

### P143 — The caption track follows the voice only: it holds the last word through pauses and ignores non-speech sound, movement, effects and joins

*Directions:* D6, D7, D1, D4, D5, D2 · *level:* event · *kind:* absolute-in-sample, negative · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

After a sentence end the next caption change comes a median 0.13 s later (quartiles 0.07-0.17 s), i.e. at the next spoken word, and only 41 % of sentence ends have a caption change within +-125 ms (circular-shift expectation 67 %; below expectation in 8 of 9 videos): the last word stays up through the pause. Audio onsets that are not word onsets have a caption change within +-125 ms in 53 % (expected 68 %; below in 10 of 10 videos). Caption changes are not attracted by movement starts, effect onsets, camera-move starts or joins beyond what the word rhythm gives (73-82 % against 60-68 % expected, the excess of 7-15 points being the word-synchrony of those events themselves). The caption remains visible and unchanged through flashes and explosions in the kept frames (V01 F44-F47, V08 F1543-F1547).

- **caption change within +-125 ms of a sentence end** (share; 138 sentence ends, 9 videos; data M/E): 0.41 vs 0.67 [0.60, 0.75]
- **caption change within +-125 ms of an off-word audio onset** (share; 1685 onsets; data M): 0.53 vs 0.68 [0.66, 0.70]
- **Counts** (unit: sentence end): relevant 138, known 138, confirmed 82, exceptions 56, unknown 0, n/a 0; share of known: 82/138 without a caption change within +-125 ms. the 56 are short pauses where the next word starts within 125 ms
- **Base rate / comparison:** Circular shift as quoted.
- **Robustness:** Stable across videos; V07 is the one video without the sentence-end deficit (+0.04).
- **Exception** (V07): V07 has the shortest pauses; the next word starts within 125 ms of most sentence ends — explained: yes
- **Limits:** All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** upheld — Nothing material. Addition: after a pause the caption of the next word appears about 90 ms before the voice (P171), so "follows the voice" is exact for running speech and reversed by two frames at sentence starts. Recomputed: ORIGINAL tables: caption change within +-125 ms of a sentence end 56/138 (0.41 vs 0.67 [0.59,0.75]; above baseline in 1/9 videos); next caption after a sentence end median 0.142 s (0.092-0.186). Off-word onsets, movement, effects, camera: not re-derived.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`; 2 rows in `visual_audio_index.csv`
- **Related:** P016, P134, P115, P117, P118
- **What it reflects:** The caption is a pure word display locked to the narration; nothing else in picture or sound moves it.


#### Typical values, ranges and predominant solutions

### P137 — Caption chunks are one word, sometimes two, on a single line

*Directions:* D6, D1, D7 · *level:* event · *kind:* predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

A caption event shows one word in 76 % of cases, two words in 21 %, three in 2 % and four or more in 0.4 % (7 events: 6 in V04, 1 in V07); the median text is 5 characters long, 90 % are at most 8 characters and the longest is 19. The text is one line; the chunk is typically 23 % of the frame width and stays under about 57 % in 95 % of events.

- **words per event** (share; event; data M): 1: 0.76 (per video 0.68-0.83); 2: 0.21 (0.16-0.25); 3: 0.02 (0.00-0.04); >= 4: 0.003
- **characters per event** (count; event; data M): median 5 in every video; p90 7-9; max 11-19
- **width** (% of frame width; event bbox; data M): median 20-24 % (V07 39 contaminated); p95 39-65 %
- **two-line events** (share; OCR lines; data M/E): 0-5 % per video (V07 12 %), mostly OCR artefacts; V06 states 5 two-line events
- **Counts** (unit: caption event): relevant 1827, known 1827, confirmed 1776, exceptions 51, unknown 0, n/a 0; share of known: 1776/1827 (97 %) with one or two words.
- **Per video:** V01 0.98; V02 0.99; V03 1.00; V04 0.93; V05 0.99; V06 0.98; V07 0.95; V08 0.98; V09 0.96; V10 0.97. per-video share of 1-2 word events 0.93-1.00
- **Base rate / comparison:** not applicable
- **Robustness:** stable across videos; V04 has the longest chunks
- **Exception** (7 events with >= 4 words (V04 6, V07 1)): short function-word groups shown together; partly OCR merges — explained: partly
- **Limits:** merged OCR events; a few merges glue neighbouring words; word grouping rules (which words are joined) are for D1/D7
- **Control pass (ctK2):** upheld — Character figures differ slightly by text field (5 / 8 / 19 on normalised text). Recomputed: Words per event: 1 in 1386 (76 %), 2 in 390 (21 %), 3 in 44, 4+ in 7 (V04 6, V07 1); 1-2 words 1776/1827. Characters with punctuation (OCR text): median 6, p90 10, max 24. OCR line count 1 in 1756 events.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/caption_visual_per_video.csv`; text V01-TXT-D6-0005, V02-TXT-D6-0011, V06-TXT-D6-0008, V10-TXT-D6-0021; 10 rows in `visual_audio_index.csv`
- **Related:** P115, P116, P117
- **What it reflects:** the caption is a rhythm device: one large word at a time

### P145 — Vertical zoning of the frame: environment on top, faces in the middle band, caption at 70 %, ground and props below

*Directions:* D2, D6, D3 · *level:* set · *kind:* predominant, visual · *status:* tentatively supported (visual, not re-viewed) / предварительно поддержано · *control pass:* upheld

In the 80 representative frames compared (8 shots from each video, middle of the shot) the 9:16 frame is layered in the same way: the upper third carries sky, ceiling, signage or the upper part of the set; heads and the main action lie between about 30 % and 60 % of the height; the one- or two-word caption sits just below the lower-third line; the lowest quarter shows ground, floor pattern or foreground props (rails, grass, table, checkered floor). Subjects larger than the middle band (close-ups, V10) keep the face above the caption line. Insert/diagram shots without characters (V07 device screens, V04 cross-sections) follow the same caption position but centre the object.

- **caption centre height** (% of frame height; full frame; data M): 70.3
- **attention centre height** (% of frame height; full frame; data E): median 45 (see P028)
- **Counts** (unit: frame compared): relevant 80, known 80, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. visual comparison of a non-random set of kept frames: no frequency is derived from it; frequencies are in P028
- **Per video:** V01 seen on 8 frames; V02 seen on 8 frames; V03 seen on 8 frames; V04 seen on 8 frames; V05 seen on 8 frames; V06 seen on 8 frames; V07 seen on 8 frames; V08 seen on 8 frames; V09 seen on 8 frames; V10 seen on 8 frames. 8 frames per video
- **Base rate / comparison:** not applicable (visual family)
- **Robustness:** Visual judgement on 80 frames; the numeric counterpart (P028) exists for six videos. Validation is internal: all ten videos took part in the search; screening was exploratory (no multiplicity correction).
- **Limits:** gallery is not a random sample
- **Evidence:** tables `stage_03_patterns/work/anB/appendix/H01c_attention_centre_grid_counts.csv`; 80 rows in `visual_audio_index.csv`
- **Related:** P028
- **What it reflects:** The composition reserves a fixed band for the caption and builds the picture around it.

### P147 — The same set returns under a second light state inside one video

*Directions:* D3, D6, D1 · *level:* video · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Seven videos show one location twice with a different lighting state and palette: cell day / night (V04), bathroom day / night (V07), telegraph office day / night (V09), betting room day / night (V03), fort wall day / night / dawn (V02), ride site day / night (V06), elevator warm / dimmed blue within one shot (V10). Geometry and props stay, the colour key changes.

- **luma of the two states** (frame mean Y'; shot medians; data D/M): V04 S001 138 vs night cell shots S009-S011 69-84; V09 office day S009 89 vs night S010 61; V10 elevator 52 -> 29 inside S009
- **Counts** (unit: video): relevant 10, known 10, confirmed 7, exceptions 3, unknown 0, n/a 0; share of known: 7/10. V01, V05, V08 counted as exceptions (no same-set relight found)
- **Per video:** V02 yes; V03 yes; V04 yes; V06 yes; V07 yes; V09 yes; V10 yes (in-shot); V01 no; V05 alley returns darker and bluer (partial); V08 no
- **Base rate / comparison:** not applicable
- **Robustness:** without any one video the share stays 6/9 or 7/9
- **Limits:** V01, V05, V08 revisit related spaces but without a clear same-set relight; small n; identity of sets judged from descriptions and one sheet
- **Control pass (ctK2):** upheld — 7/10 is a lower bound; V01 counted as "no" without a test. Recomputed: Cited records confirmed for V04 (corridor night version), V07 (night bathroom, V07-TXT-D3-0009), V09 (telegraph office day/night), V10 (in-shot). Location-entity test is weak (entities are split by time of day). V01 tunnel LOC01 spans shot luma 36-98 over 7 shots: possible further case.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/colour_shot_table_with_classes.csv`; text V04-TXT-D3-0020, V07-TXT-D3-0009, V09-TXT-D3-0015, V03-TXT-D3-0026, V02-TXT-D3-0016, V10-TXT-D6-0008, V05-TXT-D6-0006; 11 rows in `visual_audio_index.csv`
- **Related:** P136, P068, P172
- **What it reflects:** time passing and mood change are shown by re-lighting a known place

### P150 — The centre of attention lies in the upper-middle of the frame, above the caption slot

*Directions:* D3, D6, D2 · *level:* shot · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

In the three videos where Stage 1 recorded an attention centre per shot (52 shots), it lies at a median 45 % of the frame height (IQR 38-50 %) and near the horizontal middle (median x 49-51 %); in 49 of 52 shots it is above the caption band (68-73 %), so the face or key object and the caption word form a vertical pair: subject above, word below, with the lower body or the ground under the word.

- **attention centre y** (% of frame height; shot; data M/E): V02 median 45 (IQR 37-50), V04 45 (40-52), V06 46 (39-50); pooled min-max 25-80
- **head height in frame** (% of frame height; character specimens (all videos); data M): per-video medians 7.0-12.2 % (V10 18.6 %)
- **Counts** (unit: shot): relevant 164, known 52, confirmed 49, exceptions 3, unknown 112, n/a 0; share of known: 49/52 (94 %). unknown = seven videos without the field
- **Per video:** V02 20/20; V04 16/19; V06 13/13. equal weight 0.95
- **Base rate / comparison:** a centre placed without regard to the caption would fall below 68 % in about a third of cases if spread evenly over the frame
- **Robustness:** each of the three videos >= 0.84; seven videos unknown
- **Exception** (V04-S002, V04-S017): cutaway diagram shots: the digging figure is at the bottom of a tall cross-section — explained: yes
- **Exception** (V04-S015): low object (shovel on the floor) as subject — explained: yes
- **Limits:** attention centres are Stage 1 picks (faces, key props), partly estimated; known for V02, V04, V06 only; composition proper belongs to D2; recorded here for the caption relation
- **Control pass (ctK2):** upheld — Three videos only (stated). Recomputed: 52 shots in V02, V04, V06: attention centre y median 45-46 %; above the caption band in 49/52.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/attention_centre_vs_caption.csv`, `stage_03_patterns/work/anC/appendix/char_specimen_measures_per_video.csv`; contradicting V04-S002, V04-S015, V04-S017; text V01-TXT-D6-0005, V02-TXT-D6-0001, V06-TXT-D6-0002; 3 rows in `visual_audio_index.csv`
- **Related:** P115, P118
- **What it reflects:** the fixed caption and the subject do not fight for the same place, although the caption is allowed to cover bodies

### P182 — The halo of a small light reaches about 55 px beyond its bright core, whatever the size of the core

*Directions:* D6, D5, D3 · *level:* entity · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* supplement

For the 15 small practical lights and point sources with a measured core (lanterns, lamps, torch, bulb, moon, stars; V02, V06, V07, V10) the halo falls to 10 % of its peak excess at 3.9 times the core radius in the median (1.1-10.3), i.e. a median 54 px beyond the edge of the core (quartiles 44-79 px, 4-7 % of the frame width). The reach beyond the core does not grow with the core (rank correlation 0.10, n 15), while the outer radius does (0.72); the ratio to source size therefore falls from about 10 for the smallest cores (7 px) to 2-3 for large ones (30-60 px). Half of the excess is lost at about half the outer radius (r50/r10 median 0.48, quartiles 0.36-0.61, 23 sources, 7 videos). Large emissive bodies (fireballs, ignition flash, the V07 sun) reach 195-450 px beyond their core (4.5-10 times the core radius; 5 sources, 3 videos).

- **r10 / core radius, small lights** (ratio; radial mean luma profile, full resolution; data M profile, E r10; V06 core D, V10 core E): n 15, median 3.86, min-max 1.13-10.26
- **halo reach beyond the core, small lights** (px (1080 wide); same; data same): median 54, IQR 44-79, min-max 9-147; per video medians V02 54, V07 47, V06 99, V10 94
- **r10, all small lights** (px; same; data M/E): n 25 in 7 videos: median 78, 40-174 (3.7-16 % of width)
- **r50 / r10** (ratio; same; data M/E): n 23, median 0.48, IQR 0.36-0.61
- **Counts** (unit: light source): relevant 33, known 20, confirmed 15, exceptions None, unknown 13, n/a None; share of known: core known for 20 of 33 sources (15 small, 5 large). 33 measured sources in 7 videos; V03, V04, V05 have no radial halo table; V01, V08, V09 give radii without a core size
- **Per video:** V02 7 small with core + 3 large; V06 3 + 1; V07 3 + 1 (2 without core); V10 2; V01 4 without core; V08 5 without core; V09 2 without core; V03 unknown; V04 unknown; V05 unknown. median reach per video 47-99 px in the four videos with a core
- **Base rate / comparison:** not applicable (a size relation); comparison: large emissive bodies 195-450 px
- **Robustness:** Leave-one-video-out median reach 53-68 px, ratio 3.7-3.9. Attack: V02 supplies 7 of 15; the moon and the bulb (V06, V10) reach 87-147 px, about twice the lanterns, so 'constant' holds within a factor of two to three, and source brightness against the surround was not controlled; core definitions differ (clipped radius in V02 and V07, plateau of a 6-px profile in V06, stated glass size in V10). One outlier (sun behind the rocket bundle, 9 px beyond a 71 px core) is a glare seen through objects.
- **Refinements:** Whether the halo is rendered or added in post stays undetermined (P138).
- **Exception** (V02 sun glow behind rocket bundle S016 F1313): glare partly hidden by objects; the profile is cut by the scene — explained: partly
- **Limits:** r10 is biased by scene content in the ring (Stage 1 marks it E); Four videos with a core size; no table for V03, V04, V05. The softening of the picture around effects (P170) has no radius measurement and is not covered.
- **Evidence:** tables `stage_03_patterns/work/anV/appendix/halo_sources.csv`, `stage_03_patterns/work/anV/appendix/halo_summary.csv`; supporting V02/pass_d36/glow_B1.csv: night lantern (S008 F790), V06/pass_d36/glow_radial_B1.csv: moon (S005 night, F420), V07/pass_d36/glow_B1.csv: bright star with flare (S007), V10-OB04; contradicting V02/pass_d36/glow_B1.csv: sun glow behind rocket bundle (S016 F1313); text V02-TXT-D3-0016, V06-TXT-D3-0010; 3 rows in `visual_audio_index.csv`
- **Related:** P138, P107, P169, P170
- **What it reflects:** Gives the glow a size rule: a fixed soft margin of about 5 % of the frame width around a small light, not a multiple of the light's size.

### P166 — Shot scale and angle go with content: medium shots are character shots, extreme-wide and high-angle shots are place shots with few figures and little registered movement

*Directions:* D2, D3, D4 · *level:* shot · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Mean number of identified characters per shot by start scale: medium 1.91 (64 shots), wide 1.50 (56), close 0.93 (28), extreme-wide 0.50 (16); registered movements per second (median) 1.41 / 1.16 / 0.98 / 0.60; face-expression events per second 0.49 / 0.35 / 0.33 / 0.15. High-angle shots hold 0.78 characters against 1.72 for the others (32 vs 123 shots) and 0.74 against 1.29 movements per second. Within-video rank correlations: medium start with character count +0.36 (same sign in 9 of 10 videos), extreme-wide with movements per second -0.35 (8 of 8), high angle with character count -0.36 (8 of 9). Close shots are the ones that most often contain an effect (0.93 against 0.62-0.80).

- **characters per shot by scale group** (mean count; shots.n_ch_ids; data E): medium 1.91, wide 1.50, close 0.93, extreme-wide 0.50
- **registered movements per second by scale group** (median per shot; animation records / shot duration; data M/E): 1.41, 1.16, 0.98, 0.60
- **Counts** (unit: shot): relevant 164, known 164, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. angle known for 155 shots
- **Base rate / comparison:** Comparison between scale groups inside each video (within-video ranks), with shot length and position partialled out (partial correlations +0.39, -0.47, -0.37).
- **Robustness:** Leave-one-video-out ranges +0.29..+0.40, -0.40..-0.31, -0.38..-0.34.
- **Limits:** scale and angle classes are Stage 1 labels mapped to groups (E); character IDs from shot fields; Partly follows from what the scale classes mean (a medium shot is defined on a figure). All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** upheld — Means identical; my within-video coefficients for the last two are smaller than quoted (-0.35, -0.36), signs and video counts agree. Partly definitional: crowds in extreme-wide views are not counted as identified characters. Recomputed: Recount: characters per shot medium 1.91 (64), wide 1.50 (56), close 0.93 (28), extreme-wide 0.50 (16); movements per s 1.41 / 1.16 / 0.98 / 0.60; high angle 0.78 (32) vs 1.72 (123). Within-video rank correlations: medium x characters +0.35 (10/10 videos), extreme-wide x movements per s -0.21 (negative in 8/8), high angle x characters -0.27 (negative in 8/8).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X04_shot_assoc_screen.csv`, `stage_03_patterns/work/anX/appendix/X02_shot_features.csv`, `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`
- **Related:** P045, P048, P065, P150
- **What it reflects:** Acting is staged in medium and wide framings; the highest and widest views show the place and are short pauses in the acting.

### P168 — Effects are often already present when a shot arrives, and they rarely run across a join

*Directions:* D2, D5 · *level:* event · *kind:* predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

63 of 240 effect onsets (26 %) lie within 4.5 frames of a shot boundary or in the first three frames of the video, while those windows cover about 10 % of the running time; after a join an effect onset follows within +-125 ms at 29 % of the 154 boundaries (circular-shift expectation 9 %; above expectation in 10 of 10 videos; median lag +0.12 s). Only 12 of 154 boundaries have an effect record that runs through the join.

- **effect onsets in boundary windows** (share of onsets; +-4.5 frames; data M): 63/240 = 0.26 vs about 0.10 by time share
- **boundaries followed by an effect onset within +-125 ms** (share; 154 boundaries; data M): 0.29 vs 0.09
- **Counts** (unit: effect onset): relevant 240, known 240, confirmed 63, exceptions 177, unknown 0, n/a 0; share of known: 63/240 (26 %). 177 onsets inside shots
- **Base rate / comparison:** Time share of the boundary windows about 10 %.
- **Robustness:** Leave-one-video-out excess +0.18 or more; partly a recording convention.
- **Alternatives:** Effects triggered by an action inside the shot (P159, P167).
- **Limits:** effect records are kept per shot in Stage 1, which favours onsets at shot starts; Per-shot recording of effects in Stage 1 inflates the share. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** upheld — Nothing in the counts. The through-running count is a lower bound by construction (records are kept per shot), as anX notes. Recomputed: 63/240 effect onsets within 4.5 frames of a join or in the first 3 frames (reproduced); 26 of them are exactly the shot-start frame; 12/154 joins have an effect record running through.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`, `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`, `stage_03_patterns/work/anX/appendix/X05_transition_joint.csv`
- **Related:** P040, P139, P141, P100, P094
- **What it reflects:** Standing effects (glow, smoke, dust, sparkle) belong to a shot from its first frame; they are part of the set-up of the picture rather than timed entrances.


#### Context-dependent (conditional) rules

### P140 — Where a sentence break and a shot change meet, the sentence starts first and the picture follows about 0.1-0.25 s later

*Directions:* D1, D2, D7 · *level:* transition · *kind:* conditional, predominant · *status:* confirmed in sample / подтверждено в выборке · *control pass:* upheld

Of 135 boundaries with sentence data (nine videos), 56 (41 %) have a sentence start 20-400 ms BEFORE the boundary and only 3 (2 %) have one 20-400 ms AFTER it; the circular-shift expectation is 10 % for each side. For the 56, the sentence starts a median 165 ms before the boundary (quartiles 106-269 ms) and 82 ms before the first frame of the picture change (quartiles 17-144 ms): for dissolves a median 221 ms before the mix midpoint (44 of 95), for hard cuts a median 88 ms before the cut (11 of 31). The signal-derived quiet intervals show the same order: a quiet interval ends 20-400 ms before the boundary at 42 boundaries and after it at 7 (154 boundaries, ten videos).

- **sentence start minus boundary** (s; boundary_f24/24 (mix midpoint for dissolves); data M/E): n=56 of 135; median -0.165, IQR -0.269..-0.106
- **sentence start minus first frame of the picture change** (s; core_start_f24/24; data M/E): median -0.082, IQR -0.144..-0.017
- **share of boundaries with a sentence start 20-400 ms before** (share; per video; data M/E): V01 9/21, V03 3/20, V04 7/18, V05 8/13, V06 7/14, V07 7/20, V08 8/11, V09 6/9, V10 1/9
- **Counts** (unit: shot boundary): relevant 154, known 135, confirmed 56, exceptions 3, unknown 19, n/a 76; share of known: 56 before vs 3 after among the 59 boundaries that have a sentence start within 20-400 ms (95 %). 76 boundaries have no sentence start within 0.4 s (cut inside a sentence, R002); V02 (19 boundaries) has no sentence units
- **Per video:** V01 9 before / 0 after; V03 3/1; V04 7/2; V05 8/0; V06 7/0; V07 7/0; V08 8/0; V09 6/0; V10 1/0. before > after in all nine videos; share of boundaries with a leading sentence start 0.11-0.73 per video, mean 0.44
- **Base rate / comparison:** Circular shift of the sentence-start series inside each video (300 shifts): expected share 0.104 [0.059, 0.152] before and 0.101 [0.059, 0.156] after; observed 0.415 and 0.022. Pause ends within +-250 ms of a boundary: 62/135 (0.46) against 0.225 expected.
- **Robustness:** Direction holds in each of the nine videos; leave-one-video-out share before 0.39-0.46, after 0.01-0.03. The same asymmetry appears in the signal-derived quiet intervals (42 before vs 7 after), which do not depend on ASR. Caption timing shows ASR word onsets agree with the picture within a median +10..+50 ms (P134), so the lead is not an alignment offset.
- **Alternatives:** Alternative, more frequent case: the shot change falls inside a sentence with no relation to its start (76 of 135; R002).
- **Refinements:** Initial reading "cuts sit on sentence starts" (symmetric +-250 ms: 42/135 = 0.31 vs 0.13 expected) refined to a one-sided rule: the voice leads, the picture follows; never the reverse.
- **Exception** (V03-T004, V04-T003, V04-T005): three boundaries where the sentence starts 0.15-0.29 s after the join; V03-T004 is an iris-type join inside a quiet interval, the two V04 cases are dissolves at the end of a longer pause — explained: partly
- **Limits:** sentence starts from ASR punctuation (M/E), word onsets +-20-40 ms; The share of boundaries tied to a sentence start is video-specific (0.11-0.73); only the order is general. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** upheld — Nothing material. Details: "before > after in all nine videos" holds at the re-tiled boundary; at the midpoint V03 is 2 / 2 and at the first changed frame V08 is 2 / 5 (its sentences start after its long mixes have begun, before their midpoint). The 9 "other" joins do not show the order. The comparison with caption timing (P134) was the wrong support: after a pause the caption comes about 90 ms BEFORE the voice (P171). Recomputed: ORIGINAL boundaries and ASR: sentence start 20-400 ms before / after: re-tiled boundary 56 / 3 of 135 (baseline 0.10 each); mix midpoint 54 / 6; first changed frame 49 / 11 (median lead 143 ms); last mixed frame 39 / 3. Picture domain only, all ten videos incl. V02 (caption that opens a sentence): 70 / 8 of 154 vs first changed frame, 57 / 7 vs midpoint. Quiet-interval ends 42 / 7; own voice onsets after a pause 24 / 5. Windows 0-250, 0-500, 40-300, 85-400 ms: 40/2, 64/3, 43/3, 46/3. Dissolves 44 / 4, hard cuts 10 / 1, other joins 0 / 1 (midpoint). ASR sentence onsets agree with the signal (quiet-interval end minus ASR onset median -15 ms, n 70).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X05_transition_joint.csv`, `stage_03_patterns/work/anX/appendix/X05b_transition_joint_summary.csv`, `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`, `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`; supporting V08-T001, V08-T002, V08-T003, V08-T004, V05-T001, V05-T002, V05-T005, V09-T002 …; contradicting V03-T004, V04-T003, V04-T005
- **Related:** R002, P003, P139, P038, P017
- **What it reflects:** New thoughts are introduced by the voice a fraction of a second before the picture catches up; a picture change never anticipates the sentence.

### P154 — The sweat drop: one light-blue outlined teardrop at the temple for nervousness and startle

*Directions:* D5, D4, D3 · *level:* event · *kind:* conditional, predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

The only recurring emotive symbol is a light-blue teardrop with a white highlight and a darker outline, placed on the upper side of the head (temple or forehead), fixed to the head and sliding down a little. 16 registry records in 6 videos (V03 1, V04 3, V07 4, V08 3, V09 4, V10 1) plus one text mention in V06; none recorded in V01, V02, V05. Window 0.2-1.9 s (median 1.1 s); peak area median 0.05 % of the frame. It comes with wide or ring eyes: 10 of 16 sweat-drop shots carry that face wording against 34 % of the other shots; in eight timed cases the drop appears within 3 frames of the eye change in six (differences 0, 0, +2, -2, -3, +3; outliers +9 and -14).

- **window** (s; effect record; data M 12 / E 2 / U 2): n=16, median 1.12, IQR 0.66-1.70, min 0.21, max 1.88
- **peak area** (% of frame; mask; data M): n=12, median 0.05, max 2.5 (V09 many drops)
- **vertical position** (0-1 from top; centroid; data M): n=14, median 0.41
- **Counts** (unit: video): relevant 10, known 10, confirmed 7, exceptions 3, unknown 0, n/a 0; share of known: 7/10 videos. V01, V02, V05: the word does not occur in any text or registry record of the video (not mentioned; faces are described in detail there, so absence is likely but not verified frame by frame)
- **Per video:** V01 not recorded; V02 not recorded; V03 1; V04 3; V05 not recorded; V06 text only; V07 4; V08 3; V09 4; V10 1
- **Base rate / comparison:** P(ring or wide eyes | sweat-drop shot) = 10/16 = 0.62 against 50/148 = 0.34 otherwise; leave-one-video-out difference +0.22..+0.34.
- **Robustness:** Design identical on the comparison sheet in V03, V04, V07, V09, V10 and (smaller) V08. Co-occurrence is exploratory (keyword flag, 16 shots).
- **Alternatives:** Other emotive devices are single-video: anger steam and purple face (V08), tears (V03), bandage crosses and golden aura (V09), gold curls on a character (V02), shake lines (V10).
- **Exception** (V07-FX032, V10-D5-FX-000019): drop 14 frames before the wide eyes (V07: nervous first, startled later) and 9 frames after (V10: appears with a two-frame blink after the snap) — explained: partly
- **Limits:** 16 records
- **Control pass (ctK2):** upheld — - Recomputed: 16 records in V03, V04, V07, V08, V09, V10; window 0.21-1.88 s, median 1.12; area median 0.05 %; ring-eye wording in 10/16 sweat shots against 50/148 others (27/77 inside the six videos).
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/P2_startle_cases.csv`, `stage_03_patterns/work/anD/appendix/P1_pair_screen_shot_level.csv`, `stage_03_patterns/work/anD/appendix/B2_effect_cases.csv`; supporting V03-FX011, V04-FX006, V04-FX007, V04-FX008, V07-FX029, V07-FX030, V07-FX031, V07-FX032 …; text V03-TXT-D5-0007, V04-TXT-D5-0008, V07-TXT-D5-0036, V08-TXT-D5-0010, V09-TXT-D5-0015, V10-TXT-D5-0017, V08-TXT-D5-0017; 27 rows in `visual_audio_index.csv`
- **Related:** P077, P093, P090
- **What it reflects:** A single stock comic symbol is the whole emotive-effect vocabulary of the cast.

### P159 — The impact moment: burst effect with brightness step, strong audio onset or sound effect, and a camera move starting with it

*Directions:* D5, D6, D7, D2, D1, D4 · *level:* event · *kind:* conditional, with-alternatives · *status:* tentatively supported for effect + brightness step + sound in a subset of videos; camera component not confirmed / предварительно поддержано · *control pass:* weakened

A burst effect comes with a brightness step in about half of the moments (21-24 of 38; larger effects, larger step) and with a registered sound effect in a third (13-15 of 38; five of nine videos, mostly V01, V06, V10). A camera move does not start with it more often than chance once effects at shot starts are set aside. The components have no fixed order within +-0.1 s.

- **SFX start within +-125 ms of a burst-effect onset** (share of effects; 48 effects, 9 videos; data M/E): 0.27 vs 0.03 expected [0.00, 0.10]; within +-250 ms 0.33 vs 0.07
- **strong audio onset within +-125 ms** (share; onset strength top quartile; data M): 0.50 vs 0.32 [0.19, 0.47]
- **camera-move start within +-125 ms** (share; camera move records; data M/E): 0.40 vs 0.18 [0.06, 0.29]
- **narrative event start within +-125 ms** (share; narrative events; data E): 0.40 vs 0.11 [0.03, 0.21]
- **max frame-to-frame mean-luma step in the window (-3..+8 frames)** (levels 0-255; frame series; data M): >= 4 in 24/38 moments; up to 44 (V01 muzzle flash), 37 (V08 final explosion)
- **Counts** (unit: impact moment (cluster of burst effects within 0.5 s)): relevant 38, known 38, confirmed 28, exceptions 10, unknown 0, n/a 0; share of known: 28/38 (74 %) with a strong audio onset within +-250 ms; 15/38 with an SFX start; 24/38 with a luma step. 48 effects in 38 moments; V05 has no burst-type effect
- **Per video:** V01 8 moments, 5 with SFX; V02 6, 3; V03 2, 0; V04 5, 0; V06 4, 3; V07 1, 0; V08 3, 0 (no SFX registry); V09 6, 1; V10 3, 3. SFX coincidence above baseline in 4 of the 6 videos with >= 4 burst effects; narrative-event and camera-start coincidence above baseline in 6 of 6
- **Base rate / comparison:** Circular-shift baselines per component as quoted. Shot-level: P(shot has an SFX start | burst effect) vs none: within-video rank correlation +0.25 (6 of 8 videos).
- **Robustness:** Leave-one-video-out excess for the SFX link stays +0.19 or more; the audio-onset excess (+0.18) is +0.13 at its lowest. The brightness step depends on the effect size (correlation of effect peak area with the largest in-shot luma step +0.49, same sign in 7 of 7 videos).
- **Alternatives:** Two visual sub-types seen in the kept frames: (a) light bursts (muzzle flash, explosion) that white out part of the frame for 2-4 frames; (b) matter bursts (debris, sparks) without a brightness step.
- **Refinements:** Hypothesis "an impact is followed by a cut to the result" rejected: 5/38 boundaries within 0.5 s, expected 4.8.
- **Exception** (V04-FX002, V04-FX004, V04-FX005, V04-FX014, V04-FX016, V04-FX017): V04: none of the five moments has a sound-effect candidate within 0.25 s (nearest 0.67-6.2 s away) although the registry holds eight candidates; three of the five have a luma step of 5-23 levels and a strong audio onset within 80 ms; the two without (V04-FX014, V04-FX016) are breaking furniture and a small flash — explained: partly
- **Exception** (V08-FX023, V08-FX024, V08-FX025, V08-FX026): V08 has no sound-effect rows (unknown, not absent); its final explosion has the largest luma step and a strong audio onset at -7 ms — explained: yes
- **Exception** (V09-FX009, V09-FX012, V09-FX015, V09-FX022, V09-FX025): V09 registry holds one sound effect (the opening shot); later bursts have strong onsets within 0.1-0.5 s only — explained: partly
- **Limits:** SFX registry uneven (V08 none, V09 one event); effect onsets M, sound classes E; Sound-effect coverage is uneven between videos, so the share of moments with a sound is a lower bound for V08 and V09. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** weakened — The component "a camera move starting with it" comes from the nine moments at shot starts, where camera, effect and event records all begin with the shot; inside shots it is at chance. The device is complete in 6 of 38 moments and three videos; the sound component exists in five videos. No stable order: the luma step follows the registered onset by a median 83 ms (22 after, 9 before), strong onsets lie a median 20 ms before it (13 before, 8 after), SFX starts at -7 ms. Recomputed: 38 moments from 48 burst effects (9 videos) reproduced. Per moment within +-250 ms: luma step >= 4 levels 21; strong onset 27 (0.71 vs 0.54, upper limit 0.68; +-125 ms 19 = 0.50 vs 0.32, upper limit 0.47); SFX start 13 (0.34 vs 0.07) in five videos (V01 5, V06 3, V10 3, V02 1, V09 1); camera-move start 20 (0.53 vs 0.32); narrative-event start 17. All five components in 6 moments (V01 2, V09 1, V10 3); three or more in 19; none or one in 12. 9 moments lie at a shot start; without them (29): camera-move start 11 (0.38 vs 0.34), strong onset +-125 ms 13 (0.45 vs 0.33, inside the interval), SFX 7 (0.24 vs 0.07), narrative event 9 (0.31 vs 0.23). Same picture with cluster gaps 0.3 and 1.0 s and the top-decile onsets.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X06_impact_moments.csv`, `stage_03_patterns/work/anX/appendix/X06b_impact_moments_clustered.csv`, `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`, `stage_03_patterns/work/anX/appendix/X04_shot_assoc_screen.csv`; supporting V01-FX003, V01-FX007, V01-FX015, V01-FX026, V01-FX029, V02-FX007, V02-FX020, V02-FX024 …; contradicting V01-FX005, V01-FX010, V01-FX024, V02-FX003, V02-FX018, V02-FX022, V02-FX025, V03-FX001; 42 rows in `visual_audio_index.csv`
- **Related:** P149, P172, P123, P138, P160, P162, P157, P103, P111, P082, P144, P135
- **What it reflects:** Explosions, shots and hits are the moments where several layers act together: light, sound, a new camera move and the narration word arrive within about an eighth of a second, while the caption stays untouched on top.

### P161 — In-shot reframing as a joint device: a camera speed peak comes with a new movement and often a picture-brightness step, without sound and not on sentence starts

*Directions:* D2, D4, D6, D1, D7 · *level:* event · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Inside shots (more than 4.5 frames from any boundary) there are 120 camera speed peaks in ten videos (5-18 per video; median peak 217 % of frame width per second, quartiles 167-304). A registered movement starts within +-125 ms of 32 % of them (circular-shift expectation 13 %; above expectation in 9 of 10 videos) and within +-250 ms of 43 % (25 %); a narrative event starts within +-250 ms of 28 % (14 %); an in-shot mean-luma step lies within +-250 ms of 17.5 % (4 %). 17 of the 50 in-shot luma steps have no effect record and are picture changes produced by the camera travelling to other content (10 of these 17 lie within +-250 ms of a camera speed peak; expected 11 %). Sentence starts avoid the peaks: 1 % within +-125 ms (expected 7 %), 0 of 9 videos above expectation. Sound: see P158. Per shot, the brightness range inside the shot grows with shot length (within-video rank correlation +0.39, 9 of 10 videos) and with mean camera speed (+0.34, 9 of 10).

- **movement start within +-125 ms of an in-shot camera speed peak** (share of peaks; animation records (in-shot); data D/M/E): 0.317 vs 0.134 [0.079, 0.192]; +-250 ms 0.433 vs 0.247
- **narrative event start within +-250 ms** (share; narrative events (in-shot); data E): 0.283 vs 0.141; above expectation in 7/10 videos
- **in-shot luma step within +-250 ms** (share; frame series; data M): 0.175 vs 0.043
- **sentence start within +-125 ms** (share; ASR sentences (9 videos); data M/E): 0.010 vs 0.067; lower in 9/9 videos
- **Counts** (unit: in-shot camera speed peak): relevant 120, known 120, confirmed 52, exceptions 68, unknown 0, n/a 0; share of known: 52/120 (43 %) with a movement start within +-250 ms. peaks: local maxima of the 3-frame smoothed edge speed above the video p90, >= 12 frames apart, outside transition envelopes
- **Per video:** V01 9/18; V02 4/16; V03 4/8; V04 5/8; V05 2/6; V06 3/12; V07 1/11; V08 10/18; V09 12/18; V10 2/5. mean per-video share 0.42
- **Base rate / comparison:** Circular shift baselines as quoted.
- **Robustness:** Leave-one-video-out excess for movement starts +0.16 or more. The link to narrative events is weaker and absent in three videos. Peak definition (p90, 12-frame spacing) was fixed before the test; not varied.
- **Alternatives:** The same re-framing is elsewhere done by a join (P058).
- **Refinements:** The luma steps were first read as light-state changes; the kept frames show two sub-types: travel to other content (no effect record, 17) and effect light (33, P162).
- **Exception** (V07, V02, V06): in V07, V02 and V06 most peaks have no registered movement start nearby (1/11, 4/16, 3/12): fast travel between two framings of an unchanged scene — explained: partly
- **Limits:** camera speed D; movement starts M/E; narrative events E; Camera-compensation residuals rise with camera speed, so the residual-activity series was not used as evidence of movement here. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** upheld — Nothing material; the thresholds anX fixed do not drive the result. Only 3.2 % of in-shot movement records start on the frame of a camera-move record, so shared segmentation is not the cause; it remains possible that a movement record starts when the camera brings the subject into view. Recomputed: Peak definition varied (p85/p90/p95 x spacing 8/12/18 frames x smoothing 1/3/5; 73-200 peaks): movement start within +-125 ms 0.28-0.37 vs 0.13 baseline (above in 7-9 of 8-10 videos); +-250 ms 0.40-0.51 vs 0.24; tracked movements only 0.27-0.34 vs 0.14; narrative event +-250 ms 0.26-0.32 vs 0.14; in-shot luma step +-250 ms 0.09-0.23 vs 0.03-0.06 (step threshold p97-p99, floor 4-6); ASR sentence start +-125 ms 0-0.026 vs 0.07 (above in 0-1 of 9 videos). Camera-move RECORD starts are at chance (0.22-0.30 vs 0.24).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X14_inshot_reframe_peaks.csv`, `stage_03_patterns/work/anX/appendix/X07_luma_steps_inshot.csv`, `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`, `stage_03_patterns/work/anX/appendix/X04_shot_assoc_screen.csv`; 33 rows in `visual_audio_index.csv`
- **Related:** P052, P042, P058, P136, P172, P158, P162, P087, P156, P078
- **What it reflects:** A long take is cut "inside" by fast travel: the camera swings or dives to the next subject at the moment the next action begins, mid-sentence and silently.

### P162 — Brightness steps caused by effects land on a strong audio onset

*Directions:* D5, D6, D7 · *level:* event · *kind:* conditional · *status:* tentatively supported (all steps); effect-specific version not confirmed / предварительно поддержано · *control pass:* refined

In-shot brightness steps of any origin coincide with a strong onset of the mix more often than chance (0.50-0.58 vs 0.33). Whether an added sound or a stressed syllable sits on the step cannot be told from the mixdown; a registered sound effect accompanies about a fifth of the steps that have an effect record.

- **strong audio onset within +-125 ms (effect-linked steps)** (share; 33 steps; data M): 0.64 vs 0.33 [0.17, 0.48]
- **SFX start within +-250 ms (effect-linked steps)** (share; 33 steps; data M/E): 0.21 vs 0.06 [0.00, 0.15]
- **luma step size** (levels 0-255 per frame; frame mean luma; data M): median 11, max 37; 27 up, 23 down
- **Counts** (unit: in-shot luma step with an active effect): relevant 33, known 33, confirmed 21, exceptions 12, unknown 0, n/a 17; share of known: 21/33 (64 %). 17 further steps without an effect record are not applicable
- **Per video:** V01 4 steps; V02 9; V03 3; V05 1; V06 3; V07 3; V08 5; V09 4; V10 1. pooled only; too few steps per video for per-video shares (all steps: above expectation in 6 of 7 videos with >= 4 steps)
- **Base rate / comparison:** Circular shift: expected 0.33 for strong onsets; steps without effect 0.47 vs 0.34.
- **Robustness:** All 50 steps together: 0.58 vs 0.33, leave-one-video-out excess +0.21 or more. Threshold of the step (p98, 4 levels) not varied.
- **Exception** (V02-S016, V06-S013): steps during flame flicker or dust without a strong onset within 125 ms (onset 0.14-0.58 s away) — explained: partly
- **Limits:** the onset class is not identified (speech syllables are also onsets); Whether the onset is an effect sound or a stressed syllable is not known (nobody listened). All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** refined — The contrast "steps caused by effects land on an onset, camera-travel steps do not" is not supported: it disappears or reverses when the step threshold is varied, and 19 vs 30 cases cannot separate 0.47 from 0.63. Most of the coinciding onsets are word onsets. Recomputed: 49 in-shot luma steps (p98, >= 4): strong onset within +-125 ms 28 (0.57 vs 0.34 [0.20,0.47]; above in 8/10 videos); with an effect record active 19/30 (0.63), without 9/19 (0.47). Grid p97-p99 x floor 3-8 levels: with effect 0.54-0.63, without 0.43-0.70 (at p99: 7/10 without vs 12/19 with). Strong onsets away from word onsets 11/49 (0.22 vs 0.15 [0.06,0.25]); word onset 40/49 (0.82 vs 0.74 [0.63,0.86]). SFX start within +-250 ms: with effect 6/30 (0.20 vs 0.07).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X07_luma_steps_inshot.csv`, `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`; supporting V01-FX026, V08-FX023, V09-FX005
- **Related:** P172, P159, P161, P138, P107, P155
- **What it reflects:** Flashes and flares are timed to a sound attack; the light change and the audio hit read as one event.

### P163 — Reveal shots use a pull-out: the camera starts on a detail and backs away to the context the narration names

*Directions:* D1, D2 · *level:* shot · *kind:* conditional, predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Shots that overlap a reveal event contain a zoom-out move in 14 of 22 against 38 of 108 other shots (as the primary move 9/22 vs 23/108); 12/15 vs 26/57 for shots of 2.5 s or more; higher in 7 of 8 videos. 22 shots, labels E, five events worded with the camera itself.

- **P(pull-out in shot | reveal event)** (share of shots; shots.cm_zoom_out_n > 0; data E): 14/22 = 0.64 vs 43/130 = 0.33; shots >= 2.5 s: 12/15 vs 31/68
- **net scale ratio of the pull-out** (ratio end/start; camera move records; data M/E): 0.07, 0.15, 0.29, 0.33, 0.48 in the five viewed moves
- **Counts** (unit: shot overlapping a reveal event): relevant 22, known 22, confirmed 14, exceptions 8, unknown 0, n/a 0; share of known: 14/22 (64 %). V01, V08: event types not available (unknown)
- **Per video:** V02 1/2 (others 5/18); V03 3/5 (8/16); V04 2/3 (3/16); V05 1/3 (2/11); V06 3/3 (4/12); V07 2/2 (6/19); V09 1/1 (6/9); V10 1/3 (4/7). mean per-video share 0.68 vs 0.38; higher in 7 of 8 videos (V10 lower)
- **Base rate / comparison:** Other shots of the same videos: 0.33; push-in remains the default move overall (P031).
- **Robustness:** Five of the 18 reveal events are worded by Stage 1 with the camera itself ("camera reveal", "pull-out shows..."), which is circular; without them the shots give 12 of 19 (63 %) against 38 of 108 (35 %), and 10 of 12 against 26 of 57 for shots of >= 2.5 s. Survives the duration restriction (>= 2.5 s). Within-video rank correlation +0.24 (leave-one-video-out +0.20..+0.28); it did not pass the screening threshold of 0.25, and the narrative-function screen as a whole is at chance level (P174), so this is kept on its a-priori meaning and the viewed cases.
- **Alternatives:** Reveal by a join to the new view; reveal by push-in onto the revealed object.
- **Exception** (V02-S017, V03-S013, V03-S016, V04-S014, V05-S004, V10-S003, V05-S011, V10-S004): six of the eight reveal shots without a pull-out are short (1.4-3.0 s) push-in or lateral shots: the reveal is made by the join into the new view; V05-S011 (10.2 s follow shot) and V10-S004 (5.4 s, two push-ins) reveal by moving in — explained: partly
- **Limits:** event labels are keyword-mapped E and five of 18 are worded with the camera move itself; pull-out from camera move records M/E; 22 shots; labels keyword-mapped. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** refined — Denominator of the comparison group: 130 is the total of the eight videos, the other shots are 108. The indicator counts any record with a zoom-out component, not a pull-out as the main move. Longer shots hold more move records and therefore more often a zoom-out; the difference survives matching on length and on the number of records but the cells are small. Recomputed: Recount (8 videos): reveal shots with a zoom-out component 14/22; other shots 38/108 (not 43/130); shots >= 2.5 s 12/15 vs 26/57 (not 31/68). Pull-out as the primary move: 9/22 vs 23/108. Matched on the number of camera-move records: one 1/6 vs 12/59; two 4/5 vs 11/22; three or more 9/10 vs 15/24. Reveal shots are longer (median 3.46 vs 2.58 s) and hold more move records (2.7 vs 1.8).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X10_narrative_function_tables.csv`, `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`, `stage_03_patterns/work/anX/appendix/X02_shot_features.csv`; supporting V04-S003, V05-S002, V06-S015, V07-S007, V09-S002, V06-S001, V06-S011, V07-S016; contradicting V02-S017, V03-S013, V03-S016, V04-S014, V05-S004, V05-S011, V10-S003, V10-S004; 24 rows in `visual_audio_index.csv`
- **Related:** P046, P051, O001, P031, P174
- **What it reflects:** What the narration discloses is shown by backing away from a close detail until the whole situation is in frame.

### P164 — Quoted character lines are acted with mouth shapes by an on-screen figure; plain narration is not lip-synced

*Directions:* D1, D4, D7 · *level:* event · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Keep the wording of P151 (quoted character lines get mouth-shape cycling; narration mostly does not) and attach the anX counts as support: explicit speaking-mouth record at 7 of 13 quoted lines vs 14 of 69 narration sentences (five videos); changing mouth shapes seen in 5 of 7 viewed lines.

- **quoted lines overlapping a mouth event** (share; face table events with a mouth feature, +-0.25 s; data E): 12/13 vs 43/69 for narration sentences
- **quoted lines overlapping a speaking-mouth record** (share; movement and face records described as speech, +-0.5 s; data E): 7/13 vs 14/69
- **Counts** (unit: quoted line): relevant 13, known 13, confirmed 12, exceptions 1, unknown 0, n/a 0; share of known: 12/13 with a mouth event; 7/13 with a speaking-mouth record. quoted lines from the sentence list of analyst anA (type quote); V02 and V09 quotes are not in that list
- **Per video:** V01 3/4; V03 2/2; V04 1/1; V07 4/4; V08 2/2. all five videos
- **Base rate / comparison:** Narration sentences of the same videos: mouth event 0.62, speaking-mouth record 0.20.
- **Robustness:** Five videos, 13 lines; the contrast with narration is clear for the explicit speaking records (54 % vs 20 %) and weak for any mouth event (92 % vs 62 %).
- **Alternatives:** Narration over a silent, acting figure (the default).
- **Exception** (V01-S015): three V01 lines of the rich man: no speaking-mouth record; the mouth is drawn under a moustache and shows little change in the kept frames — explained: partly
- **Limits:** mouth events are visual codings (E); speaking-mouth records keyword-mapped; Mouth timing against syllables was not measured; "lip-sync" here means visible mouth activity during the line. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** refined — "Plain narration is not lip-synced" is stronger than the numbers: 14 of 69 narration sentences overlap a speaking-mouth record, and the any-mouth-event contrast (92 % vs 62 %) is weak. Overlap with P151: same direction; anD states it from the text records of seven videos (V02 and V09 included, which the quoted-line list of anX lacks) and names V05, V10 as having no speaking mouths. Recomputed: Table recount: 13 quoted lines in five videos; 12 overlap a mouth event, 7 an explicit speaking-mouth record. The narration baseline (43/69 and 14/69) was not re-derived.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X15_quote_mouth.csv`, `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`; supporting V03-S009, V03-S011, V04-S009, V07-S010, V08-S008, V01-S003; contradicting V01-S015; 36 rows in `visual_audio_index.csv`
- **Related:** P012, P064, P001, P151, P088
- **What it reflects:** The single narrator voice is briefly lent to a character: for those lines the figure visibly talks, otherwise mouths are expression marks.

### P165 — Brightness jumps between shots are larger at scene and location changes; they do not mark block changes

*Directions:* D2, D3, D6, D1 · *level:* transition · *kind:* conditional · *status:* tentatively supported (weak) / предварительно поддержано · *control pass:* refined

Brightness jumps at scene changes are a few levels larger than inside scenes (median 25-27 vs 17-19; 6-8 of 10 videos); the distributions overlap widely.

- **|mean luma change| across the boundary** (levels 0-255; per-shot mean luma (frame-metric aggregate); data M): all: median 22.8, IQR 10.9-41.0; scene change 26.5 vs 18.7; location change 34.3 vs 17.8
- **hue shift** (degrees of circular mean hue; per shot; data M): scene change 33 vs 17
- **Counts** (unit: shot boundary): relevant 154, known 154, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. comparison of medians; location labels known for 71 boundaries
- **Base rate / comparison:** Comparison group: boundaries inside the same scene.
- **Robustness:** Direction holds in 8 of 10 videos; the difference is moderate (overlapping distributions). Join type does not matter (R013).
- **Alternatives:** Same set under a second light state inside a scene (P147).
- **Limits:** scene and location labels E; luma M; All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** refined — The direction holds but the effect is small and less consistent when measured at the join (6 of 10 videos) than with shot means (8 of 10), which also contain what the camera does inside the shots. Recomputed: Difference of shot means reproduced: median 22.8 (10.9-41.0); scene change 26.5 vs 18.7, higher in 8/10 videos. Measured at the join itself (6 clean frames each side, original frame_metrics): 21.3 overall; 25.2 vs 16.9; higher in 6/10 videos; mean per-video difference 5 levels. Correlation of the two measures 0.89. Location-label and hue parts not re-derived.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X13_boundary_colour_jump.csv`, `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`
- **Related:** P136, R013, P147, P044, P174
- **What it reflects:** The wide swings of brightness between shots mostly come from going to another place; inside a place the shots stay closer in tone.

### P169 — Dark shots more often contain a light-emitting effect

*Directions:* D3, D5, D6 · *level:* shot · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Shots below the middle of the brightness range (mean luma under about 100) contain a glow, flare, beam or light trail in 32 of 79 against 11 of 85 brighter shots; the darker share is higher in 10 of 10 videos.

- **P(light-emission effect | shot mean luma < 80)** (share of shots; per-shot mean luma 0-255; data M): 0.42 vs 0.18; thresholds 70: 0.39 vs 0.22; 60: 0.36 vs 0.25
- **Counts** (unit: shot): relevant 164, known 164, confirmed 24, exceptions 33, unknown 0, n/a 107; share of known: 24/57 dark shots (42 %). threshold 80
- **Base rate / comparison:** Brighter shots of the same videos: 0.18-0.25.
- **Robustness:** Sensitive to the threshold; within-video rank correlation with the fixed threshold 70 only +0.15.
- **Limits:** threshold-dependent; effect family mapping by keyword; Weak and threshold-dependent. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** refined — anX varied the threshold only downwards (60-80) and called the link threshold-sensitive. Upwards it becomes stronger and holds in every video: it is a property of the darker half of the shots, not of the very dark ones. Recomputed: Light-emission effect in darker vs brighter shots: luma < 60: 8/22 vs 35/142 (4/6 videos); < 70: 16/41 vs 27/123 (6/10); < 80: 24/57 vs 19/107 (8/10); < 90: 28/67 vs 15/97 (9/10); < 100: 32/79 vs 11/85 (10/10). Within-video rank correlation of mean luma with the number of such effects -0.19 (negative in 7/10).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`, `stage_03_patterns/work/anX/appendix/X04_shot_assoc_screen.csv`
- **Related:** P068, P138, P136, P107
- **What it reflects:** Low-key pictures get their bright accent from a visible light source or glow.

### P170 — Shots with fire, glow or smoke effects are measurably softer, and large effects produce brightness steps inside the shot

*Directions:* D5, D6, D3 · *level:* shot · *kind:* conditional · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Picture sharpness (Laplacian variance outside the caption band) relative to the median of the same video is 0.60 in shots with a fire/explosion effect (17 shots; lower than the other shots in 6 of 6 videos), 0.81 with a light-emission effect (43; 9 of 10 videos) and 0.87 with smoke (23; 6 of 8), against 1.00-1.08 without. The largest in-shot luma step grows with the peak area of the effect (within-video rank correlation +0.49; same sign in 7 of 7 videos with area data; 77 shots).

- **relative sharpness** (ratio to the video median; sharp_lapvar_rest per shot; data M): fire/explosion 0.60, light emission 0.81, smoke 0.87; without 1.00-1.08
- **rank correlation effect peak area vs largest in-shot luma step** (rho within video; 77 shots; data M): +0.49 (LOO +0.45..+0.54)
- **Counts** (unit: shot): relevant 164, known 164, confirmed None, exceptions None, unknown 0, n/a 0; share of known: None. comparison of medians
- **Base rate / comparison:** Shots of the same video without the effect.
- **Robustness:** Within-video correlations -0.37 (fire), -0.27 (light emission), partial for duration and position -0.34 / -0.27.
- **Limits:** effect area known for 77 shots (7 videos); The softness can come from the effect itself covering detail (smoke, bloom) or from the darker scenes these effects sit in; not separated. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** upheld — Nothing material. The size-to-step correlation (+0.49) was not re-derived. The measure cannot tell a soft-edged effect covering the frame from a softening of the whole picture. Recomputed: Relative sharpness: fire/explosion shots 0.60 (17 shots; lower in 6/6 videos), light emission 0.81 (43; 9/10), smoke 0.87 (23; 6/8) vs 1.00-1.08. Partial rank correlation given camera speed, mean luma and shot length: -0.38 (fire), -0.23 (light emission). Sharpness also falls with darkness (+0.32 with mean luma).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`, `stage_03_patterns/work/anX/appendix/X04_shot_assoc_screen.csv`
- **Related:** P138, P074, P159, P162
- **What it reflects:** Fire, glow and haze soften the frame they are in; the look of an effect shot is hazier than the crisp default.

### P171 — After a pause the caption comes first: the first word of a sentence is on screen about 90 ms before the voice

*Directions:* D1, D6, D7 · *level:* event · *kind:* conditional, predominant · *status:* tentatively supported / предварительно поддержано · *control pass:* added

For words inside running speech the caption starts with the spoken word (median lag 0..+10 ms). For the first word of a sentence it starts a median 90 ms BEFORE the ASR word onset (quartiles -110..-40 ms; 137 words, nine videos; per-video medians -70..-115 ms), and for any word after a pause of 150 ms or more a median 100 ms before (quartiles -110..-80; 229 words) against +10 ms for words without a gap (1591). The caption that closes a sentence stays through the pause and is replaced about two frames before the voice resumes. Measured in the picture domain alone, a caption that opens a sentence appears 20-400 ms before the first mixed frame of 70 of the 154 joins and after it at 8 (ten videos, V02 8 and 1).

- **caption start minus ASR word onset** (ms; caption start on the 24 fps grid (41.7 ms), audio time for the word; data caption frames M, ASR onsets E): first word of a sentence: n 137, median -90, quartiles -110..-40; other words: n 1716, median 0, quartiles -87..+60; after a pause >= 150 ms: n 229, median -100, quartiles -110..-80; no gap: n 1591, median +10, quartiles -60..+70
- **Counts** (unit: word with an aligned caption): relevant 1853, known 1853, confirmed None, exceptions None, unknown 236, n/a 0; share of known: None. comparison of medians; V02 (236 words) unknown
- **Per video:** V01 -90 / 0; V03 -88 / -10; V04 -80 / -10; V05 -90 / +20; V06 -90 / 0; V07 -80 / 0; V08 -110 / +20; V09 -70 / 0; V10 -115 / +10. median lag in ms, first word of a sentence / other words; the lead is present in each of the nine videos
- **Base rate / comparison:** Other words of the same videos: median 0..+10 ms. ASR sentence onsets are not late: the signal-derived quiet-interval end lies a median 15 ms before the ASR onset (70 pairs), the own voice-onset detector 20 ms after it (29 pairs).
- **Robustness:** Same sign and size in each of the nine videos, so leaving any one out changes nothing; holds for both definitions (sentence start by punctuation, pause by gap). Depends on E-status ASR onsets, checked against the measured quiet intervals. Internal validation only.
- **Refinements:** Refines P134 (caption lag +10..+50 ms overall) and P143 (caption follows the voice); supports P140 without ASR.
- **Limits:** V02 unknown for the lag (ASR words contiguous, no punctuation); one channel-internal sample of ten videos; the size of the lead (about two frames) is near the grid step
- **Evidence:** tables `stage_03_patterns/work/ctK3/appendix/K3_04b_checks.csv`, `stage_03_patterns/work/ctK3/appendix/K3_01b_joins_summary.csv`, `stage_03_patterns/work/ctK3/appendix/K3_01_joins_per_boundary.csv`
- **Related:** P134, P143, P140
- **What it reflects:** The caption track anticipates the voice at every restart: the reader sees the first word of the next sentence just before hearing it.


#### Sets of alternatives

### P144 — Sound effects sit under the running voice at the action they belong to; their density differs by video (0-7 clear ones per minute)

*Directions:* D7, D1, D5 · *level:* event · *kind:* predominant, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Because the voice is centred, bursts of the stereo side channel isolate non-voice sounds in the same way in all videos. There are 4-22 side bursts per video (3.9-27.6 per minute); 30 of them are strong (>= 12 dB above the running side level, or >= 0.3 s long): V01 7, V02 2, V03 2, V04 2, V05 1, V06 6, V07 0, V08 5, V09 4, V10 1, i.e. 0-6.9 per minute. Two regimes are visible: effect-rich stories with physical action (V01, V06, V08, V09: 4.3-6.9 strong bursts per minute) and sparse ones (V02-V05, V07, V10: 0-2.2). The effects do not interrupt the narration: 23 of the 28 strong bursts in the eight videos with word gaps overlap spoken words for >= 80 % of their length, and the voice harmonics run through all nine effect clips viewed. In 17 of the 30 the words spoken during the burst name the sounding action ('and fired it', 'He smashes a chunk', 'he slaps his hand', 'beats the bottom', 'and it flips', 'groaning', 'kicks sideways', 'rolls onto it', 'face down in the dirt'); in 4 more the action is named one clause earlier or later. Stage 1's own picture-to-sound offsets, where measured, are small: V01 10 of 13 candidates within +-35 ms; V09 gunshot -7 ms; V02 launch +10 ms, explosion +60 ms, slap +135 ms; V06 explosion +113 ms.

- **strong side-channel bursts** (count; per minute; video; data D from M): 7, 2, 2, 2, 1, 6, 0, 5, 4, 1; 6.9, 1.8, 1.9, 2.2, 1.3, 5.7, 0, 4.6, 4.3, 1.5 per min
- **all side bursts (>= 8 dB)** (per minute; video; data D from M): 17.7, 17.1, 6.6, 14.1, 13.3, 20.9, 3.9, 9.2, 20.3, 27.6
- **overlap of strong bursts with spoken words** (share of bursts with >= 80 % overlap; 8 videos with ASR gaps; data D from M/E): 23/28 (6/7, 1/2, 2/2, 1/1, 3/6, 5/5, 4/4, 1/1)
- **Stage 1 sound-minus-picture offset** (ms; visual event frame; data E): V01: -66..+33 for 11 of 13 (two at +100, +213); V02: +10, +60, +135; V06: +113; V09: -7; V10: -485..+48 (15 candidates)
- **Counts** (unit: event (strong side burst)): relevant 30, known 30, confirmed 17, exceptions 9, unknown 4, n/a 0; share of known: 17/30 on the named action (21/30 incl. named in the neighbouring clause); under speech 23/28. unknown = 4 bursts where the action is named a clause away
- **Per video:** V01 7 (gunshot, sparkle, pick, cash, explosion); V02 2 (slap, explosion); V03 2 (weak); V04 2 (digging at 0.2 s; one at 21.3 s); V05 1 (44.4 s); V06 6 (hammering 16.6-17.8 s, flip, explosion); V07 0 (effects registered only in the mixdown); V08 5 (2.8 s, 46.8, groaning 50.9, kick 61.7, explosion 64.2); V09 4 (gunshot 0.6, fall 17.3, riders 26.6, 30.0); V10 1 (plates 4.8 s)
- **Base rate / comparison:** Chance comparison: side bursts lie within 250 ms of a Stage 1 narrative-event start in 30.0 % of cases vs 23.6 % expected for random times, and within 250 ms of a Stage 1 effect record in 14.3 % vs 8.3 %; the Stage 1 effect lists themselves are not comparable between videos (nine schemas, mostly unconfirmed high-band candidates that are probably sibilants in V03, V04, V05, V08).
- **Robustness:** All ten videos took part in the search; validation is internal (leave-one-video-out, appendix/robust_leave_one_out.csv). The ordering of the videos is stable for thresholds of 10-15 dB (V01, V02, V06, V08 highest; V03, V04, V05, V07, V10 near zero at 12 dB), see appendix/robust_threshold_sensitivity.csv. Leave-one-out median of strong bursts 1.9-2.2 per minute.
- **Alternatives:** effect-rich (4-7 clear accents per minute) vs sparse (0-2 per minute)
- **Exception** (V07, V10): few or no side bursts although Stage 1 registers effects (flush low burst at 16.7 s, engine rumble from 60.25 s; booms, metallic hits, crash): these lie in the centre / low band and are invisible to the side measure — explained: yes
- **Exception** (9 strong bursts with no action word): e.g. V01 7.8 s (sparkle on the wall while the buddy asks his question), V08 2.8 s (locomotive passing during 'You see,'), V03 45.6 s, V05 44.4 s: the sound belongs to a picture event that the words do not name at that moment — explained: partly
- **Limits:** the side-channel measure misses effects mixed in the centre (e.g. V07 flush and engine, V10 booms and plate hits, V06 hammer hits at 0.2-0.5 s, which Stage 1 registers in the mixdown); so counts are lower bounds and the regimes partly reflect how effects are panned; Nobody listened to the audio: what the sound is (instrument, effect type, voice identity) is interpretation of signal measurements and spectrograms. Effect categories (whoosh, hit, rustle) are Stage 1 guesses; all 91 Stage 1 effect records remain candidates.
- **Evidence:** tables `stage_03_patterns/work/anA/appendix/d7_uniform_events.csv`, `stage_03_patterns/work/anA/appendix/d7_event_rates.csv`, `stage_03_patterns/work/anA/appendix/d1d7_events_by_story_position.csv`, `stage_03_patterns/work/anA/appendix/d7_sfx_stage1_events.csv`, `stage_03_patterns/work/anA/appendix/d7_event_coincidence.csv`, `stage_03_patterns/work/anA/appendix/robust_threshold_sensitivity.csv`; supporting V01-AU-SFX002, V01-AU-SFX004, V01-AU-SFX007, V01-AU-SFX009, V01-AU-SFX013, V02-AU-SFX001, V02-AU-SFX006, V06-AU-SFX010 …; contradicting V07-AU-SFX003, V10-AU-SFX008; text V01-TXT-D7-0023, V02-TXT-D7-0017, V06-TXT-D7-0016, V08-TXT-D7-0004, V09-TXT-D7-0012, V03-TXT-D7-0014, V05-TXT-D7-0007, V04-TXT-D7-0004; 14 rows in `visual_audio_index.csv`
- **Related:** P126, P135, P132, P128, R014
- **What it reflects:** Effects are illustrative accents for things seen and said, kept below the voice; the narration never waits for them.

### P148 — Characters and captions are always in focus; around them four depth treatments alternate

*Directions:* D6, D3, D2 · *level:* shot · *kind:* predominant, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

The plane of the characters is sharp in every video, and the caption is always sharp. The rest of the picture is treated in one of four ways: (a) deep focus, everything sharp (V04, V07, most of V06 and V01); (b) a blurred near-foreground layer in front of sharp figures (V01 S007, S010, S022; V05 S011; V06 S001; V03 S017; V08 near deck); (c) a defocused background behind sharp figures as the standing look of the video (V09 S003, S005-S008; mild in V10 S001); (d) hazier, lower-contrast far layers without focus change (V02, V03, V08). A focus change inside a shot is recorded twice: V05 S011 (the near layer goes soft between two frames, F752-753) and V10 S003 (the whole picture defocuses under closing eyelid masks over about 40 frames).

- **subject / background sharpness** (edge width px or Laplacian variance; ROI; data M): V09 subject 1.20 vs background 1.44 px; V03 foreground 1766 vs street 182, 4649 vs 1275 (Laplacian); V01 foreground at 0.19-0.53 of subject sharpness in three shots; V07 near/far 3.0/3.0 px; V10 S003 edge width 8.6-10.5 px vs 2.2
- **whole-frame sharpness by video** (Laplacian variance, non-caption area; shot medians; data D): video medians 497 (V10), 599 (V09), 672 (V05) against 1234-2499 in the other seven
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: sharp subject plane 10/10; treatments: a 4 videos, b 5, c 2, d 3 (a video can show several). shot-level denominator not available
- **Per video:** V01 a, b; V02 a, d; V03 b, d; V04 a; V05 b (with in-shot step); V06 a, b; V07 a; V08 b, d; V09 c; V10 c, defocus event
- **Base rate / comparison:** not applicable
- **Robustness:** inventory; the three low-sharpness videos are the ones with treatment b/c or soft painted sets
- **Alternatives:** see statement
- **Exception** (V10-S003 (V10-TXT-D6-0002, -0005, -0013)): the one shot where the figure itself is out of focus: a point-of-view shot of falling asleep — explained: yes
- **Limits:** treatments read from Stage 1 focus measurements and text; not every shot is classified; no per-shot classification table
- **Control pass (ctK2):** upheld — Shot-level denominator missing. Recomputed: Inventory; uncited frames agree for V09 (defocused background, F790) and V05 S011 (soft near layer). The V05 focus step F752-753 is not visible at sheet size.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/post_global_characteristics_matrix.csv`, `stage_03_patterns/work/anC/appendix/colour_shot_distributions.csv`, `stage_03_patterns/work/anC/appendix/inshot_luma_sharpness_per_shot.csv`; text V09-TXT-D6-0007, V05-TXT-D6-0012, V05-TXT-D6-0008, V10-TXT-D6-0005, V10-TXT-D6-0013, V03-TXT-D6-0011, V04-TXT-D6-0003, V06-TXT-D6-0020 …; 8 rows in `visual_audio_index.csv`
- **Related:** P124, P121, P066
- **What it reflects:** the flat figures never lose their crisp edge; depth is suggested by softening what is in front or behind

### P153 — The video opens on a percussive action with its effect inside the first two to three seconds (six of ten)

*Directions:* D4, D5, D1 · *level:* video · *kind:* predominant, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

In V01 (shotgun fired at the lens, F45-47), V03 (mallet smashes the piggy bank, F22), V04 (shovel strikes, F6 and F14-15), V06 (hammer on the bolt, F13-15), V09 (revolver shot, F16) and V10 (balls dropped on the plates, F55-59) a strike, shot or drop happens within the first 2.5 s, and in the first five of these an impact effect is registered at 0-3 % of the running time. The other four open on continuous tool work or a walk: drilling (V02), sawing (V08), a toilet-paper gag (V07), a character walking off (V05).

- **frame of the first hit** (F24; video start; data E (text)): V03 22, V04 6 and 14, V06 14, V09 16, V01 46, V10 55
- **Counts** (unit: video): relevant 10, known 10, confirmed 6, exceptions 4, unknown 0, n/a 0; share of known: 6/10.
- **Per video:** V01 yes; V02 no (drilling); V03 yes; V04 yes; V05 no (walk); V06 yes; V07 no (prop gag); V08 no (sawing); V09 yes; V10 yes (no effect record at the drop)
- **Base rate / comparison:** Impact clusters in the first 3 % of running time: 5 of 28 (uniform expectation under 1).
- **Robustness:** Six separate videos; belongs mainly to D1 (hook) - recorded here for the cross-direction worker.
- **Limits:** ten videos
- **Control pass (ctK2):** upheld — The 2.5 s limit is what includes V10; at 2.0 s it is 5/10. Recomputed: First impact-role effect at 0.0-1.9 s in V01, V03, V04, V06, V09; V10 drop F51-55 without an effect record; V02 and V08 first impact at 25 s; V05 and V07 none.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/P2_strike_cases.csv`, `stage_03_patterns/work/anD/appendix/B4_impact_cluster_summary.csv`; text V03-TXT-D4-0001, V04-TXT-D4-0001, V06-TXT-D4-0001, V09-TXT-D4-0003, V01-TXT-D4-0004, V10-TXT-D4-0006
- **Related:** P082, P097
- **What it reflects:** The first image is an action that lands, not an establishing view.

### P181 — Deep focus is the rule; a defocused background is the look of one video, a blurred near layer an occasional device

*Directions:* D3, D6, D2 · *level:* shot · *kind:* predominant, rare/special, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* supplement

Classified per shot: 139 of 164 shots are deep focus (everything sharp), 6 are flat graphics or insets, 10 have a defocused background behind sharp figures, 8 a blurred near-foreground layer and 1 is soft all over. The defocused background is the standing look of V09 (9 of its 10 shots; edge width 5-12 px against 1.2-1.8 px in focus) plus one mild case (V10 S001, 3.2 px). The blurred near layer occurs in four videos (V01 3, V08 3, V03 1, V05 1), always with a ground element close to the lens (rails, stones, grass, deck, a cat walking in). V02, V04, V06 and V07 are deep focus in every shot.

- **depth treatment** (shots; 164 shots; data Stage 1 E/M for 104 shots, anV screen E for 60): deep 139, bg blur 10, fg blur 8, all soft 1, flat graphic 6
- **background softness in V09** (px edge width, full resolution; Stage 1; data E): 5-12 px vs 1.2-1.8 px in focus (S001 mild: 1.44 vs 1.20)
- **near-layer softness** (relative; Stage 1; data M/E): V01 tenengrad 0.19-0.53 of subject; V05 cat 6-9 x the in-focus edge width; V08 1.7-2.5 px vs 0.8-1.2 px (mild)
- **Counts** (unit: shot): relevant 164, known 164, confirmed 139, exceptions 19, unknown 0, n/a 6; share of known: 139/158 non-graphic shots deep focus (88 %); without V09 138/148 (93 %). 'known' includes 57 shots classified by the programmatic screen only (no Stage 1 focus statement: V02, V03, V05, six V08 shots)
- **Per video:** V01 19 deep, 3 fg; V02 20 deep; V03 18 deep, 1 fg, 2 graphic; V04 19 deep; V05 13 deep, 1 fg; V06 15 deep; V07 19 deep, 2 graphic; V08 9 deep, 3 fg; V09 1 deep, 9 bg; V10 6 deep, 1 bg, 1 all soft, 2 graphic. deep-focus share per video: 1.0 in four videos, 0.75-0.95 in five, 0.1 in V09
- **Base rate / comparison:** not applicable (distribution)
- **Robustness:** Leaving out V09 removes 9 of the 10 background-blur shots: background defocus is a single-video look, not a cross-video alternative. Near-layer blur stays in three videos whichever one is left out. Attack: the screen (share of textured 30-px blocks with edges wider than about 8 px at 540p) flags reflections, dust and painted clouds as soft; twelve flagged or disputed shots were viewed: focus blur was confirmed in four (V01 S007, V03 S017, V09 S007, S008); the other eight are reflections on wet or glossy floors (V05 S001, S002, S006, S012), dust (V03 S018), painted clouds (V08 S001) or sharp (V06 S001, V03 S010); mild blur (V08) is below what the screen detects, so mild near-layer blur may be undercounted in V02, V03, V05. Two earlier listings were not reproduced: V06 S001 (P148: blurred near layer) is sharp on its mid-shot frame and Stage 1 states no defocus for V06; V03 S010 (soft parking-lot background, record not verified) is sharp at mid-shot.
- **Alternatives:** Haze on far layers without focus change (P148 d) is not a focus treatment and was not classified per shot.
- **Exception** (V09-S001..S009): one video uses a shallow-focus look throughout; its only deep shot is the night street S010 — explained: yes
- **Exception** (V10-S003): whole-frame defocus under closing eyelid masks: a story device (O003) — explained: yes
- **Limits:** 82 'deep' classes are Stage 1 statements, 57 rest on my softness screen and the census view (V02, V03, V05, six V08 shots); Haze not classified; mild near-layer blur may be undercounted where Stage 1 gives no statement.
- **Evidence:** tables `stage_03_patterns/work/anV/appendix/shot_classification.csv`, `stage_03_patterns/work/anV/appendix/depth_per_video.csv`, `stage_03_patterns/work/anV/appendix/depth_nondeep_shots.csv`, `stage_03_patterns/work/anV/appendix/depth_by_context.csv`, `stage_03_patterns/work/anV/appendix/soft_blocks_per_shot.csv`; supporting V01-F24-000485, V03-F24-001284, V05-F24-000769, V09-F24-000978@uncertain/V09-UNC036, V09-F24-000815-FULL; contradicting V06-F24-000034; text V09-TXT-D3-0005, V09-TXT-D3-0022, V09-TXT-D3-0026, V09-TXT-D3-0047, V03-TXT-D3-0017, V03-TXT-D3-0020, V06-TXT-D3-0001; 6 rows in `visual_audio_index.csv`
- **Related:** P148, P050, P124, O003, P178
- **What it reflects:** The set is rendered sharp from front to back; selective focus is either a whole-video choice (V09) or an accent on a near ground object.


#### Negative regularities (what is not used where it could be)

### P139 — The shot change as one device: only the picture changes, everything else runs through

*Directions:* D2, D6, D1, D7, D4 · *level:* transition · *kind:* negative, predominant · *status:* confirmed in sample (as a negative: no join-specific change); the 89 % is not a regularity by itself / подтверждено в выборке · *control pass:* refined

At the join frame the voice, the caption and the camera are in the state they are in at any other moment (word in progress 137/154 vs 137.5 expected; gap 17/135 vs 15.7; caption unchanged 125/154 vs 131.6; camera moving 0.98 vs 0.96): the join itself changes only the picture. These are base rates, not a device of their own; the non-random part is where joins are placed relative to sentences (P140).

- **word in progress at the boundary** (share of boundaries; ASR word intervals vs boundary_f24/24; data M/E): 137/154 = 0.89; per video 0.71-1.00; dissolve 100/113, hard cut 30/32, other 7/9
- **boundary in a between-word gap** (share of known; ASR gaps; data E): 17/135 = 0.126 (V02 unknown, 19)
- **boundary inside a detected silence** (share; -30 dBFS quiet intervals; data M): 5/154 = 0.03
- **same caption spans the boundary** (share; caption intervals; data M): 125/154 = 0.81; per video 0.60-1.00
- **camera edge speed in frames 1-8 after the join** (% frame width per s; global-motion series; data D): > 3 in 112/118 shots; ratio to the rest of the shot median 0.98 (no burst, no settle-in)
- **Counts** (unit: shot boundary): relevant 154, known 154, confirmed 137, exceptions 17, unknown 0, n/a 0; share of known: 137/154 (89 %) word in progress. gap status known for 135 (V02 has no gap table); camera-speed check on the 118 shots with >= 30 frames after the join
- **Per video:** V01 20/21; V02 19/19; V03 17/20; V04 14/18; V05 10/13; V06 10/14; V07 20/20; V08 11/11; V09 9/9; V10 7/9. mean of the ten per-video shares of "word in progress" 0.88
- **Base rate / comparison:** Speech covers 85-99 % of the shot time per video, so a word in progress is expected at most random moments; the point is the absence of any accommodation of the join (no pause, no sound, no caption break), not an excess over chance. Sentence starts are the one exception that does cluster near joins (P140).
- **Robustness:** Holds in every video (lowest share V06 0.71, V04 0.78, V10 0.78); leave-one-video-out pooled share 0.88-0.90. Independent of the E-status sound classes (silence and word tables only).
- **Alternatives:** Join type: short dissolve (default), hard cut, object-motivated joins (P037, P040). The continuity of the other layers is the same for all three.
- **Exception** (V01-T009, V03-T002, V03-T004, V03-T007, V04-T003, V04-T007, V04-T011, V04-T013, V05-T001, V05-T003, V05-T006, V06-T001, V06-T008, V06-T010, V06-T011, V10-T005, V10-T008): 17 boundaries with no word in progress: they fall in the short gap before a new sentence or clause (see P140); 5 of them inside a detected quiet interval (V03-T004, V04-T009, V06-T008, V09-T007, V10-T005). — explained: yes
- **Limits:** word and caption timing from ASR and OCR (M/E); motion flags from Stage 1 components (M/E); Nobody listened to the audio; "continues" for music rests on the absence of detected music changes (E).
- **Control pass (ctK3):** refined — Every positive count equals its base rate (anX said so only for the word). "In progress" = the join lies inside an ASR word interval; ASR words fill 86-99 % of the time, and in V02 they are contiguous, so its 19/19 is true by construction. "No accommodation of the join" contradicts P140: 41 % of joins follow a sentence start and the speech level steps up there. Recomputed: ORIGINAL Stage 1 tables: word in progress 137/154 at the re-tiled boundary, 135 at the mix midpoint, 133 at the first changed frame; expected from word-time cover (0.86-0.91; V02 0.99) 137.5. Join in a between-word gap 17/135, expected 15.7. Same caption on both sides 125/154, expected 131.6 (0.855 at any frame). Camera edge speed > 3 %/s in the first 8 frames after a join 131/133 shots; random 8-frame windows 0.96; all frames 0.925.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X05_transition_joint.csv`, `stage_03_patterns/work/anX/appendix/X05b_transition_joint_summary.csv`, `stage_03_patterns/work/anX/appendix/X16_misc_checks.csv`
- **Related:** P030, P037, P038, P039, P118, P121, P133, P134, P140, P157, P092, P127
- **What it reflects:** The edit is carried by the picture alone: narration, word captions and motion never stop or reset for a shot change, which makes ten to twenty-two shots read as one uninterrupted telling.

### P151 — Mouths do not follow the narration; only quoted character lines get mouth-shape cycling

*Directions:* D4, D7, D1 · *level:* event · *kind:* conditional, negative · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Mouth-shape cycling occurs on quoted character lines: 7 of 7 videos with such lines, 19 of 19 lines. Three videos have no quoted line and no speaking mouths. Face events are mostly E status; lag to the words not measured.

- **mouth shape change interval during a quote** (grid frames; text statements; data E): 1-2 (V03), 1-3 (V04, V07); V04 about 6 open/close cycles in 15 frames
- **Counts** (unit: video): relevant 10, known 9, confirmed 7, exceptions 2, unknown 1, n/a 0; share of known: 7/9. V05 and V10 have no visible character speech; whether they contain quoted lines is a D1/D7 question
- **Per video:** V01 yes; V02 yes; V03 yes; V04 yes; V05 no sync at all (stated); V06 unknown; V07 yes; V08 yes; V09 yes; V10 no sync at all (stated)
- **Base rate / comparison:** Speech-mouth wording occurs in 46 of 164 shots; narration runs through nearly every shot, so most narrated shots have no mouth movement.
- **Robustness:** Seven videos independently; the two "no" videos are consistent with the conditional form if they have no on-screen speaker. Lag to the words was not measured (Stage 1 left it open: V01-UNC-000030, V03-UNC-000024).
- **Alternatives:** Laugh cycles (open peaks about every 10 frames, V03) and shouting (jaw opens and closes, V02) use the same shape cycling.
- **Exception** (V01-TXT-D4-0035): for the second half of one phrase no mouth activity is assigned to either figure (assumption record) — explained: partly
- **Limits:** which captions are quotes is not coded here; cross-direction worker should join with the speech tables
- **Control pass (ctK2):** refined — Denominator was the video; "exceptions" V05 and V10 are not applicable (no quoted line), V06 likewise. Recomputed: Quoted character lines exist in exactly the seven videos named (19 sentences: V01 5, V02 2, V03 2, V04 2, V07 4, V08 3, V09 1; P012); V05, V06, V10 have none. Mouth activity is recorded for 19/19 quoted lines (face table, movement registry or D4 text). Mouth events per second, quoted vs other sentences: V02 2.1 / 0.26, V03 0.34 / 0.05, V07 3.4 / 0.17, V08 1.2 / 0.18; alike in V01, V04, V09. Viewed: V07 F281-295 the speaker cycles teeth / closed / open while the two bystanders and the narration frames F262-274 keep closed mouths.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/A9_text_flags_by_video.csv`; text V01-TXT-D4-0003, V01-TXT-D4-0026, V02-TXT-D4-0020, V03-TXT-D4-0022, V04-TXT-D4-0016, V04-TXT-D4-0021, V07-TXT-D4-0015, V08-TXT-D4-0027 …; 12 rows in `visual_audio_index.csv`
- **Related:** P077
- **What it reflects:** Lip movement marks who is speaking; the narrator has no on-screen mouth.

### P157 — Shot changes carry no sound accent: no effect sound, onset, loudness step, silence or music change at the join

*Directions:* D2, D7 · *level:* transition · *kind:* negative · *status:* tentatively supported (negative, within the limits of detection) - same status as R014; merge the two records / предварительно поддержано · *control pass:* weakened

No added sound marks the joins within the limits of detection: onsets, high bands and the percussive part at joins equal those at shifted times. The test would have found, with 80 % probability, an added strong onset at 18 % or more of the joins, or a mean rise of 1.5-1.9 dB in the bands above 3.4 kHz over all joins (hard cuts alone: 36 % / 3.2-4.2 dB); burst effects, the positive control, show +2.2..+2.7 dB and 0.50 vs 0.32 onsets with the same method. A quieter or rarer sound, or one with a slow attack under the voice, cannot be excluded; nobody listened. The speech-band level rises about 1 dB after joins because sentences start there (P140).

- **sound-effect start within +-125 / +-250 ms** (share of boundaries; SFX registry (sfx, sfx candidates, non-speech onsets); data E): 6/154 = 0.039 (expected 0.038) / 18/154 = 0.117 (expected 0.074, interval 0.039-0.110)
- **strong audio onset within +-125 ms** (share; onset strength top quartile per video; data M): 50/154 = 0.325 (expected 0.330)
- **loudness peak within +-125 ms** (share; momentary LUFS local maxima above the video p90; data M): 19/154 = 0.123 (expected 0.087 [0.052, 0.130])
- **music start/change within +-250 ms** (count; music registry (18 events); data E): 1/154
- **Counts** (unit: shot boundary): relevant 154, known 154, confirmed 148, exceptions 6, unknown 0, n/a 0; share of known: 148/154 (96 %) without a sound-effect start within +-125 ms. V08 has no SFX rows (only non-speech onsets): its 11 boundaries rest on onsets and loudness
- **Per video:** V01 1/21 with SFX; V02 1/19; V03 1/20; V04 1/18; V05 0/13; V06 0/14; V07 1/20; V08 0/11; V09 0/9; V10 1/9. at most one boundary per video coincides with a sound-effect start
- **Base rate / comparison:** Circular shift of each sound series inside each video (300 shifts); every observed share lies inside the 2.5-97.5 % interval of the baseline except SFX within +-250 ms (0.117 vs upper limit 0.110), which is carried by V01 (5 of 18).
- **Robustness:** No video departs: per-video SFX coincidence 0-1 boundary; strong onsets 2/9 to 8/21 per video around the per-video baseline. Result does not depend on the E-status classes (measured onsets and loudness give the same answer).
- **Alternatives:** Sound events are attached to story events (explosions, shots, impacts: P159, P160), which may or may not sit near a join.
- **Exception** (V01-T002, V02-T019, V03-T007, V04-T013, V07-T020, V10-T004): six boundaries with a sound-effect start within 125 ms; in V01-T002 (flash cut after the gunshot) and V02-T019 (join into the explosion) the sound belongs to the story event at the join, not to the join; the count equals the chance expectation — explained: yes
- **Limits:** sound classes are signal-derived (many E); audio onsets and loudness are measured (M); A very quiet transition sound masked by the voice cannot be excluded from signal measurements alone. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** weakened — Status too strong for what the data can show. (1) The SFX registries are built differently per video and in V03, V04 and V08 hold only sounds outside ASR words (0 of 32 rows inside a word), while 89 % of joins are inside words: "148/154 without an SFX start" is not evidence for those videos. (2) No detectable effect size was given. (3) The level does rise at joins; it is the voice restarting (R014 says the same). Recomputed: ORIGINAL tables, +-125 ms of the mix midpoint / cut frame: strong onset 47/154 (0.305; baseline 0.333 [0.260,0.409]); registered SFX start 5/154 (0.032; 0.036); +-250 ms SFX 17/154 (0.110; 0.073 [0.032,0.117]). Measured 10 ms audio series, window -50..+200 ms minus flanks: 8-20 kHz -0.4 dB (z -0.6), 3.4-8 kHz +0.4 (z 0.8), percussive high band +0.6 (z 0.8), spectral flux z 0.4, centroid z -1.1; overall level +0.9 dB (z 2.6; 9/10 videos) and speech band +1.0 dB (z 2.5): +2.0 dB at the 57 joins that follow a sentence start, +0.24 dB at the other 97.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X05_transition_joint.csv`, `stage_03_patterns/work/anX/appendix/X05b_transition_joint_summary.csv`, `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`; contradicting V01-T002, V02-T019, V03-T007, V04-T013, V07-T020, V10-T004
- **Related:** P139, P159, P160, P041, P121, R014, P127
- **What it reflects:** Dissolves and cuts are silent: there are no whooshes, hits or music stabs on the joins; the sound track is cut to the story, not to the edit.

### P158 — Camera moves and bursts of movement are not sound-accented

*Directions:* D2, D4, D7 · *level:* event · *kind:* negative · *status:* tentatively supported (camera peaks, movement starts); undeterminable for jolt / fall movements / предварительно поддержано · *control pass:* refined

Camera speed peaks and movement starts in general carry no sound accent within the limits of detection (detectable: an added onset at 20 % of the peaks / 14 % of the movement starts, or a mean high-band rise of about 2 dB / 1.5 dB). For jolts, jumps and falls the question is open.

- **camera speed peak -> strong audio onset within +-125 ms** (share; uniform frame series, all videos; data D/M): 0.342 vs 0.332 expected [0.258, 0.408]; videos above / below expectation 5 / 5
- **camera speed peak -> SFX start within +-125 ms** (share; SFX registry; data D/E): 0.058 vs 0.033 [0.008, 0.075]
- **movement start (in-shot) -> SFX start within +-125 ms** (share; animation records, SFX registry; data M/E): 0.050 vs 0.039 [0.018, 0.064]
- **jolt / jump / fall start -> SFX start** (count; 26 records in 8 videos; data M/E): 0/26 within +-125 ms; 1/26 within +-250 ms
- **Counts** (unit: event): relevant 120, known 120, confirmed 113, exceptions 7, unknown 0, n/a 0; share of known: 113/120 camera speed peaks without an SFX start within +-125 ms (94 %). second denominators: 99 activity peaks, 383 in-shot movement starts, 26 jolt/fall records
- **Per video:** V01 3/18 peaks with SFX within 250 ms; V02 1/16; V03 1/8; V04 0/8; V05 0/6; V06 1/12; V07 1/11; V08 1/18; V09 0/18; V10 1/5. 0-3 coincidences per video
- **Base rate / comparison:** Circular-shift baselines as given; all observed shares inside the baseline interval.
- **Robustness:** Same answer from the measured series (onsets, loudness) and from the E-status SFX registry; no video shows a consistent excess (5 above / 5 below for onsets).
- **Alternatives:** Sound attaches to effects of the fire/explosion/impact kind (P160) and to the voice; footsteps, whooshes or movement hits are not detectable.
- **Exception** (V01): V01 has the densest SFX registry (13 events) and 3 of its 18 camera peaks lie within 250 ms of one; these are the gunshot and dynamite moments (P159) — explained: yes
- **Limits:** movement starts partly E; sound classes E; onsets and loudness M; Quiet movement sounds under the voice cannot be detected from the mixed signal; the claim is about detectable events. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** refined — The negative is sound for camera peaks and movement starts but not for the 26 jolt / fall records: with 26 cases only an accent at half of them or more (or 6 dB) would be detectable, the expected number of SFX coincidences is below 1, and their strong-onset share is at the upper limit of the baseline. Thresholds were not varied (now varied: no change). Recomputed: In-shot camera speed peaks (120): strong onset +-125 ms 41 (0.342 vs 0.331), SFX start 7 (0.058 vs 0.035 [0.008,0.067]); aligned averages of all bands, flux and percussive part |z| < 1. Threshold grid (p85/p90/p95, spacing 8/12/18 frames, smoothing 1/3/5; 73-200 peaks): onset share 0.30-0.37 vs 0.33, SFX 0.03-0.075 vs 0.035. In-shot movement starts (438): 0.338 vs 0.328; SFX 0.043 vs 0.040. Jolt / jump / fall (26): SFX 0 (expected 0.9), strong onset +-250 ms 20/26 (0.77 vs 0.57, upper limit 0.77).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`, `stage_03_patterns/work/anX/appendix/X04_shot_assoc_screen.csv`, `stage_03_patterns/work/anX/appendix/X14_inshot_reframe_peaks.csv`
- **Related:** P157, P160, P052, P144, R014
- **What it reflects:** Whip-like reframings, walks, gestures and falls play without their own sound events; the track stays voice plus music, with sounds reserved for a few story moments.

### P160 — Most effects are silent; a sound event accompanies mainly fire and explosion effects

*Directions:* D5, D7 · *level:* event · *kind:* conditional, negative · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Most effect onsets have no registered sound event within +-250 ms (168/213; lower bound for sound); burst and fire effects are the ones that have one (9/20 within +-250 ms, 16/20 within +-1 s in the six videos with link text; other effects 15-19 %). The windowed counts of anX with the functional class of P111 should stand as one record.

- **SFX start within +-250 ms of the effect onset** (share of effects; 213 effects, 9 videos; data M/E): 0.21 overall; by family 0.13-0.45; per video V01 13/32, V10 9/21, V06 5/17, V07 5/32, V02 3/25, V04 3/23, V09 3/27, V03 2/22, V05 2/14
- **SFX start within +-125 ms** (share; 240 effects incl. V08; data M/E): 0.129 vs 0.037 expected [0.017, 0.058]; above expectation in 9 of 10 videos
- **Counts** (unit: effect): relevant 240, known 213, confirmed 168, exceptions 45, unknown 27, n/a 0; share of known: 168/213 (79 %) without a sound-effect start within +-250 ms. V08 (27 effects) unknown: no sound-effect rows
- **Per video:** V01 19/32 silent; V02 22/25; V03 20/22; V04 20/23; V05 12/14; V06 12/17; V07 27/32; V09 24/27; V10 12/21. silent share per video 0.57-0.91, mean 0.79
- **Base rate / comparison:** Expected coincidence under circular shift 7 % (+-250 ms) and 3.7 % (+-125 ms).
- **Robustness:** Without V01 the fire/explosion share is 5 of 15 (33 %; V02 2/9, V06 1/1, V09 2/4, V03 0/1). Leave-one-video-out excess for all effects at +-125 ms +0.08 or more.
- **Alternatives:** Glow, sparkle, smoke, dust, emotive drops and drawn-on graphics normally appear without a sound of their own.
- **Exception** (V01, V10): V01 and V10 (13 and 15 sound-effect rows) have the highest coincidence (41-43 %); the other videos 9-29 %, including V03 whose registry is as dense (14 candidate rows, 2 of 22 effects) — explained: partly
- **Limits:** sound classes E; V08 unknown; Registry completeness differs by video; shares are lower bounds. Nobody listened to the audio. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** refined — Counts are right. "Silent" overstates: the registries cannot see sounds under speech in V03, V04 (and V08 has none), so 79 % is an upper bound for effects without sound. Overlap with P111 (15/19 impact effects vs 21/110 others): same direction, different numbers because anD counts a named candidate "near" the onset from link text (matches a window of about +-1 s: 16/20) and classes effects by function. Recomputed: Recount: 45/213 effects with an SFX start within +-250 ms (V01 13/32, V10 9/21, V06 5/17, V07 5/32, others 2-3); fire/explosion 9/20 (V01 4/5, V02 2/9, V06 1/1, V09 2/4, V03 0/1); other families as stated. On the six videos of P111: burst-type effects 9/20 vs other effects 17/111 at +-250 ms; 12/20 at +-0.5 s; 16/20 at +-1 s.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X09_vfx_sound_by_family.csv`, `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`, `stage_03_patterns/work/anX/appendix/X06_impact_moments.csv`
- **Related:** P159, P158, P138, P111, P144
- **What it reflects:** Visual effects are a picture device; only the big fire and explosion moments are reliably doubled in sound.

### P167 — Effects start inside sentences, on a word, and their density follows the density of story events

*Directions:* D1, D5 · *level:* event · *kind:* negative, predominant · *status:* tentatively supported (sentence-end avoidance); word-locking weak / предварительно поддержано · *control pass:* refined

Effects do not start at sentence ends or in the pause after them (2 of 215 within +-125 ms against 14 expected; 9 of 9 videos); they start while the voice is speaking, slightly more often near a word onset than chance (0.83 vs 0.74).

- **effect onsets within +-125 ms of a sentence end** (share; 215 onsets, 9 videos; data M/E): 0.009 vs 0.067 [0.033, 0.105]
- **in-shot effect onsets within +-125 ms of a word onset** (share; 177 onsets; data M/E): 0.819 vs 0.660 [0.576, 0.740]
- **Counts** (unit: effect onset): relevant 240, known 215, confirmed 213, exceptions 2, unknown 25, n/a 0; share of known: 213/215 (99 %) not at a sentence end. V02 (25 effects) has no sentence units
- **Base rate / comparison:** Circular shift as quoted.
- **Robustness:** Leave-one-video-out deficit at sentence ends -0.06 or more in every case.
- **Limits:** effect onsets M (some E); ASR words; Pauses are short and rare (median 0.23 s), so the absolute numbers are small. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** refined — The sentence-end part is solid. "On a word" is a small excess over a baseline of 0.74, not 0.66. "Density follows the density of story events" compares two counts of picture records made by the same Stage 1 pass per shot (shared registration density). Recomputed: ORIGINAL ASR, nine videos: effect onsets within +-125 ms of a sentence end 2/215 (0.009 vs 0.067 [0.037,0.107]); +-83 ms 1/215 (vs 0.045); +-250 ms 11/215 (0.051 vs 0.135); in-shot onsets 2/158; below baseline in 9/9 videos. In-shot onsets within +-125 ms of a word onset 146/177 (0.825) vs 0.74 [0.67,0.81] (anX gave 0.66); +-83 ms 0.65 vs 0.56; onset minus nearest word onset median -15 ms (quartiles -73..+47).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`, `stage_03_patterns/work/anX/appendix/X04_shot_assoc_screen.csv`
- **Related:** P003, P022, U005, P159, P098, P100
- **What it reflects:** Effects illustrate what is being said at that moment; the short breaths between sentences are not used for effect beats.


#### Rare and special devices

### P146 — Figures are flat-filled and mostly not relit by the set; whole-figure tint states appear at special moments

*Directions:* D3, D6, D5 · *level:* entity · *kind:* conditional, predominant, rare · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Figures use flat fills with at most two or three tones (torso lit/shadow Y' ratio per-video medians 1.2-2.5) and are usually not shaded by the scene lighting, while the environment around them is fully lit and shaded. A whole-head or whole-figure recolouring appears only as a marked state: purple face in anger (V08), grey figure in the fuse-light shot (V01), pale blue / lilac skin under night or dimmed light (V06, V10, V05), cream under lantern light (V02), caustic-patterned grey-blue under water (V10), warm tint by fire (V08).

- **torso lit/shadow Y' ratio** (ratio; specimen colours; data D): per-video medians: V06 1.21, V07 1.23, V02 1.48, V01 1.79, V09 1.89, V10 1.89, V03 1.97, V04 2.09, V05 2.53; V08 unknown
- **purple-face state** (RGB; V08-CH02 S003; data M): median RGB (157,81,199)
- **Counts** (unit: video): relevant 10, known 10, confirmed 10, exceptions 0, unknown 0, n/a 0; share of known: flat/2-3 tone figure stated in 10/10; a tint state observed in 7/10 (V01, V02, V05, V06, V07 red spill, V08, V10). tint states are single events per video; no shot-level denominator
- **Per video:** V01 grey state S019; V02 night cream S008; V05 pale blue / lavender heads; V06 night blue-grey S005-S007; V07 red spill S003/S010; V08 purple face S003, fire tint S012; V10 blue dim S009, underwater S007; V03 cheeks lit in flash S011; V04 none recorded; V09 cool band on head top S002
- **Base rate / comparison:** the surrounding set in the same shots: lit/shadow ratios 1.4-5.6 with soft shadows (C020)
- **Robustness:** qualitative; presence of at least one tint state does not depend on a single video
- **Alternatives:** flat unlit figure / rim-lit figure / gradient-shaded figure (V10)
- **Exception** (V10 CH01, CH02): V10 heads and torsos carry a painted top-light gradient in every shot (soft shading rather than flat fill) — explained: yes
- **Exception** (V05-TXT-D3-0014, V05-TXT-D3-0001): V05 figures near the token window get a thin warm rim light and a hard half-shadow: the most scene-lit figures of the set — explained: partly
- **Limits:** whether the tint is lighting or a drawn recolour is not decidable (uncertain cases in 6 videos); no systematic per-shot record of how figures are lit
- **Control pass (ctK2):** upheld — Nothing; V04 "none recorded" is consistent with the viewed dark cell shot. Recomputed: Numeric side: head Y stays >= 200 in 143/147 specimens and at median 230 in dark shots; tint states are single events per video (not recounted as a rate). Uncited dark shots viewed: V03, V04, V07, V08 heads white, V02 cream, V06 blue-grey, V09 cream.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/char_specimen_measures_per_video.csv`, `stage_03_patterns/work/anC/appendix/char_head_fill_specimens.csv`; text V01-TXT-D6-0013, V01-TXT-D6-0018, V06-TXT-D3-0011, V08-TXT-D3-0008, V10-TXT-D6-0008, V05-TXT-D3-0007, V02-TXT-D3-0023, V08-TXT-D6-0002 …; 8 rows in `visual_audio_index.csv`
- **Related:** P062, P071, P172
- **What it reflects:** the flat figure keeps its identity colours in any lighting; a full recolour is reserved for strong story beats

### P149 — A painterly orange mushroom-cloud explosion closes three of the ten videos

*Directions:* D5, D3, D1 · *level:* video · *kind:* rare, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* refined

Three videos end on the same painted orange-brown mushroom cloud (V02, V06, V08); a fourth (V01) ends on a doorway blast and dust. The lead is calm in two of the three. Every explosion in the set lies in the last tenth of its video.

- **frame luma during the fireball** (Y'; frame mean; data M): rise of 25-33 levels and return within 10-40 frames
- **Counts** (unit: video): relevant 10, known 10, confirmed 3, exceptions 7, unknown 0, n/a 0; share of known: 3/10.
- **Per video:** V02 yes; V06 yes; V08 yes
- **Base rate / comparison:** not applicable
- **Robustness:** three videos; not a rule
- **Alternatives:** endings without explosion: quiet pose with the result (V01, V03, V04, V05, V09, V10), departure into space (V07)
- **Limits:** a D5 asset noticed while viewing last frames; recorded for the cross-direction worker; belongs mainly to D5/D1
- **Control pass (ctK2):** refined — V08 peak given as 179 (the white flash of 229 was missed); "calm lead" holds in V02 and V06 only (V08 characters are startled); V01 also ends on a blast (other design). Recomputed: Explosion or mushroom records start at 0.90 (V01), 0.95-0.97 (V02), 0.97 (V06), 0.99 (V08) of the running time; none elsewhere. Luma: V06 154 -> 180 -> 137 (12 frames above +10); V08 149 -> 229 at F1544 (near-white flash of about 5 frames, saturation down to 0.17), then 179 with saturation 0.63-0.66; V02 123 -> 168 at the cut F1569 -> 121.
- **Evidence:** text V02-TXT-D3-0031, V06-TXT-D6-0018, V08-TXT-D6-0022, V02-TXT-D6-0010; 4 rows in `visual_audio_index.csv`
- **Related:** P172, P138
- **What it reflects:** a reused effect design that gives destruction endings one recognisable image

### P152 — Explosion ending (cross-check of P149): four videos end on a fireball, three of them with the same painted mushroom cloud built in the order fireball, cloud, ring

*Directions:* D5, D1, D3 · *level:* video · *kind:* rare, with-alternatives · *status:* tentatively supported / предварительно поддержано · *control pass:* upheld

Effect records confirm a fireball explosion in the last tenth of the running time in V01 (starts at 0.90 of the video, 6.2 s before the end), V02 (0.95, 3.1 s), V06 (0.97, 2.0 s) and V08 (0.99, 0.9 s). V02, V06 and V08 share one design and one order of layers: orange-white fireball first (peak area 22-73 % of the frame), an orange-brown mushroom cap with layered painted lobes on a yellow-white stem 3-12 frames later, a white vapour ring at the stem after 14-41 frames; V06 and V08 add ground dust or falling sparks. V01 has a smaller blast in a doorway followed by a dust cloud that fills the frame and a dust-settling last shot, without a mushroom. Foreground characters stay calm with a smirk in V02 and V06, but are startled (ring eyes, open mouths, a sweat drop, a flying hat) in V08.

- **fireball peak area** (% of frame; peak mask; data M): V02 22.3, V06 26.2, V08 72.9
- **explosion start** (share of running time; video; data M): V01 0.899, V02 0.953, V06 0.968, V08 0.986
- **fireball window** (s; record window; data M): V01 0.79, V02 1.71, V06 2.04, V08 0.83
- **Counts** (unit: video): relevant 10, known 10, confirmed 4, exceptions 6, unknown 0, n/a 0; share of known: 4/10 with a final fireball; 3/10 with the mushroom cloud.
- **Per video:** V01 blast + dust, no mushroom; V02 mushroom; V06 mushroom; V08 mushroom; V03 no; V04 no; V05 no; V07 no; V09 no (muzzle flash and smoke wisp at 0.98); V10 no
- **Base rate / comparison:** not applicable
- **Robustness:** Agrees with P149 for V02, V06, V08; adds V01 as a fourth explosion ending of a different design and corrects the "calm lead" part (2 of 3).
- **Alternatives:** Endings without explosion: gunshot (V09), light/graphic payoff (V04 leaves, V05 foam and glow, V10 star glints), falling banknotes (V03), departure with exhaust plume (V07).
- **Exception** (V06-D0-UNC-B2-000001, V08-D0-UNC-000032, V01-D0-UNC-000027): whether the layers are separate 2D sprites or volumes stayed open in three videos; the order of onsets is measured, the construction is not — explained: no
- **Limits:** three to four videos
- **Control pass (ctK2):** upheld — Nothing; see P149 for the V08 flash level (229). Recomputed: Explosion records at 0.90, 0.95, 0.97, 0.99 of the running time (V01, V02, V06, V08); mushroom records in V02, V06, V08; peak areas 22-73 %. Viewed: three clouds of one kind, V01 doorway blast and dust; calm lead in V02 and V06, startled pair in V08.
- **Evidence:** tables `stage_03_patterns/work/anD/appendix/B4_impact_clusters.csv`, `stage_03_patterns/work/anD/appendix/B3_size_cases.csv`; supporting V02-FX022, V02-FX024, V02-FX025, V06-FX015, V06-FX016, V06-FX017, V06-FX018, V08-FX023 …; text V02-TXT-D5-0015, V02-TXT-D5-0016, V06-TXT-D5-0013, V08-TXT-D5-0020, V01-TXT-D5-0024, V01-TXT-D5-0027, V08-TXT-D4-0023; 24 rows in `visual_audio_index.csv`
- **Related:** P103, P101, P149
- **What it reflects:** A reusable climax image with a fixed build order.

### P155 — Changes of state are shown by recolouring an object or a face in steps

*Directions:* D5, D4, D6 · *level:* event · *kind:* rare · *status:* tentatively supported (rare) / предварительно поддержано · *control pass:* upheld

A whole object or face changes its flat colour to show a state: V08 rails run through a colour code violet -> magenta -> pink -> orange -> yellow as they heat (five records, 2.3-6.0 s) and the boss's face fills with purple from the chin up in six frames (F411-416) and stays purple for about 70 frames; V10 the sleeper's face goes cream -> lavender -> periwinkle in visible steps as the light dims (F778-795); V07 the director's face drains to pale blue-white before a cut.

- **Counts** (unit: video): relevant 10, known 10, confirmed 3, exceptions None, unknown None, n/a None; share of known: 3/10.
- **Per video:** V07 1; V08 6; V10 1
- **Base rate / comparison:** not applicable
- **Robustness:** three videos, V08 dominant
- **Exception** (V08-D0-UNC-000031): material change or grading overlay masked to the rail: not decided — explained: no
- **Limits:** rare
- **Control pass (ctK2):** upheld — - Recomputed: Colour-change records: V08 5; other cases from text.
- **Evidence:** supporting V08-FX007, V08-FX012, V08-FX013, V08-FX015, V08-FX018; text V08-TXT-D5-0004, V08-TXT-D5-0012, V08-TXT-D5-0016, V10-TXT-D4-0018, V07-TXT-D4-0014; 12 rows in `visual_audio_index.csv`
- **Related:** P154, P107
- **What it reflects:** Colour itself acts as an effect layer for invisible quantities (temperature, mood).

### P156 — Speed is drawn: light trails behind small fast objects, streak textures on backgrounds during camera dives

*Directions:* D5, D2, D4 · *level:* event · *kind:* conditional, rare · *status:* tentatively supported (rare) / предварительно поддержано · *control pass:* upheld

Seven light-trail records in six videos accompany a small fast object (V01 nugget, V02 tracers, V03 signal spark, V06 cart on the loop, V07 pellet and ice spray, V09 bullet with radial lines and a ring), window 0.2-3.0 s (median 1.0 s). Streak textures across the background appear during fast camera moves in V08 (three records, 1.0-3.5 s) and as thin lines around the V09 aura. Characters themselves do not get speed lines except the cases of P086.

- **Counts** (unit: video): relevant 10, known 10, confirmed 7, exceptions None, unknown None, n/a None; share of known: 7/10 with a trail or speed-line record.
- **Per video:** V01 1; V02 1; V03 1; V06 1; V07 2; V08 3 (speed lines); V09 1 trail + 2 line records
- **Base rate / comparison:** not computed
- **Robustness:** one to three records per video
- **Exception** (V08-D0-UNC-000033, V06-D0-UNC-B2-000008): drawn speed lines or motion blur of the wall (V08); motion trail or painted light strip (V06): open — explained: no
- **Limits:** few cases
- **Control pass (ctK2):** upheld — - Recomputed: Light trails 7 in 6 videos; speed lines V08 3, V09 1.
- **Evidence:** supporting V01-FX004, V02-FX023, V03-FX015, V06-FX013, V07-FX019, V09-FX004, V09-FX005, V08-FX002 …; text V09-TXT-D5-0006, V09-TXT-D5-0014, V08-TXT-D5-0002, V08-TXT-D5-0003, V07-TXT-D5-0033, V06-TXT-D5-0011; 12 rows in `visual_audio_index.csv`
- **Related:** P086
- **What it reflects:** Speed belongs to objects and the camera, and is shown with graphic streaks.


#### Unresolved hypotheses

### P172 — Light-state changes inside a shot are abrupt: one-frame steps or ramps of a few frames, tied to a story event

*Directions:* D6, D5, D3 · *level:* event · *kind:* conditional, rare · *status:* hypothesis for a rate; tentatively supported as rare single cases (5 videos) / гипотеза · *control pass:* weakened

Abrupt light-state changes exist as documented single cases (V05 neon in one frame, V07 GO to NO GO in one frame, V10 dim over about 20 frames and back in about 5, V02, V06): rare, one story device each. The figure "35 events, 1-8 per minute" is not a rate of light switches.

- **one-frame luma step events** (count; per minute; shot interior, non-repeat frames, >= 3 frames from any transition; data D of M): 35 events: 14 step up, 12 step down, 9 up-and-down; per video 1-9 (V08 9, V01 6, V03 5, V09 5, V07 3, V02 2, V04 2, V05 1, V06 1, V10 1); 0.95-8.3 per minute
- **step size** (Y' levels; frame mean; data D): 8-37 per frame (largest: V01 S019 +37 fuse flash, V08 S001 +34.5, V08 S012 +34/-37 fireball, V09 S004 +28)
- **pulsed states** (period; V07 red alert; data M): about 10-12 frames (2.2 Hz); V07 tube ring flicker spacing 2-5 frames
- **ramped state change** (frames; V10 S009; data M): dim F777-795 (about 18-20 frames, Y' 52.5 -> 29.4); return F834-839 (about 5 frames, 30.4 -> 60.0)
- **Counts** (unit: shot): relevant 164, known 146, confirmed 28, exceptions 118, unknown 18, n/a 0; share of known: 28/146 shots with enough interior frames contain at least one step event (19 %). 18 shots too short after removing transition neighbourhoods
- **Per video:** V01 5 shots; V02 2; V03 5; V04 2; V05 1; V06 1; V07 2; V08 5; V09 4; V10 1. events in 10/10 videos
- **Base rate / comparison:** the other 118 shots have no one-frame step >= 8 levels; median in-shot drift 3.7-15 levels (C016)
- **Robustness:** threshold 8 levels chosen by inspection; at 12 levels 15 events remain, in 5 videos (see table)
- **Alternatives:** hard one-frame switch / short ramp / periodic pulse
- **Exception** (V08-S001 events, V07-S012 events, V02-S001 event): fast camera travel across bright and dark parts of the set: content, not a light event — explained: yes
- **Exception** (V02 F1591-1592, V06 F1081-1082): one-frame steps without a visible cause in the scene (global contrast/saturation jump; render pop) — explained: no
- **Limits:** the scan mixes true light events with content changes during fast camera moves (V08 S001 fly-through, V07 tube flight); the step scan was not checked frame by frame against the pictures
- **Control pass (ctK2):** weakened — The scan counts any one-frame luma change of 8 levels; most large events are fast camera moves that change the picture content, not light-state changes. Events were never checked against the pictures. Recomputed: Recount identical: 35 events in 28 of 146 shots; at 12 levels 15 events in 5 videos. Classification: 28 leave a lasting level change, 6 return, 1 unknown; only 15 overlap a light-type effect record, 9 overlap no effect record. Five large events viewed (before / after): V08-S001 F199-209 fly-through streaks to sky, V04-S003 F134-143 pull-out to the vault, V09-S008 F1050-1056 crash zoom into a face, V06-S011 F876-881 tilt into the sun: camera-driven picture changes; V05 F58-60 neon ignition: a real light switch. Camera-move records cover 87 % of the running time.
- **Evidence:** tables `stage_03_patterns/work/anC/appendix/inshot_luma_step_events.csv`, `stage_03_patterns/work/anC/appendix/inshot_luma_sharpness_per_shot.csv`, `stage_03_patterns/work/anC/appendix/inshot_luma_sharpness_per_video.csv`; supporting V05-PP003, V07-TXT-D6-0007, V10-PP010, V10-PP011, V06-POP-S013; text V05-TXT-D6-0011, V07-TXT-D6-0007, V10-TXT-D6-0019, V10-TXT-D6-0016, V02-TXT-D6-0010, V06-TXT-D6-0016, V09-TXT-D6-0003, V05-TXT-D6-0010 …; 9 rows in `visual_audio_index.csv`
- **Related:** P136, P146, P147
- **What it reflects:** lighting behaves like a switch that marks story beats; there is no slow breathing of exposure

### P183 — What the two explainer videos share visually: no daylight, a low key, no figure shadows, no smoke, dust or fire effects

*Directions:* D3, D5, D6 · *level:* video · *kind:* conditional, single-observation · *status:* hypothesis / гипотеза · *control pass:* supplement

V05 and V10 have no sunlit exterior shot (the eight: 0-95 % of shots, V07 also none), a low median shot brightness (78 and 63 against a median 115, range 55-128), half or more of their shots at night or in dark lamp-lit rooms (50 % and 90 %; the eight 5-81 %), no figure shadow in any judged shot (0/12, 0/6) and no smoke, dust, fire or explosion effect record (the eight: 4-22 % of effect records are gas or smoke). V07 is as extreme on brightness (55), on daylight (none) and on the share of dark shots (V07 0.81, V01 0.73); no story video is at zero on figure shadows (lowest 0.20) or on smoke effects.

- **median shot luma** (Y' 0-255; per video; data M): V05 78, V10 63; eight story videos 55-128, median 115
- **share of shots sunlit exterior** (share; per video; data E coding): 0 and 0; eight: 0-0.95, median 0.66
- **gas / smoke share of effect records** (share; per video; data registry counts): 0 and 0; eight: 0.04-0.22
- **Counts** (unit: video): relevant 10, known 10, confirmed 2, exceptions None, unknown 0, n/a None; share of known: None. described contrast, not a rate
- **Per video:** V05 all five traits; V10 all five traits; V07 shares no daylight and low key, has smoke effects and one figure shadow
- **Base rate / comparison:** Story videos: sunlit exterior shots in 7 of 8; fire or smoke effects in 8 of 8.
- **Robustness:** With two videos this is a description. The traits are not independent: no daylight goes with a low key and, by P178, with missing figure shadows. Leaving either video out leaves one case.
- **Limits:** two videos; values of both lie inside the range of the eight for brightness and dark-shot share (V10 above it for dark shots); two cases; confounded with subject (a night-time business, a sleep experiment)
- **Evidence:** tables `stage_03_patterns/work/anV/appendix/q3_feature_contrast.csv`, `stage_03_patterns/work/anV/appendix/setting_light_per_video.csv`, `stage_03_patterns/work/anV/appendix/shadow_per_video.csv`; supporting V05-F24-000079, V05-F24-000116, V10-F24-000047; text V05-TXT-D3-0020, V05-TXT-D3-0021; 3 rows in `visual_audio_index.csv`
- **Related:** P178, R019, P175, P068, P136
- **What it reflects:** Describes two videos; not evidence of a rule for explanatory content.

### P173 — Narrative blocks begin at shot changes in most videos; one shot change in four opens a block

*Directions:* D1, D2 · *level:* transition · *kind:* conditional, predominant · *status:* hypothesis (segmentation-dependent) / гипотеза · *control pass:* weakened

Where narrative blocks were segmented independently of the shots (six videos) 12 of 42 block starts lie at a join; no general rule that blocks begin at joins.

- **block starts within 6 frames of a boundary** (share of non-initial block starts; narrative_blocks vs transitions; data E): 39/70; per video 0.00-1.00 (bimodal)
- **Counts** (unit: narrative block start): relevant 70, known 70, confirmed 39, exceptions 31, unknown 0, n/a 10; share of known: 39/70 (56 %). the ten opening blocks are not applicable
- **Per video:** V01 6/6; V02 0/5; V03 9/9; V04 6/6; V05 4/5; V06 3/12; V07 6/7; V08 4/6; V09 1/8; V10 0/6. mean per-video share 0.56; six videos >= 0.67, four <= 0.25
- **Base rate / comparison:** Expected share of boundaries with a block start within +-250 ms under circular shift 0.067 [0.032, 0.104]; observed 0.253.
- **Robustness:** The pooled excess survives leaving out any video (+0.14 or more at +-125 ms), but the per-video split (six vs four) shows two labelling or structuring modes, so no single rule.
- **Alternatives:** Block change inside a running shot, carried by the voice and by an in-shot reframing (P161).
- **Exception** (V02, V10, V09, V06): in V02, V10, V09 and V06 the blocks were delimited by the narration (sentence boundaries) and start inside shots; V06 and V09 are the videos with long takes — explained: partly
- **Limits:** partly definitional; Depends on how Stage 1 drew block boundaries. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** weakened — In four videos the coincidence is how the blocks were drawn (groups of shots), not an observation about the videos. Outside them the excess rests on V05 and V08, the two videos whose joins sit on sentence breaks. Recomputed: 39/70 block starts within 6 frames of a join (reproduced). 27 of the 39 lie exactly on a shot-start frame, all in V01, V03, V04, V07 (27 of their 28 blocks): there the Stage 1 block table lists the shots of each block. The other six videos: 12/42 (V05 4/5, V08 4/6, V06 3/12, V09 1/8, V02 0/5, V10 0/6); about 0.11 expected by chance.
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X05_transition_joint.csv`, `stage_03_patterns/work/anX/appendix/X05b_transition_joint_summary.csv`, `stage_03_patterns/work/anX/appendix/X03_timing_screen.csv`
- **Related:** P019, R002, P044, P140
- **What it reflects:** A change of story function is usually, but not necessarily, given a new shot; the join type does not mark it.

### P174 — Spoken night and morning markers come with a darker or brighter shot arriving within about a quarter of a second

*Directions:* D1, D3, D6, D2 · *level:* transition · *kind:* conditional, rare · *status:* hypothesis (rare device, 10 cases) / гипотеза · *control pass:* weakened

In 7 of 10 cases (five videos) the shot that begins nearest to a spoken "night" or "morning" is darker or brighter by 25 levels or more in the expected direction; at the join itself the jump is that large in 5 of 10.

- **signed mean-luma change across the boundary** (levels 0-255; per-shot mean luma, to-shot minus from-shot; data M): night: -25.5, -50.7, -92.3, (+15.0); morning: +36.5, +40.0, +43.4, +45.9, +54.7, (-45.7)
- **boundary minus word onset** (s; F24 vs ASR; data M/E): -0.20, -0.08, -0.06, +0.07, +0.09, +0.10, +0.34, (-1.12)
- **Counts** (unit: spoken night/morning marker): relevant 10, known 10, confirmed 8, exceptions 2, unknown 0, n/a 0; share of known: 8/10. other time words (day, years, summer, hour, noon: 9 cases) show no consistent sign and are not counted
- **Per video:** V01 1/1; V02 2/2; V04 1/3; V06 2/2; V07 2/2. four of five videos fully consistent
- **Base rate / comparison:** Median absolute luma change over all boundaries 22.8 (quartiles 10.9-41.0); at scene changes 26.5, within scenes 18.7 (P165).
- **Robustness:** Small sample; V04 holds both exceptions.
- **Exception** (V04 28.68 s, V04 49.40 s): V04 "the next night" (+15) and "So every morning" (-45.7): the second is a habitual statement, not a time jump; the first goes to an interior cell that is not darker — explained: partly
- **Limits:** ten cases; Ten cases in five videos. All data took part in the search; validation is internal (per video, leave-one-video-out, circular-shift baseline of 300 shifts inside each video).
- **Control pass (ctK3):** weakened — anX took the largest jump among the joins within 1.5 s: for "morning" in V07 the nearest join (+0.05 s) is -29 (shot means) / -48 (local), the wrong sign; the +45.9 quoted belongs to a join 1.1 s earlier. In V02 and V06 "morning" the brightening happens inside the incoming shot (local jump +5 and +15) and not at the join. Recomputed: All night / morning words in the original ASR: 10 in five videos. Strictly the NEAREST join within 1.5 s: expected sign and >= 25 levels 7/10 by the difference of shot means, 5/10 by the jump measured at the join (6 clean frames each side; 6/10 at >= 15 levels). Chance per case about 0.22 (0.5 x share of joins with a jump >= 25 = 0.43-0.45).
- **Evidence:** tables `stage_03_patterns/work/anX/appendix/X17_time_words_vs_luma_jump.csv`, `stage_03_patterns/work/anX/appendix/X13_boundary_colour_jump.csv`
- **Related:** P147, P136, P014, P165
- **What it reflects:** Time jumps announced by the voice are shown at once as a change of the light state of the picture.


#### Single observations, rejected hypotheses and undeterminable questions (not style rules)

- **O007 — V10 is the visual outlier of the set: one dark room, one character filling the frame, text and diagrams inside the picture** (confirmed in sample). V10 lies outside the range of the other nine videos on 15 of 46 visual features: 2 character entities (others 6-15), median head width 40 % of the frame (17.5-30 %), 80 % of shots darker than luma 70 (5-62 %), 90 % of shots in a dark lamp-lit room or at night, the lowest textured-block share (0.43 against 0.54-0.79) and edge density, 20 % graphic or diagram shots, 29 in-scene text records per minute (0.9-16) and screen graphics as 38 % of its effect records (0-19 %). *Why not a pattern:* single video
- **O003 — Picture-shaping masks and screen devices are one-off story devices, not a standing treatment** (tentatively supported (single devices)). Screen-space masks and graphic devices occur a handful of times and each belongs to one story idea of one video: curved dark "eyelid" masks with defocus (V10 S003, about 39 frames), a pale-cyan scan-line bar crossing the frame with the X-ray reveal and its reverse (V10, 9-10 frames each), a circular iris view with a near-black violet surround and gold rim (V03, opening and closing in 2-4 frames, used for four transitions), a telescope ring growing from an eye (V03 T017), a frame-in-frame pull-out reveal (V07 T001-T003), a scope with crosshair (V07 S020). *Why not a pattern:* Nothing.
- **O004 — Legible in-scene lettering mostly carries its own text rather than repeating the narration** (hypothesis). Of 56 in-scene text records, 11 (four videos) quote legible words of four letters or more. In 5 of the 11 at least one of those words is also spoken somewhere in the video (V01 "tomorrow", "gold", "mine"; V10 "sleep" twice); for the 4 records with a known shot, a shared word is spoken within the shot +-1 s in 2. The other lettering (names, dates, brands, prices: "NELLIE", "SEPTEMBER 1909", "TIMBERLINE POWDER CO.", "$129") is not spoken. *Why not a pattern:* Nothing; single observation.
- **O005 — Reaction beats and emotive symbols (sweat drops, marks)** (hypothesis). In the videos that use emotive-symbol effects and have typed events, 4 of 8 shots that overlap a reaction event carry such a symbol, against 9 of 73 other shots; per video 1/1 vs 0/20 (V03), 0/1 vs 3/18 (V04), 1/3 vs 3/18 (V07), 1/1 vs 3/9 (V09), 1/2 vs 0/8 (V10). *Why not a pattern:* Nothing; single observation on 8 shots with E labels.
- **U004 — Not comparable: lag between the spoken word and its picture (known for two videos, opposite signs)** (undeterminable). Stage 1 measured the visual onset against the anchor word for two videos only: in V02 the picture event starts after the word (median +485 ms, quartiles +189 to +653 ms, range -497 to +1210 ms, 26 events); in V04 it starts slightly before it (median -74 ms, quartiles -214 to +92 ms, range -685 to +713 ms, 26 events). The two tables define the anchor differently (mention of the object vs first word of the phrase), and the other eight videos have no such column, so no cross-video statement about lead or lag is possible. The text records of V06 and V08 describe word-accurate coincidences of key words and visible events (e.g. V08 'a coin' with the coin entering, V06 'hits' 2 frames before the fireball) without a measured distribution. *Why not a pattern:* Left to the cross-direction worker (D1 x D2/D4) with the animation and camera tables.
- **R015 — Rejected: effects per shot rise strongly with shot length or with the number of moving characters** (not confirmed). The number of effect records in a shot is only weakly related to shot length (Spearman 0.32, n=164) and shots without effects are only a little shorter (median 2.4 s against 2.8 s). In the shot-level screening of 615 effect x movement pairs, no movement kind predicts 'any effect in the shot' with a leave-one-video-out stable difference above 0.15 except weak negatives (teeth-grid faces: 41 % of effect shots against 54 % of others). *Why not a pattern:* Rejection is sound.
- **R019 — The two explainer videos do not form a separate visual regime: V10 stands alone, V05 sits inside the spread of the story videos** (not confirmed). Across 46 per-video visual features (tone and colour, set density, setting and light, characters, in-scene text, effect repertoire, shadows, focus, pacing), V05 and V10 lie outside the range of the eight story videos on the same side in only 4: no figure shadow (0/12 and 0/6 against 0.20-0.86), no smoke or dust effects, fewer location entities (5 and 5 against 6-10) and the already known low frame motion. On the features that describe the look they differ from each other as much as the eight do: characters 12 vs 2, head width 19 % vs 40 % of the frame, in-scene text records 2.7 vs 29 per minute, effects 79 % light emission in 6 families vs 38 % screen graphics in 13 families, textured-block share 0.63 vs 0.43. Counting features on which a video lies outside the range of the other nine: V10 15 of 46, V05 5 of 46, the story videos 5-8. *Why not a pattern:* Visual side only; two cases.
- **R016 — Join type, shot scale, shot length and effect use do not depend on the narrative function of the block or event (screen at chance level)** (undeterminable (dependence not confirmed, independence not established)). With the available narrative labels no dependence of join type, shot scale, shot length or effect use on the narrative function is detectable (169 consistent tables vs 170 expected by chance). This is a limit of the labels, not a finding of independence; position in the video (last shot) is detectable with the same test. *Why not a pattern:* The count is right, the conclusion is too strong. With labels from ten free vocabularies mapped by keyword (E), conditions present in 5-9 videos and 8-37 shots, the filter only passes differences visible in 70 % of the videos; and the one position-defined condition (last shot) does show more consistent differences than chance. A null screen under these labels cannot show that camera, joins and effects are independent of the narrative function.
- **U005 — Picture events and their anchor words: within about half a second, with a video-specific lead or lag** (undeterminable (as a cross-video regularity)). The wording of U004 should stand: the lag between a spoken word and its picture event is known for two videos with different definitions and opposite signs; no cross-video statement. *Why not a pattern:* The two videos define the anchor differently (U004), so the pooled "38 of 52 within +-500 ms" mixes two measures. The ten-video addition (movement start within +-125 ms of 29 % of narrative event starts) is partly definitional: narrative events are picture events registered from the same frames as the movement records.
- **R017 — Camera speed and picture activity rise together, but the measures are coupled; the tracked-movement check is weak** (undeterminable). Per shot, the mean camera translation speed and the median residual picture activity (after global-motion compensation) are correlated inside every video (within-video rank correlation +0.55; 10 of 10 videos), and in-shot peaks of the two coincide within +-125 ms in 41 % (expected 6 %). The residual measure, however, grows with camera speed by construction in sets with depth (parallax and compensation error). With the independent measure - peak speed of tracked, camera-compensated movements - the correlation with camera speed is +0.23 over only 26 shots. A dependence "the camera moves faster when the figures move faster" is therefore not established. *Why not a pattern:* Nothing; the rejection stands.
- **R018 — Loudness and sound density do not follow the tone of the picture (brightness, darkness, saturation)** (not confirmed). Per shot, mean level, peak loudness, onset density and silence share show no dependable relation to mean luma, dark fraction, saturation, contrast or in-shot luma steps: dark shots (mean luma < 70) average -17.4 dBFS against -16.9 for the others (within-video rank correlation -0.12; same sign in 6 of 10 videos); largest in-shot luma step vs strongest onset +0.15 (+0.01 with shot length partialled out). 0 of 60 D6-D7 feature pairs and 3 of 144 D3-D7 pairs passed the screening; of the three, two concern stereo measures (colourfulness with channel correlation +0.34, 9 of 10 videos) and have no interpretation. *Why not a pattern:* Nothing; the rejection stands.
