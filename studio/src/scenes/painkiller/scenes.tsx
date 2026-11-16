import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Cam} from '../../three/common';
import {SkinPart} from '../../three/anatomy/Arm';
import {Fabric} from '../../three/anatomy/Fabric';
import {PainPulse} from '../../three/anatomy/PainPulse';
import {Pill} from '../../three/anatomy/Pill';
import {BloodCells, Molecule, VesselWall, organicTube, scatterCells, taper} from '../../three/anatomy/Vessel';
import {Enzyme, ENZYME_POCKET, NerveTree, nerveTips, smoothBlob} from '../../three/anatomy/Nerve';
import {StomachWall, rugae, STOMACH} from '../../three/anatomy/Stomach';
import {P, clamp, lerp, rng, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {HAND_PAIN, KNEE} from './PainStill';
import {BigMark, C, Chip, DotPath, Meter, NoPin, Ring, Stage, toScreen} from './kit';

// حدود المشاهد (ثواني، على توقيت Whisper للتسجيل المعتمد)
export const PKB = [0, 7.9, 12.35, 16.15, 27.3, 31.6, 38.2, 44.3, 48.75, 54.2];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const camAt = (c: Cam) => c;

// ---------------------------------------------------------------- الإيد والركبة (نفس تكوين الصور المعتمدة)
const HAND_M = new THREE.Matrix4().makeTranslation(-0.82, 1.95, 0)
  .multiply(new THREE.Matrix4().makeRotationZ(0.37)).multiply(new THREE.Matrix4().makeRotationX(-0.3)).multiply(new THREE.Matrix4().makeRotationY(-0.5));
const HAND_PULSE = [0.2, -2.85, 0.05];
const KX = 3.4;
const KNEE_M = new THREE.Matrix4().compose(V(KX - 0.25, 0.25, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, 0.3, -0.38)), V(1, 1, 1));
export const HAND_W = V(HAND_PULSE[0], HAND_PULSE[1], HAND_PULSE[2]).applyMatrix4(HAND_M);
export const KNEE_W = V(KNEE.kneecap[0], KNEE.kneecap[1], KNEE.kneecap[2]).applyMatrix4(KNEE_M);

const sway = (t: number, f: number, ph: number) => 0.012 * Math.sin(t * f + ph);

const Hand: React.FC<{t: number; pain: number; rings?: number}> = ({t, pain, rings = pain}) => (
  <group position={[-0.82, 1.95, 0]} rotation={[sway(t, 1.3, 0), 0, 0.37 + sway(t, 1.1, 1)]}>
    <group rotation={[-0.3, 0, 0]}>
      <group rotation={[0, -0.5, 0]}>
        <SkinPart pain={{at: HAND_PAIN, r: [0.55, 0.5, 0.55], w: pain, glow: 0.55}} />
        {rings > 0.01 && <PainPulse at={HAND_PULSE} normal={[1, 0.05, 0.35]} size={1.25} t={t} alpha={rings} />}
      </group>
    </group>
  </group>
);

const Knee: React.FC<{t: number; pain: number; rings?: number; r?: number; t0?: number}> = ({t, pain, rings = pain, r = 1, t0 = 0}) => (
  <group position={[KX - 0.25, 0.25, 0]} rotation={[0.18 + sway(t, 1.2, 2), 0.3, -0.38 + sway(t, 0.9, 3)]}>
    <Fabric file="anatomy/shorts.glb" />
    <SkinPart file="anatomy/knee.glb" hand={0} mottle={0.35} pain={{at: KNEE.kneecap, r: [0.8 * r, 0.9 * r, 0.7 * r], w: pain, glow: 0.55}} />
    {rings > 0.01 && <PainPulse at={KNEE.kneecap} normal={[0, 0.12, 1]} size={2.1} t={t - t0} alpha={rings} />}
  </group>
);

// =====================================================================
// A: الهوك (0 → 7.9) — الحبة، وجع الإيد، وجع الركبة، "أي واحد بيختار؟"، "ما يعرف أصلاً"
// =====================================================================
const PILL_A = V(1.45, 2.55, 1.2);
const pillShot = (p: THREE.Vector3) => ({x: p.x + 0.35, y: p.y + 0.55, z: p.z + 2.7, tx: p.x, ty: p.y - 0.05, tz: p.z, fov: 30});
const camA = track({...pillShot(PILL_A)}, (tl, o) => {
  tl.to(o, {x: PILL_A.x + 0.1, z: PILL_A.z + 2.45, duration: 1.4, ease: 'sine.inOut'}, 0)
    .to(o, {x: HAND_W.x + 0.1, y: HAND_W.y + 0.3, z: HAND_W.z + 6.2, tx: HAND_W.x + 0.1, ty: HAND_W.y + 0.3, tz: HAND_W.z, duration: 0.55, ease: 'power3.inOut'}, 1.15)
    .to(o, {x: KNEE_W.x - 0.1, y: KNEE_W.y + 0.4, z: KNEE_W.z + 6.4, tx: KNEE_W.x - 0.1, ty: KNEE_W.y + 0.4, tz: KNEE_W.z, duration: 0.6, ease: 'power3.inOut'}, 1.85)
    .to(o, {x: 1.5, y: 0.9, z: 15.5, tx: 1.5, ty: 0.9, tz: 0, duration: 1.1, ease: 'power3.inOut'}, 2.8)
    .to(o, {x: 1.35, y: 1.1, z: 14.2, tx: 1.45, ty: 1.0, duration: 4.0, ease: 'sine.inOut'}, 3.9);
});

/** الحبة بتطفو: دوران خفيف، بتلتفت للإيد وبعدين للركبة، وبتهتز (حيرة) */
const pillPose = (t: number) => {
  const bob = 0.05 * Math.sin(t * 2.1);
  const lookHand = P(t, 3.45, 3.95, 'power2.inOut') * (1 - P(t, 4.35, 4.75, 'power2.inOut'));
  const lookKnee = P(t, 4.35, 4.85, 'power2.inOut') * (1 - P(t, 5.6, 6.1, 'power2.inOut'));
  const shrug = P(t, 5.7, 6.0) * (1 - P(t, 7.6, 7.9)) * Math.sin(t * 13) * 0.22 * Math.exp(-Math.max(0, t - 6.6) * 0.6);
  const pos = PILL_A.clone().add(V(-0.35 * lookHand + 0.35 * lookKnee, bob - 0.15 * lookHand - 0.25 * lookKnee, 0));
  const rot: [number, number, number] = [0.35 + shrug * 0.4, t * 0.45 + 0.8 * lookHand - 0.8 * lookKnee, -0.25 + shrug];
  return {pos, rot};
};

export const PkHook: React.FC = () => {
  const t = useEpTime(PKB[0]);
  const cam = camA(t);
  const handPain = P(t, 1.55, 1.85, 'power2.out');
  const kneePain = P(t, 2.2, 2.5, 'power2.out');
  const pp = pillPose(t);
  const sP = toScreen(cam, pp.pos), sH = toScreen(cam, HAND_W), sK = toScreen(cam, KNEE_W);
  const wide = P(t, 3.3, 3.7);
  const confused = P(t, 6.5, 6.9, 'back.out(2)');
  const hud = (
    <>
      <DotPath a={sP} b={sH} bend={-120} progress={P(t, 3.45, 3.9)} color={C.cyan} op={wide * (1 - P(t, 6.4, 6.9))} t={t} />
      <DotPath a={sP} b={sK} bend={-120} progress={P(t, 4.35, 4.8)} color={C.cyan} op={wide * (1 - P(t, 6.4, 6.9))} t={t} />
      <Chip x={sH.x} y={sH.y + 140} color={C.red} op={P(t, 3.0, 3.3) * (1 - P(t, 7.4, 7.8))} size={44}>الإيد</Chip>
      <Chip x={sK.x} y={sK.y + 170} color={C.red} op={P(t, 3.1, 3.4) * (1 - P(t, 7.4, 7.8))} size={44}>الركبة</Chip>
      <BigMark x={sP.x + 10} y={sP.y - 150} op={P(t, 4.9, 5.2, 'back.out(2)') * (1 - P(t, 7.5, 7.85))} rot={Math.sin(t * 5) * 8 + 14 * confused * Math.sin(t * 11)} />
    </>
  );
  return (
    <Stage cam={cam} hud={hud} shadow={9}>
      <Hand t={t} pain={handPain} />
      <Knee t={t} pain={kneePain} t0={2.2} />
      <group position={pp.pos} rotation={pp.rot} scale={0.62 + 0.75 * P(t, 2.8, 3.8, 'power2.inOut')}>
        <Pill />
      </group>
    </Stage>
  );
};

// =====================================================================
// B: البلع والذوبان (7.9 → 12.35) — الحبة بتنزل عالمعدة، بتذوب، المادة الفعّالة بتنزل للدم
// =====================================================================
const LAND = V(0.2, rugae(0.2, 1.15) + 0.32, 1.15);
const ART_Y = -0.55, ART_Z = STOMACH.d / 2 + 0.02;
const camB = track({x: 0.9, y: 2.6, z: 4.4, tx: 0.2, ty: 0.25, tz: 0.9, fov: 30}, (tl, o) => {
  tl.to(o, {x: 0.6, y: 2.2, z: 3.9, duration: 2.0, ease: 'sine.inOut'}, 0)
    .to(o, {x: 0.35, y: 0.5, z: 4.6, tx: 0.2, ty: -0.45, tz: 1.4, duration: 1.6, ease: 'power2.inOut'}, 2.3)
    .to(o, {x: 0.2, y: 0.2, z: 4.2, duration: 0.8, ease: 'sine.inOut'}, 3.9);
});

export const PkSwallow: React.FC = () => {
  const t = useEpTime(PKB[1]);
  const lt = t - PKB[1];
  const cam = camB(lt);
  const fall = P(t, 8.9, 9.5, 'bounce.out');
  const pillPos = V(LAND.x, lerp(LAND.y + 3.4, LAND.y, fall), LAND.z);
  const dis = P(t, 9.95, 11.0, 'power1.in');
  const mols = useMemo(() => {
    const r = rng(77);
    return Array.from({length: 12}, (_, i) => ({a: (i / 12) * 6.283 + r() * 0.3, d: 0.25 + r() * 0.45, z: 0.25 + r() * 0.3, dl: r() * 0.4, rot: [r() * 6, r() * 6, r() * 6] as [number, number, number]}));
  }, []);
  const bubbles = useMemo(() => {
    const r = rng(78);
    return Array.from({length: 22}, () => ({x: (r() - 0.5) * 0.7, z: (r() - 0.5) * 0.4, t0: 9.95 + r() * 1.0, s: 0.02 + r() * 0.03}));
  }, []);
  const art = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([V(-2.6, ART_Y + 0.05, ART_Z), V(-1, ART_Y - 0.04, ART_Z + 0.02), V(0.6, ART_Y + 0.03, ART_Z), V(2.6, ART_Y - 0.02, ART_Z + 0.02)]);
    return {c, g: organicTube(c, () => 0.17, {tubular: 120, radial: 32, seed: 9})};
  }, []);
  const sLand = toScreen(cam, LAND), sArt = toScreen(cam, V(0.25, ART_Y, ART_Z + 0.2));
  const hud = (
    <>
      <Chip x={sArt.x} y={sArt.y + 120} color={C.red} op={P(t, 11.6, 11.9)} size={42}>وعاء دموي</Chip>
    </>
  );
  return (
    <Stage cam={cam} hud={hud}>
      <StomachWall protect={0.8} />
      <VesselWall geometry={art.g} />
      {dis < 1 && (
        <group position={pillPos} rotation={[0.1, 0.6 + (1 - fall) * 2.5, (1 - fall) * 1.2]} scale={0.55 * (1 - 0.25 * dis)}>
          <Pill dissolve={dis} />
        </group>
      )}
      {t > 9.45 && <PainPulse at={[LAND.x, LAND.y - 0.12, LAND.z]} normal={[0, 1, 0]} size={1.6} t={t - 9.45} period={1.2} count={2} alpha={1 - P(t, 10.6, 11.4)} col="#21b4f2" core="#bff2ff" />}
      {bubbles.map((b, i) => {
        const k = P(t, b.t0, b.t0 + 0.9, 'power1.out');
        if (k <= 0 || k >= 1) return null;
        return (
          <mesh key={i} position={[LAND.x + b.x, LAND.y + k * 0.8, LAND.z + b.z]} scale={b.s * (1 - k * 0.5)}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshPhysicalMaterial color="#e8fbff" transmission={0.8} roughness={0.05} transparent opacity={0.8 * (1 - k)} />
          </mesh>
        );
      })}
      {mols.map((m, i) => {
        const out = P(t, 10.1 + m.dl * 0.5, 10.9 + m.dl * 0.5, 'power2.out');
        const down = P(t, 10.6 + m.dl, 12.1 + m.dl * 0.4, 'power2.inOut');
        if (out <= 0) return null;
        const p = V(LAND.x + Math.cos(m.a) * m.d * out * (1 - 0.6 * down), lerp(LAND.y, ART_Y + 0.02, down), lerp(LAND.z, ART_Z + 0.12 + m.z * 0.3 * (1 - down), Math.min(1, down * 1.6)));
        return (
          <group key={i} position={p} rotation={[m.rot[0] + t, m.rot[1], m.rot[2] + t * 0.7]}>
            <Molecule scale={0.03 * out} />
          </group>
        );
      })}
    </Stage>
  );
};

// =====================================================================
// C: الدم بيوزعها (12.35 → 16.15) — كريات بتجري، الجزيئات بتتوزع عالفروع
// =====================================================================
const MAIN = new THREE.CatmullRomCurve3([V(2.6, 5.2, -0.6), V(1.2, 2.2, 0), V(0.1, -0.4, 0.25), V(-0.9, -2.8, 0.1), V(-1.9, -5.4, -0.4)], false, 'centripetal');
const BR_START = MAIN.getPointAt(0.6);
const BRANCH = new THREE.CatmullRomCurve3([BR_START.clone().add(V(0.05, 0.1, -0.05)), BR_START.clone().add(V(0.9, -0.9, -0.15)), V(1.8, -3.6, -0.3), V(2.9, -5.6, -0.7)], false, 'centripetal');
const rMain = taper(0.82, 0.66);
const rBr = (u: number) => THREE.MathUtils.lerp(0.36, 0.44, Math.min(1, u * 4)) * (1 - 0.15 * u);

const camC = track({x: 1.6, y: 2.2, z: 5.4, tx: 1.1, ty: 1.9, tz: 0, fov: 30}, (tl, o) => {
  tl.to(o, {x: 0.7, y: 0.4, z: 6.2, tx: 0.4, ty: 0.2, duration: 1.8, ease: 'sine.inOut'}, 0)
    .to(o, {x: 0.6, y: -1.6, z: 11.5, tx: 0.5, ty: -1.8, duration: 1.4, ease: 'power2.inOut'}, 1.7)
    .to(o, {x: 0.5, y: -1.9, z: 12.2, duration: 0.8, ease: 'sine.out'}, 3.1);
});

const FlowMols: React.FC<{t: number; n: number; seed: number; curve: THREE.CatmullRomCurve3; radius: (u: number) => number; t0: number; speed: number; u0?: number; u1?: number; scale?: number}> = ({t, n, seed, curve, radius, t0, speed, u0 = 0, u1 = 0.98, scale = 0.075}) => {
  const ms = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}, () => ({du: r() * 0.25, a: r() * 6.28, rr: 0.1 + r() * 0.3, rot: [r() * 6, r() * 6, r() * 6] as [number, number, number]}));
  }, [n, seed]);
  const fr = useMemo(() => curve.computeFrenetFrames(100, false), [curve]);
  return (
    <>
      {ms.map((m, i) => {
        const u = u0 + (t - t0) * speed - m.du;
        if (u < u0 || u > u1) return null;
        const k = Math.round(u * 100);
        const p = curve.getPointAt(u).addScaledVector(fr.normals[k], Math.cos(m.a) * m.rr * radius(u) * 1.2).addScaledVector(fr.binormals[k], Math.sin(m.a) * m.rr * radius(u) * 1.2);
        return (
          <group key={i} position={p} rotation={[m.rot[0] + t * 0.8, m.rot[1] + t * 0.5, m.rot[2]]}>
            <Molecule scale={scale} />
          </group>
        );
      })}
    </>
  );
};

export const PkBlood: React.FC = () => {
  const t = useEpTime(PKB[2]);
  const cam = camC(t - PKB[2]);
  const gMain = useMemo(() => organicTube(MAIN, rMain, {seed: 1}), []);
  const gBr = useMemo(() => organicTube(BRANCH, rBr, {seed: 4, tubular: 160, radial: 48}), []);
  const cells = useMemo(() => scatterCells(150, 7), []);
  const cellsBr = useMemo(() => scatterCells(50, 11), []);
  const endMain = toScreen(cam, MAIN.getPointAt(0.9)), endBr = toScreen(cam, BRANCH.getPointAt(0.85));
  const hud = (
    <>
      <Chip x={endMain.x + 40} y={endMain.y - 40} color={C.red} op={P(t, 14.3, 14.6)} size={42}>الإيد</Chip>
      <Chip x={endBr.x - 30} y={endBr.y - 60} color={C.cyan} op={P(t, 14.6, 14.9)} size={42}>المعدة</Chip>
    </>
  );
  return (
    <Stage cam={cam} hud={hud} bloom={0.18} ao={0.6}>
      <VesselWall geometry={gMain} cut={[0.15, 0.1, 1]} cutAngle={0.42} span={[0.1, 0.55]} />
      <VesselWall geometry={gBr} a="#b3141c" b="#e0373b" />
      <BloodCells curve={MAIN} radius={rMain} cells={cells} t={t} flow={0.06} />
      <BloodCells curve={BRANCH} radius={rBr} cells={cellsBr} t={t} flow={0.08} size={0.11} />
      <FlowMols t={t} n={10} seed={5} curve={MAIN} radius={rMain} t0={12.2} speed={0.22} />
      <FlowMols t={t} n={5} seed={6} curve={BRANCH} radius={rBr} t0={13.9} speed={0.3} scale={0.06} />
    </Stage>
  );
};

// =====================================================================
// D: الإيبوبروفين عند العصب (16.15 → 27.3)
// =====================================================================
const NERVE_OFF = V(0.95, 0, 0);
const TIPS = nerveTips(3).map((p) => p.clone().add(NERVE_OFF));
const ENZ = V(-0.25, 1.55, -0.6).add(NERVE_OFF);
const ENZ_S = 0.6;
const POCKET_W = ENZYME_POCKET.clone().applyEuler(new THREE.Euler(0.2, -0.9, 0.1)).multiplyScalar(ENZ_S).add(ENZ);
const TOUCH_TIP = TIPS.reduce((a, b) => (b.x > a.x ? b : a));

const HERO = V(-7, 4.5, 0);
const camD = track({x: HERO.x + 0.3, y: HERO.y + 0.1, z: 3.4, tx: HERO.x, ty: HERO.y - 0.15, tz: 0, fov: 30}, (tl, o) => {
  // لقطة قريبة عجزيء الإيبوبروفين لحاله، بعدين الكاميرا بتطير للعصب والإنزيم
  tl.to(o, {x: HERO.x - 0.2, z: 3.0, duration: 1.6, ease: 'sine.inOut'}, 0)
    .to(o, {x: 1.2, y: 1.2, z: 9.6, tx: 0.95, ty: 1.05, tz: 0, duration: 1.7, ease: 'power3.inOut'}, 1.6)
    .to(o, {x: 1.9, y: 1.0, z: 8.8, tx: 1.2, ty: 1.0, duration: 3.0, ease: 'sine.inOut'}, 3.3)
    .to(o, {x: 0.8, y: 1.5, z: 8.0, tx: 0.7, ty: 1.5, duration: 2.6, ease: 'sine.inOut'}, 6.3)
    .to(o, {x: 1.4, y: 1.1, z: 9.2, tx: 1.0, ty: 1.1, duration: 2.2, ease: 'sine.inOut'}, 8.9);
});

/** مواد الالتهاب: بتطلع من الإنزيم وبتمشي لنهايات العصب. rateEnd = وقت ما بيوقف الإنتاج */
const Emitted: React.FC<{t: number; from: THREE.Vector3; to: THREE.Vector3[]; start: number; stop: number; fade: number; n?: number}> = ({t, from, to, start, stop, fade, n = 34}) => {
  const ps = useMemo(() => {
    const r = rng(91);
    return Array.from({length: n}, (_, i) => ({t0: start + i * 0.17 + r() * 0.1, tip: i % to.length, s: 0.045 + r() * 0.04, j: V((r() - 0.5) * 0.6, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5), ph: r() * 6}));
  }, [n, start, to.length]);
  const geo = useMemo(() => smoothBlob(1, 2, 3, 0.12), []);
  return (
    <>
      {ps.map((p, i) => {
        if (p.t0 > stop || t < p.t0) return null;
        const k = P(t, p.t0, p.t0 + 1.5, 'power2.inOut');
        const target = to[p.tip].clone().add(p.j);
        const mid = from.clone().lerp(target, 0.5).add(V(0, 0.6, 0.3));
        const a = from.clone().lerp(mid, k), b = mid.clone().lerp(target, k);
        const pos = a.lerp(b, k).add(V(0.04 * Math.sin(t * 2 + p.ph), 0.04 * Math.cos(t * 1.7 + p.ph), 0));
        const s = p.s * P(t, p.t0, p.t0 + 0.25) * fade;
        return (
          <mesh key={i} geometry={geo} position={pos} scale={s}>
            <meshPhysicalMaterial color="#ffb347" emissive="#ff7a1a" emissiveIntensity={1.0} roughness={0.3} clearcoat={1} />
          </mesh>
        );
      })}
    </>
  );
};

/** "لمسة": كرة ضو ناعمة بتدق على نهاية عصب */
const Touch: React.FC<{t: number; at: THREE.Vector3; t0: number}> = ({t, at, t0}) => {
  const k = P(t, t0 - 0.5, t0, 'power2.in') * (1 - P(t, t0 + 0.05, t0 + 0.6, 'power2.out'));
  if (k <= 0.001) return null;
  return (
    <mesh position={at.clone().add(V(0.5 - 0.42 * k, 0.45 - 0.3 * k, 0.3))} scale={0.12}>
      <sphereGeometry args={[1, 24, 16]} />
      <meshPhysicalMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.8} transparent opacity={0.9 * Math.min(1, k * 2)} roughness={0.2} />
    </mesh>
  );
};

export const PkNerve: React.FC = () => {
  const t = useEpTime(PKB[3]);
  const cam = camD(t - PKB[3]);
  const drug = P(t, 23.0, 23.8, 'power2.out');
  const active = 1 - 0.65 * drug;
  const fade = 1 - P(t, 24.9, 26.3);
  const spike1 = Math.exp(-Math.max(0, t - 21.45) * 2.2) * (t > 21.45 ? 1 : 0);
  const spike2 = Math.exp(-Math.max(0, t - 25.9) * 2.2) * (t > 25.9 ? 1 : 0);
  const pulse = 0.35 + 0.35 * P(t, 18.8, 20.5) + 1.2 * spike1 - 0.45 * P(t, 24.9, 26.5) + 0.25 * spike2;
  const pain = clamp(0.25 + 0.3 * P(t, 18.8, 20.8) + 0.4 * P(t, 21.4, 21.7) * (1 - P(t, 22.6, 23.4) * 0.3) - 0.62 * P(t, 24.9, 26.6), 0.12, 1);
  // جزيء البطل بالأول (لقطة قريبة)، وبعدين جزيئات بتطير عالإنزيم
  const hero = 1 - P(t, 17.9, 18.4);
  const sE = toScreen(cam, ENZ.clone().add(V(0, 0.75, 0))), sT = toScreen(cam, TOUCH_TIP);
  const docks = [0, 1, 2].map((i) => {
    const k = P(t, 22.2 + i * 0.25, 23.4 + i * 0.25, 'power3.out');
    const from = V(-2.5 + i * 0.8, -1.5 - i * 0.6, 1.2);
    const target = i === 0 ? POCKET_W : POCKET_W.clone().add(V(0.35 * (i === 1 ? 1 : -1), -0.35, 0.25));
    return {k, p: from.lerp(target, k)};
  });
  const hud = (
    <>
      <Chip x={540} y={1350} color={C.cyan} op={P(t, 17.75, 18.0) * (1 - P(t, 18.3, 18.5))} size={50}>مضاد التهاب</Chip>
      <Chip x={sE.x + 230} y={sE.y + 60} color="#a26bff" op={P(t, 18.6, 18.9) * (1 - P(t, 23.2, 23.5))} size={40}>إنزيم</Chip>
      <Chip x={sT.x - 20} y={sT.y - 120} color={C.orange} op={P(t, 20.9, 21.2) * (1 - P(t, 24.8, 25.2))} size={40}>بروستاغلاندينات</Chip>
      <Meter label="الألم" v={pain} op={P(t, 18.9, 19.3) * (1 - P(t, 26.9, 27.2))} color={C.red} lowColor={C.cyan} />
    </>
  );
  return (
    <Stage cam={cam} hud={hud} bloom={0.2} ao={0.7}>
      {hero > 0 && (
        <group position={HERO} rotation={[0.6 + t * 0.4, t * 0.7, 0.2]} scale={hero}>
          <Molecule scale={0.17} glow={1} />
        </group>
      )}
      <group position={NERVE_OFF}>
        <NerveTree t={t} pulse={clamp(pulse, 0, 2)} />
      </group>
      <group position={ENZ} rotation={[0.2, -0.9, 0.1]} scale={ENZ_S * (1 + 0.035 * Math.sin(t * (2 + 6 * active)) * active)}>
        <Enzyme active={active} />
      </group>
      <Emitted t={t} from={ENZ} to={TIPS} start={18.6} stop={23.6} fade={fade} />
      {docks.map((d, i) => d.k > 0 && (
        <group key={i} position={d.p} rotation={[t * (1 - d.k) * 2, 0.8, 0.3]}>
          <Molecule scale={0.085} glow={1} />
        </group>
      ))}
      <Touch t={t} at={TOUCH_TIP} t0={21.45} />
      <Touch t={t} at={TOUCH_TIP} t0={25.9} />
      {spike1 > 0.05 && <PainPulse at={[TOUCH_TIP.x, TOUCH_TIP.y, TOUCH_TIP.z]} normal={[0, 0, 1]} size={1.6} t={t - 21.45} period={0.9} count={2} alpha={spike1} />}
      {spike2 > 0.05 && <PainPulse at={[TOUCH_TIP.x, TOUCH_TIP.y, TOUCH_TIP.z]} normal={[0, 0, 1]} size={0.8} t={t - 25.9} period={0.9} count={1} alpha={spike2 * 0.6} col="#21b4f2" core="#bff2ff" />}
    </Stage>
  );
};

// =====================================================================
// E: الإنزيمات بأماكن كثيرة (27.3 → 31.6)
// =====================================================================
const SPOTS: {p: [number, number, number]; label: string; at: number}[] = [
  {p: [-1.25, 1.3, -0.3], label: 'الركبة', at: 29.0},
  {p: [1.3, 1.1, -0.5], label: 'المعدة', at: 29.3},
  {p: [-1.2, -1.3, -0.4], label: 'الكلى', at: 30.4},
  {p: [1.25, -1.45, -0.2], label: 'الأوعية', at: 30.7},
];
const camE = track({x: 0, y: 0.3, z: 6.2, tx: 0, ty: 0.3, tz: 0, fov: 30}, (tl, o) => {
  tl.to(o, {z: 5.6, duration: 0.8, ease: 'sine.inOut'}, 0).to(o, {z: 9.5, y: -0.1, duration: 1.4, ease: 'power3.inOut'}, 0.8).to(o, {z: 9.0, x: 0.3, duration: 2.1, ease: 'sine.inOut'}, 2.2);
});

export const PkEverywhere: React.FC = () => {
  const t = useEpTime(PKB[4]);
  const cam = camE(t - PKB[4]);
  const hud = (
    <>
      {SPOTS.map((s, i) => {
        const sp = toScreen(cam, s.p);
        // لافتتين بس بنفس الوقت: الأوّلات بيختفوا لما يطلع التانيين
        const off = i < 2 ? 1 - P(t, 30.15, 30.4) : 1;
        return <Chip key={i} x={sp.x} y={sp.y + 150} color="#a26bff" op={P(t, s.at, s.at + 0.3) * off} size={42}>{s.label}</Chip>;
      })}
    </>
  );
  return (
    <Stage cam={cam} hud={hud} bloom={0.16} ao={0.6}>
      <group rotation={[0.2, t * 0.4, 0.1]} scale={lerp(0.5, 0.75, P(t, 28.4, 29.4))}>
        <Enzyme active={1} />
      </group>
      {SPOTS.map((s, i) => {
        const k = P(t, s.at - 0.6, s.at + 0.1, 'back.out(1.6)');
        if (k <= 0) return null;
        const p = V(0, 0, 0).lerp(V(...s.p), k);
        return (
          <group key={i} position={p} rotation={[0.3 * i, t * 0.5 + i, 0.2]} scale={0.55 * k}>
            <Enzyme active={1} />
          </group>
        );
      })}
    </Stage>
  );
};

// =====================================================================
// F: المفاجأة — حماية بطانة المعدة (31.6 → 38.2)
// =====================================================================
const camF = track({x: 2.6, y: 3.6, z: 6.2, tx: 0.2, ty: -0.2, tz: 0.4, fov: 30}, (tl, o) => {
  tl.to(o, {x: 2.2, y: 2.3, z: 7.6, tx: 0.2, ty: -0.55, tz: 0.6, duration: 1.4, ease: 'power3.out'}, 0)
    .to(o, {x: 1.4, y: 1.6, z: 6.4, tx: 0.1, ty: -0.2, duration: 2.6, ease: 'sine.inOut'}, 1.4)
    .to(o, {x: 2.0, y: 2.0, z: 7.0, ty: -0.35, duration: 2.6, ease: 'sine.inOut'}, 4.0);
});

export const PkStomach: React.FC = () => {
  const t = useEpTime(PKB[5]);
  const cam = camF(t - PKB[5]);
  const rise = P(t, 33.1, 34.6, 'power2.out');
  const weaken = P(t, 36.9, 38.0, 'power2.inOut');
  const protect = clamp(0.55 + 0.45 * rise - 0.62 * weaken, 0.25, 1);
  const bits = useMemo(() => {
    const r = rng(41);
    return Array.from({length: 26}, () => {
      const x = (r() - 0.5) * 4.0, z = (r() - 0.5) * 2.8;
      return {x, z, y: rugae(x, z) + 0.06 + r() * 0.08, s: 0.035 + r() * 0.03, dl: r() * 0.8};
    });
  }, []);
  const mols = useMemo(() => {
    const r = rng(43);
    return Array.from({length: 7}, () => ({x: (r() - 0.5) * 3.0, z: (r() - 0.5) * 2.0, dl: r() * 0.6, rot: [r() * 6, r() * 6, r() * 6] as [number, number, number]}));
  }, []);
  const sTop = toScreen(cam, V(0.3, 0.45, 1.3));
  const hud = (
    <>
      <BigMark x={540} y={1050} text="!" op={P(t, 31.75, 32.05, 'back.out(2)') * (1 - P(t, 32.9, 33.2))} size={190} />
      <Chip x={sTop.x} y={sTop.y - 120} color={C.cyan} op={P(t, 33.6, 33.9) * (1 - P(t, 37.9, 38.2))} size={42}>طبقة المخاط</Chip>
      <Meter label="حماية البطانة" v={protect} op={P(t, 34.6, 35.0)} color={C.cyan} lowColor={C.orange} />
    </>
  );
  return (
    <Stage cam={cam} hud={hud} ao={0.7}>
      <StomachWall protect={protect} />
      {bits.map((b, i) => {
        const k = P(t, 33.1 + b.dl, 34.2 + b.dl, 'power2.out') * (1 - 0.8 * P(t, 36.8 + b.dl * 0.4, 37.9 + b.dl * 0.3));
        if (k <= 0.01) return null;
        return (
          <mesh key={i} position={[b.x, lerp(b.y - 0.2, b.y, k) + 0.02 * Math.sin(t * 1.5 + i), b.z]} scale={b.s * k}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshPhysicalMaterial color="#ffb347" emissive="#ff7a1a" emissiveIntensity={0.9} roughness={0.3} clearcoat={1} />
          </mesh>
        );
      })}
      {mols.map((m, i) => {
        const k = P(t, 35.6 + m.dl, 37.2 + m.dl, 'power2.out');
        if (k <= 0) return null;
        return (
          <group key={i} position={[m.x, lerp(2.4, rugae(m.x, m.z) + 0.3, k), m.z]} rotation={[m.rot[0] + t, m.rot[1], m.rot[2]]}>
            <Molecule scale={0.065} />
          </group>
        );
      })}
    </Stage>
  );
};

// =====================================================================
// G: مو كل المسكنات نفس الطريقة (38.2 → 44.3) — نوع ثاني بيشتغل عالجهاز العصبي
// =====================================================================
const HUB = V(0.15 + 0.95, -6.6, -0.2);
const camG = track({x: 1.4, y: 1.1, z: 9.4, tx: 1.0, ty: 1.1, tz: 0, fov: 30}, (tl, o) => {
  tl.to(o, {x: 1.6, y: 0.7, z: 10.5, ty: 0.9, duration: 2.2, ease: 'sine.inOut'}, 0)
    .to(o, {x: 1.5, y: -4.8, z: 8.4, tx: 1.1, ty: -5.2, duration: 1.8, ease: 'power3.inOut'}, 2.3)
    .to(o, {x: 1.9, y: -5.0, z: 7.8, duration: 2.0, ease: 'sine.inOut'}, 4.1);
});

export const PkOther: React.FC = () => {
  const t = useEpTime(PKB[6]);
  const cam = camG(t - PKB[6]);
  const block = P(t, 43.2, 44.0);
  const otherK = P(t, 41.4, 43.0, 'power2.inOut');
  const other = V(3.2, -2.5, 1.0).lerp(HUB.clone().add(V(0.42, 0.25, 0.35)), otherK);
  const sHub = toScreen(cam, HUB), sEnz = toScreen(cam, ENZ);
  const hubGeo = useMemo(() => smoothBlob(1, 4, 9, 0.08), []);
  const hud = (
    <>
      <Chip x={sEnz.x} y={sEnz.y + 190} color={C.cyan} op={P(t, 38.6, 38.9) * (1 - P(t, 40.6, 40.9))} size={40}>الإيبوبروفين: عند الالتهاب</Chip>
      <Chip x={toScreen(cam, other).x} y={toScreen(cam, other).y - 120} color="#a26bff" op={P(t, 41.9, 42.2) * (1 - P(t, 43.9, 44.2))} size={40}>مسكّن ثاني</Chip>
    </>
  );
  return (
    <Stage cam={cam} hud={hud} bloom={0.2} ao={0.7}>
      <group position={NERVE_OFF}>
        <NerveTree t={t} pulse={0.9 - 0.5 * block} />
      </group>
      <group position={ENZ} rotation={[0.2, -0.9, 0.1]} scale={ENZ_S}>
        <Enzyme active={0.4} />
        <group position={ENZYME_POCKET.clone().multiplyScalar(1.05)} rotation={[0.4, 0.8, 0.2]}>
          <Molecule scale={0.15} />
        </group>
      </group>
      {/* عقدة تمثّل معالجة الإشارة بالجهاز العصبي (مبسّطة) */}
      <mesh geometry={hubGeo} position={HUB} scale={[0.85, 0.6, 0.7]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#e9dc5a" roughness={0.35} clearcoat={0.9} sheen={0.5} sheenColor="#fff2a8" emissive="#a26bff" emissiveIntensity={0.25 * block} />
      </mesh>
      {otherK > 0 && (
        <group position={other} rotation={[t, t * 0.6, 0.3]}>
          <Molecule scale={0.1} kind="other" />
        </group>
      )}
      {block > 0.05 && <PainPulse at={[HUB.x, HUB.y, HUB.z + 0.6]} normal={[0, 0, 1]} size={1.8} t={t - 43.2} period={1.3} count={2} alpha={block * 0.8} col="#a26bff" core="#e2c9ff" />}
    </Stage>
  );
};

// =====================================================================
// H: الألم خف… بس السبب؟ (44.3 → 48.75) — الركبة
// =====================================================================
const camH = track({x: KNEE_W.x + 0.2, y: KNEE_W.y + 0.4, z: KNEE_W.z + 7.0, tx: KNEE_W.x, ty: KNEE_W.y + 0.4, tz: KNEE_W.z, fov: 30}, (tl, o) => {
  tl.to(o, {x: KNEE_W.x - 0.15, z: KNEE_W.z + 6.2, duration: 2.0, ease: 'sine.inOut'}, 0).to(o, {x: KNEE_W.x + 0.05, y: KNEE_W.y + 0.2, z: KNEE_W.z + 5.0, ty: KNEE_W.y + 0.15, duration: 2.4, ease: 'power2.inOut'}, 2.0);
});

export const PkCause: React.FC = () => {
  const t = useEpTime(PKB[7]);
  const cam = camH(t - PKB[7]);
  const ease = P(t, 45.8, 46.8, 'power2.inOut');
  const reveal = P(t, 46.9, 47.4, 'power2.out');
  const sK = toScreen(cam, KNEE_W);
  const hud = (
    <>
      <Meter label="الألم" v={lerp(0.85, 0.15, ease)} op={P(t, 44.5, 44.9)} color={C.red} lowColor={C.cyan} />
      <Ring x={sK.x} y={sK.y} r={150} op={reveal} color={C.orange} dashed t={t} />
      <Chip x={sK.x} y={sK.y - 230} color={C.orange} op={reveal} size={44}>الالتهاب؟</Chip>
    </>
  );
  return (
    <Stage cam={cam} hud={hud} shadow={9}>
      {/* الألم بيخف (النبضات بتهدى)، بس بيضل احمرار صغير بالعمق = السبب ممكن يكون لسا موجود */}
      <Knee t={t} pain={lerp(1, 0.55, ease)} rings={1 - ease} r={lerp(1, 0.55, ease)} t0={44.3} />
    </Stage>
  );
};

// =====================================================================
// I: الرجعة (48.75 → 54.2) — نفس لقطة البداية
// =====================================================================
const camI = track({x: PILL_A.x + 1.0, y: PILL_A.y + 0.9, z: PILL_A.z + 4.2, tx: PILL_A.x, ty: PILL_A.y, tz: PILL_A.z, fov: 30}, (tl, o) => {
  const end = pillShot(PILL_A);
  tl.to(o, {...end, duration: 3.6, ease: 'power2.inOut'}, 0.4);
});

export const PkLoop: React.FC = () => {
  const t = useEpTime(PKB[8]);
  const cam = camI(t - PKB[8]);
  const sP = toScreen(cam, PILL_A);
  const wave = P(t, 51.2, 51.5);
  const hud = (
    <>
      <NoPin x={sP.x} y={sP.y - 230} op={P(t, 49.7, 50.0) * (1 - P(t, 51.1, 51.4))} cross={P(t, 50.1, 50.5, 'power2.out')} />
    </>
  );
  // آخر فريم = أول فريم بالهوك (pillPose(0)) عشان اللوب
  const pp = pillPose(Math.max(0, t - 54.2 + 0.0001) + 0);
  const spin = 0.35 * (1 - P(t, 49, 53.6, 'sine.inOut'));
  return (
    <Stage cam={cam} hud={hud}>
      <group position={pp.pos} rotation={[pp.rot[0], pp.rot[1] + spin * 6, pp.rot[2]]} scale={0.62}>
        <Pill />
      </group>
      {wave > 0 && <PainPulse at={[PILL_A.x, PILL_A.y, PILL_A.z]} normal={[0.1, 0.25, 1]} size={2.4} t={t - 51.2} period={1.4} count={3} alpha={wave * (1 - P(t, 53.2, 53.9))} col="#21b4f2" core="#bff2ff" />}
    </Stage>
  );
};

export const PK_SCENES = [PkHook, PkSwallow, PkBlood, PkNerve, PkEverywhere, PkStomach, PkOther, PkCause, PkLoop];
export {camAt};
