/** Runs in the browser for clash.mjs: the scene as closed bodies, the people as their cards, tested point by point. */
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import * as acting from '@scene/acting';
import { CAST } from '@scene/actors';
import { build } from '@scene/scene.js';
import { ride } from '../parts/lights.js';
import { frame, paint, scaleOf } from '../people/card.js';

const V3 = THREE.Vector3,
  N = 72, // points across a person
  things = [],
  turned = new THREE.Ray(),
  ray = new THREE.Ray(),
  v = new V3();

let S;
window.prepare = async (o) => {
  const { s } = await build({ ...o, nocast: 1, bare: 1, fine: 1 });
  S = s;
  s.updateMatrixWorld(true);
  s.traverse((x) => {
    if (!x.isMesh || x.name === 'off' || /^(water|glow|card)$/.test(x.material.name) || x.userData.grow) return;
    let by = x; // what travels is tested in its own frame
    while (by && !by.userData.ride) by = by.parent;
    const g = x.geometry.clone().applyMatrix4(by ? by.matrixWorld.clone().invert().multiply(x.matrixWorld) : x.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    const m = x.material;
    things.push({ by, body: new MeshBVH(g), show: x.userData.show, name: `the ${m.name || 'thing'} of colour #${m.color?.getHexString() ?? '?'}` });
  });
};
const there = (q, t) => !q.show || (t >= q.show[0] && t < q.show[1]);
const hit = (p, d, t, far) => {
  let best = null;
  ray.origin.copy(p);
  ray.direction.copy(d);
  for (const q of things) {
    if (!there(q, t)) continue;
    const h = q.body.raycastFirst(q.by ? turned.copy(ray).applyMatrix4(q.back) : ray, THREE.DoubleSide);
    if (h && q.by) h.face.normal.transformDirection(q.by.matrixWorld);
    if (h && h.distance < far && (!best || h.distance < best.distance)) best = Object.assign(h, { name: q.name });
  }
  return best;
};
/** the card of person i at the second t, as it stands in the scene */
function cardOf(i, t, eye) {
  const a = CAST[i],
    n = acting.act(i, t),
    p = n.at ?? a.p;
  if (a.w.thing || p[1] < -20) return null;
  const flip = n.flip ?? !!a.flip,
    k = scaleOf(a),
    b = frame(a),
    d = paint({ ...a, flip }, n, N).getContext('2d').getImageData(0, 0, N, N).data,
    f = (n.front ? new V3(n.front[0], 0, n.front[1]) : new V3(eye[0] - p[0], 0, eye[2] - p[2])).normalize(),
    r = new V3(f.z, 0, -f.x).multiplyScalar(flip ? -1 : 1),
    o = new V3(p[0], p[1] + 0.004 + (n.lift ?? 0) * k, p[2]);
  const full = (x, y) => d[(y * N + x) * 4 + 3] > 128;
  return {
    i, o, f, r, k, full,
    at: (x, y) => o.clone().addScaledVector(r, (b.x0 + ((x + 0.5) / N) * (b.x1 - b.x0)) * k).setY(o.y + (b.y1 - ((y + 0.5) / N) * (b.y1 - b.y0)) * k),
    covers(q) {
      v.copy(q).sub(o);
      const x = Math.floor(((v.dot(r) / k - b.x0) / (b.x1 - b.x0)) * N),
        y = Math.floor(((b.y1 - v.y / k) / (b.y1 - b.y0)) * N);
      return x >= 0 && y >= 0 && x < N && y < N && full(x, y);
    },
  };
}
const UP = new V3(0, 1, 0),
  DOWN = new V3(0, -1, 0);

/** everything that is wrong in one picture, as far as the camera sees it: { what, size, deep, at } */
window.test = (cam, t) => {
  if (acting.rides) {
    ride(S, acting.rides(t));
    for (const q of things) if (q.by) q.back = q.by.matrixWorld.clone().invert();
  }
  const out = [],
    eye = new V3(...cam.eye),
    people = CAST.map((_, i) => cardOf(i, t, cam.eye)).filter(Boolean),
    c = new THREE.PerspectiveCamera(cam.fov, 9 / 16, 0.02, 500);
  c.position.copy(eye);
  c.lookAt(...cam.look);
  c.rotateZ((cam.roll * Math.PI) / 180);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const seen = (p) => {
    v.copy(p).project(c);
    return Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 && Math.abs(v.z) < 1;
  };
  for (const q of people) {
    const ways = [q.f, q.f.clone().negate(), q.r, q.r.clone().negate(), UP, DOWN],
      found = new Map();
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        if (!q.full(x, y)) continue;
        const p = q.at(x, y);
        if (!seen(p)) continue;
        // inside a closed body every way out meets a surface from behind
        const h = ways.map((d) => hit(p, d, t, 2)),
          leaves = h.map((e, j) => e && e.face.normal.dot(ways[j]) > 0);
        let e = null,
          what = '';
        if (leaves[0] && leaves[1] && (leaves[2] || leaves[3]) && (leaves[4] || leaves[5])) {
          e = h.filter((_, j) => leaves[j]).sort((a, b) => a.distance - b.distance)[0];
          what = `person ${q.i} is inside ${e.name}`;
        } else if (leaves[4]) {
          e = h[4];
          what = `person ${q.i} is under ${e.name}`;
        }
        if (!e || e.distance < 0.02) continue; // two centimetres are the grain of snow and boards
        const g = found.get(what) ?? { what, size: 0, deep: 0, at: null };
        g.size++;
        if (e.distance > g.deep) Object.assign(g, { deep: e.distance, at: p.toArray() });
        found.set(what, g);
      }
    out.push(...[...found.values()].filter((g) => g.size > 2));
    // what carries him: the ground right under the sole of his lower foot, and of the other when it is down too.
    // Who runs is off the ground for a moment at every step; who jumps has `lift`, or flies further than a step
    const n = acting.act(q.i, t);
    if (!(n.lift > 0.01) && n.pose.rests === undefined) {
      const low = Math.min(n.pose.footR[1], n.pose.footL[1]),
        [was, will] = [-0.05, 0.05].map((d) => acting.act(q.i, Math.max(0, t + d)).at ?? CAST[q.i].p),
        fast = Math.hypot(will[0] - was[0], will[2] - was[2]) > 0.15;
      for (const [name, foot] of [['right', n.pose.footR], ['left', n.pose.footL]]) {
        if (foot[1] > low + 0.03) continue;
        const p = q.o.clone().addScaledVector(q.r, foot[0] * q.k).setY(q.o.y + foot[1] * q.k);
        if (!seen(p)) continue;
        let [gap, over] = [9, 'nothing'];
        for (const [a, b] of [[0, 0], [0.07, 0], [-0.07, 0], [0, 0.07], [0, -0.07]]) { // a foot is wider than a gap between boards
          const h = hit(p.clone().add(v.set(a, 0.3, b)), DOWN, t, 9);
          if (h && h.distance - 0.3 < gap) [gap, over] = [h.distance - 0.3, h.name];
        }
        if (gap > (fast ? 0.17 : 0.05)) out.push({ what: `person ${q.i} floats: under his ${name} foot is ${over}`, size: gap, deep: gap, at: p.toArray() });
      }
    }
    const away = Math.hypot(eye.x - q.o.x, eye.z - q.o.z);
    if (away < 0.35 && eye.y < q.o.y + 4 * q.k) out.push({ what: `the camera flies through person ${q.i}`, size: 1, deep: 0, at: cam.eye });
  }
  for (const [n, a] of people.entries())
    for (const b of people.slice(n + 1)) {
      let size = 0,
        at = null;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N - 1; x++) {
          if (!a.full(x, y) || !a.full(x + 1, y)) continue;
          const p = a.at(x, y),
            side = (w) => v.copy(w).sub(b.o).dot(b.f);
          if (side(p) * side(a.at(x + 1, y)) <= 0 && b.covers(p) && seen(p)) {
            size++;
            at = p.toArray();
          }
        }
      if (size) out.push({ what: `person ${a.i} goes through person ${b.i}`, size, deep: 0, at });
      else if (Math.hypot(a.o.x - b.o.x, a.o.y - b.o.y, a.o.z - b.o.z) < 0.2 && seen(a.o.clone().setY(a.o.y + 1.2 * a.k)))
        out.push({ what: `person ${a.i} stands where person ${b.i} is`, size: 1, deep: 0, at: a.o.toArray() });
    }
  for (const q of things) {
    if (!there(q, t)) continue;
    const e = q.body.closestPointToPoint(q.by ? eye.clone().applyMatrix4(q.back) : eye);
    if (e && e.distance < 0.05) out.push({ what: `the camera is ${e.distance.toFixed(3)} m from ${q.name}`, size: 1, deep: 0, at: cam.eye });
  }
  return out;
};
