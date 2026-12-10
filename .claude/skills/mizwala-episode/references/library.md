# مكتبة القطع الجاهزة

كل القطع اللي انبنت بالحلقات وممكن ترجع تنستعمل. المسارات من `studio/src/`.
**شوف هاللائحة قبل ما تبني أي شي.**
**لحلقات ستايل Rick's Clips (شخصيات، سيارات، مكتب، شارع، أرض اختبار):** كل القطع بـ`references/ep33-kit.md`، ونسخة كاملة بـ`kit/ep33_rick_style/`.

إذا القطعة موجودة، استعملها (import) أو انسخها وعدّل عليها. ابنِ من الصفر بس اللي ناقص.

## تحذير قبل التعديل
في حلقات بتعمل import من ملفات حلقات تانية (مثلاً `thermos/parts` مستعمل بـ10 ملفات، و`lock/post` بـ8).
قبل ما تعدّل ملف حلقة قديمة: `grep -rn "<الملف>" studio/src`. إذا في حلقة تانية بتستعمله، لا تغيّر القيم الافتراضية ولا شكل الـprops. ضيف prop جديد اختياري، أو انسخ القطعة لملف الحلقة الجديدة.

## ١. الأساس (بكل حلقة)
| القطعة | الملف | ملاحظة |
|---|---|---|
| `P` `track` `shake` `ease` `lerp` `clamp` `rng` `BRAND` `FPS` | `lib/anim.ts` | `rng` = random بـseed. ممنوع `Math.random()` |
| `useEpTime` `WithStart` `SceneStart` | `lib/time.tsx` | توقيت المشاهد |
| `PALETTES` | `lib/palettes.ts` | |
| `CamRig` `BrandBackground` `StudioEnv` `Post` `CloudField` `WaterSurface` `project` `useLabel` `EnableClipping` | `three/common.tsx` | `project()` بيحوّل نقطة 3D لمكان على الشاشة (لليبلات) |
| `LockPost` | `scenes/lock/post.tsx` | **الـpost المفضّل**: DOF بيتغير كل فريم (`focus` `focusRange` `bokeh` `bloom` `aberration` `vignette`) |
| `Rig` `KeyLight` `LockEnv` | `scenes/lock/rig.tsx` | إضاءة سينمائية جاهزة |
| `ThermosEnv` | `scenes/thermos/world.tsx` | |
| `HdriEnv` `usePBR` `PBRTable` `Prop` | `three/assets.tsx` | بيحمّل أصول Poly Haven من `public/assets` |
| `useGLB` `RiggedModel` `aimBone` | `three/glb.tsx` | موديلات GLB وعظام |
| textures: `brandBackground` `cloudPuff` `glow` `daySky` | `three/textures.ts` | |
| `Captions` | `components/Captions.tsx` | |
| `zoomBlur` | `components/ZoomBlur.tsx` | انتقال |
| `CoverText` `Hi` `Handle` | `components/CoverText.tsx` | نص الكفر |

## ٢. الكاميرا والحركة
| القطعة | الملف | ملاحظة |
|---|---|---|
| `camAt` (spline لقطة وحدة) | `scenes/chatgpt/world.tsx`، `thermos/world.tsx`، `lock/world.tsx`، `coffee/world.tsx`، `sea/world.tsx` | أحسن مثال: chatgpt وthermos |
| `camSpline` `drift` | `scenes/toon/world.tsx` | |
| `GlobeCam` | `scenes/coffee/globe.tsx` | كاميرا حوالين الكرة الأرضية |
| `HSCamera` | `scenes/popcorn/parts.tsx` | كاميرا سرعة عالية |
| `spring` `mixPose` `idlePose` | `scenes/toon/perf.ts` | حركة طبيعية للشخصيات |

## ٣. مؤثرات (fx)
| القطعة | الملف | ملاحظة |
|---|---|---|
| `Steam` | `scenes/thermos/parts.tsx` | **الأحدث، دوري (`period`) بينفع للوب.** في نسخة أقدم بـ`popcorn/parts` |
| `Motes` (غبار بالهوا) | `scenes/thermos/parts.tsx` | دوري. نسخ تانية: `popcorn/parts`، `tingle/nerve` |
| `Stars` | `scenes/lock/town.tsx`، `internet/parts.tsx`، `sixty/parts.tsx` | |
| `RainDrop` `teardropGeo` `Bubble` `Ripples` `RainStreaks` | `scenes/rain/parts.tsx` | القطرة الدمعية النظيفة |
| `useWaterMat` `useRimMat` `fbm` | `scenes/rain/parts.tsx` | مادة مي وحواف مضوية |
| `Puffs` `ScentWisps` | `scenes/rain/parts.tsx` | دخان وريحة |
| `ScentTrail` | `scenes/smell/parts.tsx` | |
| `AirStream` | `scenes/nose/parts.tsx` | |
| `ColdAir` `ColdMist` `Snow` `Dust` `Sparkles` `Drips` `Flow` `heatGlow` `coldGlow` `softGlow` | `scenes/ac/parts.tsx` | حرارة وبرودة |
| `Sparks` `Beams` | `scenes/lock/keys.tsx` | |
| `Pulses` `PointSphere` `DataCube` | `scenes/chatgpt/parts.tsx` | شبكات وكرة نقاط |
| `CablePulses` `FiberPulse` `LightShafts` `MarineSnow` | `scenes/internet/parts.tsx` | |
| `Pulse` `AxonBundle` `Capillary` | `scenes/tingle/nerve.tsx` | |
| `PainPulse` | `three/anatomy/PainPulse.tsx` | |
| `DustPuff` | `scenes/coffee/props.tsx` | |
| `Crack` | `three/Crack.tsx` | تشقّق |

## ٤. جسم الإنسان (واقعي)
| القطعة | الملف | ملاحظة |
|---|---|---|
| `Arm` (إيد وذراع واقعية GLB) | `three/anatomy/Arm.tsx` + `public/anatomy/arm.glb` | **الإيد المفضّلة** |
| إيدين GLB | `public/hands/left.glb` `right.glb` | لسا ما في كومبوننت بيستعملهم |
| `Hand` (إيد مبنية بالكود) | `scenes/fly/parts.tsx` | أقدم |
| `HumanEye` `Eyeball` `RetinaCells` | `scenes/fly/parts.tsx`، `blindspot/parts.tsx` | |
| `NasalSection` `OlfactoryLayer` `Bulb` | `scenes/nose/parts.tsx` | مقطع الأنف |
| `Brain` `GlassHead` | `scenes/smell/parts.tsx` | |
| `Nerve` `Vessel` `Stomach` `Fabric` | `three/anatomy/` | |
| ركبة وشورت GLB | `public/anatomy/knee.glb` `shorts.glb` | |
| `Hero` `volunteer` `scientist` `Cuff` `Electrode` `SkinSurface` `SkinHairs` | `scenes/tingle/` | |
| `ArmStill` | `scenes/veins/ArmStill.tsx` | |

## ٥. أغراض (props)
| القطعة | الملف |
|---|---|
| `Table` `WoodTable` `PBRTable` | `fly/parts`، `thermos/parts`، `three/assets` |
| `Thermos` `Cup` `Glass` `DewarFlask` `LabSet` | `scenes/thermos/parts.tsx` |
| `Laptop` (شاشة حية) `Library` `Pages` `Tile` | `scenes/chatgpt/parts.tsx` |
| `Phone` `Satellite` `Earth` `Anchor` `Chain` `Shark` `Island` `Volcano` | `scenes/internet/parts.tsx` |
| `LockCylinder` `Key` `Door` `DoorFrame` `KeyWall` | `scenes/lock/` |
| `Town` `HeroHouse` | `scenes/lock/town.tsx`، `cloud/town.tsx` |
| `Globe` `Arc` `CityDot` `OnGlobe` + بيانات الدول والأنهار | `scenes/coffee/globe.tsx`، `geo.ts`، `geo2.ts` |
| `CoffeeTree` `BeanPile` `Sack` `WordCard` | `scenes/coffee/props.tsx` |
| `Watch` `TickRing` `ReliefMap` `River` `Pin` `ClayTablet` `ClayHand` `DegreeRing` | `scenes/sixty/parts.tsx` |
| `Pot` `Kernel` `Popcorn` | `scenes/popcorn/parts.tsx` |
| `SplitAC` `Thermometer` `WallClock` `Gauge` `IceBlock` `Puddle` | `scenes/ac/parts.tsx` |
| `PerfumeBottle` `PhotoFrame` `Scanner` | `scenes/smell/parts.tsx` |
| `Bread` `Grass` `Molecule` | `scenes/nose/parts.tsx` |
| `Oscilloscope` `Gauge` | `scenes/tingle/worlds.tsx` |
| `Pill` `Syringe` | `three/anatomy/` |
| `CrackedGround` `Grains` `PoolTiles` `LaneRopes` | `scenes/rain/parts.tsx` |
| `Seabed` `SeaBackground` `SurfaceFromBelow` `StraightCable` | `scenes/internet/parts.tsx` |
| أصول Poly Haven: كتب، لمبة مكتب، تفاحة، عدسة مكبرة، نبتة، ميكروسكوب، طاولة خشب، و5 HDR | `public/assets/` (الترخيص بـ`LICENSES.txt`) |

## ٦. حيوانات
| القطعة | الملف |
|---|---|
| `Fly` | `three/Fly.tsx` |
| `Ant` | `scenes/ant/parts.tsx` |
| `HouseSparrow` `Sparrow` `Eagle` | `scenes/birds/` |
| `Elephants` | `scenes/cloud/elephants.tsx` |
| `Springtail` | `scenes/rain/parts.tsx` |
| `Comet` (طيارة) | `three/Comet.tsx` |

## ٧. كرتون (toon، بس إذا المستخدم طلب)
`scenes/toon/`: `Person` `Dog` (characters)، `ToonMat` `Toon` `FacePatch` (toon)، `LivingRoom` `Couch` `CinemaSeat` (world). التفاصيل بـ`toon-characters.md`.

---

## كيف تضيف قطعة جديدة (بنهاية كل حلقة)
- القطعة بتستاهل تنضاف إذا ممكن تنفع بحلقة تانية: غرض حقيقي، مؤثر، جزء من الجسم، حيوان، كاميرا.
- لازم: حركتها كلها من `t` أو `useCurrentFrame()`، وما فيها `Math.random()`، وإلها props واضحة بقيم افتراضية.
- ضيفها بسطر بالقسم المناسب فوق: الاسم، والملف، وملاحظة قصيرة (أهم prop، أو إذا هي أحسن من نسخة قديمة).
- إذا صارت نسخة أحسن من قطعة موجودة، اكتب جنب القديمة "أقدم" والجديدة "المفضّلة".
