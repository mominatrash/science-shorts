/** A drawn person as a card that stands in the scene's own light. */
import * as THREE from 'three';
import { M, canvasTex, lin, prep, v2 } from '../engine/kit.js';
import { LIGHT, STYLE, drawArmOver, drawToon } from './draw';

/** a person is about 1.65 m tall */
export const S = 0.5;

/** the bright rim of a bold figure lies inside its outline, on the side of the light; ink and limbs stay as dark as they are */
/** where a drawing is not dark: no light runs over its lines and limbs */
const bright = (cv) => {
  const n = 512,
    c = document.createElement('canvas'),
    x = c.getContext('2d', { willReadFrequently: true });
  c.width = c.height = n;
  x.drawImage(cv, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n);
  for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] *= Math.min(1, Math.max(0, (Math.max(d.data[i], d.data[i + 1], d.data[i + 2]) - 62) / 40));
  x.putImageData(d, 0, 0);
  return c;
};
const innerRim = (cv, side) => {
  const W = cv.width,
    k = W / 2048,
    a = document.createElement('canvas'),
    x = a.getContext('2d'),
    [d0, d1] = [46 * k, 62 * k];
  a.width = a.height = W;
  x.drawImage(cv, -side * d0, d0 * 0.7);
  x.globalCompositeOperation = 'destination-out';
  x.drawImage(cv, -side * d1, d1 * 0.7);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#fff3dc';
  x.fillRect(0, 0, W, W);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(bright(cv), 0, 0, W, W);
  const y = cv.getContext('2d');
  y.save();
  y.setTransform(1, 0, 0, 1, 0, 0);
  y.globalCompositeOperation = 'overlay';
  y.globalAlpha = 0.8;
  y.drawImage(a, 0, 0);
  // on white, where nothing can be brighter, the rim is the colour of the light
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = STYLE.rim;
  x.fillRect(0, 0, W, W);
  y.globalCompositeOperation = 'multiply';
  y.globalAlpha = 0.75;
  y.drawImage(a, 0, 0);
  y.restore();
  return cv;
};
export const rimLight = (cv, side) => {
  if (STYLE.bold) return innerRim(cv, side);
  const W = cv.width,
    mk = () => {
      const c = document.createElement('canvas');
      c.width = c.height = W;
      return c;
    },
    k = W / 2048,
    a = mk(),
    x = a.getContext('2d'),
    d0 = 5 * k,
    d1 = 10 * k;
  x.drawImage(cv, -side * d0, d0 * 0.8);
  x.globalCompositeOperation = 'destination-out';
  x.drawImage(cv, -side * d1, d1 * 0.8);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#ffe9c4';
  x.fillRect(0, 0, W, W);
  const b = mk(),
    y = b.getContext('2d');
  y.drawImage(cv, 0, 0);
  y.globalCompositeOperation = 'source-atop';
  y.globalAlpha = 0.92;
  y.drawImage(a, 0, 0);
  return b;
};
/** a card is flat, its light is not: a relief blown up from the drawing's own outline, so sun, sky and the ground's bounce each reach their side of a face */
export const relief = (cv) => {
  const N = 512,
    c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(cv, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N),
    a = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) a[i] = d.data[i * 4 + 3] / 255;
  const box = (s, r) => {
    const o = new Float32Array(N * N),
      t = new Float32Array(N * N),
      k = 1 / (2 * r + 1);
    for (let y = 0; y < N; y++) {
      let q = 0;
      for (let i = -r; i <= r; i++) q += s[y * N + Math.min(N - 1, Math.max(0, i))];
      for (let i = 0; i < N; i++) {
        t[y * N + i] = q * k;
        q += s[y * N + Math.min(N - 1, i + r + 1)] - s[y * N + Math.max(0, i - r)];
      }
    }
    for (let i = 0; i < N; i++) {
      let q = 0;
      for (let y = -r; y <= r; y++) q += t[Math.min(N - 1, Math.max(0, y)) * N + i];
      for (let y = 0; y < N; y++) {
        o[y * N + i] = q * k;
        q += t[Math.min(N - 1, y + r + 1) * N + i] - t[Math.max(0, y - r) * N + i];
      }
    }
    return o;
  };
  const h = new Float32Array(N * N);
  for (const [r, w] of [
    [7, 5],
    [16, 14],
    [27, 22],
  ]) {
    let b = a;
    for (let k = 0; k < 3; k++) b = box(b, r);
    for (let i = 0; i < N * N; i++) h[i] += b[i] * w;
  }
  for (let y = 0; y < N; y++)
    for (let i = 0; i < N; i++) {
      const p = (X, Y) => h[Math.min(N - 1, Math.max(0, Y)) * N + Math.min(N - 1, Math.max(0, X))];
      let nx = (-(p(i + 1, y) - p(i - 1, y)) / 2) * 1.5,
        ny = ((p(i, y + 1) - p(i, y - 1)) / 2) * 1.5,
        l = Math.hypot(nx, ny, 1),
        q = (y * N + i) * 4;
      d.data[q] = ((nx / l) * 0.5 + 0.5) * 255;
      d.data[q + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      d.data[q + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      d.data[q + 3] = 255;
    }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};

/** size of a drawing: the part of the figure a card shows, in figure units */
export const frame = (a) => ({ x0: -1.8, x1: 1.8, y0: a.y0 ?? -0.3, y1: 4.2 });

/** squeezes a drawing where it passes an opening: at x (figure units) it is no higher than h around y, and swells again `soft` away from it */
const squeezed = (cv, b, { x, y, h, flat = 0.14, soft = 0.55 }) => {
  const n = cv.width,
    from = cv.getContext('2d').getImageData(0, 0, n, n).data,
    out = document.createElement('canvas'),
    c = out.getContext('2d'),
    X = (b.x1 - b.x0) / n,
    Y = (b.y1 - b.y0) / n;
  out.width = out.height = n;
  c.imageSmoothingQuality = 'high';
  for (let i = 0; i < n; i++) {
    const far = Math.abs(b.x0 + (i + 0.5) * X - x),
      q = Math.min(1, Math.max(0, (far - flat) / soft)),
      g = 1 - q * q * (3 - 2 * q);
    let top = 0,
      end = n - 1;
    while (top < n && from[(top * n + i) * 4 + 3] < 40) top++;
    if (top == n) continue;
    while (from[(end * n + i) * 4 + 3] < 40) end--;
    const tall = end - top + 1,
      want = h / Y,
      mid = (b.y1 - y) / Y,
      k = 1 + (Math.min(1, want / tall) - 1) * g, // how much of its height is left
      size = tall * k,
      low = Math.max(mid - want / 2, Math.min(mid + want / 2 - size, top + (tall - size) / 2)), // and it lies inside the opening
      at = top + (tall - size) / 2 + (low - top - (tall - size) / 2) * g;
    c.drawImage(cv, i, top, 1, tall, i, at, 1, size);
  }
  return out;
};

/** draws an actor in a pose onto a canvas of n x n pixels */
export function paint(a, now, n) {
  const b = frame(a),
    cv = document.createElement('canvas'),
    c = cv.getContext('2d');
  cv.width = cv.height = n;
  LIGHT.sun = a.flip ? -1 : 1;
  c.setTransform(n / (b.x1 - b.x0), 0, 0, n / (b.y1 - b.y0), (-b.x0 * n) / (b.x1 - b.x0), (b.y1 * n) / (b.y1 - b.y0));
  if (a.w.thing) {
    a.w.thing(c, now);
    return a.w.plain ? cv : rimLight(cv, a.flip ? -1 : 1);
  }
  drawToon(c, a.w, now.pose, now.face, now.held ?? []);
  for (const side of now.over ?? '') drawArmOver(c, a.w, now.pose, side, now.held);
  return rimLight(now.squeeze ? squeezed(cv, b, now.squeeze) : cv, a.flip ? -1 : 1);
}

/** metres per figure unit */
export const scaleOf = (a) => S * (a.s ?? 1) * (a.order == 4 ? 0.92 : 1);

/** cuts a card down to what is drawn on it, so that its empty part stands in nobody's way; false: nothing is drawn */
function trimmed(g, cv) {
  const n = cv.width,
    d = cv.getContext('2d').getImageData(0, 0, n, n).data;
  let [l, r, t, b] = [n, -1, n, -1];
  for (let i = 3, k = 0; i < d.length; i += 4, k++)
    if (d[i] > 2) {
      const x = k % n,
        y = (k / n) | 0;
      if (x < l) l = x;
      if (x > r) r = x;
      if (y < t) t = y;
      if (y > b) b = y;
    }
  if (r < 0) return false;
  const { position: p, uv } = g.attributes,
    [x0, x1, y1, y0] = [p.getX(0), p.getX(1), p.getY(0), p.getY(2)];
  for (let i = 0; i < 4; i++) {
    const u = (i % 2 ? r + 1 : l) / n,
      v = (i > 1 ? b + 1 : t) / n;
    p.setXY(i, x0 + (x1 - x0) * u, y1 + (y0 - y1) * v);
    uv.setXY(i, u, 1 - v);
  }
  return true;
}

/** an actor as a card in the scene, facing the camera at eye */
export function card(add, a, eye, glow = 0.1, now = a) {
  const b = frame(a),
    cv = paint(a, now, 2048),
    g = new THREE.PlaneGeometry(b.x1 - b.x0, b.y1 - b.y0),
    q = new THREE.Object3D(),
    k = scaleOf(a),
    map = canvasTex(cv);
  g.translate((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0);
  if (a.w.thing && !trimmed(g, cv)) return null;
  q.position.set(a.p[0], a.p[1] + 0.004, a.p[2]);
  if (a.front) q.lookAt(a.p[0] + a.front[0], q.position.y, a.p[2] + a.front[1]);
  else q.lookAt(eye[0], q.position.y, eye[2]);
  q.scale.set(a.flip ? -k : k, k, k);
  q.updateMatrix();
  g.applyMatrix4(q.matrix);
  if (a.flip) g.index.array.reverse();
  if (a.glow) {
    // fire, steam: soft edges, and light of its own
    const f = M({ map, color: lin(0, 0, 0), transparent: true, depthWrite: false, roughness: 1, specularIntensity: 0, emissive: lin(1, 1, 1), emissiveMap: map, emissiveIntensity: a.glow });
    f.name = 'glow';
    f.castShadow = false; // its empty part would throw the shade of a pane
    return add(prep(g), f);
  }
  if (a.w.thing) {
    // drops, snow, breath: soft edges, lit by the scene
    const f = M({ map, color: lin(0.97, 0.97, 0.97).multiplyScalar(a.dim ?? 1), transparent: true, depthWrite: false, roughness: 0.8 });
    f.name = 'glow';
    f.castShadow = false; // its empty part would throw the shade of a pane
    return add(prep(g), f);
  }
  const m = M({
    map,
    alphaTest: 0.5,
    normalMap: relief(cv),
    normalScale: v2(1),
    roughness: 0.85,
    color: lin(0.97, 0.97, 0.97).multiplyScalar(a.dim ?? 1),
    emissive: lin(1, 0.92, 0.8),
    emissiveMap: map,
    emissiveIntensity: glow,
  });
  m.name = 'card';
  add(prep(g), m);
}
