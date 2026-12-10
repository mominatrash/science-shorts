import * as THREE from 'three';
import {rng} from '../lib/anim';

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
};

const tex = (c: HTMLCanvasElement, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

/** خلفية الهوية: رمادي مزرق شعاعي، مركزه على 42% من الارتفاع */
export function brandBackground(cols: [string, string, string] = ['#26364f', '#151f30', '#0a0f18']) {
  const [c, g] = canvas(540, 960);
  const gr = g.createRadialGradient(270, 403, 0, 270, 403, 620);
  gr.addColorStop(0, cols[0]);
  gr.addColorStop(0.5, cols[1]);
  gr.addColorStop(1, cols[2]);
  g.fillStyle = gr;
  g.fillRect(0, 0, 540, 960);
  return tex(c);
}

/** نفخة غيمة ناعمة، مضاءة من فوق — بنركّب منها غيوم حجمية */
export function cloudPuff(seed = 1) {
  const r = rng(seed);
  const S = 256;
  const [c, g] = canvas(S, S);
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2, d = r() * 52;
    const x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 0.7;
    const rad = 38 + r() * 46;
    const gr = g.createRadialGradient(x, y - rad * 0.25, 0, x, y, rad);
    const lit = y < S / 2 ? 255 : 228;
    gr.addColorStop(0, `rgba(${lit},${lit},255,0.55)`);
    gr.addColorStop(0.6, `rgba(${lit - 20},${lit - 12},${255 - 5},0.25)`);
    gr.addColorStop(1, 'rgba(200,214,234,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  return tex(c);
}

/** توهج دائري (للعادم، الشق، النقاط الساخنة) */
export function glow(inner = '#ffd27a', mid = '#ff6a3d') {
  const S = 128;
  const [c, g] = canvas(S, S);
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.35, mid);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  return tex(c);
}

/** سما زرقا بالنهار (ورا شباك الكابينة) */
export function daySky() {
  const [c, g] = canvas(64, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#2f7fd0');
  gr.addColorStop(0.6, '#79bdf2');
  gr.addColorStop(1, '#d6eeff');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 512);
  return tex(c);
}

/**
 * جلد جسم الكوميت. العرض = حول الجسم (u)، الطول = على طول الجسم (v).
 * u=0 هو الجنب المواجه للكاميرا، u=0.25 فوق، u=0.5 الجنب الثاني.
 * v=0 الذيل، v=1 المقدمة.
 */
export const COMET = {
  L: 8.4,
  R: 0.44,
  winCount: 18,
  winSize: 0.15,
  winPitch: 0.31,
  winX0: -2.75, // أقرب شباك للمقدمة (المقدمة على -X)
  winPhi: 0.16, // زاوية الشبابيك فوق خط المنتصف (راديان)
};

export function cometSkin() {
  const Wd = 1024, Ht = 4096;
  const [c, g] = canvas(Wd, Ht);
  // معدن أبيض مع تدرج خفيف
  g.fillStyle = '#eef1f5';
  g.fillRect(0, 0, Wd, Ht);
  // بطن أغمق شوي
  const belly = g.createLinearGradient(0, 0, Wd, 0);
  belly.addColorStop(0.0, 'rgba(0,0,0,0)');
  belly.addColorStop(0.62, 'rgba(0,0,0,0)');
  belly.addColorStop(0.75, 'rgba(120,135,155,0.35)');
  belly.addColorStop(0.88, 'rgba(0,0,0,0)');
  g.fillStyle = belly;
  g.fillRect(0, 0, Wd, Ht);
  // خطوط الألواح (panel lines)
  g.strokeStyle = 'rgba(90,105,125,0.35)';
  g.lineWidth = 2;
  for (let i = 1; i < 28; i++) {
    const y = (i / 28) * Ht;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(Wd, y);
    g.stroke();
  }
  // مسامير صغيرة
  const r = rng(11);
  g.fillStyle = 'rgba(110,125,145,0.25)';
  for (let i = 0; i < 2500; i++) g.fillRect(r() * Wd, r() * Ht, 2, 2);

  const vOf = (x: number) => (COMET.L / 2 - x) / COMET.L; // x بالعالم -> v (الذيل +X)
  const uSide = [0, 0.5];
  // خط أزرق (cheatline) على الجنبين
  uSide.forEach((u0) => {
    const y0 = vOf(3.4) * Ht, y1 = vOf(-3.55) * Ht;
    const top = Math.min(y0, y1), h = Math.abs(y1 - y0);
    const px = (uu: number) => ((uu % 1) + 1) % 1 * Wd;
    const band = (uc: number, wu: number, col: string) => {
      g.fillStyle = col;
      const x = px(uc - wu / 2);
      g.fillRect(x, top, wu * Wd, h);
      if (x + wu * Wd > Wd) g.fillRect(x - Wd, top, wu * Wd, h);
    };
    const dir = u0 === 0 ? -1 : 1; // تحت خط الشبابيك
    band(u0 + dir * 0.012, 0.022, '#1f57b5');
    band(u0 + dir * 0.03, 0.006, '#1f57b5');
  });
  // الشبابيك المربعة
  const winU = COMET.winPhi / (Math.PI * 2);
  const wPx = (COMET.winSize / (2 * Math.PI * COMET.R)) * Wd;
  const hPx = (COMET.winSize / COMET.L) * Ht;
  for (let i = 0; i < COMET.winCount; i++) {
    const x = COMET.winX0 + i * COMET.winPitch;
    const y = vOf(x) * Ht;
    [winU, 0.5 - winU].forEach((u) => {
      const cx = u * Wd;
      g.fillStyle = '#17233a';
      g.beginPath();
      g.roundRect(cx - wPx / 2, y - hPx / 2, wPx, hPx, 4);
      g.fill();
      g.fillStyle = 'rgba(140,190,255,0.35)';
      g.fillRect(cx - wPx / 2 + 3, y - hPx / 2 + 3, wPx * 0.35, hPx - 6);
    });
  }
  // زجاج الكوكبيت
  [0.06, 0.44].forEach((u) => {
    for (let k = 0; k < 3; k++) {
      const x = -3.62 - k * 0.12;
      const y = vOf(x) * Ht;
      g.fillStyle = '#121a2a';
      g.beginPath();
      g.roundRect(u * Wd - 34 + k * 0, y - 16, 68, 26, 6);
      g.fill();
    }
  });
  const t = tex(c);
  t.flipY = false;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** خريطة نتوء خفيفة لجدار الكابينة */
export function cabinPanel() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#d9dee6';
  g.fillRect(0, 0, 512, 512);
  const r = rng(5);
  for (let i = 0; i < 9000; i++) {
    const v = 200 + r() * 40;
    g.fillStyle = `rgba(${v},${v + 4},${v + 10},0.25)`;
    g.fillRect(r() * 512, r() * 512, 2, 2);
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}
