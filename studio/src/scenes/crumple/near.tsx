import React from 'react';
import * as THREE from 'three';
import {Cam} from '../../three/common';
import {Prop} from '../../three/assets';
import {Ink} from './ink';
import {Hydrant, Mailbox, Planter} from './props';
import {tex} from './office';
import {Real} from './real';

/*
 * The near layer of a three-layer frame (near → subject → far). Each item is placed once per shot in world
 * space, on the ground, under a point of the opening frame (sx, sy in -1..1 of the frame, d metres along the
 * view), so it slides past with real parallax as the camera drifts and the focus pull leaves it soft.
 */
export type NearKind = 'plant' | 'lamp' | 'books' | 'apple' | 'crate' | 'hydrant' | 'mailbox' | 'planter' | 'stool';
/** sx, sy: where the item's base sits in the opening frame. desk: stand it on a near desk corner at that point (indoors);
 * otherwise it stands on the ground where that screen point meets the floor (d caps the distance). */
export type Near = {kind: NearKind; sx: number; sy: number; d: number; s?: number; rot?: number; desk?: boolean};

const ASPECT = 1080 / 1920;
export function nearPos(cam: Cam, n: Near, ground: number): [number, number, number] {
  const c = new THREE.PerspectiveCamera(cam.fov, ASPECT, 0.05, 100);
  c.position.set(cam.x, cam.y, cam.z); c.lookAt(cam.tx, cam.ty, cam.tz); c.updateMatrixWorld();
  const dir = new THREE.Vector3(n.sx, n.sy, 0.5).unproject(c).sub(c.position).normalize();
  if (!n.desk && dir.y < -1e-3) {
    const hit = (ground - cam.y) / dir.y; // distance to the floor along this ray
    if (hit <= n.d * 1.6) return [cam.x + dir.x * hit, ground, cam.z + dir.z * hit];
  }
  const p = dir.multiplyScalar(n.d).add(c.position);
  return [p.x, n.desk ? p.y : ground, p.z];
}
/** near desk corner (real scanned table wood) whose top is at the item's base */
export const Desk: React.FC<{top: number; ground: number}> = ({top, ground}) => {
  const wood = React.useMemo(() => new THREE.MeshPhysicalMaterial({map: tex('wood_table_diff.jpg', [1, 1]), normalMap: tex('wood_table_nor_gl.jpg', [1, 1], false), roughnessMap: tex('wood_table_rough.jpg', [1, 1], false), color: '#e0b080', clearcoat: 0.6, clearcoatRoughness: 0.15}), []);
  const h = top - ground;
  return (
    <group position={[0, -h, 0]}>
      <mesh material={wood} position={[0, h - 0.025, 0]} castShadow receiveShadow><boxGeometry args={[1.1, 0.05, 0.7]} /></mesh>
      {[[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]].map(([x, z]) => <mesh key={`${x}${z}`} material={wood} position={[x, (h - 0.05) / 2, z]} castShadow><boxGeometry args={[0.05, h - 0.05, 0.05]} /></mesh>)}
    </group>
  );
};

/** a scanned wooden crate (Poly Haven CC0, lid left off) heaped with scanned apples */
const Crate: React.FC = () => (
  <group>
    <Prop url="assets/wooden_crate_02/wooden_crate_02_1k.gltf" skip="lid" size={0.8} axis="z" rotation={[0, Math.PI / 2, 0]} />
    {Array.from({length: 10}, (_, i) => (
      <Prop key={i} url="assets/food_apple_01/food_apple_01_1k.gltf" size={0.085} position={[-0.3 + (i % 5) * 0.15 + (i > 4 ? 0.06 : 0), 0.27 + (i % 2) * 0.012, i > 4 ? 0.06 : -0.06]} rotation={[0.3 * Math.sin(i * 3.1), i * 1.7, 0.2 * Math.cos(i * 2.3)]} />
    ))}
  </group>
);
const Stool: React.FC = () => {
  const wood = React.useMemo(() => new THREE.MeshStandardMaterial({map: tex('wood_table_diff.jpg', [1, 1]), normalMap: tex('wood_table_nor_gl.jpg', [1, 1], false), roughnessMap: tex('wood_table_rough.jpg', [1, 1], false), color: '#d0a070'}), []);
  return (
    <group>
      <mesh material={wood} position={[0, 0.66, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.05, 28]} /></mesh>
      {[0, 1, 2].map((k) => <mesh key={k} material={wood} position={[Math.cos(k * 2.1) * 0.13, 0.32, Math.sin(k * 2.1) * 0.13]} rotation={[Math.sin(k * 2.1) * 0.12, 0, -Math.cos(k * 2.1) * 0.12]} castShadow><cylinderGeometry args={[0.02, 0.025, 0.66, 10]} /></mesh>)}
      <group position={[0, 0.69, 0]}>
        <Prop url="assets/book_encyclopedia_set_01/book_encyclopedia_set_01_1k.gltf" size={0.3} axis="x" />
      </group>
    </group>
  );
};

const ItemOf: React.FC<{n: Near}> = ({n}) => {
  switch (n.kind) {
    case 'plant': return <Prop url="assets/potted_plant_02/potted_plant_02_1k.gltf" size={0.9} />;
    case 'lamp': return <Prop url="assets/desk_lamp_arm_01/desk_lamp_arm_01_1k.gltf" size={0.7} />;
    case 'books': return <Prop url="assets/book_encyclopedia_set_01/book_encyclopedia_set_01_1k.gltf" size={0.4} axis="x" />;
    case 'apple': return <Prop url="assets/food_apple_01/food_apple_01_1k.gltf" size={0.1} />;
    case 'crate': return <Ink width={0.012}><Crate /></Ink>;
    case 'stool': return <Stool />;
    case 'hydrant': return <Ink width={0.012}><Hydrant position={[0, 0, 0]} /></Ink>;
    case 'mailbox': return <Ink width={0.012}><Mailbox position={[0, 0, 0]} /></Ink>;
    case 'planter': return <Ink width={0.012}><Planter position={[0, 0, 0]} /></Ink>;
  }
};

export const NearLayer: React.FC<{cam0: Cam; items?: Near[]; ground?: number}> = ({cam0, items, ground = 0}) => {
  if (!items) return null;
  return (
    <>
      {items.map((n, i) => (
        <group key={i} position={nearPos(cam0, n, ground)} rotation={[0, n.rot ?? 0, 0]}>
          {n.desk && <Desk top={nearPos(cam0, n, ground)[1]} ground={ground} />}
          <group scale={n.s ?? 1}><Real><ItemOf n={n} /></Real></group>
        </group>
      ))}
    </>
  );
};
