import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {useGLB} from '../glb';
import {BUMP_FN, NOISE} from './glsl';
import landmarks from '../../../public/anatomy/arm.json';

/**
 * ذراع + يد واقعية (public/anatomy/arm.glb، مبنية بـ tools/arm_mesh.py من مجسّم MakeHuman المفتوح CC0).
 * الإحداثيات: الكوع بالأصل (0,0,0)، الساعد نازل على -Y، باطن الكوع باتجاه +Z، الوحدة = 10 سم.
 * خاصية _mask بكل نقطة: r = احمرار المفاصل، g = الأظافر، b = باطن الكف.
 */
export const ARM = landmarks as {wrist: number[]; shoulder: number[]; fossa: number[]; elbowHalfWidth: number; tips: Record<string, number[]>};

const SKIN_COLOR = /* glsl */ `
{
  vec3 p = vOP;
  float px = length(fwidth(p));
  float n1 = fbm(p * 1.5);
  float n2 = fbm(p * 5.5 + 11.0);
  float n3 = snoise(p * 40.0) * smoothstep(0.5, 0.2, px * 40.0);
  float n4 = snoise(p * 120.0) * smoothstep(0.5, 0.2, px * 120.0);
  float handK = smoothstep(-2.1, -3.0, p.y) * uHand;
  float nailK = sk_nail();
  vec3 skin = S(vec3(0.88, 0.69, 0.58));
  vec3 pale = S(vec3(0.94, 0.79, 0.69));
  vec3 warm = S(vec3(0.86, 0.61, 0.51));
  vec3 red  = S(vec3(0.80, 0.45, 0.40));
  vec3 c = mix(skin, pale, smoothstep(-0.3, 0.7, n1) * 0.55);
  c = mix(c, warm, clamp(0.3 + 0.6 * n2, 0.0, 1.0) * 0.45);
  c = mix(c, red, clamp(handK * 0.22 + vMask.r * 0.38 + smoothstep(0.15, 0.7, n2) * 0.14 * uMottle, 0.0, 0.8));
  c *= 1.0 + 0.025 * n3 + 0.02 * n4;
  // باطن الكف أفتح وأزهر
  c = mix(c, S(vec3(0.93, 0.68, 0.60)), vMask.b * 0.45);
  // كدمة عند باطن الكوع (uBruise.w = الشدة)
  vec3 bd = (p - uBruise.xyz) / vec3(0.3, 0.42, 0.5);
  float br = smoothstep(1.0, 0.25, length(bd) + 0.35 * n2 + 0.12 * n3) * uBruise.w;
  c = mix(c, S(vec3(0.60, 0.20, 0.26)), br * 0.78);
  c = mix(c, S(vec3(0.42, 0.14, 0.30)), smoothstep(0.55, 1.0, br) * 0.45);
  // ألم: الجلد يحمرّ ويسخن حول مكان الوجع (uPain.w = الشدة)
  float pn = sk_pain();
  // احمرار التهاب: متبقّع وأغمق بالنص، بدون حافة واضحة
  float blot = 0.75 + 0.25 * smoothstep(-0.4, 0.6, fbm(p * 4.0 + 5.0));
  c = mix(c, S(vec3(0.84, 0.40, 0.36)), clamp(pn * 1.3, 0.0, 1.0) * 0.42 * blot);
  c = mix(c, S(vec3(0.70, 0.17, 0.16)), pn * pn * 0.5 * blot);
  // الأظافر
  c = mix(c, S(vec3(0.93, 0.74, 0.69)), nailK * 0.85);
  diffuseColor.rgb = c;
}
`;

const SKIN_ROUGH = /* glsl */ `
roughnessFactor = mix(0.5 + 0.06 * snoise(vOP * 22.0), 0.22, sk_nail());
`;

// نتوء المسام: كل طبقة ميلها متساوي، والطبقات الأصغر من البكسل بتختفي (بدون تحبّب)
const SKIN_BUMP = /* glsl */ `
{
  vec3 p = vOP;
  float px = length(fwidth(p));
  float h = 0.45 * snoise(p * 24.0) / 24.0 * smoothstep(0.5, 0.2, px * 24.0)
          + snoise(p * 55.0) / 55.0 * smoothstep(0.5, 0.2, px * 55.0)
          + snoise(p * 125.0) / 125.0 * smoothstep(0.5, 0.2, px * 125.0)
          + snoise(p * 270.0) / 270.0 * smoothstep(0.5, 0.2, px * 270.0);
  h *= (1.0 - sk_nail()) * uBump;
  normal = sk_bump(normal, vViewPosition, h);
}
`;

// توهج أحمر خفيف عالحواف (تقليد لتشتّت الضو جوّا الجلد)
const SKIN_SSS = /* glsl */ `
{
  float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
  outgoingLight += S(vec3(0.95, 0.36, 0.24)) * fres * uSSS * (1.0 - sk_nail());
  // توهج الألم من تحت الجلد (إضاءة ذاتية خفيفة، أقوى بالنص)
  float pg = sk_pain();
  outgoingLight += S(vec3(1.0, 0.24, 0.14)) * (pg * pg * pg) * uPainGlow;
}
`;

// شدة الألم عند نقطة من الجلد: بقعة ناعمة بحواف غير منتظمة حول uPain.xyz
const PAIN_FN = /* glsl */ `
float sk_pain(){
  if (uPain.w <= 0.0) return 0.0;
  vec3 d = (vOP - uPain.xyz) / uPainR;
  float r = length(d) + 0.18 * fbm(vOP * 2.2 + 3.0);
  float k = clamp(1.0 - r, 0.0, 1.0);
  return k * k * (3.0 - 2.0 * k) * uPain.w;
}
`;

export type SkinUniforms = {
  uNails: {value: THREE.Texture | null}; uBruise: {value: THREE.Vector4};
  /** xyz = مكان الألم (إحداثيات المجسّم)، w = الشدة 0..1 */
  uPain: {value: THREE.Vector4}; uPainR: {value: THREE.Vector3}; uPainGlow: {value: number}; uHand: {value: number}; uMottle: {value: number};
};
export type SkinMaterial = THREE.MeshPhysicalMaterial & {skin: SkinUniforms};

/** hand: احمرار اليد حسب محور الذراع (1 للذراع، 0 لأي جزء ثاني) */
export const makeSkin = (opts: {bump?: number; sss?: number; hand?: number; mottle?: number} = {}) => {
  const skin: SkinUniforms = {
    uNails: {value: null}, uBruise: {value: new THREE.Vector4(ARM.fossa[0], ARM.fossa[1] + 0.05, ARM.fossa[2] - 0.15, 0)},
    uPain: {value: new THREE.Vector4(0, 0, 0, 0)}, uPainR: {value: new THREE.Vector3(0.5, 0.5, 0.5)}, uPainGlow: {value: 0.9}, uHand: {value: opts.hand ?? 1}, uMottle: {value: opts.mottle ?? 1},
  };
  const m = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.5, metalness: 0,
    sheen: 0.4, sheenColor: new THREE.Color('#ffb199'), sheenRoughness: 0.5,
    specularIntensity: 0.55, envMapIntensity: 1,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBump = {value: opts.bump ?? 0.02};
    sh.uniforms.uSSS = {value: opts.sss ?? 0.12};
    sh.uniforms.uNails = skin.uNails;
    sh.uniforms.uBruise = skin.uBruise;
    sh.uniforms.uPain = skin.uPain;
    sh.uniforms.uPainR = skin.uPainR;
    sh.uniforms.uPainGlow = skin.uPainGlow;
    sh.uniforms.uHand = skin.uHand;
    sh.uniforms.uMottle = skin.uMottle;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 _mask;\nvarying vec3 vMask;\nvarying vec3 vOP;\nvarying vec2 vUvN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask = _mask;\nvOP = position;\nvUvN = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMask;\nvarying vec3 vOP;\nvarying vec2 vUvN;\nuniform float uBump;\nuniform float uSSS;\nuniform sampler2D uNails;\nuniform vec4 uBruise;\nuniform vec4 uPain;\nuniform vec3 uPainR;\nuniform float uPainGlow;\nuniform float uHand;\nuniform float uMottle;\nfloat sk_nail(){return smoothstep(0.2, 0.9, texture2D(uNails, vUvN).r);}\n' + NOISE + BUMP_FN + PAIN_FN)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + SKIN_COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + SKIN_ROUGH)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SKIN_BUMP)
      .replace('#include <opaque_fragment>', SKIN_SSS + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'mizwala-skin-v7';
  return Object.assign(m, {skin}) as SkinMaterial;
};

export type PainSpot = {at: number[]; r?: number[]; w: number; glow?: number};

/**
 * أي جزء جلد مبني بنفس الطريقة (ذراع، ركبة...). hand=0 لغير الذراع.
 * pain: مكان الوجع بإحداثيات المجسّم + نصف القطر (لكل محور) + الشدة.
 */
export const Arm: React.FC<{file?: string; bruise?: number; hand?: number; mottle?: number; pain?: PainSpot}> = ({file = 'anatomy/arm.glb', bruise = 0, hand = 1, mottle = 1, pain}) => {
  const {gltf, hold} = useGLB(staticFile(file));
  const [nails, setNails] = useState<THREE.Texture | null>(null);
  const [holdTex] = useState(() => delayRender('nails texture'));
  useLayoutEffect(() => {
    new THREE.TextureLoader().load(staticFile('anatomy/nails.jpg'), (t) => {
      t.flipY = false;
      t.needsUpdate = true;
      setNails(t);
      continueRender(holdTex);
    }, undefined, (e) => cancelRender(e));
  }, [holdTex]);
  const {advance} = useThree();
  const released = useRef(false);
  const skin = useMemo(() => makeSkin({hand, mottle}), [hand, mottle]);
  skin.skin.uNails.value = nails;
  skin.skin.uBruise.value.w = bruise;
  if (pain) {
    skin.skin.uPain.value.set(pain.at[0], pain.at[1], pain.at[2], pain.w);
    const r = pain.r ?? [0.5, 0.5, 0.5];
    skin.skin.uPainR.value.set(r[0], r[1], r[2]);
    skin.skin.uPainGlow.value = pain.glow ?? 0.9;
  } else skin.skin.uPain.value.w = 0;
  const geo = useMemo(() => {
    let g: THREE.BufferGeometry | null = null;
    gltf?.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) g = m.geometry;
    });
    return g as THREE.BufferGeometry | null;
  }, [gltf]);
  useLayoutEffect(() => {
    if (!geo || !nails || released.current) return;
    released.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      advance(performance.now());
      continueRender(hold);
    }));
  }, [geo, nails, advance, hold]);
  if (!geo || !nails) return null;
  return <mesh geometry={geo} material={skin} castShadow receiveShadow />;
};

/** اسم أوضح لنفس المكوّن لما يكون الجزء مش ذراع */
export const SkinPart = Arm;
