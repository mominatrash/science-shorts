# ep30 scene 4 (~21 - 28 s): "فطلعت الجرايد بالسر: ياكل جزر… كثير / وانتشرت الإعلانات: كُل جزر… يقوّي النظر"
# Same London street by day. Shot A: a newspaper spins through the air into a newsboy's hands at a kiosk; push in
# until the headline + halftone photo read. Whip across the street. Shot B: a poster hoarding (our carrot poster),
# a greengrocer's stall piled with carrot crates, people walking with carrots, pigeons on the pavement.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy, bmesh
import mz, london
from mz import Person, toon, obj, cube, cyl, sphere, empty, emit_mat, mat, label, Vector, Matrix, ss, cr, lin

D = 7.5                                  # whisper: 23.80 - 31.30
T_LAND = 1.7                 # paper lands in the newsboy's hands
W0, W1 = 4.0, 4.5            # whip across the street
mz.reset(60, int(D * 60))
rng = np.random.default_rng(41)
HERE = os.path.dirname(os.path.abspath(__file__))
mz.world_gradient(horizon="#d9dfe6", zenith="#8fa8c2", ground="#9a958a", strength=1.0)
FOG = (30, 420, "#c5ccd4")
S = london.build(rng, FOG, day=True, sign_y=58.0)
XF, ROAD_W = S["XF"], S["ROAD_W"]
T = lambda n, c: toon(n, c, fog=FOG)


def tex_mat(name, path, rough_toon=True):
    """Image (UV) through the same toon + fog finish as the street."""
    m = bpy.data.materials.new(name); m.use_nodes = True; k = london.N(m)
    tc = k.n("ShaderNodeTexCoord"); img = k.n("ShaderNodeTexImage", image=bpy.data.images.load(os.path.join(HERE, path), check_existing=True), interpolation="Cubic")
    k.l(tc.outputs["UV"], img.inputs[0]); k.finish(img.outputs["Color"], fog=FOG)
    return m


def sheet(name, w, h, m, parent=None, bend=0.0, seg=12):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new()
    bmesh.ops.create_grid(bm, x_segments=seg, y_segments=seg, size=0.5, calc_uvs=True)
    for v in bm.verts:
        x, y = v.co.x * w, v.co.y * h; v.co = Vector((x, y, -bend * (x / (w / 2)) ** 2))
    return obj(name, bm, m, parent, smooth=True)


# ---------------------------------------------------------------- newsboy + kiosk (right pavement)
KX, KY = XF - 1.0, 41.5
kio = empty("kiosk", None, (XF - 0.9, 44.7, 0.3)); kio.rotation_euler = (0, 0, math.radians(90))
obj("k_body", cube((1.8, 1.1, 2.1), bevel=0.05), T("kiosk", "#2f5a45"), kio, loc=(0, 0, 1.05), outline=0.03)
obj("k_roof", cube((2.1, 1.5, 0.12), bevel=0.04), T("kroof", "#1f3d2f"), kio, loc=(0, 0.1, 2.2), outline=0.03)
aw = cube((2.0, 0.9, 0.06)); obj("k_awn", aw, S["AWN"][2], kio, loc=(0, 0.85, 1.95), rot=(math.radians(-25), 0, 0), outline=0.02, smooth=False)
NEWS = tex_mat("newsmat", "tex/newspaper.png")
for i in range(6):   # stacks of today's paper on the counter
    st = empty(f"stack{i}", kio, (-0.7 + i * 0.28, 0.65, 0.95 + 0.0))
    obj("pile", cube((0.24, 0.34, 0.12 + 0.03 * (i % 3))), T("paperpile", "#ddd3bd"), st, loc=(0, 0, 0.06), smooth=False)
    s_ = sheet("top", 0.24, 0.34, NEWS, st); s_.location = (0, 0, 0.13 + 0.03 * (i % 3) + 0.002)
board = empty("aboard", None, (XF - 2.4, 43.1, 0.3)); board.rotation_euler = (0, 0, math.radians(-75))
obj("ab_l", cube((0.7, 0.05, 1.0)), T("abwood", "#3a2e24"), board, loc=(0, 0.12, 0.5), rot=(math.radians(-12), 0, 0), outline=0.015)
obj("ab_r", cube((0.7, 0.05, 1.0)), T("abwood", "#3a2e24"), board, loc=(0, -0.12, 0.5), rot=(math.radians(12), 0, 0), outline=0.015)
lb = empty("ab_txt", board, (0, 0.24, 0.6)); lb.rotation_euler = (math.radians(-12), 0, 0)
obj("ab_paper", cube((0.6, 0.01, 0.8)), T("abpaper", "#ece4d0"), lb, smooth=False)
label("LATEST", lb, (0, 0.012, 0.25), (math.radians(90), 0, math.pi), 0.1, "#b53a2a")
label("CAT'S", lb, (0, 0.012, 0.05), (math.radians(90), 0, math.pi), 0.13, "#1c1a18")
label("EYES", lb, (0, 0.012, -0.12), (math.radians(90), 0, math.pi), 0.13, "#1c1a18")
label("CARROTS!", lb, (0, 0.012, -0.3), (math.radians(90), 0, math.pi), 0.09, "#1c1a18")
BOY = Person("newsboy", None, (KX, KY, 0.3), top="#7a6650", hat="cap", hat_col="#4a4038", scale=0.78, print="cream", belt="#3a2e24")
BOY.root.rotation_euler = (0, 0, math.radians(90))          # faces -X (toward the road / camera)
PAPER = sheet("paper", 0.56, 0.78, NEWS, None, bend=0.025)
PAPER.rotation_mode = "QUATERNION"

# ---------------------------------------------------------------- left side: hoarding with posters, greengrocer, people, pigeons
HX = -XF + 1.35
hd = empty("hoarding", None, (HX, 46.0, 0.3)); hd.rotation_euler = (0, 0, math.radians(-90))   # local +Y faces +X (the road)
obj("hd_board", cube((7.2, 0.12, 4.0), bevel=0.03), T("hdwood", "#5a4632"), hd, loc=(0, -0.05, 2.3), outline=0.03)
for q in (-3.4, -1.15, 1.15, 3.4): obj(f"hd_post{q}", cube((0.16, 0.16, 4.4)), T("hdpost", "#3e3024"), hd, loc=(q, -0.15, 1.9), outline=0.02, smooth=False)
POST = tex_mat("poster", "tex/poster_carrot.png"); DIG = tex_mat("posterdig", "tex/poster_dig.png")
p1 = sheet("poster_carrot", 2.3, 3.26, POST, hd); p1.location = (0.2, 0.02, 2.45); p1.rotation_euler = (math.radians(-90), math.pi, 0)
p2 = sheet("poster_dig", 1.35, 1.86, DIG, hd); p2.location = (-2.4, 0.02, 2.6); p2.rotation_euler = (math.radians(-90), math.pi, math.radians(2))
p3 = sheet("poster_carrot2", 1.2, 1.7, POST, hd); p3.location = (2.7, 0.02, 2.75); p3.rotation_euler = (math.radians(-90), math.pi, math.radians(-3))

M_CRATE = T("crate", "#8a6a44"); M_CAR = T("carrot", "#ff8a3d"); M_LEAF = T("leaf", "#3f8f3a"); M_CAB = T("cabbage", "#7aa35a"); M_POT = T("potato", "#a88a5e")
stall = empty("stall", None, (-XF + 1.1, 41.6, 0.3)); stall.rotation_euler = (0, 0, math.radians(-90))
obj("st_table", cube((3.4, 1.1, 0.08)), T("table", "#6a5038"), stall, loc=(0, 0.2, 0.8), outline=0.02)
for q in (-1.6, 1.6):
    for r_ in (-0.3, 0.7): obj(f"st_leg{q}{r_}", cube((0.07, 0.07, 0.8)), T("table", "#6a5038"), stall, loc=(q, r_, 0.4), smooth=False)
carrots_bm = bmesh.new(); leaves_bm = bmesh.new(); veg_bm = {"cab": bmesh.new(), "pot": bmesh.new()}
for ci, (cx, kind) in enumerate(((-1.15, "car"), (0.0, "car"), (1.15, "cab"))):
    obj(f"crate{ci}", cube((1.0, 0.75, 0.28), bevel=0.02), M_CRATE, stall, loc=(cx, 0.2, 0.98), rot=(math.radians(-14), 0, 0), outline=0.02)
    for n in range(46 if kind == "car" else 9):
        lx, ly = rng.uniform(-0.42, 0.42), rng.uniform(-0.3, 0.3); lz = 1.12 + rng.uniform(0, 0.12) + ly * -0.25
        if kind == "car":
            m_ = Matrix.Translation((cx + lx, 0.2 + ly, lz)) @ Matrix.Rotation(rng.uniform(-1.3, 1.3), 4, "Z") @ Matrix.Rotation(math.pi / 2 + rng.uniform(-0.3, 0.3), 4, "Y")
            bmesh.ops.create_cone(carrots_bm, cap_ends=True, segments=8, radius1=0.035, radius2=0.004, depth=0.24, matrix=m_ @ Matrix.Translation((0, 0, -0.06)))
            bmesh.ops.create_cone(leaves_bm, cap_ends=True, segments=5, radius1=0.012, radius2=0.002, depth=0.09, matrix=m_ @ Matrix.Translation((0, 0, 0.1)))
        else:
            bmesh.ops.create_uvsphere(veg_bm["cab"], u_segments=12, v_segments=8, radius=0.11, matrix=Matrix.Translation((cx + lx, 0.2 + ly, lz + 0.04)))
obj("carrots", carrots_bm, M_CAR, stall, outline=0.006, smooth=False)
obj("carrot_tops", leaves_bm, M_LEAF, stall, smooth=False)
obj("cabbages", veg_bm["cab"], M_CAB, stall, outline=0.01)
for n in range(14): bmesh.ops.create_icosphere(veg_bm["pot"], subdivisions=1, radius=0.05, matrix=Matrix.Translation((rng.uniform(-1.5, 1.5), rng.uniform(-0.2, 0.6), 0.88)) @ Matrix.Diagonal((1.3, 1, 0.8, 1)))
obj("potatoes", veg_bm["pot"], M_POT, stall, outline=0.008)
cb = empty("chalk", stall, (1.9, 0.1, 0.0)); cb.rotation_euler = (math.radians(-8), 0, 0)
obj("cb_board", cube((0.55, 0.04, 0.7)), T("chalkb", "#1e2420"), cb, loc=(0, 0, 0.75), outline=0.012)
label("CARROTS", cb, (0, 0.025, 0.85), (math.radians(90), 0, math.pi), 0.09, "#efe9dc")
label("2d / lb", cb, (0, 0.025, 0.66), (math.radians(90), 0, math.pi), 0.09, "#ffb35c")


def carrot(name, parent, loc, rot=(0, 0, 0), s=1.0):
    c = empty(name, parent, loc); c.rotation_euler = rot; c.scale = (s, s, s)
    obj(name + "_root", cyl(0.045, 0.3, 24, r2=0.004), M_CAR, c, loc=(0, 0, -0.15), rot=(math.pi, 0, 0), outline=0.006)
    for i in range(3): obj(f"{name}_leaf{i}", cyl(0.012, 0.16, 8, r2=0.002), M_LEAF, c, loc=(0.02 * (i - 1), 0, 0.07), rot=(0, math.radians(18 * (i - 1)), 0), outline=0.004)
    return c


GROCER = Person("grocer", None, (-XF + 0.9, 39.4, 0.3), top="#e9e4d8", hair="short", hair_col="#3a2a1e", belt="#5a4632", print="navy")
GROCER.root.rotation_euler = (0, 0, math.radians(-90))
MAN = Person("man", None, (-XF + 2.3, 44.0, 0.3), top="#5e6650", coat=True, hat="fedora", hat_col="#4a4038", belt="#3a3329")
WOMAN = Person("woman", None, (-XF + 2.0, 49.5, 0.3), top="#a8743a", coat=True, hair="bun", hair_col="#5a3420", brows="soft")
C_MAN = carrot("c_man", MAN.arms[1][2], (0, 0, 0.1), (math.radians(-20), 0, math.radians(15)))
basket = empty("basket", WOMAN.arms[0][2], (0, 0, -0.12))
obj("bk", cyl(0.17, 0.2, 20, r2=0.2), T("basket", "#9a7448"), basket, outline=0.008)
for n in range(6): carrot(f"bc{n}", basket, (rng.uniform(-0.08, 0.08), rng.uniform(-0.08, 0.08), 0.15), (rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5), 0), 0.7)
PIGEONS = []
for i in range(5):
    pg = empty(f"pigeon{i}", None, (rng.uniform(-ROAD_W / 2 - 2.6, -ROAD_W / 2 - 0.6), rng.uniform(40, 48), 0.3))
    obj("pg_body", sphere((0.09, 0.14, 0.08), 16, 8), T("pigeon", "#7d8590"), pg, loc=(0, 0, 0.1), outline=0.006)
    h_ = obj("pg_head", sphere(0.05, 12, 8), T("pigeonh", "#5d6670"), pg, loc=(0, 0.12, 0.17), outline=0.005)
    obj("pg_beak", cyl(0.012, 0.04, 6, r2=0.002), T("beak", "#c9a35a"), h_, loc=(0, 0.05, 0), rot=(math.radians(-90), 0, 0), smooth=False)
    pg.rotation_euler = (0, 0, rng.uniform(0, 6.28)); PIGEONS.append((pg, h_, rng.uniform(0, 6)))

# ---------------------------------------------------------------- lights + camera
mz.sun("sun", "#fff1dc", 3.4, (0.5, -0.4, 0.85), 3)
mz.sun("sky", "#cfdcf0", 0.9, (-0.6, 0.7, 0.6), 12)
FOCUS = empty("focus"); cam = mz.camera(lens=26, fstop=2.8, focus=FOCUS)
PAPER_HOLD = Vector((KX - 0.38, KY, 0.3 + 0.45))


def update(t):
    # paper flight: spins in from up the street, lands in the newsboy's hands
    k = ss(0.0, T_LAND, t)
    start = Vector((KX - 1.5, KY + 16, 4.2)); mid = Vector((KX - 2.6, KY + 5, 2.6))
    p = cr([start, mid, PAPER_HOLD + Vector((-0.5, 0.6, 0.3)), PAPER_HOLD], k)
    face = Vector((0, 0, 1)).rotation_difference(Vector((-1, 0, 0)))          # sheet normal -> facing -X (the camera)
    spin = (1 - k) * 4 * math.pi
    tumble = Euler((math.radians(50 * (1 - k)), 0, spin)).to_quaternion() if False else None
    q = face @ mz.Euler((0, 0, spin - math.radians(90))).to_quaternion() @ mz.Euler((math.radians(55 * (1 - k)), 0, 0)).to_quaternion()
    PAPER.location = p; PAPER.rotation_quaternion = q
    held = ss(T_LAND - 0.15, T_LAND + 0.1, t)
    if held > 0.5:   # hands grip the paper edges (body space: +Y forward)
        BOY.pose(hands=((-0.26, 0.4, 0.12), (0.26, 0.4, 0.12)), head=(-8, 0, 0))
    else:
        BOY.pose(arms=((0.2 + 0.75 * held, 0.25), (0.2 + 0.75 * held, 0.25)), head=(0, 0, 0))
    BOY.look(mouth="o" if held > 0.5 and t < W0 else "smile", brow=0.6 * held, az=0)
    # shot A camera: watch the paper arrive, then push in to read the headline
    ua = ss(T_LAND - 0.2, W0, t)
    pa = Vector((KX - 3.4, KY - 2.6, 1.45)).lerp(Vector((KX - 1.6, KY - 0.1, 1.12)), ua)
    la = p.lerp(PAPER_HOLD + Vector((0.3, 0, 0.3)), ss(0.6, T_LAND + 0.2, t))
    # shot B: across the street, dolly toward the hoarding; ends framing the carrot poster
    ub = ss(W0, D, t)
    pb = Vector((-0.2, 37.5, 1.7)).lerp(Vector((-3.2, 43.4, 1.95)), 0.35 * ub + 0.65 * ss(W1, D, t))
    lb = Vector((-XF + 1.4, 44.8, 2.0)).lerp(Vector((-XF + 1.4, 46.2, 2.3)), ub)
    kw = ss(W0, W1, t)
    mz.aim(cam, pa.lerp(pb, kw), la.lerp(lb, kw), dutch=1.5 * math.sin(t * 0.8) - 24 * math.sin(math.pi * kw))
    FOCUS.location = la.lerp(lb, kw); cam.data.lens = 26 + 4 * ua * (1 - kw)
    # people
    MAN.root.location = (-XF + 2.3, 43.0 + 0.55 * t, 0.3); MAN.pose(arms=((0.0, 0.1), (0.75 + 0.15 * math.sin(t * 3), 0.0)), step=math.sin(t * 5.2))
    MAN.look(mouth="smile" if (t * 1.3) % 2 < 1.2 else "o", brow=0.3)
    WOMAN.root.location = (-XF + 2.0, 50.0 - 0.45 * t, 0.3); WOMAN.root.rotation_euler = (0, 0, math.radians(180))
    WOMAN.pose(arms=((0.35, 0.25), (0.05, 0.1)), step=math.sin(t * 4.6 + 1)); WOMAN.look(mouth="smile", az=-10)
    GROCER.pose(arms=((0.5 + 0.2 * math.sin(t * 2), 0.2), (0.1, 0.1))); GROCER.look(mouth="smile", brow=0.4)
    for pg, h_, ph in PIGEONS:
        peck = max(0.0, math.sin(t * 3.5 + ph)) ** 6
        h_.location = (0, 0.12 + 0.05 * peck, 0.17 - 0.12 * peck)
    S["BUS"].location = (2.2, 60 - 4.0 * t, 0); S["BUS"].rotation_euler = (0, 0, math.pi)


mz.render_cli(update, "1,40,84,130,180,215,260,330,419", motion_blur=0.5)
