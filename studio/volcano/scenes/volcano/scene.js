/** Puts a set, the people, the sky and the camera together; scene.json says which set (`set.place`). */
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import * as acting from '@scene/acting';
import { CAST } from '@scene/actors';
import { glowLamps, keyLamps, moment, ride } from '../../parts/lights.js';
import { card, scaleOf } from '../../people/card.js';
import { harbour } from './harbour.js';
import { street } from './street.js';

const PLACES = { street, harbour };
export async function build(o) {
  const s = new THREE.Scene(),
    cam = o.cams ? o.cams[0] : o.cam;
  const add = (g, m) => {
    const e = new THREE.Mesh(g, m);
    s.add(e);
    return e;
  };
  await PLACES[o.place](s, add, o);
  keyLamps(s, o.keys);
  const t = o.at ?? 0;
  if (!o.nocast)
    for (const [i, a] of CAST.entries()) {
      const n = acting.act(i, t),
        p = [...(n.at ?? a.p)];
      p[1] += (n.lift ?? 0) * scaleOf(a);
      if (p[1] > -20 || (a.flat && n.front)) card(add, { ...a, p, flip: n.flip ?? !!a.flip, front: n.front }, cam.eye, o.glow, n);
    }
  if (o.at !== undefined) moment(s, t);
  if (acting.rides) ride(s, acting.rides(t));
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
