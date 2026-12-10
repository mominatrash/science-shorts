import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, OffthreadVideo, getInputProps, staticFile} from 'remotion';
import {BrandBackground, Cam, CamRig, EnableClipping, StudioEnv} from '../../three/common';
import {LockPost} from '../lock/post';
import {H, P, W, clamp, lerp, shake, track} from '../../lib/anim';
import {useEpTime} from '../../lib/time';
import {Bacteria, Bur, FileTool, JawBone, Molar, ROOTS} from './parts';

/*
 * حلقة 29 — كيف دكتور الأسنان يسحب العصب؟  حدود المشاهد بالثواني (توقيت whisper الحقيقي).
 * لقطات الشب (Blender) فيديوهات 30fps بـ public/ep29_root_canal/*.mp4، كل وحدة إلها 0.2 ث قبل المشهد.
 */
export const TB = [0, 2.04, 6.62, 11.24, 16.0, 21.8, 23.8, 25.6, 27.3, 28.34, 35.6, 38.78, 41.32, 43.16, 50.8];

const Stage: React.FC<{cam: Cam; focus: [number, number, number]; range: number; bokeh?: number; children: React.ReactNode; sx?: number; sy?: number; bloom?: number}> =
  ({cam, focus, range, bokeh = 2.0, children, sx = 0, sy = 0, bloom = 0.9}) => {
    const dpr = (getInputProps() as {dpr?: number}).dpr ?? 1;
    return (
      <AbsoluteFill>
        <ThreeCanvas width={W} height={H} gl={{antialias: false, stencil: true}} dpr={dpr} shadows>
          <EnableClipping />
          <BrandBackground />
          <CamRig cam={cam} sx={sx} sy={sy} offsetY={170} />
          <StudioEnv />
          <ambientLight intensity={0.45} color="#9db4d6" />
          <directionalLight position={[5, 8, 6]} intensity={2.4} color="#fff1dc" castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-7, 2, -5]} intensity={1.3} color="#5ad1ff" />
          <pointLight position={[2.5, 1.5, 3]} intensity={6} distance={9} color="#ff8a3d" />
          {children}
          <LockPost focus={focus} focusRange={range} bokeh={bokeh} bloom={bloom} stencil />
        </ThreeCanvas>
      </AbsoluteFill>
    );
  };

const CTR: [number, number, number] = [0, -0.25, 0];
const orbit = (t: number, r: number, y: number, a0: number, w: number, ty = -0.25, fov = 30): Cam => ({
  x: Math.sin(a0 + t * w) * r, y, z: Math.cos(a0 + t * w) * r, tx: 0, ty, tz: 0, fov,
});

/* 1) كيف دكتور الأسنان يسحب العصب؟ (0 → 2.04): ضرس بيلف، الكاميرا داخلة عليه */
export const S1Hook: React.FC = () => {
  const t = useEpTime(TB[0]);
  const c = orbit(t, lerp(10.5, 8.6, P(t, 0, 2.2, 'power2.out')), lerp(1.8, 1.0, P(t, 0, 2.2)), 0.6, 0.35, -0.3);
  return (
    <Stage cam={c} focus={[0, 0.2, 0]} range={3}>
      <group rotation={[0.08, t * 0.4, 0]}><Molar t={t} pulp={0} /></group>
    </Stage>
  );
};

/* 2) سنك من برا قشرة بيضا… أقسى شي بجسمك… بس داخله شي حي (2.04 → 6.62) */
export const S2Shell: React.FC = () => {
  const t = useEpTime(TB[1]);
  const c0 = orbit(t, lerp(8.6, 6.8, P(t, 2.04, 6.6)), lerp(1.0, 0.6, P(t, 2.04, 6.6)), 0.6, 0.35, -0.3);
  const ca = lerp(0.6 + 0.35 * 2.04, Math.PI / 2 + 0.25, P(t, 3.0, 5.2));
  const c = {...c0, x: Math.sin(ca) * lerp(8.6, 6.8, P(t, 2.04, 6.6)), z: Math.cos(ca) * lerp(8.6, 6.8, P(t, 2.04, 6.6))};
  const cut = lerp(1.6, 0.0, P(t, 5.0, 6.2, 'power3.inOut'));            // "بس داخله" → ينقص الضرس
  const pulp = P(t, 5.7, 6.4);
  return (
    <Stage cam={c} focus={[0, 0.6, 0]} range={2.5}>
      <group rotation={[0, lerp(0.9, 0, P(t, 3.0, 5.0)), 0]}>
        <Molar t={t} cut={cut} pulp={pulp} nerveGlow={0.4 + 0.4 * pulp} />
      </group>
      {/* بريق على القشرة "أقسى شي" */}
      <mesh position={[0.6, 1.1 + 0.05 * Math.sin(t * 3), 0.5]} scale={0.25 * P(t, 3.7, 4.2) * (1 - P(t, 4.9, 5.3))}>
        <sphereGeometry args={[0.2, 12, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.9} toneMapped={false} />
      </mesh>
    </Stage>
  );
};

/* 3) لب طري… أعصاب وعروق دم… ماشية لين آخر الجذر (6.62 → 11.24) */
const cam3 = track({x: 5.2, y: 0.9, z: 1.2, tx: 0, ty: 0.3, tz: 0, fov: 30}, (tl, o) => {
  tl.to(o, {x: 4.2, y: 0.7, z: 0.9, ty: 0.3, duration: 2.0, ease: 'sine.inOut'}, 0)
    .to(o, {x: 4.0, y: -0.8, z: 0.6, ty: -1.0, duration: 2.2, ease: 'power2.inOut'}, 2.4);  // ماشية لين آخر الجذر
});
export const S3Pulp: React.FC = () => {
  const t = useEpTime(TB[2]);
  const c = cam3(t - TB[2]);
  return (
    <Stage cam={c} focus={[0, lerp(0.3, -1.2, P(t, 9.0, 11.0)), 0]} range={1.4} bokeh={2.6}>
      <group>
        <Molar t={t} cut={0} pulp={1} nerveGlow={lerp(0.6, 1.2, P(t, 7.4, 8.4))} />
      </group>
    </Stage>
  );
};

/* 4) لما يوصل التسوس للب… البكتيريا تهاجمه… واللب ينتفخ (11.24 → 16.0) */
export const S4Decay: React.FC = () => {
  const t = useEpTime(TB[3]);
  const c = orbit(t, lerp(5.4, 4.4, P(t, 11.2, 16)), lerp(2.6, 1.6, P(t, 11.2, 16)), 1.35, 0.04, lerp(0.8, 0.5, P(t, 12, 15)));
  const decay = P(t, 11.6, 13.4);
  const bact = P(t, 13.8, 14.6);
  const swell = P(t, 14.9, 15.8, 'back.out(2)');
  return (
    <Stage cam={c} focus={[0.1, 0.85, 0]} range={1.6}>
      <group>
        <Molar t={t} cut={0} pulp={1} decay={decay} swell={swell} pulpHeat={0.5 * swell} />
        <Bacteria t={t} k={bact} />
      </group>
    </Stage>
  );
};

/* 5) بس المشكلة… محبوس داخل علبة قاسية… فيضغط على العصب نفسه (16.0 → 21.8) */
export const S5Trapped: React.FC = () => {
  const t = useEpTime(TB[4]);
  const beat = Math.pow(0.5 + 0.5 * Math.sin((t - 16) * 7.5), 6);
  const press = P(t, 20.1, 20.9);
  const sh = shake(t, [[20.2, 0.6], [20.9, 0.5], [21.4, 0.4]]);
  const c = orbit(t, lerp(5.0, 3.8, P(t, 16, 21.8)), lerp(1.2, 0.8, P(t, 16, 21.8)), 1.4, 0.03, lerp(0.4, 0.4, P(t, 16, 21)));
  return (
    <Stage cam={c} focus={[0, 0.4, 0]} range={1.4} sx={sh.x} sy={sh.y} bloom={1.1}>
      <group>
        <Molar t={t} cut={0} pulp={1} decay={1} swell={lerp(1, 1.4, P(t, 17.2, 19.4))} pulpHeat={lerp(0.5, 1, press)} pulse={beat * (0.3 + press)} nerveGlow={0.8 + press} />
      </group>
    </Stage>
  );
};

/* لقطات الشب من Blender (فيديو 30fps، 0.2 ث قبل بداية المشهد) */
const Clip: React.FC<{name: string; pre?: number}> = ({name, pre = 0.2}) => (
  <AbsoluteFill style={{background: '#0a0f18'}}>
    <OffthreadVideo src={staticFile(`ep29_root_canal/${name}.mp4`)} startFrom={Math.round(pre * 60)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
  </AbsoluteFill>
);
export const S6Pain: React.FC = () => <Clip name="close" />;
export const S7Phone: React.FC = () => <Clip name="phone" />;
export const S8Dentist: React.FC = () => <Clip name="dentist" />;
export const S13Apple: React.FC = () => <Clip name="apple" pre={0} />;

/* 9) الدكتور يفتح السن من فوق (27.3 → 28.34): سنبلة بتنزل وبتلف، غبار */
export const S9Drill: React.FC = () => {
  const t = useEpTime(TB[7]);
  const k = P(t, 27.3, 28.1);
  const c: Cam = {x: 3.0, y: 3.2, z: 1.0, tx: 0, ty: 0.9, tz: 0, fov: 30};
  return (
    <Stage cam={c} focus={[0, 1.1, 0]} range={1.0} sx={shake(t, [[27.7, 0.25]]).x}>
      <group><Molar t={t} cut={0.0} pulp={1} decay={1 - k} hole={k} pulpHeat={0.8} swell={1.2} /></group>
      <group position={[0, lerp(2.3, 1.15, k), 0]}><Bur spin={t * 60} /></group>
    </Stage>
  );
};

/* 10) يسحب كل اللب… من كل قناة… 3 أو 4 قنوات (28.34 → 35.6) */
export const S10Pull: React.FC = () => {
  const t = useEpTime(TB[9]);
  const tw = [29.1, 31.1, 33.2];                     // كل قناة بلحظة
  const emptied = tw.map((a) => P(t, a, a + 1.4));
  const which = t < 31.1 ? 0 : t < 33.2 ? 1 : 2;
  const r = ROOTS[which];
  const dip = Math.sin(clamp((t - tw[which] + 0.4) / 1.8) * Math.PI);
  const c = orbit(t, lerp(6.6, 5.8, P(t, 28.3, 35.6)), 1.2, 0.5, 0.03, -0.3);
  return (
    <Stage cam={c} focus={[0, 0, 0]} range={2.0}>
      <group>
        <Molar t={t} enamelOp={0.4} pulp={1} hole={1} emptied={emptied} pulpHeat={lerp(0.8, 0.2, P(t, 29, 35))} />
        <group position={[r.top.x * 0.5, lerp(2.6, 0.45, dip), r.top.z * 0.5]}><FileTool len={1.9} /></group>
      </group>
    </Stage>
  );
};

/* 11) ينظفها… ويعبيها بمادة شبه المطاط (35.6 → 38.78): لحظة الواو — السن بيصير شفاف والجذور برتقالية */
export const S11Fill: React.FC = () => {
  const t = useEpTime(TB[10]);
  const filled = [0, 1, 2].map((i) => P(t, 36.9 + i * 0.25, 38.1 + i * 0.25));
  const glass = lerp(1, 0.35, P(t, 36.6, 37.6));
  const c = orbit(t, lerp(7.0, 6.0, P(t, 35.6, 38.8)), 0.7, 0.6, 0.18, -0.3);
  return (
    <Stage cam={c} focus={[0, -0.4, 0]} range={2.2} bloom={1.1}>
      <group>
        <Molar t={t} enamelOp={lerp(0.4, 0.35, P(t, 36.6, 37.6))} pulp={1} hole={1} emptied={[1, 1, 1]} filled={filled} nerveGlow={0} />
      </group>
    </Stage>
  );
};

/* 12) طيب إذا السن صار بدون أعصاب… (38.78 → 41.32) */
export const S12NoNerve: React.FC = () => {
  const t = useEpTime(TB[11]);
  const c = orbit(t, lerp(7.4, 6.6, P(t, 38.8, 41.3)), 0.5, 1.4, -0.1, -0.3);
  return (
    <Stage cam={c} focus={[0, -0.3, 0]} range={2.5}>
      <group>
        <Molar t={t} enamelOp={0.45} pulp={1} emptied={[1, 1, 1]} filled={[1, 1, 1]} nerveGlow={0} />
      </group>
    </Stage>
  );
};

/* 14) معلق بالعظم بأربطة صغيرة… لها أعصابها… فالعصب اللي يحس بالعضة ما سحبوه (43.16 → 50.8) */
export const S14Ligament: React.FC = () => {
  const t = useEpTime(TB[13]);
  const bite = Math.max(P(t, 46.0, 46.4) * (1 - P(t, 46.6, 47.2)), P(t, 48.6, 49.0) * (1 - P(t, 49.4, 50.2)));
  const jaw = P(t, 43.2, 44.6);
  // آخر ثانيتين: نرجع لكادر أول لقطة (لوب)
  const back = P(t, 49.2, 50.8, 'power2.inOut');
  // orbit in polar terms so the way back to the first shot never cuts through the tooth (loop)
  const r0 = lerp(6.4, 5.2, P(t, 43.2, 47)), a0 = 1.2 + 0.05 * t, y0 = lerp(0.2, -0.4, P(t, 44, 47));
  const a1 = 0.6 + 2 * Math.PI * Math.round((a0 - 0.6) / (2 * Math.PI));
  const r = lerp(r0, 10.5, back), a = lerp(a0, a1, back), y = lerp(y0, 1.8, back);
  const c: Cam = {x: Math.sin(a) * r, y, z: Math.cos(a) * r, tx: 0, ty: lerp(-0.9, -0.3, back), tz: 0, fov: 30};
  return (
    <Stage cam={c} focus={[0, lerp(-0.9, 0.2, back), 0]} range={lerp(1.8, 3, back)} sy={shake(t, [[46.1, 0.3], [48.7, 0.3]]).y}>
      <group position={[0, -0.04 * bite, 0]}>
        <Molar t={t} enamelOp={lerp(0.55, 1, back)} pulp={1 - back} emptied={[1, 1, 1]} filled={[1, 1, 1]} nerveGlow={0} />
      </group>
      <JawBone op={jaw * (1 - back)} bite={bite} t={t} />
    </Stage>
  );
};

export const TOOTH_SCENES = [S1Hook, S2Shell, S3Pulp, S4Decay, S5Trapped, S6Pain, S7Phone, S8Dentist, S9Drill, S10Pull, S11Fill, S12NoNerve, S13Apple, S14Ligament];
export {CTR};
