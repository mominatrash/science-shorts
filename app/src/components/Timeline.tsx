import React, {useEffect, useRef, useState} from 'react';

type Word = {word: string; start: number; end: number; probability?: number};
type Flag = {i: number; heard: string; expected: string; start: number; end: number; reason: string; level: 'high' | 'low'};
type Scene = {name: string; start: number; end: number; desc?: string};

/**
 * تايملاين: موجة الصوت + الكلمات (من whisper) + حدود المشاهد (بتنسحب بالماوس)
 * + علامات اللفظ المشكوك فيه. كبسة على أي مكان بتشغّل الصوت من هناك.
 */
export const Timeline: React.FC<{
  src: string; duration: number; peaks: number[]; words: Word[]; flags: Flag[]; scenes: Scene[];
  onScenes: (s: Scene[]) => void; audioRef: React.RefObject<HTMLAudioElement | null>;
}> = ({src, duration, peaks, words, flags, scenes, onScenes, audioRef}) => {
  const [pps, setPps] = useState(90); // بكسل لكل ثانية
  const [t, setT] = useState(0);
  const cv = useRef<HTMLCanvasElement>(null);
  const W = Math.max(600, Math.ceil(duration * pps));
  const H = 70;
  useEffect(() => {
    const c = cv.current; if (!c) return;
    c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#5ad1ff88';
    peaks.forEach((p, i) => { const x = (i / peaks.length) * W; const h = Math.max(1, p * H * 0.95); g.fillRect(x, (H - h) / 2, Math.max(1, W / peaks.length - 0.3), h); });
  }, [peaks, W]);
  useEffect(() => {
    const a = audioRef.current; if (!a) return;
    const on = () => setT(a.currentTime);
    a.addEventListener('timeupdate', on);
    return () => a.removeEventListener('timeupdate', on);
  }, [audioRef]);
  const seek = (sec: number, play = true) => { const a = audioRef.current; if (!a) return; a.currentTime = sec; if (play) void a.play(); };
  const x = (s: number) => s * pps;
  // سحب حدود المشاهد
  const drag = (i: number) => (e: React.MouseEvent) => {
    e.stopPropagation();
    const host = (e.currentTarget as HTMLElement).parentElement!;
    const left = host.getBoundingClientRect().left;
    const move = (ev: MouseEvent) => {
      const sec = Math.max(0, Math.min(duration, (ev.clientX - left + host.scrollLeft) / pps));
      const next = scenes.map((s) => ({...s}));
      next[i].end = +sec.toFixed(2);
      if (next[i + 1]) next[i + 1].start = next[i].end;
      onScenes(next);
    };
    const up = () => { removeEventListener('mousemove', move); removeEventListener('mouseup', up); };
    addEventListener('mousemove', move); addEventListener('mouseup', up);
  };
  const flagged = new Set(flags.map((f) => f.i));
  return (
    <div className="grid" style={{gap: 8}}>
      <div className="row">
        <audio ref={audioRef} src={src} controls style={{height: 34}} />
        <span className="muted">التكبير</span>
        <input type="range" min={30} max={260} value={pps} onChange={(e) => setPps(+e.target.value)} style={{maxWidth: 180}} />
        <span className="muted" style={{direction: 'ltr'}}>{t.toFixed(2)}s / {duration.toFixed(1)}s</span>
      </div>
      <div className="timeline" style={{direction: 'ltr'}}>
        <div style={{position: 'relative', width: W, height: 190}} onClick={(e) => {
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          seek((e.clientX - r.left) / pps);
        }}>
          {/* المشاهد */}
          {scenes.map((s, i) => (
            <div key={i} style={{position: 'absolute', top: 0, left: x(s.start), width: Math.max(2, x(s.end - s.start)), height: 34,
              background: i % 2 ? '#ff8a3d22' : '#5ad1ff1c', borderLeft: '1px solid #ffffff22', overflow: 'hidden'}}>
              <div style={{fontSize: 12, padding: '2px 6px', whiteSpace: 'nowrap', direction: 'rtl'}}>{i + 1}. {s.name}</div>
              {i < scenes.length - 1 && <div onMouseDown={drag(i)} title="اسحب" style={{position: 'absolute', right: -4, top: 0, width: 8, height: 190, cursor: 'ew-resize', background: '#ff8a3d', opacity: 0.7, zIndex: 3}} />}
            </div>
          ))}
          <canvas ref={cv} style={{position: 'absolute', top: 40, left: 0, width: W, height: H}} />
          {/* الكلمات */}
          {words.map((w, i) => (
            <div key={i} title={`${w.start.toFixed(2)}s · p=${w.probability ?? ''}`} style={{position: 'absolute', top: 116 + (i % 2) * 24, left: x(w.start),
              width: Math.max(14, x(w.end - w.start)), fontSize: 13, whiteSpace: 'nowrap', direction: 'rtl', textAlign: 'center',
              color: flagged.has(i) ? 'var(--red)' : t >= w.start && t < w.end ? 'var(--orange)' : '#c9d6e8', fontWeight: flagged.has(i) ? 900 : 600}}>
              {w.word}
            </div>
          ))}
          {/* رأس التشغيل */}
          <div style={{position: 'absolute', top: 0, bottom: 0, left: x(t), width: 2, background: 'var(--orange)', pointerEvents: 'none'}} />
        </div>
      </div>
    </div>
  );
};

export const FlagList: React.FC<{flags: Flag[]; onSeek: (s: number) => void}> = ({flags, onSeek}) => (
  <div>
    <h3>فحص اللفظ ({flags.length})</h3>
    {!flags.length && <div className="muted">ما في كلمات مشكوك فيها 👌</div>}
    {flags.map((f, i) => (
      <div key={i} className={`flag ${f.level}`} onClick={() => onSeek(Math.max(0, f.start - 0.4))}>
        <b>{f.heard}</b>{f.expected && <span className="muted"> ← المفروض: {f.expected}</span>}
        <div className="muted" style={{fontSize: 12}}>{f.reason} · {f.start.toFixed(1)}s ▶</div>
      </div>
    ))}
  </div>
);
