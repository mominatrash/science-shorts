import * as THREE from 'three';
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {staticFile} from 'remotion';

/*
 * ep35's real assets (Poly Haven, CC0; fetched by CI into public/ep35_tilly/ph, list in ASSETS.md) + a few ep33 scans.
 * Everything is loaded once, before the first frame (ready35); textures are cached per file + repeat so the GPU holds each once.
 */
const PH_TEX: [string, string][] = [
  ['sand_01', '2k'], ['damp_beach_sand', '2k'], ['aerial_beach_01', '1k'], ['white_stucco', '1k'], ['square_tiles', '1k'], ['patio_tiles', '1k'],
  ['wood_floor_deck', '1k'], ['clay_roof_tiles', '1k'], ['plastered_wall', '1k'], ['old_linoleum_flooring_01', '1k'],
  ['cliff_side', '1k'], ['dark_rock', '1k'], ['rock_face_03', '1k'], ['brown_mud_02', '1k'], ['gravelly_sand', '1k'],
];
const FILES: string[] = [
  ...PH_TEX.flatMap(([s, r]) => [`ep35_tilly/ph/${s}/${s}_diff_${r}.jpg`, `ep35_tilly/ph/${s}/${s}_nor_gl_${r}.jpg`, `ep35_tilly/ph/${s}/${s}_rough_${r}.jpg`]),
  'ep35_tilly/ph/qwantani_morning_puresky/qwantani_morning_puresky_tonemapped.jpg',
  'ep33_crumple/pbr/bark_brown_02_diff.jpg', 'ep33_crumple/pbr/bark_brown_02_nor_gl.jpg',
  'ep33_crumple/pbr/rough_wood_diff.jpg', 'ep33_crumple/pbr/rough_wood_nor_gl.jpg', 'ep33_crumple/pbr/rough_wood_rough.jpg',
  'ep33_crumple/pbr/white_plaster_02_diff.jpg',
];
const IM = new Map<string, HTMLImageElement>();
const loadImg = (f: string) => new Promise<void>((res) => {
  const im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = () => { IM.set(f, im); res(); }; im.onerror = () => { console.warn('ep35 missing', f); res(); };
  im.src = staticFile(f);
});
export let SKY_HDR: THREE.Texture | null = null;
export const MODELS = new Map<string, THREE.Object3D>();
const MODEL_LIST = ['vintage_radio_transceiver', 'lambis_shell', 'potted_plant_02', 'SchoolDesk_01', 'SchoolChair_01'];

export const ready35: Promise<unknown> = Promise.all([
  ...FILES.map(loadImg),
  new HDRLoader().loadAsync(staticFile('ep34_bridge/ph/kloofendal_48d_partly_cloudy_puresky/kloofendal_48d_partly_cloudy_puresky_4k.hdr'  /* Dec 15: Momin: «ضيف السما تاعتنا بحلقة الجسر» */))
    .then((tx) => { tx.mapping = THREE.EquirectangularReflectionMapping; SKY_HDR = tx; }).catch(() => null),
  ...MODEL_LIST.map((id) => new GLTFLoader().loadAsync(staticFile(`ep35_tilly/ph/${id}/${id}_1k.gltf`))
    .then((g) => { MODELS.set(id, g.scene); }).catch(() => console.warn('ep35 model missing', id))),
  // Dec 15 «حسن المكان»: ep34's real shrub for the hotel garden
  ...([['shrub_04', 'ep34_bridge/ph/shrub_04/shrub_04_1k.gltf']] as const).map(([id, f]) => new GLTFLoader().loadAsync(staticFile(f))
    .then((g) => { MODELS.set(id, g.scene); }).catch(() => console.warn('ep35 model missing', id))),
]);

const cache = new Map<string, THREE.Texture>();
export function tx(file: string, rep: [number, number] = [1, 1], srgb = true): THREE.Texture | undefined {
  const im = IM.get(file); if (!im) return undefined;
  const k = `${file}|${rep}|${srgb}`;
  let t = cache.get(k);
  if (!t) {
    t = new THREE.Texture(im);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true; cache.set(k, t);
  }
  return t;
}
/** a Poly Haven texture set as material params (diff, normal, roughness) */
export function ph(slug: string, rep: [number, number], res = '1k') {
  const b = `ep35_tilly/ph/${slug}/${slug}`;
  return {map: tx(`${b}_diff_${res}.jpg`, rep), normalMap: tx(`${b}_nor_gl_${res}.jpg`, rep, false), roughnessMap: tx(`${b}_rough_${res}.jpg`, rep, false)};
}
/** a copy of a loaded model, scaled so its widest side is `size` m and its base sits on y = 0 */
export function model(id: string, size: number): THREE.Object3D | null {
  const src = MODELS.get(id); if (!src) return null;
  const o = src.clone(true);
  const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3());
  const k = size / Math.max(sz.x, sz.y, sz.z);
  o.scale.setScalar(k); o.position.set(-(b.min.x + sz.x / 2) * k, -b.min.y * k, -(b.min.z + sz.z / 2) * k);
  const g = new THREE.Group(); g.add(o);
  o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
