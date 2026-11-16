import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground, CamRig, Post, useLabel} from '../../three/common';
import {BRAND, FPS, H, P, W, clamp, lerp, rng, shake} from '../../lib/anim';
import {ThermosEnv} from '../thermos/world';
import {Cup, Motes, Steam, Thermos, WoodTable} from '../thermos/parts';
import {C, CUBE_FRONT, DataCube, Laptop, Library, Pages, PointSphere, Pulses, SCREEN_Z, Slot, Tile, makeNet, makePages, useChatTex, useScreenTexture} from './parts';

export const T_END = 76.0;
export const CHAT_FRAMES = Math.round(T_END * FPS);

/* ================= الكاميرا: spline ناعم + زمن ناعم (بدون وقفات مفاجئة) ================= */
type V3 = [number, number, number];
type Key = {t: number; p: V3; q: V3; fov?: number; roll?: number};

const orbit = (tau: number) => {
  const a = -0.3 + 0.035 * tau, R = 52;
  return {p: [R * Math.sin(a), 11 + 0.5 * Math.sin(tau * 0.45), R * Math.cos(a)] as V3, q: [0, 4.8, -3] as V3, fov: 30, roll: 0};
};

const KEYS: Key[] = [
  {t: 2.6, ...orbit(2.6)},
  {t: 3.7, p: [0.6, 6.6, 9], q: [0, 5.1, -5.5], fov: 32},
  {t: 4.55, p: [0, 5.2, -7.5], q: [0, 6.2, -40], fov: 34},
  {t: 7.4, p: [1.2, 8.0, -30], q: [-0.5, 9, -75], fov: 34},
  {t: 10.4, p: [-1.0, 9.5, -62], q: [0.5, 9.5, -110], fov: 33},
  {t: 13.1, p: [0, 10, -112], q: [0, 10.5, -160], fov: 32},
  {t: 14.9, p: [0, 10.8, -141], q: [0, 11, -160], fov: 31},
  {t: 17.2, p: [0, 11, -143.6], q: [0, 11, -160], fov: 30},
  {t: 19.8, p: [0.9, 11.2, -144.3], q: [0, 10.9, -160], fov: 30},
  {t: 22.6, p: [-3.2, 13.4, -147], q: [0, 10, -166], fov: 32},
  {t: 25.6, p: [3.4, 8.6, -155.5], q: [-1, 10.5, -170], fov: 33},
  {t: 28.9, p: [0, 11.0, -143.4], q: [0, 10.6, -160], fov: 30},
  {t: 33.0, p: [0.4, 9.8, -143.4], q: [0, 9.3, -160], fov: 30},
  {t: 36.6, p: [-0.5, 10.4, -143.4], q: [0, 10.2, -160], fov: 30},
  {t: 40.3, p: [1.6, 12.2, -146.5], q: [0, 10.2, -164], fov: 31},
  {t: 44.2, p: [-2.4, 8.8, -143.5], q: [0, 10, -166], fov: 33},
  {t: 48.4, p: [0, 10.5, -139], q: [0, 10, -160], fov: 32},
  {t: 52.6, p: [0, 12, -78], q: [0, 10.5, -160], fov: 30},
  {t: 55.6, p: [1.4, 12.2, -106], q: [0, 12.2, -122], fov: 30},
  {t: 59.0, p: [0, 12, -88], q: [0, 11.8, -140], fov: 30},
  {t: 62.4, p: [0, 12.6, -100], q: [0, 12.6, -118], fov: 30},
  {t: 65.6, p: [-0.6, 11.5, -84], q: [0, 10.5, -160], fov: 30},
  {t: 68.6, p: [0, 8, -42], q: [0, 7, -100], fov: 33},
  {t: 70.6, p: [0, 5.6, 4], q: [0, 5.1, -5.5], fov: 32},
  {t: 72.6, ...orbit(72.6 - T_END)},
];

/** Fritsch–Carlson: interpolation ناعمة ورتيبة (بدون overshoot) */
const monotone = (xs: number[], ys: number[]) => {
  const n = xs.length;
  const d = xs.slice(0, -1).map((x, k) => (ys[k + 1] - ys[k]) / (xs[k + 1] - x));
  const m = ys.map((_, k) => (k === 0 ? d[0] : k === n - 1 ? d[n - 2] : d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2));
  for (let k = 0; k < n - 1; k++) {
    if (d[k] === 0) { m[k] = 0; m[k + 1] = 0; continue; }
    const a = m[k] / d[k], b = m[k + 1] / d[k], s = a * a + b * b;
    if (s > 9) { const tau = 3 / Math.sqrt(s); m[k] = tau * a * d[k]; m[k + 1] = tau * b * d[k]; }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let k = 0;
    while (xs[k + 1] < x) k++;
    const h = xs[k + 1] - xs[k], u = (x - xs[k]) / h;
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
    return h00 * ys[k] + h10 * h * m[k] + h01 * ys[k + 1] + h11 * h * m[k + 1];
  };
};
const TS = KEYS.map((k) => k.t);
const uOf = monotone(TS, KEYS.map((_, i) => i / (KEYS.length - 1)));
const fovOf = monotone(TS, KEYS.map((k) => k.fov ?? 30));
const rollOf = monotone(TS, KEYS.map((k) => k.roll ?? 0));
const PC = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.p)), false, 'centripetal');
const QC = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.q)), false, 'centripetal');

export const camAt = (t: number) => {
  const u = uOf(t);
  const p = PC.getPoint(u), q = QC.getPoint(u);
  const a = orbit(t), b = orbit(t - T_END);
  const wA = P(t, 1.6, 3.0, 'sine.inOut'), wB = P(t, 71.6, 74.2, 'sine.inOut');
  const mix = (o1: number, sp: number, o2: number) => lerp(lerp(o1, sp, wA), o2, wB);
  return {
    x: mix(a.p[0], p.x, b.p[0]), y: mix(a.p[1], p.y, b.p[1]), z: mix(a.p[2], p.z, b.p[2]),
    tx: mix(a.q[0], q.x, b.q[0]), ty: mix(a.q[1], q.y, b.q[1]), tz: mix(a.q[2], q.z, b.q[2]),
    fov: mix(30, fovOf(t), 30), roll: mix(0, rollOf(t), 0),
  };
};

/* ================= مشهد الكروت جوا المكعب ================= */
const RX = 1.12, Y1 = 11.65, Y2 = 10.45, SZ = C[2];
type TileState = {x: number; y: number; z: number; op: number; s: number; rz: number; glow: number; edge: string};
const ease = (x: number) => x * x * (3 - 2 * x);

const Placed: React.FC<{st: TileState; text: string; w?: number; size?: number}> = ({st, text, w = 2.0, size}) => (
  <group position={[st.x, st.y, st.z]} rotation={[0, 0, st.rz]} scale={st.s}>
    <Tile text={text} w={w} op={st.op} glowK={st.glow} edge={st.edge} size={size} />
  </group>
);

const intoNet = (st: TileState, t: number, a: number, node: THREE.Vector3): TileState => {
  const k = ease(clamp((t - a) / 1.3));
  return {...st, x: lerp(st.x, node.x, k), y: lerp(st.y, node.y, k), z: lerp(st.z, node.z, k), s: st.s * (1 - 0.8 * k), op: st.op * (1 - k)};
};

const Words: React.FC<{t: number; nodes: THREE.Vector3[]}> = ({t, nodes}) => {
  const base = (x: number, y: number, extra: Partial<TileState> = {}): TileState => ({x, y, z: SZ, op: 1, s: 1, rz: 0, glow: 0, edge: BRAND.cyan, ...extra});
  // ---- 1) الجملة بتنقرا، بتتقطّع، وبتنقسم (14.6 → 21.6)
  const app = ease(clamp((t - 14.7) / 0.8));
  const cut = ease(clamp((t - 16.1) / 0.7));
  const sp = lerp(1.0, 1.28, cut);
  const wob = (k: number) => cut * (1 - clamp((t - 17.4) / 1.5)) * 0.06 * Math.sin(t * 7 + k);
  const split = ease(clamp((t - 18.6) / 0.6));
  const readGlow = (i: number) => clamp(1 - Math.abs(t - (15.0 + i * 0.25)) / 0.35);
  let w1 = base(sp, Y1 + cut * 0.08, {op: app, rz: wob(1), glow: readGlow(0)});
  let w2 = base(-sp, Y1 - cut * 0.04, {op: app, rz: wob(2), glow: readGlow(1)});
  let w3 = base(sp, Y2 + cut * 0.05, {op: app, rz: wob(3), glow: readGlow(2)});
  let w4 = base(-sp, Y2 - cut * 0.06, {op: app * (1 - split), rz: wob(4), glow: readGlow(3)});
  let p1 = base(-sp + lerp(0, 0.78, split), Y2, {op: app * split, edge: BRAND.orange, glow: split * (1 - clamp((t - 19.6) / 0.6))});
  let p2 = base(-sp - lerp(0, 0.7, split), Y2 - 0.02, {op: app * split, edge: BRAND.orange, glow: split * (1 - clamp((t - 19.6) / 0.6))});
  w1 = intoNet(w1, t, 20.3, nodes[3]); w2 = intoNet(w2, t, 20.45, nodes[11]); w3 = intoNet(w3, t, 20.6, nodes[25]);
  w4 = intoNet(w4, t, 20.6, nodes[40]); p1 = intoNet(p1, t, 20.75, nodes[57]); p2 = intoNet(p2, t, 20.85, nodes[70]);
  const show1 = t > 14.5 && t < 22.2;

  // ---- 2) اللعبة (28.6 → 42)
  const back = (a: number, node: THREE.Vector3, x: number, y: number): TileState => {
    const k = ease(clamp((t - a) / 1.1));
    const st = base(lerp(node.x, x, k), lerp(node.y, y, k), {z: lerp(node.z, SZ, k), op: k, s: lerp(0.2, 1, k)});
    return intoNet(st, t, 41.0 + (a - 28.6), node);
  };
  const g1 = back(28.6, nodes[3], RX, Y1), g2 = back(28.85, nodes[11], -RX, Y1), g3 = back(29.1, nodes[25], RX, Y2);
  const slotOp = ease(clamp((t - 30.4) / 0.4)) * (1 - ease(clamp((t - 35.4) / 0.3))) + ease(clamp((t - 38.2) / 0.2)) * (1 - ease(clamp((t - 38.5) / 0.2)));
  // المرشحين
  const rise = (i: number) => ease(clamp((t - 31.1 - i * 0.22) / 0.8));
  const candY = [Y2 - 1.3, Y2 - 2.4, Y2 - 3.5];
  const sink = ease(clamp((t - 35.7) / 0.7));
  // الشمس: تطلع، تفوت بالخانة (35.5)، تطلع لبرا (38.3)، ترجع (39.6)
  const inSlot = ease(clamp((t - 35.25) / 0.55));
  const outL = ease(clamp((t - 38.25) / 0.45)), backIn = ease(clamp((t - 39.6) / 0.6));
  const sunX = lerp(-RX, -RX, inSlot) + lerp(0, -2.9, outL * (1 - backIn));
  const sunY = lerp(lerp(Y2 - 4.5, candY[0], rise(0)), Y2, inSlot);
  const sunGlow = clamp(1 - Math.abs(t - 35.7) / 0.6) + 0.35 * inSlot * (1 - outL) + 0.35 * backIn;
  let sun = base(sunX, sunY, {op: rise(0) * (1 - 0.9 * outL * (1 - backIn)), edge: BRAND.orange, glow: sunGlow});
  // القمر: مرشح تاني، بعدين بيفوت غلط (38.4)، بيحمرّ (38.9)، وبيوقع (39.3)
  const moonIn = ease(clamp((t - 38.35) / 0.45));
  const red = ease(clamp((t - 38.85) / 0.25));
  const drop = ease(clamp((t - 39.3) / 0.7));
  let moon = base(-RX, lerp(lerp(lerp(Y2 - 4.5, candY[1], rise(1)), Y2 - 5, sink), Y2, moonIn) - drop * 3.2,
    {op: (rise(1) * (1 - sink) + moonIn) * (1 - drop), edge: red > 0.5 ? BRAND.red : BRAND.cyan, glow: red * (1 - drop)});
  let self = base(-RX, lerp(lerp(Y2 - 4.5, candY[2], rise(2)), Y2 - 5, sink), {op: rise(2) * (1 - sink)});
  sun = intoNet(sun, t, 41.4, nodes[57]); moon = intoNet(moon, t, 41.4, nodes[80]); self = intoNet(self, t, 41.4, nodes[90]);
  const show2 = t > 28.4 && t < 42.8;
  // بارات الاحتمال جنب المرشحين
  const bars = [0.95, 0.38, 0.14];
  const barOp = ease(clamp((t - 31.6) / 0.6)) * (1 - sink);

  return (
    <>
      {show1 && (
        <>
          <Placed st={w1} text="الأرض" /><Placed st={w2} text="تدور" /><Placed st={w3} text="حول" /><Placed st={w4} text="الشمس" />
          <Placed st={p1} text="ال" w={0.9} /><Placed st={p2} text="شمس" w={1.3} />
        </>
      )}
      {show2 && (
        <>
          <Placed st={g1} text="الأرض" /><Placed st={g2} text="تدور" /><Placed st={g3} text="حول" />
          <group position={[-RX, Y2, SZ]}><Slot op={slotOp} t={t} /></group>
          <Placed st={sun} text="الشمس" /><Placed st={moon} text="القمر" /><Placed st={self} text="نفسها" />
          {barOp > 0.01 && bars.map((b, i) => (
            <mesh key={i} position={[-RX + 1.18 + b * 0.75, candY[i], SZ]}>
              <boxGeometry args={[b * 1.5, 0.16, 0.08]} />
              <meshBasicMaterial color={i === 0 ? BRAND.orange : '#8fa3c2'} transparent opacity={barOp * (i === 0 ? 1 : 0.7)} toneMapped={false} />
            </mesh>
          ))}
        </>
      )}
    </>
  );
};

/* ================= الشبكة ================= */
const NetView: React.FC<{t: number; net: ReturnType<typeof makeNet>}> = ({t, net}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({M: new THREE.Matrix4(), C: new THREE.Color(), a: new THREE.Color(BRAND.cyan), b: new THREE.Color('#ffffff'), o: new THREE.Color(BRAND.orange)}), []);
  const grow = (i: number) => ease(clamp((t - 20.5 - (net.nodes[i].distanceTo(new THREE.Vector3(...C)) / 9) * 1.2) / 0.7));
  const fade = 1 - ease(clamp((t - 48.6) / 1.8));
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    net.nodes.forEach((n, i) => {
      const g = grow(i) * fade;
      // موجة "تتعدّل الأرقام" + لمعان العاصفة
      const wave = clamp(1 - Math.abs(t - (39.3 + (n.y - 2) / 16 * 1.3)) / 0.35);
      const tw = t > 41.5 && t < 48.6 ? 0.5 + 0.5 * Math.sin(t * 5 + i * 1.7) : 0;
      const s = g * (1 + 0.6 * wave);
      tmp.M.makeScale(Math.max(0.0001, s), Math.max(0.0001, s), Math.max(0.0001, s)).setPosition(n);
      m.setMatrixAt(i, tmp.M);
      m.setColorAt(i, tmp.C.copy(tmp.a).lerp(tmp.b, 0.3 * tw).lerp(tmp.o, wave));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  const lines = ease(clamp((t - 23.1) / 1.2)) * fade;
  const measure = clamp((t - 24.6) / 0.5) * (1 - clamp((t - 27.6) / 0.6));
  const adjust = clamp((t - 39.2) / 0.4) * (1 - clamp((t - 40.8) / 0.5));
  const storm = clamp((t - 41.3) / 0.6) * (1 - clamp((t - 48.2) / 0.8));
  if (t < 20.3 || t > 50.6) return null;
  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, net.nodes.length]} frustumCulled={false}>
        <sphereGeometry args={[0.12, 12, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <lineSegments geometry={net.geo}>
        <lineBasicMaterial color={BRAND.cyan} transparent opacity={lines * (0.22 + 0.25 * measure + 0.15 * storm)} toneMapped={false} depthWrite={false} />
      </lineSegments>
      <Pulses net={net} t={t} op={Math.max(measure, adjust * 0.8, storm)} n={70} speed={storm > 0.1 ? 1.6 : 0.9} />
    </>
  );
};

/** "مو مرة ولا مليون مرة": سيل قطع صغيرة داخل وطالع من الشبكة (دوري) */
const Storm: React.FC<{t: number}> = ({t}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 700;
  const ps = useMemo(() => {
    const r = rng(41);
    return Array.from({length: N}, () => {
      const v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
      return {dir: v, ph: r(), sp: 0.5 + r() * 0.8, c: r() < 0.6 ? '#ffffff' : r() < 0.8 ? BRAND.cyan : BRAND.orange, rot: r() * 6.28};
    });
  }, []);
  const tmp = useMemo(() => ({M: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(), P: new THREE.Vector3(), S: new THREE.Vector3(), C: new THREE.Color()}), []);
  const op = ease(clamp((t - 41.2) / 0.8)) * (1 - ease(clamp((t - 48.0) / 1.0)));
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    ps.forEach((p, i) => {
      const u = ((t * p.sp * 0.9 + p.ph) % 1 + 1) % 1;
      const inward = i % 2 === 0;
      const rad = inward ? lerp(26, 1.5, u) : lerp(1.5, 26, u);
      tmp.P.copy(p.dir).multiplyScalar(rad).add(new THREE.Vector3(...C));
      tmp.E.set(p.rot + t, p.rot * 2 + t * 0.7, 0);
      tmp.Q.setFromEuler(tmp.E);
      const s = op * Math.sin(u * Math.PI);
      tmp.S.set(0.32 * s, 0.18 * s, 0.03);
      tmp.M.compose(tmp.P, tmp.Q, tmp.S);
      m.setMatrixAt(i, tmp.M);
      m.setColorAt(i, tmp.C.set(p.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  if (op < 0.01) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
};

/* ================= السر الأكبر: يكمّل بدل ما يجاوب، ناس (بدون بشر)، ترتيب ================= */
const CheckMark: React.FC<{ok: boolean; op: number}> = ({ok, op}) => {
  const tex = useLabel(ok ? '✓' : '✕', {size: 150, color: ok ? '#3ddc84' : BRAND.red, weight: 900, w: 200, h: 200});
  if (op < 0.01) return null;
  return (
    <mesh><planeGeometry args={[0.8, 0.8]} /><meshBasicMaterial map={tex} transparent opacity={op} toneMapped={false} depthWrite={false} /></mesh>
  );
};

const ChatPanel: React.FC<{seed: number; op: number}> = ({seed, op}) => {
  const tex = useChatTex(seed);
  if (op < 0.01) return null;
  return (
    <mesh><planeGeometry args={[2.1, 1.44]} /><meshBasicMaterial map={tex} transparent opacity={op} toneMapped={false} depthWrite={false} /></mesh>
  );
};

const Secret: React.FC<{t: number}> = ({t}) => {
  const qz = -122;
  const qOp = ease(clamp((t - 54.9) / 0.6)) * (1 - ease(clamp((t - 58.0) / 0.7)));
  const cIn = ease(clamp((t - 56.0) / 0.8));
  const cRed = ease(clamp((t - 57.15) / 0.3));
  // نوافذ الدردشة
  const panels = useMemo(() => Array.from({length: 14}, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    return {a, z: -127 - (i % 3) * 2.5, seed: 100 + i};
  }), []);
  const rOp = ease(clamp((t - 61.6) / 0.6));
  const good = ease(clamp((t - 63.0) / 0.5)), bad = ease(clamp((t - 64.0) / 0.5));
  const gone = ease(clamp((t - 65.3) / 1.0));
  return (
    <>
      {qOp > 0.01 && (
        <>
          <group position={[0, 13.2, qz]}><Tile text="وش عاصمة اليابان؟" w={3.9} h={0.95} size={86} op={qOp} /></group>
          <group position={[0, lerp(10, 11.9, cIn), lerp(-140, qz, cIn)]} scale={lerp(0.5, 1, cIn)}>
            <Tile text="وش عاصمة الصين؟" w={3.9} h={0.95} size={86} op={qOp * cIn} edge={cRed > 0.5 ? BRAND.red : BRAND.orange} glowK={cRed * 0.6} />
          </group>
        </>
      )}
      {t > 58.2 && t < 62.4 && panels.map((p, i) => {
        const app = ease(clamp((t - 58.4 - i * 0.08) / 0.5));
        const fly = ease(clamp((t - 60.7 - (i % 5) * 0.12) / 1.1));
        const a = p.a + (t - 58.4) * 0.12;
        const x = Math.cos(a) * 3.7, y = 12 + Math.sin(a) * 7.2;
        return (
          <group key={i} position={[lerp(x, C[0], fly), lerp(y, C[1], fly), lerp(p.z, C[2], fly)]} scale={lerp(0.6, 1, app) * (1 - 0.9 * fly)} rotation={[0, 0, Math.sin(a) * 0.08]}>
            <ChatPanel seed={p.seed} op={app * (1 - fly)} />
          </group>
        );
      })}
      {t > 61.4 && t < 66.6 && (
        <>
          <group position={[0, lerp(13.6, 14.6, good) , lerp(-118, -150, gone)]} scale={1 - 0.7 * gone}>
            <Tile text="طوكيو." w={3.4} h={0.95} size={90} op={rOp * (1 - gone)} edge={good > 0.5 ? '#3ddc84' : BRAND.cyan} glowK={good * 0.7} />
            <group position={[2.15, 0, 0.1]}><CheckMark ok op={good * (1 - gone)} /></group>
          </group>
          <group position={[0, 11.4 - bad * 2.6, -118]}>
            <Tile text="وش عاصمة الصين؟" w={3.4} h={0.95} size={80} op={rOp * (1 - ease(clamp((t - 64.6) / 0.6)))} edge={bad > 0.5 ? BRAND.red : BRAND.cyan} glowK={bad * 0.5} />
            <group position={[2.15, 0, 0.1]}><CheckMark ok={false} op={bad * (1 - ease(clamp((t - 64.6) / 0.6)))} /></group>
          </group>
        </>
      )}
    </>
  );
};

/* ================= العالم ================= */
export const ChatWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cam = camAt(t);
  const sh = shake(t, [[16.1, 6], [21.4, 5], [35.5, 7], [38.9, 9], [50.1, 8], [63.0, 5]]);
  // بوابة الشاشة: توهج ناعم وقت الدخول والطلعة
  const portalIn = clamp(1 - Math.abs(t - 4.2) / 0.4);
  const portalOut = clamp(1 - Math.abs(t - 70.25) / 0.4);
  const tex = useScreenTexture(t, Math.max(portalIn, portalOut) * 0.55);
  const inside = cam.z < SCREEN_Z - 0.3; // الكاميرا ورا الشاشة
  const libOn = inside && (t < 15.8 || t > 66.0);
  const libGrow = (z: number) => (t < 66 ? 1 : ease(clamp((t - 67.7 - ((z + 134) / 122) * 1.2) / 0.8)));
  const cubeOp = (t > 4.0 && t < 70.4 ? 1 : 0) * (1 - ease(clamp((t - 48.6) / 1.6)));
  const cubePortal = clamp(1 - Math.abs(t - 14.85) / 0.55);
  const sphere = ease(clamp((t - 48.8) / 1.8)) * (1 - ease(clamp((t - 68.5) / 1.0)));
  const sphereScale = lerp(0.35, 1, P(t, 48.8, 53.0, 'power2.out')) * (1 + 0.03 * Math.sin(t * 1.3));
  const warm = 0.55 * P(t, 65.3, 67.2);
  const net = useMemo(() => makeNet([C[0], C[1], C[2] - 3], 260, 8.6), []);
  const pages = useMemo(() => makePages(), []);
  const desk = t < 15.8 || t > 67.6;
  const ring = clamp((t - 67.4) / 1.4);
  const ca = (() => { const q = t - 38.9; return q > 0 && q < 0.5 ? 0.004 * Math.exp(-q * 6) : 0; })();
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[90, 340]} />
        <CamRig cam={cam} sx={sh.x} sy={sh.y} offsetY={200} />
        <ThermosEnv />
        <ambientLight intensity={0.34} color="#9db4d6" />
        <directionalLight position={[22, 40, 30]} intensity={2.8} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
          shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={22} shadow-camera-bottom={-22} shadow-camera-near={5} shadow-camera-far={120} />
        <directionalLight position={[-40, 18, -20]} intensity={0.8} color="#5ad1ff" />
        {libOn && [-30, -70, -110].map((z) => <pointLight key={z} position={[0, 20, z]} intensity={260} distance={60} decay={2} color="#ffd2a0" />)}
        <pointLight position={[C[0], C[1] + 2, C[2] + 8]} intensity={(t > 14 && t < 50 ? 1 : 0) * 120} distance={30} decay={2} color={BRAND.cyan} />

        {desk && <WoodTable />}
        <Laptop tex={tex} />
        {desk && (
          <>
            <group position={[-12.5, 0, 3]}>
              <Cup />
              <group position={[0, 3.3, 0]}><Steam t={t} period={T_END} n={16} seed={9} r={1.2} rise={7} op={0.2} size={2.8} cycles={16} /></group>
            </group>
            <group position={[13.5, 0, -9]} scale={0.55}><Thermos open={0} lid={0} /></group>
          </>
        )}
        {libOn && <Library grow={libGrow} />}
        {t > 4.0 && t < 14.6 && <Pages t={t} specs={pages} target={[0, 10.5, CUBE_FRONT]} />}
        <DataCube t={t} op={cubeOp} portal={cubePortal} />
        <Words t={t} nodes={net.nodes} />
        <NetView t={t} net={net} />
        <Storm t={t} />
        <PointSphere op={sphere * 0.95} scale={sphereScale} warm={warm} rot={t * 0.05} />
        {ring > 0 && ring < 1 && (
          <mesh position={C} rotation={[0, 0, 0]} scale={13.5 + ring * 10}>
            <ringGeometry args={[0.97, 1, 96]} />
            <meshBasicMaterial color={BRAND.orange} transparent opacity={(1 - ring) * 0.55} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        )}
        <Secret t={t} />
        <Motes t={t} period={T_END} n={70} box={[40, 26, 50]} center={[0, 0, -10]} size={0.07} op={desk ? 0.4 : 0} />
        <Motes t={t} period={T_END} n={90} box={[14, 24, 120]} center={[0, 0, -70]} size={0.06} op={libOn ? 0.5 : 0} />

        <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={6} bokeh={lerp(1.6, 2.6, clamp((-cam.z - 6) / 20))} bloom={0.95} bloomThreshold={0.8} aberration={ca} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
