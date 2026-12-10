import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {Ink} from './ink';
import {ClassicWheel} from './wheels';
import {normalFromHeight, paintTex, poolTex, rnd} from './pbr';
import {img, tex} from './office';

/*
 * A 1950s two-tone sedan built from shaped, densely subdivided rounded boxes, so its front can crumple
 * into real folds. Car length along +x (nose at +x), up = y, width = z. Units: metres, wheels on y = 0.
 * crush: 0..1 folds the front (x > X0) back like a pleated sheet.
 */
const L = 2.6; // half length
const X0 = 1.05; // crumple starts here

function smooth(a: number, b: number, x: number) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function hash(x: number) { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); }

/** rounded box → superellipsoid, then remapped by profile functions */
export function shapedBox(seg: [number, number, number], n: number, map: (px: number, py: number, pz: number) => [number, number, number]) {
  const g = new THREE.BoxGeometry(2, 2, 2, seg[0], seg[1], seg[2]);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
    const len = Math.hypot(a, b, c) || 1;
    const dx = a / len, dy = b / len, dz = c / len;
    const k = Math.pow(Math.pow(Math.abs(dx), n) + Math.pow(Math.abs(dy), n) + Math.pow(Math.abs(dz), n), 1 / n);
    const [x, y, z] = map(dx / k, dy / k, dz / k);
    p.setXYZ(i, x, y, z);
  }
  // weld the seams so normals come out smooth
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  const m = mergeVerts(g);
  m.computeVertexNormals();
  const pos = m.attributes.position as THREE.BufferAttribute, nor = m.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return m;
}
function mergeVerts(g: THREE.BufferGeometry) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const idx = g.index!;
  const map = new Map<string, number>();
  const remap = new Int32Array(p.count);
  const pos: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    let j = map.get(k);
    if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); }
    remap[i] = j;
  }
  const ind: number[] = [];
  for (let i = 0; i < idx.count; i += 3) {
    const a = remap[idx.getX(i)], b = remap[idx.getX(i + 1)], c = remap[idx.getX(i + 2)];
    if (a !== b && b !== c && a !== c) ind.push(a, b, c);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setIndex(ind);
  return out;
}

// lower body profile
const archY = (x: number) => {
  let y = 0;
  for (const wx of [-1.55, 1.6]) { const d = (x - wx) / 0.5; if (Math.abs(d) < 1) y = Math.max(y, Math.sqrt(1 - d * d) * 0.42); }
  return y;
};
const bodyTop = (x: number) => {
  const hood = 0.97 - 0.07 * smooth(1.0, 2.6, x);
  const deck = 0.99 - 0.05 * smooth(-1.6, -2.6, x);
  return x > 0 ? hood : deck;
};
const bodyGeo = () => shapedBox([110, 14, 22], 5, (px, py, pz) => {
  const x = px * L;
  const top = bodyTop(x), bot = 0.3 + archY(x) * (0.5 + 0.5 * Math.abs(pz)) + 0.05 * smooth(2.0, 2.6, Math.abs(x));
  const y = bot + (py + 1) / 2 * (top - bot);
  const hw = 0.94 - 0.07 * smooth(1.9, 2.6, Math.abs(x));
  // fender bulge: the top edge rolls in a little
  return [x, y, pz * hw * (1 - 0.05 * smooth(0.4, 1, py))];
});
const cabinGeo = (inset = 0) => shapedBox([40, 12, 16], 4, (px, py, pz) => {
  const t = (py + 1) / 2;
  const x0 = THREE.MathUtils.lerp(-1.35, -0.92, t), x1 = THREE.MathUtils.lerp(0.62, 0.18, Math.pow(t, 0.9));
  const x = (x0 + x1) / 2 + px * (x1 - x0) / 2 * (1 - inset * 0.5);
  const y = 0.93 + t * (0.6 - inset);
  const hw = THREE.MathUtils.lerp(0.86, 0.74, t) - inset;
  return [x, y, pz * hw];
});
const roofGeo = () => shapedBox([30, 6, 14], 4, (px, py, pz) => {
  const t = (py + 1) / 2;
  const x0 = -0.96, x1 = 0.24;
  return [(x0 + x1) / 2 + px * (x1 - x0) / 2 * 1.03, 1.47 + t * 0.08, pz * 0.765];
});
// blade bumper: a rolled chrome bar that wraps round the corners with a gap to the body
const bumperGeo = (front: boolean) => shapedBox([10, 8, 40], 3, (px, py, pz) => {
  const s = front ? 1 : -1;
  const z = pz * 0.97;
  const wrap = Math.pow(Math.abs(pz), 4);
  const x = s * (L + 0.1 - 0.42 * wrap) + px * 0.075 * (1 - 0.35 * wrap) + s * 0.02 * (1 - py * py);
  return [x, 0.39 + py * 0.075 * (1 - 0.25 * wrap), z];
});
const lathe = (pts: [number, number][], seg = 48) => {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  g.rotateX(Math.PI / 2); // lathe axis y → wheel axis z (outer face +z)
  return g;
};

/** crumple: compress x > X0 and fold the sheet metal into pleats */
function crumpleInto(src: THREE.BufferAttribute, dst: THREE.BufferAttribute, k: number) {
  for (let i = 0; i < src.count; i++) {
    let x = src.getX(i), y = src.getY(i), z = src.getZ(i);
    if (k > 0 && x > X0) {
      const s = (x - X0) / (L + 0.2 - X0);
      const ph = s * 4.5 * Math.PI;
      x = X0 + (x - X0) * (1 - 0.6 * k);
      const fold = Math.sin(ph);
      const out = k * (0.08 + 0.07 * s);
      z += Math.sign(z) * out * fold * Math.min(1, Math.abs(z) / 0.6);
      y += k * (0.05 * Math.cos(ph + z * 2.5) + 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.1)), 2) * smooth(0.6, 0.95, y));
      x += k * 0.05 * Math.sin(ph * 0.5 + y * 6);
      const n = hash(i * 0.37) - 0.5;
      x += k * n * 0.025; y += k * n * 0.02;
    }
    dst.setXYZ(i, x, y, z);
  }
  dst.needsUpdate = true;
}

const CrumpleMesh: React.FC<{geo: THREE.BufferGeometry; crush: number; material: THREE.Material; shadow?: boolean}> = ({geo, crush, material, shadow = true}) => {
  const {g, src} = useMemo(() => {
    const g = geo.clone();
    return {g, src: (geo.attributes.position as THREE.BufferAttribute).clone()};
  }, [geo]);
  useEffect(() => () => g.dispose(), [g]);
  const k = Math.round(crush * 200) / 200;
  if ((g as unknown as {_k?: number})._k !== k) {
    crumpleInto(src, g.attributes.position as THREE.BufferAttribute, k);
    g.computeVertexNormals();
    (g as unknown as {_k?: number})._k = k;
  }
  return <mesh geometry={g} material={material} castShadow={shadow} receiveShadow />;
};

const shared: {geo?: Record<string, THREE.BufferGeometry>} = {};
const geos = () => {
  if (shared.geo) return shared.geo;
  // tyre: tread band + rounded sidewalls (both sides), whitewall band on the outer sidewall
  const wheel = new THREE.CylinderGeometry(0.4, 0.4, 0.2, 64, 1, true); wheel.rotateX(Math.PI / 2);
  const side = lathe([[0.262, 0.085], [0.28, 0.105], [0.31, 0.118], [0.345, 0.122], [0.375, 0.117], [0.394, 0.104], [0.4, 0.09]], 64);
  const white = lathe([[0.292, 0.1205], [0.31, 0.1245], [0.335, 0.1265], [0.352, 0.1262]], 64);
  // steel wheel face, chrome trim ring, domed dog-dish hubcap, centre emblem
  const rim = lathe([[0.0, 0.07], [0.2, 0.075], [0.245, 0.09], [0.262, 0.086]], 48);
  const trimRing = lathe([[0.23, 0.093], [0.245, 0.1], [0.258, 0.097]], 48);
  const cap = lathe([[0.0, 0.16], [0.06, 0.158], [0.12, 0.148], [0.16, 0.13], [0.18, 0.112], [0.19, 0.095], [0.185, 0.09]], 48);
  const emblem = lathe([[0.0, 0.1615], [0.035, 0.1605], [0.04, 0.158]], 32);
  const drum = new THREE.CylinderGeometry(0.21, 0.21, 0.12, 32); drum.rotateX(Math.PI / 2);
  // dark wheel-well liner (upper part only) so the arches read deep, not see-through
  const well = new THREE.CylinderGeometry(0.47, 0.47, 0.34, 32, 1, true, 1.318, Math.PI * 2 - 2.636); well.rotateX(Math.PI / 2);
  // grille surround: a rounded chrome frame round a recessed dark mouth
  const fr = new THREE.Shape(); const W = 0.44, H = 0.11, Rr = 0.07;
  fr.moveTo(-W + Rr, -H); fr.lineTo(W - Rr, -H); fr.quadraticCurveTo(W, -H, W, -H + Rr); fr.lineTo(W, H - Rr); fr.quadraticCurveTo(W, H, W - Rr, H);
  fr.lineTo(-W + Rr, H); fr.quadraticCurveTo(-W, H, -W, H - Rr); fr.lineTo(-W, -H + Rr); fr.quadraticCurveTo(-W, -H, -W + Rr, -H);
  const framePts = fr.getSpacedPoints(120).map((p) => new THREE.Vector3(0, p.y, p.x));
  const frameTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(framePts, true), 160, 0.022, 10, true);
  const mouth = new THREE.ShapeGeometry(fr, 12); mouth.rotateY(Math.PI / 2);
  // headlight: deep chrome bezel cup + domed lens with a reflector inside
  const bezel = lathe([[0.1, -0.06], [0.145, -0.02], [0.155, 0.02], [0.15, 0.045], [0.128, 0.05]], 40); bezel.rotateY(Math.PI / 2);
  const lens = lathe([[0.0, 0.07], [0.06, 0.066], [0.1, 0.056], [0.128, 0.042]], 40); lens.rotateY(Math.PI / 2);
  const refl = lathe([[0.0, -0.02], [0.06, -0.005], [0.12, 0.03]], 40); refl.rotateY(Math.PI / 2);
  const hub = new THREE.SphereGeometry(0.19, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); hub.rotateX(Math.PI / 2); hub.scale(1, 1, 0.45);
  const lamp = new THREE.SphereGeometry(0.13, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); lamp.rotateZ(-Math.PI / 2); lamp.scale(0.5, 1, 1);
  const ring = new THREE.TorusGeometry(0.14, 0.03, 8, 32); ring.rotateY(Math.PI / 2);
  const bar = new THREE.BoxGeometry(0.03, 0.22, 0.035);
  const spear = new THREE.CapsuleGeometry(0.018, 2.6, 4, 8); spear.rotateZ(Math.PI / 2);
  shared.geo = {body: bodyGeo(), cabin: cabinGeo(0), fb: bumperGeo(true), rb: bumperGeo(false), wheel, side, white, rim, trimRing, cap, emblem, drum, well, frameTube, mouth, bezel, lens, refl, hub, lamp, ring, bar, spear};
  return shared.geo;
};

const WINDOW_GLSL = `
  bool inWindow(vec3 p) {
    if (p.y < 1.0 || p.y > 1.43) return false;
    if (p.x > -0.43 && p.x < -0.33 && abs(p.z) > 0.5) return false;          // B pillar
    if (p.x < -0.98 + (p.y - 1.0) * 0.55 && abs(p.z) > 0.45) return false;    // C pillar
    if (p.x > 0.1 + (1.43 - p.y) * 0.9 && abs(p.z) > 0.6) return false;       // A pillar
    return true;
  }`;
/** the cabin shell with the window openings cut out (you see in through the glass) */
function cutWindows<M extends THREE.Material>(m: M, hull = 0): M {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCab;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCab = position;${hull ? `\ntransformed += normalize(normal) * ${hull.toFixed(4)};` : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCab;' + WINDOW_GLSL)
      .replace('void main() {', 'void main() {\n  if (inWindow(vCab) || vCab.y < 0.955) discard;');
  };
  m.customProgramCacheKey = () => 'cutWindows' + hull;
  return m;
}
/** keeps only the window band of the cabin: y 1.0..1.43, minus the B pillar and the C pillar */
function windowBand<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;')
      .replace('void main() {', `void main() {
        if (!inWindow(vLoc)) discard;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + WINDOW_GLSL);
  };
  m.customProgramCacheKey = () => 'windowBand';
  return m;
}

/**
 * Panel seams cut into the paint (door gaps, hood and trunk lines, a waist crease) from local position:
 * a dark gap with a thin lit lip, rougher inside the gap, so the body reads as pressed sheet metal.
 */
function seams<M extends THREE.MeshPhysicalMaterial>(m: M): M {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeam;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeam = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSeam;
      float gap(float d, float w) { return 1.0 - smoothstep(w * 0.5, w, abs(d)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vSeam;
        float side = smoothstep(0.62, 0.8, abs(q.z));
        float top = smoothstep(0.8, 0.9, q.y);
        float doors = (gap(q.x - 0.64, 0.016) + gap(q.x + 0.42, 0.016) + gap(q.x + 1.38, 0.016)) * side * step(0.36, q.y) * step(q.y, 0.96);
        float hood = gap(q.x - 1.02, 0.018) * top * step(abs(q.z), 0.8) + gap(abs(q.z) - 0.8, 0.014) * top * step(1.02, q.x);
        float trunk = gap(q.x + 1.72, 0.018) * top * step(abs(q.z), 0.8);
        float sill = gap(q.y - 0.4, 0.014) * side;
        float g = clamp(doors + hood + trunk + sill, 0.0, 1.0);
        float lip = (gap(q.x - 0.655, 0.012) + gap(q.x + 0.405, 0.012)) * side * step(0.36, q.y) * step(q.y, 0.96);
        diffuseColor.rgb = diffuseColor.rgb * (1.0 - 0.75 * g) + vec3(0.18) * lip;
        float crease = gap(q.y - 0.72, 0.03) * side;
        diffuseColor.rgb *= 1.0 - 0.12 * crease;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.9, g);`);
  };
  m.customProgramCacheKey = () => 'carSeams';
  return m;
}
export const tireMaps = () => ({
  map: paintTex('tread', 512, 128, (c) => {
    c.fillStyle = '#1b1a1d'; c.fillRect(0, 0, 512, 128);
    for (let x = 0; x < 512; x += 16) { c.fillStyle = '#121114'; c.fillRect(x, 0, 6, 128); c.fillRect(x + 8, 52, 8, 24); }
    c.globalAlpha = 0.35; c.globalCompositeOperation = 'screen'; c.filter = 'grayscale(1) contrast(1.6) brightness(0.5)';
    c.drawImage(img('concrete_floor_worn_001_diff.jpg')!, 0, 0, 512, 128);
    c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }, [3, 1]),
  normalMap: normalFromHeight('tread', 512, 128, (c) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#000'; for (let x = 0; x < 512; x += 16) { c.fillRect(x, 0, 6, 128); c.fillRect(x + 8, 52, 8, 24); }
  }, 3, [3, 1]),
});
const plateTex = (seed: number) => paintTex(`plate${seed}`, 256, 96, (c) => {
  c.fillStyle = '#f2e6b8'; c.fillRect(0, 0, 256, 96);
  c.strokeStyle = '#2a2a33'; c.lineWidth = 6; c.strokeRect(5, 5, 246, 86);
  c.fillStyle = '#2a2a33'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const r = rnd(seed * 7 + 3);
  // vanity plates that spell the page's name instead of real numbers (the user, Dec 10)
  const txt = ['MIZWALA', 'MZ-WALA', 'M1ZWALA', 'MIZ-WLA'][seed % 4];
  c.font = '900 46px Cairo'; c.fillText(txt, 128, 54, 226);
  c.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 30; i++) c.fillRect(r() * 256, r() * 96, 2 + r() * 6, 1);
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.35;
  c.drawImage(img('concrete_floor_worn_001_diff.jpg')!, r() * 300, r() * 300, 400, 150, 0, 0, 256, 96);
  c.globalAlpha = 0.5; c.filter = 'contrast(1.4)';
  c.drawImage(img('rust_coarse_01_diff.jpg')!, 0, 0, 120, 120, -20, 60, 70, 50);
  c.drawImage(img('rust_coarse_01_diff.jpg')!, 300, 300, 120, 120, 210, -20, 70, 50);
  c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
});

/*
 * Real scanned surfaces for the car (Poly Haven CC0): the plaster scan's fine relief as clear-coat orange peel,
 * the worn-concrete scan as smudges/wipe marks in the clear coat, road dust on the lower panels and tyre scuffs,
 * the rust scan as micro pitting on chrome and the grille.
 */
/** a scan's luminance, levelled to its own spread: out = bias + gain * (v - mean) / std, after an optional blur */
const scanCanvas = (key: string, file: string, bias: number, gain: number, blur = 0, size = 512, rep: [number, number] = [1, 1]) => paintTex(key, size, size, (c) => {
  if (blur) c.filter = `blur(${blur}px)`;
  c.drawImage(img(file)!, 0, 0, size, size); c.filter = 'none';
  const d = c.getImageData(0, 0, size, size), n = size * size;
  let sum = 0, sq = 0;
  for (let i = 0; i < d.data.length; i += 4) { const l = d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11; d.data[i] = l; sum += l; sq += l * l; }
  const mean = sum / n, std = Math.sqrt(Math.max(1e-6, sq / n - mean * mean));
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.max(0, Math.min(1, bias + gain * (d.data[i] - mean) / std)) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; }
  c.putImageData(d, 0, 0);
}, rep, false);
/** a colour scan turned into a neutral grey detail map (levelled to its own spread), to be tinted by the material colour */
export const greyMap = (file: string, rep: [number, number], bias = 0.82, gain = 0.1) => {
  const t = scanCanvas(`grey|${file}|${bias}|${gain}`, file, bias, gain, 0, 512, rep);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export const carScans = () => ({
  peel: tex('painted_plaster_wall_nor_gl.jpg', [2.5, 2.5], false),
  // clear-coat roughness: mostly glassy with soft wipe marks and fingerprints
  // wipe marks and fingerprints in the clear coat: the stains of the plaster scan, levelled
  smudge: scanCanvas('car_smudge', 'white_plaster_02_diff.jpg', 0.35, 0.22, 2, 512, [1.3, 1.3]),
  // road-dust patches: the low-frequency stains of the rust scan
  dust: scanCanvas('car_dust', 'rust_coarse_01_diff.jpg', 0.5, 0.28, 3, 512),
  pits: tex('rust_coarse_01_nor_gl.jpg', [3, 3], false),
  chromeRough: scanCanvas('chrome_rough', 'white_plaster_02_diff.jpg', 0.12, 0.09, 1, 512, [2, 2]),
  rubber: tex('concrete_floor_worn_001_rough.jpg', [3, 1], false),
  // whitewall: clean white rubber with a light film of road dust from the scan
  wallDirt: paintTex('wall_dirt', 512, 512, (c) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 512);
    c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.3; c.filter = 'grayscale(1) contrast(1.5) brightness(1.3)';
    c.drawImage(img('concrete_floor_worn_001_diff.jpg')!, 0, 0, 512, 512);
    c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }, [2, 1]),
});
/** road dust and grime from the concrete scan, heavier low on the body and behind the wheels */
function dusty<M extends THREE.MeshPhysicalMaterial>(m: M, dust: THREE.Texture, amount: number): M {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.uniforms.dustMap = {value: dust};
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDust;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDust = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dustMap;\nvarying vec3 vDust;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        {
          float d = texture2D(dustMap, vDust.xy * 0.55 + vDust.z * 0.31).r;
          float low = smoothstep(0.62, 0.3, vDust.y);
          float wheel = (1.0 - smoothstep(0.35, 0.75, length(vec2(vDust.x - 1.6, vDust.y - 0.4)))) + (1.0 - smoothstep(0.35, 0.75, length(vec2(vDust.x + 1.55, vDust.y - 0.4))));
          float g = clamp((low * 0.7 + wheel * 0.5) * smoothstep(0.35, 0.8, d), 0.0, 1.0) * ${amount.toFixed(3)};
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.49, 0.42), g);
          roughnessFactor = mix(roughnessFactor, 0.95, g);
          diffuseColor.rgb *= 0.97 + 0.06 * d;
        }`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>`);
  };
  const prevKey = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => prevKey() + '|dust' + amount;
  return m;
}

/** opens the solid body's top over the passenger compartment, leaving the door tops as a rim */
function tub<M extends THREE.Material>(m: M): M {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTub;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTub = position;');
    if (!m.userData.uDoor) m.userData.uDoor = {value: 0};
    sh.uniforms.uDoor = m.userData.uDoor;
    // uDoor = -1/+1: the front door on that side stands open, so its panel is cut out of the body (between the
    // door seams x -0.42..0.64, sill to waist) and you see into the cabin
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTub;\nuniform float uDoor;')
      .replace('void main() {', 'void main() {\n  if (vTub.y > 0.9 && vTub.x > -1.32 && vTub.x < 0.6 && abs(vTub.z) < 0.8) discard;\n  if (uDoor != 0.0 && vTub.x > -0.42 && vTub.x < 0.64 && vTub.y > 0.36 && vTub.z * uDoor > 0.3) discard;');
  };
  const prevKey = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => prevKey() + '|tub2';
  return m;
}
/** a 1950s speedometer: cream semicircle, black numerals, red needle, chrome rim */
const speedoTex = () => paintTex('speedo', 512, 256, (c) => {
  c.fillStyle = '#efe5c8'; c.fillRect(0, 0, 512, 256);
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.25; c.drawImage(img('white_plaster_02_diff.jpg')!, 0, 0, 512, 256); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  const cx = 256, cy = 240, R = 210;
  c.strokeStyle = '#1d1a18'; c.fillStyle = '#1d1a18'; c.textAlign = 'center'; c.font = 'bold 30px sans-serif';
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (Math.PI * i) / 12;
    c.lineWidth = i % 2 ? 3 : 6;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a) * (R - (i % 2 ? 18 : 30)), cy + Math.sin(a) * (R - (i % 2 ? 18 : 30))); c.stroke();
    if (i % 2 === 0) c.fillText(String(i * 10), cx + Math.cos(a) * (R - 58), cy + Math.sin(a) * (R - 58) + 10);
  }
  c.strokeStyle = '#c0261c'; c.lineWidth = 8; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(Math.PI * 1.08) * (R - 20), cy + Math.sin(Math.PI * 1.08) * (R - 20)); c.stroke();
  c.fillStyle = '#2a2624'; c.beginPath(); c.arc(cx, cy, 18, 0, 7); c.fill();
});

export type CarPaint = {lower: string; upper: string};
export const PAINTS: Record<string, CarPaint> = {
  mint: {lower: '#58b7a6', upper: '#f2ead3'},
  cherry: {lower: '#c43a3a', upper: '#f4eee0'},
  sky: {lower: '#6fa7d8', upper: '#f2ecdc'},
  butter: {lower: '#e8c25c', upper: '#f6f1e2'},
  // classic 1950s tropical turquoise under an ivory roof
  turquoise: {lower: '#23a3a0', upper: '#f4efe2'},
};

export const Car: React.FC<{position?: [number, number, number]; rotY?: number; scale?: number; crush?: number; paint?: CarPaint; shadow?: boolean; glow?: number; opacity?: number; cabin?: number; doorCut?: number}> = ({
  position = [0, 0, 0], rotY = 0, scale = 1, crush = 0, paint = PAINTS.mint, shadow = true, glow = 0, opacity = 1, cabin = 0, doorCut = 0,
}) => {
  const G = geos();
  const mats = useMemo(() => { const S = carScans(); const coat = {clearcoatNormalMap: S.peel, clearcoatNormalScale: new THREE.Vector2(0.12, 0.12), clearcoatRoughnessMap: S.smudge}; return {
    // metallic two-tone paint under a hard clear coat with real orange peel, wipe marks and road dust
    lower: tub(dusty(seams(new THREE.MeshPhysicalMaterial({color: paint.lower, roughness: 0.34, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.3, ...coat, envMapIntensity: 1.35, sheen: 0.25, sheenColor: new THREE.Color(paint.lower).multiplyScalar(1.3)})), S.dust, 0.3)),
    upper: cutWindows(new THREE.MeshPhysicalMaterial({color: paint.upper, roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.25, side: THREE.DoubleSide})),
    cabInk: cutWindows(new THREE.MeshBasicMaterial({color: '#1d1820', side: THREE.BackSide}), 0.022),
    chrome: new THREE.MeshStandardMaterial({color: '#f7f9fb', roughness: 1, roughnessMap: S.chromeRough, normalMap: S.pits, normalScale: new THREE.Vector2(0.05, 0.05), metalness: 1, envMapIntensity: 1.8}),
    // tinted safety glass: see-through, with sky reflections strongest at grazing angles, light wipe marks
    glass: windowBand(new THREE.MeshPhysicalMaterial({color: '#2a4a58', roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughnessMap: S.smudge, clearcoatRoughness: 0.1, envMapIntensity: 2.4, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2})),
    rubber: new THREE.MeshStandardMaterial({color: '#1e1c20', roughness: 0.9, roughnessMap: S.rubber, side: THREE.DoubleSide}),
    pod: new THREE.MeshPhysicalMaterial({color: paint.lower, roughness: 0.34, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.3, ...coat, envMapIntensity: 1.35}),
    rimPaint: new THREE.MeshPhysicalMaterial({color: paint.lower, roughness: 0.35, metalness: 0.3, clearcoat: 0.8, ...coat, normalMap: S.pits, normalScale: new THREE.Vector2(0.05, 0.05), side: THREE.DoubleSide}),
    chromeDS: new THREE.MeshStandardMaterial({color: '#f7f9fb', roughness: 1, roughnessMap: S.chromeRough, metalness: 1, envMapIntensity: 1.8, side: THREE.DoubleSide}),
    drum: new THREE.MeshStandardMaterial({color: '#3a3532', roughness: 0.7, metalness: 0.6, normalMap: S.pits, normalScale: new THREE.Vector2(0.6, 0.6)}),
    // wheel wells: undercoat sprayed over pressed steel, gritty
    well: new THREE.MeshStandardMaterial({color: '#141216', roughness: 1, roughnessMap: tex('rubber_tiles_rough.jpg', [2, 2], false), normalMap: tex('rust_coarse_01_nor_gl.jpg', [2, 2], false), normalScale: new THREE.Vector2(0.4, 0.4), side: THREE.DoubleSide}),
    mouth: new THREE.MeshStandardMaterial({color: '#0e0e12', roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [1, 1], false), metalness: 0.4, normalMap: tex('metal_plate_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.3, 0.3), side: THREE.DoubleSide}),
    // upholstery: body-colour leather (real grain scan) with cream rolls and piping, jacquard cloth door cards, carpet, rubber mats
    leather: new THREE.MeshStandardMaterial({color: new THREE.Color(paint.lower).lerp(new THREE.Color('#5a2a1e'), 0.35), roughness: 1, roughnessMap: tex('leather_red_02_rough.jpg', [2, 2], false), normalMap: tex('leather_red_02_nor_gl.jpg', [2, 2], false), normalScale: new THREE.Vector2(0.8, 0.8)}),
    cream: new THREE.MeshStandardMaterial({map: greyMap('leather_white_diff.jpg', [2, 2], 0.92, 0.05), color: new THREE.Color(paint.upper).multiplyScalar(0.95), roughness: 1, roughnessMap: tex('leather_white_rough.jpg', [2, 2], false), normalMap: tex('leather_white_nor_gl.jpg', [2, 2], false)}),
    cloth: new THREE.MeshStandardMaterial({map: greyMap('quatrefoil_jacquard_fabric_diff.jpg', [3, 1], 0.8, 0.13), color: new THREE.Color(paint.lower).lerp(new THREE.Color('#ffffff'), 0.35), roughness: 1, roughnessMap: tex('quatrefoil_jacquard_fabric_rough.jpg', [3, 1], false), normalMap: tex('quatrefoil_jacquard_fabric_nor_gl.jpg', [3, 1], false)}),
    headliner: new THREE.MeshStandardMaterial({map: greyMap('quatrefoil_jacquard_fabric_diff.jpg', [2, 2], 0.85, 0.08), color: '#f1e9d6', roughness: 1, roughnessMap: tex('quatrefoil_jacquard_fabric_rough.jpg', [2, 2], false), normalMap: tex('quatrefoil_jacquard_fabric_nor_gl.jpg', [2, 2], false), side: THREE.DoubleSide}),
    carpet: new THREE.MeshStandardMaterial({map: greyMap('dirty_carpet_diff.jpg', [2, 2], 0.7, 0.16), color: new THREE.Color(paint.lower).lerp(new THREE.Color('#2a2220'), 0.6), roughness: 1, roughnessMap: tex('dirty_carpet_rough.jpg', [2, 2], false), normalMap: tex('dirty_carpet_nor_gl.jpg', [2, 2], false)}),
    mat: new THREE.MeshStandardMaterial({map: tex('rubber_tiles_diff.jpg', [1, 1]), color: '#4a4648', roughness: 1, roughnessMap: tex('rubber_tiles_rough.jpg', [1, 1], false), normalMap: tex('rubber_tiles_nor_gl.jpg', [1, 1], false), polygonOffset: true, polygonOffsetFactor: -2}),
    steel: new THREE.MeshPhysicalMaterial({color: paint.lower, roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [1, 1], false), normalMap: tex('metal_plate_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.15, 0.15), metalness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.25}),
    speedo: new THREE.MeshStandardMaterial({map: speedoTex(), roughness: 0.4, emissive: '#ffe8b0', emissiveIntensity: 0.08, side: THREE.DoubleSide}),
    dash: new THREE.MeshPhysicalMaterial({color: '#2b2326', roughness: 1, roughnessMap: tex('metal_plate_rough.jpg', [1, 1], false), normalMap: tex('metal_plate_nor_gl.jpg', [1, 1], false), normalScale: new THREE.Vector2(0.2, 0.2), metalness: 0.3, clearcoat: 0.4}),
    gauge: new THREE.MeshStandardMaterial({color: '#f1ead6', roughness: 0.6, roughnessMap: tex('leather_white_rough.jpg', [1, 1], false), emissive: '#ffe8b0', emissiveIntensity: 0.15}),
    bakelite: new THREE.MeshPhysicalMaterial({color: '#efe6cf', roughness: 0.35, roughnessMap: tex('leather_white_rough.jpg', [4, 1], false), normalMap: tex('leather_white_nor_gl.jpg', [4, 1], false), normalScale: new THREE.Vector2(0.15, 0.15), clearcoat: 1}),
    tire: new THREE.MeshStandardMaterial({...tireMaps(), color: '#ffffff', roughness: 1, roughnessMap: S.rubber, normalScale: new THREE.Vector2(1.2, 1.2), side: THREE.DoubleSide}),
    whitewall: new THREE.MeshStandardMaterial({map: S.wallDirt, color: '#f6f2ea', roughness: 0.6, normalMap: S.pits, normalScale: new THREE.Vector2(0.08, 0.08), side: THREE.DoubleSide}),
    lens: new THREE.MeshPhysicalMaterial({color: '#fff6dc', emissive: '#ffe9b0', emissiveIntensity: 0.5 + glow, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide}),
    grille: new THREE.MeshStandardMaterial({color: '#202028', roughness: 1, roughnessMap: S.chromeRough, metalness: 0.6, normalMap: S.pits, normalScale: new THREE.Vector2(0.3, 0.3)}),
    tail: new THREE.MeshPhysicalMaterial({color: '#c4161c', emissive: '#ff2a1a', emissiveIntensity: 0.35, roughness: 0.1, clearcoat: 1, clearcoatRoughnessMap: S.smudge, normalMap: S.pits, normalScale: new THREE.Vector2(0.15, 0.15)}),
    trim: new THREE.MeshStandardMaterial({color: '#2b2a30', roughness: 1, roughnessMap: S.rubber, normalMap: tex('leather_white_nor_gl.jpg', [2, 2], false), normalScale: new THREE.Vector2(0.3, 0.3)}),
    seat: new THREE.MeshStandardMaterial({color: new THREE.Color(paint.lower).multiplyScalar(0.55), roughness: 1, roughnessMap: tex('leather_red_02_rough.jpg', [2, 2], false), normalMap: tex('leather_red_02_nor_gl.jpg', [2, 2], false)}),
    plate: new THREE.MeshStandardMaterial({map: plateTex(paint.lower.length + paint.lower.charCodeAt(1)), roughness: 0.4, metalness: 0.2}),
    pool: new THREE.MeshBasicMaterial({map: poolTex(), transparent: true, depthWrite: false, opacity: 0.7}),
  }; }, [paint.lower, paint.upper, glow]);
  // motion-blur ghosts: every material goes see-through
  for (const m of Object.values(mats) as THREE.Material[]) {
    const u = m.userData;
    if (u.baseT === undefined) { u.baseT = m.transparent; u.baseO = m.opacity; u.baseD = m.depthWrite; }
    const want = opacity < 1 || u.baseT;
    if (m.transparent !== want) { m.transparent = want; m.needsUpdate = true; }
    m.depthWrite = opacity < 1 ? false : u.baseD; m.opacity = u.baseO * opacity;
  }
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  if (!mats.lower.userData.uDoor) mats.lower.userData.uDoor = {value: 0};
  mats.lower.userData.uDoor.value = doorCut;
  // front parts follow the crumple: the nose moves back by up to half the crumple zone
  const nose = (x: number) => (x > X0 ? X0 + (x - X0) * (1 - 0.6 * crush) : x);
  const lampDrop = crush * 0.12;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <Ink width={Math.min(0.035, 0.07 * scale) * 0.45} below={0.62}>
      <CrumpleMesh geo={G.body} crush={crush} material={mats.lower} shadow={shadow} />
      {/* cream cabin shell with real window openings, its own outline, glass you can see through, and an interior */}
      {/* cabin collapse (old car in a crash with a new one): the roof caves down and back about the windscreen base */}
      <group position={[0.55, 0.98, 0]} rotation={[0, 0, -0.07 * cabin]} scale={[1 - 0.08 * cabin, 1 - 0.4 * cabin, 1 + 0.05 * cabin]}>
        <group position={[-0.55, -0.98, 0]}>
          <mesh geometry={G.cabin} material={mats.upper} castShadow={shadow} userData={{ink: false}} />
          <mesh geometry={G.cabin} material={mats.cabInk} userData={{ink: false}} />
          <mesh geometry={G.cabin} material={mats.glass} scale={1.006} userData={{ink: false}} renderOrder={2} />
          {/* headliner, sun visors, mirror and dome lamp hang from the roof, so they go down with it */}
          {[-1, 1].map((s) => <mesh key={`v${s}`} material={mats.headliner} position={[0.06, 1.44, s * 0.36]} rotation={[0, 0, 0.5]} userData={{ink: false}}><boxGeometry args={[0.16, 0.016, 0.46]} /></mesh>)}
          <group position={[0.08, 1.41, 0]}>
            <mesh material={mats.chrome} position={[0, 0.04, 0]} userData={{ink: false}}><cylinderGeometry args={[0.008, 0.008, 0.06, 8]} /></mesh>
            <mesh material={mats.chrome} userData={{ink: false}} scale={[0.25, 1, 1]}><capsuleGeometry args={[0.03, 0.17, 4, 12]} /></mesh>
          </group>
        </group>
      </group>
      {/* passenger compartment at real 1950s dimensions: floor 0.34 m off the road, seat cushions ~0.56 m, a big thin wheel */}
      <group userData={{ink: false}}>
        {/* carpeted floor, transmission hump, toe board and firewall */}
        <mesh material={mats.carpet} position={[-0.36, 0.335, 0]} receiveShadow userData={{ink: false}}><boxGeometry args={[1.94, 0.03, 1.66]} /></mesh>
        <mesh material={mats.carpet} position={[-0.3, 0.35, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.8]} userData={{ink: false}}><cylinderGeometry args={[0.1, 0.1, 1.7, 16, 1, false, Math.PI, Math.PI]} /></mesh>
        <mesh material={mats.carpet} position={[0.5, 0.45, 0]} rotation={[0, 0, 0.85]} userData={{ink: false}}><boxGeometry args={[0.3, 0.025, 1.66]} /></mesh>
        <mesh material={mats.dash} position={[0.6, 0.7, 0]} userData={{ink: false}}><boxGeometry args={[0.04, 0.52, 1.66]} /></mesh>
        {/* rubber mats with ribs, front and back */}
        {[[0.18, 0.36], [0.18, -0.36], [-0.82, 0.36], [-0.82, -0.36]].map(([x, z], i) => <mesh key={`mt${i}`} material={mats.mat} position={[x, 0.352, z]} rotation={[-Math.PI / 2, 0, 0]} userData={{ink: false}}><planeGeometry args={[0.46, 0.5]} /></mesh>)}
        {/* door cards: jacquard cloth panel, padded leather top, chrome spear, armrest, window crank, door lever;
            split at the door seam (x -0.42) so the front door's card leaves with an open door */}
        {[-1, 1].map((s) => {
          const open = doorCut === s;
          const parts: [number, number][] = open ? [[-0.87, 0.9]] : [[-0.87, 0.9], [0.09, 1.02]];
          return (
          <group key={`dc${s}`} position={[0, 0, s * 0.83]}>
            {parts.map(([cx, w]) => (
              <group key={cx}>
                <mesh material={mats.cloth} position={[cx, 0.64, 0]} userData={{ink: false}}><boxGeometry args={[w, 0.58, 0.03]} /></mesh>
                <mesh material={mats.cream} position={[cx, 0.95, -s * 0.01]} userData={{ink: false}}><boxGeometry args={[w, 0.07, 0.06]} /></mesh>
                <mesh material={mats.chrome} position={[cx, 0.8, -s * 0.018]} userData={{ink: false}}><boxGeometry args={[w - 0.06, 0.012, 0.006]} /></mesh>
              </group>
            ))}
            {(open ? [-0.95] : [0.05, -0.95]).map((x) => (
              <group key={x} position={[x, 0, -s * 0.03]}>
                <mesh material={mats.leather} position={[-0.15, 0.73, -s * 0.02]} userData={{ink: false}}><boxGeometry args={[0.34, 0.06, 0.08]} /></mesh>
                <group position={[0.12, 0.84, 0]} rotation={[s * Math.PI / 2, 0, 0]}>
                  <mesh material={mats.chrome} userData={{ink: false}}><cylinderGeometry args={[0.022, 0.022, 0.02, 16]} /></mesh>
                  <mesh material={mats.chrome} position={[0.04, s * 0.015, 0]} rotation={[0, 0, Math.PI / 2]} userData={{ink: false}}><cylinderGeometry args={[0.006, 0.006, 0.08, 8]} /></mesh>
                  <mesh material={mats.bakelite} position={[0.08, s * 0.03, 0]} userData={{ink: false}}><cylinderGeometry args={[0.01, 0.01, 0.04, 8]} /></mesh>
                </group>
                <mesh material={mats.chrome} position={[0.22, 0.86, 0]} rotation={[0, 0, 0.2]} userData={{ink: false}}><boxGeometry args={[0.1, 0.014, 0.012]} /></mesh>
              </group>
            ))}
          </group>
        );
        })}
        {/* rear wall and package shelf */}
        <mesh material={mats.cloth} position={[-1.28, 0.66, 0]} userData={{ink: false}}><boxGeometry args={[0.03, 0.62, 1.64]} /></mesh>
        <mesh material={mats.carpet} position={[-1.38, 0.975, 0]} userData={{ink: false}}><boxGeometry args={[0.16, 0.02, 1.62]} /></mesh>
        {/* bench seats: carpeted plinth, leather cushion with a cream front roll and pleats, reclined back with a cream top roll */}
        {[[-0.2, 1.52, 0.6, 0.29], [-0.9, 1.56, 0.44, 0.24]].map(([x, w, bh, rec], k) => (
          <group key={`bs${k}`} position={[x, 0, 0]}>
            <mesh material={mats.carpet} position={[0, 0.43, 0]} userData={{ink: false}}><boxGeometry args={[0.5, 0.17, w]} /></mesh>
            <mesh material={mats.leather} position={[-0.01, 0.545, 0]} userData={{ink: false}}><boxGeometry args={[0.5, 0.1, w]} /></mesh>
            <mesh material={mats.cream} position={[0.245, 0.53, 0]} rotation={[Math.PI / 2, 0, 0]} userData={{ink: false}}><cylinderGeometry args={[0.065, 0.065, w, 20]} /></mesh>
            {Array.from({length: 7}, (_, i) => -0.6 + i * 0.2).map((z) => <mesh key={`cp${z}`} material={mats.trim} position={[0, 0.596, z * w / 1.52]} userData={{ink: false}}><boxGeometry args={[0.42, 0.006, 0.012]} /></mesh>)}
            <group position={[-0.24 - Math.sin(rec) * bh / 2, 0.56 + Math.cos(rec) * bh / 2, 0]} rotation={[0, 0, rec]}>
              <mesh material={mats.leather} userData={{ink: false}}><boxGeometry args={[0.12, bh, w]} /></mesh>
              <mesh material={mats.cream} position={[0, bh / 2, 0]} rotation={[Math.PI / 2, 0, 0]} userData={{ink: false}}><cylinderGeometry args={[0.065, 0.065, w, 20]} /></mesh>
              {Array.from({length: 7}, (_, i) => -0.6 + i * 0.2).map((z) => <mesh key={`bp${z}`} material={mats.trim} position={[0.062, -0.02, z * w / 1.52]} userData={{ink: false}}><boxGeometry args={[0.006, bh * 0.85, 0.012]} /></mesh>)}
            </group>
          </group>
        ))}
        {/* dashboard: painted steel face, cream padded top, chrome trim, speedometer pod in front of the driver, radio, clock, glovebox */}
        <mesh material={mats.steel} position={[0.52, 0.89, 0]} userData={{ink: false}}><boxGeometry args={[0.2, 0.2, 1.66]} /></mesh>
        <mesh material={mats.cream} position={[0.5, 1.0, 0]} userData={{ink: false}}><boxGeometry args={[0.26, 0.04, 1.66]} /></mesh>
        <mesh material={mats.chrome} position={[0.418, 0.93, 0]} userData={{ink: false}}><boxGeometry args={[0.006, 0.014, 1.6]} /></mesh>
        <group position={[0.415, 0.88, 0.36]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh material={mats.speedo} userData={{ink: false}}><circleGeometry args={[0.1, 32, 0, Math.PI]} /></mesh>
          <mesh material={mats.chrome} rotation={[0, 0, 0]} userData={{ink: false}}><torusGeometry args={[0.1, 0.008, 8, 32, Math.PI]} /></mesh>
          <mesh material={mats.dash} position={[0, 0.02, -0.03]} rotation={[0, 0, 0]} userData={{ink: false}}><cylinderGeometry args={[0.115, 0.115, 0.06, 24, 1, true, -Math.PI / 2, Math.PI]} /></mesh>
        </group>
        <group position={[0.418, 0.86, 0]}>
          <mesh material={mats.chrome} userData={{ink: false}}><boxGeometry args={[0.012, 0.07, 0.24]} /></mesh>
          {Array.from({length: 9}, (_, i) => <mesh key={`rg${i}`} material={mats.dash} position={[-0.005, 0, -0.1 + i * 0.025]} userData={{ink: false}}><boxGeometry args={[0.006, 0.05, 0.008]} /></mesh>)}
          {[-1, 1].map((s) => <mesh key={`kn${s}`} material={mats.bakelite} position={[-0.02, -0.06, s * 0.1]} rotation={[0, 0, Math.PI / 2]} userData={{ink: false}}><cylinderGeometry args={[0.018, 0.018, 0.025, 16]} /></mesh>)}
        </group>
        <mesh material={mats.gauge} position={[0.417, 0.92, -0.18]} rotation={[0, -Math.PI / 2, 0]} userData={{ink: false}}><circleGeometry args={[0.04, 24]} /></mesh>
        <mesh material={mats.chrome} position={[0.416, 0.86, -0.45]} userData={{ink: false}}><boxGeometry args={[0.006, 0.1, 0.3]} /></mesh>
        <mesh material={mats.steel} position={[0.414, 0.86, -0.45]} userData={{ink: false}}><boxGeometry args={[0.006, 0.085, 0.28]} /></mesh>
        {/* steering column rising from the dash to a big thin bakelite wheel: chrome horn ring, three spokes, hub */}
        <mesh material={mats.steel} position={[0.36, 0.89, 0.36]} rotation={[0, 0, 1.14]} userData={{ink: false}}><cylinderGeometry args={[0.025, 0.03, 0.53, 12]} /></mesh>
        <group position={[0.12, 1.0, 0.36]} rotation={[0, 0, -0.43]}>
          <group rotation={[0, Math.PI / 2, 0]}>
            <mesh material={mats.bakelite} userData={{ink: false}}><torusGeometry args={[0.21, 0.013, 12, 48]} /></mesh>
            <mesh material={mats.chrome} userData={{ink: false}}><torusGeometry args={[0.13, 0.006, 8, 36]} /></mesh>
            {[Math.PI / 2, Math.PI / 2 + 2.1, Math.PI / 2 - 2.1].map((a) => <mesh key={a} material={mats.bakelite} rotation={[0, 0, a]} position={[Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0]} userData={{ink: false}}><boxGeometry args={[0.21, 0.018, 0.01]} /></mesh>)}
            <mesh material={mats.chrome} rotation={[Math.PI / 2, 0, 0]} userData={{ink: false}}><cylinderGeometry args={[0.04, 0.045, 0.03, 20]} /></mesh>
          </group>
        </group>
        {/* pedals */}
        {[0.24, 0.42, 0.52].map((z, i) => (
          <group key={`pd${i}`} position={[0.44, 0.43, z]} rotation={[0, 0, 0.7]}>
            <mesh material={mats.rubber} userData={{ink: false}}><boxGeometry args={[0.02, i === 2 ? 0.12 : 0.07, i === 2 ? 0.05 : 0.07]} /></mesh>
            <mesh material={mats.steel} position={[0.04, 0.06, 0]} userData={{ink: false}}><boxGeometry args={[0.012, 0.12, 0.012]} /></mesh>
          </group>
        ))}
      </group>
      {/* chrome belt line and rocker strips */}
      {[-1, 1].map((s) => <mesh key={`bl${s}`} material={mats.chrome} position={[-0.38, 0.985, s * 0.87]} userData={{ink: false}}><boxGeometry args={[2.0, 0.018, 0.02]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`rk${s}`} material={mats.chrome} position={[0.02, 0.36, s * 0.93]} userData={{ink: false}}><boxGeometry args={[2.1, 0.03, 0.02]} /></mesh>)}
      <CrumpleMesh geo={G.fb} crush={crush} material={mats.chrome} shadow={shadow} />
      <mesh geometry={G.rb} material={mats.chrome} castShadow={shadow} />
      {/* grille: recessed dark mouth in the nose, chrome surround, vertical chrome teeth set back inside */}
      <group position={[nose(L + 0.015), 0.6 - lampDrop * 0.5, 0]} rotation={[0, 0, -crush * 0.25]}>
        <mesh geometry={G.mouth} material={mats.mouth} position={[0.001, 0, 0]} userData={{ink: false}} />
        <mesh geometry={G.frameTube} material={mats.chrome} userData={{ink: false}} />
        {Array.from({length: 11}, (_, i) => (
          <mesh key={i} geometry={G.bar} material={mats.chrome} position={[0.0, 0, -0.38 + i * 0.076]} scale={[0.8, 0.82, 0.7]} rotation={[crush * (hash(i) - 0.5) * 1.2, 0, 0]} userData={{ink: false}} />
        ))}
      </group>
      {/* headlights in body-coloured pods that grow out of the fender ends: chrome bezel, reflector, domed lens */}
      {[-1, 1].map((s) => (
        <group key={`p${s}`} position={[nose(2.38), 0.76 - lampDrop, s * 0.66]} rotation={[0, s * crush * 0.4, crush * 0.3 * s]}>
          <mesh material={mats.pod} rotation={[0, 0, Math.PI / 2]} castShadow={shadow}><cylinderGeometry args={[0.165, 0.17, 0.44, 40]} /></mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[nose(2.6) + 0.0, 0.76 - lampDrop, s * 0.66]} rotation={[0, s * crush * 0.4, crush * 0.3 * s]}>
          <mesh geometry={G.bezel} material={mats.chromeDS} userData={{ink: false}} />
          <mesh geometry={G.refl} material={mats.chromeDS} userData={{ink: false}} />
          <mesh geometry={G.lens} material={mats.lens} userData={{ink: false}} />
        </group>
      ))}
      {/* bumper guards and brackets */}
      {[-1, 1].map((s) => (
        <group key={`g${s}`} position={[nose(L + 0.16), 0.43 - lampDrop * 0.3, s * 0.32]}>
          <mesh material={mats.chrome} rotation={[0, 0, -Math.PI / 2]} userData={{ink: false}}><capsuleGeometry args={[0.045, 0.06, 6, 16]} /></mesh>
          <mesh material={mats.trim} position={[-0.12, -0.02, 0]} userData={{ink: false}}><boxGeometry args={[0.16, 0.05, 0.05]} /></mesh>
        </group>
      ))}
      {/* side chrome spears */}
      {[-1, 1].map((s) => <mesh key={s} geometry={G.spear} material={mats.chrome} position={[-0.3, 0.72, s * 0.95]} />)}
      {/* tail fins */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={mats.lower} position={[-2.25, 1.02, s * 0.82]} rotation={[0, 0, 0.12]} scale={[0.55, 0.14, 0.05]} castShadow={shadow}>
          <sphereGeometry args={[1, 20, 10]} />
        </mesh>
      ))}
      {/* door handles, mirrors, wipers, tail lamps, plates */}
      {[-1, 1].flatMap((s) => [0.38, -0.7].map((x) => (
        <mesh key={`h${s}${x}`} material={mats.chrome} position={[x, 0.86, s * 0.935]} userData={{ink: false}} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.018, 0.12, 4, 10]} /></mesh>
      )))}
      {[-1, 1].map((s) => (
        <group key={`m${s}`} position={[0.52, 1.0, s * 0.86]}>
          <mesh material={mats.chrome} position={[0, 0.05, s * 0.03]} userData={{ink: false}} rotation={[s * 0.4, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 0.12, 8]} /></mesh>
          <mesh material={mats.chrome} position={[0, 0.11, s * 0.06]} userData={{ink: false}} scale={[0.4, 0.55, 0.9]}><sphereGeometry args={[0.09, 18, 12]} /></mesh>
        </group>
      ))}
      {[-0.25, 0.25].map((z) => <mesh key={`w${z}`} material={mats.trim} position={[0.47, 1.02, z]} userData={{ink: false}} rotation={[0.3, 0, 0.9]}><boxGeometry args={[0.02, 0.36, 0.015]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`t${s}`} material={mats.tail} position={[-2.72, 1.0, s * 0.82]} scale={[0.5, 1, 1]}><sphereGeometry args={[0.07, 16, 12]} /></mesh>)}
      <mesh material={mats.plate} position={[nose(L + 0.215), 0.39 - lampDrop, 0]} userData={{ink: false}} rotation={[0, Math.PI / 2, crush * 0.3]}><planeGeometry args={[0.36, 0.13]} /></mesh>
      <mesh material={mats.plate} position={[-L - 0.215, 0.39, 0]} userData={{ink: false}} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.36, 0.13]} /></mesh>
      {/* wheels: tread + sidewalls, whitewall, painted steel wheel, chrome trim ring, dog-dish hubcap, brake drum; dark wells */}
      {[-1.55, 1.6].flatMap((wx) => [-1, 1].map((s) => {
        const x = wx > 0 ? nose(wx) - crush * 0.05 : wx;
        return (
          <group key={`${wx}${s}`}>
            <mesh geometry={G.well} material={mats.well} position={[wx, 0.4, s * 0.78]} userData={{ink: false}} />
            {scale >= 0.5 ? (
              // full-size car: the detailed whitewall on a chrome wheel cover (wheels.tsx)
              <group position={[x, 0.4, s * 0.78]} rotation={[0, 0, wx > 0 ? crush * 0.08 : 0]}>
                <ClassicWheel side={s as 1 | -1} paint={paint.lower} shadow={shadow} />
              </group>
            ) : (
            <group position={[x, 0.4, s * 0.78]} rotation={[0, 0, wx > 0 ? crush * 0.08 : 0]} scale={[1, 1, s]}>
              <mesh geometry={G.wheel} material={mats.tire} castShadow={shadow} />
              <mesh geometry={G.side} material={mats.rubber} castShadow={shadow} />
              <mesh geometry={G.side} material={mats.rubber} scale={[1, 1, -1]} userData={{ink: false}} />
              <mesh geometry={G.white} material={mats.whitewall} userData={{ink: false}} />
              <mesh geometry={G.drum} material={mats.drum} userData={{ink: false}} />
              <mesh geometry={G.rim} material={mats.rimPaint} userData={{ink: false}} />
              <mesh geometry={G.trimRing} material={mats.chromeDS} userData={{ink: false}} />
              <mesh geometry={G.cap} material={mats.chromeDS} userData={{ink: false}} />
              <mesh geometry={G.emblem} material={mats.tail} userData={{ink: false}} />
            </group>
            )}
          </group>
        );
      }))}
      </Ink>
      {shadow && <mesh material={mats.pool} position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[6.2, 2.5, 1]} renderOrder={1}><planeGeometry /></mesh>}
    </group>
  );
};
