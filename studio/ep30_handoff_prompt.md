أنا شغّال على فيديو قصير عمودي (ريلز) لصفحتي العلمية "مزولة" (@mizwala.ar)، حلقة 30 عن "الجزر وعيون القط". بدي تساعدني أكمّل آخر خطوات الإنتاج على جهازي (ويندوز، PowerShell). احكي معي بالعربي (لهجة شامية)، وأعطيني أوامر جاهزة للنسخ، خطوة خطوة، وما تغيّر أشياء ما طلبتها.

## المشروع
- المجلد: C:\Users\HP\Desktop\Projects\science-shorts
- Remotion 4 (React) بمجلد studio\ — المعاينة: `npx.cmd remotion studio` (لازم npx.cmd مش npx بالـPowerShell).
- ffmpeg موجود هون: studio\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe (ما في ffmpeg بالـPATH).
- الديسك C شبه مليان (حوالي 6 جيجا فاضية) — نظّف قبل أي ريندر كبير.

## شو جاهز
- مشاهد الفيديو (Blender، 1080×1920، 60fps) بـ studio\public\ep30_carrot\ : s1.mp4 (لندن)، s2، s3، s4، s5 (فيه مشهد 5 و6)، s7، s8.
  - s1 (لندن) كان عم يترندر بسكربت `python -I C:\Users\HP\Desktop\Projects\science-shorts\blender_toon\finish_s1.py` — لازم يطبع بالآخر "LONDON FINISHED 498 frames". إذا وقف قبل، شغّله مرة تانية (بيكمّل من وين وقف، وبيعالج انهيار درايفر NVIDIA بتجاوز الفريم وتعبيته من الفريم اللي جنبه).
  - تأكد إنه s1.mp4 فيه 498 فريم:
    `studio\node_modules\@remotion\compositor-win32-x64-msvc\ffprobe.exe -v error -show_entries stream=nb_frames -of csv=p=0 studio\public\ep30_carrot\s1.mp4`
- الصوت: studio\public\ep30_carrot\vo_clean.wav (71.7 ثانية).
- الكابشن جاهز ومتزامن: studio\src\captions\ep30_carrot.words.json
- ملف التركيب جاهز: studio\src\CarrotEpisode.tsx (مسجّل بـ Root.tsx باسم CarrotEpisode). بيحط المشاهد ورا بعض حسب أوقات البداية: s1 0، s2 8.28، s3 19.62، s4 23.80، s5 31.30، s7 50.44، s8 64.44 (ثواني)، ومعهم الصوت والكابشن والتدرّج الغامق فوق.

## المطلوب
1. تأكد إنه s1 خلص صح (498 فريم).
2. افتح المعاينة (`cd studio` ثم `npx.cmd remotion studio`) وتفرّج على CarrotEpisode: الانتقالات بين المشاهد، والكابشن، والصوت.
3. المؤثرات الصوتية: بس أصوات حقيقية مسجّلة (ممنوع أصوات مولّدة أو كرتونية). من Pixabay Sound Effects أو Freesound (CC0 فقط) أو Sonniss GDC. حطها بـ studio\public\ep30_carrot\sfx\ وضيفها بـCarrotEpisode.tsx كـ `<Sequence from={Math.round(ثانية*60)}><Html5Audio src={staticFile('ep30_carrot/sfx/اسم.mp3')} volume={0.1} /></Sequence>`، صوتها واطي تحت الكلام (حوالي 0.06–0.15). المقترح:
   - 0–8 لندن: صفارة غارة (الحرب العالمية التانية) + هدير قاذفات + مدفعية بعيدة واطية + طقطقة نار
   - 8.3–19.6 الطيار: صوت كابينة بمحرك مروحة + ريح + رشقة مدفع قصيرة (~12.5) + نار وطيارة نازلة (~13.9)
   - 19.6–23.8 عيون القط: تكة نظارة (~20.1) + هدير بيخفت
   - 23.8–31.3 الجرايد: خشخشة/طيران جريدة (~24.5) + جو شارع + حمام
   - 31.3–50.4 الرادار: لوح معدني بينفتح (~35.2) + طنين جهاز + "ping" رادار (~38.1، ~38.7، ~39.2) + بيب النقطة (~41.5)
   - 50.4–64.4 فيتامين A: قرمشة جزرة (~53.3) + whoosh ناعم
   - 64.4–72 اليوم: تقليب رزنامة (~64.6) + جو مطبخ + صحن عالطاولة (~67.8)
4. الريندر النهائي (من مجلد studio):
   `npx.cmd remotion render src/index.ts CarrotEpisode out/ep30_carrot_60fps.mp4 --concurrency=2 --codec=h264 --crf=18 --muted`
   ثم ركّب الصوت (الكلام + المؤثرات) — أو إذا ضفت المؤثرات بـRemotion، اعمل الريندر بدون --muted. إذا فشل خلط الصوت بآخر الريندر، اعمل --muted وبعدين ركّب vo_clean.wav بـffmpeg:
   `ffmpeg -i out/ep30_carrot_silent.mp4 -i public/ep30_carrot/vo_clean.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest -movflags +faststart out/ep30_carrot_60fps.mp4`
5. كابشن النشر بملف studio\ep30_carrot_post.md (2–3 خيارات، أول سطر فيه كلمات البحث، سؤال بالآخر، 3–5 هاشتاغات عربية)، والسكربت والمصادر بـ studio\ep30_carrot_script.md.
