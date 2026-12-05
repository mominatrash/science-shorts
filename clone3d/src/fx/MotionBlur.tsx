import React, { forwardRef, useMemo } from 'react';
import * as THREE from 'three';
import { Effect, EffectAttribute } from 'postprocessing';

// Camera motion blur: reconstruct each pixel's world position from depth, reproject it with the
// previous frame's camera, and smear along that screen-space velocity. Deterministic (the previous
// camera comes from the camera path), so it works frame-by-frame in Remotion.
const frag = /* glsl */ `
uniform mat4 uPrevVP;
uniform mat4 uInvVP;
uniform float uStrength;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec4 wp = uInvVP * ndc; wp /= wp.w;
  vec4 pp = uPrevVP * wp; pp /= pp.w;
  vec2 puv = pp.xy * 0.5 + 0.5;
  vec2 vel = (uv - puv) * uStrength;
  float len = length(vel);
  if (len > 0.06) vel *= 0.06 / len;
  if (len < 0.0006) { outputColor = inputColor; return; }
  vec4 acc = vec4(0.0);
  for (int i = 0; i < 14; i++) {
    float f = float(i) / 13.0 - 0.5;
    acc += texture2D(inputBuffer, clamp(uv + vel * f, 0.001, 0.999));
  }
  outputColor = acc / 14.0;
}`;

export class CameraMotionBlurEffect extends Effect {
  constructor() {
    super('CameraMotionBlur', frag, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ['uPrevVP', new THREE.Uniform(new THREE.Matrix4())],
        ['uInvVP', new THREE.Uniform(new THREE.Matrix4())],
        ['uStrength', new THREE.Uniform(0.5)],
      ]),
    });
  }
}

export const CameraMotionBlur = forwardRef<CameraMotionBlurEffect, {}>(function CameraMotionBlur(_, ref) {
  const effect = useMemo(() => new CameraMotionBlurEffect(), []);
  return <primitive ref={ref} object={effect} dispose={null} />;
});
