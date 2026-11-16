import fs from 'node:fs';
import path from 'node:path';
import {pcmToWav} from './audio.js';
import {secrets} from './store.js';

/**
 * توليد الصوت من نفس محرك AI Studio (Generate speech) عن طريق Gemini API.
 * المفتاح بينعمل من AI Studio → Get API key، وبينحفظ بـconfig/secrets.json (مش بالإعدادات العامة).
 */
export const geminiTTS = async (text: string, cfg: any, outFile: string) => {
  const key = secrets().geminiKey || process.env.GEMINI_API_KEY;
  if (!key) throw new Error('ما في مفتاح Gemini. حطه من الإعدادات ← الصوت ← المفتاح، أو اختار "أنا برفع ملف WAV".');
  const prompt = `${cfg.voice.style}\n${cfg.voice.pronunciation}\n\nRead the following Arabic text exactly as written:\n\n${text}`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.voice.ttsModel)}:generateContent`, {
    method: 'POST',
    headers: {'content-type': 'application/json', 'x-goog-api-key': key},
    body: JSON.stringify({
      contents: [{parts: [{text: prompt}]}],
      generationConfig: {responseModalities: ['AUDIO'], speechConfig: {voiceConfig: {prebuiltVoiceConfig: {voiceName: cfg.voice.voice}}}},
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 400)}`);
  const j: any = await res.json();
  const part = j.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.data);
  if (!part) throw new Error('Gemini ما رجّع صوت: ' + JSON.stringify(j).slice(0, 300));
  const rate = +(String(part.inlineData.mimeType).match(/rate=(\d+)/)?.[1] ?? 24000);
  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  fs.writeFileSync(outFile, pcmToWav(Buffer.from(part.inlineData.data, 'base64'), rate));
};
