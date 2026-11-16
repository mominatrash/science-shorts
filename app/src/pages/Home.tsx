import React, {useState} from 'react';
import {api, useApi} from '../api';

export const Home: React.FC = () => {
  const {data: eps} = useApi<any[]>('/api/episodes');
  const {data: modes} = useApi<any[]>('/api/modes');
  const {data: stages} = useApi<any[]>('/api/stages');
  const [topic, setTopic] = useState('');
  const [slug, setSlug] = useState('');
  const [mode, setMode] = useState('classic');
  const [err, setErr] = useState('');
  const [vo, setVo] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async () => {
    try {
      setBusy(true);
      const ep = await api('/api/episodes', {body: {topic: topic || `تعليق صوتي جاهز: ${vo?.name}`, slug, mode}});
      if (vo) await api(`/api/episodes/${ep.id}/upload-vo?fromAudio=1`, {raw: vo});
      location.hash = `/ep/${ep.id}`;
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  const done = (ep: any) => stages ? stages.filter((s) => ep.stages[s.id]?.status === 'approved').length : 0;
  return (
    <div className="grid" style={{gap: 22}}>
      <div className="card grid">
        <h2>حلقة جديدة</h2>
        <textarea placeholder={vo ? 'شو الموضوع باختصار؟ (اختياري)' : 'الفكرة أو الموضوع… (مثلاً: ليش الببغاء بيقدر يحكي؟) أو الصق سكربت جاهز'} value={topic} onChange={(e) => setTopic(e.target.value)} />
        <div className="row card" style={{padding: '10px 14px', background: '#0d1626'}}>
          <b>🎙️ عندي ملف التعليق الصوتي</b>
          <input type="file" accept=".wav,audio/wav" style={{maxWidth: 320}} onChange={(e) => setVo(e.target.files?.[0] ?? null)} />
          {vo && <span className="muted" style={{fontSize: 13}}>السكربت والكابشن بينطلعوا من الصوت نفسه، وبتبلّش من "توقيت الكلمات".</span>}
        </div>
        <div className="row">
          <input style={{maxWidth: 260, direction: 'ltr'}} placeholder="اسم قصير بالإنجليزي (parrot)" value={slug} onChange={(e) => setSlug(e.target.value)} />
          <select style={{maxWidth: 220}} value={mode} onChange={(e) => setMode(e.target.value)}>
            {modes?.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <button className="primary" disabled={busy || (!topic.trim() && !vo) || !slug.trim()} onClick={create}>{busy ? 'عم ارفع…' : 'ابدأ'}</button>
          {err && <span style={{color: 'var(--red)'}}>{err}</span>}
        </div>
        {modes && <div className="muted" style={{fontSize: 13}}>{modes.find((m) => m.id === mode)?.description}</div>}
      </div>
      <div className="grid">
        <h2>الحلقات</h2>
        {!eps?.length && <div className="muted">لسا ما في حلقات بالبرنامج.</div>}
        {eps?.map((ep) => (
          <a key={ep.id} href={`#/ep/${ep.id}`} className="card row" style={{justifyContent: 'space-between', color: 'inherit'}}>
            <div>
              <h3>{ep.title}</h3>
              <div className="muted" style={{fontSize: 13}}>{ep.id} · {modes?.find((m) => m.id === ep.mode)?.name ?? ep.mode}</div>
            </div>
            <div style={{minWidth: 200}}>
              <div className="muted" style={{fontSize: 12}}>{done(ep)} / {stages?.length ?? 10} مراحل</div>
              <div className="bar"><i style={{width: `${(done(ep) / (stages?.length || 10)) * 100}%`}} /></div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};
