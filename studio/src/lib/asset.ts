import {staticFile} from 'remotion';

/** مسار ملف: بصفحة الآيفون من جنب index.html، وبـRemotion من public */
export const asset = (p: string) => {
  const base = typeof window !== 'undefined' ? (window as unknown as {__assetBase?: string}).__assetBase : undefined;
  return base ? new URL(p, base).href : staticFile(p);
};
