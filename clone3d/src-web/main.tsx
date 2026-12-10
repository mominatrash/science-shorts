import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { renderMediaOnWeb } from '@remotion/web-renderer';
import { Clone } from '../src/Clone';

const VERSION = 12;
const QS = new URLSearchParams(location.search);
const TEST = Number(QS.get('test') || 0);
const START = Number(QS.get('start') || 0);
type Q = { id: string; label: string; w: number; h: number; fps: number; frames: number; mbps: number };
const QUALITIES: Q[] = [
  { id: 'ref', label: '720×1280 · 30fps (نفس مقاس الأصلي)', w: 720, h: 1280, fps: 30, frames: 300, mbps: 10 },
  { id: 'hd', label: '1080×1920 · 30fps', w: 1080, h: 1920, fps: 30, frames: 300, mbps: 20 },
  { id: 'hd60', label: '1080×1920 · 60fps', w: 1080, h: 1920, fps: 60, frames: 600, mbps: 24 },
];

const fmt = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '—');

function App() {
  const [q, setQ] = useState<Q>(QUALITIES.find((x) => x.id === QS.get('q')) || QUALITIES[0]);
  const [state, setState] = useState<'idle' | 'rendering' | 'done' | 'error'>('idle');
  const [prog, setProg] = useState(0);
  const [frames, setFrames] = useState(0);
  const [err, setErr] = useState('');
  const [url, setUrl] = useState<string | null>(null);
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(0);
  const blobRef = useRef<Blob | null>(null);
  const lockRef = useRef<any>(null);

  useEffect(() => {
    if (state !== 'rendering') return;
    const id = setInterval(() => setNow(performance.now()), 500);
    return () => clearInterval(id);
  }, [state]);

  const start = async () => {
    setState('rendering'); setErr(''); setProg(0); setFrames(0); setUrl(null);
    const st = performance.now(); setT0(st); setNow(st);
    try { lockRef.current = await (navigator as any).wakeLock?.request('screen'); } catch {}
    try {
      const res = await renderMediaOnWeb({
        composition: { component: Clone as any, id: 'Clone', width: q.w, height: q.h, fps: q.fps, durationInFrames: q.frames },
        inputProps: { car: true },
        videoCodec: 'h264',
        container: 'mp4',
        videoBitrate: q.mbps * 1_000_000,
        hardwareAcceleration: 'no-preference',
        delayRenderTimeoutInMilliseconds: 60000,
        ...(TEST ? { frameRange: [START, START + TEST - 1] } : {}),
        onProgress: (p) => {
          setProg(p.progress); setFrames(p.encodedFrames);
          if (TEST && p.renderedFrames % 10 === 0) { const i = (window as any).__glInfo; console.log('MEM', p.renderedFrames, JSON.stringify(i?.memory), i?.programs?.length, (performance as any).memory?.usedJSHeapSize); }
        },
      } as any);
      const blob = await res.getBlob();
      blobRef.current = blob;
      setUrl(URL.createObjectURL(blob));
      setState('done');
      if (TEST) { (window as any).__testBlob = blob; document.title = 'DONE ' + blob.size; }
    } catch (e: any) {
      setErr(String(e?.message || e)); setState('error');
      if (TEST) document.title = 'ERR ' + String(e?.message || e);
    } finally {
      try { await lockRef.current?.release(); } catch {}
    }
  };

  const [saveMsg, setSaveMsg] = useState('');
  const [dl, setDl] = useState<any>(undefined);
  useEffect(() => {
    const c = (window as any).claude;
    if (c?.use) c.use('downloads').then((d: any) => setDl(d)).catch(() => setDl(null)); else setDl(null);
  }, []);
  const save = async () => {
    const blob = blobRef.current; if (!blob || !dl) return;
    setSaveMsg('');
    try { await dl.save({ filename: `mizwala-clone-${q.id}.mp4`, data: blob }); setSaveMsg('تم الحفظ ✓'); }
    catch (e: any) {
      const code = e?.code || '';
      setSaveMsg(code === 'declined' ? 'انلغى الحفظ' : code === 'rate_limited' ? 'استنى شوي وجرّب كمان مرة' : 'الحفظ مش متاح هون — افتح الصفحة من claude.ai بسفاري');
    }
  };

  const elapsed = (now - t0) / 1000;
  const eta = prog > 0.01 ? elapsed / prog - elapsed : NaN;
  const speed = elapsed > 0 ? frames / elapsed : 0;
  return (
    <div className="wrap">
      <h1>ريندر — نسخة الاستنساخ (10 ثواني)</h1>
      <div className="ver">نسخة {VERSION}</div>
      <label>الجودة</label>
      <select value={q.id} disabled={state === 'rendering'} onChange={(e) => setQ(QUALITIES.find((x) => x.id === e.target.value)!)}>
        {QUALITIES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
      </select>
      <button className="go" disabled={state === 'rendering'} onClick={start}>{state === 'done' ? 'ريندر من جديد' : 'ابدأ الريندر'}</button>
      {(state === 'rendering' || state === 'done') && (
        <div className="panel">
          <div className="pct">{(prog * 100).toFixed(2)}%</div>
          <div className="bar"><div style={{ width: `${prog * 100}%` }} /></div>
          <div className="row"><span>الفريمات</span><b>{frames} / {q.frames}</b></div>
          <div className="row"><span>مكان الفيديو</span><b>{(frames / q.fps).toFixed(2)} ث</b></div>
          <div className="row"><span>السرعة</span><b>{speed.toFixed(2)} فريم/ث</b></div>
          <div className="row"><span>الوقت المنقضي</span><b>{fmt(elapsed)}</b></div>
          <div className="row"><span>الباقي تقريباً</span><b>{state === 'done' ? '0:00' : fmt(eta)}</b></div>
          <div className="row"><span>الجودة</span><b>{q.w}×{q.h} · {q.fps}fps · H.264 · {q.mbps} Mbps</b></div>
        </div>
      )}
      {state === 'rendering' && <p className="hint">خلي الشاشة مفتوحة وصفحة سفاري قدامك لحد ما يخلص.</p>}
      {state === 'done' && url && (
        <>
          <video src={url} controls playsInline />
          {dl ? <button className="go" onClick={save}>حفظ الفيديو</button> : <p className="hint">الحفظ مش متاح بهالعرض — افتح الصفحة بسفاري من claude.ai.</p>}
          {saveMsg && <p className="hint">{saveMsg}</p>}
        </>
      )}
      {state === 'error' && <p className="err">صار خطأ: {err}</p>}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
if (TEST) setTimeout(() => (document.querySelector('.go') as HTMLButtonElement)?.click(), 500);
