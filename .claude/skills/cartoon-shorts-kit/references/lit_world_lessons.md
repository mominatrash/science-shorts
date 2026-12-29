# Heads, faces, light and scale: the numbers

Purpose: what works in the lit world, what does not, and the numbers behind it. Add to this file as soon as something new is learned, in the same turn. The drawing is in `lit/people/`.
D = width of the head skin.

## 1. Head outline (never a circle, never a random wobble)
Origin at the widest row (eye level). Radius in half-widths, every 15° clockwise from the right cheek:

`1.0 .995 .99 .985 .972 .958 .968 1.015 1.035 1.006 .978 .982 1.0 .975 .943 .918 .898 .882 .873 .882 .912 .955 .987 1.0`

- Widest at the eyes, low crown (0.44 D above them), chin 0.5 D below and 0.08 D off the middle, heavy jaw on one side. Every character has this same outline; tilt each head by 3-6°.
- Ink ring in D at the same angles: `.034 .044 .054 .064 .072 .079 .080 .071 .059 .049 .042 .036 .031 .028 .027 .028 .028 .028 .028 .027 .027 .027 .028 .030`: thin on the crown, three times thicker under the chin. Colour #211822.
- A thin cream line outside the ink on the sun's side.

## 2. Features
| Part | Numbers (D) |
|---|---|
| Lids | on the widest row; 0.20 long, 0.027 thick, straight; centres ±0.13 |
| Pupil under the lid | half an ellipse, 0.093 wide, 0.11 tall, no white spot |
| Ring eyes | radius 0.112, line 0.028, pupil 0.034, centres ±0.142 |
| Laughing eyes | arcs 0.16 wide, 0.08 tall, line 0.033 |
| Brows | cut slabs 0.17 long, 0.036-0.045 thick; 0.12 above the lids at rest, up to 0.19; one always higher |
| Mouth | 0.22-0.23 below the lids; smirk 0.11, flat line 0.26, tooth grid = rounded rectangle 0.225 x 0.14 with 5 columns and 2 rows |
| Nose | none |

## 3. Caps and hair
- **A cap is never wider than the head** (only a brim is, 1.15 D). Lower edge 0.17-0.36 D above the lids, so the forehead stays free. Bigger and lower caps make the face long and narrow.
- Under a cap: one small lock at the back, inside the outline. Never thick side hair on both sides.
- Hair cap: facets, a short dark parting, long strands in two tones, ends at the widest row.

## 4. Colour and shade of a face
- By neutral day: skin (251,246,240); at the edge (231,217,230), a soft lilac ring about 0.13 D wide, stronger under the chin and away from the sun, almost nothing on the lit side.
- **The face takes the light of its place.** Sunset or a yellow lamp: cream to peach, median (235,185,126) at the darkest and (251,209,144) at the brightest. Behind glass: blue-grey. A face that keeps its daylight white in warm light looks pasted on.
- How: the card gets a relief (normal map) blown up from its own outline, so sun, sky and the ground's bounce reach their own side of the face. Keep self-light (emission) ≤ 0.1, tinted like the sun. Do not paint the original colours back over the render.

## 5. Light of a scene
- Faces are the brightest thing. Ground stays in the middle: lit (224,190,135), shaded (167,133,106). A ground as bright as the faces is a big fault.
- Never flat sun everywhere. Put something outside the frame that shades the foreground and leaves the sun on the people. Low, warm sun (25-30°) gives long shadows and ties car, houses and faces together.
- Not garish: top of the sky near (66,113,199), never R = 0. Mean saturation about 0.41-0.44, median brightness 0.36-0.53.
- Tone curve: keep colours as they are up to about 0.76 and roll off only the highlights. A film curve (ACES) made everything grey.

## 6. Scale of people and cars
- The driver's head is 0.21-0.24 of the car's width . A person beside a low sports car is about 1.4 times as tall as the car, 1.7 m against 1.2 m. People at 0.30 and 2.2 m make the car look like a toy.
- When the story is about an object, make it big with the camera (it fills about 0.8 of the frame's width), not by changing its true size.

## 7. A real object in the world
- Never paste a photo of the object: it floats. Put the model in the scene and light both with the same sun and sky.
- It must sink a few millimetres, tyres flatten, and a dark shadow joins it to the ground. A dark puddle right under the front reads as a detached shadow: move it away.
- Ground: real stones as geometry with their own texture, joints with sand, puddles only where the stones dip.

## 7b. Camera: a frame from a film, not a product photo
- Wrong: car turned 31° to the street, seen from 9 m at 0.8 m height, everyone in a row. Its lines ran to another point than the houses', so it reads as a cut-out.
- Right: the car runs along the street (turned 8-10° at most), so car, kerb and houses share one vanishing point. Camera 4 m from the nose, 1.65 m high, looking slightly down, vertical field 62°, tilted 2°.
- People stand at different depths round the car, each one free of the others, feet visible; nobody hidden behind the driver.
- The sun comes from beside the camera (50° off the view), so front and flank are both lit and the shadow falls to the other side.
- Lay it out first with sticks and a box before you render.

## 7c. Shop signs, water, glare on faces
- A printed text texture on a wall reads as a sticker. Build signs: framed board, raised letters from the font's outlines, swan-neck lamps above, and round boards on brackets with one raised icon (loaf, scissors, fish, anchor). From down the street the icon is read before the word.
- Arabic letters seen from the side look piled up: stretch the word with kashidas and by 1.45, use a heavy face (Lalezar); thin calligraphic faces break up at a distance. Fully metallic gold turns black where it mirrors dark: metalness .45, a touch of emission.
- A puddle shows only if its water stands above the stones: deepen the hollow (.045-.052 m) and put one where the camera looks at it flat, so it mirrors houses and sky.
- One white face can glare while the others are fine, because it faces the sun: tint that card (`dim` .86), leave the light alone.

## 7d. Moving pictures of a path-traced world
- Do not trace every frame. Measured here (4 CPU cores, no graphics card): 34-43 s a frame at 1080x1920, so 8 s of film take hours and a full short most of a day.
- The street, the car and the sun do not move, so their light is worked out once from a few cameras along the path ("light plates") and looked up by every frame through the depth of each point (`lit/film/light.py`).
- Only what depends on the viewer is done per frame: the lacquer's mirror and the water's mirror (looked up in probes standing beside them), the people, their shadows and their reflections, birds, sky.
- For that, trace the plates with the paint's clear coat off and the water sheet hidden, and lay both mirrors on afterwards. Denoising a two-sample mirror smears it.
- People take their light from the finished still: fit a smooth light plus the sun to the pixels of each card (5 % error), then light every drawn frame with it.
- The colour of cast shadows comes from the plates too (shaded over lit stones). Guessed ambient light made them blue.
- SwiftShader draws with one thread unless told otherwise: `SWIFTSHADER_THREADS=4` made the still 2.5 times faster.
- A loop of `renderSample()` inside one `page.evaluate` never lets the browser finish compiling; call it once per `evaluate`.
- Two renders at once run out of memory (16 GB) and the kernel kills one.
- Camera: always moving, crashing in on faces and back out, a new expression on every close-up (change it on one frame, then hold), pull-outs faster than push-ins.

## 8. How to compare
1. Choose reference stills with the same weather, hour and materials.
2. Put them beside ours, then measure the same places in both (ground in sun and shade, face, top and bottom of the sky, percentiles, saturation).
3. Correct the light first, the grade last. Check a crop at final resolution.

## 9. Faults of the path-traced render (symptom, cause, fix)
| Symptom | Cause | Fix |
|---|---|---|
| Everything with a texture is black, plain metal is fine | the texture array went over the browser's 2 GB limit (about 90 layers at 2048) and the error message was filtered out of the log | lower `textures`; the renderer stops on that message |
| The car looks blurred | it was judged on a 540x960 preview, where the car is 420 px wide | judge the car on a crop at final size  |
| The car's red looks washed out | light base colour under a strong sun, sky haze mirrored in the lacquer | darker base (.27, .0016, .0024), metalness .62 |
| Foreground shade is black-blue | a solid wall blocks the sun | let part of the sun through (leaf shade, opacity .55); aim for warm middle tones |
| Heavy noise, light differs between short runs | after `reset()` the stratified sampler hands out its cells in order | shuffle on reset (`index = l` in `StratifiedSampler.js`), `strata: 2` with 16 or 32 samples |

## 10. What pleases
- A scene should be rich: much camera movement, zooms onto faces and back, different expressions, everybody busy. Film quality must equal the still's.
- Light has to look real and never garish. People take the colour of what is around them (sunset, yellow lamp).
- No glare, but do not darken the whole picture for it: bring down only the areas above about 0.36 linear (sails, horizon, sunlit stone), keep their detail, and give faces half of that correction (`lit/film/grade.py`). Target: 95th percentile of brightness about 0.82-0.90.
- A better world must not cost sharpness of the hero object: check it on its own crop every time.
- Someone standing beside an object is fully visible beside it, legs included, not cut by it.

## 11. What the first moving scene taught (8.4 s, 252 frames, 1080x1920)
- Measured on 4 CPU cores: a light plate 30-55 s (22 of them), the raster pass 3-4 s a frame, composing 8-11 s a frame on one core with two to four frames at once. Tracing every frame took 43 s each.
- Beside the still, a frame is nearly the same picture: same light, same reflections, same sharpness.
- Mirrors belong to the car alone. The sign boards share the lacquer material, and a second mirror washed them out and streaked them. Limit it to the car's box.
- Clean the car's mirror before laying it on: remove single outliers, and soften it where the surface curves strongly. Fade it where little light arrives (inside the grille), or the sky shines there.
- Every place the camera shows needs a plate that saw it. Read the `unseen` number of test frames; above 3 % add a plate at that frame before composing the rest.
- Lamps mirrored in water look like white shards. Cap the water's mirror.
- The raster pass does not need the path tracer. Leaving it out saves about 6 GB and a minute of start. Browser and composers share the memory.
- Order that saves time: motion draft (seconds), six test frames spread over the scene, then all frames.

## 12. Indoors (the prison hall, first scene inside a building)
- The method stays the same: sun and painted sky, no lamps as main light. The hall has a skylight in view and is open behind the camera, so the sun reaches faces and floor.
- Sun 42° high and 34° off the view; bars standing in the opening lay a striped shadow on the foreground.
- `skylight` 3.1 instead of 1.25: with less, the roof and the back of the hall were nearly black (median brightness 0.26).
- Bare wood everywhere makes the picture brown. Paint posts, walls and doors (cream, teal, red) and leave only floor and beams bare.
- People in one row hide each other. Stand them at different depths, lift one on a box, and let every face be free.
- Steel cuffs drawn as rings read as goggles; a band across the wrist reads at once.
- Small round things near the camera need 60 or more segments: the outline shows corners at 4K.
- Look at the staging first in plain light (seconds), then trace a small picture, then single details at final size, and only then the 4K still.

## Feet, boots and walking

- A foot is the leg's own thin stroke, softly bent at the ankle and laid flat on the floor: no cap, no sole, no thicker end, never running down the picture (that is tiptoe). It is about three strokes long, from the side a touch shorter. Facing the viewer each foot is turned out a little to its own side; turned, both point where the body does. Leave `turnR` and `turnL` out of a pose and `facing()` does this. Walking, both point where he goes.
- The ankle stands above the floor (`ankle()` in `people/feet.ts`). A foot drawn at height 0 loses its lower half in the floor and looks like a thin line.
- `boots: BLACK_BOOTS` or `BROWN_BOOTS` in a `Who` dresses him in leather boots; the shaft follows the shin, the sole follows the foot. A prisoner, a child on a beach: leave it out.
- Walking, sitting down and getting up come from `people/moves.ts` (`along`, `stride`, `sit`, `seated`). The phase of a step comes from the distance walked, so feet do not slide; the heel leaves the floor before the toes.
- `act()` returns `at` for whoever leaves his place and `flip` when he turns round; light and shade then follow him.

## 13. What the first full story taught (49 s, six scenes, 1470 pictures)

### Movement
- **Every step covers ground.** Speed divided by step length gives the rhythm, never the other way round. A run at 4.2 m/s has a step every 0.35 s; a calm walk is 1.1-1.4 m/s. Speed stays even; only the first and last step differ.
- The foot that carries stands still on the floor, also in perspective when somebody comes toward the camera. The heel leaves first, the toes last.
- A runner's elbows stay below his shoulders: the upper arm hangs and swings, the forearm keeps a right angle. `stride()` does this; whoever poses a running arm by hand sets `elbowR` / `elbowL` as well, or the arm folds outward up to the shoulder.
- Boots are small, smooth and clearly drawn; bare feet are the leg's stroke with a round toe. Ask before anybody wears shoes: plain feet are the rule; a prisoner does not.
- Nobody only stands. In every scene somebody walks, sits down, gets up, turns or hands something over, and the others answer.
- Things obey weight: falling takes `fallTime(height)`; what is thrown flies in an arc; what is hit moves after the blow, not before.
- People and rooms have one scale: a door is 1.15-1.25 times as tall as a person, a cell 2 to 3 m wide.

### Camera and motion blur
- **Rhythm, not speed.** A camera that is fast all the time and one that glides slowly all the time fail in the same way: nothing is stressed. Measured in the reference channel: half of the time below 27 % of the width a second, but peaks of 100 to 150 % inside nearly every shot. So: rush in, settle, creep while a face or a gag is read, rush on.
- One phase of a move lasts about 0.9 s (0.5 to 1.4) and flows into the next. A key where it arrives, a second key 0.3 to 0.5 s later only a few centimetres on: that is the creep. `FEEL = { tension: 0.6 }` fits; `tension: 1` runs through the keys evenly and takes the life out of it.
- Moves are compound: nearer, aside and a tilt of the horizon of 3 to 8 degrees together, the tilt changing sides from key to key.
- **No hand shake.** The life of a shot comes from the way the camera goes, never from a tremor laid over it: `human` stays 0 and in a long take `hand: 0` too. Ten Shorts of the reference channel, measured frame by frame: the camera nearly always moves, but smoothly; no tremor in any. A viewer sees it after a few seconds ("why does the camera shake all the time?"). A shake belongs to a bang: `KICKS`, one to three in a film, gone after a third of a second.
- A wide lens near the people: `fov` 74 to 90 at 1.5 to 3 m, a little below their eyes. Under 70 only on purpose. Something large in the foreground, cut by the edge.
- **Never a picture without a person who does something.** An empty room, street or hill is dead time. The first picture already shows someone in the middle of something.
- Give each person his own second. Three gags at once cover one another; one who runs out of the picture and uncovers the next is a cut without a cut (`act()` ways that cross the camera's way).
- A take leaves its last picture while still moving, and the next begins in motion; the dissolve lies on the move.
- **With people who run: from three quarters.** Go along with them, before them and to one side, 30 to 50 degrees off their way, 2 to 3 m away, a little slower than they are. The legs then swing across the picture and the ground goes by behind them. Straight before them a run shows next to nothing; do not help by drawing the legs from the side.
- **Legs go where the body goes.** `stride` draws the legs from the true angle between his way and the camera. Side-on legs under somebody who comes towards us read as a crab, sliding sideways. If a run looks weak, move the camera, never the legs.
- Hands that lead (a lantern, the ringing clock) are on the side he runs to; who is pulled along hangs on the other one.
- One who walks against the stream of those who flee is the clearest contrast there is.

### Camera moves that put the viewer into the event

**First the way, then the effect.** A take is one long shot with one way: it goes somewhere, slows down, and stays there while the thing happens. Five such moves in eight seconds were turned down as random, however good each was. What worked instead: 4 to 6 s to a take, two takes in the first 9 s, the camera never turning back, tension 0.95, its speed falling to nearly nothing for the last second and a half, so that the people have the picture. Put the event before the resting camera, not the camera after the event.

Of the moves below at most one in a take, and none in most of them. A zoom counts only after something wider.

- **Run with him** (`FEEL.tread`): the picture drops at every footfall and leans from foot to foot. Take the second of a footfall and the length of a step from `node film/pace.mjs <scene>`, or the shake fights the legs. Size 0.03 is felt, 0.06 shakes.
- **Feet, then face**: beside the feet for 0.4 s, lens 55 to 60, something under them that answers (`splash` in the volcano takes, on the exact footfall), then up in 0.2 s into his face, lens 50 to 54, and stay with it for 0.3 s. Keep the eye 0.3 m above the ground: with the tread and the hand it dips, and below the ground the picture goes black.
- **Snap into the eyes**: thrown back 3 or 4 frames before, then 4 frames in, on the frame when his face changes. Aim at one face: between two people both are cut off.
- **Vertigo** (`vertigo(key, second, lens)` with `FEEL.hold`): the eye goes back while the lens gets long; they keep their size and what stands behind them swells. It needs something big behind them and 0.4 s.
- **Down at the ground** as something runs towards us along it. Whatever is drawn on the ground must reach nearer than the lower edge of the picture.
- After every change of the camera run `clash` again: hands that hold each other and all that is staged from the eye move with it.

### Heads and faces whole, from every side

- Before any take is shown: `node film.mjs heads --scene x`, and look at every head. The first row of each person turns him from side to side, the second shows him at the moments of the take where he is turned or bent most.
- A head is a full round from every side. With the face gone over to one side, the other side is the back of his head: hair, never an empty white cheek. `firm: true` gives that (`nape`, the beard and the hairline go round with the face).
- Eyes, mouth and moustache stay on the skin: not on the beard, not over the edge.
- A sweat drop sits on the forehead; when that is out of sight the drops fly off behind him.
- A cap that flies off uncovers hair on both sides.
- In a close-up aim at the face, so that neither chin nor eyes are cut while the camera rests on it.

### Acting
- **From pose to pose, never a loop.** `acts(P, t, [[second, pose, how long], …])` in people/play.ts: into a strong pose in 2 to 5 frames, hold it for 7 to 14, on to the next. The hands follow a frame after the body, the head after them. Whoever only sways and blinks reads as a machine.
- A fright is one frame: round eyes, open mouth, cap up (`hat.up`), both hands up beside the head with the elbows low (a U, never wings: `physics.md`), then he comes down and trembles (`shiver`). Before it he sinks for two frames.
- Everybody has his own way of doing the same thing. In a flight one carries his ringing alarm clock, one has her boy by the hand, who enjoys it all, and one does not run at all and drinks his coffee: he is the joke. Nobody runs in step (`way + 0.67 * i`).
- **How quick legs may be.** The reference channel's walk has 10.6 frames to a step (30 fps); a run has 7 to 10. Five frames to a step is a sewing machine, not a person. The speed of the body decides it: a step of `flee` is 1 m (for `s: 1`), so he runs 3.3 to 3.8 m/s and not more. Is the way too long for the time? Shorten the way; the camera makes the speed. `film.mjs acting` prints the frames to a step for everybody and marks who is too quick.
- `gait: 'flee'` is the run to use: push off, the heel folds up behind, the knee comes through, the shin reaches out, a moment in the air. Give the way as a `Run` (even speed); a `Way` of many points brakes at every point.
- What shakes on a runner shakes with his steps (`cycle(way, k, gait)`): once in two steps for head and cape, once a step for what he carries. A sine by the clock beside it looks loose. One arm is busy (a lantern, his hat), the other works with the legs; both arms up only for a moment.
- **The head is never a sheet of paper.** A card that keeps its own direction shows its edge when the camera comes from the side. Cards always turn to the camera; `faces(P, way, eye, at)` turns the face instead: eyes, moustache and hairline slide round, more hair shows on the far side, the round of the head stays.
- **Legs like noodles** came from legs longer than the way to the floor: the rest became a bow. `firm: true` in a cast member (people/draw.ts) gives straight legs with one clear knee; set it for every new cast. Who stands with bent knees: `kneeR` > 0 and `kneeL` < 0, or his knees cross.
- Loose cloth sells speed: `behind` (cape), `wear` (scarf) with `pose.wind`; ruffled hair with `hat.flop`.
- No cap that belongs to a feast (a red pointed one reads as Santa Claus).
- Fire in the background: its glow in the air (`curtain`, `air`) is weak when the fire is near, or the whole night turns red.
- What lies on the ground and runs under people needs two cards, one behind them and one before them, and one more between two people who stand at different depths (`rift` with `near` and `far` in the volcano takes).
- `"shutter": 0.4` in scene.json (`film`) gives real motion blur (0.5 already smears faces that tremble): the camera's over the world, by depth (`film/blur.py`), and each person's own, in his drawing (`film/actors.js`). The foot on the ground stays sharp. 0 or nothing: all sharp. What lies flat on the ground (a crack) takes `flat: true` in actors.ts.
- In `glows()` and `act()` take the camera's place between two pictures too, not the nearest one, or cards that follow the camera jump inside the blur.

### Story in pictures
- Nearly every sentence gets its own picture, and most of the pictures come from one running shot: the camera travels to the next thing. Cut only when place or time changes.
- Leave out a scene whose only purpose is a word. Give the last scenes the same time as the first; two short ones at the end feel rushed.
- The arrest, the escape, the discovery: there camera and people move most.

### Light and matter
- `haze.colour` in scene.json belongs to the hour: a day's pale haze over a night scene leaves a white band on the horizon and greys the hills. At night take a dark blue, about [0.1, 0.14, 0.3].
- What makes a face look costly: cream skin, a warm light from one side, a cool shade on the other, and a frame that comes close. In the night scenes faces came out flat and grey until `portrait` was set (scene.json). At least once in every take a face fills a third of the picture's height.
- A draft in plain light looks poor beside a finished film. Show one or two pictures in the final light with it.
- Faces are lit by the place: warm by the fire, blue under the moon, dim in the cell. Never glaring.
- A warm look indoors is fine. It comes from sun, skylight and lamps, never from a filter over the picture. For a warm picture these worked: sun 1.3, skylight 5, exposure 1.15, soft lamps (.25, .3, .42), strong flames.
- Eyes get used to it: going from a dark cell into daylight, let `expose` follow over 10 to 20 pictures.
- A flame needs two lights at different heights, flickering apart, and light on faces, clothes and ground.
- Soup has a surface that moves, pieces in it, a rim that shines, and steam. Drops stretch while falling and leave a wet spot. Salt is small cubes, not dots.
- Rust grows: a map for where, and a size over time. It comes a little further each time the story returns to it.
- Snow close to the lens is soft and rare; hard white dots read as noise.

- Compare every new set with the approved harbour, side by side at full size, before its takes are animated. What a poor set lacks is always the same: a ground with grain (chippings, mended patches, cracks, drifts of snow at the kerb), walls with boards instead of plain paint, corner boards, icicles, a lamp by the door.
- Water that shows a fire: keep the eye low (1 to 2 m over it). From high up the sea is only dark.

### The flight into the sky and back (one shot)
- For a sentence that explains or sums up: close to the people, up until the whole place lies below, rest there for half a second, down again to one face. About 1.3 s up, 1.1 s down. `FEEL = { crane: true }` keeps the way from swinging past its keys.
- It needs a whole place, not a street: shore, rows of plain houses with some lit windows, streets, lamps, other boats (example: `isle.js` of the volcano story). Coarse ground (2.4 m) and houses of boxes are enough from 60 m up.
- Something must have changed when the camera is down again (all have left, one stayed): that is the point of the flight.
- What moves below runs many times faster than in life, hours pass up there; give everything its own lane, so that nothing meets.

### People and boats
- A jump: run up to one fixed point, 0.4 s in the air, knees give on landing, then a step aside to make room for the next one. The last one jumps over the widening gap.
- One who has time among all who hurry makes the picture: give him the last look.

### Letters
- Signs and numbers in the script of the place where the story happens; digits Latin (1, 2, 3).
- Subtitles in Cairo, two words at a time (three short ones), in the middle, size 118 and outline 5.5 at 1080 wide.
- The cover shows a strong picture of the film and a title that makes curious. **It never gives the idea away**, and neither does the first sentence.
