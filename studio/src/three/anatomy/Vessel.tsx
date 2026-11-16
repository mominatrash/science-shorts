import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BUMP_FN, NOISE} from './glsl';
import {rng} from '../../lib/anim';

/**
 * أوعية دموية إجرائية بنفس روح الجلد المعتمد: أنبوب عضوي على منحنى بمقطع غير دائري وسماكة متغيرة،
 * جدار رطب لامع، نافذة مقطوعة بحد غامق تكشف الداخل، كريات حمراء، وجزيئات الدواء.
 */

// ---------------------------------------------------------------- geometry
const wob = (s: number, a: number, b: number) => Math.sin(a * 1.7 + s) * 0.5 + Math.sin(b * 2.3 + s * 1.9) * 0.3 + Math.sin(a * 3.1 - b * 1.3 + s * 0.7) * 0.2;

/** أنبوب على منحنى. radius(u) = نصف القطر، المقطع بيضاوي متموج. aAxis = مركز المقطع لكل نقطة (للقص والإضاءة). */
export const organicTube = (curve: THREE.Curve<THREE.Vector3>, radius: (u: number) => number, opts: {tubular?: number; radial?: number; wobble?: number; seed?: number} = {}) => {
  const {tubular = 220, radial = 64, wobble = 0.07, seed = 1} = opts;
  const fr = curve.computeFrenetFrames(tubular, false);
  const n = (tubular + 1) * (radial + 1);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), axis = new Float32Array(n * 3);
  const P = new THREE.Vector3(), d = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i <= tubular; i++) {
    const u = i / tubular;
    curve.getPointAt(u, P);
    const N = fr.normals[i], B = fr.binormals[i];
    const r0 = radius(u);
    for (let j = 0; j <= radial; j++) {
      const th = (j / radial) * Math.PI * 2;
      const r = r0 * (1 + 0.1 * Math.cos(2 * th + u * 4 + seed) + wobble * wob(seed, th * 2 + u * 9, u * 13));
      d.copy(N).multiplyScalar(Math.cos(th)).addScaledVector(B, Math.sin(th));
      pos[k * 3] = P.x + d.x * r; pos[k * 3 + 1] = P.y + d.y * r; pos[k * 3 + 2] = P.z + d.z * r;
      nor[k * 3] = d.x; nor[k * 3 + 1] = d.y; nor[k * 3 + 2] = d.z;
      axis[k * 3] = P.x; axis[k * 3 + 1] = P.y; axis[k * 3 + 2] = P.z;
      uv[k * 2] = u; uv[k * 2 + 1] = j / radial;
      k++;
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < tubular; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = (i + 1) * (radial + 1) + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1); // لف باتجاه الخارج (النورمال لبرّا)
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aAxis', new THREE.BufferAttribute(axis, 3));
  g.setIndex(idx);
  g.computeVertexNormals(); // النورمال الحقيقي بعد التموج (الخط على الدرز بيختفي تحت النتوء)
  return g;
};

/** خاصرة ناعمة: أعرض بالنص وبتضيق عند الأطراف شوي */
export const taper = (r0: number, r1: number) => (u: number) => THREE.MathUtils.lerp(r0, r1, u) * (1 + 0.06 * Math.sin(u * 9.0));

// ---------------------------------------------------------------- wall material
const WALL = /* glsl */ `
{
  vec3 p = vOP;
  float n1 = fbm(p * 1.6);
  // uColA/uColB جاية من THREE.Color (خطية أصلاً، بدون S)
  float fib = snoise(vec3(vUvV.x * 40.0, vUvV.y * 5.0, 0.0));
  vec3 c = mix(uColA, uColB, smoothstep(-0.4, 0.6, n1));
  c *= 0.94 + 0.06 * fib;
  // أوعية دقيقة على الجدار (vasa vasorum): خطوط ناعمة أغمق
  float vv = smoothstep(0.03, 0.0, abs(snoise(p * 2.2 + 9.0))) * 0.3;
  c = mix(c, uColA * 0.45, vv);
  // الداخل أغمق وأنعم
  if (!gl_FrontFacing) c = mix(uColA * 0.75, uColB * 0.95, smoothstep(-0.3, 0.5, n1));
  // حد القطع: أسود
  c = mix(c, vec3(0.02, 0.0, 0.0), vRim);
  diffuseColor.rgb = c;
}
`;

const WALL_BUMP = /* glsl */ `
{
  vec3 p = vOP;
  // نتوء ناعم فقط (الضجيج العالي بيطلع دود): تموج واسع + ألياف طولية خفيفة
  float h = 0.012 * snoise(p * 2.0) + 0.004 * snoise(p * 4.5 + 3.0);
  normal = sk_bump(normal, vViewPosition, h * uBump);
}
`;

/** القص: نافذة باتجاه uCut (إحداثيات المجسّم) بين u0 و u1، بحواف متموجة */
const CUT = /* glsl */ `
float vesselCut(){
  if (uCutOn < 0.5) return -1.0;
  vec3 rd = normalize(vOP - vAxis);
  float ang = dot(rd, normalize(uCut.xyz));
  // تموج الحافة بتردد واطي (التردد العالي بيعمل جزر وثقوب صغيرة برا النافذة)
  float wa = 0.05 * snoise(vOP * 1.3);
  float wb = 0.015 * snoise(vOP * 1.1 + 4.0);
  float along = min(vUvV.x - uSpan.x, uSpan.y - vUvV.x) + wb;
  // >0 جوّا النافذة
  return min(ang - uCut.w + wa, along * 3.0);
}
`;

export const makeWall = (o: {a?: string; b?: string; cut?: [number, number, number]; cutAngle?: number; span?: [number, number]; bump?: number} = {}) => {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.32, metalness: 0, side: THREE.DoubleSide,
    clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.5, sheenColor: new THREE.Color('#ff9a8a'), sheenRoughness: 0.4, envMapIntensity: 1.1,
  });
  const u = {
    uColA: {value: new THREE.Color(o.a ?? '#b0161f')}, uColB: {value: new THREE.Color(o.b ?? '#d8343a')},
    uCut: {value: new THREE.Vector4(...(o.cut ?? [0, 0, 1]), Math.cos(o.cutAngle ?? 0.9))},
    uSpan: {value: new THREE.Vector2(...(o.span ?? [0.3, 0.7]))}, uCutOn: {value: o.cut ? 1 : 0}, uBump: {value: o.bump ?? 1},
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aAxis;\nvarying vec3 vOP;\nvarying vec3 vAxis;\nvarying vec2 vUvV;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;\nvAxis = aAxis;\nvUvV = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP;\nvarying vec3 vAxis;\nvarying vec2 vUvV;\nuniform vec3 uColA;\nuniform vec3 uColB;\nuniform vec4 uCut;\nuniform vec2 uSpan;\nuniform float uCutOn;\nuniform float uBump;\nfloat vRim;\n' + NOISE + BUMP_FN + CUT)
      .replace('void main() {', 'void main() {\n  float cutK = vesselCut();\n  if (cutK > 0.0) discard;\n  vRim = smoothstep(-0.035, -0.008, cutK);')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + WALL)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + WALL_BUMP);
  };
  m.customProgramCacheKey = () => 'mizwala-vessel-v4';
  return Object.assign(m, {vessel: u});
};

/** مادة عمق للظل بنفس النافذة (وإلا الجدار المقصوص بيضل يرمي ظل) */
const makeWallDepth = (wall: ReturnType<typeof makeWall>) => {
  const m = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking});
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, wall.vessel);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aAxis;\nvarying vec3 vOP;\nvarying vec3 vAxis;\nvarying vec2 vUvV;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;\nvAxis = aAxis;\nvUvV = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP;\nvarying vec3 vAxis;\nvarying vec2 vUvV;\nuniform vec4 uCut;\nuniform vec2 uSpan;\nuniform float uCutOn;\n' + NOISE + CUT)
      .replace('void main() {', 'void main() {\n  if (vesselCut() > 0.0) discard;');
  };
  m.customProgramCacheKey = () => 'mizwala-vessel-depth-v1';
  return m;
};

export const VesselWall: React.FC<{geometry: THREE.BufferGeometry; a?: string; b?: string; cut?: [number, number, number]; cutAngle?: number; span?: [number, number]}> = ({geometry, ...o}) => {
  const key = JSON.stringify(o);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mat = useMemo(() => makeWall(o), [key]);
  const depth = useMemo(() => makeWallDepth(mat), [mat]);
  // الجدار ما برمي ظل (وإلا الداخل بيصير معتم، والمراجع داخلها مضوّي)
  return <mesh geometry={geometry} material={mat} customDepthMaterial={depth} receiveShadow />;
};

// ---------------------------------------------------------------- red blood cells
/** كرية حمراء: قرص مقعّر الوجهين (معادلة Evans–Fung) */
export const rbcGeometry = () => {
  const pts: THREE.Vector2[] = [];
  const N = 40;
  const th = (x: number) => Math.sqrt(Math.max(0, 1 - x * x)) * (0.21 + 2.0 * x * x - 1.12 * x ** 4) * 0.5;
  for (let i = 0; i <= N; i++) {
    const x = Math.sin((i / N) * Math.PI * 0.5);
    pts.push(new THREE.Vector2(x, th(x) + 0.0001));
  }
  for (let i = N; i >= 0; i--) {
    const x = Math.sin((i / N) * Math.PI * 0.5);
    pts.push(new THREE.Vector2(x, -th(x) - 0.0001));
  }
  const g = new THREE.LatheGeometry(pts, 48);
  g.computeVertexNormals();
  return g;
};

export type Cell = {u: number; r: number; a: number; rot: [number, number, number]; s: number};

/** توزيع ثابت للكريات جوّا الوعاء (حتمي) */
export const scatterCells = (count: number, seed: number): Cell[] => {
  const r = rng(seed);
  return Array.from({length: count}, () => ({u: r(), r: Math.sqrt(r()) * 0.58, a: r() * Math.PI * 2, rot: [r() * 6.28, r() * 6.28, r() * 6.28] as [number, number, number], s: 0.85 + r() * 0.3}));
};

export const BloodCells: React.FC<{curve: THREE.Curve<THREE.Vector3>; radius: (u: number) => number; cells: Cell[]; size?: number; flow?: number; t?: number}> = ({curve, radius, cells, size = 0.13, flow = 0, t = 0}) => {
  const geo = useMemo(rbcGeometry, []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#d81e22', roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: new THREE.Color('#ff6b5e'), envMapIntensity: 1}), []);
  const mesh = useMemo(() => new THREE.InstancedMesh(geo, mat, cells.length), [geo, mat, cells.length]);
  const fr = useMemo(() => curve.computeFrenetFrames(200, false), [curve]);
  const P = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), M = new THREE.Matrix4(), sc = new THREE.Vector3();
  cells.forEach((c, i) => {
    const u = (((c.u + flow * t) % 1) + 1) % 1;
    curve.getPointAt(u, P);
    const k = Math.min(200, Math.round(u * 200));
    const R = radius(u) * c.r;
    P.addScaledVector(fr.normals[k], Math.cos(c.a) * R).addScaledVector(fr.binormals[k], Math.sin(c.a) * R);
    e.set(c.rot[0] + t * 0.6 * c.s, c.rot[1], c.rot[2] + t * 0.4);
    q.setFromEuler(e);
    sc.setScalar(size * c.s);
    M.compose(P, q, sc);
    mesh.setMatrixAt(i, M);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return <primitive object={mesh} />;
};

// ---------------------------------------------------------------- drug molecules
/**
 * جزيء الدواء (تمثيل مبسّط، مش بنية حقيقية): حلقة سداسية + ذيلين، كرات صغيرة بلون سماوي متوهج
 * حتى تتميّز عن الدم الأحمر. glow 0..1.
 */
/** kind: 'ibu' (سماوي، الإيبوبروفين) أو 'other' (بنفسجي فاتح، نوع مسكّن ثاني، شكل مختلف) */
export const Molecule: React.FC<{scale?: number; glow?: number; kind?: 'ibu' | 'other'}> = ({scale = 0.12, glow = 1, kind = 'ibu'}) => {
  const atoms = useMemo(() => {
    const a: [number, number, number, number][] = [];
    for (let i = 0; i < 6; i++) a.push([Math.cos((i / 6) * 6.283), Math.sin((i / 6) * 6.283), 0, 0.42]);
    if (kind === 'other') {
      a.push([2.0, 0.0, 0.0, 0.42], [2.7, 0.9, 0.1, 0.36], [-2.0, 0.0, 0.1, 0.4], [-2.9, 0.5, 0.2, 0.34], [-3.3, -0.6, -0.1, 0.38], [0.0, 2.0, 0.0, 0.36]);
      return a;
    }
    a.push([2.0, 0.0, 0.25, 0.4], [2.85, 0.55, 0.1, 0.36], [3.1, -0.45, 0.4, 0.3]);
    a.push([-2.0, 0.0, -0.2, 0.4], [-2.8, 0.6, -0.1, 0.34], [-2.9, -0.7, 0.0, 0.34]);
    return a;
  }, [kind]);
  const bonds = useMemo(() => {
    if (kind === 'other') return [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 7], [3, 8], [8, 9], [8, 10], [1, 11]] as [number, number][];
    const b: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 7], [6, 8], [3, 9], [9, 10], [9, 11]];
    return b;
  }, [kind]);
  const mat = useMemo(() => kind === 'other'
    ? new THREE.MeshPhysicalMaterial({color: '#e2c9ff', emissive: '#a26bff', emissiveIntensity: 0.9, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1})
    : new THREE.MeshPhysicalMaterial({color: '#7fe3ff', emissive: '#2fb8ff', emissiveIntensity: 0.9, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1}), [kind]);
  const accent = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#ffffff', emissive: '#bff2ff', emissiveIntensity: 0.9, roughness: 0.2, clearcoat: 1}), []);
  mat.emissiveIntensity = 0.5 + 0.9 * glow;
  accent.emissiveIntensity = 0.5 + 0.9 * glow;
  const up = new THREE.Vector3(0, 1, 0);
  return (
    <group scale={scale}>
      {atoms.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} material={i === 7 || i === 10 ? accent : mat}>
          <sphereGeometry args={[r, 24, 16]} />
        </mesh>
      ))}
      {bonds.map(([i, j], k) => {
        const a = new THREE.Vector3(...atoms[i].slice(0, 3) as [number, number, number]);
        const b = new THREE.Vector3(...atoms[j].slice(0, 3) as [number, number, number]);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize());
        return (
          <mesh key={'b' + k} position={mid} quaternion={q} material={mat}>
            <cylinderGeometry args={[0.13, 0.13, a.distanceTo(b), 12]} />
          </mesh>
        );
      })}
    </group>
  );
};
