# ep29: natural hand grips. Pose the HAND first (curled fingers), then put the prop INSIDE the grip and push it
# until no finger joint is inside it (props follow the hand, like the skill's knife/onion rule).
import bpy, math
from mathutils import Vector, Matrix, Quaternion

GRIPS = {   # local-X curl per joint (deg): finger1 = thumb
    "phone": {"1": (25, 18, 12), "2": (48, 52, 30), "3": (55, 58, 32), "4": (60, 60, 34), "5": (64, 60, 34)},
    "apple": {"1": (30, 22, 16), "2": (34, 40, 26), "3": (38, 44, 28), "4": (42, 46, 30), "5": (46, 48, 30)},
}

def upd(): bpy.context.view_layer.update()

def set_grip(arm, side, name):
    P = arm.pose.bones
    for f, angs in GRIPS[name].items():
        for j, a in zip((1, 2, 3), angs):
            pb = P.get(f"finger{f}-{j}.{side}")
            if pb: pb.rotation_mode = "XYZ"; pb.rotation_euler = (math.radians(a), 0, 0)
    upd()

def _wp(arm, v): return arm.matrix_world @ v

def hand_frame(arm, side):
    """palm centre, palm normal (out of the palm, toward where the fingers curl), finger direction, across-the-hand"""
    P = arm.pose.bones
    W = _wp(arm, P[f"wrist.{side}"].head)
    K2 = _wp(arm, P[f"finger2-1.{side}"].head); K3 = _wp(arm, P[f"finger3-1.{side}"].head); K5 = _wp(arm, P[f"finger5-1.{side}"].head)
    tip = _wp(arm, P[f"finger3-3.{side}"].tail)
    fdir = (K3 - W).normalized(); across = (K2 - K5).normalized()
    n = fdir.cross(across).normalized()
    if (tip - K3).dot(n) < 0: n = -n
    C = W + (K3 - W) * 0.78
    return C, n, fdir, across

def finger_points(arm, side):
    P = arm.pose.bones; pts = []
    for f in "12345":
        for j in (1, 2, 3):
            pb = P.get(f"finger{f}-{j}.{side}")
            if pb: pts += [_wp(arm, pb.head), _wp(arm, pb.tail)]
    for j in range(4):                                  # extra samples along each bone (joints alone miss the middle)
        pass
    return pts

def rotate_bone_world(arm, pb, q, pivot):
    M = arm.matrix_world @ pb.matrix
    R = Matrix.Translation(pivot) @ q.to_matrix().to_4x4() @ Matrix.Translation(-pivot)
    pb.matrix = arm.matrix_world.inverted() @ R @ M; upd()

def orient_hand(arm, side, want_up, want_n):
    """turn the wrist so the fingers point along want_up and the palm faces want_n"""
    pb = arm.pose.bones[f"wrist.{side}"]; piv = _wp(arm, pb.head)
    for _ in range(3):
        C, n, fdir, across = hand_frame(arm, side)
        rotate_bone_world(arm, pb, fdir.rotation_difference(want_up.normalized()), piv)
        C, n, fdir, across = hand_frame(arm, side)
        a = n - fdir * n.dot(fdir); b = want_n - fdir * want_n.dot(fdir)
        if a.length > 1e-5 and b.length > 1e-5:
            rotate_bone_world(arm, pb, a.normalized().rotation_difference(b.normalized()), piv)

def fit_box(obj, half, arm, side, clearance=0.008, iters=30):
    """push a box prop (half extents in its local axes) along the palm normal until no finger point is inside it"""
    C, n, fdir, across = hand_frame(arm, side)
    pts = finger_points(arm, side)
    for _ in range(iters):
        upd(); Mi = obj.matrix_world.normalized().inverted(); worst = 0.0
        for p in pts:
            l = Mi @ p
            inside = [half[i] + clearance - abs(l[i]) for i in range(3)]
            if min(inside) > 0: worst = max(worst, min(inside))
        if worst <= 1e-4: break
        obj.location = obj.location + n * min(worst + 0.001, 0.01)
    return worst

def fit_sphere(obj, r, arm, side, clearance=0.008, iters=40):
    C, n, fdir, across = hand_frame(arm, side)
    pts = finger_points(arm, side)
    for _ in range(iters):
        upd(); c = obj.matrix_world.translation; worst = 0.0
        for p in pts:
            d = (p - c).length
            if d < r + clearance: worst = max(worst, r + clearance - d)
        if worst <= 1e-4: break
        obj.location = obj.location + n * min(worst + 0.001, 0.01)
    return worst
