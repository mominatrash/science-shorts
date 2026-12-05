import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { std, outlineMat, canvasTex, Grp } from '../shader';
import { faceTex, Eyes, Mouth, PHI, TH0, TH1 } from './face';

export type Arm = { fwd: number; out: number; bend: number; twist?: number };
export type Pose = {
  la: Arm; // hero's left arm (screen right, +x)
  ra: Arm; // hero's right arm (screen left, -x)
  legL: number; legR: number; // swing (rad), + forward
  bob: number; lean: number; yaw: number; headTilt: number; squash: number;
};
export const REST: Pose = {
  la: { fwd: 0.05, out: 0.18, bend: 0.15 }, ra: { fwd: 0.05, out: 0.18, bend: 0.15 },
  legL: 0, legR: 0, bob: 0, lean: 0, yaw: 0, headTilt: 0, squash: 1,
};

const OL = outlineMat(0.016);
const OLs = outlineMat(0.011);

// ---------- shared geometries ----------
const G = {
  head: new THREE.SphereGeometry(0.33, 48, 36),
  face: new THREE.SphereGeometry(0.3325, 48, 32, Math.PI / 2 - PHI, PHI * 2, TH0, TH1 - TH0),
  cap: new THREE.SphereGeometry(0.348, 48, 24, 0, Math.PI * 2, 0, 1.2),
  stick: new THREE.CylinderGeometry(0.019, 0.019, 1, 10),
  leg: new THREE.CylinderGeometry(0.022, 0.022, 1, 10),
  glove: new THREE.SphereGeometry(0.062, 20, 16),
  thumb: new THREE.CapsuleGeometry(0.022, 0.04, 6, 10),
  boot: new THREE.CapsuleGeometry(0.055, 0.1, 8, 14),
  flap: new THREE.CapsuleGeometry(0.06, 0.16, 8, 14),
  rim: new THREE.TorusGeometry(0.072, 0.02, 12, 32),
  lens: new THREE.CircleGeometry(0.064, 32),
  band: new THREE.TorusGeometry(0.338, 0.034, 12, 64),
  helmet: new THREE.SphereGeometry(0.355, 40, 20, 0, Math.PI * 2, 0, 1.35),
  hbrim: new THREE.CylinderGeometry(0.36, 0.42, 0.09, 40, 1, true),
};
G.boot.rotateX(Math.PI / 2);
G.flap.scale(0.55, 1, 1.1);

function coatGeo() {
  const pts: THREE.Vector2[] = [];
  const prof: [number, number][] = [
    [0.0, 0.47], [0.2, 0.47], [0.278, 0.475], [0.295, 0.5], [0.297, 0.56], [0.293, 0.66], [0.287, 0.76],
    [0.278, 0.86], [0.267, 0.95], [0.252, 1.02], [0.225, 1.08], [0.175, 1.12], [0.1, 1.14], [0.0, 1.145],
  ];
  for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, 48, -Math.PI, Math.PI * 2);
  g.scale(1, 1, 0.8);
  return g;
}
const COAT = coatGeo();

const coatTex = (base: string, dark: string, collar: string, hero: boolean) =>
  canvasTex('coat' + base + hero, 512, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512);
    // hem
    c.fillStyle = hero ? '#46a7b6' : dark; c.fillRect(0, 462, 512, 50);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, 455, 512, 6);
    // front seam
    c.strokeStyle = dark; c.lineWidth = 6;
    c.beginPath(); c.moveTo(256, 140); c.lineTo(256, 470); c.stroke();
    if (hero) {
      // pockets (slanted slits)
      c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(212, 330); c.lineTo(200, 395); c.stroke();
      c.beginPath(); c.moveTo(300, 330); c.lineTo(312, 395); c.stroke();
    } else {
      c.fillStyle = '#2b2d2c'; c.fillRect(0, 300, 512, 22); // belt
      c.fillStyle = '#8f8a6e'; c.fillRect(244, 298, 24, 26);
      c.fillStyle = dark;
      for (const y of [190, 250, 360]) { c.beginPath(); c.arc(270, y, 6, 0, 7); c.fill(); }
    }
    // collar V (top of the lathe is the top of the canvas)
    c.fillStyle = collar;
    c.beginPath();
    c.moveTo(150, 0); c.lineTo(362, 0); c.lineTo(362, 70); c.lineTo(256, 150); c.lineTo(150, 70); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(150, 70); c.lineTo(256, 150); c.lineTo(362, 70); c.stroke();
  });

const leatherTex = () =>
  canvasTex('leather', 512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#8a5430'); g.addColorStop(1, '#6b3d1f');
    c.fillStyle = g; c.fillRect(0, 0, 512, 256);
    c.strokeStyle = 'rgba(40,20,8,0.75)'; c.lineWidth = 5;
    for (let i = 0; i < 8; i++) { const x = i * 64; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); }
    c.strokeStyle = 'rgba(255,220,180,0.12)'; c.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const x = i * 64 + 8; c.beginPath(); c.moveTo(x, 10); c.lineTo(x, 256); c.stroke(); }
  });

export const knitTex = () =>
  canvasTex('knit', 64, 256, (c) => {
    c.fillStyle = '#e3ad2e'; c.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 16; i++) {
      const y = i * 16;
      const g = c.createLinearGradient(0, y, 0, y + 16);
      g.addColorStop(0, '#f6c84a'); g.addColorStop(0.55, '#e2a92a'); g.addColorStop(1, '#a8741a');
      c.fillStyle = g; c.fillRect(0, y, 64, 16);
    }
  }, [1, 6]);

// ---------- limbs ----------
function Limb({ len, geo, mat, ol }: { len: number; geo: THREE.BufferGeometry; mat: THREE.Material; ol?: boolean }) {
  return (
    <group>
      <mesh geometry={geo} material={mat} position={[0, -len / 2, 0]} scale={[1, len, 1]} castShadow />
      {ol ? <mesh geometry={geo} material={OLs} position={[0, -len / 2, 0]} scale={[1, len, 1]} /> : null}
    </group>
  );
}

function ArmRig({ side, a, M }: { side: 1 | -1; a: Arm; M: Mats }) {
  return (
    <group position={[side * 0.235, 1.03, 0.0]} rotation={[-a.fwd, a.twist ?? 0, side * a.out]}>
      <Limb len={0.26} geo={G.stick} mat={M.black} />
      <group position={[0, -0.26, 0]} rotation={[-a.bend, 0, 0]}>
        <Limb len={0.23} geo={G.stick} mat={M.black} />
        <group position={[0, -0.27, 0]}>
          <mesh geometry={G.glove} material={M.glove} scale={[1, 1.15, 0.9]} castShadow />
          <mesh geometry={G.glove} material={OLs} scale={[1, 1.15, 0.9]} />
          <mesh geometry={G.thumb} material={M.glove} position={[-side * 0.05, 0.02, 0.02]} rotation={[0, 0, side * 0.7]} />
        </group>
      </group>
    </group>
  );
}

function LegRig({ side, swing, M }: { side: 1 | -1; swing: number; M: Mats }) {
  return (
    <group position={[side * 0.085, 0.5, 0]} rotation={[-swing, 0, 0]}>
      <Limb len={0.44} geo={G.leg} mat={M.black} />
      <group position={[0, -0.455, 0.035]}>
        <mesh geometry={G.boot} material={M.boot} castShadow />
        <mesh geometry={G.boot} material={OLs} />
        <mesh position={[0, 0.03, 0.06]} rotation={[-0.3, 0, 0]}>
          <planeGeometry args={[0.05, 0.08]} />
          <meshBasicMaterial map={lacesTex()} transparent />
        </mesh>
      </group>
    </group>
  );
}
const lacesTex = () =>
  canvasTex('laces', 64, 96, (c) => {
    c.strokeStyle = '#e8dcc0'; c.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const y = 12 + i * 22;
      c.beginPath(); c.moveTo(10, y); c.lineTo(54, y + 14); c.moveTo(54, y); c.lineTo(10, y + 14); c.stroke();
    }
  });

type Mats = ReturnType<typeof makeMats>;
function makeMats(grp: Grp, kind: 'hero' | 'soldier') {
  const hero = kind === 'hero';
  return {
    black: std('#151313', grp, { roughness: 0.6 }),
    glove: std(hero ? '#6e3f22' : '#2c2a28', grp),
    boot: std(hero ? '#6b3c20' : '#262422', grp),
    head: std('#f6f4f1', grp, { roughness: 0.7 }),
    face: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    coat: std('#ffffff', grp, { map: hero ? coatTex('#2f8ea1', '#1d6170', '#e7dcc4', true) : coatTex('#4c514e', '#2f3331', '#5b605c', false) }),
    cap: std('#ffffff', grp, { map: leatherTex(), roughness: 0.7 }),
    band: std('#3a2414', grp),
    cream: std('#efe3c8', grp),
    brass: std('#b5893f', grp, { metalness: 0.6, roughness: 0.35 }),
    lens: std('#7cc4ae', grp, { roughness: 0.15, metalness: 0.1, emissive: new THREE.Color('#1d4a3e') }),
    helmet: std('#40463f', grp, { roughness: 0.55, metalness: 0.2 }),
    scarf: std('#ffffff', grp, { map: knitTex(), roughness: 0.95 }),
  };
}

// ---------- scarf ----------
function scarfTail(start: THREE.Vector3, n: number, segLen: number, wind: THREE.Vector3, t: number, phase: number, stiff = 1) {
  const pts = [start.clone()];
  let dir = new THREE.Vector3(0, -1, 0.15);
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const flut = new THREE.Vector3(
      Math.sin(t * 9 + i * 0.9 + phase) * 0.35,
      Math.sin(t * 7 + i * 1.3 + phase) * 0.2,
      Math.cos(t * 8 + i * 0.7 + phase) * 0.3
    ).multiplyScalar(wind.length() * 0.6 * k);
    const target = new THREE.Vector3(0, -1, 0).multiplyScalar(stiff).add(wind.clone().multiplyScalar(k * 1.6)).add(flut);
    dir = dir.lerp(target.normalize(), 0.55).normalize();
    pts.push(pts[i - 1].clone().addScaledVector(dir, segLen));
  }
  return new THREE.CatmullRomCurve3(pts);
}

function Scarf({ t, wind, M, drape }: { t: number; wind: THREE.Vector3; M: Mats; drape: number }) {
  const geos = useMemo(() => {
    const a = scarfTail(new THREE.Vector3(0.16, 1.1, 0.1), 9, 0.075, wind, t, 0, 1);
    const b = scarfTail(new THREE.Vector3(0.05, 1.07, 0.2), 7, 0.07, wind.clone().multiplyScalar(0.7), t, 1.7, 1.2);
    return [new THREE.TubeGeometry(a, 32, 0.058, 10), new THREE.TubeGeometry(b, 24, 0.052, 10)];
  }, [t, wind.x, wind.y, wind.z, drape]);
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  return (
    <group>
      <mesh rotation={[Math.PI / 2 + 0.12, 0, 0]} position={[0, 1.085, 0.01]} material={M.scarf} castShadow>
        <torusGeometry args={[0.205, 0.07, 14, 40]} />
      </mesh>
      <mesh rotation={[Math.PI / 2 + 0.12, 0, 0]} position={[0, 1.085, 0.01]} material={OLs}>
        <torusGeometry args={[0.205, 0.07, 14, 40]} />
      </mesh>
      {geos.map((g, i) => (
        <group key={i}>
          <mesh geometry={g} material={M.scarf} castShadow />
          <mesh geometry={g} material={OLs} />
        </group>
      ))}
    </group>
  );
}

// ---------- character ----------
export const Character: React.FC<{
  kind: 'hero' | 'soldier';
  grp: Grp;
  pose?: Pose;
  eyes: Eyes;
  mouth: Mouth;
  t: number;
  wind?: THREE.Vector3;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  noLegs?: boolean;
}> = ({ kind, grp, pose = REST, eyes, mouth, t, wind, position = [0, 0, 0], rotationY = 0, scale = 1, noLegs }) => {
  const M = useMemo(() => makeMats(grp, kind), [grp, kind]);
  const tex = faceTex(eyes, mouth);
  if (M.face.map !== tex) { M.face.map = tex; M.face.needsUpdate = true; }
  const hero = kind === 'hero';
  const p = pose;
  return (
    <group position={position} rotation={[0, rotationY + p.yaw, 0]} scale={scale}>
      <group position={[0, p.bob, 0]} rotation={[p.lean, 0, 0]} scale={[1 / Math.sqrt(p.squash), p.squash, 1 / Math.sqrt(p.squash)]}>
        {!noLegs && (
          <>
            <LegRig side={1} swing={p.legL} M={M} />
            <LegRig side={-1} swing={p.legR} M={M} />
          </>
        )}
        <mesh geometry={COAT} material={M.coat} castShadow />
        <mesh geometry={COAT} material={OL} />
        <ArmRig side={1} a={p.la} M={M} />
        <ArmRig side={-1} a={p.ra} M={M} />
        {hero && wind && <Scarf t={t} wind={wind} M={M} drape={0} />}
        <group position={[0, 1.36, 0]} rotation={[0, 0, p.headTilt]}>
          <mesh geometry={G.head} material={M.head} scale={[1.02, 0.97, 0.93]} castShadow />
          <mesh geometry={G.head} material={OL} scale={[1.02, 0.97, 0.93]} />
          <mesh geometry={G.face} material={M.face} scale={[1.02, 0.97, 0.93]} renderOrder={2} />
          {hero ? <AviatorCap M={M} /> : <Helmet M={M} />}
        </group>
      </group>
    </group>
  );
};

function AviatorCap({ M }: { M: Mats }) {
  return (
    <group scale={[1.02, 0.97, 0.93]}>
      <group rotation={[-0.5, 0, 0]} position={[0, 0.03, -0.02]}>
        <mesh geometry={G.cap} material={M.cap} castShadow />
        <mesh geometry={G.cap} material={OL} />
      </group>
      {/* strap band + cream rim */}
      <mesh geometry={G.band} material={M.band} rotation={[Math.PI / 2 - 0.5, 0, 0]} position={[0, 0.13, -0.005]} />
      <mesh rotation={[Math.PI / 2 - 0.5, 0, 0]} position={[0, 0.088, 0.008]} material={M.cream}>
        <torusGeometry args={[0.335, 0.011, 8, 64]} />
      </mesh>
      {/* goggles */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.088, 0.205, 0.262]} rotation={[-0.62, s * 0.3, 0]} scale={0.72}>
          <mesh geometry={G.rim} material={M.brass} />
          <mesh geometry={G.lens} material={M.lens} position={[0, 0, 0.004]} />
          <mesh geometry={G.rim} material={OLs} scale={1.05} />
        </group>
      ))}
      <mesh position={[0, 0.2, 0.29]} rotation={[-0.62, 0, 0]} material={M.brass}>
        <boxGeometry args={[0.06, 0.02, 0.02]} />
      </mesh>
      {/* ear flaps */}
      {[-1, 1].map((s) => (
        <group key={'f' + s} position={[s * 0.322, -0.03, 0.06]} rotation={[0.12, 0, s * 0.05]}>
          <mesh geometry={G.flap} material={M.cap} castShadow />
          <mesh geometry={G.flap} material={OLs} />
          <mesh position={[0, -0.02, 0.07]} material={M.cream}>
            <boxGeometry args={[0.035, 0.2, 0.02]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Helmet({ M }: { M: Mats }) {
  return (
    <group rotation={[-0.18, 0, 0]} position={[0, 0.03, -0.01]}>
      <mesh geometry={G.helmet} material={M.helmet} castShadow />
      <mesh geometry={G.helmet} material={OL} />
      <mesh geometry={G.hbrim} material={M.helmet} position={[0, 0.045, 0]} />
    </group>
  );
}
