import React, {useState} from 'react';
import {api, set, unset, useApi} from '../api';
import {SchemaForm} from '../components/SchemaForm';

/** الإعدادات العامة: القيم الافتراضية من البرومبت، وتعديلاتك فوقها (config/settings.json) */
export const SettingsPage: React.FC = () => {
  const {data: schema} = useApi<any>('/api/schema');
  const {data: s, setData} = useApi<{defaults: any; user: any}>('/api/settings');
  const {data: sec} = useApi<{geminiKey: string}>('/api/secrets');
  const [tab, setTab] = useState('brand');
  const [dirty, setDirty] = useState(false);
  const [key, setKey] = useState('');
  const [msg, setMsg] = useState('');
  if (!schema || !s) return <div className="muted">عم حمّل…</div>;
  const group = schema.groups.find((g: any) => g.id === tab);
  const save = async () => {
    await api('/api/settings', {method: 'PUT', body: s.user});
    if (key) await api('/api/secrets', {method: 'PUT', body: {geminiKey: key}});
    setDirty(false); setKey(''); setMsg('انحفظ ✓'); setTimeout(() => setMsg(''), 2000);
  };
  return (
    <div className="grid">
      <div className="row" style={{justifyContent: 'space-between'}}>
        <h1>الإعدادات العامة</h1>
        <div className="row">
          <span className="muted">{msg}</span>
          <button className="primary" disabled={!dirty && !key} onClick={save}>احفظ</button>
        </div>
      </div>
      <div className="muted">هدول الإعدادات لكل الحلقات. كل وضع بيقدر يغيّر عليهم، وكل حلقة كمان. الحقل البرتقالي = معدّل عن القيمة الأصلية (من البرومبت).</div>
      <div className="tabs">
        {schema.groups.map((g: any) => <button key={g.id} className={g.id === tab ? 'on' : ''} onClick={() => setTab(g.id)}>{g.icon} {g.title}</button>)}
      </div>
      <div className="card">
        <SchemaForm group={group} base={s.defaults} value={s.user}
          onChange={(p, v) => { setData({...s, user: set(s.user, p, v)}); setDirty(true); }}
          onReset={(p) => { setData({...s, user: unset(s.user, p)}); setDirty(true); }} />
        {tab === 'voice' && (
          <div className="field">
            <div><label>مفتاح Gemini (AI Studio)</label><div className="help">من aistudio.google.com ← Get API key. بينحفظ بملف secrets.json لحاله.</div></div>
            <input type="password" placeholder={sec?.geminiKey || 'مش محطوط'} value={key} onChange={(e) => setKey(e.target.value)} style={{direction: 'ltr'}} />
          </div>
        )}
      </div>
    </div>
  );
};
