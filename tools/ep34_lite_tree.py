"""Runs on the GitHub runner after the asset fetch. Poly Haven's scanned trees carry 1-2 million triangles
(every leaf a little card), far too heavy for the episode's software-GL render. This keeps the trunk whole,
keeps the biggest branches, and keeps a random share of the leaf cards (each one scaled up about its own centre
so the crown stays full), then writes <slug>_<tag>.gltf + .bin next to the original with the same textures.
Usage: python3 tools/ep34_lite_tree.py <dir> <slug> <tag> <leafTris> <branchTris>"""
import json, sys, os
import numpy as np

d, slug, tag, LEAF, BR = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
g = json.load(open(f'{d}/{slug}_1k.gltf'))
buf = open(f'{d}/{g["buffers"][0]["uri"]}', 'rb').read()
CT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def acc(i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]
    n, k, dt = a['count'], NC[a['type']], CT[a['componentType']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0); isz = np.dtype(dt).itemsize * k
    if stride and stride != isz:
        raw = np.frombuffer(buf, np.uint8, count=stride * (n - 1) + isz, offset=off)
        rows = np.lib.stride_tricks.as_strided(raw, (n, isz), (stride, 1))
        return np.ascontiguousarray(rows).view(dt).reshape(n, k)
    return np.frombuffer(buf, dt, count=n * k, offset=off).reshape(n, k).copy()

def components(tri, nv):
    """connected pieces of a triangle soup: label propagation with pointer jumping"""
    lab = np.arange(nv, dtype=np.int64)
    while True:
        m = lab[tri].min(axis=1)
        new = lab.copy()
        for j in range(3): np.minimum.at(new, tri[:, j], m)
        new = new[new]; new = new[new]
        if np.array_equal(new, lab): break
        lab = new
    _, comp = np.unique(lab[tri[:, 0]], return_inverse=True)
    return comp  # per triangle

rng = np.random.default_rng(34)
out_bin = bytearray(); out_views = []; out_acc = []; prims = []; log = []

def push(arr, target=None):
    arr = np.ascontiguousarray(arr)
    while len(out_bin) % 4: out_bin.append(0)
    off = len(out_bin); out_bin.extend(arr.tobytes())
    v = {'buffer': 0, 'byteOffset': off, 'byteLength': arr.nbytes}
    if target: v['target'] = target
    out_views.append(v); return len(out_views) - 1

def add_acc(arr, typ, ctype, target, minmax=False):
    a = {'bufferView': push(arr, target), 'componentType': ctype, 'count': int(arr.shape[0]), 'type': typ}
    if minmax: a['min'] = arr.min(axis=0).tolist(); a['max'] = arr.max(axis=0).tolist()
    out_acc.append(a); return len(out_acc) - 1

for p in g['meshes'][0]['primitives']:
    name = g['materials'][p['material']]['name']
    tri = acc(p['indices']).reshape(-1, 3).astype(np.int64)
    at = {k: acc(v) for k, v in p['attributes'].items() if k in ('POSITION', 'NORMAL', 'TEXCOORD_0')}
    pos = at['POSITION'].astype(np.float32).copy()
    n0 = len(tri)
    if 'leaves' in name or 'branches' in name:
        comp = components(tri, len(pos))
        nc = comp.max() + 1
        size = np.bincount(comp, minlength=nc)
        if 'leaves' in name:
            keepf = min(1.0, LEAF / n0)
            keepc = rng.random(nc) < keepf
            s = min(2.3, max(1.0, 0.85 * keepf ** -0.5))
            kt = keepc[comp]
            # scale each kept card about its own centre
            vcomp = np.full(len(pos), -1, np.int64); vcomp[tri[kt].ravel()] = np.repeat(comp[kt], 3)
            used = vcomp >= 0
            cen = np.zeros((nc, 3)); cnt = np.bincount(vcomp[used], minlength=nc).astype(np.float64)
            for j in range(3): cen[:, j] = np.bincount(vcomp[used], weights=pos[used, j], minlength=nc)
            cen /= np.maximum(cnt, 1)[:, None]
            pos[used] = (cen[vcomp[used]] + (pos[used] - cen[vcomp[used]]) * s).astype(np.float32)
            log.append(f'{slug}/{tag} {name}: {n0} tris, {nc} cards, keep {keepf:.3f}, scale {s:.2f}')
        else:
            order = np.argsort(-size); cum = np.cumsum(size[order])
            keepc = np.zeros(nc, bool); keepc[order[cum <= BR]] = True
            if not keepc.any(): keepc[order[0]] = True
            kt = keepc[comp]
            log.append(f'{slug}/{tag} {name}: {n0} tris, {nc} pieces, kept {int(keepc.sum())}')
        tri = tri[kt]
    # compact the vertices
    uv, inv = np.unique(tri.ravel(), return_inverse=True)
    tri2 = inv.reshape(-1, 3).astype(np.uint32)
    attrs = {}
    attrs['POSITION'] = add_acc(pos[uv], 'VEC3', 5126, 34962, True)
    if 'NORMAL' in at: attrs['NORMAL'] = add_acc(at['NORMAL'][uv].astype(np.float32), 'VEC3', 5126, 34962)
    if 'TEXCOORD_0' in at: attrs['TEXCOORD_0'] = add_acc(at['TEXCOORD_0'][uv].astype(np.float32), 'VEC2', 5126, 34962)
    ind = add_acc(tri2.ravel()[:, None], 'SCALAR', 5125, 34963)
    prims.append({'attributes': attrs, 'indices': ind, 'material': p['material']})
    log.append(f'{slug}/{tag} {name}: -> {len(tri2)} tris')

g2 = dict(g)
g2['meshes'] = [{'name': f'{slug}_{tag}', 'primitives': prims}]
g2['accessors'] = out_acc; g2['bufferViews'] = out_views
g2['buffers'] = [{'byteLength': len(out_bin), 'uri': f'{slug}_{tag}.bin'}]
open(f'{d}/{slug}_{tag}.bin', 'wb').write(bytes(out_bin))
json.dump(g2, open(f'{d}/{slug}_{tag}.gltf', 'w'), indent=1)
os.makedirs('studio/previews', exist_ok=True)
with open('studio/previews/lite_log.txt', 'a') as f: f.write('\n'.join(log) + '\n')
print('\n'.join(log))
