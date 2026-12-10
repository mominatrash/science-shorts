# ep30 scene 7 (50.44 - 64.44 s): the science, in a navy Mizwala studio.
#  "طيب… الجزر ما له أي علاقة بالنظر؟"        (0.0-2.84)  a big carrot turning in the dark, camera circling
#  "فيه فيتامين A…"                            (2.84-4.04) it splits open: glowing orange "A" particles burst out
#  "وعينك تحتاجه عشان تشوف بالضو الخفيف"      (4.04-6.6)  they stream into a big eye; inside, rod cells light up in dim light
#  "واللي ناقصه… يصير عنده عمى ليلي"          (6.6-9.0)   the rods go dark: photons arrive, nothing lights
#  "بس إذا جسمك ماخذ كفايته… الجزر الزيادة…"  (9.0-14.0)  a vitamin-A tank fills to ENOUGH; more carrots only overflow; rods stay the same
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy, bmesh
import mz
from mz import toon, obj, cube, cyl, sphere, empty, emit_mat, mat, label, Vector, Matrix, ss, cr, lin

D = 14.0
T_SPLIT = 2.9; T_EYE = 4.0; T_DARK = 6.6; T_TANK = 9.0; T_OVER = 11.6
mz.reset(60, int(D * 60))
rng = np.random.default_rng(77)
mz.world_gradient(horizon="#26364f", zenith="#0a0f18", ground="#151f30")
T = lambda n, c: toon(n, c)
obj("floor", cyl(30, 0.2, 128), T("floor", "#151f30"), None, loc=(0, 0, -3.1), outline=0.02)
mz.sun("key", "#fff1e0", 2.6, (0.7, -1.0, 1.2), 4); mz.sun("rim", "#5ad1ff", 1.2, (-1.0, 1.0, 0.5), 3)

# ---------------------------------------------------------------- the carrot (two halves that split)
import props
CAR = empty("carrot", None, (0, 0, -1.6))
HALVES = []
for s in (-1, 1):
    h = empty(f"half{s}", CAR)
    props.carrot(f"carhalf{s}", h, (0, 0, 0), L=2.8, R=0.6, seed=5, half=s, leaves=(s < 0))
    HALVES.append((h, s))

# vitamin A particles (some carry an "A")
M_VA = emit_mat("vitA", "#ff6a10", 1.25)
PARTS = []
for i in range(60):
    o = obj(f"va{i}", sphere(rng.uniform(0.05, 0.11), 16, 8), M_VA, None)
    if i % 6 == 0: label("A", o, (0, -0.12, 0), (math.radians(90), 0, 0), 0.12, "#fff3e0")
    PARTS.append((o, Vector((rng.normal(0, 0.25), rng.normal(0, 0.25), rng.uniform(-2.0, -0.2))), rng.uniform(0, 1), rng.uniform(0, 6.28)))

# ---------------------------------------------------------------- the eye (big), with a retina "wall" of rod cells inside
EYE = empty("eye", None, (0, 14, 0.2))
eb = sphere(3.0, 128, 64); bmesh.ops.delete(eb, geom=[f for f in eb.faces if f.calc_center_median().y < -2.945], context="FACES")  # pupil hole (r~0.55)
obj("eyeball", eb, T("sclera", "#f2f0ea"), EYE, outline=0.03)
iris = mz.torus(0.98, 0.42, 96, 16); obj("iris", iris, T("iris", "#3f88b8"), EYE, loc=(0, -2.975, 0), rot=(math.radians(90), 0, 0), outline=0.01).scale = (1, 1, 0.22)
for k in range(24):
    a = 2 * math.pi * k / 24
    obj(f"iris_l{k}", cube((0.03, 0.02, 0.5)), T("irisl", "#2a6a93"), EYE, loc=(math.cos(a) * 0.95, -2.86, math.sin(a) * 0.95), rot=(0, -a + math.pi / 2, 0), smooth=False)
obj("inside", sphere(2.9, 48, 24), T("insideeye", "#2a1418"), EYE)                       # dark interior
obj("pupil_rim", mz.torus(0.56, 0.05, 64, 10), T("pupilrim", "#0b0b0d"), EYE, loc=(0, -2.95, 0), rot=(math.radians(90), 0, 0))
RODS = []; M_ROD_OFF = T("rodoff", "#5b5f6a")
rod_mats = []
for gi in range(5):
    m = emit_mat(f"rodglow{gi}", "#5ad1ff", 0.0); rod_mats.append(m.node_tree.nodes["Emission"])
for ix in range(-6, 7):
    for iz in range(-6, 7):
        x, z = ix * 0.32 + 0.16 * (iz % 2), iz * 0.32
        if x * x + z * z > 2.1 ** 2: continue
        y = 2.55 - 0.08 * (x * x + z * z) / 4.4
        r = empty(f"rod{ix}{iz}", EYE, (x, y, z)); r.rotation_euler = (math.radians(-90), 0, 0)
        obj("rbody", cyl(0.1, 0.55, 12, r2=0.09), M_ROD_OFF, r, loc=(0, 0, 0.27), outline=0.008)
        gi = int(rng.integers(5)); obj("rtip", sphere(0.1, 12, 8), bpy.data.materials[f"rodglow{gi}"], r, loc=(0, 0, 0.0))
        RODS.append(r)
PHOTONS = [obj(f"ph{i}", sphere(0.05, 10, 6), emit_mat("photon", "#ffffff", 3.0), EYE) for i in range(26)]
PH0 = [(Vector((rng.uniform(-1.6, 1.6), -3.6, rng.uniform(-1.6, 1.6))), rng.uniform(0, 1)) for _ in PHOTONS]

# ---------------------------------------------------------------- the "vitamin A" tank next to the eye: fills to ENOUGH, then overflows
TK = empty("tank", None, (4.4, 14.0, -1.0))
glass = cyl(0.75, 3.0, 48); bmesh.ops.delete(glass, geom=[f for f in glass.faces if f.normal.z > 0.9], context="FACES")
obj("tank_glass", glass, mat("tankglass", "#cfe6ff", rough=0.08, alpha=0.18, spec=0.5), TK, loc=(0, 0, 1.5))
obj("tank_rim", mz.torus(0.76, 0.05, 48, 8), T("tankrim", "#c9ccd1"), TK, loc=(0, 0, 3.0))
obj("tank_base", cyl(0.85, 0.2, 48), T("tankbase", "#2e353e"), TK, loc=(0, 0, -0.1), outline=0.015)
LIQ = obj("liquid", cyl(0.72, 1.0, 48), mat("liq", "#ff8a3d", rough=0.2, emit="#ff8a3d", es=0.6, alpha=0.85), TK, loc=(0, 0, 0.0))
LIQ.data.transform(Matrix.Translation((0, 0, 0.5)))
obj("enough_line", mz.torus(0.77, 0.025, 48, 6), emit_mat("enough", "#5ad1ff", 3.0), TK, loc=(0, 0, 2.6))
lab = empty("tank_lab", TK, (0, -0.8, 2.6)); label("ENOUGH", lab, (0, 0, 0.18), (math.radians(90), 0, 0), 0.2, "#5ad1ff")
label("vitamin A", TK, (0, -0.8, -0.45), (math.radians(90), 0, 0), 0.24, "#ffb35c")
SPILL = [obj(f"spill{i}", sphere(0.07, 10, 6), mat("liq2", "#ff8a3d", rough=0.2, emit="#ff8a3d", es=0.6), TK) for i in range(36)]
SP0 = [(rng.uniform(0, 2 * math.pi), rng.uniform(0, 1), rng.uniform(0.6, 1.2)) for _ in SPILL]
FALL = []
for i in range(7):   # extra carrots tumbling in
    c = empty(f"fallc{i}", TK); c.scale = (0.35, 0.35, 0.35)
    obj("fc", cyl(0.55, 2.4, 20, r2=0.04), T("carrot", "#ff8a3d"), c, loc=(0, 0, -1.2), outline=0.02)
    obj("fl", cyl(0.07, 0.9, 6, r2=0.01), T("leaf", "#3f8f3a"), c, loc=(0, 0, 0.45))
    FALL.append((c, T_TANK + 0.25 * i + (1.4 if i > 3 else 0), rng.uniform(-0.3, 0.3), rng.uniform(0, 6)))

FOCUS = empty("focus"); cam = mz.camera(lens=30, fstop=4.0, focus=FOCUS)


def update(t):
    # camera
    if t < T_EYE:
        a = math.radians(-20 + 40 * t / T_EYE)
        p = Vector((6.5 * math.sin(a), -6.5 * math.cos(a), 0.6 + 0.3 * math.sin(t))); l = Vector((0, 0, -0.2)); f = l
        if t > T_SPLIT: p = p.lerp(Vector((0.8, -3.6, 0.0)), ss(T_SPLIT, T_EYE, t))
    elif t < T_TANK:   # follow the stream into the pupil, then sit facing the retina
        u = ss(T_EYE, T_EYE + 2.0, t)
        p = cr([Vector((0.8, -3.6, 0.0)), Vector((0.5, 6.0, 0.4)), Vector((0, 10.2, 0.25)), Vector((0, 12.2, 0.2))], u)
        l = Vector((0, 14, 0.2)).lerp(Vector((0, 16.6, 0.2)), ss(0.5, 1, u)); f = Vector((0, 16.5, 0.2))
    else:              # back out: eye on the left, tank on the right
        u = ss(T_TANK, T_TANK + 1.4, t)
        p = Vector((0, 12.2, 0.2)).lerp(Vector((1.9, -1.2, 1.6)), u); l = Vector((0, 16.6, 0.2)).lerp(Vector((2.1, 14, 0.4)), u)
        f = Vector((2.2, 14, 0.4))
    mz.aim(cam, p, l, dutch=2 * math.sin(t * 0.7)); FOCUS.location = f
    cam.data.lens = 30 if t < T_EYE else (22 if t < T_TANK else 26)
    # carrot turns, then splits open
    CAR.rotation_euler = (math.radians(6 * math.sin(t)), 0, 0.6 + t * 0.7)
    sp = ss(T_SPLIT, T_SPLIT + 0.45, t)
    for h, s in HALVES:
        h.location = (s * 0.9 * sp, 0, 0); h.rotation_euler = (0, s * math.radians(18) * sp, 0)
    CAR.hide_render = bool(t > T_EYE + 1.2)
    for o in CAR.children_recursive: o.hide_render = bool(t > T_EYE + 1.2)
    # particles: burst out, then stream into the pupil
    for o, p0, ph, w in PARTS:
        b = ss(T_SPLIT + 0.1, T_SPLIT + 0.7, t); st = ss(T_EYE - 0.2, T_EYE + 1.6 + 0.4 * ph, t)
        burst = (p0 + Vector((0, 0, 1.6))) * (1 + 2.2 * b) + Vector((0, 0, -1.6)) + Vector((math.sin(t * 2 + w) * 0.4 * b, 0, math.cos(t * 1.7 + w) * 0.3 * b))
        tgt = Vector((0.2 * math.sin(w), 14 - 3.4, 0.2 + 0.2 * math.cos(w)))
        o.location = cr([burst, burst.lerp(tgt, 0.5) + Vector((0, 0, 1.0)), tgt], st)
        o.hide_render = bool(b <= 0.0 or st >= 0.99)
        for ch in o.children: ch.hide_render = o.hide_render
    # rods: light up with vitamin A + dim light; go dark when it's missing; stay the same with extra
    lit = ss(T_EYE + 1.2, T_EYE + 2.2, t) * (1 - ss(T_DARK + 0.3, T_DARK + 1.3, t)) + ss(T_TANK + 0.6, T_TANK + 1.6, t)
    for gi, n in enumerate(rod_mats): n.inputs[1].default_value = 2.6 * lit * (0.75 + 0.25 * math.sin(t * 3 + gi))
    for o, (p0, ph) in zip(PHOTONS, PH0):
        a = ((t * 0.55 + ph) % 1.0); o.location = p0.lerp(Vector((p0.x * 0.4, 2.3, p0.z * 0.4)), a)
        o.hide_render = bool(t < T_EYE + 1.0)
    # tank: fills to ENOUGH, then extra carrots only make it overflow
    fill = 0.4 + 2.2 * ss(T_TANK + 0.2, T_OVER - 0.3, t)
    LIQ.scale = (1, 1, fill); TK.hide_render = False
    for c, t0, dx, w in FALL:
        a = ss(t0, t0 + 0.6, t); c.location = (dx, 0, 5.5 - 4.2 * a); c.rotation_euler = (w + t * 3, 0.4, 0); c.hide_render = bool(a <= 0 or a >= 1)
        for ch in c.children: ch.hide_render = c.hide_render
    over = ss(T_OVER, T_OVER + 0.4, t)
    for o, (ang, ph, sp_) in zip(SPILL, SP0):
        a = ((t * sp_ + ph) % 1.0)
        o.location = (math.cos(ang) * (0.78 + 0.25 * a), math.sin(ang) * (0.78 + 0.25 * a), 3.0 - 3.0 * a * a)
        o.hide_render = bool(over < 0.5)


mz.render_cli(update, "1,120,190,230,300,370,450,540,620,700,800,839", motion_blur=0.4)
