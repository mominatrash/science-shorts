import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BRAND, rng} from '../../lib/anim';
import {
  CH_TOP, DRIVER_L, KW_BOT, KW_TOP, L_HOUSE, L_PLUG, PIN_LEN, PZ, R_CH, R_HOUSE, R_PLUG, TOWER_TOP,
  driverGeo, keyGeometry, keyPinGeo, makeLockGeo, springGeo,
} from './geo';

/* ===================== خامات (textures مولّدة) ===================== */

const once = <T,>(f: () => T) => {
  let v: T | null = null;
  return () => (v ??= f());
};
const cnv = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
};
const toTex = (c: HTMLCanvasElement, srgb: boolean, rep: [number, number] = [1, 1]) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...rep);
  t.anisotropy = 16;
  t.needsUpdate = true;
  return t;
};

/** خشونة معدن مصقول بخطوط ناعمة (brushed) */
export const brushedTex = once(() => {
  const [c, g] = cnv(512, 512);
  g.fillStyle = 'rgb(92,92,92)'; g.fillRect(0, 0, 512, 512);
  const r = rng(11);
  for (let i = 0; i < 2600; i++) {
    const y = r() * 512, v = 60 + r() * 70, a = 0.08 + r() * 0.22;
    g.strokeStyle = `rgba(${v},${v},${v},${a})`;
    g.lineWidth = 0.5 + r() * 1.4;
    const x = r() * 512, len = 40 + r() * 400;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (r() - 0.5) * 2); g.stroke();
  }
  // بقع خفيفة (بصمات/أكسدة)
  for (let i = 0; i < 26; i++) {
    const x = r() * 512, y = r() * 512, rad = 20 + r() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(150,150,150,${0.05 + r() * 0.08})`); gr.addColorStop(1, 'rgba(150,150,150,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  return toTex(c, false, [2, 2]);
});

/** وجه مقطوع بالمخرطة: خشونة أعلى وخطوط تفريز */
export const millTex = once(() => {
  const [c, g] = cnv(512, 512);
  g.fillStyle = 'rgb(105,105,105)'; g.fillRect(0, 0, 512, 512);
  const img = g.getImageData(0, 0, 512, 512);
  const r = rng(23);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 95 + r() * 40;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  g.putImageData(img, 0, 0);
  // خطوط تفريز ناعمة ومستقيمة
  for (let y = 0; y < 512; y += 3) {
    g.fillStyle = `rgba(${r() < 0.5 ? '60,60,60' : '170,170,170'},${0.05 + r() * 0.07})`;
    g.fillRect(0, y, 512, 1);
  }
  return toTex(c, false, [0.08, 0.08]);
});

/** وجه المقطع: خطوط تظليل مايلة متل رسومات المقطع الهندسية (bump خفيف) */
export const hatchTex = once(() => {
  const [c, g] = cnv(512, 512);
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgb(70,70,70)'; g.lineWidth = 5;
  for (let k = -512; k < 1024; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 512, 512); g.stroke(); }
  return toTex(c, false, [0.09, 0.09]);
});

/** خشب الباب: جوز غامق بعروق طويلة */
export const woodTex = once(() => {
  const [c, g] = cnv(1024, 2048);
  const grd = g.createLinearGradient(0, 0, 1024, 0);
  grd.addColorStop(0, '#4a2a1a'); grd.addColorStop(0.5, '#5a3421'); grd.addColorStop(1, '#46281a');
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 2048);
  const r = rng(5);
  for (let i = 0; i < 520; i++) {
    const x0 = r() * 1024, a = 0.04 + r() * 0.14, dark = r() < 0.6;
    g.strokeStyle = dark ? `rgba(28,14,8,${a})` : `rgba(150,96,60,${a * 0.8})`;
    g.lineWidth = 0.8 + r() * 5;
    g.beginPath(); g.moveTo(x0, 0);
    const k = 0.002 + r() * 0.004, amp = 4 + r() * 14, ph = r() * 6;
    for (let y = 0; y <= 2048; y += 32) g.lineTo(x0 + Math.sin(y * k + ph) * amp + Math.sin(y * k * 3.1) * amp * 0.25, y);
    g.stroke();
  }
  // عُقد خفيفة
  for (let i = 0; i < 5; i++) {
    const x = r() * 1024, y = r() * 2048;
    for (let k = 0; k < 9; k++) {
      g.strokeStyle = `rgba(30,15,8,${0.12 - k * 0.01})`; g.lineWidth = 2;
      g.beginPath(); g.ellipse(x, y, 6 + k * 7, 18 + k * 16, 0, 0, Math.PI * 2); g.stroke();
    }
  }
  return toTex(c, true);
});

/** حيطان البيت: ألواح خشب أفقية فاتحة */
export const sidingTex = once(() => {
  const [c, g] = cnv(512, 512);
  g.fillStyle = '#c9c1b2'; g.fillRect(0, 0, 512, 512);
  const r = rng(9);
  for (let y = 0; y < 512; y += 32) {
    const v = 190 + r() * 30;
    g.fillStyle = `rgb(${v},${v - 8},${v - 20})`; g.fillRect(0, y, 512, 30);
    g.fillStyle = 'rgba(40,30,20,0.35)'; g.fillRect(0, y + 29, 512, 3);
    g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, y, 512, 2);
  }
  return toTex(c, true);
});

/* ===================== خامات معدن ===================== */

export const useMetal = () => useMemo(() => {
  const br = brushedTex();
  const mill = millTex();
  return {
    brass: new THREE.MeshPhysicalMaterial({color: '#d9b36a', metalness: 1, roughness: 0.62, roughnessMap: br, envMapIntensity: 1.25, clearcoat: 0.25, clearcoatRoughness: 0.35}),
    brassCut: new THREE.MeshPhysicalMaterial({color: '#c7a56c', metalness: 1, roughness: 0.95, roughnessMap: mill, bumpMap: hatchTex(), bumpScale: 0.6, envMapIntensity: 1.2, clearcoat: 0.1}),
    plug: new THREE.MeshPhysicalMaterial({color: '#e0bd76', metalness: 1, roughness: 0.55, roughnessMap: br, envMapIntensity: 1.3, clearcoat: 0.3, clearcoatRoughness: 0.3}),
    plugCut: new THREE.MeshPhysicalMaterial({color: '#d6b87e', metalness: 1, roughness: 0.9, roughnessMap: mill, bumpMap: hatchTex(), bumpScale: 0.6, envMapIntensity: 1.3, clearcoat: 0.1}),
    groove: new THREE.MeshStandardMaterial({color: '#7a5e30', metalness: 1, roughness: 0.5, envMapIntensity: 0.55, side: THREE.BackSide}),
    keyPin: new THREE.MeshPhysicalMaterial({color: '#e2b768', metalness: 1, roughness: 0.22, envMapIntensity: 1.5, clearcoat: 0.4}),
    driver: new THREE.MeshPhysicalMaterial({color: '#d6dce3', metalness: 1, roughness: 0.2, envMapIntensity: 1.5, clearcoat: 0.4}),
    spring: new THREE.MeshStandardMaterial({color: '#b9c1ca', metalness: 1, roughness: 0.28, envMapIntensity: 1.4}),
    keyGold: new THREE.MeshPhysicalMaterial({color: '#e6bf6e', metalness: 1, roughness: 0.5, roughnessMap: br, envMapIntensity: 1.5, clearcoat: 0.5, clearcoatRoughness: 0.2}),
    keySteel: new THREE.MeshPhysicalMaterial({color: '#a9afb7', metalness: 1, roughness: 0.6, roughnessMap: br, envMapIntensity: 1.1, clearcoat: 0.3, clearcoatRoughness: 0.3}),
  };
}, []);
export type Metals = ReturnType<typeof useMetal>;

/* ===================== جسم القفل ===================== */

const LOCK_GEO = once(makeLockGeo);
const KEYPIN_GEO = once(() => PIN_LEN.map((l) => keyPinGeo(l)));
const DRIVER_GEO = once(driverGeo);
const springCache = new Map<number, THREE.TubeGeometry>();
const springOf = (h: number) => {
  const k = Math.round(Math.min(16, Math.max(2, h)) * 8) / 8;
  let g = springCache.get(k);
  if (!g) { g = springGeo(k); springCache.set(k, g); }
  return g;
};

/** نص الجسم (x≤0). mirror = النص التاني (x≥0) */
const HousingHalf: React.FC<{m: Metals; mirror?: boolean}> = ({m, mirror}) => {
  const G = LOCK_GEO();
  return (
    <group scale={[mirror ? -1 : 1, 1, 1]}>
      <mesh geometry={G.housingBack} material={m.brass} castShadow receiveShadow />
      <mesh geometry={G.housingSlab} material={m.brassCut} castShadow receiveShadow />
      {PZ.map((z) => <mesh key={z} geometry={G.grooveH} material={m.groove} position={[0, 0, z]} />)}
    </group>
  );
};
const PlugHalf: React.FC<{m: Metals; mirror?: boolean}> = ({m, mirror}) => {
  const G = LOCK_GEO();
  return (
    <group scale={[mirror ? -1 : 1, 1, 1]}>
      <mesh geometry={G.plugBack} material={m.plug} castShadow receiveShadow />
      <mesh geometry={G.plugSlab} material={m.plugCut} castShadow receiveShadow />
      {PZ.map((z) => <mesh key={z} geometry={G.grooveP} material={m.groove} position={[0, 0, z]} />)}
    </group>
  );
};

/** خط مضيء رفيع على وجه المقطع */
const Strip: React.FC<{z0: number; z1: number; y: number; h?: number; color: string; op: number; x?: number}> = ({z0, z1, y, h = 0.16, color, op, x = 0.03}) => {
  if (op < 0.01) return null;
  return (
    <mesh position={[x, y, (z0 + z1) / 2]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[Math.abs(z1 - z0), h]} />
      <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
};

export type PinState = {
  /** رجل دبوس المفتاح (y) */
  foot: number;
  /** فراغ بين النصين (فتح القسمة) */
  gap: number;
  /** إزاحة للطيران (لما نفكّك) */
  fly: [number, number, number];
  op: number;
  springOp: number;
  springFly: number;
  /** حلقة القسمة: لون وشفافية */
  ring: string;
  ringOp: number;
  /** توهج دبوس المفتاح (المسطرة) */
  glow: number;
  /** توهج أحمر للسواق (ماسك) */
  block: number;
};

export type LockState = {
  /** 0 مركّب كامل، 1 النص القدّامي راح */
  open: number;
  /** دوران الأسطوانة (راديان) */
  rot: number;
  pins: PinState[];
  shear: number;
  shearColor?: string;
  plugGlow: number;
  /** المفتاح جوا الأسطوانة: كتفه عند z=zk */
  keyIn?: {cuts: number[]; zk: number; gold: boolean; op?: number} | null;
};

/** نسخة مضيئة ثابتة لكل دبوس (بدون ما نعمل خامة جديدة كل فريم) */
const glowCache = new Map<string, THREE.MeshPhysicalMaterial>();
const glowMat = (base: THREE.MeshPhysicalMaterial, key: string, color: string, k: number) => {
  let g = glowCache.get(key);
  if (!g) { g = base.clone(); g.emissive = new THREE.Color(color); glowCache.set(key, g); }
  g.emissiveIntensity = k;
  return g;
};

const PinStack: React.FC<{m: Metals; i: number; st: PinState; len: number; part: 'key' | 'driver'}> = ({m, i, st, len, part}) => {
  const z = PZ[i];
  if (st.op < 0.01) return null;
  const [fx, fy, fz] = st.fly;
  if (part === 'key') {
    const mat = st.glow > 0.01 ? glowMat(m.keyPin, 'k' + i, BRAND.orange, st.glow * 0.9) : m.keyPin;
    return <mesh geometry={KEYPIN_GEO()[i]} material={mat} position={[fx, st.foot + fy, z + fz]} castShadow />;
  }
  return null;
};

export const LockCylinder: React.FC<{st: LockState; m: Metals; frontOff?: [number, number, number]; frontOp?: number}> = ({st, m, frontOff = [0, 0, 0], frontOp = 1}) => {
  const lens = KEYPIN_GEO().map((g) => (g.parameters.points.at(-1) as THREE.Vector2).y);
  return (
    <group>
      {/* ثابت: الجسم + السواقين + السلك */}
      <HousingHalf m={m} />
      {st.pins.map((p, i) => {
        if (p.op < 0.01) return null;
        const split = p.foot + lens[i] + p.gap;
        const top = split + DRIVER_L;
        const [fx, fy, fz] = p.fly;
        const dmat = p.block > 0.01 ? glowMat(m.driver, 'd' + i, BRAND.red, p.block * 0.8) : m.driver;
        const sh = CH_TOP - top;
        return (
          <group key={i}>
            <mesh geometry={DRIVER_GEO()} material={dmat} position={[fx, split + fy, PZ[i] + fz]} castShadow />
            {p.springOp > 0.01 && (
              <mesh geometry={springOf(sh + p.springFly * 0)} material={m.spring} position={[fx * 1.2, top + fy * 1.25 + p.springFly, PZ[i] + fz]} castShadow />
            )}
            {p.ringOp > 0.01 && (
              <mesh position={[0, split, PZ[i]]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[R_CH + 0.12, 0.11, 8, 40]} />
                <meshBasicMaterial color={p.ring} transparent opacity={p.ringOp} toneMapped={false} depthWrite={false} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* بيلف: الأسطوانة + دبابيس المفتاح + المفتاح */}
      <group rotation={[0, 0, st.rot]}>
        <PlugHalf m={m} />
        <Strip z0={-L_PLUG} z1={0} y={R_PLUG - 0.15} color={BRAND.orange} op={st.plugGlow} h={0.3} x={0.04} />
        <Strip z0={-L_PLUG} z1={0} y={-R_PLUG + 0.15} color={BRAND.orange} op={st.plugGlow} h={0.3} x={0.04} />
        <Strip z0={-L_PLUG} z1={0} y={0} color={BRAND.orange} op={st.plugGlow * 0.12} h={R_PLUG * 2} x={0.03} />
        {st.pins.map((p, i) => <PinStack key={i} m={m} i={i} st={p} len={lens[i]} part="key" />)}
        {st.keyIn && <Key cuts={st.keyIn.cuts} gold={st.keyIn.gold} m={m} position={[0, 0, st.keyIn.zk]} />}
        {frontOp > 0.01 && (
          <group position={frontOff}>
            <PlugHalf m={m} mirror />
          </group>
        )}
      </group>
      {frontOp > 0.01 && (
        <group position={frontOff}>
          <HousingHalf m={m} mirror />
        </group>
      )}
      {/* خط الحد */}
      <Strip z0={-L_PLUG} z1={0} y={R_PLUG} color={st.shearColor ?? BRAND.cyan} op={st.shear} h={0.2} />
      {st.shear > 0.01 && <Strip z0={-L_PLUG} z1={0} y={R_PLUG} color={st.shearColor ?? BRAND.cyan} op={st.shear * 0.25} h={1.2} />}
    </group>
  );
};

/* ===================== المفتاح ===================== */

const keyGeoCache = new Map<string, THREE.ExtrudeGeometry>();
export const keyGeoOf = (cuts: number[]) => {
  const k = cuts.join('');
  let g = keyGeoCache.get(k);
  if (!g) { g = keyGeometry(cuts); keyGeoCache.set(k, g); }
  return g;
};

/** المفتاح: الكتف عند z=0 (محلياً)، الشفرة لـ -z، والراس لـ +z */
export const Key: React.FC<{cuts: number[]; gold: boolean; m: Metals; position?: [number, number, number]; rotation?: [number, number, number]; glint?: number}> = ({cuts, gold, m, position, rotation, glint = 0}) => {
  const mat = gold ? m.keyGold : m.keySteel;
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={keyGeoOf(cuts)} material={mat} castShadow receiveShadow />
      {/* مجاري الشفرة (خطين محفورين) */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * 1.16, -3.3, -12.5]}>
            <boxGeometry args={[0.08, 0.55, 22]} />
            <meshStandardMaterial color={gold ? '#7a5a26' : '#5d636b'} metalness={1} roughness={0.4} />
          </mesh>
          <mesh position={[sd * 1.16, -0.9, -11]}>
            <boxGeometry args={[0.08, 0.4, 19]} />
            <meshStandardMaterial color={gold ? '#7a5a26' : '#5d636b'} metalness={1} roughness={0.4} />
          </mesh>
        </group>
      ))}
      {glint > 0.01 && (
        <mesh position={[1.25, 1.2, -12]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[26, 3.5]} />
          <meshBasicMaterial color="#fff2d0" transparent opacity={glint * 0.35} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
    </group>
  );
};

/* ===================== الباب ===================== */

export const DOOR = {x0: -845, x1: 75, y0: -1050, y1: 1000, t: 45};

/** باب خشب بحشوات + قبضة + إطار. القفل عند الأصل (0,0,0) على وجه الباب */
export const Door: React.FC<{openA?: number; m: Metals; hole?: boolean}> = ({openA = 0, m, hole}) => {
  const wood = useMemo(() => {
    const t = woodTex();
    return new THREE.MeshPhysicalMaterial({map: t, color: '#a08c80', roughness: 0.48, clearcoat: 0.6, clearcoatRoughness: 0.35, envMapIntensity: 0.5});
  }, []);
  const woodSide = useMemo(() => {
    const t = woodTex().clone(); t.repeat.set(0.3, 1); t.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({map: t, roughness: 0.5, clearcoat: 0.4, envMapIntensity: 0.5});
  }, []);
  const {x0, x1, y0, y1, t} = DOOR;
  const W = x1 - x0, H = y1 - y0;
  // حشوات بارزة: 2 عمود × 3 صفوف
  const panels: [number, number, number, number][] = [];
  const mx = 110, my = 130, gap = 100;
  const pw = (W - 2 * mx - gap) / 2;
  const rowsH = [0.42, 0.18, 0.4].map((k) => k * (H - 2 * my - 2 * gap));
  let yy = y1 - my;
  rowsH.forEach((h) => {
    [0, 1].forEach((c) => panels.push([x0 + mx + c * (pw + gap), yy - h, pw, h]));
    yy -= h + gap;
  });
  return (
    <group position={[x0, 0, -4]} rotation={[0, openA, 0]}>
      <group position={[-x0, 0, 0]}>
        {/* اللوح */}
        <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, -t / 2]} castShadow receiveShadow material={woodSide}>
          <boxGeometry args={[W, H, t]} />
        </mesh>
        <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, 0.5]} material={wood} receiveShadow>
          <planeGeometry args={[W, H]} />
        </mesh>
        {panels.map(([px, py, pw2, ph], i) => (
          <group key={i} position={[px + pw2 / 2, py + ph / 2, 0]}>
            {/* إطار مشطوف حوالين الحشوة */}
            {[[0, ph / 2 - 9, pw2, 18], [0, -ph / 2 + 9, pw2, 18], [-pw2 / 2 + 9, 0, 18, ph], [pw2 / 2 - 9, 0, 18, ph]].map(([ox, oy, w, h], k) => (
              <mesh key={k} position={[ox, oy, 4]} material={wood} castShadow>
                <boxGeometry args={[w, h, 8]} />
              </mesh>
            ))}
            <mesh position={[0, 0, 7]} material={wood} castShadow receiveShadow>
              <boxGeometry args={[pw2 - 70, ph - 70, 10]} />
            </mesh>
          </group>
        ))}
        {/* حلقة القفل (الوردة) — مفرّغة عشان تبين واجهة الأسطوانة */}
        <Rosette m={m} />
        {hole && (
          <mesh position={[0, 0, 4.4]}>
            <circleGeometry args={[R_PLUG + 0.8, 48]} />
            <meshBasicMaterial color="#05070b" />
          </mesh>
        )}
        {/* قبضة تحت */}
        <group position={[0, -165, 0]}>
          <mesh position={[0, 0, 4]} rotation={[Math.PI / 2, 0, 0]} material={m.brass} castShadow>
            <cylinderGeometry args={[30, 32, 8, 64]} />
          </mesh>
          <mesh position={[0, 0, 22]} rotation={[Math.PI / 2, 0, 0]} material={m.brass} castShadow>
            <cylinderGeometry args={[9, 11, 30, 32]} />
          </mesh>
          <mesh position={[-48, 0, 36]} rotation={[0, 0, Math.PI / 2]} material={m.brass} castShadow>
            <capsuleGeometry args={[8, 96, 8, 24]} />
          </mesh>
        </group>
        {/* لوحة رقم البيت */}
        <mesh position={[(x0 + x1) / 2, y1 - 60, 3]} material={m.brass}>
          <boxGeometry args={[150, 40, 3]} />
        </mesh>
      </group>
    </group>
  );
};

const ROSETTE = once(() => {
  const P = (x: number, y: number) => new THREE.Vector2(x, y);
  const pts = [P(R_PLUG + 0.7, -1), P(R_PLUG + 0.7, 4.8), P(R_PLUG + 1.4, 5.6), P(10.5, 6.0), P(15, 5.8), P(21, 5.1), P(25.5, 3.7), P(28.5, 1.7), P(29.5, 0.5), P(29.5, -1)];
  const g = new THREE.LatheGeometry(pts, 96);
  g.rotateX(Math.PI / 2);
  return g;
});
const Rosette: React.FC<{m: Metals}> = ({m}) => {
  const mat = useMemo(() => { const k = m.brass.clone(); k.side = THREE.DoubleSide; return k; }, [m]);
  return <mesh geometry={ROSETTE()} material={mat} castShadow receiveShadow />;
};

/** إطار الباب والحيط والعتبة */
export const DoorFrame: React.FC = () => {
  const siding = useMemo(() => {
    const t = sidingTex().clone(); t.repeat.set(10, 10); t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({map: t, roughness: 0.8});
  }, []);
  const trim = useMemo(() => new THREE.MeshStandardMaterial({color: '#e9e4da', roughness: 0.55}), []);
  const {x0, x1, y0, y1} = DOOR;
  return (
    <group>
      {/* حيط حوالين الفتحة */}
      {[[x0 - 1700, (y0 + y1) / 2 + 900, 3200, 5000], [x1 + 1700, (y0 + y1) / 2 + 900, 3200, 5000], [(x0 + x1) / 2, y1 + 1700, x1 - x0 + 200, 3000]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, -60]} material={siding} receiveShadow>
          <boxGeometry args={[w, h, 40]} />
        </mesh>
      ))}
      {/* الإطار */}
      {[[x0 - 50, (y0 + y1) / 2, 100, y1 - y0 + 100], [x1 + 50, (y0 + y1) / 2, 100, y1 - y0 + 100], [(x0 + x1) / 2, y1 + 50, x1 - x0 + 200, 100]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, -10]} material={trim} castShadow receiveShadow>
          <boxGeometry args={[w, h, 60]} />
        </mesh>
      ))}
      {/* داخل البيت (ضو دافي ورا الباب) */}
      <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, -900]}>
        <planeGeometry args={[2400, 3000]} />
        <meshBasicMaterial color="#ffb26b" toneMapped={false} />
      </mesh>
      {/* العتبة والأرض */}
      <mesh position={[(x0 + x1) / 2, y0 - 25, 300]} receiveShadow>
        <boxGeometry args={[2600, 50, 700]} />
        <meshStandardMaterial color="#6d675f" roughness={0.9} />
      </mesh>
    </group>
  );
};

export {CH_TOP, KW_BOT, KW_TOP, L_HOUSE, R_CH, TOWER_TOP};
