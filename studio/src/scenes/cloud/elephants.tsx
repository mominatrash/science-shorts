import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {clamp, ease, rng} from '../../lib/anim';

/* =====================================================================
 * 100 فيل كرتوني لطيف، كل واحد قاعد على نفخة غيمة صغيرة.
 * بيطلعوا واحد واحد (pop) مع عدّاد، وبعدين بيتمايلوا وبيرفرفوا بدانيهم.
 * ===================================================================== */
const M = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const merge = (parts: [THREE.BufferGeometry, THREE.Matrix4][]) => {
  const g = mergeGeometries(parts.map(([geo, m]) => {
    const x = geo.applyMatrix4(m).toNonIndexed();
    x.deleteAttribute('uv');
    return x;
  }));
  return g;
};
const S = () => new THREE.SphereGeometry(1, 24, 18);

/* الفيل باتجاه +x. راس كبير (نسب كرتونية)، جسم مدور، رجلين قصار */
const bodyGeo = () => {
  const trunk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.32, 1.42, 0), new THREE.Vector3(1.58, 1.2, 0), new THREE.Vector3(1.7, 0.95, 0), new THREE.Vector3(1.68, 0.78, 0), new THREE.Vector3(1.55, 0.74, 0),
  ]), 20, 0.14, 10);
  return merge([
    [S(), M(0, 1.0, 0, 1.0, 0.82, 0.8)],               // جسم
    [S(), M(1.0, 1.55, 0, 0.72, 0.68, 0.7)],          // راس
    [trunk, new THREE.Matrix4()],
    [S(), M(1.55, 0.74, 0, 0.15, 0.15, 0.15)],        // طرف الخرطوم
    [new THREE.CylinderGeometry(0.24, 0.26, 0.55, 14), M(0.5, 0.35, 0.38)],
    [new THREE.CylinderGeometry(0.24, 0.26, 0.55, 14), M(0.5, 0.35, -0.38)],
    [new THREE.CylinderGeometry(0.24, 0.26, 0.55, 14), M(-0.5, 0.35, 0.38)],
    [new THREE.CylinderGeometry(0.24, 0.26, 0.55, 14), M(-0.5, 0.35, -0.38)],
    [new THREE.ConeGeometry(0.06, 0.4, 8), M(-1.02, 1.0, 0, 1, 1, 1, 0, 0, 2.3)],
    [S(), M(-1.22, 0.86, 0, 0.08, 0.1, 0.08)],         // شوشة الذيل
  ]);
};
const toeGeo = () => merge(([[0.5, 0.38], [0.5, -0.38], [-0.5, 0.38], [-0.5, -0.38]] as const).flatMap(([x, z]) =>
  [-1, 0, 1].map((k) => [S(), M(x + 0.2, 0.1, z + k * 0.09, 0.06, 0.05, 0.05)] as [THREE.BufferGeometry, THREE.Matrix4])));
// الدينة: قرص مسطح بمحور عند طرفه (بيرفرف حوالين y)
const earGeo = (inner: boolean) => {
  const g = new THREE.SphereGeometry(1, 24, 16);
  g.applyMatrix4(M(0, 0, 0, inner ? 0.05 : 0.07, inner ? 0.42 : 0.52, inner ? 0.36 : 0.46));
  g.translate(0, 0, inner ? 0.44 : 0.46);
  return g;
};
const eyeGeo = () => merge([[S(), M(1.52, 1.72, 0.3, 0.1, 0.12, 0.1)], [S(), M(1.52, 1.72, -0.3, 0.1, 0.12, 0.1)]]);
const glintGeo = () => merge([[S(), M(1.6, 1.77, 0.33, 0.035, 0.035, 0.035)], [S(), M(1.6, 1.77, -0.27, 0.035, 0.035, 0.035)]]);
const cheekGeo = () => merge([[S(), M(1.42, 1.48, 0.42, 0.04, 0.09, 0.12)], [S(), M(1.42, 1.48, -0.42, 0.04, 0.09, 0.12)]]);
const puffGeo = () => merge([[S(), M(0, 0, 0, 1.1, 0.42, 0.9)], [S(), M(0.7, 0.05, 0.3, 0.6, 0.35, 0.5)], [S(), M(-0.7, 0.05, -0.2, 0.65, 0.35, 0.55)], [S(), M(0.1, 0.12, -0.55, 0.55, 0.3, 0.45)]]);

export type Ele = {p: THREE.Vector3; ry: number; at: number; ph: number; s: number};
export const ELE: Ele[] = (() => {
  // 100 مكان جوا الغيمة: طبقات بيضاوية، ما في شبكة جامدة
  const r = rng(12);
  const out: Ele[] = [];
  let tries = 0;
  while (out.length < 100 && tries < 6000) {
    tries++;
    const p = new THREE.Vector3((r() - 0.5) * 8.2, -0.9 + r() * 3.4, (r() - 0.5) * 4.6);
    const inside = (p.x / 4.3) ** 2 + ((p.y + 0.6) / 3.6) ** 2 + (p.z / 2.6) ** 2 < 1 && p.y < 2.6 - Math.abs(p.x) * 0.35;
    if (!inside || out.some((o) => o.p.distanceTo(p) < 0.78)) continue;
    out.push({p, ry: (r() - 0.5) * 1.6 + (r() > 0.5 ? 0 : Math.PI), at: 0, ph: r() * 6.28, s: 0.85 + r() * 0.3});
  }
  // ترتيب الظهور: من تحت لفوق مع شوية عشوائية (متل ما بتتعبّى)
  out.sort((a, b) => a.p.y + a.p.x * 0.05 - (b.p.y + b.p.x * 0.05));
  // البطل: فيل قدّام وتحت، بيطلع أول واحد وبيطلع عالكاميرا (3/4)
  const hi = out.reduce((b, e, i) => (e.p.z - e.p.y * 0.4 > out[b].p.z - out[b].p.y * 0.4 ? i : b), 0);
  const [hero] = out.splice(hi, 1);
  hero.ry = -Math.PI / 2 + 0.55;
  hero.s = 1.1;
  out.unshift(hero);
  out.forEach((e, i) => { e.at = i === 0 ? 0 : 0.12 + (i / out.length) * 0.88; });
  return out;
})();

const SCALE = 0.25;
export const Elephants: React.FC<{t: number; show: number; dissolve: number; origin: THREE.Vector3}> = ({t, show, dissolve, origin}) => {
  const geos = useMemo(() => ({body: bodyGeo(), toe: toeGeo(), ear: earGeo(false), earIn: earGeo(true), eye: eyeGeo(), glint: glintGeo(), cheek: cheekGeo(), puff: puffGeo()}), []);
  const meshes = useMemo(() => {
    const mk = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const x = new THREE.InstancedMesh(g, m, ELE.length);
      x.frustumCulled = false;
      x.castShadow = true;
      return x;
    };
    const skin = new THREE.MeshStandardMaterial({color: '#aab7cc', roughness: 0.55, emissive: '#3a4a66', emissiveIntensity: 0.25, side: THREE.DoubleSide});
    return {
      body: mk(geos.body, skin),
      toe: mk(geos.toe, new THREE.MeshStandardMaterial({color: '#f3ead9', roughness: 0.5})),
      earL: mk(geos.ear, skin), earR: mk(geos.ear, skin),
      inL: mk(geos.earIn, new THREE.MeshStandardMaterial({color: '#f6a3b5', roughness: 0.6, emissive: '#ff8fa8', emissiveIntensity: 0.2, side: THREE.DoubleSide})),
      inR: mk(geos.earIn, new THREE.MeshStandardMaterial({color: '#f6a3b5', roughness: 0.6, emissive: '#ff8fa8', emissiveIntensity: 0.2, side: THREE.DoubleSide})),
      eye: mk(geos.eye, new THREE.MeshStandardMaterial({color: '#141821', roughness: 0.2})),
      glint: mk(geos.glint, new THREE.MeshBasicMaterial({color: '#ffffff', toneMapped: false})),
      cheek: mk(geos.cheek, new THREE.MeshStandardMaterial({color: '#ff9fb2', roughness: 0.7, transparent: true, opacity: 0.8})),
      puff: mk(geos.puff, new THREE.MeshStandardMaterial({color: '#f4f7fc', roughness: 0.95, emissive: '#c8d6ea', emissiveIntensity: 0.25})),
    };
  }, [geos]);
  useLayoutEffect(() => {
    const base = new THREE.Matrix4(), tmp = new THREE.Matrix4();
    const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    ELE.forEach((e, i) => {
      // بيطلع: النفخة أول، وبعدين الفيل بينط عليها
      const a0 = (show - e.at * 0.82) / 0.18;
      const pa = clamp(a0 * 1.4), fa = clamp(a0 - 0.25);
      const gone = clamp(dissolve * 1.6 - e.at * 0.6);
      const kp = ease('back.out(2)')(pa) * (1 - gone);
      const kf = ease('back.out(2.6)')(fa) * (1 - gone);
      const hop = Math.sin(Math.PI * clamp(fa)) * 0.25 * (fa < 1 ? 1 : 0);
      const bob = 0.05 * Math.sin(t * 2.2 + e.ph);
      const sway = 0.12 * Math.sin(t * 1.4 + e.ph);
      pos.set(origin.x + e.p.x, origin.y + e.p.y + bob, origin.z + e.p.z);
      quat.setFromEuler(new THREE.Euler(0, e.ry, 0));
      // النفخة
      scl.setScalar(SCALE * 1.15 * e.s * kp);
      base.compose(pos.clone().add(new THREE.Vector3(0, -0.02, 0)), quat, scl);
      meshes.puff.setMatrixAt(i, kp > 0.001 ? base : zero);
      // الفيل
      if (kf <= 0.001) {
        ['body', 'toe', 'earL', 'earR', 'inL', 'inR', 'eye', 'glint', 'cheek'].forEach((k) => meshes[k as 'body'].setMatrixAt(i, zero));
        return;
      }
      const sq = 1 + 0.18 * Math.sin(Math.PI * clamp(fa * 1.2)) * (fa < 1 ? 1 : 0); // انضغاط لما ينزل
      base.compose(pos.clone().add(new THREE.Vector3(0, 0.04 + hop * SCALE * 4, 0)), quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, sway * 0.4))),
        new THREE.Vector3(SCALE * e.s * kf * sq, SCALE * e.s * kf / sq, SCALE * e.s * kf * sq));
      meshes.body.setMatrixAt(i, base);
      meshes.toe.setMatrixAt(i, base);
      meshes.eye.setMatrixAt(i, base);
      meshes.glint.setMatrixAt(i, base);
      meshes.cheek.setMatrixAt(i, base);
      // الدينين بيرفرفوا
      const flap = 0.35 + 0.3 * Math.sin(t * 5 + e.ph) * Math.sin(t * 0.9 + e.ph * 2) ** 2;
      const earAt = (side: 1 | -1) => tmp.copy(base).multiply(M(0.85, 1.62, side * 0.32, 1, 1, side, 0, side * (0.25 + flap), 0));
      meshes.earL.setMatrixAt(i, earAt(1));
      meshes.inL.setMatrixAt(i, tmp.clone().multiply(M(0.02, 0, 0)));
      meshes.earR.setMatrixAt(i, earAt(-1));
      meshes.inR.setMatrixAt(i, tmp.clone().multiply(M(0.02, 0, 0)));
    });
    Object.values(meshes).forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  });
  if (show <= 0.001 || dissolve >= 0.999) return null;
  return (
    <group>
      {Object.entries(meshes).map(([k, m]) => <primitive key={k} object={m} renderOrder={10} />)}
    </group>
  );
};
