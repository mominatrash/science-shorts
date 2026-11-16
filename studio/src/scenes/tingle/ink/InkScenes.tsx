import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Character3D, headOf} from '../../../inkbeat/char/Character3D';
import type {CharacterSpec, LegOverride} from '../../../inkbeat/char/Character3D';
import {CLOTH, HAIR, SKIN} from '../../../inkbeat/char/family';
import {layoutOf} from '../../../inkbeat/char/skeleton';
import {CastLight} from '../../../inkbeat/core/castLight';
import {solveArm} from '../../../inkbeat/core/ik';
import {boxG, cylG, Label, M, sphG} from '../../../inkbeat/core/kit';
import {moodOf} from '../../../inkbeat/core/moods';
import {aim} from '../../../inkbeat/core/rig';
import {View} from '../../../inkbeat/core/View';
import type {V3} from '../../../inkbeat/types';
import {Cerebrum} from '../../yawn/Brain';
import {AxonBundle, Capillary, Collagen, Pulse, fiberPoint, saltatory, useFibers} from '../nerve';
import {Gauge, Oscilloscope} from '../worlds';
import {Electrode} from '../cast';
import {InkRoom, PinGlow} from './InkRoom';

const u = (m: number, H: number) => m / H;
/** نقطة بإحداثيات الشخصية (كسر من الطول، +z لقدّام) ← العالم */
const toWorld = (pos: V3, yaw: number, H: number, x: number, y: number, z: number): V3 => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [pos[0] + (x * c + z * s) * H, pos[1] + y * H, pos[2] + (-x * s + z * c) * H];
};
const armTo = (pos: V3, yaw: number, H: number, side: 'L' | 'R', target: V3, build?: CharacterSpec['build'], lean = 0) => {
  const a = solveArm({position: pos, yaw, side, target, height: H, build, base: {lean}});
  return side === 'R' ? {armR: a.arm, armRFwd: a.fwd} : {armL: a.arm, armLFwd: a.fwd};
};

/* ───────────── 1: جوا العصب (ألياف بمادة toon مرسومة + حبر post) ───────────── */

export const InkNerve: React.FC<{t: number}> = ({t}) => {
  const fibers = useFibers();
  const sq = 0.75;
  const cam = aim([2.6, -1.9, 5.4], [0, -0.3, 0], 40, 0.45);
  const pulses = useMemo(() => {
    const out: {fi: number; y: number; c: string}[] = [];
    fibers.forEach((_, fi) => [-6.2, -3.4, -1.2].forEach((y, k) => out.push({fi, y: y + ((fi * 0.7 + k) % 1.3), c: '#5ad1ff'})));
    return out;
  }, [fibers]);
  const m = moodOf('night');
  return (
    <View mood={m} cam={cam} t={t} focus={[0, -0.4, 0]} blur={1.6} sky={false}>
      <color attach="background" args={['#0a1030']} />
      <AxonBundle fibers={fibers} sq={sq} starve={0.6} toon />
      <Collagen sq={sq} />
      <Capillary k={0} sq={sq} flow={2} toon near={cam.pos} />
      <Capillary k={1} sq={sq} flow={2} toon near={cam.pos} />
      {pulses.map((p, i) => (
        <Pulse key={i} p={fiberPoint(fibers[p.fi], saltatory(fibers[p.fi], p.y), sq)} color={p.c} a={p.y > -0.6 ? 0 : 1} size={1.2} />
      ))}
    </View>
  );
};

/* ───────────── 2: قام ورجله اليمين نايمة ───────────── */

export const InkStand: React.FC<{t: number; hero: CharacterSpec}> = ({t, hero}) => {
  const H = hero.height;
  const l = layoutOf(hero.build);
  const hy = l.hipY;
  const pos: V3 = [0.15, 0, 0.55];
  const yaw = 0.25;
  // الركبة اليمين بتلتوي لجوا والقدم مقلوبة شوي
  const legR: LegOverride = {knee: [0.0, hy * 0.5, u(0.09, H)], ankle: [0.08, 0.05, u(-0.03, H)], foot: [0, -0.45, -0.3]};
  const thigh = toWorld(pos, yaw, H, 0.05, hy * 0.78, u(0.08, H));
  const armR = armTo(pos, yaw, H, 'R', thigh, hero.build, 8);
  const head = headOf(pos, H, hero.build);
  const cam = aim([1.4, 1.35, 3.6], [0.15, 0.95, 0.4], 40, 0.4);
  const pins = Array.from({length: 34}, (_, i) => {
    const k = (i * 0.618) % 1, a = i * 2.4;
    const y = hy * (0.95 - 0.85 * k);
    return {p: toWorld(pos, yaw, H, 0.05 * (1 - k) + 0.06 * k + Math.cos(a) * u(0.07, H), y, u(0.05, H) + Math.sin(a) * u(0.07, H)), f: 1 + (i % 3), ph: (i * 0.37) % 1, s: 0.08};
  });
  const m = moodOf('night');
  return (
    <View mood={m} cam={cam} t={t} focus={head} blur={1.2} sky={false}>
      <InkRoom />
      <Character3D {...hero} position={pos} yaw={yaw} t={t} faceCamera={cam.pos} threeQuarter={24}
        face={{eyes: 'squint', mouth: 'frown', brows: 'worried', sweat: true, flush: 0.3}}
        pose={{...armR, armL: [38, 30], armLFwd: -10, lean: 8, headTilt: 8, legR}} />
      <CastLight at={head} cam={cam.pos} mood={m} />
      <PinGlow pts={pins} t={t} on={1.3} />
    </View>
  );
};

/* ───────────── 3: المختبر 1980 ───────────── */

const VOLUNTEER: CharacterSpec = {
  height: 1.72,
  build: {torso: 'block'},
  look: {skin: SKIN.tan, outfit: 'shirt', colors: {top: CLOTH.sage, inner: CLOTH.cream, bottom: CLOTH.cocoa, shoes: CLOTH.chestnut, accent: CLOTH.horn}, hair: 'curly', hairColor: HAIR.black, face: {nose: 'button', blush: 0.1}, seed: 11},
};
const SCIENTIST: CharacterSpec = {
  height: 1.78,
  build: {torso: 'pear', torsoWidth: 1.02},
  look: {skin: SKIN.light, outfit: 'jacket', colors: {top: '#eeeae0', inner: '#cfe0ee', bottom: CLOTH.charcoal, shoes: CLOTH.oxblood, accent: '#7a2f2a'}, hair: 'sides', hairColor: HAIR.auburn, glasses: true, mustache: true, face: {nose: 'hook', brow: 1.2}, seed: 21},
};

export const InkLab: React.FC<{t: number}> = ({t}) => {
  // المتطوع قاعد على كرسي، ساعده اليمين ممدود عالطاولة
  const vH = VOLUNTEER.height, vl = layoutOf(VOLUNTEER.build);
  const vRoot = 0.52 - vl.hipY * vH;
  const vPos: V3 = [-0.55, vRoot, 0.0];
  const vYaw = Math.PI / 2 - 0.25; // لافف باتجاه +x (الطاولة)
  const vLeg = (s: number): LegOverride => ({knee: [s * 0.07, vl.hipY - u(0.02, vH), u(0.42, vH)], ankle: [s * 0.08, u(0.08 - vRoot, vH), u(0.46, vH)], foot: [0, 0, 0]});
  const tableTop = 0.79;
  const vHand: V3 = [0.12, tableTop + 0.05, 0.05];
  const vArm = armTo(vPos, vYaw, vH, 'R', vHand, VOLUNTEER.build);
  // العالم واقف ورا الطاولة، مايل شوي، إيده فوق الساعد
  const sH = SCIENTIST.height;
  const sPos: V3 = [0.25, 0, -0.75];
  const sYaw = -0.25;
  const needleTip: V3 = [-0.02, tableTop + 0.06, 0.02];
  const sArm = armTo(sPos, sYaw, sH, 'R', [needleTip[0] + 0.07, needleTip[1] + 0.16, needleTip[2] - 0.02], SCIENTIST.build, 10);
  const vHead = headOf(vPos, vH, VOLUNTEER.build), sHead = headOf(sPos, sH, SCIENTIST.build);
  const cam = aim([0.9, 1.55, 2.6], [-0.05, 1.05, -0.2], 42, 0.4);
  const m = moodOf('cold');
  return (
    <View mood={m} cam={cam} t={t} focus={[0, 0.95, 0]} blur={1.0} sky={false}>
      {/* غرفة المختبر: بلاط، حيط بلون تمانينات، رفوف وأدوات */}
      <M g={boxG(8, 0.06, 7)} p={[0, -0.03, 0.5]} c="#6a7a6a" tex="stone" ts={2} />
      <M g={boxG(8, 3.2, 0.12)} p={[0, 1.6, -1.7]} c="#7aa0a0" tex="plaster" />
      <M g={boxG(0.12, 3.2, 7)} p={[-2.6, 1.6, 0.5]} c="#6a9090" tex="plaster" />
      <Label text="1980" p={[-0.9, 1.9, -1.62]} w={0.9} h={0.4} fg="#ff8a3d" bg="#1a2030" font={0.7} />
      <group position={[1.2, 1.6, -1.6]}>
        <M g={boxG(1.4, 0.04, 0.3)} c="#6b4430" tex="wood" />
        {[0, 1, 2, 3, 4].map((i) => <M key={i} g={cylG(0.05, 0.05, 0.2 + (i % 2) * 0.08, 14)} p={[-0.5 + i * 0.25, 0.14, 0]} c={['#5ad1ff', '#efe6d2', '#c46a78', '#d6a137', '#9fd8c8'][i]} tex="metal" />)}
      </group>
      <M g={boxG(0.9, 1.8, 0.4)} p={[-2.0, 0.9, -1.35]} c="#4a5a6a" tex="metal" />
      {/* الطاولة */}
      <M g={boxG(1.4, 0.05, 0.85)} p={[0.1, tableTop - 0.025, 0.0]} c="#8a6a48" tex="wood" />
      {[[-0.55, -0.35], [0.75, -0.35], [-0.55, 0.35], [0.75, 0.35]].map(([x, z], i) => <M key={i} g={boxG(0.05, tableTop - 0.05, 0.05)} p={[x, (tableTop - 0.05) / 2, z]} c="#5a4632" tex="wood" />)}
      {/* كرسي المتطوع */}
      <M g={boxG(0.42, 0.05, 0.42)} p={[vPos[0] - 0.05, 0.48, 0]} c="#3a4660" tex="wood" />
      <M g={cylG(0.03, 0.05, 0.46, 10)} p={[vPos[0] - 0.05, 0.23, 0]} c="#2a2236" tex="metal" />
      {/* أجهزة */}
      <group position={[0.72, tableTop, -0.05]} rotation={[0, -0.7, 0]} scale={0.34}><Oscilloscope t={t} burst={0.2} /></group>
      <group position={[-0.25, tableTop + 0.09, 0.3]} rotation={[-0.3, 0.5, 0]} scale={0.2}><Gauge mmHg={180} /></group>
      <M g={cylG(0.03, 0.03, 0.12, 12)} p={[0.65, tableTop + 0.06, 0.3]} c="#efe6d2" tex="metal" />
      <M g={boxG(0.25, 0.03, 0.18)} p={[-0.1, tableTop + 0.015, -0.25]} r={[0, 0.3, 0]} c="#f2ead8" tex="paper" />
      <Electrode tip={needleTip} />
      <Character3D {...VOLUNTEER} position={vPos} yaw={vYaw} t={t} faceCamera={cam.pos} faceCameraAmount={0.2}
        face={{eyes: 'open', mouth: 'flat', brows: 'worried', look: 0.4}} pose={{...vArm, armL: [12, 40], armLFwd: 30, legL: vLeg(-1), legR: vLeg(1)}} />
      <Character3D {...SCIENTIST} position={sPos} yaw={sYaw} t={t} faceCamera={cam.pos} faceCameraAmount={0.15}
        face={{eyes: 'open', mouth: 'flat', brows: 'raised', look: -0.4}} pose={{...sArm, armL: [14, 20], armLFwd: 10, lean: 10, headNod: 18}} />
      <CastLight at={vHead} cam={cam.pos} mood={m} />
      <CastLight at={sHead} cam={cam.pos} mood={m} k={0.8} />
    </View>
  );
};

/* ───────────── 4: المخ ───────────── */

export const InkBrain: React.FC<{t: number}> = ({t}) => {
  const S = 1.25;
  const arcs = useMemo(() => Array.from({length: 26}, (_, i) => {
    const a = new THREE.Vector3(Math.sin(i * 1.7), Math.cos(i * 2.3) * 0.5 + 0.2, Math.cos(i * 1.1)).normalize();
    return a;
  }), []);
  const cam = aim([4.6, 0.6, 4.4], [0, -0.4, 0], 36, 0.42);
  const m = moodOf('lamp');
  return (
    <View mood={m} cam={cam} t={t} focus={[0, 0, 0]} blur={0.8} sky={false}>
      <color attach="background" args={['#1a1238']} />
      <group scale={S}><Cerebrum /></group>
      <M g={cylG(0.1, 0.07, 2.9, 24)} p={[0, -2.2, -0.72]} r={[0.08, 0, 0]} c="#d3a597" tex="fabric" />
      {arcs.map((d, i) => <Pulse key={i} p={new THREE.Vector3(d.x * 0.78, d.y * 0.66, d.z * 0.99).multiplyScalar(S * 1.02)} color="#ff8a3d" a={0.8} size={0.4} />)}
      {[0, 1, 2, 3, 4].map((k) => <Pulse key={'c' + k} p={new THREE.Vector3(0, -3.3 + k * 0.5, -0.82 + k * 0.05)} color="#ff8a3d" a={0.9} size={0.5} />)}
      <M g={sphG(0.001, 4)} p={[0, 0, 0]} c="#000000" />
    </View>
  );
};
