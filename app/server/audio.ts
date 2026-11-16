import fs from 'node:fs';

/**
 * قراءة WAV بدون مكتبات. ملفات AI Studio هيدرها مش نظامي أحياناً (حجم الـdata غلط)،
 * فمندوّر على chunk اسمه data ومنقرا لآخر الملف إذا الحجم مش منطقي.
 */
export const readWav = (file: string) => {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF') throw new Error('مش ملف WAV');
  let off = 12, channels = 1, rate = 24000, bits = 16, data: Buffer | null = null;
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4);
    let size = b.readUInt32LE(off + 4);
    if (id === 'fmt ') { channels = b.readUInt16LE(off + 10); rate = b.readUInt32LE(off + 12); bits = b.readUInt16LE(off + 22); }
    if (id === 'data') {
      if (size === 0 || off + 8 + size > b.length) size = b.length - off - 8;
      data = b.subarray(off + 8, off + 8 + size);
      break;
    }
    off += 8 + size + (size % 2);
  }
  if (!data) throw new Error('ما لقيت data بالـWAV');
  const frames = Math.floor(data.length / (channels * (bits / 8)));
  return {channels, rate, bits, data, frames, duration: frames / rate};
};

/** قمم الموجة لرسم التايملاين */
export const peaks = (file: string, n = 1600) => {
  const w = readWav(file);
  if (w.bits !== 16) return {duration: w.duration, peaks: []};
  const step = Math.max(1, Math.floor(w.frames / n));
  const out: number[] = [];
  for (let i = 0; i < w.frames; i += step) {
    let m = 0;
    for (let k = i; k < Math.min(w.frames, i + step); k += 4) {
      const v = Math.abs(w.data.readInt16LE(k * w.channels * 2)) / 32768;
      if (v > m) m = v;
    }
    out.push(+m.toFixed(3));
  }
  return {duration: w.duration, peaks: out};
};

/** PCM خام (16bit mono) ← ملف WAV نظامي */
export const pcmToWav = (pcm: Buffer, rate = 24000) => {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
};
