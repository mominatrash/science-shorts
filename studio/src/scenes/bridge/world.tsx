import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {Ropes, ropeMat} from '../../kit34/rope';
import {Builder} from '../../kit34/builder';
import {useThree} from '@react-three/fiber';
import {tex, canvasTex} from '../crumple/office';
import {paintTex, speckle, rnd} from '../crumple/pbr';
import {GrassField, Instanced, Patch, TreeSpot, Trees, scatter} from './nature';
import {Ink} from '../crumple/ink';
import {waterNormalTex} from '../../three/common';
import {COBBLE, GRASS, PH, SKY_HDR, macroVary} from './real34';
import {clamp, lerp} from '../../lib/anim';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {WORLD} from './horizon34';
import {paintedWood} from '../../kit34/painted_wood';
import {BRAND, brandPlate, antiTile, paintedGirder, paintedStone, standSign, wallSigns, flowersIn, kitHouse, kitTowers, Smoke, Wildflowers} from './kitworld34';

/*
 * Ep34 world: one river along x, crossed twice.
 *  - 1831 (x near 0): dirt road from the barracks (north bank, z > 0) onto an iron chain bridge over the river,
 *    a tree with a swing on the north bank. Deck top y = 0, spans z -16..16. Water at y = -1, river bed y = -1.6.
 *  - today (x near MX): a stone-banked city and a slim steel footbridge, deck top y = MDECK, spans z -17..17.
 * Every surface carries a real scanned photo or scanned relief (Poly Haven CC0, the ep33 set).
 */
export type V3 = [number, number, number];
export const WY = -1.0; // water surface
export const BED = -1.6; // river bed
export const HALF = 16; // old deck half length
export const DECK_W = 4.4;
export const TOWER_Z = 16.7, TOWER_X = 2.75, TOWER_H = 7.6;
export const CHAIN_TOP = TOWER_H - 0.7;
export const MX = 300; // the modern bridge, downstream
export const MHALF = 17;
export const MDECK = 0.6;
// south-east tower: the side the camera stays on for the whole fall. The pin sits in a clevis bolted to the tower's lit north face,
// in the open, so it reads at once: the chain ends on it
export const BOLT: V3 = [TOWER_X, CHAIN_TOP, -TOWER_Z + 0.85];

/** ground height across the river (banks at 0, slope from |z| 12 to 15.5 down to the bed) */
export const groundY = (z: number) => {
  const a = Math.abs(z);
  return a < 12 ? BED : a < 15.5 ? lerp(BED, 0, (a - 12) / 3.5) : 0;
};

// ---------------- the old bridge's motion ----------------
/** deck state: A = bounce depth (m), osc = 0..1 footfall rhythm, drop = 0..1 the south end falling into the river */
export type OldDeck = {A: number; osc: number; drop: number};
const DROP_END = -1.5; // the south end comes to rest on the river bed
/** deck top height at z (first bending mode: deepest in the middle) */
export function oldDeckY(z: number, d: OldDeck) {
  const u = clamp((z + HALF) / (2 * HALF));
  const bounce = -d.A * Math.sin(Math.PI * u) * d.osc * (1 - d.drop);
  // after the bolt goes: the deck hinges on its north end and the south end swings down onto the bed
  const fall = d.drop * DROP_END * (1 - u);
  return bounce + fall;
}
/** slope of the deck (radians, + = rises toward +z), for tilting segments */
const oldDeckSlope = (z: number, d: OldDeck) => Math.atan2(oldDeckY(z + 0.05, d) - oldDeckY(z - 0.05, d), 0.1);

/** modern deck: lateral sway S (m) at the middle, phase ph (radians) */
export type NewDeck = {S: number; ph: number; closed: number; dampers: number};
export const newDeckX = (z: number, d: NewDeck) => d.S * Math.sin(Math.PI * clamp((z + MHALF) / (2 * MHALF))) * Math.sin(d.ph);
export const newDeckY = (z: number) => {
  const a = Math.abs(z);
  return a < MHALF ? MDECK : a < MHALF + 2.5 ? lerp(MDECK, 0, (a - MHALF) / 2.5) : 0;
};

// ---------------- materials ----------------
function useGround() {
  return useMemo(() => {
    // real scanned lawn (ambientCG Grass004), one tile ~2.5 m
    const grass = new THREE.MeshStandardMaterial({...GRASS([304, 104]), normalScale: new THREE.Vector2(1.1, 1.1), roughness: 1, color: '#cde2ae'});
    // patches of lusher and drier lawn over tens of metres, so the far fields don't show one tile repeating
    macroVary(grass, 18, [0.78, 0.8, 0.6], [1.06, 1.1, 0.98]);
    if (WORLD.kit) antiTile(grass); // kit pass: no tile repeating from far away
    // far hills: the same lawn, bigger tiles
    const hill = new THREE.MeshStandardMaterial({...GRASS([40, 20]), roughness: 1, color: '#6a8452'}); // greener: the far hills read sand-white in the sun
    macroVary(hill, 40, [0.72, 0.78, 0.62], [1.05, 1.08, 0.95]);
    if (WORLD.kit) antiTile(hill);
    // the 1831 road: real cobbles (Poly Haven cobblestone_floor_01), ~2.2 m a tile
    const cobble = new THREE.MeshStandardMaterial({...COBBLE([2.5, 13]), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 1, color: '#e9dfcf'});
    const dirt = new THREE.MeshStandardMaterial({map: tex('concrete_floor_worn_001_diff.jpg', [3, 14]), normalMap: tex('gravel_floor_02_nor_gl.jpg', [4, 18], false), normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: tex('concrete_floor_worn_001_rough.jpg', [3, 14], false), color: '#c9a77e', roughness: 1});
    const mudPH = PH('brown_mud_rocks_01', [190, 1.3]);
    const mud = mudPH.map ? new THREE.MeshStandardMaterial({...mudPH, normalScale: new THREE.Vector2(1.4, 1.4), color: '#cbbba0', roughness: 1})
      : new THREE.MeshStandardMaterial({map: tex('concrete_floor_worn_001_diff.jpg', [60, 3]), normalMap: tex('gravel_floor_02_nor_gl.jpg', [90, 4], false), normalScale: new THREE.Vector2(1.3, 1.3), color: '#8a7458', roughness: 0.95});
    macroVary(mud, 9, [0.7, 0.74, 0.62], [1.08, 1.04, 0.98]);
    const bedPH = PH('river_small_rocks', [250, 8]);
    const bed = bedPH.map ? new THREE.MeshStandardMaterial({...bedPH, color: '#8f8a76', roughness: 1})
      : new THREE.MeshStandardMaterial({map: tex('concrete_floor_worn_001_diff.jpg', [50, 5]), normalMap: tex('gravel_floor_02_nor_gl.jpg', [80, 8], false), color: '#5e5040', roughness: 1});
    const stone = new THREE.MeshStandardMaterial({map: tex('concrete_pavement_diff.jpg', [1, 3]), normalMap: tex('concrete_pavement_nor_gl.jpg', [1, 3], false),
      roughnessMap: tex('concrete_pavement_rough.jpg', [1, 3], false), color: '#e8d3ad', roughness: 1});
    const brick = new THREE.MeshStandardMaterial({map: tex('red_brick_diff.jpg', [4, 2]), normalMap: tex('red_brick_nor_gl.jpg', [4, 2], false), roughnessMap: tex('red_brick_rough.jpg', [4, 2], false), roughness: 1});
    const slate = new THREE.MeshStandardMaterial({map: tex('metal_plate_diff.jpg', [3, 2]), normalMap: tex('metal_plate_nor_gl.jpg', [3, 2], false), color: '#5d6573', roughness: 0.75, metalness: 0.15});
    const planks = new THREE.MeshStandardMaterial({map: tex('weathered_planks_diff.jpg', [1.4, 9]), normalMap: tex('weathered_planks_nor_gl.jpg', [1.4, 9], false), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.92, color: '#d9c7ad'});
    const iron = new THREE.MeshStandardMaterial({map: tex('rust_coarse_01_diff.jpg', [14, 1]), normalMap: tex('rust_coarse_01_nor_gl.jpg', [14, 1], false), color: '#d2a084', roughness: 0.85, metalness: 0.05, emissive: new THREE.Color('#3a2018'), emissiveIntensity: 1}); // painted iron; the warm emissive keeps its shade coloured, never black
    const chain = new THREE.MeshStandardMaterial({map: tex('rust_coarse_01_diff.jpg', [30, 1]), normalMap: tex('rust_coarse_01_nor_gl.jpg', [30, 1], false), color: '#9c8a80', roughness: 0.62, metalness: 0.2, emissive: new THREE.Color('#2a1c18'), emissiveIntensity: 1});
    const steel = new THREE.MeshStandardMaterial({map: tex('metal_plate_diff.jpg', [8, 1]), normalMap: tex('metal_plate_nor_gl.jpg', [8, 1], false), roughnessMap: tex('metal_plate_rough.jpg', [8, 1], false), color: '#d6dbe0', metalness: 0.45, roughness: 0.4, emissive: new THREE.Color('#1c2632'), emissiveIntensity: 1});
    const alu = new THREE.MeshStandardMaterial({map: tex('metal_plate_diff.jpg', [5, 40]), normalMap: tex('metal_plate_nor_gl.jpg', [5, 40], false), normalScale: new THREE.Vector2(0.45, 0.45), roughnessMap: tex('metal_plate_rough.jpg', [5, 40], false), color: '#e9ecef', metalness: 0.15, roughness: 0.55, emissive: new THREE.Color('#1e2834'), emissiveIntensity: 1});
    const pave = new THREE.MeshStandardMaterial({map: tex('concrete_pavement_diff.jpg', [40, 6]), normalMap: tex('concrete_pavement_nor_gl.jpg', [40, 6], false), roughnessMap: tex('concrete_pavement_rough.jpg', [40, 6], false), roughness: 1});
    const wall = new THREE.MeshStandardMaterial({map: tex('concrete_pavement_diff.jpg', [60, 1]), normalMap: tex('concrete_pavement_nor_gl.jpg', [60, 1], false), color: '#d8cbb4', roughness: 1});
    const blk = (rep: [number, number]) => {
      const p = PH('large_sandstone_blocks', rep);
      return p.map ? new THREE.MeshStandardMaterial({...p, color: '#f4ede2', roughness: 1}) : stone;
    };
    // one tile of the photo is ~2.4 m of wall (blocks ~0.6 x 0.35 m)
    const towerSt = blk([0.4, 3.2]), capSt = blk([0.5, 0.1]), beamSt = blk([2.7, 0.3]), abutSt = blk([2.8, 0.7]), anchorSt = blk([0.5, 0.3]);
    return {grass, hill, cobble, dirt, mud, bed, stone, brick, slate, planks, iron, chain, steel, alu, pave, wall, towerSt, capSt, beamSt, abutSt, anchorSt};
  }, []);
}
export type Mats = ReturnType<typeof useGround>;

/** the real sky photo (Poly Haven kloofendal puresky, CC0) as the background and as the light and reflections;
 *  long fog in the photo's horizon colour so the far land melts into it (the camera climbs over the clouds) */
export const Sky34: React.FC<{rot?: number; env?: number; bg?: number; fog?: string}> = ({rot = 2.2, env = 0.8, bg = 1.05, fog = '#b9c6d6'}) => {
  const {scene} = useThree();
  useLayoutEffect(() => {
    if (SKY_HDR) { scene.background = SKY_HDR; scene.environment = SKY_HDR; }
    scene.fog = new THREE.Fog('#b9c6d6', 60, 330);
    return () => { scene.fog = null; };
  }, [scene]);
  useLayoutEffect(() => {
    scene.backgroundIntensity = bg; scene.backgroundBlurriness = 0; scene.backgroundRotation.set(0, rot, 0);
    if (scene.fog) (scene.fog as THREE.Fog).color.set(fog); // the light of each act: the haze takes its colour
    scene.environmentIntensity = env; scene.environmentRotation.set(0, rot, 0);
  });
  return null;
};

// ---------------- land and river ----------------
export const Land: React.FC<{t: number; m: Mats}> = ({t, m}) => {
  return (
    <group>
      {/* banks: grass both sides, the whole length of the river */}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh material={m.grass} rotation={[-Math.PI / 2, 0, 0]} position={[150, 0, s * (15.5 + 130)]} receiveShadow><planeGeometry args={[760, 260]} /></mesh>
        </group>
      ))}
      <mesh material={m.bed} rotation={[-Math.PI / 2, 0, 0]} position={[150, BED, 0]} receiveShadow><planeGeometry args={[760, 24]} /></mesh>
      <River t={t} />
      {/* far hills */}
      {[[-60, -150, 60], [40, -170, 80], [150, 160, 70], [-80, 140, 55], [240, -190, 90], [420, 170, 80]].map(([x, z, r], i) => (
        <mesh key={i} material={m.hill} position={[x, -r * 0.72, z]} scale={[1.6, 1, 1]}><sphereGeometry args={[r, 32, 16]} /></mesh>
      ))}
    </group>
  );
};
/** a real-looking river: deep green-grey water that mirrors the sky, two layers of ripples drifting downstream at different sizes
 *  (so no single tile repeats), rough enough that the sun makes a soft glitter instead of one white blob */
const River: React.FC<{t: number}> = ({t}) => {
  const [a, b] = useMemo(() => {
    const x = waterNormalTex().clone(); x.needsUpdate = true; x.repeat.set(120, 5); x.anisotropy = 16;
    const y = waterNormalTex().clone(); y.needsUpdate = true; y.repeat.set(330, 13.5); y.anisotropy = 16;
    return [x, y];
  }, []);
  a.offset.set(-t * 0.0045, t * 0.002);
  b.offset.set(-t * 0.011, -t * 0.004);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[150, WY, 0]} receiveShadow>
      <planeGeometry args={[760, 31]} />
      <meshPhysicalMaterial color="#1f3836" roughness={0.2} metalness={0} normalMap={a} normalScale={new THREE.Vector2(0.26, 0.26)}
        clearcoat={1} clearcoatRoughness={0.08} clearcoatNormalMap={b} clearcoatNormalScale={new THREE.Vector2(0.1, 0.1)} envMapIntensity={0.95} specularIntensity={0.6} />
    </mesh>
  );
};
/** the banks slope down into the river: rotate each strip so its inner edge sits on the bed */
export const BankSlopes: React.FC<{m: Mats}> = ({m}) => {
  const len = Math.hypot(3.5, -BED), ang = Math.atan2(-BED, 3.5);
  return (
    <>
      <mesh material={m.mud} position={[150, BED / 2, 13.75]} rotation={[-Math.PI / 2 - ang, 0, 0]} receiveShadow><planeGeometry args={[760, len]} /></mesh>
      <mesh material={m.mud} position={[150, BED / 2, -13.75]} rotation={[-Math.PI / 2 + ang, 0, 0]} receiveShadow><planeGeometry args={[760, len]} /></mesh>
    </>
  );
};

// ---------------- 1831: barracks, cottages, road, swing ----------------
const Roof: React.FC<{w: number; d: number; h: number; position: V3; m: THREE.Material}> = ({w, d, h, position, m}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.3, 0); s.lineTo(0, h); s.lineTo(d / 2 + 0.3, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: w + 0.6, bevelEnabled: false}); g.translate(0, 0, -(w + 0.6) / 2); g.rotateY(Math.PI / 2);
    return g;
  }, [w, d, h]);
  return <mesh geometry={geo} material={m} position={position} castShadow receiveShadow />;
};
const winTex = () => canvasTex('win34', 256, 256, (c) => {
  c.fillStyle = '#e9e2d0'; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#26303c'; c.fillRect(24, 24, 208, 208);
  c.fillStyle = 'rgba(150,190,220,0.35)'; c.fillRect(24, 24, 208, 80);
  c.fillStyle = '#e9e2d0'; c.fillRect(122, 24, 12, 208); c.fillRect(24, 122, 208, 12);
});
const House: React.FC<{position: V3; w: number; d: number; h: number; rotY?: number; m: Mats; wins?: number; door?: boolean; t?: number; sign?: string}> = ({position, w, d, h, rotY = 0, m, wins = 3, door = true, t, sign}) => {
  const win = useMemo(() => new THREE.MeshStandardMaterial({map: winTex(), roughness: 0.4}), []);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({map: tex('rough_wood_diff.jpg', [1, 2]), normalMap: tex('rough_wood_nor_gl.jpg', [1, 2], false), color: '#7a4a2c', roughness: 0.9}), []);
  const kit = useMemo(() => (WORLD.kit ? kitHouse(w, d, h, wins, door, Math.round(Math.abs(position[0] * 3 + position[2] * 7 + w))) : null), [w, d, h, wins, door, position[0], position[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const signs = useMemo(() => (WORLD.kit && sign ? wallSigns(sign, 3.6, 0.56, h - 0.62, d / 2 + 0.07) : null), [sign, h, d]);
  if (kit) return <group position={position} rotation={[0, rotY, 0]}><Ink width={0.03}><primitive object={kit} /></Ink>{signs && <primitive object={signs} />}{t !== undefined && <Smoke t={t} p={kit.userData.chim} seed={position[0]} />}</group>;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <Ink width={0.03}>
        <mesh material={m.brick} position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
        <Roof w={w} d={d} h={h * 0.45} position={[0, h, 0]} m={m.slate} />
        <mesh material={m.stone} position={[w * 0.3, h + h * 0.3, 0]} castShadow><boxGeometry args={[0.6, h * 0.7, 0.6]} /></mesh>
      </Ink>
      {Array.from({length: wins}, (_, i) => {
        const x = -w / 2 + (w / wins) * (i + 0.5);
        return [h * 0.3, h * 0.72].map((y, j) => (j === 0 && door && i === Math.floor(wins / 2))
          ? <mesh key={`${i}d`} material={wood} position={[x, 1.05, d / 2 + 0.03]}><boxGeometry args={[1.0, 2.1, 0.08]} /></mesh>
          : <mesh key={`${i}${j}`} material={win} position={[x, y, d / 2 + 0.02]}><boxGeometry args={[0.95, 1.25, 0.06]} /></mesh>);
      })}
    </group>
  );
};
export const Town1831: React.FC<{m: Mats; t?: number}> = ({m, t}) => (
  <group>
    {/* dirt road: barracks -> bridge -> on past the south bank */}
    <mesh material={m.cobble} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 30]} receiveShadow><planeGeometry args={[5.4, 28]} /></mesh>
    <mesh material={m.cobble} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -30]} receiveShadow><planeGeometry args={[5.4, 28]} /></mesh>
    {/* the barracks: long brick block with a slate roof and a yard wall */}
    <House position={[0, 0, 50]} w={22} d={9} h={7} rotY={0} m={m} t={t} wins={7} sign="BARRACKS" />
    <mesh material={m.brick} position={[-9, 0.9, 44]} castShadow receiveShadow><boxGeometry args={[12, 1.8, 0.5]} /></mesh>
    <mesh material={m.brick} position={[9, 0.9, 44]} castShadow receiveShadow><boxGeometry args={[12, 1.8, 0.5]} /></mesh>
    <House position={[-17, 0, 30]} w={6} d={5} h={4} rotY={Math.PI / 2} m={m} t={t} wins={2} />
    <House position={[15, 0, 26]} w={7} d={5} h={4.4} rotY={-Math.PI / 2} m={m} t={t} wins={2} />
    <House position={[-14, 0, -27]} w={7} d={5} h={4.2} rotY={Math.PI / 2} m={m} t={t} wins={2} />
    <House position={[16, 0, -32]} w={6} d={5} h={3.8} rotY={-Math.PI / 2} m={m} t={t} wins={2} />
    {/* real scanned trees (Poly Haven island_tree_01/02): light versions near the bridge, lighter ones further out */}
    <Trees spots={TOWN_NEAR} lod="lite" />
    <Trees spots={TOWN_FAR} lod="lite" shadow={false} />
    {/* hedgerows across the fields and a far wood line on both banks, so the land runs out to the horizon instead of a bare lawn */}
    <FarWood spots={FIELD_TREES} />
    {/* real grass tufts, ground plants and river boulders around the bridge and the swing */}
    <Instanced slug="grass_medium_01" items={TUFTS} variants />
    <Instanced slug="shrub_04" items={SHRUBS} />
    <Instanced slug="boulder_01" items={ROCKS} shadow />
  </group>
);
const TOWN_TREES: [number, number, number, number][] = [[-7, 20, 1.1, 2], [8, 21, 1.3, 3], [-22, 18, 1.4, 4], [22, 19, 1.2, 5], [-8, -21, 1.2, 6], [9, -22, 1.4, 7], [-26, -19, 1.3, 8], [27, -20, 1.1, 9],
  [-35, 26, 1.5, 10], [34, 30, 1.4, 11], [-40, -30, 1.6, 12], [44, -26, 1.3, 13], [60, 22, 1.5, 14], [-60, 24, 1.4, 15], [70, -24, 1.6, 16]];
const townSpot = ([x, z, s, seed]: [number, number, number, number]): TreeSpot => ({p: [x, 0, z], h: 4.6 * s, kind: seed % 2 ? 'island_tree_01' : 'island_tree_02', rot: seed * 1.7});
/** distant trees as full leafy crowns: a few lumpy, leaf-textured blobs on a trunk, instanced (the scanned trees' far versions
 *  keep too few leaves and read as bare winter branches at this distance) */
const FarWood: React.FC<{spots: TreeSpot[]}> = ({spots}) => {
  const {blob, trunk, mat, bark, crowns} = useMemo(() => {
    const g0 = new THREE.IcosahedronGeometry(1, 4); g0.deleteAttribute('normal');
    const g = mergeVertices(g0); // shared corners, so the lumpy crown shades smooth instead of faceted
    const P = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    const n3 = (x: number, y: number, z: number) => Math.sin(x * 3.1 + y * 1.7) * Math.sin(y * 2.9 + z * 2.3) * Math.sin(z * 3.7 + x * 1.3);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).normalize();
      const k = 1 + 0.16 * n3(v.x * 2, v.y * 2, v.z * 2) + 0.07 * n3(v.x * 6, v.y * 6, v.z * 6) + (v.y < -0.3 ? -0.18 * (-v.y - 0.3) : 0);
      P.setXYZ(i, v.x * k, v.y * k, v.z * k);
    }
    g.computeVertexNormals();
    const leaf = GRASS([3, 3]);
    const mat = new THREE.MeshStandardMaterial({map: leaf.map, normalMap: leaf.normalMap, normalScale: new THREE.Vector2(2.2, 2.2), roughness: 1, color: '#ffffff'});
    const bark = new THREE.MeshStandardMaterial({map: tex('bark_brown_02_diff.jpg', [1, 2]), color: '#8a7a68', roughness: 1});
    const r = rnd(5150);
    const crowns: {p: V3; s: V3; c: THREE.Color}[] = [];
    spots.forEach((sp) => {
      const h = sp.h, base = new THREE.Color().setHSL(0.22 + r() * 0.06, 0.22 + r() * 0.12, 0.6 + r() * 0.12);
      const parts: [number, number, number, number][] = [[0, 0.64, 0, 0.34], [0.22, 0.52, 0.12, 0.24], [-0.2, 0.55, -0.1, 0.25], [0.05, 0.8, -0.05, 0.22]];
      parts.forEach(([dx, dy, dz, sc]) => {
        const k = sc * h * (0.9 + r() * 0.2);
        crowns.push({p: [sp.p[0] + dx * h, sp.p[1] + dy * h, sp.p[2] + dz * h], s: [k, k * 0.85, k], c: base.clone().offsetHSL(0, 0, (r() - 0.5) * 0.06)});
      });
    });
    return {blob: g, trunk: new THREE.CylinderGeometry(0.6, 1, 1, 7), mat, bark, crowns};
  }, [spots]);
  const crownRef = React.useRef<THREE.InstancedMesh>(null), trunkRef = React.useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    crowns.forEach((c, i) => { o.position.set(...c.p); o.scale.set(...c.s); o.rotation.set(0, i * 2.3, 0); o.updateMatrix(); crownRef.current!.setMatrixAt(i, o.matrix); crownRef.current!.setColorAt(i, c.c); });
    crownRef.current!.instanceMatrix.needsUpdate = true; if (crownRef.current!.instanceColor) crownRef.current!.instanceColor.needsUpdate = true;
    spots.forEach((sp, i) => { o.position.set(sp.p[0], sp.p[1] + sp.h * 0.25, sp.p[2]); o.scale.set(sp.h * 0.045, sp.h * 0.5, sp.h * 0.045); o.rotation.set(0, 0, 0); o.updateMatrix(); trunkRef.current!.setMatrixAt(i, o.matrix); });
    trunkRef.current!.instanceMatrix.needsUpdate = true;
  }, [crowns, spots]);
  return (
    <>
      <instancedMesh ref={crownRef} args={[blob, mat, crowns.length]} frustumCulled={false} />
      <instancedMesh ref={trunkRef} args={[trunk, bark, spots.length]} frustumCulled={false} />
    </>
  );
};
const FIELD_TREES: TreeSpot[] = (() => {
  const r = rnd(3401), out: TreeSpot[] = [];
  const put = (x: number, z: number, h: number) => out.push({p: [x, 0, z], h, kind: r() > 0.5 ? 'island_tree_01' : 'island_tree_02', rot: r() * 6.28});
  // hedgerows: lines of trees along field edges at 55-90 m from the river
  for (const s of [1, -1]) for (let i = 0; i < 12; i++) {
    const x = -130 + i * 22 + (r() - 0.5) * 8;
    if (Math.abs(x) < 26) continue; // the road and the town stay open
    put(x, s * (58 + r() * 30), 5.5 + r() * 3);
  }
  // trees along both river banks away from the bridge, in uneven clumps, so the river reads as a river and not a straight canal
  for (const s of [1, -1]) for (let i = 0; i < 26; i++) {
    const x = -220 + i * 17 + (r() - 0.5) * 10;
    if (Math.abs(x) < 45 || r() < 0.3) continue; // open around the bridge and the town, and gaps between clumps
    put(x, s * (18.5 + r() * 6), 6 + r() * 4);
  }
  // the far wood: big trees in a loose line 120-160 m out, beyond the fields
  for (const s of [1, -1]) for (let i = 0; i < 13; i++) put(-170 + i * 30 + (r() - 0.5) * 12, s * (125 + r() * 35), 10 + r() * 5);
  return out;
})();
const TOWN_NEAR = TOWN_TREES.slice(0, 8).map(townSpot);
const TOWN_FAR = TOWN_TREES.slice(8).map(townSpot);
// keep the road, the tower feet, the swing's arc and the people's feet clear
const keepOut = (x: number, z: number) => (Math.abs(x) < 3.4 && Math.abs(z) < 46) || (Math.abs(z) < 16.2)
  || (x > -15.5 && x < -8.5 && Math.abs(z - 25) < 1.1) || Math.hypot(x + 14.3, z - 25.35) < 0.9 || (Math.abs(x) < 12 && z > 43);
const TUFTS = scatter(341, 1100, [[-21, -5, 20, 31], [-24, -3, 17, 33], [3, 12, 17, 30], [-12, -3, -30, -17], [3, 12, -30, -17], [-34, 34, 16.2, 18.5], [-34, 34, -18.5, -16.2]], [1.3, 2.1], () => 0, keepOut);
const SHRUBS = scatter(342, 26, [[-22, -4, 18, 32], [4, 14, 18, 28], [-14, -4, -28, -18], [4, 14, -28, -18]], [2.2, 3.2], () => 0, keepOut);
const ROCKS: {p: V3; s: number; r: number}[] = [[-6.5, 14.6, 1.1], [5.8, 14.9, 0.9], [9.5, 15.1, 1.3], [-11, 14.8, 0.8], [-5.5, -14.7, 1.2], [7, -14.9, 1], [-9.8, -15.2, 0.9], [12, -14.6, 1.1]]
  .map(([x, z, s], i) => ({p: [x, -0.45 - (16 - Math.abs(z)) * 0.3, z] as V3, s, r: i * 2.1}));

/** close-up meadow of single blades over the lawn where the camera comes near the ground: the swing bank and both bridge feet */
export const MEADOW: Patch[] = [{c: [-13, 25], r: 11}, {c: [-5, 20.5], r: 8.5}, {c: [7, 21], r: 9}, {c: [-20, 19.5], r: 7}, {c: [18, 20], r: 7},
  {c: [-7, -21], r: 9}, {c: [7, -21], r: 9}, {c: [0, 34], r: 7}, {c: [0, -34], r: 7}];
const meadowOut = (x: number, z: number) => Math.abs(z) < 16.45 || (Math.abs(x) < 2.85 && Math.abs(z) < 44.5) || (Math.abs(x) < 11.5 && z > 43.6);
const MEADOW_H: [number, number] = [0.2, 0.46];
const FLOWERS = flowersIn([...MEADOW, ...MEADOW.map((p) => ({c: p.c, r: p.r * 1.25}))], 1.6, 901, meadowOut);
export const Meadow: React.FC<{t: number}> = ({t}) => (
  <>
    <GrassField t={t} patches={MEADOW} perM2={140} seed={77} h={MEADOW_H} out={meadowOut} />
    {WORLD.kit && <Wildflowers items={FLOWERS} />}
  </>
);

/** the swing: a big tree on the north bank, two ropes and a board; theta = swing angle (radians, along x) */
export const SWING_PIVOT: V3 = [-12, 3.9, 25];
export const SWING_L = 2.7;
export const swingSeat = (theta: number): V3 => [SWING_PIVOT[0] + Math.sin(theta) * SWING_L, SWING_PIVOT[1] - Math.cos(theta) * SWING_L, SWING_PIVOT[2]];
const SWING_TREE: TreeSpot[] = [{p: [SWING_PIVOT[0] - 2.0, 0, SWING_PIVOT[2] - 0.9], h: 7.6, kind: 'island_tree_01', rot: 0.6}];
/** the swing's ropes from the cartoon kit (kit34/rope.ts): twisted strands painted in the shader, and each rope wound twice
 *  round the branch, in place of the plain leather-textured cylinders (KIT_PROPS = false brings those back) */
export const KIT_PROPS = true;
/** read at render time (stills set kit = false for a before picture: frame numbers 70000+) */
export const PROPS = {kit: KIT_PROPS};
const kitRopes = (() => {
  const mat = ropeMat('#cdb07a', {pitch: 0.045, contrast: 0.42, rough: 0.9});
  const hang = new Ropes(), wrap = new Ropes();
  for (const z of [-0.3, 0.3]) {
    hang.line([new THREE.Vector3(0, 0.16, z), new THREE.Vector3(0, -SWING_L * 0.5, z), new THREE.Vector3(0, -SWING_L + 0.03, z)], 0.02, 7);
    const pts: THREE.Vector3[] = [];
    // two turns tight round the branch where it passes over the pivot (its centre 0.16 up, about 0.06 thick there), following its slope
    for (let i = 0; i <= 48; i++) { const a = -Math.PI / 2 + (i / 24) * Math.PI * 2, u = -0.05 + 0.1 * (i / 48); pts.push(new THREE.Vector3(u, 0.16 + 0.223 * u + 0.08 * Math.sin(a), z + 0.08 * Math.cos(a))); }
    wrap.line(pts, 0.02, 7);
  }
  return {hang: hang.mesh(mat), wrap: wrap.mesh(mat)};
})();
export const Swing: React.FC<{theta: number; m: Mats}> = ({theta, m}) => {
  const rope = useMemo(() => new THREE.MeshStandardMaterial({map: tex('fabric_leather_02_diff.jpg', [1, 6]), color: '#c9b58a', roughness: 1}), []);
  return (
    <group>
      <Trees spots={SWING_TREE} lod="lite" />
      <mesh material={m.iron} position={[SWING_PIVOT[0], SWING_PIVOT[1] + 0.12, SWING_PIVOT[2]]} rotation={[Math.PI / 2, 0, 0]} castShadow visible={false}><cylinderGeometry args={[0.05, 0.05, 1, 8]} /></mesh>
      {/* the branch the swing hangs from */}
      {/* a slim branch from the trunk out over the board, thinning toward the tip like the scanned tree's own limbs */}
      <mesh position={[SWING_PIVOT[0] - 0.45, SWING_PIVOT[1] + 0.06, SWING_PIVOT[2]]} rotation={[0, 0, -(Math.PI / 2 - 0.22)]} castShadow>
        <cylinderGeometry args={[0.035, 0.11, 3.4, 10]} /><meshStandardMaterial map={tex('bark_brown_02_diff.jpg', [1, 2])} normalMap={tex('bark_brown_02_nor_gl.jpg', [1, 2], false)} roughness={1} />
      </mesh>
      {/* the wrap turns read as loose rings from the swing's camera: the ropes run up into the branch instead */}
      <group position={SWING_PIVOT} rotation={[0, 0, theta]}>
        {PROPS.kit ? <primitive object={kitRopes.hang} /> : [-0.3, 0.3].map((z) => <mesh key={z} material={rope} position={[0, -SWING_L / 2, z]} castShadow><cylinderGeometry args={[0.018, 0.018, SWING_L, 6]} /></mesh>)}
        <Ink width={0.03}><mesh material={m.planks} position={[0, -SWING_L, 0]} castShadow><boxGeometry args={[0.32, 0.05, 0.78]} /></mesh></Ink>
      </group>
    </group>
  );
};

// ---------------- the 1831 chain bridge ----------------
/** a long box bent along z by a height function (the deck and its side girders), rebuilt per frame */
function useBent(w: number, h: number, len: number, segs: number) {
  return useMemo(() => {
    const g = new THREE.BoxGeometry(w, h, len, 1, 1, segs);
    const base = (g.attributes.position.array as Float32Array).slice();
    return {g, base};
  }, [w, h, len, segs]);
}
function bend(b: {g: THREE.BoxGeometry; base: Float32Array}, f: (z: number) => [number, number], x0 = 0) {
  const p = b.g.attributes.position as THREE.BufferAttribute;
  const a = p.array as Float32Array;
  for (let i = 0; i < a.length; i += 3) {
    const [dx, dy] = f(b.base[i + 2]);
    a[i] = b.base[i] + dx + x0 * 0; a[i + 1] = b.base[i + 1] + dy; a[i + 2] = b.base[i + 2];
  }
  p.needsUpdate = true;
  b.g.computeVertexNormals();
  b.g.computeBoundingSphere();
}

const tubeCache = new Map<string, THREE.TubeGeometry>();
const Tube: React.FC<{pts: THREE.Vector3[]; r: number; m: THREE.Material; id: string}> = ({pts, r, m, id}) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, r, 8), [pts.map((p) => p.toArray().map((v) => v.toFixed(3)).join()).join('|'), r]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { const old = tubeCache.get(id); if (old && old !== g) old.dispose(); tubeCache.set(id, g); }, [g, id]);
  return <mesh geometry={g} material={m} castShadow />;
};

/** chain points from the north tower top over the deck to the south tower top (or to the fallen deck end) */
export function chainPts(side: 1 | -1, d: OldDeck): THREE.Vector3[] {
  const x = side * TOWER_X, out: THREE.Vector3[] = [];
  const southTop = new THREE.Vector3(x, CHAIN_TOP, BOLT[2]);
  const southFallen = new THREE.Vector3(x, DROP_END + 0.9, -HALF + 0.6);
  const south = southTop.clone().lerp(southFallen, d.drop);
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const u = i / n; // 0 = north tower, 1 = south
    const z = lerp(TOWER_Z, south.z, u);
    const yTop = lerp(CHAIN_TOP, south.y, u);
    const sag = (CHAIN_TOP - 1.05) * Math.sin(Math.PI * u) * (1 - d.drop * 0.6);
    const deckPull = oldDeckY(z, d) * (1 - d.drop) * Math.sin(Math.PI * u);
    out.push(new THREE.Vector3(x, Math.max(oldDeckY(z, d) + 0.9, yTop - sag + deckPull), z));
  }
  return out;
}

export const OldBridge: React.FC<{d: OldDeck; m: Mats; boltGlow: number; boltGone: boolean}> = ({d, m, boltGlow, boltGone}) => {
  const deck = useBent(DECK_W, 0.24, 2 * HALF, 96);
  const girMat = useMemo(() => paintedGirder(), []);
  const deckMat = useMemo(() => paintedWood({base: '#7d5737', width: 0.24, len: 0, metres: 2.4, nails: false, knots: 2, variation: 0.14, edge: 0.18, seed: 34}), []);
  const girL = useBent(0.16, 0.95, 2 * HALF, 96);
  const girR = useBent(0.16, 0.95, 2 * HALF, 96);
  bend(deck, (z) => [0, oldDeckY(z, d) - 0.12]);
  bend(girL, (z) => [0, oldDeckY(z, d) + 0.47]);
  bend(girR, (z) => [0, oldDeckY(z, d) + 0.47]);
  const cL = chainPts(-1, d), cR = chainPts(1, d);
  const boltMat = useMemo(() => new THREE.MeshStandardMaterial({color: '#c9ccd0', metalness: 0.55, roughness: 0.35, emissive: new THREE.Color('#ff3a1a'), emissiveIntensity: 0}), []);
  boltMat.emissiveIntensity = boltGlow * 2.6;
  const nutMat = useMemo(() => new THREE.MeshStandardMaterial({color: '#6c6660', metalness: 0.5, roughness: 0.4}), []);
  const hangerZ = useMemo(() => Array.from({length: 15}, (_, i) => -14 + i * 2), []);
  const kitT = useMemo(() => kitTowers({X: TOWER_X, Z: TOWER_Z, H: TOWER_H, HALF, DECK_W}), []);
  const makerPlate = useMemo(() => { const g = brandPlate('cast', 0.38); g.position.set(TOWER_X - 0.26, CHAIN_TOP - 0.74, -TOWER_Z + 0.57); return g; }, []);
  return (
    <group>
      <mesh geometry={deck.g} material={WORLD.kit ? deckMat : m.planks} castShadow receiveShadow />
      <mesh geometry={girL.g} material={WORLD.kit ? girMat : m.iron} position={[-DECK_W / 2 - 0.05, 0, 0]} castShadow receiveShadow />
      <mesh geometry={girR.g} material={WORLD.kit ? girMat : m.iron} position={[DECK_W / 2 + 0.05, 0, 0]} castShadow receiveShadow />
      {/* hangers from each chain down to the deck edge */}
      {[[-1, cL], [1, cR]].map(([s, pts]) => hangerZ.map((z) => {
        const P = pts as THREE.Vector3[];
        const k = clamp((TOWER_Z - z) / (TOWER_Z - P[P.length - 1].z)) * (P.length - 1);
        const a = P[Math.floor(k)], b = P[Math.min(P.length - 1, Math.floor(k) + 1)];
        const top = a.clone().lerp(b, k - Math.floor(k));
        const bot = oldDeckY(z, d) + 0.05;
        const h = Math.max(0.05, top.y - bot);
        return <mesh key={`${s}${z}`} material={m.chain} position={[(s as number) * (DECK_W / 2 + 0.1), bot + h / 2, z]} castShadow><cylinderGeometry args={[0.022, 0.022, h, 6]} /></mesh>;
      }))}
      <Tube pts={cL} r={0.075} m={m.chain} id="cL" />
      <Tube pts={cR} r={0.075} m={m.chain} id="cR" />
      {/* back stays down to the ground anchors */}
      {[-1, 1].map((s) => [-1, 1].map((e) => (
        <Tube key={`${s}${e}`} id={`bs${s}${e}`} r={0.07} m={m.chain}
          pts={[new THREE.Vector3(s * TOWER_X, CHAIN_TOP, e * TOWER_Z), new THREE.Vector3(s * TOWER_X, CHAIN_TOP * 0.45, e * (TOWER_Z + 4.2)), new THREE.Vector3(s * TOWER_X, 0.2, e * (TOWER_Z + 7.5))]} />
      )))}
      {/* stone towers, abutments and anchor blocks: the kit's painted stone with plinth, bands, cornice, cap and sign (WORLD.kit), or as they were */}
      {WORLD.kit ? <Ink width={0.03}><primitive object={kitT} /></Ink> : (
      <Ink width={0.03}>
        {[-1, 1].map((e) => (
          <group key={e}>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh material={m.towerSt} position={[s * TOWER_X, TOWER_H / 2, e * TOWER_Z]} castShadow receiveShadow><boxGeometry args={[0.95, TOWER_H, 1.1]} /></mesh>
                <mesh material={m.capSt} position={[s * TOWER_X, TOWER_H + 0.12, e * TOWER_Z]} castShadow><boxGeometry args={[1.2, 0.25, 1.35]} /></mesh>
                <mesh material={m.anchorSt} position={[s * TOWER_X, 0.35, e * (TOWER_Z + 7.5)]} castShadow receiveShadow><boxGeometry args={[1.2, 0.7, 1.2]} /></mesh>
              </group>
            ))}
            <mesh material={m.beamSt} position={[0, TOWER_H - 0.35, e * TOWER_Z]} castShadow><boxGeometry args={[2 * TOWER_X + 0.9, 0.7, 1.0]} /></mesh>
            <mesh material={m.abutSt} position={[0, -0.85, e * (HALF + 0.4)]} castShadow receiveShadow><boxGeometry args={[DECK_W + 2.4, 1.7, 1.6]} /></mesh>
          </group>
        ))}
      </Ink>
      )}
      {/* the maker's plate on the south-east tower, under the bolt's bracket (the page's signature, see BRAND) */}
      {WORLD.kit && BRAND.on && <primitive object={makerPlate} />}
      {/* the bolt that gives way: through the chain's eye at the top of the south-east tower */}
      {!boltGone && (
        <group position={BOLT}>
          {/* the iron bracket bolted to the stone, and the two cheeks of the clevis */}
          <mesh material={m.iron} position={[0, 0, -0.27]} castShadow receiveShadow><boxGeometry args={[1.05, 1.0, 0.09]} /></mesh>
          {[-0.4, 0.4].map((x) => <mesh key={x} material={m.iron} position={[x, -0.02, -0.06]} castShadow><boxGeometry args={[0.08, 0.5, 0.44]} /></mesh>)}
          {[[-0.42, 0.38], [0.42, 0.38], [-0.42, -0.38], [0.42, -0.38]].map(([x, y]) => <mesh key={`r${x}${y}`} material={nutMat} position={[x, y, -0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.06, 6]} /></mesh>)}
          {/* the pin: bright steel, sticking well out of both cheeks */}
          <mesh material={boltMat} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.1, 0.1, 1.3, 18]} /></mesh>
          {[-0.62, 0.62].map((x) => <mesh key={x} material={nutMat} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.17, 0.17, 0.1, 6]} /></mesh>)}
          {/* the chain's last links: two eye-bars hung on the pin, running down toward the deck */}
          {[-0.14, 0.14].map((x) => (
            <group key={`e${x}`} position={[x, 0, 0]}>
              <mesh material={m.chain} position={[0, -0.3, 0.62]} rotation={[0.5, 0, 0]} castShadow><boxGeometry args={[0.08, 0.26, 1.3]} /></mesh>
              <mesh material={m.chain} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.08, 20]} /></mesh>
            </group>
          ))}
          {/* the crack opening in the pin as it heats */}
          <mesh position={[0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.104, 0.104, 0.015 + 0.05 * boltGlow, 18]} /><meshBasicMaterial color={new THREE.Color(3, 1.2, 0.3)} toneMapped={false} /></mesh>
        </group>
      )}
    </group>
  );
};

// ---------------- today: the city and the footbridge ----------------
const FACADES: [string, string, string][] = [['#b5573f', '#e9dcc4', '#8f3f2d'], ['#e6d3ae', '#fbf4e4', '#c9b084'], ['#6f93a8', '#dfeaf0', '#4f7186'], ['#c98a5a', '#f3e6d2', '#a56c40'],
  ['#d9d5cb', '#ffffff', '#b3aea2'], ['#8a4638', '#e4d3bb', '#6b3328'], ['#7f9c8a', '#e6efe6', '#5f7c6b']];
const officeWin = (seed: number) => paintTex(`offwin_b${seed}`, 512, 512, (c) => {
  const r = rnd(seed * 7 + 3), [wall, trim, dark] = FACADES[(seed * 3) % FACADES.length], kind = seed % 3;
  c.fillStyle = wall; c.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 4; y++) {
    c.fillStyle = dark; c.fillRect(0, y * 128 + 118, 512, 10); c.fillStyle = trim; c.fillRect(0, y * 128 + 112, 512, 7); // a ledge under every floor
    for (let x = 0; x < 4; x++) {
      const w = kind === 0 ? 58 : kind === 1 ? 96 : 44, h = kind === 1 ? 66 : 84, X = x * 128 + 64 - w / 2, Y = y * 128 + 100 - h;
      c.fillStyle = trim; c.fillRect(X - 7, Y - 7, w + 14, h + 14);
      const lit = r() < 0.14, v = 38 + r() * 40;
      c.fillStyle = lit ? '#ffdf9a' : `rgb(${v * 0.75},${v * 1.05},${v * 1.4})`; c.fillRect(X, Y, w, h);
      if (!lit) { c.fillStyle = 'rgba(190,222,245,0.38)'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + w * 0.7, Y); c.lineTo(X, Y + h * 0.75); c.fill(); }
      if (r() < 0.35) { c.fillStyle = ['#f4efe2', '#d9c7a4', '#b9cbd6'][Math.floor(r() * 3)]; c.fillRect(X, Y, w, h * (0.2 + r() * 0.35)); } // a blind, half down
      c.fillStyle = trim; c.fillRect(X + w / 2 - 2.5, Y, 5, h); if (kind !== 1) c.fillRect(X, Y + h * 0.45, w, 5);
    }
  }
}, [1, 1]);
const Block: React.FC<{p: V3; s: V3; seed: number; m: Mats; shop?: boolean}> = ({p, s, seed, m, shop}) => {
  const mat = useMemo(() => {
    const t = officeWin(seed).clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(s[0] / 8)), Math.max(1, Math.round(s[1] / 9.6))); // ~2.4 m a floor, windows the size of a door
    return new THREE.MeshStandardMaterial({map: t, normalMap: tex('concrete_pavement_nor_gl.jpg', [2, 4], false), normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.8});
  }, [seed, s[0], s[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const relief = useMemo(() => kitRelief(s, seed, p[2] > 0 ? -1 : 1, m), [seed, s[0], s[1], s[2], p[2], m]); // eslint-disable-line react-hooks/exhaustive-deps
  const shopSign = useMemo(() => {
    if (!shop || !WORLD.kit || !BRAND.on) return null;
    const street = p[2] > 0 ? -1 : 1, fh = s[1] / (Math.max(1, Math.round(s[1] / 9.6)) * 4);
    const g = brandPlate('shop', Math.min(3.4, s[0] * 0.45)); g.position.set(0, fh + 0.36, street * (s[2] / 2 + 0.19)); g.rotation.y = street > 0 ? 0 : Math.PI; return g;
  }, [shop, s[0], s[1], s[2], p[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  if (PROPS.kit) return (
    <group position={p}>
      <Ink width={0.06}><mesh material={mat} position={[0, s[1] / 2, 0]} castShadow receiveShadow><boxGeometry args={s} /></mesh></Ink>
      <Ink width={0.05}><primitive object={relief} /></Ink>
      {shopSign && <primitive object={shopSign} />}
    </group>
  );
  return (
    <group position={p}>
      <mesh material={mat} position={[0, s[1] / 2, 0]} castShadow receiveShadow><boxGeometry args={s} /></mesh>
      <mesh material={m.stone} position={[0, s[1] + 0.3, 0]} castShadow><boxGeometry args={[s[0] + 0.4, 0.6, s[2] + 0.4]} /></mesh>
    </group>
  );
};
/** the kit's way to give a painted block depth (Builder, inked): a ledge standing out at every floor, a deep cornice, a darker
 *  shop floor with a striped awning on the street side, and a few boxes and a water tank on the roof */
const AWN = ['#c8202c', '#23395b', '#2f6b4f', '#d98b1f', '#6b3a7a'];
const awnMats = AWN.map((c) => new THREE.MeshStandardMaterial({color: c, roughness: 0.75}));
const shopMat = new THREE.MeshStandardMaterial({color: '#3a3430', roughness: 0.6});
const shopGlass = new THREE.MeshStandardMaterial({color: '#2b4a60', roughness: 0.15, metalness: 0.3});
const roofMat = new THREE.MeshStandardMaterial({color: '#8d8a84', roughness: 0.9});
const tankMat = new THREE.MeshStandardMaterial({color: '#9a6a3e', roughness: 0.85});
function kitRelief(s: V3, seed: number, street: number, m: Mats) {
  const B = new Builder(), r = rnd(seed * 13 + 5), [w, h, d] = s;
  const floors = Math.max(1, Math.round(h / 9.6)) * 4, fh = h / floors;
  for (let k = 1; k < floors; k++) B.box(w + 0.3, 0.14, d + 0.3, m.stone, 0, k * fh + 0.05, 0, 0.03);          // a ledge at every floor
  B.box(w + 0.7, 0.55, d + 0.7, m.stone, 0, h + 0.1, 0, 0.08); B.box(w + 0.45, 0.25, d + 0.45, m.stone, 0, h - 0.25, 0, 0.04);   // cornice
  const zf = street * (d / 2);
  B.box(w + 0.06, fh * 0.92, 0.12, shopMat, 0, fh * 0.46, zf, 0.03);                                                // shop floor front
  const n = Math.max(2, Math.round(w / 3.2));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n);
    B.box(w / n - 0.5, fh * 0.6, 0.06, shopGlass, x, fh * 0.42, zf + street * 0.07, 0.03);                         // shop windows
  }
  const am = awnMats[Math.floor(r() * awnMats.length)];
  B.box(w * 0.92, 0.09, 1.1, am, 0, fh * 0.9, zf + street * 0.55, 0.03, [street * 0.28, 0, 0]);                    // awning
  for (let i = 0; i < 1 + Math.floor(r() * 3); i++) B.box(1 + r() * 1.6, 0.8 + r() * 0.8, 1 + r() * 1.4, roofMat, (r() - 0.5) * (w - 3), h + 0.75, (r() - 0.5) * (d - 3), 0.06);   // roof boxes
  if (r() < 0.5) { const x = (r() - 0.5) * (w - 4), z = (r() - 0.5) * (d - 4); B.cyl(0.9, 1.5, tankMat, x, h + 2.1, z, [0, 0, 0], 14); for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) B.box(0.1, 1.1, 0.1, shopMat, x + a, h + 0.9, z + b, 0); }   // water tank
  return B.done();
}
const CITY: {p: V3; s: V3}[] = (() => {
  const r = rnd(34), out: {p: V3; s: V3}[] = [];
  for (const side of [1, -1]) for (let i = 0; i < 11; i++) {
    const x = MX - 80 + i * 16 + (r() - 0.5) * 4, z = side * (34 + r() * 10);
    if (side > 0 && Math.abs(x - (MX - 22)) < 12) continue; // room for the dome
    out.push({p: [x, 0, z], s: [10 + r() * 5, 12 + r() * 26, 10 + r() * 6]});
    if (r() > 0.4) out.push({p: [x + (r() - 0.5) * 6, 0, z + side * 18], s: [12 + r() * 6, 20 + r() * 30, 12]});
  }
  return out;
})();
/** the building behind the platoon at the end: its shop gets the page's name over the awning */
const SHOP_I = (() => { let bi = -1, bd = 1e9; CITY.forEach((b, i) => { if (b.p[2] < 0 && b.p[2] > -46 && Math.abs(b.p[0] - MX) < bd) { bd = Math.abs(b.p[0] - MX); bi = i; } }); return bi; })();
const CITY_TREES: TreeSpot[] = [1, -1].flatMap((s) => Array.from({length: 13}, (_, i) => ({p: [MX - 90 + i * 15, 0, s * 26] as V3, h: 7 + ((i * 7) % 3), kind: 'tree_small_02' as const, rot: i * 1.3 + s}))).filter((t) => Math.abs(t.p[0] - MX) > 12) // keep the bridge ends clear
  .concat([[-9.5, -30.5, 6.4], [5.6, -30, 7.2], [9.8, -27.5, 6]].map(([x, z, h], i) => ({p: [MX + x, 0, z] as V3, h, kind: 'tree_small_02' as const, rot: i * 2.1}))); // and a few behind the platoon
const LAMPS = [1, -1].flatMap((s) => Array.from({length: 12}, (_, i) => MX - 66 + i * 12).filter((x) => Math.abs(x - MX) > 4)
  .map((x) => ({p: [x, 0, s * 14.3] as V3, s: 1.1, r: s > 0 ? Math.PI : 0})));
/** kit: the riverside walk as painted stone flags, the embankment as painted ashlar (one pair, made on first use) */
let QUAY: {wall: THREE.Material; pave: THREE.Material} | null = null;
const kitQuay = () => (QUAY ??= {wall: paintedStone('#a39479', '#6b604f', 2.0, 71), pave: paintedStone('#b5a487', '#76694f', 3.2, 72)});
export const City: React.FC<{m: Mats}> = ({m}) => (
  <group>
    {/* stone embankment walls and riverside walks */}
    {[1, -1].map((s) => (
      <group key={s}>
        <mesh material={WORLD.kit ? kitQuay().wall : m.wall} position={[MX, BED / 2 + 0.1, s * 13.2]} receiveShadow castShadow><boxGeometry args={[200, -BED + 0.2, 0.8]} /></mesh>
        <mesh material={WORLD.kit ? kitQuay().pave : m.pave} rotation={[-Math.PI / 2, 0, 0]} position={[MX, 0.02, s * 21]} receiveShadow><planeGeometry args={[200, 15]} /></mesh>
      </group>
    ))}
    {CITY.map((b, i) => <Block key={i} p={b.p} s={b.s} seed={i} m={m} shop={i === SHOP_I} />)}
    {/* real street trees (Poly Haven tree_small_02) and riverside lamps (street_lamp_01) */}
    <FarWood spots={CITY_TREES} />
    <Instanced slug="street_lamp_01" items={LAMPS} shadow />
    {/* a domed cathedral on the north bank, the way the real bridge lines up with one */}
    <Ink width={0.05}>
      <group position={[MX - 22, 0, 52]}>
        <mesh material={m.stone} position={[0, 9, 0]} castShadow receiveShadow><boxGeometry args={[26, 18, 22]} /></mesh>
        <mesh material={m.stone} position={[0, 21, 0]} castShadow><cylinderGeometry args={[8, 8.5, 8, 32]} /></mesh>
        <mesh material={m.slate} position={[0, 25, 0]} castShadow><sphereGeometry args={[7.8, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <mesh material={m.stone} position={[0, 33.5, 0]} castShadow><cylinderGeometry args={[1.2, 1.4, 3, 16]} /></mesh>
      </group>
    </Ink>
  </group>
);

/** closed sign on the barrier: Cairo lettering on a white board with a red edge */
const signTex = () => canvasTex('closed34', 512, 256, (c) => {
  c.fillStyle = '#f6f3ec'; c.fillRect(0, 0, 512, 256);
  c.strokeStyle = '#c4202a'; c.lineWidth = 22; c.strokeRect(11, 11, 490, 234);
  c.fillStyle = '#c4202a'; c.font = '900 120px Cairo'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
  c.fillText('مغلق', 256, 132);
});
const stripeTex = () => canvasTex('stripe34', 256, 32, (c) => {
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f4f1ea' : '#d22630'; c.fillRect(i * 32, 0, 32, 32); }
});
export const Barrier: React.FC<{z: number; show: number}> = ({z, show}) => {
  const mats = useMemo(() => ({bar: new THREE.MeshStandardMaterial({map: stripeTex(), roughness: 0.5}), sign: new THREE.MeshStandardMaterial({map: signTex(), roughness: 0.6}),
    post: new THREE.MeshStandardMaterial({color: '#e9e6df', roughness: 0.6})}), []);
  if (show <= 0) return null;
  const s = clamp(show);
  return (
    <group position={[MX, newDeckY(z), z]} scale={[1, s, 1]}>
      <Ink width={0.03}>
        {[-2.1, 2.1].map((x) => <mesh key={x} material={mats.post} position={[x, 0.55, 0]} castShadow><boxGeometry args={[0.12, 1.1, 0.12]} /></mesh>)}
        <mesh material={mats.bar} position={[0, 0.95, 0]} castShadow><boxGeometry args={[4.4, 0.16, 0.08]} /></mesh>
        <mesh material={mats.bar} position={[0, 0.45, 0]} castShadow><boxGeometry args={[4.4, 0.16, 0.08]} /></mesh>
        <mesh material={mats.sign} position={[0, 1.5, Math.sign(z) * 0.05]} rotation={[0, z > 0 ? 0 : Math.PI, 0]} castShadow><boxGeometry args={[1.5, 0.75, 0.04]} /></mesh>
      </Ink>
    </group>
  );
};

/** the slim steel footbridge: flat aluminium deck between low cables held out on Y-shaped arms; it sways sideways */
export const NewBridge: React.FC<{d: NewDeck; m: Mats; t: number}> = ({d, m, t}) => {
  const deck = useBent(4.0, 0.3, 2 * MHALF + 5, 96);
  bend(deck, (z) => [newDeckX(z, d), newDeckY(z) - 0.15]);
  const rail = useBent(0.06, 0.06, 2 * MHALF, 64);
  const railR = useBent(0.06, 0.06, 2 * MHALF, 64);
  bend(rail, (z) => [newDeckX(z, d), MDECK + 1.1]);
  bend(railR, (z) => [newDeckX(z, d), MDECK + 1.1]);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({color: '#cfe3ec', transparent: true, opacity: 0.1, roughness: 0.25, metalness: 0, envMapIntensity: 0.35, depthWrite: false}), []);
  const damper = useMemo(() => new THREE.MeshStandardMaterial({color: '#e8b21c', roughness: 0.45, metalness: 0.3}), []);
  const rod = useMemo(() => new THREE.MeshStandardMaterial({color: '#e9edf0', roughness: 0.15, metalness: 1}), []);
  const armZ = useMemo(() => Array.from({length: 9}, (_, i) => -16 + i * 4), []);
  const dampLabels = useMemo(() => new Map([0, 4].map((z) => { const g = brandPlate('label', 0.95); g.position.set(0.218, 0, -0.12); g.rotation.y = Math.PI / 2; return [z, g] as [number, THREE.Group]; })), []);
  const signsNB = useMemo(() => [-1, 1].map((e) => { const g = standSign('MILLENNIUM BRIDGE', 3.0); g.position.set(3.7, 0, e * 22); g.rotation.y = e > 0 ? 0 : Math.PI; return g; }), []);
  return (
    <group position={[MX, 0, 0]}>
      {WORLD.kit && signsNB.map((g, i) => <primitive key={i} object={g} />)}
      <mesh geometry={deck.g} material={m.alu} castShadow receiveShadow />
      <mesh geometry={rail.g} material={m.steel} position={[-2.0, 0, 0]} />
      <mesh geometry={railR.g} material={m.steel} position={[2.0, 0, 0]} />
      {armZ.map((z) => {
        const x = newDeckX(z, d);
        return (
          <group key={z} position={[x, MDECK, z]}>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh material={m.steel} position={[s * 2.4, -0.25, 0]} rotation={[0, 0, s * 0.5]} castShadow><boxGeometry args={[0.12, 1.1, 0.12]} /></mesh>
                <mesh material={glass} position={[s * 2.0, 0.55, 0]}><boxGeometry args={[0.03, 1.05, 3.9]} /></mesh>
              </group>
            ))}
            {/* the dampers: big yellow cylinders with chrome rods, bolted along the outside edge just under the deck so they read from the side */}
            {d.dampers > 0 && [-1, 1].map((s) => {
              const k = clamp(d.dampers * 9 - ((z + 16) / 4) * 0.9);
              if (k <= 0) return null;
              return (
                <group key={`d${s}`} position={[s * 2.25, -0.42, 0]} scale={[k, k, k]}>
                  <mesh material={damper} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 2.0, 20]} /></mesh>
                  <mesh material={rod} position={[0, 0, 1.6]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.06, 0.06, 1.3, 12]} /></mesh>
                  <mesh material={rod} position={[0, 0.24, 0]}><boxGeometry args={[0.08, 0.3, 0.3]} /></mesh>
                  {WORLD.kit && BRAND.on && s > 0 && dampLabels.has(z) && <primitive object={dampLabels.get(z)!} />}
                </group>
              );
            })}
          </group>
        );
      })}
      {[-1, 1].map((s) => (
        <Tube key={s} id={`mc${s}`} r={0.05} m={m.steel}
          pts={Array.from({length: 9}, (_, i) => { const z = -MHALF - 2 + i * ((2 * MHALF + 4) / 8); return new THREE.Vector3(s * 2.75 + newDeckX(z, d), MDECK - 0.75 - 0.35 * Math.sin((Math.PI * i) / 8), z); })} />
      ))}
      {/* two river piers */}
      <Ink width={0.04}>
        {[-6.5, 6.5].map((z) => (
          <group key={z}>
            <mesh material={m.wall} position={[0, (BED + MDECK - 0.9) / 2, z]} castShadow><boxGeometry args={[1.6, MDECK - 0.9 - BED, 1.6]} /></mesh>
            {[-1, 1].map((s) => <mesh key={s} material={m.steel} position={[s * 1.3, MDECK - 1.1, z]} rotation={[0, 0, -s * 0.7]} castShadow><boxGeometry args={[0.3, 1.6, 0.3]} /></mesh>)}
          </group>
        ))}
      </Ink>
    </group>
  );
};

/** splash: a white crown of drops thrown up where the deck hits the water */
const dropTexKit = () => canvasTex('drop34k', 128, 128, (c) => {
  const g = c.createRadialGradient(56, 56, 1, 64, 64, 60);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.62, 'rgba(244,250,253,0.95)'); g.addColorStop(0.8, 'rgba(200,226,240,0.55)'); g.addColorStop(1, 'rgba(200,226,240,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});
const dropTex = () => canvasTex('drop34', 128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(235,245,250,0.75)'); g.addColorStop(1, 'rgba(220,235,245,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});
/** the wash after the splash (kit): a ring of broken foam with clear water inside it, not a solid white disc */
const foamTex = () => canvasTex('foam34', 512, 512, (c) => {
  const r = rnd(4242); c.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, d = 256 * (0.55 + 0.42 * Math.sqrt(r())), x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, s = 3 + r() * 11;
    const edge = 1 - Math.abs(d / 256 - 0.8) / 0.25;
    c.fillStyle = `rgba(255,255,255,${(0.25 + 0.6 * r()) * Math.max(0, edge)})`; c.beginPath(); c.ellipse(x, y, s, s * (0.5 + r() * 0.5), a, 0, 7); c.fill();
  }
  for (let i = 0; i < 160; i++) { const a = r() * 6.28, d = 256 * r() * 0.6, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d; // a few bubbles left inside
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(x, y, 1.5 + r() * 3, 0, 7); c.fill(); }
});
export const Splash: React.FC<{t: number; t0: number; pos: V3; n?: number; size?: number}> = ({t, t0, pos, n: n0 = 70, size = 1}) => {
  const n = PROPS.kit ? Math.round(n0 * 1.8) : n0;
  const k = t - t0;
  if (k < 0 || k > 2.2) return null;
  const r = rnd(77);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, sp = (2 + r() * 5) * size, up = (4 + r() * 6) * size, life = 1.2 + r() * 0.9;
    if (k > life) { r(); continue; }
    const x = pos[0] + Math.cos(a) * sp * k * (0.6 + r() * 0.8), z = pos[2] + Math.sin(a) * sp * k * 0.9;
    const y = pos[1] + up * k - 4.9 * k * k;
    if (y < WY - 0.2) continue;
    const s = PROPS.kit ? (0.1 + 0.24 * (i % 5) / 4) * size * (1 + 0.5 * k) : (0.25 + 0.5 * (i % 5) / 4) * size * (1 + k);
    out.push(<sprite key={i} position={[x, y, z]} scale={[s, s, 1]}><spriteMaterial map={PROPS.kit ? dropTexKit() : dropTex()} transparent opacity={0.9 * (1 - k / life)} depthWrite={false} /></sprite>);
  }
  // the low white wash spreading over the water
  const ring = clamp(k / 1.6);
  out.push(<mesh key="ring" position={[pos[0], WY + 0.03, pos[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[2 + ring * 9 * size, 2 + ring * 6 * size, 1]}>
    <circleGeometry args={[1, 40]} /><meshBasicMaterial map={WORLD.kit ? foamTex() : dropTex()} transparent opacity={(WORLD.kit ? 0.9 : 0.75) * (1 - ring)} depthWrite={false} />
  </mesh>);
  return <>{out}</>;
};

export {useGround};
