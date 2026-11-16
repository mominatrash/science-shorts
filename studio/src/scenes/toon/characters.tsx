import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Toon, Stick, FacePatch, useCanvasTex, useGeo, drawEye, drawYawnMouth, drawTear, brow, fill, stroke, INK} from './toon';
import {lerp} from '../../lib/anim';
import {Pose} from './perf';

/** جسم دوراني ناعم: منحنى spline عبر نقاط البروفايل (بدون تضليع) */
const pear = (pts: [number, number][]) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  return new THREE.LatheGeometry(c.getPoints(60).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 48);
};
type V3 = [number, number, number];
const v3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

let torsoGeo: THREE.LatheGeometry | null = null;
const getTorso = () => (torsoGeo ??= pear([
  [0, 0], [0.205, 0.0], [0.218, 0.05], [0.212, 0.3], [0.198, 0.55], [0.17, 0.72], [0.1, 0.81], [0, 0.84],
]));
let dogBodyGeo: THREE.LatheGeometry | null = null;
const getDogBody = () => (dogBodyGeo ??= pear([[0, 0], [0.17, 0.0], [0.23, 0.1], [0.24, 0.25], [0.2, 0.42], [0.13, 0.53], [0, 0.57]]));

/* ───────────────────────── الشخص ───────────────────────── */

export type HairStyle = 'curly' | 'short' | 'long' | 'hat' | 'bun';
export type PersonLook = {shirt: string; hair: string; style?: HairStyle; band?: string; glasses?: boolean; hat?: string};

const PersonFace: React.FC<{p: Pose; r: number; size: number; glasses?: boolean; opacity: number}> = ({p, r, size, glasses, opacity}) => {
  const close = Math.min(1, p.eyes);
  const lx = p.lx ?? 0, ly = p.ly ?? 0, puff = p.puff ?? 0, wow = p.wow ?? 0, smile = p.smile ?? 0;
  const key = [p.mouth, close, p.brows, p.smack, lx, ly, puff, wow, smile].map((v) => v.toFixed(3)).join('_') + (glasses ? 'g' : '');
  const tex = useCanvasTex(size, (g, s) => {
    const k = s / 512, cx = s / 2;
    // خدود (بتنفخ وبتحمرّ بالمقاومة)
    g.globalAlpha = 0.16 + 0.2 * p.mouth + 0.35 * puff;
    const cr = 34 + 26 * puff;
    fill(g, '#ff8f9a', () => { g.ellipse(cx - (118 + 8 * puff) * k, 322 * k, cr * k, (20 + 18 * puff) * k, 0, 0, 7); });
    fill(g, '#ff8f9a', () => { g.ellipse(cx + (118 + 8 * puff) * k, 322 * k, cr * k, (20 + 18 * puff) * k, 0, 0, 7); });
    g.globalAlpha = 1;
    const b = Math.max(p.brows, wow * 0.8);
    const by = (212 - 28 * b) * k;
    // بالمقاومة الحواجب بتتعقّد لتحت بالنص
    const knit = puff * 16;
    brow(g, cx - 118 * k, by + 6 * k, cx - 36 * k, by - 12 * k * b + 4 * k + knit * k, 10 * k, 13 * k, 22 * k);
    brow(g, cx + 118 * k, by + 6 * k, cx + 36 * k, by - 12 * k * b + 4 * k + knit * k, 10 * k, 13 * k, 22 * k);
    const ex = lx * 14 * k, ey = ly * 10 * k;
    drawEye(g, cx - 74 * k + ex, 268 * k + ey, close, k * 1.3, -1);
    drawEye(g, cx + 74 * k + ex, 268 * k + ey, close, k * 1.3, 1);
    if (glasses) {
      stroke(g, 7 * k, () => { g.ellipse(cx - 76 * k, 268 * k, 48 * k, 42 * k, 0, 0, 7); });
      stroke(g, 7 * k, () => { g.ellipse(cx + 76 * k, 268 * k, 48 * k, 42 * k, 0, 0, 7); });
      stroke(g, 7 * k, () => { g.moveTo(cx - 28 * k, 262 * k); g.quadraticCurveTo(cx, 250 * k, cx + 28 * k, 262 * k); });
    }
    drawTear(g, cx + 118 * k, 300 * k, Math.max(0, (p.mouth - 0.8) * 4, puff * 1.2 - 0.3), k);
    if (puff > 0.05 && p.mouth < 0.1) {
      // تم مزموم بقوة (متموّج)
      stroke(g, 9 * k, () => {
        g.moveTo(cx - 30 * k, 366 * k);
        g.bezierCurveTo(cx - 12 * k, 356 * k, cx + 4 * k, 376 * k, cx + 30 * k, 364 * k);
      });
    } else if (p.mouth < 0.08 && (p.smack > 0.05 || wow > 0.05)) {
      const sv = Math.max(p.smack, wow);
      fill(g, '#3d0d16', () => g.ellipse(cx, 366 * k, (12 + 8 * sv) * k * 1.2, (5 + 16 * sv) * k * 1.2, 0, 0, 7));
      stroke(g, 9 * k, () => g.ellipse(cx, 366 * k, (12 + 8 * sv) * k * 1.2, (5 + 16 * sv) * k * 1.2, 0, 0, 7));
    } else if (p.mouth < 0.08 && smile > 0.05) {
      stroke(g, 9 * k, () => { g.moveTo(cx - (22 + 16 * smile) * k, 360 * k); g.quadraticCurveTo(cx, (372 + 22 * smile) * k, cx + (22 + 16 * smile) * k, 358 * k); });
    } else drawYawnMouth(g, cx, 364 * k, p.mouth, k * 1.25);
  }, key);
  return <FacePatch r={r} map={tex} opacity={opacity} />;
};

/** شعر كرتوني بأكتر من ستايل */
const Hair: React.FC<{r: number; color: string; style: HairStyle; hat?: string; opacity: number}> = ({r, color, style, hat, opacity}) => {
  const tufts = useMemo(() => {
    const out: V3[] = [];
    const th = 1.08;
    for (let i = 0; i <= 10; i++) {
      const ph = -0.25 + (i / 10) * (Math.PI + 0.5);
      out.push([r * 1.02 * Math.sin(th) * Math.cos(ph), r * 1.02 * Math.cos(th), r * 1.02 * Math.sin(th) * Math.sin(ph)]);
    }
    return out;
  }, [r]);
  if (style === 'hat') {
    return (
      <group rotation={[-0.12, 0, 0]}>
        <Toon color={color} line={0.9} opacity={opacity} rotation={[-0.5, 0, 0]}>
          <sphereGeometry args={[r * 1.03, 40, 20, 0, Math.PI * 2, 0, 1.25]} />
        </Toon>
        <Toon color={hat ?? '#c0392b'} line={1} opacity={opacity}>
          <sphereGeometry args={[r * 1.07, 40, 20, 0, Math.PI * 2, 0, 0.95]} />
        </Toon>
        {/* حافة الكاب لقدّام */}
        <Toon color={hat ?? '#c0392b'} line={0.9} opacity={opacity} position={[0, r * 0.6, r * 0.62]} rotation={[0.25, 0, 0]} scale={[r * 0.75, r * 0.05, r * 0.5]}>
          <sphereGeometry args={[1, 24, 12]} />
        </Toon>
      </group>
    );
  }
  return (
    <group rotation={[-0.42, 0, 0.06]}>
      <Toon color={color} line={1} opacity={opacity}>
        <sphereGeometry args={[r * 1.045, 40, 20, 0, Math.PI * 2, 0, style === 'short' ? 1.0 : 1.1]} />
      </Toon>
      {style === 'curly' && tufts.map((q, i) => (
        <Toon key={i} color={color} line={0.83} position={q} scale={[1, 0.8, 1]} opacity={opacity}>
          <sphereGeometry args={[r * (0.16 + 0.03 * ((i * 7) % 3)), 14, 10]} />
        </Toon>
      ))}
      {style === 'short' && (
        <Toon color={color} line={0.9} opacity={opacity} position={[r * 0.28, r * 0.6, r * 0.62]} rotation={[0.4, 0, -0.6]} scale={[r * 0.42, r * 0.2, r * 0.22]}>
          <sphereGeometry args={[1, 20, 12]} />
        </Toon>
      )}
      {(style === 'long' || style === 'bun') && (
        <>
          {style === 'long' && (
            <Toon color={color} line={1} opacity={opacity} position={[0, -r * 0.25, -r * 0.42]} rotation={[0.42, 0, 0]} scale={[r * 1.08, r * 1.2, r * 0.55]}>
              <sphereGeometry args={[1, 32, 20]} />
            </Toon>
          )}
          {style === 'bun' && (
            <Toon color={color} line={1} opacity={opacity} position={[0, r * 1.05, -r * 0.2]}>
              <sphereGeometry args={[r * 0.36, 24, 16]} />
            </Toon>
          )}
          <Toon color={color} line={0.9} opacity={opacity} position={[-r * 0.3, r * 0.55, r * 0.66]} rotation={[0.5, 0, 0.5]} scale={[r * 0.45, r * 0.18, r * 0.2]}>
            <sphereGeometry args={[1, 20, 12]} />
          </Toon>
        </>
      )}
    </group>
  );
};

// أبعاد الشخص (نسب المرجع: جسم أنبوبي نحيف بعرض ~65% من الراس، إجرين طوال)
export const HR = 0.36;
const HIP = 0.72;
const TORSO_H = 0.84;
export const SEAT = 0.46;

/** مركز الراس (بإحداثيات الشخص) — للكاميرا والمؤثرات */
export const headCenter = (sit = 0): V3 => [0, lerp(HIP, SEAT, sit) - 0.02 + TORSO_H + 0.25, 0];

/**
 * شخص كرتوني: راس كرة بيضا + وجه مرسوم، جسم ثوب نحيف، إيدين وإجرين خطوط سودا.
 * القدمين على y=0، وجهه لـ+z. كل الحركة من pose.
 * sit: 0 واقف، 1 قاعد على كرسي ارتفاعه SEAT. ghost: الراس بيصير شفاف (منشوف المخ).
 * bust: بدون إجرين (للحشود). children: بتنحط جوا الراس (المخ مثلاً).
 */
export const Person: React.FC<{p: Pose; look: PersonLook; sit?: number; ghost?: number; bust?: boolean; tex?: number; children?: React.ReactNode}> = ({p, look, sit = 0, ghost = 0, bust = false, tex = 512, children}) => {
  const a = p.arms, cv = p.cover ?? 0;
  const swing = Math.sin(p.chest * 2) * 0.006;
  const hipY = lerp(HIP, SEAT, sit);
  const arm = (s: 1 | -1): V3[] => {
    const sh: V3 = [0.165 * s, 0.7, 0];
    // عادي (أو بالحضن إذا قاعد) ← عالتم ← فوق
    let elbow = v3([0.285 * s, 0.47 + swing, 0.06], [0.27 * s, 0.42, 0.2], sit);
    let hand = v3([0.3 * s, 0.25 + swing, 0.11], [0.16 * s, 0.24, 0.32], sit);
    elbow = v3(elbow, [0.3 * s, 0.68, 0.32], cv);
    hand = v3(hand, [0.055 * s, 0.96, 0.4], cv);
    elbow = v3(elbow, [0.5 * s, 1.0, 0.0], a);
    hand = v3(hand, [0.42 * s, 1.52, -0.02], a);
    const arc = Math.sin(Math.PI * Math.min(1, Math.max(0, a)));
    elbow[0] += 0.12 * arc * s; hand[0] += 0.28 * arc * s; hand[2] += 0.06 * arc;
    if (cv > 0) hand[0] += Math.sin(p.chest * 40) * 0.006 * cv;
    return [sh, elbow, hand];
  };
  const L = arm(-1), Rt = arm(1);
  const breathe = (p.chest - 0.5) * 0.014;
  const headOp = 1 - 0.9 * ghost;
  const legs = (s: 1 | -1): V3[] => sit > 0.5
    ? [[0.075 * s, hipY + 0.02, 0], [0.09 * s, SEAT, 0.36], [0.1 * s, 0.04, 0.4]]
    : [[0.075 * s, HIP + 0.02, 0], [0.088 * s, 0.37, 0.015], [0.1 * s, 0.04, 0.01]];
  const footZ = sit > 0.5 ? 0.44 : 0.05;
  return (
    <group>
      {!bust && (
        <>
          <Stick pts={legs(-1)} r={0.019} />
          <Stick pts={legs(1)} r={0.019} />
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0.11 * s, 0.028, footZ]} scale={[0.055, 0.028, 0.085]} castShadow>
              <sphereGeometry args={[1, 14, 10]} /><meshBasicMaterial color={INK} />
            </mesh>
          ))}
        </>
      )}
      <group position={[0, hipY, 0]} rotation={[p.arch, 0, p.sway]}>
        <group position={[0, -0.02, 0]} scale={[1 + breathe * 0.5, 1 + breathe, 0.82]}>
          <Toon color={look.shirt} geometry={getTorso()} line={1.08} />
          <Toon color={look.band ?? '#3b2a1f'} line={0.7} position={[0, 0.27, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.212, 0.018, 8, 40]} />
          </Toon>
        </group>
        <mesh position={[0, 0.25, 0.178]} castShadow>
          <boxGeometry args={[0.05, 0.04, 0.012]} />
          <meshStandardMaterial color="#e8b04a" metalness={0.8} roughness={0.3} />
        </mesh>
        <Stick pts={L} r={0.017} />
        <Stick pts={Rt} r={0.017} />
        <mesh position={L[2]} castShadow><sphereGeometry args={[0.04, 14, 10]} /><meshBasicMaterial color={INK} /></mesh>
        <mesh position={Rt[2]} castShadow><sphereGeometry args={[0.04, 14, 10]} /><meshBasicMaterial color={INK} /></mesh>
        <group position={[0, TORSO_H - 0.04, 0]} rotation={[p.head + p.nod * 0.3, p.turn ?? 0, -p.sway * 0.6]}>
          <group position={[0, 0.27, 0]} scale={[1 - 0.02 * p.mouth + 0.03 * (p.puff ?? 0), 1 + 0.045 * p.mouth, 1]}>
            <Toon color="#fbfaf6" line={1.3} opacity={headOp} shadow={ghost < 0.3} keepLine>
              <sphereGeometry args={[HR, 48, 36]} />
            </Toon>
            <PersonFace p={p} r={HR} size={tex} glasses={look.glasses} opacity={1 - Math.min(1, ghost * 4)} />
            <Hair r={HR} color={look.hair} style={look.style ?? 'curly'} hat={look.hat} opacity={1 - Math.min(1, ghost * 2.5)} />
            {children}
          </group>
        </group>
      </group>
    </group>
  );
};

/* ───────────────────────── الكلب ───────────────────────── */

/** تثاؤب كلب صغير ولطيف: "o" مدوّرة ولسان مرفوع */
const drawDogYawn = (g: CanvasRenderingContext2D, cx: number, cy: number, y: number, k: number) => {
  const w = (13 + 24 * y) * k, h = (7 + 34 * y) * k;
  const yy = cy + h * 0.35;
  fill(g, '#4a1520', () => g.ellipse(cx, yy, w, h, 0, 0, 7));
  g.save();
  g.beginPath(); g.ellipse(cx, yy, w, h, 0, 0, 7); g.clip();
  fill(g, '#ff8fa0', () => g.ellipse(cx, yy + h * 0.62, w * 0.78, h * 0.5, 0, 0, 7));
  stroke(g, 2.5 * k, () => { g.moveTo(cx, yy + h * 0.3); g.lineTo(cx, yy + h * 0.75); }, '#d0566a');
  g.restore();
  stroke(g, 7 * k, () => g.ellipse(cx, yy, w, h, 0, 0, 7));
};

const DogFace: React.FC<{p: Pose; r: number; size: number; muzzle: string}> = ({p, r, size, muzzle}) => {
  const close = Math.min(1, p.eyes);
  const lx = p.lx ?? 0;
  const key = [p.mouth, close, p.brows, p.smack, lx].map((v) => v.toFixed(3)).join('_') + muzzle;
  const tex = useCanvasTex(size, (g, s) => {
    const k = s / 512, cx = s / 2;
    fill(g, muzzle, () => g.ellipse(cx, 370 * k, 118 * k, 90 * k, 0, 0, 7));
    const b = p.brows;
    brow(g, cx - 106 * k, (136 - 14 * b) * k, cx - 50 * k, (128 - 18 * b) * k, 6 * k, 10 * k, 15 * k);
    brow(g, cx + 106 * k, (136 - 14 * b) * k, cx + 50 * k, (128 - 18 * b) * k, 6 * k, 10 * k, 15 * k);
    drawEye(g, cx - 74 * k + lx * 12 * k, 186 * k, close, k * 1.1, -1);
    drawEye(g, cx + 74 * k + lx * 12 * k, 186 * k, close, k * 1.1, 1);
    g.globalAlpha = 0.22;
    fill(g, '#ff8f9a', () => g.ellipse(cx - 108 * k, 270 * k, 24 * k, 14 * k, 0, 0, 7));
    fill(g, '#ff8f9a', () => g.ellipse(cx + 108 * k, 270 * k, 24 * k, 14 * k, 0, 0, 7));
    g.globalAlpha = 1;
    if (p.mouth < 0.06) {
      const sm = p.smack;
      stroke(g, 7 * k, () => {
        g.moveTo(cx, 352 * k); g.lineTo(cx, 370 * k);
        g.moveTo(cx - 30 * k, 366 * k); g.quadraticCurveTo(cx - 14 * k, 382 * k, cx, 370 * k);
        g.quadraticCurveTo(cx + 14 * k, 382 * k, cx + 30 * k, 366 * k);
      });
      if (sm > 0.05) {
        fill(g, '#ff8fa0', () => g.ellipse(cx, (376 + 8 * sm) * k, 11 * k, 12 * sm * k, 0, 0, 7));
        stroke(g, 4 * k, () => g.ellipse(cx, (376 + 8 * sm) * k, 11 * k, 12 * sm * k, 0, 0, 7));
      }
    } else {
      drawDogYawn(g, cx, 368 * k, p.mouth, k);
    }
  }, key);
  return <FacePatch r={r} map={tex} span={1.9} />;
};

export type DogLook = {fur: string; ear: string; muzzle?: string; collar?: string};
export const DOG_LOOKS: DogLook[] = [
  {fur: '#e0a463', ear: '#7d4a2b'},
  {fur: '#f1e6d2', ear: '#8a6a4f', muzzle: '#ffffff', collar: '#5ad1ff'},
  {fur: '#5b4033', ear: '#2e211a', muzzle: '#d9b48c', collar: '#ff8a3d'},
  {fur: '#c9824a', ear: '#f1e6d2'},
  {fur: '#3a3633', ear: '#1e1b19', muzzle: '#d8c2a0', collar: '#5ad1ff'},
  {fur: '#e8c27e', ear: '#b07a3e', collar: '#ff8a3d'},
  {fur: '#9a9893', ear: '#5c5a57', muzzle: '#eeeeee'},
];

/** كلب كرتوني قاعد: راس كرة + خشم بارز + أدنين مدلّاية + طوق. وجهه لـ+z */
export const Dog: React.FC<{p: Pose; t: number; look?: DogLook; wag?: number; turn?: number; tex?: number}> = ({p, t, look = DOG_LOOKS[0], wag = 1, turn = 0, tex = 512}) => {
  const R = 0.27;
  const fur = look.fur, ear = look.ear, muzzle = look.muzzle ?? '#f7e6c8';
  const w = Math.round(Math.sin(t * 8.5) * 0.11 * wag * 200) / 200;
  const tail = useGeo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.12, -0.17), new THREE.Vector3(0.05 + w * 0.5, 0.22, -0.34),
      new THREE.Vector3(0.06 + w, 0.42, -0.38), new THREE.Vector3(0.02 + w * 1.4, 0.52, -0.32),
    ]);
    return new THREE.TubeGeometry(c, 20, 0.032, 8, false);
  }, String(w));
  const breathe = (p.chest - 0.5) * 0.02;
  const earRot = (s: number) => (0.28 + 0.32 * p.mouth) * s - p.shake * 1.8 + p.sway;
  return (
    <group>
      <group position={[0, 0.02, 0]} rotation={[0.16, 0, 0]} scale={[1 + breathe * 0.6, 1 + breathe, 1 + breathe * 0.6]}>
        <Toon color={fur} geometry={getDogBody()} line={1} />
      </group>
      <Toon color={muzzle} line={0.75} position={[0, 0.36, 0.16]} scale={[0.12, 0.16, 0.07]}>
        <sphereGeometry args={[1, 20, 14]} />
      </Toon>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Toon color={fur} line={0.92} position={[0.17 * s, 0.14, -0.04]} scale={[0.85, 1, 1.15]}>
            <sphereGeometry args={[0.15, 20, 14]} />
          </Toon>
          <Toon color={muzzle} line={0.75} position={[0.2 * s, 0.03, 0.1]} scale={[0.06, 0.035, 0.1]}>
            <sphereGeometry args={[1, 14, 10]} />
          </Toon>
          <Toon color={fur} line={0.83} position={[0.085 * s, 0.18, 0.15]}>
            <cylinderGeometry args={[0.045, 0.05, 0.34, 14]} />
          </Toon>
          <Toon color={muzzle} line={0.75} position={[0.09 * s, 0.025, 0.18]} scale={[0.06, 0.035, 0.08]}>
            <sphereGeometry args={[1, 14, 10]} />
          </Toon>
        </group>
      ))}
      <Toon color={fur} geometry={tail} line={0.75} />
      <Toon color={look.collar ?? '#ff4d5e'} line={0.67} position={[0, 0.57, 0.03]} rotation={[Math.PI / 2 - 0.2, 0, 0]}>
        <torusGeometry args={[0.13, 0.026, 8, 32]} />
      </Toon>
      <group position={[0, 0.535, 0.16]} rotation={[0, 0, p.shake * 2 + p.sway * 3]}>
        <mesh position={[0, -0.035, 0.01]} rotation={[Math.PI / 2 - 0.15, 0, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.012, 20]} />
          <meshStandardMaterial color="#f2b84b" metalness={0.9} roughness={0.25} />
        </mesh>
      </group>
      <group position={[0, 0.66, 0.05]} rotation={[p.head * 0.6 + p.nod * 0.4, turn + (p.turn ?? 0), -0.05 + p.shake + p.sway * 0.8]}>
        <group position={[0, 0.2, 0.02]} scale={[1, 1 + 0.03 * p.mouth, 1]}>
          <Toon color={fur} line={1.17}>
            <sphereGeometry args={[R, 48, 36]} />
          </Toon>
          <DogFace p={p} r={R} size={tex} muzzle={muzzle} />
          <group position={[0, 0.02 + 0.006 * p.mouth, 0.16]} rotation={[-0.1 * p.mouth, 0, 0]}>
            <Toon color={muzzle} line={0.92} shadow={false} position={[0, -0.05, 0.075]} scale={[0.115, 0.08, 0.1]}>
              <sphereGeometry args={[1, 20, 14]} />
            </Toon>
            <mesh position={[0, -0.02, 0.17]} scale={[0.042, 0.03, 0.03]}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color="#120d0b" roughness={0.25} />
            </mesh>
          </group>
          {[-1, 1].map((s) => (
            <group key={s} position={[0.2 * s, 0.14, -0.02]} rotation={[0, 0, earRot(s)]}>
              <Toon color={ear} line={0.92} shadow={false} position={[0.02 * s, -0.15, 0]} scale={[0.08, 0.17, 0.045]}>
                <sphereGeometry args={[1, 20, 14]} />
              </Toon>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};
