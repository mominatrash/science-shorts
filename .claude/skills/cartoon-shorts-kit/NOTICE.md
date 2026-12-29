# Notice and credits

## Where this kit comes from
This kit started from **Claude Animated Shorts** (`claude-animated-shorts`, skill folder `cartoon-3d-short`) by **Mr omi**,
the free MIT-licensed skill from the video "How to Make Viral Animated Shorts Using Claude (Full Workflow)".
The first version of this kit was built from it, and the overall idea (three.js inside Remotion, 2D characters in a 3D world,
a skill that walks Claude through the pipeline) is his. Thank you, Mr omi.

His licence is included unchanged in [`LICENSE-mr-omi`](LICENSE-mr-omi) (MIT, Copyright (c) 2026 Mr omi).
Everything written for this kit since then is under the licence for buyers in [`LICENSE`](LICENSE)
(Copyright (c) 2026 the cartoon-shorts-kit authors). Versions 1.0 to 1.3 were given out under the MIT licence; that stays true for them.

What changed since that starting point: the character system (`kit/character/`: skeleton with IK and planted feet,
clothes on a cylinder, face shade that follows the light, staged face changes), the painted set toolkit (`kit/`),
the pirate ship example, the checkers, the audio tools and the whole lit world (`lit/`) were written from scratch afterwards.
The audio tools in `audio/` are our own and are not derived from his sound code.

## The lit world (`lit/`): what `setup.mjs` downloads (not included)
**You must credit the car's authors when it appears in what you publish.** A line for the description of your video:
> Car: "Car Concept" by Eric Chadwick / Darmstadt Graphics Group GmbH, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), changed.

| What | From | Licence |
|---|---|---|
| Car Concept (3D model; the kit takes the roof and the brand marks off and gives it its own paint and tyres) | https://github.com/KhronosGroup/glTF-Sample-Assets, Eric Chadwick / Darmstadt Graphics Group GmbH | CC BY 4.0 |
| Cobblestone Floor 01, River Small Rocks, Weathered Brown Planks (textures, 1k) | https://polyhaven.com | CC0 |
| Cairo, Lalezar, Aref Ruqaa, Rakkas (fonts, for signs and tyre lettering) | https://github.com/google/fonts | SIL Open Font Licence 1.1 |
| three.js, three-mesh-bvh, esbuild | npm | MIT |
| three-gpu-pathtracer (two small repairs are made by `setup.mjs`) | npm | MIT |
| Playwright, and the Chromium it installs | npm, Microsoft | Apache-2.0; Chromium: BSD style |
| numpy, scipy | PyPI | BSD |
| Pillow | PyPI | MIT-CMU |
| OpenCV, uharfbuzz, oidn (Intel Open Image Denoise) | PyPI | Apache-2.0 |

Objects you fetch with `lit/objects` have their own licences: keep `CREDITS.md` beside them (Poly Haven: CC0, no credit required; CC BY: the names go into the video's description).

All other textures, the sky, the houses, the ship, the characters and the sounds are made by the kit's own code.

## The Remotion part: third-party assets (not included: downloaded by `scripts/fetch_assets.mjs`)
All from **Poly Haven** (https://polyhaven.com), licence **CC0** (public domain, no attribution required; credited anyway).
The script downloads them from Poly Haven's own file server, `https://dl.polyhaven.org/file/ph-assets/`, and from nowhere else:

| Asset | Poly Haven page | Saved as |
|---|---|---|
| Rough Linen (texture: diffuse, normal GL, roughness, 1k) | https://polyhaven.com/a/rough_linen | `public/tex/rough_linen_{col,nor,rough}_1k.jpg` |
| Kloppenheim 06 (Pure Sky) (HDRI, 2k) | https://polyhaven.com/a/kloppenheim_06_puresky | `public/sky/kloppenheim_06_puresky_2k.hdr` |
| Rogland Moonlit Night (HDRI, 2k) | https://polyhaven.com/a/rogland_moonlit_night | `public/sky/rogland_moonlit_night_2k.hdr` |
| Spruit Sunrise (HDRI, 2k) | https://polyhaven.com/a/spruit_sunrise | `public/sky/spruit_sunrise_2k.hdr` |

## Software the kit uses (installed by `npm install`, not included)
- **Remotion** (https://www.remotion.dev): has its **own licence**. It is free for individuals and small companies; larger
  companies need a paid company licence. Read https://www.remotion.dev/license before you use it commercially.
- **three.js** (MIT), **React** and **React DOM** (MIT), **@react-three/fiber** (MIT), **TypeScript** (Apache-2.0), **esbuild** (MIT).
- Python tools use **numpy** and **scipy** (BSD), **Pillow** (MIT-CMU), optionally **soundfile** (BSD) and **faster-whisper** (MIT),
  and the **ffmpeg** command line (LGPL/GPL, installed by you).

## Downloaded automatically by the software above (not included)
- **Chrome Headless Shell**: on the first render Remotion downloads it once (about 125 MB on Windows) from Google's official
  Chrome for Testing server (`storage.googleapis.com/chrome-for-testing-public`) into `node_modules/.remotion/`.
  Chromium licence (BSD-style); the licence file comes inside the download (`LICENSE.headless_shell`).
- **Whisper speech model** (only if you use `audio/voice_prep.py` without your own word timings): faster-whisper downloads
  it on first use from Hugging Face (Systran's faster-whisper conversions of OpenAI Whisper, MIT).

## Optional font (not included)
- `references/sound_and_subtitles.md` suggests **Montserrat ExtraBold** for subtitles (SIL Open Font Licence, Google Fonts).
  The example does not need it: it uses the system fonts Arial Black / Arial.

## The images in the kit
The pictures in `references/quality_floor/` and `docs/` are rendered by the kit itself.
`docs/example_still.jpg` is frame 120 of the example, rendered by the kit itself. Its sky is the
Poly Haven HDRI above (CC0).

## What is NOT in the kit
- No voices, no sound effects and no music: bring your own (your voice or a voice tool you have the rights to use; a CC0 sound library).
- No frames, images or audio from any other channel. Characters, stories and designs in the example are invented.
