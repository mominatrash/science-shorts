# cartoon-shorts-kit

Make vertical animated story shorts with Claude: drawn characters in a detailed 3D world with real light.
Everything is code (three.js): no Blender, no video AI, no templates that look like everybody else's.

![The harbour scene, straight from the kit](docs/harbour.jpg)

What is in it:
- **a skill** (`SKILL.md`, `references/`) that leads Claude through a whole short: idea, script, set, characters, acting, camera, sound, render, check;
- **the lit world** (`lit/`): path-traced sun and sky, mirrors in lacquer and water, houses, ship, signs in any script, and one command for each step from the still to the finished video;
- **thirteen characters** in one drawing style, eight of them Arab; a new one is a few lines of colours and clothes;
- **two scenes to start from**: the harbour by day (8.4 seconds, the yardstick) and a camp fire at night, where somebody walks in to the one who sits there, and **a quality check** that says PASS or FAIL against it;
- tools for voice timing, word-by-word subtitles, sound, and quick motion drafts in Remotion.

![The characters](docs/characters.jpg)

## What you need
| | |
|---|---|
| Claude Code | on a paid Claude plan. A whole short uses a lot of usage |
| Computer | Windows 10/11 (64 bit), Mac with Apple chip (macOS 15 or newer), or Linux (64 bit); 16 GB of memory; 5 GB of free disk |
| Node.js 20 or newer | https://nodejs.org |
| Python 3.12 or 3.13 | https://www.python.org (Windows: tick "Add to PATH") |
| ffmpeg | Windows: `winget install ffmpeg` · Mac: `brew install ffmpeg` · Linux: `apt install ffmpeg` |
| A voice | your own recording, or a voice tool you have the rights to |

## Start

### 1. Put the folder in your skills folder
Unzip the file you received. Move the folder `cartoon-shorts-kit` into your skills folder
(create the `skills` folder if it does not exist):
- Windows: `%USERPROFILE%\.claude\skills\cartoon-shorts-kit\` (type it like that in the File Explorer address bar)
- macOS and Linux: `~/.claude/skills/cartoon-shorts-kit/`

Check: the file `SKILL.md` must be directly inside `cartoon-shorts-kit`, not one folder deeper.
(The `.claude` folder is hidden: on Windows type the path above in the File Explorer address bar; on a Mac press Cmd+Shift+. in Finder.)

Or do step 1 in a terminal, with the ZIP in your Downloads folder:
- Windows (PowerShell):
  ```
  Expand-Archive "$HOME\Downloads\cartoon-shorts-kit.zip" "$HOME\Downloads"
  New-Item -ItemType Directory -Force "$HOME\.claude\skills"
  Move-Item "$HOME\Downloads\cartoon-shorts-kit" "$HOME\.claude\skills\cartoon-shorts-kit"
  ```
- macOS and Linux (if Safari already unzipped it, skip the first line):
  ```
  unzip ~/Downloads/cartoon-shorts-kit.zip -d ~/Downloads
  mkdir -p ~/.claude/skills
  mv ~/Downloads/cartoon-shorts-kit ~/.claude/skills/cartoon-shorts-kit
  ```

### 2. Make a working copy and set it up (once, about 5 minutes)
Open a terminal (Windows: **PowerShell**; Mac: **Terminal**) and paste the lines one by one.

**Windows**
```
Copy-Item -Recurse "$HOME\.claude\skills\cartoon-shorts-kit" "$HOME\my-shorts"
cd "$HOME\my-shorts\lit"
node setup.mjs
node film.mjs people
```
**macOS and Linux**
```
cp -R ~/.claude/skills/cartoon-shorts-kit ~/my-shorts
cd ~/my-shorts/lit
node setup.mjs
node film.mjs people
```
The setup downloads what it needs and ends with `ready`. If something is missing on your computer it says what, and how to get it.
The last line draws all characters into `work/people.png`: if you see them, everything works.

### 3. Your first picture and film
```
node film.mjs still
node film.mjs film --out harbour.mp4
```
The first gives `work/still/still.png`, the harbour in 4K. The second gives the film, a small copy for your phone, and a check that ends in `RESULT: PASS`.

### 4. Ask for your own
Start Claude Code **in the `my-shorts` folder** (type `claude`) and ask, in any language:
*"Use the cartoon shorts kit to make a 60-second short about ..."*
Claude stops four times for your okay: the idea, the script (then you record the voice), one still of the set, and the final video.

## How long does it take?
Measured on four processor cores without a graphics card, for the 8.4 second harbour:

| Step | Time |
|---|---|
| Still in 4K | 10-15 minutes |
| Draft of camera and movement | about 3 minutes |
| Film, 1080x1920, 30 pictures a second | about 1 hour |

A whole short of 50 seconds takes one such computer a day and a half. `lit/farm/README.md` shows how twenty GitHub machines do it in four to five hours.

More cores make it faster. `LIT_GPU=1` uses your graphics card instead; that has not been tested on every card, so compare one still first.
On Windows PowerShell: `$env:LIT_GPU=1` before the command.

## If something goes wrong
For the lit world see also `references/lit_film.md`, part 7. `npm`, `still` and `check` in this table belong to the Remotion part below.

| You see | Do this |
|---|---|
| `Python 3.12 or 3.13 is missing` | Install Python, open a new terminal, run `node setup.mjs` again. |
| `... answers 403` or `fetch failed` in the setup | Your network blocks that site. Download the file in a browser, put it in a folder, and run the setup with `LIT_ASSETS=thatfolder`. |
| The film stopped half way | Give the same command again: finished parts are kept. |
| `npm.ps1 cannot be loaded because running scripts is disabled` | Windows PowerShell: type `npm.cmd` instead of `npm` (and `npx.cmd` instead of `npx`). |
| `'node' is not recognized` / `command not found: npm` | Node.js is not installed, or the terminal was open before you installed it: install it and open a new terminal. |
| `ENOENT ... package.json` | You are not in `my-shorts`: run the `cd` line again. |
| `FAILED ... (download it by hand from ...)` in fetch-assets | Download that file by hand (table below) and run `fetch-assets` again: it skips the files you already have. |
| `npm run check` ends in `RESULT: FAIL` | Read the line marked FAIL: it names the frame and the number. In your own short, ask Claude to fix that number. |
| The first `still` seems stuck | It is downloading the browser (~125 MB). If it fails: `npx remotion browser ensure` (Windows: `npx.cmd remotion browser ensure`). |
| Yellow lines `THREE.WebGLRenderer: Texture marked for update but no image data found` | Harmless: a texture was asked for before its file finished loading. Ignore them. |
| `A delayRender() "skies and textures" was called but not cleared` or a WebGL / GPU error | The 3D scene could not use your graphics card. In `package.json`, change `--gl=angle` to `--gl=swangle` and `--concurrency=2` to `--concurrency=1` (it then draws with the processor, much slower: 30 test frames took ~65 s instead of a few seconds). |
| Claude does not use the kit | Check that `SKILL.md` is at `.claude/skills/cartoon-shorts-kit/SKILL.md` and say "use the cartoon shorts kit". |

## Quick motion drafts in Remotion (optional)
The folder also has a simpler world for drafts, with its own example: a pirate ship. You do not need it for the lit world.

![The Remotion example, frame 120 at 540x960](docs/example_still.jpg)

In the folder `my-shorts`, paste these lines one by one.

**Windows (PowerShell).** Type `npm.cmd`, not `npm`: on a new PC PowerShell blocks `npm` ("running scripts is disabled").
```
cd "$HOME\my-shorts"
npm.cmd install
npm.cmd run fetch-assets
npm.cmd run typecheck
npm.cmd run check
npm.cmd run still
```

**macOS and Linux (Terminal).**
```
cd ~/my-shorts
npm install
npm run fetch-assets
npm run typecheck
npm run check
npm run still
```

What each line does and what you should see:
| Command | What it does | What you see when it works |
|---|---|---|
| `install` | downloads the software the kit uses (~80 MB download, ~300 MB on disk, under a minute) | `added 278 packages`. Warnings about "vulnerabilities" or "install scripts" are normal: **do not** run `npm audit fix --force`, it changes the versions the kit was tested with. |
| `run fetch-assets` | downloads 6 free CC0 files from Poly Haven (~20 MB) into `public/` | six lines starting with `downloaded` |
| `run typecheck` | checks the code | two lines with the command and nothing else (= 0 errors) |
| `run check` | measures the example's camera and contacts | a list of checks and, last, `RESULT: PASS` |
| `run still` | renders one test frame. **The first time it also downloads Remotion's browser (~125 MB)**: let it finish | `out/test.png`: two cartoon sailors on a ship's deck at sea, with a caption |

Optional: `run render:test` renders the whole 10 s example at 540x960 to `out/test.mp4` (under a minute with a graphics
card), and `run studio` opens the example in your web browser, where you can scrub through it. The flicker checker for
videos is explained in `examples/pirate_ship/README.md`.

## claude.ai (no Claude Code)
Make a ZIP of the skill folder **without** `node_modules/`, `public/` and `out/`, so that `SKILL.md` sits in the folder at the
top of the ZIP. In claude.ai open **Settings → Capabilities**, turn on code execution, and under **Skills** choose
**Upload skill** (menu names can change; look for "Skills"). There Claude can write the idea, the script, the production
sheet and the code, and run the checkers; the video itself still renders on your computer with the steps above.

## Folder structure
```
cartoon-shorts-kit/
├── SKILL.md                  what Claude follows, step by step
├── references/               the rules and numbers for each step; lit_film.md first
├── lit/                      THE LIT WORLD
│   ├── setup.mjs, film.mjs   the two commands
│   ├── scenes/harbour/       the reference scene: actors, acting, set, car, camera, sound, signs, settings
│   ├── people/               the drawing, the clothes, the characters
│   ├── parts/                ground, houses, ship: to build your own places
│   ├── engine/, film/        renderer and film programs
│   └── textures/             painted textures, sign letters, list of downloads
├── checkers/                 quality_floor.py (the last gate) and checks for camera, contacts, flicker
├── audio/                    voice timing, mixing, loudness
├── kit/, examples/, scripts/ the Remotion part
├── docs/                     pictures
└── LICENSE, LICENSE-mr-omi, NOTICE.md, CHANGELOG.md
```

## Free assets of the Remotion part (CC0, downloaded, not included)
`npm run fetch-assets` downloads them from Poly Haven (https://polyhaven.com, CC0). To get them by hand, open each page,
download the size shown and save it with the name in the last column:

| Asset | Page | Size | Save as |
|---|---|---|---|
| Rough Linen (diffuse, normal GL, roughness) | https://polyhaven.com/a/rough_linen | 1k JPG | `public/tex/rough_linen_col_1k.jpg`, `rough_linen_nor_1k.jpg`, `rough_linen_rough_1k.jpg` |
| Kloppenheim 06 (Pure Sky) | https://polyhaven.com/a/kloppenheim_06_puresky | 2k HDR | `public/sky/kloppenheim_06_puresky_2k.hdr` |
| Rogland Moonlit Night | https://polyhaven.com/a/rogland_moonlit_night | 2k HDR | `public/sky/rogland_moonlit_night_2k.hdr` |
| Spruit Sunrise | https://polyhaven.com/a/spruit_sunrise | 2k HDR | `public/sky/spruit_sunrise_2k.hdr` |

## Honest limits
- **It is not a one-click video maker.** Quality comes from rounds: look, measure, fix, check.
- **The checkers warn, they do not fix**, and they cannot see taste. Look at the sheet they make.
- **Rendering takes your computer's time**: about an hour for eight seconds without a graphics card.
- The reference place is a harbour street. Another place (a room, a desert, a market) has to be built from the parts or anew; Claude does that with you.
- No voices and no music are included.
- **Give credit for the car** when it appears in what you publish: the line is in `NOTICE.md`. Real makers' cars and logos need their owner's permission.
- Stories and designs must be your own. Study a style by measuring it; do not copy anyone's frames, characters or scripts.

## Licence and credits
You may use the kit for any number of videos, also for money and for clients. You may not resell or share the kit itself: see `LICENSE`.
It started from Mr omi's free MIT skill **Claude Animated Shorts**; his licence is in `LICENSE-mr-omi`. Thank you!
All other credits are in `NOTICE.md`.
