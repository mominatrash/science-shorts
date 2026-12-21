/* The look: painted cartoon shading, one tone curve shared by the world and the flat figures, thin ink lines on every edge of the set. */
import React, {useCallback, useContext, createContext, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Bloom, EffectComposer, N8AO} from '@react-three/postprocessing';
import {BlendFunction, Effect, EffectAttribute} from 'postprocessing';
import {continueRender, delayRender, getInputProps, useRemotionEnvironment} from 'remotion';

// ---------- tone: linear up to K, then a soft shoulder; the cards use its inverse so their drawn colours come out exactly as drawn ----------
const K = 0.62;
const TONE = `vec3 toneW(vec3 x){ vec3 s=${K}+${(1 - K).toFixed(2)}*(1.0-exp(-(x-${K})/${(1 - K).toFixed(2)})); return mix(x,s,step(${K},x)); }`;
export const UNTONE = `vec3 toneI(vec3 y){ vec3 s=${K}-${(1 - K).toFixed(2)}*log(max(1.0-(min(y,vec3(0.985))-${K})/${(1 - K).toFixed(2)},1e-3)); return mix(y,s,step(${K},y)); }`;

/**
 * Ink on the set. 1/z is an affine function of the screen on any flat face, so its second difference is zero there and
 * jumps only at silhouettes and creases: thin clean lines, none on flat walls however steep, thinner and paler far away.
 */
class InkTone extends Effect {
  constructor(px: number) {
    super('InkTone', `
      uniform float px; uniform vec3 ink; ${TONE}
      float iz(vec2 uv){ return -1.0/getViewZ(readDepth(uv)); }
      float edge(vec2 uv, vec2 d, float c){ float a=iz(uv-d), b=iz(uv+d); return abs(a+b-2.0*c)/max(c,max(a,b)); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor){
        float c=iz(uv); vec2 d=texelSize*px;
        float e=max(max(edge(uv,vec2(d.x,0.0),c),edge(uv,vec2(0.0,d.y),c)),max(edge(uv,d*0.7,c),edge(uv,vec2(d.x,-d.y)*0.7,c)));
        float z=1.0/max(max(c,max(iz(uv+d),iz(uv-d))),1e-4);
        float l=smoothstep(0.0016,0.0042,e)*mix(0.86,0.16,smoothstep(14.0,85.0,z))*(1.0-smoothstep(140.0,220.0,z));
        vec3 col=toneW(max(inputColor.rgb,0.0));
        // a gentle painted grade: deeper colour, cool darks, warm lights
        float y=dot(col,vec3(0.2126,0.7152,0.0722));
        col=mix(vec3(y),col,0.99); col=mix(col,pow(max(col,0.0),vec3(1.28)),1.0-0.6*smoothstep(0.35,0.9,y)); col=mix(col,col*vec3(0.94,0.95,1.10),(1.0-smoothstep(0.0,0.22,y))*0.7);
        col=mix(col,ink,l);
        vec2 q=uv-0.5; col*=1.0-0.16*smoothstep(0.28,0.86,dot(q*vec2(0.86,1.0),q*vec2(0.86,1.0))*2.2);
        outputColor=vec4(max(col,0.0),inputColor.a);
      }`, {blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.DEPTH, uniforms: new Map<string, THREE.Uniform>([['px', new THREE.Uniform(px)], ['ink', new THREE.Uniform(new THREE.Color('#2b1a24'))]])});
  }
}
export const LookPost: React.FC<{px: number; ao?: number; bloom?: number}> = ({px, ao = 1.7, bloom = 0.16}) => {
  const {advance} = useThree(), env = useRemotionEnvironment();
  const fx = useMemo(() => new InkTone(px), [px]);
  const [hold] = useState(() => (env.isRendering ? delayRender('look ready') : null)); const done = useRef(false);
  const on = useCallback((c: unknown) => { if (!c || done.current || hold === null) return; done.current = true; requestAnimationFrame(() => requestAnimationFrame(() => { advance(performance.now()); continueRender(hold); })); }, [advance, hold]);
  const ip = getInputProps() as {noao?: boolean};
  return (
    <EffectComposer ref={on} multisampling={0} enableNormalPass={false} frameBufferType={THREE.HalfFloatType}>
      {ip.noao ? <></> : <N8AO aoRadius={0.9} distanceFalloff={1} intensity={ao} quality="medium" color="#2a1440" />}
      <Bloom mipmapBlur intensity={bloom} luminanceThreshold={1.15} luminanceSmoothing={0.3} radius={0.7} />
      <primitive object={fx} />
    </EffectComposer>
  );
};

// ---------- painted textures ----------
export const rnd = (seed: number) => { let s = (seed * 2654435761) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
export const tex = (w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); return t;
};
export const shade = (hex: string, dl: number, dh = 0, ds = 0) => `#${new THREE.Color(hex).offsetHSL(dh, ds, dl).getHexString()}`;
export const mat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({roughness: 0.78, metalness: 0, ...o});

// ---------- sky: a clean painted dome and plump clouds ----------
export const Sky: React.FC = () => {
  const m = useMemo(() => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; ${UNTONE} void main(){ float h=normalize(d).y; vec3 a=vec3(0.79,0.92,0.97), b=vec3(0.26,0.60,0.95), c=vec3(0.055,0.27,0.76);
      vec3 k=mix(a,b,smoothstep(-0.02,0.30,h)); k=mix(k,c,smoothstep(0.22,0.95,h)); k=mix(k,vec3(1.0,0.93,0.80),0.5*(1.0-smoothstep(-0.05,0.12,h))); gl_FragColor=vec4(toneI(k),1.0); }`}), []);
  return <mesh material={m} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[300, 48, 32]} /></mesh>;
};
const cloudTex = (seed: number) => tex(1024, 512, (c, W, H) => {
  const r = rnd(seed), P: [number, number, number][] = []; const n = 11;
  for (let i = 0; i < n; i++) { const u = i / (n - 1), e = Math.sin(Math.PI * u), R = 46 + 78 * e * (0.7 + 0.5 * r()); P.push([110 + u * (W - 220), H - 120 - e * 70 * r() - R * 0.35, R]); }
  for (let i = 0; i < 6; i++) { const u = 0.28 + 0.44 * r(), R = 66 + 50 * r(); P.push([110 + u * (W - 220), H - 200 - 78 * r(), R]); }
  P.sort((a, b) => a[1] - b[1]);
  for (const [x, y, R] of P) { const g = c.createRadialGradient(x - R * 0.3, y - R * 0.42, R * 0.08, x, y, R); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#fffdfb'); g.addColorStop(0.82, '#eef1fb'); g.addColorStop(1, '#cdd9f3'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); }
  c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, H * 0.45, 0, H - 70); g.addColorStop(0, 'rgba(160,184,236,0)'); g.addColorStop(1, 'rgba(150,172,232,0.75)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'destination-out'; const f = c.createLinearGradient(0, H - 110, 0, H - 60); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = f; c.fillRect(0, H - 110, W, 110);
});
export const Clouds: React.FC<{t: number}> = ({t}) => {
  const T = useMemo(() => [cloudTex(3), cloudTex(8), cloudTex(14)], []), cp = useContext(CamP);
  const L: [number, number, number, number][] = [[-62, 46, -150, 74], [40, 74, -160, 96], [92, 38, -150, 66], [-100, 92, -140, 90], [-6, 30, -170, 52], [-150, 50, 10, 88], [-150, 84, 60, 100], [-150, 40, -60, 70], [-150, 34, 90, 64], [10, 118, -130, 110]];
  return <>{L.map(([x, y, z, s], i) => { const X = x + t * 0.7; return (
    <mesh key={i} position={[X, y, z]} rotation={[0, Math.atan2(cp[0] - X, cp[2] - z), 0]} scale={[s, s / 2, 1]} renderOrder={-9}><planeGeometry /><meshBasicMaterial map={T[i % 3]} transparent depthWrite={false} fog={false} color={[1.9, 1.9, 1.9]} /></mesh>); })}</>;
};

// ---------- flat figures: a card that faces the lens, drawn at the size it has on the screen ----------
export const CamP = createContext<[number, number, number]>([0, 0, 5]);
export const Lens = createContext<{pxPerRad: number; px: number}>({pxPerRad: 1700, px: 1});
type Box = {x0: number; x1: number; y0: number; y1: number}; // D units, y up
export const Card: React.FC<{pos: [number, number, number]; s: number; box: Box; draw: (c: CanvasRenderingContext2D) => void; flip?: boolean; roll?: number; shadow?: boolean; sun?: [number, number, number]; ground?: number; order?: number}> =
  ({pos, s, box, draw, flip = false, roll = 0, shadow = true, sun = [0.5, 0.7, 0.5], order = 2}) => {
  const cp = useContext(CamP), lens = useContext(Lens);
  const o = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 4;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    const m = new THREE.MeshBasicMaterial({map: t, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false, fog: false});
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${UNTONE}\nvoid main() {`).replace('#include <opaque_fragment>', 'outgoingLight=toneI(clamp(outgoingLight,0.0,1.0));\n#include <opaque_fragment>'); };
    const dm = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5, side: THREE.DoubleSide});
    const g = new THREE.PlaneGeometry(1, 1); return {cv, t, m, dm, g};
  }, []);
  useEffect(() => () => { o.t.dispose(); o.m.dispose(); o.dm.dispose(); o.g.dispose(); }, [o]);
  const d = Math.max(0.5, Math.hypot(cp[0] - pos[0], cp[1] - pos[1] - s * 2, cp[2] - pos[2])), bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const ppd = Math.min(Math.max(26, (s / d) * lens.pxPerRad * lens.px), 3000 / Math.max(bw, bh)), W = Math.ceil(bw * ppd), H = Math.ceil(bh * ppd);
  if (o.cv.width !== W || o.cv.height !== H) { o.cv.width = W; o.cv.height = H; o.t.dispose(); }
  const c = o.cv.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(ppd, 0, 0, ppd, -box.x0 * ppd, box.y1 * ppd); draw(c); o.t.needsUpdate = true;
  const q = useMemo(() => new THREE.Object3D(), []);
  q.position.set(...pos); q.up.set(0, 1, 0); q.lookAt(cp[0], cp[1], cp[2]); q.rotateZ(roll); // the card leans with the lens, pinned at its feet
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, sun2 = Math.atan2(sun[0], sun[2]);
  return (<>
    <group position={pos} quaternion={q.quaternion.clone()} scale={[s * (flip ? -1 : 1), s, s]}><mesh geometry={o.g} material={o.m} position={[cx, cy, 0]} scale={[bw, bh, 1]} renderOrder={order} /></group>
    {shadow && <group position={pos} rotation={[0, sun2, roll]} scale={[s * (flip ? -1 : 1), s, s]}><mesh geometry={o.g} position={[cx, cy, 0]} scale={[bw, bh, 1]} castShadow customDepthMaterial={o.dm}><meshBasicMaterial colorWrite={false} depthWrite={false} transparent opacity={0} side={THREE.DoubleSide} /></mesh></group>}
  </>);
};
export {useLayoutEffect};
