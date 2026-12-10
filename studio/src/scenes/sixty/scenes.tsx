import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, getInputProps} from 'remotion';
import {BrandBackground, Cam, CamRig, StudioEnv} from '../../three/common';
import {LockPost} from '../lock/post';
import {BRAND, H, P, W, clamp, ease, lerp, rng, shake, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {toRef27} from './warp';
/** الزمن المرجعي (توقيت التسجيل الأول) للفريم الحالي */
const useSixT = (T0: number) => toRef27(useEpTime(T0));
import {RealHand, countPose, foldPose} from './hand';
import {CityDot, Globe, Highlight} from '../coffee/globe';
import {R as GR, country, frameAt, llv} from '../coffee/geo';
import {RIVERS} from '../coffee/geo2';
import {
  Arc, ClayHand, ClayTablet, DegreeRing, FINGERS, GLOW_O, GrowWedge, Inst, LAND_H, LAYOUT, Label3, PLACES, Pin, ReliefMap, River,
  SlicedDisc, Stars, TickState, Watch, arcPoint, ll, segCenter, tokenGeo, ClayMat,
} from './parts';

/*
 * حلقة 27 — ليش الدقيقة 60 ثانية؟  حدود المشاهد بالثواني (من توقيت whisper الحقيقي).
 */
export const NB = [0, 5.58, 9.3, 20.66, 34.78, 42.98, 59.74, 62.95, 74.6];
const TAU = Math.PI * 2;

/* ---------- مسرح مشترك ---------- */

const Stage: React.FC<{
  cam: Cam; focus: [number, number, number]; range: number; bokeh?: number; children: React.ReactNode; sx?: number; sy?: number;
  fog?: [number, number]; key0?: [number, number, number]; keyI?: number; amb?: number; bloom?: number; cols?: [string, string, string]; fogColor?: string; offsetY?: number;
  rim?: number; shadowBox?: number; ca?: number;
}> = ({cam, focus, range, bokeh = 2.2, children, sx = 0, sy = 0, fog, key0 = [6, 10, 6], keyI = 2.4, amb = 0.45, bloom = 0.85, cols, fogColor, offsetY = 170, rim = 1.1, shadowBox = 14, ca = 0}) => {
  const dpr = (getInputProps() as {dpr?: number}).dpr ?? 1;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={dpr} shadows>
        <BrandBackground fog={fog} cols={cols} fogColor={fogColor} />
        <CamRig cam={cam} sx={sx} sy={sy} offsetY={offsetY} />
        <StudioEnv />
        <ambientLight intensity={amb} color="#9db4d6" />
        <directionalLight position={key0} intensity={keyI} color="#fff1dc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003}
          shadow-camera-left={-shadowBox} shadow-camera-right={shadowBox} shadow-camera-top={shadowBox} shadow-camera-bottom={-shadowBox} shadow-camera-far={200} />
        <directionalLight position={[-8, 3, -6]} intensity={rim} color="#5ad1ff" />
        {children}
        <LockPost focus={focus} focusRange={range} bokeh={bokeh} bloom={bloom} aberration={ca} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const v3 = (c: Cam): [number, number, number] => [c.tx, c.ty, c.tz];
const Floor: React.FC<{y?: number; color?: string; rough?: number; size?: number}> = ({y = 0, color = '#121b2a', rough = 0.55, size = 400}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
    <planeGeometry args={[size, size]} />
    <meshStandardMaterial color={color} roughness={rough} metalness={0.25} envMapIntensity={0.6} />
  </mesh>
);

/** حالة العلامات: سلسلة تحويلات [زمن، تقسيم] */
const tickSeq = (t: number, seq: [number, typeof LAYOUT.m60][], dur = 0.45): TickState => {
  let a = seq[0][1], b = seq[0][1], p = 0;
  for (let i = 1; i < seq.length; i++) {
    const [t0, L] = seq[i];
    if (t >= t0) { a = seq[i - 1][1]; b = L; p = clamp((t - t0) / dur); }
  }
  return {a, b, p};
};

/* ==================== 1. الساعة: ليش الدقيقة 60 ثانية؟ ==================== */

const cam1 = track({x: 3.4, y: 2.2, z: 4.6, tx: 1.1, ty: 0.25, tz: -1.6, fov: 30, roll: 0.1}, (tl, o) => {
  tl.to(o, {x: 0.4, y: 21, z: 19, tx: 0, ty: 0, tz: 0.2, fov: 30, roll: 0, duration: 2.0, ease: 'power3.inOut'}, 0.15)
    .to(o, {x: -1.2, y: 18.5, z: 15.5, tx: 0, ty: 0, tz: 0, duration: 3.6, ease: 'sine.inOut'}, 2.15);
});

export const S1Watch: React.FC = () => {
  const t = useSixT(NB[0]);
  const cam = cam1(t);
  const ticks = tickSeq(t, [[0, LAYOUT.m60], [2.22, LAYOUT.m100], [2.84, LAYOUT.m10], [3.9, LAYOUT.o60]]);
  const sh = shake(t, [[2.26, 0.0], [2.9, 0.0]]);
  return (
    <Stage cam={cam} focus={v3(cam)} range={lerp(1.2, 9, P(t, 0.2, 2.0))} bokeh={lerp(4, 1.6, P(t, 0.2, 2.0))} sx={sh.x} sy={sh.y} key0={[7, 14, 9]} keyI={2.6} shadowBox={8}>
      <group position={[0, 0.9, 0]}>
        <Watch t={t} ticks={ticks} secAng={((t + 41) / 60) * TAU} minAng={(10.2 / 60) * TAU} hrAng={(1.85 / 12) * TAU} />
      </group>
      <Floor />
    </Stage>
  );
};

/* ==================== 2. الخريطة: القصة تبدأ في العراق ==================== */

/** الكرة من حلقة القهوة (حدود دول حقيقية) */
const IRAQ = country('Iraq'), FRANCE = country('France');
const camLL = (pla: number, plo: number, alt: number, tla: number, tlo: number, talt = 0, fov = 30): Cam => {
  const p = llv(pla, plo, GR + alt), q = llv(tla, tlo, GR + talt);
  return {x: p.x, y: p.y, z: p.z, tx: q.x, ty: q.y, tz: q.z, fov, roll: 0};
};
const camDist = (c: Cam) => Math.hypot(c.x - c.tx, c.y - c.ty, c.z - c.tz);

/** نهر على سطح الكرة بينرسم تدريجياً */
export const GlobeRiver: React.FC<{pts: [number, number][]; reveal: number; color?: string; w?: number}> = ({pts, reveal, color = '#8fe3ff', w = 0.016}) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([lo, la]) => llv(la, lo, GR * 1.004))), pts.length * 8, w, 6, false), [pts, w]);
  if (reveal <= 0.001) return null;
  g.setDrawRange(0, Math.floor((g.index!.count / 36) * clamp(reveal)) * 36);
  return (
    <mesh geometry={g}>
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
};

const GlobeStage: React.FC<{cam: Cam; children: React.ReactNode; focus?: [number, number, number]; range?: number; bokeh?: number; light?: [number, number, number]; keyI?: number}> = ({cam, children, focus, range = 30, bokeh = 0.6, light, keyI = 2.6}) => (
  <Stage cam={cam} focus={focus ?? [cam.tx, cam.ty, cam.tz]} range={range} bokeh={bokeh} key0={light ?? [cam.x * 1.2 + 8, cam.y * 1.2 + 10, cam.z * 1.2 + 6]} keyI={keyI} amb={0.35} shadowBox={20} rim={0.8}>
    <Globe atmo={0.6} rim={0.6} />
    {children}
  </Stage>
);

export const S2Map: React.FC = () => {
  const t = useSixT(NB[1]);
  const e = P(t, NB[1], NB[2], 'power2.inOut');
  const cam = camLL(lerp(22, 29.5, e), lerp(33, 44.2, e), lerp(26, 10.5, e), lerp(29, 32.2, e), lerp(38, 44.3, e));
  return (
    <GlobeStage cam={cam}>
      <Highlight camDist={camDist(cam)} id="iraq" polys={IRAQ} color={BRAND.orange} op={P(t, 6.55, 6.95)} draw={P(t, 6.6, 7.8, 'power1.inOut')} lift={0.6 * P(t, 6.6, 7.4)} />
      <CityDot lat={30.96} lon={46.1} op={P(t, 8.1, 8.5, 'back.out(2)')} pulse={0.5} />
    </GlobeStage>
  );
};

/** بلاد الرافدين: توهج دافي ناعم بين النهرين */
const Fertile: React.FC<{op: number}> = ({op}) => {
  if (op < 0.01) return null;
  const pts = [[39.5, 36.8], [41.5, 35.8], [43.2, 34.6], [44.3, 33.2], [45.4, 32.0], [46.6, 31.0], [47.6, 30.3]];
  return (
    <group>
      {pts.map(([lo, la], i) => {
        const p = ll(lo, la, LAND_H + 0.05);
        return (
          <mesh key={i} position={p} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.9, 48]} />
            <meshBasicMaterial map={GLOW_O()} color="#ffb070" transparent opacity={0.4 * op} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ==================== 3. السومريين: حبات الطين ==================== */

/** عدد الأعمدة وعرض كل مجموعة (المجموعات أطول من عرضها، عشان الشاشة طولية) */
const LAY: Record<string, {cols: number; gc: number}> = {
  '10-1': {cols: 1, gc: 5}, '10-2': {cols: 2, gc: 2}, '10-5': {cols: 5, gc: 1},
  '60-1': {cols: 1, gc: 7}, '60-2': {cols: 2, gc: 5}, '60-3': {cols: 3, gc: 4}, '60-4': {cols: 2, gc: 4},
  '60-5': {cols: 3, gc: 4}, '60-6': {cols: 3, gc: 3}, '60-12': {cols: 4, gc: 2},
};
const STEP = 0.88, GAP = 0.95;
const layout = (n: number, k: number) => {
  const {cols, gc} = LAY[`${n}-${k}`];
  const per = n / k;
  const gr = Math.ceil(per / gc);
  const rowsG = Math.ceil(k / cols);
  const gw = gc * STEP, gh = gr * STEP;
  const pts: THREE.Vector3[] = [];
  const boxes: {x: number; z: number; w: number; h: number}[] = [];
  for (let gi = 0; gi < k; gi++) {
    const row = Math.floor(gi / cols);
    const inRow = Math.min(cols, k - row * cols);
    const cx = ((gi % cols) - (inRow - 1) / 2) * (gw + GAP);
    const cz = (row - (rowsG - 1) / 2) * (gh + GAP);
    boxes.push({x: cx, z: cz, w: gw, h: gh});
    for (let j = 0; j < per; j++) {
      const c = j % gc, r = Math.floor(j / gc);
      const rowN = r === gr - 1 ? per - r * gc : gc;
      pts.push(new THREE.Vector3(cx + (c - (rowN - 1) / 2) * STEP, 0, cz + (r - (gr - 1) / 2) * STEP));
    }
  }
  return {pts, boxes};
};
/** تسلسل الترتيبات: [زمن، n، k] */
const SEQ: [number, number, number][] = [[11.6, 10, 1], [13.15, 10, 2], [13.55, 10, 5], [14.35, 60, 1], [16.0, 60, 2], [16.78, 60, 3], [17.64, 60, 4], [18.32, 60, 5], [19.0, 60, 6], [19.85, 60, 12]];
const LAYS = SEQ.map(([, n, k]) => layout(n, k));
const TOK_GEO = Array.from({length: 6}, (_, i) => tokenGeo(i + 3));
const TABLET = new THREE.Vector3(0, 0.55, -9.5);

const cam3 = track({x: -7, y: 17, z: TABLET.z + 21, tx: -0.3, ty: 0.6, tz: TABLET.z + 1.4, fov: 30, roll: 0.04}, (tl, o) => {
  tl.to(o, {x: 2.5, y: 14, z: TABLET.z + 18, tx: 0.3, ty: 0.6, tz: TABLET.z + 1.2, roll: -0.02, duration: 2.2, ease: 'sine.inOut'}, NB[2])
    .to(o, {x: 0, y: 17, z: 15.5, tx: 0, ty: 0, tz: 1.4, roll: 0, duration: 1.9, ease: 'power3.inOut'}, 11.15)
    .to(o, {x: 0.6, y: 27, z: 24, tx: 0, ty: 0, tz: 2.0, duration: 3.2, ease: 'sine.inOut'}, 14.1)
    .to(o, {x: -0.6, y: 26.5, z: 23.5, tx: 0, ty: 0, tz: 2.0, duration: 3.4, ease: 'sine.inOut'}, 17.3);
});

const Tokens: React.FC<{t: number}> = ({t}) => {
  const q = useMemo(() => {
    const r = rng(31);
    return Array.from({length: 60}, () => ({rot: [r() * 6, r() * 6, r() * 6] as [number, number, number], g: Math.floor(r() * 6), hue: r(), ph: r() * 6}));
  }, []);
  // مين الترتيب الحالي والسابق
  let cur = 0;
  SEQ.forEach(([t0], i) => { if (t >= t0) cur = i; });
  const prev = Math.max(0, cur - 1);
  const t0 = SEQ[cur][0];
  const A = LAYS[prev].pts, B = LAYS[cur].pts;
  return (
    <group>
      {q.map((tk, i) => {
        // الحبات الـ10 الأولى بتطلع بأول الترتيب، والـ50 الباقيين بينزلوا مع "أما الستين"
        const first = i < 10;
        const born = first ? 11.6 + i * 0.05 : 14.3 + (i - 10) * 0.012;
        const appear = P(t, born, born + 0.4, 'power2.out');
        if (appear <= 0) return null;
        const inB = i < B.length, inA = i < A.length;
        const target = inB ? B[i] : B[B.length - 1];
        const from = inA && cur > 0 ? A[i] : target;
        const stag = (i % 12) * 0.012;
        const k = cur === 0 && first ? 1 : ease('power3.inOut')(clamp((t - t0 - stag) / 0.42));
        const pos = from.clone().lerp(target, k);
        const hop = Math.sin(Math.PI * k) * 0.9 * (from.distanceTo(target) > 0.05 ? 1 : 0);
        // سقوط عند الولادة
        const drop = (1 - appear) * (first ? 2.5 : 7);
        const spin = (1 - appear) * 3;
        return (
          <mesh key={i} geometry={TOK_GEO[tk.g]} position={[pos.x, 0.36 + hop + drop, pos.z]} rotation={[tk.rot[0] + spin, tk.rot[1] + t * 0.1 * Math.sin(tk.ph), tk.rot[2]]} castShadow receiveShadow scale={appear}>
            <ClayMat color={new THREE.Color('#c08452').offsetHSL((tk.hue - 0.5) * 0.03, 0, (tk.hue - 0.5) * 0.08).getStyle()} rep={1} bump={0.04} />
          </mesh>
        );
      })}
      {/* صواني المجموعات: إطار مضوي تحت كل مجموعة */}
      {LAYS[cur].boxes.map((b, i) => {
        const op = P(t, t0 + 0.25, t0 + 0.55) * (cur === 0 || cur === 3 ? 0 : 1);
        if (op < 0.01) return null;
        return <Tray key={`${cur}-${i}`} x={b.x} z={b.z} w={b.w + 0.45} h={b.h + 0.45} op={op} />;
      })}
    </group>
  );
};

const Tray: React.FC<{x: number; z: number; w: number; h: number; op: number}> = ({x, z, w, h, op}) => {
  const g = useMemo(() => {
    const s = new THREE.Shape();
    const r = 0.35, W2 = w / 2, H2 = h / 2;
    s.moveTo(-W2 + r, -H2);
    s.lineTo(W2 - r, -H2); s.quadraticCurveTo(W2, -H2, W2, -H2 + r);
    s.lineTo(W2, H2 - r); s.quadraticCurveTo(W2, H2, W2 - r, H2);
    s.lineTo(-W2 + r, H2); s.quadraticCurveTo(-W2, H2, -W2, H2 - r);
    s.lineTo(-W2, -H2 + r); s.quadraticCurveTo(-W2, -H2, -W2 + r, -H2);
    return new THREE.BufferGeometry().setFromPoints(s.getPoints(12));
  }, [w, h]);
  return (
    <group position={[x, 0.03, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <lineLoop geometry={g}>
        <lineBasicMaterial color={BRAND.orange} transparent opacity={0.9 * op} toneMapped={false} />
      </lineLoop>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={BRAND.orange} transparent opacity={0.07 * op} depthWrite={false} />
      </mesh>
    </group>
  );
};

export const S3Tokens: React.FC = () => {
  const t = useSixT(NB[2]);
  const cam = cam3(t);
  const near = 1 - P(t, 11.2, 12.6);
  return (
    <Stage cam={cam} focus={v3(cam)} range={lerp(6, 14, 1 - near)} bokeh={lerp(1.6, 1.2, 1 - near)} key0={[-14, 7, -4]} keyI={3.0} amb={0.35} shadowBox={18} rim={0.9} fog={[34, 70]} fogColor="#121a28">
      <group position={TABLET.toArray()} rotation={[0.08, 0.12, 0]}>
        <ClayTablet />
      </group>
      <Tokens t={t} />
      <Floor color="#1a1712" rough={0.8} />
    </Stage>
  );
};

/* ==================== 4. الإيدين: العد للستين ==================== */

// نفس عالم المشهد اللي قبله: الطاولة واللوح والحبات ورا الإيدين
const RH = new THREE.Vector3(3.7, -1.0, 0);
const LH = new THREE.Vector3(-4.4, -1.4, -1.6);
const PALM_R = new THREE.Vector3(-1, 0, 0), PALM_L = new THREE.Vector3(1, 0, 0);
/** لمسات العدّ الأول (12 مفصل) */
export const TOUCH = Array.from({length: 12}, (_, i) => 25.55 + i * 0.2);
/** طي أصابع الإيد الثانية: سبابة، وسطى، بنصر، خنصر، إبهام */
export const FOLDS = [30.0, 31.15, 31.9, 32.5, 33.05];
const FOLD_DUR = 0.5;

/** حالة العدّ: الإبهام (a→c، k)، وزن وضع العدّ w */
const thumbState = (t: number) => {
  const w = P(t, 25.0, TOUCH[0], 'power2.inOut') * (1 - P(t, 28.05, 28.6, 'power2.inOut'));
  let i = 0;
  TOUCH.forEach((x, j) => { if (t >= x) i = j; });
  const nxt = Math.min(11, i + 1);
  const frac = i < 11 ? clamp((t - TOUCH[i]) / (TOUCH[nxt] - TOUCH[i])) : 0;
  // وقفة قصيرة على المفصل، بعدين حركة ناعمة للي بعده
  const k = ease('sine.inOut')(clamp((frac - 0.3) / 0.7));
  return {a: i, c: nxt, k, w};
};

/** إضاءة علامات المفاصل (12) */
export const markerLevels = (t: number) => Array.from({length: 12}, (_, i) => {
  // العدّ الأول
  let v = P(t, TOUCH[i] - 0.02, TOUCH[i] + 0.12, 'power2.out');
  // مع كل طيّة: العلامات بتنطفي (انتقلوا للإصبع المطوي) وبعدين بترجع تضوي موجة
  FOLDS.forEach((f, j) => {
    const off = P(t, f - 0.05, f + 0.25);
    const wave0 = f + 0.32, wave1 = j < 4 ? FOLDS[j + 1] - 0.2 : f + 0.95;
    const on = P(t, lerp(wave0, wave1, i / 12), lerp(wave0, wave1, i / 12) + 0.1, 'power2.out');
    v = v * (1 - off) + on * off;
  });
  return v;
});

const cam4 = track({x: -0.6, y: 3.2, z: 36, tx: -0.4, ty: 3.5, tz: 0, fov: 30, roll: 0.02}, (tl, o) => {
  tl.to(o, {x: 0.6, y: 3.8, z: 33, tx: -0.2, ty: 3.7, tz: 0, roll: -0.01, duration: 3.6, ease: 'sine.inOut'}, NB[3])
    // قرب على الإيد اللي بتعد
    .to(o, {x: RH.x + 0.6, y: 5.6, z: 29, tx: RH.x - 0.6, ty: 4.3, tz: 0, roll: 0, duration: 1.4, ease: 'power3.inOut'}, 24.1)
    .to(o, {x: RH.x - 0.2, y: 5.4, z: 28, tx: RH.x - 0.7, ty: 4.4, tz: 0, duration: 2.6, ease: 'sine.inOut'}, 25.5)
    // نبعد نشوف الإيدين
    .to(o, {x: 0.2, y: 4.2, z: 34, tx: -0.5, ty: 3.7, tz: -0.6, duration: 1.7, ease: 'power3.inOut'}, 28.2)
    .to(o, {x: -1.0, y: 3.8, z: 31.5, tx: -0.6, ty: 3.8, tz: -0.6, duration: 4.8, ease: 'sine.inOut'}, 29.9);
});

export const S4Hands: React.FC = () => {
  const t = useSixT(NB[3]);
  const cam = cam4(t);
  const riseR = P(t, NB[3] + 0.1, NB[3] + 1.9, 'power3.out');
  const riseL = P(t, NB[3] + 0.5, NB[3] + 2.3, 'power3.out');
  const th = thumbState(t);
  const marks = markerLevels(t);
  const folds = FOLDS.map((f) => P(t, f, f + FOLD_DUR, 'power2.inOut'));
  // تنفّس خفيف للإيدين (ما في إيد ثابتة تماماً)
  const br = (ph: number) => [0.025 * Math.sin(t * 0.8 + ph), 0.02 * Math.sin(t * 0.6 + ph * 2)];
  const bR = br(0), bL = br(1.7);
  return (
    <Stage cam={cam} focus={v3(cam)} range={7} bokeh={2.0} key0={[10, 9, 16]} keyI={2.2} amb={0.45} shadowBox={16} rim={2.6} offsetY={150} fog={[38, 70]} fogColor="#121a28">
      {/* ضو خلفي دافي خفيف ورا الإيدين (عمق) + حافة سماوية */}
      <pointLight position={[0, 6, -7]} intensity={60} distance={30} decay={2} color="#ff9a52" />
      <directionalLight position={[-4, 6, -10]} intensity={1.8} color="#5ad1ff" />
      {/* الإيد اليمين: بتعد */}
      <group position={[RH.x, lerp(-13, RH.y, riseR), RH.z]} rotation={[0.05 + bR[0], -0.18, Math.PI + bR[1]]}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <RealHand side="right" scale={60} palm={PALM_R} lit={marks} pose={(b) => countPose(b, th.a, th.c, th.k, th.w, 0.016, PALM_R)} />
        </group>
      </group>
      {/* الإيد الشمال: بتطوي */}
      <group position={[LH.x, lerp(-13, LH.y, riseL), LH.z]} rotation={[0.04 + bL[0], 0.2, Math.PI + bL[1]]}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <RealHand side="left" scale={60} pose={(b) => foldPose(b, folds, PALM_L)} />
        </group>
      </group>
      {/* نفس الطاولة واللوح والحبات من المشهد اللي قبل، ورا الإيدين */}
      <group position={[0, -6.5, -9]}>
        <group position={TABLET.toArray()} rotation={[0.08, 0.12, 0]}>
          <ClayTablet />
        </group>
        <BgTokens />
        <Floor color="#1a1712" rough={0.8} />
      </group>
    </Stage>
  );
};

/** الحبات الـ60 (12 مجموعة) ورا الإيدين، مضبّشة */
const BgTokens: React.FC = () => {
  const L = LAYS[LAYS.length - 1].pts;
  return (
    <group>
      {L.map((p, i) => (
        <mesh key={i} geometry={TOK_GEO[i % 6]} position={[p.x, 0.36, p.z]} rotation={[i, i * 2, 0]} castShadow>
          <ClayMat color="#c08452" rep={1} bump={0.04} />
        </mesh>
      ))}
    </group>
  );
};

/* ==================== 5. علماء الفلك: 360 درجة ==================== */

const cam5 = track({x: 0, y: -2.5, z: 30, tx: 0, ty: 7.5, tz: 0, fov: 34, roll: -0.04}, (tl, o) => {
  tl.to(o, {x: 1.5, y: 2.0, z: 27, tx: 0, ty: 6.5, tz: 0, roll: 0.0, duration: 3.0, ease: 'sine.inOut'}, NB[4])
    .to(o, {x: -1.0, y: 3.0, z: 23, tx: 0, ty: 4.6, tz: 0, duration: 3.6, ease: 'power2.inOut'}, 37.6)
    .to(o, {x: 0, y: 11.5, z: 15.5, tx: 0, ty: 2.3, tz: 0, duration: 1.8, ease: 'power3.inOut'}, 41.2);
});

export const S5Sky: React.FC = () => {
  const t = useSixT(NB[4]);
  const cam = cam5(t);
  const spin = P(t, NB[4], 37.6, 'power2.in') * 2.2 + P(t, 37.6, 43, 'power2.out') * 0.6; // دوران سما سريع (آلاف السنين)
  const ringIn = P(t, 37.6, 38.6, 'power3.out');
  const draw = P(t, 38.6, 40.7, 'power1.inOut');
  const flat = P(t, 41.1, 42.6, 'power3.inOut');
  return (
    <Stage cam={cam} focus={[0, 4.6 - 2.3 * flat, 0]} range={10} bokeh={1.2} key0={[6, 12, 10]} keyI={1.6} amb={0.3} shadowBox={14} bloom={1.0}
      cols={['#1b2944', '#0e1626', '#060a12']}>
      <Stars rot={spin} op={1} R={150} />
      <StarTrails t={t} spin={spin} />
      {/* حلقة نحاس كبيرة بتطلع من تحت وبتنرسم عليها 360 علامة، بعدين بتنام لتصير وجه ساعة */}
      <group position={[0, lerp(4.6, 2.3, flat) + (1 - ringIn) * -9, 0]} rotation={[lerp(0, -Math.PI / 2, flat), 0.25 * (1 - flat) * Math.sin(t * 0.4), 0]} scale={lerp(1, 0.78, flat)}>
        <DegreeRing r={5.2} draw={draw} op={ringIn} bright={1} />
        <HourFace op={flat} t={t} />
      </group>
      <Plinth />
    </Stage>
  );
};

/** ذيول نجوم (دوران سريع للسما = مرور الزمن) */
const StarTrails: React.FC<{t: number; spin: number}> = ({spin}) => {
  const g = useMemo(() => {
    const q = rng(17);
    const pos: number[] = [];
    for (let i = 0; i < 260; i++) {
      const r = 20 + q() * 90, a0 = q() * TAU, len = 0.25 + q() * 0.35;
      for (let k = 0; k < 24; k++) {
        const a1 = a0 + (k / 24) * len, a2 = a0 + ((k + 1) / 24) * len;
        pos.push(Math.cos(a1) * r, Math.sin(a1) * r + 40, -90, Math.cos(a2) * r, Math.sin(a2) * r + 40, -90);
      }
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return bg;
  }, []);
  return (
    <lineSegments geometry={g} rotation={[0, 0, spin * 0.6]} position={[0, 0, 0]}>
      <lineBasicMaterial color="#bfe6ff" transparent opacity={0.45} toneMapped={false} />
    </lineSegments>
  );
};

const HourFace: React.FC<{op: number; t: number}> = ({op, t}) => {
  if (op < 0.01) return null;
  // نفس قرص الزجاج اللي بالمشهد الجاي (استمرارية)
  return (
    <group rotation={[Math.PI / 2, 0, 0]} scale={1.0}>
      <SlicedDisc split={0} color="#bfe9ff" op={op} />
    </group>
  );
};

/** قاعدة حجر تحت الحلقة */
const Plinth: React.FC = () => (
  <group>
    <mesh position={[0, -3.2, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[3.2, 3.8, 1.2, 64]} />
      <meshStandardMaterial color="#3a3a44" roughness={0.85} />
    </mesh>
    <mesh position={[0, -1.6, 0]} castShadow>
      <cylinderGeometry args={[0.35, 0.5, 2.2, 32]} />
      <meshStandardMaterial color="#d9a85b" metalness={1} roughness={0.3} />
    </mesh>
    <Floor y={-3.8} color="#0f1520" />
  </group>
);

/* ==================== 6. الزجاج: دقيقة وثانية ==================== */

const cam6 = track({x: 0, y: 11.5, z: 15.5, tx: 0, ty: 0, tz: 0, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: -4, y: 13, z: 13, tx: 0, ty: 0, tz: 0, duration: 3.6, ease: 'sine.inOut'}, NB[5])
    .to(o, {x: -2, y: 16, z: 14, tx: 0, ty: 0.2, tz: 0, duration: 2.2, ease: 'power2.inOut'}, 45.0)
    // الشريحة المختارة (عند 12) بتطلع: قرب عليها
    .to(o, {x: 6.0, y: 6.4, z: 7.8, tx: 0, ty: 1.3, tz: 2.4, duration: 2.0, ease: 'power3.inOut'}, 47.6)
    .to(o, {x: 5.0, y: 5.4, z: 6.8, tx: 0, ty: 1.3, tz: 2.6, duration: 1.8, ease: 'sine.inOut'}, 49.6)
    // بتصير قرص كامل: نطلع لفوق
    .to(o, {x: 0, y: 15, z: 12, tx: 0, ty: 2.4, tz: 0, duration: 1.8, ease: 'power3.inOut'}, 51.2)
    // الشريحة التانية
    .to(o, {x: 5.6, y: 8.4, z: 8.2, tx: 0, ty: 3.3, tz: 2.2, duration: 1.9, ease: 'power3.inOut'}, 54.3)
    // نبعد نشوف الطبقتين
    .to(o, {x: -5.5, y: 9, z: 14, tx: 0, ty: 1.8, tz: 0, duration: 2.4, ease: 'power2.inOut'}, 56.6);
});

export const S6Glass: React.FC = () => {
  const t = useSixT(NB[5]);
  const cam = cam6(t);
  const split1 = P(t, 45.95, 46.9, 'expo.out');
  const pick1 = P(t, 47.9, 49.0, 'power3.inOut');
  const grow = P(t, 51.55, 52.7, 'power3.inOut');
  const split2 = P(t, 52.95, 53.7, 'expo.out');
  const pick2 = P(t, 55.0, 56.0, 'power3.inOut');
  const minuteAng = (t - NB[5]) * 0.5;
  // الشريحة المختارة بالمستوى الأول (عند 12 = زاوية 0) لحد ما تكبر
  const lvl1Pick = grow < 0.02 ? 0 : -1;
  const L2Y = 2.4;
  // موضع الشريحة اللي عم تكبر: من مكانها بالدايرة الأولى للنص فوق
  const pickPos = new THREE.Vector3(0, 1.2, split1 * 0.95);
  const gp = pickPos.clone().lerp(new THREE.Vector3(0, L2Y, 0), ease('power2.inOut')(grow));
  return (
    <Stage cam={cam} focus={v3(cam)} range={lerp(9, 4, pick1) + 5 * grow} bokeh={1.4} key0={[6, 14, 8]} keyI={1.8} amb={0.4} shadowBox={10} bloom={1.0}>
      <group>
        <SlicedDisc split={split1} color="#bfe9ff" pick={t < 47.85 ? -1 : lvl1Pick} pickLift={pick1} others={lerp(1, 0.55, grow)} />
        {grow > 0.01 && split2 < 0.02 && (
          <group position={gp.toArray()}>
            <GrowWedge span={lerp(TAU / 60, TAU - 0.01, grow)} color={BRAND.orange} ei={0.5} />
          </group>
        )}
        {split2 >= 0.02 && (
          <group position={[0, L2Y, 0]}>
            <SlicedDisc split={split2 * 0.8} color={BRAND.orange} pick={0} pickLift={pick2} pickCol={BRAND.red} />
          </group>
        )}
      </group>
      <Floor y={-1.6} />
    </Stage>
  );
};

/* ==================== 7. كل شي حوالينا بالعشرة ==================== */

const cam7 = track({x: 0.6, y: 21, z: 18, tx: 0, ty: 0, tz: 0.2, fov: 30, roll: 0}, (tl, o) => {
  tl.to(o, {x: -1.6, y: 17.5, z: 14.5, tx: 0, ty: 0, tz: 0, duration: 3.4, ease: 'sine.inOut'}, NB[6]);
});

export const S7Tens: React.FC = () => {
  const t = useSixT(NB[6]);
  const cam = cam7(t);
  const ticks = tickSeq(t, [[0, LAYOUT.m60], [61.25, LAYOUT.m10], [62.3, LAYOUT.m60]]);
  return (
    <Stage cam={cam} focus={v3(cam)} range={9} bokeh={1.6} key0={[7, 14, 9]} keyI={2.6} shadowBox={8}>
      <group position={[0, 0.9, 0]}>
        <Watch t={t} ticks={ticks} secAng={((t - 59.74 + 46.6) / 60) * TAU} minAng={(10.2 / 60) * TAU} hrAng={(1.85 / 12) * TAU} />
      </group>
      <Floor />
    </Stage>
  );
};

/* ==================== 8. فرنسا: الساعة العشرية ==================== */

/** الساعة العشرية بتطلع من فوق باريس، ووجهها للكاميرا */
const PARIS: [number, number] = [48.86, 2.35];
/** الساعة واقفة على الكرة فوق باريس (متل النسخة الأولى: واقفة، والكاميرا قدامها والأرض تحت) */
const CS = 0.4; // حجم الساعة نسبة للكرة
const PF = frameAt(PARIS[0], PARIS[1]);
const P0 = llv(PARIS[0], PARIS[1], GR);
const C1 = P0.clone().addScaledVector(PF.n, 4.3 * CS + 0.3);
const clockQ = (() => {
  const y = PF.north.clone().negate(); // وجه الساعة لجهة الكاميرا (جنوب)
  const z = PF.n.clone().negate(); // الـ12 لفوق
  const x = new THREE.Vector3().crossVectors(y, z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
})();
const sideCam = (t: number): Cam => {
  const d = 0.35 * Math.sin((t - 66) * 0.35);
  const p = C1.clone().addScaledVector(PF.north, -13.5).addScaledVector(PF.n, 0.6).addScaledVector(PF.east, d);
  const q = C1.clone().addScaledVector(PF.n, 0.25);
  return {x: p.x, y: p.y, z: p.z, tx: q.x, ty: q.y, tz: q.z, fov: 30, roll: 0};
};

export const S8France: React.FC = () => {
  const t = useSixT(NB[7]);
  const e = P(t, NB[7], 64.6, 'power2.inOut');
  const k = P(t, 64.3, 66.1, 'power3.inOut');
  const camA = camLL(lerp(38, 45.5, e), lerp(14, 3.5, e), lerp(24, 11, e), lerp(44, 48.4, e), lerp(9, 2.6, e));
  const camB = sideCam(t);
  const mix = (x: number, y: number) => lerp(x, y, k);
  const cam: Cam = {x: mix(camA.x, camB.x), y: mix(camA.y, camB.y), z: mix(camA.z, camB.z), tx: mix(camA.tx, camB.tx), ty: mix(camA.ty, camB.ty), tz: mix(camA.tz, camB.tz), fov: 30, roll: 0};
  const rise = P(t, 64.5, 66.1, 'power3.out');
  const back = P(t, 72.55, 73.6, 'power3.inOut');
  const ticks = tickSeq(t, [[0, {...LAYOUT.m10, col: new THREE.Color('#2a2a2a')}], [68.7, {...LAYOUT.m100, col: new THREE.Color('#2a2a2a')}], [72.55, LAYOUT.o60]], 0.7);
  // الناس ما تعودوا: العقارب بتتلخبط شوي
  const confuse = P(t, 69.8, 70.3) * (1 - P(t, 71.3, 71.8));
  const hr = ((t - 64) / 10) * TAU * 0.3 + confuse * 0.4 * Math.sin(t * 9);
  const mn = ((t - 64) / 10) * TAU * 1.5 + confuse * 0.8 * Math.sin(t * 7);
  const sec = ((t + 3) / 100) * TAU * 6;
  const C = P0.clone().lerp(C1, rise);
  const key = C1.clone().addScaledVector(PF.north, -10).addScaledVector(PF.n, 14).addScaledVector(PF.east, 8);
  const fill = C1.clone().addScaledVector(PF.north, -6).addScaledVector(PF.n, 2).addScaledVector(PF.east, -3);
  return (
    <GlobeStage cam={cam} focus={rise > 0.3 ? C.toArray() as [number, number, number] : undefined} range={rise > 0.3 ? 5 : 30} bokeh={lerp(0.6, 1.6, rise)} light={key.toArray() as [number, number, number]} keyI={lerp(2.4, 1.2, back)}>
      <Highlight camDist={camDist(cam)} id="france" polys={FRANCE} color={BRAND.orange} op={P(t, 62.95, 63.3)} draw={P(t, 63.0, 64.0, 'power1.inOut')} lift={0.5 * P(t, 63.0, 63.8)} />
      <CityDot lat={PARIS[0]} lon={PARIS[1]} op={P(t, 63.3, 63.7, 'back.out(2)') * (1 - rise * 0.7)} pulse={0.5} />
      <pointLight position={fill.toArray()} intensity={8 * rise * (1 - 0.7 * back)} distance={30} decay={2} color="#fff3e2" />
      {rise > 0.005 && (
        <group position={C.toArray()} quaternion={clockQ} scale={CS * lerp(0.2, 1, rise)}>
          <Watch t={t} ticks={ticks} enamel={1 - back} numerals10={P(t, 66.1, 66.7) * (1 - back)} brass={1 - back} dialCol="#18294a"
            secAng={lerp(sec, ((t + 41) / 60) * TAU, back)} minAng={lerp(mn, (10.2 / 60) * TAU, back)} hrAng={lerp(hr, (1.85 / 12) * TAU, back)} />
        </group>
      )}
    </GlobeStage>
  );
};

export const SIXTY_SCENES = [S1Watch, S2Map, S3Tokens, S4Hands, S5Sky, S6Glass, S7Tens, S8France];
export {FINGERS, LAND_H, Arc, arcPoint, GLOW_O, Inst};
