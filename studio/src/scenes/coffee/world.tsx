import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame} from 'remotion';
import {BrandBackground} from '../../three/common';
import {LockPost} from '../lock/post';
import {ThermosEnv} from '../thermos/world';
import {Cup, Steam} from '../thermos/parts';
import {BRAND, FPS, H, P, W, clamp, ease, lerp} from '../../lib/anim';
import {ARAB, BRAZIL, CITY, CityK, ETHIOPIA, FINLAND, ITALY, R, TURKEY, UK, YEMEN, frameAt, ll, llv} from './geo';
import {Arc, CityDot, Globe, GlobeCam, Highlight, OnGlobe, upFor} from './globe';
import {BeanPile, CoffeeSack, CoffeeTree, HopBeans, WordCard, XMark} from './props';

export const T_END = 49.5;
const SACK_S = 0.26;
export const COFFEE_FRAMES = Math.round(T_END * FPS);

/* ================= الكاميرا ================= */
type Key = {t: number; la: number; lo: number; alt: number; tla: number; tlo: number; trad: number; fov: number};
const K = (t: number, la: number, lo: number, alt: number, tla: number, tlo: number, trad: number, fov = 31): Key => ({t, la, lo, alt, tla, tlo, trad, fov});

const KEYS: Key[] = [
  K(4.0, 4.6, 40.6, 0.95, 16.4, 44.6, R + 0.25, 30),
  K(5.3, 4, 24, 31, 29, 21, R * 0.3, 33),
  K(6.4, 5, 27, 31.5, 28, 23, R * 0.3, 33),
  K(7.6, 5, 43, 6.5, 15, 44, R, 31),
  K(8.8, 9.6, 43.4, 3.0, 15.4, 44.5, R + 0.1, 31),
  K(10.4, 10.6, 42.9, 2.4, 15.3, 44.6, R + 0.13, 30),
  K(11.6, 6, 41, 3.0, 10.5, 39.5, R, 31),
  K(13.0, 1.6, 37.4, 2.8, 7.8, 36.6, R + 0.3, 31),
  K(14.0, 1.2, 38.4, 3.4, 8.6, 37.6, R + 0.25, 31),
  K(15.2, 2, 40, 7, 20, 40, R, 31),
  K(16.4, 10, 36, 11, 30, 33, R * 0.95, 31),
  K(18.4, 16, 26, 15, 40, 20, R * 0.9, 31),
  K(20.0, 12, 32, 15.5, 32, 30, R * 0.82, 31),
  K(21.4, 4, 41.5, 8, 17, 43, R * 0.98, 31),
  K(22.7, 25, 31, 7.5, 41, 29, R, 31),
  K(24.2, 30.5, 16, 7.5, 45.5, 12.5, R, 31),
  K(25.9, 36.5, 2.5, 7.5, 51.5, 0, R, 31),
  K(27.6, 18, 18, 26, 35, 20, R * 0.45, 32),
  K(30.6, 16, 22, 27, 33, 23, R * 0.42, 32),
  K(32.2, 10, -10, 19, 15, -20, R * 0.7, 31),
  K(33.8, -12, -42, 11, 2, -50, R * 0.95, 31),
  K(35.4, -34, -49, 16, -12, -51, R * 0.9, 32),
  K(37.6, -33, -45, 16.5, -12, -50, R * 0.9, 32),
  K(39.0, 22, -12, 21, 42, 0, R * 0.6, 31),
  K(40.3, 47, 22, 8, 64, 26, R, 31),
  K(41.6, 51.5, 25, 5.5, 63, 26.3, R, 31),
  K(43.2, 59.6, 26.4, 1.75, 63.2, 26.6, R + 0.16, 31),
  K(44.7, 59.3, 26.0, 1.95, 63.2, 26.6, R + 0.14, 31),
  K(45.35, 56, 25, 8, 62, 25, R * 0.95, 31),
  K(46.1, 14, 14, 34, 30, 14, R * 0.25, 32),
  K(47.0, 6, 36, 12, 18, 42, R, 30),
  K(47.9, 8.5, 42, 3.0, 15.2, 44.6, R + 0.15, 30),
];

/** Fritsch–Carlson monotone cubic */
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
const ch = (f: (k: Key) => number) => monotone(TS, KEYS.map(f));
const cLa = ch((k) => k.la), cLo = ch((k) => k.lo), cAlt = ch((k) => Math.log(k.alt)), cTla = ch((k) => k.tla), cTlo = ch((k) => k.tlo), cTr = ch((k) => k.trad), cFov = ch((k) => k.fov);

const CUP = ll('cup');
const cupF = frameAt(CUP[0], CUP[1]);
const CUP_P = llv(CUP[0], CUP[1], R);
/** لفة حوالين الفنجان (أول الحلقة وآخرها، بنفس الصيغة فاللوب بيركب) */
const orbit = (tau: number, rise = 0) => {
  const a = 0.35 + 0.045 * tau;
  const fwd = cupF.north.clone().multiplyScalar(Math.cos(a)).add(cupF.east.clone().multiplyScalar(Math.sin(a)));
  const dist = 2.02 + rise * 0.35;
  const p = CUP_P.clone().addScaledVector(cupF.n, 0.55 + rise * 0.12).addScaledVector(fwd, -dist);
  const q = CUP_P.clone().addScaledVector(cupF.n, 0.2 + rise * 0.2).addScaledVector(fwd, 0.25);
  return {p, q, fov: 30};
};

export const camAt = (t: number) => {
  const ps = llv(cLa(t), cLo(t), R + Math.exp(cAlt(t)));
  const qs = llv(cTla(t), cTlo(t), cTr(t));
  const rise = P(t, 2.2, 3.4, 'sine.inOut');
  const a = orbit(t, rise), b = orbit(t - T_END);
  const wA = 1 - P(t, 3.9, 4.9, 'sine.inOut'), wB = P(t, 47.9, 49.2, 'sine.inOut');
  const p = ps.clone().lerp(a.p, wA).lerp(b.p, wB);
  const q = qs.clone().lerp(a.q, wA).lerp(b.q, wB);
  const fov = lerp(lerp(cFov(t), 30, wA), 30, wB);
  return {p, q, fov};
};

/* ================= الأقواس (طريق القهوة) ================= */
type ArcSpec = {a: CityK; b: CityK; t0: number; t1: number; color?: string};
const ARCS: ArcSpec[] = [
  {a: 'kaffa', b: 'mokha', t0: 13.6, t1: 14.5, color: BRAND.cyan},
  {a: 'mokha', b: 'mecca', t0: 14.85, t1: 15.4},
  {a: 'mecca', b: 'cairo', t0: 15.4, t1: 15.95},
  {a: 'cairo', b: 'istanbul', t0: 15.95, t1: 16.7},
  {a: 'istanbul', b: 'venice', t0: 17.35, t1: 18.1},
  {a: 'istanbul', b: 'vienna', t0: 17.5, t1: 18.2},
  {a: 'venice', b: 'paris', t0: 17.95, t1: 18.6},
  {a: 'paris', b: 'london', t0: 18.45, t1: 18.95},
  {a: 'vienna', b: 'amsterdam', t0: 18.2, t1: 18.9},
  {a: 'paris', b: 'cayenne', t0: 32.0, t1: 33.1},
  {a: 'cayenne', b: 'belem', t0: 33.15, t1: 33.85},
  {a: 'amsterdam', b: 'helsinki', t0: 44.4, t1: 45.2, color: BRAND.cyan},
];
const ARRIVE: [CityK, number][] = [['mecca', 15.4], ['cairo', 15.95], ['istanbul', 16.7], ['venice', 18.1], ['vienna', 18.2], ['paris', 18.6], ['london', 18.95], ['amsterdam', 18.9], ['belem', 33.85]];

/* ================= كرت الكلمة ================= */
const above = (k: CityK | 'center', h = 0.8) => { const [la, lo] = k === 'center' ? [37, 19] : ll(k); return llv(la, lo, R + h); };
const CARD_STOPS: {k: CityK | 'center'; t0: number; t1: number}[] = [
  {k: 'cup', t0: 0, t1: 21.1},
  {k: 'istanbul', t0: 21.9, t1: 22.6},
  {k: 'venice', t0: 23.3, t1: 24.05},
  {k: 'london', t0: 25.0, t1: 25.75},
  {k: 'center', t0: 27.2, t1: 28.4},
];
const cardPos = (t: number) => {
  let cur = above('cup');
  for (let i = 1; i < CARD_STOPS.length; i++) {
    const s = CARD_STOPS[i];
    const u = ease('power2.inOut')(clamp((t - s.t0) / (s.t1 - s.t0)));
    if (u <= 0) break;
    const a = cur.clone().normalize(), b = above(s.k).normalize();
    const dir = a.clone().lerp(b, u).normalize();
    cur = dir.multiplyScalar(R + 0.8 + 0.7 * Math.sin(Math.PI * u));
  }
  return cur;
};
/** النص الحالي وتقدم القلبة (−1..1، صفر = وجه الكرت) */
const CARD_TEXT: {at: number; text: string; edge: string}[] = [
  {at: 0, text: 'قهوة', edge: BRAND.orange},
  {at: 22.45, text: 'kahve', edge: BRAND.cyan},
  {at: 23.98, text: 'caffè', edge: BRAND.cyan},
  {at: 25.62, text: 'coffee', edge: BRAND.cyan},
  {at: 29.95, text: 'قهوة', edge: BRAND.orange},
];

/* ================= العالم ================= */
const hl = (t: number, on: number, off: number, base = 0, dur = 0.5) => base + (1 - base) * P(t, on, on + dur, 'power2.out') * (1 - P(t, off, off + 0.6, 'power2.inOut'));

export const CoffeeWorld: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const {p, q, fov} = camAt(t);
  const dist = p.distanceTo(q);
  const altCam = p.length() - R;
  const up = upFor(p, q);
  const camQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, q, up));
  // ضو رئيسي من فوق-يسار الكاميرا
  const dir = q.clone().sub(p).normalize();
  const left = new THREE.Vector3().crossVectors(up, dir).normalize();
  const sun = p.clone().addScaledVector(left, dist * 0.9 + 3).addScaledVector(up, dist * 0.8 + 3).addScaledVector(dir, -dist * 0.3);
  const atmo = clamp((altCam - 3.5) / 7);

  // --- إضاءة الدول
  const arabOp = P(t, 4.75, 5.1) * (1 - P(t, 6.6, 7.1));
  const italyRed = P(t, 5.55, 5.9) * (1 - P(t, 6.8, 7.3));
  const yemenOp = 0.35 + 0.65 * P(t, 8.0, 8.5) * (1 - P(t, 14.8, 15.6) * 0.45) - 0.0;
  const yemenFin = P(t, 46.6, 47.2) * (1 - P(t, 48.2, 49.0));
  const yemen = Math.max(yemenOp * (1 - P(t, 19.5, 20.5) * 0.35), 0.35 + 0.65 * yemenFin);
  const yemenDraw = P(t, 8.0, 8.9, 'power2.inOut') * (1 - P(t, 31.5, 32.2)) + P(t, 46.6, 47.4) * (1 - P(t, 48.4, 49.1));
  const eth = hl(t, 13.1, 15.0);
  const tur = hl(t, 22.35, 24.3);
  const ita = hl(t, 23.85, 25.6);
  const uk = hl(t, 25.55, 27.6);
  const bra = hl(t, 33.85, 38.2);
  const fin = hl(t, 39.85, 44.9);

  // --- الأقواس
  const arcDim = (t < 19.4 ? 1 : lerp(1, 0.45, P(t, 19.4, 20.2))) * (1 - P(t, 31.4, 32.0) * 0.4) + P(t, 44.3, 44.9) * 0.6;
  const arcOut = 1 - P(t, 47.2, 48.6);
  const runnerU = (i: number) => (t > 44.5 && t < 46.9 ? ((t - 44.5) / 1.2 + i * 0.17) % 1 : -1);

  // --- الفناجين الخمسة
  const fiveOut = P(t, 4.15, 5.0, 'power2.in');

  // --- الكرت
  let txt = CARD_TEXT[0];
  for (const c of CARD_TEXT) if (t >= c.at) txt = c;
  const flipNear = CARD_TEXT.reduce((m, c) => (Math.abs(t - c.at) < Math.abs(m) ? t - c.at : m), 99);
  const flipAng = Math.abs(flipNear) < 0.16 ? (flipNear / 0.16) * (Math.PI / 2) : 0;
  const cardOp = P(t, 21.05, 21.45) * (1 - P(t, 31.4, 31.9));
  const cardPop = ease('back.out(1.8)')(clamp((t - 21.05) / 0.45));
  const cardGlow = Math.max(0, 1 - Math.abs(flipNear) / 0.6);
  const cardS = dist * 0.05 * cardPop * (1 + 0.12 * P(t, 29.9, 30.4) * (1 - P(t, 30.6, 31.2)));

  // --- الشوال: بينزل عمودي بنعومة، بيقعد بلطف، وكم حبة صغيرة بتنط من فوقه
  const sackY = 1.6 * (1 - ease('power3.out')(clamp((t - 41.95) / 0.95)));
  const squash = t > 42.75 ? Math.exp(-(t - 42.75) * 4.5) * Math.sin((t - 42.75) * 11) * 0.22 : 0;
  const sackOp = P(t, 41.95, 42.25) * (1 - P(t, 47.0, 47.6));
  const hop = clamp((t - 42.8) / 0.9);

  const [cla, clo] = CUP;

  return (
    <ThreeCanvas width={W} height={H} gl={{antialias: true}} shadows>
      <BrandBackground />
      <ThermosEnv />
      <GlobeCam p={p} q={q} fov={fov} up={up} />
      <ambientLight intensity={0.22} />
      <directionalLight position={sun} intensity={2.7} color="#ffe6cc" />
      <directionalLight position={p.clone().addScaledVector(left, -dist - 3)} intensity={0.55} color="#9fd8ff" />

      <Globe atmo={atmo} rim={atmo} />

      {/* الدول */}
      <Highlight camDist={dist} id="arab" polys={ARAB} color={BRAND.red} op={arabOp} draw={P(t, 4.75, 5.4)} fill={0.5} line={0.8} />
      <Highlight camDist={dist} id="italy-r" polys={ITALY} color={BRAND.red} op={italyRed} draw={P(t, 5.55, 6.0)} lift={italyRed * 0.5} />
      <Highlight camDist={dist} id="yemen" polys={YEMEN} color={BRAND.orange} op={yemen} draw={yemenDraw} lift={P(t, 8.0, 8.6) * (1 - P(t, 31.5, 32.2)) + yemenFin} />
      <Highlight camDist={dist} id="ethiopia" polys={ETHIOPIA} color={BRAND.cyan} fill={0.55} op={eth} draw={P(t, 13.1, 13.8)} lift={eth * 0.4} />
      <Highlight camDist={dist} id="turkey" polys={TURKEY} color={BRAND.cyan} op={tur} draw={P(t, 22.35, 22.95)} lift={tur * 0.4} />
      <Highlight camDist={dist} id="italy-c" polys={ITALY} color={BRAND.cyan} op={ita} draw={P(t, 23.85, 24.45)} lift={ita * 0.4} />
      <Highlight camDist={dist} id="uk" polys={UK} color={BRAND.cyan} op={uk} draw={P(t, 25.55, 26.1)} lift={uk * 0.4} />
      <Highlight camDist={dist} id="brazil" polys={BRAZIL} color={BRAND.orange} fill={0.6} op={bra} draw={P(t, 33.85, 34.7)} lift={bra * 0.5} />
      <Highlight camDist={dist} id="finland" polys={FINLAND} color={BRAND.cyan} fill={0.45} op={fin} draw={P(t, 39.85, 40.6)} lift={fin * 0.5} />

      {/* ✕ */}
      {arabOp > 0.01 && (
        <group position={llv(22, 26, R + 0.7)} quaternion={camQ} scale={dist * 0.04}>
          <XMark k={clamp((t - 4.85) / 0.4)} op={arabOp} />
        </group>
      )}
      {italyRed > 0.01 && (
        <group position={llv(42.5, 12.8, R + 0.7)} quaternion={camQ} scale={dist * 0.032}>
          <XMark k={clamp((t - 5.65) / 0.4)} op={italyRed} />
        </group>
      )}

      {/* طريق القهوة */}
      {ARCS.map((a, i) => (
        <Arc key={i} a={ll(a.a)} b={ll(a.b)} k={P(t, a.t0, a.t1, 'power1.inOut')} op={arcDim * arcOut} color={a.color} runner={runnerU(i)} />
      ))}
      {ARRIVE.map(([k, at]) => (
        <CityDot key={k} lat={CITY[k][0]} lon={CITY[k][1]} op={P(t, at - 0.05, at + 0.15) * arcOut} pulse={clamp((t - at) / 0.9)} size={0.28} />
      ))}
      {ARRIVE.map(([k, at]) => {
        const s = ease('back.out(2)')(clamp((t - at) / 0.4)) * arcOut;
        return s > 0.01 ? (
          <OnGlobe key={'c' + k} lat={CITY[k][0]} lon={CITY[k][1]} scale={0.03 * s}><Cup /></OnGlobe>
        ) : null;
      })}

      {/* الفنجان الأساسي */}
      <OnGlobe lat={cla} lon={clo} scale={0.08}>
        <Cup />
        <group position={[0, 3.1, 0]}><Steam t={t} period={T_END} cycles={16} n={14} r={1.2} rise={7} op={0.2} size={2.6} /></group>
      </OnGlobe>

      {/* الفناجين الخمسة: بتطلع من بخار الفنجان بلفّة حلزونية وبتدور حواليه بحلقة */}
      {fiveOut < 0.999 && (
        <OnGlobe lat={cla} lon={clo}>
          {[0, 1, 2, 3, 4].map((i) => {
            const at = 2.9 + i * 0.18;
            const k = clamp((t - at) / 0.75);
            if (k <= 0) return null;
            const e = ease('power3.out')(k);
            const spin = (t - 2.9) * 0.55;
            const ang = (i / 5) * Math.PI * 2 + spin - (1 - e) * 1.6;
            const rad = lerp(0.03, 0.23, e) + fiveOut * 0.45;
            const y = lerp(0.5, 0.44, e) + 0.018 * Math.sin(t * 2.2 + i * 1.3) + fiveOut * 0.55;
            const s = 0.021 * ease('back.out(1.7)')(clamp(k * 1.4)) * (1 - fiveOut);
            if (s < 0.0005) return null;
            return (
              <group key={i} position={[Math.cos(ang) * rad, y, Math.sin(ang) * rad]} rotation={[0.12 * Math.sin(t * 1.7 + i), -ang + Math.PI / 2, 0.1 * Math.cos(t * 1.5 + i)]} scale={s}>
                <Cup />
              </group>
            );
          })}
        </OnGlobe>
      )}

      {/* شجرة القهوة بإثيوبيا */}
      <OnGlobe lat={CITY.kaffa[0]} lon={CITY.kaffa[1]} scale={0.7}>
        <CoffeeTree grow={clamp((t - 11.4) / 1.9, 0, 1.4)} sway={t} />
      </OnGlobe>

      {/* البن بالبرازيل */}
      <OnGlobe lat={CITY.minas[0]} lon={CITY.minas[1]} scale={1}>
        {t > 35 && t < 47.6 && <BeanPile k={clamp((t - 35.1) / 2.6)} n={420} radius={0.85} height={0.55} size={0.045} />}
      </OnGlobe>

      {/* شوال قهوة بينزل على فنلندا */}
      {sackOp > 0.01 && (
        <OnGlobe lat={CITY.finland[0]} lon={CITY.finland[1]} spin={Math.PI - 0.35}>
          <group position={[0, sackY, 0]} scale={SACK_S * sackOp}>
            <CoffeeSack squash={squash} />
            <HopBeans k={hop} top={1.3} />
          </group>
        </OnGlobe>
      )}

      {/* كرت الكلمة */}
      {cardOp > 0.01 && (
        <group position={cardPos(t)} quaternion={camQ} scale={cardS}>
          <group rotation={[0, flipAng, 0]}>
            <WordCard text={txt.text} edge={txt.edge} op={cardOp} glowK={cardGlow} />
          </group>
        </group>
      )}

      <LockPost focus={[q.x, q.y, q.z]} focusRange={Math.max(0.8, dist * 0.45)} bokeh={altCam < 3 ? 3 : 1.6} bloom={0.75} vignette={0.5} />
    </ThreeCanvas>
  );
};
