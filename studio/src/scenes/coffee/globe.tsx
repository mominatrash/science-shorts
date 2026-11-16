import React, {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {rng} from '../../lib/anim';
import {glow} from '../../three/textures';
import {LANDP, LL, R, llv} from './geo';
import {LAKES, RIVERS} from './geo2';

const cv = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
};
const toTex = (c: HTMLCanvasElement, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};
const once = <T,>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
const LAKESR = () => LAKES;
const RIVERSR = () => RIVERS;
/** كل اليابسة كمسار واحد (الثقوب بتنملى بـ evenodd) */
/** حلقات بتقطع خط 180°: منفكّ الطول لتسلسل متصل، ومنرسمها كمان مزاحة ±360 */
const unwrapCache = new Map<LL[], LL[][]>();
const unwrapped = (ring: LL[]): LL[][] => {
  const hit = unwrapCache.get(ring);
  if (hit) return hit;
  const out: LL[] = [];
  let off = 0;
  ring.forEach((q, i) => {
    if (i) { const d = q[0] + off - out[i - 1][0]; if (d > 180) off -= 360; else if (d < -180) off += 360; }
    out.push([q[0] + off, q[1]]);
  });
  const res = [out];
  if (out.some((q) => q[0] > 180)) res.push(out.map(([x, y]) => [x - 360, y] as LL));
  if (out.some((q) => q[0] < -180)) res.push(out.map(([x, y]) => [x + 360, y] as LL));
  unwrapCache.set(ring, res);
  return res;
};
const landPath = (g: CanvasRenderingContext2D, map: (p: LL) => [number, number] = eq) => {
  g.beginPath();
  LANDP.forEach((poly) => poly.forEach((ring0) => unwrapped(ring0).forEach((ring) => {
    ring.forEach((q, i) => { const [x, y] = map(q); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.closePath();
  })));
};
/** ضجيج fbm ناعم (رمادي) لملمس التضاريس */
const fbmCanvas = once(() => {
  const W2 = 2048, H2 = 1024;
  const [c, g] = cv(W2, H2);
  const img = g.createImageData(W2, H2);
  const hs = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (hs(xi, yi) * (1 - u) + hs(xi + 1, yi) * u) * (1 - v) + (hs(xi, yi + 1) * (1 - u) + hs(xi + 1, yi + 1) * u) * v;
  };
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    let a = 0, amp = 0.5, f = 1 / 14;
    for (let o = 0; o < 5; o++) { a += amp * vn(x * f, y * f); amp *= 0.5; f *= 2.1; }
    // تموجات تشبه الوديان
    const r = 1 - Math.abs(2 * vn(x / 9 + 7, y / 9 + 3) - 1);
    const v = Math.max(0, Math.min(255, (a * 0.9 + r * r * 0.1) * 255));
    const i = (y * W2 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
});

/* ================= نسيج الكرة ================= */
const TW = 8192, TH = 4096;
const eq = ([lon, lat]: LL): [number, number] => [((lon + 180) / 360) * TW, ((90 - lat) / 180) * TH];
const path = (g: CanvasRenderingContext2D, poly: LL[], map = eq) => {
  g.beginPath();
  poly.forEach((p, i) => { const [x, y] = map(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
  g.closePath();
};

export const OCEAN = '#0b1728';
export const LANDC = '#3b4a5e';

/* سلاسل جبال وهضاب تقريبية (للتضاريس) — [poly, width°] */
const RIDGES: [LL[], number][] = [
  [[[72, 35.5], [77, 34], [81, 30.5], [85, 28], [89, 27.8], [95, 28.5]], 3.2],
  [[[78, 35], [84, 34.5], [90, 34], [96, 33]], 5],
  [[[6, 44], [7, 46], [10, 46.5], [13, 47], [16, 47.5]], 1.3],
  [[[-9, 30.5], [-5, 32.5], [-1, 34], [3, 35.3], [8, 35.4]], 1.6],
  [[[45.5, 36], [48, 33], [51, 30], [54, 28.2], [57, 27.6]], 2.2],
  [[[40, 43.3], [44, 42.7], [48, 41.5]], 1.3],
  [[[30, 37.1], [34, 37.4], [38, 38.2], [42, 39]], 1.5],
  [[[37, 13.5], [38.5, 11], [39.5, 9], [38.5, 7], [36.5, 7.5], [36, 10]], 3],
  [[[43.6, 13.6], [44, 15.4], [44.1, 17]], 1.4],
  [[[35.4, 28], [37.8, 24.5], [40.3, 20.5], [42.4, 17.6]], 1.4],
  [[[-150, 62], [-135, 59], [-125, 54], [-117, 48], [-112, 42], [-108, 37], [-106, 32]], 4],
  [[[-75, 8], [-78, 0], [-77, -8], [-72, -15], [-68, -22], [-69.8, -30], [-71, -40], [-73, -50]], 2.6],
  [[[-47, -15], [-43, -18], [-44, -21]], 3],
  [[[6, 59], [8, 62], [12, 64.5], [16, 68], [20, 69.3]], 1.6],
  [[[60, 51], [59, 56], [60, 62], [65, 67]], 1.2],
  [[[30, -1], [34, -3], [37, -3.2], [36, 0.5]], 2],
];

/** ألوان + خريطة خشونة (المي لامعة شوي، اليابسة مطفية) */
export const globeTex = once(() => {
  const [c, g] = cv(TW, TH);
  const px = TW / 360;
  // محيط
  const oc = g.createLinearGradient(0, 0, 0, TH);
  oc.addColorStop(0, '#060d19'); oc.addColorStop(0.5, '#0a1729'); oc.addColorStop(1, '#060d19');
  g.fillStyle = oc; g.fillRect(0, 0, TW, TH);
  // مي ضحلة حوالين الشطوط
  g.save(); g.filter = 'blur(34px)'; g.fillStyle = '#12304e'; landPath(g); g.fill('evenodd'); g.restore();
  g.save(); g.filter = 'blur(9px)'; g.fillStyle = '#1d4c74'; landPath(g); g.fill('evenodd'); g.restore();
  // اليابسة
  const lg = g.createLinearGradient(0, 0, 0, TH);
  lg.addColorStop(0, '#8593a4'); lg.addColorStop(0.18, '#66778c'); lg.addColorStop(0.5, '#5d6e83'); lg.addColorStop(0.8, '#66778c'); lg.addColorStop(1, '#8593a4');
  g.fillStyle = lg;
  landPath(g); g.fill('evenodd');
  // كل شي جاي جوا اليابسة بس
  g.save();
  landPath(g);
  g.clip('evenodd');
  // صحاري بلون رملي خفيف (الصحرا الكبرى والجزيرة)
  g.filter = 'blur(60px)';
  ([[[ -12, 22], 14], [[5, 25], 14], [[22, 25], 13], [[45, 23], 11], [[56, 22], 6], [[60, 30], 7], [[133, -25], 10]] as [LL, number][]).forEach(([q, rad]) => {
    const [x, y] = eq(q); g.fillStyle = 'rgba(150,135,112,0.32)'; g.beginPath(); g.ellipse(x, y, rad * px * 1.4, rad * px * 0.7, 0, 0, 6.3); g.fill();
  });
  // غابات بلون مخضر خفيف (الأمازون، أفريقيا الوسطى، جنوب شرق آسيا)
  ([[[-60, -6], 13], [[20, 0], 10], [[105, 10], 9], [[-50, -20], 7]] as [LL, number][]).forEach(([q, rad]) => {
    const [x, y] = eq(q); g.fillStyle = 'rgba(70,120,105,0.28)'; g.beginPath(); g.ellipse(x, y, rad * px * 1.3, rad * px * 0.9, 0, 0, 6.3); g.fill();
  });
  // تضاريس: ضو من الشمال الغربي وظل من الجنوب الشرقي
  g.lineCap = 'round'; g.lineJoin = 'round';
  const ridge = (dx: number, dy: number, col: string, blur: number, k = 1) => {
    g.filter = `blur(${blur}px)`; g.strokeStyle = col;
    RIDGES.forEach(([pl, w]) => { g.lineWidth = w * px * k; g.beginPath(); pl.forEach((q, i) => { const [x, y] = eq(q); if (i) g.lineTo(x + dx, y + dy); else g.moveTo(x + dx, y + dy); }); g.stroke(); });
  };
  ridge(14, 14, 'rgba(20,28,40,0.35)', 22);
  ridge(-10, -10, 'rgba(200,210,225,0.22)', 18, 0.8);
  ridge(0, 0, 'rgba(170,180,195,0.18)', 10, 0.35);
  // ملمس تضاريس ناعم
  g.filter = 'none';
  g.globalAlpha = 0.3; g.globalCompositeOperation = 'overlay';
  g.drawImage(fbmCanvas(), 0, 0, TW, TH);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  // تفاوت ناعم كبير
  const r = rng(11);
  g.filter = 'blur(70px)';
  for (let i = 0; i < 260; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(150,165,185,0.06)' : 'rgba(30,40,55,0.07)';
    g.beginPath(); g.arc(r() * TW, r() * TH, 80 + r() * 220, 0, 6.3); g.fill();
  }
  g.restore();
  // بحار داخلية
  // بحيرات
  LAKESR().forEach((p) => { path(g, p); g.fillStyle = '#123050'; g.fill(); g.strokeStyle = 'rgba(140,215,255,0.45)'; g.lineWidth = 1.6; g.stroke(); });
  // أنهار
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(110,185,235,0.55)'; g.lineWidth = 2.4;
  RIVERSR().forEach((p) => { g.beginPath(); p.forEach((q, i) => { const [x, y] = eq(q); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); });
  // خط الشط
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(140,215,255,0.5)'; g.lineWidth = 2.6;
  landPath(g); g.stroke();
  // القطب الجنوبي
  const ant = g.createLinearGradient(0, TH * 0.9, 0, TH);
  ant.addColorStop(0, 'rgba(133,147,164,0)'); ant.addColorStop(0.3, 'rgba(133,147,164,0.95)'); ant.addColorStop(1, '#93a0b0');
  g.fillStyle = ant; g.fillRect(0, TH * 0.9, TW, TH * 0.1);
  return toTex(c);
});

/** خريطة ارتفاع للنتوء (bump) */
const bumpTex = once(() => {
  const W2 = 4096, H2 = 2048;
  const [c, g] = cv(W2, H2);
  const m = ([lon, lat]: LL): [number, number] => [((lon + 180) / 360) * W2, ((90 - lat) / 180) * H2];
  const px = W2 / 360;
  g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2);
  g.save(); g.filter = 'blur(3px)'; g.fillStyle = '#3a3a3a'; landPath(g, m); g.fill('evenodd'); g.restore();
  g.lineCap = 'round'; g.lineJoin = 'round';
  [[16, '#555'], [7, '#888'], [3, '#bbb']].forEach(([b, col]) => {
    g.filter = `blur(${b}px)`; g.strokeStyle = col as string;
    RIDGES.forEach(([pl, w]) => { g.lineWidth = w * px * (b === 16 ? 1 : b === 7 ? 0.6 : 0.25); g.beginPath(); pl.forEach((q, i) => { const [x, y] = m(q); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); });
  });
  g.filter = 'none';
  return toTex(c, false);
});

const roughTex = once(() => {
  const W2 = 2048, H2 = 1024;
  const [c, g] = cv(W2, H2);
  const m = ([lon, lat]: LL): [number, number] => [((lon + 180) / 360) * W2, ((90 - lat) / 180) * H2];
  g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, W2, H2); // مي: خشونة متوسطة → لمعة ناعمة
  g.fillStyle = '#ececec'; landPath(g, m); g.fill('evenodd');
  return toTex(c, false);
});

/* ================= الجو (توهج الحافة) ================= */
const atmoMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
  uniforms: {col: {value: new THREE.Color('#5ad1ff')}, k: {value: 1}},
  vertexShader: `varying vec3 vN; varying vec3 vV;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV;
    void main(){ float d = dot(vN, vV); float a = pow(clamp(1.0 + d * 1.15, 0.0, 1.0), 3.0); gl_FragColor = vec4(col * a * 0.9 * k, a * k); }`,
});
const rimMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: {col: {value: new THREE.Color('#7fdcff')}, k: {value: 1}},
  vertexShader: `varying vec3 vN; varying vec3 vV;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV;
    void main(){ float f = 1.0 - clamp(dot(vN, vV), 0.0, 1.0); float a = pow(f, 4.0) * 0.55; gl_FragColor = vec4(col * a * k, a * k); }`,
});

export const Globe: React.FC<{atmo?: number; rim?: number}> = ({atmo = 1, rim = 1}) => {
  const a = useMemo(atmoMat, []), b = useMemo(rimMat, []);
  a.uniforms.k.value = atmo; b.uniforms.k.value = rim;
  return (
    <group>
      <mesh receiveShadow>
        <sphereGeometry args={[R, 256, 192]} />
        <meshStandardMaterial map={globeTex()} roughnessMap={roughTex()} roughness={1} metalness={0} envMapIntensity={0.12} bumpMap={bumpTex()} bumpScale={0.6} />
      </mesh>
      <mesh material={b}><sphereGeometry args={[R * 1.001, 128, 96]} /></mesh>
      <mesh material={a}><sphereGeometry args={[R * 1.07, 128, 96]} /></mesh>
    </group>
  );
};

/* ================= إضاءة دولة: قطعة كرة فوق حدودها ================= */
type HL = {geo: THREE.SphereGeometry; tex: THREE.Texture};
const hlCache = new Map<string, HL>();
const makeHL = (key: string, polys: LL[][], pad = 4): HL => {
  const hit = hlCache.get(key);
  if (hit) return hit;
  let lon0 = 999, lon1 = -999, lat0 = 999, lat1 = -999;
  polys.flat().forEach(([lo, la]) => { lon0 = Math.min(lon0, lo); lon1 = Math.max(lon1, lo); lat0 = Math.min(lat0, la); lat1 = Math.max(lat1, la); });
  lon0 -= pad; lon1 += pad; lat0 -= pad; lat1 += pad;
  const wDeg = lon1 - lon0, hDeg = lat1 - lat0;
  const W2 = 2048, H2 = Math.max(256, Math.round((W2 * hDeg) / wDeg / Math.max(0.35, Math.cos(((lat0 + lat1) / 2) * Math.PI / 180))));
  const [c, g] = cv(W2, Math.min(4096, H2));
  const Hc = c.height;
  const m = ([lo, la]: LL): [number, number] => [((lo - lon0) / wDeg) * W2, ((lat1 - la) / hDeg) * Hc];
  const s = W2 / 900;
  g.lineJoin = 'round';
  // توهج برا الحدود
  g.save(); g.filter = `blur(${10 * s}px)`; g.fillStyle = 'rgba(255,255,255,0.55)'; polys.forEach((p) => { path(g, p, m); g.fill(); }); g.restore();
  // تعبئة
  g.fillStyle = 'rgba(255,255,255,0.38)'; polys.forEach((p) => { path(g, p, m); g.fill(); });
  const tex = toTex(c);
  const phiStart = ((lon0 + 180) / 360) * Math.PI * 2, phiLen = (wDeg / 360) * Math.PI * 2;
  const thStart = ((90 - lat1) / 180) * Math.PI, thLen = (hDeg / 180) * Math.PI;
  const geo = new THREE.SphereGeometry(1, Math.max(24, Math.round(wDeg * 2)), Math.max(16, Math.round(hDeg * 2)), phiStart, phiLen, thStart, thLen);
  const v = {geo, tex};
  hlCache.set(key, v);
  return v;
};

const outlineCache = new Map<string, THREE.Vector3[][]>();
const outlinePts = (id: string, polys: LL[][]) => {
  const hit = outlineCache.get(id);
  if (hit) return hit;
  const v = polys.map((q) => [...q, q[0]].map(([lo, la]) => llv(la, lo, 1)));
  outlineCache.set(id, v);
  return v;
};

/** سماكة بتكبر مع البعد بس أبطأ منه (من بعيد الخط بيصير أرفع عالشاشة) */
const lw = (d: number) => 5.2 * Math.pow(Math.max(0.5, d) / 5.2, 0.5);

/** خط حدود كأنبوب رفيع، سماكته بتتبع بعد الكاميرا (عشان تضل ثابتة تقريباً عالشاشة) */
const Outline: React.FC<{ring: THREE.Vector3[]; r: number; width: number; draw: number; color: string; op: number; bright?: boolean}> = ({ring, r, width, draw, color, op, bright}) => {
  // منقرّب السماكة لقيم محددة عشان ما ينبنى الشكل كل فريم
  const wq = Math.exp(Math.round(Math.log(Math.max(1e-4, width)) * 12) / 12);
  const RAD = 5;
  const geo = useMemo(() => {
    const pts = ring.map((v) => v.clone().multiplyScalar(r));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), pts.length - 1, wq, RAD, false);
  }, [ring, r, wq]);
  const segs = geo.parameters.tubularSegments;
  geo.setDrawRange(0, Math.max(1, Math.round(segs * Math.min(1, draw))) * RAD * 6);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={bright ? new THREE.Color(color).multiplyScalar(1.6) : color} transparent opacity={op} toneMapped={!bright} depthWrite={false} />
    </mesh>
  );
};

/**
 * إضاءة دولة: تعبئة ناعمة + حدود واضحة (خط غامق عريض تحته خط ملوّن)، والحدود بتنرسم تدريجياً (draw 0→1).
 */
export const Highlight: React.FC<{id: string; polys: LL[][]; color: string; op: number; lift?: number; draw?: number; line?: number; camDist?: number; fill?: number}> = ({id, polys, color, op, lift = 0, draw = 1, line = 1, camDist = 10, fill = 1}) => {
  const {geo, tex} = useMemo(() => makeHL(id, polys), [id, polys]);
  const rings = useMemo(() => outlinePts(id, polys), [id, polys]);
  if (op < 0.005) return null;
  const col = new THREE.Color(color);
  const sc = R * (1.0025 + 0.012 * lift);
  return (
    <group>
      <group scale={sc}>
        {lift > 0.01 && (
          <mesh geometry={geo} scale={(1 / (1.0025 + 0.012 * lift)) * 1.0012}>
            <meshBasicMaterial map={tex} color="#000000" transparent opacity={0.45 * op * lift} depthWrite={false} />
          </mesh>
        )}
        <mesh geometry={geo}>
          <meshBasicMaterial map={tex} color={col.clone().multiplyScalar(1.5)} transparent opacity={op * 0.6 * fill} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
      {draw > 0.002 && rings.map((ring, i) => (
        <group key={i}>
          <Outline ring={ring} r={sc * 1.0008} width={lw(camDist) * 0.0019 * line} draw={draw} color="#04070c" op={0.75 * op} />
          <Outline ring={ring} r={sc * 1.0012} width={lw(camDist) * 0.00075 * line} draw={draw} color={'#' + col.clone().lerp(new THREE.Color('#ffffff'), 0.45).getHexString()} op={op} bright />
        </group>
      ))}
    </group>
  );
};

/* ================= أقواس الضو بين المدن ================= */
export const arcPts = (a: [number, number], b: [number, number], n = 96, liftK = 0.18) => {
  const A = llv(a[0], a[1], 1), B = llv(b[0], b[1], 1);
  const ang = A.angleTo(B);
  const lift = liftK * ang;
  return Array.from({length: n}, (_, i) => {
    const u = i / (n - 1);
    const p = A.clone().multiplyScalar(Math.sin((1 - u) * ang)).add(B.clone().multiplyScalar(Math.sin(u * ang))).divideScalar(Math.sin(ang) || 1);
    return p.normalize().multiplyScalar(R * (1.003 + lift * Math.sin(Math.PI * u)));
  });
};

const glowTex = once(() => glow('#fff3dc', '#ff8a3d'));
const glowTexC = once(() => glow('#e9fbff', '#5ad1ff'));

const TUBE_N = 140, TUBE_R = 8;
export const Arc: React.FC<{a: [number, number]; b: [number, number]; k: number; op?: number; color?: string; width?: number; liftK?: number; runner?: number}> = ({a, b, k, op = 1, color = '#ff8a3d', width = 0.022, liftK, runner = -1}) => {
  const {geo, pts} = useMemo(() => {
    const pts = arcPts(a, b, TUBE_N, liftK);
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), TUBE_N, width, TUBE_R, false);
    return {geo, pts};
  }, [a, b, width, liftK]);
  if (k <= 0.001 || op < 0.01) return null;
  const segs = Math.max(1, Math.floor(k * TUBE_N));
  geo.setDrawRange(0, segs * TUBE_R * 6);
  const head = pts[Math.min(pts.length - 1, Math.floor(k * (pts.length - 1)))];
  const cyan = color === '#5ad1ff';
  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(1.8)} transparent opacity={op} toneMapped={false} />
      </mesh>
      {runner >= 0 && runner <= 1 && (
        <sprite position={pts[Math.round(runner * (pts.length - 1))]} scale={[0.9, 0.9, 1]}>
          <spriteMaterial map={cyan ? glowTexC() : glowTex()} transparent opacity={op * Math.sin(Math.PI * runner)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      )}
      {k < 0.999 && (
        <sprite position={head} scale={[0.55, 0.55, 1]}>
          <spriteMaterial map={cyan ? glowTexC() : glowTex()} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      )}
    </group>
  );
};

/** نقطة مدينة مضوية مع حلقة نبض */
export const CityDot: React.FC<{lat: number; lon: number; op: number; pulse?: number; color?: string; size?: number}> = ({lat, lon, op, pulse = 0, color = '#ff8a3d', size = 0.32}) => {
  if (op < 0.01) return null;
  const p = llv(lat, lon, R * 1.004);
  const n = p.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  const cyan = color === '#5ad1ff';
  return (
    <group position={p} quaternion={q}>
      <sprite scale={[size, size, 1]}>
        <spriteMaterial map={cyan ? glowTexC() : glowTex()} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      {pulse > 0 && pulse < 1 && (
        <mesh scale={0.1 + pulse * 0.6}>
          <ringGeometry args={[0.8, 1, 48]} />
          <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(1.5)} transparent opacity={op * (1 - pulse) * 0.8} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};

/** حطّ أي شي على سطح الكرة (محوره y = اتجاه السطح لبرا) */
export const OnGlobe: React.FC<{lat: number; lon: number; alt?: number; spin?: number; scale?: number; children: React.ReactNode}> = ({lat, lon, alt = 0, spin = 0, scale = 1, children}) => {
  const p = llv(lat, lon, R + alt);
  const n = p.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  // نخلي محور z المحلي يشاور للشمال تقريباً، وبعدين ندوّر حوالين المحور
  const north = llv(lat + 0.5, lon, R + alt).sub(p).normalize();
  const zNow = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  const ang = Math.atan2(new THREE.Vector3().crossVectors(zNow, north).dot(n), zNow.dot(north));
  const q2 = new THREE.Quaternion().setFromAxisAngle(n, ang + spin).multiply(q);
  return <group position={p} quaternion={q2} scale={scale}>{children}</group>;
};

/* ================= كاميرا الكرة: "فوق" الشاشة = شمال الخريطة أو الأفق مستوي ================= */
export const upFor = (p: THREE.Vector3, q: THREE.Vector3) => {
  const n = p.clone().normalize();
  const north = new THREE.Vector3(0, 1, 0).sub(n.clone().multiplyScalar(n.y)).normalize();
  const view = q.clone().sub(p).normalize();
  const w = Math.min(1, Math.abs(view.dot(n)) ** 1.5);
  return n.multiplyScalar(1 - w).add(north.multiplyScalar(w)).normalize();
};

export const GlobeCam: React.FC<{p: THREE.Vector3; q: THREE.Vector3; fov: number; up?: THREE.Vector3; offsetY?: number}> = ({p, q, fov, up, offsetY = 220}) => {
  const {camera, size} = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.fov = fov; c.near = 0.02; c.far = 400;
    c.position.copy(p);
    c.up.copy(up ?? upFor(p, q));
    c.lookAt(q);
    c.setViewOffset(size.width, size.height, 0, -offsetY, size.width, size.height);
    c.updateProjectionMatrix();
  });
  return null;
};
