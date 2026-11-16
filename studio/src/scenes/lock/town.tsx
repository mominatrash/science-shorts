import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {BRAND, clamp, rng} from '../../lib/anim';
import {DOOR, sidingTex} from './parts';

/*
 * الحي — نفس الوحدة (ملّيمتر). بيتنا عند (0,0) والباب على وجهه.
 * كل بيت: أصله عند منتصف الواجهة على الأرض، والواجهة لـ +z.
 */
export const GY = DOOR.y0; // الأرض
export const HW = 9000, HD = 8000, HH = 3100, RH = 2600;
export const SX = 16000, SZ = 24000;
export const NI = 45; // i,j ∈ [-NI, NI-1]
export const OX = (DOOR.x0 + DOOR.x1) / 2; // بيتنا: الباب بالنص
export const OZ = -55; // وجه الحيط

export type House = {i: number; j: number; x: number; z: number; body: THREE.Color; roof: THREE.Color; lit: number[]; tree: [number, number, number][]; idx: number};

export const TOWN = (() => {
  let cached: House[] | null = null;
  return () => {
    if (cached) return cached;
    const r = rng(77);
    const bodies = ['#8d929c', '#a49b8b', '#7f8c92', '#9b8b7d', '#727e8b', '#b0a796', '#8e8579'];
    const roofs = ['#3a3f48', '#5b3d33', '#2e3946', '#4a4440', '#40352f'];
    const out: House[] = [];
    for (let i = -NI; i < NI; i++) for (let j = -NI; j < NI; j++) {
      if (i === 0 && j === 0) continue;
      const jx = (r() - 0.5) * 1800, jz = (r() - 0.5) * 1200;
      out.push({
        i, j, x: OX + i * SX + jx, z: OZ + j * SZ + jz,
        body: new THREE.Color(bodies[Math.floor(r() * bodies.length)]).multiplyScalar(0.85 + r() * 0.3),
        roof: new THREE.Color(roofs[Math.floor(r() * roofs.length)]),
        lit: [0, 1, 2, 3].map(() => (r() < 0.62 ? 0.55 + r() * 0.6 : 0)),
        tree: [0, 1].map(() => [(r() < 0.5 ? -1 : 1) * (5600 + r() * 1400), 3500 + r() * 2500, 0.8 + r() * 0.6] as [number, number, number]),
        idx: out.length,
      });
    }
    cached = out;
    return out;
  };
})();
/** مكان باب البيت (لنقطة وصول المفتاح) */
export const doorPos = (h: House) => new THREE.Vector3(h.x, GY + 1050, h.z + 80);

/* ---------- هندسات ---------- */
const roofGeo = () => {
  const s = new THREE.Shape();
  const w = HW / 2 + 450;
  s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(0, RH); s.lineTo(-w, 0);
  const g = new THREE.ExtrudeGeometry(s, {depth: HD + 900, bevelEnabled: false});
  g.translate(0, 0, -(HD + 900) + 450);
  return g;
};
const windowsGeo = () => {
  // 4 شبابيك واجهة: اثنين يمين الباب واثنين يسار (فوق وتحت مش بيت دورين، فصفّ واحد عريض)
  const geos: THREE.BufferGeometry[] = [];
  [-3000, -1700, 1700, 3000].forEach((x) => {
    const p = new THREE.PlaneGeometry(1000, 1300);
    p.translate(x, 1700, 30);
    geos.push(p);
  });
  return mergeGeos(geos);
};
const mergeGeos = (gs: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  let off = 0;
  gs.forEach((g) => {
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array;
    pos.push(...p); nor.push(...n); uv.push(...u);
    (g.index ? Array.from(g.index.array) : Array.from({length: p.length / 3}, (_, k) => k)).forEach((k) => idx.push(k + off));
    off += p.length / 3;
  });
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
};

const tmp = {M: new THREE.Matrix4(), P: new THREE.Vector3(), Q: new THREE.Quaternion(), S: new THREE.Vector3(), C: new THREE.Color()};
const setInst = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
  tmp.P.set(x, y, z); tmp.S.set(sx, sy, sz); tmp.Q.identity();
  tmp.M.compose(tmp.P, tmp.Q, tmp.S);
  m.setMatrixAt(i, tmp.M);
};

/** الحي كامل (بدون بيتنا). keyAt[idx] = وقت وصول مفتاح للبيت (Infinity = ما وصل) */
export const Town: React.FC<{t: number; keyAt: Float32Array; twin: Set<number>; twinOn: number; doorsOpen: number}> = ({t, keyAt, twin, twinOn, doorsOpen}) => {
  const H = TOWN();
  const n = H.length;
  const geo = useMemo(() => ({roof: roofGeo(), win: windowsGeo(), box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 10, 8), cone: new THREE.ConeGeometry(1, 1, 8)}), []);
  const siding = useMemo(() => {
    const tx = sidingTex().clone(); tx.repeat.set(3, 2); tx.needsUpdate = true;
    return tx;
  }, []);
  const refs = {
    body: useRef<THREE.InstancedMesh>(null), roof: useRef<THREE.InstancedMesh>(null), win: useRef<THREE.InstancedMesh>(null),
    door: useRef<THREE.InstancedMesh>(null), porch: useRef<THREE.InstancedMesh>(null), chim: useRef<THREE.InstancedMesh>(null),
    trunk: useRef<THREE.InstancedMesh>(null), crown: useRef<THREE.InstancedMesh>(null),
  };
  // الثابت: مرة وحدة
  useLayoutEffect(() => {
    const b = refs.body.current!, rf = refs.roof.current!, w = refs.win.current!, d = refs.door.current!, ch = refs.chim.current!, tr = refs.trunk.current!, cr = refs.crown.current!;
    H.forEach((h, k) => {
      setInst(b, k, h.x, GY + HH / 2, h.z - HD / 2, HW, HH, HD); b.setColorAt(k, h.body);
      setInst(rf, k, h.x, GY + HH, h.z, 1, 1, 1); rf.setColorAt(k, h.roof);
      setInst(w, k, h.x, GY, h.z, 1, 1, 1);
      setInst(d, k, h.x, GY + 1025, h.z + 25, 920, 2050, 40);
      setInst(ch, k, h.x + 2200, GY + HH + 1900, h.z - 3200, 700, 1800, 700);
      h.tree.forEach(([tx, tz, s], q) => {
        setInst(tr, k * 2 + q, h.x + tx, GY + 900 * s, h.z + tz, 180 * s, 1800 * s, 180 * s);
        setInst(cr, k * 2 + q, h.x + tx, GY + 2600 * s, h.z + tz, 1500 * s, 2600 * s, 1500 * s);
      });
    });
    [b, rf, w, d, ch, tr, cr].forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); });
    // ألوان الشبابيك: مضوي/مطفي
    H.forEach((h, k) => {
      const v = h.lit[0];
      w.setColorAt(k, v > 0 ? tmp.C.set('#ffb15e').multiplyScalar(v * 1.3) : tmp.C.set('#141b27'));
    });
    if (w.instanceColor) w.instanceColor.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // المتغيّر: ضو الباب (ذهبي لما يوصل المفتاح) وأبواب البيوت التوأم
  useLayoutEffect(() => {
    const p = refs.porch.current!, d = refs.door.current!;
    const gold = new THREE.Color(BRAND.orange), warm = new THREE.Color('#ffcf8a'), wood = new THREE.Color('#5a3828');
    H.forEach((h, k) => {
      const a = keyAt[k];
      const got = Number.isFinite(a) ? clamp((t - a) / 0.35) : 0;
      const tw = twin.has(k) ? twinOn : 0;
      const s = 160 + 260 * got * (1 - 0.6 * clamp((t - a - 0.6) / 1.2)) + 500 * tw;
      setInst(p, k, h.x + 700, GY + 2300, h.z + 160, s, s, s);
      tmp.C.copy(warm).multiplyScalar(0.7).lerp(gold, got * 0.9);
      tmp.C.multiplyScalar(1 + 2.5 * got * (1 - 0.6 * clamp((t - a - 0.6) / 1.2)) + 5 * tw);
      p.setColorAt(k, tmp.C);
      // الباب: بيضوي دافي (كأنه انفتح) للبيوت التوأم
      d.setColorAt(k, tmp.C.copy(wood).lerp(new THREE.Color('#ffc27a').multiplyScalar(3), tw * doorsOpen));
    });
    p.instanceMatrix.needsUpdate = true;
    if (p.instanceColor) p.instanceColor.needsUpdate = true;
    if (d.instanceColor) d.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={refs.body} args={[geo.box, undefined, n]}>
        <meshStandardMaterial map={siding} roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={refs.roof} args={[geo.roof, undefined, n]}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={refs.win} args={[geo.win, undefined, n]}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={refs.door} args={[geo.box, undefined, n]}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={refs.porch} args={[geo.sph, undefined, n]}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={refs.chim} args={[geo.box, undefined, n]}>
        <meshStandardMaterial color="#5b4d46" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={refs.trunk} args={[geo.box, undefined, n * 2]}>
        <meshStandardMaterial color="#3a2b22" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={refs.crown} args={[geo.sph, undefined, n * 2]}>
        <meshStandardMaterial color="#1f3a2c" roughness={0.9} />
      </instancedMesh>
      <Ground />
      <StreetLights />
    </group>
  );
};

/** الأرض + الشوارع */
const Ground: React.FC = () => {
  const span = SX * NI * 2 + 400000;
  const roads = useMemo(() => {
    const zs: number[] = [];
    for (let j = -NI; j <= NI; j++) zs.push(OZ + j * SZ + 11500);
    const xs: number[] = [];
    for (let i = -NI; i <= NI; i += 5) xs.push(OX + i * SX + SX / 2);
    return {zs, xs};
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GY - 2, 0]} receiveShadow>
        <planeGeometry args={[span, span]} />
        <meshStandardMaterial color="#1b2a25" roughness={0.95} />
      </mesh>
      {roads.zs.map((z) => (
        <mesh key={'z' + z} rotation={[-Math.PI / 2, 0, 0]} position={[0, GY + 2, z]} receiveShadow>
          <planeGeometry args={[span, 7000]} />
          <meshStandardMaterial color="#23272e" roughness={0.85} />
        </mesh>
      ))}
      {roads.xs.map((x) => (
        <mesh key={'x' + x} rotation={[-Math.PI / 2, 0, 0]} position={[x, GY + 3, 0]} receiveShadow>
          <planeGeometry args={[6000, span]} />
          <meshStandardMaterial color="#23272e" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
};

/** أعمدة ضو بالشوارع: رأس مضوي + بقعة ضو على الأرض */
const StreetLights: React.FC = () => {
  const pole = useRef<THREE.InstancedMesh>(null), head = useRef<THREE.InstancedMesh>(null), pool = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(() => {
    const a: [number, number][] = [];
    for (let j = -NI; j <= NI; j++) for (let i = -NI; i < NI; i += 2) a.push([OX + i * SX + SX / 2, OZ + j * SZ + 7600]);
    return a;
  }, []);
  const poolTex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,190,120,0.55)'); gr.addColorStop(0.5, 'rgba(255,170,90,0.18)'); gr.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  useLayoutEffect(() => {
    pts.forEach(([x, z], k) => {
      setInst(pole.current!, k, x, GY + 2600, z, 140, 5200, 140);
      setInst(head.current!, k, x, GY + 5250, z, 260, 180, 260);
      tmp.P.set(x, GY + 6, z); tmp.S.set(9000, 9000, 1); tmp.Q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
      tmp.M.compose(tmp.P, tmp.Q, tmp.S); pool.current!.setMatrixAt(k, tmp.M);
    });
    [pole, head, pool].forEach((r) => { r.current!.instanceMatrix.needsUpdate = true; r.current!.computeBoundingSphere(); });
  }, [pts]);
  return (
    <group>
      <instancedMesh ref={pole} args={[undefined, undefined, pts.length]}>
        <cylinderGeometry args={[0.5, 0.6, 1, 8]} />
        <meshStandardMaterial color="#2d333c" metalness={0.6} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={head} args={[undefined, undefined, pts.length]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color={new THREE.Color('#ffd6a0').multiplyScalar(3)} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={pool} args={[undefined, undefined, pts.length]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={poolTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </instancedMesh>
    </group>
  );
};

/** بيتنا: نفس شكل بيوت الحي بس بفتحة للباب الحقيقي */
export const HeroHouse: React.FC<{interior: number}> = ({interior}) => {
  const siding = useMemo(() => {
    const tx = sidingTex().clone(); tx.repeat.set(3, 2); tx.needsUpdate = true;
    return new THREE.MeshStandardMaterial({map: tx, roughness: 0.85, color: '#a49b8b'});
  }, []);
  const roof = useMemo(() => roofGeo(), []);
  const trim = useMemo(() => new THREE.MeshStandardMaterial({color: '#b9b1a4', roughness: 0.6}), []);
  const {x0, x1, y1} = DOOR;
  const fx = OX; // منتصف الواجهة
  const left = x0 - 100, right = x1 + 100, top = y1 + 100;
  const hl = fx - HW / 2, hr = fx + HW / 2;
  return (
    <group>
      {/* الواجهة حوالين فتحة الباب */}
      <mesh position={[(hl + left) / 2, GY + HH / 2, OZ - 100]} material={siding} castShadow receiveShadow><boxGeometry args={[left - hl, HH, 200]} /></mesh>
      <mesh position={[(right + hr) / 2, GY + HH / 2, OZ - 100]} material={siding} castShadow receiveShadow><boxGeometry args={[hr - right, HH, 200]} /></mesh>
      <mesh position={[(left + right) / 2, (top + GY + HH) / 2, OZ - 100]} material={siding} castShadow receiveShadow><boxGeometry args={[right - left, GY + HH - top, 200]} /></mesh>
      {/* باقي البيت */}
      <mesh position={[fx, GY + HH / 2, OZ - 1400 - (HD - 1400) / 2]} material={siding} castShadow receiveShadow><boxGeometry args={[HW, HH, HD - 1400]} /></mesh>
      {/* ممر جوا: حيطان جانبية وسقف وأرض خشب */}
      <mesh position={[left - 40, GY + HH / 2, OZ - 750]}><boxGeometry args={[80, HH, 1300]} /><meshStandardMaterial color="#8c7660" roughness={0.85} /></mesh>
      <mesh position={[right + 40, GY + HH / 2, OZ - 750]}><boxGeometry args={[80, HH, 1300]} /><meshStandardMaterial color="#8c7660" roughness={0.85} /></mesh>
      <mesh position={[(left + right) / 2, GY + 2, OZ - 750]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[right - left, 1300]} /><meshStandardMaterial color="#6b4a33" roughness={0.6} /></mesh>
      <mesh geometry={roof} position={[fx, GY + HH, OZ]} castShadow><meshStandardMaterial color="#4a4440" roughness={0.8} /></mesh>
      {/* إطار الباب */}
      {[[x0 - 50, (GY + y1) / 2, 100, y1 - GY + 100], [x1 + 50, (GY + y1) / 2, 100, y1 - GY + 100], [(x0 + x1) / 2, y1 + 50, x1 - x0 + 200, 100]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, OZ + 40]} material={trim} castShadow receiveShadow><boxGeometry args={[w, h, 110]} /></mesh>
      ))}
      {/* شبابيك الواجهة (مضوية) */}
      {[-3000, -1700, 1700, 3000].map((x) => (
        <group key={x} position={[fx + x, GY + 1700, OZ + 20]}>
          <mesh><planeGeometry args={[1000, 1300]} /><meshBasicMaterial color={new THREE.Color('#ffb15e').multiplyScalar(1.1)} toneMapped={false} /></mesh>
          <mesh position={[0, 0, 10]}><boxGeometry args={[1080, 70, 30]} /><meshStandardMaterial color="#e9e4da" /></mesh>
          <mesh position={[0, 0, 10]}><boxGeometry args={[70, 1380, 30]} /><meshStandardMaterial color="#e9e4da" /></mesh>
        </group>
      ))}
      {/* جوا البيت (ضو دافي ورا الباب) */}
      <mesh position={[(x0 + x1) / 2, (GY + y1) / 2, OZ - 1390]}>
        <planeGeometry args={[3000, 3000]} />
        <meshBasicMaterial color={new THREE.Color('#ffb46e').multiplyScalar(0.22 + interior * 0.28)} toneMapped={false} />
      </mesh>
      {/* عتبة ودرجة */}
      <mesh position={[(x0 + x1) / 2, GY - 60, 500]} receiveShadow castShadow><boxGeometry args={[2400, 120, 1000]} /><meshStandardMaterial color="#77716a" roughness={0.9} /></mesh>
      {/* ضو المدخل */}
      <group position={[x1 + 420, 900, OZ + 90]}>
        <mesh><boxGeometry args={[160, 260, 120]} /><meshStandardMaterial color="#1d2128" metalness={0.6} roughness={0.4} /></mesh>
        <mesh position={[0, -20, 62]}><planeGeometry args={[110, 190]} /><meshBasicMaterial color={new THREE.Color('#ffd49a').multiplyScalar(3)} toneMapped={false} /></mesh>
      </group>
    </group>
  );
};

/** نجوم بعيدة */
export const Stars: React.FC<{op: number}> = ({op}) => {
  const geo = useMemo(() => {
    const r = rng(3);
    const p: number[] = [];
    for (let k = 0; k < 900; k++) {
      const a = r() * Math.PI * 2, e = 0.08 + r() * 0.9;
      const R = 4.0e6;
      p.push(R * Math.cos(e) * Math.sin(a), R * Math.sin(e), R * Math.cos(e) * Math.cos(a) - 1e6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  if (op < 0.01) return null;
  return (
    <points geometry={geo}>
      <pointsMaterial color="#cfe2ff" size={2.2} sizeAttenuation={false} transparent opacity={op} depthWrite={false} fog={false} toneMapped={false} />
    </points>
  );
};
