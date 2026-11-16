import * as THREE from 'three';

/*
 * حلقة القفل — الوحدة = ملّيمتر (قياسات قريبة من قفل بيوت حقيقي بخمس دبابيس).
 * محاور القفل المحلية: z = محور المفتاح (الواجهة عند z=0، والقفل لورا z<0)،
 * y لفوق (الدبابيس فوق)، والمقطع عند x=0 (النص x<0 هو اللي بيضل بالمقطع).
 */
export const R_PLUG = 6.5; // نص قطر الأسطوانة = خط الحد (shear line) عند y=6.5
export const R_HOUSE = 11.5;
export const TOWER_X = 5; // عرض البرج فوق: x∈[-5,5]
export const TOWER_TOP = 21;
export const CH_TOP = 20.2; // سقف حجرة الدبوس
export const L_HOUSE = 30;
export const L_PLUG = 28;
export const R_CH = 1.55; // نص قطر حجرة الدبوس
export const R_PIN = 1.42;
export const KW_TOP = 3.2; // سقف شق المفتاح بالأسطوانة
export const KW_BOT = -5.6;
export const SLAB = R_CH; // سماكة "لوح" وجه المقطع (عمق الحجرة المقطوعة)
export const PZ = [-5.5, -9.5, -13.5, -17.5, -21.5]; // مواقع الدبابيس على محور المفتاح
export const DRIVER_L = 5.6;

/* ---------------- المفتاح ---------------- */
export const KEY_BOT = -5.4;
export const KEY_TOP = 2.9; // أعلى حافة بدون قصّ
export const DEPTH_STEP = 0.62;
export const KEY_TIP = 27.5;
/** ارتفاع قاع القصّة بالمستوى d (1 = أقل قصّ، 6 = أعمق قصّ) */
export const cutY = (d: number) => KEY_TOP - DEPTH_STEP * (d - 1);
/** طول دبوس المفتاح اللي بيخلي القسمة عند خط الحد بالزبط مع المفتاح الصح */
export const keyPinLen = (d: number) => R_PLUG - cutY(d);

export const RIGHT: number[] = [3, 1, 5, 2, 4];
export const WRONG: number[] = [1, 4, 2, 5, 2];
export const PIN_LEN = RIGHT.map(keyPinLen);

/** شكل الحافة العليا للمفتاح (s = البعد عن الكتف باتجاه رأس المفتاح) */
export const keyProfile = (cuts: number[], s: number) => {
  if (s < 0 || s > KEY_TIP) return -99;
  let y = KEY_TOP;
  cuts.forEach((d, i) => {
    const c = -PZ[i];
    y = Math.min(y, cutY(d) + Math.max(0, Math.abs(s - c) - 0.42) * 1.05);
  });
  if (s > 24.6) y = Math.min(y, KEY_TOP - (s - 24.6) * 1.65);
  return y;
};
export const keyBottom = (s: number) => (s > 25 ? KEY_BOT + (s - 25) * 1.2 : KEY_BOT);

/** وين بتوقف رجل دبوس المفتاح (مدبب) فوق المفتاح، والمفتاح كتفه عند z=zk */
export const pinFoot = (cuts: number[] | null, zk: number, i: number, rest: number) => {
  if (!cuts) return rest;
  const s0 = zk - PZ[i];
  let best = rest;
  for (let k = -6; k <= 6; k++) {
    const ds = (k / 6) * 1.1;
    const y = keyProfile(cuts, s0 + ds);
    if (y > -50) best = Math.max(best, y - Math.abs(ds) * 0.95);
  }
  return best;
};
export const PIN_REST = -1.7;

/** شكل المفتاح (s، y) مع الرأس والفتحة */
export const keyShape = (cuts: number[]) => {
  const sh = new THREE.Shape();
  sh.moveTo(0, -5.4);
  sh.lineTo(25, KEY_BOT);
  sh.lineTo(KEY_TIP, keyBottom(KEY_TIP));
  sh.lineTo(KEY_TIP, keyProfile(cuts, KEY_TIP));
  for (let s = KEY_TIP - 0.1; s > 0; s -= 0.1) sh.lineTo(s, keyProfile(cuts, s));
  sh.lineTo(0, KEY_TOP);
  sh.lineTo(0, 4.4);
  // رأس المفتاح: دايرة نصها -14.5
  const cx = -14.5, cy = -0.5, R = 11.5;
  const a1 = Math.atan2(4.4 - cy, Math.sqrt(R * R - (4.4 - cy) ** 2));
  const a2 = -Math.atan2(cy + 6.8, Math.sqrt(R * R - (-6.8 - cy) ** 2));
  sh.lineTo(cx + R * Math.cos(a1), 4.4);
  sh.absarc(cx, cy, R, a1, Math.PI * 2 + a2, false);
  sh.lineTo(0, -6.8);
  sh.lineTo(0, -5.4);
  const hole = new THREE.Path();
  hole.absarc(-20.3, -0.5, 2.7, 0, Math.PI * 2, true);
  sh.holes.push(hole);
  return sh;
};

/** هندسة المفتاح بالإحداثيات المحلية للقفل: الكتف عند z=0 والشفرة لـ z سالب */
export const keyGeometry = (cuts: number[]) => {
  const g = new THREE.ExtrudeGeometry(keyShape(cuts), {depth: 1.7, bevelEnabled: true, bevelThickness: 0.28, bevelSize: 0.22, bevelSegments: 3, curveSegments: 64, steps: 1});
  g.rotateY(Math.PI / 2); // shape X (s) → -z ، shape Z (السماكة) → x
  g.translate(-0.85, 0, 0);
  g.computeVertexNormals();
  return g;
};

/* ---------------- جسم القفل (نصّه المقطوع x≤0) ---------------- */

/** لوح وجه المقطع للجسم (u = -z ، v = y): شكل C مع حجرات الدبابيس */
const housingSlabShape = () => {
  const s = new THREE.Shape();
  s.moveTo(0, -R_HOUSE);
  s.lineTo(L_HOUSE, -R_HOUSE);
  s.lineTo(L_HOUSE, TOWER_TOP);
  s.lineTo(0, TOWER_TOP);
  s.lineTo(0, R_PLUG);
  [...PZ].map((z) => -z).forEach((u) => {
    s.lineTo(u - R_CH, R_PLUG);
    s.lineTo(u - R_CH, CH_TOP);
    s.lineTo(u + R_CH, CH_TOP);
    s.lineTo(u + R_CH, R_PLUG);
  });
  s.lineTo(L_PLUG, R_PLUG);
  s.lineTo(L_PLUG, -R_PLUG);
  s.lineTo(0, -R_PLUG);
  s.lineTo(0, -R_HOUSE);
  return s;
};

/** لوح وجه المقطع للأسطوانة: حرف L تحت/ورا + أسنان بين الحجرات */
const plugSlabShapes = () => {
  const us = PZ.map((z) => -z);
  const L = new THREE.Shape();
  L.moveTo(0, -R_PLUG);
  L.lineTo(L_PLUG, -R_PLUG);
  L.lineTo(L_PLUG, R_PLUG);
  L.lineTo(us[4] + R_CH, R_PLUG);
  L.lineTo(us[4] + R_CH, KW_TOP);
  L.lineTo(L_PLUG - 1, KW_TOP);
  L.lineTo(L_PLUG - 1, KW_BOT);
  L.lineTo(0, KW_BOT);
  L.lineTo(0, -R_PLUG);
  const rect = (a: number, b: number) => {
    const r = new THREE.Shape();
    r.moveTo(a, KW_TOP); r.lineTo(b, KW_TOP); r.lineTo(b, R_PLUG); r.lineTo(a, R_PLUG); r.lineTo(a, KW_TOP);
    return r;
  };
  const teeth = [rect(0, us[0] - R_CH)];
  for (let i = 0; i < 4; i++) teeth.push(rect(us[i] + R_CH, us[i + 1] - R_CH));
  return [L, ...teeth];
};

/** extrude بالمستوى (u=-z، v=y) لعمق d لورا (x∈[-d,0]) */
const slabGeo = (shapes: THREE.Shape | THREE.Shape[], d: number) => {
  const g = new THREE.ExtrudeGeometry(shapes, {depth: d, bevelEnabled: false, curveSegments: 8});
  g.rotateY(Math.PI / 2); // X(u) → -z ، Z → +x
  g.translate(-d, 0, 0);
  g.computeVertexNormals();
  return g;
};

/** extrude بالمستوى (x، y) على طول z من z0 لـ z0+len */
const alongZ = (shape: THREE.Shape, z0: number, len: number, segs = 64) => {
  const g = new THREE.ExtrudeGeometry(shape, {depth: len, bevelEnabled: false, curveSegments: segs});
  g.translate(0, 0, z0);
  g.computeVertexNormals();
  return g;
};

const housingBackShape = () => {
  const x0 = -SLAB;
  const s = new THREE.Shape();
  const yTow = Math.sqrt(R_HOUSE ** 2 - TOWER_X ** 2);
  const aTow = Math.atan2(yTow, -TOWER_X); // زاوية التقاء البرج بالدايرة
  const yBot = -Math.sqrt(R_HOUSE ** 2 - x0 ** 2);
  const aBot = Math.atan2(yBot, x0) + Math.PI * 2;
  const yHole = Math.sqrt(R_PLUG ** 2 - x0 ** 2);
  s.moveTo(x0, TOWER_TOP);
  s.lineTo(-TOWER_X, TOWER_TOP);
  s.lineTo(-TOWER_X, yTow);
  s.absarc(0, 0, R_HOUSE, aTow, aBot, false);
  s.lineTo(x0, -yHole);
  s.absarc(0, 0, R_PLUG, Math.atan2(-yHole, x0) + Math.PI * 2, Math.atan2(yHole, x0), true);
  s.lineTo(x0, TOWER_TOP);
  return s;
};

const plugBackShape = () => {
  const x0 = -SLAB;
  const y0 = Math.sqrt(R_PLUG ** 2 - x0 ** 2);
  const s = new THREE.Shape();
  s.moveTo(x0, y0);
  s.absarc(0, 0, R_PLUG, Math.atan2(y0, x0), Math.atan2(-y0, x0) + Math.PI * 2, false);
  s.lineTo(x0, y0);
  return s;
};

export const makeLockGeo = () => {
  const housingSlab = slabGeo(housingSlabShape(), SLAB);
  const housingBack = alongZ(housingBackShape(), -L_HOUSE, L_HOUSE, 72);
  const plugSlab = slabGeo(plugSlabShapes(), SLAB);
  const plugBack = alongZ(plugBackShape(), -L_PLUG, L_PLUG, 56);
  // مجاري الحجرات (نص أسطوانة مقعّرة)
  const grooveH = new THREE.CylinderGeometry(R_CH, R_CH, CH_TOP - R_PLUG, 24, 1, true, Math.PI, Math.PI);
  grooveH.translate(0, (CH_TOP + R_PLUG) / 2, 0);
  const grooveP = new THREE.CylinderGeometry(R_CH, R_CH, R_PLUG - KW_TOP, 24, 1, true, Math.PI, Math.PI);
  grooveP.translate(0, (R_PLUG + KW_TOP) / 2, 0);
  return {housingSlab, housingBack, plugSlab, plugBack, grooveH, grooveP};
};

/* ---------------- الدبابيس والسلك ---------------- */

const V = (x: number, y: number) => new THREE.Vector2(x, y);
/** دبوس المفتاح: رجل مدببة (شطفة) تحت، ورأس مسطح فوق. الأصل = رجله */
export const keyPinGeo = (len: number) => {
  const r = R_PIN;
  const pts = [V(0, 0), V(0.35, 0.08), V(r - 0.05, 0.95), V(r, 1.05), V(r, len - 0.18), V(r - 0.16, len), V(0, len)];
  return new THREE.LatheGeometry(pts, 40);
};
/** دبوس السواق: أسطوانة بشطفات */
export const driverGeo = () => {
  const r = R_PIN, l = DRIVER_L;
  return new THREE.LatheGeometry([V(0, 0), V(r - 0.2, 0), V(r, 0.2), V(r, l - 0.2), V(r - 0.2, l), V(0, l)], 40);
};

/** سلك ملفوف (زنبرك) طوله h، من y=0 لـ y=h */
export const springGeo = (h: number, turns = 7.5) => {
  const pts: THREE.Vector3[] = [];
  const n = Math.round(turns * 28);
  const R = 1.08;
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    // لفّتين مسطّحات بالطرفين متل السلك الحقيقي
    const a = u * turns * Math.PI * 2;
    const e = 0.06;
    const yy = u < e ? (u / e) * 0.5 * (h / turns) : u > 1 - e ? h - ((1 - u) / e) * 0.5 * (h / turns) : 0.5 * (h / turns) + ((u - e) / (1 - 2 * e)) * (h - (h / turns));
    pts.push(new THREE.Vector3(R * Math.cos(a), yy, R * Math.sin(a)));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, n * 2, 0.24, 8, false);
};
