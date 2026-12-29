/** the page behind show.mjs: one object at a time under a plain studio light */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Builder, prep } from '../engine/kit.js';
import { props } from '../parts/props.js';
window.go = async () => {
  const r = (window.R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })); r.setSize(300, 300); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
  window.E = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; window.P = await props('props'); return Object.entries(P.list.models).map(([k, m]) => [k, m.parts.map((p) => p.sub ?? '')]);
};
window.shot = (name, sub, a = 0.35) => {
  const s = new THREE.Scene(), B = new Builder(), size = P.put(B, name, [0, 0, 0], [0, 0, 0], 1, sub ? { sub: new RegExp('^' + sub + '$') } : {}); s.background = new THREE.Color('#8fa3b5'); s.environment = E;
  const g = B.done(); g.children.forEach((c) => prep(c.geometry)); s.add(g); const l = new THREE.DirectionalLight('#fff', 2.5); l.position.set(2, 3, 2); s.add(l);
  const R0 = size.length() / 2, c = new THREE.PerspectiveCamera(30, 1, R0 / 50, R0 * 20), d = (R0 / Math.sin(Math.PI / 12)) * 0.92; c.position.set(d * Math.sin(a) * 0.93, size.y / 2 + d * 0.35, d * Math.cos(a) * 0.93); c.lookAt(0, size.y / 2, 0); R.render(s, c);
  const u = R.domElement.toDataURL('image/jpeg', 0.85); g.children.forEach((c) => c.geometry.dispose()); return u.split(',')[1];
};
