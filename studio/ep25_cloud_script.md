# الحلقة 25: ليش الغيمة ما تنزل؟

المدة: 50.8 ثانية (حوالي 110 كلمات). الصوت: Google AI Studio، ملف `public/ep25_cloud/vo.wav`، والمكس مع المؤثرات `public/ep25_cloud/mix.wav`.

## السكربت

الغيمة اللي فوق راسك الحين، ممكن يكون وزنها 500 طن، يعني بوزن مية فيل!
بس السؤال… إذا وزنها كذا، ليش ما تنزل؟
الغيمة العادية حجمها حوالي كيلومتر مكعب، والـ500 طن موزّعة على كل هالحجم.
يعني كل متر مكعب فيها، فيه بس حوالي نص gram موية.
ونص الـgram هذا مقسوم على ملايين القطرات الصغيرة جداً، لدرجة إن بعضها أصغر من عرض شعرة الإنسان بعشرات المرات.
القطرات صغيرة وخفيفة لدرجة إن مقاومة الهوا، والهوا الدافي الطالع لفوق، يبطّئون نزولها بشكل كبير.
بس لما القطرات تصطدم ببعض وتتجمع، تكبر وتصير أثقل، لحد ما الجاذبية تتغلب على مقاومة الهوا.
ووقتها، القطرات اللي كانت معلّقة بالهوا تبدأ تنزل عالأرض.
وهذا… هو المطر!

## نسخة الصوت (بالتشكيل)

اَلْغَيْمَة اللّي فَوْق رَاسَك الْحِين، مُمْكِن يْكُون وَزْنْها خَمْسْمِيَّة طَنّ، يَعْنِي بْوَزْن مِيَّة فِيل!
بَسّ السُّؤَال… إِذَا وَزْنْها كِذَا، لِيش مَا تِنْزِل؟
اَلْغَيْمَة الْعَادِيَّة حَجْمْها حَوَالي كِيلُومِتْر مُكَعَّب، وِالْخَمْسْمِيَّة طَنّ مْوَزَّعَة عَلَى كُلّ هَالْحَجْم.
يَعْنِي كُلّ مِتْر مُكَعَّب فِيها، فِيه بَسّ حَوَالي نُصّ gram مُويَة.
وْنُصّ الـgram هَذَا مَقْسُوم عَلَى مَلَايِين الْقَطَرَات الصَّغِيرَة جِدّاً، لِدَرَجَة إِنّ بَعْضْها أَصْغَر مِن عَرْض شَعْرَة الْإِنْسَان بْعَشَرَات الْمَرَّات.
اَلْقَطَرَات صَغِيرَة وْخَفِيفَة لِدَرَجَة إِنّ مُقَاوَمَة الْهَوَا، وِالْهَوَا الدَّافِي الطَّالِع لْفَوْق، يْبَطِّئُون نُزُولْها بِشَكْل كْبِير.
بَسّ لَمَّا الْقَطَرَات تِصْطَدِم بِبَعْض وْتِتْجَمَّع، تِكْبَر وْتِصِير أَثْقَل، لَحَدّ مَا الْجَاذِبِيَّة تِتْغَلَّب عَلَى مُقَاوَمَة الْهَوَا.
وْوَقْتْها، اَلْقَطَرَات اللّي كَانَت مْعَلَّقَة بِالْهَوَا تِبْدَا تِنْزِل عَالْأَرْض.
وْهَذَا… هُو الْمَطَر!

## تعليمات الأسلوب لـAI Studio

```
Male narrator, white Saudi dialect, warm and conversational. Fast, energetic pace, like an excited friend sharing a surprising fact quickly. Keep the flow continuous: do NOT pause between lines or sentences, move straight from one sentence to the next. Only a very short, quick breath at "…", never a long pause. Stress every number and the key words (خمسمية طن، مية فيل، نص gram، ملايين، الجاذبية، المطر). Slight rise on questions.

Tone on the explanation lines: "الغيمة العادية حجمها حوالي كيلومتر مكعب" and "يعني كل متر مكعب فيها" must be said flatly and matter-of-fact, like simply stating information. No drama, no exaggeration, no build-up.

Pronunciation (important): pronounce ض as the true Arabic "ḍād" (a stop, like in news Arabic), never as ظ. Examples: عرض، الأرض. Pronounce ق as "q", not "g": فوق، القطرات، مقسوم، مقاومة، أثقل.

The English word "gram" is written in English inside the Arabic text: pronounce it in clear English, "gram" with a hard G as in "go", without pausing before or after it.
```

## الكابشن
بـ`src/captions/ep25_cloud.words.json`. التوقيت من وقفات الصوت + whisper small (sherpa-onnx)، لأن موديل medium ما نزل بالسحابة. التوقيت دقيق على مستوى الجملة، وتقريبي جوا الجملة.

## الأرقام ومصادرها
- غيمة ركامية عادية ≈ 500 طن ≈ 100 فيل؛ حجمها ≈ 1 كم³؛ ≈ 0.5 غرام موية بالمتر المكعب (حساب Peggy LeMone, NCAR):
  https://www.livescience.com/how-much-does-a-cloud-weigh
  https://www.usgs.gov/special-topics/water-science-school/science/how-much-does-a-cloud-weigh
- قطرة الغيمة ≈ 0.02 مم (بعضها أصغر بكتير)؛ الشعرة ≈ 0.07 مم (تقريبي، الشعر بيختلف):
  https://pressbooks-dev.oer.hawaii.edu/atmo/chapter/chapter-7-precipitation-processes/
- الهوا الطالع شايل القطرات، والقطرة بتنزل مطر لما سرعة نزولها تغلب الهوا الطالع:
  https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle
- حوالي مليون قطرة غيمة = قطرة مطر وحدة:
  https://geo.libretexts.org/Bookshelves/Meteorology_and_Climate_Science/Atmospheric_Processes_and_Phenomena/07%3A_Precipitation_Processes/7.02%3A_Cloud_Droplets

## التصميم (CloudEpisode، لقطة وحدة)
- 0–3 ث: الكاميرا بالشارع (بيوت، شجر، أعمدة إنارة) وبتطلع للغيمة.
- 3–6 ث: الفيل الأول عن قرب، وبعدين 100 فيل كرتوني كل واحد على نفخة غيمة، مع عدّاد (فيل ≈ طن).
- 6–9 ث: «ليش ما تنزل؟» الغيمة بتهبط شوي، وسهم أحمر.
- 9–15 ث: مكعب 1 km³، والفيلة بتتفكك لنقاط موزعة على الحجم.
- 15–23 ث: متر مكعب واحد، حبة موية ½ g، بتنقسم لآلاف القطرات.
- 23–46 ث: جوا الغيمة: شعرة إنسان جنب القطرات، مقاومة الهوا (سماوي)، الهوا الدافي (خيوط برتقالية)، التجمّع، الجاذبية.
- 46–50.8 ث: القطرة بتطلع من الغيمة ونازلة عالشارع على «المطر».
- مؤثرات (tools/mix_simple.py): pop للفيلة، whoosh دخول/طلعة، plop للتجمّع، rain بالآخر.
