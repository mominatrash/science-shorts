# ep29: turn a posed still into a short moving shot (Zack rule: one eased push-in, no pan/shake),
# face eases into the expression, random-free blinks, gentle breathing/head drift.
import bpy, math
from mathutils import Vector

def _ease(fc_owner):
    ad = fc_owner.animation_data
    if not ad or not ad.action: return
    act = ad.action
    curves = []
    try: curves = list(act.fcurves)
    except AttributeError:
        for layer in act.layers:
            for strip in layer.strips:
                for bag in strip.channelbags: curves += list(bag.fcurves)
    for fc in curves:
        for kp in fc.keyframe_points: kp.interpolation = "BEZIER"; kp.easing = "AUTO"

def animate(sc, cam, arm, face, start, n, push=0.12, onset=10, blink_at=None, extra=None):
    """face: dict unit->value (already x1.6 applied by caller? no: raw, we apply 1.6 here)
    start: first frame number, n: number of frames, push: metres the camera moves toward its target."""
    end = start + n - 1
    sc.frame_start = start; sc.frame_end = end
    # ---- camera: eased dolly along its view axis
    fwd = (cam.matrix_world.to_3x3() @ Vector((0, 0, -1))).normalized()
    p1 = cam.location.copy(); p0 = p1 - fwd * push
    cam.location = p0; cam.keyframe_insert("location", frame=start)
    cam.location = p1; cam.keyframe_insert("location", frame=end)
    cam.data.dof.keyframe_insert("focus_distance", frame=end)
    cam.data.dof.focus_distance += push; cam.data.dof.keyframe_insert("focus_distance", frame=start)
    cam.data.dof.focus_distance -= push
    _ease(cam)
    # ---- face: from 35% to full over `onset` frames, blink once
    for ob in bpy.data.objects:
        if ob.type != "MESH" or not ob.data.shape_keys: continue
        for k in ob.data.shape_keys.key_blocks:
            if not k.name.startswith("!ex-"): continue
            u = k.name[4:]; v = k.value
            if u.startswith("eyeBlink"):
                base = v
                k.value = base; k.keyframe_insert("value", frame=start)
                if blink_at is not None:
                    b = start + blink_at
                    for df, vv in ((0, base), (2, 1.0), (3, 1.0), (6, base)):
                        k.value = vv; k.keyframe_insert("value", frame=b + df)
                k.value = base; k.keyframe_insert("value", frame=end)
                continue
            k.value = v * 0.35; k.keyframe_insert("value", frame=start)
            k.value = v; k.keyframe_insert("value", frame=start + onset); k.keyframe_insert("value", frame=end)
        _ease(ob.data.shape_keys)
    # ---- breathing: spine05 rocks ~1 deg, head drifts ~1.5 deg over the shot
    P = arm.pose.bones
    for name, amp in (("spine05", 1.0), ("head", 1.5)):
        pb = P.get(name)
        if not pb: continue
        pb.rotation_mode = "QUATERNION" if pb.rotation_mode == "QUATERNION" else pb.rotation_mode
        base = pb.matrix_basis.copy()
        for i, f in enumerate((start, (start + end) // 2, end)):
            ang = math.radians(amp * (-0.5, 0.5, -0.2)[i])
            from mathutils import Matrix
            pb.matrix_basis = base @ Matrix.Rotation(ang, 4, "X")
            pb.keyframe_insert("rotation_quaternion" if pb.rotation_mode == "QUATERNION" else "rotation_euler", frame=f)
        pb.matrix_basis = base
    if extra: extra(start, end)
    _ease(arm)
    print("ANIM", start, end)
