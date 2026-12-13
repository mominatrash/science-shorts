import React from 'react';
import {BRAND, P, clamp, ease} from '../lib/anim';

export type CapWord = {segs: {t: string; c: '' | 'o' | 'c' | 'r'}[]; at: number};
export type CapLine = {s: number; e: number; style?: string; words: CapWord[]};

const COL: Record<string, string> = {o: BRAND.orange, c: BRAND.cyan, r: BRAND.red};
// للخلفيات الفاتحة: ألوان أغمق شوي وظل حدود قوي عشان الكلام يضل مقروء
const COL_LIGHT: Record<string, string> = {o: '#ff7a1f', c: '#21b4f2', r: '#ff3b50'};
const EDGE = '0 0 3px #0a0f18cc, 0 2px 4px #0a0f18aa, 0 6px 22px #0a0f1880';

/**
 * كابشن فوق (top 330px)، كل كلمة بتطلع لحظة ما تنقال (توقيت whisper).
 * الكلمات الملونة بتعمل "pop" مع توهج بلونها.
 */
export const Captions: React.FC<{lines: CapLine[]; t: number; top?: number; blur?: boolean; light?: boolean; colors?: Record<string, string>; size?: number; weight?: number; accentEdge?: string; edge?: string}> = ({lines, t, top = 330, blur = true, light = false, colors, size = 78, weight = 800, accentEdge, edge = EDGE}) => {
  const col = colors ?? (light ? COL_LIGHT : COL);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top, height: 420}}>
      {lines.map((L, li) => {
        if (t < L.s - 0.02 || t > L.e + 0.02) return null;
        const out = P(t, L.e - 0.22, L.e, 'power2.in');
        const small = L.style === 'small';
        return (
          <div key={li} dir="rtl" lang="ar"
            style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', textAlign: 'center',
              fontSize: small ? 46 : size, fontWeight: small ? 700 : weight, lineHeight: 1.32, color: small ? '#ffffffcc' : '#fff',
              textShadow: light ? edge : '0 6px 30px #000a', opacity: 1 - out, transform: `translateY(${-30 * out}px)`}}>
            <div>
              {L.words.map((w, wi) => {
                const at = w.at - 0.06;
                const accent = w.segs.find((s) => s.c)?.c;
                const p = clamp((t - at) / (accent ? 0.42 : 0.3));
                const pe = accent ? ease('back.out(2.4)')(p) : ease('power3.out')(p);
                const op = clamp(p * 2.2);
                // نبضة خفيفة للكلمة اللي عم تنقال هلأ
                const next = L.words[wi + 1]?.at ?? L.e;
                const speaking = t >= at && t < next - 0.06 ? 1 : 0;
                const glow = accent ? (light ? accentEdge ?? edge : `0 0 ${28 * op}px ${col[accent]}99, 0 6px 30px #000a`) : undefined;
                return (
                  <React.Fragment key={wi}>
                    <span style={{display: 'inline-block', whiteSpace: 'pre', opacity: op,
                      transform: `translateY(${(1 - pe) * 40}px) scale(${0.9 + 0.1 * pe + 0.025 * speaking})`,
                      filter: blur && p < 1 ? `blur(${(1 - p) * 9}px)` : undefined}}>
                      {w.segs.map((s, si) => (
                        <span key={si} style={{color: s.c ? col[s.c] : undefined, textShadow: s.c ? glow : undefined,
                          // مدى أرقام (متل 200–300) لازم ينقرا من الشمال لليمين جوا السطر العربي
                          ...(/\d[–-]\d/.test(s.t) ? {direction: 'ltr' as const, unicodeBidi: 'isolate' as const} : {})}}>{s.t}</span>
                      ))}
                    </span>
                    {wi < L.words.length - 1 ? ' ' : null}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
