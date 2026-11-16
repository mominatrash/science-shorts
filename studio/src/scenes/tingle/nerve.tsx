import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {rng} from '../../lib/anim';
import {outlineMat} from '../toon/toon';
import {toonMaterial} from '../../inkbeat/mat/materials';

/**
 * عالم جوا العصب (حلقة التنميل ep20):
 * حزمة ألياف عصبية عضوية (ميالين لؤلؤي بعقد رانفييه غير منتظمة، نتوءات خلايا شوان، سطح فيه خطوط وتجاعيد)،
 * ألياف كولاجين رفيعة، شعيرات دم فيها كريات حمرا، وإشارات ضو ماشية على الألياف.
 * الضغط (sq) بيعصر الحزمة عند y≈0. المحور: الألياف ماشية على y (لفوق = باتجاه المخ).
 */

export const Y0 = -9, Y1 = 9;
const bump = (y: number, w = 0.95) => Math.exp(-((y / w) ** 2));
const sstep = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** ضجيج ناعم حتمي (مجموع موجات باتجاهات عشوائية) — للأسطح العضوية */
export const makeNoise = (seed: number, oct = 7) => {
  const r = rng(seed);
  const w = Array.from({length: oct}, (_, k) => {
    const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    return {x: d.x, y: d.y, z: d.z, f: (1 + k * 0.85) * (0.8 + r() * 0.5), ph: r() * 6.28, a: 1 / (1 + k * 0.7)};
  });
  const n = w.reduce((s, q) => s + q.a, 0);
  return (x: number, y: number, z: number) => {
    let s = 0;
    for (const q of w) s += q.a * Math.sin((x * q.x + y * q.y + z * q.z) * q.f * 2 + q.ph);
    return s / n;
  };
};

type Noise = (x: number, y: number, z: number) => number;
export type Fiber = {a: number; rad: number; R: number; tw: number; wob: number; nodes: number[]; schwann: {y: number; ang: number; amp: number}[]; nz: Noise};

export const useFibers = (n = 9, seed = 7) =>
  useMemo<Fiber[]>(() => {
    const r = rng(seed);
    return Array.from({length: n}, (_, i) => {
      // عقد رانفييه بمسافات مش متساوية
      const nodes: number[] = [];
      let y = Y0 - 1 - r() * 1.2;
      while (y < Y1 + 1.5) { nodes.push(y); y += 0.85 + r() * 0.7; }
      const schwann = nodes.slice(0, -1).map((y0, k) => ({y: y0 + (nodes[k + 1] - y0) * (0.3 + r() * 0.4), ang: r() * 6.28, amp: 0.12 + r() * 0.14}));
      return {
        a: (i / n) * Math.PI * 2 + r() * 0.5,
        rad: i === 0 ? 0.1 : 0.45 + Math.sqrt(r()) * 0.85,
        R: 0.14 + r() * 0.08,
        tw: 0.05 + r() * 0.06,
        wob: r() * 6.28,
        nodes, schwann, nz: makeNoise(100 + i + seed * 13),
      };
    });
  }, [n, seed]);

const segAt = (ns: number[], y: number) => {
  let k = 0;
  while (k < ns.length - 2 && ns[k + 1] <= y) k++;
  return k;
};

/** توصيل قفزي: الإشارة بتقفز من عقدة لعقدة (الألياف المغلّفة بالميالين) */
export const saltatory = (f: Fiber, y: number) => {
  const ns = f.nodes;
  const k = segAt(ns, y);
  const fr = (y - ns[k]) / (ns[k + 1] - ns[k]);
  return ns[k] + sstep(0.55, 1, fr) * (ns[k + 1] - ns[k]);
};

/** نقطة على الليف عند ارتفاع y مع ضغط sq (فيه تموّج طبيعي متل الألياف الحقيقية) */
export const fiberPoint = (f: Fiber, y: number, sq: number, out = new THREE.Vector3()) => {
  const b = bump(y) * sq;
  const ang = f.a + y * f.tw;
  const rr = f.rad * (1 - 0.5 * b);
  return out.set(
    Math.cos(ang) * rr * (1 - 0.35 * b) + 0.09 * Math.sin(y * 2.2 + f.wob) + 0.12 * f.nz(y * 0.25, 0, 3),
    y,
    Math.sin(ang) * rr + 0.07 * Math.cos(y * 1.8 + f.wob * 1.3) + 0.12 * f.nz(3, y * 0.25, 0),
  );
};

/** geometry بتنمسح لما تتغير (ريندر طويل بدون تسريب ذاكرة) */
const useGeo = (make: () => THREE.BufferGeometry, key: string) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(make, [key]);
  useEffect(() => () => g.dispose(), [g]);
  return g;
};

/** أنبوب على منحنى، نصف القطر بيتغير مع الطول والزاوية (سطح عضوي) */
const tubeGeo = (pts: THREE.Vector3[], radius: (i: number, u: number, v: number) => number, radial = 30, color?: (i: number, v: number) => THREE.Color) => {
  const curve = new THREE.CatmullRomCurve3(pts);
  const N = pts.length - 1;
  const frames = curve.computeFrenetFrames(N, false);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], col: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const P = curve.getPointAt(u);
    const nn = frames.normals[i], bb = frames.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const v = (j / radial) * Math.PI * 2;
      const R = radius(i, u, v);
      const c = Math.cos(v), s = Math.sin(v);
      pos.push(P.x + R * (c * nn.x + s * bb.x), P.y + R * (c * nn.y + s * bb.y), P.z + R * (c * nn.z + s * bb.z));
      uv.push(u, j / radial);
      if (color) { const cc = color(i, v); col.push(cc.r, cc.g, cc.b); }
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** خريطة نتوء: خطوط رفيعة على طول الليف (طبقات الميالين) مع تجاعيد ناعمة */
let fiberNormalCache: THREE.CanvasTexture | null = null;
const fiberNormal = () => {
  if (fiberNormalCache) return fiberNormalCache;
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  const r = rng(77);
  const waves = Array.from({length: 46}, (_, k) => {
    // تردد عالي حوالين الليف ومنخفض على طوله => خطوط طولية
    const kv = Math.round(4 + r() * 40), ku = Math.round((r() - 0.5) * (k < 30 ? 4 : 14));
    return {ku, kv, ph: r() * 6.28, a: (0.5 + r()) / Math.hypot(ku * 3, kv)};
  });
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let dx = 0, dy = 0;
    waves.forEach((w) => {
      const arg = ((w.ku * x + w.kv * y) / S) * Math.PI * 2 + w.ph;
      const d = Math.cos(arg) * w.a;
      dx += d * w.ku; dy += d * w.kv;
    });
    const nx = dx * 0.5, ny = dy * 0.5, l = Math.hypot(nx, ny, 1);
    const i = (y * S + x) * 4;
    img.data[i] = ((nx / l) * 0.5 + 0.5) * 255;
    img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255;
    img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  fiberNormalCache = new THREE.CanvasTexture(c);
  fiberNormalCache.wrapS = fiberNormalCache.wrapT = THREE.RepeatWrapping;
  fiberNormalCache.repeat.set(26, 2);
  return fiberNormalCache;
};

const STEPS = 360;
const fiberPts = (f: Fiber, sq: number) => Array.from({length: STEPS + 1}, (_, i) => fiberPoint(f, Y0 + ((Y1 - Y0) * i) / STEPS, sq));

/** نصف قطر الميالين عند (y، زاوية): عقد متضيقة، تدرّج عند أطراف القطعة، نتوء نواة خلية شوان، وضجيج */
const myelinRadius = (f: Fiber, y: number, v: number, sq: number) => {
  const ns = f.nodes;
  const k = segAt(ns, y);
  const dn = Math.min(y - ns[k], ns[k + 1] - y);
  const node = 1 - 0.62 * Math.exp(-((dn / 0.085) ** 2));
  const taper = 0.78 + 0.22 * sstep(0, 0.32, dn);
  const sc = f.schwann[Math.min(k, f.schwann.length - 1)];
  const dv = Math.abs((((v - sc.ang + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI);
  const face = Math.max(0, Math.cos(Math.min(dv, Math.PI / 2)));
  const nucleus = sc.amp * Math.exp(-(((y - sc.y) / 0.2) ** 2)) * face ** 3;
  const organic = 1 + 0.07 * f.nz(Math.cos(v) * 1.4, y * 1.6, Math.sin(v) * 1.4) + 0.025 * f.nz(Math.cos(v) * 5, y * 7, Math.sin(v) * 5);
  return f.R * node * taper * organic * (1 + nucleus) * (1 - 0.25 * sq * bump(y));
};

const Axon: React.FC<{f: Fiber; sq: number; starve: number; ink: number; toon?: boolean}> = ({f, sq, starve, ink, toon}) => {
  const key = `${f.a}|${sq.toFixed(2)}|${starve.toFixed(2)}`;
  const myelin = useGeo(() => {
    const base = new THREE.Color('#f1d8c0'), pink = new THREE.Color('#e3b6a6'), pale = new THREE.Color('#808a96'), nodeC = new THREE.Color('#c98d7c');
    const c = new THREE.Color();
    return tubeGeo(fiberPts(f, sq), (i, _u, v) => myelinRadius(f, Y0 + ((Y1 - Y0) * i) / STEPS, v, sq), 36, (i, v) => {
      const y = Y0 + ((Y1 - Y0) * i) / STEPS;
      const ns = f.nodes;
      const k = segAt(ns, y);
      const dn = Math.min(y - ns[k], ns[k + 1] - y);
      c.copy(base).lerp(pink, 0.5 + 0.5 * f.nz(Math.cos(v), y * 0.9, Math.sin(v)));
      c.lerp(nodeC, Math.exp(-((dn / 0.12) ** 2)) * 0.8);
      return c.lerp(pale, starve * bump(y, 1.2)).clone();
    });
  }, key);
  const nmap = fiberNormal();
  const ns = useMemo(() => new THREE.Vector2(0.14, 0.14), []);
  if (toon) return <mesh geometry={myelin} material={toonMaterial({color: '#ffffff', vertexColors: true, tex: 'fabric', texScale: 3})} castShadow receiveShadow />;
  return (
    <mesh geometry={myelin}>
      <meshPhysicalMaterial vertexColors roughness={0.38} normalMap={nmap} normalScale={ns}
        clearcoat={1} clearcoatRoughness={0.18} sheen={1} sheenColor="#ffd9c8" sheenRoughness={0.45}
        emissive="#4a2418" emissiveIntensity={0.18} envMapIntensity={1.2} />
      {ink > 0 && <mesh geometry={myelin} material={outlineMat(ink)} />}
    </mesh>
  );
};

export const AxonBundle: React.FC<{fibers: Fiber[]; sq: number; starve: number; ink?: number; toon?: boolean}> = ({fibers, sq, starve, ink = 0, toon}) => {
  const q = Math.round(sq * 50) / 50;
  const s = Math.round(starve * 20) / 20;
  return <>{fibers.map((f, i) => <Axon key={i} f={f} sq={q} starve={s} ink={ink} toon={toon} />)}</>;
};

const mergeGeos = (gs: THREE.BufferGeometry[]) => {
  let nv = 0, ni = 0;
  gs.forEach((g) => { nv += g.getAttribute('position').count; ni += g.getIndex()!.count; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  gs.forEach((g) => {
    pos.set(g.getAttribute('position').array as Float32Array, ov * 3);
    nor.set(g.getAttribute('normal').array as Float32Array, ov * 3);
    const ix = g.getIndex()!.array;
    for (let k = 0; k < ix.length; k++) idx[oi + k] = ix[k] + ov;
    ov += g.getAttribute('position').count; oi += ix.length;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
};

/** ألياف كولاجين رفيعة بين الألياف العصبية (نسيج ضام) */
export const Collagen: React.FC<{sq: number; n?: number}> = ({sq, n = 34}) => {
  const strands = useFibers(n, 41);
  const q = Math.round(sq * 50) / 50;
  const geo = useGeo(() => {
    const parts = strands.map((s, i) => {
      const f = {...s, rad: 0.3 + (i % 7) * 0.22, R: 0.008 + (i % 3) * 0.004};
      return tubeGeo(Array.from({length: 121}, (_, k) => fiberPoint(f, Y0 + ((Y1 - Y0) * k) / 120, q)), () => f.R, 5);
    });
    const g = mergeGeos(parts);
    parts.forEach((p) => p.dispose());
    return g;
  }, `col${q}`);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color="#e8dcd4" roughness={0.6} transparent opacity={0.28} depthWrite={false} />
    </mesh>
  );
};

/** نسيج ناعم دايري للتوهج */
let glowCache: THREE.CanvasTexture | null = null;
export const glowTex = () => {
  if (glowCache) return glowCache;
  const S = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.18, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.18)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  glowCache = new THREE.CanvasTexture(c);
  return glowCache;
};

/** إشارة ضو: نواة بيضا + هالة ملوّنة + ذيل (الهالة بتبين من ورا الميالين، كأن الضو جوا الليف) */
export const Pulse: React.FC<{p: THREE.Vector3; dir?: number; color: string; a: number; size?: number}> = ({p, dir = 1, color, a, size = 1}) => {
  const tex = glowTex();
  if (a < 0.01) return null;
  return (
    <group position={p}>
      <sprite scale={[0.75 * size, 0.75 * size, 1]} renderOrder={10}>
        <spriteMaterial map={tex} color={color} transparent opacity={0.55 * a} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
      </sprite>
      <sprite scale={[0.2 * size, 0.2 * size, 1]} renderOrder={11}>
        <spriteMaterial map={tex} color="#ffffff" transparent opacity={0.8 * a} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
      </sprite>
      {[1, 2, 3, 4, 5].map((k) => (
        <sprite key={k} position={[0, -dir * k * 0.09 * size, 0]} scale={[0.32 * size * (1 - k * 0.15), 0.32 * size * (1 - k * 0.15), 1]}>
          <spriteMaterial map={tex} color={color} transparent opacity={0.3 * a * (1 - k / 6)} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
};

/** شعيرة دم لافّة حوالين الحزمة، وكرياتها */
const capPoint = (k: number, u: number, sq: number, out = new THREE.Vector3()) => {
  const y = Y0 + (Y1 - Y0) * u;
  const ang = k * Math.PI + y * 0.42;
  const b = bump(y) * sq;
  const rr = 1.55 * (1 - 0.45 * b);
  return out.set(Math.cos(ang) * rr * (1 - 0.3 * b) + 0.1 * Math.sin(y * 1.7 + k), y, Math.sin(ang) * rr);
};

const rbcGeo = () => {
  // مقطع كرية حمرا: قرص مقعّر من الوسط
  const prof = (r: number) => 0.5 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.21 + 2.0 * r * r - 1.12 * r ** 4);
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) pts.push(new THREE.Vector2(Math.max(0.001, i / 24), prof(i / 24)));
  for (let i = 24; i >= 0; i--) pts.push(new THREE.Vector2(Math.max(0.001, i / 24), -prof(i / 24)));
  return new THREE.LatheGeometry(pts, 32);
};

export const Capillary: React.FC<{k: number; sq: number; flow: number; ink?: number; near?: [number, number, number]; toon?: boolean}> = ({k, sq, flow, ink = 0, near, toon}) => {
  const q = Math.round(sq * 50) / 50;
  const nz = useMemo(() => makeNoise(300 + k), [k]);
  const geo = useGeo(() => tubeGeo(Array.from({length: 241}, (_, i) => capPoint(k, i / 240, q)), (i, _u, v) => {
    const y = Y0 + ((Y1 - Y0) * i) / 240;
    const organic = 1 + 0.12 * nz(Math.cos(v) * 2, y * 1.2, Math.sin(v) * 2) + 0.05 * nz(Math.cos(v) * 6, y * 5, Math.sin(v) * 6);
    return 0.14 * organic * (1 - 0.55 * q * bump(y));
  }, 24), `${k}|${q}`);
  const rbc = useMemo(rbcGeo, []);
  const cells = useMemo(() => {
    const r = rng(31 + k);
    return Array.from({length: 46}, () => ({u: r(), rx: r() * 6.28, ry: r() * 6.28, s: 0.085 + r() * 0.02}));
  }, [k]);
  return (
    <>
      {toon ? (
        <mesh geometry={geo} material={toonMaterial({color: '#c0404c', transparent: true, opacity: 0.38, depthWrite: false})} />
      ) : (
        <mesh geometry={geo}>
          <meshPhysicalMaterial color="#b0303c" roughness={0.35} clearcoat={0.8} transparent opacity={0.32} depthWrite={false} sheen={0.6} sheenColor="#ff9aa4" />
        </mesh>
      )}
      {cells.map((c, i) => {
        const u = (((c.u + flow * 0.045) % 1) + 1) % 1;
        const p = capPoint(k, u, q);
        if (near && Math.hypot(p.x - near[0], p.y - near[1], p.z - near[2]) < 2.1) return null;
        const squeezed = 1 - 0.35 * q * bump(p.y);
        return (
          <mesh key={i} geometry={rbc} position={p} rotation={[c.rx + flow * 0.3, c.ry, 0]} scale={[c.s * squeezed, c.s * squeezed, c.s * squeezed]}>
            {toon ? <primitive object={toonMaterial({color: '#d0303a'})} attach="material" /> : <meshPhysicalMaterial color="#c8222f" roughness={0.42} sheen={0.8} sheenColor="#ff8f8f" clearcoat={0.4} />}
            {ink > 0 && <mesh geometry={rbc} material={outlineMat(ink * 0.7)} />}
          </mesh>
        );
      })}
    </>
  );
};

/** ذرات عايمة بالسائل (عمق) */
export const Motes: React.FC<{t: number; n?: number; seed?: number; area?: [number, number, number]}> = ({t, n = 140, seed = 5, area = [9, 18, 9]}) => {
  const tex = glowTex();
  const m = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}, () => ({x: (r() - 0.5) * area[0], y: (r() - 0.5) * area[1], z: (r() - 0.5) * area[2], s: 0.03 + r() * 0.06, ph: r() * 6.28, v: 0.08 + r() * 0.12}));
  }, [n, seed, area]);
  return (
    <>
      {m.map((d, i) => {
        const y = ((((d.y + t * d.v + area[1] / 2) % area[1]) + area[1]) % area[1]) - area[1] / 2;
        return (
          <sprite key={i} position={[d.x + 0.2 * Math.sin(t * 0.4 + d.ph), y, d.z + 0.2 * Math.cos(t * 0.3 + d.ph)]} scale={[d.s, d.s, 1]}>
            <spriteMaterial map={tex} color="#bfe6ff" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};
