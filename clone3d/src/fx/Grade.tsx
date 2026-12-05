import React, { forwardRef, useMemo } from 'react';
import { Effect } from 'postprocessing';
import * as THREE from 'three';

// Film-style grade measured against the reference: lifted blacks, softer highlights,
// brighter mid-tones, ~14% less saturation and a slightly cooler balance. Works in display (sRGB) space.
const frag = /* glsl */ `
uniform float uLift, uGain, uGamma, uSat;
uniform vec3 uWB;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = pow(max(inputColor.rgb, 0.0), vec3(1.0 / 2.2));
  c = uLift + (uGain - uLift) * pow(c, vec3(uGamma));
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uSat) * uWB;
  outputColor = vec4(pow(max(c, 0.0), vec3(2.2)), inputColor.a);
}`;
export class GradeEffect extends Effect {
  constructor() {
    super('Grade', frag, {
      uniforms: new Map<string, THREE.Uniform>([
        ['uLift', new THREE.Uniform(0.012)], ['uGain', new THREE.Uniform(0.92)], ['uGamma', new THREE.Uniform(0.8)],
        ['uSat', new THREE.Uniform(0.92)], ['uWB', new THREE.Uniform(new THREE.Vector3(0.98, 1.0, 1.045))],
      ]),
    });
  }
}
export const Grade = forwardRef<GradeEffect, {}>(function Grade(_, ref) {
  const effect = useMemo(() => new GradeEffect(), []);
  return <primitive ref={ref} object={effect} dispose={null} />;
});
