# Mizwala stylized-3D test shot (8 s): night flight over clouds in rain, searchlight beam,
# camera glides from a wide rear view into the cockpit, our own pilot turns to camera.
# Mizwala identity: navy night (#26364f -> #0a0f18), orange #ff8a3d / cyan #5ad1ff accents only.
# Self-contained: builds the scene and renders frames in one run (animation is a frame handler).
# blender -b -P toon_cockpit.py -- <out_dir> <width> <frames: 1,60,120 | a-b> [samples=16] [save.blend]
import bpy, bmesh, math, sys, os, time
import numpy as np
from mathutils import Vector, Matrix, Euler

A = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(A[0] if A else "renders/test")
W = int(A[1]) if len(A) > 1 else 540
SPEC = A[2] if len(A) > 2 else "1,60,120,180,240"
SMP = int(A[3]) if len(A) > 3 else 16
SAVE = A[4] if len(A) > 4 else ""
FPS, NF = 30, 240
T = NF / FPS

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rng = np.random.default_rng(11)


def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


# ---------------------------------------------------------------- materials
def mat(name, col, rough=0.55, metal=0.0, emit=None, es=0.0, alpha=1.0, coat=0.0, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(col)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Specular IOR Level"].default_value = spec
    if emit:
        b.inputs["Emission Color"].default_value = lin(emit); b.inputs["Emission Strength"].default_value = es
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha; m.surface_render_method = "BLENDED"; m.use_backface_culling = True
    if coat:
        b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.08
    return m


def emit_mat(name, col, strength, additive=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(col); e.inputs[1].default_value = strength
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    if additive:
        tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
        nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], o.inputs[0])
        m.surface_render_method = "BLENDED"
    else:
        nt.links.new(e.outputs[0], o.inputs[0])
    return m


OUTL = emit_mat("outline", "#0a0f18", 1.0); OUTL.use_backface_culling = True
# the outline shell must never cast shadows (it encloses the mesh and would darken it)
_nt = OUTL.node_tree; _e = _nt.nodes["Emission"]; _o = _nt.nodes["Material Output"]
_lp = _nt.nodes.new("ShaderNodeLightPath"); _tr = _nt.nodes.new("ShaderNodeBsdfTransparent"); _mx = _nt.nodes.new("ShaderNodeMixShader")
_nt.links.new(_lp.outputs["Is Shadow Ray"], _mx.inputs[0]); _nt.links.new(_e.outputs[0], _mx.inputs[1]); _nt.links.new(_tr.outputs[0], _mx.inputs[2])
_nt.links.new(_mx.outputs[0], _o.inputs[0])
for _k in ("use_backface_culling_shadow",):
    try: setattr(OUTL, _k, True)
    except Exception: pass


def plane_paint():
    # olive airframe with soft panel lines
    m = mat("airframe", "#6b7a52", rough=0.5, metal=0.25, coat=0.15)
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sep.inputs[0])
    add = nt.nodes.new("ShaderNodeMath"); add.operation = "ADD"; nt.links.new(sep.outputs[2], add.inputs[0]); nt.links.new(sep.outputs[0], add.inputs[1])
    com = nt.nodes.new("ShaderNodeCombineXYZ"); nt.links.new(sep.outputs[1], com.inputs[0]); nt.links.new(add.outputs[0], com.inputs[1])
    br = nt.nodes.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 1.6; br.inputs["Mortar Size"].default_value = 0.007
    br.inputs["Mortar Smooth"].default_value = 0.4; br.inputs["Brick Width"].default_value = 1.4; br.inputs["Row Height"].default_value = 0.55
    br.inputs["Color1"].default_value = lin("#6b7a52"); br.inputs["Color2"].default_value = lin("#647249"); br.inputs["Mortar"].default_value = lin("#424c30")
    nt.links.new(com.outputs[0], br.inputs["Vector"]); nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    return m


def cloud_mat():
    m = mat("cloud", "#dfe5f7", rough=1.0, spec=0.1)
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]; out = nt.nodes["Material Output"]
    cam = nt.nodes.new("ShaderNodeCameraData")
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = 25; mr.inputs[2].default_value = 230
    nt.links.new(cam.outputs["View Distance"], mr.inputs[0])
    fog = nt.nodes.new("ShaderNodeEmission"); fog.inputs[0].default_value = lin("#2a3b58"); fog.inputs[1].default_value = 1.0
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mr.outputs[0], mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(fog.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def beam_mat(length):
    # additive light cone: bright at the lamp, fading along the length and toward the soft edges
    m = bpy.data.materials.new("beam"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    m.surface_render_method = "BLENDED"; m.use_backface_culling = False
    tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sep.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = length
    mr.inputs[3].default_value = 1; mr.inputs[4].default_value = 0; nt.links.new(sep.outputs[2], mr.inputs[0])
    pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 1.6; nt.links.new(mr.outputs[0], pw.inputs[0])
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.35
    inv = nt.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    sq = nt.nodes.new("ShaderNodeMath"); sq.operation = "POWER"; sq.inputs[1].default_value = 2.5; nt.links.new(inv.outputs[0], sq.inputs[0])
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; nt.links.new(pw.outputs[0], mul.inputs[0]); nt.links.new(sq.outputs[0], mul.inputs[1])
    k = nt.nodes.new("ShaderNodeMath"); k.operation = "MULTIPLY"; k.inputs[1].default_value = 2.2; nt.links.new(mul.outputs[0], k.inputs[0])
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = lin("#fff1d8"); nt.links.new(k.outputs[0], e.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1])
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(ad.outputs[0], o.inputs[0])
    return m


# ---------------------------------------------------------------- geometry helpers
def link(o, parent=None):
    sc.collection.objects.link(o)
    if parent is not None: o.parent = parent
    return o


def obj(name, bm, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), outline=0.0, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth()
    o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot
    me.materials.append(m)
    if outline > 0:
        me.materials.append(OUTL)
        s = o.modifiers.new("ol", "SOLIDIFY"); s.thickness = outline; s.offset = 1; s.use_flip_normals = True
        s.use_rim = False; s.material_offset = 1
    return link(o, parent)


def empty(name, parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None); e.location = loc; return link(e, parent)


def sphere(r=(1, 1, 1), seg=48, ring=24):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=1)
    bmesh.ops.scale(bm, vec=Vector(r), verts=bm.verts); return bm


def cube(s, bevel=0.0, seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=Vector(s), verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=bevel, segments=seg, affect="EDGES", profile=0.5)
    return bm


def cyl(r, h, seg=32, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return bm


def torus(R, r, seg=48, s2=12, arc=1.0):
    bm = bmesh.new(); rows = []; n = seg if arc >= 1 else seg + 1
    for i in range(n):
        a = 2 * math.pi * arc * i / seg
        rows.append([bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
                     for b in (2 * math.pi * j / s2 for j in range(s2))])
    m = seg if arc >= 1 else seg
    for i in range(m):
        for j in range(s2):
            bm.faces.new((rows[i][j], rows[(i + 1) % n][j], rows[(i + 1) % n][(j + 1) % s2], rows[i][(j + 1) % s2]))
    return bm


def bisect_keep(bm, co, no, keep_positive=True):
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_inner=keep_positive, clear_outer=not keep_positive)
    return bm


def capsule(p, q, r, name, m, parent, outline=0.0):
    p, q = Vector(p), Vector(q); d = q - p; L = d.length
    bm = cyl(r, L, seg=20); bmesh.ops.translate(bm, vec=(0, 0, L / 2), verts=bm.verts)
    for z in (0, L):
        bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=r, matrix=Matrix.Translation((0, 0, z)))
    o = obj(name, bm, m, parent, loc=p, outline=outline)
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return o


# ---------------------------------------------------------------- materials palette
M_AIR = plane_paint()
M_DARK = mat("dark_metal", "#2b2f33", rough=0.4, metal=0.7)
M_GLASS = mat("glass", "#d6ecff", rough=0.02, alpha=0.06, spec=0.6)
M_FRAME = mat("frame", "#4a5638", rough=0.45, metal=0.3)
M_ORANGE = mat("brand_orange", "#ff8a3d", rough=0.4, coat=0.3)
M_CYAN = mat("brand_cyan", "#5ad1ff", rough=0.35, coat=0.3)
M_NAVY = mat("navy", "#151f30", rough=0.5)
M_SKIN = mat("skin", "#f0c39a", rough=0.55, coat=0.05)
M_NOSE = mat("nose", "#e9a985", rough=0.5)
M_WHITE = mat("eye_white", "#f6f4ee", rough=0.25, coat=0.6)
M_PUPIL = mat("pupil", "#141414", rough=0.15, coat=1.0)
M_HAIR = mat("brow", "#3a2417", rough=0.7)
M_LEATHER = mat("leather", "#7a4a2a", rough=0.5, coat=0.25)
M_JACKET = mat("jacket", "#5a3a26", rough=0.6)
M_GOG_LENS = mat("goggle_lens", "#5ad1ff", rough=0.05, emit="#5ad1ff", es=0.6, coat=1.0)
M_BRASS = mat("brass", "#b8873b", rough=0.3, metal=1.0)
M_RED_L = emit_mat("nav_red", "#ff4d5e", 8); M_GRN_L = emit_mat("nav_green", "#59ff9c", 8)
M_LAMP = emit_mat("lamp", "#fff1d8", 30)
M_STAR = emit_mat("star", "#dfe9ff", 4); M_MOON = emit_mat("moon", "#e8f0ff", 6)
M_RAIN = emit_mat("rain", "#a9c4ff", 0.16, additive=True)
M_DISC = mat("prop_disc", "#b9c2c9", rough=0.4, alpha=0.06)
M_GAUGE_O = emit_mat("gauge_o", "#ff8a3d", 3); M_GAUGE_C = emit_mat("gauge_c", "#5ad1ff", 3)

# ---------------------------------------------------------------- airplane
PLANE = empty("plane_root")


def fuselage():
    seg, prof = 72, []
    for y in np.linspace(4.45, -6.3, 90):
        if y > 3.1: r = 0.95 * math.sqrt(max(0.0, 1 - ((y - 3.1) / 1.45) ** 2)); r = max(r, 0.42)
        elif y > -1.5: r = 0.95 + 0.03 * math.sin((y + 1.5) / 4.6 * math.pi)
        else: r = 0.95 - 0.73 * ((-1.5 - y) / 4.8) ** 1.25
        zc = 0.38 * ((-1.5 - y) / 4.8) ** 2 if y < -1.5 else 0.0
        prof.append((y, r, zc))
    bm = bmesh.new(); rings = []
    for y, r, zc in prof:
        rings.append([bm.verts.new((0.93 * r * math.cos(2 * math.pi * k / seg), y, zc + r * math.sin(2 * math.pi * k / seg))) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    for ring, (y, r, zc) in ((rings[0], prof[0]), (rings[-1], prof[-1])):
        c = bm.verts.new((0, y, zc))
        for k in range(seg): bm.faces.new((c, ring[k], ring[(k + 1) % seg]))
    return bm


obj("fuselage", fuselage(), M_AIR, PLANE, outline=0.018)


def wing(span, chord, thick, tip_chord):
    bm = cube((span, chord, thick))
    for v in bm.verts:
        f = abs(v.co.x) / (span / 2)
        k = 1 - (1 - tip_chord / chord) * f
        v.co.y = v.co.y * k - 0.35 * f * chord * 0.5
        v.co.z *= (1 - 0.45 * f)
        v.co.z += 0.18 * f  # dihedral
    bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=thick * 0.45, segments=4, affect="EDGES", profile=0.5)
    return bm


obj("wing", wing(14.0, 2.3, 0.2, 1.1), M_AIR, PLANE, loc=(0, 0.6, -0.45), outline=0.02)
obj("stab", wing(4.6, 0.95, 0.1, 0.5), M_AIR, PLANE, loc=(0, -5.6, 0.35), outline=0.015)
fin = cube((0.1, 1.3, 1.3), bevel=0.04)
for v in fin.verts:
    if v.co.z > 0: v.co.y -= 0.45; v.co.y *= 0.7
obj("fin", fin, M_AIR, PLANE, loc=(0, -5.75, 1.1), outline=0.015)
# nav lights on the wing tips
obj("nav_l", sphere((0.09,) * 3, 16, 8), M_RED_L, PLANE, loc=(-7.0, 0.25, -0.27))
obj("nav_r", sphere((0.09,) * 3, 16, 8), M_GRN_L, PLANE, loc=(7.0, 0.25, -0.27))

# Mizwala roundel (brand colours) on the fuselage side
for i, (r, m) in enumerate(((0.5, M_ORANGE), (0.35, M_NAVY), (0.2, M_CYAN))):
    obj(f"roundel{i}", cyl(r, 0.02, 48), m, PLANE, loc=(-0.905 - i * 0.008, -2.4, 0.25), rot=(0, math.radians(90), 0), smooth=False)
for i, (r, m) in enumerate(((0.38, M_ORANGE), (0.26, M_NAVY), (0.14, M_CYAN))):
    obj(f"wroundel{i}", cyl(r, 0.01, 48), m, PLANE, loc=(-4.9, 0.25, -0.24 + i * 0.006), smooth=False)

# propeller
obj("spinner", cyl(0.42, 0.8, 40, r2=0.03), M_ORANGE, PLANE, loc=(0, 4.8, 0), rot=(math.radians(-90), 0, 0), outline=0.012)
obj("cowl_ring", torus(0.5, 0.06, 48, 12), M_DARK, PLANE, loc=(0, 4.42, 0), rot=(math.radians(90), 0, 0))
PROP = empty("prop", PLANE, loc=(0, 4.62, 0))
for i in range(3):
    bl = cube((0.2, 0.05, 1.55), bevel=0.02)
    for v in bl.verts: v.co.x *= (1 - 0.35 * abs(v.co.z) / 0.8)
    o = obj(f"blade{i}", bl, M_DARK, PROP, loc=(0, 0, 0), outline=0.01)
    o.data.transform(Matrix.Translation((0, 0, 0.85))); o.rotation_euler = (0, math.radians(120 * i), 0)
obj("prop_disc", cyl(1.7, 0.004, 64), M_DISC, PLANE, loc=(0, 4.63, 0), rot=(math.radians(90), 0, 0))

# searchlight under the left wing + light cone
obj("lamp_house", cyl(0.2, 0.45, 32), M_DARK, PLANE, loc=(-2.6, 1.15, -0.72), rot=(math.radians(-90), 0, 0), outline=0.01)
obj("lamp_glass", cyl(0.17, 0.02, 32), M_LAMP, PLANE, loc=(-2.6, 1.39, -0.72), rot=(math.radians(-90), 0, 0))
BL = 34.0
bm = cyl(0.17, BL, 48, r2=4.2); bmesh.ops.translate(bm, vec=(0, 0, BL / 2), verts=bm.verts)
bm_faces_caps = [f for f in bm.faces if len(f.verts) > 4]; bmesh.ops.delete(bm, geom=bm_faces_caps, context="FACES")
beam = obj("beam", bm, beam_mat(BL), PLANE, loc=(-2.6, 1.4, -0.72), rot=(math.radians(-96), 0, math.radians(4)))
spot = bpy.data.lights.new("spot", "SPOT"); spot.energy = 3000; spot.color = lin("#fff1d8")[:3]
spot.spot_size = math.radians(14); spot.spot_blend = 0.6; spot.shadow_soft_size = 0.1
so = link(bpy.data.objects.new("spot", spot), PLANE); so.location = (-2.6, 1.42, -0.72); so.rotation_euler = (math.radians(84), 0, math.radians(4))

# canopy: glass dome + frame lattice
can = sphere((0.8, 1.55, 1.12), 48, 24); bisect_keep(can, (0, 0, 0.0), (0, 0, 1))
obj("canopy", can, M_GLASS, PLANE, loc=(0, 1.3, 0.9))
CR = (0.8, 1.55, 1.12)
for i, yo in enumerate((-0.75, 1.15)):
    k = math.sqrt(1 - (yo / CR[1]) ** 2)
    obj(f"hoop{i}", torus(1.0, 0.035 / max(k, 0.3), 64, 8), M_FRAME, PLANE, loc=(0, 1.3 + yo, 0.9), rot=(math.radians(90), 0, 0)).scale = (CR[0] * k, CR[2] * k, 1)
obj("spine", torus(1.0, 0.03, 64, 8), M_FRAME, PLANE, loc=(0, 1.3, 0.9), rot=(0, math.radians(90), 0)).scale = (CR[2], CR[1], 1)
obj("canopy_rim", torus(1.0, 0.045, 64, 10), M_FRAME, PLANE, loc=(0, 1.3, 0.91)).scale = (0.81, 1.57, 1.0)

# instrument panel
obj("panel", cube((0.95, 0.12, 0.38), bevel=0.03), M_NAVY, PLANE, loc=(0, 2.35, 1.12), rot=(math.radians(-15), 0, 0))
for i, (x, z, m) in enumerate(((-0.3, 1.2, M_GAUGE_O), (0, 1.22, M_GAUGE_C), (0.3, 1.2, M_GAUGE_O), (-0.15, 1.05, M_GAUGE_C), (0.15, 1.05, M_GAUGE_O))):
    obj(f"gauge{i}", cyl(0.075, 0.02, 24), m, PLANE, loc=(x, 2.28, z), rot=(math.radians(75), 0, 0))
    obj(f"bezel{i}", torus(0.08, 0.012, 24, 8), M_BRASS, PLANE, loc=(x, 2.27, z), rot=(math.radians(75), 0, 0))
cpl = bpy.data.lights.new("cockpit", "POINT"); cpl.energy = 40; cpl.color = lin("#ff9a52")[:3]; cpl.shadow_soft_size = 0.25
link(bpy.data.objects.new("cockpit_light", cpl), PLANE).location = (0.15, 2.05, 1.25)

fl = bpy.data.lights.new("face_key", "AREA"); fl.energy = 30; fl.size = 0.6; fl.color = lin("#ffe2c4")[:3]
flo = link(bpy.data.objects.new("face_key", fl), PLANE); flo.location = (-0.9, 2.6, 2.1)
flo.rotation_mode = "QUATERNION"; flo.rotation_quaternion = (Vector((0, 1.2, 1.6)) - Vector(flo.location)).normalized().to_track_quat("-Z", "Y")
# ---------------------------------------------------------------- pilot: Mizwala toon character (white ball head, 2D ink face)
def toon(name, col, dark=0.55, mid=0.8):
    # 3-step toon shading tinted by the real light colour, like our Remotion toon kit
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    d = nt.nodes.new("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = (1, 1, 1, 1)
    s2 = nt.nodes.new("ShaderNodeShaderToRGB"); nt.links.new(d.outputs[0], s2.inputs[0])
    rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.interpolation = "CONSTANT"; el = rp.color_ramp.elements
    el[0].position = 0.0; el[0].color = (dark, dark, dark, 1); el[1].position = 0.5; el[1].color = (1, 1, 1, 1)
    e = el.new(0.13); e.color = (mid, mid, mid, 1)
    nt.links.new(s2.outputs[0], rp.inputs[0])
    m1 = nt.nodes.new("ShaderNodeMix"); m1.data_type = "RGBA"; m1.blend_type = "MULTIPLY"; m1.inputs[0].default_value = 1
    m1.inputs[6].default_value = lin(col); nt.links.new(rp.outputs[0], m1.inputs[7])
    tint = nt.nodes.new("ShaderNodeMix"); tint.data_type = "RGBA"; tint.blend_type = "MULTIPLY"; tint.inputs[0].default_value = 1
    tint.inputs[6].default_value = lin(col); nt.links.new(s2.outputs[0], tint.inputs[7])
    sc_ = nt.nodes.new("ShaderNodeVectorMath"); sc_.operation = "SCALE"; sc_.inputs[3].default_value = 0.22; nt.links.new(tint.outputs[2], sc_.inputs[0])
    sc2 = nt.nodes.new("ShaderNodeVectorMath"); sc2.operation = "SCALE"; sc2.inputs[3].default_value = 0.8; nt.links.new(m1.outputs[2], sc2.inputs[0])
    ad = nt.nodes.new("ShaderNodeVectorMath"); ad.operation = "ADD"; nt.links.new(sc2.outputs[0], ad.inputs[0]); nt.links.new(sc_.outputs[0], ad.inputs[1])
    em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(ad.outputs[0], em.inputs[0])
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(em.outputs[0], o.inputs[0])
    return m


T_HEAD = toon("t_head", "#f4f4f0"); T_JACKET = toon("t_jacket", "#6b4429"); T_HELMET = toon("t_helmet", "#7d4c2c")
T_SCARF = toon("t_scarf", "#ff8a3d"); T_SEAT = toon("t_seat", "#3a2a22")
INK = emit_mat("ink", "#080808", 1.0); GLINT = emit_mat("glint", "#ffffff", 1.6)
HR = 0.3

PIL = empty("pilot", PLANE, loc=(0, 1.15, 0.88))
obj("seat_back", cube((0.6, 0.12, 0.85), bevel=0.05), T_SEAT, PIL, loc=(0, -0.36, 0.22), outline=0.012)
obj("torso", sphere((0.2, 0.18, 0.3)), T_JACKET, PIL, loc=(0, 0, 0.08), outline=0.014)
obj("scarf", torus(0.11, 0.05, 32, 12), T_SCARF, PIL, loc=(0, 0.0, 0.36), outline=0.01)
tail = capsule((0.08, 0.06, 0.36), (0.2, 0.16, 0.12), 0.04, "scarf_tail", T_SCARF, PIL, outline=0.01)
for s in (-1, 1):  # our style: black stick arms, ball hands
    capsule((s * 0.17, 0.0, 0.24), (s * 0.27, 0.22, -0.06), 0.022, f"uarm{s}", INK, PIL)
    capsule((s * 0.27, 0.22, -0.06), (s * 0.08, 0.48, 0.0), 0.022, f"farm{s}", INK, PIL)
    obj(f"hand{s}", sphere((0.05,) * 3, 24, 12), INK, PIL, loc=(s * 0.08, 0.48, 0.0))
obj("stick", cyl(0.025, 0.4, 16), M_DARK, PIL, loc=(0, 0.5, -0.12))
NECK = empty("neck", PIL, loc=(0, 0.02, 0.38))
HEAD = empty("head", NECK, loc=(0, 0, 0.3))
obj("head_mesh", sphere((HR,) * 3, 64, 32), T_HEAD, HEAD, outline=0.014)


def feature(name, a, b, m, outline=0.0):
    return obj(name, sphere((a, b, 0.004), 32, 8), m, HEAD, outline=outline)


def place(o, az, el, roll=0.0, lift=0.003):
    az, el = math.radians(az), math.radians(el)
    n = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
    o.location = n * (HR + lift)
    q = n.to_track_quat("Z", "Y"); q = q @ Euler((0, 0, math.radians(roll))).to_quaternion()
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q


EYES = [feature(f"eye{s}", 0.034, 0.05, INK) for s in (-1, 1)]
GLINTS = [feature(f"glint{s}", 0.011, 0.011, GLINT) for s in (-1, 1)]
BROWS = [feature(f"brow{s}", 0.062, 0.016, INK) for s in (-1, 1)]
MOUTH = feature("mouth", 0.04, 0.008, INK)
# leather flying helmet + goggles + small ear flaps
hel = sphere((HR + 0.016,) * 3, 64, 32); bisect_keep(hel, (0, 0, 0.04), (0, -0.75, 1))
obj("helmet", hel, T_HELMET, HEAD, outline=0.012)
for s in (-1, 1):
    fl_ = obj(f"flap{s}", sphere((0.03, 0.09, 0.11)), T_HELMET, HEAD, outline=0.01); fl_.location = (s * 0.3, -0.03, -0.06)
    capsule((s * 0.29, 0.0, -0.15), (s * 0.12, 0.17, -0.25), 0.01, f"strap{s}", INK, HEAD)
    g = obj(f"goggle{s}", torus(0.06, 0.018, 32, 10), M_BRASS, HEAD, outline=0.006); place(g, s * 17, 50, 0, 0.03)
    lz = obj(f"lens{s}", sphere((0.055, 0.055, 0.016)), M_GOG_LENS, g)
capsule((-0.035, 0.0, 0.0), (0.035, 0.0, 0.0), 0.013, "goggle_bridge", M_BRASS, HEAD).location = (0, 0.21, 0.245)


def face(t, turn, blink, raise_):
    look = 2.5 * math.sin(t * 2.3) * (1 - turn) - 1.5 * turn
    for i, s in enumerate((-1, 1)):
        place(EYES[i], s * 15 + look, 6); EYES[i].scale = (1, 1 - 0.9 * blink, 1)
        place(GLINTS[i], s * 15 + look + 1.8, 9.5, 0, 0.012); GLINTS[i].scale = (1, 1 - blink, 1)
        up = (4.0 if s < 0 else 0.0) * raise_
        roll = -s * 13 if s > 0 else 13 - 20 * raise_  # inner ends down = serious; left brow lifts on the turn
        place(BROWS[i], s * 16, 18 + up, roll)
    place(MOUTH, -1.5 * raise_, -20, 4 * raise_)


# ---------------------------------------------------------------- sky, moon, stars, clouds, rain
world = bpy.data.worlds.new("night"); sc.world = world; world.use_nodes = True; nt = world.node_tree
bg = nt.nodes["Background"]; bg.inputs[1].default_value = 1.0
tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Generated"], sp.inputs[0])
mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -0.25; mr.inputs[2].default_value = 0.7; nt.links.new(sp.outputs[2], mr.inputs[0])
ramp = nt.nodes.new("ShaderNodeValToRGB"); el = ramp.color_ramp.elements
el[0].position = 0.0; el[0].color = lin("#151f30"); el[1].position = 1.0; el[1].color = lin("#0a0f18")
e2 = el.new(0.27); e2.color = lin("#2c3e5c")
nt.links.new(mr.outputs[0], ramp.inputs[0]); nt.links.new(ramp.outputs[0], bg.inputs[0])

link(bpy.data.objects.new("moon", bpy.data.meshes.new("moon_m")))
mo = bpy.data.objects["moon"]; bm = sphere((16,) * 3, 48, 24); bm.to_mesh(mo.data); bm.free(); mo.data.materials.append(M_MOON)
mo.location = (-210, 430, 170)
st = bmesh.new()
for i in range(420):
    d = Vector((rng.uniform(-1, 1), rng.uniform(-0.3, 1), rng.uniform(0.08, 1))).normalized() * 650
    bmesh.ops.create_icosphere(st, subdivisions=1, radius=float(rng.uniform(0.5, 1.4)), matrix=Matrix.Translation(d))
obj("stars", st, M_STAR, None, smooth=False)

M_CLOUD = cloud_mat()
CLOUDS = []


def cloud_bm(size):
    bm = bmesh.new()
    for i in range(int(rng.integers(6, 10))):
        r = size * rng.uniform(0.4, 0.95)
        c = (rng.uniform(-1.5, 1.5) * size, rng.uniform(-1.0, 1.0) * size, rng.uniform(0.0, 0.45) * size)
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r, matrix=Matrix.Translation(c) @ Matrix.Diagonal((1, 1, 0.8, 1)))
    for v in bm.verts: v.co.z = max(v.co.z, -0.15 * size)
    return bm


for i in range(70):
    y0 = rng.uniform(-80, 220); x = rng.uniform(-70, 60); size = rng.uniform(2.5, 6.5)
    z = rng.uniform(-11, -6.5) if abs(x) < 35 else rng.uniform(-9, 2)
    o = obj(f"cloud{i}", cloud_bm(size), M_CLOUD, None, loc=(x, y0, z), rot=(0, 0, rng.uniform(0, 6.28)))
    CLOUDS.append((o, y0))
# distant cloud bank on the horizon
for i in range(18):
    o = obj(f"bank{i}", cloud_bm(rng.uniform(14, 24)), M_CLOUD, None, loc=(rng.uniform(-260, 220), rng.uniform(300, 380), rng.uniform(-30, -12)))

NR, RB, RC = 750, np.array([26.0, 30.0, 16.0]), np.array([-4.0, 1.0, 2.0])
RV = np.array([0.0, -26.0, -17.0]); RD = RV / np.linalg.norm(RV); RL = 0.55
rain_p0 = rng.uniform(0, 1, (NR, 3)) * RB
u = np.cross(RD, [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(RD, u)
OFF = np.array([0.0035 * (math.cos(a) * u + math.sin(a) * w) for a in (0, 2.094, 4.189)])
rbm = bmesh.new()
for i in range(NR):
    vs = [rbm.verts.new((0, 0, 0)) for _ in range(6)]
    for k in range(3):
        k2 = (k + 1) % 3; rbm.faces.new((vs[k], vs[k2], vs[3 + k2], vs[3 + k]))
RAIN = obj("rain", rbm, M_RAIN, None, smooth=False)


def rain_update(t, plane_pos):
    c = plane_pos + RC - RB / 2 + np.mod(rain_p0 + RV * t, RB)
    top = c[:, None, :] + OFF[None, :, :]
    bot = top + RD * RL
    co = np.concatenate([top, bot], axis=1).reshape(-1)
    RAIN.data.vertices.foreach_set("co", co.astype(np.float32)); RAIN.data.update()


for o in bpy.data.objects:
    if o.type == "MESH" and (o.name.startswith(("canopy", "hoop", "spine", "rain", "stars", "cloud", "bank", "beam", "prop_disc", "moon"))):
        o.visible_shadow = False
try: sc.eevee.shadow_pool_size = "1024"
except Exception as ex: print("skip pool", ex)
# ---------------------------------------------------------------- lights
def sun(name, col, energy, frm, angle=2.0):
    l = bpy.data.lights.new(name, "SUN"); l.energy = energy; l.color = lin(col)[:3]; l.angle = math.radians(angle)
    o = link(bpy.data.objects.new(name, l)); o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = (-Vector(frm)).normalized().to_track_quat("-Z", "Y"); return o


sun("moon_key", "#b4c7ff", 2.6, (-1.0, 1.4, 1.6), 3)
sun("cyan_rim", "#5ad1ff", 3.0, (1.2, -1.0, 0.5), 2)
sun("warm_fill", "#ff9a52", 0.35, (0.3, 1.0, -0.3), 10)

# ---------------------------------------------------------------- camera
camd = bpy.data.cameras.new("cam"); CAM = link(bpy.data.objects.new("cam", camd)); sc.camera = CAM
camd.sensor_fit = "VERTICAL"; camd.sensor_height = 24; camd.clip_start = 0.05; camd.clip_end = 2000
camd.dof.use_dof = True; camd.dof.focus_object = HEAD

KEYS = [  # (camera, look-at) relative to the plane
    ((-10.5, -11.0, 5.2), (0.0, 0.5, 0.3)),
    ((-7.8, -3.5, 4.2), (0.0, 1.0, 0.9)),
    ((-4.8, 0.4, 3.2), (0.0, 1.3, 1.4)),
    ((-2.9, 2.3, 2.3), (0.0, 1.3, 1.6)),
    ((-2.1, 2.9, 1.95), (0.0, 1.25, 1.55)),
    ((-1.9, 2.75, 1.9), (0.0, 1.25, 1.55)),
]


def cr(P, u):
    n = len(P) - 1; s = min(max(u, 0), 1) * n; i = min(int(s), n - 1); f = s - i
    p0, p1, p2, p3 = (Vector(P[max(i - 1, 0)]), Vector(P[i]), Vector(P[i + 1]), Vector(P[min(i + 2, n)]))
    return 0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f ** 3)


def ss(a, b, x):
    x = min(max((x - a) / (b - a), 0), 1); return x * x * (3 - 2 * x)


# ---------------------------------------------------------------- animation (frame handler)
def update(scene, *_):
    t = (scene.frame_current - 1) / FPS
    bob = Vector((0.0, 0.0, 0.14 * math.sin(t * 1.4)))
    PLANE.location = bob; PLANE.rotation_euler = (math.radians(1.2 * math.sin(t * 1.1)), math.radians(2.2 * math.sin(t * 0.8)), 0)
    PROP.rotation_euler = (0, 2 * math.pi * 2.35 * t, 0)
    for o, y0 in CLOUDS:
        o.location.y = ((y0 - 13.0 * t + 80) % 300) - 80
    rain_update(t, np.array(bob))
    # camera: always moving, eases into the close-up
    u = t / T; e = 0.35 * u + 0.65 * ss(0, 1, u)
    cpos = cr([k[0] for k in KEYS], e) + bob * 0.6; look = cr([k[1] for k in KEYS], e) + bob
    CAM.location = cpos
    CAM.rotation_euler = (look - cpos).to_track_quat("-Z", "Y").to_euler()
    CAM.rotation_euler.y += math.radians(1.5 * math.sin(t * 0.9))  # slight dutch drift
    camd.lens = 20 + 8 * ss(0.15, 0.95, u)
    camd.dof.aperture_fstop = 9.0 - 6.8 * ss(0.45, 0.95, u)
    # pilot: scans ahead, then turns to camera, one brow up (serious, knowing look)
    turn = ss(5.2, 6.1, t)
    NECK.rotation_euler = (math.radians(5 * turn + 2 * math.sin(t * 2.1) * (1 - turn)), 0,
                           math.radians(-8 * math.sin(t * 1.3) * (1 - turn) + 50 * turn))
    HEAD.rotation_euler = (0, math.radians(3 * math.sin(t * 1.7) * (1 - turn) - 4 * turn), 0)
    blink = max(0.0, 1 - abs(t - 3.1) / 0.09) if abs(t - 3.1) < 0.09 else (max(0.0, 1 - abs(t - 7.3) / 0.09) if abs(t - 7.3) < 0.09 else 0.0)
    face(t, turn, blink, ss(6.3, 6.7, t))
    TAILQ.rotation_euler = (math.radians(6 * math.sin(t * 9)), 0, math.radians(8 * math.sin(t * 7.3)))


tail.rotation_mode = "QUATERNION"; TAILQ = empty("scarf_flutter", PIL, loc=(0.08, 0.06, 0.36))
q = tail.rotation_quaternion.copy(); tail.parent = TAILQ; tail.location = (0, 0, 0); tail.rotation_quaternion = q
bpy.app.handlers.frame_change_pre.append(update)

# ---------------------------------------------------------------- render settings
r = sc.render
ids = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
r.engine = next(e for e in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE") if e in ids)
ee = sc.eevee
RT = os.environ.get("MZ_RT", "1") == "1"  # screen-space raytracing (glass reflections); off = faster
for k, v in (("taa_render_samples", SMP), ("use_shadows", True), ("use_raytracing", RT), ("ray_tracing_method", "SCREEN"),
             ("shadow_ray_count", 2), ("shadow_step_count", 8), ("use_gtao", True)):
    try: setattr(ee, k, v)
    except Exception as ex: print("skip", k, ex)
r.resolution_x = W; r.resolution_y = int(W * 16 / 9) // 2 * 2; r.resolution_percentage = 100
r.fps = FPS; sc.frame_start = 1; sc.frame_end = NF; r.image_settings.file_format = "PNG"
vs = sc.view_settings; vs.view_transform = "AgX"
for look in ("AgX - Punchy", "Punchy", "AgX - Medium High Contrast"):
    try: vs.look = look; break
    except Exception: pass
vs.exposure = 0.75

if SAVE:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(SAVE))

frames = []
for part in SPEC.split(","):
    if "-" in part: a_, b_ = map(int, part.split("-")); frames += range(a_, b_ + 1)
    elif part: frames.append(int(part))
os.makedirs(OUT, exist_ok=True)
for f in frames:
    p = os.path.join(OUT, f"k_{f:04d}.png")
    if os.path.exists(p): continue
    t0 = time.time(); sc.frame_set(f); r.filepath = p; bpy.ops.render.render(write_still=True)
    print(f"FRAME {f} {time.time() - t0:.1f}s", flush=True)
print("DONE")
