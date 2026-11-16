import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {BrandBackground, Cam, CamRig, Post, StudioEnv} from '../../three/common';
import {HdriEnv, PBRTable, Prop} from '../../three/assets';
import {FPS, H, P, W, lerp, rng, shake} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {Toon} from '../toon/toon';
import {camSpline, drift, rbox} from '../toon/world';
import {Cerebrum} from '../yawn/Brain';
import {AxonBundle, Capillary, Collagen, Motes, Pulse, Y0, Y1, fiberPoint, glowTex, saltatory, useFibers} from './nerve';
import {Gauge, InkGroup, Oscilloscope, SkinPins, SkinSurface} from './worlds';
import {Hero, HeroPose, SCIENTIST_LOOK, handBasis, mid, pinchLocal, sitOnLeg, standWince} from './hero';
import {Cuff, Electrode, LegPins, SCI_POS, SCI_YAW, VOLUNTEER_LOOK, mixPose, scientistReach, volunteer} from './cast';
import {NightRoom} from './TingleHero';

/** حدود المشاهد (ثواني) من توقيت whisper */
export const TB = [0, 6.6, 19.9, 24.0, 33.4, 36.7, 41.8, 48.8, 53.9, 57.2, 61.7];
export const END = TB[TB.length - 1];
/** الهوك: أول 2.5 ث جوا العصب (دفعات الوخز البرتقالية)، وبعدين zoomBlur للصالون مع «لما تقعد عليها؟» */
export const HOOK_CUT = 2.5;
/** حدود المشاهد بالتركيب (TB + الهوك). بدون لوب: الغطسة لجوا العصب بالآخر بانت مفروضة، فانشالت */
export const SB = [0, HOOK_CUT, ...TB.slice(1)];

/* ───────────────────────── الصالون بالليل ───────────────────────── */

/** كادر واسع: الشاب كله عالكنباية */
export const C0: Cam = {x: 1.0, y: 1.32, z: 2.5, tx: -0.05, ty: 0.92, tz: 0, fov: 36};

const RoomLights: React.FC = () => (
  <>
    <ambientLight intensity={0.5} color="#51648c" />
    <directionalLight position={[-3, 3, -2]} intensity={1.4} color="#7fc8ff" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-bias={-0.0004} />
    <directionalLight position={[2.5, 2.5, 3]} intensity={0.7} color="#ffb27a" />
    <directionalLight position={[1.2, 2.2, 3.5]} intensity={1.1} color="#a9c2ee" />
  </>
);

const RoomCanvas: React.FC<{cam: Cam; t: number; children: React.ReactNode; focus?: [number, number, number]; aberr?: number}> = ({cam, t, children, focus = [0, 0.9, 0], aberr = 0}) => (
  <AbsoluteFill style={{background: '#0a0f18'}}>
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <BrandBackground fog={[4, 12]} fogColor="#0c1220" />
      <CamRig cam={cam} offsetY={160} />
      <RoomLights />
      <NightRoom t={t} />
      {children}
      <Post focus={focus} focusRange={2.6} bokeh={2.2} bloom={0.9} bloomThreshold={0.8} vignette={0.6} aberration={aberr} />
    </ThreeCanvas>
  </AbsoluteFill>
);

/** وجه بيلتفت لرجله لما يحس بالوخز، وبيرجع للجوال */
const lookAtLeg = (p: HeroPose, k: number): HeroPose => {
  if (k <= 0) return p;
  return {...p, head: [p.head[0] + 0.18 * k, p.head[1] + 0.42 * k, p.head[2]], face: {...p.face, brow: p.face.brow + 0.35 * k, open: p.face.open + 0.25 * k, lx: p.face.lx + 0.5 * k, ly: p.face.ly + 0.3 * k}};
};

/** 0–6.6: قاعد على رجله، وخزات ضو على رجله؛ «مو جاي من رجلك» ← أشعة؛ الكاميرا بتغطس لعند الركبة */
export const SceneRoomHook: React.FC = () => {
  const t = useEpTime(TB[0]);
  const look = P(t, 2.7, 3.4, 'sine.inOut') * (1 - P(t, 4.4, 5.2, 'sine.inOut'));
  const p = lookAtLeg(sitOnLeg(t), look);
  const xray = P(t, 4.45, 5.2, 'power2.inOut');
  const pins = 1 - P(t, 4.5, 5.0);
  // بيبلّش بعد الهوك (2.5 ث): الشاب كله عالكنباية مع «لما تقعد عليها؟»، وبعدها بتغطس للركبة
  const cam = camSpline([
    {t: HOOK_CUT, p: [C0.x, C0.y, C0.z], q: [C0.tx, C0.ty, C0.tz], fov: C0.fov},
    {t: 3.6, p: [0.85, 1.22, 2.15], q: [0.0, 0.86, 0.05], fov: 35},
    {t: 5.3, p: [0.75, 1.0, 1.55], q: [0.08, 0.72, 0.15], fov: 33},
    {t: 6.9, p: [0.75, 1.05, 1.5], q: [0.1, 0.66, 0.2], fov: 31},
  ])(t);
  const c = drift(cam, t, P(t, HOOK_CUT, HOOK_CUT + 1.5));
  return (
    <RoomCanvas cam={c} t={t} focus={[0.05, 0.75, 0.15]}>
      <Hero p={p} phone={1} xray={xray} />
      <LegPins p={p} side={1} t={t} on={pins} />
    </RoomCanvas>
  );
};

/** 19.9–24: بيقوم، رجله اليمين نايمة بتلتوي، وأقوى وخز */
const STAND0: HeroPose = {
  ...standWince(0),
  pelvis: [0, 0.92, 0.35], neck: [0, 1.46, 0.36], head: [0.15, 0, 0],
  kneeR: [0.1, 0.5, 0.38], ankleR: [0.12, 0.08, 0.35], footR: [0, 0, 0],
  kneeL: [-0.1, 0.5, 0.38], ankleL: [-0.12, 0.08, 0.35], footL: [0, 0, 0],
  elbowR: [0.24, 1.08, 0.42], handR: [0.18, 0.92, 0.52], elbowL: [-0.24, 1.08, 0.42], handL: [-0.18, 0.92, 0.52],
  face: {open: 0.85, brow: 0.5, mouth: 0.15, wince: 0, lx: 0, ly: 0.6},
};
export const SceneRoomStand: React.FC = () => {
  const t = useEpTime(TB[2]);
  const up = P(t, 19.95, 20.9, 'power2.inOut');
  const buckle = P(t, 21.3, 21.8, 'back.out(2)');
  let p = mixPose(sitOnLeg(t), STAND0, up);
  p = mixPose(p, standWince(t), buckle);
  const pins = P(t, 21.5, 22.1) * 1.6;
  const sh = shake(t, [[21.75, 0.035]]);
  const cam = camSpline([
    {t: 19.9, p: [1.0, 1.4, 3.0], q: [0.0, 1.0, 0.1], fov: 36},
    {t: 21.5, p: [1.0, 1.4, 3.9], q: [0.0, 1.12, 0.35], fov: 36},
    {t: 24.0, p: [0.8, 1.25, 3.4], q: [0.05, 1.0, 0.4], fov: 34},
  ])(t);
  return (
    <RoomCanvas cam={{...cam, x: cam.x + sh.x, y: cam.y + sh.y, roll: sh.r * 0.02}} t={t} focus={[0, 0.8, 0.4]} aberr={0.0012 * P(t, 21.7, 21.8) * (1 - P(t, 21.9, 22.4))}>
      <Hero p={p} phone={1 - up} />
      <LegPins p={p} side={1} t={t} on={pins} n={70} />
    </RoomCanvas>
  );
};

/** 57.2–61.7: رجعة للكنباية؛ «مخك» ← الراس بالأشعة والمخ عم يضوي؛ وآخر فريم = أول فريم */
export const SceneRoomLoop: React.FC = () => {
  const t = useEpTime(TB[9]);
  const tl = t - END; // نفس طور التنفّس والوخزات تبع أول فريم
  const p = sitOnLeg(tl);
  const xray = 0.75 * P(t, 58.9, 59.5) * (1 - P(t, 60.6, 61.3));
  const cam = camSpline([
    {t: 57.2, p: [0.65, 1.48, 1.95], q: [0.0, 1.14, -0.02], fov: 33},
    {t: 59.6, p: [0.75, 1.42, 2.15], q: [0.0, 1.06, -0.02], fov: 34},
    {t: END, p: [C0.x, C0.y, C0.z], q: [C0.tx, C0.ty, C0.tz], fov: C0.fov},
  ])(t);
  return (
    <RoomCanvas cam={drift(cam, tl, 1 - P(t, END - 1.5, END))} t={tl} focus={[0, 1.0, 0]}>
      <Hero p={p} phone={1} xray={xray} />
      <LegPins p={p} side={1} t={tl} on={1} />
    </RoomCanvas>
  );
};

/* ───────────────────────── جوا العصب ───────────────────────── */

type NerveSt = {sq: number; starve: number; block: number; dim: number; flow: number; tr: number; quiet?: number; burst?: number; burst0?: number; burstSpread?: number; ink?: number; skin?: number};

const integrate = (f: (x: number) => number, t0: number, t1: number) => {
  let s = 0;
  const dt = 1 / 30;
  for (let x = t0; x < t1; x += dt) s += dt * f(x);
  return s;
};

const NerveLights: React.FC<{dim: number; glow: number}> = ({dim, glow}) => (
  <>
    <StudioEnv warm={0.8} />
    <ambientLight intensity={0.35 * (1 - 0.4 * dim)} color="#9fb6d8" />
    <directionalLight position={[3, 6, 5]} intensity={2.2 * (1 - 0.45 * dim)} color="#ffe2c4" />
    <directionalLight position={[-5, -2, -4]} intensity={1.6} color="#5ad1ff" />
    <pointLight position={[0, 0, 0]} intensity={4 * glow} color="#ff8a3d" distance={4} />
  </>
);

/** عالم العصب: ألياف، شعيرات دم، كولاجين، إشارات سماوية (عادية) وبرتقالية (دفعات من النص) */
const NerveWorld: React.FC<{t: number; st: NerveSt; cam: Cam; focus?: [number, number, number]; offsetY?: number; children?: React.ReactNode}> = ({t, st, cam, focus = [0, 0.4, 0], offsetY = 120, children}) => {
  const fibers = useFibers();
  const normal = useMemo(() => {
    const r = rng(11);
    return fibers.flatMap((_, fi) => [0, 1, 2].map(() => ({fi, ph: r(), sp: 3.6 + r() * 1.2})));
  }, [fibers]);
  const bursts = useMemo(() => {
    const r = rng(23);
    return Array.from({length: 140}, (_, k) => ({fi: Math.floor(r() * fibers.length), dt: k * 0.11 + r() * 0.12, y0: (r() - 0.5) * 1.5, n: 4 + Math.floor(r() * 5), gap: 0.03 + r() * 0.02, sp: (r() < 0.82 ? 1 : -1) * (6 + r() * 3)}));
  }, [fibers]);
  const L = Y1 - Y0;
  const pulses: React.ReactNode[] = [];
  normal.forEach((n, i) => {
    const y = Y0 + ((((n.ph * L + st.tr * n.sp) % L) + L) % L);
    const pass = y > -0.5 ? 1 - st.block : 1;
    const edge = Math.min(1, (y - Y0) / 1.5, (Y1 - y) / 1.5);
    const a = pass * (1 - 0.6 * st.starve) * (1 - st.dim) * (1 - (st.quiet ?? 0)) * Math.max(0, edge);
    pulses.push(<Pulse key={'n' + i} p={fiberPoint(fibers[n.fi], saltatory(fibers[n.fi], y), st.sq)} color="#5ad1ff" a={a} size={1.25} />);
  });
  if ((st.burst ?? 0) > 0) {
    const b0 = st.burst0 ?? 0;
    bursts.forEach((b, k) => {
      const tb = b0 + b.dt * (st.burstSpread ?? 1);
      for (let j = 0; j < b.n; j++) {
        const age = t - (tb + j * b.gap);
        if (age < 0 || age > 2.4) continue;
        const y = b.y0 + age * b.sp;
        if (y > Y1 - 0.5 || y < Y0 + 0.5) continue;
        const born = Math.min(1, age / 0.08);
        pulses.push(<Pulse key={`b${k}_${j}`} dir={Math.sign(b.sp)} p={fiberPoint(fibers[b.fi], y, st.sq)} color="#ff8a3d" a={born * (st.burst ?? 0) * Math.min(1, (Y1 - y) / 2)} size={1.35} />);
      }
    });
  }
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1}>
        <BrandBackground fog={[5, 16]} fogColor="#101826" />
        <CamRig cam={cam} offsetY={offsetY} />
        <NerveLights dim={st.dim} glow={0.6 * (st.burst ?? 0)} />
        <AxonBundle fibers={fibers} sq={st.sq} starve={st.starve} ink={st.ink ?? 0} />
        <Collagen sq={st.sq} />
        <Capillary k={0} sq={st.sq} flow={st.flow} ink={st.ink ?? 0} near={[cam.x, cam.y, cam.z]} />
        <Capillary k={1} sq={st.sq} flow={st.flow} ink={st.ink ?? 0} near={[cam.x, cam.y, cam.z]} />
        <Motes t={t} />
        {pulses}
        {children}
        <Post focus={focus} focusRange={2.2} bokeh={4} bloom={1.1} bloomThreshold={0.7} vignette={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 6.6–19.9: إشارات ماشية ← الضغط بيعصر العصب والعروق ← بيجوع للأكسجين ← بيوقف ينقل ← «رجلك تنام» */
export const SceneNerveSqueeze: React.FC = () => {
  const t = useEpTime(TB[1]);
  const sq = P(t, 10.75, 11.9, 'power2.inOut');
  const flowK = (x: number) => 1 - 0.97 * P(x, 12.4, 13.8);
  const starve = P(t, 14.9, 16.6);
  const block = P(t, 17.1, 17.9);
  const dim = 0.75 * P(t, 18.7, 19.7);
  const speed = (x: number) => 1 - 0.55 * P(x, 17.1, 17.9) - 0.4 * P(x, 18.7, 19.7);
  const tr = integrate(speed, TB[1], t);
  const flow = integrate(flowK, TB[1], t);
  const cam = camSpline([
    {t: 6.6, p: [0.4, -5.2, 2.4], q: [0, -1.5, 0], fov: 40},
    {t: 9.5, p: [1.6, -2.6, 3.4], q: [0, -0.3, 0], fov: 40},
    {t: 12.2, p: [2.4, -1.2, 3.6], q: [0, 0.1, 0], fov: 38},
    {t: 14.5, p: [-1.2, -0.6, 3.6], q: [-0.6, 0.2, 0], fov: 38},
    {t: 17.2, p: [-2.2, -1.6, 4.6], q: [0, 0.2, 0], fov: 38},
    {t: 20.2, p: [-1.4, -2.4, 5.8], q: [0, 0.3, 0], fov: 38},
  ])(t);
  return <NerveWorld t={t} st={{sq, starve, block, dim, flow, tr}} cam={cam} focus={[0, -0.2, 0]} />;
};

/** 36.7–41.8: بعد ما فكّوا الرباط: الإشارات بتنولد لحالها دفعات من نص العصب */
export const SceneNerveBurst: React.FC = () => {
  const t = useEpTime(TB[5]);
  const tr = integrate(() => 1, TB[5], t);
  const cam = camSpline([
    {t: 36.7, p: [0.2, 0.2, 1.6], q: [0, 0.8, 0], fov: 44},
    {t: 38.6, p: [1.4, -0.6, 3.0], q: [0, 0.6, 0], fov: 40},
    {t: 41.9, p: [2.2, -1.4, 4.6], q: [0, 0.8, 0], fov: 38},
  ])(t);
  return <NerveWorld t={t} st={{sq: 0, starve: 0.55, block: 0, dim: 0.12, quiet: 0.85, flow: tr, tr, burst: 1, burst0: 36.55}} cam={cam} focus={[0, 0.6, 0]} />;
};

/** الهوك: جوا العصب، دفعات وخز برتقالية ماشية والكاميرا عم تزحط لقدام. */
const NerveHookView: React.FC<{tl: number}> = ({tl}) => {
  const tr = tl + 12;
  const cam = camSpline([
    {t: -1, p: [1.0, -0.6, 2.8], q: [0, 0.5, 0], fov: 44},
    {t: 0, p: [0.75, -0.3, 2.35], q: [0, 0.6, 0], fov: 43},
    {t: HOOK_CUT + 0.4, p: [0.4, 0.15, 1.85], q: [0, 0.95, 0], fov: 41}, // مش قريب كتير: نبضة ماشية جنب الكاميرا بتعمل وهج كبير (ممنوع وميض)
  ])(tl);
  return <NerveWorld t={tl} st={{sq: 0, starve: 0.3, block: 0, dim: 0.1, quiet: 0.55, flow: tr, tr, burst: 0.8, burst0: -1.6}} cam={cam} focus={[0, 0.5, 0]} />;
};
export const SceneNerveHook: React.FC = () => <NerveHookView tl={useEpTime(0)} />;

/** صورة الكفر: نفس عالم الهوك، عقدة عصب بتضوي بدفعة وخز برتقالية، بالنص السفلي من الكادر */
export const TingleCoverArt: React.FC<{tl?: number; cam?: Cam; focus?: [number, number, number]}> = ({tl = 2.0, cam = {x: 1.4, y: -0.6, z: 3.0, tx: 0, ty: 0.6, tz: 0, fov: 40}, focus = [0, 0.6, 0]}) => (
  <NerveWorld t={tl} st={{sq: 0, starve: 0.3, block: 0, dim: 0.1, quiet: 0.55, flow: tl + 12, tr: tl + 12, burst: 1, burst0: -1.6}}
    cam={cam} focus={focus} offsetY={300} />
);

/** طبقة الجلد بالقاع: هالة دافية أفقية بطبقات، والألياف بتختفي جواتها */
const SkinGlow: React.FC<{y: number}> = ({y}) => {
  const tex = glowTex();
  return (
    <group position={[0, y, 0]}>
      {[0, 0.35, 0.7, 1.05].map((d, i) => (
        <mesh key={i} position={[0, -d, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9 - i, 9 - i]} />
          <meshBasicMaterial map={tex} color="#e7a088" transparent opacity={0.42 - 0.06 * i} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/** 41.8–48.8: لقطة واسعة: طرف العصب عند الجلد هادي، والدفعات طالعة من الجزء الباهت بالنص */
export const SceneNerveWide: React.FC = () => {
  const t = useEpTime(TB[6]);
  const tr = integrate(() => 1, TB[6], t);
  const pale = 0.55 + 0.4 * P(t, 47.2, 48.2);
  const cam = camSpline([
    {t: 41.8, p: [3.0, -1.6, 6.2], q: [0, -0.8, 0], fov: 40},
    {t: 43.6, p: [2.6, -3.2, 5.6], q: [0, -5.7, 0], fov: 40},
    {t: 45.3, p: [2.6, -0.8, 4.6], q: [0, -0.2, 0], fov: 38},
    {t: 48.9, p: [1.8, 0.4, 3.6], q: [0, 0.2, 0], fov: 38},
  ])(t);
  return (
    <NerveWorld t={t} st={{sq: 0, starve: pale, block: 0, dim: 0.12, quiet: 0.9, flow: tr, tr, burst: 1, burst0: 41.4}} cam={cam} focus={[0, -1.2, 0]}>
      {/* الجلد تحت: ضو دافي ناعم بتختفي فيه أطراف الألياف (بلا أرض مسطّحة) */}
      <SkinGlow y={-6.0} />
    </NerveWorld>
  );
};

/* ───────────────────────── المختبر 1980 ───────────────────────── */

const LabRoom: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[12, 12]} /><meshToonMaterial color="#1b2335" /></mesh>
    <mesh position={[0, 2.2, -1.4]} receiveShadow><planeGeometry args={[12, 4.4]} /><meshToonMaterial color="#26324a" /></mesh>
    {/* بلاط حيط تمانينات + ساعة حيط */}
    {Array.from({length: 9}, (_, i) => <mesh key={i} position={[-4 + i, 0.9, -1.39]}><planeGeometry args={[0.96, 1.6]} /><meshToonMaterial color={i % 2 ? '#2e3d58' : '#2a3852'} /></mesh>)}
    <group position={[-1.3, 2.4, -1.37]}>
      <Toon color="#e9e3d4" line={1}><cylinderGeometry args={[0.24, 0.24, 0.04, 40]} /></Toon>
    </group>
    {/* الطاولة */}
    <Toon color="#7a5a3e" geometry={rbox(1.25, 0.06, 0.8, 0.02)} position={[0.0, 0.79, 0.62]} line={1} />
    {[[-0.56, 0.28], [0.56, 0.28], [-0.56, 0.96], [0.56, 0.96]].map(([x, z], i) => (
      <Toon key={i} color="#4a3626" position={[x, 0.38, z]} line={0.7}><cylinderGeometry args={[0.03, 0.03, 0.76, 10]} /></Toon>
    ))}
    {/* كرسي المتطوع */}
    <Toon color="#3a4660" geometry={rbox(0.42, 0.06, 0.42, 0.03)} position={[0, 0.5, 0.0]} line={0.9} />
    <Toon color="#3a4660" position={[0, 0.25, 0]} line={0.7}><cylinderGeometry args={[0.03, 0.05, 0.5, 10]} /></Toon>
  </group>
);

/** 24.0–33.4: المتطوع، رباط الضغط بينفخ، الإبرة بتفوت بالعصب، بيفكّوا الرباط، عدّاد نص دقيقة */
export const SceneLab: React.FC = () => {
  const t = useEpTime(TB[3]);
  const inflate = P(t, 26.6, 27.9, 'power2.out') * (1 - P(t, 30.9, 31.6, 'power2.in'));
  const reach = P(t, 28.7, 29.7, 'power2.inOut');
  const vp = volunteer(t);
  const sp = scientistReach(t, reach);
  const sh = mid(vp.neck, vp.neck, 0, [0.165, -0.07, 0]);
  // نقطة على الساعد (بين الكوع والرسغ) — هون العصب
  const fore = mid(vp.elbowR, vp.handR, 0.55, [0, 0.045, 0]);
  const tip: [number, number, number] = [fore[0] + 0.02 * (1 - reach), fore[1] + 0.12 * (1 - reach) - 0.012 * reach, fore[2]];
  const xr = 0.32 * P(t, 29.2, 29.8) * (1 - P(t, 30.7, 31.2));
  // إيد العالم ماسكة طرف الإبرة الفوقاني (من إحداثيات العالم لإطار العالِم المدوّر)
  // مقبض الإبرة الأحمر (نص المقبض) — هون بيلتقي الإبهام والسبابة
  const grip: [number, number, number] = [tip[0] + Math.sin(0.5) * 0.118, tip[1] + Math.cos(0.5) * 0.118, tip[2]];
  const gL = new THREE.Vector3(grip[2] - SCI_POS[2], grip[1], SCI_POS[0] - grip[0]);
  const shL = new THREE.Vector3(sp.neck[0] + 0.165, sp.neck[1] - 0.07, sp.neck[2]);
  // الكوع مثني لتحت وبرّا، والرسغ بينحسب لحتى نقطة المسكة تجي عالمقبض بالزبط
  const elbL = shL.clone().lerp(gL, 0.45).add(new THREE.Vector3(0.08, -0.12, -0.02));
  let wrL = gL.clone().add(elbL.clone().sub(gL).normalize().multiplyScalar(0.11));
  for (let k = 0; k < 3; k++) {
    const b = handBasis([wrL.x, wrL.y, wrL.z], [elbL.x, elbL.y, elbL.z], sp.pelvis, 1);
    const pl = pinchLocal(1);
    wrL = gL.clone().sub(b.x.clone().multiplyScalar(pl.x)).sub(b.y.clone().multiplyScalar(pl.y)).sub(b.f.clone().multiplyScalar(pl.z));
  }
  sp.handR = [wrL.x, wrL.y, wrL.z];
  sp.elbowR = [elbL.x, elbL.y, elbL.z];
  sp.pinchR = true;
  // من أول المشهد قريب عالذراع والرباط وعدّاد الضغط (الشخصيات بالخلفية برّا الفوكس)،
  // والكاميرا ما بتوقف: بتزحط على الذراع لحد الإبرة
  const cam = camSpline([
    {t: 24.0, p: [-0.35, 1.55, 2.0], q: [0.25, 1.0, 0.45], fov: 34},
    {t: 26.5, p: [-0.3, 1.42, 1.75], q: [0.25, 1.0, 0.5], fov: 32},
    {t: 28.2, p: [-0.28, 1.36, 1.62], q: [0.27, 0.95, 0.56], fov: 31},
    {t: 30.2, p: [-0.25, 1.32, 1.55], q: [0.26, 0.92, 0.58], fov: 31},
    {t: 31.45, p: [-0.22, 1.3, 1.58], q: [0.22, 0.92, 0.58], fov: 31},
    {t: 31.95, p: [0.05, 1.08, 1.4], q: [-0.34, 1.0, 0.58], fov: 30},
    {t: 33.7, p: [-0.12, 1.03, 1.04], q: [-0.34, 1.0, 0.58], fov: 27},
  ])(t);
  const mm = 200 * inflate;
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[4, 12]} fogColor="#0e1524" />
        <HdriEnv file="assets/brown_photostudio_02_1k.hdr" intensity={0.35} />
        <CamRig cam={drift(cam, t, 0.6)} offsetY={160} />
        <ambientLight intensity={0.55} color="#7a8fb8" />
        <directionalLight position={[2, 4, 3]} intensity={1.6} color="#ffe6c8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-bias={-0.0004} />
        <directionalLight position={[-3, 2, -2]} intensity={1.0} color="#5ad1ff" />
        {/* توهج أخضر من شاشة جهاز التسجيل */}
        <pointLight position={[-0.33, 1.0, 0.66]} intensity={0.35} distance={0.45} color="#7dffb0" />
        <LabRoom />
        <Hero p={vp} look={VOLUNTEER_LOOK} xray={xr} />
        <Cuff sh={sh} elbow={vp.elbowR} inflate={inflate} />
        <group position={SCI_POS} rotation={[0, SCI_YAW, 0]}>
          <Hero p={sp} look={SCIENTIST_LOOK} />
        </group>
        <Electrode tip={tip} />
        <InkGroup>
          <group position={[-0.34, 0.82, 0.36]} rotation={[0, 0.45, 0]} scale={0.34}>
            <Oscilloscope t={t} burst={0.12} />
          </group>
          <group position={[0.5, 0.96, 0.95]} rotation={[-0.3, -0.35, 0]} scale={0.2}>
            <Gauge mmHg={mm} />
          </group>
        </InkGroup>
        <Prop url="assets/vintage_microscope/vintage_microscope_1k.gltf" size={0.4} position={[-0.48, 0.82, 0.86]} rotation={[0, 0.9, 0]} />
        <Post focus={[0.3, 0.9, 0.5]} focusRange={1.6} bokeh={2.2} bloom={0.85} bloomThreshold={0.8} vignette={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 33.4–36.7: شاشة راسم الإشارات من قريب: خط هادي ← «صحي» ← دفعات؛ الكاميرا بتفوت جوا الشاشة */
export const SceneScope: React.FC = () => {
  const t = useEpTime(TB[4]);
  const burst = P(t, 33.7, 34.0) * (0.55 + 0.45 * P(t, 34.6, 36.2));
  const push = P(t, 33.4, 36.9, 'power2.in');
  // «صحي» (33.75): هزة خفيفة للكاميرا مع أول دفعة
  const sh = shake(t, [[33.75, 0.02]]);
  const c0: Cam = {x: lerp(0.32, 0.02, push), y: lerp(0.62, 0.56, push), z: lerp(1.5, 0.66, push), tx: -0.28, ty: 0.56, tz: 0.55, fov: lerp(32, 26, push)};
  const cam: Cam = {...c0, x: c0.x + sh.x, y: c0.y + sh.y, roll: sh.r * 0.02};
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1}>
        <BrandBackground fog={[3, 9]} fogColor="#0e1524" />
        <HdriEnv file="assets/brown_photostudio_02_1k.hdr" intensity={0.5} />
        <CamRig cam={cam} offsetY={60} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[1.5, 3, 2]} intensity={1.4} color="#ffe2c4" />
        <pointLight position={[-0.28, 0.56, 1.0]} intensity={1.2 + 1.5 * burst} distance={2} color="#7dffb0" />
        <InkGroup>
          <Oscilloscope t={t} burst={burst} />
        </InkGroup>
        <Post focus={[-0.28, 0.56, 0.58]} focusRange={0.6} bokeh={3} bloom={1.0} bloomThreshold={0.7} vignette={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/* ───────────────────────── المخ والجلد ───────────────────────── */

/** 48.8–53.9: الإشارات طالعة بالحبل الشوكي للمخ؛ المخ بيضوي؛ وبيرجّع "خريطة" لتحت للرجل */
export const SceneBrain: React.FC = () => {
  const t = useEpTime(TB[7]);
  const S = 1.25;
  const arcs = useMemo(() => {
    const r = rng(8);
    return Array.from({length: 30}, () => {
      const a = new THREE.Vector3(r() - 0.5, r() - 0.2, r() - 0.5).normalize();
      const b = new THREE.Vector3(r() - 0.5, r() * 0.8, r() - 0.5).normalize();
      return {a, b, ph: r(), sp: 0.4 + r() * 0.35};
    });
  }, []);
  const arrive = P(t, 49.6, 50.6);
  const project = P(t, 51.7, 52.6) * (1 - P(t, 53.5, 53.95));
  const cord = Array.from({length: 9}, (_, k) => {
    const u = (t * 0.9 + k / 9) % 1;
    return <Pulse key={'c' + k} p={new THREE.Vector3(0, lerp(-3.4, -0.9, u), lerp(-0.85, -0.55, u))} color="#ff8a3d" a={Math.sin(u * Math.PI)} size={0.55} />;
  });
  const surf = arcs.map((c, i) => {
    const u = (c.ph + t * c.sp) % 1;
    const d = new THREE.Vector3().copy(c.a).lerp(c.b, u).normalize();
    const p = new THREE.Vector3(d.x * 0.78, d.y * 0.66, d.z * 0.99).multiplyScalar(S);
    return <Pulse key={i} p={p} color="#ff8a3d" a={arrive * Math.sin(u * Math.PI)} size={0.42} />;
  });
  // شعاع "إسقاط" نازل من المخ لتحت (باتجاه الرجل)
  const beam = Array.from({length: 7}, (_, k) => {
    const u = ((t - 51.7) * 1.4 + k / 7) % 1;
    return <Pulse key={'p' + k} dir={-1} p={new THREE.Vector3(0.15 * Math.sin(k), lerp(-0.2, -4.2, u), lerp(0.2, 0.6, u))} color="#ffb070" a={project * Math.sin(u * Math.PI)} size={0.7} />;
  });
  const orbit = lerp(0.65, 1.05, P(t, 48.8, 54, 'sine.inOut'));
  const dist = lerp(7.0, 6.0, P(t, 48.8, 51, 'sine.inOut')) + 0.9 * P(t, 51.6, 53.9, 'sine.inOut');
  const cam: Cam = {x: Math.sin(orbit) * dist, y: lerp(-0.6, 0.5, P(t, 48.8, 50.6, 'sine.inOut')) - 0.8 * P(t, 51.8, 53.9, 'sine.inOut'), z: Math.cos(orbit) * dist, tx: 0, ty: lerp(-1.4, -0.2, P(t, 48.8, 50.6, 'sine.inOut')) - 1.4 * P(t, 51.8, 53.9, 'sine.inOut'), tz: 0, fov: 36};
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1}>
        <BrandBackground fog={[5, 13]} fogColor="#121a28" />
        <CamRig cam={cam} offsetY={200} />
        <StudioEnv warm={0.8} />
        <ambientLight intensity={0.3} color="#a9bcd8" />
        <directionalLight position={[3, 4, 3]} intensity={2.2} color="#ffe2c8" />
        <directionalLight position={[-4, 1, -4]} intensity={2.2} color="#5ad1ff" />
        <pointLight position={[0.4, 0.4, 2.2]} intensity={2.2 * arrive} distance={4} color="#ff9a55" />
        <group scale={S}><Cerebrum /></group>
        <mesh position={[0, -2.2, -0.72]} rotation={[0.08, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.07, 2.9, 32]} />
          <meshPhysicalMaterial color="#d3a597" roughness={0.5} sheen={0.6} sheenColor="#ffd2c4" clearcoat={0.3} />
        </mesh>
        {cord}
        {surf}
        {beam}
        <Post focus={[0, -0.3, 0]} focusRange={4} bokeh={2} bloom={1.0} bloomThreshold={0.72} vignette={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 53.9–57.2: الجلد من قريب: المخ "بيرسم" الوخزات — نقط ضو بتطلع مع «وخزات مثل الدبابيس» */
export const SceneSkin: React.FC = () => {
  const t = useEpTime(TB[8]);
  const on = 0.35 + 0.65 * P(t, 55.3, 55.8);
  const push = P(t, 53.9, 57.4, 'sine.inOut');
  const cam: Cam = {x: lerp(-0.25, 0.15, push), y: lerp(1.35, 0.95, push), z: lerp(1.2, 0.8, push), tx: 0, ty: 0, tz: -0.2, fov: 34};
  return (
    <AbsoluteFill style={{background: '#0a0f18'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
        <BrandBackground fog={[2.5, 6.5]} fogColor="#121a28" />
        <CamRig cam={cam} offsetY={260} />
        <StudioEnv warm={0.7} />
        <ambientLight intensity={0.25} color="#a9bcd8" />
        <directionalLight position={[-4, 1.2, -1]} intensity={2.8} color="#ffeadc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0003} />
        <directionalLight position={[3, 2, -5]} intensity={0.6} color="#9fd8ff" />
        <SkinSurface />
        <SkinPins t={t} on={on} n={220} area={[2.2, 3.0]} size={1.4} />
        <Post focus={[0, 0, 0.2]} focusRange={1.2} bokeh={5} bloom={1} bloomThreshold={0.75} vignette={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const TINGLE_SCENES = [SceneNerveHook, SceneRoomHook, SceneNerveSqueeze, SceneRoomStand, SceneLab, SceneScope, SceneNerveBurst, SceneNerveWide, SceneBrain, SceneSkin, SceneRoomLoop];
export const TINGLE_FPS = FPS;
