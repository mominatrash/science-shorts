import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {Toon, FacePatch, useCanvasTex, useGeo, fill, stroke, INK} from '../toon/toon';
import {rbox} from '../toon/world';
import {rng} from '../../lib/anim';

/**
 * بطل حلقة التنميل (ep20) — شخصية كرتونية للكبار، مختلفة عن شخصيات التثاؤب:
 * جسم بنسب بالغ، إيدين وإجرين بحجم (مش خطوط) عشان نقدر نشوف الأعصاب جواتهن بوضع الأشعة،
 * راس بلون البشرة بوجه مرسوم بالحبر (بلا خدود وردية)، هودي غامق وسماعات عالرقبة.
 * كل المفاصل بإحداثيات الشخص (وجهه لـ+z، الأرض y=0).
 */

export type V3 = [number, number, number];
export type HeroLook = {
  skin: string; hair: string; top: string; topDark: string; pants: string; shoes: string;
  hood?: boolean; phones?: boolean; coat?: boolean; glasses?: boolean; mustache?: boolean; tie?: string;
};
export type HeroFace = {open: number; brow: number; mouth: number; wince: number; lx: number; ly: number};
export type HeroPose = {
  pelvis: V3; neck: V3; head: V3;
  kneeL: V3; ankleL: V3; footL: V3; kneeR: V3; ankleR: V3; footR: V3;
  elbowL: V3; handL: V3; elbowR: V3; handR: V3;
  face: HeroFace;
  /** كف لفوق (1) أو لتحت (-1) لكل إيد، إذا مش محدد بيتحسب تلقائي */
  palmL?: number; palmR?: number;
  /** مسكة قلم/إبرة بين الإبهام والسبابة */
  pinchR?: boolean;
};

export const HERO_LOOK: HeroLook = {skin: '#d9a07c', hair: '#17130f', top: '#2b3242', topDark: '#1e2431', pants: '#3a4a66', shoes: '#ece8e0', hood: true, phones: true};
export const SCIENTIST_LOOK: HeroLook = {skin: '#e6b391', hair: '#5a4632', top: '#f1efe9', topDark: '#d8d4cb', pants: '#4a4236', shoes: '#3a2a1e', coat: true, glasses: true, mustache: true, tie: '#7a2f2a'};

const V = (a: V3) => new THREE.Vector3(...a);
export const mid = (a: V3, b: V3, k = 0.5, push: V3 = [0, 0, 0]): V3 => [a[0] + (b[0] - a[0]) * k + push[0], a[1] + (b[1] - a[1]) * k + push[1], a[2] + (b[2] - a[2]) * k + push[2]];
const keyOf = (pts: V3[]) => pts.map((p) => p.map((v) => v.toFixed(3)).join(',')).join('|');

/** نقاط الإجر: نقاط إضافية حوالين الركبة عشان الثنية تطلع ضيقة وعضوية مش "U" عريضة */
export const legPts = (hip: V3, knee: V3, ankle: V3): V3[] => [hip, mid(hip, knee, 0.5), mid(hip, knee, 0.86), knee, mid(knee, ankle, 0.14), mid(knee, ankle, 0.55), ankle];

/** اتجاه الحوض من الحوض للرقبة */
const pelvisQ = (p: {pelvis: V3; neck: V3}) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(p.neck).sub(V(p.pelvis)).normalize());

/** طرف بحجم: أنبوب على منحنى ناعم، ونصف قطره بيتغيّر على طوله */
const limbGeo = (pts: V3[], rad: (u: number) => number, seg = 56, radial = 20) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
  const g = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const p = g.getAttribute('position');
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const r = rad(i / seg);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
};

const Limb: React.FC<{pts: V3[]; rad: (u: number) => number; color: string; op: number; line?: number; map?: THREE.Texture}> = ({pts, rad, color, op, line = 1, map}) => {
  const geo = useGeo(() => limbGeo(pts, rad), keyOf(pts) + rad(0).toFixed(3) + rad(1).toFixed(3));
  return <Toon geometry={geo} color={map ? '#ffffff' : color} map={map ?? null} line={line} opacity={op} keepLine />;
};

/** جسم دوراني (بروفايل [نصف قطر، ارتفاع 0..1]) */
const lathe = (pts: [number, number][]) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  const g = new THREE.LatheGeometry(c.getPoints(64).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y)), 64);
  g.rotateY(Math.PI); // الدرزة لورا، وقدّام (+z) عند u=0.5
  return g;
};
let hoodieGeo: THREE.LatheGeometry | null = null;
const getHoodie = () => (hoodieGeo ??= lathe([[0, -0.06], [0.1, -0.15], [0.15, -0.235], [0.166, -0.245], [0.172, -0.2], [0.168, 0.0], [0.16, 0.3], [0.168, 0.6], [0.17, 0.7], [0.162, 0.84], [0.12, 0.95], [0.075, 0.995], [0.066, 1.0]]));
let coatGeo: THREE.LatheGeometry | null = null;
const getCoat = () => (coatGeo ??= lathe([[0, -0.55], [0.19, -0.55], [0.18, -0.3], [0.165, 0.0], [0.158, 0.35], [0.172, 0.7], [0.15, 0.9], [0.07, 1.0], [0, 1.0]]));

/* ───────────── خامات الملابس (مرسومة بالحبر) ───────────── */

const shade = (c: string, k: number) => new THREE.Color(c).multiplyScalar(k).getStyle();

/** هودي: جيبة كنغر، حاشية وأكمام مضلّعة، طيّات، ولوغو برتقالي صغير. u حوالين (0.5 = قدّام)، v من تحت لفوق */
const useHoodieTex = (look: HeroLook) => useCanvasTex(1024, (g, S) => {
  const X = (u: number) => u * S, Y = (v: number) => (1 - v) * S;
  g.fillStyle = look.top;
  g.fillRect(0, 0, S, S);
  // تدرّج قماش خفيف
  const rr = rng(5);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(255,255,255,${0.012 + rr() * 0.012})`;
    g.fillRect(rr() * S, rr() * S, 2, 6);
  }
  if (look.coat) {
    // جاكيت مختبر: فتحة بالنص، أزرار، جيبة صدر وجيبتين تحت
    stroke(g, 5, () => { g.moveTo(X(0.5), Y(0.92)); g.lineTo(X(0.5), Y(0.0)); });
    for (let i = 0; i < 4; i++) fill(g, '#c9c4b8', () => g.arc(X(0.515), Y(0.78 - i * 0.14), 9, 0, 7));
    stroke(g, 4, () => { g.rect(X(0.56), Y(0.8), X(0.08), 70); });
    [0.36, 0.58].forEach((u) => stroke(g, 4, () => { g.rect(X(u), Y(0.42), X(0.08), 90); }));
    stroke(g, 3, () => { g.moveTo(X(0.42), Y(0.97)); g.lineTo(X(0.49), Y(0.62)); g.moveTo(X(0.58), Y(0.97)); g.lineTo(X(0.51), Y(0.62)); }, shade(look.top, 0.6));
    return;
  }
  const dark = look.topDark;
  // حاشية مضلّعة تحت
  g.fillStyle = dark;
  g.fillRect(0, Y(0.1), S, Y(0) - Y(0.1));
  g.strokeStyle = shade(dark, 0.7);
  g.lineWidth = 2;
  for (let x = 0; x < S; x += 9) { g.beginPath(); g.moveTo(x, Y(0.1)); g.lineTo(x, S); g.stroke(); }
  stroke(g, 5, () => { g.moveTo(0, Y(0.1)); g.lineTo(S, Y(0.1)); });
  // جيبة الكنغر
  const p0 = 0.41, p1 = 0.59, pc = shade(look.top, 0.5); g.save(); g.translate(0, -S * 0.04);
  stroke(g, 3, () => { g.moveTo(X(p0 + 0.03), Y(0.33)); g.quadraticCurveTo(X(0.5), Y(0.345), X(p1 - 0.03), Y(0.33)); }, pc);
  // فتحات الإيدين بالجيبة
  stroke(g, 3.5, () => { g.moveTo(X(p0 + 0.03), Y(0.33)); g.quadraticCurveTo(X(p0 - 0.005), Y(0.24), X(p0), Y(0.13)); }, pc);
  stroke(g, 3.5, () => { g.moveTo(X(p1 - 0.03), Y(0.33)); g.quadraticCurveTo(X(p1 + 0.005), Y(0.24), X(p1), Y(0.13)); }, pc);
  g.restore();
  // درزات جوانب ودرزة كتف
  [0.25, 0.75].forEach((u) => stroke(g, 3, () => { g.moveTo(X(u), Y(0.09)); g.lineTo(X(u), Y(0.8)); }, shade(look.top, 0.6)));
  // طيّات عند الخصر والإبطين
  const crease = (u: number, v: number, w: number, h: number) => stroke(g, 3, () => { g.moveTo(X(u), Y(v)); g.quadraticCurveTo(X(u + w * 0.5), Y(v + h), X(u + w), Y(v)); }, shade(look.top, 0.55));
  crease(0.3, 0.55, 0.06, 0.03); crease(0.64, 0.55, 0.06, 0.03); crease(0.28, 0.2, 0.05, 0.025); crease(0.67, 0.2, 0.05, 0.025);
  crease(0.42, 0.62, 0.05, -0.02); crease(0.54, 0.66, 0.04, -0.02);
  // لوغو صغير برتقالي عالصدر
  fill(g, '#ff8a3d', () => g.arc(X(0.565), Y(0.68), 15, 0, 7));
  fill(g, look.top, () => g.arc(X(0.565), Y(0.68), 7, 0, 7));
}, 'hoodie' + look.top + (look.coat ? 'c' : ''));

/** كم: كفّ مضلّع عند الرسغ، وطيّات عند الكوع. u على طول الكم (0 كتف، 1 رسغ) */
const useSleeveTex = (look: HeroLook) => useCanvasTex(512, (g, S) => {
  g.fillStyle = look.top;
  g.fillRect(0, 0, S, S);
  if (!look.coat) {
    g.fillStyle = look.topDark;
    g.fillRect(S * 0.9, 0, S * 0.1, S);
    g.strokeStyle = shade(look.topDark, 0.7);
    g.lineWidth = 2;
    for (let y = 0; y < S; y += 8) { g.beginPath(); g.moveTo(S * 0.9, y); g.lineTo(S, y); g.stroke(); }
    stroke(g, 4, () => { g.moveTo(S * 0.9, 0); g.lineTo(S * 0.9, S); });
  }
  const c = shade(look.top, 0.55);
  [[0.48, 0.15], [0.52, 0.35], [0.47, 0.6], [0.55, 0.8], [0.7, 0.2], [0.3, 0.7]].forEach(([u, v]) => stroke(g, 3, () => { g.moveTo(S * (u - 0.025), S * v); g.quadraticCurveTo(S * u, S * (v + 0.06), S * (u + 0.025), S * (v + 0.1)); }, c));
  stroke(g, 2.5, () => { g.moveTo(0, S * 0.5); g.lineTo(S * 0.9, S * 0.5); }, shade(look.top, 0.65));
}, 'sleeve' + look.top);

/** جينز: درزة جانبية مزدوجة، طيّات عند الركبة، وطرف مثني عند الكاحل. u على الطول (0 ورك، 1 كاحل) */
const useJeansTex = (look: HeroLook) => useCanvasTex(512, (g, S) => {
  g.fillStyle = look.pants;
  g.fillRect(0, 0, S, S);
  // نسيج دنيم مايل
  g.strokeStyle = 'rgba(255,255,255,0.05)';
  g.lineWidth = 1;
  for (let i = -S; i < S * 2; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S * 0.4, S); g.stroke(); }
  const c = shade(look.pants, 0.55);
  [[0.45, 0.1], [0.5, 0.4], [0.47, 0.62], [0.52, 0.85], [0.2, 0.45], [0.75, 0.55]].forEach(([u, v]) => stroke(g, 3, () => { g.moveTo(S * (u - 0.03), S * v); g.quadraticCurveTo(S * u, S * (v + 0.05), S * (u + 0.03), S * (v + 0.09)); }, c));
  // طرف مثني
  g.fillStyle = shade(look.pants, 1.25);
  g.fillRect(S * 0.93, 0, S * 0.07, S);
  stroke(g, 4, () => { g.moveTo(S * 0.93, 0); g.lineTo(S * 0.93, S); });
}, 'jeans' + look.pants);

/** جذع بين الحوض والرقبة */
const Torso: React.FC<{pelvis: V3; neck: V3; look: HeroLook; op: number}> = ({pelvis, neck, look, op}) => {
  const tex = useHoodieTex(look);
  const a = V(pelvis), b = V(neck);
  const d = b.clone().sub(a);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return (
    <group position={pelvis} quaternion={q}>
      <group scale={[1, len, look.coat ? 0.74 : 0.7]}>
        <Toon geometry={look.coat ? getCoat() : getHoodie()} color="#ffffff" map={tex} line={1.1} opacity={op} keepLine />
      </group>
      {look.coat && (
        <>
          {/* قميص وكرافة ظاهرين من فتحة الجاكيت */}
          <Toon color="#cfe0ee" position={[0, len * 0.86, 0.1]} rotation={[0.5, 0, 0]} scale={[0.07, 0.09, 0.03]} line={0.8} opacity={op} keepLine>
            <sphereGeometry args={[1, 20, 14]} />
          </Toon>
          <Toon color={look.tie ?? '#7a2f2a'} position={[0, len * 0.66, 0.118]} rotation={[0.12, 0, 0]} scale={[0.028, 0.16, 0.012]} line={0.7} opacity={op} keepLine>
            <sphereGeometry args={[1, 14, 10]} />
          </Toon>
        </>
      )}
      {!look.coat && (
        /* ياقة مضلّعة حوالين الرقبة */
        <Toon color={look.topDark} position={[0, len * 0.985, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.82, 1]} line={0.9} opacity={op} keepLine>
          <torusGeometry args={[0.064, 0.016, 12, 40]} />
        </Toon>
      )}
      {look.hood && (
        <>
          {/* القبّعة مطوية: لفّة سميكة ورا الرقبة ونازلة عالكتفين */}
          <group position={[0, len * 0.93, -0.012]} rotation={[Math.PI / 2 - 0.35, 0, 0]}>
            <Toon color={look.topDark} rotation={[0, 0, Math.PI * 0.12]} scale={[1.1, 0.95, 1]} line={1} opacity={op} keepLine>
              <torusGeometry args={[0.105, 0.04, 14, 40, Math.PI * 1.25]} />
            </Toon>
          </group>
          {/* خيطين القبّعة نازلين من الياقة */}
          {[-1, 1].map((s) => (
            <group key={s}>
              <Toon color="#e8e4dc" position={[0.035 * s, len * 0.86, 0.06]} rotation={[0.25, 0, 0.06 * s]} scale={[0.0055, 0.11, 0.0055]} line={0.5} opacity={op} keepLine>
                <cylinderGeometry args={[1, 1, 1, 6]} />
              </Toon>
              <Toon color="#c9c3b6" position={[0.037 * s, len * 0.8, 0.077]} scale={0.009} line={0.5} opacity={op} keepLine>
                <sphereGeometry args={[1, 8, 6]} />
              </Toon>
            </group>
          ))}
        </>
      )}
    </group>
  );
};

/** وجه بالحبر: عيون لوزية بجفن، حواجب مستقيمة، أنف خط، وتم (عادي / تكشيرة وجع / o) */
const Face: React.FC<{f: HeroFace; r: number; look: HeroLook; op: number}> = ({f, r, look, op}) => {
  const key = [f.open, f.brow, f.mouth, f.wince, f.lx, f.ly].map((v) => v.toFixed(3)).join('_') + (look.glasses ? 'g' : '') + (look.mustache ? 'm' : '');
  const tex = useCanvasTex(512, (g, s) => {
    const k = s / 512, cx = s / 2;
    const ex = f.lx * 12 * k, ey = f.ly * 9 * k;
    const eyeY = 246 * k;
    [-1, 1].forEach((side) => {
      const x = cx + side * 82 * k;
      const open = Math.max(0.06, f.open * (1 - 0.75 * f.wince));
      // بياض العين (لوزي) + بؤبؤ + جفن فوقاني
      const w = 40 * k, h = 27 * k * open + 4 * k;
      g.save();
      g.beginPath();
      g.ellipse(x, eyeY, w, h, 0, 0, 7);
      g.clip();
      fill(g, '#f7f3ea', () => g.ellipse(x, eyeY, w, h, 0, 0, 7));
      fill(g, INK, () => g.ellipse(x + ex, eyeY + ey + 3 * k, 15 * k, 17 * k, 0, 0, 7));
      g.restore();
      stroke(g, 9 * k, () => { g.moveTo(x - w - 4 * k, eyeY - h * 0.2); g.quadraticCurveTo(x, eyeY - h - 6 * k, x + w + 4 * k, eyeY - h * 0.35 + side * 2 * k); });
      if (f.wince > 0.3) stroke(g, 4 * k, () => { g.moveTo(x + side * (w + 8 * k), eyeY - 4 * k); g.lineTo(x + side * (w + 20 * k), eyeY - 12 * k); });
      // حاجب: مستقيم وسميك؛ بالوجع الطرف الداخلي بينزل
      const by = eyeY - (58 + 16 * f.brow) * k;
      const inner = by + (f.wince * 16 - f.brow * 4) * k;
      const outer = by - f.wince * 4 * k;
      g.lineCap = 'round';
      stroke(g, 16 * k, () => { g.moveTo(x - side * 8 * k, inner); g.lineTo(x + side * 44 * k, outer); });
    });
    // أنف
    stroke(g, 8 * k, () => { g.moveTo(cx + 4 * k, 268 * k); g.quadraticCurveTo(cx + 18 * k, 304 * k, cx - 4 * k, 310 * k); });
    if (look.glasses) {
      stroke(g, 9 * k, () => { g.roundRect(cx - 142 * k, 200 * k, 118 * k, 90 * k, 18 * k); });
      stroke(g, 9 * k, () => { g.roundRect(cx + 24 * k, 200 * k, 118 * k, 90 * k, 18 * k); });
      stroke(g, 8 * k, () => { g.moveTo(cx - 24 * k, 228 * k); g.lineTo(cx + 24 * k, 228 * k); });
    }
    if (look.mustache) fill(g, '#4a3826', () => { g.ellipse(cx - 26 * k, 328 * k, 34 * k, 13 * k, 0.15, 0, 7); g.ellipse(cx + 26 * k, 328 * k, 34 * k, 13 * k, -0.15, 0, 7); });
    const my = 352 * k;
    if (f.wince > 0.35) {
      // تكشيرة: سنان مشدودة
      fill(g, '#f4efe4', () => g.rect(cx - 34 * k, my - 10 * k, 68 * k, 20 * k));
      stroke(g, 6 * k, () => { g.rect(cx - 34 * k, my - 10 * k, 68 * k, 20 * k); });
      stroke(g, 3 * k, () => { g.moveTo(cx - 34 * k, my); g.lineTo(cx + 34 * k, my); for (let i = -2; i <= 2; i++) { g.moveTo(cx + i * 13 * k, my - 10 * k); g.lineTo(cx + i * 13 * k, my + 10 * k); } });
    } else if (f.mouth > 0.1) {
      fill(g, '#3a1214', () => g.ellipse(cx, my, (9 + 6 * f.mouth) * k, (6 + 16 * f.mouth) * k, 0, 0, 7));
      stroke(g, 6 * k, () => g.ellipse(cx, my, (9 + 6 * f.mouth) * k, (6 + 16 * f.mouth) * k, 0, 0, 7));
    } else {
      // خط ناشف مع ميلة خفيفة (deadpan)
      const tilt = f.mouth * 30;
      stroke(g, 9 * k, () => { g.moveTo(cx - 34 * k, my + tilt * k); g.lineTo(cx + 30 * k, my - 4 * k); });
    }
  }, key);
  return <FacePatch r={r} map={tex} span={1.75} opacity={op} />;
};

const Hair: React.FC<{r: number; color: string; op: number; side?: boolean}> = ({r, color, op, side}) => {
  if (side) {
    // تسريحة فرق جانبي (العالِم)
    return (
      <group rotation={[-0.32, 0, 0.1]}>
        <Toon color={color} line={1} opacity={op} keepLine>
          <sphereGeometry args={[r * 1.06, 40, 24, 0, Math.PI * 2, 0, 1.32]} />
        </Toon>
        <Toon color={color} line={0.9} opacity={op} keepLine position={[-r * 0.35, r * 0.72, r * 0.55]} rotation={[0.55, 0, 0.9]} scale={[r * 0.6, r * 0.22, r * 0.3]}>
          <sphereGeometry args={[1, 20, 12]} />
        </Toon>
      </group>
    );
  }
  // طاقية غامقة (متل أول نسخة): غطا فوق وورا الراس
  return (
    <group rotation={[-0.32, 0, 0.03]}>
      <Toon color={color} line={1} opacity={op} keepLine>
        <sphereGeometry args={[r * 1.06, 40, 24, 0, Math.PI * 2, 0, 1.32]} />
      </Toon>
      <Toon color={color} line={1} opacity={op} keepLine rotation={[-1.1, 0, 0]}>
        <sphereGeometry args={[r * 1.04, 40, 24, 0, Math.PI * 2, 0, 1.25]} />
      </Toon>
    </group>
  );
};

/** مسار العصب للأشعة: من القدم للركبة للحوض للعمود الفقري للمخ */
const NerveMap: React.FC<{p: HeroPose; glow: number}> = ({p, glow}) => {
  const paths = useMemo(() => {
    const hipL = mid(p.pelvis, p.pelvis, 0, [-0.08, 0, 0]), hipR = mid(p.pelvis, p.pelvis, 0, [0.08, 0, 0]);
    const spine: V3[] = [p.pelvis, mid(p.pelvis, p.neck, 0.5, [0, 0, -0.05]), p.neck];
    return [
      [p.ankleL, mid(p.ankleL, p.kneeL, 0.5), p.kneeL, mid(p.kneeL, hipL, 0.5, [0, 0, -0.02]), hipL, p.pelvis],
      [p.ankleR, mid(p.ankleR, p.kneeR, 0.5), p.kneeR, mid(p.kneeR, hipR, 0.5, [0, 0, -0.02]), hipR, p.pelvis],
      spine,
      [p.handL, p.elbowL, mid(p.neck, p.neck, 0, [-0.15, -0.06, 0]), p.neck],
      [p.handR, p.elbowR, mid(p.neck, p.neck, 0, [0.15, -0.06, 0]), p.neck],
    ] as V3[][];
  }, [p]);
  const geos = useGeo(() => {
    const gs = paths.map((pts, i) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'), 64, i < 2 ? 0.0026 : i === 2 ? 0.0038 : 0.002, 8, false));
    const g = new THREE.BufferGeometry();
    // دمج بسيط
    let nv = 0, ni = 0;
    gs.forEach((x) => { nv += x.getAttribute('position').count; ni += x.getIndex()!.count; });
    const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni);
    let ov = 0, oi = 0;
    gs.forEach((x) => {
      pos.set(x.getAttribute('position').array as Float32Array, ov * 3);
      const ix = x.getIndex()!.array;
      for (let k = 0; k < ix.length; k++) idx[oi + k] = ix[k] + ov;
      ov += x.getAttribute('position').count; oi += ix.length;
      x.dispose();
    });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  }, keyOf(paths.flat()));
  if (glow < 0.01) return null;
  return (
    <mesh geometry={geos} renderOrder={20}>
      <meshBasicMaterial color={new THREE.Color('#7fe0ff').multiplyScalar(0.75)} transparent opacity={0.8 * glow} depthTest={false} toneMapped={false} />
    </mesh>
  );
};

/** مخ مضوّي جوا الراس بوضع الأشعة: خطوط تلافيف رفيعة */
const XBrain: React.FC<{r: number; a: number}> = ({r, a}) => {
  const geo = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < 14; i++) {
      const y = -0.5 + i / 13;
      const n = 60;
      for (let j = 0; j < n; j++) {
        const t0 = (j / n) * Math.PI * 2, t1 = ((j + 1) / n) * Math.PI * 2;
        const f = (t: number) => {
          const rr = Math.sqrt(Math.max(0, 1 - y * y * 1.6)) * (1 + 0.08 * Math.sin(t * 9 + i * 1.7));
          return [Math.cos(t) * rr * 0.78, y * 0.62 + 0.03 * Math.sin(t * 7 + i), Math.sin(t) * rr];
        };
        pts.push(...f(t0), ...f(t1));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <lineSegments geometry={geo} scale={r * 0.62} position={[0, r * 0.12, -r * 0.05]} renderOrder={21}>
      <lineBasicMaterial color={new THREE.Color('#5ad1ff').multiplyScalar(1.6)} transparent opacity={0.7 * a} depthTest={false} toneMapped={false} />
    </lineSegments>
  );
};

/** الشخص كامل. xray (0..1): الجسم بيصير شفاف وبتبين شبكة الأعصاب. phone: جوال بالإيدين */
/**
 * كف بأصابع: راحة + 4 أصابع مثنية شوي + إبهام، متّجهة على اتجاه الساعد.
 * palm = 1 الكف لفوق، -1 لتحت؛ إذا الساعد عمودي (إيد مدلّاية) الكف بيطّلع لجهة الجسم.
 */
/** أصابع: [x عند المفصل، طول، ميلة لبرا] — الوسطى أطول، والخنصر أقصر */
const FINGERS: [number, number, number][] = [[-0.024, 0.07, -0.08], [-0.008, 0.078, -0.02], [0.008, 0.074, 0.03], [0.023, 0.06, 0.09]];

/** مسار إصبع بثلاث سلاميات، كل مفصل بينثني لجهة الكف (curl راديان لكل مفصل) */
const fingerPath = (base: THREE.Vector3, dir: THREE.Vector3, axis: THREE.Vector3, len: number, curl: number) => {
  const pts = [base.clone()];
  const d = dir.clone().normalize();
  const seg = [0.45, 0.32, 0.23];
  let p = base.clone();
  seg.forEach((k, i) => {
    if (i > 0 || curl > 0) d.applyAxisAngle(axis, curl * (i === 0 ? 0.5 : 1));
    // نقطة بالنص عشان الانحناء يطلع ناعم
    const m = p.clone().add(d.clone().multiplyScalar(len * k * 0.5));
    p = p.clone().add(d.clone().multiplyScalar(len * k));
    pts.push(m, p.clone());
  });
  return pts;
};

const tubeAlong = (pts: THREE.Vector3[], r0: number, r1: number) => {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const seg = 24, radial = 12;
  const g = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const pos = g.getAttribute('position');
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const u = i / seg;
    // مفاصل منفوخة شوي، ورأس الإصبع مدوّر
    const r = (r0 + (r1 - r0) * u) * (1 + 0.08 * Math.exp(-(((u - 0.45) / 0.07) ** 2)) + 0.06 * Math.exp(-(((u - 0.77) / 0.06) ** 2)));
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return {g, tip: curve.getPointAt(1)};
};

/**
 * كف أقرب للحقيقي: راحة عريضة ومسطّحة، 4 أصابع بسلاميات مثنية بشكل مرتاح (الخنصر أكتر)، وإبهام بمفصلين.
 * palm = 1 الكف لفوق، -1 لتحت؛ إذا الساعد عمودي (إيد مدلّاية) الكف بيطّلع لجهة الجسم.
 */
/** محاور الكف: z على الساعد، y لجهة الكف، x عرض الكف */
export const handBasis = (wrist: V3, elbow: V3, pelvis: V3, side: 1 | -1, palm?: number) => {
  const f = V(wrist).sub(V(elbow)).normalize();
  let n = new THREE.Vector3(0, palm !== undefined && palm > 0 ? 1 : -1, 0);
  if (Math.abs(n.dot(f)) > 0.75) n = new THREE.Vector3(Math.sign(pelvis[0] - wrist[0]) || -side, 0, 0.3).normalize();
  const x = new THREE.Vector3().crossVectors(n, f).normalize();
  const y = new THREE.Vector3().crossVectors(f, x).normalize();
  return {x, y, f};
};
/** نقطة التقاء الإبهام والسبابة (بإطار الكف) */
export const pinchLocal = (thumb: number) => new THREE.Vector3(0.012 * thumb, 0.034, 0.105);

const Hand: React.FC<{wrist: V3; elbow: V3; pelvis: V3; side: 1 | -1; palm?: number; pinch?: boolean; skin: string; op: number}> = ({wrist, elbow, pelvis, side, palm, pinch, skin, op}) => {
  const q = useMemo(() => {
    const {x, y, f} = handBasis(wrist, elbow, pelvis, side, palm);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, f));
  }, [wrist, elbow, pelvis, side, palm]);
  const thumb = side * (palm !== undefined && palm > 0 ? -1 : 1);
  // الإطار المحلي: z = اتجاه الأصابع، y = جهة الكف (الأصابع بتنثني لـ+y)، x = عرض الكف
  const parts = useMemo(() => {
    const axisCurl = new THREE.Vector3(-1, 0, 0); // دوران حوالين −x بيثني الأصابع لـ+y
    // السبابة (أول وحدة) دايماً جنب الإبهام
    const P = pinchLocal(thumb);
    const fingers = FINGERS.map(([x0, len, splay0], i) => {
      const x = -thumb * x0, splay = -thumb * splay0;
      const base = new THREE.Vector3(x, 0.0, 0.07);
      if (pinch && i === 0) {
        // السبابة نازلة لعند الإبهام (مسكة قلم)
        const mid1 = new THREE.Vector3(x * 0.9, 0.006, 0.098), mid2 = new THREE.Vector3((x + P.x) / 2, 0.022, 0.112);
        return tubeAlong([base, mid1, mid2, P.clone().add(new THREE.Vector3(0.004 * thumb, 0.002, 0.004))], 0.0092, 0.0074);
      }
      const dir = new THREE.Vector3(splay, 0, 1).normalize();
      const curl = pinch ? 0.78 + i * 0.04 : 0.32 + i * 0.07;
      return tubeAlong(fingerPath(base, dir, axisCurl, len, curl), 0.0092, 0.0072);
    });
    let th;
    if (pinch) {
      const b = new THREE.Vector3(0.026 * thumb, 0.004, 0.016);
      th = tubeAlong([b, new THREE.Vector3(0.036 * thumb, 0.018, 0.05), new THREE.Vector3(0.026 * thumb, 0.03, 0.085), P.clone().add(new THREE.Vector3(0.006 * thumb, 0, -0.006))], 0.0118, 0.009);
    } else {
      const tdir = new THREE.Vector3(0.75 * thumb, 0.35, 0.6).normalize();
      const tax = new THREE.Vector3().crossVectors(tdir, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(thumb > 0 ? 1 : -1);
      th = tubeAlong(fingerPath(new THREE.Vector3(0.026 * thumb, 0.004, 0.016), tdir, tax, 0.058, 0.25).slice(0, 5), 0.0118, 0.0088);
    }
    return {fingers, th};
  }, [thumb, pinch]);
  useEffect(() => () => { parts.fingers.forEach((f) => f.g.dispose()); parts.th.g.dispose(); }, [parts]);
  return (
    <group position={wrist} quaternion={q}>
      {/* راحة الكف: عريضة ومسطّحة، أعرض عند المفاصل */}
      <Toon color={skin} position={[0, 0, 0.036]} scale={[0.038, 0.0135, 0.044]} line={0.9} opacity={op} keepLine>
        <sphereGeometry args={[1, 28, 18]} />
      </Toon>
      <Toon color={skin} position={[0, 0.001, 0.062]} scale={[0.04, 0.012, 0.016]} line={0.7} opacity={op} keepLine>
        <sphereGeometry args={[1, 24, 12]} />
      </Toon>
      {parts.fingers.map((f, i) => (
        <group key={i}>
          <Toon geometry={f.g} color={skin} line={0.6} opacity={op} keepLine />
          <Toon color={skin} position={[f.tip.x, f.tip.y, f.tip.z]} scale={0.0072} line={0.5} opacity={op} keepLine>
            <sphereGeometry args={[1, 12, 10]} />
          </Toon>
        </group>
      ))}
      {/* قاعدة الإبهام (عضلة) + الإبهام */}
      <Toon color={skin} position={[0.022 * thumb, 0.004, 0.02]} scale={[0.018, 0.014, 0.026]} rotation={[0, 0.5 * thumb, 0]} line={0.7} opacity={op} keepLine>
        <sphereGeometry args={[1, 16, 12]} />
      </Toon>
      <Toon geometry={parts.th.g} color={skin} line={0.6} opacity={op} keepLine />
      <Toon color={skin} position={[parts.th.tip.x, parts.th.tip.y, parts.th.tip.z]} scale={0.0088} line={0.5} opacity={op} keepLine>
        <sphereGeometry args={[1, 12, 10]} />
      </Toon>
    </group>
  );
};

/** نقاط إجر الشخص (نفس اللي بيرسمها Hero) */
export const heroLegPts = (p: HeroPose, side: 1 | -1): V3[] => {
  const hip = mid(p.pelvis, p.pelvis, 0, [0.08 * side, 0.03, 0]);
  return side > 0 ? legPts(hip, p.kneeR, p.ankleR) : legPts(hip, p.kneeL, p.ankleL);
};

export const Hero: React.FC<{p: HeroPose; look?: HeroLook; xray?: number; phone?: number}> = ({p, look = HERO_LOOK, xray = 0, phone = 0}) => {
  const op = 1 - 0.5 * xray;
  const jeans = useJeansTex(look), sleeve = useSleeveTex(look);
  const hipL = mid(p.pelvis, p.pelvis, 0, [-0.08, 0.03, 0]), hipR = mid(p.pelvis, p.pelvis, 0, [0.08, 0.03, 0]);
  const shL = mid(p.neck, p.neck, 0, [-0.15, -0.09, 0]), shR = mid(p.neck, p.neck, 0, [0.15, -0.09, 0]);
  const inL = mid(p.neck, p.neck, 0, [-0.08, -0.12, 0]), inR = mid(p.neck, p.neck, 0, [0.08, -0.12, 0]);
  const legR = (u: number) => (look.coat ? 0.062 : 0.079) - (look.coat ? 0.022 : 0.03) * Math.pow(u, 0.8) + 0.004 * Math.sin(u * Math.PI);
  const armR = (u: number) => 0.058 - 0.014 * u;
  const HR = 0.125;
  // الجوال: بالطول، الشاشة لعيونه، والإيدين ماسكينه من الجنبين والإبهامين عالشاشة
  const ph = useMemo(() => {
    if (phone <= 0) return null;
    const pos = V(mid(p.handL, p.handR, 0.5, [0, 0.03, 0.01]));
    const eye = V(p.neck).add(new THREE.Vector3(0, 0.19, 0.13));
    const m = new THREE.Matrix4().lookAt(eye, pos, new THREE.Vector3(0, 1, 0));
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    const w = (l: V3): V3 => { const v = new THREE.Vector3(...l).applyQuaternion(q).add(pos); return [v.x, v.y, v.z]; };
    return {pos: [pos.x, pos.y, pos.z] as V3, q, hL: w([0.052, -0.03, -0.012]), hR: w([-0.052, -0.03, -0.012])};
  }, [phone, p.handL, p.handR, p.neck]);
  const hL = ph ? ph.hL : p.handL, hR = ph ? ph.hR : p.handR;
  return (
    <group>
      {/* إجرين */}
      <Limb pts={legPts(hipL, p.kneeL, p.ankleL)} rad={legR} color={look.pants} op={op} map={jeans} />
      <Limb pts={legPts(hipR, p.kneeR, p.ankleR)} rad={legR} color={look.pants} op={op} map={jeans} />
      {/* حوض بنفس لون البنطلون: بيوصل الإجرين ببعض بشكل نظيف */}
      <Toon color={look.pants} map={jeans} position={mid(p.pelvis, p.pelvis, 0, [0, -0.03, 0])} quaternion={pelvisQ(p)} scale={[0.152, 0.1, 0.1]} line={1} opacity={op} keepLine>
        <sphereGeometry args={[1, 32, 20]} />
      </Toon>
      {[[p.ankleL, p.footL], [p.ankleR, p.footR]].map(([a, r], i) => (
        <group key={i} position={a as V3} rotation={r as V3}>
          <Toon color={look.shoes} geometry={rbox(0.1, 0.075, 0.24, 0.035)} position={[0, -0.035, 0.06]} line={1} opacity={op} keepLine />
          {!look.coat && (
            <>
              <Toon color="#ff8a3d" geometry={rbox(0.104, 0.018, 0.12, 0.008)} position={[0, -0.04, 0.05]} rotation={[0.18, 0, 0]} line={0.6} opacity={op} keepLine />
              <Toon color="#2b3242" geometry={rbox(0.05, 0.012, 0.08, 0.005)} position={[0, 0.003, 0.11]} rotation={[-0.15, 0, 0]} line={0.5} opacity={op} keepLine />
            </>
          )}
          <Toon color={look.coat ? '#1e1712' : '#9aa3b2'} geometry={rbox(0.106, 0.02, 0.25, 0.01)} position={[0, -0.072, 0.06]} line={0.7} opacity={op} keepLine />
        </group>
      ))}
      <Torso pelvis={p.pelvis} neck={p.neck} look={look} op={op} />
      {/* إيدين: كم + كف */}
      <Limb pts={[inL, shL, mid(shL, p.elbowL, 0.5), p.elbowL, hL]} rad={armR} color={look.top} op={op} map={sleeve} />
      <Limb pts={[inR, shR, mid(shR, p.elbowR, 0.5), p.elbowR, hR]} rad={armR} color={look.top} op={op} map={sleeve} />
      {/* كتف مدوّر بيدمج الكم بالجذع */}
      {[shL, shR].map((sh, i) => (
        <Toon key={'sh' + i} color={look.top} position={sh} scale={[0.068, 0.062, 0.064]} line={1} opacity={op} keepLine>
          <sphereGeometry args={[1, 28, 20]} />
        </Toon>
      ))}
      {ph ? (
        <group position={ph.pos} quaternion={ph.q}>
          <Toon color="#15171c" geometry={rbox(0.078, 0.158, 0.011, 0.01)} line={0.8} />
          <mesh position={[0, 0, 0.006]}>
            <planeGeometry args={[0.068, 0.145]} />
            <meshBasicMaterial color={new THREE.Color('#cfeaff').multiplyScalar(0.85 * phone)} toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0, 0.14]} intensity={0.3 * phone} distance={0.8} decay={1.6} color="#cfe6ff" />
          {[-1, 1].map((s) => (
            <group key={s}>
              {/* كف ورا الجوال وماسك الجنب */}
              <Toon color={look.skin} position={[0.05 * s, -0.03, -0.014]} rotation={[0, 0, 0.25 * s]} scale={[0.026, 0.048, 0.022]} line={0.9} opacity={op} keepLine>
                <sphereGeometry args={[1, 20, 14]} />
              </Toon>
              {/* أصابع ملفوفة عالحافة */}
              <Toon color={look.skin} position={[0.041 * s, -0.008, -0.006]} rotation={[0, 0, 0.1 * s]} scale={[0.009, 0.034, 0.012]} line={0.7} opacity={op} keepLine>
                <sphereGeometry args={[1, 12, 10]} />
              </Toon>
              {/* إبهام عالشاشة */}
              <Toon color={look.skin} position={[0.026 * s, -0.022, 0.012]} rotation={[0, 0, -0.75 * s]} scale={[0.0095, 0.03, 0.009]} line={0.7} opacity={op} keepLine>
                <sphereGeometry args={[1, 12, 10]} />
              </Toon>
            </group>
          ))}
        </group>
      ) : (
        <>
          <Hand wrist={p.handL} elbow={p.elbowL} pelvis={p.pelvis} side={-1} palm={p.palmL} skin={look.skin} op={op} />
          <Hand wrist={p.handR} elbow={p.elbowR} pelvis={p.pelvis} side={1} palm={p.palmR} pinch={p.pinchR} skin={look.skin} op={op} />
        </>
      )}
      {/* سماعات عالرقبة */}
      {look.phones && (
        <group position={mid(p.neck, p.neck, 0, [0, 0.03, 0.0])}>
          <Toon color="#15181e" position={[0, 0, -0.005]} rotation={[Math.PI / 2 + 0.3, 0, Math.PI * 0.62]} line={0.8} opacity={op} keepLine>
            <torusGeometry args={[0.078, 0.012, 10, 40, Math.PI * 0.9]} />
          </Toon>
          {[-1, 1].map((s) => (
            <group key={s} position={[0.085 * s, -0.035, 0.045]} rotation={[0.75, 0, 0.55 * s]}>
              <Toon color="#15181e" line={0.9} opacity={op} keepLine>
                <cylinderGeometry args={[0.048, 0.048, 0.034, 28]} />
              </Toon>
              <mesh position={[0, 0.0175, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.03, 0.038, 28]} />
                <meshBasicMaterial color="#ff8a3d" transparent opacity={op} />
              </mesh>
            </group>
          ))}
        </group>
      )}
      {/* رقبة وراس */}
      <group position={p.neck}>
        <Toon color={look.skin} position={[0, 0.04, 0]} line={0.8} opacity={op} keepLine>
          <cylinderGeometry args={[0.054, 0.06, 0.1, 18]} />
        </Toon>
        <group position={[0, 0.07, 0]} rotation={p.head}>
          <group position={[0, 0.13, 0.01]} scale={[0.98, 1.08, 1]}>
            <Toon color={look.skin} line={1.25} opacity={op} keepLine>
              <sphereGeometry args={[HR, 48, 36]} />
            </Toon>
            {[-1, 1].map((s) => (
              <Toon key={s} color={look.skin} position={[HR * 0.98 * s, -0.005, -0.01]} scale={[0.018, 0.034, 0.024]} line={0.8} opacity={op} keepLine>
                <sphereGeometry args={[1, 14, 10]} />
              </Toon>
            ))}
            <Face f={p.face} r={HR} look={look} op={1 - Math.min(1, xray * 3)} />
            <Hair r={HR} color={look.hair} op={op} side={look.coat} />
            {xray > 0.01 && <XBrain r={HR} a={xray} />}
          </group>
        </group>
      </group>
      <NerveMap p={p} glow={xray} />
    </group>
  );
};

/* ───────────── وضعيات جاهزة ───────────── */

const FACE0: HeroFace = {open: 0.55, brow: 0, mouth: 0, wince: 0, lx: 0, ly: 0.6};

/** قاعد على إجره اليسار (مطوية تحته) عالكنباية، وعم يطّلع بالجوال */
export const sitOnLeg = (t: number): HeroPose => {
  const br = Math.sin(t * 1.6) * 0.004;
  return {
    // الساق مطوية تحت الفخد ومرتاحة عالمخدة (طبقتين)، فالحوض مرفوع شوي
    pelvis: [0, 0.67, -0.12], neck: [0, 1.17 + br, -0.06], head: [0.42 + 0.02 * Math.sin(t * 0.7), 0.05, 0],
    // الإجر اليمين مطوية تحته بالكامل: الساق تحت الفخد مباشرة، والقدم تحت الورك
    kneeL: [-0.14, 0.61, 0.32], ankleL: [-0.17, 0.09, 0.42], footL: [0, -0.05, 0],
    kneeR: [0.1, 0.63, 0.31], ankleR: [0.09, 0.52, -0.14], footR: [Math.PI, 0, 0],
    elbowL: [-0.2, 0.9, 0.06], handL: [-0.05, 1.06 + br, 0.27], elbowR: [0.2, 0.9, 0.06], handR: [0.05, 1.06 + br, 0.27],
    face: {...FACE0},
  };
};

/** واقف ورجله اليسار "نايمة": بتلتوي لجوا، وماسكها بإيده، ووجهه متكشّر */
export const standWince = (t: number): HeroPose => {
  const wob = Math.sin(t * 9) * 0.012;
  return {
    pelvis: [-0.02, 0.9, 0.35], neck: [0.04, 1.44, 0.38], head: [0.2, 0.15, -0.12],
    kneeR: [0.04 + wob, 0.5, 0.5], ankleR: [0.16, 0.08, 0.42], footR: [0, -0.4, -0.25],
    kneeL: [-0.12, 0.49, 0.37], ankleL: [-0.14, 0.08, 0.34], footL: [0, 0.15, 0],
    elbowR: [0.28, 1.0, 0.42], handR: [0.12, 0.72, 0.52], elbowL: [-0.32, 1.12, 0.3], handL: [-0.42, 1.0, 0.28],
    face: {open: 0.7, brow: 0.2, mouth: 0, wince: 0.85 + 0.1 * Math.sin(t * 5), lx: 0.3, ly: 0.8},
  };
};

/** عالم واقف قدّام جهاز (ستايل التمانينات) */
export const scientist = (t: number): HeroPose => ({
  pelvis: [0, 0.92, 0], neck: [0, 1.47, 0.03], head: [0.1, 0.25 + 0.05 * Math.sin(t * 0.6), 0],
  kneeL: [-0.1, 0.5, 0.02], ankleL: [-0.11, 0.08, -0.02], footL: [0, -0.1, 0],
  kneeR: [0.1, 0.5, 0.02], ankleR: [0.11, 0.08, -0.02], footR: [0, 0.1, 0],
  elbowL: [-0.26, 1.08, 0.12], handL: [-0.12, 1.12, 0.36], elbowR: [0.24, 1.1, 0.14], handR: [0.18, 1.18, 0.38],
  face: {open: 0.9, brow: 0.5, mouth: 0.05, wince: 0, lx: 0.5, ly: 0.2},
});
