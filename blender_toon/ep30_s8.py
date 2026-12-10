# ep30 scene 8 (64.44 - end): "كذبة حرب عمرها أكثر من 80 سنة… / ومن وقتها لليوم الناس يقولون: كُل جزر… يقوّي النظر"
# A wall calendar flips from 1940 to 2026; pull back into a modern kitchen: a mother sets a plate of carrot sticks in
# front of her son (Mizwala shirt), who frowns at it; push in to the fridge where the same 1940 poster still hangs.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy, bmesh
import mz, london, props
from mz import Person, toon, obj, cube, cyl, sphere, empty, emit_mat, mat, label, Vector, Matrix, ss, cr, lin

D = 7.8                                    # whisper: 64.44 - 71.7 (+ tail)
T_FLIP = (0.15, 2.4)                       # calendar 1940 -> 2026 ("80" at 66.40 = 1.96)
T_PULL = 2.6                               # "ومن وقتها لليوم" 67.36
T_PLATE = 3.4; T_FRIDGE = 5.0              # "كُل جزر" 69.68 = 5.24
mz.reset(60, int(D * 60))
rng = np.random.default_rng(88)
HERE = os.path.dirname(os.path.abspath(__file__))
mz.world_gradient(horizon="#cfe0ee", zenith="#8fb3d6", ground="#a0937e")
FOG = (40, 400, "#d9e2ea")
T = lambda n, c, **k: toon(n, c, fog=FOG, **k)


def tex_mat(name, path):
    m = bpy.data.materials.new(name); m.use_nodes = True; k = london.N(m)
    tc = k.n("ShaderNodeTexCoord"); img = k.n("ShaderNodeTexImage", image=bpy.data.images.load(os.path.join(HERE, path), check_existing=True), interpolation="Cubic")
    k.l(tc.outputs["UV"], img.inputs[0]); k.finish(img.outputs["Color"], fog=FOG)
    return m


def sheet(name, w, h, m, parent=None, seg=8):
    bm = bmesh.new(); bm.loops.layers.uv.new()
    bmesh.ops.create_grid(bm, x_segments=seg, y_segments=seg, size=0.5, calc_uvs=True)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * h, 0))
    return obj(name, bm, m, parent, smooth=False)


# ---------------------------------------------------------------- kitchen shell (room is x -3..3, y 0..5, back wall at y=5)
obj("floor", cube((8, 8, 0.1)), T("floor", "#9b7350", panels=(1.6, "#7d5c40")), None, loc=(0, 2.5, -0.05), smooth=False)
obj("back_wall", cube((8, 0.1, 3.2)), T("wall", "#efe6d6"), None, loc=(0, 5.05, 1.6), smooth=False)
obj("left_wall", cube((0.1, 8, 3.2)), T("wall2", "#e6dccb"), None, loc=(-3.05, 2.5, 1.6), smooth=False)
tiles = bpy.data.materials.new("tiles"); tiles.use_nodes = True; k = london.N(tiles)
geo = k.n("ShaderNodeNewGeometry"); P = k.n("ShaderNodeSeparateXYZ"); k.l(geo.outputs["Position"], P.inputs[0])
br = k.n("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 1.0; br.inputs["Mortar Size"].default_value = 0.012; br.inputs["Brick Width"].default_value = 0.3; br.inputs["Row Height"].default_value = 0.15
br.inputs["Color1"].default_value = lin("#cfe3df"); br.inputs["Color2"].default_value = lin("#c3dbd6"); br.inputs["Mortar"].default_value = lin("#eef2f0")
cb = k.n("ShaderNodeCombineXYZ"); k.l(P.outputs[0], cb.inputs[0]); k.l(P.outputs[2], cb.inputs[1]); k.l(cb.outputs[0], br.inputs["Vector"]); k.finish(br.outputs["Color"], fog=FOG)
obj("splash", cube((4.2, 0.05, 0.75)), tiles, None, loc=(0.6, 4.99, 1.32), smooth=False)
# counter + cabinets along the back wall
M_CAB = T("cabinet", "#e8e1d2"); M_WOOD = T("wood", "#b98a5a"); M_HANDLE = T("handle", "#8a8f96")
obj("counter_base", cube((4.2, 0.65, 0.9), bevel=0.02), M_CAB, None, loc=(0.6, 4.65, 0.45), outline=0.012)
obj("counter_top", cube((4.3, 0.7, 0.05), bevel=0.01), M_WOOD, None, loc=(0.6, 4.63, 0.93), outline=0.008)
for i in range(6):
    x = -1.25 + i * 0.7
    obj(f"door{i}", cube((0.64, 0.02, 0.78), bevel=0.01), M_CAB, None, loc=(x, 4.31, 0.45), outline=0.006)
    obj(f"handle{i}", cube((0.02, 0.03, 0.18)), M_HANDLE, None, loc=(x + 0.24, 4.29, 0.6), smooth=False)
    obj(f"upper{i}", cube((0.64, 0.35, 0.7), bevel=0.01), M_CAB, None, loc=(x, 4.85, 2.35), outline=0.008)
obj("kettle", cyl(0.12, 0.25, 24, r2=0.09), T("kettle", "#c8643a"), None, loc=(1.4, 4.6, 1.08), outline=0.008)
for i, (x, c) in enumerate(((-0.6, "#5ad1ff"), (-0.42, "#ff8a3d"), (-0.25, "#e6dfcf"))):
    obj(f"jar{i}", cyl(0.07, 0.22, 20), mat(f"jar{i}", "#dfe9ee", rough=0.1, alpha=0.4), None, loc=(x, 4.75, 1.06))
    obj(f"jarlid{i}", cyl(0.075, 0.03, 20), T(f"jarlid{i}", c), None, loc=(x, 4.75, 1.18))
plant = empty("plant", None, (2.35, 4.7, 0.96))
obj("pot", cyl(0.12, 0.2, 20, r2=0.09), T("pot", "#b8613e"), plant, loc=(0, 0, 0.1), outline=0.008)
for i in range(9): obj(f"pl{i}", sphere((0.05, 0.12, 0.01), 10, 6), T("plantleaf", "#4f9a3e"), plant, loc=(0, 0, 0.3), rot=(rng.uniform(-0.8, 0.8), rng.uniform(-0.8, 0.8), rng.uniform(0, 6)), outline=0.004)
# window over the counter (daylight)
obj("window_frame", cube((1.3, 0.12, 1.0), bevel=0.02), T("winframe", "#f4f1ea"), None, loc=(0.6, 5.0, 1.95), outline=0.01)
obj("window_glass", cube((1.15, 0.13, 0.85)), emit_mat("sky_window", "#cfe6ff", 1.4), None, loc=(0.6, 5.0, 1.95), smooth=False)
obj("window_bar", cube((0.04, 0.14, 0.85)), T("winframe", "#f4f1ea"), None, loc=(0.6, 5.0, 1.95), smooth=False)
# fridge with the 1940 poster on it
FR = empty("fridge", None, (2.55, 4.4, 0))
obj("fr_body", cube((0.85, 0.75, 1.95), bevel=0.06), T("fridge", "#eef0ef"), FR, loc=(0, 0, 0.98), outline=0.012)
obj("fr_split", cube((0.86, 0.01, 0.02)), T("frsplit", "#c9ccd1"), FR, loc=(0, -0.38, 0.98), smooth=False)
obj("fr_handle", cube((0.03, 0.04, 0.45)), M_HANDLE, FR, loc=(-0.33, -0.4, 1.55), smooth=False)
POSTER = tex_mat("poster_fridge", "tex/poster_carrot.png")
pst = sheet("fr_poster", 0.42, 0.595, POSTER, FR); pst.location = (0.05, -0.385, 1.35); pst.rotation_euler = (math.radians(90), 0, math.radians(2))
for i, (x, z, c) in enumerate(((-0.12, 1.63, "#ff8a3d"), (0.22, 1.63, "#5ad1ff"))):
    obj(f"magnet{i}", cyl(0.025, 0.02, 16), T(f"magnet{i}", c), FR, loc=(x, -0.395, z), rot=(math.radians(90), 0, 0))
draw = sheet("fr_drawing", 0.22, 0.17, T("drawing", "#f6f2e8"), FR); draw.location = (0.1, -0.386, 0.85); draw.rotation_euler = (math.radians(90), 0, math.radians(-4))
label("mizwala.ar", FR, (0.1, -0.39, 0.82), (math.radians(90), 0, 0), 0.03, "#5a6a80")

# ---------------------------------------------------------------- wall calendar (left wall) flipping 1940 -> 2026
CAL = empty("calendar", None, (-3.0, 2.2, 1.75)); CAL.rotation_euler = (0, 0, math.radians(90))    # local -Y faces +X (into the room)
obj("cal_back", cube((0.5, 0.02, 0.7)), T("calback", "#3a3f48"), CAL, loc=(0, 0.02, 0), outline=0.006)
YEARS = [1940, 1944, 1949, 1955, 1961, 1968, 1974, 1981, 1987, 1993, 1999, 2004, 2009, 2014, 2018, 2022, 2026]
PAGES = []
for i, y in enumerate(YEARS):
    pg = empty(f"page{i}", CAL, (0, -0.012 - 0.006 * (len(YEARS) - i), 0.33))      # hinge at the top edge
    paper = sheet(f"pp{i}", 0.46, 0.62, T(f"pagep{i}", "#f3ede0" if y < 2026 else "#ffffff"), pg); paper.location = (0, 0, -0.32); paper.rotation_euler = (math.radians(90), 0, 0)
    label(str(y), pg, (0, -0.0012, -0.15), (math.radians(90), 0, 0), 0.13, "#c4402a" if y in (1940, 2026) else "#2a2f38")
    for r_ in range(4):
        for c_ in range(6): obj(f"d{i}{r_}{c_}", cube((0.05, 0.0008, 0.035)), T("calgrid", "#c9c2b0"), pg, loc=(-0.15 + c_ * 0.06, -0.0008, -0.35 - r_ * 0.055), smooth=False)
    PAGES.append(pg)

# ---------------------------------------------------------------- table, plate of carrot sticks, mother + son
obj("table_top", cube((1.4, 0.9, 0.05), bevel=0.01), M_WOOD, None, loc=(0.3, 2.3, 0.75), outline=0.01)
for sx in (-0.62, 0.62):
    for sy in (-0.38, 0.38): obj(f"tleg{sx}{sy}", cube((0.05, 0.05, 0.75)), M_WOOD, None, loc=(0.3 + sx, 2.3 + sy, 0.37), smooth=False)
PLATE = empty("plate")
obj("plate_d", cyl(0.17, 0.02, 40, r2=0.15), T("plate", "#f6f4ef"), PLATE, outline=0.004)
for i in range(9):
    a = 2 * math.pi * i / 9
    st_ = mz.capsule((0, 0, 0), (0.14, 0, 0), 0.012, f"stick{i}", T("carrot_skin", "#f07a2e"), PLATE)
    st_.location = (0.02 * math.cos(a), 0.02 * math.sin(a), 0.03); st_.rotation_mode = "XYZ"; st_.rotation_euler = (0, math.radians(86), a)
MOM = Person("mother", None, (1.25, 2.45, 0), top="#6f8f7a", hair="long", hair_col="#4a2c1a", brows="soft")
MOM.root.rotation_euler = (0, 0, math.radians(80))
KID = Person("kid", None, (0.2, 2.95, 0), top="#e9e4d8", hair="short", hair_col="#1e1611", scale=0.72, print="navy", print_scale=1.15)
KID.root.rotation_euler = (0, 0, math.radians(180))

# ---------------------------------------------------------------- lights + camera
mz.sun("sun", "#fff0d8", 3.0, (0.3, 1.0, 0.7), 3)
mz.sun("fill", "#dce8f5", 1.0, (-0.8, -0.6, 0.5), 15)
wl = mz.link(bpy.data.objects.new("winlight", bpy.data.lights.new("winlight", "AREA")))
wl.data.energy = 120; wl.data.size = 1.2; wl.data.color = lin("#fff2dc")[:3]; wl.location = (0.6, 4.6, 1.95); wl.rotation_euler = (math.radians(90), 0, 0)
FOCUS = empty("focus"); cam = mz.camera(lens=30, fstop=2.8, focus=FOCUS)
CALP = Vector((-3.0, 2.2, 1.75)); POSTP = Vector((2.6, 4.0, 1.35))


def update(t):
    # calendar: pages flip up one by one, accelerating, ending on 2026
    n = len(PAGES) - 1
    for i, pg in enumerate(PAGES[:-1]):
        t0 = T_FLIP[0] + (T_FLIP[1] - T_FLIP[0]) * (i / n) ** 0.8
        k = ss(t0, t0 + 0.16, t); pg.rotation_euler = (math.radians(-175 * k), 0, 0)
    # camera: on the calendar -> pull back to the kitchen (mother + son) -> push in to the fridge poster
    if t < T_PULL:
        u = ss(0, T_PULL, t) * 0.6 + 0.4 * t / T_PULL
        p = CALP + Vector((1.25 - 0.25 * u, -0.1, 0.05)); l = CALP + Vector((0, 0, -0.02)); f = CALP; lens = 30
    elif t < T_FRIDGE:
        u = ss(T_PULL, T_FRIDGE - 0.3, t)
        p = cr([CALP + Vector((1.0, -0.1, 0.05)), Vector((-1.4, 0.1, 1.55)), Vector((-0.3, -0.4, 1.4))], u)
        l = CALP.lerp(Vector((0.5, 2.3, 1.0)), ss(0.0, 0.6, u)); f = Vector((0.4, 2.3, 0.95)); lens = 30 - 6 * u
    else:
        u = ss(T_FRIDGE, D - 0.6, t)
        p = Vector((-0.3, -0.4, 1.4)).lerp(POSTP + Vector((-0.1, -1.5, 0.08)), u); l = Vector((0.5, 2.3, 1.0)).lerp(POSTP, ss(0, 0.7, u)); f = l; lens = 24 + 8 * u
    mz.aim(cam, p, l, dutch=1.5 * math.sin(t * 0.8)); FOCUS.location = f; cam.data.lens = lens
    # mother brings the plate, sets it in front of the son; he frowns at it
    k = ss(T_PLATE - 0.6, T_PLATE + 0.3, t)
    hand = Vector((1.0, 2.4, 0.95)).lerp(Vector((0.22, 2.5, 0.78)), k)
    PLATE.location = hand if k < 1 else Vector((0.22, 2.5, 0.78))
    MOM.pose(arms=((0.3, 0.1), (0.75 - 0.3 * k, 0.1 + 0.2 * k)), lean=6 * k, head=(-6 * k, 0, 0))
    MOM.look(mouth="smile", az=-8, brow=0.3 + 0.3 * ss(T_FRIDGE, T_FRIDGE + 0.4, t))
    look_plate = ss(T_PLATE, T_PLATE + 0.4, t)
    KID.look(az=4 * look_plate, el=-12 * look_plate, brow=-0.9 * look_plate, mouth="line")
    KID.pose(arms=((0.1, 0.25 * look_plate), (0.1, 0.25 * look_plate)), head=(-10 * look_plate, 0, 0))


mz.render_cli(update, "1,60,120,150,190,240,300,360,420,467", motion_blur=0.4)
