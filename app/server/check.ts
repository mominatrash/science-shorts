/**
 * فحص اللفظ: منقارن نص الصوت (بدون تشكيل) مع اللي سمعه whisper كلمة كلمة،
 * ومنعلّم الكلمات اللي اختلفت، خصوصاً لما ق تصير گ/ج/ك أو ض تصير ظ/د.
 */
export type WWord = {word: string; start: number; end: number; probability?: number};
export type Flag = {i: number; heard: string; expected: string; start: number; end: number; reason: string; level: 'high' | 'low'};

export const norm = (s: string) => s
  .replace(/[ً-ْٰـ]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^؀-ۿa-zA-Z0-9]/g, '').toLowerCase();

const tokens = (text: string) => text.replace(/<[^>]+>/g, ' ').split(/\s+/).map(norm).filter(Boolean);

/** محاذاة بالـLCS بين كلمات النص والكلمات المسموعة */
const align = (a: string[], b: string[]) => {
  const n = a.length, m = b.length;
  const dp = Array.from({length: n + 1}, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const pairs: [number | null, number | null][] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { pairs.push([i++, j++]); }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { pairs.push([i++, null]); }
    else { pairs.push([null, j++]); }
  }
  while (i < n) pairs.push([i++, null]);
  while (j < m) pairs.push([null, j++]);
  return pairs;
};

const swaps: [RegExp, string, string][] = [
  [/ق/g, 'گ', 'القاف انلفظت متل گ/ج'],
  [/ق/g, 'ج', 'القاف انلفظت متل گ/ج'],
  [/ق/g, 'ك', 'القاف انلفظت ك'],
  [/ق/g, 'غ', 'القاف انلفظت غ'],
  [/ض/g, 'ظ', 'الضاد انلفظت ظ'],
  [/ض/g, 'د', 'الضاد انلفظت د'],
];

export const checkPronunciation = (voiceText: string, words: WWord[], suspect: [string, string][] = []): Flag[] => {
  const exp = tokens(voiceText);
  const heard = words.map((w) => norm(w.word));
  const flags: Flag[] = [];
  const pairs = align(exp, heard);
  // كلمات انسمعت غلط: مقطع [null..] جنب [..null] بنفس المكان
  for (let k = 0; k < pairs.length; k++) {
    const [ei, hj] = pairs[k];
    if (hj === null || ei !== null) continue;
    // كلمة مسموعة ما إلها مقابل: دوّر على كلمة متوقعة مش ملاقية جنبها
    const near = [pairs[k - 1], pairs[k + 1]].find((p) => p && p[0] !== null && p[1] === null);
    const w = words[hj];
    const expected = near ? exp[near[0]!] : '';
    let reason = 'كلمة مختلفة عن السكربت';
    let level: Flag['level'] = 'low';
    for (const [re, rep, why] of swaps) if (expected && expected.replace(re, rep) === heard[hj]) { reason = why; level = 'high'; }
    flags.push({i: hj, heard: w.word.trim(), expected, start: w.start, end: w.end, reason, level});
  }
  // قاموس الكلمات المشكوك فيها من الإعدادات
  words.forEach((w, i) => {
    for (const [bad, why] of suspect) if (norm(w.word) === norm(bad)) flags.push({i, heard: w.word.trim(), expected: '', start: w.start, end: w.end, reason: why, level: 'high'});
    if ((w.probability ?? 1) < 0.35) flags.push({i, heard: w.word.trim(), expected: '', start: w.start, end: w.end, reason: 'whisper مش متأكد منها', level: 'low'});
  });
  return flags.sort((a, b) => a.start - b.start);
};

/** captions.txt (سطر = سطر كابشن) ← lines.json للـalign.py */
export const captionLines = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((t, i) => ({s: i, e: i + 0.9, text: t}));
