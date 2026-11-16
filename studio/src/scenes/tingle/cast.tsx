import React, {useMemo} from 'react';
import * as THREE from 'three';
import {rng} from '../../lib/anim';
import {Toon} from '../toon/toon';
import {glowTex} from './nerve';
import {HeroLook, HeroPose, V3, heroLegPts, mid} from './hero';

/* ───────────── مزج الوضعيات ───────────── */

const lv = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const mixPose = (a: HeroPose, b: HeroPose, k: number): HeroPose => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const o = {} as HeroPose;
  (Object.keys(a) as (keyof HeroPose)[]).forEach((key) => {
    if (key === 'face') return;
    (o as unknown as Record<string, V3>)[key] = lv(a[key] as V3, b[key] as V3, k);
  });
  const fa = a.face, fb = b.face;
  o.face = {open: fa.open + (fb.open - fa.open) * k, brow: fa.brow + (fb.brow - fa.brow) * k, mouth: fa.mouth + (fb.mouth - fa.mouth) * k, wince: fa.wince + (fb.wince - fa.wince) * k, lx: fa.lx + (fb.lx - fa.lx) * k, ly: fa.ly + (fb.ly - fa.ly) * k};
  return o;
};

/* ───────────── وخزات ضو على الإجر ───────────── */

/**
 * نقط ضو برتقالية بتطلع وبتنطفي على سطح الإجر (متل الدبابيس).
 * on (0..1) = الشدة. كل نقطة إلها إيقاع خاص، ودورية عشان اللوب.
 */
export const LegPins: React.FC<{p: HeroPose; side: 1 | -1; t: number; on: number; n?: number; r?: number}> = ({p, side, t, on, n = 46, r = 0.085}) => {
  const tex = glowTex();
  const spec = useMemo(() => {
    const q = rng(77 + side);
    return Array.from({length: n}, () => ({u: 0.08 + q() * 0.9, a: q() * Math.PI * 2, f: 1 + Math.floor(q() * 4), ph: q(), s: 0.05 + q() * 0.05}));
  }, [n, side]);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(heroLegPts(p, side).map((v) => new THREE.Vector3(...v)), false, 'centripetal'), [p, side]);
  const frames = useMemo(() => curve.computeFrenetFrames(64, false), [curve]);
  if (on < 0.01) return null;
  return (
    <>
      {spec.map((d, i) => {
        // دورة 1 ثانية مقسومة على f: بتتكرر بالزبط (لوب)
        const ph = (((t * d.f + d.ph) % 1) + 1) % 1;
        const pulse = Math.max(0, Math.sin(ph * Math.PI)) ** 4;
        const a = on * pulse;
        if (a < 0.03) return null;
        const k = Math.min(64, Math.round(d.u * 64));
        const c = curve.getPointAt(d.u);
        const nn = frames.normals[k], bb = frames.binormals[k];
        const off = r * 1.12;
        const pos: V3 = [c.x + off * (Math.cos(d.a) * nn.x + Math.sin(d.a) * bb.x), c.y + off * (Math.cos(d.a) * nn.y + Math.sin(d.a) * bb.y), c.z + off * (Math.cos(d.a) * nn.z + Math.sin(d.a) * bb.z)];
        return (
          <group key={i} position={pos}>
            <sprite scale={[d.s * 2.6, d.s * 2.6, 1]} renderOrder={12}>
              <spriteMaterial map={tex} color="#ff7a2e" transparent opacity={0.55 * a} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </sprite>
            <sprite scale={[d.s * 0.7, d.s * 0.7, 1]} renderOrder={13}>
              <spriteMaterial map={tex} color="#ffe3c2" transparent opacity={a} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </sprite>
          </group>
        );
      })}
    </>
  );
};

/* ───────────── المختبر: المتطوع، رباط الضغط، الإبرة ───────────── */

export const VOLUNTEER_LOOK: HeroLook = {skin: '#c98e6a', hair: '#2a1d14', top: '#6e7a4e', topDark: '#4f5a36', pants: '#5a4634', shoes: '#2b2118'};

/** متطوع قاعد عالكرسي وإيده اليمين ممدودة عالطاولة (كفّه لفوق) */
export const volunteer = (t: number): HeroPose => {
  const br = Math.sin(t * 1.4) * 0.004;
  return {
    pelvis: [0, 0.6, 0], neck: [0, 1.12 + br, 0.04], head: [0.12, 0.35, 0],
    kneeL: [-0.11, 0.56, 0.42], ankleL: [-0.12, 0.08, 0.46], footL: [0, 0, 0],
    kneeR: [0.11, 0.56, 0.42], ankleR: [0.12, 0.08, 0.46], footR: [0, 0, 0],
    elbowR: [0.24, 0.875, 0.36], handR: [0.24, 0.87, 0.66], elbowL: [-0.22, 0.84, 0.18], handL: [-0.13, 0.72, 0.38],
    face: {open: 0.75, brow: 0.25, mouth: 0, wince: 0, lx: 0.6, ly: 0.7},
    palmR: 1, palmL: -1,
  };
};

/** مكان العالم ودورانه (بيطّلع على ساعد المتطوع، يعني باتجاه −x) */
export const SCI_POS: V3 = [0.8, 0, 0.6];
export const SCI_YAW = -Math.PI / 2;

/** العالم واقف ومايل شوي لقدّام، وماسك الإبرة فوق الساعد بإيده اليمين. reach (0..1) = نزلة الإيد.
 *  الإحداثيات بإطار العالم نفسه (وجهه لـ+z): قدّامه 0.5م = الساعد. */
export const scientistReach = (t: number, reach: number): HeroPose => ({
  // مايل لقدّام من الوركين بشكل طبيعي، ركب مرخية، وراسه نازل عالساعد
  pelvis: [0, 0.91, -0.03], neck: [0, 1.42, 0.12], head: [0.5 + 0.03 * Math.sin(t * 0.8), 0, 0],
  kneeL: [-0.1, 0.5, 0.05], ankleL: [-0.12, 0.08, -0.04], footL: [0, -0.1, 0],
  kneeR: [0.1, 0.5, 0.07], ankleR: [0.12, 0.08, 0.0], footR: [0, 0.1, 0],
  elbowR: [0.2, 1.08, 0.3], handR: [0.04, 1.0 - 0.08 * reach, 0.45],
  // اليسار مرتاحة جنبه
  elbowL: [-0.21, 1.1, 0.12], handL: [-0.21, 0.87, 0.18],
  face: {open: 0.8, brow: 0.35 + 0.05 * Math.sin(t), mouth: 0.02, wince: 0, lx: 0, ly: 1},
});

/** رباط جهاز الضغط حوالين العضد (بين الكتف والكوع). inflate (0..1) */
export const Cuff: React.FC<{sh: V3; elbow: V3; inflate: number}> = ({sh, elbow, inflate}) => {
  const a = new THREE.Vector3(...sh), b = new THREE.Vector3(...elbow);
  const c = mid(sh, elbow, 0.45);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  const r = 0.075 + 0.018 * inflate;
  return (
    <group position={c} quaternion={q}>
      <Toon color="#3c4a5e" line={1}>
        <cylinderGeometry args={[r, r, 0.15, 32, 1, false]} />
      </Toon>
      <Toon color="#b9b3a6" position={[0, 0.0, r]} scale={[0.02, 0.06, 0.01]} line={0.6}>
        <boxGeometry args={[1, 1, 1]} />
      </Toon>
    </group>
  );
};

/** خرطوم من الرباط للعدّاد */
export const Hose: React.FC<{pts: V3[]}> = ({pts}) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), 48, 0.008, 8, false), [pts]);
  return <Toon geometry={geo} color="#1b1d22" line={0.6} />;
};

/** إبرة تسجيل رفيعة (تنغستن) بسلك. tip = رأس الإبرة، dir = اتجاهها لتحت */
export const Electrode: React.FC<{tip: V3; len?: number; tilt?: number}> = ({tip, len = 0.12, tilt = 0.5}) => (
  <group position={tip} rotation={[0, 0, -tilt]}>
    <mesh position={[0, len / 2, 0]}>
      <cylinderGeometry args={[0.0025, 0.0006, len, 10]} />
      <meshStandardMaterial color="#d8d8de" metalness={1} roughness={0.2} />
    </mesh>
    <Toon color="#c8352b" position={[0, len + 0.015, 0]} line={0.6}>
      <cylinderGeometry args={[0.007, 0.007, 0.035, 12]} />
    </Toon>
  </group>
);
