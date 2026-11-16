import React, {useEffect, useState} from 'react';
import {api, merge, set, unset, useApi} from '../api';
import {Input, SchemaForm} from '../components/SchemaForm';

/** الأوضاع: كل وضع = تعليمات تصميم + تعديلات على الإعدادات العامة */
export const ModesPage: React.FC = () => {
  const [k, setK] = useState(0);
  const {data: modes} = useApi<any[]>('/api/modes', k);
  const {data: schema} = useApi<any>('/api/schema');
  const {data: s} = useApi<{defaults: any; user: any}>('/api/settings');
  const [sel, setSel] = useState<string | null>(null);
  const [m, setM] = useState<any>(null);
  const [tab, setTab] = useState('about');
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (modes && !sel) setSel(modes[0]?.id ?? null); }, [modes, sel]);
  useEffect(() => { const x = modes?.find((x) => x.id === sel); if (x) { const {id, ...rest} = x; void id; setM({overrides: {}, ...rest}); setDirty(false); } }, [sel, modes]);
  if (!modes || !schema || !s) return <div className="muted">عم حمّل…</div>;
  const base = merge(s.defaults, s.user);
  const save = async () => { await api(`/api/modes/${sel}`, {method: 'PUT', body: m}); setDirty(false); setK(k + 1); };
  const dup = async () => {
    const id = prompt('اسم الوضع الجديد (حروف إنجليزية):', `${sel}_copy`);
    if (!id) return;
    await api(`/api/modes/${id}`, {method: 'PUT', body: {...m, name: `${m.name} (نسخة)`}});
    setK(k + 1); setSel(id);
  };
  const del = async () => { if (confirm('أكيد بدك تحذف هالوضع؟')) { await api(`/api/modes/${sel}`, {method: 'DELETE'}); setSel(null); setK(k + 1); } };
  const upd = (path: string, v: any) => { setM(set(m, path, v)); setDirty(true); };
  return (
    <div className="grid">
      <h1>الأوضاع</h1>
      <div className="grid" style={{gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))'}}>
        {modes.map((x) => (
          <div key={x.id} className={`mode-card card ${x.id === sel ? 'sel' : ''}`} onClick={() => setSel(x.id)}>
            <h3>{x.name}</h3>
            <div className="muted" style={{fontSize: 13}}>{x.description}</div>
          </div>
        ))}
      </div>
      {m && (
        <div className="card grid">
          <div className="row" style={{justifyContent: 'space-between'}}>
            <h2>{m.name} <span className="muted" style={{fontSize: 13}}>({sel})</span></h2>
            <div className="row">
              <button onClick={dup}>نسخة جديدة</button>
              <button className="danger" onClick={del}>احذف</button>
              <button className="primary" disabled={!dirty} onClick={save}>احفظ</button>
            </div>
          </div>
          <div className="tabs">
            <button className={tab === 'about' ? 'on' : ''} onClick={() => setTab('about')}>📝 الوضع</button>
            {schema.groups.map((g: any) => <button key={g.id} className={g.id === tab ? 'on' : ''} onClick={() => setTab(g.id)}>{g.icon} {g.title}</button>)}
          </div>
          {tab === 'about' ? (
            schema.modeFields.map((f: any) => (
              <div key={f.key} className="field"><label>{f.label}</label><Input f={f} value={m[f.key]} onChange={(v) => upd(f.key, v)} /></div>
            ))
          ) : (
            <>
              <div className="muted">القيم هون بتغلب على الإعدادات العامة بس بهالوضع. البرتقالي = معدّل بهالوضع.</div>
              <SchemaForm group={schema.groups.find((g: any) => g.id === tab)} base={base} value={m.overrides}
                onChange={(p, v) => upd(`overrides.${p}`, v)} onReset={(p) => { setM({...m, overrides: unset(m.overrides, p)}); setDirty(true); }} />
            </>
          )}
        </div>
      )}
    </div>
  );
};
