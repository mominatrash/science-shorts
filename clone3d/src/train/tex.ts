import * as THREE from 'three';
import { asset } from '../Clone';

// Poly Haven CC0 PBR sets (diffuse + normal(GL) + roughness), preloaded before the canvas mounts
export type PBR = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture };
const SETS = ['gravel_floor', 'sand_01', 'gravel_floor_02', 'rough_wood', 'concrete_floor_worn_001'] as const;
export type SetName = (typeof SETS)[number];
export const TEX: Partial<Record<SetName, PBR>> & { env?: THREE.Texture } = {};

let pending: Promise<void> | null = null;
export function loadTrainTex(): Promise<void> {
  if (pending) return pending;
  const L = new THREE.TextureLoader();
  const one = (f: string, srgb: boolean) =>
    L.loadAsync(asset('train/' + f)).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
  pending = Promise.all([
    ...SETS.map((s) =>
      Promise.all([one(s + '_diff.jpg', true), one(s + '_nor_gl.jpg', false), one(s + '_rough.jpg', false)]).then(([map, normalMap, roughnessMap]) => {
        TEX[s] = { map, normalMap, roughnessMap };
      }),
    ),
    L.loadAsync(asset('train/dresden_env.jpg')).then((e) => {
      e.mapping = THREE.EquirectangularReflectionMapping;
      e.colorSpace = THREE.SRGBColorSpace;
      TEX.env = e;
    }),
  ]).then(() => undefined);
  return pending;
}

// a material from a PBR set; each use gets its own texture clones so repeats can differ
export function pbr(name: SetName, rep: [number, number], o: Partial<THREE.MeshStandardMaterialParameters> & { normalScale?: number; rot?: number } = {}) {
  const s = TEX[name]!;
  const cl = (t: THREE.Texture) => {
    const c = t.clone();
    c.repeat.set(rep[0], rep[1]);
    if (o.rot) { c.rotation = o.rot; c.center.set(0.5, 0.5); }
    c.needsUpdate = true;
    return c;
  };
  const { normalScale = 1, rot, ...rest } = o;
  const m = new THREE.MeshStandardMaterial({
    map: cl(s.map), normalMap: cl(s.normalMap), roughnessMap: cl(s.roughnessMap),
    normalScale: new THREE.Vector2(normalScale, normalScale), envMap: TEX.env, envMapIntensity: 0.6, ...rest,
  });
  return m;
}
