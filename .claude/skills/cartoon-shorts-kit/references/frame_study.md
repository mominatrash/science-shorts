# Frame study: what makes a film feel expensive

Purpose: the rules for camera rhythm, acting, colour and showing an idea that came out of looking at **every single picture** of a model film (65 s, 1955 pictures) and then rebuilding one of our own scenes until the numbers met. Read it before you plan the camera and the acting. Where an older rule in another file says something else, this one wins.

f = one picture at 30 a second. Speeds are % of the picture's width per second (`checkers/camera_rhythm.py` measures them).

## 1. The numbers
Our film was already sharp, well lit and full of detail, and still felt cheaper. The difference was here:

| | model film | our film before | aim |
|---|---|---|---|
| camera speed, median | 30 | 12 | 18-45 |
| calm (below 14), share of the time | 33 % | 54 % | 20-45 % |
| speed inside a calm stretch | 5-6 | 2-3 | 4-10 |
| one calm stretch | 23 f | 41 f | 14-40 f |
| fast moves a minute | 26 | 15 | 18-32 |
| one fast move | 13 f up, 15 f to settle | 11 up, 12 down | up 7-18, down 10-26 |
| sharpness in a fast move against a calm one | 0.97 | 0.2 | no motion blur |
| mean brightness (0-255) | 121 | 95 | 90-140, a night 55-100 |
| strong colour, share of the picture | 27 % | 12 % | 5-30 %, by night too |
| dark, share of the picture | 2 % | 6 % | below 8 %, a night below 50 % |
| joins | 8-11 f, both pictures moving | 6 f | 9 f |

`python checkers/camera_rhythm.py VIDEO` prints this table for any film. Run it on the quick draft already: rhythm costs minutes there and hours later. `--night` puts the goals of a night beside it.

**The model film's colours are no target.** It plays by day, in one bright place. We pushed a night up to its numbers, with a violet sky, violet shade and more light: 60-80 % of the picture became strong colour, and it hurt the eye beside our own calm 10 %. Take the model's rhythm and clarity (outlines, white heads, no blur) and keep the colours of the place.

**Judge colour on real pictures, not on the draft.** Plain light has no glow: a scene full of lava or fire is calm in the draft and far too strong in the final light. So, before all pictures are made: eight to twelve pictures in the final light (`film --frames 20,145,300`, on the farm `do frames` with `frames 20,145,300`), two or three per scene, beside the harbour or the last film; `colours()` in `camera_rhythm.py` gives brightness, dark and strong share. Exposure, `expose`, `haze`, `air`, `deep` and `look` belong to the picture, not to the light: changing them costs minutes, the light stays. What calmed our day: exposure 1.1 to 0.85 (0.72 where lava fills the picture), haze from 60 m on and thinner, `air.most` 0.13 to 0.05, a deeper sea, `look.mid` 1.14 to 1.08. By night a wide shot from above is darker than the faces before and after it: `expose: [[20, 0], [38, 0.45], [80, 0.45], [98, 0.1]]`.

## 2. Camera
1. **Rush, settle, creep.** It sets off softly, is quick in the middle, takes longer to stop than to start, and then goes on by itself, slowly, for 20-40 f while somebody acts or something is explained. Then the next rush.
2. **It never stands and it never shakes.** The commonest fault after "too slow" is a calm part that is dead: a creep of 0.02-0.1 m a second is not seen, and from the air even 2 m a second is not. The measure is the distance: **every second about 7 % of the way to what it looks at, sideways,** so that near and far shift against each other (0.2 m at 3 m, 3.5 m at 50 m). `drift: 1` or `-1` in `tour()` does exactly that; 0.5 where something is explained. Only something heavy shakes the picture (a train, a falling block): one picture out, 6-8 back.
3. **No motion blur** (`film.shutter: 0`). At full speed every stone is sharp. That is most of the "clean" impression.
4. **One move, one reason:** round a person (60-100° in about 30 f), after a thing that falls or rolls, down to a detail, or back from a detail to show who is there. Pulling back from a detail is how people are introduced.
5. **The next goal is in the picture already,** small and far away, before the camera goes there. Going round a person turns the background from shade to sun: a new picture without a cut.
6. **Whoever is left goes out past the lens,** large at the edge. That gives depth.
7. **The explanation is the calmest place of the film:** up to 85 f almost still, one thing moving.
8. **Joins** are dissolves of 9 f and the camera runs on in both pictures while they mix: each take needs 9 f more than its text.

```js
import { round, tour } from '../../film/tour.mjs';
export const KEYS = tour([
  { ...round([2, 1], 88, 2.8, 1.3, 0.1, 1.3), fov: 54, drift: 1 }, // on him
  { at: 1.6, in: 1.0, about: [2, 1], ...round([2, 1], 150, 3.4, 1.1, -0.3, 1.2), fov: 56, drift: -1 }, // round him to the wall behind
], LEN);
export const FEEL = { tension: 1, hand: 0, crane: true };
```
`in` is 0.8-1.2 s for a move in a place, 1.5-2 s for a flight. Place the moves on the words: the rush ends 2-4 f before the word whose thing it shows.

## 3. Acting
1. **One at a time.** Somebody moves, the others hold still. Two in one picture are opposites: one rages, one is bored.
2. **The body moves, then holds.** Up or down in 5-8 f, then the pose stays 8-25 f with a lean of a few pixels.
3. **A face changes in one picture, on the word.** Round eyes for surprise, half lids for boredom, arcs for bliss. A blink is 2 f. While a pose is held only eyes and brows go on.
4. **They speak their lines.** Quoted or acted lines move the mouth: five shapes of 1-3 f. `speech(words, from, to)` in `lit/people/speak.ts` takes them from the word times of the voice; eyes and brows stay with `beats()`. Listeners keep theirs shut.
5. **A blow:** 5 f up, 8 f held at the top, 2-3 f down, sparks for 12-14 f, reactions start on contact. **Fright:** calm, half open, round eyes and arms up in 3 f, then held to the end.
6. **A turn of the head** is three drawings: front, side, other side.
7. **What is loose comes later:** hat, scarf, paper, cane. A hat that flies off turns 15-20° a picture.
8. **Limbs stay as the kit draws them:** thin. The bolder look makes the outline and the head stronger, never arms, legs or feet.

## 4. Showing the idea
1. **The sentence happens, literally, on the object.** "Six floors high" is a house with numbered floors and the lava above the roof. "For months" is a calendar that loses its leaves. "The pressure sank" is a hose that goes limp. No arrows, no labels, no diagram.
2. **Science is colour on the thing itself.** Heat runs from yellow over orange and dark red to grey where it cools; cold goes the other way. The colour moves while the voice explains.
3. **The proof falls into place on its word,** in about 3 f, with one glint.
4. **A size needs somebody beside it,** and a time needs a thing that shows it: calendar, shadow, beard, snow.
5. Signs in the set carry names and jokes.
Go through the script once and write for every sentence: *which thing in the picture does this?* A sentence without an answer gets a prop before it gets a camera move.

## 5. Picture
1. **Two to four large clean fields of colour. Only one is strong,** the one the story is about (fire, lava, the hero object); sky, ground and sea are calm beside it. One small thing may have the opposite colour (a blue bucket before an orange wall). If the sky is the strongest colour, nobody looks at the people.
2. **What is far fades into the sky's own soft blue,** a night into dark navy. Shade leans a little to navy (`look.shade` strength about 0.2), never to violet, never black, never brown.
3. **Where people stand the picture is calm.** Detail sits in the ground and at the edges.
4. **The heads are the whitest thing** in the picture, with a shade on one side.
5. Glowing things light what is beside them.
6. **An explosion:** 1 f white, 3 f almost white, 4 f yellow to orange, then brown smoke while the camera pulls back. The film ends about 10 f after its last word.

The kit does this with a look: `node film.mjs new --scene mine --look day` (or `night`) puts `lit/looks/day.json` over the copied scene. What each key does is in `lit_film.md` 3c. A scene without these keys keeps the look of the harbour, pixel for pixel.

## 6. What went wrong while we built it
| Seen | Cause | Do this |
|---|---|---|
| Steam before the water arrives | jet and steam started together | time of flight = way / speed of the water; the steam starts then, the rock darkens 4-6 f later |
| Steam or spray over the face of the one who speaks | the pane lies in his depth | `deep(C, him) - 0.1`: behind him while he explains |
| Something put away is still seen from the air | it was hidden just under the ground | down to y = -20, and only while no camera sees the place |
| People at the edge of the quay stand in the air | the group was laid out round a point | write the edges of the ground down and keep 0.4 m from them |
| Feet in glowing rock | the cooled patch ended before them | `lava.cool` reaches 0.5 m past the feet, and no farther: behind them it must glow, or they stand before dead rock |
| The picture hurts the eye, nobody finds the people | sky, sea, shade and distance are all strong colours | measure: strong colour below 30 %; calm the sky, the haze and `look.shade`, never the fire or the clothes |
| A sign loses its first letters | the camera was aimed at the person beside it | look at the first and last picture of every calm part: signs whole or out |
| Plain drafts look dead, or a glow is missing in them | they know no lamps, no glow and no shade | `film.mjs preview` for rhythm and staging; colours are judged on two pictures of every take in the final light |
| Two people talk and both move | each was animated alone | whoever listens gets one pose, one face, one blink |
| A calm part looks frozen although a creep is set | the creep goes straight in, or is under 5 % of the distance a second | section 2, rule 2; measure it |

## 7. How to study a film
`python checkers/camera_rhythm.py VIDEO --sheets folder --csv frames.csv` writes every picture, numbered, 24 to a sheet. Look at all of them, in order, and write down with picture numbers: when does the camera set off and stop, who moves, when does a face change, how many pictures has each effect, what shows the idea. Then put your own film beside it, the same way. Keep the numbers and the rules, never the pictures: other people's shots, characters, words and sounds are not copied.

## 8. Ten questions before the long render
1. Does `camera_rhythm.py` say nothing you cannot explain?
2. Is there a goal in sight before every rush?
3. Does the camera still move, visibly, in every calm part?
4. Does only one person move at a time?
5. Does every face change on its word, in one picture?
6. Do the lips move whenever somebody says his own line, and only then?
7. Has every sentence its thing in the picture?
8. One strong field of colour only, and is it what the story is about? Put the picture beside the harbour's: is it as calm for the eye?
9. Are the heads the whitest thing, and does nothing lie over a speaking face?
10. Does each join run on for 9 f on both sides?
