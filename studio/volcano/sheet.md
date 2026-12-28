# Production sheet: 209, the island that fought a volcano (Heimaey, 1973)

Voice: `voice.mp3` (49.6 s), word clock: `words.json`. Picture runs about 1.5 s past the last word.
Look: approved style of the kit; nobody wears shoes or boots (plain feet); winter, night with fire light at the start, cold daylight with steam later.

| Take | Seconds | Words | What is seen | Set |
|---|---|---|---|---|
| volcano1 | 0-2.95 | الساعة 2 بالليل… نايمة | the clock at two, a man snoring behind it; his face, the bubble at his nose; over him out of the window, the houses snore too | bedroom |
| volcano2 | 2.7-5.0 | وفجأة تنشق الأرض، وتطلع منها نار | two friends on a walk; a jerk; the crack runs through between them; fire; they run at us | the hill |
| volcano3 | 4.9-6.0 | صحت الناس | blue light, the bubble bursts, he shoots up; the burning hill in his window | bedroom |
| volcano4 | 5.83-8.35 | على صفارات الإطفاء، ونزلت للميناء | the beacon; the man with quilt and ringing clock; a mother, her boy flying behind her; the old man with his coffee | street |
| volcano5 | 8.1-14.0 | قوارب الصيد… عاصفة / فهربوا فيها | the quay full of boats; people climb aboard; boats leave, the island burns behind them; an empty street | harbour, night |
| volcano6 | 14.0-20.0 | الحمم كملت… تزحف على الميناء / عايشة على الصيد | the front of blocks creeps and rolls down to the water; fishermen look at their harbour mouth | harbour, day |
| volcano7 | 20.0-28.9 | فاقترح عالم… يرشونها / الخراطيم ضعيفة… بست أدوار | Thorbjorn shows it on a stone and a bucket; firemen spray; the wall of lava stands over them as high as six floors | lava front |
| volcano8 | 28.9-36.3 | فجابوا سفينة… بجرافة… مواسير | the ship with its pump; the bulldozer up on the moving lava; steel pipes, one breaks, another goes in | lava, on top |
| volcano9 | 36.3-41.4 | الحمم إذا بردت تصير صخر… 50 مرة | close: water on glowing cracks, red goes dark, steam; the grey spreads | lava, close |
| volcano10 | 41.4-51 | وبعد 15 يوم… 100 متر… سدت الطريق | from the air: the front 100 m from the harbour mouth; its edge goes grey and holds; boats behind it | island, day |

The man from the bed is the one we follow; he turns up again in the harbour and at the end, always with his clock.

## Taken from the photographs (reference only, never in the film)
White and coloured houses with ribbed iron roofs; black ash over streets and roofs; the port under a high cliff; lava as a rough
heap of blocks, up to 20 m, red only in its cracks; black that turns grey where it was sprayed; white steam; steel pipes on
timber; a red fire engine; no flags, no company names.

## Wishes that hold for every take

- The camera has rhythm: it rushes in, settles, creeps, rushes on. Neither fast nor slow all the time (both were turned down). See "Camera and motion blur" in the kit's lessons.
- Every picture has somebody who does something, with a point to it; poses, not loops.
- Motion blur in every take: `"shutter": 0.4`.
- People really do something: they run, wave, pull a hose. Runs are staged across the picture or before the camera, so that legs and arms read.
- Nobody stands in or passes through anything: run `node film.mjs clash` after every change of set, camera or acting.
- Plain feet, both pointing forward and the same way; elbows low when running; `firm: true` legs, never noodles. No red pointed nightcap (Santa Claus).
- Runs: 7.5 to 9 frames to a step, at most 3.8 m/s, `gait: 'flee'` along a `Run`; `node film.mjs acting` prints the numbers. Legs like a sewing machine were turned down.
- A run is filmed from three quarters, the camera beside and before the runner; legs drawn sideways under somebody who comes at us were turned down.
- The camera puts us into the event: feet in the puddle, up into the face, a snap into the eyes, the fire that swells behind them, steps felt in the picture. Such a move belongs in the takes to come as well, each time another one.
- Heads and faces whole in every take and from every angle: `node film.mjs heads` before anything is shown.
- Heads stay round from every side: no `front` for people, `faces()` turns the face.
- The page's mark appears in the world, in its own colours (navy #0f2746, cream #f6ebda, orange #ff8a3d), where a thing would carry a name anyway. Two or three places in the whole film, a different idea each time: the dial of the alarm clock (volcano1), the number plate of the fire engine as @mizwala.ar (volcano4), the name on the bow of the first boat (volcano5), the pump ship's flag or funnel (volcano8).
