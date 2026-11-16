"""Knee (mid-thigh -> lower shin) from the CC0 MakeHuman base mesh, same method as arm_mesh.py. No Blender.

usage: python -I tools/knee_mesh.py <makehuman_data_dir> <out_dir> [--flex 28] [--muscle 0.35] [--subdiv 2] [--name knee]
Output frame: origin = knee joint, shin hangs along -Y, front of the knee (kneecap) faces +Z, units = decimetres.
_MASK: r = redness (kneecap), g = 0, b = 0 (same layout as the arm so makeSkin() works unchanged).
"""
import json, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # -I drops the script dir
from mh_lib import Body, DEG, posed, rot, subdivide, triangulate, unit, write_glb

DATA, OUT = sys.argv[1], sys.argv[2]


def opt(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


FLEX = opt('--flex', 28.0)
MUSCLE = opt('--muscle', 0.35)
SUBDIV = opt('--subdiv', 3)
NAME = opt('--name', 'knee')
TOP = opt('--top', 0.3)  # keep thigh below this fraction from the hip
BOTTOM = opt('--bottom', 9.0)  # >1 = keep the whole lower leg + foot (no visible cut at the bottom)
S = 'L'

DEF = opt('--define', 1.0)  # strength of leg muscle / knee definition
body = Body(DATA, MUSCLE, [(f'legs/{S.lower()}-upperleg-muscle-incr.target.gz', 0.5 * DEF), (f'legs/{S.lower()}-lowerleg-muscle-incr.target.gz', 0.5 * DEF),
                           ('legs/measure-knee-circ-decr.target.gz', 0.35 * DEF)])
hip, knee, ankle = body.head[f'upperleg01.{S}'], body.head[f'lowerleg01.{S}'], body.head[f'foot.{S}']
print('rest: hip', hip.round(2), 'knee', knee.round(2), 'ankle', ankle.round(2))
thigh = unit(knee - hip)
shin0 = unit(ankle - knee)
print('rest knee bend deg', round(np.degrees(np.arccos(np.clip(thigh @ shin0, -1, 1))), 1))

# knee flexion: the shin swings backwards (-Z) about the side axis through the knee
side = unit(np.cross(shin0, np.array([0, 0, 1.0])))  # points to the body's side
local = {f'lowerleg01.{S}': rot(side, -FLEX * DEG, knee)}
P, legw, world = body.pose(local, ('upperleg', 'lowerleg', 'foot', 'toe'), S)
ankleP = posed(world, ankle, f'lowerleg02.{S}')
shin = unit(ankleP - knee)
print('posed shin dir', shin.round(3), '(z should be negative = backwards)')

keepv = (legw > 0.5) & ((P - hip) @ thigh > TOP * np.linalg.norm(knee - hip)) & ((P - knee) @ shin < BOTTOM * np.linalg.norm(ankleP - knee))
Pv, Fv, UV, Ft = body.cut(P, keepv)
print('knee base mesh: verts', len(Pv), 'faces', len(Fv))
for _ in range(SUBDIV):
    Pv, Fv, UV, Ft = subdivide(Pv, Fv, UV, Ft)
print('subdivided: verts', len(Pv), 'quads', len(Fv))

# re-frame: knee at origin, shin -Y, kneecap +Z
fy = -shin
fz = unit(np.array([0, 0, 1.0]) - np.dot([0, 0, 1.0], fy) * fy)
fx = np.cross(fy, fz)
R = np.stack([fx, fy, fz])
tf = lambda p: (np.asarray(p) - knee) @ R.T
Pv = tf(Pv)
hipT, ankleT = tf(hip), tf(ankleP)
toeT = tf(posed(world, body.tail[f'foot.{S}'], f'foot.{S}'))
AXIS = [hipT, np.zeros(3), ankleT, toeT]
tri, trit, N = triangulate(Pv, Fv, Ft, AXIS)

near = Pv[np.abs(Pv[:, 1]) < 0.35]
cap = near[np.argmax(near[:, 2])]
cap = np.array([near[:, 0].mean(), cap[1], cap[2]])

# sculpt the front of the knee (the base mesh is too soft there): kneecap bump, patellar tendon, hollows either side
CAP = opt('--cap', 1.0)
front = np.clip((N[:, 2] - 0.15) / 0.5, 0, 1)
dx, dy = Pv[:, 0] - cap[0], Pv[:, 1] - (cap[1] + 0.08)
g = lambda u, v, su, sv: np.exp(-(u / su) ** 2 - (v / sv) ** 2)
h = 0.075 * g(dx, dy, 0.34, 0.38)
h += 0.03 * g(dx, dy + 0.75, 0.11, 0.38)  # tendon below the cap
h -= 0.04 * (g(dx - 0.3, dy + 0.55, 0.13, 0.3) + g(dx + 0.3, dy + 0.55, 0.13, 0.3))  # hollows beside the tendon
Pv = Pv + N * (h * front * CAP)[:, None]
tri, trit, N = triangulate(Pv, Fv, Ft, AXIS)
cap = cap + np.array([0, 0, 0.075 * CAP])
d2 = ((Pv - cap) ** 2).sum(1)
red = 0.5 * np.exp(-d2 / (2 * 0.32 ** 2)) * (N[:, 2] > 0)


def masks(vi, uv):
    return np.c_[red[vi], np.zeros(len(vi)), np.zeros(len(vi))]


os.makedirs(OUT, exist_ok=True)
nv = write_glb(os.path.join(OUT, NAME + '.glb'), NAME, Pv, N, UV, tri, trit, masks)
lm = {
    'units': 'decimetre', 'knee': [0, 0, 0], 'hip': hipT.round(4).tolist(), 'ankle': ankleT.round(4).tolist(), 'toe': toeT.round(4).tolist(),
    'kneecap': cap.round(4).tolist(), 'flex': FLEX,
    'kneeHalfWidth': round(float((near[:, 0].max() - near[:, 0].min()) / 2), 4),
    'bbox': [Pv.min(0).round(3).tolist(), Pv.max(0).round(3).tolist()],
}

# ---------------------------------------------------------------- shorts: fabric shell over the thigh, hem just above the kneecap
HEM = opt('--hem', 0.85)  # hem height along the thigh axis (dm above the knee joint)
if HEM > 0:
    ta = unit(hipT)
    t = Pv @ ta
    Fq = np.array(Fv)
    sel = np.any(t[Fq] > HEM, axis=1) & np.all(t[Fq] > HEM - 0.25, axis=1)  # crossing faces kept; the shader cuts the hem per pixel
    Fs, Fts = Fq[sel], np.array(Ft)[sel]
    used = np.unique(Fs)
    remap = -np.ones(len(Pv), dtype=int)
    remap[used] = np.arange(len(used))
    Fs = remap[Fs]
    Ps, Ns, ts = Pv[used], N[used], t[used]
    # angle around the thigh axis (for loose folds near the hem)
    ref = unit(np.cross(ta, [1.0, 0, 0]))
    rel = Ps - np.outer(Ps @ ta, ta)
    th = np.arctan2(rel @ np.cross(ta, ref), rel @ ref)
    near_hem = np.clip(1 - (ts - HEM) / 1.1, 0, 1) ** 1.5
    off = 0.045 + 0.04 * near_hem + 0.012 * near_hem * np.sin(5 * th + 1.3) + 0.008 * np.sin(3 * th + 4 * ts)
    Ps = Ps + Ns * off[:, None]
    tri_s, trit_s, N_s = triangulate(Ps, Fs.tolist(), Fts.tolist(), [np.zeros(3), hipT])
    hem_d = ts - HEM
    write_glb(os.path.join(OUT, 'shorts.glb'), 'shorts', Ps, N_s, UV, tri_s, trit_s,
              lambda vi, uv: np.c_[hem_d[vi] / 1.5, (th[vi] / (2 * np.pi)) % 1, np.zeros(len(vi))])
    lm['hem'] = HEM
    lm['thighAxis'] = ta.round(4).tolist()
    print('wrote shorts.glb', len(Ps), 'verts')
json.dump(lm, open(os.path.join(OUT, NAME + '.json'), 'w'), indent=1)
print('wrote', NAME + '.glb', nv, 'verts', os.path.getsize(os.path.join(OUT, NAME + '.glb')) // 1024, 'KB')
print(json.dumps(lm))
