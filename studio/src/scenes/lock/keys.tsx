import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {BRAND, clamp, ease, rng} from '../../lib/anim';
import {KEY_TIP, PZ, keyBottom, keyProfile} from './geo';
import {brushedTex} from './parts';
import {GY, TOWN, doorPos} from './town';

/* ===================== جدار المفاتيح (6000 شكل) ===================== */

export const WALL_COLS = 40, WALL_ROWS = 150;
export const CELL_X = 72, CELL_Y = 28;

/** مفتاح خفيف (LOD) للجدار */
const lodKeyGeo = (cuts: number[]) => {
  const sh = new THREE.Shape();
  sh.moveTo(0, -5.4);
  sh.lineTo(25, -5.4);
  sh.lineTo(KEY_TIP, keyBottom(KEY_TIP));
  for (let s = KEY_TIP; s > 0; s -= 0.45) sh.lineTo(s, keyProfile(cuts, s));
  sh.lineTo(0, 2.9); sh.lineTo(0, 4.4); sh.lineTo(-4.1, 4.4);
  sh.absarc(-14.5, -0.5, 11.5, 0.44, Math.PI * 2 - 0.58, false);
  sh.lineTo(0, -6.8); sh.lineTo(0, -5.4);
  const hole = new THREE.Path(); hole.absarc(-20.3, -0.5, 2.7, 0, Math.PI * 2, true); sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, {depth: 2, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 1, curveSegments: 14});
  // نفس اتجاه المفتاح البطل بالعالم: الشفرة لـ +x، والسماكة على z
  g.translate(0, 0, -1);
  g.computeVertexNormals();
  return g;
};

export const VARIANTS = [[2, 4, 1, 5, 3], [5, 2, 3, 1, 4], [1, 3, 5, 2, 6], [4, 6, 2, 3, 1], [6, 1, 4, 2, 5], [3, 5, 1, 6, 2]];

type WallKey = {c: number; r: number; x: number; y: number; z: number; v: number; tApp: number; silver: boolean; dist: number; fly: number; house: number; ph: number};

/** حساب الجدار: الخلية (C0,R0) هي المفتاح البطل */
export const C0 = 20, R0 = 36;
export const makeWall = (hero: THREE.Vector3) => {
  const r = rng(91);
  const H = TOWN();
  // ترتيب عشوائي للبيوت اللي بيوصلها مفتاح بالموجة الأولى
  const order = H.map((_, k) => k);
  for (let k = order.length - 1; k > 0; k--) { const q = Math.floor(r() * (k + 1)); [order[k], order[q]] = [order[q], order[k]]; }
  const keys: WallKey[] = [];
  let hi = 0;
  for (let c = 0; c < WALL_COLS; c++) for (let rr = 0; rr < WALL_ROWS; rr++) {
    if (c === C0 && rr === R0) continue;
    const dc = c - C0, dr = rr - R0;
    const dist = Math.hypot(dc * CELL_X, dr * CELL_Y);
    const near = dc === 0 && Math.abs(dr) <= 2;
    keys.push({
      c, r: rr, x: hero.x + dc * CELL_X, y: hero.y + dr * CELL_Y, z: hero.z, v: Math.floor(r() * VARIANTS.length), silver: r() < 0.45,
      dist, tApp: near ? 37.95 + (Math.abs(dr) - 1) * 0.22 : 40.35 + Math.pow(dist / 2400, 0.8) * 2.0 + r() * 0.15,
      fly: 44.75 + r() * 1.3, house: order[hi++ % order.length], ph: r() * 6.28,
    });
  }
  return {keys, rest: order.slice(hi)};
};

const tmp = {M: new THREE.Matrix4(), P: new THREE.Vector3(), Q: new THREE.Quaternion(), S: new THREE.Vector3(), C: new THREE.Color(), E: new THREE.Euler()};

export const KeyWall: React.FC<{t: number; hero: THREE.Vector3; wall: ReturnType<typeof makeWall>}> = ({t, hero, wall}) => {
  const geos = useMemo(() => VARIANTS.map(lodKeyGeo), []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#ffffff', metalness: 1, roughness: 0.55, roughnessMap: brushedTex(), envMapIntensity: 1.5, clearcoat: 0.4, clearcoatRoughness: 0.25}), []);
  const byV = useMemo(() => VARIANTS.map((_, v) => wall.keys.filter((k) => k.v === v)), [wall]);
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const gold = new THREE.Color('#e9c070'), silver = new THREE.Color('#c9ced6'), hot = new THREE.Color('#fff1c4');
  useLayoutEffect(() => {
    byV.forEach((list, v) => {
      const m = refs.current[v];
      if (!m) return;
      list.forEach((k, i) => {
        const app = ease('back.out(1.8)')(clamp((t - k.tApp) / 0.5));
        const gone = clamp((t - k.fly) / 0.18);
        // المفاتيح القريبة (البدائل) بتنزلق من مكان البطل لخليتها
        const nearK = k.c === C0 && Math.abs(k.r - R0) <= 2;
        const slide = nearK ? ease('power3.out')(clamp((t - k.tApp) / 0.7)) : 1;
        const x = nearK ? hero.x : k.x;
        const y = nearK ? hero.y + (k.y - hero.y) * slide : k.y;
        const s = Math.max(0.0001, (nearK ? 1 : app) * (1 - gone));
        const sway = 0.06 * Math.sin(t * 1.3 + k.ph) * app;
        tmp.E.set(0, sway, 0.03 * Math.sin(t * 0.9 + k.ph));
        tmp.Q.setFromEuler(tmp.E);
        tmp.P.set(x, y, hero.z + 4 * Math.sin(t * 1.1 + k.ph));
        tmp.S.setScalar(s);
        tmp.M.compose(tmp.P, tmp.Q, tmp.S);
        m.setMatrixAt(i, tmp.M);
        // موجة ضو بتمشي من البطل لبرّا عند "6000"
        const wave = clamp(1 - Math.abs(k.dist - (t - 42.85) * 2600) / 260) * (t > 42.85 ? 1 : 0);
        tmp.C.copy(k.silver ? silver : gold).lerp(hot, wave * 0.8).multiplyScalar(1 + wave * 1.6);
        m.setColorAt(i, tmp.C);
      });
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  });
  if (t < 37.8 || t > 46.4) return null;
  return (
    <>
      {geos.map((g, v) => (
        <instancedMesh key={v} ref={(el) => { refs.current[v] = el; }} args={[g, mat, byV[v].length]} frustumCulled={false} castShadow />
      ))}
    </>
  );
};

/* ===================== شرارات المفاتيح الطايرة للبيوت ===================== */

const sparkTex = (() => {
  let c: THREE.CanvasTexture | null = null;
  return () => {
    if (c) return c;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d')!;
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,214,150,0.9)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    c = new THREE.CanvasTexture(cv); c.colorSpace = THREE.SRGBColorSpace;
    return c;
  };
})();

export type Flight = {from: THREE.Vector3; to: THREE.Vector3; t0: number; dur: number; h: number; house: number};

export const makeFlights = (wall: ReturnType<typeof makeWall>) => {
  const r = rng(13);
  const H = TOWN();
  const f: Flight[] = wall.keys.map((k) => {
    const to = doorPos(H[k.house]);
    const from = new THREE.Vector3(k.x, k.y, k.z);
    return {from, to, t0: k.fly, dur: 1.2 + r() * 0.6, h: 30000 + from.distanceTo(to) * 0.35, house: k.house};
  });
  // الموجة الثانية: بيوت ما وصلها مفتاح بالأولى → نفس الأشكال بتتكرر (من السما)
  wall.rest.forEach((hidx) => {
    const to = doorPos(H[hidx]);
    const from = new THREE.Vector3(to.x + (r() - 0.5) * 80000, 260000 + r() * 60000, to.z + (r() - 0.5) * 80000);
    f.push({from, to, t0: 46.05 + r() * 1.1, dur: 0.9 + r() * 0.4, h: 0, house: hidx});
  });
  return f;
};

export const arrival = (fl: Flight[]) => {
  const a = new Float32Array(TOWN().length).fill(Infinity);
  fl.forEach((f) => { a[f.house] = Math.min(a[f.house], f.t0 + f.dur); });
  return a;
};

export const Sparks: React.FC<{t: number; flights: Flight[]}> = ({t, flights}) => {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(flights.length * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(flights.length * 3), 3));
    return g;
  }, [flights]);
  useLayoutEffect(() => {
    const pos = geo.attributes.position as THREE.BufferAttribute, col = geo.attributes.color as THREE.BufferAttribute;
    const P = new THREE.Vector3();
    flights.forEach((f, i) => {
      const u = (t - f.t0) / f.dur;
      if (u <= 0 || u >= 1.08) { pos.setXYZ(i, 0, -1e9, 0); col.setXYZ(i, 0, 0, 0); return; }
      const k = ease('power1.inOut')(clamp(u));
      P.lerpVectors(f.from, f.to, k);
      P.y += f.h * 4 * k * (1 - k);
      pos.setXYZ(i, P.x, P.y, P.z);
      const b = u > 1 ? 1 - (u - 1) / 0.08 : 1;
      col.setXYZ(i, 1.0 * b, 0.78 * b, 0.45 * b);
    });
    pos.needsUpdate = true; col.needsUpdate = true;
    geo.computeBoundingSphere();
  });
  if (t < 44.7 || t > 48.8) return null;
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial map={sparkTex()} vertexColors size={7} sizeAttenuation={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* ===================== أعمدة ضو البيوت التوأم + الأقواس ===================== */

const beamTex = (() => {
  let c: THREE.CanvasTexture | null = null;
  return () => {
    if (c) return c;
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
    const g = cv.getContext('2d')!;
    const gr = g.createLinearGradient(0, 256, 0, 0);
    gr.addColorStop(0, 'rgba(255,200,120,0.9)'); gr.addColorStop(0.3, 'rgba(255,170,80,0.35)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    c = new THREE.CanvasTexture(cv); c.colorSpace = THREE.SRGBColorSpace;
    return c;
  };
})();

export const Beams: React.FC<{pts: THREE.Vector3[]; op: number; arcs: number; hero: THREE.Vector3}> = ({pts, op, arcs, hero}) => {
  const tubes = useMemo(() => pts.map((p) => {
    const a = hero.clone().setY(GY + 6000), b = p.clone().setY(GY + 6000);
    const mid = a.clone().lerp(b, 0.5); mid.y += a.distanceTo(b) * 0.28;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    return new THREE.TubeGeometry(curve, 120, 900, 8, false);
  }), [pts, hero]);
  if (op < 0.01) return null;
  return (
    <group>
      {[hero, ...pts].map((p, i) => (
        <mesh key={i} position={[p.x, GY + 45000, p.z]}>
          <cylinderGeometry args={[1400, 2600, 90000, 24, 1, true]} />
          <meshBasicMaterial map={beamTex()} color={new THREE.Color('#ffb24f').multiplyScalar(1.7)} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} fog={false} />
        </mesh>
      ))}
      {tubes.map((g, i) => {
        const cnt = g.index ? g.index.count : 0;
        g.setDrawRange(0, Math.floor((cnt * clamp(arcs * 1.15 - i * 0.03)) / 6) * 6);
        return (
          <mesh key={'a' + i} geometry={g}>
            <meshBasicMaterial color={new THREE.Color('#ffd08a').multiplyScalar(2.5)} transparent opacity={op * 0.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
          </mesh>
        );
      })}
    </group>
  );
};

export {PZ};
