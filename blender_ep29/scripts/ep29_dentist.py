# ep29 shot: at the dentist — Sami reclined, mouth wide open, seen from above under the round dentist lamp,
# a dental mirror entering from frame edge. Studio file (navy backdrop) so it keeps the Mizwala look.
#   blender -b renders/sami_b.blend -P ep29_dentist.py -- <out_png> <samples> <width>
import bpy, math, os, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else "renders/dentist.png")
SAMPLES = int(argv[1]) if len(argv) > 1 else 32
WIDTH = int(argv[2]) if len(argv) > 2 else 540
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); import doc_pose as D
sc = bpy.context.scene
arm = D.get_arm(); P = arm.pose.bones; cam = bpy.data.objects["Cam"]
def upd(): bpy.context.view_layer.update()
def wp(v): return arm.matrix_world @ v

# reclined in the chair: tip the whole body back 38 deg around the hips, head back a little more
hip = (wp(P["upperleg01.L"].head) + wp(P["upperleg01.R"].head)) / 2
arm.rotation_mode = "XYZ"; R = Matrix.Rotation(math.radians(-38), 4, "X")
arm.matrix_world = Matrix.Translation(hip) @ R @ Matrix.Translation(-hip) @ arm.matrix_world; upd()
left = Vector((1, 0, 0))
D.rot_world(arm, P["head"], left, -14); upd()

def sym(**kw):
    out = {}
    for k, v in kw.items():
        if k.endswith("_"): out[k[:-1] + "Left"] = v; out[k[:-1] + "Right"] = v
        else: out[k] = v
    return out
FACE = sym(jawOpen=0.75, mouthStretch_=0.25, mouthLowerDown_=0.4, mouthUpperUp_=0.25, browInnerUp=0.45, eyeLookUp_=0.3)
jaw = 0.0
for ob in bpy.data.objects:
    if ob.type != "MESH" or not ob.data.shape_keys: continue
    for k in ob.data.shape_keys.key_blocks:
        if not k.name.startswith("!ex-"): continue
        u = k.name[4:]; v = min(1.0, FACE.get(u, 0.0) * 1.6)
        if u == "jawOpen": jaw = max(jaw, v); v *= 0.25
        k.value = v
jb = P["jaw"]; jb.matrix_basis.identity(); upd()
D.rot_world(arm, jb, (arm.matrix_world.to_3x3() @ P["head"].matrix.to_3x3() @ Vector((1, 0, 0))).normalized(), 17.0 * jaw); upd()

eyes = (wp(P["eye.L"].head) + wp(P["eye.R"].head)) / 2
face_up = (arm.matrix_world.to_3x3() @ P["head"].matrix.to_3x3() @ Vector((0, 0, 1))).normalized()   # head bone's front axis
mouth = eyes + (wp(P["jaw"].head) - eyes) * 0.15
fwd = (eyes - wp(P["head"].head)); fwd.z = 0; fwd = Vector((0, -1, 0)) if fwd.length < 1e-4 else fwd
# face normal ~ pointing up/forward now
nrm = (Vector((0, -1, 0)) @ Matrix.Rotation(math.radians(-52), 3, "X")).normalized()
nrm = Vector((0, -math.cos(math.radians(52)), math.sin(math.radians(52))))
mouth = eyes - Vector((0, 0, 0.0)) + Vector((0, -0.01, -0.03)) - nrm * 0.0
chin = wp(P["jaw"].tail); mouth = eyes + (chin - eyes) * 0.62 + nrm * 0.012
print("MOUTH", tuple(round(v, 3) for v in mouth), "EYES", tuple(round(v, 3) for v in eyes))

# dental mirror: thin steel handle + small round mirror head, entering from the right edge into the mouth
def mat(name, col, rough, metal=0.0, emit=None):
    m = bpy.data.materials.new(name); b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit: b.inputs["Emission Color"].default_value = (*emit[0], 1); b.inputs["Emission Strength"].default_value = emit[1]
    return m
steel = mat("Steel", (0.8, 0.82, 0.85), 0.15, 1.0)
# (no floating mirror: the lamp + open mouth sell the dentist moment)

# lighting: round dentist lamp above (white disc, strong cool-white light), cyan rim, navy dark everywhere else
for n in ("Key", "Fill"):
    o = bpy.data.objects.get(n)
    if o: o.data.energy *= 0.25
lamp_pos = mouth + nrm * 0.75 + Vector((0, -0.15, 0.1))
l = bpy.data.lights.new("DentistLamp", "AREA"); l.shape = "DISK"; l.size = 0.22; l.energy = 45; l.color = (1.0, 0.97, 0.92)
lo = bpy.data.objects.new("DentistLamp", l); sc.collection.objects.link(lo); lo.location = lamp_pos
lo.rotation_euler = (mouth - lamp_pos).to_track_quat("-Z", "Y").to_euler()
bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=0.03, location=lamp_pos + (lamp_pos - mouth).normalized() * 0.02)
lg = bpy.context.object; lg.rotation_euler = lo.rotation_euler; lg.data.materials.append(mat("LampGlow", (1, 1, 1), 0.3, 0, ((1.0, 0.98, 0.94), 12.0)))
lg.visible_shadow = False

# camera: over the dentist's shoulder, looking down into the open mouth, lamp glowing at the top of frame
cd = cam.data; cd.lens = 50; cd.dof.use_dof = True; cd.dof.aperture_fstop = 2.2
cam.location = mouth + nrm * 0.42 + Vector((0.1, -0.22, 0.06))
cam.rotation_euler = (mouth - cam.location).to_track_quat("-Z", "Y").to_euler()
cd.dof.focus_distance = (mouth - cam.location).length
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = -0.9
r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
r.resolution_x = WIDTH; r.resolution_y = int(WIDTH * 16 / 9) // 2 * 2
NF = int(os.environ.get("ANIM", "0"))
if NF:
    import anim_helpers as AH
    AH.animate(sc, cam, arm, None, 1, NF, push=0.08, blink_at=None)
    r.fps = 30
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "renders", "ep29_dentist_anim.blend")); print("SAVED ANIM", sc.frame_start, sc.frame_end)
else:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "renders", "ep29_dentist.blend"))
    r.filepath = OUT; bpy.ops.render.render(write_still=True); print("RENDERED", OUT)
