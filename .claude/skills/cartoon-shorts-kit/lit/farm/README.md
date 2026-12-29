# Twenty machines at once

One minute of film takes a computer with four cores a day and a half; twenty GitHub machines needed a little over four hours for 49 seconds, and 22 minutes once the light was finished and only pictures changed. Free for public repositories, paid by the minute for private ones: **ask the owner before starting it, and before making a repository public. Check first that nothing private lies in it.**

1. The film is described in one file, `takes.json`, in a folder of your repository:
   ```json
   {
     "seconds": 49.0, "fps": 30, "words": "words.json", "cards": "cards.txt", "font": "Cairo", "size": 118,
     "takes": [
       { "scene": "hall", "start": 0 },
       { "scene": "cell", "start": 20.9 },
       { "scene": "camp", "start": 44.15, "melt": 6 }
     ]
   }
   ```
   `scene` is a folder in `lit/scenes`, `start` its first second in the film. `melt`: it melts into the one before over so many pictures; without it the camera runs on or cuts. The scene must be long enough to cover the time to the next start plus that melt.
2. Copy `film.yml` to `.github/workflows/` and write your paths and branch at its top.
3. Write `go.txt` beside `takes.json` and push it: that starts the run. One line each:
   - `machines 20`: how many at once (20 is what a free account gets);
   - `do light` or `do frames`: only this part;
   - `from 123456789`: take plan and light from that earlier run. **After a change of acting, faces or things in hands this saves the hours of light**: `do frames` with `from`;
   - `frames 600-700` or `frames 460-565,600-700`: only these pictures of the film.
4. The run leaves an artifact `film` with `picture.mp4` (subtitles in, no sound) and contact sheets.
5. Put the sound under it and run both checkers on the result.

Try a short run first (`frames 0-19`). A machine that fails can be started again alone. Artifacts are kept for two to five days.

What has been tried: a 49 second film of six scenes was rendered this way with a workflow made for that film. `film.yml` is the same workflow with the names taken out; sharing and joining were tested on small examples, the file itself has not yet run in this general form. So start with the short run.
