import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, getInputProps, useCurrentFrame, useVideoConfig} from 'remotion';
import {CamRig, Cam, CloudField, Post, StudioEnv} from '../../three/common';
import {brandBackground, glow} from '../../three/textures';
import {FPS, H, P, W, clamp, lerp, rng, shake, track} from '../../lib/anim';
import {Glass, Motes} from '../thermos/parts';
import {teardropGeo} from '../rain/parts';

/*
 * حلقة 24 — ليش البحر أزرق؟
 * عمود بحر (ديوراما) معلّق بفضاء الهوية: سطحه y=0، عمقه 42 (وحدة = متر تقريباً).
 * شعاع الشمس بينزل، بيتفكك لـ5 موجات (أحمر…أزرق) بأطوال موجية مختلفة،
 * والموية بتمتص الأحمر أول ما تنزل. لقطة وحدة بتلف (آخر فريم = أول فريم).
 */

export const T_END = 51.6;
export const SEA_FRAMES = Math.round(T_END * FPS);

const DEPTH = 42;
export const F_Y = 9; // نقطة تفكك الضو الأبيض
export const GLASS_AT: [number, number, number] = [-6.4, 0, 4.2];
export const DROP_AT: [number, number, number] = [0.35, -20.2, 2.4];
const SUN: [number, number, number] = [0, 27, -3];

/** الألوان: أحمر، برتقالي، أصفر، أخضر، أزرق — مع طول موجي (للرسم) ومسافة اختفاء بالموية */
export const BANDS = [
  {c: '#ff3b3b', lam: 1.7, L: 3.5},
  {c: '#ff8a2a', lam: 1.48, L: 7},
  {c: '#ffe14a', lam: 1.3, L: 12},
  {c: '#3dff7a', lam: 1.1, L: 18},
  {c: '#3aa8ff', lam: 0.82, L: 45},
];
export const bandX = (k: number, y: number) => (k - 2) * 0.78 * clamp((F_Y - y) / 4.2) ** 0.8;

/* ---------- الكاميرا ---------- */

const orbit = (tau: number): Cam & {roll: number} => {
  const a = 0.35 + 0.03 * tau, R = 24;
  return {x: -4.5 + R * Math.sin(a), y: 7 + 0.5 * Math.sin(tau * 0.4), z: 3 + R * Math.cos(a), tx: -4.5, ty: 1.4, tz: 3, fov: 38, roll: 0};
};

const camTrack = track({...orbit(2.3)}, (tl, o) => {
  // يعكس السما: نقرّب لسطح البحر والغيوم فوقه
  tl.to(o, {x: 24, y: 12, z: 38, tx: 0, ty: 6, tz: 0, fov: 38, duration: 2.0, ease: 'power2.inOut'}, 2.3)
    // مو السبب الأساسي: ننزل لمستوى الموج
    .to(o, {x: 13, y: 5.5, z: 27, tx: 0, ty: 1, tz: 0, fov: 34, duration: 1.9, ease: 'sine.inOut'}, 4.4)
    // السر في ضوء الشمس: نطلّع لفوق
    .to(o, {x: 12, y: 12, z: 42, tx: 0, ty: 23, tz: -2, fov: 46, duration: 1.9, ease: 'power2.inOut'}, 6.4)
    // الضوء الأبيض بيتفكك لألوان
    .to(o, {x: 7, y: 9.5, z: 17, tx: 0, ty: 5.5, tz: 0, fov: 36, duration: 2.4, ease: 'power2.inOut'}, 8.5)
    // كل لون له طول موجي
    .to(o, {x: 1.5, y: 3.6, z: 11.5, tx: 0, ty: 2.6, tz: 0, fov: 36, duration: 2.6, ease: 'sine.inOut'}, 11.2)
    // غطسة لتحت السطح: الجزيئات
    .to(o, {x: 0.6, y: -2.0, z: 7.2, tx: 0, ty: -2.7, tz: 0, fov: 40, duration: 2.1, ease: 'power3.inOut'}, 13.9)
    // الأحمر بيتوافق مع اهتزاز الجزيئات… فتمتصه
    .to(o, {x: -1.2, y: -2.3, z: 4.6, tx: -1.45, ty: -2.9, tz: 0, fov: 38, duration: 2.6, ease: 'power2.inOut'}, 16.4)
    // والأزرق موجته قصيرة
    .to(o, {x: 1.5, y: -2.6, z: 4.8, tx: 1.5, ty: -3.3, tz: 0, fov: 38, duration: 1.8, ease: 'power2.inOut'}, 20.0)
    // فينزل لتحت بالموية
    .to(o, {x: 1.9, y: -5.6, z: 5.6, tx: 1.55, ty: -8, tz: 0, fov: 40, duration: 1.8, ease: 'sine.inOut'}, 21.8)
    // كاسة الموية: نطلع للطوف
    .to(o, {x: -0.8, y: 4.4, z: 19.5, tx: GLASS_AT[0], ty: 1.9, tz: GLASS_AT[2], fov: 34, duration: 2.2, ease: 'power2.inOut'}, 23.5)
    .to(o, {x: -2.2, y: 3.8, z: 16.6, tx: GLASS_AT[0], ty: 1.8, tz: GLASS_AT[2], fov: 34, duration: 3.0, ease: 'sine.inOut'}, 25.7)
    // لكن بالبحر: فوق العمود
    .to(o, {x: 3.2, y: 7, z: 10, tx: 0.5, ty: -3, tz: 0, fov: 40, duration: 2.0, ease: 'power2.inOut'}, 28.4)
    // أمتار وأمتار: نزلة طويلة
    .to(o, {x: 0.3, y: -12, z: 7.2, tx: 0, ty: -17, tz: 0, fov: 42, duration: 5.4, ease: 'sine.inOut'}, 30.5)
    // الأزرق بيوصل أبعد ويرجع لعينك: نطّلع لفوق
    .to(o, {x: 0.2, y: -18.6, z: 6.4, tx: 0, ty: -9, tz: 0, fov: 46, duration: 4.4, ease: 'sine.inOut'}, 35.9)
    // الدم على عمق 20 متر
    .to(o, {x: 0.9, y: -19.7, z: 6.6, tx: DROP_AT[0], ty: DROP_AT[1] + 0.3, tz: DROP_AT[2], fov: 30, duration: 2.0, ease: 'power2.inOut'}, 40.6)
    .to(o, {x: 0.6, y: -20.0, z: 5.6, tx: DROP_AT[0], ty: DROP_AT[1] - 0.2, tz: DROP_AT[2], fov: 28, duration: 3.6, ease: 'sine.inOut'}, 42.6)
    // الضوء الأحمر ما وصل لتحت: نطّلع لفوق نشوف وين انتهى
    .to(o, {x: 0.8, y: -21, z: 7.5, tx: -0.8, ty: -5, tz: 0, fov: 44, duration: 1.8, ease: 'power2.inOut'}, 45.9);
});

export const camAt = (t: number) => {
  const a = orbit(t), b = camTrack(t), c = orbit(t - T_END);
  const wA = P(t, 1.6, 2.9, 'sine.inOut'), wB = P(t, 48.3, 51.0, 'sine.inOut');
  const mix = (k: keyof typeof a) => lerp(lerp(a[k] as number, b[k] as number, wA), c[k] as number, wB);
  return {x: mix('x'), y: mix('y'), z: mix('z'), tx: mix('tx'), ty: mix('ty'), tz: mix('tz'), fov: mix('fov'), roll: mix('roll')};
};

/** وين وصل راس الموجات (y) بكل لحظة */
export const headY = (t: number) => {
  if (t < 9.0) return F_Y;
  if (t < 12.2) return lerp(F_Y, -0.2, P(t, 9.0, 12.2, 'power1.inOut'));
  if (t < 30.4) return lerp(-0.2, -6.5, P(t, 14.6, 22.8, 'sine.inOut'));
  return lerp(-6.5, -DEPTH + 1, P(t, 30.4, 36.5, 'power1.inOut'));
};

/** امتصاص إضافي للأحمر جوا عنقود الجزيئات (للدراما وقت "فتمتصه")، وبيرجع للطبيعي بعدين */
const clusterEat = (t: number) => P(t, 17.3, 19.6) * (1 - P(t, 26.5, 29.5));

/** شدة لون k على عمق y (بعد الامتصاص) */
export const bandLevel = (k: number, y: number, t: number) => {
  if (y >= 0) return 1;
  let v = Math.exp(y / BANDS[k].L);
  if (k === 0) v *= 1 - 0.9 * clusterEat(t) * clamp((-y - 1.6) / 1.8);
  return v;
};

/* ---------- خامات ---------- */

const normalTex = (() => {
  let cache: THREE.CanvasTexture | null = null;
  return () => {
    if (cache) return cache;
    const S = 256, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!, img = g.createImageData(S, S), q = rng(42);
    const ws = Array.from({length: 36}, () => {
      const kx = Math.round((q() - 0.5) * 24) || 1, ky = Math.round((q() - 0.5) * 24) || 1;
      return {kx, ky, ph: q() * 6.28, a: (0.4 + q()) / Math.hypot(kx, ky)};
    });
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let dx = 0, dy = 0;
      ws.forEach((w) => { const d = Math.cos(((w.kx * x + w.ky * y) / S) * Math.PI * 2 + w.ph) * w.a; dx += d * w.kx; dy += d * w.ky; });
      const nx = dx * 0.3, ny = dy * 0.3, l = Math.hypot(nx, ny, 1), i = (y * S + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    cache = new THREE.CanvasTexture(c);
    cache.wrapS = cache.wrapT = THREE.RepeatWrapping;
    return cache;
  };
})();

/* ---------- البحر المفتوح ---------- */

const OCEAN_R = 600;

/* موج حقيقي (ارتفاع السطح): كل موجة عدد دورات صحيح بطول الحلقة عشان اللوب */
const WAVES = [
  {n: 11, kx: 0.62, kz: 0.28, a: 0.14, ph: 0},
  {n: 14, kx: -0.35, kz: 0.85, a: 0.09, ph: 1.7},
  {n: 19, kx: 1.1, kz: -0.6, a: 0.045, ph: 3.1},
  {n: 8, kx: 0.22, kz: -0.4, a: 0.1, ph: 0.6},
];
export const waveH = (x: number, z: number, t: number) => {
  const w = (t / T_END) * Math.PI * 2;
  let h = 0;
  for (const s of WAVES) h += s.a * Math.sin(s.kx * x + s.kz * z - s.n * w + s.ph);
  // الموج بيهدى بعيد (الأفق بيضل نظيف)
  const d = Math.hypot(x, z);
  return h * (1 - clamp((d - 45) / 60));
};

/** وضع الطوف: ارتفاعه وميلانه من الموج تحته (بيطفو، مش واقف) */
export const raftPose = (t: number) => {
  const [cx, , cz] = GLASS_AT, R = 1.9;
  const hx1 = waveH(cx + R, cz, t), hx0 = waveH(cx - R, cz, t);
  const hz1 = waveH(cx, cz + R, t), hz0 = waveH(cx, cz - R, t);
  const hc = waveH(cx, cz, t);
  return {
    y: (hc * 2 + hx1 + hx0 + hz1 + hz0) / 6 - 0.03,
    rx: -Math.atan((hz1 - hz0) / (2 * R)) * 1.15,
    rz: Math.atan((hx1 - hx0) / (2 * R)) * 1.15,
    yaw: 0.3 + 0.09 * Math.sin((t / T_END) * Math.PI * 2 * 2 + 0.4),
  };
};

/** شبكة قطبية كثيفة قرب المركز، متناثرة للأفق */
const NR = 260, NA = 240;
const oceanGeo = () => {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(NR * NA * 3), uv = new Float32Array(NR * NA * 2), base = new Float32Array(NR * NA * 2);
  for (let i = 0; i < NR; i++) {
    const r = OCEAN_R * (i / (NR - 1)) ** 2.6;
    for (let j = 0; j < NA; j++) {
      const a = (j / NA) * Math.PI * 2, k = i * NA + j;
      const x = r * Math.cos(a), z = r * Math.sin(a);
      pos[k * 3] = x; pos[k * 3 + 2] = z;
      base[k * 2] = x; base[k * 2 + 1] = z;
      uv[k * 2] = (x / OCEAN_R + 1) / 2; uv[k * 2 + 1] = (-z / OCEAN_R + 1) / 2;
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NA; j++) {
    const a = i * NA + j, b = (i + 1) * NA + j, c = i * NA + ((j + 1) % NA), d = (i + 1) * NA + ((j + 1) % NA);
    idx.push(a, c, b, c, d, b);
  }
  g.setIndex(idx);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.userData.base = base;
  return g;
};

const OpenOcean: React.FC<{t: number}> = ({t}) => {
  const nBig = useMemo(() => { const a = normalTex().clone(); a.needsUpdate = true; a.repeat.set(70, 70); return a; }, []);
  const nBot = useMemo(() => { const a = normalTex().clone(); a.needsUpdate = true; a.repeat.set(40, 40); return a; }, []);
  const geo = useMemo(oceanGeo, []);
  // الموج دوري بطول الحلقة (اللوب)
  const ph = (t / T_END) * Math.PI * 2;
  nBig.offset.set(0.35 * Math.sin(ph), 0.35 * Math.cos(ph) + 0.2 * Math.sin(ph * 2));
  nBot.offset.set(0.2 * Math.cos(ph), 0.2 * Math.sin(ph * 2));
  const p = geo.attributes.position as THREE.BufferAttribute, base = geo.userData.base as Float32Array;
  for (let k = 0; k < NR * NA; k++) p.setY(k, waveH(base[k * 2], base[k * 2 + 1], t));
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group>
      {/* السطح من فوق: بحر لحد الأفق */}
      <mesh geometry={geo} receiveShadow>
        <meshPhysicalMaterial color="#1270b0" roughness={0.1} metalness={0.05} normalMap={nBig} normalScale={new THREE.Vector2(0.6, 0.6)} clearcoat={1} clearcoatRoughness={0.08} envMapIntensity={1.5} />
      </mesh>
      {/* السطح من تحت: مراية فضية مزرقة بتتموّج */}
      <mesh geometry={geo} position={[0, -0.02, 0]}>
        <meshStandardMaterial side={THREE.BackSide} color="#7fd8ff" emissive="#2a9fd8" emissiveIntensity={0.9} normalMap={nBot} normalScale={new THREE.Vector2(0.8, 0.8)} roughness={0.2} metalness={0.3} transparent opacity={0.85} />
      </mesh>
    </group>
  );
};

/** لمعة الشمس على الموج: خط نقاط ضو بين الشمس والكاميرا */
const Glitter: React.FC<{t: number; cam: Cam}> = ({t, cam}) => {
  const tex = useMemo(() => glow('#ffffff', '#ffe9c2'), []);
  const sp = useMemo(() => {
    const q = rng(55);
    return Array.from({length: 140}, () => ({u: q(), v: (q() - 0.5) * 2, ph: q() * 6.28, k: 3 + Math.floor(q() * 5), s: 0.15 + q() * 0.35}));
  }, []);
  if (cam.y < 0.2) return null;
  // نقطة الانعكاس: على السطح بين الكاميرا وتحت الشمس
  const sx = SUN[0], sz = SUN[2] - 40;
  return (
    <>
      {sp.map((p, i) => {
        const x = lerp(sx, cam.x, p.u * 0.85) + p.v * (1.5 + 6 * (1 - p.u));
        const z = lerp(sz, cam.z, p.u * 0.85);
        const tw = 0.5 + 0.5 * Math.sin((t / T_END) * Math.PI * 2 * p.k * 8 + p.ph);
        return (
          <sprite key={i} position={[x, waveH(x, z, t) + 0.06, z]} scale={[p.s * 2.4, p.s * 0.5, 1]}>
            <spriteMaterial map={tex} transparent opacity={0.55 * tw * tw} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
    </>
  );
};

/* ---------- الموجات (نقاط متوهجة) ---------- */

const N_PER = 1500;
const Bands: React.FC<{t: number}> = ({t}) => {
  const tex = useMemo(() => glow('#ffffff', '#ffffff'), []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N_PER * 5 * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N_PER * 5 * 3), 3));
    return g;
  }, []);
  const cols = useMemo(() => BANDS.map((b) => new THREE.Color(b.c)), []);
  const head = headY(t);
  const fan = P(t, 8.8, 10.6, 'power2.out') * (1 - P(t, 48.4, 50.8));
  useLayoutEffect(() => {
    const pos = geo.attributes.position as THREE.BufferAttribute, col = geo.attributes.color as THREE.BufferAttribute;
    const step = (F_Y + DEPTH) / N_PER;
    BANDS.forEach((b, k) => {
      for (let i = 0; i < N_PER; i++) {
        const idx = k * N_PER + i;
        const y = F_Y - i * step;
        const s = F_Y - y;
        const on = y >= head ? 1 : 0;
        // الموجة بتمشي لتحت (الطور بيتحرك مع الزمن، دوري بطول الحلقة)
        const phase = (s / b.lam - (t / T_END) * 60) * Math.PI * 2;
        const amp = 0.26 * fan * clamp(s / 1.2);
        const x = bandX(k, y) * fan + amp * Math.sin(phase);
        pos.setXYZ(idx, x, y, 0);
        const tip = clamp((y - head) / 0.6);
        const lv = bandLevel(k, y, t) * on * tip * fan * (y < 0 ? 1.7 : 1);
        col.setXYZ(idx, cols[k].r * lv, cols[k].g * lv, cols[k].b * lv);
      }
    });
    pos.needsUpdate = true; col.needsUpdate = true;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={0.24} sizeAttenuation vertexColors fog={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/** الشعاع الأبيض من الشمس لنقطة التفكك */
const WhiteBeam: React.FC<{t: number}> = ({t}) => {
  const tex = useMemo(() => glow('#ffffff', '#fff6dd'), []);
  const grow = P(t, 6.7, 8.4, 'power2.inOut');
  const op = grow * (1 - 0.35 * P(t, 23.5, 25.0)) * (1 - P(t, 47.5, 50.0)) + P(t, 50.0, 51.4) * 0;
  const len = SUN[1] - F_Y;
  const yBot = lerp(SUN[1], F_Y, grow);
  return (
    <group>
      {Array.from({length: 120}, (_, i) => {
        const y = SUN[1] - (i / 119) * len;
        if (y < yBot) return null;
        const zz = lerp(SUN[2], 0, (SUN[1] - y) / len);
        return (
          <sprite key={i} position={[0, y, zz]} scale={[0.55, 0.55, 1]}>
            <spriteMaterial map={tex} transparent opacity={0.55 * op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
      <sprite position={[0, F_Y, 0]} scale={[1.6 * grow, 1.6 * grow, 1]}>
        <spriteMaterial map={tex} transparent opacity={0.9 * op * (1 - 0.5 * P(t, 10, 12))} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
    </group>
  );
};

const Sun: React.FC<{t: number}> = ({t}) => {
  const core = useMemo(() => glow('#fffef6', '#ffd27a'), []);
  const halo = useMemo(() => glow('#fff1c9', '#ff9a52'), []);
  const pulse = 1 + 0.25 * P(t, 6.7, 7.4) * (1 - P(t, 8.0, 9.5));
  return (
    <group position={SUN}>
      <sprite scale={[7 * pulse, 7 * pulse, 1]}><spriteMaterial map={core} transparent depthWrite={false} toneMapped={false} /></sprite>
      <sprite scale={[22 * pulse, 22 * pulse, 1]}><spriteMaterial map={halo} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
    </group>
  );
};

/* ---------- جزيئات الموية ---------- */

const MOL_C: [number, number, number] = [0, -2.7, 0];
const Molecules: React.FC<{t: number}> = ({t}) => {
  const specs = useMemo(() => {
    const q = rng(24);
    const out: {p: [number, number, number]; r: [number, number, number]; ph: number; f: number}[] = [];
    let tries = 0;
    while (out.length < 34 && tries < 2000) {
      tries++;
      const p: [number, number, number] = [MOL_C[0] + (q() - 0.5) * 4.6, MOL_C[1] + (q() - 0.5) * 2.4, MOL_C[2] + (q() - 0.5) * 2.6];
      if (out.some((o) => Math.hypot(o.p[0] - p[0], o.p[1] - p[1], o.p[2] - p[2]) < 0.62)) continue;
      out.push({p, r: [q() * 6.28, q() * 6.28, q() * 6.28], ph: q() * 6.28, f: 5 + q() * 2});
    }
    return out;
  }, []);
  const vis = P(t, 13.8, 15.0) * (1 - P(t, 23.4, 24.6));
  if (vis < 0.01) return null;
  const ex = P(t, 17.2, 18.6, 'power2.out') * (1 - P(t, 24.0, 24.6));
  const ang = (52.25 * Math.PI) / 180, BL = 0.25;
  return (
    <group>
      {specs.map((m, i) => {
        // جزيئات جنب الموجة الحمرا بتتحمّس أكتر
        const near = clamp(1 - Math.abs(m.p[0] - bandX(0, m.p[1])) / 2.2);
        const e = ex * (0.35 + 0.65 * near);
        const a = 0.012 + 0.07 * e;
        const d1 = BL + a * Math.sin(t * m.f * Math.PI * 2 + m.ph);
        const d2 = BL + a * Math.sin(t * m.f * Math.PI * 2 + m.ph + Math.PI);
        const drift: [number, number, number] = [0.08 * Math.sin(t * 0.6 + m.ph), 0.06 * Math.cos(t * 0.5 + m.ph), 0];
        const heat = new THREE.Color('#ff8a3d');
        return (
          <group key={i} position={[m.p[0] + drift[0], m.p[1] + drift[1], m.p[2]]} rotation={[m.r[0] + 0.15 * Math.sin(t * 0.7 + m.ph), m.r[1], m.r[2]]} scale={vis}>
            <mesh>
              <sphereGeometry args={[0.15, 24, 16]} />
              <meshStandardMaterial color="#eaf3ff" roughness={0.25} metalness={0.1} emissive={heat} emissiveIntensity={1.4 * e} />
            </mesh>
            {[[Math.sin(ang), Math.cos(ang), d1], [-Math.sin(ang), Math.cos(ang), d2]].map(([sx, cy, d], j) => (
              <group key={j}>
                <mesh position={[sx * d, cy * d, 0]}>
                  <sphereGeometry args={[0.09, 18, 12]} />
                  <meshStandardMaterial color="#9fe6ff" roughness={0.3} emissive="#5ad1ff" emissiveIntensity={0.25 + 0.6 * e} />
                </mesh>
                <mesh position={[(sx * d) / 2, (cy * d) / 2, 0]} rotation={[0, 0, -Math.atan2(sx, cy)]}>
                  <cylinderGeometry args={[0.028, 0.028, d, 8]} />
                  <meshStandardMaterial color="#cfe9ff" roughness={0.4} emissive="#ffb27a" emissiveIntensity={0.8 * e} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
};

/* ---------- الطوف والكاسة ---------- */

/** حلقة ناعمة لاصقة على سطح الموج (رغوة حول الطوف + دواير بتنتشر) */
const RING_SEG = 96, RING_RAD = 6;
const ringTex = (() => {
  let tx: THREE.CanvasTexture | null = null;
  return () => {
    if (tx) return tx;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 4;
    const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 4);
    tx = new THREE.CanvasTexture(c);
    return tx;
  };
})();
const WaterRing: React.FC<{t: number; r0: number; r1: number; op: number; lift?: number}> = ({t, r0, r1, op, lift = 0.025}) => {
  const tex = useMemo(ringTex, []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = (RING_SEG + 1) * (RING_RAD + 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const uv = new Float32Array(n * 2), idx: number[] = [];
    for (let j = 0; j <= RING_SEG; j++) for (let i = 0; i <= RING_RAD; i++) {
      const k = j * (RING_RAD + 1) + i;
      uv[k * 2] = i / RING_RAD; uv[k * 2 + 1] = j / RING_SEG;
      if (j < RING_SEG && i < RING_RAD) { const a = k, b = k + 1, c = k + RING_RAD + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }, []);
  if (op < 0.005) return null;
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let j = 0; j <= RING_SEG; j++) {
    const a = (j / RING_SEG) * Math.PI * 2;
    for (let i = 0; i <= RING_RAD; i++) {
      const r = lerp(r0, r1, i / RING_RAD), x = GLASS_AT[0] + r * Math.cos(a), z = GLASS_AT[2] + r * Math.sin(a);
      p.setXYZ(j * (RING_RAD + 1) + i, x, waveH(x, z, t) + lift, z);
    }
  }
  p.needsUpdate = true;
  geo.computeBoundingSphere();
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial map={tex} color="#e8f7ff" transparent opacity={op} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** رغوة لاصقة بالطوف + 3 دواير بتطلع منه مع كل موجة */
const RaftWake: React.FC<{t: number}> = ({t}) => {
  const pose = raftPose(t);
  const foam = 0.26 + 0.1 * Math.sin((t / T_END) * Math.PI * 2 * 11 + 0.8) + 1.4 * Math.abs(pose.rx) + 1.4 * Math.abs(pose.rz);
  return (
    <>
      <WaterRing t={t} r0={2.1} r1={3.3} op={Math.min(0.45, foam)} lift={0.03} />
      {[0, 1, 2].map((k) => {
        const u = ((t / T_END) * 20 + k / 3) % 1;
        const r = lerp(2.5, 8.5, u ** 0.8);
        return <WaterRing key={k} t={t} r0={r - 0.35} r1={r + 0.35} op={0.32 * Math.sin(Math.PI * u) * (1 - u)} />;
      })}
    </>
  );
};

const Raft: React.FC<{t: number}> = ({t}) => {
  const pose = raftPose(t);
  const wood = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = '#7a5434'; g.fillRect(0, 0, 512, 512);
    const q = rng(9);
    for (let i = 0; i < 140; i++) {
      g.strokeStyle = `rgba(${q() < 0.5 ? '45,28,16' : '160,118,78'},${0.06 + q() * 0.12})`;
      g.lineWidth = 1 + q() * 3;
      const y0 = q() * 512;
      g.beginPath(); g.moveTo(0, y0);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.02 + i) * 4);
      g.stroke();
    }
    for (let k = 1; k < 5; k++) { g.fillStyle = 'rgba(30,18,10,0.6)'; g.fillRect(0, k * 102, 512, 4); }
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  }, []);
  return (
    <group position={[GLASS_AT[0], pose.y, GLASS_AT[2]]} rotation={[pose.rx, 0, pose.rz]}>
      <group rotation={[0, pose.yaw, 0]}>
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.3, 2.4, 0.42, 48]} />
          <meshStandardMaterial map={wood} roughness={0.75} />
        </mesh>
        <group position={[0, 0.27, 0]} scale={0.62}>
          <Glass />
        </group>
      </group>
    </group>
  );
};

/** شعاع أبيض بيمر من الكاسة (وقت "تبان شفافة… مسافة قصيرة") */
const GlassBeam: React.FC<{t: number}> = ({t}) => {
  const tex = useMemo(() => glow('#ffffff', '#fff6dd'), []);
  const op = P(t, 24.0, 24.9) * (1 - P(t, 28.4, 29.4));
  if (op < 0.01) return null;
  const y = 1.75 + raftPose(t).y, z = GLASS_AT[2];
  const head = lerp(-14, 2.5, P(t, 24.0, 26.2, 'power1.inOut'));
  return (
    <group>
      {Array.from({length: 140}, (_, i) => {
        const x = -14 + (i / 139) * 16.5;
        if (x > head) return null;
        const inGlass = Math.abs(x - GLASS_AT[0]) < 1.25;
        // بعد الكاسة: نفس البياض تقريباً (فرق بسيط ما بينلاحظ)
        return (
          <sprite key={i} position={[x, y, z]} scale={[0.42, 0.42, 1]}>
            <spriteMaterial map={tex} transparent opacity={op * (inGlass ? 0.32 : 0.5)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ---------- تحت الموية: فقاعات، تشتت أزرق، قطرة الدم ---------- */

const Bubbles: React.FC<{t: number}> = ({t}) => {
  const tex = useMemo(() => glow('#ffffff', '#9fdcff'), []);
  const bs = useMemo(() => {
    const q = rng(33);
    return Array.from({length: 46}, () => ({x: (q() - 0.5) * 7, z: -1 + q() * 7, y0: -30 + q() * 28, ph: q(), k: 2 + Math.floor(q() * 3), s: 0.05 + q() * 0.08}));
  }, []);
  return (
    <>
      {bs.map((b, i) => {
        const u = ((t / T_END) * b.k + b.ph) % 1;
        const y = b.y0 + u * 14;
        if (y > -0.55) return null;
        return (
          <sprite key={i} position={[b.x + 0.15 * Math.sin(u * 20 + i), y, b.z]} scale={[b.s * 3, b.s * 3, 1]}>
            <spriteMaterial map={tex} transparent opacity={0.55 * Math.sin(u * Math.PI)} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** ضو أزرق بيتشتت ويرجع لفوق (لعينك) */
const Scatter: React.FC<{t: number}> = ({t}) => {
  const tex = useMemo(() => glow('#dff4ff', '#3aa8ff'), []);
  const ps = useMemo(() => {
    const q = rng(71);
    return Array.from({length: 160}, () => ({x: (q() - 0.5) * 9, z: -3 + q() * 9, y0: -26 + q() * 18, ph: q(), sp: 0.6 + q() * 0.8, s: 0.06 + q() * 0.08}));
  }, []);
  const op = P(t, 36.2, 37.6) * (1 - P(t, 41.0, 42.4));
  if (op < 0.01) return null;
  return (
    <>
      {ps.map((p, i) => {
        const u = ((t - 36.2) * 0.22 * p.sp + p.ph) % 1;
        const y = p.y0 + u * 9;
        return (
          <sprite key={i} position={[p.x + 0.3 * Math.sin(u * 6 + i), y, p.z]} scale={[p.s * 4, p.s * 4, 1]}>
            <spriteMaterial map={tex} transparent opacity={op * 0.8 * Math.sin(u * Math.PI)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
    </>
  );
};

const BloodDrop: React.FC<{t: number}> = ({t}) => {
  const geo = useMemo(() => teardropGeo(), []);
  const vis = P(t, 40.9, 41.7) * (1 - P(t, 47.6, 48.6));
  if (vis < 0.01) return null;
  // أحمر زي ما بتتوقع… وبعدين لونه الحقيقي تحت: أخضر غامق
  const g = P(t, 43.8, 45.2, 'power2.inOut');
  const col = new THREE.Color('#c41d24').lerp(new THREE.Color('#2f6e38'), g);
  const sink = (t - 40.9) * 0.12;
  const wob = 0.04 * Math.sin(t * 4.5);
  return (
    <group position={[DROP_AT[0], DROP_AT[1] + 0.6 - sink, DROP_AT[2]]} rotation={[0, 0, wob]} scale={0.17 * vis}>
      <mesh geometry={geo}>
        <meshPhysicalMaterial color={col} roughness={0.15} clearcoat={1} clearcoatRoughness={0.05} transmission={0.25} thickness={1} envMapIntensity={1.2} />
      </mesh>
    </group>
  );
};

/* ---------- الجو حسب مكان الكاميرا (فوق/تحت الموية) ---------- */

const Atmos: React.FC<{camY: number}> = ({camY}) => {
  const {scene} = useThree();
  const brand = useMemo(() => brandBackground(), []);
  const under = camY < -0.05;
  useLayoutEffect(() => {
    if (under) {
      const d = clamp(-camY / 24);
      const c = new THREE.Color('#0b5486').lerp(new THREE.Color('#021226'), d);
      scene.background = c;
      scene.fog = new THREE.Fog(c, lerp(4, 2.5, d), lerp(48, 34, d));
    } else {
      scene.background = brand;
      scene.fog = new THREE.Fog('#1d2a40', 40, 330);
    }
  });
  return null;
};

/* ---------- العالم ---------- */

export const SeaWorld: React.FC<{at?: number}> = ({at}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = at ?? frame / fps;
  const dpr = (getInputProps() as {dpr?: number}).dpr ?? 1;
  const cam = camAt(t);
  const sh = shake(t, [[19.2, 5], [44.9, 4]]);
  const depth = clamp(-cam.y / 24);
  const clouds = P(t, 2.0, 3.0) * (1 - P(t, 5.4, 6.6));
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={dpr} shadows>
        <Atmos camY={cam.y} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} offsetY={200} />
        <StudioEnv />
        <ambientLight intensity={lerp(0.45, 0.9, depth)} color={depth > 0 ? '#5aa9e0' : '#9db4d6'} />
        <directionalLight position={[10, 50, 20]} intensity={lerp(3.0, 0.8, depth)} color="#fff1dc" castShadow shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
        <directionalLight position={[-40, 12, -20]} intensity={0.9} color="#5ad1ff" />
        {/* ضو الحرارة بالجزيئات */}
        <pointLight position={[MOL_C[0] - 1.2, MOL_C[1], 1.2]} intensity={6 * P(t, 17.4, 18.8) * (1 - P(t, 23.4, 24.4))} distance={5} decay={2} color="#ff8a3d" />
        {/* ضو خفيف على قطرة الدم */}
        <pointLight position={[DROP_AT[0] + 1.5, DROP_AT[1] + 2, DROP_AT[2] + 2]} intensity={4 * P(t, 40.9, 41.8) * (1 - P(t, 47.6, 48.6))} distance={6} decay={2} color="#9fdcff" />

        <Sun t={t} />
        <WhiteBeam t={t} />
        <CloudField count={14} seed={7} drift={t * 0.6} area={[40, 3, 18]} center={[0, 9, -9]} opacity={clouds} size={[4, 8]} />
        <OpenOcean t={t} />
        <Glitter t={t} cam={cam} />
        <Raft t={t} />
        <RaftWake t={t} />
        <GlassBeam t={t} />
        <Bands t={t} />
        <Molecules t={t} />
        <Bubbles t={t} />
        <Scatter t={t} />
        <BloodDrop t={t} />
        <Motes t={t} period={T_END} n={120} box={[18, 38, 16]} center={[0, -40, 2]} size={0.05} op={0.35} />

        <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={lerp(30, 6, P(t, 13.5, 15) * (1 - P(t, 48.5, 50)))} bokeh={1.6} bloom={0.8} bloomThreshold={0.8} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
