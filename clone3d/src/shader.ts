import * as THREE from 'three';

// Shared uniforms driven by the timeline every frame.
export const U = {
  uCenter: { value: new THREE.Vector2(0, 0) },
  uDrainR: { value: -10 },
  uPaintR: { value: -10 },
  uHoleR: { value: -10 },
  uBuildR: { value: 1e5 },
  uHeroY: { value: 100 },
  uHeroClayDir: { value: 1 },
  uSoldClay: { value: 0 },
  uTime: { value: 0 },
  uWind: { value: 1 },
  uHero: { value: new THREE.Vector3(0, 0, 0) },
};

// group: 0 = environment, 1 = hero, 2 = soldiers, 3 = env without dissolve
export type Grp = 0 | 1 | 2 | 3;

const header = /* glsl */ `
uniform vec3 uHero; uniform vec2 uCenter; uniform float uDrainR, uPaintR, uHoleR, uBuildR, uHeroY, uHeroClayDir, uSoldClay, uTime;
varying vec3 vWPos;
float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
`;

export function patch(mat: THREE.Material, grp: Grp, opts: { sway?: number } = {}) {
  const m = mat as THREE.MeshStandardMaterial;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.defines = { ...(sh.defines || {}), GRP: grp, SWAY: opts.sway ? 1 : 0 };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + header)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #if SWAY == 1
          vec4 ip0 = vec4(0.,0.,0.,1.);
          #ifdef USE_INSTANCING
            ip0 = instanceMatrix * ip0;
          #else
            ip0 = modelMatrix * ip0;
          #endif
          float sw = position.y * ${(opts.sway ?? 0).toFixed(3)};
          transformed.x += sin(uTime*2.3 + ip0.x*0.7 + ip0.z*0.5) * sw;
          transformed.z += cos(uTime*1.9 + ip0.z*0.6) * sw * 0.5;
          #ifdef USE_INSTANCING
            // grass parts around the hero (instanced blades only: never shear whole trees)
            vec2 dh = ip0.xz - uHero.xz;
            float fall = exp(-dot(dh, dh) / 0.18);
            transformed.xz += normalize(dh + 1e-4) * position.y * fall * 0.9;
            transformed.y -= position.y * fall * 0.35;
          #endif
        #endif`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        #ifdef USE_INSTANCING
          vWPos = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;
        #else
          vWPos = (modelMatrix * vec4(transformed,1.0)).xyz;
        #endif`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + header)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float dC = length(vWPos.xz - uCenter);
        float clay = 0.0;
        float lum = dot(diffuseColor.rgb, vec3(0.299,0.587,0.114));
        vec3 clayCol = mix(vec3(lum), vec3(0.42,0.43,0.46), 0.84);
        #if defined(USE_INSTANCING) && SWAY == 1
          clayCol *= 1.45; // clay grass reads pale like the reference, not a dark stubble field
        #endif
        #if GRP == 0 || GRP == 3
          float drain = 1.0 - smoothstep(uDrainR-2.0, uDrainR, dC);
          float paint = 1.0 - smoothstep(uPaintR-2.5, uPaintR, dC);
          clay = drain * (1.0 - paint);
        #endif
        #if GRP == 2
          float drain2 = 1.0 - smoothstep(uDrainR-2.0, uDrainR, dC);
          clay = drain2 * uSoldClay;
          clayCol = vec3(pow(lum,1.05))*0.9 + 0.035;
        #endif
        #if GRP == 1
          clay = smoothstep(uHeroY-0.04, uHeroY+0.04, vWPos.y);
          clayCol = vec3(pow(lum,1.1))*0.88 + 0.03;
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, clayCol, clay);
        #if GRP == 0 || GRP == 2
          vec3 cell = floor(vWPos * 1.4);
          float nz = h3(cell);
          float dd = dC + (nz - 0.5) * 5.0;
          if (dd < uHoleR || dd > uBuildR) discard;
          float edge = 1.0 - smoothstep(0.0, 0.9, min(abs(dd-uHoleR), abs(dd-uBuildR)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95,0.9,0.75), edge*0.8);
        #endif
        `
      );
  };
  m.customProgramCacheKey = () => `g${grp}s${opts.sway ?? 0}`;
  return m;
}

export function std(color: THREE.ColorRepresentation, grp: Grp = 0, o: Partial<THREE.MeshStandardMaterialParameters> = {}, sway = 0) {
  return patch(new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o }), grp, { sway });
}

// Inverted-hull outline material
export function outlineMat(thick = 0.012, color = '#1a1716') {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\n transformed += normalize(normal) * ${thick.toFixed(4)};`
    );
  };
  m.customProgramCacheKey = () => 'ol' + thick;
  return m;
}

const texCache = new Map<string, THREE.Texture>();
export function canvasTex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  if (texCache.has(key)) return texCache.get(key)!;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  texCache.set(key, t);
  return t;
}

// deterministic random
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
