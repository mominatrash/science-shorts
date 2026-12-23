/** The board on the wall of the hall: the map of Japan with a red thread from prison to prison. */
import * as THREE from 'three';
import { M, canvasTex, prep, rnd } from '../../engine/kit.js';
import { paint } from '../../people/card.js';
import JAPAN from './japan.json';
import { YOSHI } from './cast';

/** where the prisons stand: longitude, latitude */
export const PLACES = [
  [140.74, 40.82],
  [140.1, 39.72],
  [144.27, 44.02],
];
const LON = [128.2, 147.6],
  WIDE = 1.86, // the sheet, metres
  H = 1.72,
  PX = 1500;
const mid = 41.2,
  k = WIDE / (LON[1] - LON[0]),
  wide = Math.cos((38 * Math.PI) / 180);
/** longitude, latitude -> metres on the sheet from its middle */
export const spot = ([lon, lat]) => [(lon - (LON[0] + LON[1]) / 2) * k, ((lat - mid) * k) / wide + 0.12];

/** drawn like an old school map: sea in washed blue, land with a dark coast and a shaded edge */
function sheet() {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d'),
    q = PX / WIDE,
    r = rnd(5);
  cv.width = PX;
  cv.height = Math.round(PX * (H / WIDE));
  const at = (p) => {
    const [x, y] = spot(p);
    return [(x + WIDE / 2) * q, (H / 2 - y) * q];
  };
  const g = c.createRadialGradient(PX * 0.55, PX * 0.45, 100, PX * 0.5, PX * 0.5, PX * 0.85);
  g.addColorStop(0, '#a9dbe2');
  g.addColorStop(1, '#5fb0c4');
  c.fillStyle = g;
  c.fillRect(0, 0, PX, cv.height);
  const path = (list) => {
    c.beginPath();
    for (const ring of list) {
      ring.forEach((p, i) => (i ? c.lineTo(...at(p)) : c.moveTo(...at(p))));
      c.closePath();
    }
  };
  c.lineJoin = 'round';
  for (const [w, col] of [
    [74, 'rgba(255,255,255,0.10)'],
    [48, 'rgba(255,255,255,0.16)'],
    [24, 'rgba(255,255,255,0.28)'],
  ]) {
    path([...JAPAN.japan, ...JAPAN.near]);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  // lines of the globe
  c.strokeStyle = 'rgba(30,80,100,0.30)';
  c.lineWidth = 2;
  for (let a = 125; a < 150; a += 5) {
    const [x] = at([a, 40]);
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, cv.height);
    c.stroke();
  }
  for (let a = 30; a < 50; a += 5) {
    const [, y] = at([140, a]);
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(PX, y);
    c.stroke();
  }
  const land = (list, fill, edge) => {
    path(list);
    c.save();
    c.fillStyle = fill;
    c.shadowColor = 'rgba(20,50,70,0.55)';
    c.shadowBlur = 14;
    c.shadowOffsetX = 5;
    c.shadowOffsetY = 9;
    c.fill('evenodd');
    c.restore();
    c.save();
    path(list);
    c.clip('evenodd');
    c.strokeStyle = edge;
    c.lineWidth = 30;
    c.globalAlpha = 0.55;
    path(list);
    c.stroke();
    // hatched hills
    c.globalAlpha = 0.5;
    c.lineWidth = 3;
    for (let i = 0; i < 900; i++) {
      const x = r() * PX,
        y = r() * cv.height,
        s = 7 + 9 * r();
      c.beginPath();
      c.moveTo(x - s, y + s * 0.7);
      c.quadraticCurveTo(x - s * 0.2, y - s * 0.8, x, y - s * 0.7);
      c.quadraticCurveTo(x + s * 0.4, y - s * 0.4, x + s, y + s * 0.7);
      c.stroke();
    }
    c.restore();
    path(list);
    c.lineWidth = 6;
    c.strokeStyle = '#33231f';
    c.stroke();
  };
  land(JAPAN.near, '#ead9ad', '#cdb37c');
  land(JAPAN.japan, '#ffd65c', '#f0983a');
  // the north under snow
  path(JAPAN.japan);
  c.save();
  c.clip('evenodd');
  const n = c.createLinearGradient(0, at([140, 45.6])[1], 0, at([140, 41.2])[1]);
  n.addColorStop(0, 'rgba(255,255,255,1)');
  n.addColorStop(0.75, 'rgba(250,253,255,0.85)');
  n.addColorStop(1, 'rgba(250,253,255,0)');
  c.fillStyle = n;
  c.fillRect(0, 0, PX, at([140, 41.2])[1]);
  c.restore();
  path(JAPAN.japan);
  c.stroke();
  // a compass
  const [cx, cy] = [PX * 0.115, cv.height * 0.86];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2,
      l = i % 2 ? 48 : 92;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l);
      c.lineTo(cx + Math.sin(a + (s * Math.PI) / 8) * 24, cy - Math.cos(a + (s * Math.PI) / 8) * 24);
      c.closePath();
      c.fillStyle = s > 0 ? '#c8402e' : '#fff6e0';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#33231f';
      c.stroke();
    }
  }
  // folds and a frame
  c.globalAlpha = 0.16;
  for (const x of [PX / 3, (2 * PX) / 3]) {
    const f = c.createLinearGradient(x - 16, 0, x + 16, 0);
    f.addColorStop(0, 'rgba(0,0,0,0)');
    f.addColorStop(0.48, '#000');
    f.addColorStop(0.54, '#fff');
    f.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = f;
    c.fillRect(x - 16, 0, 32, cv.height);
  }
  c.globalAlpha = 1;
  c.lineWidth = 26;
  c.strokeStyle = '#fff3d6';
  c.strokeRect(13, 13, PX - 26, cv.height - 26);
  c.lineWidth = 4;
  c.strokeStyle = '#33231f';
  c.strokeRect(30, 30, PX - 60, cv.height - 60);
  return cv;
}

/** a photograph of him on the run: broken bars behind, the number of the prison, crossed out in red */
function photo(number, wall) {
  const n = 640,
    cv = document.createElement('canvas'),
    c = cv.getContext('2d');
  cv.width = n;
  cv.height = n * 1.16;
  c.fillStyle = '#fffaf0';
  c.fillRect(0, 0, n, cv.height);
  c.save();
  c.beginPath();
  c.rect(34, 34, n - 68, n - 68);
  c.clip();
  const g = c.createLinearGradient(0, 0, 0, n);
  g.addColorStop(0, wall[0]);
  g.addColorStop(1, wall[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, n, n);
  // bricks
  c.strokeStyle = 'rgba(40,20,30,0.28)';
  c.lineWidth = 4;
  for (let j = 0; j < 12; j++)
    for (let i = -1; i < 9; i++) c.strokeRect(i * 84 + (j % 2) * 42, j * 52, 84, 52);
  // the hole, night behind it, and the bars he bent
  c.beginPath();
  const pts = [[150, 610], [118, 470], [160, 392], [128, 290], [204, 190], [300, 138], [404, 168], [492, 236], [470, 330], [528, 430], [500, 520], [526, 612]];
  pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.closePath();
  c.fillStyle = '#1d2c55';
  c.fill();
  c.lineWidth = 14;
  c.strokeStyle = '#2a1a22';
  c.stroke();
  c.fillStyle = '#ffe9a0';
  c.beginPath();
  c.arc(420, 236, 30, 0, 7);
  c.fill();
  const him = paint(
    { w: YOSHI },
    {
      pose: { hip: [0, 1.25], lean: 0.2, handR: [-0.85, 2.0], handL: [0.8, 2.35], bendR: 1, bendL: -1, footR: [-0.75, 0.5], footL: [0.6, 0.05], kneeR: -1, kneeL: -1, turnR: 0.96, turnL: 0.96, head: { tilt: 0.08 } },
      face: number === 1 ? { eyes: 'happy', mouth: 'grin', browUp: 1.2 } : { eyes: 'side', mouth: 'smirk', look: [1, 0], browUp: 1.4 },
    },
    900,
  );
  c.drawImage(him, -70, 60, 780, 780);
  c.restore();
  c.lineWidth = 6;
  c.strokeStyle = '#33231f';
  c.strokeRect(34, 34, n - 68, n - 68);
  // crossed out
  c.lineCap = 'round';
  c.strokeStyle = '#e0261c';
  c.lineWidth = 30;
  c.globalAlpha = 0.9;
  c.beginPath();
  c.moveTo(70, 80);
  c.quadraticCurveTo(300, 290, 566, 556);
  c.moveTo(570, 74);
  c.quadraticCurveTo(330, 330, 66, 566);
  c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = '#2a1a22';
  c.font = '800 96px Cairo';
  c.textAlign = 'center';
  c.fillText(String(number), n / 2, n * 1.115);
  return cv;
}

/** hangs the board: x = the wall, z = its middle; it faces +x */
export function board(add, T, B, W, { x, y, z, red, white, brass, ink }) {
  const paper = (cv, w, h, at, tilt = 0) => {
    const g = new THREE.PlaneGeometry(w, h, 24, 24),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.006 * Math.sin((p.getX(i) / w) * 5 + at[0] * 3) * Math.cos((p.getY(i) / h) * 3)); // paper never lies flat
    g.rotateZ(tilt).translate(at[0], at[1], at[2]).rotateY(Math.PI / 2).translate(x, y, z);
    const t = canvasTex(cv);
    t.anisotropy = 8;
    add(prep(g), M({ map: t, roughness: 0.8 }));
  };
  // local x runs along the sheet, that is towards -z of the world
  const to = (u, v, d = 0) => [x + d, y + v, z - u];
  T.box(W.beam, 0.04, H + 0.16, WIDE + 0.1, x - 0.012, y, z, { r: 0.008, along: 2 });
  for (const s of [-1, 1]) {
    T.box(W.door, 0.07, 0.085, WIDE + 0.1 + 0.1, x + 0.012, y + s * (H / 2 + 0.07), z, { r: 0.014 });
    T.box(W.door, 0.07, H + 0.2, 0.085, x + 0.013, y, z + s * (WIDE / 2 + 0.07), { r: 0.014 });
  }
  paper(sheet(), WIDE, H, [0, 0, 0.022]);
  // where he was: photographs hang from pins beside the two places
  const P = PLACES.map(spot),
    photos = [
      [-0.55, 0.28, 0.09, 1, ['#d9835a', '#a9523c']],
      [-0.5, -0.36, -0.08, 2, ['#7fae9c', '#4c7f78']],
    ];
  for (const [u, v, a, n, wall] of photos) {
    paper(photo(n, wall), 0.46, 0.5336, [u, v, 0.04], a);
    B.ball(0.021, red, ...to(u, v + 0.235, 0.06));
  }
  const thread = (list, bow = 0.02) => {
    for (let i = 0; i + 1 < list.length; i++) {
      const a = new THREE.Vector3(...list[i]),
        b = new THREE.Vector3(...list[i + 1]),
        m = a.clone().lerp(b, 0.5);
      m.y -= bow;
      B.put(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 16, 0.0055, 8), red);
    }
  };
  P.forEach(([u, v], i) => {
    B.cyl(0.004, 0.06, brass, ...to(u, v, 0.045), [0, 0, Math.PI / 2], 8);
    B.ball(i === 2 ? 0.034 : 0.025, i === 2 ? red : white, ...to(u, v, 0.08));
    B.cyl(i === 2 ? 0.052 : 0.036, 0.004, ink, ...to(u, v, 0.028), [0, 0, Math.PI / 2], 26);
  });
  thread([to(photos[0][0], photos[0][1] + 0.235, 0.062), to(...P[0], 0.072), to(...P[1], 0.072), to(photos[1][0], photos[1][1] + 0.235, 0.062)]);
  thread([to(...P[1], 0.074), to(...P[2], 0.08)], 0.05);
  // a little house of the far north on the third pin: roof with snow, bars in the window
  B.at(to(P[2][0] + 0.02, P[2][1] + 0.08, 0.05), [0, Math.PI / 2, 0], 1, () => {
    B.box(0.17, 0.1, 0.05, red, 0, 0.05, 0, 0.006);
    for (const s of [-1, 1]) B.box(0.125, 0.018, 0.07, white, s * 0.048, 0.125, 0, 0.006, [0, 0, -s * 0.55]);
    B.box(0.05, 0.045, 0.004, ink, 0, 0.055, 0.026, 0);
    for (const q of [-0.012, 0.012]) B.cyl(0.003, 0.05, white, q, 0.055, 0.03, [0, 0, 0], 6);
  });
}
