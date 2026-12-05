import * as THREE from 'three';
import { staticFile } from 'remotion';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { std, patch, Grp } from '../shader';

// Real CC0 PBR textures (Poly Haven) and scanned props, loaded once and shared.
// Every load registers a promise; the composition holds its first frame until all of them have settled.
const assetUrl = (p: string) => {
  const base = typeof window !== 'undefined' ? (window as any).__assetBase : undefined;
  return base ? base + p : staticFile(p);
};
const pend: Promise<unknown>[] = [];
const files = new Map<string, { tex: THREE.Texture; users: THREE.Texture[]; loaded: boolean }>();
const loader = typeof document !== 'undefined' ? new THREE.TextureLoader() : null;

function base(file: string, srgb: boolean) {
  let e = files.get(file);
  if (!e) {
    const tex = new THREE.Texture();
    e = { tex, users: [], loaded: false };
    files.set(file, e);
    const ent = e;
    if (loader) pend.push(new Promise<void>((res) => {
      loader.load(assetUrl('pbr/' + file), (t) => {
        ent.tex.image = t.image; ent.loaded = true;
        for (const u of ent.users) { u.image = t.image; u.needsUpdate = true; }
        res();
      }, undefined, () => res());
    }));
  }
  return e;
}
// start loading files at module import time so the first frame waits for them
export function need(list: string[]) { for (const f of list) base(f, false); }
// a texture for one use (own repeat/rotation), sharing the decoded image
const texCache = new Map<string, THREE.Texture>();
export function ptex(file: string, srgb: boolean, rep: [number, number] = [1, 1], rot = 0) {
  // identical uses share ONE texture object: every THREE.Texture is its own GPU upload (+mips),
  // and duplicates per tree/booth were enough to get the page killed on iPhone
  const key = `${file}|${rep[0]}|${rep[1]}|${rot}|${srgb}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const e = base(file, srgb);
  const t = new THREE.Texture();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 16;
  t.repeat.set(rep[0], rep[1]);
  if (rot) { t.rotation = rot; t.center.set(0.5, 0.5); }
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  e.users.push(t);
  if (e.loaded) { t.image = e.tex.image; t.needsUpdate = true; }
  texCache.set(key, t);
  return t;
}
export type PbrOpts = Partial<THREE.MeshStandardMaterialParameters> & { rot?: number; nScale?: number; grp?: Grp; sway?: number; roughMap?: boolean };
// a patched (clay/dissolve-aware) standard material from a Poly Haven set
const matCache = new Map<string, THREE.Material>();
export function pbrMat(set: string, rep: [number, number], o: PbrOpts = {}) {
  const mkey = set + JSON.stringify(rep) + JSON.stringify(o);
  const hit = matCache.get(mkey);
  if (hit) return hit as THREE.MeshStandardMaterial;
  const { rot = 0, nScale = 1, grp = 0, sway = 0, roughMap = false, ...rest } = o;
  const m = std('#ffffff', grp, {
    map: ptex(set + '_diff.jpg', true, rep, rot),
    normalMap: ptex(set + '_nor_gl.jpg', false, rep, rot),
    // roughness maps cost a third of the GPU memory for little visible gain at this distance: opt-in only
    ...(roughMap ? { roughnessMap: ptex(set + '_rough.jpg', false, rep, rot), roughness: 1 } : { roughness: 0.85 }),
    normalScale: new THREE.Vector2(nScale, nScale),
    ...rest,
  }, sway);
  matCache.set(mkey, m);
  return m;
}

// scanned props (glTF + textures), normalised and patched for the scene's shader effects
const models = new Map<string, THREE.Object3D>();
export function loadModel(id: string, opts: { tint?: string; rough?: number } = {}) {
  if (models.has(id) || typeof document === 'undefined') return;
  const p = new GLTFLoader().loadAsync(assetUrl(`models/${id}.json`)).then((g) => {
    g.scene.traverse((o: any) => {
      if (!o.isMesh) return;
      const old = o.material as THREE.MeshStandardMaterial;
      const m = new THREE.MeshStandardMaterial({
        map: old.map, normalMap: old.normalMap, roughnessMap: old.roughnessMap, aoMap: old.aoMap, metalnessMap: old.metalnessMap,
        roughness: opts.rough ?? old.roughness, metalness: old.metalness, alphaTest: old.alphaTest || (old.transparent ? 0.5 : 0),
        transparent: false, side: old.side, color: opts.tint ? new THREE.Color(opts.tint) : old.color,
      });
      if (old.alphaMap) m.alphaMap = old.alphaMap;
      if (m.map && (old.alphaTest > 0 || old.transparent)) m.alphaTest = 0.5;
      o.material = patch(m, 0);
      o.castShadow = true; o.receiveShadow = true;
    });
    models.set(id, g.scene);
  }).catch((e) => { (window as any).__pbrErr = id + ': ' + String(e && e.message || e); });
  pend.push(p);
}
// an instance of a loaded model (shares geometry + materials)
export function modelInstance(id: string) {
  const m = models.get(id);
  return m ? m.clone(true) : null;
}
// sky photo used as soft image-based light for the whole scene
let envTex: THREE.Texture | null = null;
if (loader) pend.push(new Promise<void>((res) => loader.load(assetUrl('spruit_env.jpg'), (t) => {
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; envTex = t; res();
}, undefined, () => res())));
export const skyEnv = () => envTex;
export const pbrPending = () => Promise.all(pend.slice());
