import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BRAND, clamp, lerp, rng} from '../../lib/anim';
import {glow} from '../../three/textures';

/*
 * حلقة 29 — ضرس 3D مبني بالكود: تاج بأربع حدبات، 3 جذور، عاج، لب (أعصاب وعروق)، قنوات، تسوس، حشوة.
 * الوحدات: التاج فوق y≈0، الجذور لتحت لحد y≈-1.75. القصّ (cut) بيخفي النص x > cut.
 */

export const NECK_Y = -0.02;
export const APEX_Y = -1.78;

/* ---------- هندسة ---------- */

const CUSPS: [number, number][] = [[0.4, 0.36], [-0.4, 0.36], [0.4, -0.36], [-0.4, -0.36]];

/** تاج الضرس: كرة مربّعة شوي، فوقها 4 حدبات وأخدود بالنص، وتحتها بتضيق للعنق */
export const crownGeo = (s = 1, seg = 96) => {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.66));
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let {x, y, z} = v;
    // مربّع أكتر (superellipse)
    const ang = Math.atan2(z, x), r = Math.hypot(x, z);
    const sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(ang)), 3.2) + Math.pow(Math.abs(Math.sin(ang)), 3.2), 1 / 3.2);
    x = Math.cos(ang) * r * lerp(1, sq, 0.55) * 0.98;
    z = Math.sin(ang) * r * lerp(1, sq, 0.55) * 0.86;
    if (y > 0) {
      let h = 0;
      for (const [cx, cz] of CUSPS) h += 0.2 * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.07);
      const fiss = 0.09 * (Math.exp(-(x * x) / 0.004) + Math.exp(-(z * z) / 0.004)) * clamp((0.75 - Math.hypot(x, z)) * 2);
      y = y * 0.42 + h * Math.pow(y, 1.4) - fiss * y;
    } else {
      const k = -y;                                    // 0 عند الخط، 1 بالأسفل
      const shrink = lerp(1, 0.78, Math.pow(k, 1.3));
      x *= shrink; z *= shrink; y = y * 0.62;
    }
    p.setXYZ(i, x * s, (y + 0.62) * s - 0.62 * s + 0.62, z * s);
  }
  g.computeVertexNormals();
  return g;
};

type Root = {top: THREE.Vector3; pts: THREE.Vector3[]; r0: number; r1: number};
export const ROOTS: Root[] = [
  {top: new THREE.Vector3(0.36, 0.05, 0.3), pts: [new THREE.Vector3(0.36, 0.05, 0.3), new THREE.Vector3(0.42, -0.6, 0.34), new THREE.Vector3(0.36, -1.25, 0.3), new THREE.Vector3(0.24, APEX_Y, 0.22)], r0: 0.3, r1: 0.05},
  {top: new THREE.Vector3(-0.36, 0.05, 0.3), pts: [new THREE.Vector3(-0.36, 0.05, 0.3), new THREE.Vector3(-0.44, -0.62, 0.36), new THREE.Vector3(-0.4, -1.22, 0.32), new THREE.Vector3(-0.3, APEX_Y + 0.08, 0.24)], r0: 0.3, r1: 0.05},
  {top: new THREE.Vector3(0, 0.05, -0.34), pts: [new THREE.Vector3(0, 0.05, -0.34), new THREE.Vector3(0.02, -0.62, -0.46), new THREE.Vector3(0.0, -1.25, -0.44), new THREE.Vector3(-0.02, APEX_Y + 0.02, -0.34)], r0: 0.34, r1: 0.06},
];

/** أنبوب بيضيق: r(u) من r0 لـ r1 (طرف الجذر مدوّر) */
export const taperTube = (curve: THREE.Curve<THREE.Vector3>, r0: number, r1: number, seg = 64, rad = 24, roundEnd = true) => {
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const p = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let j = 0; j <= seg; j++) {
    const u = j / seg;
    curve.getPointAt(u, c);
    let r = lerp(r0, r1, Math.pow(u, 0.9));
    if (roundEnd && u > 0.9) r *= Math.sqrt(Math.max(0.02, 1 - ((u - 0.9) / 0.1) ** 2));
    for (let i = 0; i <= rad; i++) {
      const k = j * (rad + 1) + i;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
};

export const rootCurve = (r: Root, inset = 0) =>
  new THREE.CatmullRomCurve3(r.pts.map((q, i) => (i === 0 ? q.clone().setY(q.y + 0.25 - inset) : q.clone())));

/* ---------- مواد ---------- */

const useClip = (cut: number) => useMemo(() => [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 9)], []).map((pl) => {
  pl.constant = cut;
  return pl;
});

/* ---------- الضرس ---------- */

export type ToothState = {
  t: number;
  cut?: number;          // >1.5 ما في قص، 0 = نص الضرس مقصوص
  enamelOp?: number;     // شفافية المينا (للحظة الحشوة)
  pulp?: number;         // ظهور اللب
  pulpHeat?: number;     // 0 وردي هادي → 1 أحمر ملتهب
  swell?: number;        // انتفاخ اللب
  decay?: number;        // 0..1 التسوس من فوق لحد اللب
  hole?: number;         // 0..1 فتحة الدكتور من فوق
  emptied?: number[];    // لكل قناة 0..1 قديش انسحب منها
  filled?: number[];     // لكل قناة 0..1 الحشوة البرتقالية
  pulse?: number;        // نبض الوجع
  nerveGlow?: number;
};

const PULP_COL = new THREE.Color('#e86f7a');
const HOT_COL = new THREE.Color('#ff2e3f');

/** حجرة اللب: كتلة عضوية بأربع قرون صغيرة لفوق (تحت الحدبات)، مش نسخة مصغّرة من التاج */
export const chamberGeo = () => {
  const g = new THREE.SphereGeometry(1, 80, 56);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let {x, y, z} = v;
    if (y > 0) {
      let h = 0;
      for (const [cx, cz] of CUSPS) h += Math.exp(-((x - cx * 1.5) ** 2 + (z - cz * 1.5) ** 2) / 0.06);
      y = y * 0.55 + 0.75 * h * Math.pow(y, 0.8);
    } else y *= 0.7;
    const wob = 1 + 0.04 * Math.sin(x * 9 + z * 7) * Math.cos(y * 6);
    p.setXYZ(i, x * 0.36 * wob, 0.42 + y * 0.2, z * 0.3 * wob);
  }
  g.computeVertexNormals();
  return g;
};

/* --- القص الصلب: stencil caps (وجه مقطوع ملوّن مكان القشور الفاضية) --- */
const stencilMat = (clip: THREE.Plane[], side: THREE.Side, op: THREE.StencilOp) => (
  <meshBasicMaterial side={side} clippingPlanes={clip} depthWrite={false} depthTest={false} colorWrite={false}
    stencilWrite stencilFunc={THREE.AlwaysStencilFunc} stencilFail={op} stencilZFail={op} stencilZPass={op} />
);
const CapGroup: React.FC<{geos: THREE.BufferGeometry[]; clip: THREE.Plane[]; cut: number; order: number; color: string; emissive?: string; emissiveK?: number; rough?: number; eps: number; scale?: number}> =
  ({geos, clip, cut, order, color, emissive, emissiveK = 0, rough = 0.6, eps, scale = 1}) => (
    <group>
      {geos.map((g, i) => (
        <React.Fragment key={i}>
          <mesh geometry={g} renderOrder={order} scale={scale}>{stencilMat(clip, THREE.BackSide, THREE.IncrementWrapStencilOp)}</mesh>
          <mesh geometry={g} renderOrder={order} scale={scale}>{stencilMat(clip, THREE.FrontSide, THREE.DecrementWrapStencilOp)}</mesh>
        </React.Fragment>
      ))}
      <mesh position={[cut + eps, -0.3, 0]} rotation={[0, Math.PI / 2, 0]} renderOrder={order + 1}>
        <planeGeometry args={[4, 4.5]} />
        <meshStandardMaterial color={color} emissive={emissive ?? '#000000'} emissiveIntensity={emissiveK} roughness={rough}
          stencilWrite stencilRef={0} stencilFunc={THREE.NotEqualStencilFunc} stencilFail={THREE.ReplaceStencilOp} stencilZFail={THREE.ReplaceStencilOp} stencilZPass={THREE.ReplaceStencilOp} />
      </mesh>
    </group>
  );

export const Molar: React.FC<ToothState> = ({t, cut = 9, enamelOp = 1, pulp = 1, pulpHeat = 0, swell = 0, decay = 0, hole = 0, emptied = [0, 0, 0], filled = [0, 0, 0], pulse = 0, nerveGlow = 0.6}) => {
  const enamel = useMemo(() => crownGeo(1), []);
  const dentin = useMemo(() => crownGeo(0.8), []);
  const chamber = useMemo(() => chamberGeo(), []);
  const roots = useMemo(() => ROOTS.map((r) => taperTube(rootCurve(r), r.r0, r.r1)), []);
  const rootsIn = useMemo(() => ROOTS.map((r) => taperTube(rootCurve(r, 0.05), r.r0 * 0.8, r.r1 * 0.75)), []);
  const canals = useMemo(() => ROOTS.map((r) => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(r.top.x * 0.5, 0.4, r.top.z * 0.5), ...r.pts.slice(1).map((q) => q.clone())]);
    return {curve: c, geo: taperTube(c, 0.085, 0.022, 64, 14)};
  }), []);
  const clip = useClip(cut);
  const cutting = cut < 1.4;
  const heat = new THREE.Color().copy(PULP_COL).lerp(HOT_COL, pulpHeat);
  const heatHex = '#' + heat.getHexString();
  const throb = 1 + swell * (0.1 + 0.04 * Math.sin(t * 9));
  const glass = enamelOp < 0.99;
  const pulpGone = Math.max(...emptied);
  const pulpOp = pulp * (1 - pulpGone);
  const pulpSolid = pulpOp > 0.98 && !glass;
  const clipIf = cutting ? clip : [];

  return (
    <group>
      {/* المينا + الجذور */}
      <mesh geometry={enamel} castShadow>
        <meshPhysicalMaterial color="#f4efe4" roughness={0.18} clearcoat={1} clearcoatRoughness={0.12} sheen={0.4} sheenColor="#ffffff"
          transparent={glass} opacity={enamelOp} depthWrite={!glass} clippingPlanes={clipIf} />
      </mesh>
      {roots.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <meshPhysicalMaterial color="#efe2c8" roughness={0.42} clearcoat={0.4} transparent={glass} opacity={enamelOp} depthWrite={!glass} clippingPlanes={clipIf} />
        </mesh>
      ))}
      {/* وجه القص: مينا/سمنت فاتح، جواه عاج أصفر، جواه لب وردي */}
      {cutting && !glass && (
        <>
          <CapGroup geos={[enamel, ...roots]} clip={clip} cut={cut} order={10} color="#f6f1e6" rough={0.35} eps={0.002} />
          <CapGroup geos={[dentin, ...rootsIn]} clip={clip} cut={cut} order={20} color="#efcf8f" rough={0.65} eps={0.004} />
          {pulpSolid && <CapGroup geos={[chamber, ...canals.map((c) => c.geo)]} clip={clip} cut={cut} order={30} color={heatHex} emissive={heatHex} emissiveK={0.25 + pulpHeat * 0.8 + pulse * 0.7} rough={0.45} eps={0.006} scale={throb} />}
        </>
      )}
      {/* اللب: الحجرة + القنوات (مقصوص مع الضرس) */}
      {pulp > 0.01 && (
        <group>
          <mesh geometry={chamber} scale={throb}>
            <meshPhysicalMaterial color={heat} emissive={heat} emissiveIntensity={0.25 + pulpHeat * 0.9 + pulse * 0.8} roughness={0.45} sheen={0.8} sheenColor="#ffd1d6"
              transparent={!pulpSolid} opacity={pulpOp} depthWrite={pulpSolid} clippingPlanes={clipIf} />
          </mesh>
          {canals.map((c, i) => (
            <React.Fragment key={i}>
              <mesh geometry={c.geo} scale={[lerp(1, 1.12, swell), 1, lerp(1, 1.12, swell)]}>
                <meshPhysicalMaterial color={heat} emissive={heat} emissiveIntensity={0.3 + pulpHeat + pulse * 0.6} roughness={0.45}
                  transparent={!pulpSolid} opacity={pulp * (1 - emptied[i])} depthWrite={pulpSolid} clippingPlanes={clipIf} />
              </mesh>
              <FillTube curve={c.curve} k={filled[i]} />
            </React.Fragment>
          ))}
          <Nerves canals={canals.map((c) => c.curve)} t={t} k={pulp} glowK={nerveGlow + pulse} heat={pulpHeat} emptied={emptied} />
        </group>
      )}
      {decay > 0.01 && <Decay k={decay} t={t} clip={clipIf} />}
      {/* فتحة الدكتور: فتحة صغيرة دقيقة فوق، نازلة لسقف الحجرة */}
      {hole > 0.01 && (
        <group>
          <mesh position={[0, 1.2, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={50}>
            <circleGeometry args={[0.13 * hole, 40]} />
            <meshStandardMaterial color="#2a1712" roughness={0.9} polygonOffset polygonOffsetFactor={-4} />
          </mesh>
        </group>
      )}
    </group>
  );
};

/** أعصاب (خيوط صفرا مضوية) وعروق (حمرا/زرقا) نازلة بكل قناة، ونبضات ماشية عليها */
const Nerves: React.FC<{canals: THREE.CatmullRomCurve3[]; t: number; k: number; glowK: number; heat: number; emptied: number[]}> = ({canals, t, k, glowK, heat, emptied}) => {
  const strands = useMemo(() => {
    const q = rng(29);
    return canals.flatMap((c, ci) => [0, 1, 2].map((s) => {
      const off = new THREE.Vector3((q() - 0.5) * 0.04, 0, (q() - 0.5) * 0.04);
      const pts = Array.from({length: 24}, (_, i) => {
        const u = i / 23;
        return c.getPointAt(u).add(off.clone().multiplyScalar(1 - u * 0.8)).add(new THREE.Vector3(0.006 * Math.sin(u * 30 + s), 0, 0.006 * Math.cos(u * 26 + s)));
      });
      // فوق بالحجرة بيتفرّعوا
      pts.unshift(pts[0].clone().add(new THREE.Vector3((q() - 0.5) * 0.25, 0.18 + q() * 0.1, (q() - 0.5) * 0.2)));
      const curve = new THREE.CatmullRomCurve3(pts);
      return {curve, ci, type: s, geo: new THREE.TubeGeometry(curve, 80, s === 0 ? 0.008 : 0.011, 6, false)};
    }));
  }, [canals]);
  const halo = useMemo(() => glow('#fff4c2', '#ffb347'), []);
  const v = new THREE.Vector3();
  return (
    <group>
      {strands.map((s, i) => {
        const col = s.type === 0 ? '#ffd36b' : s.type === 1 ? '#ff4b55' : '#5a8dff';
        const op = k * (1 - emptied[s.ci]);
        if (op < 0.02) return null;
        // لما تنسحب: الخيط بيطلع لفوق ويختفي
        const lift = emptied[s.ci] * 0.9;
        return (
          <group key={i} position={[0, lift, 0]}>
            <mesh geometry={s.geo}>
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={s.type === 0 ? 0.8 + glowK * 1.4 + heat : 0.4 + heat * 0.6} toneMapped={false} transparent opacity={op} depthWrite={false} />
            </mesh>
            {s.type === 0 && [0, 1].map((n) => {
              const u = ((t * 0.55 + n * 0.5 + s.ci * 0.21) % 1);
              s.curve.getPointAt(u, v);
              return (
                <sprite key={n} position={v.clone()} scale={[0.09 * (0.6 + glowK), 0.09 * (0.6 + glowK), 1]}>
                  <spriteMaterial map={halo} transparent opacity={op * clamp(glowK)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
                </sprite>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};

/** حشوة برتقالية (غوتا بيركا) بتعبّي القناة من الطرف لفوق */
const FillTube: React.FC<{curve: THREE.CatmullRomCurve3; k: number}> = ({curve, k}) => {
  const geo = useMemo(() => {
    const rev = new THREE.CatmullRomCurve3([...curve.points].reverse());
    return taperTube(rev, 0.02, 0.08, 64, 14, false);
  }, [curve]);
  if (k < 0.005) return null;
  const idx = geo.index!.count;
  geo.setDrawRange(0, Math.floor((idx / 6) * clamp(k)) * 6);
  return (
    <mesh geometry={geo}>
      <meshPhysicalMaterial color={BRAND.orange} emissive={BRAND.orange} emissiveIntensity={0.35} roughness={0.35} clearcoat={0.6} />
    </mesh>
  );
};

/** التسوس: بقعة بنية غامقة على الحدبات بتكبر، وبعدين نفق لتحت لحد سقف الحجرة */
const Decay: React.FC<{k: number; t: number; clip: THREE.Plane[]}> = ({k, t}) => {
  const spot = clamp(k / 0.45), tunnel = clamp((k - 0.35) / 0.65);
  // drawn after the cut caps and just in front of the cut plane, so the dark channel shows ON the cut face
  return (
    <group renderOrder={60}>
      <mesh position={[0.02, 1.055, 0.05]} scale={[0.17 * spot, 0.018, 0.14 * spot]} renderOrder={60}>
        <sphereGeometry args={[1, 32, 16]} />
        <meshStandardMaterial color="#1e120a" roughness={0.95} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
      {tunnel > 0.01 && (
        <mesh position={[0.02, 1.14 - 0.25 * tunnel, 0.05]} scale={[0.05, 0.27 * tunnel, 0.1]} renderOrder={60}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color="#2e1a0e" roughness={0.9} emissive="#3b1b08" emissiveIntensity={0.25 + 0.15 * Math.sin(t * 6)} polygonOffset polygonOffsetFactor={-4} />
        </mesh>
      )}
    </group>
  );
};

/** بكتيريا: كبسولات خضرا غامقة بتنزل بالنفق لجوا اللب */
export const Bacteria: React.FC<{t: number; k: number; n?: number}> = ({t, k, n = 46}) => {
  const bs = useMemo(() => {
    const q = rng(11);
    return Array.from({length: n}, () => ({ph: q(), r: q() * 0.12, a: q() * 6.28, sp: 0.2 + q() * 0.3, s: 0.7 + q() * 0.6, rot: q() * 3}));
  }, [n]);
  if (k < 0.01) return null;
  return (
    <group>
      {bs.map((b, i) => {
        const u = (b.ph + t * b.sp) % 1;
        const y = lerp(1.2, 0.55, u * clamp(k * 1.4));
        const x = 0.1 + Math.cos(b.a + t) * b.r * (1 - u * 0.5);
        const z = 0.06 + Math.sin(b.a + t) * b.r * (1 - u * 0.5);
        return (
          <mesh key={i} position={[x, y, z]} rotation={[b.rot + t * 2, b.rot, 0]} scale={0.04 * b.s * clamp(k * 3)}>
            <capsuleGeometry args={[0.35, 1, 4, 8]} />
            <meshStandardMaterial color="#9bd34a" emissive="#6fae22" emissiveIntensity={0.9} roughness={0.45} />
          </mesh>
        );
      })}
    </group>
  );
};

/** عظم الفك حوالين الجذور + أربطة صغيرة (ألياف سماوية) بتضوي مع العضة */
export const JawBone: React.FC<{op: number; bite: number; t: number}> = ({op, bite, t}) => {
  const fibers = useMemo(() => {
    const q = rng(5);
    const out: {a: THREE.Vector3; b: THREE.Vector3}[] = [];
    ROOTS.forEach((r) => {
      const c = rootCurve(r);
      for (let i = 0; i < 70; i++) {
        const u = 0.12 + q() * 0.8;
        const p = c.getPointAt(u), tg = c.getTangentAt(u);
        const ang = q() * Math.PI * 2;
        const n = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)).projectOnPlane(tg).normalize();
        const rr = lerp(r.r0, r.r1, u);
        out.push({a: p.clone().addScaledVector(n, rr), b: p.clone().addScaledVector(n, rr + 0.07).add(new THREE.Vector3(0, 0.03, 0))});
      }
    });
    return out;
  }, []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(fibers.length * 6);
    fibers.forEach((f, i) => arr.set([f.a.x, f.a.y, f.a.z, f.b.x, f.b.y, f.b.z], i * 6));
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [fibers]);
  const g = clamp(bite);
  return (
    <group>
      <mesh position={[0, -0.95, 0]} scale={[1.45, 0.95, 1.2]}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshPhysicalMaterial color="#d9c6a5" roughness={0.85} transparent opacity={0.22 * op} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={geo}>
        <lineBasicMaterial color={BRAND.cyan} transparent opacity={op * (0.35 + 0.65 * g)} toneMapped={false} />
      </lineSegments>
      {/* نقاط أعصاب الأربطة بتلمع مع العضة */}
      {fibers.filter((_, i) => i % 9 === 0).map((f, i) => (
        <mesh key={i} position={f.b} scale={0.012 + 0.01 * g * (0.7 + 0.3 * Math.sin(t * 8 + i))}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#bdf0ff" transparent opacity={op * (0.3 + 0.7 * g)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/** أدوات الدكتور: سنبلة الحفر، والمبرد الحلزوني الرفيع */
export const Bur: React.FC<{spin: number}> = ({spin}) => (
  <group rotation={[0, spin, 0]}>
    <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.035, 0.035, 1.6, 16]} /><meshStandardMaterial color="#c9ccd2" metalness={1} roughness={0.2} /></mesh>
    <mesh position={[0, 0.06, 0]}><sphereGeometry args={[0.07, 16, 12]} /><meshStandardMaterial color="#d8c27a" metalness={1} roughness={0.35} /></mesh>
  </group>
);

export const FileTool: React.FC<{len?: number}> = ({len = 1.9}) => {
  const geo = useMemo(() => {
    const pts = Array.from({length: 120}, (_, i) => {
      const u = i / 119;
      const r = lerp(0.016, 0.004, u);
      return new THREE.Vector3(Math.cos(u * 60) * r, -u * len, Math.sin(u * 60) * r);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.006, 6, false);
  }, [len]);
  return (
    <group>
      <mesh geometry={geo}><meshStandardMaterial color="#d6d9de" metalness={1} roughness={0.18} /></mesh>
      <mesh position={[0, 0.18, 0]}><cylinderGeometry args={[0.05, 0.05, 0.3, 18]} /><meshStandardMaterial color={BRAND.cyan} roughness={0.4} /></mesh>
    </group>
  );
};
