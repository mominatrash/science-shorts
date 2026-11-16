import {useEffect, useState} from 'react';

export const api = async <T = any>(url: string, opts: {method?: string; body?: unknown; raw?: BodyInit} = {}): Promise<T> => {
  const r = await fetch(url, {
    method: opts.method ?? (opts.body !== undefined || opts.raw ? 'POST' : 'GET'),
    headers: opts.raw ? {'content-type': 'application/octet-stream'} : {'content-type': 'application/json'},
    body: opts.raw ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? r.statusText);
  return j;
};

/** طلب بيعيد التحميل لما يتغيّر key */
export const useApi = <T,>(url: string | null, key: unknown = 0) => {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!url) return;
    let on = true;
    api<T>(url).then((d) => on && setData(d)).catch((e) => on && setErr(e.message));
    return () => { on = false; };
  }, [url, key]);
  return {data, err, setData};
};

export type JobInfo = {id: string; episode: string; stage: string; title: string; status: string; started: number; ended?: number; progress?: number; log?: string[]};

/** بث الشغلات المباشر من السيرفر */
export const useEvents = (onJob: (j: JobInfo) => void, onLog?: (l: {id: string; line: string; progress?: number}) => void) => {
  useEffect(() => {
    const es = new EventSource('/api/events');
    es.addEventListener('job', (e) => onJob(JSON.parse((e as MessageEvent).data)));
    if (onLog) es.addEventListener('log', (e) => onLog(JSON.parse((e as MessageEvent).data)));
    return () => es.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

export const merge = (a: any, b?: any): any => {
  if (!b) return structuredClone(a);
  const out = structuredClone(a);
  for (const [k, v] of Object.entries(b)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k]) ? merge(out[k], v) : v;
  }
  return out;
};

export const get = (o: any, path: string) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
export const set = (o: any, path: string, v: unknown) => {
  const ks = path.split('.');
  const out = structuredClone(o ?? {});
  let cur = out;
  ks.slice(0, -1).forEach((k) => { cur[k] = cur[k] ?? {}; cur = cur[k]; });
  cur[ks[ks.length - 1]] = v;
  return out;
};
export const unset = (o: any, path: string) => {
  const ks = path.split('.');
  const out = structuredClone(o ?? {});
  let cur = out;
  for (const k of ks.slice(0, -1)) { if (!cur[k]) return out; cur = cur[k]; }
  delete cur[ks[ks.length - 1]];
  return out;
};
