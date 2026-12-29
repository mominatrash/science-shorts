/**
 * Packs ready-made models for a scene: fewer triangles, all their pictures on a few shared sheets, one file of points.
 *     node pack.mjs list.txt raw ../scenes/<name>/objects [only,these]
 * list.txt, one object a line:   name  triangles  cell  [file.glb  length  turn  /leave out/]     (README.md explains each)
 */
import fs from 'node:fs'; import path from 'node:path';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, dequantize, metalRough } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp';
const [list, raw, out] = process.argv.slice(2), only = process.argv[5]?.split(',');
if (!out) throw new Error('node pack.mjs list.txt raw out');
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), W = [];
for (const l of fs.readFileSync(list, 'utf8').split('\n')) {
  // name  triangles  cell  [file.glb  length in metres  turn in degrees  /parts or materials to leave out/]
  const [name, tris, cell, file, long, turn, drop] = l.trim().split(/\s+/); if (!name || name[0] == '#' || (only && !only.includes(name))) continue;
  const f = file ? fs.readdirSync(raw + '/glb').filter((q) => q.startsWith(file)).map((q) => raw + '/glb/' + q)[0] ?? '' : `${raw}/${name}/${name}.gltf`; if (!fs.existsSync(f)) { console.log('no', name); continue; }
  W.push([name, +tris, +cell, f, +(long ?? 0), +(turn ?? 0), drop ? new RegExp(drop.replace(/^\/|\/$/g, '')) : null]);
}
const PAGE = 2048, GAP = 4, pages = [], models = {}, V = [], I = [];
let nv = 0, ni = 0;
const cells = []; // {size, tex}
const parts = [];
for (const [name, want, cell, f, long, turn, drop] of W) {
  const doc = await io.read(f), root = doc.getRoot();
  if (long) await doc.transform(dequantize(), metalRough());
  for (const m of root.listMeshes()) for (const q of m.listPrimitives()) if (q.getMode() != 4 || (drop && drop.test(q.getMaterial()?.getName() ?? ''))) m.removePrimitive(q);
  let have = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) have += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
  if (have > want * 1.1) await doc.transform(weld({}), simplify({ simplifier: MeshoptSimplifier, ratio: want / have, error: 0.03, lockBorder: false }));
  const mats = new Map(), mine = []; let n = 0; let box = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
  const nodes = [];
  root.listScenes()[0].traverse((x) => { if (x.getMesh() && !(drop && drop.test(x.getName()))) nodes.push(x); });
  const clear = new Map(); // see-through materials: real glass, or only a picture with a cut-out
  for (const m of root.listMaterials()) if (m.getAlphaMode() == 'BLEND') { const t = m.getBaseColorTexture(); let a = m.getBaseColorFactor()[3]; if (a > 0.7 && t) { const s = await sharp(Buffer.from(t.getImage())).stats(); if (s.channels[3]) a *= s.channels[3].mean / 255; } clear.set(m, a < 0.7); }
  for (const x of nodes) {
    const M = x.getWorldMatrix(), sub = x.getName();
    for (const p of x.getMesh().listPrimitives()) {
      const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), T = p.getAttribute('TEXCOORD_0'), ix = p.getIndices(), mt = p.getMaterial();
      const glass = !mt || clear.get(mt); if (glass && !long) continue;
      const pos = [], nor = [], uv = [], a = [0, 0, 0]; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let i = 0; i < P.getCount(); i++) {
        P.getElement(i, a); const q = [0, 1, 2].map((k) => M[k] * a[0] + M[4 + k] * a[1] + M[8 + k] * a[2] + M[12 + k]); pos.push(...q);
        for (let k = 0; k < 3; k++) { box[0][k] = Math.min(box[0][k], q[k]); box[1][k] = Math.max(box[1][k], q[k]); }
        if (N) N.getElement(i, a); let w = [0, 1, 2].map((k) => M[k] * a[0] + M[4 + k] * a[1] + M[8 + k] * a[2]); const L = Math.hypot(...w) || 1; nor.push(...w.map((k) => k / L));
        if (T) { T.getElement(i, a); uv.push(a[0], a[1]); u0 = Math.min(u0, a[0]); u1 = Math.max(u1, a[0]); v0 = Math.min(v0, a[1]); v1 = Math.max(v1, a[1]); } else uv.push(0, 0);
      }
      const idx = ix ? Array.from(ix.getArray()) : pos.map((_, i) => i).slice(0, pos.length / 3); n += idx.length / 3;
      const wrap = u0 < -0.01 || u1 > 1.01 || v0 < -0.01 || v1 > 1.01;
      if (wrap) { // each corner back into the picture; triangles across a border get their own points
        const P2 = [], N2 = [], U2 = [], I2 = [];
        for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]], cu = Math.floor(Math.min(...t.map((k) => uv[2 * k])) + 1e-3), cv = Math.floor(Math.min(...t.map((k) => uv[2 * k + 1])) + 1e-3);
          for (const k of t) { P2.push(...pos.slice(3 * k, 3 * k + 3)); N2.push(...nor.slice(3 * k, 3 * k + 3)); U2.push(Math.min(1, uv[2 * k] - cu), Math.min(1, uv[2 * k + 1] - cv)); I2.push(I2.length); } }
        pos.length = nor.length = uv.length = 0; for (const v of P2) pos.push(v); for (const v of N2) nor.push(v); for (const v of U2) uv.push(v); idx.length = 0; for (const v of I2) idx.push(v);
      }
      if (glass) { mine.push({ pos, nor, uv, idx, cell: null, sub, mat: 'glass' }); continue; }
      if (!mats.has(mt)) { const flat = !mt.getBaseColorTexture() && !mt.getNormalTexture() && !mt.getMetallicRoughnessTexture(), k = { size: flat ? 16 : cell, mt, name, alpha: mt.getAlphaMode() != 'OPAQUE' }; mats.set(mt, k); cells.push(k); }
      mine.push({ pos, nor, uv, idx, cell: mats.get(mt), sub, mat: mt.getName() });
    }
  }
  for (const m of mine) if (m.nor.every((v) => !v)) { // no normals in the file: flat faces
    const P = [], N = [], U = [];
    for (let i = 0; i < m.idx.length; i += 3) { const t = [0, 1, 2].map((k) => m.idx[i + k]), q = t.map((k) => m.pos.slice(3 * k, 3 * k + 3)), a = q[1].map((v, k) => v - q[0][k]), b = q[2].map((v, k) => v - q[0][k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], L = Math.hypot(...n) || 1; for (const k of t) { P.push(...m.pos.slice(3 * k, 3 * k + 3)); N.push(...n.map((v) => v / L)); U.push(m.uv[2 * k], m.uv[2 * k + 1]); } }
    Object.assign(m, { pos: P, nor: N, uv: U, idx: P.map((_, i) => i).slice(0, P.length / 3) });
  }
  for (const m of mine) { // the same corner only once
    const at = new Map(), P = [], N = [], U = [];
    m.idx = m.idx.map((i) => { const v = [m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2], m.nor[3 * i], m.nor[3 * i + 1], m.nor[3 * i + 2], m.uv[2 * i], m.uv[2 * i + 1]], k = v.map((x, j) => x.toFixed(j < 3 ? 5 : j < 6 ? 2 : 4)).join(); if (!at.has(k)) { at.set(k, P.length / 3); P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); U.push(v[6], v[7]); } return at.get(k); });
    Object.assign(m, { pos: P, nor: N, uv: U });
  }
  if (long) { // its real size, its front along +z
    const k = long / Math.max(box[1][0] - box[0][0], box[1][2] - box[0][2]), a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), r = (v, i, q) => { const x = v[i], z = v[i + 2]; v[i] = (x * c + z * s) * q; v[i + 1] *= q; v[i + 2] = (z * c - x * s) * q; };
    box = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
    for (const m of mine) { for (let i = 0; i < m.pos.length; i += 3) { r(m.pos, i, k); r(m.nor, i, 1); for (let j = 0; j < 3; j++) { box[0][j] = Math.min(box[0][j], m.pos[i + j]); box[1][j] = Math.max(box[1][j], m.pos[i + j]); } } }
  }
  parts.push({ name, mine, box });
  console.log(name, Math.round(have), '->', Math.round(n), 'mats', mats.size, 'subs', new Set(mine.map((m) => m.sub)).size, 'size', box[1].map((v, k) => (v - box[0][k]).toFixed(2)).join('x'), [...mats.values()].some((c) => c.alpha) ? 'ALPHA' : '');
}
// sheets: the largest first, on shelves
cells.sort((a, b) => b.size - a.size);
for (const c of cells) {
  let at; for (const p of pages) { if (p.alpha !== c.alpha) continue; at = p.free.findIndex((s) => s[2] >= c.size); if (at >= 0) { c.page = p; break; } }
  if (!c.page) { c.page = { i: pages.length, free: [[0, 0, PAGE]], put: [], alpha: c.alpha }; pages.push(c.page); at = 0; }
  let [x, y, s] = c.page.free.splice(at, 1)[0];
  while (s > c.size) { s /= 2; c.page.free.push([x + s, y, s], [x, y + s, s], [x + s, y + s, s]); }
  c.page.free.sort((a, b) => a[2] - b[2]); [c.x, c.y] = [x, y]; c.page.put.push(c);
}
fs.mkdirSync(out, { recursive: true });
const times = async (im, q) => { // the picture times the material's own colour
  if (!Array.isArray(q) || q.every((v) => v > 0.98)) return im;
  const { data, info } = await im.ensureAlpha().raw().toBuffer({ resolveWithObject: true }), o = Buffer.alloc(info.width * info.height * 3), g = info.channels < 3 ? [0, 0, 0] : [0, 1, 2];
  for (let i = 0; i < info.width * info.height; i++) for (let k = 0; k < 3; k++) o[3 * i + k] = data[info.channels * i + g[k]] * q[k];
  return sharp(o, { raw: { width: info.width, height: info.height, channels: 3 } });
};
const plain = async (c, get, fac, grey) => { const t = get(c.mt), s = c.size - 2 * GAP; const q = fac(c.mt, 1); let im = t ? await times(sharp(Buffer.from(t.getImage())).resize(s, s, { fit: 'fill' }).removeAlpha().toColourspace('srgb'), q) : sharp({ create: { width: s, height: s, channels: 3, background: fac(c.mt) } });
  return sharp(await im.png().toBuffer()).extend({ top: GAP, bottom: GAP, left: GAP, right: GAP, extendWith: 'copy' }).png().toBuffer(); };
for (const p of pages) for (const [k, get, fac, bg] of [['d', (m) => m.getBaseColorTexture(), (m, mul) => { const c = m.getBaseColorFactor(); return mul ? [0, 1, 2].map((k) => c[k] ** 0.45) : { r: 255 * c[0] ** 0.45, g: 255 * c[1] ** 0.45, b: 255 * c[2] ** 0.45 }; }, '#808080'], ['n', (m) => m.getNormalTexture(), () => '#8080ff', '#8080ff'], ['r', (m) => m.getMetallicRoughnessTexture(), (m, mul) => (mul ? [1, m.getRoughnessFactor(), m.getMetallicFactor()] : { r: 255, g: 255 * m.getRoughnessFactor(), b: 255 * m.getMetallicFactor() }), '#ffcc00']]) {
  const L = []; for (const c of p.put) L.push({ input: await plain(c, get, fac), left: c.x, top: c.y });
  await sharp({ create: { width: PAGE, height: PAGE, channels: 3, background: bg } }).composite(L).jpeg({ quality: k == 'n' ? 90 : 86, chromaSubsampling: '4:4:4' }).toFile(`${out}/props_${p.i}_${k}.jpg`);
}
for (const { name, mine, box } of parts) {
  const M = (models[name] = { box: box.map((b) => b.map((v) => +v.toFixed(4))), parts: [] });
  for (let { pos, nor, uv, idx, cell, sub, mat } of mine) {
    if (!cell) cell = { x: 0, y: 0, size: 16, glass: 1, page: { i: -1 } };
    const s = (cell.size - 2 * GAP) / PAGE, n = pos.length / 3, F = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) F.set([pos[3 * i], pos[3 * i + 1], pos[3 * i + 2], nor[3 * i], nor[3 * i + 1], nor[3 * i + 2], (cell.x + GAP) / PAGE + uv[2 * i] * s, (cell.y + GAP) / PAGE + uv[2 * i + 1] * s], 8 * i);
    M.parts.push({ page: cell.page.i, v: nv, n, i: ni, k: idx.length, ...(mine.length > 1 ? { sub, mat } : {}) });
    V.push(Buffer.from(F.buffer)); I.push(Buffer.from(new Uint32Array(idx).buffer)); nv += n; ni += idx.length;
  }
}
fs.writeFileSync(`${out}/props.json`, JSON.stringify({ points: nv, corners: ni, pages: pages.length, models }));
fs.writeFileSync(`${out}/props.dat`, Buffer.concat([...V, ...I]));
console.log('pages', pages.length, 'points', nv, 'MB', ((nv * 32 + ni * 4) / 1e6).toFixed(1));
