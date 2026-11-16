import {spawn} from 'node:child_process';
import fs from 'node:fs';
import {EventEmitter} from 'node:events';

/** شغلة بالخلفية (whisper، ريندر، Claude...) مع سجل مباشر للواجهة */
export type Job = {
  id: string; episode: string; stage: string; title: string;
  status: 'running' | 'done' | 'failed' | 'stopped';
  started: number; ended?: number; log: string[]; progress?: number;
};

const jobs = new Map<string, Job>();
const kids = new Map<string, ReturnType<typeof spawn>>();
export const bus = new EventEmitter();
bus.setMaxListeners(100);

let n = 0;
export const newJob = (episode: string, stage: string, title: string): Job => {
  const j: Job = {id: `${Date.now().toString(36)}-${++n}`, episode, stage, title, status: 'running', started: Date.now(), log: []};
  jobs.set(j.id, j);
  bus.emit('job', j);
  return j;
};
export const log = (j: Job, line: string) => {
  const clean = line.replace(/\x1b\[[0-9;]*m/g, '');
  for (const l of clean.split(/\r?\n|\r/)) {
    if (!l.trim()) continue;
    j.log.push(l);
    if (j.log.length > 2000) j.log.shift();
    const m = l.match(/(?:Rendered|Encoded)\s+(\d+)\/(\d+)/);
    if (m) j.progress = +m[1] / +m[2];
    bus.emit('log', {id: j.id, line: l, progress: j.progress});
  }
};
export const finish = (j: Job, ok: boolean, msg?: string) => {
  if (msg) log(j, msg);
  if (j.status === 'running') j.status = ok ? 'done' : 'failed';
  j.ended = Date.now();
  bus.emit('job', j);
};

/** يشغّل أمر ويرجع promise بينحل لما يخلص؛ السجل بيروح عالشغلة */
export const run = (j: Job, cmd: string, args: string[], opts: {cwd: string; env?: Record<string, string>; logFile?: string; onLine?: (l: string) => void; stdin?: string}) =>
  new Promise<number>((resolve) => {
    log(j, `$ ${cmd} ${args.join(' ')}`);
    const p = spawn(cmd, args, {cwd: opts.cwd, env: {...process.env, ...opts.env}, shell: process.platform === 'win32', windowsHide: true});
    kids.set(j.id, p);
    const file = opts.logFile ? fs.createWriteStream(opts.logFile, {flags: 'a'}) : null;
    const on = (d: Buffer) => {
      const s = d.toString('utf8');
      file?.write(s);
      log(j, s);
      if (opts.onLine) s.split(/\r?\n/).forEach((l) => l.trim() && opts.onLine!(l));
    };
    p.stdout.on('data', on);
    p.stderr.on('data', on);
    if (opts.stdin !== undefined) { p.stdin.write(opts.stdin); p.stdin.end(); }
    p.on('close', (code) => { file?.end(); kids.delete(j.id); resolve(code ?? 1); });
    p.on('error', (e) => { log(j, `خطأ: ${e.message}`); resolve(1); });
  });

export const stop = (id: string) => {
  const j = jobs.get(id);
  const p = kids.get(id);
  if (p?.pid) {
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], {windowsHide: true});
    else p.kill('SIGTERM');
  }
  if (j && j.status === 'running') { j.status = 'stopped'; j.ended = Date.now(); bus.emit('job', j); }
};
export const listJobs = (episode?: string) => [...jobs.values()].filter((j) => !episode || j.episode === episode).sort((a, b) => b.started - a.started);
export const getJob = (id: string) => jobs.get(id);
