import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {renderMediaOnWeb} from '@remotion/web-renderer';
import {PaperEpisode} from '../src/PaperEpisode';
import {T_END} from '../src/scenes/paper/world';

const VERSION = 8;
const MBPS = 40;
type Q = {fps: number; label: string};
type R = {id: string; label: string; from: number; sec: number};
const RANGES: R[] = [
  {id: 'full', label: 'الحلقة كاملة (52 ثانية)', from: 0, sec: 0},
  {id: 's0', label: 'عينة 5 ث: البداية والطي (0:00)', from: 0, sec: 5},
  {id: 's8', label: 'عينة 5 ث: البروفيسور (0:08)', from: 8, sec: 5},
  {id: 's12', label: 'عينة 5 ث: بريتني (0:12)', from: 12, sec: 5},
  {id: 's17', label: 'عينة 5 ث: العدسة (0:17)', from: 17, sec: 5},
  {id: 's29', label: 'عينة 5 ث: لفّة المناديل (0:29)', from: 29, sec: 5},
  {id: 's33', label: 'عينة 5 ث: بريتني فوق الرزمة (0:33)', from: 33, sec: 5},
  {id: 's42', label: 'عينة 5 ث: العمود والقمر (0:42)', from: 42, sec: 5},
];
const QUALITIES: Q[] = [{fps: 60, label: '1080×1920 · 60 فريم (الأفضل)'}, {fps: 30, label: '1080×1920 · 30 فريم (أسرع)'}];
const fmt = (s: number) => (isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '—');

function App() {
  const [q, setQ] = useState<Q>(QUALITIES[0]);
  const [rg, setRg] = useState<R>(RANGES[0]);
  const [state, setState] = useState<'idle' | 'rendering' | 'done' | 'error'>('idle');
  const [prog, setProg] = useState(0);
  const [frames, setFrames] = useState(0);
  const [err, setErr] = useState('');
  const [url, setUrl] = useState<string | null>(null);
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(0);
  const blobRef = useRef<Blob | null>(null);
  const lockRef = useRef<{release: () => Promise<void>} | null>(null);
  const fps = q.fps;
  const total = Math.round(T_END * fps);
  const f0 = Math.round(rg.from * fps);
  const f1 = rg.sec ? Math.min(total, f0 + Math.round(rg.sec * fps)) - 1 : total - 1;
  const count = f1 - f0 + 1;

  useEffect(() => {
    if (state !== 'rendering') return;
    const id = setInterval(() => setNow(performance.now()), 500);
    return () => clearInterval(id);
  }, [state]);

  const start = async () => {
    setState('rendering'); setErr(''); setProg(0); setFrames(0); setUrl(null);
    const st = performance.now(); setT0(st); setNow(st);
    try { lockRef.current = await (navigator as unknown as {wakeLock?: {request: (k: string) => Promise<{release: () => Promise<void>}>}}).wakeLock?.request('screen') ?? null; } catch { /* */ }
    try {
      const res = await renderMediaOnWeb({
        composition: {component: PaperEpisode as never, id: 'PaperEpisode', width: 1080, height: 1920, fps, durationInFrames: total},
        inputProps: {audio: true, web: true},
        videoCodec: 'h264', container: 'mp4', videoBitrate: MBPS * 1e6,
        hardwareAcceleration: 'no-preference', delayRenderTimeoutInMilliseconds: 60000,
        ...(f0 > 0 || f1 < total - 1 ? {frameRange: [f0, f1]} : {}),
        onProgress: (p: {progress: number; encodedFrames: number}) => { setProg(p.progress); setFrames(p.encodedFrames); },
      } as never);
      const blob = await (res as {getBlob: () => Promise<Blob>}).getBlob();
      blobRef.current = blob;
      setUrl(URL.createObjectURL(blob));
      setState('done');
    } catch (e) {
      setErr(String((e as Error)?.message || e)); setState('error');
    } finally { try { await lockRef.current?.release(); } catch { /* */ } }
  };

  const [saveMsg, setSaveMsg] = useState('');
  const [dl, setDl] = useState<{save: (o: {filename: string; data: Blob}) => Promise<void>} | null>(null);
  useEffect(() => {
    const c = (window as unknown as {claude?: {use?: (k: string) => Promise<never>}}).claude;
    if (c?.use) c.use('downloads').then((d) => setDl(d)).catch(() => setDl(null));
  }, []);
  const save = async () => {
    const blob = blobRef.current; if (!blob) return;
    setSaveMsg('');
    if (!dl) { setSaveMsg('الحفظ مش متاح هون. افتح الصفحة من claude.ai بسفاري'); return; }
    try { await dl.save({filename: `mizwala-ep27-paper-${rg.id}-${fps}fps.mp4`, data: blob}); setSaveMsg('تم الحفظ ✓'); }
    catch (e) { const code = (e as {code?: string})?.code || ''; setSaveMsg(code === 'declined' ? 'انلغى الحفظ' : code === 'rate_limited' ? 'استنى شوي وجرّب كمان مرة' : 'ما زبط الحفظ: ' + code); }
  };

  const elapsed = (now - t0) / 1000;
  const eta = prog > 0.01 ? elapsed / prog - elapsed : NaN;
  const speed = elapsed > 0 ? frames / elapsed : 0;
  const busy = state === 'rendering';
  return (
    <div className="wrap">
      <h1>ريندر حلقة الورقة (ep27)</h1>
      <div className="ver">نسخة {VERSION} · 52 ثانية · ريندر كامل متواصل</div>
      <label>الجودة</label>
      <select value={fps} disabled={busy} onChange={(e) => setQ(QUALITIES.find((x) => x.fps === Number(e.target.value))!)}>
        {QUALITIES.map((x) => <option key={x.fps} value={x.fps}>{x.label}</option>)}
      </select>
      <label>شو بدك ترندر</label>
      <select value={rg.id} disabled={busy} onChange={(e) => setRg(RANGES.find((x) => x.id === e.target.value)!)}>
        {RANGES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
      </select>
      <button className="go" disabled={busy} onClick={start}>{state === 'done' ? 'ريندر من جديد' : 'ابدأ الريندر'}</button>
      {state !== 'idle' && (
        <div className="panel">
          <div className="pct">{(prog * 100).toFixed(2)}%</div>
          <div className="bar"><div style={{width: `${prog * 100}%`}} /></div>
          <div className="row"><span>الفريمات</span><b>{frames} / {count}</b></div>
          <div className="row"><span>مكان الفيديو</span><b>{((f0 + frames) / fps).toFixed(2)} ث</b></div>
          <div className="row"><span>السرعة</span><b>{speed.toFixed(2)} فريم/ث</b></div>
          <div className="row"><span>الوقت المنقضي</span><b>{fmt(elapsed)}</b></div>
          <div className="row"><span>الباقي تقريباً</span><b>{state === 'done' ? '0:00' : fmt(eta)}</b></div>
          <div className="row"><span>الجودة</span><b>1080×1920 · {fps}fps · H.264 · {MBPS} Mbps</b></div>
        </div>
      )}
      {busy && <p className="hint">خلي الشاشة مفتوحة وسفاري قدامك لحد ما يخلص.</p>}
      {state === 'done' && url && (
        <>
          <video src={url} controls playsInline />
          <button className="go" onClick={save}>حفظ الفيديو</button>
          {saveMsg && <p className="hint">{saveMsg}</p>}
        </>
      )}
      {state === 'error' && <p className="err">صار خطأ: {err}</p>}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
