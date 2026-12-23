/** Puts the prison, the people, the sky and the camera together. The renderer calls build(o) with the settings of scene.json. */
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { card, scaleOf } from '../../people/card.js';
import { CAST } from '@scene/actors';
import * as acting from '@scene/acting';
import { prison } from './set.js';

const between = ([a, b], t) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** what comes, goes, grows and rusts, as it is at the second t (engine/render.js does the same for every frame) */
function moment(s, t) {
  const done = new Set();
  s.traverse((x) => {
    if (!x.isMesh) return;
    const { show, grow, gone } = x.userData;
    if (show) x.visible = t >= show[0] && t < show[1];
    if (grow) {
      const k = between(grow, t) * (gone ? 1 - between(gone, t) : 1);
      x.visible = k > 0.01;
      x.scale.setScalar(Math.max(k, 0.01));
    }
    const m = x.material,
      rust = m.userData.rust;
    if (!rust || done.has(m)) return;
    done.add(m);
    const w = rust.when,
      i = w.findIndex((q) => t < q[0]),
      k = i < 0 ? w[w.length - 1][1] : i === 0 ? w[0][1] : w[i - 1][1] + (w[i][1] - w[i - 1][1]) * between([w[i - 1][0], w[i][0]], t);
    m.color.lerp(new THREE.Color(0.42, 0.15, 0.04), k * 0.9);
    m.metalness *= 1 - k;
    m.roughness += (0.95 - m.roughness) * k;
    m.clearcoat *= 1 - k;
  });
}

export async function build(o) {
  const s = new THREE.Scene(),
    cam = o.cams ? o.cams[0] : o.cam;
  const add = (g, m) => {
    const e = new THREE.Mesh(g, m);
    s.add(e);
    return e;
  };
  await prison(s, add, { seat: [0, 0, 25.2], ...o });
  // o.at: the scene as it is at that second of the film, people, lights, rust and all
  const t = o.at;
  if (!o.nocast)
    for (const [i, a] of CAST.entries()) {
      if (t === undefined) card(add, a, cam.eye, o.glow);
      else {
        const n = acting.act(i, t),
          p = [...(n.at ?? a.p)];
        p[1] += (n.lift ?? 0) * scaleOf(a);
        if (p[1] > -20) card(add, { ...a, p, flip: n.flip ?? !!a.flip, front: n.front }, cam.eye, o.glow, n);
      }
    }
  if (t !== undefined) moment(s, t);
  if (t !== undefined || o.steady) {
    for (const [x, y, z, r, g, b] of acting.glows?.(t ?? 0) ?? []) {
      const m = Math.max(r, g, b);
      if (m <= 0) continue;
      const l = new THREE.PointLight(new THREE.Color().setRGB(r / m, g / m, b / m, THREE.LinearSRGBColorSpace), m * 5, 0, 2);
      l.position.set(x, y, z);
      s.add(l);
    }
  }

  const sky = await new RGBELoader().setDataType(THREE.FloatType).loadAsync(o.hdr || 'sky.hdr');
  sky.mapping = THREE.EquirectangularReflectionMapping;
  s.environment = s.background = sky;
  s.updateMatrixWorld(true);

  const c = new PhysicalCamera(cam.fov, 1080 / 1920, 0.1, 6000);
  c.position.set(...cam.eye);
  c.lookAt(...cam.look);
  c.rotateZ(((cam.roll || 0) * Math.PI) / 180);
  c.fStop = 1e4; // everything sharp
  c.focusDistance = 5;
  if (o.win) c.setViewOffset(1080, 1920, ...o.win); // a part of the picture, for a look at details
  c.updateMatrixWorld();
  return { s, c };
}
