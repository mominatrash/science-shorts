// ep34's copy of crumple/card.tsx that draws with fig34 (the walk with knees); it shares the camera context with the original.
import React, {useContext, useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {CW, CH, PPM, Face, Look, Pose, drawFig, handAt, Arm} from './fig34';

/** camera position of the current frame (cards face it; useThree's camera is only moved in a layout effect) */
import {CamPos} from '../crumple/card';
export {CamPos};

/**
 * A flat figure on a camera-facing card. The canvas is redrawn only when the pose/face key changes.
 * Optional soft contact pool under the feet (interiors) or a real cast shadow (sunlit exteriors).
 */
export const Fig: React.FC<{
  look: Look; pose: Pose; face: Face; position: [number, number, number]; scale?: number; flip?: number;
  pool?: number; castShadow?: boolean; sunYaw?: number; extra?: (c: CanvasRenderingContext2D) => void;
}> = ({look, pose, face, position, scale = 1, flip = 1, pool = 0.35, castShadow = false, sunYaw = 0, extra}) => {
  const cp = useContext(CamPos);
  const {cv, tex, mat, depth, geo} = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = Math.round(CW * PPM); cv.height = Math.round(CH * PPM);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide, toneMapped: false, color: new THREE.Color(1.06, 1.06, 1.06)});
    const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5});
    const geo = new THREE.PlaneGeometry(CW, CH);
    geo.translate(0, CH / 2 - 0.05, 0);
    return {cv, tex, mat, depth, geo};
  }, []);
  useEffect(() => () => { tex.dispose(); mat.dispose(); depth.dispose(); geo.dispose(); }, [tex, mat, depth, geo]);
  const key = JSON.stringify([pose, face, look.hat, look.hair]);
  if ((cv as unknown as {_k?: string})._k !== key) {
    const c = cv.getContext('2d')!;
    drawFig(c, look, pose, face);
    extra?.(c);
    (cv as unknown as {_k?: string})._k = key;
    tex.needsUpdate = true;
  }
  const yaw = Math.atan2(cp[0] - position[0], cp[2] - position[2]);
  return (
    <>
      <mesh geometry={geo} material={mat} position={position} rotation={[0, yaw, 0]} scale={[scale * flip, scale, scale]} renderOrder={2} />
      {castShadow && (
        <mesh geometry={geo} position={position} rotation={[0, sunYaw, 0]} scale={[scale * 0.8, scale, scale]} castShadow customDepthMaterial={depth}>
          <meshBasicMaterial colorWrite={false} depthWrite={false} transparent opacity={0} />
        </mesh>
      )}
      {pool > 0 && <ContactPool position={[position[0], position[1] + 0.006, position[2]]} r={0.42 * scale} opacity={pool} />}
    </>
  );
};

let poolTex: THREE.Texture | null = null;
const getPool = () => {
  if (poolTex) return poolTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, 'rgba(30,24,40,0.85)'); r.addColorStop(0.5, 'rgba(30,24,40,0.4)'); r.addColorStop(1, 'rgba(30,24,40,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  poolTex = new THREE.CanvasTexture(c);
  return poolTex;
};
export const ContactPool: React.FC<{position: [number, number, number]; r: number; opacity: number; sy?: number}> = ({position, r, opacity, sy = 0.45}) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[r * 2, r * 2 * sy, 1]} renderOrder={1}>
    <planeGeometry />
    <meshBasicMaterial map={getPool()} transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

/** world position of a figure's hand (card faces the camera) */
export function handWorld(cp: [number, number, number], pos: [number, number, number], side: 1 | -1, a: Arm, pose: Pose, scale = 1, flip = 1) {
  const h = handAt(side, a, pose);
  const yaw = Math.atan2(cp[0] - pos[0], cp[2] - pos[2]);
  const lx = h.hx * scale * flip, ly = h.hy * scale;
  return new THREE.Vector3(pos[0] + Math.cos(yaw) * lx, pos[1] + ly, pos[2] - Math.sin(yaw) * lx);
}
