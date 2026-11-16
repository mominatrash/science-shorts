"""Shared helpers for building body-part meshes from the CC0 MakeHuman base mesh (no Blender).
Same steps as tools/arm_mesh.py: load base.obj -> shape targets -> pose (linear blend skinning) -> cut by bone weights
-> Catmull-Clark -> GLB with a per-vertex _MASK attribute. arm_mesh.py keeps its own copy (approved result, left untouched).
"""
import gzip, json, os, struct
import numpy as np

unit = lambda v: v / np.linalg.norm(v)
DEG = np.pi / 180


def load_obj(path):
    V, VT, F, FT, G = [], [], [], [], []
    g = None
    for l in open(path):
        if l.startswith('v '):
            V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '):
            VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '):
            g = l.split()[1]
        elif l.startswith('f '):
            p = [q.split('/') for q in l.split()[1:]]
            F.append([int(q[0]) - 1 for q in p])
            FT.append([int(q[1]) - 1 for q in p])
            G.append(g)
    return np.array(V), np.array(VT), F, FT, G


def apply_target(data, V, rel, w):
    with gzip.open(os.path.join(data, 'targets', rel), 'rt') as f:
        for l in f:
            if l.startswith('#') or not l.strip():
                continue
            p = l.split()
            V[int(p[0])] += w * np.array([float(p[1]), float(p[2]), float(p[3])])


class Body:
    """Shaped base mesh + standard rig (rest pose)."""

    def __init__(self, data, muscle=0.35, extra=()):
        self.data = data
        V, self.VT, self.F, self.FT, self.G = load_obj(os.path.join(data, '3dobjs', 'base.obj'))
        apply_target(data, V, 'macrodetails/universal-male-young-averagemuscle-averageweight.target.gz', 1 - muscle)
        apply_target(data, V, 'macrodetails/universal-male-young-maxmuscle-averageweight.target.gz', muscle)
        apply_target(data, V, 'macrodetails/caucasian-male-young.target.gz', 1.0)
        for rel, w in extra:  # local detail targets, e.g. ('legs/measure-knee-circ-decr.target.gz', 0.4)
            apply_target(data, V, rel, w)
        self.V = V
        joint = {}
        for f, g in zip(self.F, self.G):
            if g.startswith('joint-'):
                joint.setdefault(g, set()).update(f)
        self.joint = {k: V[sorted(v)].mean(0) for k, v in joint.items()}
        self.rig = json.load(open(os.path.join(data, 'rigs', 'standard', 'rig.default.json')))
        self.weights = json.load(open(os.path.join(data, 'rigs', 'standard', 'weights.default.json')))['weights']
        self.head = {b: self._end(r['head']) for b, r in self.rig.items()}
        self.tail = {b: self._end(r['tail']) for b, r in self.rig.items()}

    def _end(self, spec):
        s = spec['strategy']
        if s == 'CUBE':
            return self.joint[spec['cube_name']]
        if s == 'MEAN':
            return self.V[spec['vertex_indices']].mean(0)
        if s == 'VERTEX':
            return self.V[spec['vertex_index']]
        b = spec['default_position']
        return np.array([b[0], b[2], -b[1]]) * 10

    def pose(self, local, region_prefixes, side):
        """local: bone -> 4x4 (world-axis rotation about its rest joint). Returns posed verts, region weight, world mats."""
        order, done = [], set()

        def visit(b):
            if b in done:
                return
            p = self.rig[b].get('parent')
            if p:
                visit(p)
            done.add(b)
            order.append(b)

        for b in self.rig:
            visit(b)
        world = {}
        for b in order:
            p = self.rig[b].get('parent')
            world[b] = (world[p] if p else np.eye(4)) @ local.get(b, np.eye(4))
        V = self.V
        nV = len(V)
        acc, wsum, regw = np.zeros((nV, 3)), np.zeros(nV), np.zeros(nV)
        Vh = np.c_[V, np.ones(nV)]
        for b, lst in self.weights.items():
            if not lst:
                continue
            ii = np.array([x[0] for x in lst])
            ww = np.array([x[1] for x in lst])
            acc[ii] += ww[:, None] * (Vh[ii] @ world[b].T)[:, :3]
            wsum[ii] += ww
            if b.endswith('.' + side) and b.startswith(region_prefixes):
                regw[ii] += ww
        ok = wsum > 1e-6
        P = V.copy()
        P[ok] = acc[ok] / wsum[ok][:, None]
        regw[ok] /= wsum[ok]
        return P, regw, world

    def cut(self, P, keepv):
        faces = [(f, ft) for f, ft, g in zip(self.F, self.FT, self.G) if g == 'body' and all(keepv[i] for i in f)]
        used = sorted({i for f, _ in faces for i in f})
        remap = {o: n for n, o in enumerate(used)}
        usedt = sorted({i for _, ft in faces for i in ft})
        remapt = {o: n for n, o in enumerate(usedt)}
        return P[used], [[remap[i] for i in f] for f, _ in faces], self.VT[usedt], [[remapt[i] for i in ft] for _, ft in faces]


def rot(axis, ang, pivot):
    a = unit(axis)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    R = np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
    M = np.eye(4)
    M[:3, :3] = R
    M[:3, 3] = pivot - R @ pivot
    return M


def posed(world, p, b):
    return (world[b] @ np.r_[p, 1])[:3]


def subdivide(Pv, Fv, UV, Ft):
    """Catmull-Clark (positions smooth, UVs linear). Quads/ngons in, quads out."""
    n = len(Pv)
    fp = np.array([Pv[f].mean(0) for f in Fv])
    eid, ev, ef = {}, [], []
    for fi, f in enumerate(Fv):
        for i in range(len(f)):
            a, b = f[i], f[(i + 1) % len(f)]
            key = (a, b) if a < b else (b, a)
            if key not in eid:
                eid[key] = len(ev)
                ev.append(key)
                ef.append([])
            ef[eid[key]].append(fi)
    ev = np.array(ev)
    mid = (Pv[ev[:, 0]] + Pv[ev[:, 1]]) / 2
    ep = mid.copy()
    bnd = np.array([len(x) != 2 for x in ef])
    for e, fs in enumerate(ef):
        if len(fs) == 2:
            ep[e] = (2 * mid[e] + fp[fs[0]] + fp[fs[1]]) / 4
    sF, cF = np.zeros((n, 3)), np.zeros(n)
    for fi, f in enumerate(Fv):
        sF[f] += fp[fi]
        cF[f] += 1
    sE, cE = np.zeros((n, 3)), np.zeros(n)
    sB, cB = np.zeros((n, 3)), np.zeros(n)
    for e, (a, b) in enumerate(ev):
        for v in (a, b):
            sE[v] += mid[e]
            cE[v] += 1
            if bnd[e]:
                sB[v] += mid[e]
                cB[v] += 1
    cnt = np.maximum(cF, 1)[:, None]
    vp = (sF / cnt + 2 * sE / np.maximum(cE, 1)[:, None] + (cnt - 3) * Pv) / cnt
    isb = cB > 0
    vp[isb] = 0.5 * Pv[isb] + 0.5 * sB[isb] / cB[isb][:, None]
    nP = np.vstack([vp, ep, fp])
    nE = len(ev)
    m = len(UV)
    teid, tmid = {}, []
    tfp = np.array([UV[f].mean(0) for f in Ft])
    nF, nFt = [], []
    for fi, (f, ft) in enumerate(zip(Fv, Ft)):
        k = len(f)
        es, tes = [], []
        for i in range(k):
            a, b = f[i], f[(i + 1) % k]
            es.append(n + eid[(a, b) if a < b else (b, a)])
            a, b = ft[i], ft[(i + 1) % k]
            key = (a, b) if a < b else (b, a)
            if key not in teid:
                teid[key] = len(tmid)
                tmid.append((UV[a] + UV[b]) / 2)
            tes.append(m + teid[key])
        for i in range(k):
            nF.append([f[i], es[i], n + nE + fi, es[i - 1]])
            nFt.append([ft[i], tes[i], -1 - fi, tes[i - 1]])
    nt = len(tmid)
    nUV = np.vstack([UV, np.array(tmid), tfp])
    nFt = [[x if x >= 0 else m + nt + (-1 - x) for x in q] for q in nFt]
    return nP, nF, nUV, nFt


def triangulate(Pv, Fv, Ft, axis_pts):
    """Quads -> triangles + smooth normals, oriented outwards from the polyline axis_pts."""
    Fq, Tq = np.array(Fv), np.array(Ft)
    tri = np.vstack([Fq[:, [0, 1, 2]], Fq[:, [0, 2, 3]]])
    trit = np.vstack([Tq[:, [0, 1, 2]], Tq[:, [0, 2, 3]]])
    fn = np.cross(Pv[tri[:, 1]] - Pv[tri[:, 0]], Pv[tri[:, 2]] - Pv[tri[:, 0]])
    N = np.zeros_like(Pv)
    for c in range(3):
        np.add.at(N, tri[:, c], fn)
    N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    out = Pv - closest_on_polyline(Pv, axis_pts)
    if np.mean(np.sum(N * out, axis=1)) < 0:
        N, tri, trit = -N, tri[:, ::-1], trit[:, ::-1]
    return tri, trit, N


def closest_on_polyline(P, pts):
    best, bd = None, None
    for a, b in zip(pts[:-1], pts[1:]):
        ab = b - a
        t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
        c = a + t[:, None] * ab
        d = ((P - c) ** 2).sum(1)
        if best is None:
            best, bd = c, d
        else:
            m = d < bd
            best[m], bd[m] = c[m], d[m]
    return best


def write_glb(path, name, Pv, N, UV, tri, trit, mask_fn):
    """mask_fn(vi, uv) -> (n,3) float mask per unique vertex. Writes POSITION/NORMAL/TEXCOORD_0/_MASK."""
    pair, vi, ti = {}, [], []
    index = np.zeros(tri.shape, dtype=np.uint32)
    for r in range(len(tri)):
        for c in range(3):
            key = (int(tri[r, c]), int(trit[r, c]))
            j = pair.get(key)
            if j is None:
                j = pair[key] = len(vi)
                vi.append(key[0])
                ti.append(key[1])
            index[r, c] = j
    vi, ti = np.array(vi), np.array(ti)
    uv = UV[ti]
    pos = Pv[vi].astype(np.float32)
    nor = N[vi].astype(np.float32)
    uvo = np.c_[uv[:, 0], 1 - uv[:, 1]].astype(np.float32)
    mask = np.asarray(mask_fn(vi, uv), dtype=np.float32)
    blobs, views, accs = [], [], []

    def add(arr, target, comp, typ, minmax=False):
        b = arr.tobytes()
        off = sum(len(x) for x in blobs)
        blobs.append(b + b'\0' * ((4 - len(b) % 4) % 4))
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(b), 'target': target})
        a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr) if typ != 'SCALAR' else arr.size, 'type': typ}
        if minmax:
            a['min'], a['max'] = arr.min(0).tolist(), arr.max(0).tolist()
        accs.append(a)
        return len(accs) - 1

    aP = add(pos, 34962, 5126, 'VEC3', True)
    aN = add(nor, 34962, 5126, 'VEC3')
    aT = add(uvo, 34962, 5126, 'VEC2')
    aM = add(mask, 34962, 5126, 'VEC3')
    aI = add(index.reshape(-1), 34963, 5125, 'SCALAR')
    gltf = {
        'asset': {'version': '2.0', 'generator': 'science-shorts mh_lib.py (MakeHuman base mesh, CC0)'},
        'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': name}],
        'meshes': [{'name': name, 'primitives': [{'attributes': {'POSITION': aP, 'NORMAL': aN, 'TEXCOORD_0': aT, '_MASK': aM}, 'indices': aI}]}],
        'buffers': [{'byteLength': sum(len(x) for x in blobs)}], 'bufferViews': views, 'accessors': accs,
    }
    js = json.dumps(gltf).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    bin_ = b''.join(blobs)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(bin_), 0x004E4942) + bin_)
    return len(pos)
