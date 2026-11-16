import fs from 'node:fs';
import path from 'node:path';
import {EPISODES, STUDIO, readJSON, writeJSON} from './store.js';

export const STAGES = [
  {id: 'script', label: 'السكربت', approve: 'approveScript', kind: 'claude'},
  {id: 'voice', label: 'الصوت', approve: 'approveVoice', kind: 'voice'},
  {id: 'transcribe', label: 'توقيت الكلمات', approve: null, kind: 'tool'},
  {id: 'align', label: 'الكابشن والفحص', approve: 'approveVoice', kind: 'tool'},
  {id: 'design', label: 'المشاهد', approve: 'approveScenes', kind: 'claude'},
  {id: 'stills', label: 'صور الفحص', approve: 'approveScenes', kind: 'tool'},
  {id: 'mix', label: 'المؤثرات الصوتية', approve: null, kind: 'tool'},
  {id: 'render', label: 'الريندر', approve: 'approveFinal', kind: 'tool'},
  {id: 'cover', label: 'الكفر', approve: null, kind: 'claude'},
  {id: 'post', label: 'كابشن النشر', approve: null, kind: 'claude'},
] as const;
export type StageId = (typeof STAGES)[number]['id'];
export type StageState = {status: 'todo' | 'running' | 'review' | 'approved' | 'failed'; jobId?: string; updated?: number; note?: string};
export type Comment = {id: string; frame: number; text: string; still?: string; sent?: boolean; at: number};
export type Scene = {name: string; start: number; end: number; desc?: string};
export type Episode = {
  id: string; number: number; slug: string; title: string; topic: string; mode: string; created: number;
  stages: Record<string, StageState>; comments: Comment[]; scenes: Scene[];
  sessions: Record<string, string>; overrides: Record<string, any>; cost?: number; duration?: number;
  /** الحلقة بلّشت من ملف تعليق صوتي جاهز (بدون سكربت) */
  fromAudio?: boolean;
};

export const epDir = (id: string) => path.join(EPISODES, id);
export const epFile = (id: string, f: string) => path.join(epDir(id), f);
const safe = (id: string) => { if (!/^[a-z0-9_-]+$/i.test(id)) throw new Error('bad id'); return id; };

export const pascal = (slug: string) => slug.split(/[_-]/).map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
/** أسماء الملفات بالاستوديو لهالحلقة (نفس ترتيب الحلقات القديمة) */
export const paths = (ep: Episode) => ({
  comp: `${pascal(ep.slug)}Episode`,
  cover: `${pascal(ep.slug)}Cover`,
  vo: path.join(STUDIO, 'public', ep.id, 'vo.wav'),
  mix: path.join(STUDIO, 'public', ep.id, 'mix.wav'),
  words: path.join(STUDIO, '..', 'tools', `${ep.id}_words.json`),
  lines: path.join(STUDIO, 'src', 'captions', `${ep.id}.lines.json`),
  capWords: path.join(STUDIO, 'src', 'captions', `${ep.id}.words.json`),
  video: path.join(STUDIO, 'out', `${ep.id}_60fps.mp4`),
  preview: path.join(STUDIO, 'out', `${ep.id}_preview720.mp4`),
  coverPng: path.join(STUDIO, 'out', `${ep.id}_cover.png`),
  settings: path.join(STUDIO, 'src', 'generated', `${ep.id}.settings.json`),
});

export const listEpisodes = (): Episode[] => {
  if (!fs.existsSync(EPISODES)) return [];
  return fs.readdirSync(EPISODES).map((d) => readJSON(path.join(EPISODES, d, 'episode.json'), null)).filter(Boolean).sort((a, b) => b.created - a.created);
};
export const getEpisode = (id: string): Episode | null => readJSON(epFile(safe(id), 'episode.json'), null);
export const saveEpisode = (ep: Episode) => writeJSON(epFile(ep.id, 'episode.json'), ep);

/** رقم الحلقة الجاية: أكبر رقم بملفات studio/epN_* أو بالحلقات + 1 */
export const nextNumber = () => {
  const nums = [
    ...fs.readdirSync(STUDIO).map((f) => +(f.match(/^ep(\d+)_/)?.[1] ?? 0)),
    ...listEpisodes().map((e) => e.number),
  ];
  return Math.max(0, ...nums) + 1;
};

export const createEpisode = (topic: string, mode: string, slug: string, title?: string): Episode => {
  const number = nextNumber();
  const s = slug.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'topic';
  const id = `ep${number}_${s}`;
  const ep: Episode = {
    id, number, slug: s, title: title || topic.slice(0, 60), topic, mode, created: Date.now(),
    stages: Object.fromEntries(STAGES.map((st) => [st.id, {status: 'todo'}])), comments: [], scenes: [], sessions: {}, overrides: {},
  };
  fs.mkdirSync(epDir(id), {recursive: true});
  saveEpisode(ep);
  return ep;
};

export const setStage = (ep: Episode, stage: string, st: Partial<StageState>) => {
  ep.stages[stage] = {...(ep.stages[stage] ?? {status: 'todo'}), ...st, updated: Date.now()};
  saveEpisode(ep);
};

/** ملفات نصية بمجلد الحلقة اللي مسموح الواجهة تقراها وتعدّلها */
export const EDITABLE = ['script.md', 'voice.txt', 'captions.txt', 'sources.md', 'scenes.json', 'sfx.json', 'post.md', 'notes.md'];
export const readText = (id: string, f: string) => {
  if (!EDITABLE.includes(f)) throw new Error('ملف مش مسموح');
  try { return fs.readFileSync(epFile(id, f), 'utf8'); } catch { return ''; }
};
export const writeText = (id: string, f: string, text: string) => {
  if (!EDITABLE.includes(f)) throw new Error('ملف مش مسموح');
  fs.writeFileSync(epFile(id, f), text, 'utf8');
};
