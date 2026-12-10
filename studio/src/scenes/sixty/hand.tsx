import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {continueRender, delayRender, staticFile} from 'remotion';
import {clone as skeletonClone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {useGLB} from '../../three/glb';
import {softNoise} from './parts';

/*
 * إيد حقيقية بمفاصل (WebXR generic hand، MIT). الموديل خفيف (2300 مثلث)،
 * فمنقسّمه (Loop subdivision) مرتين عشان يطلع ناعم، ومنحافظ على أوزان العضمات.
 */

type Attr = THREE.BufferAttribute;

const subdivideOnce = (g: THREE.BufferGeometry) => {
  const P = g.attributes.position as Attr, N = g.attributes.normal as Attr, UV = g.attributes.uv as Attr;
  const SI = g.attributes.skinIndex as Attr, SW = g.attributes.skinWeight as Attr;
  const idx = g.index!.array as ArrayLike<number>;
  const n = P.count;
  // نفس المكان = نفس الرأس (عشان خطوط الـuv ما تفتح الشكل)
  const key = (i: number) => `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`;
  const cid = new Int32Array(n);
  const seen = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const k = key(i);
    const c = seen.get(k);
    if (c === undefined) { seen.set(k, i); cid[i] = i; } else cid[i] = c;
  }
  const pos = (i: number) => new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i));
  // جيران وحواف (بالرؤوس الموحّدة)
  const nb = new Map<number, Set<number>>();
  const edgeOpp = new Map<string, number[]>();
  const ek = (a: number, b: number) => (a < b ? `${a}_${b}` : `${b}_${a}`);
  const tris = idx.length / 3;
  for (let t = 0; t < tris; t++) {
    const v = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]].map((x) => cid[x]);
    for (let e = 0; e < 3; e++) {
      const a = v[e], b = v[(e + 1) % 3], c = v[(e + 2) % 3];
      if (!nb.has(a)) nb.set(a, new Set());
      nb.get(a)!.add(b);
      if (!nb.has(b)) nb.set(b, new Set());
      nb.get(b)!.add(a);
      const k = ek(a, b);
      if (!edgeOpp.has(k)) edgeOpp.set(k, []);
      edgeOpp.get(k)!.push(c);
    }
  }
  const boundary = new Set<number>();
  edgeOpp.forEach((opp, k) => {
    if (opp.length === 1) k.split('_').forEach((x) => boundary.add(Number(x)));
  });

  const outP: number[] = [], outN: number[] = [], outUV: number[] = [], outSI: number[] = [], outSW: number[] = [];
  const push = (p: THREE.Vector3, nn: THREE.Vector3, u: [number, number], si: number[], sw: number[]) => {
    outP.push(p.x, p.y, p.z); outN.push(nn.x, nn.y, nn.z); outUV.push(u[0], u[1]);
    outSI.push(...si); outSW.push(...sw);
    return outP.length / 3 - 1;
  };
  const skinOf = (i: number) => ({si: [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)], sw: [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)]});
  const mixSkin = (a: number, b: number) => {
    const m = new Map<number, number>();
    [a, b].forEach((i) => {
      const s = skinOf(i);
      s.si.forEach((j, q) => m.set(j, (m.get(j) ?? 0) + s.sw[q] * 0.5));
    });
    const top = [...m.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4);
    while (top.length < 4) top.push([0, 0]);
    const tot = top.reduce((s, x) => s + x[1], 0) || 1;
    return {si: top.map((x) => x[0]), sw: top.map((x) => x[1] / tot)};
  };
  // الرؤوس القديمة بعد التنعيم
  const smoothed = new Map<number, THREE.Vector3>();
  const oldNew = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const c = cid[i];
    let p = smoothed.get(c);
    if (!p) {
      const ns = [...(nb.get(c) ?? [])];
      const v = pos(c);
      if (boundary.has(c) || ns.length < 3) p = v;
      else {
        const k = ns.length;
        const beta = k > 3 ? 3 / (8 * k) : 3 / 16;
        const s = ns.reduce((acc, j) => acc.add(pos(j)), new THREE.Vector3());
        p = v.multiplyScalar(1 - k * beta).add(s.multiplyScalar(beta));
      }
      smoothed.set(c, p);
    }
    const sk = skinOf(i);
    oldNew[i] = push(p, new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i)), [UV.getX(i), UV.getY(i)], sk.si, sk.sw);
  }
  // رؤوس الحواف الجديدة (حسب الرؤوس الحقيقية عشان الـuv)
  const mids = new Map<string, number>();
  const mid = (a: number, b: number) => {
    const k = a < b ? `${a}_${b}` : `${b}_${a}`;
    let m = mids.get(k);
    if (m !== undefined) return m;
    const ca = cid[a], cb = cid[b];
    const opp = edgeOpp.get(ek(ca, cb)) ?? [];
    let p: THREE.Vector3;
    if (opp.length === 2) p = pos(ca).add(pos(cb)).multiplyScalar(3 / 8).add(pos(opp[0]).add(pos(opp[1])).multiplyScalar(1 / 8));
    else p = pos(ca).add(pos(cb)).multiplyScalar(0.5);
    const nn = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    const s = mixSkin(a, b);
    m = push(p, nn, [(UV.getX(a) + UV.getX(b)) / 2, (UV.getY(a) + UV.getY(b)) / 2], s.si, s.sw);
    mids.set(k, m);
    return m;
  };
  const outI: number[] = [];
  for (let t = 0; t < tris; t++) {
    const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2];
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    const A = oldNew[a], B = oldNew[b], C = oldNew[c];
    outI.push(A, ab, ca, ab, B, bc, ca, bc, C, ab, bc, ca);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(outP, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(outN, 3));
  o.setAttribute('uv', new THREE.Float32BufferAttribute(outUV, 2));
  o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(outSI, 4));
  o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(outSW, 4));
  o.setIndex(outI);
  return o;
};

/** نورمالز ناعمة حتى على خطوط الـuv */
const smoothNormals = (g: THREE.BufferGeometry) => {
  g.computeVertexNormals();
  const P = g.attributes.position as Attr, N = g.attributes.normal as Attr;
  const acc = new Map<string, THREE.Vector3>();
  const key = (i: number) => `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`;
  for (let i = 0; i < P.count; i++) {
    const k = key(i);
    const v = acc.get(k) ?? new THREE.Vector3();
    v.add(new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i)));
    acc.set(k, v);
  }
  for (let i = 0; i < P.count; i++) {
    const v = acc.get(key(i))!.clone().normalize();
    N.setXYZ(i, v.x, v.y, v.z);
  }
  N.needsUpdate = true;
};

/** جلد: لون دافي، لمعة خفيفة، ونعومة تحت السطح (sheen). uLit = توهج كل عضمة (تلوين المفاصل) */
const makeHandSkin = (lit: {value: number[]}, seg: {value: number[]}) => {
  const b = softNoise().clone();
  b.needsUpdate = true;
  b.repeat.set(6, 6);
  const m = new THREE.MeshPhysicalMaterial({
    color: '#c99883', roughness: 0.48, metalness: 0, sheen: 0.55, sheenColor: new THREE.Color('#f3c4b4'), sheenRoughness: 0.45,
    clearcoat: 0.08, clearcoatRoughness: 0.6, specularIntensity: 0.5, envMapIntensity: 0.9, bumpMap: b, bumpScale: 0.15,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = lit;
    sh.uniforms.uSeg = seg;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uLit[25];\nuniform float uSeg[25];\nvarying float vLit;\nvarying float vCrease;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_SKINNING
  vLit = uLit[int(skinIndex.x)] * skinWeight.x + uLit[int(skinIndex.y)] * skinWeight.y + uLit[int(skinIndex.z)] * skinWeight.z + uLit[int(skinIndex.w)] * skinWeight.w;
  // خط المفصل: وين أقوى عضمتين (من عضمات الأصابع) وزنهم متساوي تقريباً
  float W4[4] = float[4](skinWeight.x, skinWeight.y, skinWeight.z, skinWeight.w);
  int I4[4] = int[4](int(skinIndex.x), int(skinIndex.y), int(skinIndex.z), int(skinIndex.w));
  int ia = 0;
  for (int q = 1; q < 4; q++) if (W4[q] > W4[ia]) ia = q;
  int ib = ia == 0 ? 1 : 0;
  for (int q = 0; q < 4; q++) if (q != ia && W4[q] > W4[ib]) ib = q;
  float both = step(0.4, uSeg[I4[ia]] * uSeg[I4[ib]]) * step(0.2, W4[ib]);
  vCrease = both * (1.0 - smoothstep(0.0, 0.3, W4[ia] - W4[ib]));
#else
  vLit = 0.0;
  vCrease = 0.0;
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLit;\nvarying float vCrease;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  float lk = smoothstep(0.1, 0.9, vLit);\n  diffuseColor.rgb = diffuseColor.rgb + 0.0 * lk;\n  float cr = smoothstep(0.55, 0.95, vCrease);\n  diffuseColor.rgb *= 1.0 - 0.0 * cr;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);\n  totalEmissiveRadiance += vec3(0.0) * lk * fr;');
  };
  m.customProgramCacheKey = () => 'mizwala-hand-lit-v10';
  return m;
};

/** رقم مكتوب بخط Cairo (رمادي غامق، أطراف ناعمة) */
const digitCache = new Map<number, THREE.Texture>();
const digitTex = (n: number) => {
  let t = digitCache.get(n);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.font = '700 92px Cairo';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(52, 44, 42, 1)';
  g.shadowColor = 'rgba(52, 44, 42, 0.5)';
  g.shadowBlur = 3;
  g.fillText(String(n), 64, 72);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  digitCache.set(n, t);
  return t;
};
/** شكل كبسولة ناعمة (رسمة فوق المفصل): تعبئة رمادية فاتحة شفافة وحد أفتح، وأطراف ناعمة */
let PILL: THREE.Texture | null = null;
const pillTex = () => {
  if (PILL) return PILL;
  const W = 96, H = 192, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const r = 34, x0 = 12, y0 = 12, w = W - 24, h = H - 24;
  const path = () => {
    g.beginPath();
    g.moveTo(x0 + r, y0); g.lineTo(x0 + w - r, y0); g.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
    g.lineTo(x0 + w, y0 + h - r); g.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
    g.lineTo(x0 + r, y0 + h); g.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
    g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0);
    g.closePath();
  };
  g.shadowColor = 'rgba(235, 240, 248, 0.6)';
  g.shadowBlur = 8;
  path();
  g.fillStyle = 'rgba(226, 232, 242, 0.42)';
  g.fill();
  g.shadowBlur = 0;
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(248, 250, 255, 0.85)';
  path();
  g.stroke();
  PILL = new THREE.CanvasTexture(c);
  PILL.colorSpace = THREE.SRGBColorSpace;
  PILL.anisotropy = 8;
  return PILL;
};

let GS: THREE.Texture | null = null;
const GLOW_SOFT = () => {
  if (GS) return GS;
  const S = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,236,214,0.9)');
  gr.addColorStop(0.35, 'rgba(255,200,150,0.35)');
  gr.addColorStop(1, 'rgba(255,170,110,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  GS = new THREE.CanvasTexture(c);
  GS.colorSpace = THREE.SRGBColorSpace;
  return GS;
};

/** نستنى خط Cairo قبل ما نرسم الأرقام */
const useCairo = () => {
  const [ok, setOk] = useState(() => document.fonts.check('700 92px Cairo'));
  useLayoutEffect(() => {
    if (ok) return;
    const h = delayRender('cairo for hand digits');
    document.fonts.load('700 92px Cairo', '0123456789').then(() => { setOk(true); continueRender(h); });
  }, [ok]);
  return ok;
};

export type HandBones = Record<string, THREE.Bone>;
export type HandPose = (b: HandBones, rest: Record<string, THREE.Quaternion>) => void;

/** إيد حقيقية. side = left/right. pose بيتعدّل كل فريم على العضمات. lit[12] = تلوين المفاصل (سبابة→خنصر، تحت→فوق) */
export const RealHand: React.FC<{side: 'left' | 'right'; pose?: HandPose; scale?: number; color?: string; subdiv?: number; onBones?: (b: HandBones) => void; lit?: number[]; palm?: THREE.Vector3}> = ({side, pose, scale = 1, color, subdiv = 2, onBones, lit, palm}) => {
  const {gltf, hold} = useGLB(staticFile(`hands/${side}.glb`));
  const fontOk = useCairo();
  const {advance} = useThree();
  const released = useRef(false);
  const inst = useMemo(() => {
    if (!gltf) return null;
    const root = skeletonClone(gltf.scene) as THREE.Object3D;
    const bones: HandBones = {};
    const litU = {value: new Array(25).fill(0)};
    const segU = {value: new Array(25).fill(0)};
    const mat = makeHandSkin(litU, segU);
    if (color) mat.color.set(color);
    let skel: THREE.Skeleton | null = null;
    root.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isSkinnedMesh) {
        let g = m.geometry as THREE.BufferGeometry;
        for (let i = 0; i < subdiv; i++) g = subdivideOnce(g);
        smoothNormals(g);
        m.geometry = g;
        m.material = mat;
        m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false;
        skel = m.skeleton;
      }
      if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone;
    });
    const rest: Record<string, THREE.Quaternion> = {};
    const restP: Record<string, THREE.Vector3> = {};
    Object.entries(bones).forEach(([k, b]) => { rest[k] = b.quaternion.clone(); restP[k] = b.position.clone(); });
    // رقم كل عضمة بالهيكل: المفصل s بالإصبع f = العضمة ch[1+s] (والأخير معه الراس)
    const segBones = SEG_LIST.map(([f, s]) => {
      const ch = CHAINS[FINGER_NAMES[f]];
      const names = s === 2 ? [ch[3], ch[4]] : [ch[1 + s]];
      return names.map((n) => skel!.bones.indexOf(bones[n]));
    });
    // عضمات الأصابع والإبهام (مش الرسغ ولا الرؤوس) = وين بتطلع خطوط المفاصل
    skel!.bones.forEach((bn, i) => { segU.value[i] = /phalanx/.test(bn.name) ? 1 : /metacarpal/.test(bn.name) ? 0.5 : 0; });
    // أرقام مكتوبة على المفاصل (رمادي غامق متل قلم على الجلد): أولاد للعضمة، فبتمشي معها
    const digits: THREE.Mesh[] = [];
    if (lit && fontOk) {
      const pd = palm ?? PALM_DIR;
      SEG_LIST.forEach(([f, sg], i) => {
        const ch = CHAINS[FINGER_NAMES[f]];
        const bone = bones[ch[1 + sg]], next = bones[ch[2 + sg]];
        const inv = bone.quaternion.clone().invert();
        const along = next.position.clone().sub(bone.position);
        const mid = bone.position.clone().add(along.clone().multiplyScalar(0.5)).add(pd.clone().multiplyScalar([0.0118, 0.0098, 0.0088][sg] + (f === 3 ? -0.0008 : 0)));
        const local = mid.sub(bone.position).applyQuaternion(inv);
        // اتجاه الكف واتجاه الإصبع بإحداثيات العضمة
        const n = pd.clone().applyQuaternion(inv).normalize();
        const u = along.applyQuaternion(inv).normalize();
        const x = new THREE.Vector3().crossVectors(u, n).normalize();
        const u2 = new THREE.Vector3().crossVectors(n, x).normalize();
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u2, n));
        void q; void i;
        // نقطة صغيرة مضوية (أبيض دافي) مع هالة كهرماني ناعمة
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.0013, 20, 14), new THREE.MeshBasicMaterial({color: '#ffe9d2', transparent: true, toneMapped: false}));
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: GLOW_SOFT(), color: '#ffc58a', transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending}));
        halo.scale.setScalar(0.0085);
        halo.renderOrder = 4;
        mesh.add(halo);
        mesh.position.copy(local);
        mesh.renderOrder = 3;
        bone.add(mesh);
        digits.push(mesh);
      });
    }
    return {root, bones, rest, restP, litU, segBones, digits};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf, subdiv, color, fontOk]);
  useLayoutEffect(() => {
    if (!inst) return;
    Object.entries(inst.rest).forEach(([k, q]) => { inst.bones[k].quaternion.copy(q); inst.bones[k].position.copy(inst.restP[k]); });
    pose?.(inst.bones, inst.rest);
    const arr = inst.litU.value;
    arr.fill(0);
    inst.segBones.forEach((ids, i) => ids.forEach((id) => { if (id >= 0) arr[id] = lit?.[i] ?? 0; }));
    inst.digits.forEach((d, i) => {
      const v = lit?.[i] ?? 0;
      d.visible = v > 0.01;
      (d.material as THREE.MeshBasicMaterial).opacity = 0.55 * v;
      const h = d.children[0] as THREE.Sprite;
      (h.material as THREE.SpriteMaterial).opacity = 0.42 * v;
      // نبضة صغيرة لحظة اللمس، بعدين بتهدى
      d.scale.setScalar(0.6 + 0.4 * v);
    });
    inst.root.updateMatrixWorld(true);
    onBones?.(inst.bones);
    if (!released.current) {
      released.current = true;
      requestAnimationFrame(() => requestAnimationFrame(() => { advance(performance.now()); continueRender(hold); }));
    }
  });
  if (!inst) return null;
  return (
    <group scale={scale}>
      <primitive object={inst.root} />
    </group>
  );
};

/** تدوير عضمة حوالين محورها المحلي */
export const bend = (b: THREE.Bone | undefined, axis: THREE.Vector3, ang: number) => {
  if (!b || ang === 0) return;
  b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis, ang));
};

/* ---------- حركة الأصابع (العضمات بالموديل مسطّحة: كل وحدة بمكانها بالـArmature) ---------- */

export const CHAINS: Record<string, string[]> = {
  thumb: ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'],
  index: ['index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip'],
  middle: ['middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip'],
  ring: ['ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip'],
  pinky: ['pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'],
};
export const FINGER_NAMES = ['index', 'middle', 'ring', 'pinky'] as const;
const X = new THREE.Vector3(1, 0, 0);

/** ثني سلسلة: angles[j] على المفصل chain[j] (حوالين محوره المحلي axis) */
export const flexChain = (b: HandBones, chain: string[], angles: number[], axis = X) => {
  angles.forEach((a, j) => {
    if (!a) return;
    const pj = b[chain[j]];
    const pivot = pj.position.clone();
    const ax = axis.clone().applyQuaternion(pj.quaternion).normalize();
    const R = new THREE.Quaternion().setFromAxisAngle(ax, a);
    for (let k = j; k < chain.length; k++) {
      const bk = b[chain[k]];
      bk.position.sub(pivot).applyQuaternion(R).add(pivot);
      bk.quaternion.premultiply(R);
    }
  });
};

/** IK بسيط (CCD) للإبهام: راس الإبهام لعند الهدف (بإحداثيات الـArmature) */
export const reachThumb = (b: HandBones, target: THREE.Vector3, iters = 12, maxStep = 0.5) => {
  const ch = CHAINS.thumb;
  const tip = b[ch[ch.length - 1]];
  for (let it = 0; it < iters; it++) {
    for (let j = ch.length - 2; j >= 0; j--) {
      const pj = b[ch[j]].position.clone();
      const toTip = tip.position.clone().sub(pj).normalize();
      const toT = target.clone().sub(pj).normalize();
      let q = new THREE.Quaternion().setFromUnitVectors(toTip, toT);
      const ang = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
      if (ang > maxStep) q = new THREE.Quaternion().slerp(q, maxStep / ang);
      for (let k = j; k < ch.length; k++) {
        const bk = b[ch[k]];
        bk.position.sub(pj).applyQuaternion(q).add(pj);
        bk.quaternion.premultiply(q);
      }
    }
  }
};

/** مركز فالانكس s (0..2) بإصبع f، على وجه الكف (offset لجهة الكف) */
export const segPoint = (b: HandBones, f: number, s: number, palm: THREE.Vector3, off = 0.009) => {
  const ch = CHAINS[FINGER_NAMES[f]];
  const a = b[ch[1 + s]].position, c = b[ch[2 + s]].position;
  return a.clone().add(c).multiplyScalar(0.5).add(palm.clone().multiplyScalar(off));
};

/* ---------- وضع العدّ: الإبهام على مفصل، والإصبع بينحني لعنده ---------- */

export const PALM_DIR = new THREE.Vector3(-1, 0, 0);
/** بُعد راس الإبهام عن محور الإصبع: سمك الإصبع + سمك الإبهام (عشان يلمس فوقه مش جواه) */
export const TOUCH_OFF = 0.0185;
const ALL4 = ['index', 'middle', 'ring', 'pinky'];
const meetCache = new Map<string, number>();
const snap = (b: HandBones) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, {p: v.position.clone(), q: v.quaternion.clone()}]));
const restore = (b: HandBones, s: ReturnType<typeof snap>) => Object.entries(s).forEach(([k, v]) => { b[k].position.copy(v.p); b[k].quaternion.copy(v.q); });
const RELAX = [0, -0.05, -0.06, -0.04];

/** انحناء الإصبع f بقيمة m (m=0 مرتاح) */
const fingerFlex = (b: HandBones, f: number, m: number) => flexChain(b, CHAINS[ALL4[f]], [0, RELAX[1] - m, RELAX[2] - m * 0.95, RELAX[3] - m * 0.7]);

/** أقل انحناء للإصبع بخلّي الإبهام يوصل للمفصل (محسوب مرة وحدة لكل مفصل) */
export const meetFor = (b: HandBones, f: number, s: number, palm = PALM_DIR) => {
  const key = `${f},${s},${palm.x},${TOUCH_OFF}`;
  const c = meetCache.get(key);
  if (c !== undefined) return c;
  const base = snap(b);
  let best = 1.4;
  for (let m = 0.1; m <= 1.4; m += 0.05) {
    fingerFlex(b, f, m);
    const T = segPoint(b, f, s, palm, TOUCH_OFF);
    reachThumb(b, T, 24, 0.35);
    const miss = b['thumb-tip'].position.distanceTo(T);
    restore(b, base);
    if (miss < 0.004) { best = m; break; }
  }
  meetCache.set(key, best);
  return best;
};

/**
 * وضع العدّ: الإبهام رايح من مفصل a لمفصل c (k = 0..1)، وw = قديش الإيد بوضع العدّ (0 = مرتاحة).
 * الإصبع الحالي بيرجع يرتاح، والجاي بينحني، والإبهام بيمشي بقوس ناعم لبرّا الكف.
 */
export const countPose = (b: HandBones, a: number, c: number, k: number, w = 1, lift = 0.012, palm = PALM_DIR) => {
  const tipRest = b['thumb-tip'].position.clone();
  const fa = Math.floor(a / 3), sa = a % 3, fc = Math.floor(c / 3), sc = c % 3;
  const ma = meetFor(b, fa, sa, palm), mc = meetFor(b, fc, sc, palm);
  const flexes = [0, 0, 0, 0];
  if (fa === fc) flexes[fa] = lerpN(ma, mc, k);
  else { flexes[fa] = ma * (1 - k); flexes[fc] = mc * k; }
  flexes.forEach((m, f) => fingerFlex(b, f, m * w));
  const Ta = segPoint(b, fa, sa, palm, TOUCH_OFF), Tc = segPoint(b, fc, sc, palm, TOUCH_OFF);
  const T = Ta.lerp(Tc, k).add(palm.clone().multiplyScalar(lift * Math.sin(Math.PI * k)));
  // من مكان الإبهام المرتاح لعند الهدف، بقوس لبرّا
  const Tw = tipRest.clone().lerp(T, w).add(palm.clone().multiplyScalar(0.02 * Math.sin(Math.PI * w)));
  reachThumb(b, Tw, 24, 0.35);
};
const lerpN = (x: number, y: number, k: number) => x + (y - x) * k;

/** إيد مرتاحة (أصابع شبه مفرودة) + إبهام لعند نقطة */
export const relaxPose = (b: HandBones) => ALL4.forEach((_, f) => fingerFlex(b, f, 0));

/** طي أصابع (folds[f] = 0..1 لكل إصبع، folds[4] = الإبهام) */
export const foldPose = (b: HandBones, folds: number[], palm: THREE.Vector3) => {
  ALL4.forEach((_, f) => fingerFlex(b, f, 1.5 * folds[f]));
  const w = folds[4] ?? 0;
  if (w > 0) {
    const tipRest = b['thumb-tip'].position.clone();
    // الإبهام بينطوي فوق الأصابع المطوية (نص الكف لقدّام)
    // فوق الأصابع المطوية (السلامية الوسطى للسبابة والوسطى)، لبرّا الكف
    const im = b['index-finger-phalanx-intermediate'].position, md = b['middle-finger-phalanx-intermediate'].position;
    const ip = b['index-finger-phalanx-distal'].position, mp = b['middle-finger-phalanx-distal'].position;
    const mid = im.clone().lerp(md, 0.45).lerp(ip.clone().lerp(mp, 0.45), 0.5).add(palm.clone().multiplyScalar(0.016));
    reachThumb(b, tipRest.lerp(mid, w), 24, 0.35);
  }
};

/** نقطة على وجه المفصل (بإحداثيات الـArmature) — للعلامات */
export const SEG_LIST = [0, 1, 2, 3].flatMap((f) => [0, 1, 2].map((s) => [f, s] as [number, number]));

