import React, {useLayoutEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {BRAND, P, clamp, lerp, rng} from '../../lib/anim';
import {glow} from '../../three/textures';
import {Box, BLOCK, SHEET0, TH, afterFolds, foldAngles, makeSection} from './fold';

/* ================= خامات الورق ================= */

const texCache = new Map<string, THREE.Texture>();
const cached = (key: string, make: () => THREE.Texture) => {
  let t = texCache.get(key);
  if (!t) { t = make(); texCache.set(key, t); }
  return t;
};

/** وجه الورقة: أبيض دافي مع ألياف خفيفة */
const paperTop = () => cached('top', () => {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f3efe6'; g.fillRect(0, 0, S, S);
  const r = rng(11);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '200,190,175' : '255,255,250'},${0.05 + r() * 0.08})`;
    const x = r() * S, y = r() * S, l = 2 + r() * 9, a = r() * Math.PI;
    g.save(); g.translate(x, y); g.rotate(a); g.fillRect(0, 0, l, 0.8); g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
});

/** جنب الرزمة: خطوط طبقات. repeat = عدد الطبقات (كل قيمة texture وحدة مشتركة) */
const stripeBase = () => cached('stripe', () => {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#efe9de'; g.fillRect(0, 0, 8, 64);
  g.fillStyle = '#b9ae9c'; g.fillRect(0, 58, 8, 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  return t;
});
const stripeTex = (layers: number) => cached('stripe' + layers, () => {
  const t = stripeBase().clone();
  t.needsUpdate = true;
  t.repeat.set(1, Math.min(layers, 256));
  return t;
});

const matCache = new Map<string, THREE.Material[]>();
const paperMats = (layers: number, emissive = 0) => {
  const key = layers + ':' + emissive;
  let m = matCache.get(key);
  if (!m) {
    const side = new THREE.MeshStandardMaterial({map: stripeTex(layers), roughness: 0.9, emissive: new THREE.Color('#ffd9b0'), emissiveIntensity: emissive, transparent: true});
    const top = new THREE.MeshStandardMaterial({map: paperTop(), color: '#ffffff', roughness: 0.82, emissive: new THREE.Color('#ffd9b0'), emissiveIntensity: emissive, transparent: true});
    m = [side, side, top, top, side, side];
    matCache.set(key, m);
  }
  return m;
};

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitPlane = new THREE.PlaneGeometry(1, 1);

export const PaperBox: React.FC<{w: number; h: number; d: number; layers: number; position?: [number, number, number]; opacity?: number}> = ({w, h, d, layers, position = [0, 0, 0], opacity = 1}) => {
  const mats = paperMats(layers);
  mats.forEach((m) => { (m as THREE.MeshStandardMaterial).opacity = opacity; m.depthWrite = opacity > 0.99; });
  return <mesh geometry={unitBox} material={mats} position={position} scale={[w, Math.max(h, 0.004), d]} castShadow receiveShadow />;
};

/** رزمة ورق: صفايح رقيقة متفاوتة شوي بالمكان والدوران (بتبين ورق مش مكعب). instanced = draw call واحد */
const plateMat = () => {
  const k = 'plateMat';
  let m = matCache.get(k);
  if (!m) {
    const mm = new THREE.MeshStandardMaterial({map: paperTop(), color: '#ffffff', roughness: 0.82, transparent: true});
    m = [mm];
    matCache.set(k, m);
  }
  return m[0] as THREE.MeshStandardMaterial;
};
const MAXP = 48;
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const PaperPlates: React.FC<{w: number; h: number; d: number; layers: number; position?: [number, number, number]; opacity?: number; seed?: number}> = ({w, h, d, layers, position = [0, 0, 0], opacity = 1, seed = 1}) => {
  const mesh = useMemo(() => {
    const im = new THREE.InstancedMesh(unitBox, plateMat(), MAXP);
    im.castShadow = true; im.receiveShadow = true;
    im.frustumCulled = false;
    return im;
  }, []);
  const jit = useMemo(() => { const r = rng(17 + seed); return Array.from({length: MAXP}, () => [r() - 0.5, r() - 0.5, r() - 0.5, r()]); }, [seed]);
  const n = Math.max(1, Math.min(layers, MAXP));
  const step = h / n;
  const th = layers === 1 ? Math.max(h, 0.006) : step * 0.82;
  const amp = layers === 1 ? 0 : Math.min(0.09, 0.012 * Math.min(w, d));
  for (let i = 0; i < n; i++) {
    const [jx, jz, jr, js] = jit[i];
    _p.set(position[0] + jx * amp, position[1] - h / 2 + (i + 0.5) * step, position[2] + jz * amp);
    _q.setFromEuler(_e.set(0, jr * (layers === 1 ? 0 : 0.03), 0));
    _s.set(w * (1 - js * 0.015), th, d * (1 - (1 - js) * 0.015));
    mesh.setMatrixAt(i, _m4.compose(_p, _q, _s));
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  const mat = plateMat();
  mat.opacity = opacity; mat.depthWrite = opacity > 0.99;
  return <primitive object={mesh} />;
};

/* ================= الورقة اللي بتنطوي ================= */

/** الرزمة بلحظة t: الطيّات المكتملة + الطيّة النشطة (النص اللي عم يلف) */
export const FoldStack: React.FC<{t: number; opacity?: number}> = ({t, opacity = 1}) => {
  const {K, active, theta} = foldAngles(t);
  const b: Box = afterFolds(K, SHEET0);
  const h = b.layers * TH;
  if (active > 7 || theta < 1e-4) {
    return <PaperPlates w={b.w} h={h} d={b.d} layers={b.layers} position={[b.cx, h / 2, b.cz]} opacity={opacity} />;
  }
  const zFold = active % 2 === 1;
  if (zFold) {
    return (
      <group>
        <PaperPlates w={b.w} h={h} d={b.d / 2} layers={b.layers} seed={active * 2} position={[b.cx, h / 2, b.cz - b.d / 4]} opacity={opacity} />
        <group position={[b.cx, h, b.cz]} rotation={[-theta, 0, 0]}>
          <PaperPlates w={b.w} h={h} d={b.d / 2} layers={b.layers} seed={active * 2 + 1} position={[0, -h / 2, b.d / 4]} opacity={opacity} />
        </group>
      </group>
    );
  }
  return (
    <group>
      <PaperPlates w={b.w / 2} h={h} d={b.d} layers={b.layers} seed={active * 2} position={[b.cx - b.w / 4, h / 2, b.cz]} opacity={opacity} />
      <group position={[b.cx, h, b.cz]} rotation={[0, 0, theta]}>
        <PaperPlates w={b.w / 2} h={h} d={b.d} layers={b.layers} seed={active * 2 + 1} position={[b.w / 4, -h / 2, 0]} opacity={opacity} />
      </group>
    </group>
  );
};

/* ================= العدسة: مقطع الطبقات كشرايط ورق (32 طبقة، طي باتجاه واحد) ================= */

export const SEC_S = 0.09; // المسافة بين الطبقات (مكبّرة)
export const SEC_B = 3.4; // طول الطبقة بالمقطع
const SEC_T = 0.055; // سماكة الشريط
const SEC_D = 0.9; // عمق الشريط (عشان يبين ورق مش خط)
const SEC = makeSection(5);
export const LENS_R = 3.7;

export const CrossSection: React.FC<{op: number; steal: number; t: number}> = ({op, steal, t}) => {
  const N = 2 ** SEC.n;
  const geos = useMemo(() => SEC.arcs.map((a) => {
    const R = (Math.abs(a.y1 - a.y0) * SEC_S) / 2;
    return new THREE.TorusGeometry(R, SEC_T / 2, 6, Math.max(10, Math.min(64, Math.round(R * 40))), Math.PI);
  }), []);
  const seg = useMemo(() => new THREE.BoxGeometry(SEC_B, SEC_T, SEC_D), []);
  const white = useMemo(() => new THREE.MeshStandardMaterial({map: paperTop(), color: '#ffffff', roughness: 0.75, emissive: '#fff4e6', emissiveIntensity: 0.18, transparent: true}), []);
  const arcMats = useMemo(() => Array.from({length: 6}, () => new THREE.MeshStandardMaterial({color: '#f5f1e8', roughness: 0.6, emissive: new THREE.Color(BRAND.orange), emissiveIntensity: 0, transparent: true})), []);
  const ring = useMemo(() => new THREE.TorusGeometry(LENS_R, 0.07, 10, 96), []);
  const ringMat = useMemo(() => new THREE.MeshStandardMaterial({color: '#dfe9f5', metalness: 0.9, roughness: 0.25, emissive: '#5ad1ff', emissiveIntensity: 0.25, transparent: true}), []);
  const haze = useMemo(() => glow('#0e1726', '#0e1726'), []);
  const ORANGE = useMemo(() => new THREE.Color(BRAND.orange), []);
  white.opacity = op; ringMat.opacity = op;
  arcMats.forEach((m, i) => {
    const k = clamp(steal * 1.5 - (5 - i) * 0.1);
    m.emissiveIntensity = 1.6 * k * (0.85 + 0.15 * Math.sin(t * 6 + i));
    m.color.set('#f5f1e8').lerp(ORANGE, k);
    m.opacity = op;
  });
  if (op < 0.01) return null;
  const Y = (layer: number) => (layer - (N - 1) / 2) * SEC_S;
  return (
    <group>
      {/* خلفية ناعمة مدوّرة (مش مربع) عشان الشرايط تبين */}
      <sprite position={[0, 0, -0.8]} scale={[LENS_R * 2.6, LENS_R * 2.6, 1]}>
        <spriteMaterial map={haze} transparent opacity={0.85 * op} depthWrite={false} />
      </sprite>
      <mesh geometry={ring} material={ringMat} />
      {SEC.layer.map((ly, j) => (
        <mesh key={j} geometry={seg} material={white} position={[0, Y(ly), 0]} castShadow receiveShadow />
      ))}
      {SEC.arcs.map((a, i) => {
        const cy = (Y(a.y0) + Y(a.y1)) / 2;
        const size = Math.abs(a.y1 - a.y0);
        const bucket = Math.min(5, Math.floor(Math.log2(Math.max(1, size))));
        const sc = SEC_D / SEC_T;
        // القوس بمستوى XY، بنقلبه ليطلع على اليمين أو الشمال، وبنمطّه بالعمق
        return (
          <mesh key={i} geometry={geos[i]} material={arcMats[bucket]} position={[(a.end * SEC_B) / 2, cy, 0]} rotation={[0, 0, a.end > 0 ? -Math.PI / 2 : Math.PI / 2]} scale={[1, 1, sc]} />
        );
      })}
    </group>
  );
};

/* ================= اللوح (طباشير) ================= */

export const BOARD = {x: 0, y: 46, z: -70, w: 150, h: 75};
/** من إحداثيات اللوح (بكسل 2048×1024) للعالم */
export const boardPt = (u: number, v: number): [number, number, number] => [BOARD.x - BOARD.w / 2 + (BOARD.w * u) / 2048, BOARD.y + BOARD.h / 2 - (BOARD.h * v) / 1024, BOARD.z + 0.2];

const useFont = () => {
  // الحلقة ما بترسم قبل ما يتحمّل Cairo، فهون بس منتأكد (بدون delayRender جوا الكانفس)
  const [ok, setOk] = useState(() => typeof document !== 'undefined' && document.fonts.check('800 120px Cairo', '12 مرة؟'));
  useLayoutEffect(() => {
    if (ok) return;
    document.fonts.load('800 120px Cairo', '12 مرة؟').then(() => setOk(true));
  }, [ok]);
  return ok;
};

/** كتابة طباشير بتنكشف تدريجياً */
export const Blackboard: React.FC<{t: number; lift: number}> = ({t, lift}) => {
  const ready = useFont();
  const {canvas, tex, dust} = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 1024;
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    // نمط غبار الطباشير (بيمسح بقع صغيرة من الكتابة)
    const d = document.createElement('canvas');
    d.width = d.height = 256;
    const g = d.getContext('2d')!;
    const r = rng(4);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.6})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5); }
    return {canvas: c, tex: tx, dust: d};
  }, []);

  // مراحل الكتابة (كل وحدة: بداية، نهاية)
  const s12 = P(t, 10.0, 11.2, 'power1.inOut');
  const sDbl = P(t, 14.2, 16.0, 'linear');
  const sF = P(t, 23.1, 24.7, 'power1.inOut');
  const sBars = P(t, 24.8, 26.6, 'power1.inOut');
  const key = [ready, s12, sDbl, sF, sBars].map((v) => (typeof v === 'number' ? v.toFixed(3) : v)).join('|');

  useMemo(() => {
    const g = canvas.getContext('2d')!;
    // أرضية اللوح
    const gr = g.createLinearGradient(0, 0, 2048, 1024);
    gr.addColorStop(0, '#22332f'); gr.addColorStop(1, '#1a2825');
    g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
    // آثار مسح قديمة
    const r = rng(9);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(220,230,225,${0.025 + r() * 0.03})`;
      g.beginPath(); g.ellipse(r() * 2048, r() * 1024, 160 + r() * 260, 30 + r() * 60, r() * 0.6 - 0.3, 0, Math.PI * 2); g.fill();
    }
    if (!ready) { tex.needsUpdate = true; return; }
    const chalk = 'rgba(240,244,238,0.92)';
    const reveal = (x0: number, x1: number, p: number, rtl: boolean, draw: () => void) => {
      if (p <= 0) return;
      g.save();
      g.beginPath();
      const w = (x1 - x0) * p;
      if (rtl) g.rect(x1 - w, 0, w, 1024); else g.rect(x0, 0, w, 1024);
      g.clip();
      draw();
      g.restore();
    };
    // كل الكتابة بعمود بالنص (الكادر عمودي وضيق)
    // 1) «12 مرة؟»
    reveal(620, 1430, s12, true, () => {
      g.fillStyle = chalk; g.font = '800 165px Cairo'; g.textAlign = 'center'; g.direction = 'rtl';
      g.fillText('12 مرة؟', 1024, 590);
      g.strokeStyle = BRAND.orange; g.lineWidth = 11; g.lineCap = 'round';
      g.beginPath(); g.moveTo(780, 640); g.quadraticCurveTo(1024, 668, 1268, 632); g.stroke();
    });
    // 3) معادلة بريتني (طي باتجاه واحد)
    reveal(720, 1330, sF, false, () => {
      g.save(); g.fillStyle = '#1e2e2a'; g.fillRect(600, 470, 860, 230); g.restore(); // نمسح «12 مرة؟»
      g.fillStyle = chalk; g.font = '600 64px Cairo'; g.textAlign = 'center'; g.direction = 'ltr';
      g.fillText('L = (πt/6)', 1024, 790);
      g.fillText('(2ⁿ+4)(2ⁿ−1)', 1024, 865);
      g.strokeStyle = 'rgba(240,244,238,0.55)'; g.lineWidth = 4;
      g.strokeRect(760, 726, 528, 166);
    });
    // 4) طول الورقة لكل طيّة: كل وحدة ×4
    const bars = [[34, '1'], [136, '×4'], [544, '×16']] as const;
    bars.forEach(([len, lab], i) => {
      const p = clamp(sBars * 3 - i, 0, 1);
      if (p <= 0) return;
      const y = 930 + i * 34, x0 = 752;
      g.strokeStyle = i === 0 ? chalk : BRAND.orange; g.lineWidth = 12; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + len * p, y); g.stroke();
      g.fillStyle = i === 0 ? chalk : BRAND.orange; g.font = '800 34px Cairo'; g.textAlign = 'left'; g.direction = 'ltr';
      if (p > 0.6) g.fillText(lab, x0 + len * p + 20, y + 12);
    });
    // غبار الطباشير
    g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.5;
    for (let x = 0; x < 2048; x += 256) for (let y = 0; y < 1024; y += 256) g.drawImage(dust, x, y);
    g.restore();
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = '#1e2e2a'; g.fillRect(0, 0, 2048, 1024);
    g.globalCompositeOperation = 'source-over';
    tex.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const wood = '#5a3d29';
  return (
    <group position={[BOARD.x, BOARD.y + lift, BOARD.z]}>
      <mesh receiveShadow>
        <planeGeometry args={[BOARD.w, BOARD.h]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {[[0, BOARD.h / 2 + 1.5, BOARD.w + 6, 3], [0, -BOARD.h / 2 - 1.5, BOARD.w + 6, 3], [BOARD.w / 2 + 1.5, 0, 3, BOARD.h], [-BOARD.w / 2 - 1.5, 0, 3, BOARD.h]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.8]} castShadow>
          <boxGeometry args={[w, h, 2.2]} />
          <meshStandardMaterial color={wood} roughness={0.6} />
        </mesh>
      ))}
      {/* رف الطباشير */}
      <mesh position={[0, -BOARD.h / 2 - 3.2, 3]} castShadow>
        <boxGeometry args={[BOARD.w * 0.9, 1.2, 5]} />
        <meshStandardMaterial color={wood} roughness={0.6} />
      </mesh>
      {[-30, -26, 40].map((x, i) => (
        <mesh key={i} position={[x, -BOARD.h / 2 - 2.0, 3.2]} rotation={[0, 0, Math.PI / 2 + i * 0.2]}>
          <cylinderGeometry args={[0.55, 0.55, 5.5, 10]} />
          <meshStandardMaterial color={i === 2 ? '#ffd7b8' : '#f4f4ef'} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

/* ================= لفّة المناديل والشريط ================= */

export const ROLL = {x: 36, z: -10, r: 5.5, len: 10.5};

const tissueTex = () => cached('tissue', () => {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f4f2ed'; g.fillRect(0, 0, 128, 512);
  // نقش خفيف + خط التخريم كل ورقة
  const r = rng(3);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(200,195,185,${0.08 + r() * 0.08})`; g.beginPath(); g.arc(r() * 128, r() * 512, 1 + r() * 1.5, 0, 6.3); g.fill(); }
  g.fillStyle = 'rgba(150,145,135,0.55)';
  for (let x = 2; x < 128; x += 8) g.fillRect(x, 0, 4, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
});

export const TissueRoll: React.FC<{t: number; spin: number}> = ({spin}) => {
  const side = useMemo(() => {
    const t = tissueTex().clone();
    t.needsUpdate = true;
    t.repeat.set(1, 3);
    return t;
  }, []);
  return (
    <group position={[ROLL.x, ROLL.r, ROLL.z]}>
      <group rotation={[spin, 0, Math.PI / 2]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[ROLL.r, ROLL.r, ROLL.len, 64, 1, true]} />
          <meshStandardMaterial map={side} roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        {[1, -1].map((s) => (
          <group key={s}>
            <mesh position={[0, (s * ROLL.len) / 2, 0]} rotation={[s * -Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.9, ROLL.r, 64, 6]} />
              <meshStandardMaterial color="#efece4" roughness={1} />
            </mesh>
          </group>
        ))}
        <mesh>
          <cylinderGeometry args={[1.9, 1.9, ROLL.len + 0.1, 32, 1, true]} />
          <meshStandardMaterial color="#9a7652" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};

/** الشريط الممدود على الأرض من اللفة لقدّام (-z) */
export const Strip: React.FC<{len: number; glowK?: number}> = ({len, glowK = 0}) => {
  const tex = useMemo(() => {
    const t = tissueTex().clone();
    t.needsUpdate = true;
    return t;
  }, []);
  if (len < 0.05) return null;
  tex.repeat.set(1, len / 11);
  return (
    <mesh geometry={unitPlane} position={[ROLL.x, 0.2, ROLL.z - len / 2]} rotation={[-Math.PI / 2, 0, 0]} scale={[ROLL.len - 0.3, len, 1]} receiveShadow>
      <meshStandardMaterial map={tex} roughness={0.95} emissive="#fff4e8" emissiveIntensity={0.08 + 0.5 * glowK} />
    </mesh>
  );
};

/** ضواوي صغيرة على جنبات الممر (إحساس بالسرعة والمسافة) */
export const RunwayLights: React.FC<{z0: number; z1: number; step: number; op: number; size?: number}> = ({z0, z1, step, op, size = 2.2}) => {
  const tex = useMemo(() => glow('#dff6ff', BRAND.cyan), []);
  const zs = useMemo(() => {
    const a: number[] = [];
    for (let z = z0; z > z1; z -= step) a.push(z);
    return a;
  }, [z0, z1, step]);
  if (op < 0.01) return null;
  return (
    <group>
      {zs.map((z, i) => [-1, 1].map((s) => (
        <sprite key={i + ':' + s} position={[ROLL.x + s * 9, 0.6, z]} scale={[size, size, 1]}>
          <spriteMaterial map={tex} transparent opacity={op * 0.9} depthWrite={false} toneMapped={false} />
        </sprite>
      )))}
    </group>
  );
};

/** رزمة المناديل بعد 12 طيّة (4096 طبقة) */
export const TissueStack: React.FC<{position: [number, number, number]; grow: number}> = ({position, grow}) => {
  const h = 8 * grow;
  return <PaperPlates w={ROLL.len - 0.3} h={h} d={16} layers={40} position={[position[0], h / 2, position[2]]} seed={9} />;
};

/* ================= العمود للقمر ================= */

export const Column: React.FC<{top: number; base: number; op: number}> = ({top, base, op}) => {
  const tip = useMemo(() => glow('#fff1d6', BRAND.orange), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color: '#f6f1e6', roughness: 0.85, emissive: new THREE.Color('#ffd9b0'), emissiveIntensity: 0.25}), []);
  const h = top - base;
  if (h < 0.05 || op < 0.01) return null;
  // كل ما يطول بيضوي أكتر عشان يضل مبين من بعيد
  mat.emissiveIntensity = 0.25 + 1.6 * clamp(h / 2000);
  const tipS = 6 + h * 0.035;
  return (
    <group>
      <mesh geometry={unitBox} material={mat} position={[BLOCK.cx, base + h / 2, BLOCK.cz]} scale={[BLOCK.w, h, BLOCK.d]} castShadow />
      <sprite position={[BLOCK.cx, top, BLOCK.cz]} scale={[tipS, tipS, 1]}>
        <spriteMaterial map={tip} transparent opacity={op * clamp(h / 60)} depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
};

export const MOON = {x: -330, y: 7200, z: -260, r: 230};

const moonTex = () => cached('moon', () => {
  const W = 1024, Hh = 512, c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const g = c.getContext('2d')!;
  g.fillStyle = '#b8b6b0'; g.fillRect(0, 0, W, Hh);
  const r = rng(21);
  // بحار داكنة
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(90,92,96,${0.25 + r() * 0.25})`;
    g.beginPath(); g.ellipse(r() * W, Hh * (0.2 + r() * 0.6), 60 + r() * 140, 40 + r() * 80, r() * 3, 0, 6.3); g.fill();
  }
  // فوهات
  for (let i = 0; i < 420; i++) {
    const x = r() * W, y = r() * Hh, rr = 2 + Math.pow(r(), 3) * 30;
    g.fillStyle = `rgba(70,70,72,${0.25 + r() * 0.3})`; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill();
    g.strokeStyle = `rgba(230,228,222,${0.25 + r() * 0.25})`; g.lineWidth = Math.max(1, rr * 0.18);
    g.beginPath(); g.arc(x - rr * 0.12, y - rr * 0.12, rr, 3.6, 5.6); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
});

export const Moon: React.FC<{op: number}> = ({op}) => {
  const map = moonTex();
  const halo = useMemo(() => glow('#dfe9ff', '#5ad1ff'), []);
  if (op < 0.01) return null;
  return (
    <group position={[MOON.x, MOON.y, MOON.z]}>
      <mesh rotation={[0.2, 0.8, 0]}>
        <sphereGeometry args={[MOON.r, 96, 64]} />
        <meshStandardMaterial map={map} roughness={1} emissive="#9fb4d6" emissiveIntensity={0.06} />
      </mesh>
      <sprite scale={[MOON.r * 3.2, MOON.r * 3.2, 1]} position={[0, 0, -MOON.r]}>
        <spriteMaterial map={halo} transparent opacity={0.22 * op} depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
};

/** نجوم ثابتة (بتبين بس فوق) */
export const Stars: React.FC<{op: number}> = ({op}) => {
  const {geo, mat} = useMemo(() => {
    const r = rng(77), n = 2200, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), R = 14000;
      a[i * 3] = R * s * Math.cos(th); a[i * 3 + 1] = 6000 + R * u; a[i * 3 + 2] = R * s * Math.sin(th);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.PointsMaterial({color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false});
    return {geo: g, mat: m};
  }, []);
  mat.opacity = op;
  if (op < 0.01) return null;
  return <points geometry={geo} material={mat} />;
};

/** أرضية داكنة طويلة (تحت الطاولة وعلى طول الممر) */
export const Floor: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, -15080]} receiveShadow>
    <planeGeometry args={[3000, 29840]} />
    <meshStandardMaterial color="#1b2433" roughness={0.92} />
  </mesh>
);

/** تحكم بالضباب كل فريم بدون ما ننشئ Fog جديد */
export const FogCtl: React.FC<{near: number; far: number; color?: string}> = ({near, far, color = '#131c2b'}) => {
  const {scene} = useThree();
  const fog = useMemo(() => new THREE.Fog(color, near, far), [color]);
  useLayoutEffect(() => {
    fog.near = near; fog.far = far;
    scene.fog = fog;
  });
  return null;
};

export {lerp};

/* ================= شخصيات 2D صغيرة (عالطاولة) ================= */

const CW2 = 1.7, CH2 = 2.5; // نفس كرت Char2D (متر)
const CARD_RES = 2;
const cardGeo = (() => { const g = new THREE.PlaneGeometry(CW2, CH2); g.translate(0, CH2 / 2 - 0.06, 0); return g; })();
const SHADOW_ONLY2 = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false, transparent: true, opacity: 0});
const SUN_YAW2 = Math.atan2(36, 50); // الشمس (directionalLight) من (36,70,50)

/**
 * كرت شخصية وجهه للكاميرا + نسخة مخفية وجهها للشمس بتعمل الظل الطويل.
 * appear: 0..1 (قفزة back-out)، ring: حلقة ضو تحت الرجلين.
 */
export const MiniChar: React.FC<{draw: (c: CanvasRenderingContext2D) => void; drawKey: string; position: [number, number, number]; size: number; cam: {x: number; z: number}; appear: number; ring: number}> = ({draw, drawKey, position, size, cam, appear, ring}) => {
  const {cv, tex, mat, depth} = useMemo(() => {
    // دقة مضاعفة (×2) عشان الخطوط تضل حادّة بالـ1080p، وبدون mipmaps (توفير ذاكرة)
    const cv = document.createElement('canvas');
    cv.width = 952 * CARD_RES; cv.height = 1400 * CARD_RES;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
    const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, color: new THREE.Color(1.06, 1.06, 1.06)});
    const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5});
    return {cv, tex, mat, depth};
  }, []);
  const ringTex = useMemo(() => glow('#fff1d6', BRAND.orange), []);
  React.useEffect(() => () => { tex.dispose(); mat.dispose(); depth.dispose(); ringTex.dispose(); }, []);
  if ((cv as unknown as {_k?: string})._k !== drawKey) {
    const g = cv.getContext('2d')!;
    g.setTransform(CARD_RES, 0, 0, CARD_RES, 0, 0);
    draw(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    (cv as unknown as {_k?: string})._k = drawKey;
    tex.needsUpdate = true;
  }
  if (appear < 0.005) return null;
  const k = size / 1.7; // size = طول الشخصية (سم)
  const yaw = Math.atan2(cam.x - position[0], cam.z - position[2]);
  const s = k * appear;
  return (
    <group>
      <mesh geometry={cardGeo} material={mat} position={position} rotation={[0, yaw, 0]} scale={[s, s, s]} renderOrder={2} />
      <mesh geometry={cardGeo} material={SHADOW_ONLY2} customDepthMaterial={depth} position={position} rotation={[0, SUN_YAW2, 0]} scale={[s * 0.8, s, s]} castShadow />
      {ring > 0.01 && (
        <mesh geometry={unitPlane} position={[position[0], position[1] + 0.25, position[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[size * 1.1 * (0.6 + 0.6 * ring), size * 1.1 * (0.6 + 0.6 * ring), 1]}>
          <meshBasicMaterial map={ringTex} transparent opacity={0.7 * (1 - ring) + 0.25} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

/* ================= أرقام التضاعف فوق راس بريتني (كأنها عم تحسب بالهوا) ================= */

const numTex = (n: string, orange: boolean, ready: boolean) => cached('num' + n + orange + ready, () => {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const g = c.getContext('2d')!;
  g.font = `900 ${n.length > 2 ? 104 : 120}px Cairo`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr';
  g.lineWidth = 14; g.strokeStyle = '#0a0f18'; g.lineJoin = 'round';
  g.strokeText(n, 128, 86);
  g.fillStyle = orange ? BRAND.orange : '#f4f6f0';
  g.fillText(n, 128, 86);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
});

export const ThoughtNumbers: React.FC<{t: number; at: [number, number, number]; out: number}> = ({t, at, out}) => {
  const ready = useFont();
  const nums = ['1', '2', '4', '8', '16', '32', '64', '128'];
  const tStart = 14.15, step = 0.2;
  return (
    <group>
      {nums.map((n, i) => {
        const p = P(t, tStart + i * step, tStart + i * step + 0.28, 'back.out(2.4)') * (1 - out);
        if (p < 0.01) return null;
        const last = i === nums.length - 1;
        const a = Math.PI * (1.02 - (i / (nums.length - 1)) * 1.04);
        const R = 8.5;
        const x = at[0] - 3 + Math.cos(a) * R, y = at[1] + 17 + Math.sin(a) * R * 1.05;
        const bob = Math.sin(t * 3 + i) * 0.25;
        const sz = (last ? 5.6 : 4.0) * p;
        return (
          <sprite key={n} position={[x, y + bob, at[2] + 1]} scale={[sz * 1.6, sz, 1]}>
            <spriteMaterial map={numTex(n, last, ready)} transparent depthWrite={false} toneMapped={false} />
          </sprite>
        );
      })}
    </group>
  );
};
