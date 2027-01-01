# Weight, touch and hands

People forgive a simple drawing. They do not forgive a thing that floats, a hand that holds nothing, or a piece that appears out of
the air: they may not know what it was, but the picture feels off. This page is the check for that, and how each case is solved here.

## Look for it

1. Make the motion draft (`film.mjs draft`) and lay every fifth picture on a sheet, take by take. Then every second picture wherever a hand takes, gives or lets go of something.
2. At every picture ask, for each person and each thing that moves:
   - **What carries it?** Ground, table, water, a hand, a rope. Nothing else.
   - **Where was it a moment ago?** On the picture before, at its edge, or behind something. Never nowhere.
   - **Where does it go?** Out over the edge or behind something. A car that is no longer needed drives off or stays.
   - **Which hand holds it, and does the hand touch it?** Enlarge the hand.
   - **What does it do to what it lies on?** Soft things give way; heavy things land and stay.
   - **What does water, smoke or fire come out of, and in the direction that mouth looks?**
3. `film.mjs clash` and `film.mjs heads` after every change. They find bodies in things. They do not see a thing that floats: that is what the sheet is for.

## Hands

| Case | How |
|---|---|
| He holds something small | `held: [{ side, ang, draw }]`: it is drawn in his hand and goes with it |
| The thing is a real object of the set | the thing leads: work out where it is (`rides`), then put the hand on it: `P.handR = reach(at, eye, point, k)` (people/play.ts). `k` = 0.5 * his `s` |
| Two carry one thing, or go hand in hand | one shared point in the world, `reach` for each of them |
| The thing is nearer to the camera than he is (a pipe carried before the body) | his arms end behind it. Draw the fists again on a pane before it: `fists` in `lit/people/water.ts` |
| He carries it behind his back | `pose.behind: 'R'`: that arm and what it holds are drawn behind the body |
| A board, a letter, a sign that he is going to show | he has it all the time, held low or behind his back, and its edge shows. Then out to his side, round before his chest, second hand on it. Never let it grow out of nothing |
| He takes something up | he goes down to it (`hip`), the hands close, a moment, then both rise together. Something heavy hangs a little and trembles |
| He puts it down | the hand goes all the way to the ground with it and opens there. The bail of a bucket falls over afterwards |
| Arm too short | the drawn arm is 1.18 units long at most. If the hand should reach lower, lower `hip`, do not move the thing up to him |

- **A bucket** hangs from its bail; to pour, one hand keeps the bail, the other pushes under its foot, and it turns between its two ears. It is three things that travel (bucket, bail, water). The water leaves from the lowest point of the brim.
- **Tools and machines** stand on something when nobody holds them.

## Arms in fright and in a run

- A raised arm bends DOWN at the elbow: elbow low beside the body, forearm up beside the head. Both arms make a U round the head. Elbows above the shoulders make wings, and that was turned down. `elbowSide()` in people/draw.ts does it by itself for every raised hand.
- In a run the elbows stay below the shoulders, one arm works with the legs, the other is busy.

## People on and in things

- **Who drives sits.** Body on the seat, seen from the front quarter (about 40° off the side), thighs forward, shins before the seat, feet on the floor, hands on the wheel or the levers: `onseat()` and `reach()`. Take the heights of seat, floor and levers from the model itself, not by eye, and choose the camera so that no post of the cab crosses his face. `seated()` is for somebody who faces the camera; beside a seat seen from the side he looks as if he stood. When the machine tips, he tips with his seat (lean him towards the point where his head would be in the cab), or the cab's side slides over his face.
- **Who lies must look lying:** the head sunk in the pillow and tilted with it, the body flat, only a little of the chest to be seen over the blanket. A man whose shirt stands upright over the blanket sits. `pose.rests` = height of the mattress in his units: nothing of him is drawn below it.
- **Soft things take the form of what lies on them.** Build the pillow from the head: push every point of it out of the ball of the head, let the rest swell and crease (`pillow()` in `studio/volcano/scenes/volcano/room.js`). The blanket is a height field over chest, legs and feet with folds pulled from them, its edge hangs over. A clean, separate cushion behind a head looks like a stone.
- When he sits up he comes off the pillow: move him forward (a hand's breadth), or his elbow goes into it.
- **Nobody flies.** A child pulled along runs on its own legs, hand in hand, beside the grown-up and a little behind.
- A jump has both feet leaving the ground and an arc of 0.3 to 0.5 s; then the knees give.

## Things

- **A spare part, a tool, a second bucket lies ready in the picture from the beginning** (on two timbers, against a wall), and somebody fetches it from there.
- What breaks off falls in an arc (`4.9 * t * t`), lands on the ground and stays. Look at its lowest point: a flange is wider than its pipe.
- **Water** leaves a nozzle in the direction the nozzle looks: work out the jet first and give its first direction to the cannon. When a jet begins or ends in the air it is torn, never cut off straight (`jets` does it).
- Splash and mist belong on the ground, not half a metre below it; the pane they are drawn on must stand before the place where they fall, or the ground cuts a straight edge into them.
- **Steam, water and smoke stand clear before or clear behind a person or a machine, never in the middle of them.** Where water hits a thing beside somebody, keep its cloud small (`mist: 0.45` in the jet), so that it never crosses a face. They are flat panes: a pane as far away as a bucket cuts the bucket in two and leaves the hand. Measure with `deep(C, point)` and set the pane from it: `pane(C, deep(C, bucket) + 0.25, a.s!)`.
- **Nothing of it is there at once.** A splash grows from its first drop and fades after its last, steam that gets stronger swells over half a second (`ramp`), and its pane moves with the camera without a leap.
- **Vehicles and boats** keep clear of what stands in their way: buoys, trestles, each other. Work out the smallest distance over the whole take (a few lines of node over `rides(t)`); a boat of 9 m needs 4 m to the next. Their wakes stay after them.
- **Smoke needs its fire.** A column of smoke starts in a crater, a chimney or a hole that can be seen in the set, also in the shots from far away; without it the smoke hangs in the air before the mountain. Give the source one place in one file and hand the same place to the smoke (`plume` in `people/water.ts`) on a pane at that distance, so that houses and hills stand before it.
- **Prints and marks lie in the ground.** Tracks, tyres and steps: shallow, nearly the colour of the ground, broken, some worn away. Dark clean bars at even distances look like boards that float.
- Who works on hot or wet ground stands on the part that is dark and dry: people do not stand on glowing lava.
- A crack, a hose or a pipe that ends in the picture must end somewhere sensible: its tip beside somebody's elbow looks as if he burned.
