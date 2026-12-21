import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {sandY, GROUND_Y, POOL} from './beach';

/*
 * ep35, 49–57 s: the tsunami. One grid of water from far out at sea to the hotel, rebuilt on the CPU each frame:
 * a front that runs in (zf), a steep foaming face, a murky body behind it that floods the sand, the wall, the deck and the pool.
 * «موجة تسونامي تضرب الشاطئ» 50.5–51.6 · «غطت الرمل اللي كانت تتمشى عليه» 52.6–54.1 · «وخربت مسبح الفندق» 54.8–55.7
 */
export const FLOOD_T0 = 48.4;
const GY = GROUND_Y, SEA_LOW = -0.28;
const FRONT: [number, number][] = [[48.4, -170], [49.3, -110], [50.3, -50], [51.0, -16], [51.6, 0], [52.3, 6], [53.6, 20], [54.4, 29], [55.2, 40], [56.2, 52], [57.0, 56.5], [58.5, 58]];
const smt = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
function envK(k: [number, number][], t: number) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) { const u = (t - k[i][0]) / (k[i + 1][0] - k[i][0]); return k[i][1] + (k[i + 1][1] - k[i][1]) * u; }
  return k[k.length - 1][1];
}
/** where the front is at x (it runs in ragged, a little ahead in places) */
export const frontZ = (t: number, x: number) => envK(FRONT, t) + 1.6 * Math.sin(x * 0.13 + 0.7) + 0.8 * Math.sin(x * 0.41 + 2.1) + 0.4 * Math.sin(x * 1.1);
/** the bottom the water runs over (the low sea left by the drawback, the sand, the deck, the pool) */
export function floodBase(x: number, z: number) {
  if (z > 30.4) {
    const P = POOL;
    if (Math.abs(x - P.x) < P.w / 2 && Math.abs(z - P.z) < P.d / 2) return GY - 0.12;
    return GY + 0.03;
  }
  return Math.max(sandY(x, z), SEA_LOW);
}
/** depth of water over the base at (x, z), time t (0 where it hasn't come yet) */
export function floodDepth(t: number, x: number, z: number) {
  if (t < FLOOD_T0) return 0;
  const u = frontZ(t, x) - z;
  if (u < 0) return 0;
  const land = smt(-20, 5, z), H = (4.2 - 2.3 * land) * (z > 30.2 ? 0.8 : 1);
  const crest = (1.9 - 1.1 * land) * Math.exp(-(((u - 1.5) / 1.4) ** 2));
  const taper = Math.exp(-Math.max(0, u - 45) / 35);
  return (H * (1 - Math.exp(-u / 2.8)) + crest) * taper;
}
/** the water's surface at (x, z), or null where it is dry */
export function floodSurface(t: number, x: number, z: number): number | null {
  const d = floodDepth(t, x, z); if (d <= 0.02) return null;
  return floodBase(x, z) + d + 0.1 * Math.sin(x * 0.7 + t * 3.1 + z * 0.5) * Math.min(1, d);
}
/** when the front reached z at x (for things it picks up) */
export function reachedAt(x: number, z: number) {
  let a = FLOOD_T0, b = 60; if (frontZ(b, x) < z) return Infinity;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (frontZ(m, x) >= z) b = m; else a = m; }
  return b;
}

// the grid: wide rows far out, dense rows on the sand and the deck
const XS: number[] = []; for (let x = -95; x <= 95.01; x += 1.25) XS.push(x);
const ZS: number[] = (() => { const o: number[] = []; for (let z = -260; z < -40; z += 4) o.push(z); for (let z = -40; z < 0; z += 1) o.push(z); for (let z = 0; z <= 59.3; z += 0.35) o.push(z); return o; })();
const SEA = new THREE.Color('#1c8098'), MURK = new THREE.Color('#62806d'), MUD = new THREE.Color('#7d7a5e'), FOAM = new THREE.Color('#f4f8f6').multiplyScalar(1.18), c = new THREE.Color();

export const Flood: React.FC<{t: number; show: boolean}> = ({t, show}) => {
  const {scene} = useThree();
  const M = useMemo(() => {
    const nx = XS.length, nz = ZS.length, geo = new THREE.BufferGeometry();
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), idx: number[] = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + nx; idx.push(a, b, a + 1, b, b + 1, a + 1); }   // wound so the face points up
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.22, metalness: 0.0, envMapIntensity: 1.1});
    const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 3;
    return {mesh, geo, pos, col, nx, nz};
  }, []);
  useLayoutEffect(() => { scene.add(M.mesh); return () => { scene.remove(M.mesh); }; }, [scene, M]);
  useLayoutEffect(() => {
    M.mesh.visible = show && t >= FLOOD_T0;
    if (!M.mesh.visible) return;
    const {pos, col, nx} = M;
    for (let j = 0; j < ZS.length; j++) {
      const zr = ZS[j];
      for (let i = 0; i < nx; i++) {
        // Momin, Dec 17: «فليكر لما تبدأ الموجة تمشي»: the front ran over fixed grid rows 1 m apart, ~1.6 m a frame, so the face and crest
        // were rebuilt from different rows each frame and jumped. Now the rows near the front follow it: every row from B behind the front
        // onwards is drawn smoothly into the last B metres (dense at the face, the same shape every frame); the last row is the foot.
        const x = XS[i], k = (j * nx + i) * 3, f = frontZ(t, x), B = 12;
        const z = zr > f - B ? f - B * Math.exp(-(zr - (f - B)) / B) : zr;
        const base = floodBase(x, z), u = f - z, d = floodDepth(t, x, z);
        let y: number;
        if (j === ZS.length - 1 && u < 0.5) y = base - 1.6;                  // the foot of the face, tucked under the ground
        else {
          y = base + d + 0.1 * Math.sin(x * 0.7 + t * 3.1 + z * 0.5) * Math.min(1, d);
          if (d < 0.3) y -= (0.3 - d) * 2.5;                                  // the thin tail far out sinks under the sea
        }
        pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
        // colour: sea blue far out, churned brown-green over the land, white foam on the face and the crest, streaks of foam behind
        const land = smt(-10, 8, z);
        c.copy(SEA).lerp(MURK, land).lerp(MUD, 0.35 * land * (0.5 + 0.5 * Math.sin(x * 0.37 + z * 0.29)));
        // foam lines lying along the front (a bore drags parallel streaks behind it), broken up along x
        const n = 0.5 + 0.5 * Math.sin(u * 1.6 + 2.0 * Math.sin(x * 0.09) + 1.3 * Math.sin(x * 0.23 + 1.1) + 0.6 * Math.sin(x * 0.61 + z * 0.2));
        const brk = 0.5 + 0.5 * Math.sin(x * 0.37 + 1.7 * Math.sin(z * 0.11) + u * 0.2);
        // the streaks only where the rows are fine enough to hold them (coarse rows far out made them pop on and off)
        const fine = z > f - B ? 1 : smt(-12, -2, z);
        const foam = Math.max(smt(4.5, 0.5, u) * (0.8 + 0.2 * brk), 0.5 * fine * smt(0.72, 0.95, n) * smt(0.25, 0.6, brk) * smt(28, 5, u));
        c.lerp(FOAM, foam);
        col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
      }
    }
    (M.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true; (M.geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    M.geo.computeVertexNormals();
  });
  return null;
};
