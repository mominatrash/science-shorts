# ep30 aircraft in our toon style: the Beaufighter night fighter (Cunningham's type: two big radial engines ahead of a
# stubby nose, night-black paint, AI radar arrow aerials on the nose and wings, pilot canopy up front, radar operator's
# dome behind) and the bomber used in scenes 1-2. Forward = +Y.
import math
import bpy, bmesh
import mz
from mz import toon, obj, cube, cyl, sphere, empty, emit_mat, mat, Vector, Matrix

_M = {}


def M(fog):
    if _M: return _M
    T = lambda n, c: toon(n, c, fog=fog)
    _M.update(
        night=toon("bf_night", "#343a44", fog=fog, panels=(2.6, "#1f232a")), under=T("bf_under", "#181b20"), metal=T("bf_metal", "#3a414b"), prop=T("bf_prop", "#0f1114"),
        stencil=T("bf_stencil", "#e8e2d2"), orange=T("bf_orange", "#ff8a3d"), navy=T("bf_navy", "#1f2f52"), cyan=T("bf_cyan", "#5ad1ff"),
        glass=mat("bf_glass", "#a9c4e6", rough=0.35, spec=0.15, alpha=0.2), disc=mat("bf_disc", "#9aa3ad", rough=0.5, alpha=0.06),
        exhaust=emit_mat("bf_exh", "#ff7a2a", 2.5), bomb=toon("bomber", "#5b6573", fog=fog, panels=(2.2, "#424a56")), belly=T("belly", "#2a313c"),
        bglass=mat("bglass", "#8fa6c4", rough=0.1, coat=1.0, alpha=0.55))
    return _M


def _fuselage(prof, seg=48, squash=0.92):
    bm = bmesh.new(); rings = []
    for y, r, zc in prof:
        rings.append([bm.verts.new((squash * r * math.cos(2 * math.pi * k / seg), y, zc + r * math.sin(2 * math.pi * k / seg))) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    for ring, (y, r, zc) in ((rings[0], prof[0]), (rings[-1], prof[-1])):
        c = bm.verts.new((0, y, zc))
        for k in range(seg): bm.faces.new((c, ring[k], ring[(k + 1) % seg]))
    return bm


def _wing(span, chord, thick, tip, sweep=0.0, dihedral=0.0):
    bm = cube((span, chord, thick))
    for v in bm.verts:
        f = abs(v.co.x) / (span / 2)
        v.co.y = v.co.y * (1 - (1 - tip / chord) * f) - sweep * f
        v.co.z *= 1 - 0.4 * f; v.co.z += dihedral * f
    bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=thick * 0.45, segments=3, affect="EDGES", profile=0.5)
    return bm


def bf_r(y):
    if y > 3.6: return max(0.82 * math.sqrt(max(0.0, 1 - ((y - 3.6) / 1.45) ** 2)), 0.3)
    if y > -1.0: return 0.82
    return 0.82 - 0.58 * ((-1.0 - y) / 6.2) ** 1.1


def bf_zc(y):
    return 0.22 * ((-1.0 - y) / 6.2) ** 1.6 if y < -1.0 else 0.0


def bf_side(y, z, lift=0.012):
    """x of the left fuselage skin at (y, z) (fuselage squashed 0.92 in x)."""
    r = bf_r(y); dz = z - bf_zc(y)
    return -(0.92 * r * math.sqrt(max(0.0, 1 - (dz / r) ** 2)) + lift)


def beaufighter(name, fog, parent=None):
    """Returns dict: root, body, props, pilot_seat, op_seat, kill_marks (list, hidden scale 0), nose_tip."""
    m = M(fog); r = empty(name, parent); body = empty(name + "_body", r)
    prof = []
    import numpy as np
    for y in np.linspace(4.9, -7.2, 70):
        prof.append((float(y), bf_r(y), bf_zc(y)))
    # real cockpit openings: cut the skin under the pilot's canopy and the operator's dome
    fbm = _fuselage(prof)
    OPEN = ((1.95, 4.05, 0.40), (-1.85, -0.6, 0.42))
    cut = [f for f in fbm.faces if any(y0 < f.calc_center_median().y < y1 and f.calc_center_median().z > zc for y0, y1, zc in OPEN)]
    bmesh.ops.delete(fbm, geom=cut, context="FACES")
    obj(name + "_fus", fbm, m["night"], body, outline=0.03)
    tub = _M.get("tub") or toon("bf_tub", "#15171b", fog=fog); _M["tub"] = tub
    lea = _M.get("leather") or toon("bf_leather", "#5a3a26", fog=fog); _M["leather"] = lea
    for i, (y0, y1, zc) in enumerate(OPEN):
        yc, ly = (y0 + y1) / 2, (y1 - y0)
        t = mz.cube((1.1, ly, 0.9)); bmesh.ops.delete(t, geom=[f for f in t.faces if f.normal.z > 0.5], context="FACES")
        obj(f"{name}_tub{i}", t, tub, body, loc=(0, yc, 0.05), smooth=False)                       # dark cockpit well
        obj(f"{name}_coam{i}", mz.torus(1.0, 0.055, 48, 10), lea, body, loc=(0, yc, zc + 0.12), outline=0.01).scale = (0.6, ly / 2 + 0.02, 1)  # padded rim
    # instrument panel with glowing dials (pilot), radar set comes in scene 5
    obj(name + "_panel", cube((0.95, 0.1, 0.32), bevel=0.03), tub, body, loc=(0, 3.85, 0.42), rot=(math.radians(-18), 0, 0))
    for i, (gx, gz, c) in enumerate(((-0.3, 0.48, "#ff8a3d"), (0, 0.5, "#5ad1ff"), (0.3, 0.48, "#ff8a3d"), (-0.15, 0.36, "#5ad1ff"), (0.15, 0.36, "#ffd27a"))):
        obj(f"{name}_dial{i}", cyl(0.06, 0.02, 20), emit_mat(f"dial{i}", c, 2.2), body, loc=(gx, 3.79, gz), rot=(math.radians(72), 0, 0), smooth=False)
    obj(name + "_seat", cube((0.62, 0.14, 0.75), bevel=0.05), lea, body, loc=(0, 2.25, 0.1), outline=0.01)
    # bigger canopy so the pilot's head has room; upper half only
    cbm = sphere((0.66, 1.3, 0.95), 48, 24); mz.bisect_keep(cbm, (0, 0, 0.0), (0, 0, 1))
    obj(name + "_canopy", cbm, m["glass"], body, loc=(0, 3.0, 0.5))
    for k, yy in enumerate((1.95, 3.0)):
        f = math.sqrt(max(0.0, 1 - ((yy - 3.0) / 1.3) ** 2))
        obj(f"{name}_cfr{k}", mz.torus(1.0, 0.03, 40, 6, arc=0.5), m["metal"], body, loc=(0, yy, 0.5), rot=(math.radians(90), 0, 0)).scale = (0.66 * f, 0.95 * f, 1)
    dbm = sphere((0.6, 0.82, 0.85), 40, 20); mz.bisect_keep(dbm, (0, 0, 0.0), (0, 0, 1))
    obj(name + "_dome", dbm, m["glass"], body, loc=(0, -1.22, 0.5))
    obj(name + "_domefr", mz.torus(1.0, 0.03, 40, 6, arc=0.5), m["metal"], body, loc=(0, -1.22, 0.5), rot=(math.radians(90), 0, math.radians(90))).scale = (0.82, 0.85, 1)
    obj(name + "_wing", _wing(17.6, 3.0, 0.32, 1.5, 0.3, 0.55), m["night"], body, loc=(0, 0.6, -0.35), outline=0.03, smooth=False)
    obj(name + "_stab", _wing(5.6, 1.4, 0.16, 0.8, 0.2, 0.55), m["night"], body, loc=(0, -6.4, 0.25), outline=0.025, smooth=False)
    fin = cube((0.14, 1.9, 1.9), bevel=0.06)
    for v in fin.verts:
        if v.co.z > 0: v.co.y = v.co.y * 0.55 - 0.45
    obj(name + "_fin", fin, m["night"], body, loc=(0, -6.6, 1.25), outline=0.025, smooth=False)
    props = []
    for s in (-1, 1):  # big radials that stick out ahead of the nose
        x = s * 2.55
        obj(f"{name}_nac{s}", sphere((0.78, 3.2, 0.82), 32, 16), m["night"], body, loc=(x, 1.9, -0.25), outline=0.03)
        obj(f"{name}_cowl{s}", cyl(0.92, 1.1, 40, r2=0.86), m["under"], body, loc=(x, 5.15, -0.25), rot=(math.radians(-90), 0, 0), outline=0.03)
        obj(f"{name}_cowlring{s}", mz.torus(0.9, 0.06, 40, 8), m["metal"], body, loc=(x, 5.72, -0.25), rot=(math.radians(90), 0, 0))
        obj(f"{name}_spin{s}", cyl(0.3, 0.5, 24, r2=0.04), m["under"], body, loc=(x, 5.95, -0.25), rot=(math.radians(-90), 0, 0), outline=0.015)
        obj(f"{name}_exh{s}", sphere((0.1, 0.45, 0.08), 12, 6), m["exhaust"], body, loc=(x + s * 0.75, 4.2, -0.5))
        pr = empty(f"{name}_prop{s}", body, (x, 5.9, -0.25))
        for k in range(3):
            bl = obj(f"{name}_bl{s}{k}", cube((0.24, 0.05, 1.65), bevel=0.02), m["prop"], pr, smooth=False)
            bl.data.transform(Matrix.Translation((0, 0, 0.85))); bl.rotation_euler = (0, math.radians(120 * k), 0)
        obj(f"{name}_disc{s}", cyl(1.75, 0.01, 48), m["disc"], body, loc=(x, 5.91, -0.25), rot=(math.radians(90), 0, 0))
        props.append(pr)
        # AI radar aerials on the wing leading edge (arrow dipoles)
        for wx in (5.6,):
            a = empty(f"{name}_wae{s}", body, (s * wx, 1.75, -0.32))
            obj("rod", cyl(0.02, 0.6, 6), m["metal"], a, loc=(0, 0.3, 0), rot=(math.radians(-90), 0, 0), smooth=False)
            for q in (-1, 1): obj(f"barb{q}", cyl(0.015, 0.45, 6), m["metal"], a, loc=(0, 0.5, q * 0.15), rot=(math.radians(-90 + q * 35), 0, 0), smooth=False)
    nose = empty(name + "_noseaer", body, (0, 4.9, 0.0))   # the nose "arrowhead" transmitter aerial
    obj("rod", cyl(0.025, 0.9, 6), m["metal"], nose, loc=(0, 0.45, 0), rot=(math.radians(-90), 0, 0), smooth=False)
    for q in (-1, 1): obj(f"arrow{q}", cyl(0.02, 0.55, 6), m["metal"], nose, loc=(q * 0.16, 0.75, 0), rot=(math.radians(-90), 0, math.radians(q * 35)), smooth=False)
    # Mizwala roundel + codes on the left side, and the 20 kill marks under the cockpit (hidden until animated)
    for i, (rad, mm) in enumerate(((0.55, m["orange"]), (0.38, m["navy"]), (0.2, m["cyan"]))):
        obj(f"{name}_rnd{i}", cyl(rad, 0.02, 40), mm, body, loc=(bf_side(-3.2, 0.12) - i * 0.006, -3.2, 0.12), rot=(0, math.radians(90), 0), smooth=False)
    mz.label("MZ", body, (bf_side(-1.9, 0.1, 0.02), -1.9, 0.1), (math.radians(90), 0, math.radians(-90)), 0.55, "#c9c2b0")
    mz.label("A", body, (bf_side(-4.4, 0.08, 0.02), -4.4, 0.08), (math.radians(90), 0, math.radians(-90)), 0.55, "#c9c2b0")
    mz.label("mizwala.ar", body, (bf_side(-5.6, 0.12, 0.02), -5.6, 0.12), (math.radians(90), 0, math.radians(-93)), 0.15, "#9a978c")
    kills = []
    for i in range(20):
        row, col = divmod(i, 5)
        ky, kz = 2.8 - col * 0.36, 0.26 - row * 0.17
        k = empty(f"{name}_kill{i}", body, (bf_side(ky, kz), ky, kz)); k.rotation_euler = (0, math.radians(-90), 0)
        # side-view bomber silhouette (local X = up, local Y = forward): long cigar body, thin wing, small twin fin
        obj("kf", sphere((0.018, 0.15, 0.004), 16, 6), m["stencil"], k, smooth=False)
        fin = cube((0.042, 0.026, 0.008))
        for v in fin.verts:
            if v.co.x > 0: v.co.y -= 0.03
        obj("kfin", fin, m["stencil"], k, loc=(0.028, -0.13, 0), smooth=False)
        obj("kwing", cube((0.012, 0.11, 0.008)), m["stencil"], k, loc=(-0.004, 0.01, 0), smooth=False)
        obj("keng", sphere((0.016, 0.04, 0.004), 12, 6), m["stencil"], k, loc=(-0.022, 0.045, 0), smooth=False)
        k.scale = (0, 0, 0); kills.append(k)
    return dict(root=r, body=body, props=props, pilot_seat=Vector((0, 2.95, -0.3)), op_seat=Vector((0, -1.3, -0.52)), kills=kills)


def bomber(name, fog, parent=None):
    m = M(fog); r = empty(name, parent); body = empty(name + "_body", r)
    obj(name + "_fus", sphere((0.95, 7.8, 1.0), 40, 20), m["bomb"], body, outline=0.06)
    obj(name + "_belly", sphere((0.8, 6.5, 0.55), 32, 16), m["belly"], body, loc=(0, 0.3, -0.5), outline=0.05)
    obj(name + "_nose", sphere((0.85, 1.6, 0.85), 24, 12), m["bglass"], body, loc=(0, 6.5, 0.05))
    for k in range(5):
        obj(f"{name}_rib{k}", mz.torus(0.8 - 0.1 * k, 0.03, 32, 6), m["belly"], body, loc=(0, 5.9 + 0.35 * k, 0.05), rot=(math.radians(90), 0, 0))
    obj(name + "_canopy", sphere((0.6, 1.4, 0.55), 24, 12), m["bglass"], body, loc=(0, 3.6, 0.75))
    w = cube((21, 2.8, 0.32), bevel=0.12)
    for v in w.verts: v.co.y *= 1 - 0.45 * abs(v.co.x) / 10.5; v.co.y -= 0.12 * abs(v.co.x)
    obj(name + "_wing", w, m["bomb"], body, loc=(0, 1.0, -0.15), outline=0.06, smooth=False)
    props, engines = [], []
    for s in (-1, 1):
        obj(f"{name}_eng{s}", sphere((0.72, 2.6, 0.75), 24, 12), m["bomb"], body, loc=(s * 3.7, 1.9, -0.1), outline=0.05)
        obj(f"{name}_cowl{s}", mz.torus(0.62, 0.12, 24, 8), m["belly"], body, loc=(s * 3.7, 4.25, -0.1), rot=(math.radians(90), 0, 0))
        obj(f"{name}_exh{s}", sphere((0.12, 0.5, 0.1), 12, 6), m["exhaust"], body, loc=(s * 4.4, 2.6, -0.2))
        pr = empty(f"{name}_prop{s}", body, (s * 3.7, 4.55, -0.1))
        for k in range(3):
            bl = obj(f"{name}_bl{s}{k}", cube((0.22, 0.05, 1.5), bevel=0.02), m["prop"], pr, smooth=False)
            bl.data.transform(Matrix.Translation((0, 0, 0.75))); bl.rotation_euler = (0, math.radians(120 * k), 0)
        obj(f"{name}_disc{s}", cyl(1.55, 0.01, 40), m["disc"], body, loc=(s * 3.7, 4.56, -0.1), rot=(math.radians(90), 0, 0))
        props.append(pr); engines.append(Vector((s * 3.7, 1.9, 0.4)))
        obj(f"{name}_fin{s}", cube((0.22, 1.6, 2.4), bevel=0.08), m["bomb"], body, loc=(s * 3.2, -6.9, 1.1), outline=0.05, smooth=False)
    obj(name + "_stab", cube((6.8, 1.4, 0.22), bevel=0.08), m["bomb"], body, loc=(0, -6.8, 0.3), outline=0.05, smooth=False)
    return dict(root=r, body=body, props=props, engines=engines)


def engine_fire(name, parent, loc, scale=1.0):
    """Toon flame (orange tongues + yellow core) + warm point light; animate g.scale for size."""
    g = empty(name, parent, loc); g.scale = (scale,) * 3
    fo = emit_mat("flame", "#ff5a14", 2.6); fc = emit_mat("flamec", "#ffa630", 3.4)
    for k in range(6):
        a = 2 * math.pi * k / 6; rr = 0.35 if k else 0
        obj(f"{name}_f{k}", cyl(0.42, 1.6 + 0.8 * (k == 0), 10, r2=0.03), fo, g, loc=(math.cos(a) * rr, -0.4, math.sin(a) * rr * 0.4 + 0.5), rot=(math.radians(-70), 0, 0), smooth=False)
        obj(f"{name}_c{k}", cyl(0.22, 0.9 + 0.5 * (k == 0), 10, r2=0.03), fc, g, loc=(math.cos(a) * rr, -0.2, math.sin(a) * rr * 0.4 + 0.4), rot=(math.radians(-70), 0, 0), smooth=False)
    li = mz.link(bpy.data.objects.new(name + "_l", bpy.data.lights.new(name + "_l", "POINT")), g)
    li.data.color = mz.lin("#ff7a2a")[:3]; li.data.shadow_soft_size = 1.0; li.data.energy = 0
    return g, li
