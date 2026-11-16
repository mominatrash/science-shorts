import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {BrandBackground} from '../../three/common';
import {BRAND, FPS, H, P, W, clamp, ease, lerp, shake} from '../../lib/anim';
import {Motes} from '../thermos/parts';
import {PIN_REST, PZ, RIGHT, WRONG, cutY, pinFoot} from './geo';
import {Door, Key, LockCylinder, LockState, PinState, useMetal} from './parts';
import {KeyLight, LockEnv, Rig} from './rig';
import {LockPost} from './post';
import {GY, HeroHouse, OX, Stars, TOWN, Town, doorPos} from './town';
import {Beams, KeyWall, Sparks, arrival, makeFlights, makeWall} from './keys';

/** طول الحلقة — آخر فريم = أول فريم */
export const T_END = 56.5;
export const LOCK_FRAMES = Math.round(T_END * FPS);

/* ================= أماكن ================= */
/** مكان عرض القفل المفكّك (قدام الباب) */
export const PL: [number, number, number] = [-260, 230, 320];
const INNER: [number, number, number] = [0, -4.75, 15];
/** من إحداثيات القفل المحلية (وهو معروض) للعالم */
export const pw = (lx: number, ly: number, lz: number): [number, number, number] => [PL[0] - (lz + INNER[2]), PL[1] + ly + INNER[1], PL[2] + lx];
const v3 = (a: [number, number, number]) => new THREE.Vector3(...a);
/** المفتاح البطل بعد ما يطلع (كتفه) */
export const HERO = v3(pw(0, 0, 40));

/* ================= الكاميرا ================= */
type V3 = [number, number, number];
type Key = {t: number; p: V3; q: V3; fov?: number; roll?: number};

const orbit = (tau: number) => {
  const a = 0.78 + 0.03 * tau, R = 150;
  return {p: [R * Math.sin(a), 24 + 3 * Math.sin(tau * 0.5), R * Math.cos(a) + 14] as V3, q: [-4, 2, 16] as V3, fov: 30, roll: 0};
};
const off = (base: V3, d: V3): V3 => [base[0] + d[0], base[1] + d[1], base[2] + d[2]];

const KEYS: Key[] = [
  {t: 2.3, ...orbit(2.3)},
  {t: 3.0, p: [88, 118, 422], q: [-62, 58, 162], fov: 30},
  {t: 3.8, p: pw(150, 38, 30), q: pw(0, 6, -13), fov: 30},
  {t: 5.1, p: pw(128, -18, 22), q: pw(0, 1, -13), fov: 30},
  {t: 6.7, p: pw(132, 30, -45), q: pw(0, 5, -14), fov: 30},
  {t: 8.3, p: pw(112, 52, -30), q: pw(0, 9, -13), fov: 30},
  {t: 10.6, p: pw(98, 34, 18), q: pw(0, 9, -13), fov: 30},
  {t: 12.6, p: pw(66, 18, 14), q: pw(0, 7.5, -12), fov: 30},
  {t: 14.2, p: pw(48, 9, -26), q: pw(0, 7.5, -13.5), fov: 30, roll: 0.02},
  {t: 16.0, p: pw(52, 3, 6), q: pw(0, 6.5, -11), fov: 30, roll: -0.02},
  {t: 17.7, p: pw(150, 26, 32), q: pw(0, 2, 4), fov: 30},
  {t: 19.0, p: pw(160, 18, 30), q: pw(0, 1, 0), fov: 30},
  {t: 20.4, p: pw(128, 34, -18), q: pw(0, 4, -9), fov: 30},
  {t: 22.3, p: pw(88, 16, -34), q: pw(0, 5.5, -13), fov: 30},
  {t: 23.6, p: pw(108, -6, -4), q: pw(0, 3.5, -12), fov: 30},
  {t: 24.9, p: pw(160, 30, 40), q: pw(0, 2, 6), fov: 30},
  {t: 26.4, p: pw(130, 30, -30), q: pw(0, 3.5, -8), fov: 30},
  {t: 28.0, p: pw(84, 14, -36), q: pw(0, 6, -13), fov: 30},
  {t: 29.6, p: pw(104, -10, 16), q: pw(0, 3, -12), fov: 30},
  {t: 30.6, p: pw(92, -18, 24), q: pw(0, 2, -12), fov: 30},
  {t: 31.6, p: [-440, 370, 570], q: [-238, 202, 302], fov: 30},
  {t: 32.8, p: pw(110, 26, 24), q: pw(0, 4.5, -13), fov: 30},
  {t: 35.0, p: pw(82, -8, -30), q: pw(0, 2.5, -13), fov: 30},
  {t: 36.8, p: pw(110, 22, 52), q: pw(0, -0.5, 30), fov: 30},
  {t: 38.6, p: pw(480, 46, 40), q: pw(0, -24, 24), fov: 30},
  {t: 40.2, p: pw(330, 60, 60), q: pw(0, 0, 30), fov: 30},
  {t: 42.4, p: [-200, 1250, 4800], q: [-260, 950, 320], fov: 30},
  {t: 44.4, p: [0, 1900, 10700], q: [-200, 1250, 320], fov: 30},
  {t: 46.3, p: [6000, 60000, 150000], q: [0, -1000, -60000], fov: 30},
  {t: 48.6, p: [-12000, 230000, 330000], q: [0, -1000, -140000], fov: 32},
  {t: 50.3, p: [-4000, 90000, 140000], q: [0, -1000, -30000], fov: 31},
  {t: 51.9, p: [1500, 6500, 16000], q: [-300, 200, 0], fov: 30},
  {t: 53.2, p: [180, 160, 900], q: [-10, 10, 40], fov: 30},
  {t: 54.6, ...orbit(54.6 - T_END)},
];

/** Fritsch–Carlson monotone */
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

/*
 * المسافات بالكاميرا بتتغير من 50 ملم لـ400 متر — الإنترپوليشن بالمسافة الخطية
 * بيعطي حركة مجنونة. فمنمشي على log: موقع = هدف + اتجاه × بُعد (log-interp للبعد).
 */
const TS = KEYS.map((k) => k.t);
const tgt = (k: Key) => new THREE.Vector3(...k.q);
const dirs = KEYS.map((k) => new THREE.Vector3(...k.p).sub(tgt(k)));
const QX = monotone(TS, KEYS.map((k) => k.q[0])), QY = monotone(TS, KEYS.map((k) => k.q[1])), QZ = monotone(TS, KEYS.map((k) => k.q[2]));
const LD = monotone(TS, dirs.map((d) => Math.log(d.length())));
const DX = monotone(TS, dirs.map((d) => d.clone().normalize().x)), DY = monotone(TS, dirs.map((d) => d.clone().normalize().y)), DZ = monotone(TS, dirs.map((d) => d.clone().normalize().z));
const fovOf = monotone(TS, KEYS.map((k) => k.fov ?? 30));
const rollOf = monotone(TS, KEYS.map((k) => k.roll ?? 0));
/** الهدف نفسه بيتحرك بمقياس كبير — منعمله log-blend كمان بين الهدفين القريبين */
const tgtAt = (t: number) => {
  // نستعمل monotone عادي، بس منبطّئ التغيّر الكبير بالـ log للبعد
  return new THREE.Vector3(QX(t), QY(t), QZ(t));
};

/** مركز جسم القفل بالعالم (لتتبّع الكاميرا وقت التفكيك) */
const lockCenter = (t: number) => {
  const b = P(t, 2.4, 3.7, 'power3.inOut') * (1 - P(t, 38.4, 40.0, 'power2.inOut'));
  const a = new THREE.Vector3(0, 0, 0), m = new THREE.Vector3(-60, 60, 260), c = new THREE.Vector3(...PL);
  const pos = a.clone().multiplyScalar((1 - b) ** 2).add(m.clone().multiplyScalar(2 * b * (1 - b))).add(c.clone().multiplyScalar(b * b));
  const loc = new THREE.Vector3(INNER[0] * b, INNER[1] * b + 4.75, INNER[2] * b - 15).applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2 * b);
  return pos.add(loc);
};

export const camAt = (t: number) => {
  const q = tgtAt(t);
  const wL = P(t, 2.2, 2.6, 'sine.inOut') * (1 - P(t, 3.5, 3.95, 'sine.inOut'));
  if (wL > 0) q.lerp(lockCenter(t).add(new THREE.Vector3(0, 6, 0)), wL);
  const d = new THREE.Vector3(DX(t), DY(t), DZ(t)).normalize().multiplyScalar(Math.exp(LD(t)));
  const p = q.clone().add(d);
  const a = orbit(t), b = orbit(t - T_END);
  const wA = P(t, 1.5, 2.6, 'sine.inOut'), wB = P(t, 54.4, 55.6, 'sine.inOut');
  const mix = (o1: number, sp: number, o2: number) => lerp(lerp(o1, sp, wA), o2, wB);
  return {
    x: mix(a.p[0], p.x, b.p[0]), y: mix(a.p[1], p.y, b.p[1]), z: mix(a.p[2], p.z, b.p[2]),
    tx: mix(a.q[0], q.x, b.q[0]), ty: mix(a.q[1], q.y, b.q[1]), tz: mix(a.q[2], q.z, b.q[2]),
    fov: mix(30, fovOf(t), 30), roll: mix(0, rollOf(t), 0),
  };
};

/* ================= حالة القفل ================= */

const pulse = (t: number, a: number, b: number, c: number, d: number, e = 'power2.inOut') => P(t, a, b, e) * (1 - P(t, c, d, e));
const jitter = (t: number, t0: number, dur: number) => {
  const u = (t - t0) / dur;
  if (u <= 0 || u >= 1) return 0;
  return -0.045 * Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.sin(u * Math.PI * 9));
};

/** دوران الأسطوانة */
const plugRot = (t: number) =>
  -1.9 * pulse(t, 5.25, 5.95, 6.25, 6.95) + jitter(t, 16.3, 0.8) + jitter(t, 22.95, 1.0) - 1.3 * pulse(t, 29.95, 30.75, 31.9, 32.5, 'power3.inOut');

/** كتف المفتاح الغلط والصح (محلي) */
const zkWrong = (t: number) => (t < 18.6 ? lerp(75, 45, P(t, 17.9, 18.6, 'power2.out')) : t < 24 ? lerp(45, 0, P(t, 18.6, 19.9, 'sine.inOut')) : lerp(0, 90, P(t, 24.0, 24.8, 'power2.in')));
const zkRight = (t: number) => (t < 25.1 ? lerp(80, 45, P(t, 24.45, 25.1, 'power2.out')) : t < 35 ? lerp(45, 0, P(t, 25.1, 26.35, 'sine.inOut')) : lerp(0, 40, P(t, 35.7, 36.8, 'power2.inOut')));

const lockState = (t: number): {st: LockState; frontOff: [number, number, number]; frontOp: number} => {
  // الدبابيس: بتطير بالتفكيك (2.45)، وبترجع تنزل (7.0)، والسلك (8.7)، وبتنضغط لتحت (10.8)
  const boom = P(t, 2.45, 3.3, 'power2.in');
  const wrongOn = t > 17.85 && t < 24.85;
  const rightOn = t > 24.4 && t < 36.95;
  const cuts = wrongOn ? WRONG : rightOn ? RIGHT : null;
  const zk = wrongOn ? zkWrong(t) : rightOn ? zkRight(t) : 99;
  const pins: PinState[] = PZ.map((_, i) => {
    const td = 7.0 + i * 0.14;
    const drop = ease('bounce.out')(clamp((t - td) / 0.55));
    const high = 3.0 * (1 - ease('back.out(2.2)')(clamp((t - 10.75 - i * 0.07) / 0.4)));
    const exploded = t > 2.45 && t < 6.9;
    const before = t <= 2.45;
    const ts = 8.7 + i * 0.14;
    const spIn = ease('power3.out')(clamp((t - ts) / 0.5));
    let foot = pinFoot(cuts, zk, i, PIN_REST);
    let fly: [number, number, number] = [0, 0, 0];
    let op = 1, springOp = 1, springFly = 0;
    if (before) {
      // مركّب
    } else if (exploded || t < td - 0.02) {
      fly = [(i - 2) * 6 * boom, 85 * boom + 2, (i - 2) * 3 * boom];
      op = t < 3.35 ? 1 : 0;
      springOp = op;
    } else if (t < 13) {
      foot = PIN_REST + high + (1 - drop) * 42;
      springOp = t > ts - 0.02 ? 1 : 0;
      springFly = (1 - spIn) * 42;
    }
    const gap = 1.6 * pulse(t, 13.25, 13.6, 14.1, 14.5, 'power3.out');
    const ringW = pulse(t, 13.25, 13.5, 14.2, 14.5);
    const ringRed = pulse(t, 21.45, 21.85, 23.95, 24.2);
    const ringCyan = pulse(t, 26.65 + i * 0.2, 26.9 + i * 0.2, 29.85, 30.05);
    const ring = ringRed > 0.01 ? BRAND.red : ringCyan > 0.01 ? BRAND.cyan : '#ffffff';
    const ringOp = Math.max(ringW, ringRed, ringCyan);
    const glow = pulse(t, 32.7 + i * 0.32, 33.0 + i * 0.32, 35.5, 36.0);
    const block = pulse(t, 16.2, 16.5, 17.3, 17.8) + pulse(t, 22.9, 23.2, 23.9, 24.3);
    return {foot, gap, fly, op, springOp, springFly, ring, ringOp, glow, block};
  });
  const shear = P(t, 15.5, 15.9) * (1 - P(t, 35.6, 36.2)) * (1 + 0.8 * pulse(t, 28.3, 28.7, 29.6, 30.0));
  const plugGlow = pulse(t, 3.9, 4.3, 4.9, 5.4);
  const keyIn = wrongOn ? {cuts: WRONG, zk, gold: false} : rightOn ? {cuts: RIGHT, zk, gold: true} : null;
  // النص القدامي: بيطلع لفوق وقت التفكيك، وبيرجع وقت التركيب
  const out = P(t, 2.5, 3.35, 'power2.in') * (1 - P(t, 38.5, 39.7, 'power2.inOut'));
  const frontOff: [number, number, number] = [30 * out, 70 * out, 0];
  const frontOp = t > 3.4 && t < 38.45 ? 0 : 1;
  return {st: {open: 1, rot: plugRot(t), pins, shear, plugGlow, keyIn}, frontOff, frontOp};
};

/** وضع القفل: مركّب بالباب ↔ معروض قدامه */
const lockPose = (t: number) => {
  const b = P(t, 2.4, 3.7, 'power3.inOut') * (1 - P(t, 38.4, 40.0, 'power2.inOut'));
  const a = new THREE.Vector3(0, 0, 0), m = new THREE.Vector3(-60, 60, 260), c = v3(PL);
  const pos = new THREE.Vector3().copy(a).multiplyScalar((1 - b) ** 2).add(m.clone().multiplyScalar(2 * b * (1 - b))).add(c.clone().multiplyScalar(b * b));
  return {pos, rotY: -Math.PI / 2 * b, inner: INNER.map((v) => v * b) as [number, number, number]};
};

export const lockPoseOf = (t: number) => lockPose(t);

/** المفتاح الأول (الهوك) وآخره: من قدام القفل المركّب، ومن مكان البطل */
const hookKey = (t: number) => {
  const q0 = new THREE.Quaternion();
  const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0));
  if (t < 3.3) {
    const zk = 40 - 7 * P(t, 0.0, 2.3, 'sine.inOut') * (1 - P(t, 2.3, 2.9));
    const away = P(t, 2.45, 3.25, 'power2.in');
    const pos = new THREE.Vector3(-160 * away, 150 * away, zk + 40 * away);
    return {pos, q: q0.clone().slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.6, 0.8, 0.3)), away), on: true};
  }
  if (t > 36.9 && t < 53.0) return {pos: HERO.clone(), q: q1, on: true};
  if (t >= 53.0) {
    const k = P(t, 53.0, 55.2, 'power2.inOut');
    const pos = HERO.clone().lerp(new THREE.Vector3(0, 0, 40), k);
    pos.y += 30 * Math.sin(k * Math.PI);
    pos.z += 40 * Math.sin(k * Math.PI);
    const zk = 40 - 7 * P(t, T_END, T_END + 2.3, 'sine.inOut');
    pos.z += zk - 40;
    return {pos, q: q1.clone().slerp(q0, k), on: true};
  }
  return {pos: HERO.clone(), q: q1, on: false};
};

/** سلّم الأعماق على شفرة المفتاح البطل: 6 مستويات بس */
const Ladder: React.FC<{t: number}> = ({t}) => {
  const out = 1 - P(t, 39.2, 39.8);
  if (t < 36.0 || t > 39.9) return null;
  return (
    <group position={HERO} rotation={[0, -Math.PI / 2, 0]}>
      {[1, 2, 3, 4, 5, 6].map((d) => {
        const op = P(t, 36.1 + d * 0.11, 36.4 + d * 0.11) * out;
        const y = cutY(d);
        return (
          <group key={d}>
            <mesh position={[1.6, y, -13.5]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[29, 0.14]} />
              <meshBasicMaterial color={BRAND.cyan} transparent opacity={op * 0.85} toneMapped={false} depthWrite={false} />
            </mesh>
            <mesh position={[1.6, y, 2.6]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[0.32, 16]} />
              <meshBasicMaterial color={BRAND.cyan} transparent opacity={op} toneMapped={false} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
      {PZ.map((z, i) => {
        const on = P(t, 36.95 + i * 0.13, 37.2 + i * 0.13, 'back.out(2)') * out;
        return (
          <mesh key={i} position={[1.7, cutY(RIGHT[i]), z]} rotation={[0, Math.PI / 2, 0]} scale={0.4 + 0.6 * on}>
            <ringGeometry args={[0.5, 0.75, 24]} />
            <meshBasicMaterial color={BRAND.orange} transparent opacity={on} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================= العالم ================= */
export const LockWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cam = camAt(t);
  const m = useMetal();
  const sh = shake(t, [[16.35, 3], [23.0, 4], [29.95, 2.5], [10.8, 2.5]]);
  const L = lockState(t);
  const pose = lockPose(t);
  const hk = hookKey(t);
  const wall = useMemo(() => makeWall(HERO), []);
  const flights = useMemo(() => makeFlights(wall), [wall]);
  const keyAt = useMemo(() => arrival(flights), [flights]);
  // البيوت التوأم: من آخر الموجة (بعيدة وقريبة شوي عن بيتنا)
  const twins = useMemo(() => {
    const Hs = TOWN();
    const want: [number, number][] = [[-7, -5], [6, -9], [-12, 2], [10, 3], [3, -15], [-4, -19], [14, -6]];
    return want.map(([i, j]) => Hs.find((h) => h.i === i && h.j === j)!).filter(Boolean);
  }, []);
  const twinSet = useMemo(() => new Set(twins.map((h) => h.idx)), [twins]);
  const twinPts = useMemo(() => twins.map((h) => doorPos(h)), [twins]);
  const twinOn = pulse(t, 47.05, 47.6, 50.6, 51.6);
  const arcs = P(t, 47.4, 48.6, 'power2.out');
  const doorsOpen = P(t, 48.85, 49.4);
  const doorA = 0.22 * pulse(t, 5.75, 6.2, 6.5, 6.95) + 0.6 * pulse(t, 30.45, 31.4, 32.3, 33.1);
  const dist = Math.hypot(cam.x - cam.tx, cam.y - cam.ty, cam.z - cam.tz);
  const macro = dist < 2000;
  const far = clamp(Math.log10(dist / 300) / 2.5);
  const presented = pose.rotY < -0.01;
  const ca = (() => { const q = t - 23.0; return q > 0 && q < 0.4 ? 0.0025 * Math.exp(-q * 7) : 0; })();
  const heroDoor = useMemo(() => doorPos({x: OX, z: 0} as never), []);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground cols={['#24344d', '#131c2c', '#090d15']} />
        <Rig cam={cam} sx={sh.x} sy={sh.y} offsetY={200} fog={[lerp(5, 1.6, far), lerp(24, 7, far)]} fogColor="#101826" />
        <LockEnv />
        <ambientLight intensity={lerp(0.28, 0.5, far)} color="#9db4d6" />
        <KeyLight target={[cam.tx, cam.ty, cam.tz]} span={Math.max(60, dist * 0.7)} intensity={lerp(2.6, 0.7, far)} color={far > 0.5 ? '#b8cdf0' : '#ffe2c2'} />
        <directionalLight position={[400, 120, -200]} intensity={1.1} color={BRAND.cyan} />
        {/* ضو المدخل الدافي + ضو جوا البيت لما ينفتح الباب */}
        <pointLight position={[480, 900, 140]} intensity={macro ? 9e5 : 0} distance={4000} decay={2} color="#ffcf98" />
        <pointLight position={[-200, 300, -600]} intensity={doorA * 2.5e5} distance={3000} decay={2} color="#ffb46e" />

        {/* القفل */}
        <group position={pose.pos} rotation={[0, pose.rotY, 0]}>
          <group position={pose.inner}>
            <LockCylinder st={L.st} m={m} frontOff={L.frontOff} frontOp={L.frontOp} />
          </group>
        </group>
        {hk.on && (
          <group position={hk.pos} quaternion={hk.q}>
            <Key cuts={RIGHT} gold m={m} glint={pulse(t, 53.9, 54.3, 54.9, 55.4)} />
          </group>
        )}
        {/* الباب والبيت والحي */}
        <Door m={m} openA={doorA} hole={presented} />
        <HeroHouse interior={doorA * 2} />
        {/* الحي بس لما يبين (الماكرو ما بيشوفه، وبيتقّل كرت الشاشة) */}
        {t > 39.5 && t < 53.6 && <Town t={t} keyAt={keyAt} twin={twinSet} twinOn={twinOn} doorsOpen={doorsOpen} />}
        <KeyWall t={t} hero={HERO} wall={wall} />
        <Ladder t={t} />
        <Sparks t={t} flights={flights} />
        <Beams pts={twinPts} hero={heroDoor} op={twinOn} arcs={arcs} />
        <Stars op={P(t, 44.6, 46.0) * (1 - P(t, 50.8, 52.0))} />
        {macro && (
          <group position={PL}>
            <Motes t={t} period={T_END} n={70} box={[300, 200, 260]} center={[0, -90, -60]} size={0.35} op={0.45} />
          </group>
        )}

        <LockPost focus={[cam.tx, cam.ty, cam.tz]} focusRange={Math.max(8, dist * 0.18)} bokeh={lerp(2.2, 0.6, far)} bloom={0.85} bloomThreshold={0.85} aberration={ca} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export {cutY};
