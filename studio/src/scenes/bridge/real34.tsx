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
  ...['stone_block_wall', 'brown_mud_rocks_01', 'river_small_rocks', 'weathered_brown_planks', 'concrete_wall_008', 'large_sandstone_blocks']
    .flatMap((k) => ['diff', 'nor_gl', 'rough'].map((m) => `ph/${k}/${k}_${m}_1k.jpg`)),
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
/** a Poly Haven texture set (round 5): colour, GL normal and roughness; rep = tiles across the face */
export const PH = (slug: string, rep: [number, number]): {map?: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture} => {
  const ok = (IM.get(`ph/${slug}/${slug}_diff_1k.jpg`)?.naturalWidth ?? 0) > 0;
  if (!ok) return {};
  const r = IM.get(`ph/${slug}/${slug}_rough_1k.jpg`)?.naturalWidth ?? 0;
  return {
    map: t34(`ph/${slug}/${slug}_diff_1k.jpg`, rep),
    normalMap: t34(`ph/${slug}/${slug}_nor_gl_1k.jpg`, rep, false),
    ...(r > 0 ? {roughnessMap: t34(`ph/${slug}/${slug}_rough_1k.jpg`, rep, false)} : {}),
  };
};
/** breaks up tiling on big surfaces: multiplies the colour by slow world-space noise (patches of greener / drier ground) */
export function macroVary(mat: THREE.MeshStandardMaterial, scale: number, lo: [number, number, number], hi: [number, number, number]) {
  const v = (c: [number, number, number]) => `vec3(${c.map((x) => x.toFixed(3)).join(',')})`;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMWP;
float mvH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float mvN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mvH(i),mvH(i+vec2(1.,0.)),f.x),mix(mvH(i+vec2(0.,1.)),mvH(i+1.),f.x),f.y);}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{vec2 q=vMWP.xz/${scale.toFixed(1)};float n=mvN(q)*0.55+mvN(q*2.3+7.)*0.3+mvN(q*5.1+3.)*0.15;diffuseColor.rgb*=mix(${v(lo)},${v(hi)},smoothstep(0.2,0.8,n));}`);
  };
  mat.customProgramCacheKey = () => `mv${scale}${lo}${hi}`;
}
