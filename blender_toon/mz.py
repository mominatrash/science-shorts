# Mizwala stylized-3D kit for Blender (EEVEE): materials, toon shading, ink outlines, geometry helpers,
# our toon characters (white ball head + 2D ink face, stick arms/legs, outfits), camera spline, render loop.
# Scene scripts: sys.path.insert(0, dirname(__file__)); import mz; mz.reset(); ... ; mz.render_cli(update_fn)
import bpy, bmesh, math, sys, os, time
import numpy as np
from mathutils import Vector, Matrix, Euler

sc = None
OUTL = INK = GLINT = None
_MATS = {}


def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


# ---------------------------------------------------------------- materials
def mat(name, col, rough=0.55, metal=0.0, emit=None, es=0.0, alpha=1.0, coat=0.0, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(col); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal; b.inputs["Specular IOR Level"].default_value = spec
    if emit: b.inputs["Emission Color"].default_value = lin(emit); b.inputs["Emission Strength"].default_value = es
    if alpha < 1: b.inputs["Alpha"].default_value = alpha; m.surface_render_method = "BLENDED"; m.use_backface_culling = True
    if coat: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.08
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


def no_shadow(m):
    # emission/ink shells must not cast shadows (an outline shell encloses the mesh and would darken it)
    nt = m.node_tree; out = nt.nodes["Material Output"]; src = out.inputs[0].links[0].from_socket
    lp = nt.nodes.new("ShaderNodeLightPath"); tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Shadow Ray"], mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def toon(name, col, dark=0.55, mid=0.8, print_img=None, print_box=(0.0, 0.36, 0.24, 0.15), fog=None, panels=None):
    """3-step toon shading tinted a little by the real light colour (like our Remotion toon kit).
    print_img: RGBA png printed INTO the fabric colour (front, +Y), box = (center x, center z, width, height) in object space."""
    key = ("toon", name, col, print_img, fog, panels)
    if key in _MATS: return _MATS[key]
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
    if panels:  # (scale, line colour): riveted panel lines on aircraft skins (object space)
        tc0 = nt.nodes.new("ShaderNodeTexCoord"); sp0 = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc0.outputs["Object"], sp0.inputs[0])
        ad0 = nt.nodes.new("ShaderNodeMath"); ad0.operation = "ADD"; nt.links.new(sp0.outputs[2], ad0.inputs[0]); nt.links.new(sp0.outputs[0], ad0.inputs[1])
        cb0 = nt.nodes.new("ShaderNodeCombineXYZ"); nt.links.new(sp0.outputs[1], cb0.inputs[0]); nt.links.new(ad0.outputs[0], cb0.inputs[1])
        br0 = nt.nodes.new("ShaderNodeTexBrick"); br0.inputs["Scale"].default_value = panels[0]; br0.inputs["Mortar Size"].default_value = 0.006
        br0.inputs["Brick Width"].default_value = 1.6; br0.inputs["Row Height"].default_value = 0.6; br0.inputs["Mortar Smooth"].default_value = 0.2
        br0.inputs["Color1"].default_value = lin(col); br0.inputs["Color2"].default_value = lin(col); br0.inputs["Mortar"].default_value = lin(panels[1])
        nt.links.new(cb0.outputs[0], br0.inputs["Vector"])
        nt.links.new(br0.outputs["Color"], m1.inputs[6]); nt.links.new(br0.outputs["Color"], tint.inputs[6])
    if print_img:
        cx, cz, pw, ph = print_box
        tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sp.inputs[0])
        def lin_map(sock, c, w):
            m_ = nt.nodes.new("ShaderNodeMapRange"); m_.inputs[1].default_value = c - w / 2; m_.inputs[2].default_value = c + w / 2
            m_.inputs[3].default_value = 0; m_.inputs[4].default_value = 1; m_.clamp = False; nt.links.new(sock, m_.inputs[0]); return m_.outputs[0]
        cb = nt.nodes.new("ShaderNodeCombineXYZ")
        nt.links.new(lin_map(sp.outputs[0], cx, -pw), cb.inputs[0])   # mirrored so it reads correctly from the front
        nt.links.new(lin_map(sp.outputs[2], cz, ph), cb.inputs[1])
        img = nt.nodes.new("ShaderNodeTexImage"); img.image = bpy.data.images.load(os.path.abspath(print_img), check_existing=True)
        img.extension = "CLIP"; img.interpolation = "Cubic"; nt.links.new(cb.outputs[0], img.inputs[0])
        front = nt.nodes.new("ShaderNodeMath"); front.operation = "GREATER_THAN"; front.inputs[1].default_value = 0.0
        nt.links.new(sp.outputs[1], front.inputs[0])
        am = nt.nodes.new("ShaderNodeMath"); am.operation = "MULTIPLY"; nt.links.new(img.outputs["Alpha"], am.inputs[0]); nt.links.new(front.outputs[0], am.inputs[1])
        fab = nt.nodes.new("ShaderNodeMix"); fab.data_type = "RGBA"; fab.inputs[6].default_value = lin(col)
        nt.links.new(am.outputs[0], fab.inputs[0]); nt.links.new(img.outputs["Color"], fab.inputs[7])
        nt.links.new(fab.outputs[2], m1.inputs[6]); nt.links.new(fab.outputs[2], tint.inputs[6])
    a = nt.nodes.new("ShaderNodeVectorMath"); a.operation = "SCALE"; a.inputs[3].default_value = 0.22; nt.links.new(tint.outputs[2], a.inputs[0])
    b = nt.nodes.new("ShaderNodeVectorMath"); b.operation = "SCALE"; b.inputs[3].default_value = 0.8; nt.links.new(m1.outputs[2], b.inputs[0])
    ad = nt.nodes.new("ShaderNodeVectorMath"); ad.operation = "ADD"; nt.links.new(b.outputs[0], ad.inputs[0]); nt.links.new(a.outputs[0], ad.inputs[1])
    em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(ad.outputs[0], em.inputs[0])
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    if fog:  # (near, far, colour): far things melt into the night haze
        cam = nt.nodes.new("ShaderNodeCameraData"); mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs[1].default_value = fog[0]; mr.inputs[2].default_value = fog[1]; nt.links.new(cam.outputs["View Distance"], mr.inputs[0])
        fe = nt.nodes.new("ShaderNodeEmission"); fe.inputs[0].default_value = lin(fog[2])
        mx = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(mr.outputs[0], mx.inputs[0])
        nt.links.new(em.outputs[0], mx.inputs[1]); nt.links.new(fe.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
    else:
        nt.links.new(em.outputs[0], o.inputs[0])
    _MATS[key] = m
    return m


def beam_mat(name, length, col="#fff1d8", k=2.2, edge=2.5):
    """Additive light cone (object-space Z = along the beam): bright at the lamp, fading with length and at soft edges."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    m.surface_render_method = "BLENDED"; m.use_backface_culling = False
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sp.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = length
    mr.inputs[3].default_value = 1; mr.inputs[4].default_value = 0; nt.links.new(sp.outputs[2], mr.inputs[0])
    pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 1.6; nt.links.new(mr.outputs[0], pw.inputs[0])
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.35
    inv = nt.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    sq = nt.nodes.new("ShaderNodeMath"); sq.operation = "POWER"; sq.inputs[1].default_value = edge; nt.links.new(inv.outputs[0], sq.inputs[0])
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; nt.links.new(pw.outputs[0], mul.inputs[0]); nt.links.new(sq.outputs[0], mul.inputs[1])
    kk = nt.nodes.new("ShaderNodeMath"); kk.operation = "MULTIPLY"; kk.inputs[1].default_value = k; nt.links.new(mul.outputs[0], kk.inputs[0])
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(col); nt.links.new(kk.outputs[0], e.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1])
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(ad.outputs[0], o.inputs[0])
    return m


def beam_bm(length, r0, r1, seg=48):
    bm = cyl(r0, length, seg, r2=r1); bmesh.ops.translate(bm, vec=(0, 0, length / 2), verts=bm.verts)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4], context="FACES")
    return bm


def cloud_mat(name="cloud", col="#dfe5f7", fog=(25, 230, "#2a3b58")):
    m = mat(name, col, rough=1.0, spec=0.1)
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]; out = nt.nodes["Material Output"]
    cam = nt.nodes.new("ShaderNodeCameraData")
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = fog[0]; mr.inputs[2].default_value = fog[1]
    nt.links.new(cam.outputs["View Distance"], mr.inputs[0])
    fe = nt.nodes.new("ShaderNodeEmission"); fe.inputs[0].default_value = lin(fog[2])
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mr.outputs[0], mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(fe.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def cloud_bm(rng, size):
    bm = bmesh.new()
    for i in range(int(rng.integers(6, 10))):
        r = size * rng.uniform(0.4, 0.95)
        c = (rng.uniform(-1.5, 1.5) * size, rng.uniform(-1.0, 1.0) * size, rng.uniform(0.0, 0.45) * size)
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r, matrix=Matrix.Translation(c) @ Matrix.Diagonal((1, 1, 0.8, 1)))
    for v in bm.verts: v.co.z = max(v.co.z, -0.15 * size)
    return bm


def glow_mat(name, col, k_=1.0, p=3.0):
    """Soft additive glow ball (lamp halos, moon halo): bright in the middle, fading to nothing at the edge."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    m.surface_render_method = "BLENDED"; m.use_backface_culling = True
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.5
    inv = nt.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = p; nt.links.new(inv.outputs[0], pw.inputs[0])
    mu = nt.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = k_; nt.links.new(pw.outputs[0], mu.inputs[0])
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(col); nt.links.new(mu.outputs[0], e.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1])
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(ad.outputs[0], o.inputs[0])
    return m


def soft_cloud_mat(name, col, k=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); m.surface_render_method = "BLENDED"
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.5
    inv = nt.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 1.8; nt.links.new(inv.outputs[0], pw.inputs[0])
    mu = nt.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = k; nt.links.new(pw.outputs[0], mu.inputs[0])
    d = nt.nodes.new("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = lin(col)
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mu.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(d.outputs[0], mx.inputs[2])
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(mx.outputs[0], o.inputs[0])
    return m


# ---------------------------------------------------------------- scene setup
def reset(fps=30, frames=240):
    global sc, OUTL, INK, GLINT
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; _MATS.clear()
    sc.render.fps = fps; sc.frame_start = 1; sc.frame_end = frames
    OUTL = no_shadow(emit_mat("outline", "#080b12", 1.0)); OUTL.use_backface_culling = True
    try: OUTL.use_backface_culling_shadow = True
    except Exception: pass
    INK = emit_mat("ink", "#080808", 1.0); GLINT = emit_mat("glint", "#ffffff", 1.6)
    return sc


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
    if not hasattr(r, "__len__"): r = (r, r, r)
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
    bm = bmesh.new(); closed = arc >= 1; n = seg if closed else seg + 1; rows = []
    for i in range(n):
        a = 2 * math.pi * arc * i / seg
        rows.append([bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
                     for b in (2 * math.pi * j / s2 for j in range(s2))])
    for i in range(seg):
        for j in range(s2):
            bm.faces.new((rows[i][j], rows[(i + 1) % n][j], rows[(i + 1) % n][(j + 1) % s2], rows[i][(j + 1) % s2]))
    return bm


def bisect_keep(bm, co, no, keep_positive=True):
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_inner=keep_positive, clear_outer=not keep_positive)
    return bm


def capsule_bm(L, r, seg=20):
    bm = cyl(r, L, seg=seg); bmesh.ops.translate(bm, vec=(0, 0, L / 2), verts=bm.verts)
    for z in (0, L): bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=10, radius=r, matrix=Matrix.Translation((0, 0, z)))
    return bm


def capsule(p, q, r, name, m, parent, outline=0.0):
    p, q = Vector(p), Vector(q); d = q - p
    o = obj(name, capsule_bm(d.length, r), m, parent, loc=p, outline=outline)
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return o


def lathe(rfun, h, n=40, seg=48, depth=0.85):
    """Closed surface of revolution around Z, radius rfun(z) for z in [0, h]; depth squashes Y (front-back)."""
    bm = bmesh.new(); rings = []
    zs = [h * (1 - math.cos(math.pi * i / n)) / 2 for i in range(n + 1)]  # denser at both ends
    for z in zs[1:-1]:
        r = max(rfun(z), 1e-3)
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / seg), depth * r * math.sin(2 * math.pi * k / seg), z)) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    for ring, z in ((rings[0], 0.0), (rings[-1], h)):
        c = bm.verts.new((0, 0, z))
        for k in range(seg): bm.faces.new((c, ring[k], ring[(k + 1) % seg]))
    return bm


def body_bm(h, rb=0.2, rt=0.165, cb=0.07, ct=0.13):
    """Our toon body: a tube a bit wider at the hem, rounded bottom edge and round shoulders."""
    def r(z):
        base = rb + (rt - rb) * (z / h)
        if z < cb: return base * math.sqrt(max(0.0, 1 - ((cb - z) / cb) ** 2)) * 0.35 + base * 0.65 * math.sqrt(max(0.0, 1 - ((cb - z) / cb) ** 4))
        if z > h - ct: return base * math.sqrt(max(0.0, 1 - ((z - (h - ct)) / ct) ** 2))
        return base
    return lathe(r, h)


class Bone:
    """A stick limb (capsule) that can be re-aimed every frame: set(p, q). Length is rebuilt by scaling z."""
    def __init__(self, name, m, parent, r, outline=0.0):
        self.o = obj(name, capsule_bm(1.0, r), m, parent, outline=outline)
        # scale z only would squash the round caps; acceptable for thin sticks
        self.o.rotation_mode = "QUATERNION"

    def set(self, p, q):
        p, q = Vector(p), Vector(q); d = q - p
        self.o.location = p; self.o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
        self.o.scale = (1, 1, max(d.length, 1e-4))


def sun(name, col, energy, frm, angle=2.0):
    l = bpy.data.lights.new(name, "SUN"); l.energy = energy; l.color = lin(col)[:3]; l.angle = math.radians(angle)
    o = link(bpy.data.objects.new(name, l)); o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = (-Vector(frm)).normalized().to_track_quat("-Z", "Y"); return o


def world_gradient(horizon="#2c3e5c", zenith="#0a0f18", ground="#151f30", strength=1.0):
    w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True; nt = w.node_tree
    bg = nt.nodes["Background"]; bg.inputs[1].default_value = strength
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Generated"], sp.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -0.25; mr.inputs[2].default_value = 0.7; nt.links.new(sp.outputs[2], mr.inputs[0])
    rp = nt.nodes.new("ShaderNodeValToRGB"); el = rp.color_ramp.elements
    el[0].position = 0.0; el[0].color = lin(ground); el[1].position = 1.0; el[1].color = lin(zenith)
    e2 = el.new(0.27); e2.color = lin(horizon)
    nt.links.new(mr.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], bg.inputs[0])
    return w


# ---------------------------------------------------------------- toon character
HR = 0.3


class Person:
    """Mizwala toon character. Origin = between the feet. look(): face features follow az/el on the head sphere.
    outfit keys: top (colour), hair ('short'|'curly'|'bun'|'long'|None), hair_col, hat ('fedora'|'helmet'|'cap'|None),
    hat_col, glasses, headphones, scarf (colour), coat (bool: longer body), scale, brows ('serious'|'soft')."""

    def __init__(self, name, parent=None, loc=(0, 0, 0), **o):
        self.name = name; self.o = o; s = o.get("scale", 1.0)
        self.root = empty(name, parent, loc); self.root.scale = (s, s, s)
        top = o.get("top", "#5a3a26"); body_h = 0.62 if o.get("coat") else 0.56
        self.leg_len = 0.55; hip = self.leg_len
        self.body = empty(name + "_body", self.root, (0, 0, hip))
        pr = o.get("print")  # e.g. "cream" | "navy" -> tex/print_<x>.png, printed into the shirt
        pimg = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex", f"print_{pr}.png") if pr else None
        self.torso = obj(name + "_torso", body_bm(body_h), toon(name + "_top", top, print_img=pimg,
                         print_box=(0.0, body_h * 0.62, 0.2 * o.get("print_scale", 1.0), 0.125 * o.get("print_scale", 1.0))), self.body, outline=0.014)
        if o.get("belt"): obj(name + "_belt", torus(0.19, 0.022, 40, 8), toon(name + "_beltm", o["belt"]), self.body, loc=(0, 0, 0.16))
        if o.get("scarf"):
            obj(name + "_scarf", torus(0.11, 0.05, 32, 12), toon(name + "_scarfm", o["scarf"]), self.body, loc=(0, 0, body_h - 0.02), outline=0.01)
        self.shoulder_z = body_h - 0.1
        # stick arms and legs (black ink) with ball hands / oval feet
        self.arms = [(Bone(f"{name}_ua{s}", INK, self.body, 0.022), Bone(f"{name}_fa{s}", INK, self.body, 0.022),
                      obj(f"{name}_hand{s}", sphere(0.05, 24, 12), INK, self.body)) for s in (-1, 1)]
        self.legs = [(Bone(f"{name}_leg{s}", INK, self.root, 0.024),
                      obj(f"{name}_foot{s}", sphere((0.05, 0.085, 0.035), 24, 12), INK, self.root)) for s in (-1, 1)]
        self.neck = empty(name + "_neck", self.body, (0, 0.0, body_h - 0.02))
        self.head = empty(name + "_head", self.neck, (0, 0, HR - 0.02))
        obj(name + "_skull", sphere(HR, 64, 32), toon("head_white", "#f4f4f0"), self.head, outline=0.014)
        self.eyes = [self.feature("eye", s, 0.034, 0.05, INK) for s in (-1, 1)]
        self.glints = [self.feature("glint", s, 0.011, 0.011, GLINT) for s in (-1, 1)]
        self.brows = [self.feature("brow", s, 0.062, 0.016, INK) for s in (-1, 1)]
        self.mouth_line = self.feature("mouth", 0, 0.04, 0.008, INK)
        self.mouth_smile = obj(name + "_smile", torus(0.045, 0.008, 24, 6, arc=0.5), INK, self.head)
        self.mouth_o = obj(name + "_mo", sphere((0.03, 0.038, 0.004), 24, 8), toon("mouth_in", "#3a0a10"), self.head, outline=0.004)
        self._hair(o); self._hat(o)
        if o.get("glasses"):
            self.glasses = [obj(f"{name}_gl{s}", torus(0.052, 0.007, 32, 6), INK, self.head) for s in (-1, 1)]
            self.bridge = self.feature("glb", 0, 0.03, 0.006, INK)
        if o.get("headphones"):
            hp = o.get("headphones")
            band = torus(HR + 0.025, 0.018, 48, 8, arc=0.5)
            obj(name + "_band", band, toon(name + "_hpb", "#22262b"), self.head, rot=(math.radians(90), 0, 0), outline=0.006)
            for s in (-1, 1):
                obj(f"{name}_cup{s}", cyl(0.075, 0.05, 32), toon(name + "_hpc", hp), self.head, loc=(s * (HR + 0.02), 0, 0),
                    rot=(0, math.radians(90), 0), outline=0.008)
        self.pose(); self.look()

    # face feature on the head sphere: a thin flat ellipse that reads as 2D ink
    def feature(self, kind, s, a, b, m):
        return obj(f"{self.name}_{kind}{s}", sphere((a, b, 0.004), 32, 8), m, self.head)

    @staticmethod
    def place(o, az, el, roll=0.0, lift=0.003, r=HR):
        az, el = math.radians(az), math.radians(el)
        n = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
        o.location = n * (r + lift)
        q = n.to_track_quat("Z", "Y") @ Euler((0, 0, math.radians(roll))).to_quaternion()
        o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q

    def _hair(self, o):
        h = o.get("hair"); col = o.get("hair_col", "#3a2417"); n = self.name
        if not h: return
        m = toon(n + "_hairm", col)
        if h in ("short", "long", "bun"):
            cap = sphere(HR + 0.02, 64, 32); bisect_keep(cap, (0, 0, 0.1), (0, -0.55, 1))
            obj(n + "_hair", cap, m, self.head, outline=0.012)
        if h == "long":
            back = sphere((0.27, 0.12, 0.3)); obj(n + "_hairback", back, m, self.head, loc=(0, -0.14, -0.12), outline=0.012)
        if h == "bun":
            obj(n + "_bun", sphere(0.12), m, self.head, loc=(0, -0.2, 0.25), outline=0.012)
        if h == "curly":
            for i in range(14):
                a = 2 * math.pi * i / 14; el = 0.42 + 0.18 * math.sin(i * 1.7)
                p = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el) - 0.15, math.sin(el))) * (HR + 0.02)
                if p.y > 0.18 and p.z < 0.24: continue
                obj(f"{n}_curl{i}", sphere(0.09, 24, 12), m, self.head, loc=p, outline=0.01)
            obj(n + "_curltop", sphere(0.16), m, self.head, loc=(0, -0.04, 0.22), outline=0.012)

    def _hat(self, o):
        h = o.get("hat"); n = self.name; col = o.get("hat_col", "#4a4038")
        if not h: return
        m = toon(n + "_hatm", col)
        if h == "fedora":
            hat = empty(n + "_hat", self.head, (0, -0.02, 0.2)); hat.rotation_euler = (math.radians(-8), 0, 0)
            obj(n + "_brim", cyl(0.42, 0.025, 48), m, hat, loc=(0, 0, 0.0), outline=0.01).scale = (1, 0.9, 1)
            crown = cyl(0.25, 0.22, 48, r2=0.21)
            for v in crown.verts:
                if v.co.z > 0 and abs(v.co.x) < 0.08: v.co.z -= 0.04  # pinch
            obj(n + "_crown", crown, m, hat, loc=(0, 0, 0.12), outline=0.01)
            obj(n + "_hband", cyl(0.252, 0.05, 48), toon(n + "_hbm", "#1c1a18"), hat, loc=(0, 0, 0.04))
        if h == "helmet":  # leather flying helmet + goggles + ear flaps
            cap = sphere(HR + 0.016, 64, 32); bisect_keep(cap, (0, 0, 0.04), (0, -0.75, 1))
            obj(n + "_helmet", cap, m, self.head, outline=0.012)
            brass = mat(n + "_brass", "#b8873b", rough=0.3, metal=1.0); lens = mat(n + "_lens", "#5ad1ff", rough=0.05, emit="#5ad1ff", es=0.6, coat=1.0)
            for s in (-1, 1):
                obj(f"{n}_flap{s}", sphere((0.03, 0.09, 0.11)), m, self.head, loc=(s * 0.3, -0.03, -0.06), outline=0.01)
                g = obj(f"{n}_gog{s}", torus(0.06, 0.018, 32, 10), brass, self.head, outline=0.006); self.place(g, s * 17, 50, 0, 0.03)
                obj(f"{n}_lens{s}", sphere((0.055, 0.055, 0.016)), lens, g)
            capsule((-0.035, 0, 0), (0.035, 0, 0), 0.013, n + "_gbridge", brass, self.head).location = (0, 0.21, 0.245)
        if h == "cap":  # flat cap (1940s street)
            cap = sphere((HR + 0.03, HR + 0.05, 0.2), 48, 24); bisect_keep(cap, (0, 0, 0.0), (0, 0, 1))
            obj(n + "_flatcap", cap, m, self.head, loc=(0, 0.02, 0.14), rot=(math.radians(-10), 0, 0), outline=0.01)
            obj(n + "_peak", cyl(0.17, 0.02, 32), m, self.head, loc=(0, 0.27, 0.15), rot=(math.radians(-14), 0, 0), outline=0.008).scale = (1, 0.6, 1)

    # ---- animation API
    def look(self, az=0.0, el=0.0, blink=0.0, brow=0.0, mouth="line", brow_style=None, roll_l=None):
        """az/el shift the gaze (deg). brow: -1 frown .. +1 raised. mouth: line | smile | o."""
        st = brow_style or self.o.get("brows", "serious")
        for i, s in enumerate((-1, 1)):
            self.place(self.eyes[i], s * 15 + az, 6 + el); self.eyes[i].scale = (1, max(0.08, 1 - blink), 1)
            self.place(self.glints[i], s * 15 + az + 1.8, 9.5 + el, 0, 0.012); self.glints[i].scale = (1, max(0.0, 1 - blink), 1)
            base = -s * 13 if st == "serious" else s * 6
            roll = base * (1 - max(brow, 0)) + (s * 8 * max(brow, 0)) - s * 10 * max(-brow, 0)
            if roll_l is not None and s < 0: roll = roll_l
            self.place(self.brows[i], s * 16, 18 + 5 * max(brow, 0) - 2 * max(-brow, 0), roll)
            if hasattr(self, "glasses"): self.place(self.glasses[i], s * 15, 6, 0, 0.008)
        if hasattr(self, "bridge"): self.place(self.bridge, 0, 9, 0, 0.008)
        for m_, k in ((self.mouth_line, "line"), (self.mouth_smile, "smile"), (self.mouth_o, "o")):
            m_.hide_render = mouth != k
        self.place(self.mouth_line, 0, -20); self.place(self.mouth_o, 0, -21)
        self.place(self.mouth_smile, 0, -19, 0, 0.004)
        self.mouth_smile.rotation_quaternion = self.mouth_smile.rotation_quaternion @ Euler((0, 0, math.radians(180))).to_quaternion()

    def pose(self, arms=((0.0, 0.0), (0.0, 0.0)), head=(0, 0, 0), lean=0.0, hands=None, step=0.0):
        """arms: per side (lift 0..1 forward, spread 0..1). hands: optional explicit hand targets in body space."""
        sz = self.shoulder_z
        for i, s in enumerate((-1, 1)):
            ua, fa, hand = self.arms[i]; lift, spread = arms[i]
            sh = Vector((s * 0.17, 0.0, sz))
            if hands and hands[i] is not None:
                h = Vector(hands[i]); el = (sh + h) / 2 + Vector((s * 0.12, -0.04, -0.06))
            else:
                el = sh + Vector((s * (0.1 + 0.12 * spread), 0.12 * lift, -0.24 + 0.12 * lift))
                h = el + Vector((s * (0.02 + 0.1 * spread), 0.05 + 0.25 * lift, -0.22 + 0.32 * lift))
            ua.set(sh, el); fa.set(el, h); hand.location = h
        for i, s in enumerate((-1, 1)):
            leg, foot = self.legs[i]; st = step * (1 if s > 0 else -1)
            hip = Vector((s * 0.08, 0, self.leg_len)); ft = Vector((s * 0.1, 0.12 * st, 0.03))
            leg.set(hip, ft); foot.location = ft + Vector((0, 0.04, 0))
        self.body.rotation_euler = (math.radians(lean), 0, 0)
        self.neck.rotation_euler = tuple(math.radians(a) for a in head)


# ---------------------------------------------------------------- brand print (mizwala.ar on clothes / props)
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "Cairo.ttf")   # bundled, so cloud renders work


def label(text, parent, loc=(0, 0, 0), rot=(0, 0, 0), size=0.06, col="#f4f4f0", wrap_to=None, offset=0.004, emit=0.0, weight=0.0):
    """Printed text (Cairo). wrap_to: a mesh object to hug (shrinkwrap), e.g. a torso, so it sits on the fabric."""
    cu = bpy.data.curves.new(text + "_txt", "FONT"); cu.body = text; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"
    try: cu.font = bpy.data.fonts.load(os.path.abspath(FONT), check_existing=True)
    except Exception as ex: print("font", ex)
    cu.offset = weight; cu.resolution_u = 4
    tmp = bpy.data.objects.new("tmp_txt", cu); sc.collection.objects.link(tmp)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg)); bpy.data.objects.remove(tmp)
    m = emit_mat(text + "_ink", col, 1.0 + emit) if emit else toon(text + "_print", col)
    me.materials.append(m)
    o = link(bpy.data.objects.new(text + "_print", me), parent); o.location = loc; o.rotation_euler = rot
    if wrap_to is not None:
        sw = o.modifiers.new("hug", "SHRINKWRAP"); sw.target = wrap_to; sw.wrap_method = "PROJECT"
        sw.use_project_z = True; sw.use_negative_direction = True; sw.use_positive_direction = True; sw.offset = offset
        sd = o.modifiers.new("sub", "SUBSURF"); o.modifiers.move(1, 0); sd.subdivision_type = "SIMPLE"; sd.levels = 3; sd.render_levels = 3
    return o


# ---------------------------------------------------------------- camera + timing helpers
def cr(P, u):
    n = len(P) - 1; s = min(max(u, 0), 1) * n; i = min(int(s), n - 1); f = s - i
    p0, p1, p2, p3 = (Vector(P[max(i - 1, 0)]), Vector(P[i]), Vector(P[i + 1]), Vector(P[min(i + 2, n)]))
    return 0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f ** 3)


def ss(a, b, x):
    x = min(max((x - a) / (b - a), 0), 1); return x * x * (3 - 2 * x)


def camera(lens=28, fstop=4.0, focus=None):
    cd = bpy.data.cameras.new("cam"); c = link(bpy.data.objects.new("cam", cd)); sc.camera = c
    cd.sensor_fit = "VERTICAL"; cd.sensor_height = 24; cd.clip_start = 0.05; cd.clip_end = 3000; cd.lens = lens
    cd.dof.use_dof = focus is not None; cd.dof.aperture_fstop = fstop
    if focus is not None: cd.dof.focus_object = focus
    return c


def aim(cam, pos, look, dutch=0.0):
    cam.location = Vector(pos)
    cam.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    cam.rotation_euler.y += math.radians(dutch)


# ---------------------------------------------------------------- render
def render_settings(width, samples, landscape=False, exposure=0.75):
    r = sc.render
    ids = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    r.engine = next(e for e in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE") if e in ids)
    rt = os.environ.get("MZ_RT", "0") == "1"
    for k, v in (("taa_render_samples", samples), ("use_shadows", True), ("use_raytracing", rt), ("ray_tracing_method", "SCREEN"),
                 ("shadow_ray_count", 1), ("shadow_step_count", 6), ("shadow_pool_size", "1024")):
        try: setattr(sc.eevee, k, v)
        except Exception as ex: print("skip", k, ex)
    if landscape: r.resolution_x = width; r.resolution_y = int(width * 9 / 16) // 2 * 2
    else: r.resolution_x = width; r.resolution_y = int(width * 16 / 9) // 2 * 2
    r.resolution_percentage = 100; r.image_settings.file_format = "PNG"
    vs = sc.view_settings; vs.view_transform = "AgX"
    for look in ("AgX - Punchy", "Punchy"):
        try: vs.look = look; break
        except Exception: pass
    vs.exposure = exposure


def render_cli(update, default_spec="1", landscape=False, motion_blur=0.0):
    """argv after --: <out_dir> <width> <frames: 1,5,9 | a-b | a-b/step> [samples=8] [save.blend]"""
    A = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = os.path.abspath(A[0] if A else "renders/test"); w = int(A[1]) if len(A) > 1 else 540
    spec = A[2] if len(A) > 2 else default_spec; smp = int(A[3]) if len(A) > 3 else 8
    render_settings(w, smp, landscape)
    if motion_blur > 0:
        sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = motion_blur
        try: sc.eevee.motion_blur_steps = 1
        except Exception: pass
    bpy.app.handlers.frame_change_pre.append(lambda s, *_: update((s.frame_current + s.frame_subframe - 1) / s.render.fps))  # subframes -> motion blur
    if len(A) > 4 and A[4]: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A[4]))
    frames = []
    for part in spec.split(","):
        step = 1
        if "/" in part: part, st = part.split("/"); step = int(st)
        if "-" in part: a_, b_ = map(int, part.split("-")); frames += range(a_, b_ + 1, step)
        elif part: frames.append(int(part))
    os.makedirs(out, exist_ok=True)
    for f in frames:
        p = os.path.join(out, f"k_{f:04d}.png")
        if os.path.exists(p): continue
        tmp = p[:-4] + "_part.png"   # write, then rename: a stopped render never leaves a half-written frame
        t0 = time.time(); sc.frame_set(f); sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, p)
        print(f"FRAME {f} {time.time() - t0:.1f}s", flush=True)
    print("DONE")
