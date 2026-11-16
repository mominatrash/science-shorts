"""Build a realistic arm + hand mesh (GLB) for Three.js from the CC0 MakeHuman base mesh. No Blender involved:
reads base.obj + rig/weights JSON + targets, poses the fingers (linear blend skinning), cuts the arm,
subdivides (Catmull-Clark) and writes a GLB + landmarks JSON.

usage: python -I tools/arm_mesh.py <makehuman_data_dir> <out_dir> [--subdiv 2] [--muscle 0.35]
Output frame: origin = elbow joint, forearm hangs along -Y, front of the elbow (cubital fossa) faces +Z, units = decimetres.
"""
import gzip, json, os, struct, sys
import numpy as np

DATA, OUT = sys.argv[1], sys.argv[2]


def opt(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


SUBDIV = opt('--subdiv', 2)
MUSCLE = opt('--muscle', 0.35)
POSE = opt('--pose', 0.45)
NAME = opt('--name', 'arm')
S = 'L'


# ---------------------------------------------------------------- load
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


def apply_target(V, rel, w):
    with gzip.open(os.path.join(DATA, 'targets', rel), 'rt') as f:
        for l in f:
            if l.startswith('#') or not l.strip():
                continue
            p = l.split()
            V[int(p[0])] += w * np.array([float(p[1]), float(p[2]), float(p[3])])


V, VT, F, FT, G = load_obj(os.path.join(DATA, '3dobjs', 'base.obj'))
# adult male, a bit of muscle definition
apply_target(V, 'macrodetails/universal-male-young-averagemuscle-averageweight.target.gz', 1 - MUSCLE)
apply_target(V, 'macrodetails/universal-male-young-maxmuscle-averageweight.target.gz', MUSCLE)
apply_target(V, 'macrodetails/caucasian-male-young.target.gz', 1.0)

joint = {}
for f, g in zip(F, G):
    if g.startswith('joint-'):
        joint.setdefault(g, set()).update(f)
joint = {k: V[sorted(v)].mean(0) for k, v in joint.items()}

rig = json.load(open(os.path.join(DATA, 'rigs', 'standard', 'rig.default.json')))
weights = json.load(open(os.path.join(DATA, 'rigs', 'standard', 'weights.default.json')))['weights']


def end_pos(spec):
    s = spec['strategy']
    if s == 'CUBE':
        return joint[spec['cube_name']]
    if s == 'MEAN':
        return V[spec['vertex_indices']].mean(0)
    if s == 'VERTEX':
        return V[spec['vertex_index']]
    b = spec['default_position']
    return np.array([b[0], b[2], -b[1]]) * 10


head = {b: end_pos(r['head']) for b, r in rig.items()}
tail = {b: end_pos(r['tail']) for b, r in rig.items()}

# ---------------------------------------------------------------- pose (rotations about rest joints, world axes)
unit = lambda v: v / np.linalg.norm(v)


def rot(axis, ang, pivot):
    a = unit(axis)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    R = np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
    M = np.eye(4)
    M[:3, :3] = R
    M[:3, 3] = pivot - R @ pivot
    return M


wrist = head[f'wrist.{S}']
idx, pinky = head[f'finger2-1.{S}'], head[f'finger5-1.{S}']
dorsal = unit(np.cross(idx - wrist, pinky - wrist))
if dorsal[1] < 0:
    dorsal = -dorsal
print('dorsal normal', dorsal.round(2))

D = np.pi / 180
local = {}
# relaxed hanging hand: fingers curl more towards the little finger
CURL = {2: (20, 30, 16), 3: (26, 36, 20), 4: (31, 41, 22), 5: (36, 45, 24)}
for k, angs in CURL.items():
    for j, a in enumerate(angs, 1):
        b = f'finger{k}-{j}.{S}'
        d = unit(tail[b] - head[b])
        local[b] = rot(np.cross(dorsal, d), POSE * a * D, head[b])
# fingers come together a little (rest pose is splayed)
mid_dir = unit(tail[f'finger3-1.{S}'] - head[f'finger3-1.{S}'])
for k, a in ((2, 4), (4, -4), (5, -9)):
    b = f'finger{k}-1.{S}'
    side = np.sign(np.dot(np.cross(mid_dir, unit(tail[b] - head[b])), dorsal))
    local[b] = rot(dorsal, -side * abs(a) * D, head[b]) @ local[b]
# wrist: a touch of flexion
fore = unit(wrist - head[f'lowerarm01.{S}'])
local[f'wrist.{S}'] = rot(np.cross(dorsal, fore), POSE * 10 * D, wrist)
# elbow: open it up so the arm reads as nearly straight
up_dir = unit(head[f'lowerarm01.{S}'] - head[f'upperarm01.{S}'])
bend = np.arccos(np.clip(np.dot(up_dir, fore), -1, 1))
print('rest elbow bend deg', round(bend / D, 1))
if bend > 12 * D:
    local[f'lowerarm01.{S}'] = rot(np.cross(fore, up_dir), bend - 12 * D, head[f'lowerarm01.{S}'])

order, done = [], set()


def visit(b):
    if b in done:
        return
    p = rig[b].get('parent')
    if p:
        visit(p)
    done.add(b)
    order.append(b)


for b in rig:
    visit(b)
world = {}
for b in order:
    p = rig[b].get('parent')
    world[b] = (world[p] if p else np.eye(4)) @ local.get(b, np.eye(4))

nV = len(V)
acc = np.zeros((nV, 3))
wsum = np.zeros(nV)
armw = np.zeros(nV)
ARM = ('upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger')
Vh = np.c_[V, np.ones(nV)]
for b, lst in weights.items():
    if not lst:
        continue
    ii = np.array([x[0] for x in lst])
    ww = np.array([x[1] for x in lst])
    acc[ii] += ww[:, None] * (Vh[ii] @ world[b].T)[:, :3]
    wsum[ii] += ww
    if b.endswith('.' + S) and b.startswith(ARM):
        armw[ii] += ww
ok = wsum > 1e-6
P = V.copy()
P[ok] = acc[ok] / wsum[ok][:, None]
armw[ok] /= wsum[ok]


def posed(p, b):
    return (world[b] @ np.r_[p, 1])[:3]


elbow = posed(head[f'lowerarm01.{S}'], f'lowerarm01.{S}')
wristP = posed(wrist, f'wrist.{S}')
shoulder = head[f'upperarm01.{S}']
tips = {k: posed(tail[f'finger{k}-3.{S}'], f'finger{k}-3.{S}') for k in range(1, 6)}
knuckles = [posed(head[f'finger{k}-{j}.{S}'], f'finger{k}-{j}.{S}') for k in range(1, 6) for j in (1, 2, 3)]

# ---------------------------------------------------------------- cut the arm out of the body
ua = unit(elbow - shoulder)
tcut = 0.18 * np.linalg.norm(elbow - shoulder)
keepv = (armw > 0.5) & ((P - shoulder) @ ua > tcut)
faces = [(f, ft) for f, ft, g in zip(F, FT, G) if g == 'body' and all(keepv[i] for i in f)]
used = sorted({i for f, _ in faces for i in f})
remap = {o: n for n, o in enumerate(used)}
Pv = P[used]
Fv = [[remap[i] for i in f] for f, _ in faces]
usedt = sorted({i for _, ft in faces for i in ft})
remapt = {o: n for n, o in enumerate(usedt)}
UV = VT[usedt]
Ft = [[remapt[i] for i in ft] for _, ft in faces]
print('arm base mesh: verts', len(Pv), 'faces', len(Fv))


# ---------------------------------------------------------------- Catmull-Clark (positions smooth, UVs linear)
def subdivide(Pv, Fv, UV, Ft):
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
    # uv topology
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


for _ in range(SUBDIV):
    Pv, Fv, UV, Ft = subdivide(Pv, Fv, UV, Ft)
print('subdivided: verts', len(Pv), 'quads', len(Fv))

# ---------------------------------------------------------------- re-frame: elbow at origin, forearm -Y, front of elbow +Z
fy = -unit(wristP - elbow)
fz = np.array([0, 0, 1.0])
fz = unit(fz - np.dot(fz, fy) * fy)
fx = np.cross(fy, fz)
R = np.stack([fx, fy, fz])  # rows
tf = lambda p: (np.asarray(p) - elbow) @ R.T
Pv = tf(Pv)
Fq = np.array(Fv)
tri = np.vstack([Fq[:, [0, 1, 2]], Fq[:, [0, 2, 3]]])
Tq = np.array(Ft)
trit = np.vstack([Tq[:, [0, 1, 2]], Tq[:, [0, 2, 3]]])
fn = np.cross(Pv[tri[:, 1]] - Pv[tri[:, 0]], Pv[tri[:, 2]] - Pv[tri[:, 0]])
N = np.zeros_like(Pv)
for c in range(3):
    np.add.at(N, tri[:, c], fn)
N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
# make sure normals point outwards (away from the forearm axis on average)
if np.mean(np.sum(N * (Pv - np.array([0, Pv[:, 1].mean(), 0])) * [1, 0, 1], axis=1)) < 0:
    N = -N
    tri = tri[:, ::-1]
    trit = trit[:, ::-1]

# ---------------------------------------------------------------- baked masks: r = joint redness, g = nail, b = palm side
from PIL import Image
nail_img = np.asarray(Image.open(os.path.join(DATA, 'textures', 'mpfb_fingernails.jpg')).convert('L'), dtype=np.float32) / 255
kn = np.array([tf(k) for k in knuckles])
tipv = np.array([tf(t) for t in tips.values()])
d2 = ((Pv[:, None, :] - kn[None]) ** 2).sum(-1)
red = np.exp(-d2 / (2 * 0.11 ** 2)).max(1)
d2t = ((Pv[:, None, :] - tipv[None]) ** 2).sum(-1)
red = np.maximum(red, 0.8 * np.exp(-d2t / (2 * 0.12 ** 2)).max(1))
red = np.maximum(red, 0.55 * np.exp(-(Pv ** 2).sum(1) / (2 * 0.55 ** 2)) * (N[:, 2] < 0.2))  # back of the elbow
dors = (np.asarray(dorsal) @ R.T)
palm = np.clip(-(N @ dors), 0, 1) * np.clip((tf(wristP)[1] + 0.1 - Pv[:, 1]) / 0.5, 0, 1)

# unique (position, uv) pairs
pair = {}
vi, ti = [], []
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
H_, W_ = nail_img.shape
px = np.clip((uv[:, 0] * W_).astype(int), 0, W_ - 1)
py = np.clip(((1 - uv[:, 1]) * H_).astype(int), 0, H_ - 1)
nail = nail_img[py, px]
pos = Pv[vi].astype(np.float32)
nor = N[vi].astype(np.float32)
uvo = np.c_[uv[:, 0], 1 - uv[:, 1]].astype(np.float32)
mask = np.c_[red[vi], nail, palm[vi]].astype(np.float32)
print('nail verts', int((nail > 0.5).sum()))

# ---------------------------------------------------------------- GLB
os.makedirs(OUT, exist_ok=True)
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
    'asset': {'version': '2.0', 'generator': 'science-shorts arm_mesh.py (MakeHuman base mesh, CC0)'},
    'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': 'arm'}],
    'meshes': [{'name': 'arm', 'primitives': [{'attributes': {'POSITION': aP, 'NORMAL': aN, 'TEXCOORD_0': aT, '_MASK': aM}, 'indices': aI}]}],
    'buffers': [{'byteLength': sum(len(x) for x in blobs)}], 'bufferViews': views, 'accessors': accs,
}
js = json.dumps(gltf).encode()
js += b' ' * ((4 - len(js) % 4) % 4)
bin_ = b''.join(blobs)
with open(os.path.join(OUT, NAME + '.glb'), 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
    f.write(struct.pack('<II', len(bin_), 0x004E4942) + bin_)

near = Pv[(np.abs(Pv[:, 1]) < 0.25)]
lm = {
    'units': 'decimetre', 'elbow': [0, 0, 0], 'wrist': tf(wristP).round(4).tolist(), 'shoulder': tf(shoulder).round(4).tolist(),
    'tips': {str(k): tf(v).round(4).tolist() for k, v in tips.items()},
    'fossa': [round(float(near[:, 0].mean()), 4), 0, round(float(near[:, 2].max()), 4)],
    'elbowHalfWidth': round(float((near[:, 0].max() - near[:, 0].min()) / 2), 4),
    'bbox': [Pv.min(0).round(3).tolist(), Pv.max(0).round(3).tolist()],
    'dorsal': dors.round(3).tolist(),
}
json.dump(lm, open(os.path.join(OUT, NAME + '.json'), 'w'), indent=1)
print('wrote', os.path.join(OUT, NAME + '.glb'), os.path.getsize(os.path.join(OUT, NAME + '.glb')) // 1024, 'KB')
print(json.dumps(lm))
