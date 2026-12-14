import * as THREE from 'three';
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js';
import {staticFile} from 'remotion';

/*
 * Ep34's own real assets, all CC0 (list in public/ep34_bridge/ASSETS.md):
 *  - Poly Haven kloofendal_48d_partly_cloudy_puresky: the real sky photo (background + light + reflections)
 *  - ambientCG Grass004: scanned lawn colour / normal / roughness
 *  - Poly Haven cobblestone_floor_01: the 1831 road
 * Everything loads before the first frame (ready34), then textures are made synchronously with t34().
 */
const IM = new Map<string, HTMLImageElement>();
const FILES = [
  'acg/Grass004/Grass004_2K-JPG_Color.jpg', 'acg/Grass004/Grass004_2K-JPG_NormalGL.jpg', 'acg/Grass004/Grass004_2K-JPG_Roughness.jpg',
  'ph/cobblestone_floor_01/cobblestone_floor_01_diff_1k.jpg', 'ph/cobblestone_floor_01/cobblestone_floor_01_nor_gl_1k.jpg', 'ph/cobblestone_floor_01/cobblestone_floor_01_rough_1k.jpg',
];
const loadImg = (f: string) => new Promise<void>((res) => {
  const im = new Image(); im.onload = () => res(); im.onerror = () => res(); im.src = staticFile(`ep34_bridge/${f}`); IM.set(f, im);
});
export let SKY_HDR: THREE.DataTexture | null = null;
export const ready34: Promise<unknown> = Promise.all([
  ...FILES.map(loadImg),
  new HDRLoader().loadAsync(staticFile('ep34_bridge/ph/kloofendal_48d_partly_cloudy_puresky/kloofendal_48d_partly_cloudy_puresky_4k.hdr'))
    .then((tx) => { tx.mapping = THREE.EquirectangularReflectionMapping; SKY_HDR = tx; }).catch(() => null),
]);

const cache = new Map<string, THREE.Texture>();
export function t34(file: string, rep: [number, number], srgb = true): THREE.Texture {
  const k = `${file}|${rep}|${srgb}`;
  let t = cache.get(k);
  if (!t) {
    t = new THREE.Texture(IM.get(file));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    cache.set(k, t);
  }
  return t;
}
export const GRASS = (rep: [number, number]) => ({
  map: t34('acg/Grass004/Grass004_2K-JPG_Color.jpg', rep),
  normalMap: t34('acg/Grass004/Grass004_2K-JPG_NormalGL.jpg', rep, false),
  roughnessMap: t34('acg/Grass004/Grass004_2K-JPG_Roughness.jpg', rep, false),
});
export const COBBLE = (rep: [number, number]) => ({
  map: t34('ph/cobblestone_floor_01/cobblestone_floor_01_diff_1k.jpg', rep),
  normalMap: t34('ph/cobblestone_floor_01/cobblestone_floor_01_nor_gl_1k.jpg', rep, false),
  roughnessMap: t34('ph/cobblestone_floor_01/cobblestone_floor_01_rough_1k.jpg', rep, false),
});
