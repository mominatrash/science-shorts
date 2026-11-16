# استوديو الحلقات (Remotion + 3D)

## تشغيل
- المعاينة الحية: `npx remotion studio` (بتفتح على localhost، فيها كل المشاهد).
- ريندر: `npx remotion render src/index.ts Ep1Opener out/ep1_opener_3d.mp4 --browser-executable=<chrome-headless-shell.exe بمسار قصير>`
  - على ويندوز مسار المجلد طويل، فلازم نسخة من chrome-headless-shell بمسار قصير (حد ويندوز 260 حرف).
- صور سريعة للفحص: `scripts/shots.sh Ep1Opener sheet 30 120 300` → `out/stills/sheet.jpg`

## الكابشن (whisper)
1. `python -I ../tools/transcribe.py vo.wav ../tools/vo_words.json medium`
2. `python -I ../tools/align.py src/captions/ep1.lines.json ../tools/vo_words.json src/captions/ep1.words.json`
- السطور بتنكتب بـ`ep1.lines.json` بنفس صيغة CAPS القديمة (`<o>` برتقالي، `<c>` سماوي، `<r>` أحمر).
- السكربت بيطبع تقرير؛ الكلمات المعلّمة `*` توقيتها تقديري.

## الملفات
- `src/scenes/SceneWindow.tsx` شباك الكابينة 3D (مدوّر → مربع → الشق)
- `src/scenes/SceneComet.tsx` الكوميت بين الغيوم + عدّاد السنة + الكول-آوت
- `src/three/Comet.tsx` موديل الطيارة (إجرائي، بدون ملفات خارجية)
- `src/three/common.tsx` الكاميرا، الغيوم، الإضاءة، المؤثرات (bloom، عمق ميدان، vignette)
- `src/lib/anim.ts` منحنيات GSAP + `track()` لتايملاين حتمي
- `src/lottie/rewind.json` أيقونة Lottie (ساعة بترجع لورا)
