import React, {useMemo} from 'react';
import * as THREE from 'three';
import {rng} from '../lib/anim';

/** ألوان: ذبانة البيت (رمادي) أو ذبانة الفاكهة (بني فاتح وعيون حمرا) */
export type FlyKind = 'house' | 'fruit';

const tex = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** عين مركّبة: شبكة سداسية صغيرة */
export const compoundEyeTexture = (base: string, line: string, cells = 46) => {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const r = S / cells / 1.6;
  const h = Math.sqrt(3) * r;
  g.strokeStyle = line; g.lineWidth = 1.2;
  for (let row = -1; row < S / h + 2; row++) {
    for (let col = -1; col < S / (1.5 * r) + 2; col++) {
      const x = col * 1.5 * r, y = row * h + (col % 2 ? h / 2 : 0);
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k;
        const px = x + r * Math.cos(a), py = y + r * Math.sin(a);
        if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.stroke();
      const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fill();
    }
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const wingTexture = () => {
  // أفقي: القاعدة على اليسار، الطرف على اليمين
  const W = 512, H = 256, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, 'rgba(200,230,255,0.28)');
  gr.addColorStop(0.5, 'rgba(255,220,250,0.2)');
  gr.addColorStop(1, 'rgba(210,255,230,0.25)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(40,30,25,0.8)'; g.lineWidth = 3;
  [0.12, 0.36, 0.62, 0.86].forEach((y1) => {
    g.beginPath(); g.moveTo(0, H * 0.5); g.quadraticCurveTo(W * 0.4, H * y1, W * 0.99, H * y1); g.stroke();
  });
  g.lineWidth = 2;
  [0.42, 0.7].forEach((x) => { g.beginPath(); g.moveTo(W * x, H * 0.2); g.lineTo(W * (x + 0.04), H * 0.8); g.stroke(); });
  return tex(c);
};

/** شكل الجناح (دمعة ممدودة)، طوله على x وقاعدته عند الأصل */
const wingGeometry = () => {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.bezierCurveTo(0.2, 0.17, 0.6, 0.17, 0.8, 0.05);
  sh.bezierCurveTo(0.86, -0.01, 0.82, -0.1, 0.7, -0.13);
  sh.bezierCurveTo(0.45, -0.17, 0.15, -0.08, 0, 0);
  const g = new THREE.ShapeGeometry(sh, 24);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 0.86, (pos.getY(i) + 0.17) / 0.34);
  g.rotateX(-Math.PI / 2);
  return g;
};

const stripes = (base: string, dark: string, n: number, vertical: boolean) => {
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  g.fillStyle = dark;
  for (let i = 0; i < n; i++) {
    const p = ((i + 0.5) / n) * S;
    if (vertical) g.fillRect(p - S / (n * 5), 0, S / (n * 2.5), S);
    else g.fillRect(0, p - S / (n * 4), S, S / (n * 2));
  }
  const r = rng(4);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = `rgba(0,0,0,${0.15 * r()})`;
    g.fillRect(r() * S, r() * S, 2, 2);
  }
  return tex(c);
};

export type FlyProps = {
  kind?: FlyKind;
  /** 0 = الجناحات مطوية، 1 = عم ترفرف */
  flap?: number;
  /** زمن (ثواني) عشان الرفرفة تمشي مع الفريم */
  t?: number;
  /** وضع الرجلين: 0 عادي، 1 مستعدة للنط لورا (تعديل وضع الجسم قبل الطيران) */
  crouch?: number;
  /** إظهار المخ جوا الراس (الراس بيصير شفاف) */
  brain?: number;
};

export const Fly: React.FC<FlyProps> = ({kind = 'house', flap = 0, t = 0, crouch = 0, brain = 0}) => {
  const fruit = kind === 'fruit';
  const eyeTex = useMemo(() => compoundEyeTexture(fruit ? '#b3261e' : '#7a2a1f', fruit ? '#6d120c' : '#3a120c'), [fruit]);
  const wingTex = useMemo(() => wingTexture(), []);
  const thoraxTex = useMemo(() => stripes(fruit ? '#b88a55' : '#5f5a53', fruit ? '#b88a55' : '#5f5a53', 1, true), [fruit]);
  const abdTex = useMemo(() => stripes(fruit ? '#c49a62' : '#7a6c55', fruit ? '#4a3420' : '#4a4034', 5, false), [fruit]);
  const wingGeo = useMemo(() => wingGeometry(), []);

  // رفرفة: الذبانة بترفرف مئات المرات بالثانية، فبنرسمها كجناح ضبابي بيتأرجح
  const flapA = flap * (0.9 * Math.sin(t * 2 * Math.PI * 23) + 0.2);
  const wingOpen = flap * 0.9;
  const headOp = 1 - 0.75 * brain;

  const legPose = (side: 1 | -1, i: 0 | 1 | 2) => {
    // i: 0 قدّام، 1 نص، 2 ورا
    const base = [-0.12, 0.02, 0.16][i];
    const yaw = [2.3, 1.55, 0.8][i] + crouch * [0.3, -0.1, -0.35][i];
    const lift = 0.35 - crouch * 0.2;
    return {pos: [base, -0.12, side * 0.16] as [number, number, number], yaw: -side * yaw, lift};
  };

  const bodyMat = (map: THREE.Texture) => <meshStandardMaterial map={map} roughness={0.55} metalness={0.1} />;
  const legMat = <meshStandardMaterial color={fruit ? '#8a6a45' : '#1f1b18'} roughness={0.6} />;

  return (
    <group>
      {/* الصدر */}
      <mesh scale={[0.3, 0.27, 0.27]} castShadow>
        <sphereGeometry args={[1, 40, 28]} />
        {bodyMat(thoraxTex)}
      </mesh>
      {/* البطن */}
      <mesh position={[0.42, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.24, 0.4, 0.3]} castShadow>
        <sphereGeometry args={[1, 40, 28]} />
        {bodyMat(abdTex)}
      </mesh>
      {/* الراس */}
      <group position={[-0.33, 0.02, 0]}>
        <mesh scale={[0.17, 0.22, 0.27]} castShadow>
          <sphereGeometry args={[1, 32, 24]} />
          <meshStandardMaterial color={fruit ? '#c49a62' : '#3a3530'} roughness={0.5} transparent={brain > 0} opacity={headOp} depthWrite={brain <= 0} />
        </mesh>
        {/* العيون المركّبة */}
        {[1, -1].map((s) => (
          <mesh key={s} position={[-0.02, 0.03, s * 0.15]} scale={[0.15, 0.19, 0.13]} castShadow>
            <sphereGeometry args={[1, 48, 32]} />
            <meshPhysicalMaterial map={eyeTex} roughness={0.3} clearcoat={1} clearcoatRoughness={0.15} transparent={brain > 0} opacity={headOp} depthWrite={brain <= 0} />
          </mesh>
        ))}
        {/* الخرطوم */}
        <mesh position={[-0.06, -0.2, 0]} rotation={[0, 0, 0.3]}>
          <cylinderGeometry args={[0.025, 0.04, 0.16, 10]} />
          {legMat}
        </mesh>
        {/* المخ */}
        {brain > 0.01 && (
          <mesh scale={[0.07, 0.08, 0.13]} renderOrder={5}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial color="#ffc48a" emissive="#ff8a3d" emissiveIntensity={1.1} roughness={0.5} transparent opacity={brain} depthTest={false} />
          </mesh>
        )}
      </group>
      {/* الجناحات */}
      {[1, -1].map((s) => (
        <group key={s} position={[0.02, 0.24, s * 0.06]} rotation={[0, -s * (0.32 + wingOpen * 0.8), 0]}>
          <mesh geometry={wingGeo} rotation={[-s * (0.08 + wingOpen * 0.5 + flapA), 0, 0.06]} scale={[1, 1, s]}>
            <meshStandardMaterial map={wingTex} transparent opacity={1 - flap * 0.55} side={THREE.DoubleSide} depthWrite={false} roughness={0.2} metalness={0.2} />
          </mesh>
        </group>
      ))}
      {/* الرجلين (ست) */}
      {([1, -1] as const).flatMap((s) => ([0, 1, 2] as const).map((i) => {
        const L = legPose(s, i);
        return (
          <group key={`${s}${i}`} position={L.pos} rotation={[0, L.yaw, 0]}>
            <group rotation={[0, 0, L.lift]}>
              <mesh position={[0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.022, 0.026, 0.32, 8]} />
                {legMat}
              </mesh>
              <group position={[0.32, 0, 0]} rotation={[0, 0, -1.9 + crouch * 0.25]}>
                <mesh position={[0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                  <cylinderGeometry args={[0.016, 0.02, 0.36, 8]} />
                  {legMat}
                </mesh>
                <group position={[0.36, 0, 0]} rotation={[0, 0, 0.9]}>
                  <mesh position={[0.07, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.01, 0.014, 0.14, 6]} />
                    {legMat}
                  </mesh>
                </group>
              </group>
            </group>
          </group>
        );
      }))}
    </group>
  );
};
