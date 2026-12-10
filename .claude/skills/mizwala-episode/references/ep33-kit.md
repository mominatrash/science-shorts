# عدّة حلقة 33 (ستايل Rick's Clips): كل شي حمّلناه وبنيناه

الحلقة: «ليش مقدمة السيارات الحديثة بتنطعج بسهولة؟» (`CrumpleEpisode`، 30 فريم، 1764 فريم، 58.8 ثانية).
الستايل: شخصيات 2D مسطّحة بخط حبر (كروت وجهها دايماً للكاميرا) جوا عالم 3D حقيقي بخامات حقيقية (Poly Haven)، ومجسمات عليها خط حبر رفيع.

**نسخة كاملة من كل شي بالسكل نفسها:** `kit/ep33_rick_style/` (حوالي 221 ميغا، 262 ملف). إذا المشروع اتغيّر أو انمسح شي، رجّع منها.

## كيف ترجّع العدّة لمشروع

1. انسخ `kit/ep33_rick_style/public/*` لـ`studio/public/`، و`kit/ep33_rick_style/src/*` لـ`studio/src/`. لا تكتب فوق ملفات أحدث بالمشروع: قارن أول (`diff -rq`).
2. سجّل الـcomposition بـ`Root.tsx`:
   ```tsx
   import {CrumpleEpisode, CRUMPLE_FRAMES, CR_FPS} from './CrumpleEpisode';
   import {CrumpleCover} from './CrumpleCover';
   <Composition id="CrumpleEpisode" component={CrumpleEpisode} durationInFrames={CRUMPLE_FRAMES} fps={CR_FPS} width={1080} height={1920} />
   <Composition id="CrumpleCover" component={CrumpleCover} durationInFrames={1} fps={CR_FPS} width={1080} height={1920} />
   ```
3. الحزم نفسها اللي بالمشروع: Remotion 4، `@remotion/three`، `@react-three/fiber`، `@react-three/drei`، `@react-three/postprocessing`، three (فيه `HDRLoader`)، `@remotion/fonts`.
4. `remotion.config.ts` بالعدّة فيه إعدادات الرندر (ANGLE، والجودة).
5. الصوت والكابشن الخاصين بالحلقة (`vo.wav`، `ep33_crumple.*.json`) مثال بس. لكل حلقة جديدة بتنعمل من جديد.

**للحلقة الجديدة:** ما تعدّل ملفات `scenes/crumple/` اللي بتستعملها حلقة 33. انسخ الملف لمجلد الحلقة الجديدة (`scenes/<ep>/`) وعدّل عليه، أو ضيف prop اختياري بدون ما تغيّر القيم الافتراضية.

## ١. المجسمات (Poly Haven، CC0، نسخة 1k glTF)

كلها بـ`public/assets/<id>/<id>_1k.gltf` (مع `.bin` و`textures/`). المصدر `https://polyhaven.com/a/<id>`، ومسجّلة بـ`public/assets/LICENSES.txt`.
بتنحمّل بـ`<Prop url=... size= axis= skip= pre= />` من `three/assets.tsx`. `Prop` بيطبّع المجسم: `size` = طوله بالمتر على المحور `axis`، وقاعدته عالأرض بنص المكان. `skip` = regex بيشيل قطع بالاسم (نسخة صدية، غطا…). `pre` = دوران قبل القياس.

| المجسم | وين استعملناه | الإعداد اللي زبط |
|---|---|---|
| `modular_urban_apartments_facade` | واجهات الشارع ومعرض السيارات (`street.tsx`، `KitPieces`) | بتنركّب قطع بالاسم: `wall_window_<kind>`، `window_<kind>`، `cornice_standard_standard_01`، `crown_standard_standard_01`، `cornice_end_01/02`، `crown_end_01/02`. عليها `Ink width 0.012` |
| `street_lamp_01` | عواميد الشارع | `size 3.87`، عند x = -5.2 و6.3 |
| `street_lamp_02` | لمبات على الحيط | `size 1.67`، عند y 1.75 |
| `modular_street_seating` | مقعد الشارع | `size 2.41 axis x`، `skip "connector\|seat_bench\|suspended_support_02"` |
| `fire_hydrant` | طفاية حريق بالرصيف (`Hydrant`) | `size 0.8`، `skip "_aged$"`. لا تخلي شخصية تفوت فيها |
| `metal_trash_can` | سلة زبالة (`TrashCan`) | `size 0.91`، `skip "rust\|lid"` |
| `wooden_crate_02` + `food_apple_01` | صندوق تفاح بالطبقة القريبة (`near.tsx`) | الصندوق `size 0.8 axis z skip "lid"`، التفاح `size 0.085` بصفّين |
| `book_encyclopedia_set_01` | كتب بالمكتب | `size 0.3–0.4 axis x` |
| `potted_plant_02` | نبتة بالمكتب | `size 0.9` |
| `desk_lamp_arm_01` | لمبة مكتب | `size 0.7` |
| `old_tyre` | عمود دواليب بأرض الاختبار | `pre [π/2,0,0] size 0.6 axis x`، كل دولاب أعلى بـ0.158 |
| `barrel_03` | براميل جنب الحيط | `size 0.93` |
| `tool_cart` + `metal_toolbox` | عربة عدّة وصندوق | العربة `size 1.28 axis x`، الصندوق `size 0.4 axis x` فوقها عند y 0.96 |
| `standing_chalkboard_01` | لوح الشرح (`ChalkBoard`) | `size 1.51` |
| `tree_small_02` | انحمّل، بس الشجر بالحلقة مبني بالكود (`Tree`) | 97 ميغا، تقيل |
| من حلقات قبل: `vintage_microscope`، `magnifying_glass_01`، `wood_table_001` | | |

**الإيدين:** `public/hands/left.glb` و`right.glb`.

## ٢. الـHDR والإضاءة
- `public/assets/palermo_square_2k.hdr`: سما الشارع وانعكاساته (`HdriSky` بـ`street.tsx`، بـ`HDRLoader` وكاش).
- `brown_photostudio_02/05`، `art_studio`، `anniversary_lounge` (1k و2k): استوديوهات من حلقات قبل.
- `envs.tsx`: بيئات انعكاس بـ`Lightformer`، بتطابق كل مكان:
  - `StreetEnv`: قبة سما زرقا، وشمس دافية، ومباني فاتحة عالأفق.
  - `OfficeEnv`: حيط شباك دافي يسار، وحيطان كريمية، ولمبات معلّقة، وخشب غامق تحت.
  الكروم والدهان والورنيش بيعكسوا العالم الصح.

## ٣. الخامات (Poly Haven، CC0، 1k jpg)
بـ`public/ep33_crumple/pbr/` (القائمة بـ`SOURCES.md`). بتنحمّل بـ`tex(file, repeat, srgb)` و`img(file)` من `office.tsx`. كل شي بيستنى `texReady` قبل ما يرسم.

| الخامة | لوين |
|---|---|
| `asphalt_02`، `concrete_pavement`، `gravel_floor_02` | الشارع والرصيف وأرض الاختبار |
| `red_brick`، `painted_plaster_wall`، `white_plaster_02` | حيطان الشارع، وتقشير الدهان، وبقع |
| `laminate_floor_02`، `wood_table`، `rough_wood`، `weathered_planks` | أرضية المكتب والطاولات والمنصّات |
| `concrete_floor_worn_001`، `rust_coarse_01`، `metal_plate`، `rubber_tiles` | السيارة: غبرة، صدا، حفر، مطاط الدواليب، داخل الرفارف |
| `leather_red_02`، `leather_white`، `fabric_leather_02`، `quatrefoil_jacquard_fabric`، `fabric_pattern_05`، `dirty_carpet` | صالون السيارة: الكراسي، السقف، السجاد، الدواسات |
| `bark_brown_02` | جذوع الشجر |

**طريقة السيارة (`car.tsx`):** الخامات بتنخلط بكانفس (`scanCanvas`، `greyMap`) لخرائط غبرة وبقع وكروم خشن، وبتنضاف كـ`roughnessMap` و`normalMap` على دهان ملوّن. يعني اللون من `PAINTS`، والتفاصيل الحقيقية من الصور.

## ٤. المؤثرات الصوتية (Freesound، CC0، تسجيلات حقيقية بس)
بـ`public/ep33_crumple/sfx/` (المصادر بـ`SOURCES.md`):
`office_room` (جو مكتب)، `street_amb` (شارع، **فيه زمور بين 3.5 و4.5 ثانية**)، `car_passby`، `knock`، `flashbulb`، `crowd_cheer`، `applause`، `iron_thud`، `boss_steps`، `crash_hard`، `crunch_fold` (**فيه صوت محرك، ما تستعمله**)، `metal_fold` (من `can_crunch` مبطّأ 0.72×، صوت انطعاج معدن نظيف)، `door_open`، `pencil_tap`، `chalk`، `rewind`، `can_crunch`.
بالحلقة: لائحة `SFX = [[sec, file, vol], …]`، والصوت واطي تحت الراوي (0.1–0.3).

## ٥. خريطة الكود (`src/`)

| الملف | شو فيه |
|---|---|
| `CrumpleEpisode.tsx` | الحلقة كلها: لائحة `SHOTS` (كل لقطة `{at, C, keys, focus, near}`) مع dissolve، والكاميرا، والمؤثرات، واللقطات، والصوت، والكابشن. props: `noCaps`، `atFrame` (للكفر) |
| الكاميرا بنفس الملف | `camAt`، و`flow([...])` = كاميرا متواصلة Catmull-Rom مع زمن monotone (بدون رجفة)، و`camK(p,q,fov)`، و`carW(lx,ly,lz)` (من إحداثيات السيارة للعالم)، و`wide()` |
| المؤثرات بنفس الملف | `Burst`، `Glint`، `Sparks` (شرار بيوقع بالجاذبية)، `Flash`، `WhooshCar`، `LampPool`، `OfficeLights`، `PostFocus` (DOF بيتغير مع الوقت + AO + bloom + vignette + تشبع)، `EnvLevel` |
| الحركة بنفس الملف | `walkAt(t,t0,t1,a,b,period)` (مشي من نقطة لنقطة، والكرت بيلف باتجاه المشي)، `Door` (باب بمفصّلة بيفتح فعلاً)، `TestCar`، `TestScene` (الاختبار والفنيين والأبواب)، `doorEng` (المهندس طالع من الباب) |
| `CrumpleCover.tsx` | الكفر = فريم من الحلقة (`atFrame`) بدون كابشن + `CoverText` |
| `scenes/crumple/fig.ts` | رسم الشخصيات: `Look` (لبس، شعر، برنيطة)، `Eyes` (`lid open ring closed angry smug down blink`)، `Mouth` (`line smile grin teeth o talkA talkB frown smirk laugh`)، `Face` (`brow sweat look tears turn rage steam`…)، `Pose` (`L/R {a1,a2}`، `lean bob tilt stance walk stride hatLift propL/R side`…)، `REST`، `handAt`، `LOOKS`: `engineer coworker drafter boss chief salesman` |
| `card.tsx` | `Fig` (الكرت وجهه للكاميرا، مع ظل وبركة تماس)، `CamPos` (context لمكان الكاميرا)، `handWorld(cp,pos,side,arm,pose,scale)` (مكان الإيد بالعالم، عشان الإيد تمسك شي حقيقي) |
| `car.tsx` | `Car` (السيارة الكلاسيكية: `crush` 0–1، `paint`، `glow`، `opacity`، `cabin`، `doorCut` فتحة الباب)، `PAINTS` (`mint cherry sky butter turquoise`…)، `tireMaps`، `carScans`، `greyMap`، `shapedBox` |
| `wheels.tsx` | `ClassicWheel` (إطار أبيض وأسلاك وكروم)، `ModernWheel` |
| `modern.tsx` | `ModernCar` (`crush`، `airbag`، `paint`) |
| `testground.tsx` | أرض الاختبار: `WALL` `LANE` `START_X` `STAND_Z`، `TestGround`، `Dummy` (دمية بقعدة حقيقية: `lean head grip foot recline`)، `Gauge` (عدّاد قوة)، `ChalkBoard`، `FilmCamera`، `Backdrop`، المدرّج `tier` |
| `office.tsx` | `Office` (مكتب الرسم)، `Shafts` (أشعة ضو)، `tex` `img` `canvasTex` `texReady` |
| `street.tsx` | `Street` (شارع ومعرض)، `HdriSky`، `SkyBackground`، `Clouds`، `Tree`، `withGroundDetail` |
| `props.tsx` | `OfficeDressing`، `StreetDressing`، `Hydrant`، `TrashCan`، `Mailbox`، `Planter`، `showroomTex` |
| `near.tsx` | `NearLayer` و`Desk`: أشياء قريبة من العدسة لعمق (كتب، نبتة، لمبة، تفاح)، `nearPos` |
| `sheet.tsx` | `LiveSheet`: ورقة رسم حية، القلم بيرسم والسيارة بتطلع منها، `FRONT` `REAR` `CAGE` |
| `ink.tsx` | `Ink`: خط حبر حوالين المجسمات (`width`، والمجسمات نص عرض خط الشخصيات) |
| `real.tsx` | `Real`: بيخلّي المجسمات الحقيقية تقبل ظل وتعكس صح |
| `pbr.ts` | خامات مولّدة: `normalFromHeight`، `paintTex`، `speckle`، `poolTex`، `normalFromTex`، `roughTex` |
| `envs.tsx` | `StreetEnv`، `OfficeEnv` |
| `FigPreview` `WheelPreview` `CarPreview` `CrumpleTest` | ورقات معاينة لتجريب شخصية أو دولاب أو سيارة لحالها |
| `three/assets.tsx` | `Prop`، `HdriEnv`، `usePBR`، `PBRTable` |
| `three/glb.tsx` | `useGLB` (تحميل مع `delayRender`)، `RiggedModel`، `aimBone` |
| `three/common.tsx` | `CamRig` (مع `offsetY`)، `Cam`، `Post`، `StudioEnv`… |
| `components/Captions.tsx` | الكابشن، مع `colors` و`accentEdge` و`light` |
| `components/CoverText.tsx` | `CoverText`، `Hi` (الكلمة الملوّنة) |
| `captions/ep33_crumple.env.json` | علو الصوت لكل فريم (RMS dB): بيحرّك التم مع الكلام (lip sync) |

## ٦. السكربتات
| السكربت | شو بيعمل |
|---|---|
| `scripts/stills.mjs <Comp> f1 f2 …` | صور من فريمات ← `out/stills/<Comp>_NNNN.jpg` |
| `scripts/sheet.py out.jpg files…` | بيركّب صور بورقة وحدة للمقارنة |
| `render_ep33.ps1` | رندر بأجزاء 300 فريم (كل جزء متصفح جديد، وبيعيد الجزء اللي فشل لحد 3 مرات، وبيتخطّى الجاهز)، بعدين الصوت، بعدين ffmpeg concat. بيحط كرت NVIDIA للمتصفح (`GpuPreference=2`) وبيرجّعه |
| `tools/elevenlabs_dialogue.py dialogue.json outdir --n 2` | صوت بأكتر من متحدث (ElevenLabs Text to Dialogue، eleven_v4) |
| `tools/retake/gen.py <job> [seeds]` | إعادة سطر واحد: بيتسجّل جوا الجمل اللي قبله وبعده بنفس الطلب، وبعدين بينقص من `voice_segments`. 3 seeds = 3 نسخ |
| `tools/retake/splice.py OUT.wav job=seed … [--preview]` | بيركّب النسخة المختارة مكان السطر بالصوت الأصلي (قص، atempo لحد 1.15، مطابقة علو، fades 8ms) |
| `tools/transcribe.py`، `tools/align.py` | توقيت whisper ومطابقة الكابشن |

المفاتيح: السكربتات بتقرا `ELEVENLABS_API_KEY` من `.env` المشروع بـdotenv. ممنوع تفتح أو تطبع `.env`.

## ٧. الأصوات (ElevenLabs)
- الراوي: `XdoLPWNt7ytn6BtU4FBf`. وبالنسخة النهائية، سطور الزميل والمدير **بصوت الراوي نفسه**، بنبرة مختلفة (طلب المستخدم).
- أصوات جرّبناها لسطور الشخصيات: زميل `yXEnnEln9armDCyhkXcA`، مدير `3nav5pHC1EYvWOd5LmnA`.
- التاغات: `[fast, amused storyteller, Saudi dialect]`، `[mocking, Saudi dialect]`، `[cutting in, dismissive, bossy, Saudi dialect]`. حط «Saudi dialect» بكل سطر، وإلا السطر القصير بيقلب فصحى.
- `public/ep33_crumple/dialogue.json` = مثال كامل للملف.

## ٨. ملفات الحلقة للمرجع
- `ep33_crumple_rick_script.md`: السكربت بأنماط Rick's Clips (P005، P006، P012…)، مع المصادر.
- `ep33_crumple_post.md`: كابشن النشر.
