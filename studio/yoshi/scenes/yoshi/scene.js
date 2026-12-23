/** Puts the prison, the people, the sky and the camera together. The renderer calls build(o) with the settings of scene.json. */
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { card } from '../../people/card.js';
import { CAST } from '@scene/actors';
import { prison } from './set.js';

export async function build(o) {
  const s = new THREE.Scene(),
    cam = o.cams ? o.cams[0] : o.cam;
  const add = (g, m) => {
    const e = new THREE.Mesh(g, m);
    s.add(e);
    return e;
  };
  await prison(s, add, { seat: [0, 0, 25.2], ...o });
  if (!o.nocast) for (const a of CAST) card(add, a, cam.eye, o.glow);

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
