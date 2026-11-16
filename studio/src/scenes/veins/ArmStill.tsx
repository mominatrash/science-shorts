import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, getInputProps, staticFile} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {loadFont} from '@remotion/fonts';
import {CamRig, Post} from '../../three/common';
import {HdriEnv} from '../../three/assets';
import {Arm, ARM} from '../../three/anatomy/Arm';
import {Syringe} from '../../three/anatomy/Syringe';
import {Captions, CapLine} from '../../components/Captions';
import {H, W, rng} from '../../lib/anim';

loadFont({family: 'Cairo', url: staticFile('fonts/Cairo.ttf'), weight: '200 1000'});

/** خلفية سماوية فاتحة متل المراجع: تدرّج شعاعي + بقع مائية ناعمة + شبكة خفيفة */
/** dim 0..1: تغميق خفيف (أكتر فوق عند الكابشن) لوضوح النص، بنفس ألوان المراجع */
const skyTexture = (dim = 0) => {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(W * 0.52, H * 0.42, 0, W * 0.52, H * 0.42, H * 0.72);
  gr.addColorStop(0, '#d2eefc');
  gr.addColorStop(0.45, '#a9daf5');
  gr.addColorStop(0.8, '#6bbde9');
  gr.addColorStop(1, '#3fa3da');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  const r = rng(9);
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = r() * H, rad = 90 + r() * 260;
    const b = g.createRadialGradient(x, y, 0, x, y, rad);
    const light = r() > 0.45;
    b.addColorStop(0, light ? 'rgba(255,255,255,0.07)' : 'rgba(40,140,205,0.06)');
    b.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = b;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.strokeStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i * 54 <= H; i++) {
    g.lineWidth = i % 4 === 0 ? 2 : 1;
    g.beginPath(); g.moveTo(0, i * 54 + 0.5); g.lineTo(W, i * 54 + 0.5); g.stroke();
    if (i * 54 <= W) { g.beginPath(); g.moveTo(i * 54 + 0.5, 0); g.lineTo(i * 54 + 0.5, H); g.stroke(); }
  }
  if (dim > 0) {
    const d = g.createLinearGradient(0, 0, 0, H);
    d.addColorStop(0, `rgba(10,45,85,${0.42 * dim})`);
    d.addColorStop(0.35, `rgba(10,45,85,${0.22 * dim})`);
    d.addColorStop(1, `rgba(10,45,85,${0.16 * dim})`);
    g.fillStyle = d;
    g.fillRect(0, 0, W, H);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** shift = إزاحة الخلفية (بنسبة عرض الإطار) لإحساس حركة الكاميرا (parallax) */
export const SkyBackdrop: React.FC<{shift?: [number, number]; dim?: number}> = ({shift, dim = 0}) => {
  const {scene} = useThree();
  const tex = useMemo(() => skyTexture(dim), [dim]);
  useLayoutEffect(() => {
    scene.background = tex;
    scene.fog = null;
  }, [scene, tex]);
  useLayoutEffect(() => {
    if (!shift) return;
    tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.offset.set(shift[0], shift[1]);
    tex.needsUpdate = true;
  });
  return null;
};

const CAPS: CapLine[] = [
  {s: 0, e: 9, words: [
    {segs: [{t: 'لما', c: ''}], at: -1}, {segs: [{t: 'الدكتور', c: ''}], at: -1},
    {segs: [{t: 'يعطيك', c: ''}], at: -1}, {segs: [{t: 'إبرة', c: 'o'}], at: -1},
  ]},
];

/** صورة تجريبية: الذراع + الحقنة بتكوين أول لقطة من المرجع */
export const ArmStill: React.FC = () => {
  const ip = getInputProps() as {view?: number; caps?: boolean; syringe?: boolean; dbg?: string; file?: string};
  const view = ip.view ?? 0;
  const cams = [
    {x: 0, y: 0, z: 9.6, tx: 0, ty: 0, tz: 0, fov: 30}, // تكوين اللقطة الافتتاحية
    {x: 1.2, y: -1.9, z: 4.2, tx: 0.55, ty: -1.75, tz: 0.3, fov: 30}, // قريب عاليد
    {x: -0.9, y: 1.7, z: 3.4, tx: -0.75, ty: 1.45, tz: 0.2, fov: 30}, // قريب عالكوع
  ];
  const dbg = ip.dbg;
  const HC = [-0.45, -3.5, 0.15];
  const dcam = dbg === 'x' ? {x: HC[0] + 6, y: HC[1], z: HC[2]} : dbg === '-x' ? {x: HC[0] - 6, y: HC[1], z: HC[2]} : dbg === 'e' ? {x: 0, y: 0, z: 7} : {x: HC[0], y: HC[1], z: HC[2] + 6};
  const dtar = dbg === 'e' ? [0, 0, 0] : HC;
  if (dbg) cams[view] = {...dcam, tx: dtar[0], ty: dtar[1], tz: dtar[2], fov: 26};
  const rz = dbg ? 0 : 0.37, rx = dbg ? 0 : -0.3, ry = dbg ? 0 : -0.5;
  // نقطة عالساعد (قريب الرسغ) بإحداثيات العالم، لتوجيه الإبرة
  const elbowPos = dbg ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(-0.82, 1.95, 0);
  const target = useMemo(() => {
    const m = new THREE.Matrix4().makeRotationZ(rz).multiply(new THREE.Matrix4().makeRotationX(rx)).multiply(new THREE.Matrix4().makeRotationY(ry));
    return new THREE.Vector3(0, ARM.wrist[1] * 0.78, 0.2).applyMatrix4(m).add(elbowPos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <AbsoluteFill style={{background: '#8fd0f3', fontFamily: 'Cairo'}}>
      <ThreeCanvas width={W} height={H} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} dpr={1} shadows>
        <SkyBackdrop />
        <HdriEnv file="assets/brown_photostudio_02_1k.hdr" intensity={0.55} rotation={2.4} />
        <CamRig cam={cams[view]} offsetY={0} />
        <hemisphereLight args={['#e6f4ff', '#d9b8a0', 0.7]} />
        <directionalLight position={[3.2, 5.5, 8]} intensity={2.7} color="#fff6ec" castShadow shadow-mapSize={[4096, 4096]} shadow-bias={-0.0006} shadow-normalBias={0.012}
          shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-camera-near={1} shadow-camera-far={30} shadow-radius={5} />
        <directionalLight position={[-5, 1, 3]} intensity={0.4} color="#cfeaff" />
        <group position={elbowPos} rotation={[0, 0, rz]}>
          <group rotation={[rx, 0, 0]}>
            <group rotation={[0, ry, 0]}>
              <Arm file={ip.file} bruise={dbg ? 0 : 1} />
            </group>
          </group>
        </group>
        {ip.syringe !== false && !dbg && (
          <group position={[target.x - 0.55, target.y - 0.62, target.z + 1.25]} rotation={[0.5, 0, -0.72]}>
            <Syringe scale={1.25} plunger={0.2} />
          </group>
        )}
        <Post dof={false} bloom={0.12} bloomThreshold={0.92} ao={1.4} aoRadius={0.35} vignette={0.12} />
      </ThreeCanvas>
      {ip.caps !== false && !dbg && <Captions lines={CAPS} t={2} top={250} light blur={false} />}
    </AbsoluteFill>
  );
};
