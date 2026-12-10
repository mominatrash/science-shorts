import React, {useMemo} from 'react';
import * as THREE from 'three';
import {normalFromHeight, paintTex} from './pbr';
import {canvasTex, img, tex} from './office';
import {carScans} from './car';

/*
 * Detailed road wheels, built in code so they stay clean, match both cars and follow the crumple.
 * Wheel axis = z, outer face = +z, centre at the origin, metres.
 *  - ClassicWheel: 1950s bias-ply whitewall (6.70-15) with zig-zag rib tread, raised sidewall lettering,
 *    chrome full wheel cover with fluted ring, a band in the body colour, enamel centre badge, valve stem.
 *  - ModernWheel: low-profile 225/45 R18 with an asymmetric tread, raised lettering, five twin-spoke
 *    two-tone alloy (machined faces, dark sides), lug bolts, drilled brake disc and a red caliper.
 * The tread grooves are real geometry (the silhouette shows them); lettering is a normal map.
 */

type P2 = [number, number]; // [radius, z]

/** smooth curve through control points, resampled evenly every `step` metres */
function sample(ctrl: P2[], step: number): P2[] {
  const c = new THREE.CatmullRomCurve3(ctrl.map(([r, z]) => new THREE.Vector3(r, z, 0)), false, 'centripetal');
  const n = Math.max(2, Math.ceil(c.getLength() / step));
  return c.getSpacedPoints(n).map((p) => [p.x, p.y] as P2);
}
const join = (...parts: P2[][]) => parts.reduce<P2[]>((a, p) => (a.length ? a.concat(p.slice(1)) : p.slice()), []);

/**
 * Surface of revolution about z. A profile running with r increasing faces +z; z decreasing at the
 * tread faces outward. u goes round mirrored so lettering reads correctly from outside; v by arc length.
 * disp(r, z, th) → [dr, dz] moves each vertex (tread grooves, cover flutes).
 */
function revolve(prof: P2[], N: number, disp?: (r: number, z: number, th: number) => [number, number] | [number, number, number]) {
  const M = prof.length;
  const len = [0];
  for (let j = 1; j < M; j++) len.push(len[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
  const L = len[M - 1] || 1;
  const pos = new Float32Array((N + 1) * M * 3), uv = new Float32Array((N + 1) * M * 2), col = new Float32Array((N + 1) * M * 3).fill(1);
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    for (let j = 0; j < M; j++) {
      let [r, z] = prof[j];
      const k = i * M + j;
      if (disp) { const [dr, dz, cav = 0] = disp(r, z, th); r += dr; z += dz; col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = 1 - 0.75 * cav; }
      pos[k * 3] = r * c; pos[k * 3 + 1] = r * s; pos[k * 3 + 2] = z;
      uv[k * 2] = 1 - i / N; uv[k * 2 + 1] = len[j] / L;
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) {
    const a = i * M + j, b = (i + 1) * M + j, c = a + 1, d = b + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // close the seam: the first and last ring share their normals
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let j = 0; j < M; j++) {
    const a = j, b = N * M + j;
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const band = (d: number, w: number) => 1 - sm(w * 0.55, w * 1.15, Math.abs(d));
const rep = (x: number, p: number) => x - p * Math.round(x / p); // signed distance to the nearest multiple of p
const zig = (x: number) => 2 * Math.abs(x - Math.floor(x + 0.5)) * 2 - 1; // triangle wave −1..1

type TyreSpec = {
  key: string; R: number; bead: number; bw: number; bulge: number; tw: number; rc: number; N: number;
  groove: (s: number, z: number) => number; depth: number;
};
/** a tyre in three pieces: outer sidewall (its own uv for lettering), tread with rounded shoulders, inner sidewall */
function tyreGeos(t: TyreSpec) {
  const {R, bead, bw, bulge, tw, rc} = t;
  const sideCtrl: P2[] = [[bead, bw], [bead + 0.014, bw + 0.016], [(bead + R) / 2, bulge], [R - rc - 0.022, tw + 0.006], [R - rc, tw]];
  const side = sample(sideCtrl, 0.004);
  const arc = (sz: number): P2[] => Array.from({length: 9}, (_, k) => {
    const a = (k / 8) * Math.PI / 2; // 0: pointing +z (sidewall end) → π/2: pointing +r (tread)
    return [R - rc + rc * Math.sin(a), sz * (tw - rc + rc * Math.cos(a))] as P2;
  });
  const crown = (z: number) => R - 0.003 * (z / tw) ** 2;
  const flat: P2[] = [];
  const zf = tw - rc;
  for (let z = zf; z > -zf; z -= 0.0018) flat.push([crown(z), z]);
  flat.push([crown(-zf), -zf]);
  const tread = join(arc(1), flat, arc(-1).reverse());
  const inner = side.slice().reverse().map(([r, z]) => [r, -z] as P2);
  const disp = (r: number, z: number, th: number): [number, number, number] => {
    if (r < R - rc * 0.7 || Math.abs(z) > zf + rc * 0.3) return [0, 0, 0];
    const edge = 1 - sm(zf - 0.004, zf + rc * 0.3, Math.abs(z));
    const g = t.groove(th * R, z) * edge;
    return [-t.depth * g, 0, g];
  };
  return {
    side: revolve(side, Math.round(t.N / 3)),
    tread: revolve(tread, t.N, disp),
    inner: revolve(inner, Math.round(t.N / 3)),
    // radius → v on the outer sidewall (for painting the lettering canvas)
    vOf: (r: number) => {
      const len = [0];
      for (let j = 1; j < side.length; j++) len.push(len[j - 1] + Math.hypot(side[j][0] - side[j - 1][0], side[j][1] - side[j - 1][1]));
      const L = len[len.length - 1];
      for (let j = 1; j < side.length; j++) if (side[j][0] >= r) {
        const f = (r - side[j - 1][0]) / (side[j][0] - side[j - 1][0] || 1);
        return (len[j - 1] + f * (len[j] - len[j - 1])) / L;
      }
      return 1;
    },
  };
}

// 1950s rib tread: four zig-zag grooves round the crown, square lug notches on the shoulders
const CLASSIC: TyreSpec = {
  key: 'classic', R: 0.4, bead: 0.262, bw: 0.086, bulge: 0.118, tw: 0.1, rc: 0.026, N: 900, depth: 0.009,
  groove: (s, z) => {
    let g = 0;
    for (const z0 of [-0.054, -0.018, 0.018, 0.054]) g = Math.max(g, band(z - (z0 + 0.0055 * zig(s / 0.026)), 0.0034));
    if (Math.abs(z) > 0.068) g = Math.max(g, band(rep(s, 0.03), 0.0042));
    return g;
  },
};
// modern asymmetric tread: four straight channels, raked shoulder grooves, half-width notches on the middle ribs
const MODERN: TyreSpec = {
  key: 'modern', R: 0.36, bead: 0.248, bw: 0.112, bulge: 0.124, tw: 0.118, rc: 0.013, N: 900, depth: 0.0075,
  groove: (s, z) => {
    let g = 0;
    for (const z0 of [-0.07, -0.024, 0.024, 0.07]) g = Math.max(g, band(z - z0, 0.0058));
    const az = Math.abs(z);
    if (az > 0.078) g = Math.max(g, band(rep(s + 0.35 * (az - 0.078) * Math.sign(z), 0.031), 0.0036));
    if (az > 0.034 && az < 0.06) g = Math.max(g, 0.7 * band(rep(s - 0.55 * z, 0.029), 0.0026) * sm(0.034, 0.04, az));
    return g;
  },
};

const geoCache = new Map<string, ReturnType<typeof tyreGeos>>();
const tyre = (t: TyreSpec) => { let g = geoCache.get(t.key); if (!g) { g = tyreGeos(t); geoCache.set(t.key, g); } return g; };

/** sidewall artwork: colour (whitewall, slightly lighter raised letters) or height (letters and ribs white) */
type Mode = 'h' | 'c' | 's'; // height map / colour / dark cavity pass
type Lettering = (c: CanvasRenderingContext2D, y: (r: number) => number, m: Mode) => void;
const pick = (m: Mode, h: string, c: string) => (m === 'h' ? h : m === 's' ? '#000' : c);
const SIDE_W = 4096, SIDE_H = 512;
function sideMaps(key: string, vOf: (r: number) => number, draw: Lettering) {
  const y = (r: number) => (1 - vOf(r)) * SIDE_H;
  const map = paintTex(`tyreside_${key}`, SIDE_W, SIDE_H, (c) => {
    c.fillStyle = '#1c1b1f'; c.fillRect(0, 0, SIDE_W, SIDE_H);
    // cavity: a soft dark rim round every raised line, so the lettering reads in shade as well as in sun
    c.save(); c.filter = 'blur(4px)'; c.globalAlpha = 0.85; draw(c, y, 's'); c.restore();
    draw(c, y, 'c');
    // road dust and wear from the concrete scan, light
    c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.22; c.filter = 'grayscale(1) contrast(1.4) brightness(1.25)';
    c.drawImage(img('concrete_floor_worn_001_diff.jpg')!, 0, 0, SIDE_W, SIDE_H);
    c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }, [2, 1]);
  const normalMap = normalFromHeight(`tyreside_${key}`, SIDE_W, SIDE_H, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, SIDE_W, SIDE_H);
    c.filter = 'blur(1.2px)';
    draw(c, y, 'h');
    c.filter = 'none';
  }, 3, [2, 1]);
  return {map, normalMap};
}
/** text set along the sidewall: centred on x, baseline at radius r0, cap height capH metres */
function ringText(c: CanvasRenderingContext2D, y: (r: number) => number, text: string, x: number, r0: number, r1: number, weight = 900, spacing = 0) {
  const h = y(r0) - y(r1);
  c.save();
  c.font = `${weight} ${Math.round(h * 1.38)}px Cairo`;
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  (c as unknown as {letterSpacing: string}).letterSpacing = `${spacing}px`;
  c.fillText(text, x, y(r0));
  c.restore();
}

const classicLettering: Lettering = (c, y, m) => {
  // whitewall band (flat, so only in the colour map), with thin raised beads at its edges
  if (m === 'c') {
    const g = c.createLinearGradient(0, y(0.347), 0, y(0.291));
    g.addColorStop(0, '#d9d6cf'); g.addColorStop(0.08, '#f2efe8'); g.addColorStop(0.92, '#f0ede5'); g.addColorStop(1, '#d2cec6');
    c.fillStyle = g; c.fillRect(0, y(0.347), SIDE_W, y(0.291) - y(0.347));
  }
  c.fillStyle = pick(m, '#b0b0b0', '#3a393e');
  for (const r of [0.289, 0.349]) c.fillRect(0, y(r + 0.0013), SIDE_W, y(r - 0.0013) - y(r + 0.0013));
  // rim protector rib at the bead, and a band of fine concentric ribs between the lettering and the shoulder
  c.fillStyle = pick(m, '#ffffff', '#444348');
  c.fillRect(0, y(0.273), SIDE_W, y(0.267) - y(0.273));
  c.fillStyle = pick(m, '#8a8a8a', '#38373c');
  for (let r = 0.376; r < 0.388; r += 0.0024) c.fillRect(0, y(r + 0.0006), SIDE_W, y(r - 0.0006) - y(r + 0.0006));
  c.fillStyle = pick(m, '#ffffff', '#55545a');
  // raised lettering on the black ring above the whitewall
  ringText(c, y, 'MIZWALA', SIDE_W * 0.25, 0.356, 0.372, 900, 26);
  ringText(c, y, 'SUPER  CUSHION', SIDE_W * 0.62, 0.357, 0.369, 800, 14);
  ringText(c, y, '6.70 - 15', SIDE_W * 0.9, 0.357, 0.369, 800, 10);
};
const modernLettering: Lettering = (c, y, m) => {
  c.fillStyle = pick(m, '#ffffff', '#3e3d42');
  c.fillRect(0, y(0.26), SIDE_W, y(0.253) - y(0.26)); // rim protector
  // fine concentric ribs (the brand band texture) under the big letters, and a ribbed ring near the shoulder
  c.fillStyle = pick(m, '#7a7a7a', '#2f2e33');
  for (let r = 0.282; r < 0.334; r += 0.0028) c.fillRect(SIDE_W * 0.12, y(r + 0.0007), SIDE_W * 0.26, y(r - 0.0007) - y(r + 0.0007));
  for (let r = 0.338; r < 0.346; r += 0.002) c.fillRect(0, y(r + 0.0005), SIDE_W, y(r - 0.0005) - y(r + 0.0005));
  c.fillStyle = pick(m, '#ffffff', '#55545a');
  ringText(c, y, 'MIZWALA', SIDE_W * 0.25, 0.293, 0.322, 900, 30);
  ringText(c, y, 'SPORT  MAX', SIDE_W * 0.58, 0.298, 0.314, 800, 16);
  ringText(c, y, '225/45 R18  94Y', SIDE_W * 0.84, 0.299, 0.312, 700, 8);
  ringText(c, y, 'DOT  4825', SIDE_W * 0.7, 0.268, 0.276, 700, 6);
};

// ---------------- rims ----------------
const rimCache = new Map<string, Record<string, THREE.BufferGeometry>>();
function classicRim() {
  let g = rimCache.get('classic'); if (g) return g;
  // chrome lip of the steel rim at the bead
  const lip = revolve(sample([[0.232, 0.084], [0.248, 0.095], [0.262, 0.094], [0.27, 0.085]], 0.002), 160);
  // full wheel cover: domed centre, stepped ring, fluted cone, a painted band, rolled outer edge
  const dome = revolve(sample([[0.0, 0.166], [0.03, 0.163], [0.055, 0.154], [0.07, 0.142], [0.074, 0.13], [0.09, 0.127], [0.1, 0.131], [0.11, 0.127], [0.116, 0.124]], 0.002), 160);
  const flutes = revolve(sample([[0.116, 0.124], [0.16, 0.116], [0.199, 0.104]], 0.002), 480,
    (r, _z, th) => [0, 0.0032 * Math.cos(th * 30) * Math.sin(Math.PI * Math.min(1, Math.max(0, (r - 0.118) / 0.08)))]);
  const paint = revolve(sample([[0.199, 0.104], [0.206, 0.11], [0.22, 0.111], [0.227, 0.108]], 0.002), 160);
  const edge = revolve(sample([[0.227, 0.108], [0.232, 0.104], [0.238, 0.097], [0.24, 0.092]], 0.002), 160);
  const drum = new THREE.CylinderGeometry(0.21, 0.21, 0.12, 40); drum.rotateX(Math.PI / 2);
  const stem = new THREE.CylinderGeometry(0.0045, 0.0055, 0.034, 12); stem.rotateX(Math.PI / 2);
  const stemCap = new THREE.CylinderGeometry(0.0052, 0.0052, 0.01, 12); stemCap.rotateX(Math.PI / 2);
  g = {lip, dome, flutes, paint, edge, drum, stem, stemCap};
  rimCache.set('classic', g); return g;
}
function modernRim() {
  let g = rimCache.get('modern'); if (g) return g;
  // barrel (seen through the spokes, faces the axle) and the machined outer lip
  const barrel = revolve([[0.238, -0.105], [0.238, 0.07], [0.242, 0.09]], 120);
  const lip = revolve(sample([[0.236, 0.09], [0.242, 0.101], [0.254, 0.103], [0.262, 0.098], [0.264, 0.09]], 0.002), 160);
  // one spoke arm: tapered bar along +x, bevelled, raked so the hub sits 45 mm deeper than the rim (concave face)
  // one Y spoke: a single wide root from the hub that splits into two arms meeting the rim 52 mm apart
  const s = new THREE.Shape();
  s.moveTo(0.05, -0.024); s.lineTo(0.125, -0.022); s.lineTo(0.243, -0.054); s.quadraticCurveTo(0.249, -0.04, 0.243, -0.027);
  s.lineTo(0.155, -0.006); s.quadraticCurveTo(0.145, 0, 0.155, 0.006);
  s.lineTo(0.243, 0.027); s.quadraticCurveTo(0.249, 0.04, 0.243, 0.054); s.lineTo(0.125, 0.022); s.lineTo(0.05, 0.024); s.lineTo(0.05, -0.024);
  const arm = new THREE.ExtrudeGeometry(s, {depth: 0.026, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.0035, bevelSegments: 3, curveSegments: 10});
  arm.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0.2, 0, 1, 0.019, 0, 0, 0, 1)); // z += 0.2·x (rake) + offset
  const hub = revolve(sample([[0.0, 0.072], [0.03, 0.071], [0.06, 0.066], [0.075, 0.058], [0.085, 0.05]], 0.002), 120);
  const cap = revolve(sample([[0.0, 0.08], [0.022, 0.079], [0.03, 0.075], [0.032, 0.07]], 0.0015), 80);
  const bolt = new THREE.CylinderGeometry(0.0105, 0.0105, 0.016, 6); bolt.rotateX(Math.PI / 2);
  const boltTip = new THREE.SphereGeometry(0.008, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); boltTip.rotateX(Math.PI / 2);
  // drilled brake disc and its hat
  const ds = new THREE.Shape(); ds.absarc(0, 0, 0.2, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.095, 0, Math.PI * 2, true); ds.holes.push(hole);
  for (let i = 0; i < 36; i++) for (const [k, r] of [[0, 0.125], [1, 0.15], [2, 0.175]] as [number, number][]) {
    const a = (i / 36) * Math.PI * 2 + k * 0.06;
    const hp = new THREE.Path(); hp.absarc(Math.cos(a) * r, Math.sin(a) * r, 0.0042, 0, Math.PI * 2, true); ds.holes.push(hp);
  }
  const disc = new THREE.ExtrudeGeometry(ds, {depth: 0.026, bevelEnabled: false, curveSegments: 48}); disc.translate(0, 0, -0.03);
  const hat = revolve(sample([[0.0, 0.0], [0.07, 0.0], [0.09, -0.004], [0.098, -0.02]], 0.003), 64);
  // caliper: a bevelled block bent round the disc rim, straddling it
  const cs = new THREE.Shape(); const a0 = Math.PI * 0.72, a1 = Math.PI * 0.9;
  cs.absarc(0, 0, 0.232, a0, a1, false); cs.absarc(0, 0, 0.158, a1, a0, true);
  const caliper = new THREE.ExtrudeGeometry(cs, {depth: 0.062, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 3, curveSegments: 24});
  caliper.translate(0, 0, -0.045);
  g = {barrel, lip, arm, hub, cap, bolt, boltTip, disc, hat, caliper};
  rimCache.set('modern', g); return g;
}

// ---------------- materials ----------------
function useWheelMats(kind: 'classic' | 'modern', paint: string) {
  return useMemo(() => {
    const S = carScans();
    const t = kind === 'classic' ? tyre(CLASSIC) : tyre(MODERN);
    const side = sideMaps(kind, t.vOf, kind === 'classic' ? classicLettering : modernLettering);
    const grain = tex('concrete_floor_worn_001_nor_gl.jpg', [14, 1], false);
    const rubber = {
      side: new THREE.MeshStandardMaterial({map: side.map, normalMap: side.normalMap, normalScale: new THREE.Vector2(1.3, 1.3), roughness: 0.6, envMapIntensity: 1.4}),
      tread: new THREE.MeshStandardMaterial({color: '#2a292e', vertexColors: true, roughness: 0.85, roughnessMap: S.rubber, normalMap: grain, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.2}),
    };
    const chrome = new THREE.MeshPhysicalMaterial({color: '#f2f4f7', metalness: 1, roughness: 0.1, roughnessMap: S.chromeRough, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: 0.03});
    if (kind === 'classic') {
      const badge = canvasTex('wheel_badge', 256, 256, (c) => {
        const g = c.createRadialGradient(128, 110, 10, 128, 128, 128); g.addColorStop(0, '#d8303a'); g.addColorStop(1, '#7c0f17');
        c.fillStyle = g; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill();
        c.strokeStyle = '#e8c97a'; c.lineWidth = 16; c.beginPath(); c.arc(128, 128, 116, 0, 7); c.stroke();
        c.fillStyle = '#f1d78e'; c.font = '900 150px Cairo'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', 128, 140);
      });
      return {
        ...rubber, chrome,
        paint: new THREE.MeshPhysicalMaterial({color: paint, metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08}),
        badge: new THREE.MeshPhysicalMaterial({map: badge, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03}),
        drum: new THREE.MeshStandardMaterial({color: '#2a2826', roughness: 0.8, metalness: 0.5, normalMap: S.pits}),
        stem: new THREE.MeshStandardMaterial({color: '#141416', roughness: 0.7}),
      };
    }
    const decal = canvasTex('caliper_decal', 512, 128, (c) => {
      c.clearRect(0, 0, 512, 128); c.fillStyle = '#ffffff'; c.font = '900 92px Cairo'; c.textAlign = 'center'; c.textBaseline = 'middle';
      (c as unknown as {letterSpacing: string}).letterSpacing = '10px'; c.fillText('MIZWALA', 256, 70);
    });
    return {
      ...rubber, chrome,
      machined: new THREE.MeshPhysicalMaterial({color: '#e4e7eb', metalness: 1, roughness: 0.16, roughnessMap: S.chromeRough, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.2}),
      dark: new THREE.MeshPhysicalMaterial({color: '#2b2e33', metalness: 0.65, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.15}),
      barrel: new THREE.MeshStandardMaterial({color: '#4a4d52', metalness: 0.8, roughness: 0.45, side: THREE.DoubleSide}),
      disc: new THREE.MeshStandardMaterial({color: '#8d8f93', metalness: 0.9, roughness: 0.38, roughnessMap: S.smudge, normalMap: S.pits, normalScale: new THREE.Vector2(0.12, 0.12)}),
      hat: new THREE.MeshStandardMaterial({color: '#3a3b3e', metalness: 0.7, roughness: 0.5}),
      caliper: new THREE.MeshPhysicalMaterial({color: '#c3161f', metalness: 0.1, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06}),
      decal: new THREE.MeshBasicMaterial({map: decal, transparent: true, toneMapped: true, depthWrite: false}),
      capMat: new THREE.MeshPhysicalMaterial({color: '#111214', metalness: 0.4, roughness: 0.3, clearcoat: 1}),
    };
  }, [kind, paint]);
}

const NOINK = {ink: false};
type WheelProps = {side?: 1 | -1; paint?: string; shadow?: boolean};

/** 1950s whitewall on a chrome full wheel cover; radius 0.4 m (same as the old car's tyre) */
export const ClassicWheel: React.FC<WheelProps> = ({side = 1, paint = '#3fb3a8', shadow = true}) => {
  const t = tyre(CLASSIC), r = classicRim(), m = useWheelMats('classic', paint) as Record<string, THREE.Material>;
  const va = -0.35;
  return (
    <group rotation={[0, side < 0 ? Math.PI : 0, 0]}>
      <mesh geometry={t.side} material={m.side} castShadow={shadow} receiveShadow />
      <mesh geometry={t.tread} material={m.tread} castShadow={shadow} receiveShadow />
      <mesh geometry={t.inner} material={m.tread} castShadow={shadow} userData={NOINK} />
      <mesh geometry={r.drum} material={m.drum} userData={NOINK} />
      <mesh geometry={r.lip} material={m.chrome} userData={NOINK} />
      <mesh geometry={r.dome} material={m.chrome} userData={NOINK} />
      <mesh geometry={r.flutes} material={m.chrome} userData={NOINK} />
      <mesh geometry={r.paint} material={m.paint} userData={NOINK} />
      <mesh geometry={r.edge} material={m.chrome} userData={NOINK} />
      <mesh material={m.badge} position={[0, 0, 0.1665]} userData={NOINK}><circleGeometry args={[0.033, 48]} /></mesh>
      <group position={[Math.cos(va) * 0.236, Math.sin(va) * 0.236, 0.1]}>
        <mesh geometry={r.stem} material={m.stem} userData={NOINK} />
        <mesh geometry={r.stemCap} material={m.chrome} position={[0, 0, 0.02]} userData={NOINK} />
      </group>
    </group>
  );
};

/** low-profile tyre on a twin-spoke alloy with a drilled disc and red caliper; radius 0.36 m */
export const ModernWheel: React.FC<WheelProps> = ({side = 1, shadow = true}) => {
  const t = tyre(MODERN), r = modernRim(), m = useWheelMats('modern', '') as Record<string, THREE.Material>;
  const armMats = useMemo(() => [m.machined, m.dark], [m]);
  const ca = Math.PI * 0.81;
  return (
    <group rotation={[0, side < 0 ? Math.PI : 0, 0]}>
      <mesh geometry={t.side} material={m.side} castShadow={shadow} receiveShadow />
      <mesh geometry={t.tread} material={m.tread} castShadow={shadow} receiveShadow />
      <mesh geometry={t.inner} material={m.tread} castShadow={shadow} userData={NOINK} />
      <mesh geometry={r.barrel} material={m.barrel} userData={NOINK} />
      <mesh geometry={r.lip} material={m.machined} userData={NOINK} />
      {Array.from({length: 5}, (_, i) => (
        <mesh key={i} geometry={r.arm} material={armMats} rotation={[0, 0, (i / 5) * Math.PI * 2]} castShadow={shadow} userData={NOINK} />
      ))}
      <mesh geometry={r.hub} material={m.dark} userData={NOINK} />
      <mesh geometry={r.cap} material={m.capMat} userData={NOINK} />
      {Array.from({length: 5}, (_, i) => { const a = (i / 5) * Math.PI * 2 + Math.PI / 5; return (
        <group key={i} position={[Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.07]}>
          <mesh geometry={r.bolt} material={m.chrome} userData={NOINK} />
          <mesh geometry={r.boltTip} material={m.chrome} position={[0, 0, 0.008]} userData={NOINK} />
        </group>
      ); })}
      <mesh geometry={r.disc} material={m.disc} userData={NOINK} />
      <mesh geometry={r.hat} material={m.hat} userData={NOINK} />
      <mesh geometry={r.caliper} material={m.caliper} castShadow={shadow} userData={NOINK} />
      <mesh material={m.decal} position={[Math.cos(ca) * 0.195, Math.sin(ca) * 0.195, 0.0255]} rotation={[0, 0, ca - Math.PI / 2]} userData={NOINK}>
        <planeGeometry args={[0.085, 0.021]} />
      </mesh>
    </group>
  );
};
