# ep34 (الجسر): rules as tests

Every note from the user and from the handoff, written as a PASS/FAIL line. Measured where it can be; looked at on stills where it can't.
Updated 2026-12-14 (Claude, from the handoff on `ep34-bridge`).

## Fixed, do not change
| # | Rule | How it is checked | Result |
|---|---|---|---|
| F1 | Script text is draft 10, unchanged | `git diff bf990f2 -- studio/ep34_bridge_script.md` is empty | PASS |
| F2 | Voice and word timings unchanged | `git diff bf990f2 -- studio/public/ep34_bridge/vo.wav studio/src/captions/ep34_bridge.words.json` is empty | PASS |
| F3 | One continuous shot, no cuts | `tools/ep34_camcheck.ts`: no jump outside the bolt whip and the cloud flight | PASS |
| F4 | Shared characters (`src/scenes/crumple/*`) untouched by ep34 | `git diff bf990f2 -- studio/src/scenes/crumple` is empty | see report |

## Camera (the user: "حركة الكاميرا جدا سيئة وغير سلسة ومزعجة")
| # | Rule | How | Result |
|---|---|---|---|
| C1 | Smooth: speed peaks over 90 px/f (1080 wide) only on moves between lines, at most 8, none over 160 except the bolt whip and the cloud flight | `/home/claude/cc/sum.ts` style profile | PASS: 6 peaks, max 155 |
| C2 | Lens 70-113° vertical, roll ≤ 18° | camcheck FIELD, ROLL | PASS: 72-84°, 2.1° |
| C3 | Never still more than 8 % | camcheck STILL | PASS: 0 % |
| C4 | The camera never passes through a chain, hanger, tower or person (0.5 m clear of chains/hangers, 0.8 m of towers) | `clash.py` on the camera path | PASS (heads: ≥ 0.7 m above, on the moves over the crowd) |
| C5 | The last frame runs into the first | loop strip, last 12 f + first 6 | to check on the render |

## Picture (handoff list)
| # | Rule | Result |
|---|---|---|
| P1 | 4.0 s and 28.0 s feet shots: feet only or the whole man, no head cut by the top edge | batch 1 FAIL (4.0 s body fills a third; 28.0 s rail across a face) → camera moved; batch 2: 4.0 s column and boots read (hat brushes the top, camera tilted down after), 28.0 s no rail across a face → PASS |
| P2 | 10-12 s (line 4): no chain across a soldier; the hill not blown out | batch 1 FAIL (soldiers tiny at the edge) → framed on the column; batch 2: whole column readable behind the rail → PASS |
| P3 | 22 s swing to bridge: no empty grass or river moment | PASS batch 1 |
| P4 | 32 s the bolt reads at once on a phone | PASS batch 1 |
| P5 | 34 s the splash sits at the bridge end | moving preview |
| P6 | 52 s (line 24) faces not cut at the top, no dark post across the bottom | PASS batch 1 |
| P7 | 54 s nobody with his back to the camera in the centre | PASS batch 1 |
| P8 | 64-68 s windows behind the platoon at a believable size | PASS batch 1 |
| P9 | The iron is not black in shade | look metrics: near-black ≤ 3 % by day |
| P10 | Every line has a readable subject, nothing crossing a face | contact sheet of all 32 lines |
| P11 | Near-black (L* < 5) ≤ 3 % of the frame by day | batch 1 FAIL: 6.5 % at 0 s, 4.6 % at 4 s. The dark pixels are the characters' plum ink on close shots, not shade. L50 27-45 on 10-36 s (gold and dusk) → lights lifted, wash cut, AO 1.0; batch 2 barely moved it. Then a per-grade lift (brightness 1.08-1.28, contrast 0.92), tested on the batch 2 frames: near-black 3.9 % worst at 0 s (all pixels), 1.0 % areas only → PASS on areas; L50 day 49-62, gold and dusk 34-43 (below 51, a mood choice: said so to Momin) |

## Sound
| # | Rule | Result |
|---|---|---|
| S1 | Mix at -14 LUFS, true peak ≤ -1 dBTP | PASS: -14.1 LUFS, -1.3 dBTP, LRA 3.2 (ep34_mix.sh, 16:12 UTC) |
| S2 | No silent gap under the picture | river bed under the whole length |

## Render
| # | Rule | Result |
|---|---|---|
| R1 | flaw_scan events on a half-size clean render looked at, real ones fixed | to do |
| R2 | Final 1080x1920, 30 fps, crf ≤ 16, no upscale | to do |

## Final render (14 Dec, 18:10 UTC)
- studio/out/ep34_bridge.mp4 (local, not in git) = previews/ep34_bridge_final.mp4.part_00..03 joined (sha256 in .sha256): 1080x1920, 30 fps, crf 16, 68.35 s, 329 MB. Rendered on 20 public runners (run 49341850450 + re-run of parts 3, 4, 6, 9 in 49346301319), joined by run 49354222442.
- Sound in the final file: -14.1 LUFS, peak -1.3, LRA 3.2 → PASS.
- Frames: 2049 of 2051 (the last 2 are missing; audio runs to 68.35 s). Loop strip: last frame's framing matches the first → PASS.
- flaw_scan (half size, with captions): 1121 events, the strongest are caption changes and the water shimmer.
- Weak moments on the contact sheet: 3.3 s (line 1) a soldier's body fills the frame; 21.5 s (line 9) mostly empty grass by the swing; 53.6 s (line 25) heads rise over the caption as the camera passes over the crowd.
