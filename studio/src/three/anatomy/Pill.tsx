import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BUMP_FN, NOISE} from './glsl';

/**
 * حبة مسكّن (قرص بيضاوي بخط تقسيم بالنص). dissolve 0..1: بتتآكل من الحواف بحد برتقالي-سماوي خفيف وبتختفي.
 * الإحداثيات: الطول على x (≈1)، السماكة على y، العرض على z.
 */
export const pillGeometry = () => {
  const g = mergeVertices(new THREE.SphereGeometry(1, 96, 64).deleteAttribute('normal').deleteAttribute('uv'));
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const n = 3.2; // شكل أقرب لقرص مدوّر الحواف
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const k = Math.pow(Math.abs(v.x) ** n + Math.abs(v.y) ** n + Math.abs(v.z) ** n, -1 / n);
    // بيضاوي من فوق: الطرفين أنحف شوي
    const taper = 1 - 0.12 * v.x * v.x;
    p.setXYZ(i, v.x * k * 0.62, v.y * k * 0.2 * taper, v.z * k * 0.27 * taper);
  }
  g.computeVertexNormals();
  return g;
};

const PILL_COLOR = /* glsl */ `
{
  vec3 p = vOP;
  float sp = snoise(p * 60.0) * smoothstep(0.5, 0.2, length(fwidth(p)) * 60.0);
  vec3 c = S(vec3(0.96, 0.95, 0.92)) * (0.97 + 0.03 * fbm(p * 8.0)) * (1.0 - 0.025 * sp);
  // حد التآكل
  float e = vErode;
  // حافة الذوبان: رغوة بيضاء-سماوية ناعمة
  c = mix(c, S(vec3(0.80, 0.95, 1.0)), smoothstep(0.08, 0.0, e) * step(0.001, uDissolve));
  diffuseColor.rgb = c;
}
`;

const PILL_BUMP = /* glsl */ `
{
  vec3 p = vOP;
  // خط التقسيم بالنص (على الوجهين)
  float groove = -0.012 * exp(-pow(p.x / 0.012, 2.0)) * smoothstep(0.08, 0.15, abs(p.y));
  float h = groove + 0.0015 * fbm(p * 20.0);
  normal = sk_bump(normal, vViewPosition, h);
}
`;

export const makePillMat = () => {
  const m = new THREE.MeshPhysicalMaterial({color: '#ffffff', side: THREE.DoubleSide, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.4});
  const u = {uDissolve: {value: 0}};
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP;\nuniform float uDissolve;\nfloat vErode;\n' + NOISE + BUMP_FN)
      .replace('void main() {', 'void main() {\n  // التآكل بيبلش من الحواف (بعيد عن المركز) مع ضجيج\n  vErode = (1.0 - length(vOP / vec3(0.62, 0.2, 0.27)) * 0.8 + 0.18 * fbm(vOP * 4.0)) - uDissolve * 1.25 + 0.05;\n  if (uDissolve > 0.0 && vErode < 0.0) discard;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + PILL_COLOR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + PILL_BUMP);
  };
  m.customProgramCacheKey = () => 'mizwala-pill-v2';
  return Object.assign(m, {pill: u});
};

export const Pill: React.FC<{dissolve?: number}> = ({dissolve = 0}) => {
  const geo = useMemo(pillGeometry, []);
  const mat = useMemo(makePillMat, []);
  mat.pill.uDissolve.value = dissolve;
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};
