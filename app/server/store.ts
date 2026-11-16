import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const STUDIO = path.join(ROOT, 'studio');
export const TOOLS = path.join(ROOT, 'tools');
export const CONFIG = path.join(ROOT, 'config');
export const EPISODES = path.join(ROOT, 'episodes');

type Obj = Record<string, any>;
const readJSON = (p: string, fallback: any = {}) => {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fallback; }
};
export const writeJSON = (p: string, v: unknown) => {
  fs.mkdirSync(path.dirname(p), {recursive: true});
  fs.writeFileSync(p, JSON.stringify(v, null, 2), 'utf8');
};

/** دمج عميق: القيم بـb بتغلب على a (المصفوفات بتنستبدل كاملة) */
export const merge = (a: Obj, b?: Obj): Obj => {
  if (!b) return structuredClone(a);
  const out: Obj = structuredClone(a);
  for (const [k, v] of Object.entries(b)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k]) ? merge(out[k], v) : v;
  }
  return out;
};

// ---- الإعدادات: defaults.json (من البرومبت) + settings.json (تعديلاتك) ----
export const defaults = () => readJSON(path.join(CONFIG, 'defaults.json'));
export const userSettings = () => readJSON(path.join(CONFIG, 'settings.json'));
export const settings = () => merge(defaults(), userSettings());
export const saveSettings = (s: Obj) => writeJSON(path.join(CONFIG, 'settings.json'), s);

// ---- الأوضاع ----
const MODES = path.join(CONFIG, 'modes');
export const listModes = () => fs.readdirSync(MODES).filter((f) => f.endsWith('.json')).map((f) => ({id: f.replace(/\.json$/, ''), ...readJSON(path.join(MODES, f))}));
export const getMode = (id: string) => readJSON(path.join(MODES, `${id}.json`), null);
export const saveMode = (id: string, m: Obj) => {
  if (!/^[a-z0-9_-]+$/i.test(id)) throw new Error('اسم الوضع لازم يكون حروف إنجليزية وأرقام بس');
  writeJSON(path.join(MODES, `${id}.json`), m);
};
export const deleteMode = (id: string) => fs.rmSync(path.join(MODES, `${id}.json`), {force: true});

/** الإعدادات الفعلية لحلقة: العامة ← الوضع ← تعديلات الحلقة نفسها */
export const effective = (modeId: string, epOverrides?: Obj): Obj => {
  const mode = getMode(modeId) ?? {};
  return {mode: {id: modeId, ...mode}, ...merge(merge(settings(), mode.overrides), epOverrides)};
};

export const secretsPath = path.join(CONFIG, 'secrets.json');
export const secrets = () => readJSON(secretsPath);
export const saveSecrets = (s: Obj) => writeJSON(secretsPath, {...secrets(), ...s});
export {readJSON};
