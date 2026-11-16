import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBox} from '@react-three/drei';
import {clamp, lerp, rng} from '../../lib/anim';
import {cloudPuff, glow} from '../../three/textures';
import {useFontReady} from '../chatgpt/parts';

/*
 * حلقة طن التبريد — الوحدات بالمتر تقريباً.
 * القطع: مكيف سبليت، ثقل "1 طن"، قوالب ثلج، غرفة حديثة، غرفة قديمة، بحيرة، مخزن ثلج، جهاز تبريد قديم.
 */

const frac = (x: number) => ((x % 1) + 1) % 1;
const mk = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
};
const toTex = (c: HTMLCanvasElement, rep?: [number, number], srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
};
const once = <T,>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };

/* ================= textures ================= */

/** ثلج: شقوق بيضا وفقاعات صغيرة */
export const iceTex = once(() => {
  const S = 512, [c, g] = mk(S, S), r = rng(77);
  const gr = g.createLinearGradient(0, 0, 0, S);
  gr.addColorStop(0, '#f4fbff'); gr.addColorStop(1, '#cfeaff');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.22})`;
    g.lineWidth = 0.4 + r() * 0.9;
    g.beginPath();
    let x = r() * S, y = r() * S;
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 34; y += (r() - 0.5) * 34; g.lineTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.4})`;
    g.beginPath(); g.arc(r() * S, r() * S, 0.4 + r() * 1.4, 0, 6.28); g.fill();
  }
  return toTex(c);
});

/** ألواح خشب (عمودي) */
const plankTex = (seed: number, base: string, n = 8, rep: [number, number] = [1, 1]) => {
  const S = 1024, [c, g] = mk(S, S), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const pw = S / n;
  for (let p = 0; p < n; p++) {
    const x0 = p * pw;
    const tone = (r() - 0.5) * 34;
    g.fillStyle = `rgba(${tone > 0 ? '255,220,180' : '20,10,5'},${Math.abs(tone) / 260})`;
    g.fillRect(x0, 0, pw, S);
    for (let i = 0; i < 46; i++) {
      const xx = x0 + r() * pw;
      g.strokeStyle = `rgba(${r() < 0.5 ? '30,16,8' : '150,105,70'},${0.06 + r() * 0.12})`;
      g.lineWidth = 0.8 + r() * 2.6;
      g.beginPath(); g.moveTo(xx, 0);
      for (let y = 0; y <= S; y += 64) g.lineTo(xx + Math.sin(y * 0.012 + i) * 3 + (r() - 0.5) * 2, y);
      g.stroke();
    }
    g.fillStyle = 'rgba(8,4,2,0.75)'; g.fillRect(x0, 0, 3, S);
    // عقد الخشب
    for (let k = 0; k < 2; k++) {
      const kx = x0 + pw * (0.25 + r() * 0.5), ky = r() * S;
      const kg = g.createRadialGradient(kx, ky, 0, kx, ky, 14 + r() * 10);
      kg.addColorStop(0, 'rgba(40,20,8,0.55)'); kg.addColorStop(1, 'rgba(40,20,8,0)');
      g.fillStyle = kg; g.beginPath(); g.ellipse(kx, ky, 10, 26, 0, 0, 6.28); g.fill();
    }
    // مسامير
    [40, S - 40].forEach((ny) => { g.fillStyle = 'rgba(20,20,22,0.8)'; g.beginPath(); g.arc(x0 + pw / 2, ny, 4, 0, 6.28); g.fill(); });
  }
  return toTex(c, rep);
};
export const oldWallTex = once(() => plankTex(11, '#6a4a33', 7, [3, 1]));
export const oldFloorTex = once(() => plankTex(12, '#4d3424', 9, [3, 3]));
export const barnTex = once(() => plankTex(13, '#3d2c22', 8, [6, 1.5]));
export const modernFloorTex = once(() => plankTex(14, '#3b2e27', 10, [4, 4]));

/** جدار حديث: جبس ناعم */
export const plasterTex = once(() => {
  const S = 512, [c, g] = mk(S, S), r = rng(15);
  g.fillStyle = '#8a97a8'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) {
    const v = r() < 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${0.02 + r() * 0.03})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
  }
  return toTex(c, [4, 4]);
});

/** ثلج بحيرة: أبيض مزرق مع شقوق وثلج ناعم */
export const lakeTex = once(() => {
  const S = 1024, [c, g] = mk(S, S), r = rng(21);
  g.fillStyle = '#c9dcef'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) {
    const x = r() * S, y = r() * S, rad = 30 + r() * 140;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const w = r() < 0.6;
    gr.addColorStop(0, w ? 'rgba(255,255,255,0.5)' : 'rgba(120,160,200,0.25)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 6.28); g.fill();
  }
  for (let i = 0; i < 50; i++) {
    g.strokeStyle = `rgba(80,120,160,${0.12 + r() * 0.2})`;
    g.lineWidth = 0.8 + r() * 1.5;
    g.beginPath();
    let x = r() * S, y = r() * S; g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 160; y += (r() - 0.5) * 160; g.lineTo(x, y); }
    g.stroke();
  }
  return toTex(c, [6, 6]);
});

/** نشارة خشب */
export const sawdustTex = once(() => {
  const S = 256, [c, g] = mk(S, S), r = rng(31);
  g.fillStyle = '#9a7650'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(220,180,120,${0.3 + r() * 0.4})` : `rgba(70,45,25,${0.2 + r() * 0.4})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 1.5);
  }
  return toTex(c, [2, 2]);
});

/** أرض اسمنت */
export const concreteTex = once(() => {
  const S = 512, [c, g] = mk(S, S), r = rng(41);
  g.fillStyle = '#3c4552'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 120; i++) {
    const x = r() * S, y = r() * S, rad = 20 + r() * 80;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},0.08)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 6.28); g.fill();
  }
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * S, r() * S, 1, 1); }
  return toTex(c, [6, 6]);
});

/** تدرّج للشعاع (من الضو للعتمة) */
export const beamTex = once(() => {
  const [c, g] = mk(64, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, 'rgba(255,236,200,0.9)'); gr.addColorStop(0.6, 'rgba(255,220,170,0.35)'); gr.addColorStop(1, 'rgba(255,220,170,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const gx = g.createLinearGradient(0, 0, 64, 0);
  gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.25, 'rgba(0,0,0,0)'); gx.addColorStop(0.75, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
  return toTex(c);
});

export const heatGlow = once(() => glow('#fff1c9', '#ff7a2a'));
export const coldGlow = once(() => glow('#f2fbff', '#5ad1ff'));
export const softGlow = once(() => glow('#ffffff', '#cfe6ff'));
export const puffTex = once(() => cloudPuff(3));
const add = THREE.AdditiveBlending;

/** texture من canvas مع خط Cairo جاهز */
export const useCanvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ok = useFontReady(900);
  return useMemo(() => {
    const [c, g] = mk(w, h);
    draw(g);
    return toTex(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok, w, h, ...deps]);
};

/* ================= الثلج ================= */

export const IceMat: React.FC<{hero?: boolean; frost?: number; op?: number; glowK?: number}> = ({hero, frost = 0, op = 1, glowK = 0}) => {
  const map = iceTex();
  return hero ? (
    <meshPhysicalMaterial color="#e6f5ff" map={map} transmission={0.72} thickness={0.5} roughness={0.14 + frost * 0.3} ior={1.31} clearcoat={1} clearcoatRoughness={0.06}
      attenuationColor="#cdeeff" attenuationDistance={4} envMapIntensity={2.2} transparent={op < 1} opacity={op} emissive="#bfe9ff" emissiveIntensity={0.07 + glowK} />
  ) : (
    <meshPhysicalMaterial color="#d6f0ff" map={map} roughness={0.22 + frost * 0.35} clearcoat={1} clearcoatRoughness={0.1} transparent opacity={0.9 * op}
      emissive="#5aa8d6" emissiveIntensity={0.14 + glowK} envMapIntensity={2.0} />
  );
};

export const IceBlock: React.FC<{size: [number, number, number]; hero?: boolean; frost?: number; op?: number; glowK?: number; cast?: boolean}> = ({size, hero, frost, op = 1, glowK, cast = true}) => (
  <group>
    <RoundedBox args={size} radius={Math.min(...size) * 0.08} smoothness={3} castShadow={cast} receiveShadow>
      <IceMat hero={hero} frost={frost} op={op} glowK={glowK} />
    </RoundedBox>
    {/* قلب أبيض غايم (متل قوالب الثلج الحقيقية) */}
    <mesh scale={[size[0] * 0.55, size[1] * 0.6, size[2] * 0.55]}>
      <sphereGeometry args={[0.5, 20, 14]} />
      <meshStandardMaterial color="#ffffff" map={iceTex()} transparent opacity={(hero ? 0.32 : 0.18) * op} roughness={0.8} emissive="#dff4ff" emissiveIntensity={0.12} depthWrite={false} />
    </mesh>
  </group>
);

/** بركة موية تحت الثلج */
export const Puddle: React.FC<{r: number; op?: number; y?: number}> = ({r, op = 0.85, y = 0.003}) => (
  r > 0.01 ? (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} scale={[r, r * 0.8, 1]} receiveShadow>
      <circleGeometry args={[1, 48]} />
      <meshPhysicalMaterial color="#5f86a8" roughness={0.04} metalness={0.1} clearcoat={1} transparent opacity={op} envMapIntensity={2.2} />
    </mesh>
  ) : null
);

/** نقط بتنزل من حواف القالب */
export const Drips: React.FC<{t: number; pts: [number, number, number][]; fall: number; op: number; rate?: number}> = ({t, pts, fall, op, rate = 1.3}) => (
  <>
    {op > 0.01 && pts.map((p, i) => {
      const u = frac(t * rate + i * 0.37);
      const y = p[1] - fall * u * u;
      const s = 0.009 * (u < 0.15 ? u / 0.15 : 1);
      return (
        <mesh key={i} position={[p[0], y, p[2]]} scale={[s, s * 1.4, s]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshPhysicalMaterial color="#dff2ff" roughness={0.02} clearcoat={1} transparent opacity={op * 0.55 * (1 - u * 0.4)} envMapIntensity={2} />
        </mesh>
      );
    })}
  </>
);

/* ================= جزيئات ================= */

type V3 = [number, number, number];

/**
 * حرارة (برتقالي) أو برودة (سماوي): ذرات مضوية بتمشي من منطقة (from ± spread) لنقطة (to)،
 * بدوّامة خفيفة وذيل قصير.
 */
export const Flow: React.FC<{t: number; from: V3; spread: V3; to: V3; op: number; n?: number; seed?: number; rate?: number; size?: number; swirl?: number; cold?: boolean; tail?: number; shrink?: boolean}> = ({t, from, spread, to, op, n = 60, seed = 1, rate = 0.45, size = 0.09, swirl = 0.4, cold, tail = 3, shrink = true}) => {
  const tex = cold ? coldGlow() : heatGlow();
  const ps = useMemo(() => {
    const q = rng(seed);
    return Array.from({length: n}, () => ({
      s: [from[0] + (q() - 0.5) * spread[0], from[1] + (q() - 0.5) * spread[1], from[2] + (q() - 0.5) * spread[2]] as V3,
      ph: q(), k: 0.75 + q() * 0.5, a: q() * 6.28, sz: 0.6 + q() * 0.8,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, seed, from.join(), spread.join()]);
  if (op < 0.01) return null;
  const at = (p: (typeof ps)[number], u: number): V3 => {
    const e = u * u * (3 - 2 * u);
    const sw = Math.sin(u * Math.PI) * swirl;
    return [lerp(p.s[0], to[0], e) + sw * Math.cos(p.a + u * 7), lerp(p.s[1], to[1], e) + sw * Math.sin(p.a + u * 7) * 0.6, lerp(p.s[2], to[2], e) + sw * Math.sin(p.a + u * 5)];
  };
  return (
    <>
      {ps.map((p, i) => {
        const u = frac(t * rate * p.k + p.ph);
        const fade = Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.12);
        return Array.from({length: tail + 1}, (_, j) => {
          const uu = u - j * 0.014;
          if (uu < 0) return null;
          const pos = at(p, uu);
          const sc = size * p.sz * (shrink ? lerp(1, 0.45, uu) : 1) * (1 - j / (tail + 1.5));
          return (
            <sprite key={i * 10 + j} position={pos} scale={[sc, sc, 1]}>
              <spriteMaterial map={tex} transparent opacity={op * fade * (j === 0 ? 1 : 0.45 / j)} depthWrite={false} blending={add} toneMapped={false} />
            </sprite>
          );
        });
      })}
    </>
  );
};

/** خيط هوا ناعم: شفاف بالطرفين وعالجوانب */
export const airTex = once(() => {
  const [c, g] = mk(32, 256);
  const img = g.createImageData(32, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 32; x++) {
    const v = y / 255, h = (x - 15.5) / 16;
    const a = Math.sin(Math.PI * v) ** 1.4 * Math.exp(-h * h * 4.5);
    const i = (y * 32 + x) * 4;
    img.data[i] = 205; img.data[i + 1] = 238; img.data[i + 2] = 255; img.data[i + 3] = Math.round(255 * a);
  }
  g.putImageData(img, 0, 0);
  return toTex(c);
});

/** هوا بارد طالع من ريشة المكيف: خيوط شفافة رفيعة بتنزل وبتلف لقدّام (مش نقط) */
export const ColdAir: React.FC<{t: number; origin: V3; width: number; op: number; n?: number; period?: number; dir?: V3}> = ({t, origin, width, op, n = 12, period = 1.6, dir = [0, -0.4, 1.7]}) => {
  const tex = airTex();
  const ps = useMemo(() => {
    const q = rng(9);
    return Array.from({length: n}, () => ({x: (q() - 0.5) * width, ph: q(), k: 0.85 + q() * 0.3, s: 0.7 + q() * 0.6, w: q() * 6.28}));
  }, [n, width]);
  if (op < 0.01) return null;
  return (
    <>
      {ps.map((p, i) => {
        const u = frac((t / period) * p.k + p.ph);
        const o = op * Math.sin(u * Math.PI) ** 1.5 * 0.13;
        // المسار: بينزل بالأول وبعدين بيلف لقدّام
        const pos: V3 = [origin[0] + p.x * (1 + u * 0.35) + 0.02 * Math.sin(t * 2 + p.w), origin[1] + dir[1] * u + 0.12 * u * u, origin[2] + dir[2] * u];
        const ty = dir[1] + 0.24 * u, tz = dir[2];
        const th = Math.atan2(tz, ty) + Math.PI;
        const len = 0.55 * p.s * (0.7 + 0.6 * u), wd = 0.11 * p.s * (1 + 0.8 * u);
        return (
          <group key={i} position={pos} rotation={[th, 0, 0]}>
            {[0, Math.PI / 2].map((ry) => (
              <mesh key={ry} rotation={[0, ry, 0]}>
                <planeGeometry args={[wd, len]} />
                <meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} blending={add} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
};

/** ثلج نازل */
export const Snow: React.FC<{t: number; n?: number; box: V3; center?: V3; op?: number; speed?: number; size?: number; seed?: number}> = ({t, n = 220, box, center = [0, 0, 0], op = 0.8, speed = 0.12, size = 0.05, seed = 4}) => {
  const tex = softGlow();
  const ps = useMemo(() => {
    const q = rng(seed);
    return Array.from({length: n}, () => ({x: (q() - 0.5) * box[0], z: (q() - 0.5) * box[2], ph: q(), k: 0.7 + q() * 0.6, s: 0.5 + q(), a: q() * 6.28}));
  }, [n, box, seed]);
  if (op < 0.01) return null;
  return (
    <group position={center}>
      {ps.map((p, i) => {
        const u = frac(t * speed * p.k + p.ph);
        return (
          <sprite key={i} position={[p.x + 0.4 * Math.sin(t * 0.8 + p.a), box[1] * (1 - u), p.z + 0.3 * Math.cos(t * 0.6 + p.a)]} scale={[size * p.s, size * p.s, 1]}>
            <spriteMaterial map={tex} transparent opacity={op * Math.min(1, u * 6) * Math.min(1, (1 - u) * 6)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/** ضباب/بخار بارد نازل من الثلج */
export const ColdMist: React.FC<{t: number; op: number; n?: number; r?: number; fall?: number; size?: number; seed?: number}> = ({t, op, n = 14, r = 0.4, fall = 0.6, size = 0.6, seed = 3}) => {
  const tex = puffTex();
  const ps = useMemo(() => {
    const q = rng(seed);
    return Array.from({length: n}, () => ({a: q() * 6.28, d: q() * r, ph: q(), s: 0.6 + q() * 0.7}));
  }, [n, r, seed]);
  if (op < 0.01) return null;
  return (
    <>
      {ps.map((p, i) => {
        const u = frac(t * 0.35 + p.ph);
        const sc = size * p.s * (0.6 + u);
        return (
          <sprite key={i} position={[Math.cos(p.a) * p.d * (1 + u * 1.6), -fall * u, Math.sin(p.a) * p.d * (1 + u * 1.6)]} scale={[sc, sc * 0.6, 1]}>
            <spriteMaterial map={tex} color="#e8f4ff" transparent opacity={op * 0.22 * Math.sin(u * Math.PI)} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** غبار بالهوا (بالضو) */
export const Dust: React.FC<{t: number; n?: number; box: V3; center?: V3; op?: number; size?: number; warm?: boolean; seed?: number}> = ({t, n = 90, box, center = [0, 0, 0], op = 0.5, size = 0.025, warm = true, seed = 5}) => {
  const tex = useMemo(() => (warm ? glow('#fff3dc', '#ffcf94') : softGlow()), [warm]);
  const ps = useMemo(() => {
    const q = rng(seed);
    return Array.from({length: n}, () => ({x: (q() - 0.5) * box[0], y: (q() - 0.5) * box[1], z: (q() - 0.5) * box[2], ph: q() * 6.28, s: 0.5 + q()}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, seed]);
  return (
    <group position={center}>
      {ps.map((p, i) => (
        <sprite key={i} position={[p.x + 0.15 * Math.sin(t * 0.3 + p.ph), p.y + 0.12 * Math.sin(t * 0.21 + p.ph * 2), p.z + 0.1 * Math.cos(t * 0.25 + p.ph)]} scale={[size * p.s, size * p.s, 1]}>
          <spriteMaterial map={tex} transparent opacity={op * (0.5 + 0.5 * Math.sin(t * 0.9 + p.ph))} depthWrite={false} blending={add} />
        </sprite>
      ))}
    </group>
  );
};

/** شرارات/لمعات صقيع على مسار */
export const Sparkles: React.FC<{t: number; pts: V3[]; op: number; size?: number; color?: string}> = ({t, pts, op, size = 0.05}) => {
  const tex = softGlow();
  if (op < 0.01) return null;
  return (
    <>
      {pts.map((p, i) => {
        const tw = 0.5 + 0.5 * Math.sin(t * (3 + (i % 5)) + i * 1.7);
        return (
          <sprite key={i} position={p} scale={[size * (0.5 + tw), size * (0.5 + tw), 1]}>
            <spriteMaterial map={tex} transparent opacity={op * tw} depthWrite={false} blending={add} toneMapped={false} />
          </sprite>
        );
      })}
    </>
  );
};

/* ================= المكيف (سبليت) ================= */

export const AC_W = 1.05, AC_H = 0.32, AC_D = 0.24;

export const SplitAC: React.FC<{louver: number; power: number; display?: 'temp' | 'ton'; dispMix?: number}> = ({louver, power, dispMix = 0}) => {
  const temp = useCanvasTex(256, 112, (g) => {
    g.clearRect(0, 0, 256, 112);
    g.fillStyle = '#7fe0ff'; g.font = '800 84px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('18°', 128, 60);
  }, []);
  const ton = useCanvasTex(256, 112, (g) => {
    g.clearRect(0, 0, 256, 112);
    g.fillStyle = '#ffb27a'; g.font = '900 74px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.fillText('2 طن', 128, 62);
  }, []);
  const D = AC_D;
  const slots = 34;
  return (
    <group>
      {/* الجسم */}
      <RoundedBox args={[AC_W, AC_H, D]} radius={0.06} smoothness={4} position={[0, 0, D / 2]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#e9edf1" roughness={0.34} clearcoat={0.5} clearcoatRoughness={0.3} envMapIntensity={1.1} />
      </RoundedBox>
      {/* الواجهة اللامعة */}
      <RoundedBox args={[AC_W - 0.05, AC_H - 0.11, 0.02]} radius={0.008} smoothness={3} position={[0, 0.035, D + 0.004]}>
        <meshPhysicalMaterial color="#f8f9fb" roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.4} />
      </RoundedBox>
      {/* فتحات الهوا فوق */}
      {Array.from({length: slots}, (_, i) => (
        <mesh key={i} position={[-AC_W / 2 + 0.08 + (i * (AC_W - 0.16)) / (slots - 1), AC_H / 2 + 0.001, D / 2]}>
          <boxGeometry args={[0.012, 0.004, D * 0.7]} />
          <meshStandardMaterial color="#2c333c" roughness={0.6} />
        </mesh>
      ))}
      {/* فتحة الهوا تحت */}
      <mesh position={[0, -AC_H / 2 + 0.03, D - 0.07]}>
        <boxGeometry args={[AC_W - 0.12, 0.05, 0.12]} />
        <meshStandardMaterial color="#141a21" roughness={0.8} emissive="#5ad1ff" emissiveIntensity={0.25 * power} />
      </mesh>
      {/* الريشة */}
      <group position={[0, -AC_H / 2 + 0.012, D - 0.005]} rotation={[-1.05 * louver, 0, 0]}>
        <mesh position={[0, 0, -0.045]} castShadow>
          <boxGeometry args={[AC_W - 0.14, 0.01, 0.09]} />
          <meshPhysicalMaterial color="#eef1f4" roughness={0.25} clearcoat={0.6} />
        </mesh>
      </group>
      {/* شاشة صغيرة */}
      <mesh position={[0.34, 0.035, D + 0.0155]}>
        <planeGeometry args={[0.13, 0.057]} />
        <meshBasicMaterial map={temp} transparent opacity={power * (1 - dispMix)} toneMapped={false} />
      </mesh>
      <mesh position={[0.34, 0.035, D + 0.0157]}>
        <planeGeometry args={[0.13, 0.057]} />
        <meshBasicMaterial map={ton} transparent opacity={power * dispMix} toneMapped={false} />
      </mesh>
      {/* خط ضو */}
      <mesh position={[0, -0.072, D + 0.016]}>
        <planeGeometry args={[AC_W - 0.3, 0.004]} />
        <meshBasicMaterial color="#7fe0ff" transparent opacity={0.85 * power} toneMapped={false} />
      </mesh>
      {/* أنبوب بيطلع من جنب */}
      <mesh position={[AC_W / 2 - 0.08, -AC_H / 2 - 0.02, 0.05]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.06, 12]} />
        <meshStandardMaterial color="#d8dde2" roughness={0.5} />
      </mesh>
    </group>
  );
};

/* ================= ثقل "1 طن" ================= */

export const TonWeight: React.FC<{label?: string; op?: number}> = ({label = '1 طن', op = 1}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.45, 0); s.lineTo(0.45, 0); s.lineTo(0.31, 0.6); s.lineTo(-0.31, 0.6); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.42, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 4, steps: 1});
    g.translate(0, 0, -0.21);
    return g;
  }, []);
  const tex = useCanvasTex(512, 256, (g) => {
    g.clearRect(0, 0, 512, 256);
    g.fillStyle = '#e9edf2'; g.font = '900 150px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowOffsetY = 6; g.shadowBlur = 8;
    g.fillText(label, 256, 140);
  }, [label]);
  const tr = op < 1;
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color="#2b3038" metalness={0.85} roughness={0.42} envMapIntensity={1.2} transparent={tr} opacity={op} />
      </mesh>
      <mesh position={[0, 0.66, 0]} rotation={[0, 0, 0]} castShadow>
        <torusGeometry args={[0.17, 0.055, 14, 28, Math.PI]} />
        <meshStandardMaterial color="#2b3038" metalness={0.85} roughness={0.42} transparent={tr} opacity={op} />
      </mesh>
      <mesh position={[0, 0.29, 0.255]}>
        <planeGeometry args={[0.66, 0.33]} />
        <meshStandardMaterial map={tex} transparent opacity={op} metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
};

/* ================= ساعة حيط ================= */

export const WallClock: React.FC<{hours: number; r?: number; dark?: boolean}> = ({hours, r = 0.22, dark}) => {
  const face = useCanvasTex(512, 512, (g) => {
    g.fillStyle = dark ? '#1b2330' : '#f3efe6'; g.beginPath(); g.arc(256, 256, 250, 0, 6.28); g.fill();
    g.strokeStyle = dark ? '#cfd8e3' : '#2a2a2a';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 6.28, big = i % 5 === 0;
      g.lineWidth = big ? 10 : 3;
      g.beginPath(); g.moveTo(256 + Math.sin(a) * (big ? 190 : 210), 256 - Math.cos(a) * (big ? 190 : 210)); g.lineTo(256 + Math.sin(a) * 232, 256 - Math.cos(a) * 232); g.stroke();
    }
  }, [dark]);
  const hA = -(hours / 12) * Math.PI * 2, mA = -(hours % 1) * Math.PI * 2;
  const col = dark ? '#e9eef5' : '#1d1d1d';
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.015]} castShadow>
        <cylinderGeometry args={[r * 1.06, r * 1.06, 0.03, 48]} />
        <meshStandardMaterial color={dark ? '#0e131b' : '#3a2a1e'} metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.031]}>
        <circleGeometry args={[r, 48]} />
        <meshStandardMaterial map={face} roughness={0.6} />
      </mesh>
      <group position={[0, 0, 0.036]} rotation={[0, 0, hA]}>
        <mesh position={[0, r * 0.27, 0]}><boxGeometry args={[r * 0.07, r * 0.55, 0.006]} /><meshStandardMaterial color={col} /></mesh>
      </group>
      <group position={[0, 0, 0.04]} rotation={[0, 0, mA]}>
        <mesh position={[0, r * 0.38, 0]}><boxGeometry args={[r * 0.045, r * 0.8, 0.006]} /><meshStandardMaterial color={col} /></mesh>
      </group>
      <mesh position={[0, 0, 0.045]}><cylinderGeometry args={[r * 0.06, r * 0.06, 0.01, 16]} /><meshStandardMaterial color="#ff8a3d" /></mesh>
    </group>
  );
};

/* ================= ميزان حرارة خشبي ================= */

export const Thermometer: React.FC<{level: number}> = ({level}) => {
  const board = useCanvasTex(128, 512, (g) => {
    g.fillStyle = '#c9a77a'; g.fillRect(0, 0, 128, 512);
    g.strokeStyle = '#3a2614'; g.fillStyle = '#3a2614';
    for (let i = 0; i <= 20; i++) {
      const y = 440 - i * 19;
      g.lineWidth = i % 5 === 0 ? 4 : 2;
      g.beginPath(); g.moveTo(84, y); g.lineTo(i % 5 === 0 ? 112 : 102, y); g.stroke();
    }
  }, []);
  const H0 = 0.12, H1 = 0.62;
  const h = lerp(H0, H1, clamp(level));
  return (
    <group>
      <RoundedBox args={[0.12, 0.72, 0.02]} radius={0.008} smoothness={2} castShadow>
        <meshStandardMaterial map={board} roughness={0.7} />
      </RoundedBox>
      {/* الأنبوب */}
      <mesh position={[-0.012, 0.03, 0.022]}>
        <cylinderGeometry args={[0.012, 0.012, 0.58, 14]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.05} transmission={0.6} transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh position={[-0.012, -0.29 + h / 2, 0.022]}>
        <cylinderGeometry args={[0.0062, 0.0062, h, 10]} />
        <meshStandardMaterial color="#ff3a3a" emissive="#ff2a2a" emissiveIntensity={1.2} toneMapped={false} />
      </mesh>
      <mesh position={[-0.012, -0.29, 0.022]}>
        <sphereGeometry args={[0.024, 16, 12]} />
        <meshStandardMaterial color="#ff3a3a" emissive="#ff2a2a" emissiveIntensity={1.0} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ================= شعاع شمس ================= */

/** شعاع من نقطة a لنقطة b بعرض w (عدة مستويات متقاطعة) */
export const Beam: React.FC<{a: V3; b: V3; w: number; op: number; color?: string}> = ({a, b, w, op, color = '#ffe2b8'}) => {
  const tex = beamTex();
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const len = A.distanceTo(B);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), B.clone().sub(A).normalize());
  return (
    <group position={mid} quaternion={q}>
      {[0, 1, 2].map((k) => (
        <mesh key={k} rotation={[0, (k * Math.PI) / 3, 0]}>
          <planeGeometry args={[w, len]} />
          <meshBasicMaterial map={tex} color={color} transparent opacity={op * 0.22} depthWrite={false} blending={add} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ================= شجرة صنوبر بالثلج ================= */

export const Pine: React.FC<{h: number; snow?: number}> = ({h, snow = 1}) => (
  <group>
    <mesh position={[0, h * 0.08, 0]}>
      <cylinderGeometry args={[h * 0.03, h * 0.04, h * 0.16, 8]} />
      <meshStandardMaterial color="#2a1d16" roughness={0.9} />
    </mesh>
    {[0, 1, 2, 3].map((k) => {
      const y = h * (0.22 + k * 0.19), r = h * (0.3 - k * 0.06);
      return (
        <group key={k} position={[0, y, 0]}>
          <mesh castShadow>
            <coneGeometry args={[r, h * 0.32, 10]} />
            <meshStandardMaterial color="#123033" roughness={0.85} />
          </mesh>
          <mesh position={[0, h * 0.05, 0]}>
            <coneGeometry args={[r * 0.82, h * 0.2, 10]} />
            <meshStandardMaterial color="#e6f1fb" roughness={0.7} transparent opacity={snow} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/* ================= ميزان كبير (رطل/كيلو) ================= */

export const ScaleDial: React.FC<{lb: number; r?: number; glowK?: number}> = ({lb, r = 0.55, glowK = 0}) => {
  const face = useCanvasTex(1024, 1024, (g) => {
    const C = 512;
    g.fillStyle = '#f2ead8'; g.beginPath(); g.arc(C, C, 505, 0, 6.28); g.fill();
    // الحلقة البرّانية: رطل 0..2400 على 300°
    const A0 = -150, SP = 300;
    const ang = (v: number, max: number) => ((A0 + (v / max) * SP) * Math.PI) / 180;
    g.strokeStyle = '#1b1b1b'; g.fillStyle = '#1b1b1b';
    for (let v = 0; v <= 2400; v += 50) {
      const a = ang(v, 2400), big = v % 200 === 0;
      g.lineWidth = big ? 8 : 3;
      g.beginPath(); g.moveTo(C + Math.sin(a) * (big ? 410 : 440), C - Math.cos(a) * (big ? 410 : 440)); g.lineTo(C + Math.sin(a) * 478, C - Math.cos(a) * 478); g.stroke();
      if (v % 400 === 0) {
        g.font = '700 58px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(v), C + Math.sin(a) * 350, C - Math.cos(a) * 350);
      }
    }
    // الحلقة الجوّانية: كيلو 0..1088 (نفس الزاوية)
    const KMAX = 2400 * 0.45359237;
    g.strokeStyle = '#b5401f'; g.fillStyle = '#b5401f';
    for (let v = 0; v <= 1000; v += 50) {
      const a = ang(v, KMAX), big = v % 100 === 0;
      g.lineWidth = big ? 6 : 2.5;
      g.beginPath(); g.moveTo(C + Math.sin(a) * 262, C - Math.cos(a) * 262); g.lineTo(C + Math.sin(a) * (big ? 300 : 286), C - Math.cos(a) * (big ? 300 : 286)); g.stroke();
      if (v % 200 === 0) {
        g.font = '700 40px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(v), C + Math.sin(a) * 222, C - Math.cos(a) * 222);
      }
    }
    g.font = '800 46px Cairo'; g.fillStyle = '#1b1b1b'; g.direction = 'rtl'; g.textAlign = 'center';
    g.fillText('رطل', C, C + 300);
    g.fillStyle = '#b5401f'; g.fillText('كيلو', C, C + 360);
  }, []);
  const a = (-150 + (clamp(lb, 0, 2400) / 2400) * 300) * (Math.PI / 180);
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[r * 1.12, r * 1.12, 0.14, 64]} />
        <meshStandardMaterial color="#1e3b34" metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0, 0.071]}>
        <torusGeometry args={[r * 1.06, r * 0.06, 16, 64]} />
        <meshStandardMaterial color="#c9a14a" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.072]}>
        <circleGeometry args={[r, 64]} />
        <meshStandardMaterial map={face} roughness={0.55} emissive="#ffffff" emissiveMap={face} emissiveIntensity={0.05 + glowK} />
      </mesh>
      <group position={[0, 0, 0.09]} rotation={[0, 0, -a]}>
        <mesh position={[0, r * 0.38, 0]} castShadow>
          <boxGeometry args={[r * 0.035, r * 0.95, 0.01]} />
          <meshStandardMaterial color="#c22b1b" emissive="#ff3a20" emissiveIntensity={0.6} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.1]}><cylinderGeometry args={[r * 0.07, r * 0.07, 0.02, 20]} /><meshStandardMaterial color="#c9a14a" metalness={1} roughness={0.3} /></mesh>
      {/* زجاج */}
      <mesh position={[0, 0, 0.12]}>
        <circleGeometry args={[r * 1.02, 48]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.02} transparent opacity={0.08} clearcoat={1} envMapIntensity={2.5} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ================= عدّاد جهاز التبريد ================= */

export const Gauge: React.FC<{v: number; mix: number; r?: number}> = ({v, mix, r = 0.3}) => {
  const f1 = useCanvasTex(512, 512, (g) => {
    const C = 256;
    g.fillStyle = '#efe6d0'; g.beginPath(); g.arc(C, C, 250, 0, 6.28); g.fill();
    g.strokeStyle = '#222';
    for (let i = 0; i <= 40; i++) {
      const a = ((-135 + i * 6.75) * Math.PI) / 180, big = i % 5 === 0;
      g.lineWidth = big ? 6 : 2;
      g.beginPath(); g.moveTo(C + Math.sin(a) * (big ? 190 : 205), C - Math.cos(a) * (big ? 190 : 205)); g.lineTo(C + Math.sin(a) * 228, C - Math.cos(a) * 228); g.stroke();
    }
    g.fillStyle = '#c22b1b'; g.font = '900 150px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', C, C + 70);
  }, []);
  const f2 = useCanvasTex(512, 512, (g) => {
    const C = 256;
    g.fillStyle = '#efe6d0'; g.beginPath(); g.arc(C, C, 250, 0, 6.28); g.fill();
    g.strokeStyle = '#222'; g.fillStyle = '#222';
    for (let i = 0; i <= 40; i++) {
      const a = ((-135 + i * 6.75) * Math.PI) / 180, big = i % 10 === 0;
      g.lineWidth = big ? 6 : 2;
      g.beginPath(); g.moveTo(C + Math.sin(a) * (big ? 186 : 205), C - Math.cos(a) * (big ? 186 : 205)); g.lineTo(C + Math.sin(a) * 228, C - Math.cos(a) * 228); g.stroke();
      if (big) { g.font = '800 40px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i / 10), C + Math.sin(a) * 150, C - Math.cos(a) * 150); }
    }
    g.direction = 'rtl'; g.fillStyle = '#1d5f8a'; g.font = '900 52px Cairo'; g.textAlign = 'center';
    g.fillText('طن ثلج', C, C + 92);
    g.font = '800 38px Cairo'; g.fillText('باليوم', C, C + 144);
  }, []);
  const a = ((-135 + clamp(v, 0, 4) * 67.5) * Math.PI) / 180;
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[r * 1.12, r * 1.15, 0.12, 48]} />
        <meshStandardMaterial color="#b8892f" metalness={1} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, 0.061]}>
        <circleGeometry args={[r, 48]} />
        <meshStandardMaterial map={f1} roughness={0.5} emissive="#ffffff" emissiveMap={f1} emissiveIntensity={0.06} transparent opacity={1 - mix} />
      </mesh>
      <mesh position={[0, 0, 0.062]}>
        <circleGeometry args={[r, 48]} />
        <meshStandardMaterial map={f2} roughness={0.5} emissive="#ffffff" emissiveMap={f2} emissiveIntensity={0.06} transparent opacity={mix} />
      </mesh>
      <group position={[0, 0, 0.075]} rotation={[0, 0, -a]}>
        <mesh position={[0, r * 0.36, 0]}>
          <boxGeometry args={[r * 0.04, r * 0.85, 0.008]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.085]}><cylinderGeometry args={[r * 0.08, r * 0.08, 0.02, 16]} /><meshStandardMaterial color="#b8892f" metalness={1} roughness={0.3} /></mesh>
      <mesh position={[0, 0, 0.1]}>
        <circleGeometry args={[r * 1.02, 40]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.02} transparent opacity={0.1} clearcoat={1} envMapIntensity={2.5} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ================= جهاز التبريد القديم ================= */

/**
 * ضاغط عمودي مع دولاب كبير، وملف نحاس بيتجلّد.
 * spin = زاوية الدولاب (راديان)، frost = 0..1، gaugeV/gaugeMix للعدّاد.
 */
export const Machine: React.FC<{spin: number; frost: number; gaugeV: number; gaugeMix: number; t: number; coilGlow?: number}> = ({spin, frost, gaugeV, gaugeMix, t, coilGlow = 0}) => {
  const iron = {color: '#22302e', metalness: 0.7, roughness: 0.5, envMapIntensity: 1.1};
  const steel = {color: '#c9d0d6', metalness: 1, roughness: 0.25, envMapIntensity: 1.4};
  const brass = {color: '#c39a46', metalness: 1, roughness: 0.28};
  // الكرنك
  const FW = [-0.95, 1.05, 0] as V3; // مركز الدولاب
  const crankR = 0.22;
  const pin: V3 = [FW[0] + crankR * Math.sin(spin), FW[1] + crankR * Math.cos(spin), 0.32];
  const cylX = -0.95, rodLen = 0.95;
  const crossY = pin[1] + Math.sqrt(Math.max(0.01, rodLen * rodLen - (pin[0] - cylX) ** 2));
  const rodAng = Math.atan2(pin[0] - cylX, crossY - pin[1]);

  const coil = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 7, h = 1.35, R = 0.36;
    for (let i = 0; i <= 260; i++) {
      const u = i / 260, a = u * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(R * Math.cos(a), 0.15 + u * h, R * Math.sin(a)));
    }
    return {geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 520, 0.032, 10, false), pts};
  }, []);
  const pipe = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.95, 2.35, 0), new THREE.Vector3(-0.6, 2.62, 0), new THREE.Vector3(0.4, 2.62, 0), new THREE.Vector3(1.1, 2.3, 0), new THREE.Vector3(1.3, 1.6, 0)]);
    return new THREE.TubeGeometry(c, 60, 0.045, 10, false);
  }, []);
  const sparkPts = useMemo(() => {
    const q = rng(55);
    return Array.from({length: 46}, () => coil.pts[Math.floor(q() * coil.pts.length)]).map((p) => [p.x + 1.3, p.y + 0.04, p.z] as V3);
  }, [coil]);
  const copper = new THREE.Color('#c27a46').lerp(new THREE.Color('#b9cfdd'), frost);
  return (
    <group>
      {/* القاعدة */}
      <RoundedBox args={[3.4, 0.35, 1.3]} radius={0.05} smoothness={3} position={[0, 0.175, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...iron} />
      </RoundedBox>
      {/* الإطار: عمودين */}
      {[-0.45, 0.45].map((z) => (
        <mesh key={z} position={[-0.95, 1.0, z * 0.9]} castShadow>
          <boxGeometry args={[0.22, 1.4, 0.16]} />
          <meshStandardMaterial {...iron} />
        </mesh>
      ))}
      {/* الأسطوانة (الضاغط) فوق */}
      <group position={[cylX, 2.05, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.62, 32]} />
          <meshStandardMaterial {...iron} color="#2b3b39" />
        </mesh>
        {[-0.31, 0.31].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.06, 32]} />
            <meshStandardMaterial {...iron} />
          </mesh>
        ))}
        {Array.from({length: 10}, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <mesh key={i} position={[0.35 * Math.cos(a), 0.34, 0.35 * Math.sin(a)]}>
              <cylinderGeometry args={[0.022, 0.022, 0.05, 6]} />
              <meshStandardMaterial {...brass} />
            </mesh>
          );
        })}
        {/* العدّاد */}
        <group position={[0, 0.66, 0.05]}>
          <mesh position={[0, -0.22, -0.05]}><cylinderGeometry args={[0.03, 0.03, 0.3, 8]} /><meshStandardMaterial {...brass} /></mesh>
          <Gauge v={gaugeV} mix={gaugeMix} />
        </group>
      </group>
      {/* ذراع المكبس */}
      <mesh position={[cylX, (crossY + 1.74) / 2, 0.32]}>
        <cylinderGeometry args={[0.035, 0.035, Math.max(0.05, 1.74 - crossY + 0.2), 12]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[cylX, crossY, 0.32]} castShadow>
        <boxGeometry args={[0.18, 0.12, 0.12]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {/* ذراع التوصيل */}
      <group position={[(pin[0] + cylX) / 2, (pin[1] + crossY) / 2, 0.36]} rotation={[0, 0, -rodAng]}>
        <mesh castShadow>
          <boxGeometry args={[0.07, rodLen, 0.05]} />
          <meshStandardMaterial {...steel} roughness={0.32} />
        </mesh>
      </group>
      {/* الدولاب الكبير */}
      <group position={[FW[0], FW[1], 0.48]} rotation={[0, 0, -spin]}>
        <mesh castShadow>
          <torusGeometry args={[0.85, 0.075, 18, 72]} />
          <meshStandardMaterial {...iron} color="#2d3f3c" metalness={0.8} roughness={0.38} />
        </mesh>
        {Array.from({length: 6}, (_, i) => (
          <mesh key={i} rotation={[0, 0, (i / 6) * Math.PI * 2]} position={[0, 0, 0]}>
            <boxGeometry args={[0.06, 1.66, 0.05]} />
            <meshStandardMaterial {...iron} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.16, 24]} />
          <meshStandardMaterial {...steel} />
        </mesh>
        <mesh position={[0, crankR, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.2, 12]} />
          <meshStandardMaterial {...steel} />
        </mesh>
        {/* خط أحمر على الدولاب عشان تبين اللفة */}
        <mesh position={[0, 0.85, 0.08]}>
          <boxGeometry args={[0.05, 0.1, 0.01]} />
          <meshStandardMaterial color="#c22b1b" />
        </mesh>
      </group>
      {/* أنبوب للملف */}
      <mesh geometry={pipe} castShadow>
        <meshStandardMaterial color={copper} metalness={1 - frost * 0.7} roughness={0.3 + frost * 0.45} />
      </mesh>
      {/* ملف النحاس (المبخّر) */}
      <group position={[1.3, 0, 0]}>
        <mesh geometry={coil.geo} castShadow>
          <meshStandardMaterial color={copper} metalness={1 - frost * 0.75} roughness={0.28 + frost * 0.5} emissive="#5ad1ff" emissiveIntensity={coilGlow * 0.25 + frost * 0.02} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 1.5, 10]} />
          <meshStandardMaterial {...iron} />
        </mesh>
      </group>
      <Sparkles t={t} pts={sparkPts} op={frost * 0.55} size={0.045} />
      {/* لوحة صغيرة */}
      <mesh position={[0.35, 0.36, 0.651]}>
        <planeGeometry args={[0.7, 0.16]} />
        <meshStandardMaterial {...brass} metalness={0.9} roughness={0.35} />
      </mesh>
    </group>
  );
};

/* ================= أيقونات 2D ================= */

export const IconAC: React.FC<{size?: number}> = ({size = 96}) => (
  <svg width={size} height={size} viewBox="0 0 64 64">
    <rect x="8" y="18" width="48" height="18" rx="5" fill="none" stroke="#fff" strokeWidth="3.5" />
    <line x1="14" y1="31" x2="50" y2="31" stroke="#fff" strokeWidth="2.5" />
    <path d="M20 42 Q18 48 21 54 M32 42 V54 M44 42 Q46 48 43 54" fill="none" stroke="#5ad1ff" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
export const IconFridge: React.FC<{size?: number}> = ({size = 96}) => (
  <svg width={size} height={size} viewBox="0 0 64 64">
    <rect x="18" y="6" width="28" height="52" rx="5" fill="none" stroke="#fff" strokeWidth="3.5" />
    <line x1="18" y1="24" x2="46" y2="24" stroke="#fff" strokeWidth="3" />
    <line x1="24" y1="13" x2="24" y2="19" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    <line x1="24" y1="30" x2="24" y2="40" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
export const IconIce: React.FC<{size?: number}> = ({size = 96}) => (
  <svg width={size} height={size} viewBox="0 0 64 64">
    <path d="M14 22 L32 12 L50 22 L50 42 L32 52 L14 42 Z" fill="none" stroke="#5ad1ff" strokeWidth="3.5" strokeLinejoin="round" />
    <path d="M14 22 L32 32 L50 22 M32 32 V52" fill="none" stroke="#5ad1ff" strokeWidth="2.5" strokeLinejoin="round" opacity="0.7" />
  </svg>
);
