import React, {useMemo} from 'react';
import * as THREE from 'three';

/**
 * نبضات ألم: حلقات حمراء/برتقالية تطلع من مكان الوجع وتتوسع وتختفي، ممدّدة على سطح الجلد
 * (مستوى مماس للجلد عند at، باتجاه normal) فبتاخد منظور الجسم بدل ما تكون ملصق عالشاشة.
 * t بالثواني (حتمي)، period = زمن النبضة، count = عدد الحلقات بنفس الوقت.
 */
const ringMat = () =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    uniforms: {uPhase: {value: 0}, uAlpha: {value: 1}, uCol: {value: new THREE.Color('#e8261a')}, uCore: {value: new THREE.Color('#ff8a3d')}},
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform float uPhase; uniform float uAlpha; uniform vec3 uCol; uniform vec3 uCore;
      void main(){
        float r = length(vUv);
        float R = mix(0.12, 0.95, uPhase);
        float w = mix(0.022, 0.045, uPhase);
        float ring = exp(-pow((r - R) / w, 2.0));
        float fade = (1.0 - uPhase) * smoothstep(0.0, 0.15, uPhase);
        vec3 col = mix(uCore, uCol, smoothstep(0.2, 0.7, R));
        gl_FragColor = vec4(col, clamp(ring * fade * uAlpha * 0.85, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
  });

export const PainPulse: React.FC<{at: number[]; normal: number[]; size?: number; t: number; period?: number; count?: number; alpha?: number; lift?: number; col?: string; core?: string}> = ({
  at, normal, size = 1.6, t, period = 1.1, count = 3, alpha = 1, lift = 0.03, col, core,
}) => {
  const mats = useMemo(() => Array.from({length: count}, ringMat), [count]);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...normal).normalize()), [normal]);
  const n = new THREE.Vector3(...normal).normalize();
  const pos = new THREE.Vector3(...at).addScaledVector(n, lift);
  return (
    <group position={pos} quaternion={q}>
      {mats.map((m, i) => {
        const ph = (((t / period + i / count) % 1) + 1) % 1;
        m.uniforms.uPhase.value = ph;
        m.uniforms.uAlpha.value = alpha;
        if (col) m.uniforms.uCol.value.set(col);
        if (core) m.uniforms.uCore.value.set(core);
        return (
          <mesh key={i} material={m} renderOrder={10 + i}>
            <planeGeometry args={[size, size]} />
          </mesh>
        );
      })}
    </group>
  );
};
