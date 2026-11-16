import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BUMP_FN, NOISE} from './glsl';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {organicTube} from './Vessel';
import {rng} from '../../lib/anim';

/**
 * عصب ألم: جذع أصفر-أخضر بيتفرّع لنهايات عصبية حرة (بصلات صغيرة)، لامع ورطب،
 * عليه نبضات برتقالية ماشية من النهايات باتجاه الجذع (إشارة الألم رايحة للدماغ).
 * + مواد الالتهاب (برتقالي متوهج) + إنزيم (كتلة بروتين بنفسجية مكتّلة).
 */

export type Branch = {curve: THREE.CatmullRomCurve3; r0: number; r1: number; depth: number; phase: number; tip: boolean; node?: THREE.Vector3};

/** شجرة أعصاب حتمية: جذع → فروع → نهايات */
export const nerveTree = (seed = 3): Branch[] => {
  const r = rng(seed);
  const out: Branch[] = [];
  const grow = (start: THREE.Vector3, dir: THREE.Vector3, len: number, r0: number, depth: number) => {
    const pts = [start.clone()];
    const d = dir.clone().normalize();
    const n = 4;
    for (let i = 1; i <= n; i++) {
      d.add(new THREE.Vector3((r() - 0.5) * 0.5, (r() - 0.5) * 0.2, (r() - 0.5) * 0.4)).normalize();
      pts.push(pts[i - 1].clone().addScaledVector(d, len / n));
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const tip = depth >= 2;
    const r1 = tip ? r0 * 0.55 : r0 * 0.72;
    out.push({curve, r0, r1, depth, phase: r(), tip, node: tip ? undefined : pts[n].clone()});
    if (tip) return;
    const kids = depth === 0 ? 3 : 2 + Math.floor(r() * 2);
    const end = pts[n], endDir = d.clone();
    for (let k = 0; k < kids; k++) {
      const spread = (k - (kids - 1) / 2) * (depth === 0 ? 0.62 : 0.55) + (r() - 0.5) * 0.25;
      const nd = endDir.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), spread).add(new THREE.Vector3(0, 0, (r() - 0.5) * 0.6));
      // الفرع بيبلش من جوّا نهاية الأب شوي، والعقدة (node) بتغطي الوصلة
      grow(end.clone().addScaledVector(endDir, -r1 * 1.2), nd, len * (0.62 + r() * 0.2), r1 * (0.8 + r() * 0.12), depth + 1);
    }
  };
  grow(new THREE.Vector3(0.15, -7.2, -0.2), new THREE.Vector3(0.04, 1, 0), 4.4, 0.4, 0);
  return out;
};

const NERVE_COLOR = /* glsl */ `
{
  vec3 p = vOP;
  float n1 = fbm(p * 1.8);
  // ألياف (fascicles) طولية
  float fas = 0.5 + 0.5 * sin(vUvN.y * 6.2832 * 7.0 + 2.0 * snoise(p * 1.5));
  vec3 c = mix(uA, uB, smoothstep(-0.4, 0.6, n1));
  c *= 0.88 + 0.12 * fas;
  // نبضة الألم: شريط برتقالي ماشي من النهاية (u=1) للجذع (u=0)
  float ph = fract(uTime * uSpeed + uPhase);
  float band = exp(-pow((vUvN.x - (1.0 - ph)) / 0.07, 2.0)) * uPulse;
  vPulse = band;
  c = mix(c, vec3(1.0, 0.32, 0.05), band * 0.6);
  diffuseColor.rgb = c;
}
`;

const NERVE_BUMP = /* glsl */ `
{
  float h = 0.006 * sin(vUvN.y * 6.2832 * 7.0 + 2.0 * snoise(vOP * 1.5)) + 0.008 * snoise(vOP * 2.2);
  normal = sk_bump(normal, vViewPosition, h);
}
`;

export const makeNerve = (o: {a?: string; b?: string; speed?: number; phase?: number}) => {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.15, sheen: 0.5, sheenColor: new THREE.Color('#fff2a8'), envMapIntensity: 1,
  });
  const u = {
    uA: {value: new THREE.Color(o.a ?? '#d9cf3a')}, uB: {value: new THREE.Color(o.b ?? '#f3e77a')},
    uTime: {value: 0}, uSpeed: {value: o.speed ?? 0.8}, uPhase: {value: o.phase ?? 0}, uPulse: {value: 0},
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP;\nvarying vec2 vUvN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;\nvUvN = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP;\nvarying vec2 vUvN;\nuniform vec3 uA;\nuniform vec3 uB;\nuniform float uTime;\nuniform float uSpeed;\nuniform float uPhase;\nuniform float uPulse;\nfloat vPulse;\n' + NOISE + BUMP_FN)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + NERVE_COLOR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NERVE_BUMP)
      .replace('#include <opaque_fragment>', 'outgoingLight += vec3(1.0, 0.35, 0.08) * vPulse * 1.2;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'mizwala-nerve-v2';
  return Object.assign(m, {nerve: u});
};

/** radius: من r0 لـr1، والنهاية الحرة بتنتفخ بصلة صغيرة */
const nerveRadius = (b: Branch) => (u: number) => {
  const base = THREE.MathUtils.lerp(b.r0, b.r1, u);
  // نهاية الفرع الأب بتتسكّر قبة، والأبناء بيطلعوا منها (بدون حلقة عند الوصلة)
  if (!b.tip) return u < 0.9 ? base : base * Math.sqrt(Math.max(0.0025, 1 - ((u - 0.9) / 0.1) ** 2));
  const bulb = Math.sin(Math.min(1, Math.max(0, (u - 0.86) / 0.14)) * Math.PI);
  return base * (1 + 0.9 * bulb) * (u > 0.985 ? Math.max(0.05, (1 - u) / 0.015) : 1);
};

export const NerveTree: React.FC<{seed?: number; t?: number; pulse?: number}> = ({seed = 3, t = 0, pulse = 1}) => {
  const branches = useMemo(() => nerveTree(seed), [seed]);
  const parts = useMemo(
    () => branches.map((b, i) => ({
      geo: organicTube(b.curve, nerveRadius(b), {tubular: b.depth === 0 ? 160 : 110, radial: b.depth === 0 ? 48 : 32, wobble: 0.05, seed: i + 2}),
      mat: makeNerve({phase: b.phase, speed: 0.7 + 0.2 * b.depth}),
      b,
    })),
    [branches],
  );
  parts.forEach((p) => {
    p.mat.nerve.uTime.value = t;
    p.mat.nerve.uPulse.value = pulse;
  });
  return (
    <group>
      {parts.map((p, i) => (
        <mesh key={i} geometry={p.geo} material={p.mat} castShadow receiveShadow />
      ))}
    </group>
  );
};

/** كرة عضوية ناعمة (نورمال ناعم، مش وجوه مسطحة) */
export const smoothBlob = (r = 1, detail = 4, seed = 1, amp = 0.06) => {
  const g = mergeVertices(new THREE.IcosahedronGeometry(r, detail).deleteAttribute('normal').deleteAttribute('uv'));
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const k = 1 + amp * Math.sin(v.x * 4.1 + seed) * Math.sin(v.y * 3.7 + seed * 1.7) * Math.sin(v.z * 4.3 + seed * 0.3);
    p.setXYZ(i, v.x * r * k, v.y * r * k, v.z * r * k);
  }
  g.computeVertexNormals();
  return g;
};

export const nerveTips = (seed = 3) => nerveTree(seed).filter((b) => b.tip).map((b) => b.curve.getPointAt(1));

// ---------------------------------------------------------------- inflammation substances (prostaglandins, simplified)
export const Prostaglandins: React.FC<{around: THREE.Vector3[]; count?: number; seed?: number; t?: number; amount?: number}> = ({around, count = 40, seed = 5, t = 0, amount = 1}) => {
  const pts = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: count}, (_, i) => {
      const c = around[i % around.length];
      const a = r() * 6.28, b = (r() - 0.5) * 3, d = 0.35 + r() * 0.9;
      return {p: new THREE.Vector3(c.x + Math.cos(a) * d, c.y + b * 0.4, c.z + Math.sin(a) * d), s: 0.05 + r() * 0.05, ph: r() * 6.28};
    });
  }, [around, count, seed]);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#ffb347', emissive: '#ff7a1a', emissiveIntensity: 1.1, roughness: 0.3, clearcoat: 1}), []);
  const geo = useMemo(() => smoothBlob(1, 3, 3, 0.12), []);
  const n = Math.round(count * amount);
  return (
    <group>
      {pts.slice(0, n).map((q, i) => (
        <mesh key={i} geometry={geo} material={mat} scale={q.s} position={[q.p.x + 0.08 * Math.sin(t * 1.3 + q.ph), q.p.y + 0.08 * Math.cos(t * 1.1 + q.ph), q.p.z]} />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- enzyme (COX, simplified protein blob)
const lump = (v: THREE.Vector3, seed: number) =>
  0.16 * Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 2.7 + seed * 1.3) * Math.sin(v.z * 3.3 + seed * 0.7) +
  0.08 * Math.sin(v.x * 6.3 + v.y * 5.1 + seed) + 0.06 * Math.sin(v.z * 7.7 - v.y * 4.4 + seed * 2.1) + 0.04 * Math.sin(v.x * 11.0 + v.z * 9.0);

export const enzymeGeometry = (seed = 1) => {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 6).deleteAttribute('normal').deleteAttribute('uv'));
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    // جيب (active site) بالجهة الأمامية: منطقة غاطسة
    const pocket = Math.exp(-((v.x - 0.55) ** 2 + (v.y - 0.25) ** 2 + (v.z - 0.75) ** 2) / 0.09);
    const r = 1 + lump(v, seed) - 0.32 * pocket;
    p.setXYZ(i, v.x * r * 1.15, v.y * r * 0.95, v.z * r);
  }
  g.computeVertexNormals();
  return g;
};

export const Enzyme: React.FC<{active?: number}> = ({active = 1}) => {
  const geo = useMemo(() => enzymeGeometry(2), []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#8b58d6', roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.25, sheen: 0.7, sheenColor: new THREE.Color('#e3c8ff'), envMapIntensity: 1}), []);
  // الإنزيم بيبهت لما يقل نشاطه
  mat.color.set('#8b58d6').lerp(new THREE.Color('#6d6a7e'), 1 - active);
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};

/** موقع الجيب على سطح الإنزيم (لربط جزيء الدواء فيه) */
export const ENZYME_POCKET = new THREE.Vector3(0.55, 0.25, 0.75).normalize().multiply(new THREE.Vector3(1.15 * 0.75, 0.95 * 0.75, 0.75));
