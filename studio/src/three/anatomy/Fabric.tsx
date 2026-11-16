import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {continueRender, staticFile} from 'remotion';
import {useGLB} from '../glb';
import {BUMP_FN, NOISE} from './glsl';

/**
 * قماش إجرائي (شورت/كم) فوق أجزاء الجسم: قطن كحلي بنسيج ناعم، لمعة sheen، طيّات، وحافة مخيطة.
 * _mask: r = البعد عن الحافة (0 عند الحافة، سالب = بيتقص بالشيدر)، g = الزاوية حول الطرف (0..1).
 */
const FABRIC_COLOR = /* glsl */ `
{
  vec3 p = vOP;
  float n = fbm(p * 2.0);
  vec3 base = S(uColor);
  vec3 c = base * (0.9 + 0.12 * n);
  // خط الخياطة قرب الحافة + طيّة الحافة (أغمق شوي)
  float hem = vMask.r;
  if (hem < 0.0) discard;
  float band = smoothstep(0.075, 0.06, hem);
  c *= 1.0 - 0.18 * band;
  float stitchLine = smoothstep(0.012, 0.0, abs(hem - 0.085));
  float dash = step(0.45, fract(vMask.g * 260.0));
  c = mix(c, S(uColor * 1.7 + 0.08), stitchLine * dash * 0.8);
  if (!gl_FrontFacing) c *= 0.35;
  diffuseColor.rgb = c;
}
`;

const FABRIC_BUMP = /* glsl */ `
{
  vec3 p = vOP;
  float px = length(fwidth(p));
  // نسيج: خطوط متقاطعة دقيقة، بتختفي إذا صارت أصغر من البكسل
  float k = 180.0;
  float weave = (sin(p.x * k + p.y * k * 0.3) * sin(p.y * k - p.z * k * 0.3)) / k * smoothstep(0.3, 0.1, px * k / 6.28);
  float folds = 0.012 * fbm(p * vec3(3.0, 1.2, 3.0) + 2.0);
  float h = 0.12 * weave + folds;
  normal = sk_bump(normal, vViewPosition, h);
}
`;

export const makeFabric = (color = '#26344f') => {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.86, metalness: 0, side: THREE.DoubleSide,
    sheen: 0.8, sheenColor: new THREE.Color('#8fa6d6'), sheenRoughness: 0.6, envMapIntensity: 0.7,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uColor = {value: new THREE.Color(color)};
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 _mask;\nvarying vec3 vMask;\nvarying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask = _mask;\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMask;\nvarying vec3 vOP;\nuniform vec3 uColor;\n' + NOISE + BUMP_FN)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FABRIC_COLOR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FABRIC_BUMP);
  };
  m.customProgramCacheKey = () => 'mizwala-fabric-v2';
  return m;
};

/** مادة العمق للظل: نفس قصّ الحافة، وإلا الظل بيطلع بحواف مدرّجة */
const makeFabricDepth = () => {
  const m = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking});
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 _mask;\nvarying float vHem;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHem = _mask.r;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vHem;')
      .replace('void main() {', 'void main() {\n  if (vHem < 0.0) discard;');
  };
  m.customProgramCacheKey = () => 'mizwala-fabric-depth-v1';
  return m;
};

export const Fabric: React.FC<{file: string; color?: string}> = ({file, color}) => {
  const {gltf, hold} = useGLB(staticFile(file));
  const mat = useMemo(() => makeFabric(color), [color]);
  const depth = useMemo(makeFabricDepth, []);
  const {advance} = useThree();
  const released = useRef(false);
  const geo = useMemo(() => {
    let g: THREE.BufferGeometry | null = null;
    gltf?.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) g = m.geometry;
    });
    return g as THREE.BufferGeometry | null;
  }, [gltf]);
  useLayoutEffect(() => {
    if (!geo || released.current) return;
    released.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      advance(performance.now());
      continueRender(hold);
    }));
  }, [geo, advance, hold]);
  if (!geo) return null;
  return <mesh geometry={geo} material={mat} customDepthMaterial={depth} castShadow receiveShadow />;
};
