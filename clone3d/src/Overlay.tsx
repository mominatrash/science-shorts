import React from 'react';
import { AbsoluteFill } from 'remotion';
import { CAPTIONS, HUD, seg, backOut, easeOut3, T, clamp } from './timeline';

// Sizes are authored for 720x1280 and scaled by `s`.
export const Captions: React.FC<{ t: number; s: number }> = ({ t, s }) => {
  let cur = -1;
  for (let i = 0; i < CAPTIONS.length; i++) if (CAPTIONS[i].t <= t) cur = i;
  if (cur < 0) return null;
  const c = CAPTIONS[cur];
  const k = seg(t, c.t, c.t + 0.1);
  const sc = 0.82 + 0.18 * backOut(k);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 860 * s, display: 'flex', justifyContent: 'center', transform: `translateY(-50%) scale(${sc})` }}>
      <div style={{ fontFamily: 'Mont', fontWeight: 800, fontSize: 43 * s, letterSpacing: -0.3 * s, whiteSpace: 'nowrap', lineHeight: 1 }}>
        {c.words.map((w, i) => (
          <span key={i} style={{
            color: w.hi ? '#ffd23f' : '#ffffff',
            WebkitTextStroke: `${7 * s}px #0b0b0b`, paintOrder: 'stroke fill',
            textShadow: `0 ${3 * s}px ${6 * s}px rgba(0,0,0,0.45)`,
            marginRight: i < c.words.length - 1 ? 11 * s : 0,
          }}>{w.w}</span>
        ))}
      </div>
    </div>
  );
};

export const Hud: React.FC<{ t: number; s: number }> = ({ t, s }) => {
  let cur = -1;
  for (let i = 0; i < HUD.length; i++) if (HUD[i].t <= t) cur = i;
  if (cur < 0) return null;
  const h = HUD[cur];
  const slide = easeOut3(seg(t, HUD[0].t - 0.04, HUD[0].t + 0.22));
  const pop = seg(t, h.t, h.t + 0.12);
  return (
    <div style={{
      position: 'absolute', left: 44 * s, top: 168 * s, width: 268 * s, height: 84 * s,
      transform: `translateX(${(1 - slide) * -330 * s}px)`,
      background: 'rgba(18,27,52,0.93)', border: `${1.5 * s}px solid rgba(214,196,120,0.75)`, borderRadius: 9 * s,
      boxSizing: 'border-box', padding: `${12 * s}px ${15 * s}px`, boxShadow: `0 ${4 * s}px ${14 * s}px rgba(0,0,0,0.25)`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 * s, fontFamily: 'JBM', fontWeight: 500, fontSize: 14.5 * s, color: '#cfd6e6', letterSpacing: 0.5 * s }}>
        <span style={{ marginRight: 12 * s }}>LAYER 0{h.n}/06</span>
        {Array.from({ length: 6 }).map((_, i) => {
          const on = i < h.n;
          const isNew = i === h.n - 1;
          return (
            <span key={i} style={{
              width: 11 * s, height: 11 * s, borderRadius: 2 * s, display: 'inline-block',
              background: on ? '#f5c832' : '#3a4870',
              transform: isNew ? `scale(${0.6 + 0.4 * backOut(pop)})` : undefined,
            }} />
          );
        })}
      </div>
      <div style={{ fontFamily: 'Mont', fontWeight: 900, fontSize: 30 * s, color: '#fff', marginTop: 6 * s, letterSpacing: 0.2 * s, lineHeight: 1 }}>{h.name}</div>
    </div>
  );
};

// Soft haze moments (no hard flashes)
export const Haze: React.FC<{ t: number }> = ({ t }) => {
  const a1 = Math.sin(clamp((t - T.hazeA) / (T.hazeB - T.hazeA)) * Math.PI) * 0.55;
  const a2 = t >= T.light - 0.05 ? Math.max(0, 0.9 * (1 - Math.pow((t - (T.light - 0.05)) / 0.13, 1.2))) * clamp((t - (T.light - 0.07)) / 0.03) : 0;
  return (
    <>
      {a1 > 0.001 && <AbsoluteFill style={{ background: '#cfdcec', opacity: a1 }} />}
      {a2 > 0.001 && <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, #f4f7fb 0%, #dbe5ef 60%, #c9d7e6 100%)', opacity: a2 }} />}
    </>
  );
};
