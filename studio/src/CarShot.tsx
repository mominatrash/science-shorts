/*
 * A still: the car photographed in car_render/ stands in the episode's world, pixel for pixel. The world's lens takes the place of the photo's lens, so the photo drops onto a
 * 3D stand-in of the same car: the stand-in gives the shadow on the street and says who is in front, inside or behind. Four passes, joined by car_render/compose.py.
 */
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import React, {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {AbsoluteFill, Composition, continueRender, delayRender, registerRoot, staticFile} from 'remotion';
import * as THREE from 'three';
import {Lights} from './MolassesScene';
import {CamP, Card, Clouds, Lens, LookPost, Sky} from './scenes/molasses/look';
import {Bunting, Ground, R, StreetProps, Tank} from './scenes/molasses/set';
import {drawArmOver, drawToon} from './scenes/molasses/toon';
import {at, CAR, CAST, RY, S} from './carCast';

type V3 = [number, number, number];
type Pass = 'world' | 'bare' | 'car' | 'glass'; // the street with the stand-in · the same with only its shadow (no ink round the car) · where the photo goes · where one looks through its glass
type Part = {k: string; g: THREE.BufferGeometry};

// ---------- the car ----------
const loadCar = async (): Promise<Part[]> => {
  const [h, b] = await Promise.all([fetch(staticFile('car.json')).then((r) => r.json()), fetch(staticFile('car.bin')).then((r) => r.arrayBuffer())]);
  return (h as {k: string; nv: number; ni: number; p: number; n: number; u: number; i: number}[]).map((e) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, e.p, e.nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, e.n, e.nv * 3), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, e.i, e.ni), 1)); return {k: e.k, g}; });
};
const paints = () => {
  const P = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({side: THREE.DoubleSide, roughness: 0.6, ...o}), chrome = {metalness: 1, roughness: 0.12};
  return {
    paint: P({color: '#bb0610', roughness: 0.42, metalness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03}), black: P({color: '#2a2230', roughness: 0.5}), under: P({color: '#241c28', roughness: 0.8}), grill: P({color: '#3a3240', roughness: 0.6}),
    metal: P({color: '#c3c9d6', ...chrome, roughness: 0.3}), chrome: P({color: '#eef2f8', ...chrome}), rim: P({color: '#dfe4ee', metalness: 0.85, roughness: 0.25}), lip: P({color: '#f2f5fa', ...chrome}), rotor: P({color: '#9aa0ae', metalness: 0.7, roughness: 0.4}), hat: P({color: '#3a3442'}), nut: P({color: '#b8becb', ...chrome}),
    cal: P({color: '#ffc21f', roughness: 0.35, clearcoat: 1}), yellow: P({color: '#ffc81f', roughness: 0.35, clearcoat: 1}), ink: P({color: '#1c1418'}), rubber: P({color: '#37303c', roughness: 0.72}),
    leather: P({color: '#c9793a', roughness: 0.55}), leatherB: P({color: '#352b36', roughness: 0.6}), carpet: P({color: '#241c28'}), carbon: P({color: '#2c2632', roughness: 0.3, clearcoat: 1}), blue: P({color: '#2f6fbf'}),
    tail: P({color: '#c8101c', roughness: 0.15, clearcoat: 1}), proj: P({color: '#ffffff', emissive: '#fff3d0', emissiveIntensity: 1.5}), led: P({color: '#ffffff', emissive: '#fff8e6', emissiveIntensity: 0.9}),
    glass: P({color: '#bfe4ee', transparent: true, opacity: 0.2, roughness: 0.02, metalness: 0, depthWrite: false, specularIntensity: 1, envMapIntensity: 1}),
  } as Record<string, THREE.MeshPhysicalMaterial>;
};
/** the street as the car sees it, taken once from its middle, becomes the reflection in its lacquer, chrome and glass */
const Car: React.FC<{parts: Part[]; bare?: boolean}> = ({parts, bare}) => {
  const {gl, scene} = useThree(), M = useMemo(paints, []), ref = React.useRef<THREE.Group>(null);
  useEffect(() => {
    const rt = new THREE.WebGLCubeRenderTarget(1024, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter}), cc = new THREE.CubeCamera(0.3, 400, rt); cc.position.set(CAR[0], 1.0, CAR[2]);
    const g = ref.current!, off: THREE.Object3D[] = []; g.visible = false; scene.traverse((o) => { if (o.userData.card && o.visible) { off.push(o); o.visible = false; } }); scene.updateMatrixWorld(true); cc.update(gl, scene); g.visible = true; off.forEach((o) => (o.visible = true));
    const pm = new THREE.PMREMGenerator(gl), e = pm.fromCubemap(rt.texture).texture; for (const k in M) { M[k].envMap = e; M[k].envMapIntensity = k === 'glass' ? 1.1 : /chrome|lip|rim|metal|nut/.test(k) ? 1.15 : k === 'paint' ? 1.45 : 1; M[k].colorWrite = M[k].depthWrite = !bare; M[k].needsUpdate = true; }
  }, [gl, scene, M, bare]);
  return <group ref={ref} position={CAR} rotation={[0, RY, 0]}>{parts.map((p) => <mesh key={p.k} geometry={p.g} material={M[p.k]} castShadow={p.k !== 'glass'} receiveShadow={p.k !== 'glass'} renderOrder={p.k === 'glass' ? 7 : 0} />)}</group>;
};

// ---------- the photo's lens: same place, same direction; SCALE = photo pixels to picture pixels (3840 wide to 2160), its centre lands at AIM ----------
const SCALE = 0.56, AIM: [number, number] = [530, 1239], FOC = ((SCALE / 2) * 1080) / Math.tan((8.6 * Math.PI) / 180), FOV = (Math.atan(960 / FOC) * 360) / Math.PI;
const EYE = at(-5.1, 0.8 - CAR[1], -7.4), LOOK = at(0.07, 0.51 - CAR[1], -0.09);

// ---------- the cast ----------
const Cast: React.FC = () => <>{CAST.map((a, i) => <group key={i} userData={{card: true}}><Card pos={a.p} s={S * (a.s ?? 1)} flip={a.flip} order={a.order ?? 5} shadow={a.shadow} box={{x0: -1.8, x1: 1.8, y0: a.y0 ?? -0.3, y1: 4.2}} draw={(c) => { drawToon(c, a.w, a.pose, a.face, a.held ?? []); if (a.over) drawArmOver(c, a.w, a.pose, a.over, a.held ?? []); }} /></group>)}</>;

// ---------- the shot ----------
const Rig: React.FC = () => { const {camera} = useThree(); useLayoutEffect(() => { const c = camera as THREE.PerspectiveCamera; c.near = 0.15; c.far = 420; c.position.set(...EYE); c.up.set(0, 1, 0); c.lookAt(...LOOK); c.fov = FOV; c.aspect = 1080 / 1920; c.setViewOffset(1080, 1920, 540 - AIM[0], 960 - AIM[1], 1080, 1920); c.updateMatrixWorld(); }); return null; };
const still = (_i: number, _j: number, th: number, y: number) => ({p: new THREE.Vector3(Math.sin(th) * R, y, Math.cos(th) * R), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), th)});
const LENS = {pxPerRad: FOC, px: 1.25};
const World: React.FC<{px: number; parts: Part[]; bare: boolean}> = ({px, parts, bare}) => {
  const lens = useMemo(() => ({...LENS, px: px * 1.25}), [px]);
  return (<CamP.Provider value={EYE}><Lens.Provider value={lens}>
    <Rig /><Lights t={0} box={{half: 15, c: [CAR[0], 2, CAR[2] - 3], sun: [-0.16, 0.76, 0.6]}} /><Sky /><Clouds t={0} /><Ground /><Bunting t={0.4} /><Tank at={still} open={false} /><StreetProps t={0} front={-99} ride={() => [0, 0, 0]} />
    <Cast /><Car parts={parts.filter((p) => p.k !== 'glass')} bare={bare} /><LookPost px={1.25 * px} />
  </Lens.Provider></CamP.Provider>);
};
/** black street, black people; white where the photo of the car (or its glass) is what one sees. */
const Mask: React.FC<{px: number; parts: Part[]; glass: boolean}> = ({px, parts, glass}) => {
  const lens = useMemo(() => ({...LENS, px: px * 1.25}), [px]), {scene, gl, camera} = useThree(), [hold] = useState(() => delayRender('mask'));
  useEffect(() => { const id = requestAnimationFrame(() => requestAnimationFrame(() => {
    scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m?.map) m.color.set('#000000'); }); scene.background = new THREE.Color('#000000'); gl.render(scene, camera); continueRender(hold); })); return () => cancelAnimationFrame(id); }, [scene, gl, camera, hold]);
  return (<CamP.Provider value={EYE}><Lens.Provider value={lens}><Rig /><Cast />
    <group position={CAR} rotation={[0, RY, 0]}>{parts.filter((p) => glass || p.k !== 'glass').map((p) => <mesh key={p.k} geometry={p.g}><meshBasicMaterial color={glass === (p.k === 'glass') ? '#ffffff' : '#000000'} side={THREE.DoubleSide} toneMapped={false} /></mesh>)}</group>
  </Lens.Provider></CamP.Provider>);
};
export const CarShot: React.FC<{pass: Pass; ss: number}> = ({pass, ss}) => {
  const [parts, setParts] = useState<Part[] | null>(null), [hold] = useState(() => delayRender('car and font'));
  useEffect(() => { const f = new FontFace('Cairo', `url(${staticFile('fonts/Cairo-Google.ttf')})`, {weight: '200 1000'}); Promise.all([f.load(), loadCar()]).then(([face, p]) => { document.fonts.add(face); setParts(p); continueRender(hold); }); }, [hold]);
  if (!parts) return null; const px = window.devicePixelRatio * ss, world = pass === 'world' || pass === 'bare';
  return (<AbsoluteFill style={{backgroundColor: world ? '#8cc8ee' : '#000'}}>
    <ThreeCanvas width={1080} height={1920} dpr={px} shadows={world ? 'soft' : false} flat={!world} gl={{antialias: !world, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 2, 12]}}>{world ? <World px={px} parts={parts} bare={pass === 'bare'} /> : <Mask px={px} parts={parts} glass={pass === 'glass'} />}</ThreeCanvas>
  </AbsoluteFill>);
};
/** the caption on its own, over nothing */
export const Title: React.FC<{text: string}> = ({text}) => {
  const [ok, setOk] = useState(false), [hold] = useState(() => delayRender('font')); useEffect(() => { new FontFace('Cairo', `url(${staticFile('fonts/Cairo-Google.ttf')})`, {weight: '200 1000'}).load().then((f) => { document.fonts.add(f); setOk(true); continueRender(hold); }); }, [hold]); if (!ok) return null;
  const tx = {x: 540, y: 1562, textAnchor: 'middle' as const, direction: 'rtl' as const, fontFamily: 'Cairo', fontWeight: 900, fontSize: 68};
  return <svg width={1080} height={1920} style={{position: 'absolute', filter: 'drop-shadow(0 6px 6px rgba(0,0,0,0.45))'}}><text {...tx} fill="#000" stroke="#000" strokeWidth={16} strokeLinejoin="round">{text}</text><text {...tx} fill="#fff">{text}</text></svg>;
};
registerRoot(() => <>
  <Composition id="CarShot" component={CarShot} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{pass: 'world' as Pass, ss: 1}} />
  <Composition id="Title" component={Title} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{text: 'وش هذا؟!'}} />
</>);
