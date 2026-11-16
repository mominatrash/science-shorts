import {Episode, paths} from './episodes.js';

/**
 * بناء رسائل Claude لكل مرحلة. المرجع الأساسي دايماً PROMPT_new_episode.md (نفس قواعدك)،
 * وفوقه: الوضع، والإعدادات الحالية (بتغلب على البرومبت إذا اختلفوا)، ومهمة المرحلة.
 */
const settingsBlock = (cfg: any) => {
  const s = cfg.script, v = cfg.voice, b = cfg.brand, c = cfg.captions, cam = cfg.camera, bl = cfg.blender;
  return `## الإعدادات الحالية (من البرنامج؛ إذا اختلفت عن البرومبت، الإعدادات هي اللي بتمشي)
- اللهجة: ${s.dialect}
- الطول: ${s.minWords}–${s.maxWords} كلمة، الأفضل ${s.targetWords}، سرعة الصوت ${s.wordsPerSec} كلمة/ثانية
- كلمات ممنوعة: ${s.banned.join('، ') || 'ما في'}
- بدائل: ${s.replace.map(([a, b]: string[]) => `${a} ← ${b}`).join('، ')}
- قواعد البناء: ${s.rules}
- الصوت: ${v.voice}، أسلوب: ${v.style} | لفظ: ${v.pronunciation}
- الهوية: خلفية ${b.bg0} → ${b.bg1} → ${b.bg2}، تمييز o=${b.orange} c=${b.cyan} r=${b.red}، الخط ${b.font}، العالم: ${b.world}${b.hdri ? `، HDRI: ${b.hdri}` : ''}${b.noFlash ? '، ممنوع الوميض' : ''}
- الكابشن: top ${c.top}px، حجم ${c.size}، ظل ${c.style}، ${c.englishDigits ? 'أرقام إنجليزية' : 'أرقام عربية'}
- الكاميرا: DOF ${cam.dof ? `on (bokeh ${cam.bokeh}, focusRange ${cam.focusRange})` : 'off'}، motion blur ${cam.motionBlur} (${cam.mbSamples} samples, ${cam.mbShutter}°)، shake ${cam.shake}، bloom ${cam.bloom}، vignette ${cam.vignette}، AO ${cam.ao}، انتقال ${cam.transition}
- الريندر: ${cfg.render.width}×${cfg.render.height} @ ${cfg.render.fps}fps
- Blender: ${bl.engine} ${bl.fps}fps، بحد أقصى ${bl.maxShots} لقطات × ${bl.maxShotSec} ثواني`;
};

const header = (ep: Episode, cfg: any) => `انت شغّال ضمن برنامج إنتاج الحلقات. الحلقة: ${ep.id} — "${ep.title}".
اقرأ PROMPT_new_episode.md بجذر المشروع: هو المرجع لكل القواعد (الدقة، الأسلوب، الجودة، الهوية).
الوضع: ${cfg.mode.name} — ${cfg.mode.description}
تعليمات الوضع: ${cfg.mode.instructions}
${cfg.mode.reference ? `الحلقة المرجعية للجودة: ${cfg.mode.reference}` : ''}

${settingsBlock(cfg)}

ملفات الحلقة بمجلد episodes/${ep.id}/ (البرنامج بيعرضها ويعدّل عليها). الإعدادات الكاملة كـJSON بـ studio/src/generated/${ep.id}.settings.json.
مهم: ما تسأل أسئلة وما تستنى رد بنص المرحلة؛ اعمل المهمة كاملة، وبالآخر اكتب ملخص قصير بالشامي (شو انعمل، وأي ملاحظة أو سؤال).`;

export const stagePrompt = (stage: string, ep: Episode, cfg: any, extra = '') => {
  const p = paths(ep);
  const tasks: Record<string, string> = {
    script: `## المهمة: السكربت
الموضوع/الفكرة: ${ep.topic}
اكتب السكربت حسب القسم ٢ بالبرومبت والإعدادات فوق، وتأكد من كل رقم بالبحث. اكتب هالملفات:
- episodes/${ep.id}/script.md: السكربت كامل (عدد الكلمات، "ليش هيك (للخوارزمية)"، "أفكار للمشاهد (3D)"). وانسخه كمان لـ studio/${ep.id}_script.md
- episodes/${ep.id}/voice.txt: نسخة الصوت بالتشكيل بس (نص خام، بدون عناوين)
- episodes/${ep.id}/captions.txt: نسخة الكابشن، كل سطر = سطر كابشن، بوسوم <o> <c> <r>، أرقام إنجليزية
- episodes/${ep.id}/sources.md: الأرقام ومصادرها مع الروابط
إذا في معلومة مش متأكد منها، قولها بالملخص.`,
    fromAudio: `## المهمة: السكربت من ملف صوت جاهز
ما في سكربت مكتوب؛ في تعليق صوتي جاهز: ${p.vo}. اللي انقال (whisper، كلمة كلمة مع التوقيت) بـ ${p.words}.
الموضوع حسب المستخدم: ${ep.topic}
الصوت ما بيتغيّر، فاشتغل على اللي انقال بالزبط. اكتب:
- episodes/${ep.id}/voice.txt: النص متل ما انقال (صلّح بس أخطاء whisper الواضحة بالإملاء، من غير ما تغيّر الكلام)
- episodes/${ep.id}/captions.txt: نسخة الكابشن، كل سطر = سطر كابشن (جملة قصيرة)، بنفس كلمات الصوت وترتيبها بالزبط (عشان المطابقة)، مع وسوم <o> <c> <r> للكلمات المهمة، وأرقام إنجليزية
- episodes/${ep.id}/script.md: النص + مراجعة حسب القسم ٢ (الدقة أولاً: أي معلومة غلط أو مشكوك فيها قولها بوضوح، مع إنو الصوت ما رح يتغيّر) + "أفكار للمشاهد (3D)" + "ليش هيك (للخوارزمية)"
- episodes/${ep.id}/sources.md: الأرقام ومصادرها (تأكد بالبحث)
بالملخص قلّي إذا في معلومة غلط بالصوت لازم ينعاد تسجيلها.`,
    design: `## المهمة: تصميم المشاهد
الصوت: ${p.vo}. توقيت الكلمات: ${p.words}. الكابشن المطابق: ${p.capWords}.
قسّم الحلقة لمشاهد (5–8) حسب توقيت الكلمات الحقيقي، وابنِ composition اسمها ${p.comp} وسجّلها بـ studio/src/Root.tsx (props: audio='${ep.id}/mix.wav'، والصوت الأصلي ${ep.id}/vo.wav لحد ما يجهز المكس).
اقرأ الإعدادات من studio/src/generated/${ep.id}.settings.json (ألوان، كابشن، كاميرا، motion blur...) بدل ما تكتبها ثابتة.
اكتب episodes/${ep.id}/scenes.json: [{"name","start","end","desc"}] بالثواني، و episodes/${ep.id}/sfx.json: ["slap:5.3:-18", ...] (قليلة وواطية).
بعد ما تخلص، شغّل npx tsc --noEmit بـstudio وصلّح الأخطاء. ما تعمل ريندر كامل (البرنامج بيعمله).`,
    cover: `## المهمة: صورة الكفر
اعمل Still composition اسمها ${p.cover} (متل FlyCover.tsx) حسب القسم ٥، وسجّلها بـRoot.tsx. البرنامج بيرندرها لـ ${p.coverPng}.`,
    post: `## المهمة: كابشن النشر وملاحظات الرفع
حسب القسم ٤ وقواعد النشر: ${cfg.publish.rules} عدد الخيارات ${cfg.publish.options}، الهاشتاغات ${cfg.publish.hashtags}.
اكتبهم بـ episodes/${ep.id}/post.md. كل معلومة لازم تطابق السكربت (episodes/${ep.id}/script.md).`,
    revise: `## طلب تعديل
عدّل بس اللي مطلوب، وما تغيّر شي تاني.`,
  };
  return `${header(ep, cfg)}\n\n${tasks[stage] ?? tasks.revise}${extra ? `\n\n## ملاحظات المستخدم\n${extra}` : ''}`;
};

export const commentPrompt = (ep: Episode, frame: number, text: string, still?: string) =>
  `ملاحظة على الحلقة ${ep.id}، composition ${paths(ep).comp}، الفريم ${frame} (الثانية ${(frame / 60).toFixed(2)}):
"${text}"
${still ? `صورة الفريم: ${still}` : ''}
صلّح هالشي بس، وطلّع صورة من نفس الفريم بعد التعديل (studio/scripts/shots.sh) وتأكد إنه انحل.`;
