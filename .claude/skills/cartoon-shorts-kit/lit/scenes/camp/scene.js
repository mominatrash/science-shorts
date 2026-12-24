/** A camp fire on a winter night. Copy this scene for rooms and nights: people walk, lamps and flames light them, nothing needs a still first. */
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import * as acting from '@scene/acting';
import { CAST } from '@scene/actors';
import { glowLamps, keyLamps, moment } from '../../parts/lights.js';
import { card, scaleOf } from '../../people/card.js';
import { camp } from './set.js';

export async function build(o) {
  const s = new THREE.Scene(),
    cam = o.cams ? o.cams[0] : o.cam;
  const add = (g, m) => {
    const e = new THREE.Mesh(g, m);
    s.add(e);
    return e;
  };
  await camp(add, o);
  keyLamps(s, o.keys);
  // o.at: the scene as it is at that second of the film: people, flames, rust and all
  const t = o.at ?? 0;
  if (!o.nocast)
    for (const [i, a] of CAST.entries()) {
      const n = acting.act(i, t),
        p = [...(n.at ?? a.p)];
      p[1] += (n.lift ?? 0) * scaleOf(a);
      if (p[1] > -20) card(add, { ...a, p, flip: n.flip ?? !!a.flip, front: n.front }, cam.eye, o.glow, n);
    }
  if (o.at !== undefined) moment(s, t);
  if (o.at !== undefined || o.steady) glowLamps(s, acting.glows(t));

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
  c.updateMatrixWorld();
  return { s, c };
}
