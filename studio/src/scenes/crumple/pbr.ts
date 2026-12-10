import * as THREE from 'three';

/*
 * Procedural PBR maps drawn on canvases: a height field is drawn first, then turned into a
 * tangent-space normal map (Sobel), plus matching roughness maps. All deterministic.
 */
const cache = new Map<string, THREE.Texture>();

export const rnd = (seed: number) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/** height canvas (white = high) → normal map texture */
export function normalFromHeight(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, strength = 2, rep: [number, number] = [1, 1]) {
  const k = `n|${key}|${rep}`;
  let t = cache.get(k);
  if (t) return t;
  const hc = canvas(w, h); const hg = hc.getContext('2d')!; draw(hg);
  const src = hg.getImageData(0, 0, w, h).data;
  const out = hg.createImageData(w, h);
  const H = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1)) * strength;
    const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1)) * strength;
    const n = new THREE.Vector3(-dx, dy, 1).normalize();
    const i = (y * w + x) * 4;
    out.data[i] = (n.x * 0.5 + 0.5) * 255; out.data[i + 1] = (n.y * 0.5 + 0.5) * 255; out.data[i + 2] = (n.z * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  const oc = canvas(w, h); oc.getContext('2d')!.putImageData(out, 0, 0);
  t = new THREE.CanvasTexture(oc);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
  cache.set(k, t);
  return t;
}

/** plain colour/roughness canvas texture with repeat */
export function paintTex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1], srgb = true) {
  const k = `p|${key}|${rep}`;
  let t = cache.get(k);
  if (t) return t;
  const c = canvas(w, h); draw(c.getContext('2d')!);
  t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(k, t);
  return t;
}

/** soft speckle noise (for grain, grit, stains) */
export function speckle(c: CanvasRenderingContext2D, n: number, rmin: number, rmax: number, col: (r: () => number) => string, seed = 1) {
  const r = rnd(seed), W = c.canvas.width, H = c.canvas.height;
  for (let i = 0; i < n; i++) {
    c.fillStyle = col(r);
    const x = r() * W, y = r() * H, s = rmin + r() * (rmax - rmin);
    c.beginPath(); c.arc(x, y, s, 0, 7); c.fill();
    // wrap so the tile repeats seamlessly
    if (x < s) { c.beginPath(); c.arc(x + W, y, s, 0, 7); c.fill(); }
    if (y < s) { c.beginPath(); c.arc(x, y + H, s, 0, 7); c.fill(); }
  }
}

/** soft dark pool texture (contact shadow under objects) */
export function poolTex() {
  return paintTex('pool', 256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 10, 128, 128, 126);
    g.addColorStop(0, 'rgba(10,10,20,0.9)'); g.addColorStop(0.45, 'rgba(10,10,20,0.55)'); g.addColorStop(1, 'rgba(10,10,20,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  }, [1, 1], false);
}

/** normal map from the luminance of an existing canvas texture (dark lines = grooves) */
export function normalFromTex(key: string, src: THREE.Texture, strength = 2, blur = 0) {
  const img = src.image as HTMLCanvasElement;
  const w = img.width, h = img.height;
  return normalFromHeight(key, w, h, (c) => {
    if (blur) c.filter = `blur(${blur}px)`;
    c.drawImage(img, 0, 0);
    c.filter = 'none';
    // luminance → grey
    const d = c.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) { const l = d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11; d.data[i] = d.data[i + 1] = d.data[i + 2] = l; }
    c.putImageData(d, 0, 0);
  }, strength, [src.repeat.x, src.repeat.y]);
}

/** roughness map: base value with soft worn (shinier) and dull patches; green channel is what three reads */
export function roughTex(key: string, base: number, spread: number, seed: number, rep: [number, number]) {
  return paintTex(`r|${key}`, 256, 256, (c) => {
    const v = Math.round(base * 255);
    c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, 0, 256, 256);
    const r = rnd(seed);
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = r() * 256, rad = 10 + r() * 40, dv = (r() - 0.5) * 2 * spread * 255;
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      const q = Math.max(0, Math.min(255, Math.round(v + dv)));
      g.addColorStop(0, `rgba(${q},${q},${q},0.8)`); g.addColorStop(1, `rgba(${q},${q},${q},0)`);
      c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }, rep, false);
}
