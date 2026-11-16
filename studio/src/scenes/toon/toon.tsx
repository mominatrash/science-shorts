import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';

/**
 * عدّة الشخصيات الكرتونية: تظليل toon بـ3 درجات + حدود سودا (Outlines)
 * + وجه مرسوم 2D على رقعة كروية فوق الراس.
 */

export const INK = '#15110e';

let grad: THREE.DataTexture | null = null;
/** خريطة تدرّج 3 درجات للتظليل الكرتوني */
export const toonGradient = () => {
  if (grad) return grad;
  const d = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  grad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;
  return grad;
};

export const ToonMat: React.FC<{color: string; emissive?: string; ei?: number; opacity?: number; map?: THREE.Texture | null}> = ({color, emissive = '#000000', ei = 0, opacity = 1, map = null}) => (
  <meshToonMaterial color={color} gradientMap={toonGradient()} emissive={emissive} emissiveIntensity={ei} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} map={map} />
);

/** geometry بتنبني من key وبتنمسح لما تتغيّر (ما في تسريب ذاكرة بالريندر الطويل) */
export const useGeo = (make: () => THREE.BufferGeometry, key: string) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(make, [key]);
  useEffect(() => () => g.dispose(), [g]);
  return g;
};

const hullMats = new Map<number, THREE.ShaderMaterial>();
/** مادة الحد الأسود: inverted hull، سماكتها ثابتة تقريباً بالبكسل (بتكبر مع البعد) */
export const outlineMat = (line: number) => {
  const k = Math.round(line * 100) / 100;
  let m = hullMats.get(k);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {w: {value: 0.0042 * k}, col: {value: new THREE.Color(INK)}},
    vertexShader: `uniform float w;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal);
      mv.xyz += n * w * clamp(-mv.z, 0.5, 30.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.0); }`,
  });
  hullMats.set(k, m);
  return m;
};

/** مجسّم كرتوني جاهز: لون toon + حد أسود. line = مضاعف سماكة الحد (0 = بلا حد) */
export const Toon: React.FC<React.PropsWithChildren<{
  color: string; line?: number; position?: [number, number, number]; rotation?: [number, number, number]; quaternion?: THREE.Quaternion;
  scale?: number | [number, number, number]; geometry?: THREE.BufferGeometry; shadow?: boolean;
  opacity?: number; emissive?: string; ei?: number; map?: THREE.Texture | null; keepLine?: boolean;
}>> = ({color, line = 1, children, geometry, position, rotation, quaternion, scale, shadow = true, opacity = 1, emissive, ei, map, keepLine = false}) => {
  const ref = useRef<THREE.Mesh>(null);
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(geometry ?? null);
  useLayoutEffect(() => {
    const g = geometry ?? ref.current?.geometry ?? null;
    setGeo(g);
  }, [geometry]);
  // الحد بيتحسب بفضاء الكاميرا، فالـscale ما بيأثر عسماكته
  return (
    <group position={position} rotation={rotation} quaternion={quaternion} scale={scale} visible={opacity >= 0.01}>
      <mesh ref={ref} castShadow={shadow} receiveShadow geometry={geometry}>
        {children}
        <ToonMat key={opacity < 1 ? 't' : 'o'} color={color} opacity={opacity} emissive={emissive} ei={ei} map={map} />
      </mesh>
      {line > 0 && geo && (keepLine || opacity > 0.5) && (
        <mesh geometry={geo} material={outlineMat(line)} />
      )}
    </group>
  );
};

/** خط أسود (إيد/إجر) عبر نقاط */
export const Stick: React.FC<{pts: [number, number, number][]; r?: number}> = ({pts, r = 0.02}) => {
  const key = pts.map((p) => p.map((v) => v.toFixed(3)).join(',')).join('|');
  const geo = useGeo(() => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(c, 20, r, 8, false);
  }, key + r);
  return (
    <mesh geometry={geo} castShadow>
      <meshBasicMaterial color={INK} />
    </mesh>
  );
};

/** canvas شفاف بيترسم كل ما تغيّر key */
export const useCanvasTex = (size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, key: string) => {
  const {c, t} = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    return {c: cv, t: tx};
  }, [size]);
  useMemo(() => {
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, size, size);
    draw(g, size);
    t.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return t;
};

/**
 * رقعة كروية قدّام الراس عليها الوجه. span = زاوية الرقعة (راديان)،
 * ومركز الـcanvas = النقطة الأمامية للكرة.
 */
export const FacePatch: React.FC<{r: number; map: THREE.Texture; span?: number; opacity?: number}> = ({r, map, span = 1.7, opacity = 1}) => (
  <mesh renderOrder={2}>
    <sphereGeometry args={[r * 1.004, 64, 64, Math.PI / 2 - span / 2, span, Math.PI / 2 - span / 2, span]} />
    <meshToonMaterial map={map} gradientMap={toonGradient()} transparent opacity={opacity} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
  </mesh>
);

/** أدوات رسم بالحبر */
export const stroke = (g: CanvasRenderingContext2D, w: number, f: () => void, color = INK) => {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  f();
  g.stroke();
};
export const fill = (g: CanvasRenderingContext2D, color: string, f: () => void) => {
  g.fillStyle = color;
  g.beginPath();
  f();
  g.fill();
};
/** حاجب سميك متدرّج (متل الرسم بالفرشاة) */
export const brow = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, bend: number, w0: number, w1: number) => {
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n;
    const p = (t: number) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * bend] as const;
    const [ax, ay] = p(a), [bx, by] = p(b);
    stroke(g, w0 + (w1 - w0) * a, () => { g.moveTo(ax, ay); g.lineTo(bx, by); });
  }
};

/** وجه التثاؤب العام: y = 0..1 (0 عادي، 1 تثاؤب كامل). blink = 0..1 */
export const drawYawnMouth = (g: CanvasRenderingContext2D, cx: number, cy: number, y: number, k: number) => {
  // تم صغير عادي → بيضاوي كبير
  const w = (14 + 46 * y) * k, h = (8 + 92 * Math.pow(y, 0.9)) * k;
  const yy = cy + h * 0.25;
  if (y < 0.08) {
    stroke(g, 9 * k, () => { g.moveTo(cx - 22 * k, cy); g.quadraticCurveTo(cx, cy + 12 * k, cx + 22 * k, cy - 2 * k); });
    return;
  }
  fill(g, '#3d0d16', () => g.ellipse(cx, yy, w, h, 0, 0, Math.PI * 2));
  // لسان
  g.save();
  g.beginPath();
  g.ellipse(cx, yy, w, h, 0, 0, Math.PI * 2);
  g.clip();
  fill(g, '#ef7d8c', () => g.ellipse(cx, yy + h * 0.78, w * 0.8, h * 0.45, 0, 0, Math.PI * 2));
  // لهاة صغيرة
  if (y > 0.5) fill(g, '#b8404f', () => g.ellipse(cx, yy - h * 0.72, 6 * k, 11 * k * y, 0, 0, Math.PI * 2));
  g.restore();
  stroke(g, 9 * k, () => g.ellipse(cx, yy, w, h, 0, 0, Math.PI * 2));
};

/** عين: مفتوحة (بيضاوي أسود) → مسكّرة بقوة (قوس) */
export const drawEye = (g: CanvasRenderingContext2D, cx: number, cy: number, close: number, k: number, side: 1 | -1) => {
  if (close < 0.85) {
    const ry = 27 * k * (1 - close);
    fill(g, INK, () => g.ellipse(cx, cy, 18 * k, Math.max(3 * k, ry), 0, 0, Math.PI * 2));
    if (ry > 10 * k) fill(g, '#ffffff', () => g.ellipse(cx - 5 * k * side, cy - ry * 0.4, 4.5 * k, 5.5 * k, 0, 0, Math.PI * 2));
    return;
  }
  // مغمّضة بقوة: قوس لتحت + تجعيدة
  stroke(g, 9 * k, () => { g.moveTo(cx - 24 * k, cy - 4 * k); g.quadraticCurveTo(cx, cy + 14 * k, cx + 24 * k, cy - 4 * k); });
  stroke(g, 5 * k, () => { g.moveTo(cx + 30 * k * side, cy - 2 * k); g.lineTo(cx + 40 * k * side, cy - 8 * k); });
};

/** دمعة صغيرة من التثاؤب */
export const drawTear = (g: CanvasRenderingContext2D, cx: number, cy: number, a: number, k: number) => {
  if (a <= 0) return;
  g.globalAlpha = a;
  fill(g, '#9fe3ff', () => {
    g.moveTo(cx, cy - 14 * k);
    g.quadraticCurveTo(cx + 10 * k, cy + 2 * k, cx, cy + 9 * k);
    g.quadraticCurveTo(cx - 10 * k, cy + 2 * k, cx, cy - 14 * k);
  });
  stroke(g, 3.5 * k, () => {
    g.moveTo(cx, cy - 14 * k);
    g.quadraticCurveTo(cx + 10 * k, cy + 2 * k, cx, cy + 9 * k);
    g.quadraticCurveTo(cx - 10 * k, cy + 2 * k, cx, cy - 14 * k);
  });
  g.globalAlpha = 1;
};
