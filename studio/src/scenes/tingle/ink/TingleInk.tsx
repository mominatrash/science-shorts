import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Character3D, headOf} from '../../../inkbeat/char/Character3D';
import type {CharacterSpec, LegOverride} from '../../../inkbeat/char/Character3D';
import {CLOTH, HAIR, SKIN} from '../../../inkbeat/char/family';
import {layoutOf} from '../../../inkbeat/char/skeleton';
import {CastLight} from '../../../inkbeat/core/castLight';
import {holdInFront} from '../../../inkbeat/core/ik';
import {moodOf} from '../../../inkbeat/core/moods';
import {aim} from '../../../inkbeat/core/rig';
import {View} from '../../../inkbeat/core/View';
import type {V3} from '../../../inkbeat/types';
import {InkRoom, PinGlow} from './InkRoom';
import {InkBrain, InkLab, InkNerve, InkStand} from './InkScenes';

/**
 * Look-dev stills of ep20 (التنميل) rebuilt with the inkbeat-shorts system:
 * post-process ink, mood grade, painted toon sets, the inkbeat character family.
 * One frame = one scene (stills only, no animation yet).
 */
export const TINGLE_INK_FRAMES = 5;

/** البطل: من عيلة inkbeat — كنزة غامقة، جينز، طاقية، بوط فاتح */
export const HERO: CharacterSpec = {
  height: 1.76,
  build: {torso: 'block', torsoWidth: 1.0},
  look: {
    skin: SKIN.medium,
    outfit: 'sweater',
    colors: {top: '#2b3242', inner: '#1e2431', bottom: CLOTH.denim, shoes: '#e8e4dc', accent: '#ff8a3d'},
    hair: 'crop',
    hairColor: HAIR.black,
    hat: 'beanie',
    hatColor: '#1e2230',
    hatBand: '#2b3242',
    face: {nose: 'button', blush: 0.08, brow: 1.15},
    seed: 4,
  },
};

const ArabicCaption: React.FC<{text: string; accent?: string}> = ({text, accent}) => (
  <div dir="rtl" style={{position: 'absolute', left: 0, right: 0, top: 1920 * 0.7 - 70, textAlign: 'center', fontFamily: 'Cairo', fontWeight: 900, fontSize: 96, lineHeight: 1.1,
    color: '#fff', WebkitTextStroke: '10px #0b0a14', paintOrder: 'stroke fill', textShadow: '0 6px 18px #0008'}}>
    {text.split(' ').map((w, i) => <span key={i} style={{color: w === accent ? '#ff8a3d' : '#fff'}}>{w} </span>)}
  </div>
);

/* ───────────── 0: قاعد على رجله بالليل، الجوال بإيده، وخزات على رجله ───────────── */

const SEAT_HIP = 0.6; // الورك فوق المقعد (قاعد على قدمه)
const RoomHook: React.FC<{t: number}> = ({t}) => {
  const H = HERO.height;
  const l = layoutOf(HERO.build);
  const rootY = SEAT_HIP - l.hipY * H;
  const pos: V3 = [0, rootY, -0.12];
  const yaw = 0.35;
  const u = (m: number) => m / H; // متر ← كسر من الطول
  const hy = l.hipY;
  // اليمين مطوية تحته بالكامل؛ اليسار نازلة عالأرض
  const legR: LegOverride = {knee: [0.07, hy - u(0.03), u(0.36)], ankle: [0.06, hy - u(0.12), u(-0.06)], foot: [Math.PI, 0, 0]};
  const legL: LegOverride = {knee: [-0.07, hy - u(0.02), u(0.34)], ankle: [-0.08, u(0.08 - rootY), u(0.4)], foot: [0, 0, 0]};
  const hold = holdInFront({position: pos, yaw, height: H, side: 'R', forward: 0.17, up: (1.0 - rootY) / H, out: 0.02, build: HERO.build});
  const head = headOf(pos, H, HERO.build);
  const cam = aim([1.45, 1.4, 2.95], [0.0, 0.95, -0.1], 42, 0.42);
  // نقاط الوخز على فخد اليمين (من الورك للركبة) — بإحداثيات العالم
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const toW = (x: number, y: number, z: number): V3 => [pos[0] + (x * c + z * s) * H, pos[1] + y * H, pos[2] + (-x * s + z * c) * H];
  const pins = Array.from({length: 26}, (_, i) => {
    const k = (i * 0.618) % 1;
    const a = i * 2.4;
    return {p: toW(0.07 + Math.cos(a) * u(0.07), hy - u(0.015) + Math.sin(a) * u(0.06), u(0.04 + k * 0.32)), f: 1 + (i % 3), ph: (i * 0.37) % 1, s: 0.07};
  });
  const m = moodOf('night');
  return (
    <View mood={m} cam={cam} t={t} focus={head} blur={1.2} sky={false}>
      <InkRoom />
      <Character3D {...HERO} position={pos} yaw={yaw} t={t} faceCamera={cam.pos} faceCameraAmount={0.25} threeQuarter={34}
        face={{eyes: 'half', mouth: 'flat', brows: 'neutral', look: -0.2}}
        pose={{...hold.pose, armL: [10, 62], armLFwd: 62, headNod: 26, legL, legR}} hold="phone" holdSide="R" />
      <CastLight at={head} cam={cam.pos} mood={m} />
      <PinGlow pts={pins} t={t} on={1} />
    </View>
  );
};

const Stand: React.FC<{t: number}> = ({t}) => <InkStand t={t} hero={HERO} />;
const SCENES: React.FC<{t: number}>[] = [RoomHook, InkNerve, Stand, InkLab, InkBrain];
const CAPS: [string, string?][] = [['ليش رجلك تنمّل؟', 'رجلك'], ['الضغط يعصره', 'يعصره'], ['بعد ما تقوم', 'تقوم'], ['إبرة رفيعة', 'إبرة'], ['مخك ما يعرف', 'مخك']];

export const TingleInk: React.FC = () => {
  const f = useCurrentFrame();
  const S = SCENES[Math.min(f, SCENES.length - 1)];
  const cap = CAPS[Math.min(f, CAPS.length - 1)];
  return (
    <AbsoluteFill style={{background: '#0c0c1e'}}>
      <S t={1.3} />
      {cap ? <ArabicCaption text={cap[0]} accent={cap[1]} /> : null}
    </AbsoluteFill>
  );
};
