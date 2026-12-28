/** A fire engine of about 1960: round cab, chrome, lockers, hose reel, ladders, two blue beacons. Its front looks along +z. */
import * as THREE from 'three';
import { M, lin, roundedBox } from '../../engine/kit.js';
import { sign } from './mark.js';

const PI = Math.PI;
export function fireEngine(B, at, ry = 0) {
  const red = M({ color: lin(0.42, 0.012, 0.01), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }),
    white = M({ color: lin(0.78, 0.76, 0.7), roughness: 0.35 }),
    chrome = M({ color: lin(0.72, 0.73, 0.75), roughness: 0.16, metalness: 0.95 }),
    black = M({ color: lin(0.018, 0.018, 0.02), roughness: 0.75 }),
    rubber = M({ color: lin(0.025, 0.024, 0.024), roughness: 0.9 }),
    glass = M({ color: lin(0.02, 0.03, 0.045), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }),
    lens = M({ color: lin(1, 0.95, 0.8), roughness: 0.2, emissive: lin(1, 0.86, 0.6), emissiveIntensity: 7 }),
    blue = M({ color: lin(0.03, 0.12, 0.75), roughness: 0.12, clearcoat: 1, emissive: lin(0.01, 0.12, 1), emissiveIntensity: 1.5 }),
    amber = M({ color: lin(0.8, 0.28, 0.02), roughness: 0.2, emissive: lin(1, 0.35, 0.03), emissiveIntensity: 0.6 }),
    wood = M({ color: lin(0.42, 0.25, 0.11), roughness: 0.6 }),
    canvas = M({ color: lin(0.42, 0.35, 0.24), roughness: 0.95 }),
    W = 2.05;
  const wheel = (x, z, s) =>
    B.at([x, 0.46, z], [0, 0, PI / 2], 1, () => {
      B.put(new THREE.TorusGeometry(0.34, 0.125, 18, 48), rubber, [0, 0, 0], [PI / 2, 0, 0], [1, 1, 1]);
      B.cyl(0.33, 0.17, rubber, 0, 0, 0, [0, 0, 0], 40);
      B.cyl(0.235, 0.19, red, 0, 0, 0, [0, 0, 0], 40);
      B.cyl(0.12, 0.25, chrome, 0, 0, 0, [0, 0, 0], 24, 0.09);
      for (let i = 0; i < 6; i++) B.cyl(0.018, 0.225, chrome, Math.cos((i / 6) * 2 * PI) * 0.17, 0, Math.sin((i / 6) * 2 * PI) * 0.17, [0, 0, 0], 8);
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * 2 * PI;
        for (const e of [-1, 1]) B.box(0.03, 0.09, 0.028, rubber, Math.cos(a) * 0.46, e * 0.055, Math.sin(a) * 0.46, 0, [0, -a, 0]);
      }
    });
  B.at(at, [0, ry, 0], 1, () => {
    // frame, wheels, guards
    B.box(1.1, 0.2, 6.1, black, 0, 0.58, -0.15, 0.02);
    for (const s of [-1, 1]) for (const z of [2.05, -1.75]) wheel(s * (W / 2 - 0.16), z, s);
    for (const s of [-1, 1]) {
      const g = new THREE.TorusGeometry(0.56, 0.075, 12, 40, PI);
      B.put(g, red, [s * (W / 2 - 0.1), 0.5, 2.05], [0, PI / 2, 0]);
      B.put(g, black, [s * (W / 2 - 0.02), 0.5, -1.75], [0, PI / 2, 0]);
    }
    // the cab: a round nose, two panes, doors
    B.box(W, 1.0, 1.9, red, 0, 1.18, 2.1, 0.24);
    B.box(W - 0.1, 1.05, 1.72, red, 0, 2.02, 1.96, 0.26);
    B.box(W - 0.08, 0.12, 1.75, white, 0, 2.52, 1.95, 0.06);
    B.box(W + 0.02, 0.055, 1.94, chrome, 0, 1.6, 2.1, 0.02);
    for (const s of [-1, 1]) {
      B.box(0.86, 0.6, 0.06, black, s * 0.455, 2.08, 2.805, 0.06);
      B.box(0.8, 0.54, 0.07, glass, s * 0.455, 2.08, 2.81, 0.05);
      B.cyl(0.012, 0.5, chrome, s * 0.42, 1.98, 2.86, [0, 0, s * 0.7], 6);
      B.box(0.06, 0.56, 0.8, black, s * (W / 2 - 0.055), 2.08, 2.0, 0.05);
      B.box(0.07, 0.5, 0.74, glass, s * (W / 2 - 0.05), 2.08, 2.0, 0.04);
      B.box(0.05, 0.035, 0.16, chrome, s * (W / 2 + 0.01), 1.52, 1.72, 0.012);
      // headlamps, small lamps, mirrors
      B.cyl(0.165, 0.12, chrome, s * 0.72, 1.12, 3.05, [PI / 2, 0, 0], 40, 0.15);
      B.put(new THREE.SphereGeometry(0.135, 32, 16, 0, 2 * PI, 0, PI / 2), lens, [s * 0.72, 1.12, 3.085], [PI / 2, 0, 0], [1, 0.42, 1]);
      B.ball(0.05, amber, s * 0.88, 1.42, 3.0);
      B.cyl(0.018, 0.42, chrome, s * (W / 2 + 0.09), 2.12, 2.78, [0, 0, -s * 0.95], 8);
      B.box(0.12, 0.2, 0.035, black, s * (W / 2 + 0.27), 2.24, 2.78, 0.02);
    }
    // the grille in its chrome ring, the badge bar, bumper
    B.box(0.92, 0.5, 0.05, chrome, 0, 1.2, 3.045, 0.1);
    B.box(0.82, 0.4, 0.06, black, 0, 1.2, 3.05, 0.08);
    for (let i = 0; i < 7; i++) B.box(0.8, 0.02, 0.05, chrome, 0, 1.045 + i * 0.052, 3.065, 0.006);
    B.box(W + 0.14, 0.2, 0.12, chrome, 0, 0.72, 3.16, 0.05);
    for (const s of [-1, 1]) B.box(0.07, 0.3, 0.1, chrome, s * 0.55, 0.74, 3.24, 0.03);
    // the number plate carries the page's name
    B.box(0.99, 0.23, 0.03, black, 0, 0.73, 3.232, 0.01);
    B.put(new THREE.PlaneGeometry(0.95, 0.19), sign(0.95, 0.19, { show: 'handle' }), [0, 0.73, 3.249]);
    // the bell, the two-tone horns, the beacons
    B.cyl(0.13, 0.15, M({ color: lin(0.75, 0.42, 0.1), roughness: 0.2, metalness: 0.9 }), 0, 2.76, 2.55, [0, 0, 0], 28, 0.06);
    for (const s of [-1, 1]) {
      B.cyl(0.13, 0.05, chrome, s * 0.66, 2.62, 2.3, [0, 0, 0], 28);
      B.put(new THREE.CapsuleGeometry(0.1, 0.09, 10, 28), blue, [s * 0.66, 2.74, 2.3]);
      B.cyl(0.075, 0.36, chrome, s * 0.27, 2.68, 2.5, [PI / 2, 0, 0], 20, 0.02);
    }
    // the body: lockers with roller shutters, a step, hand rails
    B.box(W, 1.35, 3.55, red, 0, 1.55, -1.35, 0.05);
    B.box(W + 0.03, 0.07, 3.57, white, 0, 1.02, -1.35, 0.015);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const z = -0.2 - i * 1.13;
        B.box(0.03, 0.86, 0.98, chrome, s * (W / 2 + 0.005), 1.58, z, 0.01);
        for (let k = 0; k < 13; k++) B.box(0.03, 0.05, 0.92, white, s * (W / 2 + 0.016), 1.2 + k * 0.062, z, 0.012);
        B.box(0.04, 0.03, 0.2, black, s * (W / 2 + 0.036), 1.24, z, 0.01);
      }
    for (const s of [-1, 1]) B.box(0.22, 0.05, 3.5, chrome, s * (W / 2 - 0.02), 0.82, -1.35, 0.015);
    // hose reel, ladders
    B.at([0, 2.45, 0.1], [0, 0, PI / 2], 1, () => {
      for (const s of [-1, 1]) B.cyl(0.36, 0.03, red, 0, s * 0.42, 0, [0, 0, 0], 40);
      for (let i = 0; i < 13; i++) B.put(new THREE.TorusGeometry(0.27 + 0.018 * (i % 2), 0.032, 10, 44), canvas, [0, -0.37 + i * 0.062, 0], [PI / 2, 0, 0]);
    });
    for (const [x, y] of [[-0.55, 2.5], [0.5, 2.55]]) {
      for (const s of [-1, 1]) B.box(0.05, 0.09, 4.1, wood, x + s * 0.2, y, -1.35, 0.012);
      for (let i = 0; i < 13; i++) B.cyl(0.018, 0.4, wood, x, y, -3.25 + i * 0.32, [0, 0, PI / 2], 8);
    }
    for (const z of [-0.4, -2.6]) B.box(W - 0.2, 0.05, 0.07, chrome, 0, 2.4, z, 0.012);
  });
}
