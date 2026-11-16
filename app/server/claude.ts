import {ROOT} from './store.js';
import {Job, log, run} from './jobs.js';

/**
 * تشغيل Claude Code بالخلفية (claude -p) بمجلد المشروع، بنفس تسجيل دخولك.
 * الرسالة بتنبعت عن طريق stdin (أسلم من علامات التنصيص على ويندوز)،
 * والسجل بيرجع stream-json فمنحوّله لأسطر مفهومة.
 */
export type ClaudeResult = {ok: boolean; sessionId?: string; text?: string; cost?: number};

export const runClaude = async (j: Job, prompt: string, cfg: any, opts: {model?: string; resume?: string}): Promise<ClaudeResult> => {
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', cfg.claude.permission || 'acceptEdits'];
  if (opts.model) args.push('--model', opts.model);
  if (opts.resume) args.push('--resume', opts.resume);
  let sessionId: string | undefined, text = '', cost: number | undefined, sawResult = false, isError = false;
  const code = await run(j, cfg.claude.exe || 'claude', args, {
    cwd: ROOT,
    stdin: prompt,
    onLine: (l) => {
      let m: any;
      try { m = JSON.parse(l); } catch { return; }
      if (m.session_id) sessionId = m.session_id;
      if (m.type === 'assistant') {
        for (const c of m.message?.content ?? []) {
          if (c.type === 'text' && c.text) log(j, `💬 ${c.text}`);
          if (c.type === 'tool_use') log(j, `🔧 ${c.name} ${JSON.stringify(c.input).slice(0, 160)}`);
        }
      }
      if (m.type === 'result') {
        sawResult = true; isError = !!m.is_error; text = m.result ?? ''; cost = m.total_cost_usd;
      }
    },
  });
  if (code !== 0 && !sawResult) log(j, 'ما قدرت شغّل claude. تأكد إنه منزّل (npm i -g @anthropic-ai/claude-code) أو حط مساره بإعدادات Claude.');
  return {ok: code === 0 && sawResult && !isError, sessionId, text, cost};
};
