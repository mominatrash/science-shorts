import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
const files = ['ToyCar.glb', 'ferrari.glb', 'CarConcept.glb'];
const W = 640, H = 420;
const out = document.createElement('canvas'); out.width = W * 3; out.height = H; document.body.appendChild(out);
const oc = out.getContext('2d')!;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H);
r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const dl = new DRACOLoader(); dl.setDecoderPath('draco/');
const gl = new GLTFLoader(); gl.setDRACOLoader(dl);
(async () => {
  const hdr = await new RGBELoader().loadAsync('spruit_sunrise_1k.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
  for (let i = 0; i < files.length; i++) {
    const sc = new THREE.Scene(); sc.environment = hdr; sc.background = new THREE.Color('#cfd8e0');
    const g = await gl.loadAsync(files[i]); const o = g.scene; sc.add(o);
    const b = new THREE.Box3().setFromObject(o); const s = b.getSize(new THREE.Vector3()); const c = b.getCenter(new THREE.Vector3());
    const R = Math.max(s.x, s.y, s.z);
    const cam = new THREE.PerspectiveCamera(35, W / H, R / 100, R * 100);
    cam.position.set(c.x + R * 1.0, c.y + R * 0.55, c.z + R * 1.25); cam.lookAt(c);
    const sun = new THREE.DirectionalLight('#fff', 2); sun.position.set(c.x - R, c.y + 2 * R, c.z + R); sc.add(sun);
    r.render(sc, cam);
    oc.drawImage(r.domElement, i * W, 0);
    oc.fillStyle = '#111'; oc.font = 'bold 26px sans-serif'; oc.fillText(files[i].replace('.glb', ''), i * W + 14, 34);
  }
  (window as any).__done = true;
})().catch((e) => { console.log('ERR', e.message); (window as any).__done = true; });
