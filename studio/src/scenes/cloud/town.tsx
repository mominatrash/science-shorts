import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lerp, rng} from '../../lib/anim';
import {softTex} from '../rain/parts';

/* =====================================================================
 * حارة تحت الغيمة: شارع بالنص، بيوت على الجنبين (سقف قرميد أو سطح فيه
 * خزان موية وسخان شمسي)، شبابيك مضوية، أبواب، شجر، وأعمدة إنارة.
 * وحدة المشهد ≈ 100 م بالعالم الكبير، بس الحارة مكبّرة شوي عشان تبين.
 * ===================================================================== */
export const GROUND = -5.2;

const cv = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/* واجهة بيت: حيط مقصور + شبابيك بإطارات وأباجورات + باب (لو front) */
type Facade = {map: THREE.Texture; emi: THREE.Texture};
const PALETTE = ['#e8dcc4', '#d9c7a7', '#efe6d6', '#cdb99a', '#e3d2bb', '#d6cfc2'];
const makeFacade = (seed: number, wall: string, cols: number, floors: number, door: boolean): Facade => {
  const r = rng(seed);
  const W = 256 * cols, H = 256 * floors;
  const lit: boolean[] = Array.from({length: cols * floors}, () => r() > 0.45);
  const shutter = ['#3f6f8f', '#5b7f4a', '#8a4b3a', '#6b5a48'][Math.floor(r() * 4)];
  const map = cv(W, H, (g) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, W, H);
    // تكسير وبقع خفيفة بالحيط
    for (let i = 0; i < 900 * cols * floors; i++) {
      const k = r();
      g.fillStyle = k > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(60,45,30,0.06)';
      g.fillRect(r() * W, r() * H, 2 + r() * 6, 2 + r() * 6);
    }
    // حزام بين الطوابق
    for (let f = 1; f < floors; f++) {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(0, f * 256 - 6, W, 12);
    }
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, H - 14, W, 14);
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const x = c * 256 + 78, y = f * 256 + 60;
      const isDoor = door && f === floors - 1 && c === Math.floor(cols / 2);
      if (isDoor) {
        g.fillStyle = '#5a3a24';
        g.fillRect(x - 6, y + 20, 112, 176);
        g.fillStyle = '#3a2416';
        g.fillRect(x + 4, y + 30, 44, 160);
        g.fillRect(x + 54, y + 30, 44, 160);
        g.fillStyle = '#d9b26a';
        g.fillRect(x + 46, y + 110, 10, 10);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(x - 16, y + 12, 132, 10);
        continue;
      }
      // إطار + زجاج + أباجورات
      g.fillStyle = '#f5efe4';
      g.fillRect(x - 8, y - 8, 116, 136);
      g.fillStyle = lit[f * cols + c] ? '#ffcf8a' : '#22303f';
      g.fillRect(x, y, 100, 120);
      g.fillStyle = '#f5efe4';
      g.fillRect(x + 47, y, 6, 120);
      g.fillRect(x, y + 56, 100, 6);
      g.fillStyle = shutter;
      g.fillRect(x - 40, y - 4, 30, 128);
      g.fillRect(x + 110, y - 4, 30, 128);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      for (let k = 0; k < 9; k++) {
        g.fillRect(x - 40, y + 6 + k * 13, 30, 3);
        g.fillRect(x + 110, y + 6 + k * 13, 30, 3);
      }
      // عتبة الشباك
      g.fillStyle = '#bfb3a0';
      g.fillRect(x - 14, y + 124, 128, 10);
      // أصيص ورد على بعض الشبابيك
      if (r() > 0.6) {
        g.fillStyle = '#9a5a3a';
        g.fillRect(x + 10, y + 108, 80, 16);
        g.fillStyle = '#4f8a3c';
        for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(x + 16 + k * 11, y + 104, 8, 0, 6.3); g.fill(); }
        g.fillStyle = '#ff6f91';
        for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + 22 + k * 18, y + 100, 4, 0, 6.3); g.fill(); }
      }
    }
  });
  const emi = cv(W, H, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const isDoor = door && f === floors - 1 && c === Math.floor(cols / 2);
      if (isDoor || !lit[f * cols + c]) continue;
      const x = c * 256 + 78, y = f * 256 + 60;
      g.fillStyle = '#ffb35c';
      g.fillRect(x, y, 100, 120);
      g.fillStyle = '#000';
      g.fillRect(x + 47, y, 6, 120);
      g.fillRect(x, y + 56, 100, 6);
    }
  });
  return {map, emi};
};

const roofTex = () => cv(256, 256, (g) => {
  // قرميد
  g.fillStyle = '#a24a30';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) for (let x = -20; x < 276; x += 32) {
    const off = (y / 22) % 2 ? 16 : 0;
    const gr = g.createLinearGradient(0, y, 0, y + 22);
    gr.addColorStop(0, '#c4623f');
    gr.addColorStop(1, '#7e3220');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x + off + 16, y + 10, 15, 13, 0, 0, Math.PI);
    g.fill();
  }
});
const groundTex = () => cv(1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 512, 0, 512, 512, 512);
  gr.addColorStop(0, '#3c5236');
  gr.addColorStop(0.55, '#2c3d2e');
  gr.addColorStop(1, '#151d22');
  g.fillStyle = gr;
  g.fillRect(0, 0, 1024, 1024);
  const r = rng(5);
  for (let i = 0; i < 14000; i++) {
    const k = r();
    g.fillStyle = k > 0.7 ? `rgba(120,160,90,${0.08 + r() * 0.1})` : k > 0.4 ? `rgba(40,60,35,${0.1 + r() * 0.1})` : `rgba(150,130,90,${0.04 + r() * 0.06})`;
    g.fillRect(r() * 1024, r() * 1024, 1 + r() * 4, 2 + r() * 6);
  }
});
const roadTex = () => {
  const t = cv(128, 512, (g) => {
    g.fillStyle = '#2b2f36';
    g.fillRect(0, 0, 128, 512);
    const r = rng(9);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},255,${0.03 + r() * 0.04})`;
      g.fillRect(r() * 128, r() * 512, 2, 2);
    }
    g.fillStyle = '#d9d2bf';
    for (let y = 0; y < 512; y += 128) g.fillRect(60, y + 20, 8, 70);
    g.fillStyle = '#8f8a7e';
    g.fillRect(0, 0, 6, 512);
    g.fillRect(122, 0, 6, 512);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 10);
  return t;
};

/* سقف جملون (منشور مثلثي) */
const gableGeo = (w: number, d: number, h: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - 0.04, 0);
  s.lineTo(0, h);
  s.lineTo(w / 2 + 0.04, 0);
  s.lineTo(-w / 2 - 0.04, 0);
  const g = new THREE.ExtrudeGeometry(s, {depth: d + 0.08, bevelEnabled: false});
  g.translate(0, 0, -(d + 0.08) / 2);
  return g;
};

type HouseSpec = {x: number; z: number; w: number; d: number; floors: number; flat: boolean; ry: number; wall: string; seed: number; tank: boolean; solar: boolean; chimney: boolean; balcony: boolean};
const FLOOR_H = 0.34;

const House: React.FC<{h: HouseSpec; roof: THREE.Texture; wet: number}> = ({h, roof, wet}) => {
  const H = h.floors * FLOOR_H;
  const mats = useMemo(() => {
    const front = makeFacade(h.seed, h.wall, Math.max(2, Math.round(h.w / 0.24)), h.floors, true);
    const side = makeFacade(h.seed + 50, h.wall, Math.max(1, Math.round(h.d / 0.24)), h.floors, false);
    const m = (f: Facade) => new THREE.MeshStandardMaterial({map: f.map, emissiveMap: f.emi, emissive: new THREE.Color('#ffb35c'), emissiveIntensity: 1.6, roughness: 0.85});
    const top = new THREE.MeshStandardMaterial({color: '#bdb3a2', roughness: 0.9});
    return [m(side), m(side), top, top, m(front), m(front)];
  }, [h]);
  mats.forEach((m) => { m.roughness = lerp(0.85, 0.45, wet); });
  const gable = useMemo(() => gableGeo(h.w, h.d, h.w * 0.42), [h.w, h.d]);
  return (
    <group position={[h.x, GROUND, h.z]} rotation={[0, h.ry, 0]}>
      <mesh position={[0, H / 2, 0]} material={mats} castShadow receiveShadow>
        <boxGeometry args={[h.w, H, h.d]} />
      </mesh>
      {h.flat ? (
        <>
          {/* حافة السطح */}
          {[[0, h.d / 2], [0, -h.d / 2]].map(([x, z], i) => (
            <mesh key={i} position={[x, H + 0.03, z]} castShadow><boxGeometry args={[h.w + 0.02, 0.07, 0.025]} /><meshStandardMaterial color="#d8cdb9" roughness={0.9} /></mesh>
          ))}
          {[[h.w / 2, 0], [-h.w / 2, 0]].map(([x, z], i) => (
            <mesh key={i} position={[x, H + 0.03, z]} castShadow><boxGeometry args={[0.025, 0.07, h.d + 0.02]} /><meshStandardMaterial color="#d8cdb9" roughness={0.9} /></mesh>
          ))}
          {h.tank && (
            <group position={[h.w * 0.22, H, -h.d * 0.15]}>
              <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.16, 0.06, 0.16]} /><meshStandardMaterial color="#6a6e75" metalness={0.6} roughness={0.5} /></mesh>
              <mesh position={[0, 0.13, 0]} castShadow><cylinderGeometry args={[0.065, 0.065, 0.14, 20]} /><meshStandardMaterial color="#2f6fb0" roughness={0.35} /></mesh>
              <mesh position={[0, 0.205, 0]}><cylinderGeometry args={[0.05, 0.066, 0.02, 20]} /><meshStandardMaterial color="#2a5f98" roughness={0.35} /></mesh>
            </group>
          )}
          {h.solar && (
            <group position={[-h.w * 0.2, H + 0.08, h.d * 0.1]} rotation={[-0.6, 0, 0]}>
              <mesh castShadow><boxGeometry args={[0.24, 0.012, 0.14]} /><meshStandardMaterial color="#1b2a44" metalness={0.8} roughness={0.15} /></mesh>
              <mesh position={[0, 0.05, -0.08]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 0.24, 14]} /><meshStandardMaterial color="#cfd3d8" metalness={0.7} roughness={0.3} /></mesh>
            </group>
          )}
        </>
      ) : (
        <>
          <mesh geometry={gable} position={[0, H, 0]} castShadow>
            <meshStandardMaterial map={roof} roughness={lerp(0.7, 0.3, wet)} />
          </mesh>
          {h.chimney && (
            <mesh position={[h.w * 0.25, H + h.w * 0.32, -h.d * 0.2]} castShadow><boxGeometry args={[0.06, 0.2, 0.06]} /><meshStandardMaterial color="#8c7864" roughness={0.9} /></mesh>
          )}
        </>
      )}
      {h.balcony && h.floors > 1 && (
        <group position={[0, FLOOR_H + 0.02, h.d / 2 + 0.05]}>
          <mesh castShadow><boxGeometry args={[h.w * 0.5, 0.02, 0.1]} /><meshStandardMaterial color="#e8e0d2" roughness={0.8} /></mesh>
          <mesh position={[0, 0.05, 0.05]}><boxGeometry args={[h.w * 0.5, 0.08, 0.006]} /><meshStandardMaterial color="#2a2f36" metalness={0.6} roughness={0.4} /></mesh>
        </group>
      )}
      {/* درجة الباب */}
      <mesh position={[0, 0.01, h.d / 2 + 0.03]}><boxGeometry args={[0.16, 0.02, 0.06]} /><meshStandardMaterial color="#b9ae9c" roughness={0.9} /></mesh>
    </group>
  );
};

const Tree: React.FC<{x: number; z: number; s: number; seed: number; t: number}> = ({x, z, s, seed, t}) => {
  const r = rng(seed);
  const blobs = Array.from({length: 4}, () => [(r() - 0.5) * 0.18, 0.32 + r() * 0.18, (r() - 0.5) * 0.18, 0.12 + r() * 0.06] as const);
  const green = ['#3f7a3a', '#4a8a40', '#356b35'][seed % 3];
  const sway = 0.03 * Math.sin(t * 1.3 + seed);
  return (
    <group position={[x, GROUND, z]} scale={s} rotation={[0, 0, sway]}>
      <mesh position={[0, 0.16, 0]} castShadow><cylinderGeometry args={[0.025, 0.035, 0.32, 8]} /><meshStandardMaterial color="#5a3d26" roughness={0.9} /></mesh>
      {blobs.map(([bx, by, bz, br], i) => (
        <mesh key={i} position={[bx, by, bz]} castShadow><icosahedronGeometry args={[br, 1]} /><meshStandardMaterial color={green} roughness={0.8} flatShading /></mesh>
      ))}
    </group>
  );
};

const Lamp: React.FC<{x: number; z: number; side: 1 | -1}> = ({x, z, side}) => (
  <group position={[x, GROUND, z]}>
    <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.01, 0.014, 0.6, 8]} /><meshStandardMaterial color="#2a2f36" metalness={0.6} roughness={0.4} /></mesh>
    <mesh position={[-side * 0.06, 0.6, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.008, 0.008, 0.12, 6]} /><meshStandardMaterial color="#2a2f36" /></mesh>
    <mesh position={[-side * 0.12, 0.585, 0]}><sphereGeometry args={[0.022, 10, 8]} /><meshBasicMaterial color="#fff1c9" toneMapped={false} /></mesh>
    <sprite position={[-side * 0.12, 0.585, 0]} scale={[0.5, 0.5, 1]}>
      <spriteMaterial map={softTex()} color="#ffcf8a" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </sprite>
    {/* بقعة الضو عالأرض */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-side * 0.12, 0.004, 0]}>
      <circleGeometry args={[0.35, 24]} />
      <meshBasicMaterial map={softTex()} color="#ffb35c" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  </group>
);

const SPEC = (() => {
  const r = rng(77);
  const list: HouseSpec[] = [];
  const mk = (x: number, z: number, ry: number, near: boolean) => {
    const flat = r() > 0.5;
    list.push({x, z, ry, flat, w: near ? 0.5 + r() * 0.25 : 0.4 + r() * 0.3, d: 0.42 + r() * 0.2, floors: flat ? 2 + Math.floor(r() * 2) : 1 + Math.floor(r() * 2),
      wall: PALETTE[Math.floor(r() * PALETTE.length)], seed: Math.floor(r() * 1000), tank: r() > 0.25, solar: r() > 0.45, chimney: r() > 0.5, balcony: r() > 0.5});
  };
  // صفين على جنبين الشارع (الشارع ماشي على z باتجاه الغيمة)
  for (let z = 9.4; z > -8; z -= 0.85 + r() * 0.3) {
    mk(-1.05 - r() * 0.2, z, Math.PI / 2, z > 4);
    mk(1.05 + r() * 0.2, z + 0.3, -Math.PI / 2, z > 4);
  }
  // صف تاني ورا
  for (let z = 8; z > -8; z -= 1.1 + r() * 0.4) {
    mk(-2.3 - r() * 0.4, z, Math.PI / 2 + (r() - 0.5) * 0.3, false);
    mk(2.4 + r() * 0.4, z, -Math.PI / 2 + (r() - 0.5) * 0.3, false);
  }
  // بيوت بعيدة متفرقة
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 5 + r() * 9;
    mk(Math.cos(a) * d * 1.3, Math.sin(a) * d - 3, r() * 3, false);
  }
  return list;
})();
const TREES = (() => {
  const r = rng(41);
  const list: {x: number; z: number; s: number}[] = [];
  for (let z = 9; z > -8; z -= 0.7 + r() * 0.6) {
    if (r() > 0.35) list.push({x: -0.62 - r() * 0.06, z, s: 0.9 + r() * 0.5});
    if (r() > 0.35) list.push({x: 0.62 + r() * 0.06, z: z + 0.35, s: 0.9 + r() * 0.5});
  }
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, d = 3.4 + r() * 10;
    list.push({x: Math.cos(a) * d * 1.3, z: Math.sin(a) * d - 2, s: 1 + r() * 0.8});
  }
  return list;
})();

export const Town: React.FC<{wet: number; t: number}> = ({wet, t}) => {
  const ground = useMemo(groundTex, []);
  const road = useMemo(roadTex, []);
  const roof = useMemo(roofTex, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND, 0]} receiveShadow>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial map={ground} roughness={lerp(0.95, 0.4, wet)} metalness={lerp(0, 0.15, wet)} />
      </mesh>
      {/* الشارع والرصيف */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND + 0.005, 1]} receiveShadow>
        <planeGeometry args={[0.9, 22]} />
        <meshStandardMaterial map={road} roughness={lerp(0.8, 0.12, wet)} metalness={lerp(0, 0.4, wet)} />
      </mesh>
      {[-0.56, 0.56].map((x) => (
        <mesh key={x} position={[x, GROUND + 0.015, 1]} receiveShadow><boxGeometry args={[0.22, 0.03, 22]} /><meshStandardMaterial color="#9a958a" roughness={0.9} /></mesh>
      ))}
      {SPEC.map((h, i) => <House key={i} h={h} roof={roof} wet={wet} />)}
      {TREES.map((tr, i) => <Tree key={i} x={tr.x} z={tr.z} s={tr.s} seed={i} t={t} />)}
      {[9.0, 6.8, 4.6, 2.4, 0.2, -2.0].map((z, i) => <Lamp key={i} x={i % 2 ? 0.5 : -0.5} z={z} side={i % 2 ? 1 : -1} />)}
    </group>
  );
};
