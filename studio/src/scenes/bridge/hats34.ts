// ep34 · hats and the musket the cartoon kit doesn't have, built the kit's way (kit34/character/hats.ts):
// painted volumes of revolution with a thick ink shell. Head coordinates: origin at the head centre, +y up, +z the face, unit D.
import * as THREE from 'three';
import {INK, inkMat, paintMat} from '../../kit34/character/paint';

type K3 = [number, number, number];
type P2 = [number, number];
export type Hat34 =
  | {t: 'shako'; color: string; plate: string; pom: string} // 1831 infantry: tall black cap with a peak, a brass plate and a pompom
  | {t: 'helmet'; color: string} // today's army
  | {t: 'peaked'; color: string; band: string} // the officer's cap
  | {t: 'ball'; color: string; brim: string} // a baseball cap in the crowd
  | {t: 'beanie'; color: string; band: string; pom?: string} // a knitted hat, its edge turned up
  | {t: 'flat'; color: string}; // a tweed flat cap

const cache = new Map<string, THREE.Object3D>();

function lathe(profile: P2[], seg: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], n = profile.length, W = seg + 1;
  for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
    const phi = (j / seg) * Math.PI * 2 - Math.PI, [r, y] = profile[i];
    pos.push(r * Math.sin(phi), y, r * Math.cos(phi));
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * W + j, b = a + W, c = a + 1, d = b + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const inflate = (p: P2[], T: number): P2[] => p.map((q, i) => {
  const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
  return [Math.max(0, q[0] - ty * T), q[1] + tx * T] as P2;
});
const painted = (color: string, light: K3, shade: [number, number, number] = [0.74, 0.6, 0.62]) =>
  paintMat({color, shade, bright: 0.04, rim: 0.1, sheen: 0.5, paint: 1, light, side: THREE.DoubleSide});
/** a solid of revolution with its ink shell */
const shell = (g: THREE.Group, prof: P2[], color: string, light: K3, shade?: [number, number, number]) => {
  g.add(new THREE.Mesh(lathe(prof, 48), painted(color, light, shade)), new THREE.Mesh(lathe(inflate(prof, 0.04), 48), inkMat(INK, THREE.BackSide)));
};
/** a ball with an ink shell (pompom, plate, knob) */
const blob = (g: THREE.Group, p: K3, s: K3, color: string, light: K3) => {
  const ball = new THREE.SphereGeometry(1, 16, 12);
  const a = new THREE.Mesh(ball, painted(color, light, [0.8, 0.62, 0.5])); a.position.set(...p); a.scale.set(...s);
  const b = new THREE.Mesh(ball, inkMat(INK, THREE.BackSide)); b.position.set(...p); b.scale.set(s[0] + 0.03, s[1] + 0.03, s[2] + 0.03);
  g.add(a, b);
};
/** a peak (visor): half a flat disc out over the face */
const peak = (g: THREE.Group, r: number, y: number, z: number, tilt: number, color: string, light: K3) => {
  const geo = new THREE.CylinderGeometry(r, r, 0.035, 28, 1, false, -Math.PI / 2, Math.PI);
  const a = new THREE.Mesh(geo, painted(color, light, [0.66, 0.6, 0.78])); a.position.set(0, y, z); a.scale.set(1, 1, 0.62); a.rotation.x = tilt;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.08, 28, 1, false, -Math.PI / 2, Math.PI), inkMat(INK, THREE.BackSide));
  b.position.copy(a.position); b.scale.copy(a.scale); b.rotation.copy(a.rotation); g.add(a, b);
};

const SHAKO: P2[] = [[0, 0.66], [0.44, 0.66], [0.49, 0.64], [0.5, 0.6], [0.47, 0.02], [0.46, 0.0], [0, 0.0]];
const HELMET: P2[] = [[0, 0.44], [0.2, 0.42], [0.38, 0.34], [0.5, 0.2], [0.56, 0.06], [0.62, 0.0], [0.64, -0.03], [0.58, -0.04], [0, -0.04]];
const PEAKED: P2[] = [[0, 0.3], [0.5, 0.3], [0.58, 0.27], [0.56, 0.22], [0.47, 0.13], [0.45, 0.0], [0, 0.0]];
const BALL: P2[] = [[0, 0.3], [0.22, 0.28], [0.37, 0.2], [0.46, 0.08], [0.47, 0.0], [0, 0.0]];
const BEANIE: P2[] = [[0, 0.4], [0.2, 0.38], [0.36, 0.3], [0.46, 0.16], [0.49, 0.02], [0.49, -0.02], [0, -0.02]];
const BEANIE_BAND: P2[] = [[0, 0.14], [0.5, 0.14], [0.52, 0.1], [0.52, -0.04], [0.5, -0.06], [0, -0.06]];
const FLAT: P2[] = [[0, 0.2], [0.3, 0.2], [0.46, 0.15], [0.52, 0.07], [0.5, 0.0], [0, 0.0]];

export function makeHat34(o: Hat34, light: K3): THREE.Object3D {
  const k = JSON.stringify([o, light]); const y = cache.get(k); if (y) return y.clone();
  const g = new THREE.Group();
  if (o.t === 'shako') {
    shell(g, SHAKO, o.color, light, [0.62, 0.58, 0.8]);
    peak(g, 0.44, 0.02, 0.1, 0.25, o.color, light);
    blob(g, [0, 0.3, 0.49], [0.13, 0.15, 0.04], o.plate, light);
    blob(g, [0, 0.76, 0.34], [0.09, 0.11, 0.09], o.pom, light);
    g.position.y = 0.2; g.rotation.x = -0.12;
  } else if (o.t === 'helmet') {
    shell(g, HELMET, o.color, light, [0.66, 0.6, 0.7]);
    g.position.y = 0.12; g.rotation.x = -0.12;
  } else if (o.t === 'peaked') {
    shell(g, PEAKED, o.color, light, [0.66, 0.6, 0.76]);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.462, 0.455, 0.1, 40, 1, true), painted(o.band, light)); band.position.y = 0.06; g.add(band);
    peak(g, 0.4, 0.0, 0.12, 0.3, '#2a2622', light);
    g.position.y = 0.22; g.rotation.x = -0.1;
  } else if (o.t === 'beanie') {
    shell(g, BEANIE, o.color, light, [0.7, 0.6, 0.7]);
    shell(g, BEANIE_BAND, o.band, light, [0.7, 0.6, 0.7]);
    if (o.pom) blob(g, [0, 0.44, 0], [0.11, 0.1, 0.11], o.pom, light);
    g.position.y = 0.17; g.rotation.x = -0.12;
  } else if (o.t === 'flat') {
    // tipped forward, its front pulled down to a short stiff peak
    const c = new THREE.Group(); shell(c, FLAT, o.color, light, [0.68, 0.6, 0.72]); c.scale.set(1, 1, 1.08); c.position.z = 0.03; g.add(c);
    peak(g, 0.4, 0.02, 0.1, 0.16, o.color, light);
    g.position.y = 0.26; g.rotation.x = -0.2;
  } else {
    shell(g, BALL, o.color, light);
    peak(g, 0.42, 0.01, 0.2, 0.12, o.brim, light);
    blob(g, [0, 0.3, 0], [0.05, 0.035, 0.05], o.color, light);
    g.position.y = 0.2; g.rotation.x = -0.1;
  }
  cache.set(k, g); return g.clone();
}

/** the 1831 musket (Brown Bess), D units along +y from the butt: a wooden stock, a dark barrel, brass bands and a bayonet */
export function makeMusket(light: K3): THREE.Object3D {
  const k = 'musket|' + light.join(','); const y = cache.get(k); if (y) return y.clone();
  const g = new THREE.Group(), inner = inkMat(INK, THREE.BackSide);
  const part = (rTop: number, rBot: number, y0: number, y1: number, color: string, flat = 1) => {
    const geo = new THREE.CylinderGeometry(rTop, rBot, y1 - y0, 10);
    const a = new THREE.Mesh(geo, painted(color, light, [0.7, 0.58, 0.6])); a.position.y = (y0 + y1) / 2; a.scale.z = flat;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(rTop + 0.026, rBot + 0.026, y1 - y0 + 0.04, 10), inner); b.position.copy(a.position); b.scale.z = flat;
    g.add(a, b);
  };
  part(0.05, 0.085, 0, 0.55, '#7a4424', 0.55); // butt
  part(0.04, 0.05, 0.55, 1.7, '#8a4e2a', 0.8); // fore-stock
  part(0.026, 0.03, 1.0, 2.75, '#4d525c'); // barrel
  part(0.034, 0.034, 1.25, 1.31, '#d9a640'); // brass bands
  part(0.034, 0.034, 1.62, 1.68, '#d9a640');
  part(0.004, 0.016, 2.72, 3.25, '#c3c7cf'); // bayonet
  cache.set(k, g); return g.clone();
}
