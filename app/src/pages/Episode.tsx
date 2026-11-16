import React, {useEffect, useRef, useState} from 'react';
import {api, JobInfo, set, unset, useApi, useEvents} from '../api';
import {SchemaForm} from '../components/SchemaForm';
import {FlagList, Timeline} from '../components/Timeline';

const STATUS: Record<string, string> = {todo: 'لسا', running: 'شغّالة', review: 'بدها موافقتك', approved: 'تمام', failed: 'فشلت'};
/** الملفات اللي بتبين بكل مرحلة */
const FILES: Record<string, string[]> = {
  script: ['script.md', 'voice.txt', 'captions.txt', 'sources.md'],
  voice: ['voice.txt'], align: ['captions.txt'], design: ['scenes.json', 'sfx.json'], mix: ['sfx.json'], post: ['post.md'],
};

const FileEditor: React.FC<{id: string; name: string; k: number}> = ({id, name, k}) => {
  const {data} = useApi<{text: string}>(`/api/episodes/${id}/file/${name}`, k);
  const [text, setText] = useState('');
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (data) { setText(data.text); setDirty(false); } }, [data]);
  return (
    <div className="grid" style={{gap: 6}}>
      <div className="row" style={{justifyContent: 'space-between'}}>
        <b style={{direction: 'ltr'}}>{name}</b>
        <button disabled={!dirty} onClick={async () => { await api(`/api/episodes/${id}/file/${name}`, {method: 'PUT', body: {text}}); setDirty(false); }}>احفظ</button>
      </div>
      <textarea value={text} onChange={(e) => { setText(e.target.value); setDirty(true); }} style={{minHeight: name.endsWith('.md') ? 260 : 140, direction: name.endsWith('.json') ? 'ltr' : 'rtl'}} placeholder="فاضي" />
    </div>
  );
};

const LogView: React.FC<{job: JobInfo | null; lines: string[]}> = ({job, lines}) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollTo(0, 1e9); }, [lines.length]);
  return (
    <div className="grid" style={{gap: 6}}>
      <div className="row" style={{justifyContent: 'space-between'}}>
        <b>السجل {job && <span className={`pill ${job.status === 'done' ? 'approved' : job.status}`}>{job.title}</span>}</b>
        {job?.status === 'running' && <button className="danger" onClick={() => api(`/api/jobs/${job.id}/stop`, {body: {}})}>وقّف</button>}
      </div>
      {job?.progress !== undefined && job.status === 'running' && <div className="bar"><i style={{width: `${job.progress * 100}%`}} /></div>}
      <div className="log" ref={ref}>{lines.map((l, i) => <div key={i} className={/[؀-ۿ]/.test(l) ? 'ar' : ''}>{l}</div>)}</div>
    </div>
  );
};

export const EpisodePage: React.FC<{id: string}> = ({id}) => {
  const [k, setK] = useState(0);
  const refresh = () => setK((x) => x + 1);
  const {data} = useApi<any>(`/api/episodes/${id}`, k);
  const {data: stages} = useApi<any[]>('/api/stages');
  const {data: schema} = useApi<any>('/api/schema');
  const {data: modes} = useApi<any[]>('/api/modes');
  const [sel, setSel] = useState('');
  const [view, setView] = useState<'stage' | 'timeline' | 'preview' | 'settings'>('stage');
  const [job, setJob] = useState<JobInfo | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [extra, setExtra] = useState('');
  const jobId = useRef<string | null>(null);

  // السجل المباشر للشغلة الحالية
  useEvents((j) => {
    if (j.episode !== id) return;
    if (j.id === jobId.current || (j.status === 'running' && !jobId.current)) { jobId.current = j.id; setJob(j); }
    if (j.status !== 'running') refresh();
  }, (l) => { if (l.id === jobId.current) { setLines((x) => [...x.slice(-1500), l.line]); setJob((j) => (j ? {...j, progress: l.progress} : j)); } });

  // لما تفتح مرحلة، اعرض سجل آخر شغلة إلها
  useEffect(() => {
    const st = data?.ep.stages[sel];
    if (!st?.jobId) { jobId.current = null; setJob(null); setLines([]); return; }
    api<JobInfo>(`/api/jobs/${st.jobId}`).then((j) => { if (j) { jobId.current = j.id; setJob(j); setLines(j.log ?? []); } }).catch(() => { setLines([]); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, data?.ep.stages[sel]?.jobId]);

  if (!data || !stages || !schema) return <div className="muted">عم حمّل…</div>;
  if (!sel) { setSel(stages.find((s) => data.ep.stages[s.id]?.status !== 'approved')?.id ?? 'script'); return null; }
  const {ep, files, effective: eff} = data;
  const stage = stages.find((s) => s.id === sel)!;
  const st = ep.stages[sel] ?? {status: 'todo'};
  const idx = stages.findIndex((s) => s.id === sel);
  const prevOk = idx === 0 || ['approved'].includes(ep.stages[stages[idx - 1].id]?.status);

  const runIt = async () => {
    setLines([]);
    const j = await api<JobInfo>(`/api/episodes/${id}/stages/${sel}/run`, {body: {extra}});
    jobId.current = j.id; setJob(j); setExtra(''); refresh();
  };
  const approve = async () => { await api(`/api/episodes/${id}/stages/${sel}/approve`, {body: {}}); refresh(); const nx = stages[idx + 1]; if (nx) setSel(nx.id); };
  const patch = async (body: any) => { await api(`/api/episodes/${id}`, {method: 'PATCH', body}); refresh(); };

  return (
    <div className="grid" style={{gap: 16}}>
      <div className="row" style={{justifyContent: 'space-between'}}>
        <div>
          <h1 style={{marginBottom: 4}}>{ep.title}</h1>
          <div className="muted row" style={{fontSize: 13}}>
            <span style={{direction: 'ltr'}}>{ep.id}</span>·
            <select value={ep.mode} onChange={(e) => patch({mode: e.target.value})} style={{width: 'auto', padding: '2px 8px'}}>
              {modes?.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            {ep.duration && <span>· ⏱ {ep.duration.toFixed(1)} ثانية</span>}
            {ep.cost ? <span>· 💲{ep.cost.toFixed(2)}</span> : null}
          </div>
        </div>
        <div className="tabs" style={{margin: 0}}>
          {([['stage', '🧭 المراحل'], ['timeline', '🎚️ التايملاين واللفظ'], ['preview', '🎬 المعاينة والملاحظات'], ['settings', '⚙️ إعدادات الحلقة']] as const).map(([v, l]) =>
            <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{l}</button>)}
        </div>
      </div>

      <div className="stages">
        {stages.map((s, i) => {
          const ss = ep.stages[s.id] ?? {status: 'todo'};
          return (
            <div key={s.id} className={`stage ${s.id === sel ? 'sel' : ''}`} onClick={() => { setSel(s.id); setView('stage'); }}>
              <div className="n">{i + 1}</div>
              <div style={{fontWeight: 800}}>{s.label}</div>
              <span className={`pill ${ss.status}`}>{STATUS[ss.status]}</span>
            </div>
          );
        })}
      </div>

      {view === 'stage' && (
        <div className="split">
          <div className="card grid">
            <div className="row" style={{justifyContent: 'space-between'}}>
              <h2>{stage.label} <span className={`pill ${st.status}`}>{STATUS[st.status]}</span></h2>
              <div className="row">
                {st.status === 'review' && <button className="primary" onClick={approve}>موافق ✓ كمّل</button>}
                <button className={st.status === 'todo' ? 'primary' : ''} disabled={st.status === 'running'} onClick={runIt}>
                  {st.status === 'todo' ? 'شغّل' : 'عيد / عدّل'}
                </button>
                {st.status !== 'todo' && st.status !== 'running' && <button className="ghost" onClick={async () => { await api(`/api/episodes/${id}/stages/${sel}/reset`, {body: {}}); refresh(); }}>صفّر</button>}
              </div>
            </div>
            {!prevOk && <div className="muted">⚠️ المرحلة اللي قبلها لسا ما انوافق عليها.</div>}
            {st.note && <div style={{color: st.status === 'failed' ? 'var(--red)' : 'var(--muted)'}}>{st.note}</div>}
            {ep.fromAudio && sel === 'align' && <div className="muted">الحلقة من ملف صوت: إذا الكابشن فاضي، Claude بيكتب السكربت والكابشن من اللي انقال، وبعدها بيطابقهم مع الصوت.</div>}
            {stage.kind === 'claude' && (
              <textarea placeholder="ملاحظات أو تعديلات لـClaude (اختياري)… مثلاً: قصّر السطر الأخير، أو غيّر الهوك" value={extra} onChange={(e) => setExtra(e.target.value)} style={{minHeight: 70}} />
            )}
            {sel === 'voice' && (
              <div className="grid">
                <div className="muted">المصدر: {eff.voice.source === 'gemini' ? `AI Studio أوتوماتيك (${eff.voice.voice})` : 'رفع يدوي'}. بتقدر تغيّره من إعدادات الحلقة.</div>
                {ep.stages.script?.status !== 'approved' && <div className="muted">عندك تعليق صوتي جاهز؟ ارفعه هون، والسكربت والكابشن بينطلعوا منه.</div>}
                <div className="row">
                  <span>{eff.voice.source === 'gemini' ? 'أو ارفع WAV:' : 'ارفع WAV:'}</span>
                  <input type="file" accept=".wav,audio/wav" style={{maxWidth: 300}} onChange={async (e) => {
                    const f = e.target.files?.[0]; if (!f) return;
                    await api(`/api/episodes/${id}/upload-vo${ep.stages.script?.status !== 'approved' ? '?fromAudio=1' : ''}`, {raw: f}); setSel('transcribe'); refresh();
                  }} />
                </div>
                {files.vo && <audio controls src={`/media/vo/${id}?k=${k}`} />}
              </div>
            )}
            {sel === 'stills' && files.vo && <img src={`/media/sheet/${id}?k=${k}`} style={{width: '100%', borderRadius: 10}} onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />}
            {sel === 'render' && files.video && <video controls src={`/media/video/${id}?k=${k}`} style={{maxHeight: 560, borderRadius: 10}} />}
            {sel === 'cover' && files.cover && <img src={`/media/cover/${id}?k=${k}`} style={{maxHeight: 560, borderRadius: 10}} />}
            {(FILES[sel] ?? []).map((f) => <FileEditor key={f} id={id} name={f} k={k} />)}
          </div>
          <div className="card"><LogView job={job} lines={lines} /></div>
        </div>
      )}

      {view === 'timeline' && <TimelineView id={id} k={k} onSaved={refresh} />}
      {view === 'preview' && <PreviewView ep={ep} comp={data.comp} onChange={refresh} />}
      {view === 'settings' && (
        <EpisodeSettings schema={schema} base={eff} value={ep.overrides} onSave={(o: any) => patch({overrides: o})} />
      )}
    </div>
  );
};

const TimelineView: React.FC<{id: string; k: number; onSaved: () => void}> = ({id, k, onSaved}) => {
  const {data} = useApi<any>(`/api/episodes/${id}/timeline`, k);
  const audio = useRef<HTMLAudioElement>(null);
  const [scenes, setScenes] = useState<any[]>([]);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (data?.scenes) setScenes(data.scenes); }, [data]);
  if (!data) return <div className="muted">عم حمّل…</div>;
  if (!data.ready) return <div className="card muted">لسا ما في صوت. خلّص مرحلة الصوت أول.</div>;
  return (
    <div className="grid">
      <div className="card">
        <Timeline src={`/media/vo/${id}?k=${k}`} duration={data.duration} peaks={data.peaks} words={data.words} flags={data.flags} scenes={scenes}
          onScenes={(s) => { setScenes(s); setDirty(true); }} audioRef={audio} />
        {!data.words.length && <div className="muted" style={{marginTop: 8}}>لسا ما في توقيت كلمات. شغّل مرحلة "توقيت الكلمات".</div>}
        {dirty && <div className="row" style={{marginTop: 10}}>
          <span className="muted">غيّرت حدود المشاهد.</span>
          <button className="primary" onClick={async () => { await api(`/api/episodes/${id}/file/scenes.json`, {method: 'PUT', body: {text: JSON.stringify(scenes, null, 2)}}); setDirty(false); onSaved(); }}>احفظ المشاهد</button>
        </div>}
      </div>
      <div className="card"><FlagList flags={data.flags} onSeek={(s) => { if (audio.current) { audio.current.currentTime = s; void audio.current.play(); } }} /></div>
    </div>
  );
};

const PreviewView: React.FC<{ep: any; comp: string; onChange: () => void}> = ({ep, comp, onChange}) => {
  const [on, setOn] = useState(false);
  const [frame, setFrame] = useState(0);
  const [text, setText] = useState('');
  return (
    <div className="split">
      <div className="card grid">
        <div className="row" style={{justifyContent: 'space-between'}}>
          <h2>معاينة حية (Remotion Studio)</h2>
          {!on && <button className="primary" onClick={async () => { await api('/api/studio/start', {body: {}}); setTimeout(() => setOn(true), 6000); }}>شغّل المعاينة</button>}
        </div>
        <div className="muted" style={{fontSize: 13}}>افتح الـcomposition <b style={{direction: 'ltr'}}>{comp}</b>، ووقّف على الفريم اللي بدك تعلّق عليه، واكتب رقمه تحت.</div>
        {on ? <iframe src={`http://localhost:3000/${comp}`} style={{width: '100%', height: 720, border: 0, borderRadius: 10, background: '#000'}} /> : <div className="muted">المعاينة طافية.</div>}
      </div>
      <div className="card grid" style={{alignContent: 'start'}}>
        <h2>ملاحظات على الفريمات</h2>
        <div className="row">
          <input type="number" value={frame} onChange={(e) => setFrame(+e.target.value)} style={{maxWidth: 120}} />
          <span className="muted">فريم ({(frame / 60).toFixed(2)}s)</span>
        </div>
        <textarea placeholder="شو بدك يتغيّر بهالفريم؟ (مثلاً: الإيد مقصوصة، قرّب الكاميرا شوي)" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="primary" disabled={!text.trim()} onClick={async () => { await api(`/api/episodes/${ep.id}/comments`, {body: {frame, text}}); setText(''); onChange(); }}>زيد الملاحظة</button>
        {ep.comments.slice().reverse().map((c: any) => (
          <div key={c.id} className="flag">
            <div className="row" style={{justifyContent: 'space-between'}}>
              <b>فريم {c.frame}</b>
              {c.sent ? <span className="pill approved">انبعتت</span> : <button onClick={async () => { await api(`/api/episodes/${ep.id}/comments/${c.id}/send`, {body: {}}); onChange(); }}>ابعتها لـClaude</button>}
            </div>
            <div>{c.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const EpisodeSettings: React.FC<{schema: any; base: any; value: any; onSave: (o: any) => void}> = ({schema, base, value, onSave}) => {
  const [tab, setTab] = useState(schema.groups[0].id);
  const [v, setV] = useState(value ?? {});
  const [dirty, setDirty] = useState(false);
  return (
    <div className="card grid">
      <div className="row" style={{justifyContent: 'space-between'}}>
        <h2>إعدادات خاصة بهالحلقة</h2>
        <button className="primary" disabled={!dirty} onClick={() => { onSave(v); setDirty(false); }}>احفظ</button>
      </div>
      <div className="muted">بتغلب على الوضع والإعدادات العامة، بس لهالحلقة.</div>
      <div className="tabs">{schema.groups.map((g: any) => <button key={g.id} className={g.id === tab ? 'on' : ''} onClick={() => setTab(g.id)}>{g.icon} {g.title}</button>)}</div>
      <SchemaForm group={schema.groups.find((g: any) => g.id === tab)} base={base} value={v}
        onChange={(p, x) => { setV(set(v, p, x)); setDirty(true); }} onReset={(p) => { setV(unset(v, p)); setDirty(true); }} />
    </div>
  );
};
