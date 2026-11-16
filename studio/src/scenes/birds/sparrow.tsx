import React, {useMemo} from 'react';
import * as THREE from 'three';
import {rng} from '../../lib/anim';

/**
 * عصفور دوري (ذكر) مرسوم من الصفر.
 * الأصل (0,0,0) = نقطة وقوف الرجلين فوق السلك. وجهه لـ+z، والسلك ماشي على محور x.
 * fly: 0 قاعد، 1 طاير (الجناحين مفتوحين وبيرفرفوا، والرجلين مطويين)
 * flap: زاوية الرفرفة (راديان) لما يكون طاير، look: لفّة الراس، tilt: ميلان الجسم لفوق
 */
const C = (h: string) => new THREE.Color(h);
const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, Math.max(0, Math.min(1, k)));
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const PAL = {
  belly: C('#cfc8b9'), flank: C('#b9b0a0'), back: C('#7a5233'), streakD: C('#3a271a'), streakL: C('#c9a46e'),
  crown: C('#8b8a8e'), chestnut: C('#8a4a25'), cheek: C('#ebe7de'), black: C('#1c1b1b'), rump: C('#8a7d6c'),
};

const fluff = (seed: number) => {
  const r = rng(seed);
  const w = Array.from({length: 10}, () => ({v: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(6 + r() * 10), p: r() * 6.28}));
  return (x: number, y: number, z: number) => w.reduce((s, q) => s + Math.sin(q.v.x * x + q.v.y * y + q.v.z * z + q.p), 0) / w.length;
};

const bodyGeo = () => {
  const g = new THREE.SphereGeometry(1, 64, 48);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const f = fluff(3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // كمثرى: الصدر لقدّام منفوخ، الضهر أنحف لورا
    const front = sm(-0.2, 0.9, z);
    const rx = 0.038 * (0.85 + 0.2 * front), ry = 0.04 * (0.85 + 0.18 * front);
    const k = 1 + 0.025 * f(x, y, z);
    p.setXYZ(i, x * rx * k, y * ry * k, z * 0.078 * k);
    let c = mix(PAL.flank, PAL.belly, sm(-0.2, -0.8, y));
    const backK = sm(0.1, 0.55, y) * sm(0.7, -0.1, z);
    if (backK > 0) {
      const st = Math.sin(x * 30 + z * 6 + Math.sin(z * 9) * 1.5);
      let bc = PAL.back.clone();
      if (st > 0.55) bc = PAL.streakD.clone(); else if (st < -0.65) bc = PAL.streakL.clone();
      c = mix(c, bc, backK);
    }
    c = mix(c, PAL.rump, sm(-0.6, -1, z) * sm(-0.2, 0.4, y));
    // الصدرية السودا (الذكر) نازلة على الصدر
    const bib = sm(0.55, 0.85, z) * sm(-0.1, 0.25, y) * (1 - sm(0.25, 0.55, Math.abs(x)));
    c = mix(c, PAL.black, bib);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};

const headGeo = () => {
  const g = new THREE.SphereGeometry(1, 56, 40);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, x * 0.028, y * 0.027, z * 0.031);
    const ax = Math.abs(x);
    let c = PAL.crown.clone();
    // شريط بني من ورا العين للقفا
    c = mix(c, PAL.chestnut, sm(0.35, 0.6, ax) * sm(0.6, 0.2, y) * sm(0.75, 0.2, z) * sm(-0.35, 0.0, y));
    c = mix(c, PAL.chestnut, sm(0.0, -0.6, z) * sm(0.55, 0.0, y) * sm(-0.4, 0, y));
    // الخد الأبيض
    c = mix(c, PAL.cheek, sm(0.45, 0.75, ax) * sm(0.0, -0.35, y) * sm(-0.3, 0.2, z));
    // خط أسود عند العين والمنقار، والحلق أسود
    c = mix(c, PAL.black, sm(0.55, 0.85, z) * sm(-0.25, 0.1, y) * sm(0.45, 0.2, Math.abs(y - 0.05) + 0.2));
    c = mix(c, PAL.black, sm(0.3, 0.7, z) * sm(-0.2, -0.55, y) * (1 - sm(0.45, 0.7, ax)));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};

/** جناح: لوح مقوّس عليه رسمة ريش (غطاء بني، خط أبيض، وريش طيران غامق) */
const wingTex = () => {
  const W = 512, H = 200, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  // الشكل: من الكتف (يسار) لطرف الجناح (يمين)
  g.beginPath();
  g.moveTo(8, H * 0.35);
  g.quadraticCurveTo(W * 0.35, 4, W * 0.98, H * 0.42);
  g.quadraticCurveTo(W * 0.7, H * 0.98, W * 0.3, H * 0.92);
  g.quadraticCurveTo(10, H * 0.85, 8, H * 0.35);
  g.closePath();
  g.save(); g.clip();
  g.fillStyle = '#3b2a1e'; g.fillRect(0, 0, W, H);
  // ريش الطيران (طويل، غامق بأطراف فاتحة)
  for (let i = 0; i < 9; i++) {
    const y0 = H * (0.45 + i * 0.06);
    g.fillStyle = i % 2 ? '#3d2c1f' : '#45321f';
    g.beginPath(); g.ellipse(W * 0.62, y0, W * 0.38, H * 0.07, -0.05, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(200,170,120,0.55)'; g.lineWidth = 2; g.stroke();
  }
  // الغطاء الكبير: بني دافي بأطراف فاتحة
  for (let i = 0; i < 8; i++) {
    g.fillStyle = '#7d5232';
    g.beginPath(); g.ellipse(W * (0.12 + i * 0.055), H * 0.42, W * 0.06, H * 0.2, 0.3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(214,180,120,0.8)'; g.lineWidth = 3; g.stroke();
  }
  // الخط الأبيض
  g.fillStyle = '#efe9dc';
  g.beginPath(); g.ellipse(W * 0.3, H * 0.27, W * 0.24, H * 0.05, -0.05, 0, Math.PI * 2); g.fill();
  // الكتف بني محمّر
  g.fillStyle = '#8a4a25';
  g.beginPath(); g.ellipse(W * 0.14, H * 0.22, W * 0.14, H * 0.14, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const wingGeo = () => {
  const L = 0.105, Hh = 0.042;
  const g = new THREE.PlaneGeometry(L, Hh, 24, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    // انحناء حوالين الجسم
    p.setZ(i, -0.9 * y * y);
  }
  g.translate(L / 2, 0, 0); // الكتف عند x=0
  g.computeVertexNormals();
  return g;
};

const featherGeo = () => {
  const g = new THREE.PlaneGeometry(0.02, 0.092, 2, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (0.75 + 0.25 * Math.cos(y * 20))); }
  g.translate(0, -0.046, 0);
  return g;
};

const Seg: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r: number; mat: THREE.Material}> = ({a, b, r, mat}) => {
  const d = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q} material={mat} castShadow>
      <cylinderGeometry args={[r * 0.85, r, d.length(), 8]} />
    </mesh>
  );
};

export const HouseSparrow: React.FC<{t?: number; fly?: number; flap?: number; look?: number; tilt?: number; wireR?: number; tailFlick?: number}> = ({t = 0, fly = 0, flap, look = 0, tilt = 0.38, wireR = 0.018, tailFlick = 0}) => {
  const g = useMemo(() => ({body: bodyGeo(), head: headGeo(), wing: wingGeo(), feather: featherGeo(), wtex: wingTex()}), []);
  const mats = useMemo(() => ({
    plum: new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.9}),
    wing: new THREE.MeshStandardMaterial({map: g.wtex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85}),
    tail: new THREE.MeshStandardMaterial({color: '#4c3627', side: THREE.DoubleSide, roughness: 0.85}),
    beak: new THREE.MeshPhysicalMaterial({color: '#2b2a2c', roughness: 0.35, clearcoat: 0.6}),
    eye: new THREE.MeshPhysicalMaterial({color: '#0b0a0a', roughness: 0.05, clearcoat: 1}),
    leg: new THREE.MeshStandardMaterial({color: '#8e6a58', roughness: 0.7}),
    thigh: new THREE.MeshStandardMaterial({color: '#bcb3a2', roughness: 0.95}),
  }), [g]);
  const flapA = flap ?? Math.sin(t * Math.PI * 2 * 9) * 1.0;
  const spread = fly; // 0 مطوي، 1 مفتوح
  const legsK = 1 - fly;
  const bodyTilt = tilt * (1 - fly);
  // الرجلين: من تحت الجسم للسلك، والأصابع ملفوفة عليه
  // الورك جوّا الجسم، وبيلف مع ميلان الجسم (عشان الرجل ما تنفصل عنه)
  const legs = [1, -1].map((s) => {
    const hip = new THREE.Vector3(0.011 * s, 0.022, 0.006).applyAxisAngle(new THREE.Vector3(1, 0, 0), -bodyTilt);
    const ankle = new THREE.Vector3(0.011 * s, 0.004, 0.004);
    return {hip, ankle, s};
  });
  const toeArc = (s: number, a0: number, a1: number, back = false) => {
    const pts = Array.from({length: 7}, (_, i) => {
      const a = a0 + (a1 - a0) * (i / 6);
      return new THREE.Vector3(0.011 * s + (back ? 0 : 0.004 * s * (i / 6)), -wireR + Math.cos(a) * (wireR + 0.003), Math.sin(a) * (wireR + 0.003) * (back ? -1 : 1));
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0022, 6, false);
  };
  // طول الإصبع ثابت تقريباً (~0.024)، فعلى سلك تخين بيلف زاوية أصغر
  const span = Math.min(2.1, 0.024 / (wireR + 0.003));
  const toes = useMemo(() => [1, -1].map((s) => [toeArc(s, 0.1, 0.1 + span), toeArc(s, 0.1, 0.1 + span * 0.9), toeArc(s, 0.1, 0.1 + span * 0.85, true)]), [wireR, span]);
  return (
    <group>
      {legsK > 0.02 && (
        <group scale={[1, legsK, 1]}>
          {legs.map((L) => <Seg key={L.s} a={L.hip} b={L.ankle} r={0.0028} mat={mats.leg} />)}
          {legs.map((L) => <mesh key={'f' + L.s} position={L.hip.clone().lerp(L.ankle, 0.25)} scale={[0.008, 0.011, 0.009]} material={mats.thigh}><sphereGeometry args={[1, 16, 12]} /></mesh>)}
          {toes.map((ts, i) => ts.map((tg, j) => <mesh key={i + '-' + j} geometry={tg} material={mats.leg} rotation={[0, j === 1 ? 0.35 * (i ? -1 : 1) : 0, 0]} />))}
        </group>
      )}
      {/* كل الجسم بيميل لفوق حوالين نقطة الرجلين */}
      <group rotation={[-bodyTilt, 0, 0]}>
        <mesh geometry={g.body} material={mats.plum} position={[0, 0.045, -0.006]} castShadow receiveShadow />
        {/* الراس */}
        <group position={[0, 0.079, 0.054]} rotation={[bodyTilt * 0.6, look, 0]}>
          <mesh geometry={g.head} material={mats.plum} castShadow />
          <mesh material={mats.beak} position={[0, -0.004, 0.034]} rotation={[Math.PI / 2 + 0.15, 0, 0]} castShadow>
            <coneGeometry args={[0.0095, 0.02, 20]} />
          </mesh>
          {[1, -1].map((s) => (
            <mesh key={s} material={mats.eye} position={[0.019 * s, 0.006, 0.019]} scale={[0.6, 1, 1]}><sphereGeometry args={[0.0062, 16, 12]} /></mesh>
          ))}
        </group>
        {/* الجناحين */}
        {[1, -1].map((s) => (
          <group key={'w' + s} position={[0.042 * s, 0.059, 0.03]} rotation={[0, 0, s * (spread * flapA - 0.08 * (1 - spread))]}>
            <group rotation={[0, s > 0 ? Math.PI / 2 + 0.15 * (1 - spread) - spread * 1.35 : Math.PI / 2 - 0.15 * (1 - spread) + spread * 1.35, (1 - spread) * -0.36 * s]}>
              <group rotation={[(1 - spread) * 0.12, 0, 0]} scale={[1, 1, s]}>
                <mesh geometry={g.wing} material={mats.wing} castShadow />
              </group>
            </group>
          </group>
        ))}
        {/* الذنب */}
        <group position={[0, 0.036, -0.07]} rotation={[0.1 - 0.15 * fly + tailFlick, 0, 0]}>
          {Array.from({length: 7}, (_, i) => {
            const k = (i - 3) / 3;
            return <mesh key={i} geometry={g.feather} material={mats.tail} rotation={[Math.PI / 2, k * (0.1 + 0.4 * fly), 0]} position={[k * 0.004, 0.0012 * (1 - Math.abs(k)), 0]} scale={[0.8, 1 - 0.08 * Math.abs(k), 1]} castShadow />;
          })}
        </group>
      </group>
    </group>
  );
};
