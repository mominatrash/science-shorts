import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BUMP_FN, NOISE} from './glsl';

/**
 * مقطع من جدار المعدة (بلوك طبقات، متل مقطع الجلد بالمراجع):
 * فوق = البطانة (mucosa) بطيّات المعدة، وفوقها طبقة المخاط الحامية (شفافة لامعة، سماكتها = protect)،
 * الجوانب المقطوعة بتبيّن الطبقات: بطانة وردية بغدد، تحت-مخاطية فاتحة فيها أوعية، عضلات حمرا بألياف، وغشاء خارجي أبيض.
 */
export const STOMACH = {w: 4.4, d: 3.2, h: 1.7};

// ارتفاع سطح البطانة: طيّات المعدة (rugae) متموجة + تفاصيل
export const rugae = (x: number, z: number) =>
  0.16 * Math.sin(x * 2.1 + 0.9 * Math.sin(z * 1.4)) * (0.75 + 0.25 * Math.sin(z * 0.9 + 1)) +
  0.05 * Math.sin(x * 4.7 + z * 2.3) + 0.03 * Math.sin(z * 5.1 - x * 1.7);

/** بلوك بارتفاع علوي top(x,z) ومن تحت مسطح عند -h. aDepth = البعد عن السطح (للطبقات)، aSide = 1 عالجوانب المقطوعة */
export const slabGeometry = (top: (x: number, z: number) => number, w: number, d: number, h: number, nx = 160, nz = 120, ny = 40, flatBottom = true) => {
  const pos: number[] = [], depth: number[] = [], side: number[] = [], idx: number[] = [];
  const add = (x: number, y: number, z: number, dep: number, s: number) => {
    pos.push(x, y, z); depth.push(dep); side.push(s);
    return pos.length / 3 - 1;
  };
  const X = (i: number) => -w / 2 + (w * i) / nx, Z = (j: number) => -d / 2 + (d * j) / nz;
  // سطح علوي
  const base = pos.length / 3;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) add(X(i), top(X(i), Z(j)), Z(j), 0, 0);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1;
      idx.push(a, c, b, b, c, e);
    }
  // الجوانب: شريط من حافة السطح لتحت
  const wall = (pts: [number, number][], flip: boolean) => {
    const b0 = pos.length / 3;
    const n = pts.length;
    for (let k = 0; k <= ny; k++)
      for (const [x, z] of pts) {
        const t = top(x, z);
        const bottom = flatBottom ? -h : t - h;
        const y = THREE.MathUtils.lerp(t, bottom, k / ny);
        add(x, y, z, t - y, 1);
      }
    for (let k = 0; k < ny; k++)
      for (let i = 0; i < n - 1; i++) {
        const a = b0 + k * n + i, b = a + 1, c = a + n, e = c + 1;
        if (flip) idx.push(a, b, c, b, e, c);
        else idx.push(a, c, b, b, c, e);
      }
  };
  const front: [number, number][] = [], back: [number, number][] = [], left: [number, number][] = [], right: [number, number][] = [];
  for (let i = 0; i <= nx; i++) { front.push([X(i), d / 2]); back.push([X(i), -d / 2]); }
  for (let j = 0; j <= nz; j++) { left.push([-w / 2, Z(j)]); right.push([w / 2, Z(j)]); }
  // اتجاه اللف بحيث النورمال لبرّا: (a,c,b) = +z للأمام و -x لليسار
  wall(front, false); wall(back, true); wall(left, false); wall(right, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aDepth', new THREE.Float32BufferAttribute(depth, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

// ---------------------------------------------------------------- wall tissue material
const TISSUE = /* glsl */ `
{
  vec3 p = vOP;
  float d = vDepth;
  float n1 = fbm(p * 2.0);
  vec3 c;
  if (vSide < 0.5) {
    // سطح البطانة: وردي-أحمر رطب، مع فتحات الغدد (نقط أغمق)
    vec3 a = vec3(0.86, 0.36, 0.38), b = vec3(0.95, 0.52, 0.52);
    c = mix(S(a), S(b), smoothstep(-0.4, 0.6, n1));
    // غدد البطانة: بقع ناعمة واسعة (بدون تنقيط)
    c *= 0.93 + 0.07 * smoothstep(-0.3, 0.6, snoise(p * 7.0));
    c = mix(c, S(vec3(0.72, 0.22, 0.26)), smoothstep(0.0, 0.18, -p.y + 0.02) * 0.4); // الوديان بين الطيّات أغمق
  } else {
    // المقطع: الطبقات حسب العمق
    float wav = 0.03 * sin(p.x * 3.0 + p.z * 2.0);
    float dd = d + wav;
    vec3 muc = mix(S(vec3(0.90, 0.45, 0.47)), S(vec3(0.80, 0.30, 0.34)), 0.5 + 0.5 * sin((p.x + p.z) * 24.0 + 1.5 * snoise(p * 3.0))); // غدد عمودية
    vec3 sub = S(vec3(0.97, 0.86, 0.80)) * (0.94 + 0.06 * n1);
    float ves = smoothstep(0.7, 0.9, snoise(vec3(p.x * 3.0 + p.z * 3.0, dd * 9.0, 0.0)));
    sub = mix(sub, S(vec3(0.78, 0.10, 0.12)), ves * 0.85);
    float fibC = 0.5 + 0.5 * sin(dd * 90.0 + snoise(p * 2.5) * 3.0);   // عضلات دائرية: خطوط أفقية
    float fibL = 0.5 + 0.5 * sin((p.x + p.z) * 55.0 + snoise(p * 2.0) * 3.0); // عضلات طولية: خطوط عمودية
    vec3 mus1 = mix(S(vec3(0.68, 0.12, 0.13)), S(vec3(0.82, 0.22, 0.22)), fibC);
    vec3 mus2 = mix(S(vec3(0.66, 0.11, 0.12)), S(vec3(0.80, 0.20, 0.21)), fibL);
    vec3 ser = S(vec3(0.96, 0.93, 0.90));
    c = muc;
    c = mix(c, sub, smoothstep(0.32, 0.36, dd));
    c = mix(c, mus1, smoothstep(0.72, 0.76, dd));
    c = mix(c, mus2, smoothstep(1.18, 1.22, dd));
    c = mix(c, ser, smoothstep(1.56, 1.59, dd));
    // حد المقطع الأسود (متل المراجع)
    float edge = max(smoothstep(0.035, 0.0, d), 0.0);
    c = mix(c, vec3(0.03, 0.01, 0.01), edge * 0.0);
  }
  diffuseColor.rgb = c;
}
`;

const TISSUE_BUMP = /* glsl */ `
{
  vec3 p = vOP;
  float px = length(fwidth(p));
  float h = vSide < 0.5
    ? 0.004 * snoise(p * 7.0) + 0.01 * fbm(p * 3.0)
    : 0.002 * sin(vDepth * 90.0 + snoise(p * 2.5) * 3.0) * step(0.74, vDepth) * step(vDepth, 1.2) + 0.004 * snoise(p * 6.0);
  normal = sk_bump(normal, vViewPosition, h);
}
`;

export const makeTissue = () => {
  const m = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2, sheen: 0.4, sheenColor: new THREE.Color('#ffb3b3'), envMapIntensity: 1});
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDepth;\nattribute float aSide;\nvarying float vDepth;\nvarying float vSide;\nvarying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDepth = aDepth;\nvSide = aSide;\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vDepth;\nvarying float vSide;\nvarying vec3 vOP;\n' + NOISE + BUMP_FN)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + TISSUE)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + TISSUE_BUMP);
  };
  m.customProgramCacheKey = () => 'mizwala-stomach-v3';
  return m;
};

/** طبقة المخاط الحامية: جل شفاف لامع بلون سماوي خفيف، سماكتها protect × 0.14 */
export const makeMucus = () =>
  new THREE.MeshPhysicalMaterial({
    color: '#e4f8ff', roughness: 0.06, metalness: 0, transmission: 0.6, thickness: 0.2, ior: 1.35,
    clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.6, envMapIntensity: 1.2, depthWrite: false,
  });

export const StomachWall: React.FC<{protect?: number}> = ({protect = 1}) => {
  const {w, d, h} = STOMACH;
  const geo = useMemo(() => slabGeometry(rugae, w, d, h), [w, d, h]);
  const tissue = useMemo(makeTissue, []);
  const mucusMat = useMemo(makeMucus, []);
  const th = 0.02 + 0.14 * protect;
  const mucusGeo = useMemo(
    () => slabGeometry((x, z) => rugae(x, z) * 0.6 + th + 0.015 * Math.sin(x * 7 + z * 5), w, d, th + 0.02, 120, 90, 4, false),
    [w, d, th],
  );
  mucusMat.opacity = 0.15 + 0.25 * protect;
  return (
    <group>
      <mesh geometry={geo} material={tissue} castShadow receiveShadow />
      {protect > 0.01 && <mesh geometry={mucusGeo} material={mucusMat} renderOrder={5} />}
    </group>
  );
};
