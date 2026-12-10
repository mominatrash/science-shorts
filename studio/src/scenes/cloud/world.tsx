import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BrandBackground, Cam, CamRig, Post, StudioEnv} from '../../three/common';
import {BRAND, FPS, H, P, W, clamp, ease, lerp, rng, shake, track} from '../../lib/anim';
import {RainStreaks, softTex, useRimMat} from '../rain/parts';
import {GROUND, Town} from './town';
import {ELE, Elephants} from './elephants';

/* =====================================================================
 * حلقة 25: ليش الغيمة ما تنزل؟
 * عالمين: الكبير (الغيمة، وحدة = 100 م) والصغير (جوا الغيمة، وحدة = 10 ميكرون).
 * التنقل بينهم بضباب ناعم (بدون وميض).
 * ===================================================================== */
export const T_END = 50.76; // الفيديو بيخلص مع آخر كلمة
export const CLOUD_FRAMES = Math.round(T_END * FPS);
export const T_IN = 23.15;  // دخول العالم الصغير
export const T_OUT = 46.55; // رجوع للعالم الكبير

const C0 = new THREE.Vector3(0, 6, 0); // مركز الغيمة
/** ظهور الفيلة (0..1) — نفس الدالة بتغذي العدّاد بالـoverlay */
export const eleShow = (t: number) => P(t, 3.3, 5.75, 'none');

/* ---------------- الغيمة (sprites مضاءة) ---------------- */
const puffTex = (seed: number) => {
  // نفخة أوضح حدود من cloudPuff: دواير متراكبة بحافة ناعمة بس محددة، ومضاءة من فوق
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const r = rng(seed * 7 + 3);
  g.filter = 'blur(8px)'; // بيمحي حواف الدواير (بدون حلقات)
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d = r() * 46;
    const x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 0.75;
    const rad = 34 + r() * 40;
    const gr = g.createRadialGradient(x - rad * 0.2, y - rad * 0.35, rad * 0.1, x, y, rad);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.45, 'rgba(236,241,250,0.42)');
    gr.addColorStop(0.8, 'rgba(200,212,230,0.16)');
    gr.addColorStop(1, 'rgba(180,194,216,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
type CPuff = {p: THREE.Vector3; s: number; tex: number; rot: number; lit: number; rim: number};
const makeCloud = () => {
  const r = rng(11);
  const out: CPuff[] = [];
  // قاعدة مسطّحة + قبة ركامية + أبراج صغيرة فوق
  const lumps = [[0, 0, 0, 3.6], [-2.6, -0.4, 1.2, 2.6], [2.7, -0.5, -1.2, 2.5], [0.6, 1.6, 0.6, 2.4], [-1.3, 1.2, -1.4, 2.0], [1.9, 1.0, 1.6, 1.8], [-0.2, 2.9, 0, 1.6], [-3.6, -0.9, -1.2, 1.6], [3.8, -1.0, 1.0, 1.5], [0.4, -0.6, 2.4, 2.0], [-0.6, -0.5, -2.4, 2.0]];
  lumps.forEach(([lx, ly, lz, lr]) => {
    const n = Math.round(lr * 15);
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, d = Math.pow(r(), 0.5) * lr;
      const s = Math.sqrt(1 - u * u);
      const p = new THREE.Vector3(lx + Math.cos(a) * s * d, ly + Math.abs(u) * d * 0.9, lz + Math.sin(a) * s * d);
      p.y = Math.max(p.y, -1.6 + r() * 0.3); // قاعدة مسطحة
      out.push({p, s: 1.1 + r() * 1.5, tex: Math.floor(r() * 4), rot: r() * 6.28, lit: 0, rim: 0});
    }
  });
  out.forEach((c) => {
    const h = clamp((c.p.y + 1.7) / 6);
    const side = clamp(0.5 + (-c.p.x * 0.6 + c.p.z * 0.4) / 9);
    c.lit = clamp(h * 0.75 + side * 0.35);
    // حافة الغروب: النفخات اللي فوق وعلى الشمال (جهة الشمس)
    c.rim = clamp((c.p.y - 1.2) / 2.5) * clamp(0.6 - c.p.x / 6);
  });
  return out;
};
const DARK = new THREE.Color('#4a5670'), MID = new THREE.Color('#b4c0d6'), LIT = new THREE.Color('#fff4e6'), RIM = new THREE.Color('#ffa463');
const litCol = (k: number, storm: number, rim = 0) => {
  const c = k < 0.5 ? DARK.clone().lerp(MID, k * 2) : MID.clone().lerp(LIT, (k - 0.5) * 2);
  return c.lerp(new THREE.Color('#3e475a'), storm * (1 - k * 0.5));
};
const Cloud: React.FC<{t: number; op: number; storm: number; y: number; cam: Cam; dz?: number}> = ({t, op, storm, y, cam, dz = 0}) => {
  const texs = useMemo(() => [puffTex(1), puffTex(2), puffTex(3), puffTex(4)], []);
  const puffs = useMemo(makeCloud, []);
  if (op < 0.005) return null;
  return (
    <group position={[C0.x, C0.y + y, C0.z + dz]}>
      {puffs.map((c, i) => {
        const br = 1 + 0.035 * Math.sin(t * 0.7 + i); // تنفس بطيء
        // النفخات القريبة كتير من الكاميرا بتختفي (ما بتغطي الشاشة)
        const dist = Math.hypot(C0.x + c.p.x - cam.x, C0.y + y + c.p.y - cam.y, C0.z + dz + c.p.z - cam.z);
        const near = clamp((dist - c.s * 1.2) / 4);
        if (near <= 0.01) return null;
        return (
          <sprite key={i} position={[c.p.x + 0.08 * Math.sin(t * 0.3 + i * 1.7), c.p.y, c.p.z]} scale={[c.s * 1.5 * br, c.s * 1.25 * br, 1]} renderOrder={1}>
            <spriteMaterial map={texs[c.tex]} color={litCol(c.lit, storm, c.rim)} rotation={c.rot * 0.2} transparent opacity={op * near} depthWrite={false} fog={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ---------------- نقاط متوهجة ---------------- */
const Dots: React.FC<{pos: Float32Array; size: number; color: string; op: number; additive?: boolean}> = ({pos, size, color, op, additive = true}) => {
  const tex = softTex();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
    return g;
  }, [pos.length]);
  useLayoutEffect(() => {
    (geo.attributes.position.array as Float32Array).set(pos);
    geo.attributes.position.needsUpdate = true;
  });
  if (op <= 0.003) return null;
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={6}>
      <pointsMaterial map={tex} size={size} color={color} transparent opacity={op} depthWrite={false} sizeAttenuation blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} toneMapped={false} />
    </points>
  );
};

/* ---------------- سهم ---------------- */
const Arrow: React.FC<{from: [number, number, number]; dir: 1 | -1; len: number; color: string; op?: number; w?: number}> = ({from, dir, len, color, op = 1, w = 0.12}) => {
  if (len < 0.02 || op < 0.01) return null;
  const head = Math.min(len * 0.45, w * 4);
  const shaft = len - head;
  return (
    <group position={from} rotation={[0, 0, dir === 1 ? 0 : Math.PI]}>
      <mesh position={[0, shaft / 2, 0]} renderOrder={7}>
        <cylinderGeometry args={[w, w, shaft, 16]} />
        <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh position={[0, shaft + head / 2, 0]} renderOrder={7}>
        <coneGeometry args={[w * 2.6, head, 20]} />
        <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ---------------- مكعب سلكي ---------------- */
const WireCube: React.FC<{pos: THREE.Vector3 | [number, number, number]; size: number; draw: number; op: number; color?: string; fill?: number; th?: number}> = ({pos, size, draw, op, color = BRAND.cyan, fill = 0, th = 0.03}) => {
  // الحواف بتنرسم وحدة وحدة (draw من 0 لـ1)
  const edges = useMemo(() => {
    const v = [-0.5, 0.5];
    const E: [THREE.Vector3, THREE.Vector3][] = [];
    const corners = v.flatMap((x) => v.flatMap((y) => v.map((z) => new THREE.Vector3(x, y, z))));
    corners.forEach((a, i) => corners.forEach((b, j) => {
      if (j > i && a.distanceTo(b) === 1) E.push([a, b]);
    }));
    // ترتيب: الأرضية، الأعمدة، السقف
    return E.sort((p, q) => (p[0].y + p[1].y) - (q[0].y + q[1].y) + (p[0].y !== p[1].y ? 0 : 0));
  }, []);
  if (op < 0.01 || draw < 0.001) return null;
  return (
    <group position={pos as THREE.Vector3} scale={size}>
      {edges.map(([a, b], i) => {
        const k = clamp(draw * edges.length - i);
        if (k <= 0) return null;
        const end = a.clone().lerp(b, k);
        const mid = a.clone().add(end).multiplyScalar(0.5);
        const len = a.distanceTo(end);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        return (
          <mesh key={i} position={mid} quaternion={q} renderOrder={5}>
            <cylinderGeometry args={[th / size, th / size, len, 6]} />
            <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
      {fill > 0.005 && (
        <mesh renderOrder={4}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color={color} transparent opacity={0.06 * fill * op} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

/* =====================================================================
 * العالم الكبير
 * ===================================================================== */
const CELL = new THREE.Vector3(1.6, 6.9, 2.6); // المتر المكعب اللي منختاره (مكبّر للرؤية)
const SPREAD = (() => {
  // كل فيل بيتفكك لنقاط بتتوزع على كل حجم الكيلومتر المكعب
  const r = rng(8);
  const n = 2600;
  const from = new Float32Array(n * 3), to = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const e = ELE[i % ELE.length];
    from.set([C0.x + e.p.x + (r() - 0.5) * 0.3, C0.y + e.p.y + 0.2 + (r() - 0.5) * 0.2, C0.z + e.p.z + (r() - 0.5) * 0.3], i * 3);
    to.set([C0.x + (r() - 0.5) * 9.6, C0.y + (r() - 0.5) * 9.6 + 0.6, C0.z + (r() - 0.5) * 9.6], i * 3);
    ph[i] = r();
  }
  return {from, to, ph, n};
})();
const BURST = (() => {
  const r = rng(14);
  const n = 1400;
  const to = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    to.set([(r() - 0.5), (r() - 0.5), (r() - 0.5)], i * 3);
    ph[i] = r();
  }
  return {to, ph, n};
})();

const HE = new THREE.Vector3().copy(ELE[0].p).add(C0);
export const OPEN = {x: 0.05, y: -4.6, z: 10.4, tx: 0.0, ty: -0.3, tz: 0, fov: 74};
const macroCam = track({...OPEN}, (tl, o) => {
  tl.to(o, {x: 0.02, y: -4.5, z: 9.8, ty: 0.6, duration: 1.7, ease: 'sine.inOut'}, 0)
    // صعود لفوق لحد ما نشوف الفيلة جوا الغيمة من فوق شوي
    .to(o, {x: 0.4, y: 6.4, z: 18.5, tx: 0, ty: 5.6, fov: 44, duration: 1.5, ease: 'power2.inOut'}, 1.55)
    // زووم عالفيل الأول (البطل) لحظة ما ينط
    .to(o, {x: HE.x + 0.55, y: HE.y + 0.55, z: HE.z + 3.0, tx: HE.x, ty: HE.y + 0.2, tz: HE.z, fov: 38, duration: 0.75, ease: 'power2.inOut'}, 2.95)
    .to(o, {x: HE.x + 0.35, y: HE.y + 0.48, z: HE.z + 2.55, duration: 0.7, ease: 'sine.inOut'}, 3.9)
    // رجوع لورا وكل الفيلة عم تطلع
    .to(o, {x: 0.4, y: 8.4, z: 14.8, tx: 0, ty: 5.6, tz: 0, fov: 46, duration: 1.6, ease: 'power3.inOut'}, 4.6)
    // دوران بطيء وقت السؤال
    .to(o, {x: 6.5, y: 5.0, z: 15.0, ty: 4.6, duration: 2.8, ease: 'sine.inOut'}, 6.05)
    // رجوع لورا عشان المكعب كله يبين
    .to(o, {x: 10.5, y: 9.0, z: 27.5, tx: 0, ty: 6.0, fov: 44, duration: 3.4, ease: 'power2.inOut'}, 8.8)
    .to(o, {x: 6.0, y: 10.0, z: 27.0, duration: 3.2, ease: 'sine.inOut'}, 12.2)
    // زووم عالمتر المكعب
    .to(o, {x: CELL.x + 1.6, y: CELL.y + 1.0, z: CELL.z + 5.6, tx: CELL.x, ty: CELL.y, tz: CELL.z, fov: 40, duration: 2.6, ease: 'power3.inOut'}, 15.3)
    .to(o, {x: CELL.x + 0.9, y: CELL.y + 0.5, z: CELL.z + 3.4, duration: 3.0, ease: 'sine.inOut'}, 17.9)
    // دخول جوا المكعب
    .to(o, {x: CELL.x + 0.1, y: CELL.y + 0.05, z: CELL.z + 0.7, duration: 2.6, ease: 'power2.in'}, 20.6);
});
// آخر 4 ثواني: القطرة البطلة طالعة من تحت الغيمة ونازلة عالشارع
const T_LAND = 50.05;
const DROP_A = new THREE.Vector3(0.05, 4.7, 3.2), DROP_B = new THREE.Vector3(0.05, GROUND + 0.05, 6.4);
const dropAt = (t: number) => {
  const k = P(t, T_OUT - 0.1, T_LAND, 'power1.in');
  const p = DROP_A.clone().lerp(DROP_B, k);
  p.x += 0.12 * Math.sin(k * 5);
  return {p, k};
};

const MacroWorld: React.FC<{t: number; camOverride?: Cam; cloudDy?: number; cloudDz?: number}> = ({t, camOverride, cloudDy = 0, cloudDz = 0}) => {
  const end = t >= T_OUT;
  const drop = dropAt(t);
  const cam: Cam = end ? (() => {
    // الكاميرا بتلحق القطرة، وبالآخر بتوقف بالشارع وبتطلع عالغيمة الماطرة
    const settle = P(t, 48.9, T_END, 'sine.inOut');
    const follow = {x: 0.45, y: drop.p.y + 0.55, z: drop.p.z + 3.0, tx: drop.p.x, ty: drop.p.y - 0.15, tz: drop.p.z, fov: 50};
    const fin = {x: 0.05, y: -4.45, z: 10.6, tx: 0, ty: -0.2, tz: 0, fov: 74};
    const c = {} as Cam;
    (Object.keys(fin) as (keyof typeof fin)[]).forEach((k) => { (c as Record<string, number>)[k] = lerp(follow[k], fin[k], settle); });
    return c;
  })() : camOverride ?? macroCam(t);
  // الوزن والفيلة
  const xray = P(t, 2.3, 2.9) * (1 - P(t, 12.4, 14.4));
  const eleDissolve = P(t, 12.0, 14.6, 'power2.inOut');
  // السؤال: الغيمة بتهبط شوي وبترجع (توتر)
  const bob = -0.35 * Math.sin(Math.PI * P(t, 6.6, 8.6, 'sine.inOut'));
  const qArrow = P(t, 6.8, 7.4, 'back.out(2)') * (1 - P(t, 8.6, 9.1));
  // المكعب
  const cubeDraw = P(t, 8.9, 11.0, 'power2.inOut');
  const cubeOp = P(t, 8.9, 9.2) * (1 - P(t, 21.4, 22.6));
  const grid = P(t, 15.1, 15.9) * (1 - P(t, 17.0, 17.8));
  const cellOp = P(t, 15.6, 16.2) * (1 - P(t, 22.3, 22.9));
  const cellFill = P(t, 16.0, 16.8);
  // النقاط المتوزعة
  const sp = P(t, 12.0, 15.0, 'power2.inOut');
  const spOp = P(t, 12.0, 12.6) * (1 - P(t, 16.6, 18.2));
  const spPos = useMemo(() => new Float32Array(SPREAD.n * 3), []);
  for (let i = 0; i < SPREAD.n; i++) {
    const k = clamp(sp * 1.3 - SPREAD.ph[i] * 0.3);
    const e = 1 - Math.pow(1 - k, 3);
    for (let a = 0; a < 3; a++) spPos[i * 3 + a] = lerp(SPREAD.from[i * 3 + a], SPREAD.to[i * 3 + a], e) + 0.05 * Math.sin(t * 1.3 + i + a);
  }
  // حبة الموية ونص الغرام، وبعدين بتنقسم
  const bead = P(t, 18.2, 18.7, 'back.out(2.5)') * (1 - P(t, 21.6, 21.9));
  const beadPulse = 1 + 0.06 * Math.sin(t * 6) * P(t, 20.4, 21.0);
  const burst = P(t, 21.65, 23.0, 'expo.out');
  const bPos = useMemo(() => new Float32Array(BURST.n * 3), []);
  for (let i = 0; i < BURST.n; i++) {
    const k = clamp(burst * 1.2 - BURST.ph[i] * 0.2);
    const sc = 0.95 * k;
    bPos[i * 3] = CELL.x + BURST.to[i * 3] * sc + 0.01 * Math.sin(t * 2 + i);
    bPos[i * 3 + 1] = CELL.y + BURST.to[i * 3 + 1] * sc + 0.01 * Math.cos(t * 1.7 + i);
    bPos[i * 3 + 2] = CELL.z + BURST.to[i * 3 + 2] * sc;
  }
  // الغيمة: أقل وضوح وقت الشرح، وبالآخر غامقة وماطرة
  const cloudOp = lerp(1, lerp(0.26, 0.07, P(t, 2.7, 3.1) * (1 - P(t, 4.6, 5.6))), xray) * lerp(1, 0.55, P(t, 15.0, 16.0) * (1 - (end ? 1 : 0)));
  const storm = end ? 0.55 : 0;
  const rain = end ? P(t, T_OUT + 0.2, T_OUT + 1.6) : 0;
  const sh = shake(t, [[4.75, 6]]);

  return (
    <>
      <CamRig cam={cam} sx={sh.x} sy={sh.y} />
      <BrandBackground fog={[30, 70]} />
      <StudioEnv warm={1} />
      <ambientLight intensity={0.35} color="#9db4d6" />
      <directionalLight position={[-8, 14, 9]} intensity={1.5} color="#ffe2c2" castShadow shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={50} />
      <directionalLight position={[9, 3, -6]} intensity={0.7} color={BRAND.cyan} />
      <Town wet={rain} t={t} />
      {/* ظل الغيمة على الأرض */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.2, GROUND + 0.02, -0.6]}>
        <circleGeometry args={[5.2, 48]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <Elephants t={t} show={eleShow(t)} dissolve={eleDissolve} origin={new THREE.Vector3(C0.x, C0.y + bob, C0.z)} />
      <Cloud t={t} op={cloudOp} storm={storm} y={bob + cloudDy} cam={cam} dz={cloudDz} />
      <Arrow from={[0, C0.y - 2.4 + bob, 0]} dir={-1} len={lerp(0.2, 2.6, qArrow)} color={BRAND.red} op={qArrow} w={0.09} />
      <WireCube pos={[C0.x, C0.y + 0.6, C0.z]} size={10} draw={cubeDraw} op={cubeOp} />
      {/* تقسيم الكيلومتر لشبكة، وخلية وحدة بتضوي */}
      {grid > 0.01 && [-3, -1, 1, 3].map((k) => (
        <React.Fragment key={k}>
          <mesh position={[C0.x + k * 1.25, C0.y + 0.6, C0.z + 5.01]} renderOrder={5}>
            <planeGeometry args={[0.02, 10]} />
            <meshBasicMaterial color={BRAND.cyan} transparent opacity={0.45 * grid} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh position={[C0.x, C0.y + 0.6 + k * 1.25, C0.z + 5.01]} renderOrder={5}>
            <planeGeometry args={[10, 0.02]} />
            <meshBasicMaterial color={BRAND.cyan} transparent opacity={0.45 * grid} depthWrite={false} toneMapped={false} />
          </mesh>
        </React.Fragment>
      ))}
      <WireCube pos={CELL} size={lerp(0.6, 2.0, P(t, 15.6, 17.4, 'power3.out'))} draw={P(t, 15.6, 16.4)} op={cellOp} color="#ffffff" fill={cellFill} th={0.012} />
      <Dots pos={spPos} size={0.09} color="#bfe9ff" op={spOp * 0.9} />
      {bead > 0.01 && (
        <group position={CELL} scale={0.13 * bead * beadPulse}>
          <mesh renderOrder={6}>
            <sphereGeometry args={[1, 40, 28]} />
            <meshPhysicalMaterial color="#9fe3ff" emissive="#2a9fd6" emissiveIntensity={0.7} roughness={0.04} clearcoat={1} transparent opacity={0.9} />
          </mesh>
          <mesh position={[-0.35, 0.4, 0.75]} renderOrder={7}>
            <sphereGeometry args={[0.16, 12, 8]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        </group>
      )}
      <Dots pos={bPos} size={0.028} color="#cdf1ff" op={P(t, 21.65, 21.9) * (1 - P(t, 23.1, 23.4))} />
      {end && drop.k < 0.999 && (
        <group position={drop.p} scale={[0.07, 0.07 * (1 + 1.4 * drop.k), 0.07]}>
          <mesh renderOrder={8}><sphereGeometry args={[1, 32, 24]} /><meshPhysicalMaterial color="#bfe9ff" emissive="#2a9fd6" emissiveIntensity={0.9} roughness={0.03} clearcoat={1} transparent opacity={0.95} /></mesh>
          <sprite scale={[5, 5, 1]} renderOrder={9}><spriteMaterial map={softTex()} color={BRAND.cyan} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>
        </group>
      )}
      {end && t > T_LAND && [0, 0.12, 0.24].map((d, i) => {
        const a = clamp((t - T_LAND - d) / 0.6);
        if (a <= 0) return null;
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[DROP_B.x, GROUND + 0.02, DROP_B.z]} scale={0.05 + a * 0.55} renderOrder={8}>
            <ringGeometry args={[0.85, 1, 48]} />
            <meshBasicMaterial color="#cdeeff" transparent opacity={(1 - a) * 0.9} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
      <RainStreaks t={t} n={220} seed={4} box={[16, 10, 8]} center={[0.5, C0.y - 6.7, -1.2]} speed={14} len={0.55} width={0.012} op={rain * 0.55} />
      <Post dof={false} bloom={0.6} bloomThreshold={0.9} />
    </>
  );
};

/* =====================================================================
 * العالم الصغير: جوا الغيمة. وحدة = 10 ميكرون (قطرة نموذجية قطرها 20 ميكرون = نص قطر 1)
 * ===================================================================== */
const DROPS = (() => {
  const r = rng(31);
  return Array.from({length: 150}, (_, i) => {
    // بعض القطرات صغيرة كتير (أصغر من الشعرة بعشرات المرات)
    const tiny = i % 5 === 0;
    return {
      p: new THREE.Vector3((r() - 0.5) * 34, (r() - 0.5) * 50, -r() * 26 + 6),
      r: tiny ? 0.06 + r() * 0.06 : 0.55 + r() * 0.6,
      ph: r() * 6.28, tiny,
    };
  });
})();
// القطرات اللي بتتجمع بالقطرة البطلة (أقرب 9)
const HERO = new THREE.Vector3(0, 0, 0);
const MERGE = DROPS.map((d, i) => ({i, d: d.p.distanceTo(HERO)})).filter((x) => !DROPS[x.i].tiny).sort((a, b) => a.d - b.d).slice(1, 10).map((x) => x.i);
const MERGE_AT = [37.8, 38.2, 38.6, 39.0, 39.3, 39.7, 40.1, 40.6, 41.0];

const microCam = track({x: 0.5, y: 1.5, z: 30, tx: 0, ty: 1, tz: 0, fov: 40}, (tl, o) => {
  tl.to(o, {x: -1.5, y: 1.2, z: 23, duration: 2.4, ease: 'power2.out'}, 0)
    // الشعرة
    .to(o, {x: -3.5, y: 2.0, z: 26, tx: -1, ty: 0.5, duration: 4.2, ease: 'sine.inOut'}, 2.4)
    // القطرة البطلة ومقاومة الهوا
    .to(o, {x: 2.5, y: 0.6, z: 15.5, tx: 0, ty: 0.6, fov: 38, duration: 3.6, ease: 'power2.inOut'}, 6.4)
    .to(o, {x: -2.0, y: -0.6, z: 17.5, ty: 0.2, duration: 4.6, ease: 'sine.inOut'}, 10.0)
    // التجمّع
    .to(o, {x: 1.2, y: 0.8, z: 14.0, ty: 0, duration: 4.0, ease: 'sine.inOut'}, 14.3)
    // الجاذبية
    .to(o, {x: 3.5, y: 1.4, z: 19.0, ty: -0.6, duration: 2.8, ease: 'power2.inOut'}, 18.4);
});

const hairTex = () => {
  // حراشف الشعرة (cuticle) كخريطة نتوء
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 256, 1024);
  const r = rng(6);
  for (let y = 0; y < 1100; y += 26 + r() * 10) {
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 6 + (r() - 0.5) * 4);
    g.lineTo(256, y + 24);
    g.lineTo(0, y + 24);
    const gr = g.createLinearGradient(0, y, 0, y + 24);
    gr.addColorStop(0, '#d8d8d8');
    gr.addColorStop(1, '#5a5a5a');
    g.fillStyle = gr;
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 6);
  return t;
};
const Hair: React.FC<{slide: number}> = ({slide}) => {
  const bump = useMemo(hairTex, []);
  if (slide <= 0.001 || slide >= 0.999) return null;
  // قطر الشعرة حوالي 70 ميكرون = 7 وحدات (نصف قطر 3.5)
  const x = lerp(-60, 60, slide);
  return (
    <group position={[x * 0.55, x * 0.32 - 1.5, -7]} rotation={[0.25, 0, -1.05]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[3.5, 3.5, 70, 64, 1, true]} />
        <meshStandardMaterial color="#5a3a22" roughness={0.42} metalness={0.05} bumpMap={bump} bumpScale={2.2} />
      </mesh>
    </group>
  );
};

const STREAM = (() => {
  // خطوط الهوا حوالين قطرة (تدفق حوالين كرة)
  const r = rng(17);
  return Array.from({length: 46}, () => ({x0: (r() - 0.5) * 9, z0: (r() - 0.5) * 6, ph: r()}));
})();
const UPDRAFT = (() => {
  const r = rng(19);
  return Array.from({length: 40}, () => ({x: (r() - 0.5) * 30, z: (r() - 0.5) * 16 - 3, ph: r(), s: 0.6 + r()}));
})();
// خيوط الهوا الدافي: 14 خيط متموّج طالع لفوق
const RIBBONS = (() => {
  const r = rng(23);
  return Array.from({length: 14}, (_, j) => ({x0: (j - 6.5) * 2.1 + (r() - 0.5) * 0.8, z0: (r() - 0.5) * 6 - 1, ph: r(), amp: 0.8 + r() * 0.8}));
})();
const RIB_N = 130;

const MicroWorld: React.FC<{t: number}> = ({t}) => {
  const lt = t - T_IN;
  const cam = microCam(lt);
  const rim = useRimMat('#e4f4ff', 2.6, 0.9);
  const dropMat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#6fc3ee', emissive: '#0f4f78', emissiveIntensity: 0.55, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.93, envMapIntensity: 0.55, specularIntensity: 1}), []);
  const rimInst = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {uCol: {value: new THREE.Color('#d8f3ff')}},
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * instanceMatrix * vec4(position,1.); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uCol; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.4); gl_FragColor = vec4(uCol * f * 1.1, f); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  const sphere = useMemo(() => new THREE.SphereGeometry(1, 48, 32), []);
  const heroMat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#7ccbf2', emissive: '#12577f', emissiveIntensity: 0.55, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02,
    transparent: true, opacity: 0.94, envMapIntensity: 0.55}), []);
  const inst = useMemo(() => {
    const m = new THREE.InstancedMesh(sphere, dropMat, DROPS.length);
    m.frustumCulled = false;
    return m;
  }, [sphere, dropMat]);
  const instRim = useMemo(() => {
    const m = new THREE.InstancedMesh(sphere, rimInst, DROPS.length);
    m.frustumCulled = false;
    m.instanceMatrix = inst.instanceMatrix; // نفس المصفوفات
    return m;
  }, [sphere, rimInst, inst]);
  const hairSlide = P(t, 25.4, 27.6, 'power2.out') * 0.5 + P(t, 29.2, 31.2, 'power2.in') * 0.5;
  const tinyGlow = P(t, 27.6, 28.2) * (1 - P(t, 29.0, 29.6));
  // حركة القطرات: نازلة ببطء، والهوا الطالع بيبطّئها
  const updraft = P(t, 33.0, 34.4);
  const fallV = lerp(0.9, 0.12, updraft);
  // التجمّع
  const merged = MERGE_AT.filter((a) => t > a + 0.35).length;
  const heroR = Math.cbrt(1 + merged * 1.0) * lerp(1, 1.0, 0) * (1 + 0.05 * Math.sin((t - 37) * 18) * Math.exp(-Math.max(0, (t - (MERGE_AT[Math.max(0, merged - 1)] ?? 0) - 0.35)) * 4) * (merged > 0 ? 1 : 0));
  const fall = P(t, 44.3, 46.6, 'power2.in');
  const heroY = HERO.y - fall * 22;
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    DROPS.forEach((d, i) => {
      let p = d.p.clone();
      p.y = ((((p.y - lt * fallV * 0.5 + 25) % 50) + 50) % 50) - 25 + 0.25 * Math.sin(t * 0.8 + d.ph);
      p.x += 0.3 * Math.sin(t * 0.5 + d.ph);
      let s = d.r * (d.tiny ? 1 + tinyGlow * 0.6 : 1);
      const mi = MERGE.indexOf(i);
      if (mi >= 0) {
        const a = MERGE_AT[mi];
        const k = P(t, a - 0.6, a + 0.35, 'power2.in');
        p = p.lerp(new THREE.Vector3(HERO.x, heroY, HERO.z), k);
        if (t > a + 0.35) s = 0;
      }
      // القطرة البطلة نفسها مرسومة لحالها
      o.position.copy(p);
      o.scale.setScalar(Math.max(0.0001, s));
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
  });
  // خطوط الهوا حوالين البطلة: نقاط طالعة لفوق بتلف حوالين الكرة
  const streamOp = P(t, 30.6, 31.4) * (1 - P(t, 43.6, 44.4));
  const R = heroR * 1.1;
  const stPos = new Float32Array(STREAM.length * 6 * 3);
  STREAM.forEach((s, i) => {
    for (let k = 0; k < 6; k++) {
      const u = ((((t * 0.45 + s.ph + k * 0.035) % 1) + 1) % 1);
      const y = lerp(-7, 7, u);
      const rr = Math.hypot(s.x0, s.z0, y) || 1;
      const push = 1 + (R * R) / (s.x0 * s.x0 + s.z0 * s.z0 + y * y + 0.5);
      stPos.set([s.x0 * push, heroY + y, s.z0 * push * 0.6 + 0 * rr], (i * 6 + k) * 3);
    }
  });
  const upOp = P(t, 33.2, 34.2) * (1 - P(t, 43.8, 44.6));
  const ribPos = new Float32Array(RIBBONS.length * RIB_N * 3);
  RIBBONS.forEach((rb, j) => {
    for (let k = 0; k < RIB_N; k++) {
      const u = ((((k / RIB_N) + t * 0.22 + rb.ph) % 1) + 1) % 1;
      const y = lerp(-22, 18, u);
      ribPos.set([rb.x0 + rb.amp * Math.sin(y * 0.32 + t * 1.6 + rb.ph * 6), y, rb.z0 + 0.4 * Math.cos(y * 0.25 + rb.ph * 4)], (j * RIB_N + k) * 3);
    }
  });
  const upPos = new Float32Array(UPDRAFT.length * 3);
  UPDRAFT.forEach((u, i) => {
    const k = ((((t * 0.28 + u.ph) % 1) + 1) % 1);
    upPos.set([u.x + Math.sin(t + i) * 0.6, lerp(-20, 14, k), u.z], i * 3);
  });
  // الأسهم: الجاذبية (أحمر لتحت) مقابل الهوا (سماوي/برتقالي لفوق)
  const arrOp = P(t, 35.0, 35.6) * (1 - P(t, 44.4, 44.9));
  const gLen = lerp(1.4, 3.4, P(t, 41.8, 43.2, 'power3.inOut'));
  const upLen = lerp(1.6, 1.5, P(t, 41.8, 43.2));
  const sh = shake(t, [[38.2, 0.8], [39.7, 0.8], [41.0, 1.0]]);
  return (
    <>
      <CamRig cam={{...cam, ty: cam.ty + Math.min(0, heroY) * 0.85, y: cam.y + Math.min(0, heroY) * 0.8}} sx={sh.x} sy={sh.y} offsetY={90} />
      <BrandBackground fog={[24, 64]} fogColor="#1c2a40" />
      <StudioEnv warm={1.1} />
      <ambientLight intensity={0.4} color="#a9c2e6" />
      <directionalLight position={[-10, 18, 14]} intensity={1.6} color="#ffe2c2" castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[12, -4, -6]} intensity={0.9} color={BRAND.cyan} />
      <pointLight position={[0, -12, 4]} intensity={upOp * 60} distance={40} decay={2} color={BRAND.orange} />
      <primitive object={inst} />
      <primitive object={instRim} renderOrder={3} />
      <Hair slide={hairSlide} />
      {/* القطرة البطلة */}
      <group position={[HERO.x, heroY, HERO.z]} scale={heroR}>
        <mesh geometry={sphere} material={heroMat} renderOrder={2} />
        <mesh geometry={sphere} material={rim} renderOrder={3} scale={1.004} />
        <mesh position={[-0.32, 0.42, 0.78]} scale={[0.1, 0.14, 0.05]} renderOrder={4}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      </group>
      <Dots pos={stPos} size={0.22} color={BRAND.cyan} op={streamOp * 0.75} />
      <Dots pos={upPos} size={2.6} color="#ffb070" op={upOp * 0.22} />
      <Dots pos={ribPos} size={0.42} color="#ff9a4a" op={upOp * 0.75} />
      <Arrow from={[0, heroY - heroR - 0.25, 0]} dir={-1} len={gLen} color={BRAND.red} op={arrOp} w={0.14} />
      <Arrow from={[-heroR * 1.8, heroY - heroR * 0.2, 0.2]} dir={1} len={upLen} color={BRAND.cyan} op={arrOp} w={0.11} />
      <Arrow from={[heroR * 1.8, heroY - heroR * 0.2, 0.2]} dir={1} len={upLen} color={BRAND.orange} op={arrOp} w={0.11} />
      <Post focus={[0, heroY, 0]} focusRange={lerp(30, 9, P(t, 29.5, 31.0))} bokeh={2.2} bloom={0.75} bloomThreshold={0.8} />
    </>
  );
};

/** camOverride وcloudDy وcloudDz: للكفر بس (الحلقة ما بتمرّرهم) */
export const CloudWorld: React.FC<{t: number; camOverride?: Cam; cloudDy?: number; cloudDz?: number}> = ({t, camOverride, cloudDy, cloudDz}) => (
  <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
    {t >= T_IN && t < T_OUT ? <MicroWorld t={t} /> : <MacroWorld t={t} camOverride={camOverride} cloudDy={cloudDy} cloudDz={cloudDz} />}
  </ThreeCanvas>
);
