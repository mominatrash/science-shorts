# ep30 scene 2 (~7.5 - 16.5 s): "بس فيه طيار بريطاني اسمه جون كانينغهام… يطلع بنص الظلام… ويسقط طياراتهم وحدة ورا وحدة.
#                                  حوالي 20 طيارة… أغلبها بالليل."
# Reference-style camera (close, fast, whips). Shot A: beside the Beaufighter's cockpit, pushing in on our pilot.
# Shot B: chase behind the fighter toward a bomber in the dark; tracer streaks, its engine catches fire, it rolls away
# trailing smoke; a second one already burning far below. Shot C: along the fuselage while 20 kill marks are painted
# one by one, then pull out to the fighter alone in the moonlit night. No flashing: fire grows, tracers are streaks.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy, bmesh
import mz, planes
from mz import Person, toon, obj, cube, cyl, sphere, empty, emit_mat, Vector, Matrix, ss, cr, lin

D = 11.34                             # whisper: 8.28 - 19.62 (global)
A1, W1a, W1b = 3.6, 3.4, 3.9          # shot A end / whip A->B
W2a, W2b = 8.0, 8.5                   # whip B->C
TB = 3.7; TC = 8.3
V = 55.0                              # airspeed: the world streams past at this speed (-Y)
mz.reset(60, int(D * 60))
rng = np.random.default_rng(30)
mz.world_gradient(horizon="#24344f", zenith="#080c14", ground="#0d1420")
FOG = (60, 900, "#1d2b44")

# ---------------------------------------------------------------- our fighter + pilot
F = planes.beaufighter("bf", FOG)
PIL = Person("pilot", F["body"], F["pilot_seat"], top="#6b4429", hat="helmet", hat_col="#7d4c2c", scarf="#ff8a3d", print="cream")
PIL.pose(arms=((0.7, 0.0), (0.7, 0.0)))
OP = Person("radar_op", F["body"], F["op_seat"], top="#2f3d5c", hair="short", hair_col="#2a1d14", glasses=True, headphones="#3b4148", print="cream")
OP.pose(arms=((0.6, 0.0), (0.6, 0.0)))

# ---------------------------------------------------------------- bombers
B1 = planes.bomber("b1", FOG); B2 = planes.bomber("b2", FOG); B3 = planes.bomber("b3", FOG)
FIRE1 = planes.engine_fire("fire1", B1["body"], B1["engines"][0], 0.0)
FIRE2 = planes.engine_fire("fire2", B2["body"], B2["engines"][1], 1.6)
FIRE3 = planes.engine_fire("fire3", B3["body"], B3["engines"][0], 0.0)
SMK = mz.soft_cloud_mat("smoke", "#3e4452", 0.75)
TRAILS = {k: [obj(f"trail{k}_{i}", sphere(1.0, 16, 8), SMK, None) for i in range(22)] for k in ("b1", "b2", "b3")}
for lst in TRAILS.values():
    for o in lst: o.visible_shadow = False


def P1(t):   # target: ahead, then hit (t>3.6), rolls right and drops away
    tt = t - TB; base = Vector((1.8, 44 - 9.0 * tt, 1.2))
    d = max(0.0, t - 5.75)
    return base + Vector((4.0 * d * d, -8 * d * d, -6.5 * d * d)), (math.radians(-10 * d * d), math.radians(55 * min(d, 1.4)), 0)


def P2(t):   # already burning, far right and below, spiralling down
    return Vector((34 + 3 * t, 150 - 12 * t, -14 - 7 * t)), (math.radians(-25), math.radians(40 + 10 * t), 0)


def P3(t):   # far left, catches fire later
    d = max(0.0, t - 7.65)
    return Vector((-42, 190 - 6 * t - 6 * d * d, 6 - 5 * d * d)), (math.radians(-12 * d), math.radians(-50 * min(d, 1.2)), 0)


T_FIRE = {"b1": 5.55, "b2": -10.0, "b3": 7.65}
PATHS = {"b1": P1, "b2": P2, "b3": P3}
BMB = {"b1": B1, "b2": B2, "b3": B3}

# tracer streaks from the nose cannons to the target
TRC = emit_mat("tracer", "#ffb35c", 4.0)
TRACERS = [obj(f"tracer{i}", cyl(0.05, 3.2, 6), TRC, None, smooth=False) for i in range(10)]
for o in TRACERS: o.visible_shadow = False; o.rotation_mode = "QUATERNION"

# ---------------------------------------------------------------- environment: cloud floor, passing wisps, moon, stars, glow below
SCM = mz.soft_cloud_mat("softcloud", "#bdb9c0", 0.85)
CLOUDS = []
for i in range(90):
    deck = i < 70
    x = rng.uniform(-260, 260) if deck else rng.choice([-1, 1]) * rng.uniform(9, 40)
    y = rng.uniform(-200, 600); z = rng.uniform(-48, -30) if deck else rng.uniform(-6, 8)
    size = rng.uniform(14, 30) if deck else rng.uniform(4, 8)
    c = obj(f"cloud{i}", mz.cloud_bm(rng, size), SCM, None, loc=(x, y, z)); c.visible_shadow = False
    CLOUDS.append((c, Vector((x, y, z))))
obj("moon", sphere(26, 48, 24), emit_mat("moon", "#eef3ff", 4.0), None, loc=(-260, 820, 260))
obj("moon_halo", sphere(130, 32, 16), mz.glow_mat("moonhalo", "#9fb4ff", 0.6, 4.0), None, loc=(-260, 830, 260))
st = bmesh.new()
for i in range(800):
    d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(0.05, 1))).normalized() * 1500
    bmesh.ops.create_icosphere(st, subdivisions=1, radius=float(rng.uniform(1.0, 2.6)), matrix=Matrix.Translation(d))
obj("stars", st, emit_mat("star", "#dfe9ff", 3), None, smooth=False)
for i, (x, y) in enumerate(((-120, 420), (90, 520), (-30, 700))):     # burning London far below, through the gaps
    obj(f"cityfire{i}", sphere((30, 30, 4), 24, 8), mz.glow_mat(f"cityglow{i}", "#ff7a2a", 1.4, 2.0), None, loc=(x, y, -160))
BEAMS = []
for i, (x, y, yaw) in enumerate(((-80, 260, 15), (60, 340, -20), (10, 480, 5))):
    b = obj(f"beam{i}", mz.beam_bm(420, 1.0, 14), mz.beam_mat(f"beam{i}", 420, "#cfe0ff", 0.16, 5.0), None, loc=(x, y, -170))
    b.visible_shadow = False; BEAMS.append((b, yaw, rng.uniform(0, 6)))

mz.sun("moon_key", "#c4ccf0", 2.2, (-0.6, 1.0, 0.9), 2)
mz.sun("rim", "#5ad1ff", 0.35, (0.9, -0.8, 0.4), 3)
cl = mz.link(bpy.data.objects.new("cockpit_l", bpy.data.lights.new("cockpit_l", "POINT")), F["body"])
cl.data.energy = 18; cl.data.color = lin("#ff9a52")[:3]; cl.location = (0.2, 3.9, 0.7)

# ---------------------------------------------------------------- camera
FOCUS = empty("focus"); cam = mz.camera(lens=24, fstop=2.8, focus=FOCUS)
HEAD = Vector((0, 2.95, 1.07))


def shot_a(t):
    u = ss(0, A1, t) * 0.7 + 0.3 * t / A1
    p = Vector((-1.9, 7.2, 2.3)).lerp(Vector((-1.3, 4.95, 1.15)), u); return p, HEAD + Vector((0, 0.3, 0.02)), HEAD, 24 + 6 * u


def shot_b(t):
    u = (t - TB) / (W2b - TB); tgt, _ = P1(min(t, 6.3))
    p = Vector((3.2, -17.0, 5.6)).lerp(Vector((2.2, -12.5, 4.2)), ss(0, 1, u)); return p, tgt.lerp(Vector((3, 40, -6)), ss(5.9, 7.6, t)), tgt, 20


def shot_c(t):
    u = (t - TC) / (D - TC)
    p = cr([Vector((-3.3, 3.0, 2.8)), Vector((-3.4, 2.5, 2.75)), Vector((-3.5, 2.0, 2.7)), Vector((-6.5, -3.0, 2.8)), Vector((-14, -13, 5.0))], 0.45 * u + 0.55 * ss(0, 1, u))
    l = Vector((-0.75, 2.1, 0.02)).lerp(Vector((0, 6, 0.3)), ss(0.62, 1.0, u))
    return p, l, Vector((-0.8, 2.1, 0.02)).lerp(Vector((0, 2, 0)), ss(0.62, 1.0, u)), 24


def update(t):
    a, b, c = shot_a(min(t, W1b)), shot_b(min(max(t, W1a), W2b)), shot_c(max(t, W2a))
    k1 = ss(W1a, W1b, t); k2 = ss(W2a, W2b, t)
    p = a[0].lerp(b[0], k1).lerp(c[0], k2); l = a[1].lerp(b[1], k1).lerp(c[1], k2)
    bob = Vector((0, 0, 0.15 * math.sin(t * 1.4)))
    F["root"].location = bob; F["root"].rotation_euler = (math.radians(1.0 * math.sin(t * 1.1)), math.radians(2.5 * math.sin(t * 0.7)), 0)
    whip = 22 * math.sin(math.pi * k1) - 22 * math.sin(math.pi * k2)
    mz.aim(cam, p + bob * 0.7, l + bob, dutch=3 * math.sin(t * 0.8) + whip)
    FOCUS.location = a[2].lerp(b[2], k1).lerp(c[2], k2)
    cam.data.lens = a[3] + (b[3] - a[3]) * k1 + (c[3] - (a[3] + (b[3] - a[3]) * k1)) * k2
    cam.data.dof.aperture_fstop = 2.8 if (k1 < 0.5 or k2 > 0.5) else 5.6
    for pr in F["props"]: pr.rotation_euler = (0, 2 * math.pi * 2.4 * t, 0)
    # pilot: eyes on the dark ahead; one glance + blink in shot A
    glance = ss(2.4, 2.8, t) * (1 - ss(3.2, 3.5, t))
    blink = max(0.0, 1 - abs(t - 0.9) / 0.08) if abs(t - 0.9) < 0.08 else 0.0
    PIL.look(az=-6 * glance + 2 * math.sin(t * 2.1), blink=blink, brow=-0.2 + 0.4 * glance)
    PIL.pose(arms=((0.7, 0.0), (0.7, 0.0)), head=(2 * math.sin(t * 1.7), 0, 34 * glance))
    OP.look(az=0, brow=-0.3); OP.pose(arms=((0.6, 0.0), (0.6, 0.0)), head=(-12, 0, 0))
    # bombers + fires + smoke trails
    for key, B in BMB.items():
        pos, rot = PATHS[key](t); B["root"].location = pos + bob; B["body"].rotation_euler = rot
        for pr in B["props"]: pr.rotation_euler = (0, 2 * math.pi * 2.2 * t, 0)
        tf = T_FIRE[key]; fire = {"b1": FIRE1, "b2": FIRE2, "b3": FIRE3}[key]
        g = ss(tf, tf + 0.7, t) * (0.9 + 0.1 * math.sin(t * 9 + len(key)))
        sc_ = (1.6 if key == "b2" else 1.4) * g; fire[0].scale = (sc_, sc_, sc_); fire[1].data.energy = 4000 * g
        for i, o in enumerate(TRAILS[key]):
            age = i * 0.11; tp = t - age
            if tp < tf + 0.15: o.hide_render = True; continue
            o.hide_render = False
            q, _ = PATHS[key](tp); eng = B["engines"][0 if key != "b2" else 1]
            o.location = q + Vector((eng.x * 0.7, -V * 0.0 - 9 * age, eng.z)) + bob
            s_ = 0.5 + 1.1 * age * (1 + (key != "b1")); o.scale = (s_, s_, s_)
    # tracer streams (shot B) from the nose cannons to the target
    tgt, _ = P1(t)
    for i, o in enumerate(TRACERS):
        on_ = TB + 0.6 <= t <= 5.65
        o.hide_render = not on_
        if not on_: continue
        f = ((t * 3.2 + i / len(TRACERS)) % 1.0)
        src = Vector((0.45 * (1 if i % 2 else -1), 3.6, -0.65)) + bob
        d = (tgt + Vector((-3.7, 2, 0)) + bob) - src
        o.location = src + d * f; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    # kill marks painted one by one in shot C (20 over ~2.3 s), each with a small pop
    for i, k in enumerate(F["kills"]):
        t0 = TC + 0.1 + i * 0.05; x = ss(t0, t0 + 0.12, t)
        s_ = x * (1 + 0.35 * math.sin(math.pi * x)); k.scale = (s_, s_, s_)
    for o, p0 in CLOUDS:
        y = ((p0.y - V * t + 200) % 800) - 200; o.location = (p0.x, y, p0.z)
    for b_, yaw, ph in BEAMS: b_.rotation_euler = (math.radians(10 + 6 * math.sin(t * 0.4 + ph)), 0, math.radians(yaw + 10 * math.sin(t * 0.3 + ph)))


mz.render_cli(update, "1,70,180,215,260,350,420,539", motion_blur=0.5)
