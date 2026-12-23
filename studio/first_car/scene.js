/** The scene: puts ground, harbour, car, people, sky and camera together. The renderer calls build(o) with the settings of a .json file. */
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { M, lin, prep } from '../../engine/kit.js';
import { ground } from '../../parts/ground.js';
import { card } from '../../people/card.js';
import { CAR, CAST, RY } from './actors';
import { car } from './car.js';
import { harbour, props } from './set.js';

export async function build(o) {
  const s = new THREE.Scene(),
    cam = o.cams ? o.cams[0] : o.cam;
  const add = (g, m) => {
    const e = new THREE.Mesh(g, m);
    s.add(e);
    return e;
  };
  const font = new FontFace('Cairo', 'url(Cairo.ttf)', { weight: '200 1000' });
  document.fonts.add(await font.load());

  const hero = await car('ferrari.glb', { p: CAR, ry: RY }, o);
  s.add(hero.group);
  await ground(add, { ...o, eye: cam.eye, look: cam.look, press: hero.touch, hero: CAR });
  await harbour(s, add, o);
  await props(s);
  if (!o.nocast) for (const a of CAST) card(add, a, cam.eye, o.glow);

  // buildings behind the viewer: never seen, but they keep the foreground in shade and leave the sun to the people and the car
  const unseen = M({ color: lin(0.42, 0.24, 0.17), roughness: 0.9, transparent: true, opacity: 0.55 });
  for (const [z0, z1, x0, h] of o.shade ?? []) {
    const g = new THREE.BoxGeometry(6, h, z1 - z0);
    g.translate(x0 + 3, h / 2, (z0 + z1) / 2);
    add(prep(g), unseen).name = 'off';
  }

  const sky = await new RGBELoader().setDataType(THREE.FloatType).loadAsync(o.hdr || 'sky.hdr');
  sky.mapping = THREE.EquirectangularReflectionMapping;
  s.environment = s.background = sky;
  s.environmentRotation.set(0, o.sun ?? 0, 0);
  s.backgroundRotation.copy(s.environmentRotation);
  s.environmentIntensity = s.backgroundIntensity = o.sky ?? 1;
  s.updateMatrixWorld(true);

  const c = new PhysicalCamera(cam.fov, 1080 / 1920, 0.3, 6000);
  c.position.set(...cam.eye);
  c.lookAt(...cam.look);
  c.rotateZ(((cam.roll || 0) * Math.PI) / 180);
  c.fStop = 1e4; // everything sharp
  c.focusDistance = 9;
  c.setViewOffset(1080, 1920, ...(o.win || [0, 0, 1080, 1920]));
  c.updateMatrixWorld();
  return { s, c };
}
