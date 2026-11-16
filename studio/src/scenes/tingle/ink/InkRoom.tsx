import React from 'react';
import * as THREE from 'three';
import {boxG, canvasTex, coreMat, cylG, M, sphG} from '../../../inkbeat/core/kit';
import {glowTex} from '../nerve';
import type {V3} from '../../../inkbeat/types';

/**
 * صالون بالليل بنظام inkbeat: خشب ودهان وقماش مرسومين، ≥ 12 غرض بالكادر، ضو قمر أزرق من الشباك،
 * ولمبة طاولة دافية (practical) + شريط LED برتقالي ورا الكنباية.
 * الكنباية: المقعد فوق على y = 0.46، والظهر ورا على z = −0.5.
 */

const cityTex = () => canvasTex('ink-city', 256, 320, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#141a5a');
  gr.addColorStop(1, '#3a4ab0');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#0e1240';
  for (let i = 0; i < 8; i++) { const x = (i * w) / 7 - 12; const hh = h * (0.35 + r() * 0.35); g.fillRect(x, h - hh, w / 7 - 3, hh); }
  for (let i = 0; i < 46; i++) { g.fillStyle = r() < 0.72 ? '#ffc070' : '#9fd8ff'; g.fillRect(r() * w, h - r() * h * 0.6, 5, 7); }
  g.fillStyle = '#e8ecff';
  g.beginPath(); g.arc(w * 0.72, h * 0.2, 16, 0, 7); g.fill();
});

export const InkRoom: React.FC<{lamp?: number}> = ({lamp = 1}) => (
  <group>
    {/* أرض خشب ألواح + حيطان دهان */}
    <M g={boxG(9, 0.06, 7)} p={[0, -0.03, 1.2]} c="#8a5a3c" tex="planks" />
    <M g={boxG(9, 3.2, 0.12)} p={[0, 1.6, -1.12]} c="#3b4a78" tex="plaster" />
    <M g={boxG(0.12, 3.2, 7)} p={[-3.0, 1.6, 1.2]} c="#34426c" tex="plaster" />
    {/* إطار أرضية خشب عالحيط */}
    <M g={boxG(9, 0.12, 0.04)} p={[0, 0.06, -1.04]} c="#2a2236" tex="wood" />

    {/* الشباك: مدينة بالليل ورا الزجاج (مش سما فاضية) + برواز + ستارتين */}
    <group position={[-1.75, 1.75, -1.05]}>
      <mesh position={[0, 0, 0.005]} material={new THREE.MeshBasicMaterial({map: cityTex(), toneMapped: false})}>
        <planeGeometry args={[1.1, 1.35]} />
      </mesh>
      {[[0, 0.71, 1.24, 0.07], [0, -0.71, 1.24, 0.07], [-0.585, 0, 0.07, 1.48], [0.585, 0, 0.07, 1.48], [0, 0, 0.04, 1.35]].map(([x, y, w, h], i) => (
        <M key={i} g={boxG(w, h, 0.06)} p={[x, y, 0.04]} c="#e8dcc4" tex="wood" />
      ))}
      <M g={boxG(0.3, 1.75, 0.06)} p={[-0.78, -0.05, 0.1]} c="#7b3f5e" tex="fabric" />
      <M g={boxG(0.3, 1.75, 0.06)} p={[0.78, -0.05, 0.1]} c="#7b3f5e" tex="fabric" />
      <M g={cylG(0.02, 0.02, 2.0, 10)} p={[0, 0.86, 0.12]} r={[0, 0, Math.PI / 2]} c="#2a2236" tex="metal" />
    </group>

    {/* رف عالحيط عليه كتب ونبتة صغيرة */}
    <group position={[1.15, 1.85, -0.98]}>
      <M g={boxG(1.1, 0.04, 0.22)} c="#6b4430" tex="wood" />
      {[['#c46a78', 0.06, 0.24], ['#d6a137', 0.05, 0.2], ['#2e8a86', 0.07, 0.26], ['#efe6d2', 0.05, 0.22], ['#3d5fbf', 0.06, 0.25]].map(([c, w, h], i) => (
        <M key={i} g={boxG(w as number, h as number, 0.17)} p={[-0.42 + i * 0.075, 0.02 + (h as number) / 2, 0]} r={[0, 0, i === 4 ? -0.18 : 0]} c={c as string} tex="paper" />
      ))}
      <M g={cylG(0.06, 0.05, 0.1, 16)} p={[0.32, 0.07, 0]} c="#b0503c" tex="stone" />
      <M g={sphG(0.09, 14)} p={[0.32, 0.17, 0]} c="#5f8a4e" tex="fabric" />
    </group>
    {/* برواز صورتين */}
    <group position={[0.35, 1.95, -1.05]}>
      <M g={boxG(0.46, 0.36, 0.04)} c="#e8dcc4" tex="wood" />
      <mesh position={[0, 0, 0.022]} material={coreMat('#ff8a3d', 0.55)}><planeGeometry args={[0.36, 0.26]} /></mesh>
    </group>
    <group position={[-0.25, 1.62, -1.05]}>
      <M g={boxG(0.26, 0.34, 0.04)} c="#2a2236" tex="wood" />
      <mesh position={[0, 0, 0.022]} material={coreMat('#5ad1ff', 0.5)}><planeGeometry args={[0.18, 0.26]} /></mesh>
    </group>

    {/* الكنباية */}
    <group>
      <M g={boxG(2.1, 0.24, 0.8)} p={[0, 0.34, -0.12]} c="#3c5280" tex="fabric" />
      <M g={boxG(2.1, 0.62, 0.24)} p={[0, 0.66, -0.48]} r={[-0.12, 0, 0]} c="#3c5280" tex="fabric" />
      {[-1, 1].map((s) => <M key={s} g={boxG(0.24, 0.48, 0.88)} p={[s * 1.17, 0.44, -0.12]} c="#34487a" tex="fabric" />)}
      {[[-0.55, 0.12], [0.62, -0.1]].map(([x, rz], i) => <M key={i} g={boxG(0.58, 0.4, 0.14)} p={[x, 0.72, -0.32]} r={[-0.25, 0, rz]} c={i ? '#c46a78' : '#d6a137'} tex="fabric" />)}
      {[-1, 1].map((s) => [-0.42, 0.2].map((z) => <M key={`${s}${z}`} g={cylG(0.035, 0.025, 0.22, 10)} p={[s * 1.0, 0.11, z]} c="#2a1a14" tex="wood" />))}
      {/* بطانية مطوية عطرف الكنباية */}
      <M g={boxG(0.5, 0.08, 0.6)} p={[-0.8, 0.5, -0.05]} r={[0, 0.2, 0.04]} c="#7c9868" tex="fabric" />
    </group>

    {/* شريط LED برتقالي ورا الكنباية */}
    <mesh position={[0, 1.02, -1.05]} material={coreMat('#ff8a3d', 1.15)}><boxGeometry args={[3.2, 0.025, 0.02]} /></mesh>
    {[-1.1, 0, 1.1].map((x) => <pointLight key={x} position={[x, 1.1, -0.85]} color="#ff8a3d" intensity={1.6} distance={2.4} decay={2} />)}

    {/* طاولة جانبية + لمبة طاولة (practical) + كاسة + كتب */}
    <group position={[1.62, 0, -0.2]}>
      <M g={boxG(0.5, 0.05, 0.5)} p={[0, 0.52, 0]} c="#6b4430" tex="wood" />
      <M g={cylG(0.03, 0.04, 0.5, 10)} p={[0, 0.26, 0]} c="#4a3626" tex="wood" />
      <M g={cylG(0.07, 0.09, 0.04, 20)} p={[0.08, 0.565, -0.08]} c="#2a2236" tex="metal" />
      <M g={cylG(0.012, 0.012, 0.32, 8)} p={[0.08, 0.74, -0.08]} c="#2a2236" tex="metal" />
      <mesh position={[0.08, 0.95, -0.08]} material={coreMat('#ffcf86', 0.75 * lamp)}><cylinderGeometry args={[0.1, 0.16, 0.18, 24, 1, true]} /></mesh>
      <mesh position={[0.08, 0.9, -0.08]} material={coreMat('#ffe0a0', 1.1 * lamp)}><sphereGeometry args={[0.035, 12, 8]} /></mesh>
      <pointLight position={[0.08, 0.88, -0.02]} color="#ffb050" intensity={2.6 * lamp} distance={3.2} decay={2} />
      <M g={cylG(0.04, 0.035, 0.09, 16)} p={[-0.12, 0.6, 0.1]} c="#efe6d2" tex="stone" />
      <M g={boxG(0.2, 0.04, 0.15)} p={[-0.1, 0.565, -0.12]} c="#b0503c" tex="paper" />
      <M g={boxG(0.18, 0.035, 0.14)} p={[-0.1, 0.6, -0.12]} r={[0, 0.2, 0]} c="#2e8a86" tex="paper" />
    </group>

    {/* نبتة كبيرة بقوار بالزاوية */}
    <group position={[-2.45, 0, -0.55]}>
      <M g={cylG(0.2, 0.15, 0.4, 20)} p={[0, 0.2, 0]} c="#c46a3c" tex="stone" />
      {[[0, 0.62, 0, 0.26], [0.16, 0.85, 0.05, 0.2], [-0.15, 0.8, -0.04, 0.22], [0.02, 1.05, 0, 0.17]].map(([x, y, z, r], i) => (
        <M key={i} g={sphG(r, 16)} p={[x, y, z]} c={i % 2 ? '#4f7a44' : '#5f8a4e'} tex="fabric" />
      ))}
    </group>

    {/* سجادة + طاولة قهوة عليها لابتوب مسكّر وصحن */}
    <M g={cylG(1.25, 1.25, 0.02, 48)} p={[0, 0.012, 0.95]} s={[1, 1, 0.62]} c="#a84a5a" tex="fabric" />
    <group position={[0.15, 0, 1.05]}>
      <M g={boxG(1.0, 0.05, 0.5)} p={[0, 0.4, 0]} c="#6b4430" tex="wood" />
      {[[-0.44, -0.2], [0.44, -0.2], [-0.44, 0.2], [0.44, 0.2]].map(([x, z], i) => <M key={i} g={boxG(0.05, 0.38, 0.05)} p={[x, 0.19, z]} c="#4a3626" tex="wood" />)}
      <M g={boxG(0.34, 0.025, 0.24)} p={[-0.18, 0.44, 0]} r={[0, 0.25, 0]} c="#9aa3b2" tex="metal" />
      <M g={cylG(0.11, 0.07, 0.05, 24)} p={[0.25, 0.45, 0.05]} c="#efe6d2" tex="stone" />
      <M g={sphG(0.04, 10)} p={[0.23, 0.48, 0.05]} c="#d6a137" tex="fabric" />
      <M g={sphG(0.04, 10)} p={[0.28, 0.48, 0.03]} c="#b0503c" tex="fabric" />
    </group>
  </group>
);

/** وخزات ضو برتقالية على نقاط بالعالم (على سطح الإجر) — دورية بالثانية عشان اللوب */
export const PinGlow: React.FC<{pts: {p: V3; f: number; ph: number; s: number}[]; t: number; on: number}> = ({pts, t, on}) => {
  const tex = glowTex();
  if (on < 0.01) return null;
  return (
    <>
      {pts.map((d, i) => {
        const ph = (((t * d.f + d.ph) % 1) + 1) % 1;
        const a = on * Math.max(0, Math.sin(ph * Math.PI)) ** 4;
        if (a < 0.03) return null;
        return (
          <group key={i} position={d.p}>
            <sprite scale={[d.s * 2.4, d.s * 2.4, 1]} renderOrder={12}>
              <spriteMaterial map={tex} color="#ff7a2e" transparent opacity={0.6 * a} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </sprite>
            <sprite scale={[d.s * 0.7, d.s * 0.7, 1]} renderOrder={13}>
              <spriteMaterial map={tex} color="#ffe0b8" transparent opacity={a} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </sprite>
          </group>
        );
      })}
    </>
  );
};
