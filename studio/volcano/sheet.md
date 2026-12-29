# Production sheet: 209, the island that fought a volcano (Heimaey, 1973)

Voice: `voice.mp3` (49.6 s), word clock: `words.json`. Picture runs about 1.5 s past the last word.
Look: approved style of the kit; nobody wears shoes or boots (plain feet); winter, night with fire light at the start, cold daylight with steam later.

| Take | Seconds | Words | What is seen | Set |
|---|---|---|---|---|
| volcano1 | 0-5.0 | الساعة 2 بالليل… نايمة… وفجأة تنشق الأرض، وتطلع منها نار | one shot: the clock at two, the sleeper, over him out of the window, down the sleeping street to two friends with a lantern; the camera comes to rest before them, the crack runs down the hill behind them, fire stands up, they turn | bedroom and street |
| volcano2 | 4.8-8.6 | صحت الناس على صفارات الإطفاء، ونزلت للميناء | one shot: he shoots up out of the pillow; past him out of the window, the hill burns; down to the roadside, where the camera waits: a mother runs by, her boy flying behind her, two neighbours, and an old man who walks towards the fire with his coffee | bedroom and street |
| volcano3 | 8.45-14.15 | ومن حظهم… قوارب الصيد… عاصفة / فهربوا فيها… شبه فاضية | one shot: close to their faces on the pier while they jump aboard; up into the sky, the whole island, the fire across it, the fleet running out; down again to the one old man who stayed, with his coffee | harbour and island, night |
| volcano4 | 14.0-20.0 | الحمم كملت… تزحف على الميناء / عايشة على الصيد | the front of blocks creeps and rolls down to the water; fishermen look at their harbour mouth | harbour, day |
| volcano5 | 20.0-28.9 | فاقترح عالم… يرشونها / الخراطيم ضعيفة… بست أدوار | Thorbjorn shows it on a stone and a bucket; firemen spray; the wall of lava stands over them as high as six floors | lava front |
| volcano6 | 28.9-36.3 | فجابوا سفينة… بجرافة… مواسير | the ship with its pump; the bulldozer up on the moving lava; steel pipes, one breaks, another goes in | lava, on top |
| volcano7 | 36.3-41.4 | الحمم إذا بردت تصير صخر… 50 مرة | close: water on glowing cracks, red goes dark, steam; the grey spreads | lava, close |
| volcano8 | 41.4-51 | وبعد 15 يوم… 100 متر… سدت الطريق | from the air: the front 100 m from the harbour mouth; its edge goes grey and holds; boats behind it | island, day |

The man from the bed is the one we follow; he turns up again in the harbour and at the end, always with his clock.

## Taken from the photographs (reference only, never in the film)
White and coloured houses with ribbed iron roofs; black ash over streets and roofs; the port under a high cliff; lava as a rough
heap of blocks, up to 20 m, red only in its cracks; black that turns grey where it was sprayed; white steam; steel pipes on
timber; a red fire engine; no flags, no company names.

## Wishes that hold for every take

- Long one-shots with one clear way each: the camera goes somewhere, slows down and stays while the thing happens. Many quick moves one after another were turned down as random. No cut inside a sentence.
- The great flight: while a sentence explains something, the camera goes far up into the sky, shows all of it from a distance, and comes down to the people in the same shot. First used in volcano3; again where the story needs the whole picture (volcano4 or 5, volcano8), not in every take.
- In every take a face comes close at least once, in the light of `portrait` (scene.json).
- Every picture has somebody who does something, with a point to it; poses, not loops.
- Motion blur in every take: `"shutter": 0.4`.
- People really do something: they run, wave, pull a hose. Runs are staged across the picture or before the camera, so that legs and arms read.
- Nobody stands in or passes through anything: run `node film.mjs clash` after every change of set, camera or acting.
- Plain feet, both pointing forward and the same way; elbows low when running; `firm: true` legs, never noodles. No red pointed nightcap (Santa Claus).
- Runs: 7.5 to 9 frames to a step, at most 3.8 m/s, `gait: 'flee'` along a `Run`; `node film.mjs acting` prints the numbers. Legs like a sewing machine were turned down.
- A run is filmed from three quarters, the camera beside and before the runner; legs drawn sideways under somebody who comes at us were turned down.
- An effect of the camera (feet, face, snap, vertigo) at most once in a while, where the story asks for it.
- Heads and faces whole in every take and from every angle: `node film.mjs heads` before anything is shown.
- Heads stay round from every side: no `front` for people, `faces()` turns the face.
- The page's mark appears in the world, in its own colours (navy #0f2746, cream #f6ebda, orange #ff8a3d), where a thing would carry a name anyway. Two or three places in the whole film, a different idea each time: the dial of the alarm clock (volcano1), the number plate of the fire engine as @mizwala.ar (volcano2), the name on the bow of the first boat (volcano3), the pump ship's flag or funnel (volcano6).
- The smoke comes out of the new volcano's crater (`CONE`, `VENT` in places.js); it is in every day take, the lava runs down from it.
- Everybody stands on real ground: `node film.mjs clash` says who floats.
- Boards that are to be read (x50, 100 m) stay clear of the subtitle, whose middle is at 0.70 of the height.
