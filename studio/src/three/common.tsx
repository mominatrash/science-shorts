import React, {useCallback, useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Environment, Lightformer} from '@react-three/drei';
import {Bloom, ChromaticAberration, DepthOfField, EffectComposer, HueSaturation, N8AO, ToneMapping, Vignette} from '@react-three/postprocessing';
import {ToneMappingMode, BlendFunction} from 'postprocessing';
import {cloudPuff, brandBackground} from './textures';
import {rng} from '../lib/anim';
import {continueRender, delayRender, getInputProps, useRemotionEnvironment} from 'remotion';

export type Cam = {x: number; y: number; z: number; tx: number; ty: number; tz: number; fov: number; roll?: number};

/**
 * كاميرا محكومة بالفريم. offsetY بيزيح مركز الصورة لتحت (عشان الكابشن فوق)،
 * يعني نقطة الهدف بتطلع على ارتفاع ~1180px بدل منتصف الشاشة.
 */
export const CamRig: React.FC<{cam: Cam; offsetY?: number; sx?: number; sy?: number}> = ({cam, offsetY = 220, sx = 0, sy = 0}) => {
  const {camera, size} = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.fov = cam.fov;
    c.near = 0.05;
    c.far = 400;
    c.position.set(cam.x, cam.y, cam.z);
    c.up.set(0, 1, 0);
    c.lookAt(cam.tx, cam.ty, cam.tz);
    if (cam.roll) c.rotateZ(cam.roll);
    c.setViewOffset(size.width, size.height, sx, -offsetY + sy, size.width, size.height);
    c.updateProjectionMatrix();
  });
  return null;
};

/** خلفية الهوية كـ scene.background */
export const BrandBackground: React.FC<{fog?: [number, number]; cols?: [string, string, string]; fogColor?: string}> = ({fog, cols, fogColor = '#131c2b'}) => {
  const {scene} = useThree();
  const key = cols?.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const bg = useMemo(() => brandBackground(cols), [key]);
  useLayoutEffect(() => {
    scene.background = bg;
    scene.fog = fog ? new THREE.Fog(fogColor, fog[0], fog[1]) : null;
  }, [scene, bg, fog, fogColor]);
  return null;
};

/** بيئة إضاءة محلية (بدون HDR من النت) — بتعطي انعكاسات حلوة عالمعدن */
export const StudioEnv: React.FC<{warm?: number}> = ({warm = 1}) => (
  <Environment resolution={256} frames={1}>
    <color attach="background" args={['#0d1420']} />
    <Lightformer form="rect" intensity={2.2 * warm} color="#ffd9b0" position={[6, 8, 4]} scale={[10, 5, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={0.6} color="#cfe9ff" position={[-8, 2, -3]} scale={[6, 10, 1]} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[0, 6, -8]} scale={[14, 2, 1]} target={[0, 0, 0]} />
    <Lightformer form="ring" intensity={0.5} color="#5ad1ff" position={[0, -6, 6]} scale={4} target={[0, 0, 0]} />
  </Environment>
);

type CloudSpec = {x: number; y: number; z: number; s: number; tex: number; rot: number; op: number};

/**
 * حقل غيوم من sprites ناعمة (بتواجه الكاميرا دايماً، بدون useFrame).
 * drift = إزاحة كاملة للحقل على X (منحركها بالفريم) مع التفاف.
 */
export const CloudField: React.FC<{
  count?: number; seed?: number; drift?: number; area?: [number, number, number]; center?: [number, number, number];
  tint?: string; opacity?: number; size?: [number, number];
}> = ({count = 60, seed = 3, drift = 0, area = [60, 8, 40], center = [0, -4, -10], tint = '#e8f1ff', opacity = 1, size = [3, 8]}) => {
  const texs = useMemo(() => [cloudPuff(1), cloudPuff(2), cloudPuff(3), cloudPuff(4)], []);
  const specs = useMemo<CloudSpec[]>(() => {
    const r = rng(seed);
    return Array.from({length: count}, () => ({
      x: (r() - 0.5) * area[0], y: (r() - 0.5) * area[1], z: (r() - 0.5) * area[2],
      s: size[0] + r() * (size[1] - size[0]), tex: Math.floor(r() * 4), rot: r() * Math.PI * 2, op: 0.35 + r() * 0.5,
    }));
  }, [count, seed, area, size]);
  return (
    <group position={center}>
      {specs.map((c, i) => {
        const span = area[0];
        const x = ((((c.x + drift * (0.6 + 0.4 * ((i % 5) / 4))) % span) + span * 1.5) % span) - span / 2;
        const edge = Math.min(1, (span / 2 - Math.abs(x)) / 4);
        return (
          <sprite key={i} position={[x, c.y, c.z]} scale={[c.s * 1.6, c.s, 1]}>
            <spriteMaterial map={texs[c.tex]} color={tint} rotation={c.rot * 0.15} transparent opacity={c.op * opacity * Math.max(0, edge)} depthWrite={false} fog />
          </sprite>
        );
      })}
    </group>
  );
};

/** سلسلة المؤثرات: bloom + عمق ميدان + vignette + تحويل ألوان محايد */
type DofFx = {
  cocMaterial: {copyCameraSettings: (c: THREE.Camera) => void; worldFocusRange: number};
  uniforms: Map<string, THREE.Uniform>; getFragmentShader: () => string; setFragmentShader: (s: string) => void;
};
/**
 * Darken only what the depth of field blurs: the blend shader knows each pixel's near/far circle of confusion,
 * so scale the colour down by it there (in-focus pixels keep their exposure). Patched into the live effect once.
 */
function dimBlur(fx: DofFx, k: number) {
  let u = fx.uniforms.get('blurDim');
  if (!u) {
    u = new THREE.Uniform(k); fx.uniforms.set('blurDim', u);
    fx.setFragmentShader(fx.getFragmentShader()
      .replace('uniform float scale;', 'uniform float scale;uniform float blurDim;')
      .replace('outputColor=result;}', 'float bb=max(cocNearFar.x,cocNearFar.y);result.rgb*=1.0-blurDim*bb;outputColor=result;}'));
  }
  u.value = k;
}
export const Post: React.FC<{
  focus?: [number, number, number]; bokeh?: number; bloom?: number; aberration?: number; dof?: boolean;
  /** ظل تلامس ناعم (N8AO). 0 = مطفي */ ao?: number; aoRadius?: number; vignette?: number; bloomThreshold?: number; sat?: number;
  /** مدى المنطقة الحادة حوالين نقطة التركيز (وحدات المشهد). أصغر = خلفية وأمامية مضبّشة أكتر */ focusRange?: number;
  /** how much darker the out-of-focus areas get (0 = as the effect blends them; the blur alone reads too bright) */ blurDim?: number;
}> = ({focusRange = 2.5, focus = [0, 0, 0], bokeh = 3, bloom = 0.9, aberration = 0, dof = true, ao = 0, aoRadius = 0.5, vignette = 0.55, bloomThreshold = 0.85, sat = 0, blurDim = 0.22}) => {
  // نحرّك قيمة الانحراف اللوني عن طريق ref (تغيير الـprops بيعيد بناء المؤثر كل فريم)
  const caRef = useRef<{offset: THREE.Vector2} | null>(null);
  // the focus range changes per frame for focus pulls: set it on the live effect (a new prop rebuilds the effect and leaks GPU memory)
  const dofRef = useRef<DofFx | null>(null);
  const {camera} = useThree();
  useLayoutEffect(() => {
    caRef.current?.offset.set(aberration, aberration * 0.6);
    if (dofRef.current) {
      dofRef.current.cocMaterial.copyCameraSettings(camera); dofRef.current.cocMaterial.worldFocusRange = focusRange;
      dimBlur(dofRef.current, (getInputProps() as {blurDim?: number}).blurDim ?? blurDim);
    }
  });
  // EffectComposer بيجهز نفسه بـuseEffect متأخر؛ وقت الريندر منمسك الفريم لحد ما يجهز
  // ويرسم مرة وحدة على الأقل (وإلا أول فريم بكل تاب بيطلع أسود)
  const {advance} = useThree();
  const env = useRemotionEnvironment();
  const [hold] = useState(() => (env.isRendering ? delayRender('EffectComposer ready') : null));
  const released = useRef(false);
  const onComposer = useCallback((c: unknown) => {
    if (!c || released.current || hold === null) return;
    released.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      advance(performance.now());
      continueRender(hold);
    }));
  }, [advance, hold]);
  const ip = getInputProps() as {nopost?: boolean; fx?: string; ms?: number; blurDim?: number};
  if (ip.nopost) return null;
  const on = (k: string) => !ip.fx || ip.fx.split(',').includes(k);
  const fx: React.ReactElement[] = [];
  if (ao > 0 && on('ao')) fx.push(<N8AO key="ao" aoRadius={aoRadius} distanceFalloff={1} intensity={ao} quality="high" color="#3a2a20" />);
  if (dof && on('dof')) fx.push(<DepthOfField key="dof" ref={dofRef as never} target={focus} focalLength={0.02} bokehScale={bokeh} worldFocusRange={10} />);
  if (on('bloom')) fx.push(<Bloom key="bloom" mipmapBlur intensity={bloom} luminanceThreshold={bloomThreshold} luminanceSmoothing={0.2} radius={0.75} />);
  if (on('ca')) fx.push(<ChromaticAberration key="ca" ref={caRef as never} blendFunction={BlendFunction.NORMAL} radialModulation={false} modulationOffset={0} />);
  if (sat !== 0) fx.push(<HueSaturation key="sat" saturation={sat} />);
  if (on('vig')) fx.push(<Vignette key="vig" offset={0.32} darkness={vignette} />);
  if (on('tone')) fx.push(<ToneMapping key="tone" mode={ToneMappingMode.NEUTRAL} />);
  return (
    <EffectComposer ref={onComposer} multisampling={ip.ms ?? 4} enableNormalPass={false} frameBufferType={(ip as {hf?: boolean}).hf ? THREE.HalfFloatType : THREE.UnsignedByteType}>
      {fx}
    </EffectComposer>
  );
};

/** تفعيل القص المحلي (clipping planes) بالرندرر */
export const EnableClipping: React.FC = () => {
  const {gl} = useThree();
  useLayoutEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);
  return null;
};

/** إسقاط نقطة 3D على الشاشة (بكسل) بنفس إعدادات CamRig */
export const project = (cam: Cam, p: THREE.Vector3 | [number, number, number], offsetY = 220, W = 1080, H = 1920) => {
  const c = new THREE.PerspectiveCamera(cam.fov, W / H, 0.05, 400);
  c.position.set(cam.x, cam.y, cam.z);
  c.lookAt(cam.tx, cam.ty, cam.tz);
  if (cam.roll) c.rotateZ(cam.roll);
  c.setViewOffset(W, H, 0, -offsetY, W, H);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = (Array.isArray(p) ? new THREE.Vector3(...p) : p.clone()).project(c);
  return {x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, z: v.z};
};

/**
 * لافتة نص عربي كـtexture (بخط Cairo). منستنى الخط يحمّل قبل الرسم،
 * ومنمسك الريندر لحد ما يجهز.
 */
export const useLabel = (text: string, opts: {size?: number; color?: string; weight?: number; w?: number; h?: number} = {}) => {
  const {size = 96, color = '#ffffff', weight = 900, w = 512, h = 160} = opts;
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const hd = delayRender('font for label ' + text);
    document.fonts.load(`${weight} ${size}px Cairo`, text).then(() => { setReady(true); continueRender(hd); });
  }, [text, size, weight]);
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, w, h);
    g.direction = 'rtl';
    g.font = `${weight} ${size}px Cairo`;
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + size * 0.08);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, text, size, color, weight, w, h]);
};

/** خريطة نتوء موجية للمي (noise ناعم) */
export const waterNormalTex = (() => {
  let cached: THREE.CanvasTexture | null = null;
  return () => {
    if (cached) return cached;
    const S = 256, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    const img = g.createImageData(S, S);
    const r = rng(42);
    const waves = Array.from({length: 40}, () => {
      const kx = Math.round((r() - 0.5) * 30) || 1, ky = Math.round((r() - 0.5) * 30) || 1;
      return {kx, ky, ph: r() * 6.28, a: (0.4 + r()) / Math.hypot(kx, ky)};
    });
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let dx = 0, dy = 0;
      waves.forEach((wv) => {
        const arg = ((wv.kx * x + wv.ky * y) / S) * Math.PI * 2 + wv.ph;
        const d = Math.cos(arg) * wv.a;
        dx += d * wv.kx; dy += d * wv.ky;
      });
      const nx = dx * 0.35, ny = dy * 0.35, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      const i = (y * S + x) * 4;
      img.data[i] = ((nx / l) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((nz / l) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    cached = new THREE.CanvasTexture(c);
    cached.wrapS = cached.wrapT = THREE.RepeatWrapping;
    return cached;
  };
})();

/** سطح مي (بحر أو حوض). t بالثواني عشان الأمواج تمشي مع الفريم */
export const WaterSurface: React.FC<{t: number; size: [number, number]; repeat?: number; repeatY?: number; color?: string; opacity?: number; position?: [number, number, number]; speed?: number; env?: number; clearcoat?: number}> = ({t, size, repeat = 12, repeatY, color = '#0d4f86', opacity = 1, position = [0, 0, 0], speed = 0.02, env = 1.4, clearcoat = 1}) => {
  const tex = useMemo(() => {
    const a = waterNormalTex().clone();
    a.needsUpdate = true;
    const b = waterNormalTex().clone();
    b.needsUpdate = true;
    return [a, b];
  }, []);
  tex[0].repeat.set(repeat, repeatY ?? repeat);
  tex[0].offset.set(t * speed, t * speed * 0.6);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position} receiveShadow>
      <planeGeometry args={size} />
      <meshPhysicalMaterial color={color} roughness={0.12} metalness={0.05} normalMap={tex[0]} normalScale={new THREE.Vector2(0.45, 0.45)} clearcoat={clearcoat} clearcoatRoughness={0.1} transparent={opacity < 1} opacity={opacity} envMapIntensity={env} />
    </mesh>
  );
};
