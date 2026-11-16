import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {STAGES, Episode, epFile, getEpisode, paths, readText, saveEpisode, setStage} from './episodes.js';
import {Job, finish, log, newJob, run} from './jobs.js';
import {ROOT, STUDIO, TOOLS, effective, readJSON, writeJSON} from './store.js';
import {runClaude} from './claude.js';
import {commentPrompt, stagePrompt} from './prompts.js';
import {geminiTTS} from './tts.js';
import {captionLines} from './check.js';
import {readWav} from './audio.js';

const PY = 'python';
const cfgOf = (ep: Episode) => effective(ep.mode, ep.overrides);

/** الإعدادات الفعلية للحلقة كملف JSON بيقراه كود Remotion */
export const writeSettingsForStudio = (ep: Episode) => writeJSON(paths(ep).settings, cfgOf(ep));

const needsApproval = (ep: Episode, stage: string) => {
  const key = STAGES.find((s) => s.id === stage)?.approve;
  return key ? !!cfgOf(ep).stages[key] : false;
};

const cleanTemp = () => {
  const t = os.tmpdir();
  for (const d of fs.readdirSync(t)) if (d.startsWith('remotion-webpack-bundle-')) fs.rmSync(path.join(t, d), {recursive: true, force: true});
};

/** بيشغّل مرحلة بالخلفية وبيرجع الشغلة فوراً */
export const runStage = (id: string, stage: string, extra = ''): Job => {
  const ep = getEpisode(id);
  if (!ep) throw new Error('الحلقة مش موجودة');
  const label = STAGES.find((s) => s.id === stage)?.label ?? stage;
  const j = newJob(id, stage, label);
  setStage(ep, stage, {status: 'running', jobId: j.id, note: ''});
  writeSettingsForStudio(ep);
  (async () => {
    try {
      const ok = await exec(ep, stage, j, extra);
      const fresh = getEpisode(id)!;
      setStage(fresh, stage, {status: ok ? (needsApproval(fresh, stage) ? 'review' : 'approved') : 'failed'});
      finish(j, ok, ok ? '✅ خلصت' : '❌ فشلت');
    } catch (e: any) {
      const fresh = getEpisode(id)!;
      setStage(fresh, stage, {status: 'failed', note: e.message});
      finish(j, false, `❌ ${e.message}`);
    }
  })();
  return j;
};

const claudeStage = async (ep: Episode, stage: string, j: Job, extra: string, modelKey: 'modelScript' | 'modelDesign' | 'modelRoutine') => {
  const cfg = cfgOf(ep);
  const resume = cfg.claude.freshSessionPerStage ? ep.sessions[stage] : ep.sessions.main;
  const prompt = resume && extra ? `${extra}` : stagePrompt(stage, ep, cfg, extra);
  const r = await runClaude(j, prompt, cfg, {model: cfg.claude[modelKey] || undefined, resume});
  const fresh = getEpisode(ep.id)!;
  if (r.sessionId) fresh.sessions[cfg.claude.freshSessionPerStage ? stage : 'main'] = r.sessionId;
  fresh.cost = (fresh.cost ?? 0) + (r.cost ?? 0);
  saveEpisode(fresh);
  if (r.text) fs.writeFileSync(epFile(ep.id, `claude_${stage}.md`), r.text, 'utf8');
  return r.ok;
};

const exec = async (ep: Episode, stage: string, j: Job, extra: string): Promise<boolean> => {
  const cfg = cfgOf(ep);
  const p = paths(ep);
  switch (stage) {
    case 'script':
      return claudeStage(ep, 'script', j, extra, 'modelScript');

    case 'voice': {
      if (cfg.voice.source !== 'gemini') {
        if (!fs.existsSync(p.vo)) throw new Error('ارفع ملف WAV من شاشة الحلقة');
        log(j, `الملف موجود: ${p.vo}`);
      } else {
        const text = readText(ep.id, 'voice.txt');
        if (!text.trim()) throw new Error('ما في نسخة صوت (voice.txt). خلّص مرحلة السكربت أول.');
        log(j, `عم ولّد الصوت بـ${cfg.voice.ttsModel} (${cfg.voice.voice})…`);
        await geminiTTS(text, cfg, p.vo);
      }
      const w = readWav(p.vo);
      const fresh = getEpisode(ep.id)!;
      fresh.duration = w.duration;
      saveEpisode(fresh);
      log(j, `المدة: ${w.duration.toFixed(1)} ثانية`);
      return true;
    }

    case 'transcribe': {
      const code = await run(j, PY, ['-I', path.join(TOOLS, 'transcribe.py'), p.vo, p.words, cfg.voice.whisperModel], {cwd: ROOT, env: {HF_HUB_OFFLINE: '1'}});
      return code === 0;
    }

    case 'align': {
      // حلقة من ملف صوت: Claude بيكتب السكربت والكابشن من اللي انقال فعلاً
      if (ep.fromAudio && !readText(ep.id, 'captions.txt').trim()) {
        if (!fs.existsSync(p.words)) throw new Error('شغّل "توقيت الكلمات" أول');
        log(j, 'عم اكتب السكربت والكابشن من الصوت…');
        if (!(await claudeStage(ep, 'fromAudio', j, extra, 'modelScript'))) return false;
      }
      const caps = readText(ep.id, 'captions.txt');
      if (!caps.trim()) throw new Error('ما في نسخة كابشن (captions.txt)');
      writeJSON(p.lines, captionLines(caps));
      const code = await run(j, PY, ['-I', path.join(TOOLS, 'align.py'), p.lines, p.words, p.capWords, '--free'], {cwd: ROOT});
      return code === 0;
    }

    case 'design':
      return claudeStage(ep, 'design', j, extra, 'modelDesign');

    case 'stills': {
      const scenes = readJSON(epFile(ep.id, 'scenes.json'), []) as {start: number; end: number}[];
      if (!scenes.length) throw new Error('ما في scenes.json. خلّص مرحلة المشاهد أول.');
      const fps = cfg.render.fps;
      const frames = scenes.flatMap((s) => [s.start + 0.4, (s.start + s.end) / 2, s.end - 0.3]).map((t) => Math.max(0, Math.round(t * fps)));
      const code = await run(j, 'bash', ['scripts/shots.sh', p.comp, ep.id, ...frames.map(String)], {cwd: STUDIO});
      if (cfg.render.cleanTemp) cleanTemp();
      return code === 0;
    }

    case 'mix': {
      const sfx: string[] = cfg.sfx.enabled ? readJSON(epFile(ep.id, 'sfx.json'), []) : [];
      const code = await run(j, PY, ['-I', path.join(TOOLS, 'mix_simple.py'), p.vo, p.mix, ...sfx], {cwd: ROOT});
      return code === 0;
    }

    case 'render': {
      const r = cfg.render;
      // الـprops بملف JSON: ويندوز بيخرّب علامات التنصيص إذا انبعتت بسطر الأوامر
      const propsFile = epFile(ep.id, 'render-props.json');
      writeJSON(propsFile, {audio: `${ep.id}/mix.wav`});
      const code = await run(j, 'npx', ['remotion', 'render', 'src/index.ts', p.comp, p.video, `--concurrency=${r.concurrency}`, `--timeout=${r.timeoutMs}`, `--crf=${r.crf}`, `--props=${propsFile}`], {cwd: STUDIO});
      if (code !== 0) return false;
      // نسخة معاينة 720p أصغر من الحد
      const dur = getEpisode(ep.id)?.duration ?? 70;
      const kbps = Math.floor((r.previewMaxMB * 8 * 1024 * 0.92) / dur) - 128;
      await run(j, 'npx', ['remotion', 'ffmpeg', '-y', '-i', p.video, '-vf', 'scale=720:1280', '-c:v', 'libx264', '-b:v', `${kbps}k`, '-maxrate', `${kbps}k`, '-bufsize', `${kbps * 2}k`, '-c:a', 'aac', '-b:a', '128k', p.preview], {cwd: STUDIO});
      if (r.cleanTemp) cleanTemp();
      return true;
    }

    case 'cover': {
      const ok = await claudeStage(ep, 'cover', j, extra, 'modelDesign');
      if (!ok) return false;
      const code = await run(j, 'npx', ['remotion', 'still', 'src/index.ts', p.cover, p.coverPng], {cwd: STUDIO});
      if (cfg.render.cleanTemp) cleanTemp();
      return code === 0;
    }

    case 'post':
      return claudeStage(ep, 'post', j, extra, 'modelRoutine');
  }
  throw new Error('مرحلة مش معروفة');
};

/** ملاحظة على فريم: منطلّع صورته، ومنبعتها لـClaude يصلّحها */
export const sendComment = (id: string, commentId: string): Job => {
  const ep = getEpisode(id)!;
  const c = ep.comments.find((x) => x.id === commentId);
  if (!c) throw new Error('الملاحظة مش موجودة');
  const j = newJob(id, 'design', `ملاحظة فريم ${c.frame}`);
  (async () => {
    const p = paths(ep);
    await run(j, 'node', ['scripts/stills.mjs', p.comp, String(c.frame)], {cwd: STUDIO});
    const still = path.join(STUDIO, 'out', 'stills', `${p.comp}_${String(c.frame).padStart(4, '0')}.jpg`);
    const cfg = cfgOf(ep);
    const r = await runClaude(j, commentPrompt(ep, c.frame, c.text, fs.existsSync(still) ? still : undefined), cfg, {model: cfg.claude.modelDesign || undefined, resume: ep.sessions.design});
    const fresh = getEpisode(id)!;
    const fc = fresh.comments.find((x) => x.id === commentId);
    if (fc) fc.sent = r.ok;
    if (r.sessionId) fresh.sessions.design = r.sessionId;
    fresh.cost = (fresh.cost ?? 0) + (r.cost ?? 0);
    saveEpisode(fresh);
    if (cfg.render.cleanTemp) cleanTemp();
    finish(j, r.ok);
  })();
  return j;
};
