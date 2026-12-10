import React, {useCallback, useLayoutEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Bloom, ChromaticAberration, DepthOfField, EffectComposer, ToneMapping, Vignette} from '@react-three/postprocessing';
import {BlendFunction, ToneMappingMode} from 'postprocessing';
import {continueRender, delayRender, getInputProps, useRemotionEnvironment} from 'remotion';

/**
 * نفس Post المشترك، بس عمق الميدان بيقرا near/far الكاميرا كل فريم
 * (هالحلقة الكاميرا بتنتقل من ملّيمترات لكيلومترات).
 */
export const LockPost: React.FC<{focus: [number, number, number]; focusRange: number; bokeh: number; bloom?: number; bloomThreshold?: number; aberration?: number; vignette?: number; stencil?: boolean}> = ({focus, focusRange, bokeh, bloom = 0.9, bloomThreshold = 0.82, aberration = 0, vignette = 0.5, stencil = false}) => {
  const {camera, advance} = useThree();
  const caRef = useRef<{offset: THREE.Vector2} | null>(null);
  const dofRef = useRef<{cocMaterial: {copyCameraSettings: (c: THREE.Camera) => void; worldFocusRange: number}} | null>(null);
  useLayoutEffect(() => {
    caRef.current?.offset.set(aberration, aberration * 0.6);
    if (dofRef.current) {
      dofRef.current.cocMaterial.copyCameraSettings(camera);
      // المدى بيتغيّر كل فريم: منغيّره على المؤثر نفسه (لو مرّرناه prop بينبنى مؤثر جديد كل فريم وبتخلص ذاكرة الكرت)
      dofRef.current.cocMaterial.worldFocusRange = focusRange;
    }
  });
  const env = useRemotionEnvironment();
  const nopost = (getInputProps() as {nopost?: boolean}).nopost;
  const [hold] = useState(() => (env.isRendering && !nopost ? delayRender('LockPost composer') : null));
  const released = useRef(false);
  const onComposer = useCallback((c: unknown) => {
    if (!c || released.current || hold === null) return;
    released.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      advance(performance.now());
      continueRender(hold);
    }));
  }, [advance, hold]);
  const ip = getInputProps() as {nopost?: boolean; ms?: number};
  if (ip.nopost) return null;
  return (
    <EffectComposer ref={onComposer} multisampling={ip.ms ?? 4} enableNormalPass={false} frameBufferType={THREE.HalfFloatType} stencilBuffer={stencil}>
      <DepthOfField ref={dofRef as never} target={focus} focalLength={0.02} bokehScale={bokeh} worldFocusRange={10} />
      <Bloom mipmapBlur intensity={bloom} luminanceThreshold={bloomThreshold} luminanceSmoothing={0.2} radius={0.8} />
      <ChromaticAberration ref={caRef as never} blendFunction={BlendFunction.NORMAL} radialModulation={false} modulationOffset={0} />
      <Vignette offset={0.32} darkness={vignette} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
};
