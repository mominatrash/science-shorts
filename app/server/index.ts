import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer as createVite} from 'vite';
import {SCHEMA, MODE_FIELDS} from './schema.js';
import {CONFIG, ROOT, STUDIO, defaults, deleteMode, effective, getMode, listModes, readJSON, saveMode, saveSecrets, saveSettings, secrets, userSettings} from './store.js';
import {EDITABLE, STAGES, createEpisode, epFile, getEpisode, listEpisodes, paths, readText, saveEpisode, setStage, writeText} from './episodes.js';
import {bus, getJob, listJobs, stop} from './jobs.js';
import {runStage, sendComment, writeSettingsForStudio} from './stages.js';
import {checkPronunciation} from './check.js';
import {peaks, readWav} from './audio.js';

const PORT = 4400;
const app = express();
app.use(express.json({limit: '5mb'}));
const h = (fn: (req: express.Request, res: express.Response) => any) => async (req: express.Request, res: express.Response) => {
  try { const v = await fn(req, res); if (v !== undefined) res.json(v); } catch (e: any) { res.status(400).json({error: e.message}); }
};

app.use('/fonts', express.static(path.join(STUDIO, 'public', 'fonts')));

// ---------- الإعدادات ----------
app.get('/api/schema', h(() => ({groups: SCHEMA, modeFields: MODE_FIELDS})));
app.get('/api/settings', h(() => ({defaults: defaults(), user: userSettings()})));
app.put('/api/settings', h((req) => { saveSettings(req.body); return {ok: true}; }));
app.get('/api/secrets', h(() => ({geminiKey: secrets().geminiKey ? '••••' + String(secrets().geminiKey).slice(-4) : ''})));
app.put('/api/secrets', h((req) => { saveSecrets(req.body); return {ok: true}; }));

// ---------- الأوضاع ----------
app.get('/api/modes', h(() => listModes()));
app.put('/api/modes/:id', h((req) => { saveMode(req.params.id, req.body); return {ok: true}; }));
app.delete('/api/modes/:id', h((req) => { deleteMode(req.params.id); return {ok: true}; }));

// ---------- الحلقات ----------
app.get('/api/stages', h(() => STAGES));
app.get('/api/episodes', h(() => listEpisodes()));
app.post('/api/episodes', h((req) => createEpisode(req.body.topic, req.body.mode, req.body.slug, req.body.title)));
app.get('/api/episodes/:id', h((req) => {
  const ep = getEpisode(req.params.id);
  if (!ep) throw new Error('مش موجودة');
  const p = paths(ep);
  const has = (f: string) => fs.existsSync(f);
  return {ep, files: {vo: has(p.vo), words: has(p.words), capWords: has(p.capWords), video: has(p.video), preview: has(p.preview), cover: has(p.coverPng)}, comp: p.comp, effective: effective(ep.mode, ep.overrides)};
}));
app.patch('/api/episodes/:id', h((req) => {
  const ep = getEpisode(req.params.id)!;
  for (const k of ['title', 'topic', 'mode', 'overrides', 'scenes', 'comments'] as const) if (k in req.body) (ep as any)[k] = req.body[k];
  saveEpisode(ep);
  writeSettingsForStudio(ep);
  return ep;
}));
app.get('/api/episodes/:id/file/:name', h((req) => ({text: readText(req.params.id, req.params.name)})));
app.put('/api/episodes/:id/file/:name', h((req) => { writeText(req.params.id, req.params.name, req.body.text); return {ok: true}; }));
app.get('/api/editable', h(() => EDITABLE));

app.post('/api/episodes/:id/stages/:stage/run', h((req) => runStage(req.params.id, req.params.stage, req.body?.extra ?? '')));
app.post('/api/episodes/:id/stages/:stage/approve', h((req) => { const ep = getEpisode(req.params.id)!; setStage(ep, req.params.stage, {status: 'approved'}); return ep; }));
app.post('/api/episodes/:id/stages/:stage/reset', h((req) => { const ep = getEpisode(req.params.id)!; setStage(ep, req.params.stage, {status: 'todo'}); return ep; }));

app.post('/api/episodes/:id/comments', h((req) => {
  const ep = getEpisode(req.params.id)!;
  const c = {id: Date.now().toString(36), frame: Math.round(req.body.frame), text: String(req.body.text), at: Date.now()};
  ep.comments.push(c);
  saveEpisode(ep);
  return c;
}));
app.post('/api/episodes/:id/comments/:cid/send', h((req) => sendComment(req.params.id, req.params.cid)));

// رفع الصوت يدوياً (WAV خام بالـbody)
app.post('/api/episodes/:id/upload-vo', express.raw({type: '*/*', limit: '200mb'}), h((req) => {
  const ep = getEpisode(req.params.id)!;
  const f = paths(ep).vo;
  fs.mkdirSync(path.dirname(f), {recursive: true});
  const buf = req.body as Buffer;
  if (buf.toString('ascii', 0, 4) !== 'RIFF') throw new Error('الملف لازم يكون WAV (متل اللي بيطلع من AI Studio)');
  fs.writeFileSync(f, buf);
  ep.duration = readWav(f).duration;
  // جاي من ملف صوت جاهز: السكربت والصوت خالصين، والسكربت بينكتب من الصوت نفسه بمرحلة الكابشن
  if (req.query.fromAudio) {
    ep.fromAudio = true;
    ep.stages.script = {status: 'approved', updated: Date.now(), note: 'من ملف صوت جاهز: السكربت بينطلع من الصوت بمرحلة الكابشن'};
    ep.stages.voice = {status: 'approved', updated: Date.now()};
  }
  saveEpisode(ep);
  return {ok: true, bytes: buf.length, duration: ep.duration};
}));

// التايملاين: موجة + كلمات + فحص اللفظ
app.get('/api/episodes/:id/timeline', h((req) => {
  const ep = getEpisode(req.params.id)!;
  const p = paths(ep);
  if (!fs.existsSync(p.vo)) return {ready: false};
  const wave = peaks(p.vo);
  const words = (readJSON(p.words, {words: []}).words as {w: string; s: number; e: number; p: number}[]).map((w) => ({word: w.w, start: w.s, end: w.e, probability: w.p}));
  const cfg = effective(ep.mode, ep.overrides);
  const flags = words.length ? checkPronunciation(readText(ep.id, 'voice.txt'), words, cfg.voice.suspect) : [];
  return {ready: true, ...wave, words, flags, scenes: readJSON(epFile(ep.id, 'scenes.json'), ep.scenes)};
}));

// ملفات للعرض (صوت، فيديو، صور فحص، كفر)
app.get('/media/vo/:id', (req, res) => { const ep = getEpisode(req.params.id); ep ? res.sendFile(paths(ep).vo) : res.sendStatus(404); });
app.get('/media/video/:id', (req, res) => { const ep = getEpisode(req.params.id); ep ? res.sendFile(fs.existsSync(paths(ep).preview) ? paths(ep).preview : paths(ep).video) : res.sendStatus(404); });
app.get('/media/cover/:id', (req, res) => { const ep = getEpisode(req.params.id); ep ? res.sendFile(paths(ep).coverPng) : res.sendStatus(404); });
app.get('/media/sheet/:id', (req, res) => res.sendFile(path.join(STUDIO, 'out', 'stills', `${req.params.id}.jpg`)));
app.get('/media/still/:comp/:frame', (req, res) => res.sendFile(path.join(STUDIO, 'out', 'stills', `${req.params.comp}_${req.params.frame.padStart(4, '0')}.jpg`)));

// ---------- الشغلات + بث مباشر ----------
app.get('/api/jobs', h((req) => listJobs(req.query.episode as string | undefined).map((j) => ({...j, log: j.log.slice(-300)}))));
app.get('/api/jobs/:id', h((req) => getJob(req.params.id)));
app.post('/api/jobs/:id/stop', h((req) => { stop(req.params.id); return {ok: true}; }));
app.get('/api/events', (req, res) => {
  res.writeHead(200, {'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive'});
  const onJob = (j: any) => res.write(`event: job\ndata: ${JSON.stringify({...j, log: undefined})}\n\n`);
  const onLog = (l: any) => res.write(`event: log\ndata: ${JSON.stringify(l)}\n\n`);
  bus.on('job', onJob); bus.on('log', onLog);
  const ping = setInterval(() => res.write(': ping\n\n'), 20000);
  req.on('close', () => { bus.off('job', onJob); bus.off('log', onLog); clearInterval(ping); });
});

// ---------- Remotion Studio للمعاينة الحية ----------
let studio: ReturnType<typeof spawn> | null = null;
app.post('/api/studio/start', h(() => {
  if (studio) return {port: 3000};
  studio = spawn('npx', ['remotion', 'studio', '--port=3000', '--no-open'], {cwd: STUDIO, shell: true, windowsHide: true});
  studio.on('close', () => { studio = null; });
  return {port: 3000};
}));

const vite = await createVite({root: path.join(ROOT, 'app'), server: {middlewareMode: true}, appType: 'spa'});
app.use(vite.middlewares);
app.listen(PORT, () => console.log(`\n  🎬 البرنامج شغّال: http://localhost:${PORT}\n`));
void CONFIG;
