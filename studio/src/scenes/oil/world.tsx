import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {BrandBackground, Cam, CamRig, EnableClipping, Post, StudioEnv} from '../../three/common';
import {FPS, H, P, W, clamp, lerp, rng, shake, track} from '../../lib/anim';

export const T_END = 50.0;
export const OIL_FRAMES = Math.round(T_END * FPS);

/* ---------- textures ---------- */
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const useTextures = () =>
  useMemo(() => {
    const glow = canvasTex(128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.3, 'rgba(255,255,255,0.6)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    });
    const tiles = canvasTex(256, 256, (g) => {
      g.fillStyle = '#0d1420';
      g.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 2; c++) {
          const x = c * 128 + (r % 2) * 64;
          for (const xx of [x, x - 256]) {
            const gr = g.createLinearGradient(0, r * 64, 0, r * 64 + 64);
            gr.addColorStop(0, '#26364f');
            gr.addColorStop(1, '#1a2639');
            g.fillStyle = gr;
            g.fillRect(xx + 3, r * 64 + 3, 122, 58);
          }
        }
    });
    tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
    tiles.repeat.set(9, 5);
    return {glow, tiles};
  }, []);

/* ---------- fire ---------- */
const FIRE_COLS = ['#fff4cc', '#ffc04a', '#ff6a1c', '#7a1a06'].map((c) => new THREE.Color(c));
const fireColor = (a: number) => {
  const s = clamp(a) * 2.999;
  const i = Math.floor(s);
  return FIRE_COLS[i].clone().lerp(FIRE_COLS[i + 1], s - i);
};

const Fire: React.FC<{t: number; pos: [number, number, number]; amt: number; radius: number; height: number; count?: number; seed?: number; size?: number; tex: THREE.Texture; color?: string; gain?: number}> = ({
  t, pos, amt, radius, height, count = 80, seed = 1, size = 0.6, tex, color, gain = 1,
}) => {
  const specs = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: count}, () => ({a: r() * Math.PI * 2, rr: Math.sqrt(r()), ph: r(), sp: 0.85 + r() * 0.6, sw: r() * 6.28, s: 0.7 + r() * 0.6}));
  }, [count, seed]);
  if (amt <= 0.003) return null;
  return (
    <group position={pos}>
      {specs.map((p, i) => {
        const life = 0.8 / p.sp;
        const age = (((t / life + p.ph) % 1) + 1) % 1;
        const rad = radius * p.rr * (1 - age * 0.55);
        const wob = 0.07 * height * age;
        const x = Math.cos(p.a) * rad + Math.sin(t * 3.1 + p.sw) * wob;
        const z = Math.sin(p.a) * rad + Math.cos(t * 2.7 + p.sw) * wob;
        const y = age * height * (0.55 + 0.45 * Math.min(1, amt));
        const grow = age < 0.15 ? age / 0.15 : 1 - (age - 0.15) * 0.7;
        const sc = size * p.s * (0.55 + 0.6 * Math.min(1.4, amt)) * grow;
        const op = Math.min(1, amt) * (age < 0.1 ? age / 0.1 : 1) * (1 - age) * 0.85 * gain;
        return (
          <sprite key={i} position={[x, y, z]} scale={[sc, sc * 1.45, 1]}>
            <spriteMaterial map={tex} color={color ?? fireColor(age)} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
        );
      })}
    </group>
  );
};

const Smoke: React.FC<{t: number; amt: number; tex: THREE.Texture; pos: [number, number, number]; r: number}> = ({t, amt, tex, pos, r}) => {
  const specs = useMemo(() => {
    const q = rng(9);
    return Array.from({length: 26}, () => ({a: q() * Math.PI * 2, ph: q(), s: 0.6 + q() * 0.8}));
  }, []);
  if (amt <= 0.003) return null;
  return (
    <group position={pos}>
      {specs.map((p, i) => {
        const age = (((t / 2.6 + p.ph) % 1) + 1) % 1;
        const rr = r + age * 0.35;
        const sc = (0.35 + age * 1.1) * p.s;
        return (
          <sprite key={i} position={[Math.cos(p.a + age * 0.8) * rr, age * 1.8, Math.sin(p.a + age * 0.8) * rr]} scale={[sc, sc, 1]}>
            <spriteMaterial map={tex} color="#5d6573" transparent opacity={amt * 0.32 * Math.sin(Math.PI * age)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ---------- points (oil spray / oxygen) ---------- */
const Dots: React.FC<{positions: Float32Array; size: number; color: string; opacity: number; tex: THREE.Texture; additive?: boolean}> = ({positions, size, color, opacity, tex, additive}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions.length), 3));
    return g;
  }, [positions.length]);
  useLayoutEffect(() => {
    (geo.attributes.position.array as Float32Array).set(positions);
    geo.attributes.position.needsUpdate = true;
    geo.computeBoundingSphere();
  });
  if (opacity <= 0.003) return null;
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={size} color={color} transparent opacity={opacity} depthWrite={false} sizeAttenuation blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} toneMapped={!additive} />
    </points>
  );
};

/* ---------- props ---------- */
const PAN_PROFILE = [[0, 0], [0.98, 0], [1.04, 0.03], [1.13, 0.5], [1.16, 0.52], [1.14, 0.545], [1.09, 0.52], [1.0, 0.07], [0.95, 0.045], [0, 0.045]].map(([x, y]) => new THREE.Vector2(x, y));
const LID_PROFILE = [[0, 0.3], [0.35, 0.28], [0.8, 0.17], [1.1, 0.04], [1.19, 0.0], [1.19, -0.025]].map(([x, y]) => new THREE.Vector2(x, y));
const CUP_PROFILE = [[0, 0], [0.3, 0], [0.33, 0.03], [0.37, 0.9], [0.35, 0.9], [0.31, 0.06], [0, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));

const Kitchen: React.FC<{tiles: THREE.Texture; knob: number}> = ({tiles, knob}) => (
  <group>
    {/* سطح الرخام */}
    <mesh position={[0, -0.35, 0.2]} receiveShadow>
      <boxGeometry args={[16, 0.5, 5.6]} />
      <meshStandardMaterial color="#232b38" roughness={0.42} metalness={0.1} />
    </mesh>
    {/* سطح الغاز */}
    <mesh position={[0, -0.08, 0.15]} receiveShadow castShadow>
      <boxGeometry args={[3.6, 0.08, 3.0]} />
      <meshStandardMaterial color="#121418" roughness={0.18} metalness={0.7} />
    </mesh>
    {/* مفتاح الغاز */}
    <group position={[1.25, -0.08, 1.66]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh rotation={[0, knob * -Math.PI * 0.5, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.14, 32]} />
        <meshStandardMaterial color="#b9bdc6" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[0, knob * -Math.PI * 0.5, 0]}>
        <boxGeometry args={[0.05, 0.04, 0.28]} />
        <meshStandardMaterial color="#e9ecf2" metalness={1} roughness={0.2} />
      </mesh>
    </group>
    {/* الشبك والشعلة */}
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[0, -0.01, 0]} rotation={[0, (i * Math.PI) / 4, 0]} castShadow>
        <boxGeometry args={[2.0, 0.06, 0.07]} />
        <meshStandardMaterial color="#1b1d21" roughness={0.5} metalness={0.6} />
      </mesh>
    ))}
    <mesh position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.5, 0.06, 12, 48]} />
      <meshStandardMaterial color="#26282d" roughness={0.4} metalness={0.8} />
    </mesh>
    {/* الحيط والشفاط والخزاين */}
    <mesh position={[0, 3.6, -2.6]} receiveShadow>
      <planeGeometry args={[16, 8.6]} />
      <meshStandardMaterial map={tiles} roughness={0.3} metalness={0.05} />
    </mesh>
    <mesh position={[0, 4.75, -1.95]} castShadow>
      <boxGeometry args={[3.4, 0.45, 1.3]} />
      <meshStandardMaterial color="#9aa1ab" metalness={1} roughness={0.3} />
    </mesh>
    <mesh position={[0, 6.4, -2.3]}>
      <boxGeometry args={[1.0, 2.9, 0.6]} />
      <meshStandardMaterial color="#8b929c" metalness={1} roughness={0.35} />
    </mesh>
    {[-4.6, 4.6].map((x) => (
      <mesh key={x} position={[x, 5.0, -2.15]}>
        <boxGeometry args={[4.6, 2.2, 0.9]} />
        <meshStandardMaterial color="#1c2636" roughness={0.6} />
      </mesh>
    ))}
  </group>
);

/* ---------- camera ---------- */
const C0 = {x: 3.0, y: 2.4, z: 4.9, tx: 0, ty: 0.55, tz: 0, fov: 36};
const camTrack = track({...C0}, (tl, o) => {
  tl.to(o, {x: 2.2, y: 2.6, z: 5.4, tx: 0.3, ty: 0.95, duration: 2.6}, 0.1);
  tl.to(o, {x: 1.6, y: 2.9, z: 6.8, tx: 0, ty: 1.7, fov: 40, duration: 1.5, ease: 'power2.out'}, 4.5);
  tl.to(o, {x: 0, y: 0.95, z: 3.6, tx: 0, ty: 0.3, fov: 34, duration: 1.4}, 5.9);
  tl.to(o, {x: 0.15, y: 0.55, z: 2.3, tx: 0.1, ty: 0.2, duration: 1.6}, 7.2);
  tl.to(o, {x: 0.55, y: 0.7, z: 2.6, tx: 0.1, ty: 0.25, duration: 4.0, ease: 'sine.inOut'}, 8.8);
  tl.to(o, {x: 0.2, y: 0.5, z: 1.9, tx: 0.15, ty: 0.18, fov: 32, duration: 2.0}, 12.8);
  tl.to(o, {x: -0.2, y: 0.65, z: 2.5, tx: 0.1, ty: 0.24, duration: 3.6, ease: 'sine.inOut'}, 16.6);
  tl.to(o, {x: -1.0, y: 1.2, z: 4.4, tx: -1.4, ty: 0.45, tz: 0.6, fov: 36, duration: 1.6}, 20.4);
  tl.to(o, {x: -0.8, y: 3.6, z: 14.5, tx: -3.0, ty: 2.7, tz: 0.5, fov: 40, duration: 2.2, ease: 'power3.inOut'}, 24.2);
  tl.to(o, {x: 0.4, y: 1.5, z: 4.4, tx: 0, ty: 0.8, tz: 0, fov: 36, duration: 2.0}, 26.8);
  tl.to(o, {x: 0.3, y: 2.0, z: 4.0, tx: 0.1, ty: 1.4, duration: 2.6, ease: 'sine.inOut'}, 29.3);
  tl.to(o, {x: 0.95, y: 2.45, z: 1.75, tx: 0.55, ty: 2.25, tz: 0.7, fov: 30, duration: 2.2}, 32.4);
  tl.to(o, {x: 0.62, y: 2.56, z: 1.6, duration: 4.4, ease: 'sine.inOut'}, 34.7);
  tl.to(o, {x: 3.2, y: 3.4, z: 9.0, tx: 0, ty: 2.2, tz: -0.4, fov: 42, duration: 2.6}, 39.5);
  tl.to(o, {x: 2.6, y: 2.5, z: 5.2, tx: 0, ty: 0.8, tz: 0, fov: 37, duration: 2.0}, 43.6);
  tl.to(o, {...C0, duration: 3.2, ease: 'sine.inOut'}, 46.6);
});

const HERO = new THREE.Vector3(0.55, 2.25, 0.7);
const CUP_CUBE = new THREE.Vector3(-1.9, 0.26, 1.3);
const STEAM_CUBE = new THREE.Vector3(-5.6, 3.05, 0.5);

/* ---------- world ---------- */
export const OilWorld: React.FC<{t: number; camOverride?: Cam; offsetY?: number}> = ({t, camOverride, offsetY = 220}) => {
  const {glow, tiles} = useTextures();
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, -1), 2), []);
  const panGeo = useMemo(() => new THREE.LatheGeometry(PAN_PROFILE, 120), []);
  const lidGeo = useMemo(() => new THREE.LatheGeometry(LID_PROFILE, 120), []);
  const cupGeo = useMemo(() => new THREE.LatheGeometry(CUP_PROFILE, 64), []);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), []);

  /* --- spray particles --- */
  const spray = useMemo(() => {
    const r = rng(21);
    return Array.from({length: 320}, () => {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.9;
      const out = 0.25 + r() * 1.1;
      return {p: [Math.cos(a) * d, 0.32, Math.sin(a) * d], v: [Math.cos(a) * out, 1.0 + r() * 2.4, Math.sin(a) * out]};
    });
  }, []);
  const oxy = useMemo(() => {
    const r = rng(33);
    return Array.from({length: 70}, () => {
      const u = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      return {u, far: 0.6 + r() * 0.7, ph: r() * 6.28};
    });
  }, []);
  const lidOxy = useMemo(() => {
    const r = rng(44);
    return Array.from({length: 46}, () => ({a: r() * Math.PI * 2, h: 0.15 + r() * 0.7, far: 2.0 + r() * 1.2}));
  }, []);

  /* --- timeline values --- */
  const cam = camOverride ?? (() => {
    const c = camTrack(t);
    const d = 0.04 * Math.sin(t * 0.7);
    return {...c, x: c.x + d, z: c.z + 0.03 * Math.cos(t * 0.6)};
  })();
  const sh = shake(t, [[5.0, 10], [40.0, 8]]);

  const sec = P(t, 5.7, 6.7) * (1 - P(t, 39.4, 40.4));
  plane.constant = lerp(1.4, 0, sec);
  const c = plane.constant;

  // الكاسة
  const lift = P(t, 2.4, 3.2, 'power2.inOut');
  const tilt = P(t, 3.1, 3.6, 'power2.inOut');
  const cupGone = P(t, 5.3, 6.0, 'power2.in');
  const cupPos = new THREE.Vector3(lerp(1.95, 1.05, lift) + cupGone * 1.5, lerp(0, 1.55, lift) + cupGone * 2.5, lerp(0.55, 0.2, lift));
  const pour = P(t, 3.45, 3.7) * (1 - P(t, 4.6, 4.9));
  const waterLevel = lerp(0.55, 0.12, P(t, 3.5, 4.8));

  // النار
  const ball1 = P(t, 4.75, 5.35, 'power2.out') * (1 - P(t, 5.6, 6.6, 'power1.in'));
  const ball2 = P(t, 39.9, 41.0, 'power2.out');
  const spread = P(t, 42.1, 43.3, 'power2.out');
  const ball2Amt = ball2 * (1 - P(t, 43.6, 44.8));
  const lidDown = P(t, 44.9, 45.8, 'back.out(1.1)');
  const panFire = (0.62 - 0.3 * sec) * (1 - P(t, 45.0, 45.6)) + 0.35 * ball2Amt;
  const fireTotal = panFire + ball1 * 2.2 + ball2Amt * (2.2 + spread * 1.2);

  // القطرة والفقاعة
  const dropIn = P(t, 6.6, 6.8);
  const dropY = lerp(0.34, 0.1, P(t, 6.7, 7.9, 'power1.in'));
  const boil = P(t, 12.9, 14.3, 'power2.out');
  const grow = P(t, 15.1, 20.0, 'power2.inOut');
  const rise = P(t, 27.0, 29.0, 'power2.in');
  const burst = P(t, 29.1, 29.45);
  const bubR = (0.1 + boil * 0.06 + grow * 0.09 + rise * 0.03) * (1 - burst) * (1 + 0.04 * Math.sin(t * 9));
  const bubY = lerp(0.1 + bubR * 0.6, 0.3, rise);

  // المكعبات
  const cubeA = P(t, 21.2, 21.8, 'back.out(1.6)') * (1 - P(t, 26.6, 27.3));
  const cubeB = P(t, 24.4, 26.1, 'power2.inOut');
  const cubeBOp = P(t, 24.4, 24.8) * (1 - P(t, 26.6, 27.3));
  const cubeBPos = CUP_CUBE.clone().lerp(STEAM_CUBE, cubeB);
  const cubeBSize = lerp(0.52, 6.1, cubeB);

  // الرذاذ
  const st = Math.max(0, t - 29.4);
  const sprayOp = P(t, 29.4, 29.7) * (1 - P(t, 40.3, 41.2));
  const ignite = P(t, 38.3, 39.6);
  const sprayPos = new Float32Array(spray.length * 3);
  const k = 1.25;
  const fl = (1 - Math.exp(-k * st)) / k;
  spray.forEach((s, i) => {
    sprayPos[i * 3] = s.p[0] + s.v[0] * fl;
    sprayPos[i * 3 + 1] = s.p[1] + s.v[1] * fl - 0.03 * st;
    sprayPos[i * 3 + 2] = s.p[2] + s.v[2] * fl;
  });
  const heroP = new THREE.Vector3(0.1, 0.32, 0.1).lerp(HERO, P(t, 29.4, 32.4, 'power3.out'));
  const heroOn = P(t, 29.4, 29.7) * (1 - P(t, 40.0, 40.8));
  const heroFire = P(t, 37.2, 38.0) * (1 - P(t, 40.4, 41.0));

  // الأكسجين حوالين القطرة
  const oxyIn = P(t, 34.8, 36.8, 'power2.inOut');
  const oxyOp = P(t, 34.6, 35.2) * (1 - P(t, 38.6, 39.4));
  const oxyPos = new Float32Array(oxy.length * 3);
  oxy.forEach((o, i) => {
    const r = lerp(o.far, 0.11 + 0.012 * Math.sin(t * 3 + o.ph), oxyIn);
    const w = t * 0.4 + o.ph * 0.05;
    const v = o.u.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), w).multiplyScalar(r).add(heroP);
    oxyPos.set([v.x, v.y, v.z], i * 3);
  });
  // الأكسجين برّا الغطا
  const lidOxyOp = P(t, 46.9, 47.3) * (1 - P(t, 48.9, 49.5));
  const lo = P(t, 47.0, 47.9, 'power2.in');
  const back = P(t, 47.9, 48.9, 'power2.out');
  const lidOxyPos = new Float32Array(lidOxy.length * 3);
  lidOxy.forEach((o, i) => {
    const r = lerp(o.far, 1.28, lo) + back * 0.9;
    lidOxyPos.set([Math.cos(o.a) * r, 0.3 + o.h, Math.sin(o.a) * r], i * 3);
  });

  const gas = 1 - P(t, 44.0, 44.6);
  const knob = P(t, 43.9, 44.4, 'power2.inOut');
  const smoke = P(t, 45.8, 46.6) * (1 - P(t, 48.8, 49.9));
  const glint = P(t, 45.9, 46.7, 'sine.inOut');
  const glintI = Math.sin(Math.PI * glint);
  const flick = 1 + 0.06 * Math.sin(t * 13.1) + 0.04 * Math.sin(t * 21.7);

  return (
    <ThreeCanvas width={W} height={H} gl={{antialias: false}} dpr={1} shadows>
      <EnableClipping />
      <BrandBackground fog={[16, 40]} />
      <CamRig cam={cam} sx={sh.x} sy={sh.y} offsetY={offsetY} />
      <StudioEnv warm={1} />
      <ambientLight intensity={0.22} color="#9db4d6" />
      <directionalLight position={[5, 9, 6]} intensity={1.3} color="#ffe6cc" castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-near={1} shadow-camera-far={30} />
      <directionalLight position={[-7, 4, -4]} intensity={0.8} color="#5ad1ff" />
      <pointLight position={[0, 1.1 + ball2Amt * 1.2, 0.2]} intensity={fireTotal * 9 * flick} distance={14} decay={2} color="#ff8a3d" />
      <pointLight position={[lerp(-1.6, 1.6, glint), 1.6, 1.4]} intensity={glintI * 14} distance={5} decay={2} color="#ffffff" />

      <Kitchen tiles={tiles} knob={knob} />

      {/* الطنجرة */}
      <mesh geometry={panGeo} castShadow receiveShadow position={[0, 0.03, 0]}>
        <meshStandardMaterial color="#c9ccd3" metalness={1} roughness={0.27} side={THREE.DoubleSide} clippingPlanes={[plane]} clipShadows />
      </mesh>
      <group position={[-1.12, 0.47, -0.2]} rotation={[0, 0.18, 0.12]}>
        <mesh position={[-0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.075, 0.09, 1.4, 24]} />
          <meshStandardMaterial color="#17191d" roughness={0.45} />
        </mesh>
        <mesh position={[-0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.07, 0.22, 16]} />
          <meshStandardMaterial color="#c9ccd3" metalness={1} roughness={0.3} />
        </mesh>
      </group>
      {/* الزيت */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[1.07, 0.97, 0.26, 96]} />
        <meshStandardMaterial color="#d99a2b" roughness={0.06} metalness={0.15} emissive="#ff7a1a" emissiveIntensity={0.12 + 0.18 * fireTotal}
          transparent opacity={0.9} side={THREE.DoubleSide} clippingPlanes={[plane]} depthWrite={false} />
      </mesh>
      {sec > 0.01 && (
        <mesh position={[0, 0.2, c + 0.002]}>
          <planeGeometry args={[2 * Math.sqrt(Math.max(0, 1.02 * 1.02 - c * c)), 0.26]} />
          <meshStandardMaterial color="#e3a535" emissive="#ff8a3d" emissiveIntensity={0.25} roughness={0.1} transparent opacity={0.5 * sec} depthWrite={false} />
        </mesh>
      )}

      {/* قطرة الموية ثم فقاعة البخار */}
      {dropIn > 0.01 && t < 13.2 && (
        <mesh position={[0.15, dropY, -0.05]} scale={[1, lerp(1.25, 1, P(t, 7.6, 8.2)), 1]}>
          <sphereGeometry args={[0.1, 32, 24]} />
          <meshStandardMaterial color="#5ad1ff" emissive="#1f7fb0" emissiveIntensity={0.6} roughness={0.05} transparent opacity={0.92 * dropIn * (1 - boil)} />
        </mesh>
      )}
      {t > 12.8 && bubR > 0.005 && (
        <mesh position={[0.15, bubY, -0.05]} scale={bubR}>
          <sphereGeometry args={[1, 48, 32]} />
          <meshStandardMaterial color="#eaf6ff" emissive="#9fdcff" emissiveIntensity={0.55} roughness={0.15} transparent opacity={0.5 + 0.3 * boil} depthWrite={false} />
        </mesh>
      )}

      {/* الكاسة وخيط الموية */}
      {cupGone < 0.99 && (
        <group position={cupPos} rotation={[0, 0, tilt * 1.9]}>
          <mesh geometry={cupGeo}>
            <meshStandardMaterial color="#ffffff" roughness={0.04} metalness={0} transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.06 + waterLevel / 2, 0]}>
            <cylinderGeometry args={[0.32, 0.31, waterLevel, 40]} />
            <meshStandardMaterial color="#5ad1ff" emissive="#1f7fb0" emissiveIntensity={0.35} transparent opacity={0.65} depthWrite={false} />
          </mesh>
        </group>
      )}
      {pour > 0.01 && (
        <mesh position={[0.25, lerp(1.6, 0.95, pour), 0.2]} scale={[1, pour, 1]}>
          <cylinderGeometry args={[0.04, 0.05, 1.3, 16]} />
          <meshStandardMaterial color="#8fe1ff" emissive="#2a9fd6" emissiveIntensity={0.6} transparent opacity={0.75} />
        </mesh>
      )}

      {/* المكعبات: ربع لتر ← 400 لتر */}
      {cubeA > 0.01 && (
        <group position={CUP_CUBE} scale={0.52 * cubeA}>
          <mesh>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#5ad1ff" emissive="#1f7fb0" emissiveIntensity={0.5} transparent opacity={0.8} roughness={0.1} />
          </mesh>
          <lineSegments geometry={edges}>
            <lineBasicMaterial color="#bfefff" />
          </lineSegments>
        </group>
      )}
      {cubeBOp > 0.01 && (
        <group position={cubeBPos} scale={cubeBSize}>
          <mesh>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#f2f8ff" emissive="#bfe2ff" emissiveIntensity={0.7} transparent opacity={0.3 * cubeBOp} depthWrite={false} roughness={0.6} />
          </mesh>
          <lineSegments geometry={edges}>
            <lineBasicMaterial color="#ffffff" transparent opacity={0.85 * cubeBOp} />
          </lineSegments>
        </group>
      )}

      {/* النار */}
      <Fire t={t} pos={[0, 0.32, 0]} amt={panFire * flick} radius={0.85} height={1.25} count={90} seed={1} size={0.55} tex={glow} />
      <Fire t={t} pos={[0, 0.32, 0]} amt={ball1 * 1.2} radius={1.15} height={lerp(1.5, 3.8, ball1)} count={150} seed={2} size={1.1} tex={glow} gain={0.3} />
      <Fire t={t} pos={[0, 0.4, 0]} amt={ball2Amt * 1.25} radius={lerp(1.3, 2.6, spread)} height={lerp(2.6, 5.0, spread) * ball2} count={190} seed={3} size={lerp(1.1, 1.6, spread)} tex={glow} gain={0.28} />
      <Fire t={t} pos={[0, -0.02, 0]} amt={gas * 0.8} radius={0.5} height={0.12} count={40} seed={4} size={0.12} tex={glow} color="#3d8fff" />
      <Fire t={t} pos={[HERO.x, HERO.y, HERO.z]} amt={heroFire} radius={0.03} height={lerp(0.25, 0.5, ignite)} count={34} seed={6} size={lerp(0.09, 0.16, ignite)} tex={glow} />
      <Smoke t={t} amt={smoke} tex={glow} pos={[0, 0.5, 0]} r={1.15} />

      {/* الرذاذ والقطرة البطلة */}
      <Dots positions={sprayPos} size={0.07} color="#ffc35a" opacity={sprayOp * (1 - ignite * 0.6)} tex={glow} />
      <Dots positions={sprayPos} size={lerp(0.06, 0.22, ignite)} color="#ff8a3d" opacity={sprayOp * ignite} tex={glow} additive />
      {heroOn > 0.01 && (
        <mesh position={heroP}>
          <sphereGeometry args={[0.07, 32, 24]} />
          <meshStandardMaterial color="#e5a534" roughness={0.05} metalness={0.1} emissive="#ff7a1a" emissiveIntensity={0.25 + 2.5 * heroFire} transparent opacity={heroOn} />
        </mesh>
      )}
      <Dots positions={oxyPos} size={0.045} color="#5ad1ff" opacity={oxyOp} tex={glow} additive />
      <Dots positions={lidOxyPos} size={0.09} color="#5ad1ff" opacity={lidOxyOp} tex={glow} additive />

      {/* الغطا */}
      {lidDown > 0.001 && (
        <group position={[0, lerp(2.6, 0.575, lidDown), 0]}>
          <mesh geometry={lidGeo} castShadow>
            <meshStandardMaterial color="#d3d6dc" metalness={1} roughness={0.18} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <sphereGeometry args={[0.11, 24, 16]} />
            <meshStandardMaterial color="#17191d" roughness={0.4} />
          </mesh>
        </group>
      )}

      <Post focus={[cam.tx, cam.ty, cam.tz]} focusRange={lerp(4, 1.2, P(t, 32.4, 34.0) * (1 - P(t, 39.5, 40.5)))} bokeh={1.6} bloom={0.85} bloomThreshold={0.8} />
    </ThreeCanvas>
  );
};
