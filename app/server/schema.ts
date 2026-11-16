/**
 * وصف كل إعداد بالبرنامج. الواجهة بتبني شاشات الإعدادات من هالملف لحالها،
 * فأي إعداد جديد بينضاف هون بس (مع قيمته الافتراضية بـ config/defaults.json).
 */
export type Field = {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'color' | 'select' | 'bool' | 'list' | 'pairs';
  help?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: {value: string; label: string}[];
};
export type Group = {id: string; title: string; icon: string; fields: Field[]};

const voices = ['Puck', 'Fenrir', 'Charon', 'Kore', 'Orus', 'Zephyr'].map((v) => ({value: v, label: v}));

export const SCHEMA: Group[] = [
  {
    id: 'brand', title: 'الهوية البصرية', icon: '🎨', fields: [
      {key: 'bg0', label: 'الخلفية: المركز', type: 'color'},
      {key: 'bg1', label: 'الخلفية: النص', type: 'color'},
      {key: 'bg2', label: 'الخلفية: الأطراف', type: 'color'},
      {key: 'orange', label: 'لون التمييز o', type: 'color'},
      {key: 'cyan', label: 'لون التمييز c', type: 'color'},
      {key: 'red', label: 'لون التمييز r', type: 'color'},
      {key: 'font', label: 'الخط', type: 'text', help: 'ملف بـstudio/public/fonts'},
      {key: 'world', label: 'العالم (الخلفية)', type: 'select', options: [
        {value: 'gradient', label: 'تدرّج الهوية (الأصلي)'}, {value: 'blinds', label: 'ضو ستارة'}, {value: 'desk', label: 'طاولة عالِم'},
        {value: 'sweep', label: 'ورق استوديو'}, {value: 'bokeh', label: 'أضواء مضبّشة'}, {value: 'room', label: 'غرفة حقيقية (HDRI)'}]},
      {key: 'hdri', label: 'إضاءة البيئة (HDRI)', type: 'text', help: 'اسم من Poly Haven، فاضي = الإضاءة المبنية بالكود'},
      {key: 'noFlash', label: 'ممنوع الوميض', type: 'bool'},
    ],
  },
  {
    id: 'captions', title: 'الكابشن', icon: '💬', fields: [
      {key: 'top', label: 'البعد من فوق (px)', type: 'number', min: 100, max: 900},
      {key: 'size', label: 'حجم الخط', type: 'number', min: 40, max: 120},
      {key: 'weight', label: 'سماكة الخط', type: 'number', min: 400, max: 1000, step: 100},
      {key: 'blur', label: 'دخول الكلمة بتضبيش', type: 'bool'},
      {key: 'pop', label: 'نطّة الكلمة الملوّنة', type: 'bool'},
      {key: 'style', label: 'الظل', type: 'select', options: [{value: 'soft', label: 'ظل ناعم'}, {value: 'edge', label: 'حدود غامقة (للخلفيات الفاتحة)'}]},
      {key: 'englishDigits', label: 'أرقام إنجليزية', type: 'bool'},
    ],
  },
  {
    id: 'camera', title: 'الكاميرا والعدسة', icon: '🎥', fields: [
      {key: 'dof', label: 'عمق الميدان (DOF)', type: 'bool'},
      {key: 'bokeh', label: 'قوة التضبيش', type: 'number', min: 0, max: 10, step: 0.1},
      {key: 'focusRange', label: 'مدى المنطقة الحادة', type: 'number', min: 0.05, max: 5, step: 0.05, help: 'أصغر = خلفية مضبّشة أكتر'},
      {key: 'motionBlur', label: 'Motion blur', type: 'select', options: [{value: 'off', label: 'مطفي'}, {value: 'fast', label: 'بس بالحركات السريعة'}, {value: 'all', label: 'كل الفيديو (بطيء جداً)'}]},
      {key: 'mbSamples', label: 'عدد عيّنات الـblur', type: 'number', min: 2, max: 12},
      {key: 'mbShutter', label: 'فتحة الغالق (درجة)', type: 'number', min: 45, max: 360, step: 15},
      {key: 'shake', label: 'اهتزاز عند الصدمات', type: 'number', min: 0, max: 40},
      {key: 'bloom', label: 'Bloom', type: 'number', min: 0, max: 2, step: 0.05},
      {key: 'vignette', label: 'Vignette', type: 'number', min: 0, max: 1, step: 0.05},
      {key: 'ao', label: 'ظل التلامس (AO)', type: 'number', min: 0, max: 4, step: 0.1},
      {key: 'transition', label: 'الانتقال بين المشاهد', type: 'select', options: [{value: 'zoomBlur', label: 'Zoom blur'}, {value: 'clearZoom', label: 'Zoom بدون blur'}]},
    ],
  },
  {
    id: 'script', title: 'السكربت', icon: '✍️', fields: [
      {key: 'dialect', label: 'اللهجة', type: 'textarea'},
      {key: 'minWords', label: 'أقل عدد كلمات', type: 'number', min: 50, max: 400},
      {key: 'maxWords', label: 'أكتر عدد كلمات', type: 'number', min: 50, max: 400},
      {key: 'targetWords', label: 'الهدف', type: 'text', help: 'مثلاً 130-145'},
      {key: 'wordsPerSec', label: 'سرعة الصوت (كلمة/ثانية)', type: 'number', min: 1, max: 4, step: 0.1},
      {key: 'banned', label: 'كلمات ممنوعة', type: 'list'},
      {key: 'replace', label: 'بدائل الكلمات', type: 'pairs', help: 'الكلمة ← بديلها'},
      {key: 'rules', label: 'قواعد البناء والوصول', type: 'textarea'},
      {key: 'ideas', label: 'قواعد اقتراح الأفكار', type: 'textarea'},
    ],
  },
  {
    id: 'voice', title: 'الصوت', icon: '🎙️', fields: [
      {key: 'source', label: 'مصدر الصوت', type: 'select', options: [{value: 'gemini', label: 'AI Studio (Gemini API) أوتوماتيك'}, {value: 'manual', label: 'أنا برفع ملف WAV'}]},
      {key: 'voice', label: 'الصوت', type: 'select', options: voices},
      {key: 'ttsModel', label: 'موديل TTS', type: 'text', help: 'نفس الموديل اللي بـAI Studio → Generate speech'},
      {key: 'style', label: 'تعليمات الأسلوب', type: 'textarea'},
      {key: 'pronunciation', label: 'تعليمات اللفظ', type: 'textarea'},
      {key: 'whisperModel', label: 'موديل whisper', type: 'select', options: ['small', 'medium', 'large-v3'].map((v) => ({value: v, label: v}))},
      {key: 'suspect', label: 'لفظ مشكوك فيه', type: 'pairs', help: 'اللي سمعه whisper ← شو بيعني (متل ولجوا ← ق انلفظت گ)'},
    ],
  },
  {
    id: 'sfx', title: 'المؤثرات الصوتية', icon: '🔊', fields: [
      {key: 'enabled', label: 'مؤثرات', type: 'bool'},
      {key: 'gainDb', label: 'العلو الافتراضي (dB)', type: 'number', min: -40, max: 0},
      {key: 'music', label: 'موسيقى', type: 'bool'},
      {key: 'loudness', label: 'توحيد العلو (LUFS)', type: 'number', min: -24, max: -8},
    ],
  },
  {
    id: 'render', title: 'الريندر', icon: '⚙️', fields: [
      {key: 'fps', label: 'فريم بالثانية', type: 'number', min: 24, max: 60},
      {key: 'width', label: 'العرض', type: 'number'},
      {key: 'height', label: 'الطول', type: 'number'},
      {key: 'crf', label: 'الجودة (CRF، أقل = أحسن)', type: 'number', min: 10, max: 30},
      {key: 'concurrency', label: 'Concurrency', type: 'number', min: 1, max: 8},
      {key: 'timeoutMs', label: 'مهلة الفريم (ms)', type: 'number'},
      {key: 'cleanTemp', label: 'امسح الملفات المؤقتة بعد كل ريندر', type: 'bool'},
      {key: 'previewMaxMB', label: 'حجم نسخة المعاينة (MB)', type: 'number'},
    ],
  },
  {
    id: 'blender', title: 'Blender', icon: '🧊', fields: [
      {key: 'exe', label: 'مسار Blender', type: 'text'},
      {key: 'engine', label: 'المحرك', type: 'select', options: [{value: 'BLENDER_EEVEE', label: 'EEVEE (سريع)'}, {value: 'CYCLES', label: 'Cycles (بطيء جداً على كرتك)'}]},
      {key: 'fps', label: 'فريم بالثانية', type: 'number', min: 24, max: 60},
      {key: 'samples', label: 'Samples', type: 'number', min: 4, max: 256},
      {key: 'maxShots', label: 'أكتر عدد لقطات بالحلقة', type: 'number', min: 0, max: 10},
      {key: 'maxShotSec', label: 'أطول لقطة (ثواني)', type: 'number', min: 1, max: 20},
    ],
  },
  {
    id: 'claude', title: 'Claude', icon: '🤖', fields: [
      {key: 'exe', label: 'أمر claude', type: 'text', help: 'المسار أو الاسم إذا بالـPATH'},
      {key: 'permission', label: 'الصلاحيات', type: 'select', options: [{value: 'acceptEdits', label: 'يعدّل ملفات المشروع بدون ما يسأل'}, {value: 'default', label: 'يسأل قبل كل شي'}]},
      {key: 'modelScript', label: 'موديل مرحلة السكربت', type: 'text', help: 'فاضي = الافتراضي'},
      {key: 'modelDesign', label: 'موديل مرحلة التصميم', type: 'text'},
      {key: 'modelRoutine', label: 'موديل الشغلات الروتينية', type: 'text'},
      {key: 'freshSessionPerStage', label: 'جلسة جديدة لكل مرحلة (بيوفّر باللمت)', type: 'bool'},
    ],
  },
  {
    id: 'stages', title: 'المراحل', icon: '🧭', fields: [
      {key: 'approveScript', label: 'موافقتي على السكربت', type: 'bool'},
      {key: 'approveVoice', label: 'موافقتي على الصوت', type: 'bool'},
      {key: 'approveScenes', label: 'موافقتي على صور المشاهد', type: 'bool'},
      {key: 'approveFinal', label: 'موافقتي على الفيديو النهائي', type: 'bool'},
      {key: 'cover', label: 'صورة كفر', type: 'bool'},
      {key: 'postCaption', label: 'كابشن النشر', type: 'bool'},
    ],
  },
  {
    id: 'publish', title: 'النشر', icon: '📣', fields: [
      {key: 'hashtags', label: 'عدد الهاشتاغات', type: 'text', help: 'مثلاً 3-5'},
      {key: 'options', label: 'عدد خيارات الكابشن', type: 'number', min: 1, max: 5},
      {key: 'rules', label: 'قواعد كابشن النشر', type: 'textarea'},
      {key: 'handle', label: 'اسم الصفحة', type: 'text'},
    ],
  },
];

/** إعدادات خاصة بكل وضع (بتنضاف فوق الإعدادات العامة) */
export const MODE_FIELDS: Field[] = [
  {key: 'name', label: 'اسم الوضع', type: 'text'},
  {key: 'description', label: 'وصف', type: 'textarea'},
  {key: 'engine', label: 'المحرك الأساسي', type: 'select', options: [{value: 'three', label: 'three.js بس'}, {value: 'hybrid', label: 'three.js + لقطات Blender'}, {value: 'blender', label: 'Blender بالأساس'}]},
  {key: 'onlineAssets', label: 'موديلات وخامات من النت (Poly Haven)', type: 'bool'},
  {key: 'reference', label: 'حلقة مرجعية للجودة', type: 'text', help: 'مثلاً FlyEpisode'},
  {key: 'instructions', label: 'تعليمات التصميم لـClaude', type: 'textarea'},
];
