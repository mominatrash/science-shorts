# A rich world, and every object like the hero

Purpose: the world must look full, rich and real in **every** picture of the film, also the small things, also from far above. An empty or cheap place was the owner's most frequent complaint; read this before you build a set, and tick the two lists at the end before any render.

## 1. Every object as if it were the most important one
The measure is the reference car: it can be looked at from anywhere, close up, and holds. The same goes for a bucket.
- **Form:** no bare boxes or cylinders. Edges are rounded or chamfered (light catches on them), parts are joined by something you can see (bolts, hinges, straps, seams, nails), plates have thickness.
- **Matter:** paint, wood, brass, zinc, rope, glass each have their own material: colour variation, roughness, relief. `parts/worn.js` makes painted metal with chips down to primer and rust, runs, dust and scratches.
- **Age:** what is used looks used: worn edges, dirt low down, soot, wet spots. Not everywhere the same.
- **Life:** something on it says somebody uses it: a cloth over the rail, a mug, a number painted by hand.
- **Place:** it touches the ground (dark contact, sunk a few millimetres), and nothing goes through it.
- Things that are hard to build exist ready-made: `lit/objects/README.md`. Clean models for heroes; scans only from 5 m on, they melt when they come close.

## 2. A town that is not cheap
| Layer | What is in it |
|---|---|
| Under foot | the ground has at least three matters (road, pavement, gravel or grass), wear, puddles or snow remains, small stones, never one plain surface larger than about 3 m |
| Near (to 6 m) | things at hand height and on the ground, in groups of 3-7, of different size: crates, barrels, nets, tools, bicycles, planters |
| Middle (6-40 m) | at least **six kinds of house**, differing in form, not only in colour: gable to the street, long side to the street, tower or bay, flat roof, shed, barn, shop with window and sign. Porches, stairs, chimneys, gutters, aerials, washing lines, sheds, fences, parked cars |
| Between houses | wires, garlands, lamps, signs, paths to the doors |
| Far (40-300 m) | church, school, factory, radio mast, farms, roads that lead somewhere, hills with their own rock and snow, other islands, birds |
| Moving | smoke from chimneys, boats, water, flags, people at their work |

- Colours: 6-8 house colours that go together, roofs in 3-4, one strong accent every few metres. White houses rest the eye.
- Roads really connect: crossings are open, no road ends under a house, kerbs stop at crossings.
- Things stand where people would put them, in groups, slightly turned. A regular row reads as a computer.
- **From above** a town is judged by its roofs, gardens and streets: give roofs snow, chimneys, dormers and different directions; fill gardens.
- Look at each camera position from the first to the last picture. The empty spots are nearly always the ground in front and the edges of the last picture.
- Whoever stands at the end of the film stands in a place too: dress that corner like the first one.

## 3. Fire, lava, steam, water
- **Fire is never one shape.** It is made of many tongues, each with its own height, birth and death; the edge breaks up, pieces come loose and fly; the height changes by a third within a second, never in step; the smoke is dark, lit from below, and moves with the wind. A fire with a steady outline looks like a sticker.
- Its light flickers on faces, clothes and walls in the same rhythm.
- **Lava:** dark crust in blocks, glowing only in the gaps, moves by rolling: blocks fall over the front. Cooled lava turns grey-brown from the edge inwards, and stays under a little steam.
- **Water jets** fall in an arc, break up into drops towards the end; where they hit the hot rock there is steam, and the rock turns dark there.
- Foam and snow patches: many small ragged ones. Few large smooth ones look like ice floes or paper.

## 4. Traps
- A shape without texture coordinates and with a relief picture turns **black**: use `boxUV` or `boxed` first.
- A lamp or post directly in front of the camera: leave it out in that take.
- The ground of two parts of the world at the same height shows jagged patches: sink one of them.
- Ready-made vehicles look along different axes and have odd zero points: put them in with `show.mjs` and a measured size, then check wheels on the ground, keel in the water.
- Boats follow a course with their bow, one behind the other, clear of moles and rocks along the **whole** way.

## 5. The two lists, before any long render
**Object sheet.** One picture with every object of the film, close (`lit/objects/show.mjs` for ready ones, a draft view for built ones). For each: form, matter, age, place. One that would not hold beside the car is built again or leaves.

**World sheet.** The first, middle and last picture of every take, and every highest and lowest point of the camera:
1. no plain surface over a quarter of the picture, sky and sea apart;
2. near, middle and far are all filled;
3. at least six kinds of house where a town is seen;
4. nothing floats, nothing goes through anything, all roads lead somewhere;
5. something moves besides the people.
