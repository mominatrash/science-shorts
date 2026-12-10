# ep29 (root canal): one young Arab man in his 20s, built with MPFB2 like family.py.
# Face test stills in the Mizwala look (navy backdrop, warm orange key, cyan rim).
#   blender -b --factory-startup -P ep29_man.py -- <out_dir> <samples> <width> <views> [variant]
# views: full, neutral, pain, open, relieved      variant: a (plain skin) | b (warm tan skin)
import bpy, sys, os, math, addon_utils
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else "renders/man")
SAMPLES = int(argv[1]) if len(argv) > 1 else 24
RESW = int(argv[2]) if len(argv) > 2 else 540
VIEWS = argv[3].split(",") if len(argv) > 3 else ["full", "neutral", "pain", "open", "relieved"]
VAR = argv[4] if len(argv) > 4 else "b"
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(OUT, exist_ok=True)
sys.path.insert(0, HERE); import doc_pose as D

bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("bl_ext.blender_org.mpfb", default_set=True)
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.faceservice import FaceService
scene = bpy.context.scene

def sym(**kw):
    out = {}
    for k, v in kw.items():
        if k.endswith("_"): out[k[:-1] + "Left"] = v; out[k[:-1] + "Right"] = v
        else: out[k] = v
    return out
EXPR = {
    "neutral":  sym(mouthSmile_=0.08),
    # toothache: brows pinched up+down, eyes squeezed, cheek raised, teeth bared on one side
    "pain":     dict(sym(browInnerUp=0.75, browDown_=0.55, eyeSquint_=0.35, cheekSquint_=0.6, noseSneer_=0.55,
                         mouthStretch_=0.45, mouthFrown_=0.35, mouthPress_=0.2, jawOpen=0.08),
                     mouthUpperUpLeft=0.55, cheekSquintLeft=0.75, eyeSquintLeft=0.5, mouthLeft=0.2),
    # "open wide" at the dentist / mirror
    "open":     sym(jawOpen=0.62, mouthStretch_=0.2, browInnerUp=0.3, browOuterUp_=0.25, mouthLowerDown_=0.3, mouthUpperUp_=0.15),
    "relieved": sym(mouthSmile_=0.55, browInnerUp=0.25, eyeBlink_=0.08, cheekSquint_=0.35, eyeSquint_=0.15),
}
BOOST = 1.6

def tint(mat_filter, objs, rgb):
    """multiply the diffuse texture of matching materials by rgb (keeps the texture detail)"""
    for o in objs:
        for sl in getattr(o, "material_slots", []):
            m = sl.material
            if not (m and m.node_tree and mat_filter(m, o)): continue
            def walk(nt):
                for n in list(nt.nodes):
                    if n.type == "GROUP" and n.node_tree: walk(n.node_tree)
                    if n.type != "BSDF_PRINCIPLED": continue
                    inp = n.inputs["Base Color"]
                    if not inp.links: inp.default_value = (*[c * k for c, k in zip(inp.default_value[:3], rgb)], 1); continue
                    src = inp.links[0].from_socket
                    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"
                    mx.inputs["Factor"].default_value = 1.0; mx.inputs["B"].default_value = (*rgb, 1)
                    nt.links.new(src, mx.inputs["A"]); nt.links.new(mx.outputs["Result"], inp)
            walk(m.node_tree); print("TINT", o.name, m.name)

T = lambda n, v: {"target": n, "value": v}
info = HumanService._create_default_human_info_dict()
info["phenotype"].update({"gender": 1.0, "age": 0.5, "muscle": 0.58, "weight": 0.52, "height": 0.55, "proportions": 0.6,
                          "race": {"caucasian": 0.78, "african": 0.12, "asian": 0.10}})
info["targets"] = [T("head-oval", 0.35), T("nose-scale-vert-incr", 0.25), T("nose-hump-incr", 0.3),
                   T("r-cheek-bones-incr", 0.2), T("l-cheek-bones-incr", 0.2), T("chin-prominent-incr", 0.2)]
info["rig"] = "default"
info["eyes"] = "high-poly/high-poly.mhclo"; BROWS = os.environ.get("BROWS", "eyebrow009"); info["eyebrows"] = f"{BROWS}/{BROWS}.mhclo"
info["eyelashes"] = "eyelashes01/eyelashes01.mhclo"; info["teeth"] = "teeth_base/teeth_base.mhclo"
info["tongue"] = "tongue01/tongue01.mhclo"; HAIR = os.environ.get("HAIR", "short01"); info["hair"] = f"{HAIR}/{HAIR}.mhclo"
info["clothes"] = ["male_casualsuit06/male_casualsuit06.mhclo", "shoes05/shoes05.mhclo"]
info["skin_mhmat"] = "young_caucasian_male/young_caucasian_male.mhmat"; info["skin_material_type"] = "ENHANCED_SSS"
st = HumanService.get_default_deserialization_settings(); st["scale"] = 0.1
before = set(bpy.data.objects)
body = HumanService.deserialize_from_dict(info, st)
new = [o for o in bpy.data.objects if o not in before]
arm = next(o for o in new if o.type == "ARMATURE"); arm.name = "Sami_rig"; body.name = "Sami_body"
for o in new: print("OBJ", o.name, o.type)

# matte skin (no waxy coat)
def matte(nt):
    for n in nt.nodes:
        if n.type == "BSDF_PRINCIPLED":
            n.inputs["Roughness"].default_value = max(n.inputs["Roughness"].default_value, 0.5)
            n.inputs["Coat Weight"].default_value = 0.0
        if n.type == "GROUP" and n.node_tree: matte(n.node_tree)
for sl in body.material_slots:
    if sl.material and sl.material.node_tree: matte(sl.material.node_tree)
if VAR == "b":
    tint(lambda m, o: o == body, [body], (0.88, 0.70, 0.56))                      # light-olive skin
tint(lambda m, o: "hair" in o.name.lower() or HAIR in m.name.lower(), new, (0.16, 0.11, 0.08))   # near-black hair
for o in new:                                                                     # hair: matte, not a plastic helmet
    if HAIR in o.name.lower():
        for sl in o.material_slots:
            for n in (sl.material.node_tree.nodes if sl.material and sl.material.node_tree else []):
                if n.type == "BSDF_PRINCIPLED":
                    n.inputs["Roughness"].default_value = 0.78; n.inputs["Specular IOR Level"].default_value = 0.25
                    n.inputs["Coat Weight"].default_value = 0.0
# painted tee (logos removed, burnt orange)
tee = bpy.data.images.load(os.path.join(HERE, "tex", "sami_tee_diffuse.png"), check_existing=True)
for o in new:
    if "casualsuit06" in o.name.lower():
        for sl in o.material_slots:
            for n in (sl.material.node_tree.nodes if sl.material and sl.material.node_tree else []):
                if n.type == "TEX_IMAGE" and n.image and "diffuse" in n.image.filepath.lower():
                    n.image = tee; print("TEE", o.name)
tint(lambda m, o: "eyebrow" in o.name.lower() or "eyebrow" in m.name.lower(), new, (0.13, 0.09, 0.07))
for o in new:
    if o.type == "MESH" and "casualsuit" in o.name.lower():
        dm = o.modifiers.new("ClothOut", "DISPLACE"); dm.strength = 0.006; dm.mid_level = 0.0

allk = {}
for e in EXPR.values(): allk.update({k: 0.01 for k in e})
allk.update({"eyeBlinkLeft": 0.01, "eyeBlinkRight": 0.01})
FaceService.set_expression(body, allk)

bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="POSE")
D.relaxed_hands(arm); D.pose_arms(arm)
for sd, sx in (("L", 1), ("R", -1)):
    D.rot_world(arm, arm.pose.bones["upperleg01." + sd], Vector((0, 1, 0)), sx * 4.5)
    D.rot_world(arm, arm.pose.bones["foot." + sd], Vector((0, 1, 0)), -sx * 4.5)
bpy.ops.object.mode_set(mode="OBJECT"); bpy.context.view_layer.update()

def set_expr(name):
    want = EXPR[name]; jaw = 0.0
    for k in body.data.shape_keys.key_blocks:
        if not k.name.startswith("!ex-"): continue
        u = k.name[4:]; v = min(1.0, want.get(u, 0.0) * BOOST)
        if u == "jawOpen": jaw = v; v = jaw * 0.25            # the jaw BONE opens the mouth so the teeth follow
        k.value = v
    jb = arm.pose.bones["jaw"]; jb.matrix_basis.identity(); bpy.context.view_layer.update()
    hb = arm.pose.bones["head"]; left = (arm.matrix_world.to_3x3() @ hb.matrix.to_3x3() @ Vector((1, 0, 0))).normalized()
    D.rot_world(arm, jb, left, 17.0 * jaw); bpy.context.view_layer.update()

# ---------------------------------------------------------------- Mizwala studio: navy backdrop, orange key, cyan rim
import bmesh
NAVY = (0.019, 0.035, 0.075)                                   # ~ #26364f in linear, darkened
bg_m = bpy.data.materials.new("Backdrop"); b = bg_m.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (*NAVY, 1); b.inputs["Roughness"].default_value = 0.95
b.inputs["Emission Color"].default_value = (0.08, 0.13, 0.24, 1); b.inputs["Emission Strength"].default_value = 0.25
bm = bmesh.new(); prof = [(-6 + i * 0.5, 0.0) for i in range(12)]
for i in range(13):
    a = math.pi / 2 * i / 12; prof.append((1.0 + 2.5 * math.sin(a), 2.5 - 2.5 * math.cos(a)))
for i in range(1, 6): prof.append((3.5, 2.5 + i * 1.2))
cols = [[bm.verts.new((x, y, z)) for (y, z) in prof] for x in [-9 + i for i in range(19)]]
for a_, b_ in zip(cols, cols[1:]):
    for j in range(len(prof) - 1): bm.faces.new((a_[j], b_[j], b_[j + 1], a_[j + 1]))
me = bpy.data.meshes.new("Backdrop"); bm.to_mesh(me); bm.free(); me.shade_smooth()
bd = bpy.data.objects.new("Backdrop", me); scene.collection.objects.link(bd); me.materials.append(bg_m)
def area(name, loc, size, energy, color):
    l = bpy.data.lights.new(name, "AREA"); l.size = size; l.energy = energy; l.color = color
    o = bpy.data.objects.new(name, l); scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 1.45)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
area("Key", (-1.9, -2.6, 2.6), 1.2, 190, (1.0, 0.82, 0.66))     # warm key (#ff8a3d family, softened for skin)
area("Fill", (2.4, -2.4, 1.5), 3.0, 22, (0.75, 0.85, 1.0))
area("Rim", (1.5, 1.6, 2.4), 1.0, 170, (0.35, 0.82, 1.0))       # cyan rim (#5ad1ff family)
area("RimL", (-1.5, 1.5, 2.2), 1.0, 120, (0.35, 0.82, 1.0))
world = bpy.data.worlds.new("W"); scene.world = world
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.03, 0.05, 0.1, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.3
cam_d = bpy.data.cameras.new("Cam"); cam = bpy.data.objects.new("Cam", cam_d); scene.collection.objects.link(cam); scene.camera = cam
r = scene.render; r.engine = "CYCLES"; scene.cycles.samples = SAMPLES; scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6; scene.view_settings.view_transform = "AgX"; scene.view_settings.look = os.environ.get("LOOK", "AgX - Medium High Contrast")
if not os.environ.get("NOSAVE"): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "..", "renders", f"sami_{VAR}.blend"))

hz = (arm.matrix_world @ arm.pose.bones["head"].head)
for v in VIEWS:
    if v == "full":
        r.resolution_x = RESW; r.resolution_y = int(RESW * 16 / 9) // 2 * 2
        cam_d.lens = 50; top = hz.z + 0.12
        cam.location = (0.15, -top * 1.9 - 0.4, top * 0.62); tgt = Vector((0, 0, top * 0.5))
        set_expr("neutral")
    else:
        set_expr(v); h = hz + Vector((0, 0, 0.06))
        r.resolution_x = RESW; r.resolution_y = RESW
        cam_d.lens = 85; cam.location = h + Vector((0.14, -0.82, 0.02)); tgt = h - Vector((0, 0, 0.02))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    r.filepath = os.path.join(OUT, f"{VAR}_{HAIR}_{BROWS}_{v}.png"); bpy.ops.render.render(write_still=True); print("RENDERED", v, flush=True)
