import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {BRAND, clamp, ease, lerp, rng} from '../../lib/anim';
import {glow} from '../../three/textures';
import {Inst, sm} from '../nose/parts';
import {useLabel} from '../../three/common';
import geo from './geo.json';

/*
 * حلقة 27 — ليش الدقيقة 60 ثانية؟  القطع المشتركة بين المشاهد.
 */

export {Inst, sm};
const TAU = Math.PI * 2;

/* ---------- قوام ---------- */

/** ضجيج قيمة ناعم (حتمي) على canvas، للخشونة واللون */
const noiseCanvas = (S: number, seed: number, octaves = 5, base = 4) => {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  const q = rng(seed);
  const grids = Array.from({length: octaves}, (_, o) => {
    const n = base * 2 ** o;
    return {n, v: Array.from({length: n * n}, () => q())};
  });
  const at = (gr: {n: number; v: number[]}, x: number, y: number) => {
    const fx = x * gr.n, fy = y * gr.n;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const v = (i: number, j: number) => gr.v[((j % gr.n) + gr.n) % gr.n * gr.n + (((i % gr.n) + gr.n) % gr.n)];
    return lerp(lerp(v(x0, y0), v(x0 + 1, y0), sx), lerp(v(x0, y0 + 1), v(x0 + 1, y0 + 1), sx), sy);
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let s = 0, a = 1, tot = 0;
    grids.forEach((gr) => { s += at(gr, x / S, y / S) * a; tot += a; a *= 0.5; });
    const v = Math.floor((s / tot) * 255);
    const i = (y * S + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
};

const texCache = new Map<string, THREE.Texture>();
const cached = (k: string, make: () => THREE.Texture) => {
  let t = texCache.get(k);
  if (!t) { t = make(); texCache.set(k, t); }
  return t;
};
export const clayBump = () => cached('clayBump', () => {
  const t = new THREE.CanvasTexture(noiseCanvas(256, 11, 6, 6));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
});
export const softNoise = () => cached('softNoise', () => {
  const t = new THREE.CanvasTexture(noiseCanvas(256, 5, 4, 3));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
});
export const GLOW_O = () => cached('glowO', () => glow('#fff1d6', '#ff8a3d'));
export const GLOW_C = () => cached('glowC', () => glow('#e9fbff', '#5ad1ff'));
export const GLOW_R = () => cached('glowR', () => glow('#ffe3e6', '#ff4d5e'));

/** قرص "sunburst" للساعة: خطوط شعاعية ناعمة (لمعة المعدن المصقول) */
const sunburst = (col: string) => cached('sun' + col, () => {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, '#2e4a74');
  gr.addColorStop(0.75, col);
  gr.addColorStop(1, '#0d182a');
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  const q = rng(3);
  g.globalCompositeOperation = 'overlay';
  for (let i = 0; i < 0; i++) {
    const a = q() * TAU;
    g.strokeStyle = `rgba(255,255,255,${0.006 + q() * 0.014})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(S / 2, S / 2);
    g.lineTo(S / 2 + Math.cos(a) * S, S / 2 + Math.sin(a) * S);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
});

/* ---------- مواد ---------- */

export const STEEL = {color: '#e6ebf1', metalness: 1, roughness: 0.18, envMapIntensity: 1.6};
export const BRASS = {color: '#d9a85b', metalness: 1, roughness: 0.28, envMapIntensity: 1.5};
export const CLAY = '#b8784c';

export const ClayMat: React.FC<{color?: string; rep?: number; bump?: number; emissive?: string; ei?: number}> = ({color = CLAY, rep = 3, bump = 0.06, emissive = '#000000', ei = 0}) => {
  const b = useMemo(() => {
    const t = clayBump().clone();
    t.needsUpdate = true;
    t.repeat.set(rep, rep);
    return t;
  }, [rep]);
  return <meshPhysicalMaterial color={color} roughness={0.82} metalness={0} bumpMap={b} bumpScale={bump} sheen={0.6} sheenColor="#ffd2a8" sheenRoughness={0.6} emissive={emissive} emissiveIntensity={ei} envMapIntensity={0.7} />;
};

/* ---------- حلقة العلامات (بتتحوّل بين 60 و100 و10) ---------- */

export type TickLayout = {n: number; col: THREE.Color; major: number};
/** حالة الحلقة عند زمن معيّن: انتقال من تقسيم لتقسيم */
export type TickState = {a: TickLayout; b: TickLayout; p: number};
const MAXT = 100;

export const TickRing: React.FC<{st: TickState; r: number; len?: number; w?: number; glowK?: number; y?: number}> = ({st, r, len = 0.42, w = 0.06, glowK = 0.6, y = 0.06}) => {
  const geom = useMemo(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0, -0.5), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const p = ease('expo.inOut')(st.p);
  return (
    <Inst count={MAXT} geo={geom} colors fill={(i, m, c) => {
      const lay = (L: TickLayout) => {
        const vis = i < L.n ? 1 : 0;
        // العلامات الزايدة بتنضم لآخر علامة ظاهرة
        const k = Math.min(i, L.n - 1);
        const ang = (k / L.n) * TAU;
        const maj = L.major > 0 && k % L.major === 0 ? 1 : 0;
        return {vis, ang, maj};
      };
      const A = lay(st.a), B = lay(st.b);
      // أقصر طريق للزاوية
      let da = B.ang - A.ang;
      if (da > Math.PI) da -= TAU;
      if (da < -Math.PI) da += TAU;
      const stag = clamp(p * 1.25 - (i / MAXT) * 0.25);
      const ang = A.ang + da * stag;
      const vis = lerp(A.vis, B.vis, stag);
      if (vis < 0.01) return false;
      const maj = lerp(A.maj, B.maj, stag);
      const L = len * (1 + 0.9 * maj), W = w * (1 + 1.2 * maj);
      q.setFromAxisAngle(up, -ang);
      m.compose(new THREE.Vector3(Math.sin(ang) * r, y, -Math.cos(ang) * r), q, new THREE.Vector3(W * vis, 0.04, L * vis));
      c.copy(st.a.col).lerp(st.b.col, stag).multiplyScalar(1 + glowK * maj);
    }}>
      <meshStandardMaterial roughness={0.35} metalness={0.2} toneMapped={false} />
    </Inst>
  );
};

export const LAYOUT = {
  m60: {n: 60, col: new THREE.Color('#f4f7fb'), major: 5},
  m100: {n: 100, col: new THREE.Color(BRAND.red), major: 10},
  m10: {n: 10, col: new THREE.Color(BRAND.cyan), major: 1},
  o60: {n: 60, col: new THREE.Color(BRAND.orange), major: 5},
} satisfies Record<string, TickLayout>;

/* ---------- عقرب ---------- */

const handShape = (len: number, w: number, tail: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.5, -tail);
  s.lineTo(w * 0.5, -tail);
  s.lineTo(w * 0.32, len * 0.92);
  s.lineTo(0, len);
  s.lineTo(-w * 0.32, len * 0.92);
  s.closePath();
  return s;
};
export const Hand3: React.FC<{len: number; w: number; tail?: number; ang: number; y: number; color?: string; metal?: boolean; emissive?: string; ei?: number}> = ({len, w, tail = 0.6, ang, y, color = '#f4f7fb', metal = true, emissive = '#000', ei = 0}) => {
  const g = useMemo(() => {
    const e = new THREE.ExtrudeGeometry(handShape(len, w, tail), {depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2});
    e.rotateX(-Math.PI / 2);
    return e;
  }, [len, w, tail]);
  return (
    <mesh geometry={g} position={[0, y, 0]} rotation={[0, -ang, 0]} castShadow>
      <meshStandardMaterial color={color} metalness={metal ? 1 : 0.1} roughness={metal ? 0.22 : 0.4} envMapIntensity={1.6} emissive={emissive} emissiveIntensity={ei} toneMapped={ei === 0} />
    </mesh>
  );
};

/* ---------- الساعة (بطل الحلقة) ---------- */

/** ساعة حيطة/جيب فخمة، وجهها لفوق (+y). نصف القطر 4 */
export const Watch: React.FC<{t: number; ticks: TickState; dialCol?: string; enamel?: number; numerals10?: number; secAng: number; minAng: number; hrAng: number; brass?: number; glass?: number}> = ({t, ticks, dialCol = '#18294a', enamel = 0, numerals10 = 0, secAng, minAng, hrAng, brass = 0, glass = 1}) => {
  const sun = sunburst(dialCol);
  const bezel = useMemo(() => new THREE.TorusGeometry(4.25, 0.32, 48, 160).rotateX(Math.PI / 2), []);
  const caseG = useMemo(() => new THREE.CylinderGeometry(4.3, 4.1, 0.9, 160, 1, false), []);
  const metal = brass > 0.5 ? BRASS : STEEL;
  const steelCol = new THREE.Color(STEEL.color).lerp(new THREE.Color(BRASS.color), brass);
  const dialC = new THREE.Color('#ffffff').lerp(new THREE.Color('#f3ecdc'), enamel);
  return (
    <group>
      {/* جسم الساعة */}
      <mesh geometry={caseG} position={[0, -0.45, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...metal} color={steelCol} roughness={0.32} />
      </mesh>
      <mesh geometry={bezel} position={[0, 0.06, 0]} castShadow>
        <meshStandardMaterial {...metal} color={steelCol} />
      </mesh>
      {/* الوجه */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[4.05, 160]} />
        <meshStandardMaterial map={enamel < 0.99 ? sun : null} color={dialC} metalness={lerp(0.55, 0.0, enamel)} roughness={lerp(0.32, 0.5, enamel)} envMapIntensity={1.2} />
      </mesh>
      {enamel > 0.01 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.036, 0]}>
          <circleGeometry args={[4.05, 160]} />
          <meshStandardMaterial color="#fbf5e8" roughness={0.38} metalness={0} transparent opacity={enamel} envMapIntensity={1.4} depthWrite={false} />
        </mesh>
      )}
      {/* حلقة دقايق داخلية رفيعة */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.042, 0]}>
        <ringGeometry args={[3.08, 3.11, 160]} />
        <meshBasicMaterial color={enamel > 0.5 ? '#3a3a3a' : '#9fb6d4'} transparent opacity={0.55} />
      </mesh>
      <TickRing st={ticks} r={3.75} len={0.42} w={0.075} />
      {numerals10 > 0.01 && <Numerals n={10} r={2.55} op={numerals10} color="#1d1d1d" />}
      {/* العقارب */}
      <Hand3 len={2.15} w={0.3} tail={0.45} ang={hrAng} y={0.1} color={enamel > 0.5 ? '#1b1b1b' : '#f4f7fb'} metal={enamel < 0.5} />
      <Hand3 len={3.25} w={0.22} tail={0.55} ang={minAng} y={0.16} color={enamel > 0.5 ? '#1b1b1b' : '#f4f7fb'} metal={enamel < 0.5} />
      <Hand3 len={3.6} w={0.07} tail={1.0} ang={secAng} y={0.22} color={BRAND.orange} metal={false} emissive={BRAND.orange} ei={0.8} />
      <mesh position={[0, 0.26, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.12, 32]} />
        <meshStandardMaterial {...metal} color={steelCol} />
      </mesh>
      {/* الزجاج */}
      {glass > 0.01 && (
        <mesh position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
          <circleGeometry args={[4.1, 160]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.05 * glass} roughness={0.08} metalness={0} clearcoat={1} clearcoatRoughness={0.1} envMapIntensity={1.2} depthWrite={false} />
        </mesh>
      )}
      <Tip t={t} />
    </group>
  );
};

/** توهج صغير على راس عقرب الثواني (ما بيتغيّر) */
const Tip: React.FC<{t: number}> = () => null;

/** أرقام الساعة العشرية (1..10) */
export const Numerals: React.FC<{n: number; r: number; op: number; color?: string; size?: number}> = ({n, r, op, color = '#ffffff', size = 0.9}) => (
  <group>
    {Array.from({length: n}, (_, i) => {
      const k = i + 1;
      const ang = (k / n) * TAU;
      return <Numeral key={i} text={String(k)} pos={[Math.sin(ang) * r, 0.075, -Math.cos(ang) * r]} op={op} color={color} size={size} />;
    })}
  </group>
);
const Numeral: React.FC<{text: string; pos: [number, number, number]; op: number; color: string; size: number}> = ({text, pos, op, color, size}) => {
  const tex = useLabel(text, {size: 120, color, weight: 700, w: 256, h: 160});
  return (
    <mesh position={pos} rotation={[-Math.PI / 2, 0, 0]} renderOrder={6}>
      <planeGeometry args={[size * 1.6, size]} />
      <meshBasicMaterial map={tex} transparent opacity={op} depthWrite={false} />
    </mesh>
  );
};

/* ---------- لافتة نص (billboard) ---------- */

export const Label3: React.FC<{text: string; pos: [number, number, number]; op: number; h?: number; color?: string; face?: [number, number, number]}> = ({text, pos, op, h = 1, color = '#ffffff', face}) => {
  const tex = useLabel(text, {size: 110, color, weight: 900, w: 640, h: 170});
  if (op < 0.01) return null;
  if (face) {
    return (
      <mesh position={pos} rotation={face}>
        <planeGeometry args={[h * 3.76, h]} />
        <meshBasicMaterial map={tex} transparent opacity={op} depthWrite={false} toneMapped={false} />
      </mesh>
    );
  }
  return (
    <sprite position={pos} scale={[h * 3.76, h, 1]} renderOrder={10}>
      <spriteMaterial map={tex} transparent opacity={op} depthWrite={false} depthTest={false} toneMapped={false} />
    </sprite>
  );
};

/* ---------- الخريطة ---------- */

export const MAP = {lon0: 20, lat0: 40, k: 1, cos: Math.cos((40 * Math.PI) / 180)};
/** خط طول/عرض → إحداثيات المشهد (الشمال = -z) */
export const ll = (lon: number, lat: number, y = 0): THREE.Vector3 => new THREE.Vector3((lon - MAP.lon0) * MAP.cos * MAP.k, y, -(lat - MAP.lat0) * MAP.k);
export const PLACES = {
  babylon: [44.42, 32.54] as [number, number],
  ur: [46.1, 30.96] as [number, number],
  alexandria: [29.92, 31.2] as [number, number],
  paris: [2.35, 48.86] as [number, number],
  baghdad: [44.36, 33.31] as [number, number],
};
export const LAND_H = 0.32;

type GeoT = {land: {o: number[][]; h: number[][][]}[]; rivers: {n: string; p: number[][]}[]};
const G = geo as unknown as GeoT;

const landGeo = () => {
  const shapes = G.land.map((pl) => {
    const toV = (p: number[]) => {
      const v = ll(p[0], p[1]);
      return new THREE.Vector2(v.x, -v.z);
    };
    const s = new THREE.Shape(pl.o.map(toV));
    pl.h.forEach((h) => s.holes.push(new THREE.Path(h.map(toV))));
    return s;
  });
  const g = new THREE.ExtrudeGeometry(shapes, {depth: LAND_H, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 3, curveSegments: 1});
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
};
let LAND_CACHE: THREE.BufferGeometry | null = null;

/** لون الأرض: رمل/رق قديم مع تبقيع ناعم */
const landTex = () => cached('landTex', () => {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const n = noiseCanvas(256, 21, 6, 5);
  g.fillStyle = '#c8ae84';
  g.fillRect(0, 0, S, S);
  g.globalAlpha = 0.5;
  g.globalCompositeOperation = 'multiply';
  g.drawImage(n, 0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.06, 0.06);
  return t;
});

/** خريطة بارزة متل مجسّم متحف: يابسة رملية فوق بحر كحلي غامق */
export const ReliefMap: React.FC<{night?: number; dimOthers?: number; focus?: [number, number]; focusR?: number}> = ({night = 0}) => {
  const g = useMemo(() => (LAND_CACHE ??= landGeo()), []);
  const lt = landTex();
  const bump = useMemo(() => {
    const b = softNoise().clone();
    b.needsUpdate = true;
    b.repeat.set(0.12, 0.12);
    return b;
  }, []);
  const landCol = new THREE.Color('#ffffff').lerp(new THREE.Color('#5b6b86'), night);
  return (
    <group>
      <mesh geometry={g}>
        <meshStandardMaterial map={lt} color={landCol} roughness={0.9} metalness={0} bumpMap={bump} bumpScale={0.6} envMapIntensity={0.6} />
      </mesh>
      {/* البحر */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[260, 200]} />
        <meshPhysicalMaterial color={night > 0.5 ? '#08142a' : '#0d2242'} roughness={0.28} metalness={0.1} clearcoat={0.8} clearcoatRoughness={0.2} envMapIntensity={0.9} />
      </mesh>
      <Coast night={night} />
    </group>
  );
};

/** خط ساحل رفيع مضوي */
const Coast: React.FC<{night: number}> = ({night}) => {
  const lines = useMemo(() => G.land.map((pl) => {
    const pts = pl.o.map((p) => ll(p[0], p[1], 0.05));
    return new THREE.BufferGeometry().setFromPoints(pts);
  }), []);
  return (
    <group>
      {lines.map((l, i) => (
        <lineLoop key={i} geometry={l}>
          <lineBasicMaterial color={BRAND.cyan} transparent opacity={0.35 + 0.35 * night} toneMapped={false} />
        </lineLoop>
      ))}
    </group>
  );
};

/** نهر مضوي بينرسم من المنبع للمصب (reveal 0..1) */
export const River: React.FC<{names: string[]; reveal: number; color?: string; r?: number; op?: number; ei?: number}> = ({names, reveal, color = BRAND.cyan, r = 0.07, op = 1, ei = 2.2}) => {
  const tubes = useMemo(() => G.rivers.filter((rv) => names.includes(rv.n)).map((rv) => {
    const pts = rv.p.map((p) => ll(p[0], p[1], LAND_H + 0.1));
    // مصب الأنهار لتحت (جنوب): رتّب من الشمال للجنوب
    if (pts[0].z > pts[pts.length - 1].z) pts.reverse();
    const curve = new THREE.CatmullRomCurve3(pts);
    const seg = Math.max(40, pts.length * 3);
    return new THREE.TubeGeometry(curve, seg, r, 8, false);
  }), [names, r]);
  if (reveal <= 0.001 || op < 0.01) return null;
  return (
    <group>
      {tubes.map((tg, i) => {
        const total = tg.index!.count;
        const per = 8 * 6;
        tg.setDrawRange(0, Math.floor((total / per) * clamp(reveal)) * per);
        return (
          <mesh key={i} geometry={tg}>
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={ei} transparent opacity={op} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** دبوس مكان: نقطة مضوية + عمود ضو + موجة على الأرض */
export const Pin: React.FC<{at: [number, number]; op: number; t: number; color?: string; h?: number}> = ({at, op, t, color = BRAND.orange, h = 3}) => {
  if (op < 0.01) return null;
  const p = ll(at[0], at[1], LAND_H + 0.02);
  const tex = color === BRAND.cyan ? GLOW_C() : GLOW_O();
  const wave = (t * 0.7) % 1;
  return (
    <group position={p}>
      <mesh position={[0, 0.22 * op, 0]}>
        <sphereGeometry args={[0.2, 24, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.5} toneMapped={false} transparent opacity={op} />
      </mesh>
      <mesh position={[0, (h * op) / 2, 0]}>
        <cylinderGeometry args={[0.04, 0.12, h * op, 16, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.35 * op} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.2 + wave * 1.6, 0.26 + wave * 1.6, 64]} />
        <meshBasicMaterial color={color} transparent opacity={(1 - wave) * 0.7 * op} toneMapped={false} depthWrite={false} />
      </mesh>
      <sprite position={[0, 0.25, 0]} scale={[2.2 * op, 2.2 * op, 1]}>
        <spriteMaterial map={tex} transparent opacity={0.8 * op} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
};

/** قوس طيران بين مكانين على الخريطة (reveal 0..1) */
export const Arc: React.FC<{from: [number, number]; to: [number, number]; reveal: number; lift?: number; color?: string; op?: number}> = ({from, to, reveal, lift = 3, color = BRAND.orange, op = 1}) => {
  const tg = useMemo(() => {
    const a = ll(from[0], from[1], LAND_H + 0.1), b = ll(to[0], to[1], LAND_H + 0.1);
    const m = a.clone().lerp(b, 0.5);
    m.y += lift;
    const curve = new THREE.QuadraticBezierCurve3(a, m, b);
    return new THREE.TubeGeometry(curve, 160, 0.06, 8, false);
  }, [from, to, lift]);
  if (reveal <= 0.001 || op < 0.01) return null;
  const per = 8 * 6;
  tg.setDrawRange(0, Math.floor((tg.index!.count / per) * clamp(reveal)) * per);
  return (
    <mesh geometry={tg}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} transparent opacity={op} toneMapped={false} />
    </mesh>
  );
};
/** نقطة على قوس (لرأس الخط المتحرك) */
export const arcPoint = (from: [number, number], to: [number, number], k: number, lift = 3) => {
  const a = ll(from[0], from[1], LAND_H + 0.1), b = ll(to[0], to[1], LAND_H + 0.1);
  const m = a.clone().lerp(b, 0.5);
  m.y += lift;
  return new THREE.QuadraticBezierCurve3(a, m, b).getPoint(clamp(k));
};

/* ---------- لوح طين مسماري ---------- */

/** خريطة نتوء لكتابة مسمارية: صفوف إسافين مضغوطة بالطين */
const cuneiTex = () => cached('cunei', () => {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, S, S);
  const q = rng(8);
  const rows = 12;
  for (let r = 0; r < rows; r++) {
    const y = 70 + r * ((S - 140) / (rows - 1));
    g.fillStyle = '#9a9a9a';
    g.fillRect(40, y + 30, S - 80, 3);
    let x = 70;
    while (x < S - 90) {
      const kind = q();
      const sz = 22 + q() * 16;
      const wedge = (cx: number, cy: number, ang: number, s: number) => {
        g.save();
        g.translate(cx, cy);
        g.rotate(ang);
        const gr = g.createLinearGradient(-s * 0.5, 0, s * 0.6, 0);
        gr.addColorStop(0, '#1c1c1c');
        gr.addColorStop(1, '#7a7a7a');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(-s * 0.5, -s * 0.32);
        g.lineTo(-s * 0.5, s * 0.32);
        g.lineTo(s * 0.7, 0);
        g.closePath();
        g.fill();
        g.restore();
      };
      if (kind < 0.45) wedge(x, y, Math.PI / 2, sz);
      else if (kind < 0.75) wedge(x, y, 0, sz);
      else { wedge(x, y - 8, Math.PI / 2, sz * 0.8); wedge(x + 6, y + 10, Math.PI / 2, sz * 0.8); }
      x += sz * (0.9 + q() * 0.7);
    }
  }
  const t = new THREE.CanvasTexture(c);
  return t;
});

/** صندوق مدوّر (superellipsoid) من كرة: للوح والكف */
export const roundedBlob = (sx: number, sy: number, sz: number, e = 0.35, seg = 64) => {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const f = (v: number) => Math.sign(v) * Math.abs(v) ** e;
    p.setXYZ(i, f(p.getX(i)) * sx, f(p.getY(i)) * sy, f(p.getZ(i)) * sz);
  }
  g.computeVertexNormals();
  return g;
};

export const ClayTablet: React.FC<{press?: number}> = () => {
  const g = useMemo(() => {
    const geo2 = roundedBlob(5.2, 0.55, 3.6, 0.22, 96);
    // وجه منفوخ شوي بالنص متل الألواح الحقيقية
    const p = geo2.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 5.2, z = p.getZ(i) / 3.6, y = p.getY(i);
      p.setY(i, y + Math.sign(y) * 0.18 * (1 - x * x) * (1 - z * z));
    }
    geo2.computeVertexNormals();
    // uv من فوق
    const uv = geo2.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 10.4 + 0.5, p.getZ(i) / 7.2 + 0.5);
    return geo2;
  }, []);
  const b = cuneiTex();
  return (
    <mesh geometry={g} castShadow receiveShadow>
      <meshPhysicalMaterial color="#b07a52" roughness={0.88} bumpMap={b} bumpScale={4} sheen={0.4} sheenColor="#ffcfa0" envMapIntensity={0.7} />
    </mesh>
  );
};

/* ---------- حبات طين للعدّ (tokens) ---------- */

export const tokenGeo = (seed: number) => {
  const g = new THREE.IcosahedronGeometry(0.42, 4);
  const p = g.attributes.position as THREE.BufferAttribute;
  const q = rng(seed);
  const ph = [q() * 6, q() * 6, q() * 6];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const n = 1 + 0.025 * Math.sin(v.x * 5 + ph[0]) * Math.sin(v.y * 4 + ph[1]) + 0.015 * Math.sin(v.z * 6 + ph[2]);
    v.multiplyScalar(n);
    v.y *= 0.78;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};

/** ترتيب n حبة بـk مجموعات: المجموعات بصف/شبكة، وكل مجموعة كومة مرتبة */
export const groupLayout = (n: number, k: number, gap = 1.25, step = 0.95) => {
  const per = n / k;
  const cols = k <= 3 ? k : k <= 6 ? Math.ceil(k / 2) : 4;
  const rowsG = Math.ceil(k / cols);
  // حجم المجموعة
  const gc = Math.ceil(Math.sqrt(per * 1.3));
  const gr = Math.ceil(per / gc);
  const gw = gc * step, gh = gr * step;
  const pts: {x: number; z: number; g: number}[] = [];
  const centers: {x: number; z: number; w: number; h: number}[] = [];
  for (let gi = 0; gi < k; gi++) {
    const cx = ((gi % cols) - (cols - 1) / 2) * (gw + gap);
    const cz = (Math.floor(gi / cols) - (rowsG - 1) / 2) * (gh + gap);
    centers.push({x: cx, z: cz, w: gw, h: gh});
    for (let j = 0; j < per; j++) {
      const c = j % gc, r = Math.floor(j / gc);
      const rowN = r === gr - 1 ? per - r * gc : gc;
      pts.push({x: cx + (c - (rowN - 1) / 2) * step, z: cz + (r - (gr - 1) / 2) * step, g: gi});
    }
  }
  return {pts, centers};
};

/* ---------- إيد طين (مفاصل حقيقية) ---------- */

/** فالانكس: كبسولة مدببة شوي، طولها L على محور +y من الأصل */
const phalanxGeo = (L: number, r0: number, r1: number) => {
  const g = new THREE.CapsuleGeometry(1, 1, 10, 24);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // الكبسولة: y من -1.5 لـ1.5 (نص قطر 1 + نص طول 0.5)
    const k = clamp((y + 1.5) / 3);
    const r = lerp(r0, r1, k);
    // وجه الكف أعرض شوي ومسطح (z+ = جهة الكف)
    const flat = z > 0 ? 0.86 : 1.0;
    x *= r * 1.04; z *= r * flat;
    y = (y + 1.5) / 3 * (L + r0 * 0.6) - r0 * 0.3;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
};

export type FingerDef = {base: [number, number, number]; lens: [number, number, number]; r: [number, number, number, number]; splay: number};
// إيد يمين بإحداثيات محلية: الكف بالمستوى xy، وجه الكف = +z، الأصابع لفوق (+y)
export const FINGERS: FingerDef[] = [
  {base: [-2.55, 4.6, 0], lens: [3.3, 2.1, 1.75], r: [0.82, 0.74, 0.66, 0.58], splay: 0.07}, // سبابة
  {base: [-0.82, 4.95, 0], lens: [3.65, 2.35, 1.85], r: [0.84, 0.76, 0.68, 0.6], splay: 0.02}, // وسطى
  {base: [0.9, 4.75, 0], lens: [3.4, 2.2, 1.8], r: [0.8, 0.72, 0.64, 0.56], splay: -0.04}, // بنصر
  {base: [2.55, 4.1, 0], lens: [2.65, 1.7, 1.55], r: [0.7, 0.63, 0.57, 0.5], splay: -0.11}, // خنصر
];
export const THUMB = {base: new THREE.Vector3(-3.3, 0.4, 0.6), lens: [3.05, 2.55] as [number, number], r: [0.98, 0.86, 0.7] as [number, number, number]};

/** مركز كل فالانكس (وجه الكف) لما الإصبع مفرود: للإبهام يلمسه وللأرقام */
export const segCenter = (f: number, s: number, curl = [0, 0, 0]) => {
  const F = FINGERS[f];
  const m = new THREE.Matrix4().makeTranslation(...F.base).multiply(new THREE.Matrix4().makeRotationZ(F.splay));
  let pos = new THREE.Vector3();
  const mm = m.clone();
  for (let i = 0; i <= s; i++) {
    mm.multiply(new THREE.Matrix4().makeRotationX(curl[i] ?? 0));
    if (i === s) {
      pos = new THREE.Vector3(0, F.lens[i] * 0.5, F.r[i] * 0.85).applyMatrix4(mm);
    } else {
      mm.multiply(new THREE.Matrix4().makeTranslation(0, F.lens[i], 0));
    }
  }
  return pos;
};

const Finger: React.FC<{F: FingerDef; curl: [number, number, number]; lit?: number[]; geos: THREE.BufferGeometry[]; color: string}> = ({F, curl, lit = [0, 0, 0], geos, color}) => (
  <group position={F.base} rotation={[0, 0, F.splay]}>
    <group rotation={[curl[0], 0, 0]}>
      <Seg g={geos[0]} lit={lit[0]} color={color} />
      <group position={[0, F.lens[0], 0]} rotation={[curl[1], 0, 0]}>
        <Seg g={geos[1]} lit={lit[1]} color={color} />
        <group position={[0, F.lens[1], 0]} rotation={[curl[2], 0, 0]}>
          <Seg g={geos[2]} lit={lit[2]} color={color} />
          {/* ظفر */}
          <mesh position={[0, F.lens[2] * 0.62, -F.r[3] * 0.78]} rotation={[0.12, 0, 0]} scale={[F.r[3] * 0.82, F.lens[2] * 0.36, 0.12]}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshPhysicalMaterial color="#d79c78" roughness={0.45} clearcoat={0.6} clearcoatRoughness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  </group>
);

const Seg: React.FC<{g: THREE.BufferGeometry; lit: number; color: string}> = ({g, lit, color}) => (
  <mesh geometry={g} castShadow receiveShadow>
    <ClayMat color={color} rep={2} bump={0.05} emissive={BRAND.orange} ei={lit * 0.9} />
  </mesh>
);

/** IK بعظمتين: من القاعدة للهدف، والركبة باتجاه pole */
const ik2 = (B: THREE.Vector3, T: THREE.Vector3, L1: number, L2: number, pole: THREE.Vector3) => {
  const d = Math.min(B.distanceTo(T), (L1 + L2) * 0.999);
  const dir = T.clone().sub(B).normalize();
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const J = B.clone().add(dir.clone().multiplyScalar(Math.cos(a) * L1)).add(perp.multiplyScalar(Math.sin(a) * L1));
  const tip = B.clone().add(dir.multiplyScalar(d));
  return {J, tip};
};

const Bone: React.FC<{a: THREE.Vector3; b: THREE.Vector3; g: THREE.BufferGeometry; L: number; color: string; roll?: number}> = ({a, b, g, L, color, roll = 0}) => {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll));
  return (
    <mesh geometry={g} position={a} quaternion={q} scale={[1, len / L, 1]} castShadow receiveShadow>
      <ClayMat color={color} rep={2} bump={0.05} />
    </mesh>
  );
};

/**
 * إيد طين يمين (mirror=-1 بتصير شمال). curls لكل إصبع، والإبهام إمّا بهدف (target) إمّا مطوي (thumbFold).
 * lit[f][s] = توهج الفالانكس.
 */
export const ClayHand: React.FC<{
  curls: [number, number, number][]; target?: THREE.Vector3 | null; thumbFold?: number; lit?: number[][]; mirror?: 1 | -1; color?: string;
}> = ({curls, target, thumbFold = 0, lit, mirror = 1, color = '#b9794d'}) => {
  const geos = useMemo(() => FINGERS.map((F) => [0, 1, 2].map((i) => phalanxGeo(F.lens[i], F.r[i], F.r[i + 1]))), []);
  const palm = useMemo(() => {
    const g = roundedBlob(3.55, 3.0, 1.12, 0.42, 72);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // أعرض فوق (عند الأصابع)، وأضيق تحت عند الرسغ، ومقعّر شوي من جهة الكف
      const w = lerp(0.84, 1.06, clamp((y + 3) / 6));
      const cup = z > 0 ? -0.35 * (1 - (x / 3.6) ** 2) * (1 - (y / 3) ** 2) : 0;
      // كتلة الإبهام (thenar)
      const th = Math.exp(-(((x + 2.4) / 1.3) ** 2 + ((y + 0.9) / 1.6) ** 2)) * (z > 0 ? 0.55 : 0.2);
      p.setXYZ(i, x * w, y + 1.85, z + cup + th);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const wrist = useMemo(() => roundedBlob(2.75, 3.2, 1.25, 0.6, 48), []);
  const thumbG = useMemo(() => [phalanxGeo(THUMB.lens[0], THUMB.r[0], THUMB.r[1]), phalanxGeo(THUMB.lens[1], THUMB.r[1], THUMB.r[2])], []);

  // الإبهام: هدف (عدّ) أو مطوي على الكف أو مرتاح
  const rest = THUMB.base.clone().add(new THREE.Vector3(-1.9, 3.6, 1.6));
  const fold = new THREE.Vector3(0.6, 2.6, 1.6);
  const T = target ? target.clone() : rest.clone().lerp(fold, thumbFold);
  const pole = new THREE.Vector3(-1, -0.2, 0.8).normalize();
  const {J, tip} = ik2(THUMB.base, T, THUMB.lens[0], THUMB.lens[1], pole);
  return (
    <group scale={[mirror, 1, 1]}>
      <mesh geometry={palm} castShadow receiveShadow>
        <ClayMat color={color} rep={3} bump={0.05} />
      </mesh>
      <mesh geometry={wrist} position={[0.1, -2.6, -0.1]} castShadow>
        <ClayMat color={color} rep={3} bump={0.05} />
      </mesh>
      {FINGERS.map((F, i) => <Finger key={i} F={F} curl={curls[i]} lit={lit?.[i]} geos={geos[i]} color={color} />)}
      <Bone a={THUMB.base} b={J} g={thumbG[0]} L={THUMB.lens[0]} color={color} />
      <Bone a={J} b={tip} g={thumbG[1]} L={THUMB.lens[1]} color={color} />
    </group>
  );
};

/* ---------- قرص زجاج مقسوم شرايح ---------- */

const wedgeGeo = (r0: number, r1: number, a0: number, a1: number, depth: number) => {
  const s = new THREE.Shape();
  const n = Math.max(2, Math.ceil(((a1 - a0) / TAU) * 160));
  for (let i = 0; i <= n; i++) {
    const a = lerp(a0, a1, i / n);
    const v = new THREE.Vector2(Math.sin(a) * r1, Math.cos(a) * r1);
    if (i === 0) s.moveTo(v.x, v.y); else s.lineTo(v.x, v.y);
  }
  for (let i = n; i >= 0; i--) {
    const a = lerp(a0, a1, i / n);
    s.lineTo(Math.sin(a) * r0, Math.cos(a) * r0);
  }
  const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2, curveSegments: 1});
  // شكل +y → +z (نفس اتجاه إزاحة الشريحة لبرّا)
  g.rotateX(Math.PI / 2);
  return g;
};

/**
 * قرص بـ60 شريحة. split = قديش الشرايح متباعدة (0..1)، pick = الشريحة المختارة (بتضوي وبتطلع)،
 * span = زاوية كل شريحة (لما الشريحة بتكبر لتصير قرص كامل).
 */
export const SlicedDisc: React.FC<{r?: number; r0?: number; n?: number; split: number; color: string; op?: number; pick?: number; pickLift?: number; pickCol?: string; others?: number; t?: number}> = ({
  r = 4, r0 = 0.35, n = 60, split, color, op = 1, pick = -1, pickLift = 0, pickCol = BRAND.orange, others = 1,
}) => {
  const g = useMemo(() => wedgeGeo(r0, r, -TAU / n / 2 + 0.004, TAU / n / 2 - 0.004, 0.16), [r, r0, n]);
  const edges = useMemo(() => new THREE.EdgesGeometry(g, 25), [g]);
  return (
    <group>
      {Array.from({length: n}, (_, i) => {
        const a = (i / n) * TAU;
        const isPick = i === pick;
        const out = split * (0.35 + (isPick ? 0.6 * pickLift : 0));
        const vis = isPick ? 1 : others;
        if (vis < 0.01) return null;
        return (
          <group key={i} position={[Math.sin(a) * out, isPick ? pickLift * 1.2 : 0, Math.cos(a) * out]} rotation={[0, a, 0]}>
            <mesh geometry={g} renderOrder={2}>
              <meshPhysicalMaterial color={isPick ? pickCol : color} emissive={isPick ? pickCol : color} emissiveIntensity={isPick ? 1.2 * pickLift + 0.15 : 0.12}
                transparent opacity={(isPick ? lerp(0.45, 0.92, pickLift) : 0.34) * op * vis} roughness={0.06} metalness={0.05} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={2.2} depthWrite={false} toneMapped={!isPick} />
            </mesh>
            <lineSegments geometry={edges}>
              <lineBasicMaterial color={isPick ? pickCol : '#dff3ff'} transparent opacity={(isPick ? 0.95 : 0.45) * op * vis} toneMapped={false} />
            </lineSegments>
          </group>
        );
      })}
    </group>
  );
};

/** شريحة وحدة زاويتها span (بتكبر من 6° لـ360°) */
export const GrowWedge: React.FC<{span: number; r?: number; r0?: number; color: string; op?: number; ei?: number}> = ({span, r = 4, r0 = 0.35, color, op = 1, ei = 0.6}) => {
  const q = Math.round(span * 400) / 400;
  const g = useMemo(() => wedgeGeo(r0, r, -q / 2, q / 2, 0.16), [q, r, r0]);
  return (
    <mesh geometry={g}>
      <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={ei} transparent opacity={0.8 * op} roughness={0.06} clearcoat={1} envMapIntensity={2} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/* ---------- حلقة نحاس فلكية (360 درجة) ---------- */

export const DegreeRing: React.FC<{r: number; draw: number; op?: number; bright?: number}> = ({r, draw, op = 1, bright = 0}) => {
  const ring = useMemo(() => new THREE.TorusGeometry(r, 0.14, 24, 240), [r]);
  const tick = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const n = 360;
  const col = useMemo(() => new THREE.Color(BRAND.orange), []);
  return (
    <group>
      <mesh geometry={ring}>
        <meshStandardMaterial {...BRASS} transparent opacity={op} />
      </mesh>
      <mesh>
        <torusGeometry args={[r * 0.9, 0.06, 16, 240]} />
        <meshStandardMaterial {...BRASS} transparent opacity={op} />
      </mesh>
      <Inst count={n} geo={tick} colors fill={(i, m, c) => {
        const k = i / n;
        const on = clamp((draw - k) * 40);
        if (on <= 0.01) return false;
        const a = k * TAU;
        const maj = i % 10 === 0 ? 1 : i % 5 === 0 ? 0.5 : 0;
        const L = 0.25 + 0.35 * maj;
        const rr = r * 0.95 - L / 2;
        m.compose(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a), new THREE.Vector3(L * on, 0.04 + 0.03 * maj, 0.05));
        c.copy(col).multiplyScalar(1 + bright * 2 * on * (1 - clamp((draw - k) * 4)));
      }}>
        <meshStandardMaterial emissive={BRAND.orange} emissiveIntensity={0.5} toneMapped={false} transparent opacity={op} />
      </Inst>
    </group>
  );
};

/* ---------- نجوم ---------- */

export const Stars: React.FC<{n?: number; R?: number; rot: number; op: number; seed?: number}> = ({n = 1400, R = 160, rot, op, seed = 9}) => {
  const g = useMemo(() => {
    const q = rng(seed);
    const pos: number[] = [], col: number[] = [];
    for (let i = 0; i < n; i++) {
      const u = q() * 2 - 1, a = q() * TAU;
      const s = Math.sqrt(1 - u * u);
      const y = Math.abs(u);
      pos.push(Math.cos(a) * s * R, y * R * 0.9 + 4, Math.sin(a) * s * R);
      const w = 0.6 + q() * 0.4;
      const c = new THREE.Color().setHSL(0.58 + q() * 0.1, 0.4, w * 0.8);
      col.push(c.r, c.g, c.b);
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return bg;
  }, [n, R, seed]);
  if (op < 0.01) return null;
  return (
    <points geometry={g} rotation={[0, rot, 0]}>
      <pointsMaterial size={1.2} sizeAttenuation vertexColors transparent opacity={op} toneMapped={false} depthWrite={false} />
    </points>
  );
};

/** ميزان الوقت للمشهد (للحركات الدورية) */
export const useNoop = () => useRef(0);
export const _unused = useLayoutEffect;
