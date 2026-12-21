// ep34 · the cast drawn with the cartoon kit's own characters (kit34/character, copied from .claude/skills/cartoon-shorts-kit).
// Every frame each actor is rebuilt from its pose (a pure function of the frame), as the kit's Character3 does, inside a group
// that puts the kit's D units (head width = 1) into the world in metres. Only the actors the camera can see are built.
import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {buildCharacter, disposeCharacter, type Env, type Style3} from '../../kit34/character/build';
import {swingFoot, clamp, mix} from '../../kit34/character/motion';
import {applySiteLight, setFaceDrawer, type SiteLight} from '../../kit34/character/paint';
import {hybridDrawer} from './oldface34';
import type {Foot, Pose3} from '../../kit34/character/skeleton';
import {makeHat34, makeMusket, type Hat34} from './hats34';

export type K3 = [number, number, number];
export type XZ = [number, number];
/** metres per D for a grown-up (head-to-sole 3.3 D ≈ 1.6 m) */
export const S_ADULT = 0.485;

export type Actor = {
  pos: V3W; // world point the group hangs from (on the ground under the hips, or the swing seat)
  s: number; // metres per D
  rotZ?: number; // the whole body turns about world z (the kid rides the swing's angle)
  pose: Pose3; // D, in the group's space
  style: Style3;
  hat?: Hat34;
  musket?: K3; // the musket's direction (D space), its butt in the right hand
  air?: boolean; // off the ground: no contact shadow
  spit?: number; // seconds since he spat out a mouthful of river (Momin, Dec 15: head shake + a puff of water out of the water)
};
/** a hat that is not on anybody's head (the shako the river took): world position, rotation (rad), metres per D */
export type LooseHat = {pos: V3W; rot: V3W; s: number; hat: Hat34};
// the spat water: a handful of drops in pale river blue, shared by everybody
const DROP_GEO = new THREE.SphereGeometry(1, 10, 8);
const DROP_MAT = new THREE.MeshStandardMaterial({color: '#d6ecf6', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.88});
function spitDrops(grp: THREE.Object3D, c: THREE.Object3D, tau: number, waterY: number) {
  const head = c.userData.head as THREE.Object3D | undefined;
  if (!head || tau < 0 || tau > 0.75) return;
  c.updateMatrixWorld(true);
  const mouth = grp.worldToLocal(head.localToWorld(new THREE.Vector3(0, -0.2, 0.5)));
  const fwd = grp.worldToLocal(head.localToWorld(new THREE.Vector3(0, -0.2, 1.5))).sub(mouth).setY(0).normalize();
  const side = new THREE.Vector3(fwd.z, 0, -fwd.x);
  for (let k = 0; k < 14; k++) {
    const t = tau - k * 0.012; if (t <= 0) continue;       // a short stream, not one blob
    const v = 3.4 + 1.6 * hs(k * 3.7), sp = (hs(k * 5.1) - 0.5) * 0.7, up = 1.4 + 1.2 * hs(k * 2.3);
    const p = mouth.clone().addScaledVector(fwd, v * t).addScaledVector(side, sp * v * t * 0.35);
    p.y += up * t - 0.5 * 20 * t * t;                       // gravity in D/s² (one D is about half a metre)
    if (p.y < waterY) continue;                               // back in the river
    const m = new THREE.Mesh(DROP_GEO, DROP_MAT); m.position.copy(p); m.scale.setScalar((0.035 + 0.035 * hs(k * 9.3)) * (1 - 0.4 * Math.min(1, t / 0.6)));
    grp.add(m);
  }
}
type V3W = [number, number, number];

const Y = new THREE.Vector3(0, 1, 0);
// the kit caches its paint per light value: a coarse step keeps a handful of materials for the whole episode
// (a fine step made new materials every frame while the sun moved at the bridge's fall, and the renderer stalled)
const q2 = (x: number) => Math.round(x * 10) / 10;
setFaceDrawer(hybridDrawer); // only faces that carry `old` are drawn the old way

const hs = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const MARKS = ['freckles', 'mole', 'blush', 'bags', 'wrinkles', 'stubble', 'nose', 'sideburns', 'bigbrows'];
const STACHES = ['walrus', 'handlebar', 'bushy', 'chevron', 'pencil', 'toothbrush'];
/** the old ep34 face for this person: a mark or two, their mustache in one of the old shapes, now and then glasses */
function oldLook(st: Style3) {
  const sd = st.seed ?? 1, n = hs(sd * 1.7) < 0.35 ? 0 : hs(sd * 2.3) < 0.7 ? 1 : 2, marks: string[] = [];
  for (let i = 0; i < n; i++) { const m = MARKS[Math.floor(hs(sd * 3.1 + i * 5.3) * MARKS.length)]; if (!marks.includes(m)) marks.push(m); }
  const st2 = st as Style3 & {mark?: {t: string}; hair?: {color?: string}};
  return {marks, stache: st2.mark?.t === 'mustache' ? STACHES[Math.floor(hs(sd * 4.7) * STACHES.length)] : undefined,
    stacheCol: st2.hair?.color ?? '#3b2a22', glasses: hs(sd * 6.1) < 0.1};
}
/** does this person wear the old face? share 0 = everyone the kit's, 1 = everyone the old one */
export const wearsOld = (st: Style3, share: number) => share > 0 && hs((st.seed ?? 1) * 7.3 + 0.5) < share;

export const KitActors: React.FC<{actors: Actor[]; sunDir: V3W; site: SiteLight; oldShare?: number; noShadow?: boolean; loose?: LooseHat[]; waterY?: number}> = ({actors, sunDir, site, oldShare = 0, noShadow = false, loose = [], waterY = -99}) => {
  const scene = useThree((s) => s.scene), camera = useThree((s) => s.camera), invalidate = useThree((s) => s.invalidate);
  const root = useMemo(() => new THREE.Group(), []);
  useLayoutEffect(() => { scene.add(root); return () => { scene.remove(root); }; }, [scene, root]);
  useLayoutEffect(() => {
    // the kit caches its paint by the light's numbers: one quantized light per frame keeps that cache small
    const l = new THREE.Vector3(...sunDir).normalize();
    const light: K3 = [q2(l.x), q2(l.y), q2(l.z)];
    camera.updateMatrixWorld();
    const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const built: THREE.Object3D[] = [];
    for (const a of actors) {
      if (!fr.intersectsSphere(new THREE.Sphere(new THREE.Vector3(a.pos[0], a.pos[1] + a.s * 1.6, a.pos[2]), a.s * 3.2))) continue;
      const grp = new THREE.Group();
      grp.position.set(...a.pos); grp.rotation.z = a.rotZ ?? 0; grp.scale.setScalar(a.s);
      root.add(grp); grp.updateMatrixWorld(true);
      const camL = grp.worldToLocal(camera.position.clone());
      const env: Env = {cam: [camL.x, camL.y, camL.z], light, ground: 0, shadow: '#2c2a3a', shadowStrength: a.air ? 0 : 0.3, site};
      // a person can be given the old face outright (and its parts chosen) with style.oldFace; otherwise the share decides
      const ov = (a.style as Style3 & {oldFace?: true | {marks?: string[]; stache?: string; stacheCol?: string; glasses?: boolean}}).oldFace;
      const pose = ov || wearsOld(a.style, oldShare) ? {...a.pose, face: {...a.pose.face, old: {...oldLook(a.style), ...(ov && ov !== true ? ov : {})}}} : a.pose;
      const st = pose !== a.pose && (a.style as {mark?: {t: string}}).mark?.t === 'mustache' ? {...a.style, mark: undefined} : a.style; // the old face draws its own mustache
      const c = buildCharacter(pose, st, env);
      grp.add(c);
      if (a.hat && !(a.style as Style3 & {head33?: unknown}).head33) (c.userData.head as THREE.Object3D).add(makeHat34(a.hat, light));
      if (a.musket) {
        const hand = (c.userData.joints.handR as THREE.Vector3).clone(), d = new THREE.Vector3(...a.musket).normalize();
        const m = makeMusket(light); m.position.copy(hand.addScaledVector(d, -0.32)); m.quaternion.setFromUnitVectors(Y, d); grp.add(m);
      }
      if (a.spit !== undefined) spitDrops(grp, c, a.spit, (waterY - a.pos[1]) / a.s);
      applySiteLight(grp, site);
      if (!noShadow) grp.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) m.castShadow = true; });
      built.push(c);
    }
    for (const h of loose) {
      if (!fr.intersectsSphere(new THREE.Sphere(new THREE.Vector3(...h.pos), h.s * 1.2))) continue;
      const g = new THREE.Group(); g.position.set(...h.pos); g.rotation.set(...h.rot); g.scale.setScalar(h.s);
      g.add(makeHat34(h.hat, light)); root.add(g); applySiteLight(g, site);
      if (!noShadow) g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = true; });
    }
    invalidate();
    return () => {
      for (const c of built) disposeCharacter(c);
      root.clear();
    };
  });
  return null;
};

// ---------------- the walk (sheet §11, stepWalk in kit34/character/motion.ts) ----------------
/**
 * Planted feet on any path: `hip(τ)` is where the walker is at time τ (world x, z) and `ph(τ)` its step clock (a footfall
 * every π). A foot lands at the point the body will be over half a step later, stays there while the body passes over it,
 * then swings on the kit's curve to its next point; the right foot swings on even steps. The hips drop as a foot lands
 * and rise as the free foot passes. Standing still, the feet rest side by side and nothing moves.
 */
export function stepFeet(o: {t: number; hip: (τ: number) => XZ; ph: (τ: number) => number; pos: V3W; s: number; turn: number;
  width?: number; lift?: number; height?: number; drop?: number}) {
  const W = o.width ?? 0.17, H = o.height ?? 1.21, h = 1 / 120;
  const right: XZ = [-Math.cos(o.turn), Math.sin(o.turn)];
  const loc = (p: XZ): XZ => [(p[0] - o.pos[0]) / o.s, (p[1] - o.pos[2]) / o.s];
  const a = o.hip(o.t - 0.15), b = o.hip(o.t + 0.15);
  const speed = Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3;
  const e = clamp((speed - 0.05) / 0.25);
  const om = Math.max(1e-3, (o.ph(o.t + h) - o.ph(o.t - h)) / (2 * h));
  const u = o.ph(o.t) / Math.PI, k = Math.floor(u), q = u - k, T = Math.PI / om;
  const isR = (j: number) => ((j % 2) + 2) % 2 === 1; // the foot that lands at footfall j
  const plant = (j: number): XZ => {
    const c = o.hip(o.t + (j - u) * T + T / 2), sd = isR(j) ? 1 : -1;
    return [c[0] + right[0] * W * sd * o.s, c[1] + right[1] * W * sd * o.s];
  };
  const stand = (sd: number): XZ => [right[0] * W * sd * 1.15, right[1] * W * sd * 1.15];
  const ANK = 0.034;
  let fR: Foot, fL: Foot;
  if (e <= 0) {
    fR = {p: [stand(1)[0], ANK, stand(1)[1]], heading: o.turn - 0.12};
    fL = {p: [stand(-1)[0], ANK, stand(-1)[1]], heading: o.turn + 0.12};
  } else {
    const sw = swingFoot(q, loc(plant(k - 1)), loc(plant(k + 1)), o.turn, o.turn, (o.lift ?? 0.34) * e);
    const pl = loc(plant(k)), st: Foot = {p: [pl[0], ANK, pl[1]], heading: o.turn, toe: 0};
    const rSwings = ((k % 2) + 2) % 2 === 0;
    fR = rSwings ? sw : st; fL = rSwings ? st : sw;
    // a slow walker's feet ease back to standing
    if (e < 1) for (const [f, sd] of [[fR, 1], [fL, -1]] as const) { const s0 = stand(sd); f.p = [mix(s0[0], f.p[0], e), f.p[1], mix(s0[1], f.p[2], e)]; }
  }
  const phi = Math.PI * u;
  return {hips: [0, H - (o.drop ?? 0.12) * Math.pow(Math.cos(phi), 2) * e, 0] as K3, footR: fR, footL: fL, fwdR: -Math.cos(phi) * e, e};
}
