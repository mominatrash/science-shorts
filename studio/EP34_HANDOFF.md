# ep34 (الجسر): handoff

Everything needed to finish the episode is on the branch `ep34-bridge`. Written 2026-12-14, when the work moved off the Windows laptop.

## What the user asked for
- Run the skill `.claude/skills/cartoon-shorts-kit` (from github.com/WinkLore/cartoon-shorts-kit) on this video and let it fix and **redesign** anything it can do better. The focus now is the **design and the camera**. The voice is finished: leave it alone.
- Final file: `studio/out/ep34_bridge.mp4`, 1080x1920, 30 fps. When it is done, say where it is, how long it is and how big it is.
- Reply in short, plain Levantine Arabic.
- Kept from the episode's own brief: the script text (draft 10 in `ep34_bridge_script.md`) and one continuous shot with no cuts.
- `.env` holds the ElevenLabs key: never open or print it. It is not in git and nothing left to do needs it.

## Done
- Voice `public/ep34_bridge/vo.wav` (67.48 s, Saudi vowels in `ep34_bridge_voice_text.json`) and word timings `src/captions/ep34_bridge.words.json`. The episode is 68.35 s.
- Camera rewritten in `src/BridgeEpisode.tsx` (`KEYS`): one framing per voice line, tied to the voice with `A(line, fraction)` and `word(line, word)`; faces to camera; the last frame matches the first. No depth-of-field blur, and a light whip blur only.
- The collapse plays out in a wide shot (`BREAK`, `FALL`, `SPLASH`); bounce and sway are bigger.
- Light: new DUSK (no purple) and GLOW, less wash. City facades have seven colour families. New `src/scenes/bridge/life.tsx`: birds, boat, bus, army truck.
- `src/ep34.tsx` + `scripts/ep34-public.mjs`: a small bundle (204 MB instead of 1.9 GB). `BridgeClean` is the same episode without captions, for the checkers.

Stills: `previews/ep34_design/` (`current_every_60_frames.jpg` is the current code; `before_after_*.jpg` were made one step earlier, before the new facades).

## Seen on the current stills, not fixed yet
1. 4.0 s and 28.0 s (feet shots, lines 1 and 12): the front man's head is cut at the top of the frame. Either frame feet only or show the whole man.
2. 10-12 s (line 4): chains cross the soldiers, and the hill behind is blown out to near white.
3. 22 s (swing to bridge): a moment of empty grass and river. Shorten the move or give it a subject.
4. 32 s (line 14, the bolt): very dark orange stone, and the bolt is hard to find. It is the turning point, so it must read at once.
5. 34 s: the splash foam sits apart from the bridge end; check it in motion.
6. 52 s (line 24): the near faces are cut at the top, and a dark post fills the bottom.
7. 54 s: a man with his back to us is in the centre.
8. 64-68 s: windows behind the platoon look oversized.
9. The bridge's dark iron is still close to black in shade.

## Not done
- The kit's checks: `flaw_scan.py` on a half-size `BridgeClean` render, camera metrics, look metrics, loudness (-14 LUFS, true peak <= -1). The old preview failed flaw_scan with 1090 events; the ones inspected were fast camera moves, not flicker. The new camera has not been scanned or watched in motion, only as stills.
- The full render.

## Commands (from `studio/`)
    npm ci
    node scripts/ep34-public.mjs
    npx remotion render src/ep34.tsx BridgeClean out/qa --public-dir=out/ep34_public --sequence --image-format=jpeg --every-nth-frame=30 --scale=0.4 --gl=swangle --concurrency=2 --muted --timeout=300000
    python3 ../tools/ep34_sheet.py out/qa out/qa.jpg 9 215 30
    npx remotion render src/ep34.tsx BridgeEpisode out/ep34_bridge.mp4 --public-dir=out/ep34_public --gl=swangle --crf=16 --concurrency=2 --timeout=300000

`--gl=angle` on a machine with a GPU, `swangle` without one (much slower; measure 10 frames first).

Without a GPU, the full render can use `.github/workflows/ep34-render.yml`, which splits it over 20 runners: set `studio/render34.txt` to `range 0 2050`, `scale 1`, `crf 16`, `tag ep34_bridge_final` and push. **Pushing that file starts the workflow and uses the account's Actions minutes, so ask the user first**, and only once the stills are right. The result lands in `studio/previews/`.
