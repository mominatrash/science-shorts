# Production sheet: 209, the island that fought a volcano (Heimaey, 1973)

Voice: `voice.mp3` (49.6 s), word clock: `words.json`. Picture runs about 1.5 s past the last word.
Look: approved style of the kit; nobody wears shoes or boots (plain feet); winter, night with fire light at the start, cold daylight with steam later.

| Take | Seconds | Words | What is seen | Set |
|---|---|---|---|---|
| volcano1 | 0-2.85 | الساعة 2 بالليل… نايمة | one slow pull back: the dial at two; the room; a man asleep, the clock beside him, the quiet town and its hill in the window | bedroom |
| volcano2 | 2.7-4.95 | وفجأة تنشق الأرض، وتطلع منها نار | low over the winter grass; the crack runs towards us; the fire grows out of it, the camera draws back and up | the hill |
| volcano3 | 4.8-7.0 | صحت الناس على صفارات الإطفاء | back down the street before those who run; fire engine, firemen, the fire behind the roofs | street |
| volcano4 | 6.66-14.0 | ونزلت للميناء… قوارب الصيد… عاصفة / فهربوا فيها | the quay full of boats; people climb aboard; boats leave, the island burns behind them; an empty street | harbour, night |
| volcano5 | 14.0-20.0 | الحمم كملت… تزحف على الميناء / عايشة على الصيد | the front of blocks creeps and rolls down to the water; fishermen look at their harbour mouth | harbour, day |
| volcano6 | 20.0-28.9 | فاقترح عالم… يرشونها / الخراطيم ضعيفة… بست أدوار | Thorbjorn shows it on a stone and a bucket; firemen spray; the wall of lava stands over them as high as six floors | lava front |
| volcano7 | 28.9-36.3 | فجابوا سفينة… بجرافة… مواسير | the ship with its pump; the bulldozer up on the moving lava; steel pipes, one breaks, another goes in | lava, on top |
| volcano8 | 36.3-41.4 | الحمم إذا بردت تصير صخر… 50 مرة | close: water on glowing cracks, red goes dark, steam; the grey spreads | lava, close |
| volcano9 | 41.4-51 | وبعد 15 يوم… 100 متر… سدت الطريق | from the air: the front 100 m from the harbour mouth; its edge goes grey and holds; boats behind it | island, day |

## Taken from the photographs (reference only, never in the film)
White and coloured houses with ribbed iron roofs; black ash over streets and roofs; the port under a high cliff; lava as a rough
heap of blocks, up to 20 m, red only in its cracks; black that turns grey where it was sprayed; white steam; steel pipes on
timber; a red fire engine; no flags, no company names.

## Wishes that hold for every take

- The camera is a film camera: it never rests, but it is slow. Every take has one long soft move (crane, pull back, going before people); more pictures come from more takes, joined by dissolves of six frames. `FEEL = { tension: 1 }` in every camera.mjs.
- Motion blur in every take: `"shutter": 0.5`.
- People really do something: they run, wave, pull a hose. Runs are staged across the picture or before the camera, so that legs and arms read.
- Nobody stands in or passes through anything: run `node film.mjs clash` after every change of set, camera or acting.
- Plain feet, both pointing forward and the same way; elbows low when running.
- The page's mark appears in the world, in its own colours (navy #0f2746, cream #f6ebda, orange #ff8a3d), where a thing would carry a name anyway. Two or three places in the whole film, a different idea each time: the dial of the alarm clock (volcano1), the number plate of the fire engine as @mizwala.ar (volcano3), the name on the bow of the first boat (volcano4), the pump ship's flag or funnel (volcano7).
