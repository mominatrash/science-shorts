# ep30 scene 3 (~16.5 - 21 s): "ولقّبوه: «عيون القط» / والكل يسأل: كيف يشوف بهالظلام؟"
# Shot A: through the windscreen, close on the pilot; he pulls his goggles down over his eyes and the lenses catch a
# soft cyan glint ("cat's eyes"). Shot B: whip round to his view ahead: nothing but darkness, the nose aerial barely
# visible (a quiet hint at the radar reveal later).
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy, bmesh
import mz, planes
from mz import Person, obj, sphere, empty, emit_mat, Vector, Matrix, ss, cr, lin

D = 4.18                               # whisper: 19.62 - 23.80
W0, W1 = 2.5, 2.95
V = 55.0
mz.reset(60, int(D * 60))
rng = np.random.default_rng(33)
mz.world_gradient(horizon="#1f2d45", zenith="#070a12", ground="#0b111c")
FOG = (60, 900, "#1a263d")

F = planes.beaufighter("bf", FOG)
PIL = Person("pilot", F["body"], F["pilot_seat"], top="#6b4429", hat="helmet", hat_col="#7d4c2c", scarf="#ff8a3d", print="cream")
OP = Person("radar_op", F["body"], F["op_seat"], top="#2f3d5c", hair="short", hair_col="#2a1d14", glasses=True, headphones="#3b4148", print="cream")
GOG = [bpy.data.objects[f"pilot_gog{s}"] for s in (-1, 1)]
LENS = [bpy.data.objects[f"pilot_lens{s}"] for s in (-1, 1)]
LENS_M = LENS[0].data.materials[0]
lens_bsdf = LENS_M.node_tree.nodes["Principled BSDF"]

SCM = mz.soft_cloud_mat("softcloud", "#6c7280", 0.85)
CLOUDS = []
for i in range(60):
    x = rng.uniform(-260, 260); y = rng.uniform(-200, 600); z = rng.uniform(-50, -32)
    c = obj(f"cloud{i}", mz.cloud_bm(rng, rng.uniform(14, 30)), SCM, None, loc=(x, y, z)); c.visible_shadow = False
    CLOUDS.append((c, Vector((x, y, z))))
obj("moon", sphere(26, 48, 24), emit_mat("moon", "#eef3ff", 4.0), None, loc=(-420, -380, 260))   # behind: the view ahead stays dark
st = bmesh.new()
for i in range(500):
    d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(0.1, 1))).normalized() * 1500
    bmesh.ops.create_icosphere(st, subdivisions=1, radius=float(rng.uniform(0.8, 2.0)), matrix=Matrix.Translation(d))
obj("stars", st, emit_mat("star", "#c9d6f0", 1.6), None, smooth=False)
mz.sun("moon_key", "#c4ccf0", 1.6, (-0.8, -0.9, 0.8), 2)
mz.sun("rim", "#5ad1ff", 0.35, (0.9, 0.6, 0.4), 3)
cl = mz.link(bpy.data.objects.new("cockpit_l", bpy.data.lights.new("cockpit_l", "POINT")), F["body"])
cl.data.energy = 26; cl.data.color = lin("#ff9a52")[:3]; cl.location = (0.15, 3.95, 0.55)

FOCUS = empty("focus"); cam = mz.camera(lens=30, fstop=2.4, focus=FOCUS)
HEAD = Vector((0, 2.95, 1.07))


def update(t):
    bob = Vector((0, 0, 0.12 * math.sin(t * 1.4 + 2)))
    F["root"].location = bob; F["root"].rotation_euler = (math.radians(1.0 * math.sin(t * 1.1)), math.radians(2.0 * math.sin(t * 0.7)), 0)
    for pr in F["props"]: pr.rotation_euler = (0, 2 * math.pi * 2.4 * t, 0)
    # A: through the windscreen
    u = t / W1
    pa = Vector((0.4, 5.1, 1.3)).lerp(Vector((0.18, 4.5, 1.2)), 0.3 * u + 0.7 * ss(0, 1, u)); la = HEAD + Vector((0, 0, 0.0))
    # B: pilot's view ahead
    pb = Vector((0.0, 2.35, 1.62)); lb = Vector((0.0, 40.0, -1.0 + 0.4 * math.sin(t)))
    k = ss(W0, W1, t)
    mz.aim(cam, pa.lerp(pb, k) + bob * 0.8, la.lerp(lb, k) + bob, dutch=2 * math.sin(t * 0.9) + 28 * math.sin(math.pi * k))
    FOCUS.location = (HEAD + bob).lerp(Vector((0, 6, 0.2)), k); cam.data.lens = 30 - 8 * k
    # goggles come down over the eyes (0.45-1.05 s), hand up then back to the controls
    g = ss(0.25, 0.8, t)
    for i, s in enumerate((-1, 1)):
        Person.place(GOG[i], s * 17 * (1 - g) + s * 15 * g, 50 * (1 - g) + 6 * g, 0, 0.03 + 0.025 * g)
    hand_up = ss(0.05, 0.3, t) * (1 - ss(0.85, 1.2, t))
    PIL.pose(arms=((0.7 - 0.2 * hand_up, 0.0), (0.7 + 0.9 * hand_up, 0.05)), head=(-3 * g + 2 * math.sin(t * 1.7), 0, 0))
    PIL.look(az=0, brow=-0.5 * g, blink=0.0)
    lens_bsdf.inputs["Emission Strength"].default_value = 0.6 + 2.6 * ss(0.75, 1.1, t) * (0.85 + 0.15 * math.sin(t * 5))
    OP.look(brow=-0.3); OP.pose(arms=((0.6, 0.0), (0.6, 0.0)), head=(-12, 0, 0))
    for o, p0 in CLOUDS:
        o.location = (p0.x, ((p0.y - V * t + 200) % 800) - 200, p0.z)


mz.render_cli(update, "1,40,70,100,130,170,200,269", motion_blur=0.5)
