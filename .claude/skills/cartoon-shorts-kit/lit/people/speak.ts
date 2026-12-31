/**
 * People who say their line: the mouth goes with the words of the voice.
 *     import words from './words.json';                       // [{ w, a, b }], seconds, as the captions use them
 *     const said = speech(words, 36.3, 38.7);                // his words, from-to in the film; times inside are the take's: second 0 is `from`
 *     F.mouth = said(t) ?? F.mouth;                          // after beats(): eyes and brows stay the beats' business
 * Five shapes are enough, each stands for two or three frames. Between words the lips meet; before and after the line he keeps his own mouth.
 */
import type { Said } from './draw';

export type Word = { w: string; a: number; b: number };
const SHAPE: [RegExp, Said][] = [
  [/[ابتثجحخدذرزسشصضطظعغفقكلمنهوي]/, 'say_e'], // the rest of the consonants: teeth close, lips broad
  [/[a-z0-9٠-٩]/i, 'say_e'],
  [/[اآأإىةعحهخغaA]/, 'say_a'],
  [/[وؤقطصضouwqOUWQ]/, 'say_u'],
  [/[فظfvFV]/, 'say_f'],
  [/[مبmbpMBP]/, 'say_m'],
];
const shapeOf = (c: string): Said | undefined => SHAPE.reduce((q, [r, s]) => (r.test(c) ? s : q), undefined as Said | undefined);
const vowel = (c: string) => /[اآأإىةويؤئaeiouy]/i.test(c);

/** the shapes of one word: short vowels are not written in Arabic, so the mouth opens between two consonants */
export function shapes(word: string): Said[] {
  const o: Said[] = [],
    letters = [...word].filter((c) => shapeOf(c));
  letters.forEach((c, i) => {
    const s = shapeOf(c)!;
    if (o.at(-1) !== s) o.push(s);
    if (i < letters.length - 1 && !vowel(c) && !vowel(letters[i + 1]) && o.at(-1) !== 'say_a') o.push('say_a');
  });
  return o;
}

export function speech(words: Word[], from = 0, to = 1e9, { fps = 30, least = 2 } = {}) {
  const mine = words.filter((w) => w.a >= from - 0.01 && w.a < to).map((w) => ({ ...w, a: w.a - from, b: w.b - from })),
    list: [number, Said][] = [];
  mine.forEach((w, i) => {
    const all = shapes(w.w),
      room = Math.max(1, Math.floor(((w.b - w.a) * fps) / least)), // so many shapes fit in
      n = Math.min(all.length, room);
    for (let q = 0; q < n; q++) list.push([w.a + ((w.b - w.a) * q) / n, all[Math.floor((q * all.length) / n)]]);
    const next = mine[i + 1];
    if (next && next.a - w.b > 0.05) list.push([w.b, 'say_m']);
  });
  const end = mine.at(-1)?.b ?? -1;
  return (t: number): Said | undefined => {
    if (!list.length || t < list[0][0] - 1e-6 || t >= end) return undefined;
    let q = 0;
    while (q + 1 < list.length && list[q + 1][0] <= t + 1e-6) q++;
    return list[q][1];
  };
}
