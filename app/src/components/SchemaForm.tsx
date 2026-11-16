import React from 'react';
import {get} from '../api';

export type Field = {key: string; label: string; type: string; help?: string; min?: number; max?: number; step?: number; options?: {value: string; label: string}[]};

/** حقل واحد حسب نوعه بالـschema */
export const Input: React.FC<{f: Field; value: any; onChange: (v: any) => void}> = ({f, value, onChange}) => {
  switch (f.type) {
    case 'bool': return <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />;
    case 'number': return <input type="number" value={value ?? ''} min={f.min} max={f.max} step={f.step ?? 1} onChange={(e) => onChange(e.target.value === '' ? '' : +e.target.value)} style={{maxWidth: 180}} />;
    case 'color': return <div className="row"><input type="color" value={value || '#000000'} onChange={(e) => onChange(e.target.value)} /><input value={value ?? ''} onChange={(e) => onChange(e.target.value)} style={{maxWidth: 130, direction: 'ltr'}} /></div>;
    case 'select': return <select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
    case 'textarea': return <textarea value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'list': return <textarea value={(value ?? []).join('\n')} onChange={(e) => onChange(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))} placeholder="كل سطر عنصر" style={{minHeight: 70}} />;
    case 'pairs': return <textarea value={(value ?? []).map((p: string[]) => p.join(' ← ')).join('\n')} placeholder="كلمة ← بديلها (كل سطر زوج)"
      onChange={(e) => onChange(e.target.value.split('\n').map((l) => l.split(/\s*(?:←|=>|->)\s*/)).filter((p) => p[0]?.trim()).map((p) => [p[0].trim(), (p[1] ?? '').trim()]))} />;
    default: return <input value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  }
};

/**
 * فورم كامل لمجموعة إعدادات.
 * base = القيم الموروثة، value = التعديلات (override). الحقل المعدّل بيبين بالبرتقالي وجنبه زر "رجّع".
 */
export const SchemaForm: React.FC<{
  group: {id: string; fields: Field[]}; base: any; value: any; onChange: (path: string, v: any) => void; onReset?: (path: string) => void;
}> = ({group, base, value, onChange, onReset}) => (
  <div>
    {group.fields.map((f) => {
      const path = `${group.id}.${f.key}`;
      const own = get(value, path);
      const overridden = own !== undefined;
      return (
        <div key={f.key} className={`field ${overridden ? 'overridden' : ''}`}>
          <div>
            <label>{f.label}</label>
            {f.help && <div className="help">{f.help}</div>}
          </div>
          <div className="row" style={{alignItems: 'flex-start'}}>
            <div style={{flex: 1}}><Input f={f} value={overridden ? own : get(base, path)} onChange={(v) => onChange(path, v)} /></div>
            {overridden && onReset && <button className="ghost" title="رجّع للقيمة الموروثة" onClick={() => onReset(path)}>↺</button>}
          </div>
        </div>
      );
    })}
  </div>
);
