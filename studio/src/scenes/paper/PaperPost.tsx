import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette} from '@react-three/postprocessing';
import {ToneMappingMode} from 'postprocessing';

/**
 * مؤثرات الحلقة بقيم ثابتة بالـprops (تغييرها كل فريم بيعيد بناء المؤثر = تسريب ذاكرة بالآيفون).
 * الهدف ومدى التركيز والـbokeh بيتغيّروا عن طريق ref.
 */
export const PaperPost: React.FC<{focus: [number, number, number]; focusRange: number; bokeh: number}> = ({focus, focusRange, bokeh}) => {
  const target = useMemo(() => new THREE.Vector3(...focus), []);
  target.set(focus[0], focus[1], focus[2]);
  const dof = useRef<{target: THREE.Vector3; bokehScale: number; cocMaterial: {focusRange: number}} | null>(null);
  useLayoutEffect(() => {
    const d = dof.current;
    if (!d) return;
    d.target = target;
    d.bokehScale = bokeh;
    d.cocMaterial.focusRange = focusRange;
  });
  // علامة إنو الـcomposer جهز ورسم (الحلقة بتمسك الفريم لحد ما تصير true)
  const {advance} = useThree();
  const onComposer = useCallback((c: unknown) => {
    if (!c) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      advance(performance.now());
      (window as unknown as {__paperPost?: boolean}).__paperPost = true;
    }));
  }, [advance]);
  useEffect(() => () => { (window as unknown as {__paperPost?: boolean}).__paperPost = false; }, []);
  return (
    <EffectComposer ref={onComposer as never} multisampling={4} enableNormalPass={false}>
      <DepthOfField ref={dof as never} target={target} focalLength={0.02} bokehScale={2} worldFocusRange={7} />
      <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.82} luminanceSmoothing={0.2} radius={0.75} />
      <Vignette offset={0.32} darkness={0.55} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
};
