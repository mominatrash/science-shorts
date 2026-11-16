import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, getInputProps} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamRig, Post} from '../../three/common';
import {SkyBackdrop} from '../veins/ArmStill';
import {StudioLights} from './PainStill';
import {BloodCells, Molecule, VesselWall, organicTube, scatterCells, taper} from '../../three/anatomy/Vessel';
import {Enzyme, ENZYME_POCKET, NerveTree, Prostaglandins, nerveTips} from '../../three/anatomy/Nerve';
import {StomachWall, rugae} from '../../three/anatomy/Stomach';
import {H, W, rng} from '../../lib/anim';

/** شريان متفرّع بنافذة مقطوعة: كريات حمراء + جزيئات الدواء (سماوي) ماشية بالدم */
export const VesselScene: React.FC<{t?: number}> = ({t = 0}) => {
  const main = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.6, 5.2, -0.6), new THREE.Vector3(1.2, 2.2, 0), new THREE.Vector3(0.1, -0.4, 0.25),
    new THREE.Vector3(-0.9, -2.8, 0.1), new THREE.Vector3(-1.9, -5.4, -0.4),
  ], false, 'centripetal'), []);
  const branchPts = useMemo(() => {
    const s = main.getPointAt(0.6);
    return new THREE.CatmullRomCurve3([s.clone().add(new THREE.Vector3(0.05, 0.1, -0.05)), s.clone().add(new THREE.Vector3(0.9, -0.9, -0.15)), new THREE.Vector3(1.8, -3.6, -0.3), new THREE.Vector3(2.9, -5.6, -0.7)], false, 'centripetal');
  }, [main]);
  const rMain = useMemo(() => taper(0.82, 0.66), []);
  const rBr = useMemo(() => (u: number) => THREE.MathUtils.lerp(0.36, 0.44, Math.min(1, u * 4)) * (1 - 0.15 * u), []);
  const gMain = useMemo(() => organicTube(main, rMain, {seed: 1}), [main, rMain]);
  const gBr = useMemo(() => organicTube(branchPts, rBr, {seed: 4, tubular: 160, radial: 48}), [branchPts, rBr]);
  const cells = useMemo(() => scatterCells(150, 7), []);
  const cellsBr = useMemo(() => scatterCells(50, 11), []);
  const mols = useMemo(() => {
    const r = rng(23);
    const fr = main.computeFrenetFrames(100, false);
    return [0.2, 0.27, 0.33, 0.4, 0.46, 0.53, 0.12].map((u) => {
      const k = Math.round(u * 100);
      const p = main.getPointAt(u);
      const a = r() * 6.28, rr = 0.05 + r() * 0.28;
      p.addScaledVector(fr.normals[k], Math.cos(a) * rr).addScaledVector(fr.binormals[k], Math.sin(a) * rr);
      return {p, rot: [r() * 6.28, r() * 6.28, r() * 6.28] as [number, number, number]};
    });
  }, [main]);
  return (
    <group>
      <VesselWall geometry={gMain} cut={[0.15, 0.1, 1]} cutAngle={0.42} span={[0.1, 0.55]} />
      <VesselWall geometry={gBr} a="#b3141c" b="#e0373b" />
      <BloodCells curve={main} radius={rMain} cells={cells} t={t} flow={0.03} />
      <BloodCells curve={branchPts} radius={rBr} cells={cellsBr} t={t} flow={0.04} size={0.11} />
      {mols.map((m, i) => (
        <group key={i} position={m.p} rotation={[m.rot[0] + t * 0.5, m.rot[1], m.rot[2] + t * 0.3]}>
          <Molecule scale={0.085} />
        </group>
      ))}
    </group>
  );
};

/** نهايات عصب الألم بنسيج ملتهب: مواد الالتهاب حوالين النهايات، والإنزيم اللي بيصنعها، وجزيء الإيبوبروفين بجيبه */
export const NerveScene: React.FC<{t?: number; pulse?: number; amount?: number; drug?: number}> = ({t = 0.4, pulse = 1, amount = 1, drug = 1}) => {
  const tips = useMemo(() => nerveTips(3), []);
  return (
    <group position={[0.95, 0, 0]}>
      <NerveTree t={t} pulse={pulse} />
      <Prostaglandins around={tips} count={46} t={t} amount={amount} />
      <group position={[-0.25, 1.55, -0.6]} rotation={[0.2, -0.9, 0.1]} scale={0.6}>
        <Enzyme active={1 - 0.6 * drug} />
        {drug > 0 && (
          <group position={ENZYME_POCKET.clone().multiplyScalar(1.05)} rotation={[0.4, 0.8, 0.2]}>
            <Molecule scale={0.15} glow={drug} />
          </group>
        )}
      </group>
    </group>
  );
};

/** مقطع جدار المعدة: طبقة المخاط الحامية فوق البطانة، ومواد الحماية (برتقالي) جوّاها، وجزيئات الدواء (سماوي) واصلة */
export const StomachScene: React.FC<{t?: number; protect?: number; drug?: number}> = ({t = 0.4, protect = 1, drug = 1}) => {
  const bits = useMemo(() => {
    const r = rng(41);
    return Array.from({length: 26}, () => {
      const x = (r() - 0.5) * 4.0, z = (r() - 0.5) * 2.8;
      return {x, z, y: rugae(x, z) + 0.06 + r() * 0.08, s: 0.035 + r() * 0.03};
    });
  }, []);
  const mols = useMemo(() => {
    const r = rng(43);
    return Array.from({length: 6}, () => ({x: (r() - 0.5) * 3.2, z: (r() - 0.5) * 2.2, y: 0.55 + r() * 0.7, rot: [r() * 6, r() * 6, r() * 6] as [number, number, number]}));
  }, []);
  return (
    <group>
      <StomachWall protect={protect} />
      {bits.map((b, i) => (
        <mesh key={i} position={[b.x, b.y + 0.02 * Math.sin(t * 1.5 + i), b.z]} scale={b.s * protect}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshPhysicalMaterial color="#ffb347" emissive="#ff7a1a" emissiveIntensity={0.9} roughness={0.3} clearcoat={1} />
        </mesh>
      ))}
      {drug > 0 && mols.map((m, i) => (
        <group key={'m' + i} position={[m.x, m.y + 0.05 * Math.sin(t + i), m.z]} rotation={m.rot}>
          <Molecule scale={0.07} glow={drug} />
        </group>
      ))}
    </group>
  );
};

export const OrganStill: React.FC = () => {
  const ip = getInputProps() as {view?: string; cz?: number; cx?: number; cy?: number};
  const nerve = ip.view === 'nerve';
  const stomach = ip.view === 'stomach';
  const cam = stomach ? {x: ip.cx ?? 2.4, y: ip.cy ?? 2.2, z: ip.cz ?? 8.2, tx: 0.2, ty: -0.6, tz: 0.6, fov: 30} : nerve ? {x: ip.cx ?? 0.1, y: ip.cy ?? -0.6, z: ip.cz ?? 12.5, tx: ip.cx ?? 0.1, ty: ip.cy ?? -0.6, tz: 0, fov: 30} : {x: ip.cx ?? 0.3, y: ip.cy ?? 0.2, z: ip.cz ?? 11, tx: ip.cx ?? 0.3, ty: ip.cy ?? 0.2, tz: 0, fov: 30};
  return (
    <AbsoluteFill style={{background: '#8fd0f3'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1} shadows>
        <SkyBackdrop />
        <StudioLights shadow={7} />
        <CamRig cam={cam} offsetY={0} />
        {stomach ? <StomachScene /> : nerve ? <NerveScene /> : <VesselScene />}
        <Post dof={false} bloom={0.18} bloomThreshold={0.85} ao={0.6} aoRadius={0.25} vignette={0.12} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
