# ep30 scene 5 (31.30 - 46.54 s): the radar reveal.
#  "بس اللي ما قالوه… إن كانينغهام ما كان يطير لحاله"         A: from the pilot, track back along the fuselage to the second dome
#  "وراه قاعد زميله… وقدّامه جهاز سرّي"                        B: the fuselage side opens (cutaway, cyan edge): operator + radar set
#  "يطلّع موجات… تضرب بطيارات العدو وترجع"                     C: wide: cyan pulses leave the nose aerial, hit the bomber, echo returns
#  "وتبان على شاشة… قبل لا تشوفها أي عين"                      D: close on the screen: the blip grows; whip to the pilot's view: black
#  "وهذا هو… الرادار"                                           E: pull back from the set: operator, glowing screens, cable to the nose
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy, bmesh
import mz, planes
from mz import Person, toon, obj, cube, cyl, sphere, empty, emit_mat, mat, label, Vector, Matrix, ss, cr, lin

D = 19.14                                              # whisper: 31.30 - 50.44 (radar reveal + "carrots were the cover")
TF = 15.24                                             # "والجزر؟" 46.54
T_CLOSE = (15.5, 16.6)                                 # "والجزر؟ كان غطا": the side closes over the radar again
TA, TB, TC, TD, TE = 0.0, 3.7, 6.6, 10.0, 13.3       # shot starts (local), from whisper
T_CUT = (3.9, 4.9)                                     # cutaway opens
T_SET = 5.7                                            # "جهاز سري": screens light up
PULSES = (6.8, 7.35, 7.9)                              # outgoing pulses
T_HIT = 8.45; T_ECHO = 9.55                            # echo leaves the bomber / reaches the aerial
T_BLIP = 10.15
V = 55.0
mz.reset(60, int(D * 60))
rng = np.random.default_rng(55)
mz.world_gradient(horizon="#1f2d45", zenith="#070a12", ground="#0b111c")
FOG = (60, 900, "#1a263d")

F = planes.beaufighter("bf", FOG)
PIL = Person("pilot", F["body"], F["pilot_seat"], top="#6b4429", hat="helmet", hat_col="#7d4c2c", scarf="#ff8a3d", print="cream")
OP = Person("radar_op", F["body"], F["op_seat"], top="#2f3d5c", hair="short", hair_col="#2a1d14", glasses=True, headphones="#3b4148", print="cream")
B1 = planes.bomber("b1", FOG)

# ---------------------------------------------------------------- cutaway on the fuselage skin (left side), cyan cut edge
fus = bpy.data.objects["bf_fus"]; cutm = fus.data.materials[0].copy(); fus.data.materials[0] = cutm
cutm.surface_render_method = "DITHERED"
nt = cutm.node_tree; out = nt.nodes["Material Output"]; src = out.inputs[0].links[0].from_socket
def nn(t, **kw):
    x = nt.nodes.new(t)
    for k, v in kw.items(): setattr(x, k, v)
    return x
tc = nn("ShaderNodeTexCoord"); sp = nn("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sp.inputs[0])
Y0 = nn("ShaderNodeValue"); Y1 = nn("ShaderNodeValue"); Y0.outputs[0].default_value = -1.0; Y1.outputs[0].default_value = -1.0
def mth(op, a, b):
    x = nn("ShaderNodeMath", operation=op)
    for i, v in enumerate((a, b)):
        if hasattr(v, "is_output"): nt.links.new(v, x.inputs[i])
        else: x.inputs[i].default_value = v
    return x.outputs[0]
def inside(margin):
    a = mth("GREATER_THAN", sp.outputs[1], mth("ADD", Y0.outputs[0], margin))
    b = mth("LESS_THAN", sp.outputs[1], mth("SUBTRACT", Y1.outputs[0], margin))
    c = mth("LESS_THAN", sp.outputs[0], -0.05 + margin * 2)
    d = mth("GREATER_THAN", sp.outputs[2], -0.62 + margin)
    return mth("MULTIPLY", mth("MULTIPLY", a, b), mth("MULTIPLY", c, d))
hole = inside(0.0); outer = inside(-0.05)
band = mth("SUBTRACT", outer, hole)
cy = nn("ShaderNodeEmission"); cy.inputs[0].default_value = lin("#5ad1ff"); cy.inputs[1].default_value = 3.0
m1 = nn("ShaderNodeMixShader"); nt.links.new(band, m1.inputs[0]); nt.links.new(src, m1.inputs[1]); nt.links.new(cy.outputs[0], m1.inputs[2])
tr = nn("ShaderNodeBsdfTransparent"); m2 = nn("ShaderNodeMixShader"); nt.links.new(hole, m2.inputs[0]); nt.links.new(m1.outputs[0], m2.inputs[1]); nt.links.new(tr.outputs[0], m2.inputs[2])
nt.links.new(m2.outputs[0], out.inputs[0])

# the operator's cockpit tub has an opaque left wall: drop it so the cut shows him; the codes on the skin go too
bpy.data.objects["bf_tub1"].hide_render = True
MZLAB = bpy.data.objects["MZ_print"]
# interior behind the cut: dark well with frames (ribs), stringers and cables
M_IN = toon("interior", "#1d2228", fog=FOG); M_RIB = toon("rib", "#2e353e", fog=FOG); M_SET = toon("radarset", "#4b5b4e", fog=FOG)
M_KNOB = toon("knob", "#15171a", fog=FOG); M_CAB = toon("cable", "#101215", fog=FOG)
well = cube((1.3, 2.9, 1.15)); bmesh.ops.delete(well, geom=[f for f in well.faces if f.normal.z > 0.5 or f.normal.x < -0.5], context="FACES")
obj("well", well, M_IN, F["body"], loc=(0.0, -1.15, -0.05), smooth=False)
for i, y in enumerate(np.arange(-2.5, 0.3, 0.45)):
    obj(f"rib{i}", mz.torus(1.0, 0.035, 40, 6, arc=0.5), M_RIB, F["body"], loc=(0, float(y), -0.05), rot=(math.radians(90), math.radians(90), 0)).scale = (0.6, 0.68, 1)
# the radar set in front of the operator: two round screens, knobs, "AI" plate
RS = empty("radar_set", F["body"], (0, -0.62, 0.18))
obj("rs_box", cube((0.62, 0.32, 0.46), bevel=0.03), M_SET, RS, outline=0.008)
SCR = []
for i, sx in enumerate((-0.15, 0.15)):
    obj(f"rs_bezel{i}", cyl(0.12, 0.05, 32), M_KNOB, RS, loc=(sx, -0.17, 0.06), rot=(math.radians(90), 0, 0))
    sm = emit_mat(f"screen{i}", "#0c3b33", 1.0); SCR.append(sm.node_tree.nodes["Emission"])
    obj(f"rs_screen{i}", cyl(0.1, 0.01, 32), sm, RS, loc=(sx, -0.195, 0.06), rot=(math.radians(90), 0, 0), smooth=False)
for i in range(5): obj(f"rs_knob{i}", cyl(0.025, 0.04, 12), M_KNOB, RS, loc=(-0.22 + i * 0.11, -0.17, -0.14), rot=(math.radians(90), 0, 0))
label("A.I.", RS, (0.22, -0.162, -0.14), (math.radians(90), 0, 0), 0.05, "#e8e2d2")
# screen traces: vertical time base + blips (left/right spikes), drawn as thin glowing bars in front of each tube
TRACE = emit_mat("trace", "#5ad1ff", 4.0)
BLIPS = []
for i, sx in enumerate((-0.15, 0.15)):
    obj(f"tb{i}", cube((0.006, 0.004, 0.17)), TRACE, RS, loc=(sx, -0.202, 0.06), smooth=False)
    for k in range(5):
        g = obj(f"grass{i}{k}", cube((0.02 + 0.015 * rng.random(), 0.004, 0.004)), TRACE, RS, loc=(sx, -0.202, -0.02 + 0.017 * k), smooth=False)
    b = obj(f"blip{i}", cube((0.09, 0.004, 0.008)), TRACE, RS, loc=(sx, -0.203, 0.11), smooth=False); b.scale = (0, 1, 1); BLIPS.append(b)
# cable from the nose aerial back to the set, with a travelling cyan pulse
pts = [Vector((0, 5.2, 0.05)), Vector((0.25, 3.6, -0.35)), Vector((0.3, 1.5, -0.45)), Vector((0.2, -0.3, -0.1)), Vector((0.15, -0.62, 0.02))]
for i in range(len(pts) - 1): mz.capsule(pts[i], pts[i + 1], 0.02, f"cable{i}", M_CAB, F["body"])
PULSE = obj("cable_pulse", sphere(0.06, 16, 8), emit_mat("cpulse", "#5ad1ff", 8.0), F["body"])

# ---------------------------------------------------------------- radio pulses (rings) and the echo
RING = emit_mat("ring", "#5ad1ff", 3.0, additive=True); ECHO = emit_mat("echo", "#9fe6ff", 2.2, additive=True)
OUT_R = [obj(f"pulse{i}", mz.torus(1.0, 0.06, 64, 8), RING, None) for i in range(len(PULSES))]
ECH_R = [obj(f"echo{i}", mz.torus(1.0, 0.05, 64, 8), ECHO, None) for i in range(2)]
for o in OUT_R + ECH_R: o.visible_shadow = False; o.rotation_euler = (math.radians(90), 0, 0)
B_POS = Vector((3.0, 62.0, 2.0))

# ---------------------------------------------------------------- environment (night above the clouds)
SCM = mz.soft_cloud_mat("softcloud", "#8e939f", 0.85)
CLOUDS = []
for i in range(70):
    x = rng.uniform(-260, 260); y = rng.uniform(-200, 600); z = rng.uniform(-50, -32)
    c = obj(f"cloud{i}", mz.cloud_bm(rng, rng.uniform(14, 30)), SCM, None, loc=(x, y, z)); c.visible_shadow = False
    CLOUDS.append((c, Vector((x, y, z))))
obj("moon", sphere(26, 48, 24), emit_mat("moon", "#eef3ff", 4.0), None, loc=(-420, -380, 260))
st = bmesh.new()
for i in range(700):
    d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(0.05, 1))).normalized() * 1500
    bmesh.ops.create_icosphere(st, subdivisions=1, radius=float(rng.uniform(0.8, 2.2)), matrix=Matrix.Translation(d))
obj("stars", st, emit_mat("star", "#c9d6f0", 2.2), None, smooth=False)
mz.sun("moon_key", "#c4ccf0", 1.6, (-0.8, -0.9, 0.8), 2)
mz.sun("rim", "#5ad1ff", 0.35, (0.9, 0.6, 0.4), 3)
glow = mz.link(bpy.data.objects.new("set_glow", bpy.data.lights.new("set_glow", "POINT")), F["body"])
glow.data.color = lin("#5ad1ff")[:3]; glow.data.shadow_soft_size = 0.2; glow.location = (0, -0.9, 0.3); glow.data.energy = 0
cl = mz.link(bpy.data.objects.new("cockpit_l", bpy.data.lights.new("cockpit_l", "POINT")), F["body"])
cl.data.energy = 26; cl.data.color = lin("#ff9a52")[:3]; cl.location = (0.15, 3.95, 0.55)
inl = mz.link(bpy.data.objects.new("interior_l", bpy.data.lights.new("interior_l", "POINT")), F["body"])
inl.data.energy = 0; inl.data.color = lin("#ffd9a8")[:3]; inl.location = (-0.3, -1.3, 0.5)

FOCUS = empty("focus"); cam = mz.camera(lens=24, fstop=2.8, focus=FOCUS)
OPH = F["op_seat"] + Vector((0, 0, 1.37)); SETP = Vector((0, -0.82, 0.24))


def shots(t):
    """(pos, look, focus, lens) per shot, in fighter space."""
    if t < TB:      # A: from the pilot, track back along the left side to the operator's dome
        u = ss(0, TB, t) * 0.8 + 0.2 * t / TB
        p = cr([Vector((-1.9, 4.6, 1.6)), Vector((-2.4, 2.0, 1.7)), Vector((-2.2, -0.6, 1.5)), Vector((-1.9, -2.2, 1.35))], u)
        l = Vector((0, 2.95, 1.05)).lerp(OPH, ss(0.35, 0.9, u))
        return p, l, l, 24
    if t < TC:      # B: cutaway; push in to operator + set
        u = ss(TB, TC, t)
        p = cr([Vector((-2.3, -3.4, 0.75)), Vector((-2.0, -1.9, 0.7)), Vector((-1.5, 0.15, 0.9))], u)
        l = OPH.lerp(SETP + Vector((0, 0.0, 0.05)), ss(0.45, 1.0, u))
        return p, l, l, 20
    if t < TD:      # C: wide, high left-front: pulses go out, hit the bomber, echo returns
        u = ss(TC, TD, t)
        p = Vector((-8.5, -9.0, 4.2)).lerp(Vector((-10.5, -5.0, 5.2)), u); l = Vector((0.5, 26, 0)).lerp(Vector((1.5, 30, 0.5)), u)
        return p, l, Vector((0, 8, 0)), 18
    if t < TE:      # D: the screen (then the pilot's black view from 12.0)
        if t < 12.0:
            u = ss(TD, 12.0, t); p = Vector((-0.38, -1.3, 0.66)).lerp(Vector((-0.3, -1.2, 0.58)), u)
            return p, Vector((0, -0.815, 0.24)), Vector((0, -0.815, 0.24)), 26
        u = ss(12.0, TE, t); p = Vector((0.0, 2.35, 1.62)); l = Vector((0.0, 40, -1.0 + 0.3 * u))
        return p, l, Vector((0, 10, 0)), 22
    if t >= TF:      # F: the side closes over the radar, pull out wide: the plane flies on into the dark
        u = ss(TF, D, t)
        p = cr([Vector((-1.55, 0.3, 1.0)), Vector((-1.9, 0.6, 1.2)), Vector((-3.2, -0.5, 1.8)), Vector((-12, -8, 5.5))], 0.2 * u + 0.8 * ss(0.35, 1.0, u))
        l = SETP.lerp(Vector((0, 1.0, 0.2)), ss(0.55, 1.0, u))
        return p, l, l, 22 - 4 * ss(0.55, 1.0, u)
    u = ss(TE, TF, t)  # E: pull back from the set through the cut
    p = cr([Vector((-0.75, -1.55, 0.78)), Vector((-1.2, -0.9, 0.85)), Vector((-1.55, 0.3, 1.0))], 0.3 * u + 0.7 * ss(0, 1, u))
    return p, SETP.lerp(OPH, 0.45), SETP, 22


WHIPS = (TB, TC, TD, 12.0, TE)

def update(t):
    bob = Vector((0, 0, 0.12 * math.sin(t * 1.3)))
    F["root"].location = bob; F["root"].rotation_euler = (math.radians(1.0 * math.sin(t * 1.1)), math.radians(2.0 * math.sin(t * 0.7)), 0)
    for pr in F["props"]: pr.rotation_euler = (0, 2 * math.pi * 2.4 * t, 0)
    # camera with short whips between shots
    pa, la, fa, lens = shots(t)
    w = 0.0
    for tw in WHIPS:
        if tw - 0.25 < t < tw + 0.25:
            pb, lb, fb, lensb = shots(tw - 0.26) if t < tw else shots(tw + 0.26)
            k = ss(tw - 0.25, tw + 0.25, t); w = math.sin(math.pi * k)
            p0, l0, f0, n0 = shots(tw - 0.26); p1, l1, f1, n1 = shots(tw + 0.26)
            pa, la, fa, lens = p0.lerp(p1, k), l0.lerp(l1, k), f0.lerp(f1, k), n0 + (n1 - n0) * k
    mz.aim(cam, pa + bob, la + bob, dutch=2 * math.sin(t * 0.8) + 24 * w)
    FOCUS.location = fa + bob; cam.data.lens = lens
    # cutaway (opens in B, closes again at the end of F)
    c = ss(*T_CUT, t) * (1 - ss(*T_CLOSE, t))
    Y0.outputs[0].default_value = -1.25 - 1.2 * c if c > 0.001 else 99.0; Y1.outputs[0].default_value = (-1.25 + 1.45 * c) if c > 0.001 else 99.0
    inl.data.energy = 40 * c; MZLAB.hide_render = bool(c > 0.05)
    # screens wake up at "secret device"; blips grow when the echo arrives
    s_on = ss(T_SET, T_SET + 0.5, t)
    for i, n in enumerate(SCR): n.inputs[1].default_value = 1.0 + 3.5 * s_on
    glow.data.energy = 18 * s_on
    bl = ss(T_BLIP - 0.4, T_BLIP + 0.3, t)
    for i, b in enumerate(BLIPS): b.scale = (bl * (1 + 0.15 * math.sin(t * 20 + i)), 1, 1); b.location.x = (-0.15, 0.15)[i] + 0.045 * bl * (1 if i else -1)
    # rings out from the nose aerial (fighter space -> world), bomber ahead in the dark
    nose = Vector((0, 5.7, 0.05)) + bob
    for i, (o, t0) in enumerate(zip(OUT_R, PULSES)):
        a = (t - t0) / (T_HIT - t0 + 0.3)
        o.hide_render = bool(a < 0 or a > 1.05)
        if 0 <= a <= 1.05:
            o.location = nose.lerp(B_POS, a); r_ = 0.6 + 7.0 * a; o.scale = (r_, r_, r_)
            o.data.materials[0].node_tree.nodes["Emission"].inputs[1].default_value = 3.0 * (1 - a) ** 0.7
    for i, o in enumerate(ECH_R):
        t0 = T_HIT + 0.18 * i; a = (t - t0) / (T_ECHO - T_HIT)
        o.hide_render = bool(a < 0 or a > 1.0)
        if 0 <= a <= 1.0:
            o.location = B_POS.lerp(nose, a); r_ = 3.5 * (1 - a) + 0.4; o.scale = (r_, r_, r_)
    pa_ = ss(T_ECHO, T_BLIP + 0.1, t)      # pulse along the cable: nose -> set
    PULSE.hide_render = bool(pa_ <= 0.0 or pa_ >= 1.0); PULSE.location = cr(pts, pa_)
    B1["root"].location = B_POS + Vector((0.6 * math.sin(t * 0.5), -1.2 * t / D, 0.3 * math.sin(t * 0.9))) + bob
    hid = bool(12.0 - 0.3 < t < TE + 0.3)                              # the pilot's eye sees nothing
    for o in B1["root"].children_recursive: o.hide_render = hid
    for pr in B1["props"]: pr.rotation_euler = (0, 2 * math.pi * 2.2 * t, 0)
    # crew
    PIL.look(brow=-0.3, az=1.5 * math.sin(t)); PIL.pose(arms=((0.7, 0.0), (0.7, 0.0)), head=(2 * math.sin(t * 1.7), 0, 0))
    look_set = ss(T_SET - 0.3, T_SET + 0.2, t)
    OP.look(az=0, el=-12 * look_set, brow=-0.4 + 0.9 * bl, mouth="o" if 0.3 < bl < 1.0 and t < TE else "line")
    OP.pose(hands=((-0.2, 0.36, -0.06), (0.22, 0.36, -0.08)) if look_set > 0.5 else None, arms=((0.6, 0.0), (0.6, 0.0)), head=(-14 * look_set, 0, 0))
    for o, p0 in CLOUDS:
        o.location = (p0.x, ((p0.y - V * t + 200) % 800) - 200, p0.z)


mz.render_cli(update, "1,120,230,280,330,430,490,560,640,700,760,850,914,940,975,1000,1030,1070,1110,1148", motion_blur=0.5)
