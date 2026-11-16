import React, {useMemo} from 'react';
import * as THREE from 'three';
import {P, clamp, lerp, rng} from '../../lib/anim';

// ============================================================
// راس بشري 3D حقيقي (مش رسمة): كرة متشكّلة لوجه، فك بينفتح فعلياً
// (الشفة التحتانية بتنفصل عن الفوقانية وبيبين جوّا التم والسنان واللسان)،
// جفون بتسكّر، حواجب، أدان، شعر بسماكة وخيوط، ورقبة وكتاف.
// كل شي محكوم بالفريم (q = قديش التثاؤب مفتوح، 0..1).
// ============================================================

const sm = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const g2 = (x: number, y: number, sx: number, sy: number) => Math.exp(-((x / sx) ** 2) - (y / sy) ** 2);

/** خط التم (بإحداثيات الكرة الأصلية) ونص عرضه */
const M0 = -0.5;
const MW = 0.2;
/** مفصل الفك (بإحداثيات الراس) */
const HINGE = new THREE.Vector3(0, -0.38, -0.1);
/** أقصى فتحة للفك (راديان) */
const JAW_MAX = 0.42;

/** نقطة على الكرة (dx,dy,dz) ← نقطة على سطح الوجه */
export const deform = (dx: number, dy: number, dz: number) => {
  let x = dx * 0.8, y = dy;
  let z = dz * 0.94;
  if (dy < 0) {
    y = dy * (1.2 + 0.18 * sm(0, 1, dz));
    x *= 1 - 0.3 * sm(0, -1, dy);
    if (dz < 0) z *= 1 - 0.32 * sm(0, -1, dy);
  }
  const f = Math.max(0, dz);
  const ax = Math.abs(dx);
  z += 0.3 * g2(dx, dy + 0.27, 0.11, 0.2) * f * (1 - 0.4 * sm(-0.12, -0.42, dy)); // الأنف
  z += 0.06 * g2(ax - 0.09, dy + 0.4, 0.06, 0.06) * f; // جناحين الأنف
  z -= 0.07 * g2(ax - 0.37, dy + 0.0, 0.13, 0.1) * f; // تجويف العيون
  z += 0.04 * g2(ax - 0.3, dy - 0.14, 0.22, 0.05) * f; // عضمة الحاجب
  z += 0.035 * g2(ax - 0.4, dy + 0.3, 0.14, 0.14) * f; // الخدود
  z += 0.045 * g2(dx, dy - M0, 0.2, 0.09) * f; // الشفايف
  z += 0.04 * g2(dx, dy + 0.88, 0.16, 0.1) * f; // الدقن
  return new THREE.Vector3(x, y, z);
};
const front = (dx: number, dy: number) => Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
const at = (dx: number, dy: number) => deform(dx, dy, front(dx, dy));

/** أماكن تفاصيل الوجه (بإحداثيات الراس) */
export const FACE = {
  mouth: at(0, M0),
  nose: at(0, -0.3),
  eyeL: at(-0.37, 0.0),
  eyeR: at(0.37, 0.0),
};

type Base = {pos: Float32Array; nrm: Float32Array; col: Float32Array; w: Float32Array; hair: THREE.BufferGeometry};
const baseCache = new Map<string, Base>();

const hairline = (dz: number) => (dz >= 0 ? lerp(0.0, 0.52, sm(0.0, 0.85, dz)) : lerp(0.0, -0.5, sm(0, 0.7, -dz)));

const buildBase = (seg: number, skin: string): Base => {
  const key = seg + skin;
  const hit = baseCache.get(key);
  if (hit) return hit;
  const hs = Math.round(seg * 0.8);
  const sp = new THREE.SphereGeometry(1, seg, hs, -Math.PI / 2); // الدرزة ورا الراس (تحت الشعر)
  const pa = sp.attributes.position;
  const param = Float32Array.from(pa.array as Float32Array);
  for (let i = 0; i < pa.count; i++) {
    const v = deform(param[i * 3], param[i * 3 + 1], param[i * 3 + 2]);
    pa.setXYZ(i, v.x, v.y, v.z);
  }
  sp.computeVertexNormals();

  // ---- الشعر: نفس الشبكة، مثلثات فوق خط الشعر بس، منفوخة لبرّا
  const hair = new THREE.BufferGeometry();
  {
    const hp = new Float32Array(pa.count * 3);
    const n = sp.attributes.normal;
    for (let i = 0; i < pa.count; i++) {
      const dy = param[i * 3 + 1], dz = param[i * 3 + 2];
      const hl = hairline(dz);
      const th = (0.03 + 0.06 * sm(0.2, 1.0, dy)) * sm(hl - 0.02, hl + 0.16, dy) + 0.004;
      hp[i * 3] = pa.getX(i) + n.getX(i) * th;
      hp[i * 3 + 1] = pa.getY(i) + n.getY(i) * th;
      hp[i * 3 + 2] = pa.getZ(i) + n.getZ(i) * th;
    }
    const idx = sp.index!.array;
    const keep: number[] = [];
    for (let j = 0; j < idx.length; j += 3) {
      let cy = 0, cz = 0;
      for (let k = 0; k < 3; k++) { cy += param[idx[j + k] * 3 + 1]; cz += param[idx[j + k] * 3 + 2]; }
      cy /= 3; cz /= 3;
      if (cy > hairline(cz)) keep.push(idx[j], idx[j + 1], idx[j + 2]);
    }
    hair.setAttribute('position', new THREE.BufferAttribute(hp, 3));
    hair.setAttribute('uv', sp.attributes.uv.clone());
    hair.setIndex(keep);
    hair.computeVertexNormals();
  }

  // ---- الوجه: غير مفهرس عشان الشفة الفوقانية والتحتانية ينفصلوا
  const idx = sp.index!.array;
  const ni = sp.toNonIndexed();
  const N = ni.attributes.position.count;
  const pn = new Float32Array(N * 3);
  for (let k = 0; k < N; k++) for (let c = 0; c < 3; c++) pn[k * 3 + c] = param[idx[k] * 3 + c];
  // الصف الأقرب لخط التم = الدرزة
  let seam = 0, best = 9;
  for (let i = 0; i <= hs; i++) {
    const cy = Math.cos((i / hs) * Math.PI);
    if (Math.abs(cy - M0) < best) { best = Math.abs(cy - M0); seam = cy; }
  }
  const w = new Float32Array(N);
  const col = new Float32Array(N * 3);
  const cSkin = new THREE.Color(skin), cLip = new THREE.Color('#b25a55'), cBlush = new THREE.Color('#e07f6e'), tmp = new THREE.Color();
  for (let j = 0; j < N; j += 3) {
    const cy = (pn[j * 3 + 1] + pn[j * 3 + 4] + pn[j * 3 + 7]) / 3;
    const lower = cy < seam;
    for (let k = j; k < j + 3; k++) {
      const dx = pn[k * 3], dy = pn[k * 3 + 1], dz = pn[k * 3 + 2];
      const wv = sm(-0.36, -0.6, dy) * sm(-0.55, 0.25, dz);
      const kk = sm(MW, MW * 0.3, Math.abs(dx)) * Math.exp(-(((dy - seam) / 0.12) ** 2)) * sm(0.3, 0.6, dz);
      w[k] = lower ? lerp(wv, 1, kk) : lerp(wv, 0, kk);
      const lip = g2(dx, dy - seam, MW * 1.05, 0.065) * sm(0.4, 0.7, dz);
      const blush = g2(Math.abs(dx) - 0.42, dy + 0.28, 0.14, 0.12) * Math.max(0, dz);
      tmp.copy(cSkin).lerp(cBlush, 0.18 * blush).lerp(cLip, 0.62 * lip);
      col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b;
    }
  }
  const out: Base = {pos: ni.attributes.position.array as Float32Array, nrm: ni.attributes.normal.array as Float32Array, col, w, hair};
  baseCache.set(key, out);
  return out;
};

/** خيوط شعر ناعمة (bump) */
const hairTex = (() => {
  let c: THREE.CanvasTexture | null = null;
  return () => {
    if (c) return c;
    const S = 512, cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
    const r = rng(77);
    for (let i = 0; i < 1400; i++) {
      const x = r() * S, v = Math.floor(90 + r() * 120);
      g.strokeStyle = `rgba(${v},${v},${v},0.55)`;
      g.lineWidth = 0.6 + r() * 1.6;
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 30, S * 0.35, x + (r() - 0.5) * 30, S * 0.7, x + (r() - 0.5) * 20, S); g.stroke();
    }
    c = new THREE.CanvasTexture(cv);
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(6, 1);
    return c;
  };
})();

// أشكال مشتركة
const SPH = new THREE.SphereGeometry(1, 32, 20);
const SPH_LO = new THREE.SphereGeometry(1, 18, 12);
const teethGeo = (() => {
  const arc = Math.PI * 0.62, r = 0.17;
  const g = new THREE.TorusGeometry(r, 0.028, 8, 28, arc);
  g.rotateZ(Math.PI / 2 - arc / 2);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, -r);
  return g;
})();
const LID_UP = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
const LID_DN = new THREE.SphereGeometry(1, 32, 10, 0, Math.PI * 2, Math.PI * 0.64, Math.PI * 0.36);
const IRIS = new THREE.SphereGeometry(1, 32, 8, 0, Math.PI * 2, 0, 0.5);
const PUPIL = new THREE.SphereGeometry(1, 24, 6, 0, Math.PI * 2, 0, 0.22);

export type PersonProps = {
  q?: number; // التثاؤب 0..1
  blink?: number;
  skin?: string; hair?: string; shirt?: string; iris?: string;
  seg?: number;
  opacity?: number;
  glass?: number; // الجلد بيصير زجاج (لنشوف المخ)
  long?: boolean;
  /** دوران الراس [yaw, pitch] */
  look?: [number, number];
  gaze?: [number, number];
  /** رعشة (مقاومة التثاؤب) */
  strain?: number;
  t?: number;
  seed?: number;
  chest?: boolean;
  /** طول الصدر (1.25 للتماثيل على قاعدة، 2.2 للأشخاص الكبار لحد الأرض) */
  chestLen?: number;
  children?: React.ReactNode;
};

/** شخص: راس + رقبة + كتاف. المركز = نص الراس. */
export const Person: React.FC<PersonProps> = ({
  q = 0, blink = 0, skin = '#d9a07e', hair = '#2a1c16', shirt = '#3d5a80', iris = '#5a3b22', seg = 72, opacity = 1, glass = 0,
  long = false, look = [0, 0], gaze = [0, 0], strain = 0, t = 0, seed = 0, chest = true, chestLen = 1.25, children,
}) => {
  const base = useMemo(() => buildBase(seg, skin), [seg, skin]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(base.nrm), 3));
    g.setAttribute('color', new THREE.BufferAttribute(base.col, 3));
    g.userData.q = 0;
    return g;
  }, [base]);
  const mats = useMemo(() => ({
    skin: new THREE.MeshPhysicalMaterial({color: '#ffffff', vertexColors: true, roughness: 0.52, sheen: 0.6, sheenColor: new THREE.Color('#ff9f84'), sheenRoughness: 0.5, clearcoat: 0.06}),
    plain: new THREE.MeshPhysicalMaterial({color: skin, roughness: 0.52, sheen: 0.6, sheenColor: new THREE.Color('#ff9f84'), sheenRoughness: 0.5, clearcoat: 0.06}),
    lid: new THREE.MeshPhysicalMaterial({color: new THREE.Color(skin).multiplyScalar(0.92), roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color('#ff9f84')}),
    hair: new THREE.MeshPhysicalMaterial({color: hair, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color(hair).lerp(new THREE.Color('#c9a68a'), 0.45), sheenRoughness: 0.35, bumpMap: hairTex(), bumpScale: 1.2}),
    white: new THREE.MeshPhysicalMaterial({color: '#f3eee6', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05}),
    iris: new THREE.MeshPhysicalMaterial({color: iris, roughness: 0.3, clearcoat: 1}),
    pupil: new THREE.MeshPhysicalMaterial({color: '#07080a', roughness: 0.1, clearcoat: 1}),
    mouth: new THREE.MeshStandardMaterial({color: '#3a1218', roughness: 0.85}),
    teeth: new THREE.MeshPhysicalMaterial({color: '#eee5d4', roughness: 0.3, clearcoat: 0.6}),
    tongue: new THREE.MeshPhysicalMaterial({color: '#c25763', roughness: 0.45, clearcoat: 0.3}),
    shirt: new THREE.MeshStandardMaterial({color: shirt, roughness: 0.82}),
    collar: new THREE.MeshStandardMaterial({color: new THREE.Color(shirt).multiplyScalar(0.75), roughness: 0.8}),
    ear: new THREE.MeshPhysicalMaterial({color: new THREE.Color(skin).lerp(new THREE.Color('#c4705e'), 0.25), roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ff9f84')}),
  }), [skin, hair, shirt, iris]);

  // ---- الفك: منلف رؤوس الشبكة حوالين المفصل حسب وزنها
  const qq = clamp(q);
  const th = JAW_MAX * qq;
  if (geo.userData.q !== qq) {
    geo.userData.q = qq;
    const P0 = base.pos, N0 = base.nrm, W = base.w;
    const pa = geo.attributes.position.array as Float32Array, na = geo.attributes.normal.array as Float32Array;
    for (let k = 0; k < W.length; k++) {
      const i = k * 3, a = th * W[k];
      if (a === 0) {
        pa[i + 1] = P0[i + 1]; pa[i + 2] = P0[i + 2]; na[i + 1] = N0[i + 1]; na[i + 2] = N0[i + 2];
        continue;
      }
      const c = Math.cos(a), s = Math.sin(a);
      const dy = P0[i + 1] - HINGE.y, dz = P0[i + 2] - HINGE.z;
      pa[i + 1] = HINGE.y + dy * c - dz * s;
      pa[i + 2] = HINGE.z + dy * s + dz * c;
      na[i + 1] = N0[i + 1] * c - N0[i + 2] * s;
      na[i + 2] = N0[i + 1] * s + N0[i + 2] * c;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
    geo.computeBoundingSphere();
  }

  // ---- شفافية / زجاج
  const gl = clamp(glass);
  const fadeAll = opacity < 1 || gl > 0;
  Object.values(mats).forEach((m) => {
    const o = m === mats.skin ? opacity * lerp(1, 0.16, gl) : opacity * (1 - gl);
    m.transparent = fadeAll;
    m.opacity = o;
    m.depthWrite = !fadeAll;
    m.visible = o > 0.003;
  });
  mats.skin.color.set('#ffffff').lerp(new THREE.Color('#bfe6ff'), gl);
  mats.skin.roughness = lerp(0.52, 0.06, gl);
  mats.skin.clearcoat = lerp(0.06, 1, gl);
  mats.skin.envMapIntensity = lerp(1, 2.6, gl);

  // ---- العيون: رمشة كل كم ثانية + سكّرة مع التثاؤب
  const ph = (t + seed * 1.37) % 4.3;
  const bl = P(ph, 3.9, 4.0) * (1 - P(ph, 4.05, 4.2));
  const closed = clamp(Math.max(bl, blink, sm(0.25, 0.9, qq) * 0.92 + strain * 0.4));
  const squint = clamp(qq * 0.9 + strain * 0.6);
  const er = 0.1;
  const trem = strain * 0.012 * Math.sin(t * 37 + seed);

  // ---- حركة الراس
  const pitch = -0.22 * sm(0.1, 0.9, qq) + look[1] + trem;
  const yaw = look[0] + 0.03 * Math.sin(t * 0.6 + seed);
  const roll = 0.05 * qq * (seed % 2 ? 1 : -1) + 0.012 * Math.sin(t * 0.5 + seed * 2);
  const lift = 0.06 * sm(0.1, 0.8, qq) + 0.015 * Math.sin(t * 1.5 + seed);

  const mouthIn = FACE.mouth;
  const eye = (side: -1 | 1) => {
    const c = side < 0 ? FACE.eyeL : FACE.eyeR;
    return (
      <group position={[c.x, c.y, c.z - 0.055]}>
        <group rotation={[-gaze[1], gaze[0], 0]}>
          <mesh geometry={SPH} material={mats.white} scale={er} />
          <mesh geometry={IRIS} material={mats.iris} scale={er * 1.004} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={PUPIL} material={mats.pupil} scale={er * 1.008} rotation={[Math.PI / 2, 0, 0]} />
        </group>
        <mesh geometry={LID_UP} material={mats.lid} scale={er * 1.08} rotation={[lerp(-0.62, 0.16, closed), 0, 0]} />
        <mesh geometry={LID_DN} material={mats.lid} scale={er * 1.07} rotation={[-0.28 * squint, 0, 0]} />
        {/* الحاجب */}
        <mesh geometry={SPH_LO} material={mats.hair} position={[side * 0.01, 0.15 + 0.035 * qq - 0.02 * strain, 0.15]} rotation={[0, 0, side * (0.12 - 0.12 * qq + 0.2 * strain)]} scale={[0.1, 0.022, 0.03]} />
      </group>
    );
  };

  return (
    <group>
      {/* الجسم */}
      <group position={[0, lift * 0.6, 0]}>
        <mesh material={mats.plain} position={[0, -1.5, -0.12]} castShadow>
          <cylinderGeometry args={[0.3, 0.36, 0.95, 32]} />
        </mesh>
        <mesh material={mats.shirt} position={[0, -2.22 + lift, -0.12]} scale={[1.25, 0.5, 0.62]} castShadow receiveShadow geometry={SPH} />
        {chest && (
          <mesh material={mats.shirt} position={[0, -2.225 - chestLen / 2 + lift * 0.5, -0.12]} scale={[1, 1, 0.6]} castShadow receiveShadow>
            <cylinderGeometry args={[1.12, 1.12 - 0.1 * chestLen, chestLen, 40]} />
          </mesh>
        )}
        <mesh material={mats.collar} position={[0, -1.86 + lift, -0.1]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
          <torusGeometry args={[0.37, 0.055, 12, 40]} />
        </mesh>
      </group>
      {/* الراس (بيلف حوالين أعلى الرقبة) */}
      <group position={[0, -1.0 + lift, -0.15]} rotation={[pitch, yaw, roll]}>
        <group position={[0, 1.0, 0.15]}>
          <mesh geometry={geo} material={mats.skin} castShadow receiveShadow renderOrder={gl > 0 ? 3 : 0} />
          <mesh geometry={base.hair} material={mats.hair} castShadow />
          {long && (
            <mesh material={mats.hair} geometry={SPH} position={[0, -0.55, -0.42]} scale={[0.88, 1.15, 0.55]} castShadow />
          )}
          {/* الأدان */}
          {([-1, 1] as const).map((s) => (
            <group key={s} position={[s * 0.79, -0.17, -0.04]} rotation={[0, s * 0.35, s * -0.06]}>
              <mesh geometry={SPH} material={mats.ear} scale={[0.055, 0.22, 0.13]} castShadow />
              <mesh geometry={SPH_LO} material={mats.lid} position={[s * 0.03, 0.0, 0.01]} scale={[0.03, 0.15, 0.08]} />
            </group>
          ))}
          {eye(-1)}
          {eye(1)}
          {/* جوّا التم */}
          <mesh geometry={SPH} material={mats.mouth} position={[0, mouthIn.y - 0.04 - 0.1 * qq, mouthIn.z - 0.27]} scale={[0.19, 0.08 + 0.2 * qq, 0.25]} />
          <mesh geometry={teethGeo} material={mats.teeth} position={[0, mouthIn.y + 0.035, mouthIn.z - 0.07]} scale={[1, 1.5, 1]} />
          <group position={[HINGE.x, HINGE.y, HINGE.z]} rotation={[th, 0, 0]}>
            <group position={[-HINGE.x, -HINGE.y, -HINGE.z]}>
              <mesh geometry={teethGeo} material={mats.teeth} position={[0, mouthIn.y - 0.045, mouthIn.z - 0.085]} scale={[0.95, 1.4, 1]} />
              <mesh geometry={SPH} material={mats.tongue} position={[0, mouthIn.y - 0.07, mouthIn.z - 0.2]} scale={[0.14, 0.045, 0.16]} />
            </group>
          </group>
          {children}
        </group>
      </group>
    </group>
  );
};

/** منحنى تثاؤب: بيفتح بنعومة، بيوقف شوي، بيسكّر */
export const yawn = (t: number, start: number, dur = 2.6, peak = 1) =>
  peak * P(t, start, start + Math.min(0.95, dur * 0.4), 'sine.inOut') * (1 - P(t, start + dur * 0.68, start + dur, 'sine.inOut'));

/** قاعدة دائرية تحت التمثال (للمشاهد الواسعة) */
export const PEDESTAL_H = 3.65;
export const Pedestal: React.FC<{color?: string; ring?: string; glow?: number; r?: number}> = ({color = '#223247', ring = '#5ad1ff', glow = 0.3, r = 1.0}) => (
  <group position={[0, -3.52, -0.1]}>
    <mesh castShadow receiveShadow>
      <cylinderGeometry args={[r, r * 1.04, 0.26, 48]} />
      <meshPhysicalMaterial color={color} roughness={0.35} metalness={0.5} clearcoat={0.5} />
    </mesh>
    <mesh position={[0, 0.135, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[r * 0.97, 0.02, 8, 64]} />
      <meshStandardMaterial color={ring} emissive={ring} emissiveIntensity={glow * 3} toneMapped={false} />
    </mesh>
  </group>
);

// ============================================================
// كلب (منخفض التفاصيل عشان 29 منهم بالكادر). وجهه لـ+z، رجليه على y=0.
// ============================================================
const pupMat = new Map<string, THREE.MeshPhysicalMaterial>();
const pm = (c: string, rough = 0.85) => {
  const k = c + rough;
  let m = pupMat.get(k);
  if (!m) { m = new THREE.MeshPhysicalMaterial({color: c, roughness: rough, sheen: 0.6, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.3)}); pupMat.set(k, m); }
  return m;
};
export const Pup: React.FC<{q?: number; color?: string; ear?: string; t?: number; seed?: number; hi?: boolean}> = ({q = 0, color = '#b98a5e', ear, t = 0, seed = 0, hi = false}) => {
  const G = hi ? SPH : SPH_LO;
  const body = pm(color), earM = pm(ear ?? new THREE.Color(color).multiplyScalar(0.7).getStyle()), dark = pm('#1b1716', 0.3), inner = pm('#3a1419', 0.9), tongue = pm('#c75a66', 0.5), white = pm('#efe7d8', 0.4), muzzle = pm(new THREE.Color(color).lerp(new THREE.Color('#f1e3cc'), 0.45).getStyle());
  const qq = clamp(q);
  const wag = Math.sin(t * 9 + seed) * 0.35;
  const Sp = (p: [number, number, number], s: [number, number, number], m: THREE.Material, r?: [number, number, number]) => (
    <mesh geometry={G} material={m} position={p} scale={s} rotation={r} castShadow />
  );
  return (
    <group>
      {/* جسم (قاعد) */}
      {Sp([0, 0.42, -0.12], [0.3, 0.36, 0.42], body, [0.5, 0, 0])}
      {Sp([0, 0.62, 0.14], [0.25, 0.3, 0.24], body)}
      {/* رجلين قدّام */}
      {([-1, 1] as const).map((s) => (
        <group key={s}>
          {Sp([s * 0.13, 0.26, 0.24], [0.065, 0.26, 0.07], body)}
          {Sp([s * 0.13, 0.03, 0.29], [0.07, 0.04, 0.1], muzzle)}
          {Sp([s * 0.22, 0.16, -0.18], [0.11, 0.17, 0.22], body)}
        </group>
      ))}
      {/* ذيل */}
      <group position={[0, 0.2, -0.48]} rotation={[0.3, wag, 0]}>
        {Sp([0, 0.04, -0.14], [0.05, 0.05, 0.18], body, [0.4, 0, 0])}
      </group>
      {/* الراس */}
      <group position={[0, 0.95, 0.24]} rotation={[-0.38 * qq, 0.08 * Math.sin(t * 0.8 + seed), 0]}>
        {Sp([0, 0, 0], [0.2, 0.19, 0.2], body)}
        {Sp([0, -0.03, 0.18], [0.11, 0.075, 0.13], muzzle)}
        {Sp([0, 0.005, 0.305], [0.04, 0.03, 0.025], dark)}
        {([-1, 1] as const).map((s) => (
          <group key={s}>
            {Sp([s * 0.18, -0.04, -0.02], [0.05, 0.13, 0.08], earM, [0, 0, s * 0.25])}
            {Sp([s * 0.08, 0.06, 0.17], [0.026, 0.026 * (1 - 0.75 * qq) + 0.003, 0.015], dark)}
          </group>
        ))}
        {/* الفك التحتاني */}
        <group position={[0, -0.08, 0.05]} rotation={[0.85 * qq, 0, 0]}>
          {Sp([0, -0.025, 0.13], [0.095, 0.035, 0.12], muzzle)}
          {qq > 0.05 && Sp([0, -0.005, 0.12], [0.07, 0.015, 0.09], tongue)}
          {qq > 0.05 && ([-1, 1] as const).map((s) => <React.Fragment key={s}>{Sp([s * 0.06, 0.02, 0.2], [0.008, 0.025, 0.008], white)}</React.Fragment>)}
        </group>
        {qq > 0.02 && Sp([0, -0.09, 0.12], [0.08, 0.02 + 0.06 * qq, 0.09], inner)}
      </group>
    </group>
  );
};
