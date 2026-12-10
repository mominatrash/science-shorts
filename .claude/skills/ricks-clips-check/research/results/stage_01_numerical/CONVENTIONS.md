# Stage 1 conventions (numerical reverse engineering)

Authoritative spec: `../../_video_reverse_engineering_stage_1_prompt_v6.txt` (rules 1-19, Parts A-F).
Toolkit and its accuracy: `tools/TOOLS_REGISTRY.md`. Every tool prints full usage with `--help`.
All documents are in English. Status codes and the assumption label are used exactly as below.

## 1. Inputs and video IDs

Inputs are read-only in ``. Never modify, move or re-encode them in place.
The fixed mapping lives in `tools/videos.json`; tools take only the video ID and resolve the path.

| ID | file |
|---|---|
| V01 | How Mine Salting Worked [TRUkQ1wbV2E].webm |
| V02 | How One Cart Stopped an Entire Army [i4hYq1oSXTg].webm |
| V03 | How a Mirror Rigged a Horse Race [5WMQhPObNqQ].webm |
| V04 | The Prisoner Who Tunneled Into a Bank [7dGWuCeZ8Ic].webm |
| V05 | The Window That Breaks Japan's Gambling Law [eQR3pgMiUF0].webm |
| V06 | This Shape Saved Roller Coasters [QlDPMzGmYac].webm |
| V07 | Why Astronauts Can't Flush in Space [NpRAk-5VKlo].webm |
| V08 | Why Perfect Railroads Don't Work [7xS87iActkU].webm |
| V09 | Why the Second Draw Always Wins [LC8hYwUZ-kU].webm |
| V10 | Your Brain's Secret Idea Zone [PL-Yro2meY4].webm |

Each video is analysed independently. No table, plot or text in Stage 1 may combine or compare videos.

## 2. Directory layout (stage root = `results/stage_01_numerical/`)

```
CONVENTIONS.md  PREPROCESSING_REPORT.md  index.html
tools/            toolkit (*.py), videos.json, TOOLS_REGISTRY.md, run_log.jsonl, templates/, validation/
Vxx/meta/         ffprobe.json, source_frames.csv, source_frames_offgrid.csv, grid24_map.csv,
                  grid24_check.json, tech_summary.json, pipeline_log.jsonl
Vxx/frames540/    every 24 fps grid frame, 540x960 JPEG: Vxx-F24-000000.jpg ...
Vxx/frames_full/  full-res frames extracted on demand (extract.py frame --res full)
Vxx/frames_720p/, frames_360p/   created on demand by extract.py
Vxx/rois/         ROI crops (extract.py roi)
Vxx/annotated/    annotated COPIES (extract.py annotate); originals stay untouched
Vxx/sheets/       contact sheets: overview (1 fps), shots/ (per draft shot), boundaries/ (per candidate), ranges/
Vxx/audio/        Vxx_audio.wav (float32 PCM), spectrograms/, clips/
Vxx/data/         all CSV/JSON tables (+ data/curves/ from curves.py)
Vxx/plots/        plots (navigation aids and analysis plots)
Vxx/uncertain/    rule-19 gallery: one sub-folder per case, e.g. uncertain/V03-UNC001/
Vxx/verification/ rule-17 outputs (verify.py reports, overlays/)
Vxx/report/       report fragments (PartA_*.md, D1_*.md ... PartF_*.md) and Vxx_report.html
```
Paths stored in tables are relative to the stage root (e.g. `V10/frames540/V10-F24-000123.jpg`).
Reports link with relative paths; images are never base64-embedded.

## 3. Time conventions (rule 3)

* **F24**: index on the 24 fps analysis grid, starting at 0. Nominal time `t_nominal = F24/24` s.
  N grid frames = number of k >= 0 with k/24 < end_time, end_time = last source PTS + last frame duration.
* Each grid frame is the REAL source frame whose PTS is nearest to F24/24 (ties -> earlier frame); no
  blending, interpolation or speed change. `grid24_map.csv` stores `source_frame` and `source_pts`.
  `is_repeat = 1` when a grid frame reuses the previous grid frame's source frame: it is NOT a new observation.
* **source_frame**: index of the decoded (displayed) frame in presentation order, from 0.
  **source_pts**: its presentation timestamp in seconds (time base 1/1000 s in these files, so PTS are
  rounded to 1 ms). Never mix grid and source numbering; always name which one is meant.
* The sources are ~30 fps CFR (PTS steps 33/34 ms). Consequently consecutive grid frames are 1 or 2 source
  intervals apart (33 or 67 ms; `n_source_intervals`, `dt_s`). **Velocities and accelerations must use the
  real `source_pts` differences**, not 1/24 s (tools do this: `dt_s`, `velocity_per_s`).
* Intervals are half-open **[start, end)**: frame count = end - start; duration = (end - start)/24 s on the grid.
  For source-frame intervals use PTS differences (VFR-safe).
* Time strings: seconds with 3 decimals and `HH:MM:SS.mmm`. Grid-derived boundaries are accurate to
  one grid interval (41.7 ms) unless refined on source frames.
* Audio times are in seconds from the start of the decoded WAV (same origin as video PTS; audio stream
  start_time 0). Audio precision is not limited to the video grid. `audio.py sync` maps a time to F24.

## 4. Screen coordinates (rule 4)

Origin top-left (0 %, 0 %), bottom-right (100 %, 100 %); x to the right, y downwards.
x in % of frame WIDTH, y in % of frame HEIGHT. Pixel values always name their resolution:
`px540` = pixels of the 540x960 working frame, `px_full` / `px@1080x1920` = original pixels, `px720`, `px360`.
Conversions: px_full = px540 x 2; % = 100 x px / dimension. Boxes: x_min, y_min, x_max, y_max (+ centre,
width, height). Always state the tracked point (centre of box, head, feet, ...) and keep it the same
across frames; flag cropped (`cropped_by_frame`) and occluded objects. Angles in degrees; for screen
rotation positive = clockwise on screen (y down). Scale = ratio (1.03 = +3 %).

## 5. Resolution tiers (orchestrator convention)

Sources are vertical 1080x1920. The prompt's "540p / 360p / 720p" tiers are applied to the SHORT side,
keeping the intended half / third / two-thirds scale of Full HD:

| tier name | size (w x h) | scale vs original |
|---|---|---|
| 360p | 360x640 | 1/3 |
| 540p | 540x960 | 1/2 (working stream, frames540/) |
| 720p | 720x1280 | 2/3 |
| full | 1080x1920 | original |

Never upscale. Downscaling: ffmpeg `scale` with `flags=area+accurate_rnd+full_chroma_int` (area averaging).
Every table states its measurement resolution (`measure_res` / `measure_resolution_roi`).

## 6. Colour values

Decoding: VP9 yuv420p, BT.709, limited ("tv") range -> ffmpeg converts to **full-range 8-bit R'G'B'**
(`in_range=tv:out_range=pc:in_color_matrix=bt709`). All pixel values are display-referred CODED values
(gamma-encoded), never linear light. Luma Y' = 0.2126 R' + 0.7152 G' + 0.0722 B' on 0..255.
Linear quantities (relative luminance, Lab) are explicitly labelled and assume sRGB/BT.709 primaries,
sRGB transfer, D65 (status D). Pixel brightness is not light power (rule 5).

## 7. Status codes (rule 6) and assumptions

* **M** measured directly from the file, frames or audio signal;
* **D** derived from other measured values (formula/source given);
* **E** estimated from visible/audible cues (basis + range/accuracy or qualitative confidence high/medium/low);
* **U** cannot be established from the available material.

Every status cell starts with one of the letters M/D/E/U (verify.py checks this). Never put 0 for missing
data; use U. Never invent calibrated confidence percentages.
Interpretations are written with the label **ПРЕДПОЛОЖЕНИЕ / ASSUMPTION:** and kept separate from facts.

## 8. ID schemes

Entity IDs (width 3 unless noted):
| entity | ID |
|---|---|
| video | V01 ... V10 |
| shot | V01-S001 (draft shots from shots.py use the same scheme; analysts may renumber when confirming) |
| scene | V01-SC01 |
| transition | V01-T001 = boundary between S001 and S002 (T00n between S00n and S00n+1) |
| transition component | V01-T001-C1, -C2 ... (one row per component in transitions.csv) |
| narrative block / event | V01-NB01 / V01-NE001 |
| character / object / location | V01-CH01 / V01-OB01 / V01-LOC01 |
| lighting setup / material | V01-LS01 / V01-MAT01 |
| camera move | V01-CM001 |
| animation / movement | V01-AN001 |
| VFX | V01-FX001 |
| post / screen effect | V01-PP001 |
| on-screen text / overlay | V01-TX001 (automatic caption events use V01-CAP0001, merged groups V01-CAPM0001) |
| audio events | V01-AU-SP001 (speech phrase), V01-AU-MU001 (music), V01-AU-SFX001, V01-AU-AMB001, V01-AU-SIL001 |
| uncertain case | V01-UNC001 |
| verification record | V01-VER001 |
| screenshots | grid frame (540p JPEG) `V01-F24-000123`; full-res `V01-F24-000123-FULL`; other tiers `-720P`, `-360P`; off-grid source frame `V01-SRC-001234` (+ tier suffix); ROI `<frame id>-ROI-<label>`; annotated copy `<id>-ANN01` |
| contact sheets | file stem, registered in `data/sheets.csv` (navigation aids, not original screenshots) |
| audio clips | V01-AUCLIP001 (`audio.py clip`) |

**Record IDs** (one per table row, stable, cited by Stage 2/3): `<VID>-D<n>-<TABLE>-<number:06d>`,
n = direction 1..7 (D0 = cross-direction / verification). Precomputed tables use:

| table | record_id prefix | number |
|---|---|---|
| frame_metrics.csv | V10-D6-FM- | = F24 |
| global_motion.csv | V10-D2-GM- | = F24 (pair F24_prev -> F24) |
| shot_candidates.csv | V10-D2-SC- | sequence |
| shots_draft.csv | V10-D2-SH- | sequence |
| audio_frames_10ms.csv | V10-D7-AF- | row index (t = index x 10 ms + offset) |
| audio_loudness.csv / audio_onsets.csv / audio_silence.csv / audio_stereo_100ms.csv | V10-D7-LU- / -ON- / -SIL- / -ST- | sequence |
| asr_words.csv / asr_segments.csv | V10-D1-ASRW- / V10-D1-ASRS- | sequence |
| captions_per_frame.csv | V10-D1-CAPF- | = F24 |
| caption_events.csv / caption_events_merged.csv | V10-D6-CAPEV- / V10-D6-CAPM- | sequence |
| asr_caption_alignment.csv | V10-D7-SYNC- | sequence |
| update_rate_*_pairs.csv | V10-D4-UPD-<stem>- | pair index |
| track (wide / long) | V10-D4-TRK-<label>- / V10-D4-TRJ-<label>- | allocated |
| compensated track | V10-D4-CMP-<label>- | allocated |
| bbox | V10-D3-BOX-<label>- | allocated |
| dense field | V10-D2-FLD- | allocated |
| color measurements | V10-D3-COL- | allocated |
| curves series | V10-CRV-<label>- | index |

Analyst tables choose the direction and a short table code (e.g. `V03-D4-AN-000001`, `V03-D5-FX-000001`,
`V03-D2-CAM-000001`, `V03-D0-UNC-000001`). **Allocate every new ID with `tools/ids.py`** (section 10).

## 9. Concurrency rules (several analyst passes on the same video at once)

* Shared registries (`data/screenshots.csv`, `data/sheets.csv`, `data/color_measurements.csv`,
  `data/audio_clips.csv`, `data/verification_auto.csv`, `tools/run_log.jsonl`, `meta/pipeline_log.jsonl`,
  `data/id_counters.json`) are written only through the toolkit, which holds an exclusive `fcntl.flock`
  on `<file>.lock` around every read-modify-append and allocates IDs inside the lock; rewrites are atomic
  (temp file + `os.replace`). Do not edit these files by hand while other passes run.
* Every table-writing tool accepts `--out` (or `--registry` for screenshots). Recommended: each pass
  writes its own files under `Vxx/data/pass_<name>/` (e.g. `pass_d127/`, `pass_d36/`, `pass_d45/`) and
  passes `--by <name>` to extract.py; at the end combine them with `tools/merge.py` (checks schema and
  record_id uniqueness) into the per-video master tables.
* Pass-owned report fragments use distinct file names (`D4_10_animation.md`, ...).

## 10. ID allocation

```
python3 tools/ids.py V03 next V03-D4-AN- --n 20     # record IDs V03-D4-AN-000001..20
python3 tools/ids.py V03 next V03-UNC               # entity ID V03-UNC001 (width 3)
python3 tools/ids.py V03 show
```
Counters persist in `Vxx/data/id_counters.json` (locked). Deterministic IDs (F24-based screenshot IDs,
F24-based record IDs of precomputed tables) need no allocation.

## 11. Screenshot registry (rule 14)

`data/screenshots.csv` (template `tools/templates/screenshots.csv`): screenshot_id, path (relative to stage
root), video, kind (grid frame / full_frame / frame_720p / roi / annotated ...), F24, t_nominal, timecode,
source_frame, source_pts, resolution, ROI label and box in % and full-frame px, shot_id, event_ids, caption
(what parameter/phase it evidences), annotated yes/no, original_screenshot_id (for annotated copies),
created_by (pass), tool, created. One row per ID (re-registration is ignored). The 540p grid JPEGs exist
for every F24; register the ones you cite with `extract.py V10 register --f24 N --caption ...`.
Keep originals unannotated; annotations only on copies (`extract.py annotate`). Uncertain-case galleries:
`extract.py range ... --outdir Vxx/uncertain/Vxx-UNC001 --res full` (frames stay registered).

## 12. Table schemas (templates in `tools/templates/`, validated by `verify.py schema`)

* `dynamic_parameter_summary.csv`: record_id, video, shot, event_or_object, direction, parameter,
  start_time_s, start_timecode, start_F24, end_time_s, end_timecode, end_F24_excl, duration_s,
  duration_frames, start_value, end_value, key_intermediate_values, abs_change, rel_change_pct, unit, status,
  accuracy_limits, method_tool_version, evidence_ids, notes.
* `trajectory.csv` (one row per grid frame per parameter; constant runs may be one row per range with both
  boundaries): record_id, video, shot, event_or_object, parameter, F24, t_nominal, source_frame, source_pts,
  measure_resolution_roi, value, unit, delta, velocity, acceleration, phase, status_accuracy, screenshot_id,
  method_tool.
* `static_characteristic.csv`: record_id, video, shot_or_frame, object, characteristic, value_or_range,
  unit, status_accuracy, evidence_method, notes.
* `shots.csv`, `transitions.csv` (one row per component), `events.csv` (single chronological registry linking
  the seven directions), `screenshots.csv`, `uncertain.csv` (rule 19 fields; `assumption_labelled` must
  carry the label), `verification.csv` (rule 17 fields), `audio_events.csv`.
Add columns freely; never drop template columns. rel_change_pct only when the start value is non-zero
and meaningful; opacity vs transparency never interchanged (rule 5).

## 13. Precomputed files: column dictionary

Status: M = measured, D = derived; all precomputed outputs are automatic and must be confirmed visually
where they feed interpretations.

### meta/
* `ffprobe.json` - raw ffprobe output (metadata).
* `source_frames.csv` - source_frame, pts (ticks of 1/1000 s), pts_time (s), duration / duration_time,
  key_frame (1 = keyframe), pict_type, pkt_size (bytes), width, height. (M, from decoded frames)
* `source_frames_offgrid.csv` - source frames not used by the grid (source_frame, pts_time).
* `grid24_map.csv` - F24, t_nominal (s), timecode, source_frame, source_pts (s), abs_dt_ms (|source_pts -
  t_nominal|), is_repeat, frame540 (path). (M/D)
* `grid24_check.json` - expected vs present grid frames, repeats, off-grid count, gap histogram (number of
  source intervals between consecutive grid frames), |dt| stats, JPEG settings, spot verification
  (independent single-frame decodes vs extracted JPEGs) and its rule.
* `tech_summary.json` - every value as {value, source: metadata|measured|derived, note}.
* `pipeline_log.jsonl` - per step: command, attempt, return code, seconds, stdout/stderr tails (rule 18).

### data/frame_metrics.csv (one row per F24; 540x960; Y' coded 0..255) - all M
record_id, F24, t_nominal, source_frame, source_pts, is_repeat, measure_res;
luma_mean, luma_std, luma_p01..p99 (Y'); frac_luma_ge250 / ge235 / le16 / le5 (share of pixels);
frac_any_channel_255, frac_all_channels_0; r_mean, g_mean, b_mean (R'G'B'); sat_mean, val_mean (HSV 0..1);
hue_w_000..hue_w_330 (saturation-weighted hue histogram, 30 deg bins, sums to 1; pixels with V<=0.1 excluded);
hue_circ_mean_deg, hue_concentration (0..1); colourfulness_hs (Hasler-Suesstrunk M); contrast_rms (std Y'/255);
contrast_p95_p05 (Y'); sharp_lapvar, sharp_lapvar_rest (variance of Laplacian of Y', whole / non-caption);
edge_density, _rest, _band (share of Sobel magnitude > 100); band_luma_mean, rest_luma_mean;
band_caption_like_frac (share of caption-like pixels in the band);
change vs previous grid frame (empty on F24 0): d_mad_luma, d_mad_rgb, d_mad_luma_rest, d_mad_luma_band
(mean |dY'| / |dRGB|), d_changed_px_frac_rest (|dY'|>12), d_hist_bhatt_luma_rest (64-bin Y' histogram,
Bhattacharyya distance 0..1), d_hist_bhatt_rgb_rest (8x8x8 RGB), d_ssim_luma / _rest / _band (Gaussian SSIM,
sigma 1.5), d_ecr_rest (edge change ratio, 3-px tolerance), d_luma_mean_delta; blk_r{0-9}_c{0-5} (mean |dY'|
per block of a 10-row x 6-column grid, row 0 = top). "_rest" = frame minus caption band.
NOTE: repeats (is_repeat=1) show zero change by construction.

### data/caption_band.json
Empirical caption band per video: y_min/y_max in px540, % and px_full; core rows; detection rule. The band
also contains scene content; other on-screen texts outside the band are NOT excluded anywhere.

### data/global_motion.csv (one row per grid pair F24_prev -> F24; 540x960 luma, caption band excluded)
ok (1/0), fail_reason (first frame / repeat / too few textured or reliable blocks / ransac failed), status;
coarse_dx/dy_px540, coarse_peak (global phase correlation prior); n_blocks, n_textured, n_reliable,
n_inliers, inlier_ratio; dx_px540, dy_px540 (displacement of the frame-centre point, content motion A->B),
dx_pct_w, dy_pct_h; scale (B/A), scale_pct; rot_deg (+ = clockwise); dt_s, n_source_intervals;
vx/vy_px540_per_s, vx_pct_w_per_s, vy_pct_h_per_s, scale_rate_log_per_s (ln scale / s), rot_rate_deg_per_s;
aff_a11..aff_ty (affine 2x3 about centre); resid_inl_rmse, resid_all_median, resid_all_p90 (px540),
frac_outlier_gt2px, aff_resid_rmse; outlier_cx/cy_pct and outlier_mean_resid_dx/dy (centroid and mean residual
of non-conforming blocks: independent motion / parallax candidates); mad_raw_rest, mad_comp_rest (mean |dY'|
before / after compensation), comp_valid_frac; quality good/fair/poor (good: >=12 inliers, ratio>=0.5,
rmse<=1 px). Per-block vectors: `global_motion_blocks.npz` (keys `<field>_<F24>`: cents, disp, peak, inlier,
reliable). This is OBSERVED frame motion (M); camera vs object vs digital zoom is an analyst decision (rule 16).

### data/shot_candidates.csv, shot_candidates_low.csv, shots_draft.csv (D2, status E)
Candidates: F24_start/F24_end ([s,e) = pairs with elevated change), frame_before / frame_after (clean
endpoints), boundary_F24 (draft cut point), peak_c, sum_c, peak_hist, peak_madcomp, peak_share,
isolation_ratio, endpoint_hist_bhatt, endpoint_mad_small, mix_alpha_series (weight of the outgoing picture
per interior frame), mix_resid_ratio_mean/max, mix_alpha_monotonic, luma_min_in / max_in / before / after,
sharp_min_ratio, gm_ok_frac, gm_median_inlier, gm_max_disp_px540, gm_max_abs_log_scale, candidate_kind
(hard_cut / gradual / in_shot_change / slow_change), evidence (tags), confidence (high/medium/low),
accepted_in_draft, draft_transition_id, sheet. Draft shots: shot_id, start_f24, end_f24 (excl.), n_frames,
times, transition_in/out. The draft over-detects on purpose; every boundary must be confirmed on the sheets.

### Audio (D7) - data/audio_*.csv, audio_summary.json, audio/
* `audio_summary.json`: sample rate, channels, samples, duration; sample peak dBFS (per channel); true peak
  dBTP (4x polyphase oversampling; ffmpeg ebur128 cross-check); whole-file RMS dBFS; integrated LUFS, LRA,
  thresholds (ffmpeg ebur128, BS.1770 gating); short-term percentiles; f0 summary (YIN, E for speech);
  quiet time per threshold; onset count/rate; tempo candidates + beat salience vs shuffled null + verdict;
  stereo correlation/balance/side-mid. (M unless noted)
* `audio_frames_10ms.csv` (hop 10 ms, mono mixdown): t_s, F24_nearest, rms_dbfs_mono_50ms (50 ms window),
  rms_dbfs_ch0/ch1, spec_centroid_hz, spec_rolloff85_hz, spec_flatness, onset_strength (0..1),
  onset_strength_percussive, band_db_<lo>_<hi> (relative dB, Hann 2048), hpss_harmonic_db / percussive_db and
  band-limited variants (separation AIDS, status E, not stems), f0_hz_yin (voiced only), yin_cmndf_min, voiced.
* `audio_loudness.csv`: t_end_s, momentary_lufs (400 ms), short_term_lufs (3 s), integrated_so_far, lra_so_far.
* `audio_silence.csv`: quiet intervals below -60/-50/-40/-35/-30 dBFS (RMS 50 ms) lasting >= 100 ms.
* `audio_onsets.csv`: t_s, strength, strength_minus_median, percussive_strength, rms_dbfs, F24_nearest,
  offset_from_F24_ms. Onsets are of the mixdown; their source category is not determined.
* `audio_stereo_100ms.csv`: per 100 ms L/R RMS, balance dB, correlation, side-minus-mid dB.
* `audio/Vxx_audio.wav`: 48 kHz stereo float32 = decoder output written without requantisation.
* `audio/spectrograms/`: whole file + 10 s windows, log frequency, x = video seconds (minor ticks 6 grid frames).

### Speech / captions (D1, D6, D7)
* `asr_words.csv`: word, start_s, end_s, probability, segment, F24_start_nearest (Whisper base, E).
  `asr_segments.csv`, `asr_meta.json` (model, settings, full text).
* `captions_per_frame.csv` (one row per F24, full-res band): mask_* (white-with-dark-outline caption mask:
  area, bbox px_full and %, mean Y' of text = opacity/brightness proxy), mask_seg (shape-signature segment),
  ocr_mode (ocr / reused = identical mask, OCR result copied / no-text-mask), text, ocr_conf_mean/min,
  ocr_n_words/lines, ocr_psm, ocr bbox, text_norm.
* `caption_events.csv`: one row per caption state (mask segment): text_ocr_best, ocr_text_variants,
  start_F24, end_F24_excl, n_frames, duration_s, start_source_pts, appear_window_s (appearance happened in
  this interval), bbox (median, %), first/last-frame relative height/width and text Y' (scale-pop / fade
  evidence), frames_to_stable_height_3pct, same_text_as_previous_event, merge_group.
  `caption_events_merged.csv` merges contiguous events with equal/near-equal text (OCR jitter, occlusion).
* `asr_caption_alignment.csv`: token-level alignment of ASR words with caption tokens (match_type equal /
  replace / asr_only / caption_only), lag_caption_minus_speech_ms (> 0 = caption after speech onset), lag
  in 24 fps frames, texts_agree. ASR and OCR texts are never corrected with each other.

### Update rate (D4, addendum) - data/update_rate_whole_pairs.csv (source level), update_rate_grid_whole_pairs.csv
Per consecutive frame pair inside the ROI (default: whole frame minus caption band): roi_mad, roi_max_block_mad,
roi_exact_zero_frac, changed_px_frac (|dY'| > T_px), new_content (0/1), hold_run (id of a run of pairs without
new content). Summary JSON: noise floor estimate (method, floor_mad, sigma_px), thresholds, new-content rate
per s, hold-run length histogram. Use `update_rate.py` with `--roi` and `--start/--end` to measure the
animation update rate of a specific character/object separately from the video FPS (rule 3).

## 14. How analysts call the tools (run from `tools/`, absolute or stage-relative paths)

```
python3 extract.py V03 frame --f24 412 --res full --shot V03-S014 --caption "S014 start" --by d36
python3 extract.py V03 roi --f24 412 --box 40,20,60,35% --label face --by d36
python3 extract.py V03 range --f24-start 400 --f24-end 430 --res full --outdir V03/uncertain/V03-UNC004
python3 extract.py V03 annotate --id V03-F24-000412-FULL --box "40,20,60,35%:face"
python3 sheets.py V03 range --start 400 --end 448 --step 1
python3 track.py V03 ncc --f24-start 400 --f24-end 460 --box 40,20,60,35% --label hero_head --scales 0.97,1,1.03
python3 track.py V03 compensate --track data/track_hero_head_wide.csv
python3 track.py V03 bbox --f24 412 --roi 30,10,70,60% --mode otsu --label hero
python3 curves.py V03 --csv data/track_hero_head_wide.csv --col cx_pct --label hero_x --unit "% width"
python3 color.py V03 roi --f24 412 --box 45,25,55,30%            # palette, ratio, edge, line, radial, vignette, noise, sharp
python3 update_rate.py V03 --source-level --start 400 --end 460 --roi 40,20,60,35% --out-stem upd_hero_face
python3 audio.py V03 clip --start 12.2 --end 13.1 --label whoosh ; python3 audio.py V03 sync --t 12.437
python3 verify.py V03 overlay --csv data/track_hero_head_wide.csv --x cx_pct --y cy_pct --label hero_head
python3 verify.py V03 compare --a <run1_wide.csv> --b <run2_wide.csv> --cols cx_pct,cy_pct --tol 0.3
python3 verify.py V03 schema --csv data/pass_d45/animation.csv --template trajectory
python3 ids.py V03 next V03-D5-FX- --n 10 ; python3 merge.py --out V03/data/transitions.csv V03/data/pass_*/transitions.csv
python3 report.py V03 build
```

## 14. Mirrored rows and the record_id key rule (added at Stage 1 assembly)

A `record_id` is owned by exactly one table: the table that holds the measurement for that record_id prefix (`-D2-CAM-` camera_moves.csv, `-D4-AN-` animation table, `-D4-FAC-` facial table, `-D5-FX-` vfx table, `-D2-TR-`/transition component ids transitions.csv, and so on; the prefix list per video is in Part C of STAGE1_REPORT.html). A summary or event table may carry a copy of such a row for convenience. Every copy declares its source in a `mirror_of` column (name of the authoritative table in the same `data/` folder); the authoritative table is never edited from the copy. Uniqueness checks treat a row with `mirror_of` as the same record as its source and require that the source row exists. If a mirror and its source ever disagree, the source (the table carrying the verifier's correction, see `Vxx/verification/corrections_log.csv`) is authoritative and the copy is regenerated from it. Declared mirrors now exist in V01 (`dynamic_parameter_summary.csv` -> `camera_moves.csv`), V08 (`dynamic_parameter_summary.csv` -> `camera_moves.csv`, `post_transitions.csv` -> `transitions.csv`) and V02 (`events.csv` -> `animations.csv`, `facial.csv`, `vfx.csv`). Column names can mean different things in a mirror and its source (V02 `vfx.csv` `end_F24_excl` is the end of the decay, `event_end_F24_excl` the event end that `events.csv` carries as `end_F24_excl`).
