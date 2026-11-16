import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoundedBox} from '@react-three/drei';
import {continueRender, delayRender} from 'remotion';
import {BRAND, clamp, lerp, rng} from '../../lib/anim';
import {useLabel} from '../../three/common';
import {glow} from '../../three/textures';

/* ================= ثوابت المكان (كل شي على محور واحد: شاشة ← مكتبة ← مكعب) ================= */
export const LID_TILT = -0.22;
export const HINGE: [number, number, number] = [0, 0.62, -4.6];
export const SCREEN_Z = -5.5; // مستوى الشاشة تقريباً
export const C: [number, number, number] = [0, 10, -160]; // مركز "عقل" النموذج
export const CUBE = 36;
export const CUBE_FRONT = C[2] + CUBE / 2; // -142
export const LIB = {z0: -12, z1: -134, half: 5.6, top: 24};

/** الخط جاهز؟ (للرسم على canvas) */
export const useFontReady = (w = 800) => {
  const [ok, setOk] = useState(false);
  useLayoutEffect(() => {
    const h = delayRender('cairo for canvas');
    document.fonts.load(`${w} 60px Cairo`, 'الأرض').then(() => { setOk(true); continueRender(h); });
  }, [w]);
  return ok;
};

/* ================= الشاشة: واجهة دردشة بتنكتب قطعة قطعة ================= */
const ANSWER = ['الأرض', ' تدور', ' حول', ' الشمس', '،', ' وتاخذ', ' سنة', ' كاملة', ' عشان', ' تكمّل', ' دورة', ' وحدة', '.'];
export const TYPE_PERIOD = 7.6; // T_END/10 → دوري، فاللوب بيركب

export const useScreenTexture = (t: number, portal: number) => {
  const ready = useFontReady();
  const {cv, tex} = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = 1280; cv.height = 812;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return {cv, tex};
  }, []);
  const g = cv.getContext('2d')!;
  // خلفية
  const bg = g.createLinearGradient(0, 0, 0, 812);
  bg.addColorStop(0, '#111a2a'); bg.addColorStop(1, '#0b111c');
  g.fillStyle = bg; g.fillRect(0, 0, 1280, 812);
  // شريط فوق
  g.fillStyle = '#18233a'; g.fillRect(0, 0, 1280, 64);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(40 + i * 34, 32, 10, 0, 7); g.fill(); });
  // شريط جانبي (محادثات قديمة)
  g.fillStyle = '#0e1524'; g.fillRect(1040, 64, 240, 748);
  for (let i = 0; i < 7; i++) { g.fillStyle = i === 0 ? '#22324f' : '#162036'; roundRect(g, 1058, 92 + i * 62, 204, 42, 12); g.fill(); }
  if (ready) {
    g.direction = 'rtl';
    g.textAlign = 'right';
    // سؤال المستخدم
    g.font = '800 40px Cairo';
    const q = 'الأرض تدور حول إيش؟';
    const qw = g.measureText(q).width;
    g.fillStyle = '#26406a'; roundRect(g, 990 - qw - 48, 104, qw + 48, 74, 30); g.fill();
    g.fillStyle = '#e8f1ff'; g.fillText(q, 990 - 24, 154);
    // الجواب قطعة قطعة
    const ph = (((t / TYPE_PERIOD) + 0.42) % 1 + 1) % 1;
    const tt = ph * TYPE_PERIOD; // 0..7.6
    const per = 0.42;
    const shown = Math.min(ANSWER.length, Math.floor(tt / per) + 1);
    const fadeAll = clamp((tt - 7.15) / 0.4);
    g.font = '700 46px Cairo';
    let x = 990, y = 268;
    const lineH = 76, left = 120;
    for (let i = 0; i < shown; i++) {
      const tok = ANSWER[i];
      const w = g.measureText(tok).width;
      if (x - w < left) { x = 990; y += lineH; }
      const age = tt - i * per;
      const fresh = clamp(1 - age / 0.6);
      // القطعة الجديدة: خلفية سماوية خفيفة
      if (fresh > 0) { g.fillStyle = `rgba(90,209,255,${0.28 * fresh})`; roundRect(g, x - w - 6, y - 50, w + 12, 66, 12); g.fill(); }
      g.globalAlpha = (1 - fadeAll) * clamp(age / 0.18);
      g.fillStyle = fresh > 0 ? mixHex('#ffffff', '#5ad1ff', fresh) : '#e9eef6';
      g.fillText(tok, x, y);
      g.globalAlpha = 1;
      x -= w;
    }
    // المؤشر
    if (shown < ANSWER.length || fadeAll < 1) {
      g.fillStyle = `rgba(255,138,61,${0.55 + 0.45 * Math.sin(t * 6) ** 2})`;
      roundRect(g, x - 26, y - 44, 18, 54, 6); g.fill();
    }
    // صندوق الكتابة
    g.fillStyle = '#162036'; roundRect(g, 120, 712, 870, 70, 34); g.fill();
    g.fillStyle = '#5d6b85'; g.font = '600 32px Cairo'; g.fillText('اكتب سؤالك…', 950, 758);
  }
  if (portal > 0) {
    const gr = g.createRadialGradient(640, 406, 0, 640, 406, 900);
    gr.addColorStop(0, `rgba(235,250,255,${portal})`);
    gr.addColorStop(1, `rgba(90,209,255,${portal * 0.85})`);
    g.fillStyle = gr; g.fillRect(0, 0, 1280, 812);
  }
  tex.needsUpdate = true;
  return tex;
};

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const mixHex = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

/* ================= اللابتوب ================= */
const alu = {color: '#c3cad3', metalness: 1, roughness: 0.32, envMapIntensity: 1.3};
export const Laptop: React.FC<{tex: THREE.Texture}> = ({tex}) => {
  const keys = useMemo(() => {
    const out: [number, number][] = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) out.push([-6.0 + c * 0.925 + (r % 2) * 0.12, -3.5 + r * 0.82]);
    return out;
  }, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const M = new THREE.Matrix4();
    keys.forEach(([x, z], i) => { M.makeTranslation(x, 0.66, z); m.setMatrixAt(i, M); });
    m.instanceMatrix.needsUpdate = true;
  }, [keys]);
  return (
    <group>
      <RoundedBox args={[14, 0.6, 9.6]} radius={0.22} smoothness={4} position={[0, 0.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...alu} />
      </RoundedBox>
      <mesh position={[0, 0.605, -1.5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[13.2, 4.6]} /><meshStandardMaterial color="#1a1f27" roughness={0.6} /></mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, keys.length]} castShadow>
        <boxGeometry args={[0.8, 0.1, 0.7]} />
        <meshStandardMaterial color="#232933" roughness={0.45} metalness={0.2} />
      </instancedMesh>
      <mesh position={[0, 0.606, 2.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[4.8, 2.9]} /><meshStandardMaterial color="#b4bcc6" metalness={0.9} roughness={0.22} /></mesh>
      {/* الغطا */}
      <group position={HINGE} rotation={[LID_TILT, 0, 0]}>
        <RoundedBox args={[14, 9.2, 0.32]} radius={0.2} smoothness={4} position={[0, 4.5, -0.12]} castShadow>
          <meshStandardMaterial {...alu} />
        </RoundedBox>
        <mesh position={[0, 4.5, 0.05]}><planeGeometry args={[13.5, 8.75]} /><meshStandardMaterial color="#05070b" roughness={0.25} metalness={0.3} /></mesh>
        <mesh position={[0, 4.6, 0.06]}><planeGeometry args={[12.6, 8.0]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      </group>
    </group>
  );
};

/* ================= المكتبة ================= */
const BOOK_COLS = ['#7a2e2a', '#2e4a6b', '#3d5a3a', '#8a6a3a', '#5a3550', '#d8cfb8', '#2c3e50', '#9c4b2e', '#46607a', '#6b5b3e'];
export const Library: React.FC<{grow: (z: number) => number}> = ({grow}) => {
  const books = useMemo(() => {
    const r = rng(7);
    const out: {x: number; y: number; z: number; w: number; h: number; d: number; c: THREE.Color; side: number}[] = [];
    for (const side of [-1, 1]) {
      for (let row = 0; row < 12; row++) {
        let z = LIB.z0;
        while (z > LIB.z1) {
          const w = 0.32 + r() * 0.3, h = 1.25 + r() * 0.55, d = 1.1 + r() * 0.25;
          out.push({x: side * (LIB.half + 0.55 - d / 2 + 0.05), y: 0.25 + row * 2 + h / 2, z: z - w / 2, w, h, d, c: new THREE.Color(BOOK_COLS[Math.floor(r() * BOOK_COLS.length)]).multiplyScalar(0.75 + r() * 0.4), side});
          z -= w + (r() < 0.06 ? 0.4 : 0.02);
        }
      }
    }
    return out;
  }, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const M = useMemo(() => new THREE.Matrix4(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    books.forEach((b, i) => {
      const s = grow(b.z);
      M.compose(new THREE.Vector3(b.x, b.y * s + (1 - s) * -1, b.z), new THREE.Quaternion(), new THREE.Vector3(b.d * Math.max(0.001, s), b.h * Math.max(0.001, s), b.w));
      m.setMatrixAt(i, M);
      m.setColorAt(i, b.c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  const s = grow((LIB.z0 + LIB.z1) / 2);
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, books.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.75} metalness={0.05} />
      </instancedMesh>
      {[-1, 1].map((side) => (
        <group key={side} scale={[1, Math.max(0.001, s), 1]}>
          {Array.from({length: 13}, (_, row) => (
            <mesh key={row} position={[side * (LIB.half + 0.6), row * 2 + 0.12, (LIB.z0 + LIB.z1) / 2]}>
              <boxGeometry args={[1.5, 0.24, LIB.z0 - LIB.z1 + 2]} />
              <meshStandardMaterial color="#4a3324" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[side * (LIB.half + 1.3), LIB.top / 2, (LIB.z0 + LIB.z1) / 2]}>
            <boxGeometry args={[0.3, LIB.top + 1, LIB.z0 - LIB.z1 + 2]} />
            <meshStandardMaterial color="#2a1d15" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ================= صفحات الويب الطايرة ================= */
const pageTex = () => {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 340;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f6f8fb'; g.fillRect(0, 0, 256, 340);
  g.fillStyle = '#2f6fd6'; g.fillRect(0, 0, 256, 34);
  g.fillStyle = '#ffffffaa'; g.fillRect(14, 12, 90, 10);
  const r = rng(3);
  g.fillStyle = '#1b2433'; g.fillRect(20, 52, 150, 16);
  for (let i = 0; i < 15; i++) { g.fillStyle = '#9aa6b8'; g.fillRect(20, 84 + i * 16, 120 + r() * 100, 7); }
  g.fillStyle = '#c7d3e6'; g.fillRect(150, 150, 86, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export type PageSpec = {x: number; y: number; z: number; ph: number; kind: 0 | 1 | 2; sp: number};
export const makePages = (n = 170): PageSpec[] => {
  const r = rng(19);
  return Array.from({length: n}, (_, i) => ({
    ...(() => { let x = (r() - 0.5) * 8.4, y = 2.5 + r() * 16; if (Math.abs(x) < 2.1 && Math.abs(y - 8.5) < 3.2) { x = Math.sign(x || 1) * (2.1 + r() * 2); } return {x, y}; })(),
    z: -8 - r() * 120, ph: r() * 6.28,
    kind: (i % 9 === 0 ? 1 : i % 7 === 0 ? 2 : 0) as 0 | 1 | 2, sp: 0.7 + r() * 0.6,
  }));
};
const WHITE = new THREE.Color('#ffffff'), DUP = new THREE.Color('#7fe0ff'), BAD = new THREE.Color('#ff5a66');
/** k: 0 عادية، 1 مكررة (بتنشال)، 2 خربانة (بتنحمر وبتوقع) */
export const Pages: React.FC<{t: number; specs: PageSpec[]; target: [number, number, number]}> = ({t, specs, target}) => {
  const tex = useMemo(() => pageTex(), []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({M: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(), P: new THREE.Vector3(), S: new THREE.Vector3(), C: new THREE.Color()}), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    specs.forEach((p, i) => {
      const flow = (t - 4) * 2.2 * p.sp;
      let x = p.x + Math.sin(t * 0.6 + p.ph) * 0.6, y = p.y + Math.sin(t * 0.8 + p.ph * 2) * 0.5, z = p.z - flow;
      let s = 1;
      const col = tmp.C.copy(WHITE);
      if (p.kind === 1) {
        const k = clamp((t - 8.0 - (i % 5) * 0.06) / 0.9);
        col.lerp(DUP, clamp((t - 7.9) / 0.3));
        y += k * k * 9; s *= 1 - k;
      } else if (p.kind === 2) {
        const red = clamp((t - 9.4 - (i % 4) * 0.05) / 0.35);
        const fall = clamp((t - 10.0 - (i % 4) * 0.05) / 1.1);
        col.lerp(BAD, red);
        y -= fall * fall * 16; s *= 1 - fall * 0.7;
      }
      // كل الباقي بيتدفق للمكعب
      const k = clamp((t - 11.3 - ((i * 37) % 100) / 100 * 1.4) / 1.5);
      const e = k * k * (3 - 2 * k);
      x = lerp(x, target[0] + Math.sin(p.ph) * 2.5 * (1 - e), e);
      y = lerp(y, target[1] + Math.cos(p.ph) * 2.5 * (1 - e), e);
      z = lerp(z, target[2], e);
      s *= 1 - e * 0.85;
      if (z < target[2]) s = 0;
      tmp.E.set(Math.sin(t * 0.9 + p.ph) * 0.5, Math.sin(t * 0.7 + p.ph * 3) * 0.8, Math.sin(t * 0.5 + p.ph) * 0.3);
      tmp.Q.setFromEuler(tmp.E);
      tmp.P.set(x, y, z);
      tmp.S.setScalar(Math.max(0.0001, s));
      tmp.M.compose(tmp.P, tmp.Q, tmp.S);
      m.setMatrixAt(i, tmp.M);
      m.setColorAt(i, col);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, specs.length]} frustumCulled={false}>
      <planeGeometry args={[1.15, 1.53]} />
      <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.6} emissive="#ffffff" emissiveIntensity={0.18} emissiveMap={tex} />
    </instancedMesh>
  );
};

/* ================= المكعب (الكمبيوتر) ================= */
export const DataCube: React.FC<{t: number; op: number; portal: number}> = ({t, op, portal}) => {
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(CUBE, CUBE, CUBE)), []);
  const grid = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d')!;
    g.strokeStyle = 'rgba(90,209,255,0.55)'; g.lineWidth = 2;
    for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(512, i * 32); g.stroke(); }
    const tx = new THREE.CanvasTexture(c);
    return tx;
  }, []);
  if (op < 0.01) return null;
  const pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
  return (
    <group position={C}>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={BRAND.cyan} transparent opacity={op * pulse} toneMapped={false} />
      </lineSegments>
      {/* وجوه شبكية خفيفة */}
      {[[0, 0, CUBE / 2, 0], [0, 0, -CUBE / 2, 0], [CUBE / 2, 0, 0, Math.PI / 2], [-CUBE / 2, 0, 0, Math.PI / 2]].map(([x, y, z, ry], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, ry, 0]}>
          <planeGeometry args={[CUBE, CUBE]} />
          <meshBasicMaterial map={grid} transparent opacity={op * (i === 0 ? 0.1 + 0.3 * portal : 0.07)} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      {[[0, CUBE / 2, 0], [0, -CUBE / 2, 0]].map(([x, y, z], i) => (
        <mesh key={'h' + i} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[CUBE, CUBE]} />
          <meshBasicMaterial map={grid} transparent opacity={op * 0.06} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      {/* بوابة الدخول: توهج ناعم على الوجه القدامي */}
      {portal > 0.01 && (
        <mesh position={[0, 0, CUBE / 2 + 0.05]}>
          <planeGeometry args={[CUBE, CUBE]} />
          <meshBasicMaterial color="#9fe6ff" transparent opacity={portal * 0.3} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

/* ================= كروت الكلمات ================= */
export const Tile: React.FC<{text: string; w?: number; h?: number; edge?: string; op?: number; glowK?: number; size?: number; color?: string}> = ({text, w = 2.0, h = 0.9, edge = BRAND.cyan, op = 1, glowK = 0, size = 92, color = '#ffffff'}) => {
  const cw = Math.round(256 * Math.max(2, w));
  const tex = useLabel(text, {size, color, weight: 900, w: cw, h: 220});
  if (op < 0.01) return null;
  const e = new THREE.Color(edge);
  return (
    <group>
      <RoundedBox args={[w, h, 0.16]} radius={0.12} smoothness={4}>
        <meshPhysicalMaterial color="#14203a" roughness={0.25} metalness={0.2} clearcoat={1} emissive={e} emissiveIntensity={0.12 + glowK * 0.7} transparent opacity={op} />
      </RoundedBox>
      <mesh position={[0, 0, 0.09]}>
        <planeGeometry args={[w * 0.96, (w * 0.96 * 220) / cw]} />
        <meshBasicMaterial map={tex} transparent opacity={op} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* إطار مضوي */}
      <RoundedBox args={[w + 0.08, h + 0.08, 0.1]} radius={0.15} smoothness={4} position={[0, 0, -0.04]}>
        <meshBasicMaterial color={e.clone().multiplyScalar(1.4 + glowK)} transparent opacity={op * (0.55 + 0.45 * glowK)} toneMapped={false} />
      </RoundedBox>
    </group>
  );
};

/** خانة فاضية (مكان الكلمة الجاية) */
export const Slot: React.FC<{w?: number; h?: number; op: number; t: number}> = ({w = 2.0, h = 0.9, op, t}) => {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const cx = Math.cos(a), cy = Math.sin(a);
      pts.push(new THREE.Vector3(Math.sign(cx) * Math.min(1, Math.abs(cx) * 1.6) * w / 2, Math.sign(cy) * Math.min(1, Math.abs(cy) * 1.6) * h / 2, 0));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [w, h]);
  if (op < 0.01) return null;
  return (
    <group>
      <lineLoop geometry={geo}>
        <lineBasicMaterial color={BRAND.orange} transparent opacity={op * (0.6 + 0.4 * Math.sin(t * 4) ** 2)} toneMapped={false} />
      </lineLoop>
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial color={BRAND.orange} transparent opacity={op * 0.08} depthWrite={false} /></mesh>
    </group>
  );
};

/* ================= الشبكة ================= */
export type Net = {nodes: THREE.Vector3[]; edges: [number, number][]; geo: THREE.BufferGeometry};
export const makeNet = (center: [number, number, number], n = 260, R = 8.5, seed = 5): Net => {
  const r = rng(seed);
  const nodes: THREE.Vector3[] = [];
  while (nodes.length < n) {
    const v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (v.length() > 1) continue;
    const p = v.multiplyScalar(R).add(new THREE.Vector3(...center));
    // نخلي مكان الكروت قدام الكاميرا فاضي
    if (p.z > center[2] - 1.5 && Math.abs(p.x - center[0]) < 3.2 && Math.abs(p.y - (center[1] + 0.6)) < 4.4) continue;
    nodes.push(p);
  }
  const edges: [number, number][] = [];
  nodes.forEach((a, i) => {
    const d = nodes.map((b, j) => [a.distanceToSquared(b), j] as [number, number]).filter(([, j]) => j !== i).sort((x, y) => x[0] - y[0]);
    for (let k = 0; k < 3; k++) { const j = d[k][1]; if (i < j) edges.push([i, j]); }
  });
  const pos = new Float32Array(edges.length * 6);
  edges.forEach(([i, j], k) => { pos.set([nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z], k * 6); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return {nodes, edges, geo};
};

/** نبضات ضو بتمشي على الخيوط */
export const Pulses: React.FC<{net: Net; t: number; op: number; n?: number; seed?: number; speed?: number; color?: string}> = ({net, t, op, n = 40, seed = 3, speed = 0.8, color = '#ffffff'}) => {
  const tex = useMemo(() => glow('#ffffff', '#5ad1ff'), []);
  const pick = useMemo(() => { const r = rng(seed); return Array.from({length: n}, () => ({e: Math.floor(r() * net.edges.length), ph: r()})); }, [net, n, seed]);
  if (op < 0.01) return null;
  return (
    <>
      {pick.map((p, i) => {
        const [a, b] = net.edges[p.e];
        const u = ((t * speed + p.ph) % 1 + 1) % 1;
        const P = net.nodes[a].clone().lerp(net.nodes[b], u);
        return (
          <sprite key={i} position={P} scale={[0.5, 0.5, 1]}>
            <spriteMaterial map={tex} color={color} transparent opacity={op * Math.sin(u * Math.PI)} depthWrite={false} toneMapped={false} />
          </sprite>
        );
      })}
    </>
  );
};

/* ================= كرة النقاط (175 مليار رقم) ================= */
export const PointSphere: React.FC<{n?: number; R?: number; op: number; scale: number; warm: number; rot: number}> = ({n = 36000, R = 13, op, scale, warm, rot}) => {
  const geo = useMemo(() => {
    const r = rng(23);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const a = new THREE.Color('#5ad1ff'), b = new THREE.Color('#ffffff'), c = new THREE.Color('#2f7dff');
    for (let i = 0; i < n; i++) {
      let v: THREE.Vector3;
      do { v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); } while (v.length() > 1 || v.length() < 0.02);
      const k = Math.pow(v.length(), 0.45); // أكثف قرب السطح
      v.normalize().multiplyScalar(k * R);
      pos.set([v.x, v.y, v.z], i * 3);
      const m = r();
      const cc = (m < 0.6 ? a.clone().lerp(b, r() * 0.5) : c.clone().lerp(a, r()));
      col.set([cc.r, cc.g, cc.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [n, R]);
  const dot = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(160,230,255,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  const core = useMemo(() => glow('#dff6ff', '#2f7dff'), []);
  const rings = useMemo(() => [0, 1, 2].map((i) => {
    const pts = Array.from({length: 161}, (_, k) => { const a = (k / 160) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * R * (1.08 + i * 0.07), Math.sin(a) * R * (1.08 + i * 0.07), 0); });
    return new THREE.BufferGeometry().setFromPoints(pts);
  }), [R]);
  if (op < 0.01) return null;
  const tint = new THREE.Color('#ffffff').lerp(new THREE.Color('#ffb27a'), warm);
  const ringCol = new THREE.Color(BRAND.cyan).lerp(new THREE.Color(BRAND.orange), warm);
  return (
    <group position={C} scale={scale}>
      <sprite scale={[R * 2.6, R * 2.6, 1]}>
        <spriteMaterial map={core} color={tint} transparent opacity={op * 0.32} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
      </sprite>
      <points geometry={geo} rotation={[0.2, rot, 0.1]}>
        <pointsMaterial size={0.17} map={dot} vertexColors color={tint} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation toneMapped={false} fog={false} />
      </points>
      {rings.map((g, i) => (
        <lineLoop key={i} rotation={[1.1 + i * 0.5, rot * (i % 2 ? -1.6 : 1.3) + i, 0.3 * i]}>
          <primitive object={g} attach="geometry" />
          <lineBasicMaterial color={ringCol} transparent opacity={op * 0.45} toneMapped={false} depthWrite={false} fog={false} />
        </lineLoop>
      ))}
    </group>
  );
};

/* ================= نافذة دردشة صغيرة (بدون نص، بس فقاعات) ================= */
export const useChatTex = (seed: number) => useMemo(() => {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 220;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0f1726'; roundRect(g, 0, 0, 320, 220, 22); g.fill();
  g.strokeStyle = '#5ad1ff88'; g.lineWidth = 4; roundRect(g, 2, 2, 316, 216, 20); g.stroke();
  const r = rng(seed);
  let y = 22;
  for (let i = 0; i < 4 && y < 190; i++) {
    const right = i % 2 === 0;
    const w = 110 + r() * 120, h = 30 + Math.floor(r() * 2) * 22;
    g.fillStyle = right ? '#26406a' : '#1e2a40';
    roundRect(g, right ? 300 - w : 20, y, w, h, 12); g.fill();
    g.fillStyle = right ? '#cfe6ff' : '#8fa3c2';
    for (let l = 0; l < h / 22; l++) g.fillRect(right ? 300 - w + 12 : 32, y + 11 + l * 20, w - 24 - r() * 30, 6);
    y += h + 12;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}, [seed]);
