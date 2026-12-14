import React from 'react';
import {CapLine} from './Captions';

/**
 * Rick's Clips captions: one or two words at a time, exactly on the voice, plain white bold with a thin black
 * outline and a soft shadow, no colours, one line, centred low in the frame (about 70% down).
 * Each chunk pops in fast (a small scale settle) and is replaced by the next; nothing fades in word by word.
 */
type Chunk = {s: number; e: number; text: string};
const splitLine = (L: CapLine): Chunk[] => {
  const words = L.words.map((w) => ({at: w.at, text: w.segs.map((x) => x.t).join('')}));
  const out: {at: number; parts: string[]}[] = [];
  for (const w of words) {
    const cur = out[out.length - 1];
    // a new chunk after two words, or after a word that ends a phrase (comma, colon, full stop)
    if (!cur || cur.parts.length >= 2 || /[،,:.؟!]$/.test(cur.parts[cur.parts.length - 1])) out.push({at: w.at, parts: [w.text]});
    else cur.parts.push(w.text);
  }
  return out.map((c, i) => ({s: c.at - 0.04, e: i < out.length - 1 ? out[i + 1].at - 0.04 : L.e + 0.05, text: c.parts.join(' ').replace(/[،,:.]$/, '')}));
};
const cache = new WeakMap<CapLine[], Chunk[]>();
const chunksOf = (lines: CapLine[]) => {
  let c = cache.get(lines);
  if (!c) { c = lines.flatMap(splitLine); cache.set(lines, c); }
  return c;
};

export const ChunkCaptions: React.FC<{lines: CapLine[]; t: number; y?: number; size?: number}> = ({lines, t, y = 1344, size = 104}) => {
  const c = chunksOf(lines).find((k) => t >= k.s && t < k.e);
  if (!c) return null;
  const p = Math.min(1, (t - c.s) / 0.12);
  const sc = 0.86 + 0.14 * (1 - Math.pow(1 - p, 3)) + 0.03 * Math.sin(Math.PI * p);
  return (
    <div dir="rtl" lang="ar" style={{position: 'absolute', left: 40, right: 40, top: y - size * 0.7, display: 'flex', justifyContent: 'center',
      fontFamily: 'Cairo, sans-serif', fontSize: size, fontWeight: 900, lineHeight: 1.2, color: '#fff', whiteSpace: 'nowrap',
      WebkitTextStroke: '5px #000', paintOrder: 'stroke fill', textShadow: '0 5px 16px rgba(0,0,0,0.55)',
      transform: `scale(${sc})`, opacity: Math.min(1, p * 3)}}>
      {c.text}
    </div>
  );
};
