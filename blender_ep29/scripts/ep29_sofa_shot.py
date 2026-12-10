# ep29 shot test: Sami seated in the living room at night, right hand on his aching cheek, pain face.
# Built on top of room_sit.py's baked file (uses its seated pose at the last frame).
#   blender -b renders/doc_room_sit.blend -P ep29_sofa_shot.py -- <out_png> <samples> <width> [shot]
# shot: close (face + hand, f/2.8) | medium (waist up)
import bpy, math, os, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else "renders/sofa.png")
SAMPLES = int(argv[1]) if len(argv) > 1 else 32
WIDTH = int(argv[2]) if len(argv) > 2 else 540
SHOT = argv[3] if len(argv) > 3 else "close"
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); import doc_pose as D
sc = bpy.context.scene
arm = D.get_arm(); P = arm.pose.bones; body = bpy.data.objects.get("Sami_body") or D.get_body(); cam = bpy.data.objects["Cam"]
def upd(): bpy.context.view_layer.update()
def wp(v): return arm.matrix_world @ v

# ---------------------------------------------------------------- freeze the seated pose at the last frame
F = sc.frame_end; sc.frame_set(F); upd()
CHANGED = [f"{b}.{s}" for b in ("shoulder01", "upperarm01", "upperarm02", "lowerarm01", "lowerarm02", "wrist") for s in ("R", "L")] + \
          [f"finger{f_}-{j}.R" for f_ in "12345" for j in (1, 2, 3)] + ["neck01", "neck02", "head", "spine05"]
basis = {n: P[n].matrix_basis.copy() for n in CHANGED if n in P}
act = arm.animation_data.action if arm.animation_data else None
def drop_fcurves(action, pred):
    if not action: return
    try:
        curves = list(action.fcurves)
        for fc in curves:
            if pred(fc.data_path): action.fcurves.remove(fc)
    except AttributeError:                                     # Blender 5 layered actions
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for fc in list(bag.fcurves):
                        if pred(fc.data_path): bag.fcurves.remove(fc)
drop_fcurves(act, lambda p: any(f'pose.bones["{n}"]' in p for n in CHANGED))
for n, m in basis.items(): P[n].matrix_basis = m
cam.animation_data_clear()
upd()

# ---------------------------------------------------------------- right hand up to the right cheek (two-bone solve + CCD, from kitchen_shots.reach)
def reach(sd, Wt, pole):
    u1, u2, l1, l2 = (P[f"{b}.{sd}"] for b in ("upperarm01", "upperarm02", "lowerarm01", "lowerarm02"))
    upd(); a = u1.length + u2.length; b = l1.length + l2.length
    S = wp(u1.head); u = Wt - S; d = min(u.length, a + b - 0.003); dn = u.normalized()
    x = (a * a - b * b + d * d) / (2 * d); h = math.sqrt(max(0.0, a * a - x * x))
    pl = (pole - dn * pole.dot(dn)).normalized(); E = S + dn * x + pl * h
    D.aim(arm, u1, E - S); D.aim(arm, u2, E - S); upd(); D.aim(arm, l1, Wt - wp(l1.head))
    for _ in range(4):
        for bone, chain in ((u1, (u1, u2)), (l1, (l1,))):
            upd(); o = wp(bone.head); wr = wp(l2.tail)
            q = (wr - o).rotation_difference(Wt - o)
            for bb in chain:
                upd(); M = arm.matrix_world @ bb.matrix
                bb.matrix = arm.matrix_world.inverted() @ Matrix.Translation(o) @ q.to_matrix().to_4x4() @ Matrix.Translation(-o) @ M
    upd()

yaw = arm.rotation_euler.z
fwd = Vector((math.sin(yaw), -math.cos(yaw), 0)); left = Vector((math.cos(yaw), math.sin(yaw), 0))
head0 = wp(P["head"].head)
def curl_R(deg1=8, deg2=12, deg3=8, fingers="2345"):
    for f_ in fingers:
        for j, deg in ((1, deg1), (2, deg2), (3, deg3)):
            pb = P.get(f"finger{f_}-{j}.R")
            if pb: D.rot_world(arm, pb, (arm.matrix_world.to_3x3() @ pb.matrix.to_3x3() @ Vector((1, 0, 0))).normalized(), deg)
    upd()
def prop_box(name, size, col, emit=None):
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); ob.scale = size
    m = bpy.data.materials.new(name); bs = m.node_tree.nodes["Principled BSDF"]; bs.inputs["Base Color"].default_value = (*col, 1)
    bs.inputs["Roughness"].default_value = 0.25
    if emit: bs.inputs["Emission Color"].default_value = (*emit[0], 1); bs.inputs["Emission Strength"].default_value = emit[1]
    me.materials.append(m); return ob
if SHOT in ("close", "medium", "phone"):
    # head tips toward the sore side and drops a little, palm on the right cheek
    D.rot_world(arm, P["neck02"], fwd, -6); D.rot_world(arm, P["head"], fwd, -7); D.rot_world(arm, P["head"], left, 6)
    D.rot_world(arm, P["spine05"], left, 5); upd()
    eyeR = wp(P["eye.R"].head)
    jaw = eyeR - left * 0.068 + Vector((0, 0, -0.07)) - fwd * 0.025
    Wt = jaw + Vector((0, 0, -0.10)) - left * 0.035 - fwd * 0.01
    reach("R", Wt, -left * 0.6 + Vector((0, 0, -0.9)) - fwd * 0.3)
    wb = P["wrist.R"]; D.aim(arm, wb, (jaw + Vector((0, 0, 0.05)) - left * 0.01 - wp(wb.head)).normalized()); upd()
    ax = (wp(wb.tail) - wp(wb.head)).normalized(); D.rot_world(arm, wb, ax, float(os.environ.get("TWIST", "90"))); upd()
    curl_R()
elif SHOT == "apple":
    D.rot_world(arm, P["head"], left, -3); upd()
upd()
head = wp(P["head"].head)
# hands rest ON the thighs (room_sit's target sank into the jeans): lift until every hand joint clears the jeans by 1.5 cm
jeans = next(o for o in bpy.data.objects if o.type == "MESH" and "casualsuit" in o.name.lower())
def jeans_top(p):
    dg = bpy.context.evaluated_depsgraph_get(); je = jeans.evaluated_get(dg); Mi = jeans.matrix_world.inverted()
    o = Mi @ Vector((p.x, p.y, p.z + 0.5)); d = (Mi.to_3x3() @ Vector((0, 0, -1))).normalized()
    hit, loc, *_ = je.ray_cast(o, d, distance=1.0)
    return (jeans.matrix_world @ loc).z if hit else None
def rest_on_thigh(sd, sx):
    H = wp(P[f"upperleg01.{sd}"].head); K = wp(P[f"lowerleg01.{sd}"].head)
    top = H + (K - H) * 0.88 + Vector((0, 0, 0.14)) + left * 0.01 * sx
    pts = [f"lowerarm02.{sd}", f"wrist.{sd}"] + [f"finger{f_}-{j}.{sd}" for f_ in "12345" for j in (1, 2, 3)]
    for it in range(8):
        reach(sd, top, left * 0.8 * sx - fwd * 0.4 + Vector((0, 0, -0.3)))
        wl = P[f"wrist.{sd}"]; D.aim(arm, wl, ((K - H).normalized() + Vector((0, 0, -0.18))).normalized()); upd()
        worst = 0.0
        for n_ in pts:
            pb = P.get(n_)
            if not pb: continue
            for p in (wp(pb.head), wp(pb.tail)):
                z = jeans_top(p)
                if z is not None: worst = max(worst, z + 0.015 - p.z)
        if worst <= 0.001: break
        top = top + Vector((0, 0, worst))
    print("REST", sd, "clear after", it)
rest_on_thigh("L", 1)
if SHOT == "apple": rest_on_thigh("R", -1)
print("HAND", tuple(round(v, 3) for v in wp(P["lowerarm02.R"].tail)))

# ---------------------------------------------------------------- pain face (jaw bone + face units, x1.6 like the skill)
def sym(**kw):
    out = {}
    for k, v in kw.items():
        if k.endswith("_"): out[k[:-1] + "Left"] = v; out[k[:-1] + "Right"] = v
        else: out[k] = v
    return out
PAIN = dict(sym(browInnerUp=0.75, browDown_=0.55, eyeSquint_=0.35, cheekSquint_=0.6, noseSneer_=0.55,
                mouthStretch_=0.45, mouthFrown_=0.35, mouthPress_=0.2, jawOpen=0.08),
            mouthUpperUpRight=0.55, cheekSquintRight=0.75, eyeSquintRight=0.5, mouthRight=0.2)
FACES = {"close": PAIN, "medium": PAIN,
         "phone": dict(sym(jawOpen=0.45, mouthStretch_=0.3, mouthLowerDown_=0.35, browInnerUp=0.7, browDown_=0.2, eyeLookDown_=0.35, eyeSquint_=0.15), browOuterUpLeft=0.4, eyeLookInLeft=0.3, eyeLookOutRight=0.3),
         "apple": sym(jawOpen=0.28, mouthSmile_=0.4, cheekSquint_=0.3, eyeSquint_=0.15, browInnerUp=0.2)}
FACE = FACES[SHOT]; JAW = [0.0]
for ob in bpy.data.objects:                         # body + any proxy (lashes, brows) that carries face keys
    if ob.type != "MESH" or not ob.data.shape_keys: continue
    ks = ob.data.shape_keys
    if ks.animation_data and ks.animation_data.action: drop_fcurves(ks.animation_data.action, lambda p: True)
    for k in ks.key_blocks:
        if not k.name.startswith("!ex-"): continue
        u = k.name[4:]; v = min(1.0, FACE.get(u, 0.0) * 1.6)
        if u == "jawOpen": JAW[0] = max(JAW[0], v); v *= 0.25
        k.value = v
upd()

jb = P["jaw"]; jb.matrix_basis.identity(); upd()          # mouth opens with the jaw BONE so the teeth follow
D.rot_world(arm, jb, (arm.matrix_world.to_3x3() @ P["head"].matrix.to_3x3() @ Vector((1, 0, 0))).normalized(), 17.0 * JAW[0]); upd()

# ---------------------------------------------------------------- night lighting in the Mizwala palette
for n in ("Sun", "CeilFill", "CamFill"):
    o = bpy.data.objects.get(n)
    if o: o.hide_render = True
wf = bpy.data.objects.get("WindowFill")
if wf: wf.data.energy = 8; wf.data.color = (0.35, 0.5, 1.0)              # moonlight through the window
def area(name, loc, target, size, energy, col):
    l = bpy.data.lights.new(name, "AREA"); l.size = size; l.energy = energy; l.color = col
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
def point(name, loc, energy, col, radius=0.08):
    l = bpy.data.lights.new(name, "POINT"); l.energy = energy; l.color = col; l.shadow_soft_size = radius
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc; return o
hc = head
area("TVGlow", hc + fwd * 1.6 + left * 0.5 + Vector((0, 0, -0.15)), hc, 0.9, 55, (0.35, 0.82, 1.0))      # cyan TV light (#5ad1ff)
point("Lamp", hc - left * 0.9 + fwd * 0.25 + Vector((0, 0, 0.1)), 14, (1.0, 0.55, 0.24))                  # warm lamp (#ff8a3d)
area("RimBack", hc - fwd * 0.9 + left * 0.6 + Vector((0, 0, 0.5)), hc, 0.6, 25, (0.35, 0.82, 1.0))
w = sc.world.node_tree.nodes.get("Background")
w.inputs["Color"].default_value = (0.01, 0.018, 0.04, 1); w.inputs["Strength"].default_value = 0.05
sc.view_settings.exposure = float(os.environ.get("EXPO", "-1.6"))
for o in bpy.data.objects:
    if o.type == "LIGHT" and o.name.startswith(("Area", "Point", "Spot")) : o.hide_render = True
for m in bpy.data.materials:                     # night: the sky card behind the window goes dark navy, ceiling globe off
    if not m.node_tree: continue
    for n in m.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED" and m.name in ("Sky", "modern_ceiling_globe"):
            n.inputs["Emission Strength"].default_value = 0.25 if m.name == "Sky" else 0.0
            if m.name == "Sky": n.inputs["Emission Color"].default_value = (0.03, 0.06, 0.16, 1)
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"

# ---------------------------------------------------------------- camera
cd = cam.data; cd.dof.use_dof = True
if SHOT in ("phone", "apple"):
    tgt = head + Vector((0, 0, -0.08)) + fwd * 0.08
    cd.lens = 60 if SHOT == "phone" else 50
    cam.location = tgt + fwd * (1.0 if SHOT == "phone" else 1.15) + left * (0.45 if SHOT == "phone" else 0.4) + Vector((0, 0, 0.05))
    cd.dof.aperture_fstop = 2.8
elif SHOT == "close":
    tgt = head + Vector((0, 0, -0.1))
    cd.lens = 55; cam.location = tgt + fwd * 1.25 - left * 0.42 + Vector((0, 0, 0.06))
    cd.dof.aperture_fstop = 2.8
else:
    tgt = head + Vector((0, 0, -0.25))
    cd.lens = 40; cam.location = tgt + fwd * 1.9 + left * 0.55 + Vector((0, 0, 0.05))
    cd.dof.aperture_fstop = 4.0
cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
cd.dof.focus_distance = (wp(P["eye.L"].head) - cam.location).length
r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
r.resolution_x = WIDTH; r.resolution_y = int(WIDTH * 16 / 9) // 2 * 2; r.use_motion_blur = False
NF = int(os.environ.get("ANIM", "0"))
if NF:
    import anim_helpers as AH
    def apple_bite(s, e):                      # jaw open -> bite closes on "تعض" (~1 s in) -> stays closed, smile grows
        jb = P["jaw"]; key = "rotation_quaternion" if jb.rotation_mode == "QUATERNION" else "rotation_euler"
        opened = jb.matrix_basis.copy(); jb.keyframe_insert(key, frame=s); jb.keyframe_insert(key, frame=s + 24)
        jb.matrix_basis.identity(); jb.keyframe_insert(key, frame=s + 31); jb.keyframe_insert(key, frame=e)
    AH.animate(sc, cam, arm, None, sc.frame_end + 1, NF, push=0.10 if SHOT != "medium" else 0.18,
               blink_at=int(NF * 0.55), extra=apple_bite if SHOT == "apple" else None)
    r.fps = 30
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "renders", f"ep29_{SHOT}_anim.blend")); print("SAVED ANIM", sc.frame_start, sc.frame_end)
else:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "renders", f"ep29_{SHOT}.blend"))
    r.filepath = OUT; bpy.ops.render.render(write_still=True); print("RENDERED", OUT)
